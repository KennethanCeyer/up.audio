#!/usr/bin/env node
// Verifies WAV binary integrity, zero bare Safari-hostile <audio controls> tags,
// and real headless-browser Web Audio playback/seeking/filtering on /, /examples, and /playground.
//
// Usage:
//   node scripts/verify-audio.mjs                     # test local dist/ behind hostile chunked server (no Range / no Content-Length)
//   node scripts/verify-audio.mjs --require-browser   # fail if Chromium binary is unavailable (used in CI)
//   node scripts/verify-audio.mjs --url https://audio.uplang.dev  # verify live production deployment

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
const staticOnly = argv.includes("--static-only");
const urlIdx = argv.indexOf("--url");
const liveBaseUrl = urlIdx >= 0 && argv[urlIdx + 1] ? argv[urlIdx + 1].replace(/\/+$/, "") : null;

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
  ".wav": "audio/x-wav", // intentionally mirrors GCP-GCS-CloudRun production MIME
};

function collectFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, ext));
    } else if (!ext || entry.name.endsWith(ext)) {
      out.push(full);
    }
  }
  return out.sort();
}

function validateWavFile(filePath) {
  const buf = fs.readFileSync(filePath);
  const rel = path.relative(rootDir, filePath);
  if (buf.length < 44) throw new Error(`${rel}: truncated WAV (${buf.length} bytes)`);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error(`${rel}: invalid RIFF/WAVE header`);
  }

  let audioFormat = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  let pos = 12;
  while (pos + 8 <= buf.length) {
    const id = buf.toString("ascii", pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === "fmt " && body + 16 <= buf.length) {
      audioFormat = buf.readUInt16LE(body);
      channels = buf.readUInt16LE(body + 2);
      sampleRate = buf.readUInt32LE(body + 4);
      bitsPerSample = buf.readUInt16LE(body + 14);
    } else if (id === "data") {
      dataOffset = body;
      dataSize = Math.min(size, buf.length - body);
      break;
    }
    pos = body + size + (size % 2);
  }

  if (dataOffset < 0) throw new Error(`${rel}: missing data chunk`);
  if (audioFormat !== 1 && audioFormat !== 3) {
    throw new Error(`${rel}: unsupported WAV format ${audioFormat}`);
  }
  if (channels < 1 || sampleRate < 8000 || bitsPerSample < 8) {
    throw new Error(`${rel}: invalid fmt metadata (${channels}ch, ${sampleRate}Hz, ${bitsPerSample}bit)`);
  }

  const stride = channels * (bitsPerSample / 8);
  const frames = Math.floor(dataSize / stride);
  const durSec = frames / sampleRate;
  if (!Number.isFinite(durSec) || durSec < 0.2) {
    throw new Error(`${rel}: invalid duration ${durSec}s`);
  }

  let peak = 0;
  if (audioFormat === 1 && bitsPerSample === 16) {
    for (let off = dataOffset; off + 2 <= dataOffset + dataSize; off += 2) {
      const v = Math.abs(buf.readInt16LE(off)) / 32768;
      if (v > peak) peak = v;
    }
  } else if (audioFormat === 3 && bitsPerSample === 32) {
    for (let off = dataOffset; off + 4 <= dataOffset + dataSize; off += 4) {
      const v = buf.readFloatLE(off);
      if (!Number.isFinite(v)) throw new Error(`${rel}: non-finite float32 sample`);
      if (Math.abs(v) > peak) peak = Math.abs(v);
    }
  } else {
    peak = 1;
  }

  if (peak < 0.01) {
    throw new Error(`${rel}: WAV audio appears silent (peak=${peak})`);
  }

  return { rel, channels, sampleRate, bitsPerSample, durSec: Number(durSec.toFixed(3)), peak: Number(peak.toFixed(4)) };
}

