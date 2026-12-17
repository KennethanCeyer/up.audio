#!/usr/bin/env node
// Syncs runnable up.audio (+ up.plot) examples into website/public/examples/ and website/src/data/examples.upx.
// Modes:
//   node scripts/sync-examples.mjs          # sync SVGs, WAVs, outputs, and examples.upx from current examples/
//   node scripts/sync-examples.mjs --run    # install up.plot dep, run all 6 examples with -O3, then sync
//   node scripts/sync-examples.mjs --check  # verify zero raw <svg> in examples/**/*.up and website sync parity

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const examplesDir = path.join(rootDir, "examples");
const webPublicExamplesDir = path.join(rootDir, "website", "public", "examples");
const webDataPath = path.join(rootDir, "website", "src", "data", "examples.upx");

const EXAMPLES = [
  {
    id: "01_fm_chords",
    category: "FM Chords",
    name: "Polyphonic FM Electric Piano",
    summary: "Synthesize a 4 chord 2 operator FM progression through chorus, reverb, and limiter.",
    platforms: ["FM", "Chorus", "WAV"],
    thumbBase: "waveform",
    audioFile: "fm_chords.wav",
    extraAssets: [],
    usesPlot: false
  },
  {
    id: "02_karplus_pluck",
    category: "Karplus Pluck",
    name: "Plucked String Arpeggio",
    summary: "Physical modeling Karplus-Strong notes panned across an AudioMixer with delay.",
    platforms: ["Pluck", "Mixer", "WAV"],
    thumbBase: "waveform",
    audioFile: "karplus_arp.wav",
    extraAssets: [],
    usesPlot: false
  },
  {
    id: "03_moog_synth",
    category: "Moog Synth",
    name: "Resonant 4 Pole Ladder Bass",
    summary: "Detuned PolyBLEP sawtooth bassline shaped by an ADSR and Moog ladder lowpass.",
    platforms: ["PolyBLEP", "Moog", "WAV"],
    thumbBase: "waveform",
    audioFile: "moog_synth.wav",
    extraAssets: [],
    usesPlot: false
  },
  {
    id: "04_studio_fx_chain",
    category: "Studio FX",
    name: "Dry vs Wet Mastering Chain",
    summary: "Compare dry synth chords against 3 band EQ, stereo flanger, reverb, and limiter.",
    platforms: ["EQ", "Flanger", "WAV"],
    thumbBase: "waveform",
    audioFile: "fx_showcase.wav",
    extraAssets: [],
    usesPlot: false
  },
  {
    id: "05_spectral_analysis",
    category: "Spectral MIR",
    name: "Mel Spectrogram and YIN Pitch",
    summary: "Compute STFT, 40 band Mel spectrogram SVG, 13 coefficient MFCC, and YIN pitch.",
    platforms: ["STFT", "MFCC", "YIN"],
    thumbBase: "spectrogram",
    audioFile: null,
    extraAssets: [],
    usesPlot: false
  },
  {
    id: "06_codecs_and_mixer",
    category: "Codecs & Mixer",
    name: "WAV, Float32, AU, and .upaud",
    summary: "Bounce a 3 track AudioMixer stem to 4 native audio formats and chart sizes with up.plot.",
    platforms: ["WAV", "AU", ".upaud", "up.plot"],
    thumbBase: "codecs",
    audioFile: "mix_pcm16.wav",
    extraAssets: ["mix_float32.wav"],
    usesPlot: true
  }
];

function collectUpFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith(".")) continue;
      results.push(...collectUpFiles(full));
    } else if (entry.name.endsWith(".up")) {
      results.push(full);
    }
  }
  return results.sort();
}

const args = new Set(process.argv.slice(2));
const doRun = args.has("--run");
const doCheck = args.has("--check");
const upBin = process.env.UP_BIN || "up";

// 1. Guard: zero manual <svg> string building inside ANY examples/**/*.up file
for (const upFile of collectUpFiles(examplesDir)) {
  const code = fs.readFileSync(upFile, "utf8");
  const rel = path.relative(rootDir, upFile);
  if (code.includes("<svg")) {
    console.error(`[sync-examples] FAIL: ${rel} contains raw <svg> markup; use up.plot or up.audio renderers instead.`);
    process.exit(1);
  }
}

for (const ex of EXAMPLES) {
  const srcPath = path.join(examplesDir, ex.id, "main.up");
  const code = fs.readFileSync(srcPath, "utf8");
  if (ex.usesPlot && !/\b(?:import|from)\s+up\.plot\b/.test(code)) {
    console.error(`[sync-examples] FAIL: ${ex.id}/main.up must import up.plot for chart rendering.`);
    process.exit(1);
  }
}

