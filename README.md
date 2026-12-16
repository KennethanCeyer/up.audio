<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="440" alt="up.audio logo" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="440" alt="up.audio logo" />
</p>

<p align="center">
  Native audio DSP, synthesis, spectral analysis, studio effects, and codec library for up.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/up.audio/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/up.audio/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="https://github.com/KennethanCeyer/up.audio/releases"><img src="https://img.shields.io/github/v/release/KennethanCeyer/up.audio?style=flat&label=release&labelColor=222222&color=555555" alt="Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/up.audio?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://audio.uplang.dev"><img src="https://img.shields.io/badge/docs-audio.uplang.dev-555555?style=flat&labelColor=222222" alt="Live Docs" /></a>
</p>

![up.audio CLI demo](./docs/assets/demo_dark.svg#gh-dark-mode-only)
![up.audio CLI demo](./docs/assets/demo_light.svg#gh-light-mode-only)

`up.audio` provides interleaved 64 bit floating point buffers, PolyBLEP and FM synthesis, RBJ Biquad and 3 band parametric EQ filters, radix 2 FFT/STFT/MFCC and YIN pitch analysis, studio effects, and native WAV, AU, and `.upaud` codecs with zero external C dependencies.

## Signal Pipeline

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/dsp_pipeline_dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/dsp_pipeline_light.svg">
    <img src="./docs/assets/dsp_pipeline_light.svg" alt="up.audio DSP signal flow diagram" width="840">
  </picture>
</p>

Every stage operates on immutable `AudioBuffer` values so synthesis, resampling, filtering, effects chains, spectral feature extraction, and file export compose cleanly in one compiled native binary.

## Installation and Quick Start

Install the standalone `up` 0.2.0+ toolchain for your platform and add `up.audio` to your project:

| Platform | Install Command |
| :--- | :--- |
| Linux (x86_64 / arm64) | `curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/up/main/install.sh \| sh && upkg add up.audio` |
| macOS (Apple Silicon / Intel) | `curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/up/main/install.sh \| sh && upkg add up.audio` |
| Windows (PowerShell) | `irm https://raw.githubusercontent.com/KennethanCeyer/up/main/install.ps1 \| iex; upkg add up.audio` |

Declare the dependency in `upkg.toml` if managing manifests manually:

```toml
[package]
name = "my-audio-app"
version = "0.1.0"

[dependencies]
"up.audio" = "0.1.0"
```

Create `main.up` to synthesize a polyphonic FM chord, apply 3 band parametric EQ and Schroeder reverb, estimate pitch with YIN, and save a 16 bit stereo WAV file:

```up
import mod

func main() {
    sr = 44100
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.5)
    stereo = eqThreeBand(chord.toStereo(0.0), 2.0, -1.0, 2.5, 200.0, 3800.0)
    master = fxSoftLimiter(fxReverb(stereo, 0.68, 0.35, 0.30), -0.5, 3.0)
    written = saveWav("chord_master.wav", master)

    pitch = pitchEstimateYin(oscSine(440.0, 0.2, sr, 0.8), 80.0, 1000.0, 0.15)
    print("wrote bytes:", written, "frames:", master.frames)
    print("peak:", formatFloat(master.peak(), 3), "rmsDb:", formatFloat(master.rmsDb(), 2))
    print("yin pitch:", formatFloat(pitch, 2), "Hz")
}
```

Compile and run with `up run -O2 main.up`:

```text
wrote bytes: 264644 frames: 66150
peak: 0.941 rmsDb: -13.82
yin pitch: 440.00 Hz
```

### Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| `up: command not found` | Install folder is missing from `PATH` | Add `~/.local/bin` (Unix) or `%LOCALAPPDATA%\up\bin` (Windows) to `PATH` |
| `audioFftInPlace` length mismatch | Input buffer length is not a power of 2 | Pad arrays to 256, 512, 1024, 2048, or 4096 samples |
| `AudioBuffer.concat` error | Channel count or sample rate differs | Align buffers with `toStereo(0.0)` and `resampleSinc(targetSr, 8)` |
| Silent WAV output | Gain or amplitude is near 0.0 | Check `buf.peak()` or normalize with `buf.normalizeLufs(-14.0)` |

## Interactive Audio Demos and Spectrogram

Click any waveform preview below to open the live browser player and interactive Biquad filter studio on [audio.uplang.dev/#demos](https://audio.uplang.dev/#demos), or download the raw 44.1 kHz stereo WAV files directly.

| Track | Waveform Preview (Click to Play Live) | Raw WAV |
| :--- | :--- | :--- |
| **FM Polyphonic Chords** | <a href="https://audio.uplang.dev/#demos"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/fm_chords_wave.svg"><source media="(prefers-color-scheme: light)" srcset="./docs/assets/fm_chords_wave_light.svg"><img src="./docs/assets/fm_chords_wave_light.svg" width="320" alt="FM Chords waveform" /></picture></a> | [fm_chords.wav](./docs/assets/fm_chords.wav) |
| **Karplus-Strong Arpeggio** | <a href="https://audio.uplang.dev/#demos"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/karplus_arp_wave.svg"><source media="(prefers-color-scheme: light)" srcset="./docs/assets/karplus_arp_wave_light.svg"><img src="./docs/assets/karplus_arp_wave_light.svg" width="320" alt="Karplus Arpeggio waveform" /></picture></a> | [karplus_arp.wav](./docs/assets/karplus_arp.wav) |
| **Moog Ladder Synth** | <a href="https://audio.uplang.dev/#demos"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/moog_synth_wave.svg"><source media="(prefers-color-scheme: light)" srcset="./docs/assets/moog_synth_wave_light.svg"><img src="./docs/assets/moog_synth_wave_light.svg" width="320" alt="Moog Synth waveform" /></picture></a> | [moog_synth.wav](./docs/assets/moog_synth.wav) |
| **FX Chain Dry vs Wet** | <a href="https://audio.uplang.dev/#demos"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/fx_showcase_wave.svg"><source media="(prefers-color-scheme: light)" srcset="./docs/assets/fx_showcase_wave_light.svg"><img src="./docs/assets/fx_showcase_wave_light.svg" width="320" alt="FX Showcase waveform" /></picture></a> | [fx_showcase.wav](./docs/assets/fx_showcase.wav) |

Below is a 40 band Mel spectrogram of `fm_chords.wav` rendered natively by `up.audio` via `renderSpectrogramSvg`:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/spectrogram_dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/spectrogram_light.svg">
    <img src="./docs/assets/spectrogram_light.svg" alt="Mel spectrogram rendered by up.audio" width="640">
  </picture>
</p>

## Feature Parity

| Capability | up.audio | librosa | SciPy.signal | Rust dasp / rodio |
| :--- | :--- | :--- | :--- | :--- |
| PolyBLEP, FM, Karplus-Strong, Wavetable | Built in | No | Basic waves | Partial |
| ADSR Envelope and LFO Tremolo / Vibrato | Built in | No | No | Manual |
| RBJ Biquad, Shelving, 3 Band EQ, Moog Ladder | Built in | No | IIR / FIR only | External crate |
| Windowed-Sinc Resampling and LUFS Loudness | Built in | Built in | Resampling only | External crate |
| FFT, STFT, Mel Spectrogram, MFCC | Built in | Built in | STFT only | External crate |
| YIN Pitch, Onset Detection, Flux, Rolloff | Built in | Built in | No | No |
| Reverb, Delay, Chorus, Flanger, Comp, Limiter | Built in | No | No | Basic / external |
| WAV (16 / F32), AU, Lossless `.upaud`, SVG | Built in | Via soundfile | WAV only | WAV / OGG decode |

## Filter and Codec Reference

| Filter or Codec | Characteristics | Key Functions |
| :--- | :--- | :--- |
| RBJ Biquad IIR | 12 dB/oct lowpass, highpass, bandpass, notch, peaking, low/high shelf | `biquadLowpass`, `biquadPeaking`, `eqThreeBand` |
| Moog Ladder and FIR | 24 dB/oct resonant 4 pole ladder and linear phase windowed-sinc FIR | `moogLadderLowpass`, `firLowpassKernel`, `applyFir` |
| RIFF WAV | 16 bit signed PCM and 32 bit IEEE float, mono or multi-channel | `saveWav`, `saveWavFloat`, `loadWav` |
| Sun/NeXT AU and `.upaud` | 16 bit big endian AU and lossless delta plus zlib `.upaud` | `saveAu`, `loadAu`, `saveUpaud`, `loadUpaud` |

## Benchmarks

Measured with `node benchmarks/run_benchmarks.mjs` on Intel Xeon 2.20 GHz (4 vCPU, Linux x86_64) comparing `up 0.2.0` (`-O3`, embedded LLVM 18) against C99 (`cc -O3`) and Python 3.12 (stdlib). Full interactive charts live at [audio.uplang.dev/benchmarks](https://audio.uplang.dev/benchmarks).

| Benchmark | up.audio (-O3) | C99 (-O3) | Python 3.12 | Speedup vs Python |
| :--- | ---: | ---: | ---: | ---: |
| RBJ Biquad Lowpass (88,200 samples) | 116.36 MSamples/s | 169.17 MSamples/s | 5.35 MSamples/s | 21.7x |
| 3 Band Parametric EQ (88,200 samples) | 37.54 MSamples/s | 54.33 MSamples/s | 1.94 MSamples/s | 19.3x |
| FIR 65 Tap Lowpass (44,100 samples) | 3.36 MSamples/s | 15.20 MSamples/s | 0.11 MSamples/s | 31.0x |
| Radix 2 FFT (1024 point) | 27.32 us/frame | 20.84 us/frame | 3550.48 us/frame | 130.1x |
| STFT Spectrogram (171 frames) | 34.52 us/frame | 22.88 us/frame | 3677.40 us/frame | 106.5x |
| MFCC (40 Mel / 13 Coeff) | 75.87 us/frame | 33.36 us/frame | 4393.06 us/frame | 57.9x |
| YIN Pitch Estimator (2048 window) | 1719.25 us/frame | 1674.43 us/frame | 114560.24 us/frame | 66.6x |
| 4 Voice FM Polyphony (2.0 s) | 74.20x RT | 99.88x RT | 12.34x RT | 6.0x |
| Karplus-Strong Arpeggio (2.0 s) | 1888.40x RT | 2166.93x RT | 140.39x RT | 13.5x |
| Studio FX Chain (2.0 s) | 114.80x RT | 241.18x RT | 8.47x RT | 13.6x |
| WAV 16 Bit Encode (stereo 2.0 s) | 46.58 MSamples/s | 173.24 MSamples/s | 1.00 MSamples/s | 46.6x |
| WAV 16 Bit Decode (stereo 2.0 s) | 78.07 MSamples/s | 1682.44 MSamples/s | 7.83 MSamples/s | 10.0x |
| Sun/NeXT AU Roundtrip (stereo 2.0 s) | 15.09 MSamples/s | 171.01 MSamples/s | 0.90 MSamples/s | 16.7x |

## Documentation and Development

- Live Documentation and Studio: [audio.uplang.dev](https://audio.uplang.dev)
- User Guide: [docs/GUIDE.md](./docs/GUIDE.md)
- Complete API Reference (125/125 symbols, 100% docstring coverage): [docs/REFERENCE.md](./docs/REFERENCE.md)

Run the full test suite, docstring check, and benchmark suite locally:

```bash
up test --coverage --min-coverage 95 --no-cache tests/
node scripts/gen-docs.mjs --check
node benchmarks/run_benchmarks.mjs
```

## License

Apache-2.0. See [LICENSE](./LICENSE).