function checkLocalDistStatic() {
  if (!fs.existsSync(distDir)) {
    throw new Error(`dist/ not found at ${distDir}. Run npm run build first.`);
  }

  const wavFiles = collectFiles(distDir, ".wav");
  if (wavFiles.length < 9) {
    throw new Error(`Expected >= 9 WAV files in dist/, found ${wavFiles.length}`);
  }
  for (const wf of wavFiles) {
    validateWavFile(wf);
  }

  const htmlFiles = collectFiles(distDir, ".html");
  for (const hf of htmlFiles) {
    const html = fs.readFileSync(hf, "utf8");
    if (/<audio\b[^>]*\bcontrols\b/i.test(html)) {
      throw new Error(
        `${path.relative(rootDir, hf)}: contains bare <audio controls> element which fails on Safari/iOS without HTTP 206 Range support. Use WaveformAudioPlayer instead.`
      );
    }
    const wavRefs = [...html.matchAll(/["'](\/(?:demos|examples)\/[^"']+\.wav)["']/g)].map((m) => m[1]);
    for (const ref of wavRefs) {
      const target = path.join(distDir, ref.replace(/^\/+/, ""));
      if (!fs.existsSync(target)) {
        throw new Error(`${path.relative(rootDir, hf)}: references missing WAV asset ${ref}`);
      }
    }
  }

  const svgFiles = collectFiles(distDir, ".svg");
  const forbiddenPalette = ["#38bdf8", "#fb923c", "#34d399", "#0f172a"];
  for (const sf of svgFiles) {
    const svg = fs.readFileSync(sf, "utf8").toLowerCase();
    for (const hex of forbiddenPalette) {
      if (svg.includes(hex)) {
        throw new Error(`${path.relative(rootDir, sf)}: contains off-palette rainbow color ${hex}`);
      }
    }
  }

  console.log(`[verify-audio] Static check PASS: ${wavFiles.length} valid WAV binaries, ${svgFiles.length} monochrome SVGs, ${htmlFiles.length} HTML files free of bare <audio controls>.`);
}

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

