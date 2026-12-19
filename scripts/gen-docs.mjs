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
    title: "Audio Buffers & Core Math",
    description: "Interleaved multi-channel PCM container, channel layout conversions, AudioArray (NdArray interop), and fluent buffer receivers.",
  },
  {
    file: "resample.up",
    id: "resample",
    title: "Bandlimited Polyphase Resampler",
    description: "Kaiser-windowed polyphase sinc resampler (SoX VHQ >120 dB stopband), decimation, rational resampling, detrend, and correlation.",
  },
  {
    file: "ringbuffer.up",
    id: "ringbuffer",
    title: "Lock-Free Ring Buffer",
    description: "Fixed-capacity power-of-2 zero-allocation circular sample AudioRingBuffer for real-time streaming DSP.",
  },
  {
    file: "rfft.up",
    id: "rfft",
    title: "Real-FFT Planner",
    description: "Reusable Stockham Radix-8/Radix-4 Real-to-Complex FFT planner (RfftPlan) for zero-allocation batched spectral processing.",
  },
  {
    file: "dsp/window.up",
    id: "dsp_window",
    title: "Window Functions",
    description: "Hann, Hamming, Blackman, and Kaiser analysis windows plus modified Bessel I0 and Kaiser beta helpers.",
  },
  {
    file: "dsp/stft.up",
    id: "dsp_stft",
    title: "FFT, STFT & Reconstruction",
    description: "Radix-2 FFT/IFFT, complex Spectrogram, COLA-verified ISTFT, Fast Griffin-Lim, StftProcessor, and StreamingOverlapAdd.",
  },
  {
    file: "dsp/features.up",
    id: "dsp_features",
    title: "Spectral Features & Mel/MFCC",
    description: "Slaney/HTK Mel filterbanks, MelStreamProcessor, MFCC + deltas, spectral centroid/rolloff/flux, onset detection, and YIN pitch.",
  },
  {
    file: "dsp/loudness.up",
    id: "dsp_loudness",
    title: "ITU-R BS.1770-4 Loudness & True Peak",
    description: "K-weighted dual-gating EBU R128 LUFS metering, 4x oversampled inter-sample true peak, LUFS normalization, SNR, THD, and SINAD.",
  },
  {
    file: "dsp/denoise.up",
    id: "dsp_denoise",
    title: "Spectral Noise Reduction",
    description: "STFT noise-profile estimation and Wiener / spectral-subtraction denoiser with temporal smoothing and COLA reconstruction.",
  },
  {
    file: "dsp/viz.up",
    id: "dsp_viz",
    title: "Waveform & Spectrogram SVG",
    description: "Vector SVG renderers for audio waveforms and log-magnitude spectrograms.",
  },
  {
    file: "codec_metadata.up",
    id: "codec_metadata",
    title: "Audio Metadata & MD5",
    description: "Pure-up RFC 1321 MD5 checksums, ID3v2.3/v2.4, VorbisComment, WAV LIST/INFO, and Broadcast Wave Format (BWF) bext codecs.",
  },
  {
    file: "codec_bitstream.up",
    id: "codec_bitstream",
    title: "FLAC Bitstream & CRCs",
    description: "MSB-first BitWriter/BitReader, FLAC CRC-8/CRC-16 checksums, and FlacStreamInfo descriptor.",
  },
  {
    file: "codec_flac.up",
    id: "codec_flac",
    title: "FLAC RFC 9639 Lossless Codec",
    description: "Pure-up RFC 9639 FLAC encoder/decoder with real PCM MD5 verification, 16/24-bit PCM, Mid-Side/Left-Side/Right-Side decorrelation, LPC, and VorbisComment.",
  },
  {
    file: "codec_wav.up",
    id: "codec_wav",
    title: "WAV, RF64, BWF & G.711 Codecs",
    description: "RIFF WAV (8/16/24-bit PCM, 32-bit IEEE float), EBU RF64 (4GB+ ds64), BWF bext, LIST/INFO, and ITU-T G.711 mu-Law/A-Law codecs.",
  },
  {
    file: "codec_ogg.up",
    id: "codec_ogg",
    title: "OGG Container & Vorbis Codebooks",
    description: "RFC 3533 OggS page framing, CRC-32 verification, LSB bitreader, and Vorbis I canonical Huffman/VQ codebook parser.",
  },
  {
    file: "codec_vorbis.up",
    id: "codec_vorbis",
    title: "OGG Vorbis I Decoder",
    description: "Pure-up Vorbis I audio decoder supporting Floor 1 synthesis, Residue 0/1/2, polar channel coupling, fast IMDCT, and overlap-add.",
  },
  {
    file: "codec_aiff_au.up",
    id: "codec_aiff_au",
    title: "AIFF, AU, .upaud & Streaming I/O",
    description: "Apple AIFF, Sun/NeXT AU, .upaud lossless codecs, unified decodeAudio/loadAudio/saveAudio, and streaming AudioReader/AudioWriter.",
  },
  {
    file: "synth.up",
    id: "synth",
    title: "Oscillators, Envelopes & Music Theory",
    description: "PolyBLEP oscillators, FM/wavetable/polyphonic chord synthesis, white/pink noise, Karplus-Strong, ADSR, LFO, and scale/chord/tempo helpers.",
  },
  {
    file: "synth_instruments.up",
    id: "synth_instruments",
    title: "Object-Oriented Synthesizers",
    description: "AhdsrEnvelope, Lfo, WavetableSynth, FmSynth, AdditiveSynth, GranularSynth, and KarplusStrong instrument classes.",
  },
  {
    file: "filter.up",
    id: "filter",
    title: "Biquad, Moog & FIR Filters",
    description: "RBJ Biquad IIR sections with magnitude/phase response, 4-pole Moog ladder, 3-band EQ, FIR filtering, DC block, and pre/de-emphasis.",
  },
  {
    file: "filter_eq.up",
    id: "filter_eq",
    title: "SOS, SVF & Parametric EQ",
    description: "SosSection/SosFilter cascades, Cytomic TPT SvfFilter, multi-band ParametricEq with frequency/phase curves, and fluent filter receivers.",
  },
  {
    file: "convolution.up",
    id: "convolution",
    title: "Partitioned FFT Convolution",
    description: "Direct linear convolution and stateful Uniformly Partitioned FFT Overlap-Add (PartitionedConvolver) for real-time long impulse responses.",
  },
  {
    file: "filter_design.up",
    id: "filter_design",
    title: "Scientific Filter Design & Hilbert",
    description: "Butterworth, Chebyshev1/2, Bessel, and Elliptic SOS design, sosfilt/sosfiltfilt, lfilter, firwin (Hann/Hamming/Blackman/Kaiser), and Hilbert analytic signal.",
  },
  {
    file: "mir.up",
    id: "mir",
    title: "MIR & Pitch Analysis",
    description: "Constant-Q Transform, chromaStft, spectral descriptors, onset detection, tempo and beat tracking, HPSS source separation, phase-vocoder timeStretch/pitchShift, YIN/pYIN, VAD, and splitSilence.",
  },
  {
    file: "mir_receivers.up",
    id: "mir_receivers",
    title: "Formant Pitch Shift & MIR Receivers",
    description: "Cepstral spectral-envelope formant-preserving pitchShiftFormant and fluent AudioBuffer MIR receiver extensions.",
  },
  {
    file: "fx.up",
    id: "fx",
    title: "Core Studio Effects",
    description: "Delay, Schroeder reverb, LFO chorus, flanger, compressor, limiter, distortion, bitcrusher, and multi-track AudioMixer.",
  },
  {
    file: "fx_studio.up",
    id: "fx_studio",
    title: "Mastering & Spatial FX",
    description: "Sidechain/lookahead Compressor, MultibandCompressor, true-peak Limiter, NoiseGate, DeEsser, Phaser, M/S StereoWidener, TubeSaturation, FdnReverb, and Partitioned ConvolutionReverb.",
  },
  {
    file: "fx_receivers.up",
    id: "fx_receivers",
    title: "Studio FX Fluent Receivers",
    description: "Fluent AudioBuffer studio effect chaining extensions.",
  },
  {
    file: "pipeline.up",
    id: "pipeline",
    title: "Lazy Pipelines & Automation Curves",
    description: "Single-pass cache-resident lazy block-fused DspChain (buf.lazy()) and sample-accurate linear/exponential/step AutomationCurve.",
  },
  {
    file: "audio_graph.up",
    id: "audio_graph",
    title: "AudioGraph DAG & PDC",
    description: "Modular node-based AudioGraph DAG with topological sorting, automatic Plugin Delay Compensation (PDC), automated gain, and Analyzer nodes.",
  },
  {
    file: "parallel.up",
    id: "parallel",
    title: "upflow Parallelism & Streaming",
    description: "Multi-core AudioFlowPool and AudioFlowGroup backed by up/down OS threads and Pipe queues, parallel STFT/ISTFT/batch/stem mixing, and cooperative side-routine streaming.",
  },
  {
    file: "parallel_ext.up",
    id: "parallel_ext",
    title: "Parallel CQT & Chunking Receivers",
    description: "Multi-core cqtParallel, AudioBuffer.chunks() cooperative chunking, and fluent parallel Spectrogram receivers.",
  },
  {
    file: "reactive.up",
    id: "reactive",
    title: "Reactive Automation & K-Weighted Metering",
    description: "Watched DSP parameters (WatchParam / .stream() / .subscribe()), zipper-free linear/exponential ParamSmoother, ReactiveDspProcessor, and ITU-R BS.1770-4 K-weighted AudioMeter streams.",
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
    const topFuncMatch =
      braceDepth === 0
        ? line.match(/^(?:side\s+)?func\s+([A-Za-z_\[][A-Za-z0-9_<>,.\[\]\s]*?)\s*\((.*)\)(?:\s*->\s*([^\s{=>]+))?\s*(?:\{|=>)/)
        : null;
    const methodMatch =
      currentClass && braceDepth === 1
        ? line.match(/^\s+func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)(?:\s*->\s*([^\s{=>]+))?\s*(?:\{|=>)/)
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
    `Complete API reference for up.audio across ${stats.moduleCount} modules and ${stats.totalSymbols} exported symbols.`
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
      out.push("```text");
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

function walkUpFiles(dir, relPrefix = "") {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out = out.concat(walkUpFiles(full, rel));
    } else if (ent.name.endsWith(".up")) {
      out.push(rel);
    }
  }
  return out.sort();
}

function main() {
  const checkOnly = process.argv.includes("--check");

  const srcFiles = walkUpFiles(SRC_DIR);

  const knownFiles = new Set(MODULE_META.map((m) => m.file));
  for (const f of srcFiles) {
    if (!knownFiles.has(f)) {
      const fullPath = path.join(SRC_DIR, f);
      const syms = parseUpFile(fullPath, f.replace(/\.up$/, "").replace(/\//g, "_"));
      if (syms.length === 0) continue; // skip pure re-export facades
      MODULE_META.push({
        file: f,
        id: f.replace(/\.up$/, "").replace(/\//g, "_"),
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
