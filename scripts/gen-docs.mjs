#!/usr/bin/env node
/**
 * Automated docstring extractor and API reference generator for up.audio.
 *
 * Parses `##` docstrings across `src/*.up` and generates:
 *   - docs/REFERENCE.md
 *   - website/src/data/reference.upx
 *
 * Usage:
 *   node scripts/gen-docs.mjs          # generate files and enforce 100% coverage
 *   node scripts/gen-docs.mjs --check  # fail if coverage < 100% or generated files are out of sync
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const DOCS_REF = path.join(ROOT, "docs", "REFERENCE.md");
const WEB_REF = path.join(ROOT, "website", "src", "data", "reference.upx");

const MODULE_META = [
  {
    file: "mod.up",
    id: "mod",
    title: "Module Entry",
    description: "Package metadata and unified re-exports for all up.audio submodules.",
  },
  {
    file: "buffer.up",
    id: "buffer",
    title: "Audio Buffers",
    description: "Interleaved multi-channel PCM container, mixing, panning, loudness, fades, and resampling.",
  },
  {
    file: "synth.up",
    id: "synth",
    title: "Synthesis",
    description: "PolyBLEP oscillators, FM synthesis, Karplus-Strong plucked strings, white noise, and ADSR envelopes.",
  },
  {
    file: "filter.up",
    id: "filter",
    title: "Filters",
    description: "RBJ Biquad IIR sections, 4 pole Moog ladder lowpass, windowed-sinc FIR kernels, DC block, and pre-emphasis.",
  },
  {
    file: "dsp.up",
    id: "dsp",
    title: "Spectral DSP",
    description: "Hann and Hamming windows, in-place radix 2 FFT/IFFT, STFT, Mel spectrograms, MFCC, pitch detection, and SVG waveforms.",
  },
  {
    file: "fx.up",
    id: "fx",
    title: "Studio Effects",
    description: "Delay, Schroeder reverb, LFO chorus, dynamic compressor, peak limiter, saturation, bitcrusher, and multi-track mixer.",
  },
  {
    file: "codec.up",
    id: "codec",
    title: "Audio Codecs",
    description: "RIFF WAV (16 bit PCM and 32 bit IEEE float), Sun/NeXT AU, and lossless delta plus zlib .upaud codecs.",
  },
];

function parseDocBlock(docLines) {
  const summaryLines = [];
  const params = [];
  let returns = "";
  const exampleLines = [];
  let mode = "summary";

  for (const raw of docLines) {
    const line = raw.replace(/^\s*##\s?/, "").trimEnd();
    if (line.startsWith("@param ")) {
      mode = "param";
      const rest = line.slice(7).trim();
      const sp = rest.indexOf(" ");
      if (sp === -1) {
        params.push({ name: rest, desc: "" });
      } else {
        params.push({ name: rest.slice(0, sp).trim(), desc: rest.slice(sp + 1).trim() });
      }
      continue;
    }
    if (line.startsWith("@return ")) {
      mode = "return";
      returns = line.slice(8).trim();
      continue;
    }
    if (line.startsWith("@example")) {
      mode = "example";
      const rest = line.slice(8).trim();
      if (rest) exampleLines.push(rest);
      continue;
    }
    if (mode === "example") {
      exampleLines.push(line);
    } else if (mode === "param" && params.length > 0 && line) {
      params[params.length - 1].desc += " " + line.trim();
    } else if (mode === "return" && line) {
      returns += " " + line.trim();
    } else {
      summaryLines.push(line);
    }
  }

  const text = summaryLines.join("\n").trim();
  const paragraphs = text ? text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()) : [];
  return {
    summary: paragraphs[0] || "",
    details: paragraphs.slice(1).join(" "),
    params,
    returns: returns.trim(),
    example: exampleLines.join("\n").trim(),
  };
}

function parseUpFile(filePath, moduleId) {
  const src = fs.readFileSync(filePath, "utf8");
  const lines = src.split(/\r?\n/);
  const symbols = [];
  let docBuffer = [];
  let currentClass = null;
  let braceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("##")) {
      docBuffer.push(line);
      continue;
    }

    if (trimmed === "" || trimmed.startsWith("#")) {
      if (trimmed === "") docBuffer = [];
      continue;
    }

    const constMatch = braceDepth === 0 ? line.match(/^const\s+([A-Za-z_][A-Za-z0-9_]*)\s*:\s*([^=]+?)\s*=\s*(.+)$/) : null;
    const classMatch = braceDepth === 0 ? line.match(/^(class|struct|enum)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/) : null;
    const topFuncMatch = braceDepth === 0 ? line.match(/^func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)(?:\s*->\s*([^\s{]+))?\s*\{/) : null;
    const methodMatch =
      currentClass && braceDepth === 1
        ? line.match(/^\s+func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)(?:\s*->\s*([^\s{]+))?\s*\{/)
        : null;

    if (constMatch) {
      const [, name, typeStr, valueStr] = constMatch;
      const doc = parseDocBlock(docBuffer);
      symbols.push({
        id: `${moduleId}.${name}`,
        module: moduleId,
        kind: "const",
        name,
        owner: "",
        signature: `const ${name}: ${typeStr.trim()} = ${valueStr.trim()}`,
        line: i + 1,
        documented: docBuffer.length > 0 && doc.summary.length > 0,
        ...doc,
      });
      docBuffer = [];
    } else if (classMatch) {
      const [, kind, name] = classMatch;
      const doc = parseDocBlock(docBuffer);
      symbols.push({
        id: `${moduleId}.${name}`,
        module: moduleId,
        kind,
        name,
        owner: "",
        signature: `${kind} ${name}`,
        line: i + 1,
        documented: docBuffer.length > 0 && doc.summary.length > 0,
        ...doc,
      });
      currentClass = name;
      docBuffer = [];
    } else if (topFuncMatch) {
      const [, name, paramsStr, retType] = topFuncMatch;
      const doc = parseDocBlock(docBuffer);
      const retPart = retType ? ` -> ${retType.trim()}` : "";
      symbols.push({
        id: `${moduleId}.${name}`,
        module: moduleId,
        kind: "func",
        name,
        owner: "",
        signature: `func ${name}(${paramsStr.trim()})${retPart}`,
        line: i + 1,
        documented: docBuffer.length > 0 && doc.summary.length > 0,
        ...doc,
      });
      docBuffer = [];
    } else if (methodMatch) {
      const [, name, paramsStr, retType] = methodMatch;
      const doc = parseDocBlock(docBuffer);
      const retPart = retType ? ` -> ${retType.trim()}` : "";
      symbols.push({
        id: `${moduleId}.${currentClass}.${name}`,
        module: moduleId,
        kind: "method",
        name: `${currentClass}.${name}`,
        owner: currentClass,
        signature: `func ${currentClass}.${name}(${paramsStr.trim()})${retPart}`,
        line: i + 1,
        documented: docBuffer.length > 0 && doc.summary.length > 0,
        ...doc,
      });
      docBuffer = [];
    } else {
      docBuffer = [];
    }

    // Track brace depth outside string literals
    let inStr = false;
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (ch === '"' && line[j - 1] !== "\\") {
        inStr = !inStr;
      } else if (!inStr) {
        if (ch === "#") break;
        if (ch === "{") braceDepth++;
        else if (ch === "}") {
          braceDepth = Math.max(0, braceDepth - 1);
          if (braceDepth === 0) currentClass = null;
        }
      }
    }
  }

  return symbols;
}

function renderMarkdown(modules, stats) {
  const out = [];
  out.push("# API Reference");
  out.push("");
  out.push(
    `Generated automatically from source docstrings across ${stats.moduleCount} modules and ${stats.totalSymbols} exported symbols (${stats.coveragePercent}% docstring coverage).`
  );
  out.push("");
  out.push("## Modules");
  out.push("");
  out.push("| Module | Source | Symbols | Summary |");
  out.push("| --- | --- | ---: | --- |");
  for (const mod of modules) {
    out.push(`| [${mod.title}](#${mod.id}) | \`src/${mod.file}\` | ${mod.symbols.length} | ${mod.description} |`);
  }
  out.push("");

  for (const mod of modules) {
    out.push(`## ${mod.title}`);
    out.push("");
    out.push(`<a id="${mod.id}"></a>`);
    out.push("");
    out.push(`${mod.description} Source file: \`src/${mod.file}\`.`);
    out.push("");

    for (const sym of mod.symbols) {
      out.push(`### \`${sym.name}\``);
      out.push("");
      out.push("```up");
      out.push(sym.signature);
      out.push("```");
      out.push("");
      if (sym.summary) out.push(sym.summary);
      if (sym.details) {
        out.push("");
        out.push(sym.details);
      }
      if (sym.params.length > 0) {
        out.push("");
        out.push("Parameters:");
        for (const p of sym.params) {
          out.push(`- \`${p.name}\`: ${p.desc}`);
        }
      }
      if (sym.returns) {
        out.push("");
        out.push(`Returns: ${sym.returns}`);
      }
      if (sym.example) {
        out.push("");
        out.push("```up");
        out.push(sym.example);
        out.push("```");
      }
      out.push("");
    }
  }

  return out.join("\n").trimEnd() + "\n";
}

function renderUpx(modules, stats) {
  const header = [
    "// Auto-generated from src/*.up docstrings by scripts/gen-docs.mjs.",
    "// Do not edit this file directly; run `node scripts/gen-docs.mjs` instead.",
    "",
  ].join("\n");

  const cleanModules = modules.map((m) => ({
    id: m.id,
    file: m.file,
    title: m.title,
    description: m.description,
    symbols: m.symbols.map((s) => ({
      id: s.id,
      module: s.module,
      kind: s.kind,
      name: s.name,
      owner: s.owner,
      signature: s.signature,
      line: s.line,
      summary: s.summary,
      details: s.details,
      params: s.params,
      returns: s.returns,
      example: s.example,
    })),
  }));

  return (
    header +
    `export const REFERENCE_STATS = ${JSON.stringify(stats, null, 2)};\n\n` +
    `export const REFERENCE_MODULES = ${JSON.stringify(cleanModules, null, 2)};\n`
  );
}

function main() {
  const checkOnly = process.argv.includes("--check");

  const srcFiles = fs
    .readdirSync(SRC_DIR)
    .filter((f) => f.endsWith(".up"))
    .sort();

  const knownFiles = new Set(MODULE_META.map((m) => m.file));
  for (const f of srcFiles) {
    if (!knownFiles.has(f)) {
      MODULE_META.push({
        file: f,
        id: f.replace(/\.up$/, ""),
        title: f.replace(/\.up$/, ""),
        description: `Symbols exported from src/${f}.`,
      });
    }
  }

  const modules = [];
  const missing = [];
  let totalSymbols = 0;
  let documentedSymbols = 0;

  for (const meta of MODULE_META) {
    const fullPath = path.join(SRC_DIR, meta.file);
    if (!fs.existsSync(fullPath)) continue;
    const symbols = parseUpFile(fullPath, meta.id);
    for (const sym of symbols) {
      totalSymbols++;
      if (sym.documented) {
        documentedSymbols++;
      } else {
        missing.push(`src/${meta.file}:${sym.line} ${sym.kind} ${sym.name}`);
      }
    }
    modules.push({ ...meta, symbols });
  }

  const coveragePercent = totalSymbols === 0 ? 100 : Math.round((documentedSymbols / totalSymbols) * 1000) / 10;
  const stats = {
    moduleCount: modules.length,
    totalSymbols,
    documentedSymbols,
    coveragePercent,
  };

  if (missing.length > 0) {
    console.error(`FAIL docstring coverage: ${documentedSymbols}/${totalSymbols} (${coveragePercent}%)`);
    for (const item of missing) {
      console.error(`  missing docstring: ${item}`);
    }
    process.exit(1);
  }

  const nextMd = renderMarkdown(modules, stats);
  const nextUpx = renderUpx(modules, stats);

  if (checkOnly) {
    let dirty = false;
    if (!fs.existsSync(DOCS_REF) || fs.readFileSync(DOCS_REF, "utf8") !== nextMd) {
      console.error("FAIL docs/REFERENCE.md is out of sync. Run: node scripts/gen-docs.mjs");
      dirty = true;
    }
    if (!fs.existsSync(WEB_REF) || fs.readFileSync(WEB_REF, "utf8") !== nextUpx) {
      console.error("FAIL website/src/data/reference.upx is out of sync. Run: node scripts/gen-docs.mjs");
      dirty = true;
    }
    if (dirty) process.exit(1);
    console.log(`PASS docstring coverage: ${documentedSymbols}/${totalSymbols} (${coveragePercent}%) and generated docs are in sync.`);
    return;
  }

  fs.mkdirSync(path.dirname(DOCS_REF), { recursive: true });
  fs.mkdirSync(path.dirname(WEB_REF), { recursive: true });
  fs.writeFileSync(DOCS_REF, nextMd, "utf8");
  fs.writeFileSync(WEB_REF, nextUpx, "utf8");
  console.log(`Generated docs/REFERENCE.md and website/src/data/reference.upx (${documentedSymbols}/${totalSymbols}, ${coveragePercent}% coverage).`);
}

main();
