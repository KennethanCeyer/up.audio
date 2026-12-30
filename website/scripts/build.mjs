import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");
const ssrDir = path.join(rootDir, ".ssr");
const cacheDir = path.join(rootDir, ".cache");
const SITE_URL = "https://audio.uplang.dev";

function uptransAssetName() {
  if (process.platform === "win32") return "uptrans-windows-x86_64.exe";
  if (process.platform === "darwin") return process.arch === "arm64" ? "uptrans-darwin-aarch64" : "uptrans-darwin-x86_64";
  return process.arch === "arm64" ? "uptrans-linux-aarch64" : "uptrans-linux-x86_64";
}

function isExecutable(p) {
  try {
    fs.accessSync(p, process.platform === "win32" ? fs.constants.F_OK : fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

async function resolveBundler() {
  const isWin = process.platform === "win32";
  const binName = isWin ? "uptrans.exe" : "uptrans";
  const candidates = [
    process.env.UPTRANS_BIN,
    path.join(os.homedir(), ".local", "bin", binName),
    isWin && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "up", "bin", binName) : null,
    path.join(cacheDir, binName),
    isWin ? null : "/usr/local/bin/uptrans",
  ].filter(Boolean);

  for (const c of candidates) {
    if (isExecutable(c)) return c;
  }
  try {
    const found = execFileSync(isWin ? "where" : "which", [binName], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
    if (found && isExecutable(found)) return found;
  } catch {}

  fs.mkdirSync(cacheDir, { recursive: true });
  const target = path.join(cacheDir, binName);
  const resp = await fetch(`https://github.com/KennethanCeyer/uptrans/releases/download/v0.3.18/${uptransAssetName()}`, {
    redirect: "follow",
  });
  if (!resp.ok) throw new Error("Failed to download uptrans: " + resp.status);
  fs.writeFileSync(target, Buffer.from(await resp.arrayBuffer()), { mode: 0o755 });
  fs.chmodSync(target, 0o755);
  return target;
}

function escapeAttr(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function injectSeo(templateHtml, route, ssrHtml, meta) {
  const canonical = `${SITE_URL}${route === "/" ? "/" : route}`;
  const ogImage = `${SITE_URL}/og-image.png`;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": route === "/" ? "SoftwareApplication" : "TechArticle",
    name: meta.title,
    headline: meta.title,
    description: meta.description,
    url: canonical,
    image: ogImage,
    applicationCategory: "DeveloperApplication",
    license: "https://www.apache.org/licenses/LICENSE-2.0",
    codeRepository: "https://github.com/KennethanCeyer/up.audio",
  });

  let html = templateHtml;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(meta.title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeAttr(meta.description)}" />`);
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeAttr(meta.title)}" />`);
  html = html.replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeAttr(meta.description)}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`);
  html = html.replace(/<meta property="og:image" content="[^"]*"\s*\/>/, `<meta property="og:image" content="${escapeAttr(ogImage)}" />`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*"\s*\/>/, `<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`);
  html = html.replace("<!--SEO_EXTRA-->", `<script type="application/ld+json">${jsonLd}</script>`);
  html = html.replace("<!--SSR_OUTLET-->", ssrHtml);
  return html;
}

async function main() {
  const bin = await resolveBundler();
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.rmSync(ssrDir, { recursive: true, force: true });

  console.log(`[audio-web] bundling client app with ${bin}`);
  execFileSync(
    bin,
    [
      "web",
      "bundle",
      "src/main.upx",
      "-o",
      "dist",
      "--minify",
      "--sourcemap",
      "--html",
      "index.html",
      "--public-dir",
      "public",
    ],
    { cwd: rootDir, stdio: "inherit" }
  );

  console.log("[audio-web] emitting SSR modules");
  execFileSync(bin, ["emit-js", "src", "-o", ".ssr"], {
    cwd: rootDir,
    stdio: "inherit",
  });

  const ssrMod = await import(pathToFileURL(path.join(ssrDir, "ssr.js")).href);
  const routes = ssrMod.getPrerenderRoutes();
  const baseHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");

  for (const r of routes) {
    const rendered = ssrMod.renderRoute(r.path);
    const fullHtml = injectSeo(baseHtml, r.path, rendered, r);
    const outFile =
      r.path === "/"
        ? path.join(distDir, "index.html")
        : path.join(distDir, r.path.replace(/^\/+/, ""), "index.html");
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, fullHtml, "utf8");
  }

  fs.copyFileSync(path.join(distDir, "index.html"), path.join(distDir, "404.html"));

  const today = new Date().toISOString().slice(0, 10);
  const sitemapUrls = routes
    .map((r) => {
      const loc = `${SITE_URL}${r.path === "/" ? "/" : r.path}`;
      const prio = r.path === "/" ? "1.0" : r.path === "/playground" ? "0.9" : "0.8";
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${prio}</priority>\n  </url>`;
    })
    .join("\n");
  fs.writeFileSync(
    path.join(distDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`,
    "utf8"
  );
  console.log(`[audio-web] pre-rendered ${routes.length} SSR routes + sitemap.xml into dist/`);

  execFileSync(process.execPath, [path.join(rootDir, "scripts", "verify-entities.mjs")], {
    cwd: rootDir,
    stdio: "inherit",
  });

  execFileSync(process.execPath, [path.join(rootDir, "scripts", "verify-audio.mjs"), "--static-only"], {
    cwd: rootDir,
    stdio: "inherit",
  });
}

main().catch((e) => {
  console.error("[audio-web] fatal:", e);
  process.exit(1);
});
