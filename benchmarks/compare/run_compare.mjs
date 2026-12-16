#!/usr/bin/env node
// Cross-language benchmark harness for up.audio vs C++20, Rust, Go, and Java 21.
// Compiles every target with full production optimizations, verifies numerical
// checksums match across all 5 languages, and writes benchmarks/results.json +
// website/src/data/benchmarks.upx.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const compareDir = path.dirname(fileURLToPath(import.meta.url));
const benchDir = path.resolve(compareDir, "..");
const repoRoot = path.resolve(benchDir, "..");
const outDir = path.join(compareDir, ".bin");
fs.mkdirSync(outDir, { recursive: true });

const home = os.homedir();
const envPath = [
  path.join(home, ".cargo", "bin"),
  path.join(home, ".local", "bench-tools", "go", "bin"),
  path.join(home, ".local", "bench-tools", "jdk", "bin"),
  path.join(home, ".local", "bin"),
  process.env.PATH || "",
].join(":");
const runEnv = { ...process.env, PATH: envPath };

function runCmd(cmd, args, cwd = compareDir) {
  return execFileSync(cmd, args, { cwd, env: runEnv, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

function getVersion(cmd, args) {
  try {
    return runCmd(cmd, args).trim().split("\n")[0];
  } catch (e) {
    return (e.stderr || e.stdout || "").toString().trim().split("\n")[0] || "unknown";
  }
}

function parseOutput(stdout) {
  const res = {};
  for (const line of stdout.split("\n")) {
    if (!line.startsWith("BENCH|")) continue;
    const [, id, chkStr, timesStr] = line.trim().split("|");
    const times = timesStr.split(",").map(Number).sort((a, b) => a - b);
    const median = times[Math.floor(times.length / 2)];
    const p95 = times[Math.min(times.length - 1, Math.ceil(times.length * 0.95) - 1)];
    res[id] = {
      checksum: Number(chkStr),
      medianMs: Number(median.toFixed(4)),
      p95Ms: Number(p95.toFixed(4)),
      runs: times.length,
    };
  }
  return res;
}

const BENCH_META = [
  {
    id: "biquad_lowpass",
    title: "Biquad Lowpass IIR",
    category: "Filters",
    workload: "262,144 mono f64 samples at 44.1 kHz (Direct Form II Transposed)",
    unit: "MSamples/s",
    higherIsBetter: true,
    toMetric: (ms) => (262144 / 1e6) / (ms / 1000),
  },
  {
    id: "fir_64tap",
    title: "65-Tap Windowed-Sinc FIR",
    category: "Filters",
    workload: "65,536 mono f64 samples convolved with 65-tap Hamming sinc kernel",
    unit: "MSamples/s",
    higherIsBetter: true,
    toMetric: (ms) => (65536 / 1e6) / (ms / 1000),
  },
  {
    id: "stft_1024",
    title: "STFT 1024-pt Radix-2 FFT",
    category: "Spectral",
    workload: "65,536 samples, Hann 1024-pt FFT, hop 256 (253 frames)",
    unit: "us/frame",
    higherIsBetter: false,
    toMetric: (ms) => (ms * 1000) / 253,
  },
  {
    id: "synth_fm_ks",
    title: "Polyphonic FM + Karplus-Strong",
    category: "Synthesis",
    workload: "4 voice FM chord (1.0 s) + plucked string (1.0 s) at 44.1 kHz",
    unit: "x RT",
    higherIsBetter: true,
    toMetric: (ms) => 2.0 / (ms / 1000),
  },
  {
    id: "wav_16bit_io",
    title: "WAV 16-Bit PCM Roundtrip",
    category: "Codecs",
    workload: "262,144 samples RIFF WAV 16-bit encode + decode",
    unit: "MSamples/s",
    higherIsBetter: true,
    toMetric: (ms) => (262144 / 1e6) / (ms / 1000),
  },
];

console.log("[compare] Compiling all 5 targets with production optimizations...");

// 1. up -O3 (compile from benchmarks/ so `import mod` resolves ../src/mod.up)
const upBin = path.join(outDir, "bench_up");
const tmpUp = path.join(benchDir, ".tmp_bench_compare_up.up");
fs.copyFileSync(path.join(compareDir, "bench_up.up"), tmpUp);
try {
  runCmd("up", ["build", "-O3", "--no-cache", "-o", upBin, tmpUp], repoRoot);
} finally {
  fs.rmSync(tmpUp, { force: true });
}

// 2. C++20 -O3 -march=native
const cppBin = path.join(outDir, "bench_cpp");
runCmd("c++", ["-O3", "-march=native", "-std=c++20", "bench_cpp.cpp", "-o", cppBin, "-lm"]);

// 3. Rust -C opt-level=3 -C target-cpu=native
const rustBin = path.join(outDir, "bench_rust");
runCmd("rustc", ["-C", "opt-level=3", "-C", "target-cpu=native", "bench_rust.rs", "-o", rustBin]);

// 4. Go
const goBin = path.join(outDir, "bench_go");
runCmd("go", ["build", "-o", goBin, "bench_go.go"]);

// 5. Java 21
runCmd("javac", ["-d", outDir, "BenchJava.java"]);

console.log("[compare] Running benchmarks...");
const upRaw = parseOutput(runCmd(upBin, []));
const cppRaw = parseOutput(runCmd(cppBin, []));
const rustRaw = parseOutput(runCmd(rustBin, []));
const goRaw = parseOutput(runCmd(goBin, []));
const javaRaw = parseOutput(runCmd("java", ["-cp", outDir, "BenchJava"]));

// Verify deterministic numerical checksums across all 5 languages
const langs = [
  { key: "up", label: "up.audio", data: upRaw },
  { key: "cpp", label: "C++20", data: cppRaw },
  { key: "rust", label: "Rust", data: rustRaw },
  { key: "go", label: "Go", data: goRaw },
  { key: "java", label: "Java 21", data: javaRaw },
];

for (const meta of BENCH_META) {
  const ref = upRaw[meta.id].checksum;
  for (const l of langs) {
    const chk = l.data[meta.id].checksum;
    const relErr = Math.abs(chk - ref) / Math.max(1.0, Math.abs(ref));
    if (relErr > 1e-4) {
      throw new Error(
        `Checksum mismatch for ${meta.id} (${l.label}): got ${chk}, expected ${ref} (relErr=${relErr})`
      );
    }
  }
}
console.log("[compare] All numerical checksums verified within 1e-4 relative tolerance.");

const cpuModel = os.cpus()[0]?.model?.trim() || "Unknown CPU";
const results = {
  generatedAt: new Date().toISOString(),
  environment: {
    os: `${os.type()} ${os.release()} ${os.arch()}`,
    cpu: cpuModel,
    cores: os.cpus().length,
    warmupNative: 3,
    warmupJvm: 10,
    timedRuns: 11,
    compilers: {
      up: `${getVersion("up", ["version"])} (-O3, embedded libLLVM 18 + lld 18)`,
      cpp: `${getVersion("c++", ["--version"])} (-O3 -march=native -std=c++20)`,
      rust: `${getVersion("rustc", ["--version"])} (-C opt-level=3 -C target-cpu=native)`,
      go: `${getVersion("go", ["version"])} (go build)`,
      java: `${getVersion("java", ["-version"])} (HotSpot C2 JIT, 10 warmup runs)`,
    },
  },
  benchmarks: BENCH_META.map((m) => {
    const entry = {
      id: m.id,
      title: m.title,
      category: m.category,
      workload: m.workload,
      unit: m.unit,
      higherIsBetter: m.higherIsBetter,
      checksum: Number(upRaw[m.id].checksum.toFixed(4)),
      metrics: {},
      speedupVs: {},
    };
    const upVal = Number(m.toMetric(upRaw[m.id].medianMs).toFixed(2));
    for (const l of langs) {
      const r = l.data[m.id];
      const val = Number(m.toMetric(r.medianMs).toFixed(2));
      entry.metrics[l.key] = {
        value: val,
        medianMs: r.medianMs,
        p95Ms: r.p95Ms,
      };
      if (l.key !== "up") {
        const ratio = m.higherIsBetter ? upVal / val : val / upVal;
        entry.speedupVs[l.key] = Number(ratio.toFixed(2));
      }
    }
    return entry;
  }),
};

// Print readable summary table
console.log("\n=== Cross-Language Benchmark Results ===");
for (const b of results.benchmarks) {
  const m = b.metrics;
  console.log(
    `${b.id.padEnd(16)} | up: ${String(m.up.value).padStart(8)} ${b.unit.padEnd(10)} | ` +
    `C++: ${String(m.cpp.value).padStart(8)} (${b.speedupVs.cpp}x) | ` +
    `Rust: ${String(m.rust.value).padStart(8)} (${b.speedupVs.rust}x) | ` +
    `Go: ${String(m.go.value).padStart(8)} (${b.speedupVs.go}x) | ` +
    `Java: ${String(m.java.value).padStart(8)} (${b.speedupVs.java}x)`
  );
}

const resultsPath = path.join(benchDir, "results.json");
fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2) + "\n", "utf8");
console.log(`\n[compare] Wrote ${resultsPath}`);

const webBenchPath = path.join(repoRoot, "website", "src", "data", "benchmarks.upx");
const upxContent =
  "// Auto-generated by benchmarks/compare/run_compare.mjs — do not edit manually.\n" +
  `export const BENCHMARK_DATA = ${JSON.stringify(results, null, 4)}\n`;
fs.writeFileSync(webBenchPath, upxContent, "utf8");
console.log(`[compare] Synced ${webBenchPath}`);
