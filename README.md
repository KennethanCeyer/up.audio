<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="76" alt="up.audio logo" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="76" alt="up.audio logo" />
</p>

<h1 align="center">up.audio</h1>

<p align="center">
  Native audio synthesis, Biquad and Moog filters, STFT/MFCC spectral analysis, studio effects, and WAV, AU, and <code>.upaud</code> codecs for <a href="https://uplang.dev">up</a>.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/up.audio/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/up.audio/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="https://github.com/KennethanCeyer/up.audio/releases"><img src="https://img.shields.io/github/v/release/KennethanCeyer/up.audio?style=flat&label=release&labelColor=222222&color=555555" alt="Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/up.audio?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://audio.uplang.dev"><img src="https://img.shields.io/badge/docs-audio.uplang.dev-555555?style=flat&labelColor=222222" alt="Docs" /></a>
</p>

<p align="center">
  <img src="./docs/assets/demo_dark.svg#gh-dark-mode-only" width="680" alt="up.audio demo" />
  <img src="./docs/assets/demo_light.svg#gh-light-mode-only" width="680" alt="up.audio demo" />
</p>

Build audio synthesizers, scientific IIR and FIR filters, spectral and MIR analyzers, studio mastering effects, and WAV, AIFF, AU, FLAC, or `.upaud` codecs directly in `up` without external C audio libraries. `up.audio` combines 5 `up`-native architectural pillars (type receiver extensions, modular `AudioGraph` DAGs, multi-core `upflow` parallelism plus `Pipe`/`side` streaming, single-pass lazy block-fused `DspChain`, and reactive `WatchParam`/`AudioMeter` streams) with 1:1 parity across `librosa`, `torchaudio`, `scipy.signal`, JUCE, and Web Audio API. Listen to synthesized tracks and explore the interactive Biquad studio at [audio.uplang.dev](https://audio.uplang.dev).

## Installation

Install `up.audio` with [upkg](https://upkg.uplang.dev):

```bash
up pkg add up.audio
```

Or declare it in `upkg.toml` and run `up pkg install` (requires `up` 0.3.0 or newer):

```toml
[toolchain]
up = "0.3.0"

[dependencies]
"up.audio" = "0.1.0"
```

## Quick Start

Chain receiver extensions, fuse a mastering pass with `.lazy()`, run complex STFT to COLA-verified ISTFT, and save a 16 bit stereo WAV in `main.up`:

```up
import { oscSine, synthChordFm } from up.audio

func main() {
    sr = 44100
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.5)
    master = chord
        .toStereo(0.0)
        .lazy(blockSize = 512)
        .highpass(80.0)
        .peaking(1000.0, 1.5, 1.0)
        .compress(thresholdDb = -18.0, ratio = 4.0)
        .reverb(roomSize = 0.6, damping = 0.3, wet = 0.25)
        .limiter(-1.0)
        .collect()
        .normalizeLufs(-14.0)

    written = master.save("chord_master.wav")
    spec = oscSine(440.0, 0.25, sr, 0.8).stft(nFft = 1024, hop = 256)
    rebuilt = spec.istft(hop = 256)
    print("wrote bytes:", written, "lufs:", formatFloat(master.lufs(), 2), "istft frames:", rebuilt.frames)
}
```

Run with optimization enabled:

```bash
up run -O3 main.up
```

## 5 `up`-Native Architectural Pillars

1. **Type Receiver Extensions**: Fluent method chains on `AudioBuffer`, `Spectrogram`, `[float]`, and `AudioArray` (`samples.toAudio()`, `buf.highpass(80.0).compress().limiter(-1.0).normalizeLufs(-14.0).save("master.wav")`, `buf.encodeFlac()`, `buf.stft().toMel().toDb()`, `buf.toNdArray()`).
2. **Modular `AudioGraph` Routing**: Web Audio and JUCE style DAG builder (`audioGraph(48000, 2, (g: AudioGraph) => { ... })`) connecting oscillators, samplers, Biquad/SVF filters, parametric EQ, dynamics, reverb, and live `Analyzer` nodes.
3. **`upflow` Multi-Core Parallelism & Streaming**: Real OS-thread worker pools (`AudioFlowPool`, `AudioFlowGroup`, `stftParallel`, `istftParallel`, `cqtParallel`, `mixParallel`) plus `side func` + `Pipe` streaming (`buf.chunks(512)` and `streamProcessFile`).
4. **Lazy Block-Fused DSP Pipelines**: `buf.lazy(512)` fuses multi-stage chains into 1 cache-resident block pass with 0 intermediate full-buffer allocations (**3.34x faster**, 83 ms vs 277 ms on a 7 stage 10 s 48 kHz mastering chain).
5. **Reactive Automation & Metering**: `WatchParam` with `.stream().filter().map().subscribe().collect()`, zipper-free linear/exponential `ParamSmoother`, `ReactiveDspProcessor`, and live `AudioMeter` (`peakStream`, `rmsStream`, `lufsStream`, `onsetStream`).

## DSP Signal Pipeline

Every generator, filter, effect, analyzer, and codec reads and returns an immutable `AudioBuffer` (interleaved 64 bit float samples), so you can chain stages in any order:

![up.audio DSP signal flow](./docs/assets/dsp_pipeline_dark.svg#gh-dark-mode-only)
![up.audio DSP signal flow](./docs/assets/dsp_pipeline_light.svg#gh-light-mode-only)

## Examples and Audio Demos

Play every synthesized 44.1 kHz stereo WAV track in the browser at [audio.uplang.dev/examples](https://audio.uplang.dev/examples), or inspect each runnable folder under [examples/](./examples/README.md).

| Demo Folder | Waveform Preview | Raw WAV |
| --- | --- | --- |
| [FM Polyphonic Chords](./examples/01_fm_chords/) | <a href="https://audio.uplang.dev/examples#01_fm_chords"><img src="./examples/01_fm_chords/waveform_dark.svg#gh-dark-mode-only" width="340" alt="FM Chords waveform" /><img src="./examples/01_fm_chords/waveform_light.svg#gh-light-mode-only" width="340" alt="FM Chords waveform" /></a> | [fm_chords.wav](./examples/01_fm_chords/fm_chords.wav) |
| [Karplus-Strong Pluck](./examples/02_karplus_pluck/) | <a href="https://audio.uplang.dev/examples#02_karplus_pluck"><img src="./examples/02_karplus_pluck/waveform_dark.svg#gh-dark-mode-only" width="340" alt="Karplus Arpeggio waveform" /><img src="./examples/02_karplus_pluck/waveform_light.svg#gh-light-mode-only" width="340" alt="Karplus Arpeggio waveform" /></a> | [karplus_arp.wav](./examples/02_karplus_pluck/karplus_arp.wav) |
| [Moog Ladder Synth](./examples/03_moog_synth/) | <a href="https://audio.uplang.dev/examples#03_moog_synth"><img src="./examples/03_moog_synth/waveform_dark.svg#gh-dark-mode-only" width="340" alt="Moog Synth waveform" /><img src="./examples/03_moog_synth/waveform_light.svg#gh-light-mode-only" width="340" alt="Moog Synth waveform" /></a> | [moog_synth.wav](./examples/03_moog_synth/moog_synth.wav) |
| [Studio FX Chain](./examples/04_studio_fx_chain/) | <a href="https://audio.uplang.dev/examples#04_studio_fx_chain"><img src="./examples/04_studio_fx_chain/waveform_dark.svg#gh-dark-mode-only" width="340" alt="FX Chain waveform" /><img src="./examples/04_studio_fx_chain/waveform_light.svg#gh-light-mode-only" width="340" alt="FX Chain waveform" /></a> | [fx_showcase.wav](./examples/04_studio_fx_chain/fx_showcase.wav) |

Additional folders: [Spectral Analysis (Mel Spectrogram and MFCC)](./examples/05_spectral_analysis/) and [Codecs and Multi-Track Mixer](./examples/06_codecs_and_mixer/).

<p align="center">
  <img src="./examples/05_spectral_analysis/spectrogram_dark.svg#gh-dark-mode-only" width="680" alt="40 band Mel spectrogram rendered by up.audio" />
  <img src="./examples/05_spectral_analysis/spectrogram_light.svg#gh-light-mode-only" width="680" alt="40 band Mel spectrogram rendered by up.audio" />
</p>

## Benchmarks

> [!NOTE]
> **Benchmarking environment:** Collected on an isolated ephemeral **GCP `n2-standard-8` (Intel Ice Lake Xeon @ 2.60 GHz, 8 vCPU, 31.3 GB RAM, Ubuntu 24.04.5 LTS)** with OS page caches dropped before timing, 3 warmup runs + median of 9 measured runs, and verified output checksums across `up.audio` (`-O3`), **SciPy 1.18.1 + NumPy 2.5.5** (`scipy.signal`, `scipy.io.wavfile`), **librosa 1.0.1 + soundfile 0.14.0**, **C GCC 13.3 + FFTW3 3.3.10 + libsndfile 1.2.2 (`-O3 -march=native`)**, and **Rust 1.100.1 + `rustfft` 6.4.1 + `hound` 3.5.1 (`--release`, `target-cpu=native`)** ([CI run](https://github.com/KennethanCeyer/up/actions/runs/49958118443)).
>
> **Scope and limits:** Single-threaded 64 bit float DSP execution compiled with `up 0.2.0 -O3`. Specialized C/Rust assembly and SIMD libraries (such as FFTW3, libsndfile, and `rustfft`) remain faster on FFT/Mel transforms and bulk convolution, while `up.audio` outperforms SciPy on Biquad IIR (1.31x), STFT 1024 (1.35x), FM + Karplus-Strong synthesis (5.72x, 1022x real-time), and WAV PCM16 I/O (1.98x vs SciPy, 2.33x vs librosa + soundfile, 3.42x vs Rust `hound`) in a standalone pure `up` package with no native C audio dependencies. Reproduce locally via `node benchmarks/libraries/run_library_benchmarks.mjs` or report workload findings via [issues](https://github.com/KennethanCeyer/up.audio/issues).

![up.audio GCP n2-standard-8 benchmarks](./docs/assets/bench_n2_dark.svg#gh-dark-mode-only)
![up.audio GCP n2-standard-8 benchmarks](./docs/assets/bench_n2_light.svg#gh-light-mode-only)

<details>
<summary>Full measured results table on GCP n2-standard-8 (3 warmup + median of 9 runs, verified checksums)</summary>

| Workload | Metric | `up.audio` (`-O3`) | C (`FFTW3` / `libsndfile`) | Rust (`rustfft` / `hound`) | SciPy 1.18.1 | librosa 1.0.1 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Biquad Lowpass IIR | MSamples/s (higher) | **188.19** | 210.49 | 196.22 | 143.85 | - |
| 64 Tap FIR Filter | MSamples/s (higher) | **32.74** | 55.13 | 155.00 | 60.82 | - |
| STFT 1024 (256 hop) | us/frame (lower) | **9.10** | 1.90 | 5.36 | 12.27 | 6.50 |
| 40 Band Log Mel Spectrogram | us/frame (lower) | **23.95** | 2.95 | 4.21 | 14.17 | 10.24 |
| FM + Karplus Synth | x Real-Time (higher) | **1022.49** | 1874.06 | 1419.55 | 178.72 | - |
| WAV PCM16 I/O | MSamples/s (higher) | **235.74** | 741.57 | 68.97 | 119.03 | 101.35 |

</details>

## Documentation

| Guide | What it covers |
| --- | --- |
| [User Guide](./docs/GUIDE.md) | `AudioBuffer` PCM layout, PolyBLEP/FM/Karplus synthesis, Biquad/Moog/FIR filtering, STFT/MFCC/YIN MIR, studio FX, and codecs |
| [1:1 Parity Matrix & Architecture Audit](./docs/audio_parity.md) | 1:1 API parity against `librosa`, `torchaudio`, `scipy.signal`, JUCE, and Web Audio plus 5 `up`-native pillars and benchmarks |
| [API Reference](./docs/REFERENCE.md) | Complete signatures across all 14 `up.audio` modules (452 symbols, 100% documented) |
| [Examples Gallery](./examples/README.md) | 6 runnable synthesis, mastering, spectral analysis, and codec programs with WAV and SVG outputs |
| [Interactive Website](https://audio.uplang.dev) | Browser WAV playback, interactive Biquad filter studio, and benchmarks at [audio.uplang.dev](https://audio.uplang.dev) |

## License

Apache-2.0. See [LICENSE](./LICENSE).
