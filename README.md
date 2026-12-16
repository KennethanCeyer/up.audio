<h1 align="center">up.audio</h1>

<p align="center">
  Official audio DSP, synthesis, Biquad/Moog/FIR filtering, FFT/STFT/MFCC spectral analysis, studio effects, and WAV/AU/.upaud codec library for <a href="https://uplang.dev">up</a>.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/up.audio/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/up.audio/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/up.audio?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://audio.uplang.dev"><img src="https://img.shields.io/badge/docs-audio.uplang.dev-555555?style=flat&labelColor=222222" alt="Docs" /></a>
</p>

`up.audio` is an official first-party [`upkg`](https://upkg.uplang.dev) package for audio synthesis, filtering, spectral analysis, studio effects, and lossless audio I/O with zero external native library dependencies. Verified at **98.9% test coverage** and **0 leaked bytes**.

## Synthesized Audio & Waveform Outputs

Listen directly to interactive `<audio>` players in the [web documentation](https://audio.uplang.dev) or download the generated `.wav` demos below:

### 1. Polyphonic FM Chord Progression + Schroeder Reverb ([`fm_chords.wav`](./docs/assets/fm_chords.wav))

![FM Chords Waveform](./docs/assets/fm_chords_wave.svg)

### 2. Karplus-Strong Plucked Acoustic Arpeggio + Stereo Delay ([`karplus_arp.wav`](./docs/assets/karplus_arp.wav))

![Karplus-Strong Arpeggio Waveform](./docs/assets/karplus_arp_wave.svg)

### 3. PolyBLEP Saw Synth + 4-Pole Moog Ladder Filter + Chorus + Compressor ([`moog_synth.wav`](./docs/assets/moog_synth.wav))

![Moog Synth Waveform](./docs/assets/moog_synth_wave.svg)

## Install

```bash
up pkg add up.audio
up pkg install
```

## Quick Start

```up
import up.audio

func main() {
    sr = 44100
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.4)
    filtered = biquadLowpass(1800.0, 0.707, sr).process(chord)
    master = fxLimiter(fxReverb(filtered.toStereo(0.0), 0.7, 0.35, 0.3), -0.5)
    _ = saveWav("chord.wav", master)
}
```

## Benchmarks (`up.audio -O3` vs SciPy 1.18.1 / NumPy)

Measured on 2.0 seconds of 44.1 kHz audio (88,200 samples, Linux x86_64):

| Workload | `up.audio` (`-O3`) | SciPy 1.18.1 / NumPy | Notes |
| --- | ---: | ---: | --- |
| **Biquad IIR Lowpass (2s @ 44.1 kHz)** | **1.40 ms** | 11.53 ms | **8.2× faster** (1,428× real-time) |
| **FM Synthesis (2s @ 44.1 kHz)** | **7.03 ms** | 6.85 ms | 1.0× parity (284× real-time) |
| **STFT (1024-pt, hop 512, 171 frames)** | 6.97 ms | **4.77 ms** | 287× real-time |
| **Schroeder Reverb (4 comb + 2 AP, 2s)** | **7.93 ms** | — | 252× real-time |
| **Peak RSS** | **6.9 MB** | 118.5 MB | **94% lower memory footprint** |

## Documentation

- [DSP & Synthesis Guide](./docs/GUIDE.md)
- [Web Documentation & Playable Demos](https://audio.uplang.dev)

## License

Apache License 2.0. See [LICENSE](./LICENSE).
