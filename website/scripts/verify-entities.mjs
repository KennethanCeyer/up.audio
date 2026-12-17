#!/usr/bin/env node
/**
 * Build-time HTML entity integrity guard for audio.uplang.dev.
 *
 * Ensures:
 *   1. Zero raw HTML entities (&amp;, &lt;, &gt;, &quot;, &apos;, &nbsp;, &#...;)
 *      in website/src/**\/*.upx source files.
 *   2. Zero double-escaped HTML entities (&amp;amp;, &amp;lt;, &amp;gt;, &amp;quot;,
 *      &amp;apos;, &amp;#...) in built website/dist/**\/*.html files.
 *   3. Zero literal HTML entities inside rendered text/string literals in built
 *      website/dist/**\/*.js bundles (while ignoring standard 1-char HTML-escape
 *      helper tables such as `ch === "&"` -> `"&amp;"`).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, "..");
const srcDir = path.join(webDir, "src");
const distDir = path.join(webDir, "dist");

function walk(dir, extFilter, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walk(full, extFilter, out);
    } else if (ent.isFile() && extFilter(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

const RAW_ENTITY_RE = /&(?:amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip|copy|reg|trade|times|minus|rarr|larr|#[0-9]+|#x[0-9a-fA-F]+);/g;
const DOUBLE_ESCAPED_RE = /&amp;(?:amp|lt|gt|quot|apos|nbsp|#[0-9]+|#x[0-9a-fA-F]+);/g;

// Known safe single-entity escape map entries inside vendored/runtime escapeHtml functions
const SAFE_JS_ESCAPE_CONTEXT_RE =
  /(?:replace(?:All)?\s*\([^)]*["']&(?:amp|lt|gt|quot|apos|#39|#x27);["']|===\s*["'][&<>"']["'][^\n;]{0,40}["']&(?:amp|lt|gt|quot|apos|#39|#x27);["']|["'][&<>"']["']\s*:\s*["']&(?:amp|lt|gt|quot|apos|#39|#x27);["']|case\s*["'][&<>"']["']\s*:[^\n;]{0,40}["']&(?:amp|lt|gt|quot|apos|#39|#x27);["']|case\s*(?:34|38|39|60|62)\s*:[^\n;]{0,40}["']&(?:amp|lt|gt|quot|apos|#39|#x27);["'])/;

const errors = [];

// 1. Check .upx sources
const upxFiles = walk(srcDir, (n) => n.endsWith(".upx"));
for (const file of upxFiles) {
  const rel = path.relative(webDir, file);
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const ln = lines[i];
    const matches = ln.match(RAW_ENTITY_RE);
    if (matches) {
      errors.push(`[upx] ${rel}:${i + 1}: raw HTML entity ${matches.join(", ")} -> ${ln.trim().slice(0, 120)}`);
    }
  }
}

// 2. Check built HTML files for double-escaped entities
const htmlFiles = walk(distDir, (n) => n.endsWith(".html"));
if (htmlFiles.length === 0) {
  errors.push("[html] No built HTML files found under website/dist/ (run build first)");
}
for (const file of htmlFiles) {
  const rel = path.relative(webDir, file);
  const text = fs.readFileSync(file, "utf8");
  const matches = text.match(DOUBLE_ESCAPED_RE);
  if (matches) {
    const uniq = [...new Set(matches)];
    errors.push(`[html] ${rel}: double-escaped HTML entity found: ${uniq.join(", ")}`);
  }
}

// 3. Check built JS bundles for literal/double-escaped entities
const jsFiles = walk(distDir, (n) => n.endsWith(".js"));
if (jsFiles.length === 0) {
  errors.push("[js] No built JS bundles found under website/dist/ (run build first)");
}
for (const file of jsFiles) {
  const rel = path.relative(webDir, file);
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const ln = lines[i];
    if (!ln.includes("&")) continue;
    const dbl = ln.match(DOUBLE_ESCAPED_RE);
    if (dbl) {
      errors.push(`[js] ${rel}:${i + 1}: double-escaped entity ${dbl.join(", ")}`);
      continue;
    }
    const raw = ln.match(RAW_ENTITY_RE);
    if (raw) {
      // Allow legitimate 1-character HTML escape tables in runtime/syntax highlighter
      if (SAFE_JS_ESCAPE_CONTEXT_RE.test(ln)) continue;
      // Check each match context window (+/- 60 chars) in case the bundle is minified onto 1 line
      let flagged = [];
      let m;
      RAW_ENTITY_RE.lastIndex = 0;
      while ((m = RAW_ENTITY_RE.exec(ln)) !== null) {
        const ctx = ln.slice(Math.max(0, m.index - 60), Math.min(ln.length, m.index + m[0].length + 40));
        if (!SAFE_JS_ESCAPE_CONTEXT_RE.test(ctx)) {
          flagged.push(`${m[0]} in "...${ctx.replace(/\s+/g, " ").trim()}..."`);
        }
      }
      if (flagged.length > 0) {
        errors.push(`[js] ${rel}:${i + 1}: literal HTML entity in bundle: ${flagged.slice(0, 3).join("; ")}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`[verify-entities] FAILED with ${errors.length} violation(s):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

console.log(
  `[verify-entities] PASS: checked ${upxFiles.length} .upx files, ${htmlFiles.length} HTML files, and ${jsFiles.length} JS bundles — 0 literal or double-escaped HTML entities.`
);
