#!/usr/bin/env node
// Verifies mobile responsive layout across 320x568, 375x812, and 390x844 viewports:
// - 0px horizontal overflow (both document scrollWidth and element bounding-box audit)
//   across /, /docs/, /docs/architecture/, /benchmarks/, /playground/, /examples/, /reference/
// - 0 clipped benchmark chart labels/values across all 6 workload tabs
// - Full-width benchmark bar tracks on mobile
// - 0 clipped spotlight badges/titles (.showcase-spotlight-cat / .showcase-spotlight-title)
// - 0 viewport-overflowing segmented controls (.wu-segmented outside intentional scroll wrappers)
//
// Usage:
//   node scripts/verify-mobile.mjs                    # verify local dist/
//   node scripts/verify-mobile.mjs --require-browser  # fail if Chromium binary unavailable
//   node scripts/verify-mobile.mjs --url https://audio.uplang.dev

import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

const argv = process.argv.slice(2);
const requireBrowser = argv.includes("--require-browser");
const urlIdx = argv.indexOf("--url");
const liveBaseUrl = urlIdx >= 0 && argv[urlIdx + 1] ? argv[urlIdx + 1].replace(/\/+$/, "") : null;

const VIEWPORTS = [
  { width: 320, height: 568, label: "320x568" },
  { width: 375, height: 812, label: "375x812" },
  { width: 390, height: 844, label: "390x844" },
];

const ROUTES = [
  "/",
  "/docs/",
  "/docs/quick-start/",
  "/docs/synthesis/",
  "/docs/biquad-filters/",
  "/docs/equalization/",
  "/docs/architecture/",
  "/benchmarks/",
  "/playground/",
  "/examples/",
  "/reference/",
];

const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff": "font/woff",
  ".json": "application/json; charset=utf-8",
  ".cast": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".wav": "audio/wav",
};

