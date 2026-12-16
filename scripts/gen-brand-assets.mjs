#!/usr/bin/env node
// Single-source canonical brand identity generator for up.audio.
// Generates all 4 brand surfaces from ONE shared 5-bar acoustic emblem geometry
// and half-block Roboto Mono wordmark:
//   1. docs/assets/logo_dark.svg & docs/assets/logo_light.svg
//   2. website/public/favicon.svg (adaptive Light/Dark)
//   3. website/public/apple-touch-icon.png (180x180)
//   4. website/public/og-image.png (1200x630)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsAssetsDir = path.join(rootDir, "docs", "assets");
const webPublicDir = path.join(rootDir, "website", "public");

// Canonical 5-bar symmetric acoustic emblem on a 24x24 grid
// Used identically across README logos, SiteHeader AudioMark, favicon.svg, apple-touch-icon.png, and og-image.png.
const EMBLEM_BARS = [
  { x: 2.0, y: 9.0, w: 2.5, h: 6.0, role: "secondary" },
  { x: 6.25, y: 5.5, w: 2.5, h: 13.0, role: "primary" },
  { x: 10.75, y: 2.0, w: 2.5, h: 20.0, role: "primary" },
  { x: 15.25, y: 5.5, w: 2.5, h: 13.0, role: "primary" },
  { x: 19.5, y: 9.0, w: 2.5, h: 6.0, role: "secondary" },
];

// Canonical half-block Roboto Mono wordmark rows for "up.audio"
const WORDMARK_ROWS = [
  { up: "           ", dot: "  ", audio: "                █ ▀      " },
  { up: "█   █ █▀▀▀▄", dot: "  ", audio: " ▀▀▀▄ █   █ ▄▀▀▀█ █ ▄▀▀▀▄" },
  { up: "█   █ █▄▄▄▀", dot: "  ", audio: "▄▀▀▀█ █   █ █   █ █ █   █" },
  { up: "▀▄▄▄▀ █    ", dot: "██", audio: "▀▄▄▄█ ▀▄▄▄▀ ▀▄▄▄█ █ ▀▄▄▄▀" },
];

function renderEmblemRects(primaryFill, secondaryFill, scale = 1, ox = 0, oy = 0, rx = 0.6) {
  return EMBLEM_BARS.map((b) => {
    const fill = b.role === "primary" ? primaryFill : secondaryFill;
    const x = (ox + b.x * scale).toFixed(2);
    const y = (oy + b.y * scale).toFixed(2);
    const w = (b.w * scale).toFixed(2);
    const h = (b.h * scale).toFixed(2);
    const r = (rx * scale).toFixed(2);
    return `  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" />`;
  }).join("\n");
}

function buildReadmeLogoSvg({ bg, primary, secondary }) {
  const ys = [30.0, 45.6, 61.2, 76.8];
  const wordmarkTexts = WORDMARK_ROWS.map((row, idx) => {
    const y = ys[idx].toFixed(1);
    return [
      `  <text x="116" y="${y}" fill="${primary}" xml:space="preserve">${row.up}</text>`,
      `  <text x="231.2" y="${y}" fill="${secondary}" xml:space="preserve">${row.dot}</text>`,
      `  <text x="260.0" y="${y}" fill="${primary}" xml:space="preserve">${row.audio}</text>`,
    ].join("\n");
  }).join("\n");

  // Emblem scaled 2.8x (67.2 x 67.2) centered vertically at y = 16.4, x = 24
  const emblem = renderEmblemRects(primary, secondary, 2.8, 24, 16.4, 0.5);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 532 100" width="532" height="100" role="img" aria-label="up.audio">
  <defs>
    <style>@import url('https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;500;700&amp;display=swap'); text { font-family: 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 16px; font-weight: 700; white-space: pre; }</style>
  </defs>
  <rect width="532" height="100" fill="${bg}" />
${emblem}
${wordmarkTexts}
</svg>
`;
}

function buildFaviconSvg() {
  const bars = EMBLEM_BARS.map((b) => {
    const cls = b.role === "primary" ? "bar-p" : "bar-s";
    return `  <rect class="${cls}" x="${(12 + b.x * 1.6667).toFixed(2)}" y="${(12 + b.y * 1.6667).toFixed(2)}" width="${(b.w * 1.6667).toFixed(2)}" height="${(b.h * 1.6667).toFixed(2)}" rx="1.2" />`;
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="up.audio">
  <style>
    .bg { fill: #ffffff; stroke: #e4e4e7; stroke-width: 2; }
    .bar-p { fill: #0a0a0a; }
    .bar-s { fill: #71717a; }
    @media (prefers-color-scheme: dark) {
      .bg { fill: #0a0a0a; stroke: #27272a; stroke-width: 2; }
      .bar-p { fill: #ffffff; }
      .bar-s { fill: #8c8c8c; }
    }
  </style>
  <rect class="bg" x="1" y="1" width="62" height="62" rx="14" />
${bars}
</svg>
`;
}

