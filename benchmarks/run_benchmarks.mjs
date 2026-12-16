#!/usr/bin/env node
/**
 * Reproducible benchmark runner for up.audio.
 *
 * Compiles benchmarks/bench_audio.up with `up build -O3`, compiles
 * benchmarks/bench_c.c with `cc -O3 -lm`, runs benchmarks/bench_py.py
 * with Python 3, writes benchmarks/results.json, and syncs
 * website/src/data/benchmarks.upx.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const RESULTS_JSON = path.join(ROOT, "benchmarks", "results.json");
const WEB_BENCH = path.join(ROOT, "website", "src", "data", "benchmarks.upx");

const BENCH_META = [
  {
    id: "biquad_lowpass",
    category: "filters",
    label: "RBJ Biquad Lowpass",
    workload: "2.0 s mono @ 44.1 kHz (88,200 samples)",
    primaryMetric: "msps",
    unit: "MSamples/s",
    higherIsBetter: true,
  },
  {
    id: "fir_65tap",
    category: "filters",
    label: "FIR 65 Tap Lowpass",
    workload: "1.0 s mono @ 44.1 kHz (44,100 samples)",
    primaryMetric: "msps",
    unit: "MSamples/s",
    higherIsBetter: true,
  },
  {
    id: "fft_1024",
    category: "spectral",
    label: "Radix 2 FFT (1024 pt)",
    workload: "1024 point complex in-place FFT",
    primaryMetric: "us_frame",
    unit: "us/frame",
    higherIsBetter: false,
  },
  {
    id: "stft_2s",
    category: "spectral",
    label: "STFT Spectrogram",
    workload: "2.0 s mono, nFft=1024, hop=512 (171 frames)",
    primaryMetric: "us_frame",
    unit: "us/frame",
    higherIsBetter: false,
  },
  {
    id: "mfcc_2s",
    category: "spectral",
    label: "MFCC (40 Mel / 13 Coeff)",
    workload: "2.0 s mono, nFft=1024, hop=512 (171 frames)",
    primaryMetric: "us_frame",
    unit: "us/frame",
    higherIsBetter: false,
  },
  {
    id: "fm_poly4",
    category: "synthesis",
    label: "4 Voice FM Polyphony",
    workload: "4 note FM chord + ADSR, 2.0 s @ 44.1 kHz",
    primaryMetric: "rtf",
    unit: "x RT",
    higherIsBetter: true,
  },
  {
    id: "karplus_arp",
    category: "synthesis",
    label: "Karplus-Strong Pluck",
    workload: "4 note waveguide arpeggio, 2.0 s @ 44.1 kHz",
    primaryMetric: "rtf",
    unit: "x RT",
    higherIsBetter: true,
  },
  {
    id: "fx_chain",
    category: "fx",
    label: "Studio FX Chain",
    workload: "Delay + Reverb + Compressor + Limiter (2.0 s)",
    primaryMetric: "rtf",
    unit: "x RT",
    higherIsBetter: true,
  },
  {
    id: "wav_encode16",
    category: "codecs",
    label: "WAV 16 Bit Encode",
    workload: "2.0 s stereo PCM (176,400 samples)",
    primaryMetric: "msps",
    unit: "MSamples/s",
    higherIsBetter: true,
  },
  {
    id: "wav_decode16",
    category: "codecs",
    label: "WAV 16 Bit Decode",
    workload: "2.0 s stereo PCM (176,400 samples)",
    primaryMetric: "msps",
    unit: "MSamples/s",
    higherIsBetter: true,
  },
  {
    id: "au_roundtrip",
    category: "codecs",
    label: "Sun/NeXT AU Roundtrip",
    workload: "2.0 s stereo big endian encode + decode",
    primaryMetric: "msps",
    unit: "MSamples/s",
    higherIsBetter: true,
  },
  {
    id: "eq_3band",
    category: "filters",
    label: "3 Band Parametric EQ",
    workload: "Low shelf + peaking + high shelf (2.0 s mono)",
    primaryMetric: "msps",
    unit: "MSamples/s",
    higherIsBetter: true,
  },
  {
    id: "yin_pitch",
    category: "spectral",
    label: "YIN Pitch Estimator",
    workload: "2048 sample CMND pitch search (80 to 1000 Hz)",
    primaryMetric: "us_frame",
    unit: "us/frame",
    higherIsBetter: false,
  },
];

function parseOutput(stdout) {
  const map = {};
  const meta = {};
  for (const line of stdout.split(/\r?\n/)) {
    if (line.startsWith("RESULT ")) {
      const parts = line.trim().split(/\s+/);
      const id = parts[1];
      const obj = {};
      for (const kv of parts.slice(2)) {
        const [k, v] = kv.split("=");
        obj[k] = Number(v);
      }
      map[id] = obj;
    } else if (line.startsWith("META ")) {
      for (const kv of line.trim().split(/\s+/).slice(1)) {
        const [k, v] = kv.split("=");
        meta[k] = Number(v);
      }
    }
  }
  return { map, meta };
}

function findUpBin() {
  const local = path.join(os.homedir(), ".local", "bin", "up");
  if (fs.existsSync(local)) return local;
  return "up";
}

function main() {
  const upBin = findUpBin();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-bench-"));
  const upOut = path.join(tmpDir, "bench_audio_up");
  const cOut = path.join(tmpDir, "bench_audio_c");

  console.log("Compiling up.audio benchmark (-O3)...");
  execFileSync(upBin, ["build", "-O3", "--no-cache", "-o", upOut, "benchmarks/bench_audio.up"], {
    cwd: ROOT,
    env: { ...process.env, UP_BACKEND: "embedded" },
    stdio: "inherit",
  });

  console.log("Compiling C99 baseline (-O3)...");
  execFileSync("cc", ["-O3", "-lm", "-o", cOut, "benchmarks/bench_c.c"], {
    cwd: ROOT,
    stdio: "inherit",
  });

  console.log("Running up -O3 benchmark...");
  const upRes = parseOutput(execFileSync(upOut, [], { cwd: ROOT, encoding: "utf8" }));

  console.log("Running C -O3 baseline...");
  const cRes = parseOutput(execFileSync(cOut, [], { cwd: ROOT, encoding: "utf8" }));

  console.log("Running Python 3.12 baseline...");
  const pyRes = parseOutput(execFileSync("python3", ["benchmarks/bench_py.py"], { cwd: ROOT, encoding: "utf8" }));

  const upVer = execFileSync(upBin, ["version"], { encoding: "utf8" }).trim();
  const pyVer = execFileSync("python3", ["-c", "import sys; print(sys.version.split()[0])"], { encoding: "utf8" }).trim();
  const cpus = os.cpus();
  const cpuModel = (cpus[0]?.model || "x86_64 CPU").trim();

  const items = BENCH_META.map((meta) => {
    const u = upRes.map[meta.id];
    const c = cRes.map[meta.id];
    const p = pyRes.map[meta.id];
    const upMs = u.avg_ms;
    const cMs = c.avg_ms;
    const pyMs = p.avg_ms;
    const speedupVsPy = Math.round((pyMs / upMs) * 10) / 10;
    const ratioVsC = Math.round((cMs / upMs) * 100) / 100;
    return {
      ...meta,
      up: u,
      c,
      python: p,
      speedupVsPython: speedupVsPy,
      efficiencyVsC: ratioVsC,
    };
  });

  const payload = {
    generatedAt: new Date().toISOString().slice(0, 10),
    environment: {
      cpu: cpuModel,
      cores: cpus.length,
      os: `${os.platform()} ${os.arch()}`,
      upVersion: `${upVer} (LLVM 18 embedded -O3)`,
      cCompiler: "C99 (Clang/Zig cc -O3)",
      pythonVersion: `Python ${pyVer} (pure stdlib)`,
      upRssMb: upRes.meta.rss_mb || 0,
      sampleRate: 44100,
    },
    benchmarks: items,
  };

  fs.writeFileSync(RESULTS_JSON, JSON.stringify(payload, null, 2) + "\n", "utf8");
  const upxContent =
    "// Auto-generated from benchmarks/results.json by benchmarks/run_benchmarks.mjs.\n" +
    `export const BENCHMARK_DATA = ${JSON.stringify(payload, null, 2)};\n`;
  fs.mkdirSync(path.dirname(WEB_BENCH), { recursive: true });
  fs.writeFileSync(WEB_BENCH, upxContent, "utf8");

  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log("\nSummary (up -O3 vs Python 3.12 and C -O3):");
  for (const b of items) {
    const uVal = b.up[b.primaryMetric];
    const cVal = b.c[b.primaryMetric];
    const pVal = b.python[b.primaryMetric];
    console.log(
      `  ${b.id.padEnd(16)} up=${String(uVal).padStart(8)} ${b.unit.padEnd(10)} | C=${String(cVal).padStart(8)} | Py=${String(pVal).padStart(8)} | ${b.speedupVsPython}x vs Py`
    );
  }
  console.log(`\nWrote ${RESULTS_JSON} and ${WEB_BENCH}`);
}

main();