function findChromeBinary() {
  const candidates = [];
  if (process.env.CHROME_BIN) candidates.push(process.env.CHROME_BIN);

  const pwCache = path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(pwCache)) {
    for (const entry of fs.readdirSync(pwCache).sort().reverse()) {
      if (entry.startsWith("chromium-")) {
        candidates.push(path.join(pwCache, entry, "chrome-linux64", "chrome"));
        candidates.push(path.join(pwCache, entry, "chrome-linux", "chrome"));
      }
    }
  }

  candidates.push(
    "/usr/bin/google-chrome-stable",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium"
  );

  for (const c of candidates) {
    try {
      fs.accessSync(c, fs.constants.X_OK);
      return c;
    } catch {}
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath.endsWith("/")) relPath += "index.html";
      let filePath = path.join(distDir, relPath.replace(/^\/+/, ""));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!fs.existsSync(filePath)) {
        filePath = path.join(distDir, "404.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_MAP[ext] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function waitForPort(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (resp.ok) {
        const list = await resp.json();
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for Chrome DevTools on port ${port}`);
}

const AUDIT_FN = `(async () => {
  const vw = document.documentElement.clientWidth;
  const docScrollW = document.documentElement.scrollWidth;
  const bodyScrollW = document.body.scrollWidth;
  const overflowPx = Math.max(0, docScrollW - vw, bodyScrollW - vw);

  const hasContainedScrollAncestor = (el) => {
    let cur = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const st = getComputedStyle(cur);
      if (st.overflowX === "auto" || st.overflowX === "scroll" || st.overflowX === "hidden") {
        const r = cur.getBoundingClientRect();
        if (r.right <= vw + 1) return true;
      }
      cur = cur.parentElement;
    }
    return false;
  };

  const inspectCharts = (tabLabel) => {
    const clipped = [];
    const narrow = [];
    for (const el of document.querySelectorAll(".eco-chart-lang, .eco-chart-val")) {
      const st = getComputedStyle(el);
      if (st.display === "none") continue;
      if (el.scrollWidth > el.clientWidth + 1) {
        clipped.push({
          tab: tabLabel,
          cls: String(el.getAttribute("class") || ""),
          text: el.textContent.trim(),
          cw: Math.round(el.clientWidth),
          sw: Math.round(el.scrollWidth),
          clipPx: Math.round(el.scrollWidth - el.clientWidth),
        });
      }
    }
    for (const track of document.querySelectorAll(".eco-chart-track")) {
      const rect = track.getBoundingClientRect();
      if (rect.width > 0 && rect.width < Math.min(200, vw - 80)) {
        narrow.push({ tab: tabLabel, w: Math.round(rect.width), vw });
      }
    }
    return { clipped, narrow };
  };

  const clippedCharts = [];
  const narrowTracks = [];
  const chartTabs = Array.from(document.querySelectorAll('.eco-tab-strip[role="tablist"] button[role="tab"]'));
  if (chartTabs.length > 0) {
    for (const tab of chartTabs) {
      tab.click();
      await new Promise((r) => setTimeout(r, 40));
      const { clipped, narrow } = inspectCharts(tab.textContent.trim());
      clippedCharts.push(...clipped);
      narrowTracks.push(...narrow);
    }
    chartTabs[0].click();
    await new Promise((r) => setTimeout(r, 40));
  } else {
    const { clipped, narrow } = inspectCharts("default");
    clippedCharts.push(...clipped);
    narrowTracks.push(...narrow);
  }

  const clippedBadges = [];
  for (const el of document.querySelectorAll(".showcase-spotlight-cat, .showcase-spotlight-title")) {
    if (el.closest('[aria-hidden="true"]')) continue;
    const st = getComputedStyle(el);
    if (st.display === "none") continue;
    if (el.scrollWidth > el.clientWidth + 1) {
      clippedBadges.push({
        cls: String(el.getAttribute("class") || ""),
        text: el.textContent.trim(),
        cw: Math.round(el.clientWidth),
        sw: Math.round(el.scrollWidth),
        clipPx: Math.round(el.scrollWidth - el.clientWidth),
      });
    }
  }

  const overflowingSegs = [];
  for (const seg of document.querySelectorAll(".wu-segmented")) {
    const sr = seg.getBoundingClientRect();
    if (sr.width === 0) continue;
    if (hasContainedScrollAncestor(seg)) continue;
    const st = getComputedStyle(seg);
    const isScrollable = st.overflowX === "auto" || st.overflowX === "scroll";
    if (sr.right > vw + 1) {
      overflowingSegs.push({
        label: seg.getAttribute("aria-label") || "",
        segW: Math.round(sr.width),
        segRight: Math.round(sr.right),
        vw,
        overflowPx: Math.round(sr.right - vw),
      });
    } else if (!isScrollable) {
      for (const btn of seg.querySelectorAll(".wu-segmented-btn")) {
        const br = btn.getBoundingClientRect();
        if (br.right > vw + 1 || btn.scrollWidth > btn.clientWidth + 2) {
          overflowingSegs.push({
            label: seg.getAttribute("aria-label") || "",
            btn: btn.textContent.trim(),
            btnRight: Math.round(br.right),
            btnCw: Math.round(btn.clientWidth),
            btnSw: Math.round(btn.scrollWidth),
            vw,
          });
        }
      }
    }
  }

  const overflowingEls = [];
  for (const el of document.querySelectorAll("*")) {
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden") continue;
    if (el.closest(".showcase-marquee-stage")) continue;
    if (hasContainedScrollAncestor(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1) {
      overflowingEls.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.getAttribute("class") || "").slice(0, 60),
        w: Math.round(r.width),
        right: Math.round(r.right),
        overflowPx: Math.round(r.right - vw),
      });
    }
  }

  return {
    vw,
    docScrollW,
    bodyScrollW,
    overflowPx,
    clippedCharts,
    narrowTracks,
    clippedBadges,
    overflowingSegs,
    overflowingEls: overflowingEls.slice(0, 10),
  };
})()`;

async function runAudit(chromeBin, baseUrl) {
  const debugPort = 9400 + Math.floor(Math.random() * 400);
  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-mobile-"));
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      `--user-data-dir=${tmpProfileDir}`,
      `--remote-debugging-port=${debugPort}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let ws = null;
  try {
    const wsUrl = await waitForPort(debugPort);
    ws = new WebSocket(wsUrl);
    let seq = 1;
    const pending = new Map();
    const runtimeErrors = [];

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === "Runtime.exceptionThrown") {
        runtimeErrors.push(msg.params?.exceptionDetails?.text || JSON.stringify(msg.params));
      }
    };

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = seq++;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send("Page.enable");
    await send("Runtime.enable");

    const failures = [];

    for (const vp of VIEWPORTS) {
      await send("Emulation.setDeviceMetricsOverride", {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 2,
        mobile: true,
      });

      for (const route of ROUTES) {
        await send("Page.navigate", { url: `${baseUrl}${route}` });
        await new Promise((r) => setTimeout(r, 700));
        await send("Runtime.evaluate", {
          awaitPromise: true,
          expression: `document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : Promise.resolve(true)`,
        });
        await new Promise((r) => setTimeout(r, 150));

        const evalRes = await send("Runtime.evaluate", {
          expression: AUDIT_FN,
          awaitPromise: true,
          returnByValue: true,
        });
        if (evalRes.exceptionDetails) {
          throw new Error(`Eval error at ${vp.label} ${route}: ${JSON.stringify(evalRes.exceptionDetails)}`);
        }
        const v = evalRes.result.value;

        const routeIssues = [];
        if (v.overflowPx > 0) {
          routeIssues.push(`docOverflow=+${v.overflowPx}px (scrollW=${v.docScrollW}, vw=${v.vw})`);
        }
        if (v.overflowingEls.length > 0) {
          routeIssues.push(`overflowingEls(${v.overflowingEls.length})=${JSON.stringify(v.overflowingEls.slice(0, 4))}`);
        }
        if (v.clippedCharts.length > 0) {
          routeIssues.push(`clippedCharts(${v.clippedCharts.length})=${JSON.stringify(v.clippedCharts.slice(0, 3))}`);
        }
        if (v.narrowTracks.length > 0) {
          routeIssues.push(`narrowTracks(${v.narrowTracks.length})=${JSON.stringify(v.narrowTracks.slice(0, 2))}`);
        }
        if (v.clippedBadges.length > 0) {
          routeIssues.push(`clippedBadges(${v.clippedBadges.length})=${JSON.stringify(v.clippedBadges.slice(0, 3))}`);
        }
        if (v.overflowingSegs.length > 0) {
          routeIssues.push(`overflowingSegs(${v.overflowingSegs.length})=${JSON.stringify(v.overflowingSegs.slice(0, 3))}`);
        }

        if (routeIssues.length > 0) {
          failures.push(`${vp.label} ${route}: ${routeIssues.join(" | ")}`);
          console.log(`[verify-mobile] FAIL ${vp.label} ${route}: ${routeIssues.join(" | ")}`);
        } else {
          console.log(`[verify-mobile] PASS ${vp.label} ${route}: overflow=0px, overflowingEls=0, clippedCharts=0, clippedBadges=0, overflowingSegs=0`);
        }
      }
    }

    if (runtimeErrors.length > 0) {
      failures.push(`Runtime errors: ${runtimeErrors.join("; ")}`);
    }

    if (failures.length > 0) {
      throw new Error(`${failures.length} mobile layout check(s) failed:\n${failures.join("\n")}`);
    }
  } finally {
    if (ws) {
      try { ws.close(); } catch {}
    }
    try { chrome.kill("SIGKILL"); } catch {}
    try { fs.rmSync(tmpProfileDir, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    if (requireBrowser || liveBaseUrl) {
      throw new Error("Chromium binary not found (set CHROME_BIN or install Chromium/Playwright).");
    }
    console.log("[verify-mobile] Skipping headless mobile check (no local Chromium found; pass --require-browser in CI).");
    return;
  }

  if (liveBaseUrl) {
    console.log(`[verify-mobile] Auditing live ${liveBaseUrl} across ${VIEWPORTS.map((v) => v.label).join(", ")}`);
    await runAudit(chromeBin, liveBaseUrl);
    console.log(`[verify-mobile] LIVE MOBILE PASS: all ${VIEWPORTS.length} viewports x ${ROUTES.length} routes clean.`);
    return;
  }

  if (!fs.existsSync(distDir)) {
    throw new Error(`dist/ not found at ${distDir}. Run npm run build first.`);
  }
  const { server, baseUrl } = await startStaticServer();
  try {
    console.log(`[verify-mobile] Auditing local dist/ (${baseUrl}) across ${VIEWPORTS.map((v) => v.label).join(", ")}`);
    await runAudit(chromeBin, baseUrl);
    console.log(`[verify-mobile] FULL MOBILE PASS: all ${VIEWPORTS.length} viewports x ${ROUTES.length} routes clean (0px overflow, 0 clipping).`);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

main().catch((err) => {
  console.error("[verify-mobile] ERROR:", err && err.message ? err.message : err);
  process.exit(1);
});
