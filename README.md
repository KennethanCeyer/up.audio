<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="440" alt="up.audio" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="440" alt="up.audio" />
</p>

<p align="center">
  Audio DSP, synthesis, Biquad and FIR filtering, FFT/STFT/MFCC analysis, studio effects, and WAV/AU codecs for <a href="https://uplang.dev">up</a>.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/up.audio/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/up.audio/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="./docs/REFERENCE.md"><img src="https://img.shields.io/badge/docstrings-100%25-555555?style=flat&labelColor=222222" alt="100 percent docstring coverage" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/up.audio?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://audio.uplang.dev"><img src="https://img.shields.io/badge/docs-live-555555?style=flat&labelColor=222222" alt="Live Docs" /></a>
</p>

![up.audio terminal demo](./docs/assets/demo_dark.svg#gh-dark-mode-only)
![up.audio terminal demo](./docs/assets/demo_light.svg#gh-light-mode-only)

`up.audio` is a first-party [`upkg`](https://upkg.uplang.dev) package for multi-channel audio buffers, band-limited synthesis, IIR/FIR filtering, spectral feature extraction, studio effects, and lossless audio I/O. It compiles directly to native machine code through LLVM 18 with zero external C dependencies and 98.9 percent test coverage.

## Install

```bash
upkg add up.audio
```

## Quick Start

Synthesize a 4 voice FM chord, filter it with a lowpass biquad, add stereo Schroeder reverb and limiting, and write a 16 bit PCM WAV file.

```up
import mod

func main() {
    sr = 44100
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.4)
    filtered = biquadLowpass(1800.0, 0.707, sr).process(chord)
    master = fxLimiter(fxReverb(filtered.toStereo(0.0), 0.72, 0.35, 0.32), -0.5)
    _ = saveWav("chord.wav", master)
}
```

Compile and run the example natively with `up build -O3 examples/quickstart.up`.

## Synthesized Audio Demos

Clicking any waveform opens the interactive waveform player and live Web Audio Biquad filter studio at [audio.uplang.dev/#demos](https://audio.uplang.dev/#demos). Direct `.wav` downloads are linked beside each track.

### FM Polyphonic Chords and Schroeder Reverb

Download raw audio: [`fm_chords.wav`](./docs/assets/fm_chords.wav)

[![FM Chords waveform — click to play at audio.uplang.dev/#demos](./docs/assets/fm_chords_wave.svg)](https://audio.uplang.dev/#demos)

### Karplus-Strong Plucked Arpeggio and Stereo Delay

Download raw audio: [`karplus_arp.wav`](./docs/assets/karplus_arp.wav)

[![Karplus-Strong arpeggio waveform — click to play at audio.uplang.dev/#demos](./docs/assets/karplus_arp_wave.svg)](https://audio.uplang.dev/#demos)

### PolyBLEP Sawtooth and 4 Pole Moog Ladder Lead

Download raw audio: [`moog_synth.wav`](./docs/assets/moog_synth.wav)

[![Moog ladder synth waveform — click to play at audio.uplang.dev/#demos](./docs/assets/moog_synth_wave.svg)](https://audio.uplang.dev/#demos)

To generate compact H.264/AAC `.mp4` previews from these tracks for GitHub drag-and-drop video embeds, run `bash scripts/build-readme-audio-mp4.sh`.

## Benchmarks

Measured on Intel Xeon 2.20 GHz (4 vCPU, Linux x86_64) comparing `up.audio` compiled with `up 0.2.0` (`LLVM 18 -O3`) against equivalent C99 (`Clang/Zig cc -O3`) and pure Python 3.12 stdlib implementations. Reproduce all measurements locally with `node benchmarks/run_benchmarks.mjs`.

| Benchmark | Workload | `up -O3` | `C -O3` | Python 3.12 | Speedup vs Python |
| --- | --- | ---: | ---: | ---: | ---: |
| RBJ Biquad Lowpass | 2.0 s mono @ 44.1 kHz | 61.62 MSamples/s | 83.24 MSamples/s | 2.49 MSamples/s | 24.8x |
| FIR 65 Tap Lowpass | 1.0 s mono @ 44.1 kHz | 1.96 MSamples/s | 7.71 MSamples/s | 0.05 MSamples/s | 37.2x |
| Radix 2 FFT (1024 pt) | 1024 point complex FFT | 45.16 us/frame | 27.93 us/frame | 10746.05 us/frame | 237.7x |
| STFT Spectrogram | 2.0 s, nFft 1024, hop 512 | 61.80 us/frame | 32.47 us/frame | 8095.75 us/frame | 131.0x |
| MFCC (40 Mel, 13 Coeff) | 2.0 s, nFft 1024, hop 512 | 194.68 us/frame | 51.60 us/frame | 9369.42 us/frame | 48.1x |
| 4 Voice FM Polyphony | 4 note FM chord + ADSR, 2.0 s | 49.73x RT | 66.51x RT | 4.86x RT | 10.2x |
| Karplus-Strong Pluck | 4 note arpeggio, 2.0 s | 1863.41x RT | 2107.74x RT | 43.13x RT | 43.2x |
| Studio FX Chain | Delay, Reverb, Comp, Limiter | 62.90x RT | 196.85x RT | 3.76x RT | 16.7x |
| WAV 16 Bit Encode | 2.0 s stereo PCM | 25.17 MSamples/s | 95.19 MSamples/s | 0.42 MSamples/s | 60.6x |
| WAV 16 Bit Decode | 2.0 s stereo PCM | 36.97 MSamples/s | 710.56 MSamples/s | 2.83 MSamples/s | 13.0x |
| Sun/NeXT AU Roundtrip | 2.0 s stereo encode + decode | 7.59 MSamples/s | 47.45 MSamples/s | 0.47 MSamples/s | 16.0x |

Full JSON results and interactive charts are published at [audio.uplang.dev/benchmarks](https://audio.uplang.dev/benchmarks) and stored in [`benchmarks/results.json`](./benchmarks/results.json).

## Documentation

- [DSP and Synthesis Guide](./docs/GUIDE.md)
- [API Reference (95 symbols, 100 percent docstring coverage)](./docs/REFERENCE.md)
- [Interactive Website and DSP Studio](https://audio.uplang.dev)

## License

Apache-2.0. See [LICENSE](./LICENSE).