function buildTouchIconSvg() {
  const bars = renderEmblemRects("#ffffff", "#8c8c8c", 4.6, 34.8, 34.8, 0.7);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
  <rect width="180" height="180" fill="#000000" />
${bars}
</svg>`;
}

function buildOgImageHtml() {
  const emblem = renderEmblemRects("#ffffff", "#8c8c8c", 4.8, 0, 0, 0.55);
  const ys = [26.0, 50.0, 74.0, 98.0];
  const wordmarkTexts = WORDMARK_ROWS.map((row, idx) => {
    const y = ys[idx].toFixed(1);
    return [
      `<text x="148" y="${y}" fill="#ffffff" xml:space="preserve">${row.up}</text>`,
      `<text x="328" y="${y}" fill="#8c8c8c" xml:space="preserve">${row.dot}</text>`,
      `<text x="372" y="${y}" fill="#ffffff" xml:space="preserve">${row.audio}</text>`,
    ].join("\n");
  }).join("\n");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&family=Roboto+Mono:wght@500;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; background: #000000; color: #ffffff; overflow: hidden; }
  .frame {
    width: 1200px;
    height: 630px;
    padding: 88px 96px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #000000;
    border-top: 2px solid #262626;
  }
  .kicker {
    font-family: 'Roboto Mono', monospace;
    font-size: 18px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #a1a1aa;
  }
  .brand-lockup {
    margin-top: 28px;
  }
  .brand-lockup svg text {
    font-family: 'Roboto Mono', monospace;
    font-size: 25px;
    font-weight: 700;
    white-space: pre;
  }
  .lead {
    margin-top: 36px;
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 32px;
    font-weight: 500;
    line-height: 1.38;
    color: #d4d4d8;
    max-width: 920px;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 28px;
    border-top: 1px solid #262626;
    font-family: 'Roboto Mono', monospace;
    font-size: 18px;
    color: #a1a1aa;
  }
  .footer strong {
    color: #ffffff;
    font-weight: 700;
  }
</style>
</head>
<body>
  <div class="frame">
    <div>
      <div class="kicker">upkg Official Package</div>
      <div class="brand-lockup">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 118" width="820" height="118">
          <g transform="translate(0, 2)">
            ${emblem}
          </g>
          ${wordmarkTexts}
        </svg>
      </div>
      <p class="lead">Audio DSP, synthesis, filters, spectral analysis, studio effects, and WAV/AU codecs compiled to native code with LLVM 18.</p>
    </div>
    <div class="footer">
      <span><strong>audio.uplang.dev</strong></span>
      <span>upkg add up.audio</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderPngs() {
  const pwCandidates = [
    process.env.PLAYWRIGHT_PATH,
    "/tmp/pw-runner/node_modules/playwright/index.mjs",
  ].filter(Boolean);
  let pw = null;
  for (const cand of pwCandidates) {
    if (fs.existsSync(cand)) {
      pw = await import(pathToFileURL(cand).href);
      break;
    }
  }
  if (!pw) {
    pw = await import("playwright");
  }
  const browser = await pw.chromium.launch({ headless: true });
  try {
    // 1. apple-touch-icon.png (180x180)
    const pIcon = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 });
    await pIcon.setContent(
      `<!doctype html><html><body style="margin:0;padding:0;background:#000;overflow:hidden;">${buildTouchIconSvg()}</body></html>`
    );
    await pIcon.screenshot({ path: path.join(webPublicDir, "apple-touch-icon.png"), type: "png" });
    await pIcon.close();

    // 2. og-image.png (1200x630)
    const pOg = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await pOg.setContent(buildOgImageHtml(), { waitUntil: "networkidle" });
    await pOg.evaluate(() => document.fonts && document.fonts.ready);
    await pOg.screenshot({ path: path.join(webPublicDir, "og-image.png"), type: "png" });
    await pOg.close();
  } finally {
    await browser.close();
  }
}

async function main() {
  fs.mkdirSync(docsAssetsDir, { recursive: true });
  fs.mkdirSync(webPublicDir, { recursive: true });

  fs.writeFileSync(
    path.join(docsAssetsDir, "logo_dark.svg"),
    buildReadmeLogoSvg({ bg: "#000000", primary: "#ffffff", secondary: "#8c8c8c" }),
    "utf8"
  );
  fs.writeFileSync(
    path.join(docsAssetsDir, "logo_light.svg"),
    buildReadmeLogoSvg({ bg: "#ffffff", primary: "#0a0a0a", secondary: "#6e6e6e" }),
    "utf8"
  );
  fs.writeFileSync(path.join(webPublicDir, "favicon.svg"), buildFaviconSvg(), "utf8");

  await renderPngs();
  console.log("[brand] Generated logo_dark.svg, logo_light.svg, favicon.svg, apple-touch-icon.png, and og-image.png.");
}

main().catch((e) => {
  console.error("[brand] fatal:", e);
  process.exit(1);
});
