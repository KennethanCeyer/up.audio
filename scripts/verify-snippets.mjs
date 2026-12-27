#!/usr/bin/env node
/**
 * Exhaustive 100% per-snippet verifier for up.audio (ZERO skipped snippets).
 *
 * Extracts EVERY `.up` code snippet across:
 *   - website/src/pages/HomePage.upx (HOME_QUICKSTART_CODE)
 *   - website/src/data/docs/*.upx (all 20 doc guides + expectedOutput parity)
 *   - website/src/data/reference.upx (all @example snippets from src/**\/*.up)
 *   - website/src/data/examples.upx (all 6 showcase examples + output parity)
 *   - website/src/data/demos.upx (all 4 Playground synthesis recipes)
 *   - website/src/components/BiquadExplorer.upx (all 5 filter topologies)
 *   - website/src/pages/BenchmarksPage.upx (BENCH_QUICK_UP)
 *   - README.md (all ```up blocks)
 *   - docs/**\/*.md recursively (all ```up blocks across every guide & reference doc)
 *
 * Compiles and executes 100% of extracted snippets individually with real `up run -O3`,
 * lints formatting/escaping, enforces non-empty stdout, and verifies exact stdout parity
 * against displayed outputs (website/src/data/snippetOutputs.upx, docs expectedOutput,
 * and examples.upx output).
 *
 * Usage:
 *   node scripts/verify-snippets.mjs                  # full 100% CI verification gate
 *   node scripts/verify-snippets.mjs --write-outputs  # regenerate website/src/data/snippetOutputs.upx
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const EXAMPLES_DIR = path.join(ROOT, "examples");
const OUTPUTS_UPX = path.join(ROOT, "website", "src", "data", "snippetOutputs.upx");
const UP_BIN = process.env.UP_BIN || "up";
const WRITE_OUTPUTS = process.argv.includes("--write-outputs");
const OPT_FLAG = process.env.SNIPPET_OPT || "-O3";

function normalizeCode(code) {
  return String(code == null ? "" : code).replace(/\r\n/g, "\n").trim();
}

function normalizeStdout(out) {
  return String(out == null ? "" : out).replace(/\r\n/g, "\n").trim();
}

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkFiles(full, ext));
    } else if (ent.name.endsWith(ext)) {
      out.push(full);
    }
  }
  return out.sort();
}

function extractMarkdownUpBlocks(fullPath) {
  const relPath = path.relative(ROOT, fullPath);
  const text = fs.readFileSync(fullPath, "utf8");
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
      code: normalizeCode(m[1]),
      websiteDisplayed: false,
      expectedOutput: null,
    });
  }
  return blocks;
}

function extractNamedTemplateConst(relPath, constName) {
  const full = path.join(ROOT, relPath);
  const text = fs.readFileSync(full, "utf8");
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*\`([\\s\\S]*?)\``);
  const m = text.match(re);
  if (!m) {
    throw new Error(`Could not locate const ${constName} in ${relPath}`);
  }
  const code = normalizeCode(m[1].replace(/\\`/g, "`").replace(/\\\$/g, "$"));
  return [
    {
      id: `${relPath}:${constName}`,
      source: relPath,
      code,
      websiteDisplayed: true,
      expectedOutput: null,
    },
  ];
}

function extractDocSnippets() {
  const dir = path.join(ROOT, "website", "src", "data", "docs");
  const files = walkFiles(dir, ".upx");
  const blocks = [];

  for (const full of files) {
    const relPath = path.relative(ROOT, full);
    const text = fs.readFileSync(full, "utf8");
    const re = /codeLang:\s*"([^"]+)"[\s\S]*?code:\s*`([\s\S]*?)`(?:\s*,\s*expectedOutput:\s*`([\s\S]*?)`)?/g;
    let m;
    let idx = 0;
    while ((m = re.exec(text)) !== null) {
      const lang = m[1].trim().toLowerCase();
      if (lang !== "up") {
        throw new Error(`Unexpected non-up codeLang="${lang}" in ${relPath}`);
      }
      idx += 1;
      const line = text.slice(0, m.index).split("\n").length;
      const code = normalizeCode(m[2].replace(/\\`/g, "`").replace(/\\\$/g, "$"));
      const expectedOutput = m[3] != null ? normalizeStdout(m[3].replace(/\\`/g, "`").replace(/\\\$/g, "$")) : null;
      if (!expectedOutput) {
        throw new Error(`Missing expectedOutput for doc snippet ${relPath}#${idx} (L${line})`);
      }
      blocks.push({
        id: `${relPath}#${idx} (L${line})`,
        source: relPath,
        code,
        websiteDisplayed: true,
        expectedOutput,
      });
    }
  }

  if (blocks.length < 20) {
    throw new Error(`Expected >= 20 doc snippets in website/src/data/docs/*.upx, found ${blocks.length}`);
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
    code: normalizeCode(d.recipe),
    websiteDisplayed: true,
    expectedOutput: null,
  }));
}

function extractShowcaseExamples() {
  const relPath = "website/src/data/examples.upx";
  const text = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const jsonStart = text.indexOf("[");
  const jsonEnd = text.lastIndexOf("]");
  const examples = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  return examples.map((ex) => ({
    id: `${relPath}:${ex.id}`,
    source: relPath,
    code: normalizeCode(ex.code),
    websiteDisplayed: true,
    expectedOutput: normalizeStdout(ex.output),
    exampleSubdir: `examples/${ex.id}`,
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
          code: normalizeCode(sym.example),
          websiteDisplayed: true,
          expectedOutput: null,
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
  // Matches the default initial slider state (cutoffId="1800", qId="0.707", mixId="1")
  const cutoffHz = 1800;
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
    code: normalizeCode(fn(fnMap, fnSymMap[kind], kind, wetMix, { id: "moog_synth" })),
    websiteDisplayed: true,
    expectedOutput: null,
  }));
}

function lintUpSnippet(id, code) {
  const errs = [];
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const stripped = lines[i]
      .replace(/"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'/g, '""')
      .replace(/#.*$/, "");
    if (/\/\//.test(stripped) && !/[\w)\]]\s*\/\/\s*[\w(\[]/.test(stripped)) {
      errs.push(`C/JS '//' comment on line ${i + 1}: ${lines[i].trim()}`);
    }
  }
  if (!code.includes("func main(")) {
    errs.push(`Missing 'func main()' entry point in ${id}`);
  }
  return errs;
}

function loadExistingSnippetOutputs() {
  if (!fs.existsSync(OUTPUTS_UPX)) return {};
  const text = fs.readFileSync(OUTPUTS_UPX, "utf8");
  const marker = "export const SNIPPET_OUTPUTS = ";
  const start = text.indexOf(marker);
  if (start < 0) return {};
  return JSON.parse(text.slice(start + marker.length).trim().replace(/;$/, ""));
}

function ensureExamplesLockInstalled() {
  const lockPath = path.join(EXAMPLES_DIR, "up.lock");
  if (!fs.existsSync(lockPath)) {
    console.log(`[verify-snippets] Installing examples/ dependencies via \`${UP_BIN} pkg install\`...`);
    const res = spawnSync(UP_BIN, ["pkg", "install"], {
      cwd: EXAMPLES_DIR,
      stdio: "inherit",
    });
    if (res.status !== 0) {
      throw new Error(`Failed to install examples/ dependencies (exit ${res.status})`);
    }
  }
}

function detectUpVersionLabel() {
  const res = spawnSync(UP_BIN, ["version"], { encoding: "utf8" });
  const raw = (res.stdout || "").trim();
  const m = raw.match(/up\s+([0-9]+\.[0-9]+\.[0-9]+)/);
  return m ? `up ${m[1]} (-O3)` : "up 0.5.10 (-O3)";
}

function runOneSnippet(s, idx, tmpRoot) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const runDir = path.join(tmpRoot, `run_${idx}`);
    fs.mkdirSync(runDir, { recursive: true });
    if (s.exampleSubdir) {
      fs.mkdirSync(path.join(runDir, s.exampleSubdir), { recursive: true });
    }

    const usesPlot = /\b(?:import|from)\s+up\.plot\b/.test(s.code);
    const filePath = path.join(runDir, "snippet.up");
    const env = { ...process.env };

    if (usesPlot) {
      const toml = [
        "[package]",
        'name = "up-audio-snippet-check"',
        'version = "0.1.0"',
        'edition = "2026"',
        "",
        "[dependencies]",
        '"up.plot" = "github.com/KennethanCeyer/up.plot@main"',
        `"up.audio" = ${JSON.stringify(ROOT)}`,
        "",
      ].join("\n");
      fs.writeFileSync(path.join(runDir, "upkg.toml"), toml, "utf8");
      const rawLock = fs.readFileSync(path.join(EXAMPLES_DIR, "up.lock"), "utf8");
      const rewrittenLock = rawLock.replace(/path\s*=\s*"\.\.\/?"/g, `path = ${JSON.stringify(ROOT)}`);
      fs.writeFileSync(path.join(runDir, "up.lock"), rewrittenLock, "utf8");
      fs.writeFileSync(filePath, s.code + "\n", "utf8");
    } else {
      const rewritten = s.code
        .replace(/^import\s+up\.audio\b/gm, "import mod")
        .replace(/\bfrom\s+up\.audio\b/gm, "from mod");
      fs.writeFileSync(filePath, rewritten + "\n", "utf8");
      env.UP_PATH = SRC_DIR;
    }

    const upArgs = OPT_FLAG === "-O0" ? ["run", filePath] : ["run", OPT_FLAG, filePath];
    const child = spawn(UP_BIN, upArgs, {
      cwd: runDir,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, 240000);

    child.stdout.on("data", (d) => {
      stdout += d.toString("utf8");
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString("utf8");
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const elapsedMs = Date.now() - t0;
      const normOut = normalizeStdout(stdout);
      if (timedOut) {
        resolve({ ok: false, id: s.id, elapsedMs, error: "Timed out after 240s" });
        return;
      }
      if (code !== 0) {
        resolve({ ok: false, id: s.id, elapsedMs, error: (stderr || stdout || `exit ${code}`).trim() });
        return;
      }
      if (!normOut) {
        resolve({ ok: false, id: s.id, elapsedMs, error: "Snippet produced empty stdout (every snippet must print verifiable output)" });
        return;
      }
      resolve({ ok: true, id: s.id, elapsedMs, stdout: normOut, snippet: s });
    });
  });
}

async function main() {
  const mdFiles = [path.join(ROOT, "README.md"), ...walkFiles(path.join(ROOT, "docs"), ".md")];

  const snippets = [
    ...extractNamedTemplateConst("website/src/pages/HomePage.upx", "HOME_QUICKSTART_CODE"),
    ...extractDocSnippets(),
    ...extractReferenceExamples(),
    ...extractShowcaseExamples(),
    ...extractDemosRecipes(),
    ...extractBiquadExplorerRecipes(),
    ...extractNamedTemplateConst("website/src/pages/BenchmarksPage.upx", "BENCH_QUICK_UP"),
    ...mdFiles.flatMap((f) => extractMarkdownUpBlocks(f)),
  ];

  // Static formatting gate across 100% of extracted .up snippets
  const lintFailures = [];
  for (const s of snippets) {
    const errs = lintUpSnippet(s.id, s.code);
    if (errs.length > 0) {
      lintFailures.push({ id: s.id, errs });
    }
  }
  if (lintFailures.length > 0) {
    for (const f of lintFailures) {
      console.error(`LINT FAIL ${f.id}: ${f.errs.join("; ")}`);
    }
    process.exit(1);
  }

  if (snippets.some((s) => /\b(?:import|from)\s+up\.plot\b/.test(s.code))) {
    ensureExamplesLockInstalled();
  }

  const existingOutputs = loadExistingSnippetOutputs();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-snippets-"));
  const concurrency = Math.max(1, Math.min(Number(process.env.VERIFY_WORKERS) || 2, os.cpus().length || 2));

  console.log(
    `[verify-snippets] Compiling & executing 100% of ${snippets.length} .up snippets with \`${UP_BIN} run${OPT_FLAG === "-O0" ? "" : " " + OPT_FLAG}\` (workers=${concurrency})...`
  );

  const results = new Array(snippets.length);
  let completed = 0;
  try {
    // Pre-warm compiler module cache sequentially on snippet 0
    if (snippets.length > 0) {
      results[0] = await runOneSnippet(snippets[0], 0, tmpRoot);
      completed += 1;
      console.log(`  [${completed}/${snippets.length}] ${results[0].ok ? "PASS" : "FAIL"} ${results[0].id} (${results[0].elapsedMs}ms)`);
    }

    let cursor = 1;
    async function worker() {
      while (true) {
        const idx = cursor;
        cursor += 1;
        if (idx >= snippets.length) return;
        const r = await runOneSnippet(snippets[idx], idx, tmpRoot);
        results[idx] = r;
        completed += 1;
        console.log(`  [${completed}/${snippets.length}] ${r.ok ? "PASS" : "FAIL"} ${r.id} (${r.elapsedMs}ms)`);
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  const failures = [];
  const generatedMap = {};

  for (const r of results) {
    if (!r.ok) {
      failures.push({ id: r.id, reason: r.error });
      continue;
    }
    const s = r.snippet;
    if (s.expectedOutput != null && r.stdout !== s.expectedOutput) {
      failures.push({
        id: s.id,
        reason: `stdout mismatch vs declared expectedOutput:\n  expected: ${JSON.stringify(s.expectedOutput)}\n  actual:   ${JSON.stringify(r.stdout)}`,
      });
    }
    if (s.websiteDisplayed) {
      generatedMap[s.code] = r.stdout;
      if (!WRITE_OUTPUTS) {
        const stored = existingOutputs[s.code];
        if (typeof stored !== "string") {
          failures.push({
            id: s.id,
            reason: `missing entry in website/src/data/snippetOutputs.upx (run \`node scripts/verify-snippets.mjs --write-outputs\`)`,
          });
        } else if (stored !== r.stdout) {
          failures.push({
            id: s.id,
            reason: `stdout mismatch vs website/src/data/snippetOutputs.upx:\n  stored: ${JSON.stringify(stored)}\n  actual: ${JSON.stringify(r.stdout)}`,
          });
        }
      }
    }
  }

  if (WRITE_OUTPUTS && failures.length === 0) {
    const sortedKeys = Object.keys(generatedMap).sort();
    const sortedObj = {};
    for (const k of sortedKeys) {
      sortedObj[k] = generatedMap[k];
    }
    const toolchain = detectUpVersionLabel();
    const content = [
      "// Auto-generated by scripts/verify-snippets.mjs --write-outputs from real `up run -O3` executions.",
      "// Verified in CI by `node scripts/verify-snippets.mjs` with zero skipped snippets.",
      "",
      `export const SNIPPET_TOOLCHAIN = ${JSON.stringify(toolchain)}`,
      "",
      `export const SNIPPET_OUTPUTS = ${JSON.stringify(sortedObj, null, 2)}`,
      "",
    ].join("\n");
    fs.writeFileSync(OUTPUTS_UPX, content, "utf8");
    console.log(`\n[verify-snippets] Wrote ${sortedKeys.length} verified outputs to website/src/data/snippetOutputs.upx (${toolchain}).`);
  }

  const passed = snippets.length - failures.length;
  console.log(`\n\n[verify-snippets] Results: ${passed}/${snippets.length} passed, ${failures.length} failed (100% executed, 0 skipped).`);

  if (failures.length > 0) {
    console.error("\nFailures:");
    for (const f of failures) {
      console.error(`\n--- FAIL: ${f.id} ---`);
      console.error(f.reason);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[verify-snippets] FATAL:", err && err.message ? err.message : err);
  process.exit(1);
});
