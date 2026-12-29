# up.audio User Guide

Use `up.audio` to synthesize instruments, shape sound with filters and effects, analyze pitch and spectrograms, and read or write WAV, AU, and `.upaud` files in pure `up`. This guide walks through practical audio tasks first and explains the underlying `AudioBuffer` model, filter designs, spectral MIR routines, and binary codecs. For exact signatures, see [docs/REFERENCE.md](./REFERENCE.md) or [audio.uplang.dev/reference](https://audio.uplang.dev/reference).

## Installation

Add `up.audio` to your project with [upkg](https://upkg.uplang.dev):

```bash
up pkg add up.audio
```

Or declare the dependency in `upkg.toml`:

```toml
[package]
name = "my-audio-app"
version = "0.1.0"

[toolchain]
up = "0.5.14"

[dependencies]
"up.audio" = "0.1.0"
```

Requires `up` 0.5.14 or newer (see [uplang.dev](https://uplang.dev)). Compile DSP chains with `-O3` (`up run -O3` / `up build -O3`).

```up
import { upAudioVersion } from up.audio

func main() {
    print("up.audio", upAudioVersion())
}
```

## DSP Signal Architecture

![up.audio DSP signal flow](./assets/dsp_pipeline_dark.svg#gh-dark-mode-only)
![up.audio DSP signal flow](./assets/dsp_pipeline_light.svg#gh-light-mode-only)

| Module | Core APIs | Responsibility |
| --- | --- | --- |
| `buffer.up` | `AudioBuffer`, `pan`, `fadeIn`/`Out`, `normalizeLufs`, `resampleSinc` | Interleaved IEEE 754 `float64` multi-channel PCM buffers, loudness metering, windowed-sinc resampling |
| `synth.up` | `oscSine`, `oscSaw`, `oscSquare`, `oscFm`, `karplusStrong`, `AdsrEnvelope` | Band-limited PolyBLEP oscillators, 2 operator FM, physical plucked strings, envelopes, LFOs |
| `filter.up` | `biquadLowpass`..`HighShelf`, `eqThreeBand`, `moogLadderLowpass`, `firLowpassKernel` | RBJ Direct Form II Transposed IIR biquads, 4 pole nonlinear Moog ladder, linear-phase windowed-sinc FIR |
| `dsp.up` | `stft`, `melSpectrogram`, `mfcc`, `spectralCentroid`, `pitchEstimateYin`, `detectOnsets` | Time-frequency analysis, music information retrieval, and monochrome SVG spectrogram/waveform export |
| `fx.up` | `fxDelay`, `fxReverb`, `fxChorus`, `fxCompressor`, `fxSoftLimiter`, `AudioMixer` | Time-based effects, dynamics processing, mastering limiters, and multi-track stem mixing |
| `codec.up` | `saveWav`/`loadWav`, `saveWavFloat`, `saveAu`/`loadAu`, `saveUpaud`/`loadUpaud` | Pure-`up` RIFF WAV (PCM16 & Float32), Sun/NeXT AU, and lossless delta+zlib `.upaud` |

## AudioBuffer and Resampling

Every sound you generate or load in `up.audio` lives in an `AudioBuffer`. You can slice, pan, fade, mix, normalize loudness, or resample a clip without mutating the original because every transform returns a new buffer. Internally, samples are stored as interleaved 64 bit floating point values in `[-1.0, 1.0]` (`frame * channels + ch`), avoiding quantization noise and intermediate clipping across long filter and effect chains.

- **Loudness normalization**: `normalizeLufs(targetLufs)` measures integrated loudness and applies uniform gain without altering dynamic contrast (use `-14.0` LUFS for streaming targets, followed by `fxSoftLimiter` to catch inter-sample peaks).
- **Resampling**: `resampleSinc(targetRate, taps)` applies a Kaiser/Hann-windowed sinc anti-aliasing filter before rate conversion to prevent fold-back aliasing when downsampling.

```up
import { oscSine } from up.audio

func main() {
    sr = 44100
    tone = oscSine(440.0, 1.0, sr, 0.8)
    stereo = tone.pan(-0.25).fadeIn(0.02).fadeOut(0.05)
    loud = stereo.normalizeLufs(-14.0)
    resampled = loud.resampleSinc(22050, 8)
    print("frames:", resampled.frames, "sr:", resampled.sampleRate, "rmsDb:", formatFloat(resampled.rmsDb(), 2))
}
```

## Synthesis and Modulation

Generate musical tones, polyphonic chords, plucked strings, and noise directly in code without loading external sample libraries.

- **Band-limited oscillators**: `oscSaw` and `oscSquare` use Polynomial Band-Limited Step (PolyBLEP) residual correction around phase discontinuities to suppress harsh high-frequency aliasing.
- **Physical modeling and FM**: `karplusStrong` excites a delay line with burst noise and damps reflections with a 1 pole lowpass loop filter; `oscFm` and `synthChordFm` perform phase modulation with configurable modulator ratio and index.
- **Envelopes and LFOs**: Shape note dynamics with `AdsrEnvelope` and add pitch or amplitude motion with `applyLfoVibrato` and `applyLfoTremolo`.

```up
import { applyLfoVibrato, saveWav, synthChordPoly } from up.audio

func main() {
    sr = 44100
    chord = synthChordPoly([60.0, 64.0, 67.0, 71.0], "saw", 1.5, sr, 0.02, 0.15, 0.65, 0.25)
    vib = applyLfoVibrato(chord, 5.0, 1.8)
    written = saveWav("poly_pad.wav", vib.toStereo(0.0))
    print("poly_pad.wav bytes:", written, "rmsDb:", formatFloat(vib.rmsDb(), 2))
}
```

## Filters and 3 Band Parametric EQ

Cut low-end rumble, boost bass, tame harsh highs, or sweep resonant synth lines using `eqThreeBand`, individual biquad sections, a ladder lowpass, or linear-phase FIR filters. Internally, biquads follow the Robert Bristow-Johnson (RBJ) Audio EQ Cookbook in Direct Form II Transposed (`y[n] = b0*x[n] + z1`), preserving 64 bit float precision even at low cutoff frequencies (`< 80 Hz`). For analog character, `moogLadderLowpass` cascades 4 `tanh`-saturated 1 pole stages with resonance feedback. When phase linearity matters (mastering crossovers or measurement), compute a symmetric windowed-sinc kernel via `firLowpassKernel` and convolve with `applyFir`.

```up
import { eqThreeBand, moogLadderLowpass, oscSaw, spectralCentroid } from up.audio

func main() {
    sr = 44100
    raw = oscSaw(110.0, 1.0, sr, 0.7)
    warm = moogLadderLowpass(raw, 950.0, 0.45)
    eqed = eqThreeBand(warm, 2.5, -1.5, 3.0, 200.0, 3800.0)
    print("centroid:", formatFloat(spectralCentroid(eqed, 1024), 1), "Hz")
}
```

## Spectral Analysis and MIR

Measure pitch in Hz, detect note attacks, extract speech or audio features, and export monochrome waveform or spectrogram SVGs directly from buffers.

- **STFT and Mel/MFCC**: `stft(buf, fftSize, hop)` applies Hann windowing and radix 2 FFT per frame; `melSpectrogram` projects power bins onto perceptually spaced Mel triangular filterbanks, and `mfcc` computes the discrete cosine transform for speech and audio classification features.
- **Pitch and Onsets**: `pitchEstimateYin` evaluates the Cumulative Mean Normalized Difference (CMND) function with parabolic interpolation for sub-sample fundamental frequency accuracy; `detectOnsets` tracks positive spectral flux peaks.
- **Visualization**: `renderWaveformSvg` and `renderSpectrogramSvg` export monochrome SVGs directly from `AudioBuffer` or Mel matrices.

```up
import { melSpectrogram, oscSine, pitchEstimateYin, renderSpectrogramSvg, spectralRolloff } from up.audio

func main() {
    sr = 44100
    sig = oscSine(440.0, 0.5, sr, 0.8)
    f0 = pitchEstimateYin(sig, 80.0, 1000.0, 0.15)
    roll = spectralRolloff(sig, 1024, 0.85)
    spec = melSpectrogram(sig, 1024, 512, 40)
    svg = renderSpectrogramSvg(spec, 640, 180, true)
    print("pitch:", formatFloat(f0, 2), "Hz rolloff:", formatFloat(roll, 1), "Hz svg:", len(svg))
}
```

## Studio Effects and Multi-Track Mixing

Chain `fxDelay`, `fxReverb` (Schroeder comb + allpass network), `fxChorus`, `fxFlanger`, `fxCompressor`, `fxDistortion`, `fxBitcrush`, `fxLimiter`, and `fxSoftLimiter`. Schedule multiple stems at independent sample offsets, gains, and stereo pan positions using `AudioMixer`:

```up
import { AudioMixer, fxReverb, fxSoftLimiter, karplusStrong, saveWav } from up.audio

func main() {
    sr = 44100
    mix = AudioMixer(sr)
    mix.addTrack(karplusStrong(220.0, 1.0, sr, 0.996, 1), 0.75, -0.4, 0.0)
    mix.addTrack(karplusStrong(329.63, 1.0, sr, 0.996, 2), 0.75, 0.4, 0.25)
    master = fxSoftLimiter(fxReverb(mix.render(), 0.65, 0.35, 0.3), -0.5, 3.0)
    written = saveWav("mix_master.wav", master)
    print("mix_master.wav bytes:", written, "rmsDb:", formatFloat(master.rmsDb(), 2))
}
```

## Codecs: WAV, AU, and Lossless `.upaud`

Export finished audio for browsers and DAWs, save floating point mastering stems with headroom above 0 dBFS, or store lossless audio in a smaller archive.

| Format | Functions | Storage | Best Used For |
| --- | --- | --- | --- |
| **WAV PCM16** | `saveWav` / `loadWav` | 16 bit signed integer RIFF | Universal playback, DAWs, browsers |
| **WAV Float32** | `saveWavFloat` | 32 bit IEEE float RIFF | Mastering stems with > 0 dBFS headroom |
| **Sun/NeXT AU** | `saveAu` / `loadAu` | Big-endian 16 bit PCM | Minimal Unix audio tooling and archival pipelines |
| **`.upaud`** | `saveUpaud` / `loadUpaud` | Delta-encoded + zlib lossless | Compact lossless storage (~19% smaller than PCM16 WAV) |

Always apply `fxSoftLimiter` or `normalizeLufs` before writing 16 bit integer WAV or AU files to prevent hard digital clipping above `+/- 1.0`.