// Hostile static server intentionally omitting Accept-Ranges, Content-Length, and HTTP 206
// to reproduce the exact GCP-GCS-CloudRun streaming headers that broke Safari/iOS & Chrome seeking.
function startHostileChunkedServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === "/") relPath = "/index.html";
      let filePath = path.join(distDir, relPath.replace(/^\/+/, ""));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!fs.existsSync(filePath)) {
        filePath = path.join(distDir, "404.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_MAP[ext] || "application/octet-stream";

      // Deliberately ignore req.headers.range, omit Accept-Ranges & Content-Length, force chunked 200.
      res.writeHead(200, {
        "Content-Type": mime,
        "Transfer-Encoding": "chunked",
        "Cache-Control": "no-store",
      });
      const stream = fs.createReadStream(filePath, { highWaterMark: 16384 });
      stream.pipe(res);
      stream.on("error", () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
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

async function runBrowserChecks(chromeBin, baseUrl) {
  const debugPort = 9300 + Math.floor(Math.random() * 500);
  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-chrome-"));
  let chromeStderr = "";
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      "--autoplay-policy=no-user-gesture-required",
      `--user-data-dir=${tmpProfileDir}`,
      `--remote-debugging-port=${debugPort}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );
  if (chrome.stderr) {
    chrome.stderr.on("data", (chunk) => {
      chromeStderr += chunk.toString("utf8");
      if (chromeStderr.length > 4000) chromeStderr = chromeStderr.slice(-4000);
    });
  }

  let ws = null;
  try {
    let wsUrl;
    try {
      wsUrl = await waitForPort(debugPort);
    } catch (err) {
      throw new Error(`${err.message}${chromeStderr ? `\nChrome stderr:\n${chromeStderr.trim()}` : ""}`);
    }
    ws = new WebSocket(wsUrl);
    let seq = 1;
    const pending = new Map();
    const runtimeErrors = [];
    const failedRequests = [];

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === "Runtime.exceptionThrown") {
        runtimeErrors.push(msg.params?.exceptionDetails?.text || JSON.stringify(msg.params));
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
        const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
        runtimeErrors.push(`console.error: ${text}`);
      } else if (msg.method === "Network.responseReceived" && msg.params?.response?.status >= 400) {
        failedRequests.push(`${msg.params.response.status} ${msg.params.response.url}`);
      } else if (msg.method === "Network.loadingFailed" && !msg.params?.canceled) {
        failedRequests.push(`loadingFailed: ${msg.params.errorText} (${msg.params.type})`);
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

    const evalAsync = async (expression) => {
      const res = await send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        throw new Error(`Browser eval exception: ${JSON.stringify(res.exceptionDetails)}`);
      }
      return res.result?.value;
    };

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");

    const navigateAndWait = async (routePath, selector = ".audio-play-btn, .biquad-play-btn, .code-run-btn") => {
      await send("Page.navigate", { url: `${baseUrl}${routePath}` });
      await new Promise((r) => setTimeout(r, 800));
      const ready = await evalAsync(`(async () => {
        for (let i = 0; i < 60; i++) {
          const el = document.querySelector(${JSON.stringify(selector)});
          const hydrated = document.documentElement.getAttribute("data-hydrated") === "true"
            || (el && Object.keys(el).some((k) => k.startsWith("__reactProps")));
          if (document.readyState === "complete" && el && hydrated) return true;
          await new Promise(r => setTimeout(r, 150));
        }
        return false;
      })()`);
      if (!ready) throw new Error(`Page ${routePath} did not mount & hydrate expected controls (${selector})`);
    };

    const verifyCodeBlocksOnRoute = async (routePath, minRunnableCount, expectedSubstring) => {
      await navigateAndWait(routePath, ".code-run-btn");
      const rep = await evalAsync(`(async () => {
        const upBlocks = Array.from(document.querySelectorAll('.code-block[data-code-lang="up"]'));
        const runnableBtns = Array.from(document.querySelectorAll(".code-run-btn"));
        let allHaveRunBtn = upBlocks.length > 0;
        let allHaveVerified = upBlocks.length > 0;
        for (const blk of upBlocks) {
          if (!blk.querySelector(".code-run-btn")) allHaveRunBtn = false;
          if (!blk.querySelector(".code-output-verified .code-output-pre")) allHaveVerified = false;
        }
        const firstBlk = upBlocks[0];
        let initialOut = "";
        let liveOut = "";
        let liveTime = "";
        let hasRerun = false;
        let hasReset = false;
        let resetBackToVerified = false;
        if (firstBlk) {
          initialOut = firstBlk.querySelector(".code-output-verified .code-output-pre")?.textContent?.trim() || "";
          const runBtn = firstBlk.querySelector(".code-run-btn");
          runBtn.click();
          await new Promise(r => setTimeout(r, 120));
          liveOut = firstBlk.querySelector(".code-output-live .code-output-pre")?.textContent?.trim() || "";
          liveTime = firstBlk.querySelector(".code-output-live .code-output-time")?.textContent?.trim() || "";
          hasRerun = Boolean(firstBlk.querySelector(".code-rerun-btn"));
          const resetBtn = firstBlk.querySelector(".code-reset-btn");
          hasReset = Boolean(resetBtn);
          if (resetBtn) {
            resetBtn.click();
            await new Promise(r => setTimeout(r, 80));
            resetBackToVerified = Boolean(firstBlk.querySelector(".code-output-verified"));
          }
        }
        return {
          upBlockCount: upBlocks.length,
          runnableCount: runnableBtns.length,
          allHaveRunBtn,
          allHaveVerified,
          initialOut,
          liveOut,
          liveTime,
          hasRerun,
          hasReset,
          resetBackToVerified,
        };
      })()`);

      if (rep.upBlockCount < minRunnableCount || !rep.allHaveRunBtn || !rep.allHaveVerified) {
        throw new Error(`${routePath}: runnable CodeBlock check failed: ${JSON.stringify(rep)}`);
      }
      if (!rep.liveOut || (expectedSubstring && !rep.liveOut.includes(expectedSubstring))) {
        throw new Error(`${routePath}: live Run output mismatch (expected ${expectedSubstring}): ${JSON.stringify(rep)}`);
      }
      if (!rep.liveTime.includes("ms") || !rep.hasRerun || !rep.hasReset || !rep.resetBackToVerified) {
        throw new Error(`${routePath}: Re-run/Reset/elapsed ms check failed: ${JSON.stringify(rep)}`);
      }
      console.log(`[verify-audio] ${routePath} CodeBlock PASS: ${rep.upBlockCount}/${rep.upBlockCount} .up blocks have Run + verified output + Re-run/Reset (${rep.liveTime}).`);
    };

    // Helper script run inside browser to test all WaveformAudioPlayer cards on current route
    const testPlayersOnRoute = async (routePath, expectedMinCount) => {
      await navigateAndWait(routePath);
      const report = await evalAsync(`(async () => {
        const cards = Array.from(document.querySelectorAll(".audio-player-card"));
        const results = [];

        const waitState = async (card, target, ms = 6000) => {
          const end = Date.now() + ms;
          while (Date.now() < end) {
            const st = card.getAttribute("data-audio-state");
            if (st === target || st === "error") return st;
            await new Promise(r => setTimeout(r, 50));
          }
          return card.getAttribute("data-audio-state");
        };

        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const id = card.getAttribute("data-demo-id");
          const src = card.getAttribute("data-audio-src");
          const playBtn = card.querySelector(".audio-play-btn");
          const wave = card.querySelector(".audio-wave-wrap");

          playBtn.click();
          const playState = await waitState(card, "playing");
          await new Promise(r => setTimeout(r, 350));

          const durAfterPlay = Number(card.getAttribute("data-duration"));
          const timeAfterPlay = Number(card.getAttribute("data-current-time"));
          const errorText = card.querySelector(".audio-error-bar")?.textContent || null;

          // Verify single-active-player exclusivity when advancing past first track
          const prevStillPlaying = i > 0 ? cards[i - 1].getAttribute("data-audio-state") === "playing" : false;

          // Test waveform seek to ~50%
          const rect = wave.getBoundingClientRect();
          wave.dispatchEvent(new MouseEvent("click", {
            bubbles: true,
            clientX: rect.left + rect.width * 0.5,
            clientY: rect.top + rect.height * 0.5
          }));
          await new Promise(r => setTimeout(r, 200));
          const timeAfterSeek = Number(card.getAttribute("data-current-time"));
          const stateAfterSeek = card.getAttribute("data-audio-state");

          // Pause cleanly
          playBtn.click();
          await new Promise(r => setTimeout(r, 120));
          const stateAfterPause = card.getAttribute("data-audio-state");

          // On the first player of the route, also test keyboard shortcuts (Space, ArrowRight, ArrowLeft, M)
          // and pointer-drag scrubbing + aria-live announcement
          let uxCheck = null;
          if (i === 0) {
            wave.focus();
            wave.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
            const kPlayState = await waitState(card, "playing");
            await new Promise(r => setTimeout(r, 120));

            const beforeSeek = Number(card.getAttribute("data-current-time"));
            wave.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
            await new Promise(r => setTimeout(r, 80));
            const afterRight = Number(card.getAttribute("data-current-time"));

            wave.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
            await new Promise(r => setTimeout(r, 80));
            const afterLeft = Number(card.getAttribute("data-current-time"));

            wave.dispatchEvent(new KeyboardEvent("keydown", { key: "m", bubbles: true, cancelable: true }));
            await new Promise(r => setTimeout(r, 60));
            const mutedOn = card.getAttribute("data-muted");

            wave.dispatchEvent(new KeyboardEvent("keydown", { key: "m", bubbles: true, cancelable: true }));
            await new Promise(r => setTimeout(r, 60));
            const mutedOff = card.getAttribute("data-muted");

            // Pointer drag scrub from 25% -> 75%
            wave.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1, clientX: rect.left + rect.width * 0.25, clientY: rect.top + rect.height * 0.5 }));
            wave.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, button: 0, pointerId: 1, clientX: rect.left + rect.width * 0.75, clientY: rect.top + rect.height * 0.5 }));
            wave.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1, clientX: rect.left + rect.width * 0.75, clientY: rect.top + rect.height * 0.5 }));
            await new Promise(r => setTimeout(r, 120));
            const timeAfterDrag = Number(card.getAttribute("data-current-time"));

            // Space to pause
            wave.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
            await new Promise(r => setTimeout(r, 100));
            const kPauseState = card.getAttribute("data-audio-state");
            const liveText = card.querySelector('[aria-live="polite"]')?.textContent?.trim() || "";

            uxCheck = { kPlayState, beforeSeek, afterRight, afterLeft, mutedOn, mutedOff, timeAfterDrag, kPauseState, liveText };
          }

          results.push({
            id,
            src,
            playState,
            durAfterPlay,
            timeAfterPlay,
            timeAfterSeek,
            stateAfterSeek,
            stateAfterPause,
            prevStillPlaying,
            errorText,
            uxCheck,
          });
        }
        const skipLink = document.querySelector('a.wu-skip-link[href="#main-content"], a.skip-to-content[href="#main-content"]');
        const mainCount = document.querySelectorAll("main").length;
        const mainTarget = Boolean(document.getElementById("main-content"));
        const liveRegions = document.querySelectorAll('[aria-live="polite"]').length;
        return {
          count: cards.length,
          bareAudioCount: document.querySelectorAll("audio[controls]").length,
          hasSkipLink: Boolean(skipLink),
          mainCount,
          mainTarget,
          liveRegions,
          results,
        };
      })()`);

      if (report.bareAudioCount !== 0) {
        throw new Error(`${routePath}: found ${report.bareAudioCount} bare <audio controls> elements`);
      }
      if (!report.hasSkipLink || !report.mainTarget || report.mainCount !== 1) {
        throw new Error(`${routePath}: landmark/skip-link check failed (skip=${report.hasSkipLink}, mainTarget=${report.mainTarget}, mainCount=${report.mainCount})`);
      }
      if (report.liveRegions < expectedMinCount) {
        throw new Error(`${routePath}: expected >= ${expectedMinCount} aria-live="polite" regions, found ${report.liveRegions}`);
      }
      if (report.count < expectedMinCount) {
        throw new Error(`${routePath}: expected >= ${expectedMinCount} audio players, found ${report.count}`);
      }

      for (const r of report.results) {
        if (r.playState !== "playing") {
          throw new Error(`${routePath} [${r.id}]: failed to start playback (state=${r.playState}, err=${r.errorText})`);
        }
        if (!Number.isFinite(r.durAfterPlay) || r.durAfterPlay < 0.5) {
          throw new Error(`${routePath} [${r.id}]: invalid duration (${r.durAfterPlay})`);
        }
        if (!Number.isFinite(r.timeAfterPlay) || r.timeAfterPlay < 0.1) {
          throw new Error(`${routePath} [${r.id}]: playback clock did not advance (${r.timeAfterPlay}s)`);
        }
        if (r.prevStillPlaying) {
          throw new Error(`${routePath} [${r.id}]: previous track stayed playing simultaneously`);
        }
        const expectedMid = r.durAfterPlay * 0.5;
        if (
          r.stateAfterSeek !== "playing" ||
          r.timeAfterSeek < expectedMid * 0.65 ||
          r.timeAfterSeek > expectedMid * 1.45
        ) {
          throw new Error(
            `${routePath} [${r.id}]: seek failed (got ${r.timeAfterSeek}s, expected ~${expectedMid.toFixed(2)}s, state=${r.stateAfterSeek})`
          );
        }
        if (r.stateAfterPause !== "paused") {
          throw new Error(`${routePath} [${r.id}]: pause failed (state=${r.stateAfterPause})`);
        }
        if (r.uxCheck) {
          const u = r.uxCheck;
          if (u.kPlayState !== "playing" || u.kPauseState !== "paused") {
            throw new Error(`${routePath} [${r.id}]: keyboard Space play/pause failed (${JSON.stringify(u)})`);
          }
          if (!(u.afterRight > u.beforeSeek + 0.1) || !(u.afterLeft < u.afterRight)) {
            throw new Error(`${routePath} [${r.id}]: keyboard ArrowLeft/Right seek failed (${JSON.stringify(u)})`);
          }
          if (u.mutedOn !== "true" || u.mutedOff !== "false") {
            throw new Error(`${routePath} [${r.id}]: keyboard M mute toggle failed (${JSON.stringify(u)})`);
          }
          const expectedDrag = r.durAfterPlay * 0.75;
          if (u.timeAfterDrag < expectedDrag * 0.7 || u.timeAfterDrag > expectedDrag * 1.3) {
            throw new Error(`${routePath} [${r.id}]: pointer-drag waveform scrubbing failed (got ${u.timeAfterDrag}s, expected ~${expectedDrag.toFixed(2)}s)`);
          }
          if (!u.liveText) {
            throw new Error(`${routePath} [${r.id}]: aria-live="polite" announcement remained empty`);
          }
        }
      }
      console.log(`[verify-audio] ${routePath} PASS: ${report.results.length}/${report.results.length} audio players + keyboard/drag-scrub/a11y verified.`);
    };

    await testPlayersOnRoute("/", 4);
    await testPlayersOnRoute("/examples", 5);
    await testPlayersOnRoute("/playground", 4);
    await testPlayersOnRoute("/docs/quick-start", 1);
    await testPlayersOnRoute("/docs/biquad-filters", 1);

    // Verify monochrome bar tokens & zero drop shadows on / in both light and dark themes
    await navigateAndWait("/", ".eco-chart-panel");
    const themeTokensReport = await evalAsync(`(() => {
      const root = document.documentElement;
      const prev = root.getAttribute("data-theme");
      const read = (th) => {
        root.setAttribute("data-theme", th);
        const cs = getComputedStyle(root);
        const panel = document.querySelector(".eco-chart-panel");
        const code = document.querySelector(".code-block");
        return {
          barPrimary: cs.getPropertyValue("--bar-primary").trim().toLowerCase(),
          barSecondary: cs.getPropertyValue("--bar-secondary").trim().toLowerCase(),
          barTrack: cs.getPropertyValue("--bar-track").trim().toLowerCase(),
          panelShadow: panel ? getComputedStyle(panel).boxShadow : "none",
          codeShadow: code ? getComputedStyle(code).boxShadow : "none",
        };
      };
      const light = read("light");
      const dark = read("dark");
      if (prev) root.setAttribute("data-theme", prev);
      return { light, dark };
    })()`);
    if (
      themeTokensReport.light.barPrimary !== "#101216" ||
      themeTokensReport.light.barSecondary !== "#a1a1aa" ||
      themeTokensReport.light.barTrack !== "#f0f0f2" ||
      themeTokensReport.dark.barPrimary !== "#ffffff" ||
      themeTokensReport.dark.barSecondary !== "#52525b" ||
      themeTokensReport.dark.barTrack !== "#18181b" ||
      themeTokensReport.light.panelShadow !== "none" ||
      themeTokensReport.light.codeShadow !== "none"
    ) {
      throw new Error(`Monochrome design token check failed: ${JSON.stringify(themeTokensReport)}`);
    }
    console.log("[verify-audio] Theme tokens PASS: canonical light (#101216/#a1a1aa/#f0f0f2) & dark (#ffffff/#52525b/#18181b) monochrome tokens, zero shadows.");

    // Verify runnable CodeBlocks with Run + verified output + Re-run + Reset across ALL routes
    await verifyCodeBlocksOnRoute("/", 1, "wrote bytes:");
    await verifyCodeBlocksOnRoute("/examples", 1, "wav_bytes:");
    await verifyCodeBlocksOnRoute("/playground", 2, "filtered.wav rmsDb:");
    await verifyCodeBlocksOnRoute("/reference", 10, "0.1.0");
    await verifyCodeBlocksOnRoute("/benchmarks", 1, "frames:");

    // Verify Docs v2 inline Live Run button, Related Docs navigation, and live Synth preview on /docs/synthesis
    await verifyCodeBlocksOnRoute("/docs/synthesis", 1, "saw rmsDb:");
    await navigateAndWait("/docs/synthesis");
    const docsV2Report = await evalAsync(`(async () => {
      const runBtn = document.querySelector(".code-run-btn");
      let runOutputText = "";
      if (runBtn) {
        runBtn.click();
        await new Promise(r => setTimeout(r, 150));
        runOutputText = document.querySelector(".code-output-pre")?.textContent?.trim() || "";
      }
      const synthWidget = document.querySelector(".doc-live-widget[data-synth-state]");
      const synthPlayBtn = synthWidget?.querySelector(".audio-primary-btn");
      let synthPlayed = false;
      let synthStopped = false;
      if (synthPlayBtn) {
        synthPlayBtn.click();
        await new Promise(r => setTimeout(r, 200));
        synthPlayed = synthWidget.getAttribute("data-synth-state") === "playing";
        synthPlayBtn.click();
        await new Promise(r => setTimeout(r, 120));
        synthStopped = synthWidget.getAttribute("data-synth-state") === "idle";
      }
      const relatedCards = document.querySelectorAll(".doc-related-card").length;
      const tocLinks = document.querySelectorAll(".docs-toc-link").length;
      const sidebarBtns = document.querySelectorAll(".docs-sidebar .docs-nav-btn").length;
      return { runOutputText, synthPlayed, synthStopped, relatedCards, tocLinks, sidebarBtns };
    })()`);

    if (!docsV2Report.runOutputText || !docsV2Report.runOutputText.includes("saw rmsDb:")) {
      throw new Error(`/docs/synthesis inline CodeBlock Run failed: ${JSON.stringify(docsV2Report)}`);
    }
    if (!docsV2Report.synthPlayed || !docsV2Report.synthStopped) {
      throw new Error(`/docs/synthesis InlineSynthPreview play/stop failed: ${JSON.stringify(docsV2Report)}`);
    }
    if (docsV2Report.relatedCards < 2 || docsV2Report.tocLinks < 3 || docsV2Report.sidebarBtns < 20) {
      throw new Error(`/docs/synthesis navigation/related check failed: ${JSON.stringify(docsV2Report)}`);
    }
    console.log(`[verify-audio] /docs/synthesis PASS: inline Live Run, Live Web Audio Synth preview, ${docsV2Report.relatedCards} related docs, ${docsV2Report.tocLinks} ToC links, ${docsV2Report.sidebarBtns} sidebar links verified.`);

    // Re-navigate to /playground to verify Live Biquad Filter Explorer
    await navigateAndWait("/playground");

    // Also verify Live Biquad Filter Explorer on /playground
    const biquadReport = await evalAsync(`(async () => {
      const studio = document.querySelector(".biquad-studio");
      const btn = studio.querySelector(".biquad-play-btn");
      const waitState = async (target, ms = 6000) => {
        const end = Date.now() + ms;
        while (Date.now() < end) {
          const st = studio.getAttribute("data-biquad-state");
          if (st === target || st === "error") return st;
          await new Promise(r => setTimeout(r, 50));
        }
        return studio.getAttribute("data-biquad-state");
      };

      btn.click();
      const firstState = await waitState("playing");
      await new Promise(r => setTimeout(r, 250));
      const dur = Number(studio.getAttribute("data-duration"));

      // Switch track to FM Chords while playing
      const fmBtn = Array.from(studio.querySelectorAll("button")).find(b => b.textContent.trim() === "FM Chords");
      if (fmBtn) fmBtn.click();
      await new Promise(r => setTimeout(r, 150));
      const switchState = await waitState("playing");
      const switchedSrc = studio.getAttribute("data-audio-src");

      // Pause
      btn.click();
      await new Promise(r => setTimeout(r, 120));
      const pauseState = studio.getAttribute("data-biquad-state");

      return { firstState, dur, switchState, switchedSrc, pauseState };
    })()`);

    if (biquadReport.firstState !== "playing" || !Number.isFinite(biquadReport.dur) || biquadReport.dur < 1.0) {
      throw new Error(`/playground BiquadExplorer failed initial play: ${JSON.stringify(biquadReport)}`);
    }
    if (biquadReport.switchState !== "playing" || !String(biquadReport.switchedSrc).includes("fm_chords.wav")) {
      throw new Error(`/playground BiquadExplorer failed live track switch: ${JSON.stringify(biquadReport)}`);
    }
    if (biquadReport.pauseState !== "paused") {
      throw new Error(`/playground BiquadExplorer failed pause: ${JSON.stringify(biquadReport)}`);
    }
    console.log(`[verify-audio] /playground BiquadExplorer PASS: live Web Audio Biquad playback, track switch, and pause verified.`);

    if (runtimeErrors.length > 0) {
      throw new Error(`Browser console/runtime errors detected:\n${runtimeErrors.join("\n")}`);
    }
    if (failedRequests.length > 0) {
      throw new Error(`Failed HTTP requests detected:\n${failedRequests.join("\n")}`);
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
  if (!liveBaseUrl) {
    checkLocalDistStatic();
    if (staticOnly) return;
  }

  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    if (requireBrowser || liveBaseUrl) {
      throw new Error("Chromium binary not found (set CHROME_BIN or install Chromium/Playwright).");
    }
    console.log("[verify-audio] Skipping headless browser check (no local Chromium found; pass --require-browser in CI).");
    return;
  }

  if (liveBaseUrl) {
    console.log(`[verify-audio] Running live browser E2E audio check against ${liveBaseUrl} via ${chromeBin}`);
    await runBrowserChecks(chromeBin, liveBaseUrl);
    console.log(`[verify-audio] LIVE E2E PASS: all audio players verified on ${liveBaseUrl}`);
    return;
  }

  const { server, baseUrl } = await startHostileChunkedServer();
  try {
    console.log(`[verify-audio] Running headless browser E2E against hostile chunked server (${baseUrl}) via ${chromeBin}`);
    await runBrowserChecks(chromeBin, baseUrl);
    console.log("[verify-audio] FULL E2E PASS: all audio examples play, seek, filter, and pause cleanly even without HTTP 206 Range / Content-Length.");
  } finally {
    await new Promise((r) => server.close(r));
  }
}

main().catch((err) => {
  console.error("[verify-audio] FAIL:", err && err.message ? err.message : err);
  process.exit(1);
});
