# `up.audio` DSP & Synthesis Guide

## 1. Synthesis & Envelopes

`up.audio` includes band-limited PolyBLEP oscillators (`oscSaw`, `oscSquare`, `oscSine`, `oscTriangle`), 2-operator FM synthesis (`oscFm`), physical-modeled Karplus-Strong plucked strings (`karplusStrong`), white noise, ADSR envelopes, and polyphonic chord builders (`synthChordFm`).

```up
import up.audio

sr = 44100
chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.4)
pluck = karplusStrong(midiToFreq(64.0), 1.2, sr, 0.996, 42)
```

## 2. Filtering & Spectral Analysis

- **RBJ Biquad IIR**: `biquadLowpass`, `biquadHighpass`, `biquadBandpass`, `biquadNotch`, `biquadPeaking`
- **Analog-Modeled 4-Pole Resonant Filter**: `moogLadderLowpass`
- **Linear-Phase FIR**: `firLowpassKernel` + `applyFir`
- **Spectral & MIR**: `audioFftInPlace`, `stft`, `melSpectrogram`, `mfcc`, `spectralCentroid`, `zeroCrossingRate`, `detectPitchAutocorr`

## 3. Studio Effects & Multi-Track Mixing

Chain `fxDelay`, `fxReverb` (Schroeder 4-comb + 2-allpass), `fxChorus`, `fxCompressor`, `fxLimiter`, `fxDistortion`, and `fxBitcrush`, or arrange stems with `AudioMixer` (per-track gain, equal-power stereo pan, time offset, and master brickwall limiter).

## 4. Lossless Audio Codecs

- `saveWav` / `saveWavFloat` / `loadWav` (16-bit PCM & 32-bit IEEE Float WAV)
- `saveAu` / `loadAu` (Sun/NeXT AU)
- `saveUpaud` / `loadUpaud` (predictive delta coding + built-in `compress.zlibCompressBytes`)
