#!/usr/bin/env node
/**
 * Exhaustive runnable snippet verifier for up.audio.
 *
 * Extracts every `up` code snippet across:
 *   - website/src/data/docs.upx
 *   - website/src/data/demos.upx
 *   - website/src/pages/HomePage.upx
 *   - website/src/components/BiquadExplorer.upx (all 5 filter topologies)
 *   - website/src/data/reference.upx (all @example snippets from src/*.up)
 *   - README.md
 *   - docs/GUIDE.md
 *
 * Compiles and executes each snippet against the real `up` toolchain (`up run`)
 * inside an isolated temporary directory, reporting any compile or runtime error.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SRC_DIR = path.join(ROOT, "src");

function extractMarkdownUpBlocks(relPath) {
  const full = path.join(ROOT, relPath);
  const text = fs.readFileSync(full, "utf8");
  const blocks = [];
  const re = /```up\r?\n([\s\S]*?)```/g;
  let m;
  let idx = 0;
  while ((m = re.exec(text)) !== null) {
    idx += 1;
    const line = text.slice(0, m.index).split("\n").length;
    blocks.push({
      id: `${relPath}#${idx} (L${line})`,
      source: relPath,
      code: m[1].trim(),
    });
  }
  return blocks;
}

function extractTemplateLiterals(relPath, propName) {
  const full = path.join(ROOT, relPath);
  const text = fs.readFileSync(full, "utf8");
  const blocks = [];
  const re = new RegExp(`${propName}:\\s*\`([\\s\\S]*?)\``, "g");
  let m;
  let idx = 0;
  while ((m = re.exec(text)) !== null) {
    idx += 1;
    const line = text.slice(0, m.index).split("\n").length;
    const code = m[1].replace(/\\`/g, "`").replace(/\\\$/g, "$").trim();
    // Skip non-up snippets (e.g. bash/toml)
    if (!code.includes("import ") && !code.includes("func main")) {
      continue;
    }
    blocks.push({
      id: `${relPath}#${idx} (L${line})`,
      source: relPath,
      code,
    });
  }
  return blocks;
}

function extractDemosRecipes() {
  const relPath = "website/src/data/demos.upx";
  const text = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const jsonStart = text.indexOf("[");
  const jsonEnd = text.lastIndexOf("]");
  const demos = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  return demos.map((d) => ({
    id: `${relPath}:${d.id}`,
    source: relPath,
    code: d.recipe.trim(),
  }));
}

function extractReferenceExamples() {
  const relPath = "website/src/data/reference.upx";
  const text = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const marker = "export const REFERENCE_MODULES = ";
  const start = text.indexOf(marker);
  const arrText = text
    .slice(start + marker.length)
    .trim()
    .replace(/;$/, "");
  const modules = JSON.parse(arrText);
  const blocks = [];
  for (const mod of modules) {
    for (const sym of mod.symbols) {
      if (sym.example && sym.example.trim().length > 0) {
        blocks.push({
          id: `${relPath}:${mod.id}.${sym.name}`,
          source: relPath,
          code: sym.example.trim(),
        });
      }
    }
  }
  return blocks;
}

function extractBiquadExplorerRecipes() {
  const relPath = "website/src/components/BiquadExplorer.upx";
  const text = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const returnMatch = text.match(/return ("import \{ "[\s\S]*?)\n\s*\}, \[filterType/);
  if (!returnMatch) {
    throw new Error("Could not locate upCode return expression in BiquadExplorer.upx");
  }
  const cutoffHz = 1200;
  const qVal = 0.707;
  const wetMix = 1.0;
  const fnMap = {
    lowpass: `biquadLowpass(${cutoffHz}.0, ${qVal}, 44100)`,
    highpass: `biquadHighpass(${cutoffHz}.0, ${qVal}, 44100)`,
    bandpass: `biquadBandpass(${cutoffHz}.0, ${qVal}, 44100)`,
    notch: `biquadNotch(${cutoffHz}.0, ${qVal}, 44100)`,
    peaking: `biquadPeaking(${cutoffHz}.0, ${qVal}, 6.0, 44100)`,
  };
  const fnSymMap = {
    lowpass: "biquadLowpass",
    highpass: "biquadHighpass",
    bandpass: "biquadBandpass",
    notch: "biquadNotch",
    peaking: "biquadPeaking",
  };
  const expr = returnMatch[1];
  const fn = new Function("fnMap", "fnSym", "filterType", "wetMix", "selectedDemo", `return (${expr});`);
  return Object.keys(fnMap).map((kind) => ({
    id: `${relPath}:${kind}`,
    source: relPath,
    code: fn(fnMap, fnSymMap[kind], kind, wetMix, { id: "fm_chords" }).trim(),
  }));
}

function collectDocFiles() {
  const dir = path.join(ROOT, "website/src/data/docs");
  const files = ["website/src/data/docs.upx"];
  if (fs.existsSync(dir)) {
    for (const ent of fs.readdirSync(dir).sort()) {
      if (ent.endsWith(".upx")) {
        files.push(`website/src/data/docs/${ent}`);
      }
    }
  }
  return files;
}

function main() {
  const snippets = [
    ...collectDocFiles().flatMap((f) => extractTemplateLiterals(f, "code")),
    ...extractTemplateLiterals("website/src/pages/HomePage.upx", "code"),
    ...extractDemosRecipes(),
    ...extractBiquadExplorerRecipes(),
    ...extractReferenceExamples(),
    ...extractMarkdownUpBlocks("README.md"),
    ...extractMarkdownUpBlocks("docs/GUIDE.md"),
  ];

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-snippets-"));
  // Copy a sample wav only if needed? No — test truly standalone first!
  let passed = 0;
  let failed = 0;
  const failures = [];

  console.log(`Verifying ${snippets.length} up code snippets with real \`up run\`...`);

  for (let i = 0; i < snippets.length; i += 1) {
    const s = snippets[i];
    const runDir = path.join(tmpDir, `run_${i}`);
    fs.mkdirSync(runDir, { recursive: true });
    const filePath = path.join(runDir, "snippet.up");
    const rewritten = s.code
      .replace(/^import\s+up\.audio\b/gm, "import mod")
      .replace(/\bfrom\s+up\.audio\b/gm, "from mod");
    fs.writeFileSync(filePath, rewritten + "\n", "utf8");

    try {
      const out = execFileSync("up", ["run", filePath], {
        cwd: runDir,
        env: { ...process.env, UP_PATH: SRC_DIR },
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 60000,
      });
      passed += 1;
      process.stdout.write(".");
    } catch (err) {
      failed += 1;
      process.stdout.write("F");
      const stderr = err.stderr ? err.stderr.toString("utf8").trim() : "";
      const stdout = err.stdout ? err.stdout.toString("utf8").trim() : "";
      failures.push({
        id: s.id,
        code: s.code,
        stderr: stderr || stdout || err.message,
      });
    }
  }

  console.log(`\n\nResults: ${passed} passed, ${failed} failed (total ${snippets.length})`);
  fs.rmSync(tmpDir, { recursive: true, force: true });

  if (failures.length > 0) {
    console.error("\nFailures:");
    for (const f of failures) {
      console.error(`\n--- FAIL: ${f.id} ---`);
      console.error(f.stderr);
    }
    process.exit(1);
  }
}

main();
