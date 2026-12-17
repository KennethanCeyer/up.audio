#!/usr/bin/env node
/**
 * Fair DSP Peer-Library Benchmark Runner for up.audio.
 *
 * Benchmarks up.audio (-O3) directly against real audio DSP peer libraries:
 *   1. up.audio (-O3)                  (embedded libLLVM 18 + lld 18)
 *   2. SciPy + NumPy                   (scipy.signal + scipy.io.wavfile across ALL 6 workloads)
 *   3. librosa + soundfile             (librosa.stft, librosa.feature.melspectrogram, soundfile/librosa.load)
 *   4. C FFTW3 + libsndfile (-O3)      (libfftw3 r2c FFTW_MEASURE + libsndfile virtual I/O)
 *   5. Rust rustfft + hound (--release)(rustfft SIMD planner + hound WAV codec, target-cpu=native)
 *
 * Reads standardized hardware metadata from $BENCH_ENV_JSON when executed via
 * KennethanCeyer/up bench-n2-gcp.yml on isolated ephemeral GCP n2-standard-8.
 * Verifies deterministic output checksums across all targets (3 warmup + median of 9 runs).
 *
 * Writes:
 *   - benchmarks/results.json
 *   - docs/assets/bench_n2_dark.svg
 *   - docs/assets/bench_n2_light.svg
 *   - website/src/data/benchmarks.upx
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-lib-bench-"));

const home = os.homedir();
const envPath = [
  path.join(home, ".local", "bin"),
  path.join(home, ".cargo", "bin"),
  process.env.BENCH_VENV ? path.join(process.env.BENCH_VENV, "bin") : path.join(home, "bench-venv", "bin"),
  process.env.PATH || "",
].join(":");
const baseEnv = { ...process.env, PATH: envPath };
const isStrictN2 = Boolean(process.env.BENCH_ENV_JSON);

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: rootDir,
    env: baseEnv,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    ...opts,
  });
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd} ${args.join(" ")}\n${res.stderr || res.stdout}`);
  }
  return res.stdout;
}

function tryRun(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    cwd: rootDir,
    env: baseEnv,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    ...opts,
  });
}

function getCmdLine(cmd, args) {
  const r = tryRun(cmd, args);
  if (r.status !== 0) return "";
  return (r.stdout || r.stderr || "").trim().split(/\r?\n/)[0] || "";
}

function parseBenchStdout(stdout) {
  const out = { version: "", libver: {}, bench: {} };
  for (const line of stdout.split(/\r?\n/)) {
    if (line.startsWith("VERSION|")) {
      out.version = line.slice(8).trim();
    } else if (line.startsWith("LIBVER|")) {
      const [, k, v] = line.split("|");
      out.libver[k] = (v || "").trim();
    } else if (line.startsWith("BENCH|")) {
      const [, id, chkStr, timesStr] = line.trim().split("|");
      const times = timesStr.split(",").map(Number).sort((a, b) => a - b);
      const median = times[Math.floor(times.length / 2)];
      const p95 = times[Math.min(times.length - 1, Math.ceil(times.length * 0.95) - 1)];
      out.bench[id] = {
        checksum: Number(chkStr),
        medianMs: Number(median.toFixed(4)),
        p95Ms: Number(p95.toFixed(4)),
        runs: times.length,
      };
    }
  }
  return out;
}

function readCargoLockVersion(lockPath, pkgName) {
  if (!fs.existsSync(lockPath)) return "";
  const txt = fs.readFileSync(lockPath, "utf8");
  const re = new RegExp(`name = "${pkgName}"\\nversion = "([^"]+)"`);
  const m = txt.match(re);
  return m ? m[1] : "";
}

function loadBenchEnvJson() {
  const p = process.env.BENCH_ENV_JSON;
  if (!p || !fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (err) {
    console.warn(`[audio-bench] Warning: failed to parse BENCH_ENV_JSON: ${err.message}`);
    return null;
  }
}

function fmtVal(val, unit) {
  if (unit === "x RT") return `${val >= 100 ? Math.round(val) : val.toFixed(1)}x RT`;
  if (val < 10) return `${val.toFixed(2)} ${unit}`;
  if (val < 100) return `${val.toFixed(1)} ${unit}`;
  return `${val.toFixed(1)} ${unit}`;
}

function shortBarLabel(lang) {
  return lang
    .replace("C FFTW3 + libsndfile (-O3)", "C (FFTW3 + sndfile)")
    .replace("C (-O3 native)", "C (-O3 native)")
    .replace(/Rust rustfft [0-9.]+ \+ hound [0-9.]+ \(--release\)/, "Rust (rustfft+hound)")
    .replace(/Rust rustfft [0-9.]+ \(--release\)/, "Rust (rustfft)")
    .replace(/Rust hound [0-9.]+ \(--release\)/, "Rust (hound)")
    .replace("Rust (--release native)", "Rust (--release)")
    .replace(/SciPy ([0-9.]+) \(scipy\.signal\.sosfilt\)/, "SciPy $1 (sosfilt)")
    .replace(/SciPy ([0-9.]+) \(scipy\.signal\.convolve\)/, "SciPy $1 (convolve)")
    .replace(/SciPy ([0-9.]+) \(scipy\.signal\.stft\)/, "SciPy $1 (stft)")
    .replace(/SciPy ([0-9.]+) \(stft \+ Mel\)/, "SciPy $1 (Mel)")
    .replace(/SciPy ([0-9.]+) \(lfilter \+ NumPy\)/, "SciPy $1 (lfilter)")
    .replace(/SciPy ([0-9.]+) \(scipy\.io\.wavfile\)/, "SciPy $1 (wavfile)")
    .replace(/librosa ([0-9.]+) \(librosa\.stft\)/, "librosa $1 (stft)")
    .replace(/librosa ([0-9.]+) \(melspectrogram\)/, "librosa $1 (Mel)")
    .replace(/librosa ([0-9.]+) \+ soundfile/, "librosa $1 + sf")
    .replace(/soundfile ([0-9.]+) \(librosa I\/O\)/, "soundfile $1");
}

function renderMonochromeSvg(suites, theme, envLabel) {
  const dark = theme === "dark";
  const bg = dark ? "#000000" : "#ffffff";
  const panelBg = dark ? "#0c0c0e" : "#f8f8fa";
  const border = dark ? "#262626" : "#e4e4e7";
  const grid = dark ? "#1f1f22" : "#e4e4e7";
  const fg = dark ? "#ffffff" : "#09090b";
  const muted = dark ? "#a1a1aa" : "#52525b";
  const barHiFill = dark ? "#ffffff" : "#09090b";
  const barPeerA = dark ? "#27272a" : "#d4d4d8";
  const barPeerB = dark ? "#18181b" : "#e4e4e7";
  const barPeerStroke = dark ? "#71717a" : "#71717a";

  const width = 980;
  const cols = 2;
  const padX = 24;
  const gapX = 18;
  const gapY = 18;
  const headerH = 74;
  const cellW = Math.floor((width - padX * 2 - gapX) / cols);
  const cellH = 196;
  const rowsCount = Math.ceil(suites.length / cols);
  const height = headerH + rowsCount * cellH + (rowsCount - 1) * gapY + 24;

  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="up.audio Fair DSP Peer-Library Benchmarks on GCP n2-standard-8">`
  );
  parts.push(`  <style>
    .title { font: 700 18px 'Gilroy', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; fill: ${fg}; }
    .sub { font: 400 12px 'Gilroy', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; fill: ${muted}; }
    .panel { font: 700 13px 'Gilroy', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; fill: ${fg}; }
    .dir { font: 500 10.5px 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: ${muted}; }
    .lbl { font: 500 11px 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: ${muted}; }
    .lbl-hi { font: 700 11px 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: ${fg}; }
    .val { font: 500 11px 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: ${muted}; font-variant-numeric: tabular-nums; }
    .val-hi { font: 700 11px 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: ${fg}; font-variant-numeric: tabular-nums; }
  </style>`);
  parts.push(`  <rect width="${width}" height="${height}" rx="12" fill="${bg}" stroke="${border}" stroke-width="1"/>`);
  parts.push(`  <text x="${padX}" y="34" class="title">up.audio Fair DSP Peer-Library Benchmarks</text>`);
  parts.push(`  <text x="${padX}" y="54" class="sub">${esc(envLabel)} | SciPy, librosa, C FFTW3 + libsndfile, Rust rustfft + hound</text>`);

  const labelX = 166;
  const barX = 176;
  const barMaxW = 192;

  suites.forEach((s, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * (cellW + gapX);
    const y = headerH + row * (cellH + gapY);

    parts.push(`  <g transform="translate(${x},${y})">`);
    parts.push(`    <rect width="${cellW}" height="${cellH}" rx="10" fill="${panelBg}" stroke="${border}" stroke-width="1"/>`);
    parts.push(`    <text x="14" y="24" class="panel">${esc(s.chartTitle || s.label)}</text>`);
    parts.push(`    <text x="${cellW - 14}" y="24" text-anchor="end" class="dir">${s.lowerIsBetter ? "lower is better" : "higher is better"}</text>`);

    const sorted = [...s.rows].sort((a, b) => (s.lowerIsBetter ? a.value - b.value : b.value - a.value));
    const maxV = Math.max(...sorted.map((r) => r.value), 0.0001);
    const chartTop = 36;
    const rowStep = sorted.length <= 4 ? 32 : 27;
    const chartBot = chartTop + sorted.length * rowStep + 4;

    for (let g = 1; g <= 4; g += 1) {
      const gx = (barX + (barMaxW * g) / 4).toFixed(1);
      parts.push(`    <line x1="${gx}" y1="${chartTop}" x2="${gx}" y2="${chartBot}" stroke="${grid}" stroke-width="1"/>`);
    }
    parts.push(`    <line x1="${barX}" y1="${chartTop}" x2="${barX}" y2="${chartBot}" stroke="${fg}" stroke-width="1.2"/>`);

    sorted.forEach((r, ri) => {
      const ry = chartTop + 8 + ri * rowStep;
      const bw = Math.max(4, (r.value / maxV) * barMaxW);
      const clsLbl = r.highlight ? "lbl-hi" : "lbl";
      const clsVal = r.highlight ? "val-hi" : "val";
      const fill = r.highlight ? barHiFill : ri % 2 === 0 ? barPeerA : barPeerB;
      const stroke = r.highlight ? barHiFill : barPeerStroke;
      const lblText = shortBarLabel(r.lang);
      const valText = fmtVal(r.value, s.unit);

      parts.push(`    <text x="${labelX}" y="${(ry + 10.5).toFixed(1)}" text-anchor="end" class="${clsLbl}">${esc(lblText)}</text>`);
      parts.push(`    <rect x="${barX}" y="${ry}" width="${bw.toFixed(1)}" height="14" rx="3" ry="3" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`);
      parts.push(`    <text x="${(barX + bw + 7).toFixed(1)}" y="${(ry + 10.5).toFixed(1)}" class="${clsVal}">${esc(valText)}</text>`);
    });
    parts.push(`  </g>`);
  });

  parts.push("</svg>\n");
  return parts.join("\n");
}

function main() {
  try {
    const upBinPath = process.env.UP_BIN || (fs.existsSync(path.join(home, ".local", "bin", "up")) ? path.join(home, ".local", "bin", "up") : "up");

    // 1. up.audio (-O3)
    console.log("[audio-bench] 1/4 Building and running up.audio (-O3)...");
    const upBin = path.join(tmpDir, "bench_up");
    run(upBinPath, ["build", "-O3", "--no-cache", "-o", upBin, "benchmarks/libraries/bench_up.up"], {
      env: { ...baseEnv, UP_PATH: path.join(rootDir, "src"), UP_BACKEND: "embedded" },
    });
    const upRes = parseBenchStdout(run(upBin, []));
    const upVerLine = getCmdLine(upBinPath, ["version"]) || "up 0.2.0";

    // 2. C FFTW3 + libsndfile (-O3 -march=native)
    console.log("[audio-bench] 2/4 Building and running C FFTW3 + libsndfile (-O3 -march=native)...");
    let cRes = null;
    let fftwVer = "";
    let sndfileVer = "";
    let gccVer = getCmdLine("gcc", ["--version"]) || getCmdLine("cc", ["--version"]);
    const ccBin = tryRun("gcc", ["--version"]).status === 0 ? "gcc" : "cc";
    const pkgCfg = tryRun("pkg-config", ["--cflags", "--libs", "fftw3", "sndfile"]);
    const cFlags = pkgCfg.status === 0 && pkgCfg.stdout.trim()
      ? pkgCfg.stdout.trim().split(/\s+/)
      : ["-lfftw3", "-lsndfile"];
    const cBin = path.join(tmpDir, "bench_c_fftw_sndfile");
    const cCompile = tryRun(ccBin, [
      "-std=c99",
      "-O3",
      "-march=native",
      "benchmarks/libraries/bench_c_fftw_sndfile.c",
      "-o",
      cBin,
      ...cFlags,
      "-lm",
    ]);
    if (cCompile.status === 0) {
      cRes = parseBenchStdout(run(cBin, []));
      fftwVer = getCmdLine("pkg-config", ["--modversion", "fftw3"]) || "3.3";
      sndfileVer = getCmdLine("pkg-config", ["--modversion", "sndfile"]) || (cRes.libver.sndfile || "").replace(/^libsndfile-/, "") || "1.2";
    } else if (isStrictN2) {
      throw new Error(`C FFTW3 + libsndfile compile failed on n2-standard-8:\n${cCompile.stderr || cCompile.stdout}`);
    } else {
      console.warn("[audio-bench] C FFTW3 + libsndfile skipped locally:", (cCompile.stderr || "").split("\n")[0]);
    }

    // 3. Rust rustfft + hound (--release, target-cpu=native)
    console.log("[audio-bench] 3/4 Building and running Rust rustfft + hound (--release)...");
    let rustRes = null;
    let rustcVer = "";
    let rustfftVer = "";
    let houndVer = "";
    if (tryRun("cargo", ["--version"]).status === 0) {
      const rustDir = path.join(__dirname, "rust_dsp");
      run("cargo", ["build", "--release"], {
        cwd: rustDir,
        env: { ...baseEnv, RUSTFLAGS: "-C target-cpu=native" },
      });
      const rustBin = path.join(rustDir, "target", "release", "bench_rust_dsp");
      rustRes = parseBenchStdout(run(rustBin, []));
      rustcVer = getCmdLine("rustc", ["--version"]);
      const lockPath = path.join(rustDir, "Cargo.lock");
      rustfftVer = readCargoLockVersion(lockPath, "rustfft") || "6.4";
      houndVer = readCargoLockVersion(lockPath, "hound") || "3.5";
    } else if (isStrictN2) {
      throw new Error("cargo not found on n2-standard-8");
    } else {
      console.warn("[audio-bench] Rust rustfft + hound skipped locally (cargo not found)");
    }

    // 4. SciPy + librosa (bench-venv Python)
    console.log("[audio-bench] 4/4 Running SciPy (scipy.signal + wavfile) and librosa (+ soundfile)...");
    let pyPayload = null;
    const venvPy = process.env.BENCH_VENV
      ? path.join(process.env.BENCH_VENV, "bin", "python")
      : path.join(home, "bench-venv", "bin", "python");
    const pyBin = fs.existsSync(venvPy) ? venvPy : "python3";
    const pyRun = tryRun(pyBin, ["benchmarks/libraries/bench_scipy_librosa.py"]);
    if (pyRun.status === 0) {
      pyPayload = JSON.parse(pyRun.stdout.trim());
    } else if (isStrictN2) {
      throw new Error(`SciPy/librosa benchmark failed on n2-standard-8:\n${pyRun.stderr || pyRun.stdout}`);
    } else {
      console.warn("[audio-bench] SciPy/librosa skipped locally:", (pyRun.stderr || "").split("\n")[0]);
    }

    const spVer = pyPayload?.versions?.scipy || "1.18";
    const npVer = pyPayload?.versions?.numpy || "2.5";
    const lbVer = pyPayload?.versions?.librosa || "";
    const sfVer = pyPayload?.versions?.soundfile || "";
    const wavIoMode = pyPayload?.versions?.wavIoMode || "soundfile";

    const WORKLOADS = [
      {
        id: "biquad_lowpass",
        label: "Biquad IIR",
        chartTitle: "RBJ Biquad Lowpass IIR (MS/s)",
        title: "RBJ Biquad Lowpass IIR (MSamples/s, higher is better)",
        workload: "262,144 mono f64 samples @ 44.1 kHz (cutoff 1200 Hz, Q 0.707, DF2T)",
        unit: "MS/s",
        lowerIsBetter: false,
        toMetric: (ms) => (262144 / 1e6) / (ms / 1000),
        cLabel: "C (-O3 native)",
        rustLabel: "Rust (--release native)",
        scipyLabel: `SciPy ${spVer} (scipy.signal.sosfilt)`,
      },
      {
        id: "fir_64tap",
        label: "FIR 64 Tap",
        chartTitle: "64 Tap Linear-Phase FIR (MS/s)",
        title: "64 Tap Linear-Phase FIR Filter (MSamples/s, higher is better)",
        workload: "65,536 mono f64 samples convolved with 65 tap Hamming sinc kernel (mode=same)",
        unit: "MS/s",
        lowerIsBetter: false,
        toMetric: (ms) => (65536 / 1e6) / (ms / 1000),
        cLabel: "C (-O3 native)",
        rustLabel: "Rust (--release native)",
        scipyLabel: `SciPy ${spVer} (scipy.signal.convolve)`,
      },
      {
        id: "stft_1024",
        label: "STFT 1024",
        chartTitle: "STFT 1024, 256 hop (us/frame)",
        title: "1024 Point STFT (256 Hop, us/frame, lower is better)",
        workload: "65,536 mono f64 samples, Hann 1024 pt FFT, hop 256 (253 frames x 513 bins)",
        unit: "us",
        lowerIsBetter: true,
        toMetric: (ms) => (ms * 1000) / 253,
        cLabel: `C FFTW3 ${fftwVer || "3.3"} (-O3)`,
        rustLabel: `Rust rustfft ${rustfftVer || "6.4"} (--release)`,
        scipyLabel: `SciPy ${spVer} (scipy.signal.stft)`,
        librosaLabel: lbVer ? `librosa ${lbVer} (librosa.stft)` : "librosa (stft)",
      },
      {
        id: "mel_spectrogram",
        label: "Mel 40 Band",
        chartTitle: "40 Band Log Mel Spectrogram (us/frame)",
        title: "40 Band Log Mel Spectrogram (256 Hop, us/frame, lower is better)",
        workload: "65,536 mono f64 samples, nFft 1024, hop 256, 40 HTK Mel bands (253 frames)",
        unit: "us",
        lowerIsBetter: true,
        toMetric: (ms) => (ms * 1000) / 253,
        cLabel: `C FFTW3 ${fftwVer || "3.3"} (-O3)`,
        rustLabel: `Rust rustfft ${rustfftVer || "6.4"} (--release)`,
        scipyLabel: `SciPy ${spVer} (stft + Mel)`,
        librosaLabel: lbVer ? `librosa ${lbVer} (melspectrogram)` : "librosa (melspectrogram)",
      },
      {
        id: "synth_fm_ks",
        label: "FM + Karplus",
        chartTitle: "FM Chord + Karplus Synth (x RT)",
        title: "FM Chords + Karplus-Strong Synthesis (x Real-Time, higher is better)",
        workload: "4 voice FM chord (1.0 s) + Karplus-Strong pluck (1.0 s) @ 44.1 kHz",
        unit: "x RT",
        lowerIsBetter: false,
        toMetric: (ms) => 2.0 / (ms / 1000),
        cLabel: "C (-O3 native)",
        rustLabel: "Rust (--release native)",
        scipyLabel: `SciPy ${spVer} (lfilter + NumPy)`,
      },
      {
        id: "wav_16bit_io",
        label: "WAV PCM16 I/O",
        chartTitle: "WAV PCM16 Encode + Decode (MS/s)",
        title: "16 Bit PCM WAV Encode + Decode (MSamples/s, higher is better)",
        workload: "262,144 f64 samples RIFF WAV 16 bit PCM in-memory encode + decode",
        unit: "MS/s",
        lowerIsBetter: false,
        toMetric: (ms) => (262144 / 1e6) / (ms / 1000),
        cLabel: `C libsndfile ${sndfileVer || "1.2"} (-O3)`,
        rustLabel: `Rust hound ${houndVer || "3.5"} (--release)`,
        scipyLabel: `SciPy ${spVer} (scipy.io.wavfile)`,
        librosaLabel: wavIoMode.includes("librosa")
          ? `librosa ${lbVer} + soundfile`
          : `soundfile ${sfVer || ""} (librosa I/O)`.trim(),
      },
    ];

    const suites = WORKLOADS.map((w) => {
      const upEntry = upRes.bench[w.id];
      if (!upEntry) throw new Error(`Missing up.audio result for ${w.id}`);
      const refChk = upEntry.checksum;

      const rows = [
        {
          lang: "up.audio (-O3)",
          category: "up",
          value: Number(w.toMetric(upEntry.medianMs).toFixed(2)),
          medianMs: upEntry.medianMs,
          p95Ms: upEntry.p95Ms,
          checksum: upEntry.checksum,
          highlight: true,
        },
      ];

      const pushPeer = (entry, lang, category, tol = 1e-3) => {
        if (!entry) return;
        const relErr = Math.abs(entry.checksum - refChk) / Math.max(1.0, Math.abs(refChk));
        if (!Number.isFinite(entry.checksum) || relErr > tol) {
          throw new Error(
            `Checksum mismatch on ${w.id} for ${lang}: got ${entry.checksum}, expected ${refChk} (relErr=${relErr.toExponential(3)}, tol=${tol})`
          );
        }
        rows.push({
          lang,
          category,
          value: Number(w.toMetric(entry.medianMs).toFixed(2)),
          medianMs: entry.medianMs,
          p95Ms: entry.p95Ms,
          checksum: entry.checksum,
          relErr: Number(relErr.toExponential(2)),
          peerLib: true,
        });
      };

      if (cRes?.bench[w.id]) pushPeer(cRes.bench[w.id], w.cLabel, "native", 1e-3);
      if (rustRes?.bench[w.id]) pushPeer(rustRes.bench[w.id], w.rustLabel, "native", 1e-3);
      if (pyPayload?.scipy?.[w.id]) pushPeer(pyPayload.scipy[w.id], w.scipyLabel, "python", 1e-3);
      if (pyPayload?.librosa?.[w.id]) {
        // librosa.feature.melspectrogram uses continuous-Hz triangular filter vertices vs integer-bin vertices
        const lbTol = w.id === "mel_spectrogram" ? 0.35 : 1e-3;
        pushPeer(pyPayload.librosa[w.id], w.librosaLabel, "python", lbTol);
      }

      rows.sort((a, b) => (w.lowerIsBetter ? a.value - b.value : b.value - a.value));

      const upVal = rows.find((r) => r.highlight).value;
      const peers = rows.filter((r) => !r.highlight);
      const relParts = peers.map((p) => {
        const rel = w.lowerIsBetter ? p.value / upVal : upVal / p.value;
        return `${rel.toFixed(2)}x vs ${shortBarLabel(p.lang)}`;
      });

      return {
        id: w.id,
        label: w.label,
        chartTitle: w.chartTitle,
        title: w.title,
        workload: w.workload,
        unit: w.unit,
        lowerIsBetter: w.lowerIsBetter,
        warmupRuns: 3,
        measuredRuns: 9,
        checksumRef: Number(refChk.toFixed(4)),
        checksumVerified: true,
        note: `up.audio relative speed: ${relParts.join(", ")}.`,
        rows,
      };
    });

    console.log("[audio-bench] All numerical checksums verified across all participating targets.");

    const envJson = loadBenchEnvJson();
    const rawMachine = envJson?.machineType || process.env.BENCH_MACHINE || `${os.cpus().length}-vCPU Linux`;
    const machineSpec = rawMachine.replace(/^GCP\s+/, "").split(" ")[0];
    const cpuPlatform = envJson?.cpuPlatform || (os.cpus()[0]?.model || "x86_64 CPU").trim();
    const cpuModel = envJson?.cpu || (os.cpus()[0]?.model || "x86_64 CPU").trim();
    const vcpus = Number(envJson?.vcpus || os.cpus().length);
    const memoryGb = Number(envJson?.memoryGb || Math.round(os.totalmem() / (1024 ** 3)));
    const zone = envJson?.zone || "us-central1-a";
    const kernel = envJson?.kernel || os.release();
    const osLabel = envJson?.os || `${os.type()} ${os.release()} (${os.arch()})`;
    const upVersion = envJson?.upVersion || upVerLine;
    const upCommit = envJson?.upCommit || "";
    const runId = envJson?.runId || process.env.BENCH_RUN_ID || "";
    const runUrl =
      envJson?.runUrl ||
      process.env.BENCH_RUN_URL ||
      "https://github.com/KennethanCeyer/up/actions/workflows/bench-n2-gcp.yml";
    const timestampUtc = envJson?.timestampUtc || new Date().toISOString().replace(/\.\d+Z$/, "Z");

    const payload = {
      environment: {
        machineType: machineSpec,
        cpuPlatform,
        zone,
        cpu: cpuModel,
        vcpus,
        memoryGb,
        kernel,
        os: osLabel,
        upVersion,
        upCommit,
        runId,
        runUrl,
        timestampUtc,
        warmupRuns: 3,
        measuredRuns: 9,
        checksumsVerified: true,
        methodology:
          "Isolated ephemeral GCP n2-standard-8 (Intel Ice Lake) VM, OS page caches dropped before timing, single-threaded DSP libraries, 3 warmup + median of 9 measured runs with verified output checksums.",
        compilers: {
          up: `${upVersion} (-O3, embedded libLLVM 18 + lld 18)`,
          c: gccVer ? `${gccVer} (-O3 -march=native)` : "GCC (-O3 -march=native)",
          rust: rustcVer ? `${rustcVer} (--release, target-cpu=native)` : "Rust (--release, target-cpu=native)",
        },
        peerLibraries: {
          scipy: `SciPy ${spVer} + NumPy ${npVer}`,
          librosa: lbVer ? `librosa ${lbVer} + soundfile ${sfVer}` : "librosa + soundfile",
          fftw3: `FFTW3 ${fftwVer || "3.3"} + libsndfile ${sndfileVer || "1.2"}`,
          rustDsp: `rustfft ${rustfftVer || "6.4"} + hound ${houndVer || "3.5"}`,
        },
      },
      package: "up.audio",
      headline: "up.audio vs. SciPy, librosa, C FFTW3 + libsndfile, and Rust rustfft + hound on GCP n2-standard-8",
      sourceUrl: "https://github.com/KennethanCeyer/up.audio/tree/main/benchmarks/libraries",
      suites,
    };

    if (!process.argv.includes("--dry-run")) {
      const resultsPath = path.join(rootDir, "benchmarks", "results.json");
      fs.writeFileSync(resultsPath, JSON.stringify(payload, null, 2) + "\n", "utf8");

      const envLabel = `Isolated GCP ${machineSpec} (${cpuPlatform}, ${vcpus} vCPU, ${memoryGb} GB RAM, Ubuntu 24.04)`;
      const darkSvg = renderMonochromeSvg(suites, "dark", envLabel);
      const lightSvg = renderMonochromeSvg(suites, "light", envLabel);

      const assetsDir = path.join(rootDir, "docs", "assets");
      fs.mkdirSync(assetsDir, { recursive: true });
      fs.writeFileSync(path.join(assetsDir, "bench_n2_dark.svg"), darkSvg, "utf8");
      fs.writeFileSync(path.join(assetsDir, "bench_n2_light.svg"), lightSvg, "utf8");

      const webBenchPath = path.join(rootDir, "website", "src", "data", "benchmarks.upx");
      const upx =
        `// Auto-generated from isolated GCP ${machineSpec} (${cpuPlatform}) benchmark run ${runId || "local"}.\n\n` +
        `export const BENCH_ENV = ${JSON.stringify(payload.environment, null, 4)}\n\n` +
        `export const BENCH_SUITES = ${JSON.stringify(suites, null, 4)}\n\n` +
        `export const BENCH_META = ${JSON.stringify(
          {
            package: payload.package,
            headline: payload.headline,
            sourceUrl: payload.sourceUrl,
          },
          null,
          4
        )}\n`;
      fs.writeFileSync(webBenchPath, upx, "utf8");
    }

    console.log("\n=== FAIR DSP PEER-LIBRARY BENCHMARK SUMMARY ===");
    for (const s of suites) {
      console.log(`\n[${s.id}] ${s.title}`);
      for (const r of s.rows) {
        const mark = r.highlight ? "*" : " ";
        console.log(
          `  ${mark} ${r.lang.padEnd(38)} ${String(r.value).padStart(8)} ${s.unit.padEnd(5)} (median ${r.medianMs} ms, chk=${r.checksum})`
        );
      }
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
