<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="440" alt="up.audio logo" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="440" alt="up.audio logo" />
</p>

<p align="center">
  Native audio synthesis, Biquad and Moog filters, STFT/MFCC spectral analysis, studio effects, and WAV, AU, and .upaud codecs for <a href="https://uplang.dev">up</a>.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/up.audio/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/up.audio/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="https://github.com/KennethanCeyer/up.audio/releases"><img src="https://img.shields.io/github/v/release/KennethanCeyer/up.audio?style=flat&label=release&labelColor=222222&color=555555" alt="Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/up.audio?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://audio.uplang.dev"><img src="https://img.shields.io/badge/docs-live-555555?style=flat&labelColor=222222" alt="Live Docs" /></a>
</p>

![up.audio demo](./docs/assets/demo_dark.svg#gh-dark-mode-only)
![up.audio demo](./docs/assets/demo_light.svg#gh-light-mode-only)

`up.audio` processes float64 multi-channel audio buffers with zero external C audio libraries. Listen to synthesized tracks and explore the interactive Biquad studio at [audio.uplang.dev](https://audio.uplang.dev).

## Installation

Install `up.audio` with [upkg](https://upkg.uplang.dev):

```bash
up pkg add up.audio
```

Or declare it in `upkg.toml` and run `up pkg install`:

```toml
[dependencies]
"up.audio" = "0.1.0"
```

## Quick Start

Synthesize an FM chord, apply 3 band EQ and Schroeder reverb, estimate pitch with YIN, and save a 16 bit stereo WAV in `main.up`:

```up
import up.audio

func main() {
    sr = 44100
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.5)
    stereo = eqThreeBand(chord.toStereo(0.0), 2.0, -1.0, 2.5, 200.0, 3800.0)
    master = fxSoftLimiter(fxReverb(stereo, 0.68, 0.35, 0.30), -0.5, 3.0)
    written = saveWav("chord_master.wav", master)

    pitch = pitchEstimateYin(oscSine(440.0, 0.2, sr, 0.8), 80.0, 1000.0, 0.15)
    print("wrote bytes:", written, "frames:", master.frames, "yin pitch:", formatFloat(pitch, 2), "Hz")
}
```

Run with optimization enabled:

```bash
up run -O3 main.up
```

## Examples and Audio Demos

Play every synthesized 44.1 kHz stereo WAV track in the browser at [audio.uplang.dev/examples](https://audio.uplang.dev/examples), or inspect each runnable folder under [examples/](./examples/README.md).

| Demo Folder | Waveform Preview | Raw WAV |
| --- | --- | --- |
| [FM Polyphonic Chords](./examples/01_fm_chords/) | <a href="https://audio.uplang.dev/examples#01_fm_chords"><img src="./examples/01_fm_chords/waveform_dark.svg#gh-dark-mode-only" width="320" alt="FM Chords waveform" /><img src="./examples/01_fm_chords/waveform_light.svg#gh-light-mode-only" width="320" alt="FM Chords waveform" /></a> | [fm_chords.wav](./examples/01_fm_chords/fm_chords.wav) |
| [Karplus-Strong Pluck](./examples/02_karplus_pluck/) | <a href="https://audio.uplang.dev/examples#02_karplus_pluck"><img src="./examples/02_karplus_pluck/waveform_dark.svg#gh-dark-mode-only" width="320" alt="Karplus Arpeggio waveform" /><img src="./examples/02_karplus_pluck/waveform_light.svg#gh-light-mode-only" width="320" alt="Karplus Arpeggio waveform" /></a> | [karplus_arp.wav](./examples/02_karplus_pluck/karplus_arp.wav) |
| [Moog Ladder Synth](./examples/03_moog_synth/) | <a href="https://audio.uplang.dev/examples#03_moog_synth"><img src="./examples/03_moog_synth/waveform_dark.svg#gh-dark-mode-only" width="320" alt="Moog Synth waveform" /><img src="./examples/03_moog_synth/waveform_light.svg#gh-light-mode-only" width="320" alt="Moog Synth waveform" /></a> | [moog_synth.wav](./examples/03_moog_synth/moog_synth.wav) |
| [Studio FX Chain](./examples/04_studio_fx_chain/) | <a href="https://audio.uplang.dev/examples#04_studio_fx_chain"><img src="./examples/04_studio_fx_chain/waveform_dark.svg#gh-dark-mode-only" width="320" alt="FX Chain waveform" /><img src="./examples/04_studio_fx_chain/waveform_light.svg#gh-light-mode-only" width="320" alt="FX Chain waveform" /></a> | [fx_showcase.wav](./examples/04_studio_fx_chain/fx_showcase.wav) |

Additional folders: [Spectral Analysis (Mel Spectrogram and MFCC)](./examples/05_spectral_analysis/) and [Codecs and Multi-Track Mixer](./examples/06_codecs_and_mixer/).

<p align="center">
  <img src="./examples/05_spectral_analysis/spectrogram_dark.svg#gh-dark-mode-only" width="640" alt="40 band Mel spectrogram rendered by up.audio" />
  <img src="./examples/05_spectral_analysis/spectrogram_light.svg#gh-light-mode-only" width="640" alt="40 band Mel spectrogram rendered by up.audio" />
</p>

## Benchmarks

Measured on an isolated ephemeral GCP `n2-standard-8` VM (Intel Ice Lake Xeon 2.60GHz, 8 vCPU, 32 GB RAM, Ubuntu 24.04) with verified numerical checksums across all languages and SciPy 1.18.1 ([CI run](https://github.com/KennethanCeyer/up/actions/runs/49846533007)).

<p align="center">
  <img src="./docs/assets/bench_n2_dark.svg#gh-dark-mode-only" width="820" alt="up.audio GCP n2-standard-8 benchmarks" />
  <img src="./docs/assets/bench_n2_light.svg#gh-light-mode-only" width="820" alt="up.audio GCP n2-standard-8 benchmarks" />
</p>

<details>
<summary><strong>Full Measured Results on GCP n2-standard-8</strong></summary>

| Workload | Metric | `up.audio` (`-O3`) | C++20 (`-O3 native`) | Rust (`-O3 native`) | Go | Java 21 JIT | SciPy 1.18.1 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Biquad Lowpass IIR | MSamples/s (higher) | **186.85** | 196.92 | 190.35 | 156.92 | 114.48 | 137.55 |
| 64 Tap FIR Filter | MSamples/s (higher) | **32.67** | 17.16 | 20.51 | 15.80 | 15.25 | 57.02 |
| STFT 1024 (512 hop) | us/frame (lower) | **9.15** | 16.38 | 19.97 | 23.88 | 20.26 | 7.12 |
| FM + Karplus Synth | x Real-Time (higher) | **970.87** | 298.36 | 369.25 | 236.80 | 211.91 | - |
| WAV PCM16 I/O | MSamples/s (higher) | **229.15** | 193.18 | 432.30 | 114.19 | 124.09 | - |

</details>

## Documentation

| Resource | Link |
| --- | --- |
| Live Website | [audio.uplang.dev](https://audio.uplang.dev) |
| Examples Gallery | [examples/](./examples/README.md) |
| User Guide | [docs/GUIDE.md](./docs/GUIDE.md) |
| API Reference (100% Coverage) | [docs/REFERENCE.md](./docs/REFERENCE.md) |
| Interactive Benchmarks | [audio.uplang.dev/benchmarks](https://audio.uplang.dev/benchmarks) |

## License

Apache-2.0. See [LICENSE](./LICENSE).