// 2. Optional execution of all 6 examples at -O3
if (doRun) {
  console.log(`[sync-examples] Installing examples/ dependencies via \`${upBin} pkg install\`...`);
  const pkgRes = spawnSync(upBin, ["pkg", "install"], {
    cwd: examplesDir,
    stdio: "inherit"
  });
  if (pkgRes.status !== 0) {
    process.exit(pkgRes.status || 1);
  }

  for (const ex of EXAMPLES) {
    const relMain = `examples/${ex.id}/main.up`;
    console.log(`[sync-examples] Running ${upBin} run -O3 ${relMain}...`);
    const res = spawnSync(upBin, ["run", "-O3", relMain], {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 60000
    });
    if (res.status !== 0) {
      console.error(`[sync-examples] FAIL running ${relMain}:\n${res.stderr || res.stdout}`);
      process.exit(res.status || 1);
    }
    const outPath = path.join(examplesDir, ex.id, "output.txt");
    if (doCheck) {
      const expectedOut = fs.readFileSync(outPath, "utf8").trimEnd();
      if (res.stdout.trimEnd() !== expectedOut) {
        console.error(`[sync-examples] FAIL stdout mismatch for ${relMain}.\nExpected:\n${expectedOut}\nActual:\n${res.stdout.trimEnd()}`);
        process.exit(1);
      }
    } else {
      fs.writeFileSync(outPath, res.stdout, "utf8");
    }
    for (const variant of ["dark", "light"]) {
      const svgFile = path.join(examplesDir, ex.id, `${ex.thumbBase}_${variant}.svg`);
      const svg = fs.readFileSync(svgFile, "utf8");
      if (!svg.startsWith("<svg ") || !svg.includes("</svg>")) {
        console.error(`[sync-examples] FAIL invalid SVG generated: ${svgFile}`);
        process.exit(1);
      }
    }
  }
}

// 3. Build expected website/src/data/examples.upx content
const entries = EXAMPLES.map((ex) => {
  const code = fs.readFileSync(path.join(examplesDir, ex.id, "main.up"), "utf8").trimEnd();
  const output = fs.readFileSync(path.join(examplesDir, ex.id, "output.txt"), "utf8").trimEnd();
  return {
    id: ex.id,
    category: ex.category,
    name: ex.name,
    summary: ex.summary,
    platforms: ex.platforms,
    thumbDark: `/examples/${ex.id}/${ex.thumbBase}_dark.svg`,
    thumbLight: `/examples/${ex.id}/${ex.thumbBase}_light.svg`,
    audioSrc: ex.audioFile ? `/examples/${ex.id}/${ex.audioFile}` : null,
    runCmd: `up run -O3 examples/${ex.id}/main.up`,
    repoPath: `examples/${ex.id}/main.up`,
    href: `/examples#${ex.id}`,
    githubUrl: `https://github.com/KennethanCeyer/up.audio/tree/main/examples/${ex.id}`,
    code,
    output
  };
});

const expectedUpx =
  "// Auto-generated from runnable examples/*/main.up and verified stdout outputs.\n\n" +
  "export const SHOWCASE_EXAMPLES = " +
  JSON.stringify(entries, null, 4) +
  "\n";

function assetsFor(ex) {
  const list = [
    `${ex.thumbBase}_dark.svg`,
    `${ex.thumbBase}_light.svg`,
    "output.txt"
  ];
  if (ex.audioFile) list.push(ex.audioFile);
  for (const extra of ex.extraAssets) list.push(extra);
  return list;
}

if (doCheck) {
  const currentUpx = fs.readFileSync(webDataPath, "utf8");
  if (currentUpx !== expectedUpx) {
    console.error("[sync-examples] FAIL: website/src/data/examples.upx is out of sync. Run `node scripts/sync-examples.mjs`.");
    process.exit(1);
  }
  for (const ex of EXAMPLES) {
    for (const file of assetsFor(ex)) {
      const srcFile = path.join(examplesDir, ex.id, file);
      const dstFile = path.join(webPublicExamplesDir, ex.id, file);
      if (!fs.existsSync(dstFile) || !fs.readFileSync(srcFile).equals(fs.readFileSync(dstFile))) {
        console.error(`[sync-examples] FAIL: ${dstFile} is out of sync with ${srcFile}.`);
        process.exit(1);
      }
    }
  }
  console.log(`[sync-examples] OK: all ${EXAMPLES.length} examples contain 0 raw <svg>, 06_codecs_and_mixer uses up.plot, and website assets are in sync.`);
} else {
  for (const ex of EXAMPLES) {
    const dstDir = path.join(webPublicExamplesDir, ex.id);
    fs.mkdirSync(dstDir, { recursive: true });
    for (const file of assetsFor(ex)) {
      const srcFile = path.join(examplesDir, ex.id, file);
      const dstFile = path.join(dstDir, file);
      fs.copyFileSync(srcFile, dstFile);
    }
  }
  fs.writeFileSync(webDataPath, expectedUpx, "utf8");
  console.log(`[sync-examples] Synced ${EXAMPLES.length} examples (SVGs, WAVs, outputs, and website/src/data/examples.upx).`);
}
