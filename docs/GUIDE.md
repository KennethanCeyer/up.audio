# up.audio User Guide

This guide walks through installation, buffer operations, synthesis, filtering, spectral MIR analysis, studio effects, and codec I/O in `up.audio`. For exact function signatures and parameters, see [docs/REFERENCE.md](./REFERENCE.md) or browse [audio.uplang.dev/reference](https://audio.uplang.dev/reference).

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

[dependencies]
"up.audio" = "0.1.0"
```

Requires `up` 0.2.0 or newer (see [uplang.dev](https://uplang.dev)). Import the unified entry point `mod` in any `.up` file:

```up
import up.audio

func main() {
    print("up.audio", upAudioVersion())
}
```

## AudioBuffer and Resampling

`AudioBuffer` stores interleaved 64 bit floating point samples in `[-1.0, 1.0]`. All transformation methods return new buffers.

```up
import up.audio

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

Combine PolyBLEP oscillators (`oscSaw`, `oscSquare`), wavetable oscillators (`oscWavetable`), pink noise (`noisePink`), 2 operator FM (`oscFm`, `synthChordFm`), Karplus-Strong plucked strings (`karplusStrong`), `AdsrEnvelope`, and LFO tremolo/vibrato (`applyLfoTremolo`, `applyLfoVibrato`).

```up
import up.audio

func main() {
    sr = 44100
    chord = synthChordPoly([60.0, 64.0, 67.0, 71.0], "saw", 1.5, sr, 0.02, 0.15, 0.65, 0.25)
    vib = applyLfoVibrato(chord, 5.0, 1.8)
    _ = saveWav("poly_pad.wav", vib.toStereo(0.0))
}
```

## Filters and 3 Band Parametric EQ

Use `biquadLowpass`, `biquadHighpass`, `biquadBandpass`, `biquadNotch`, `biquadPeaking`, `biquadLowShelf`, `biquadHighShelf`, `eqThreeBand`, `moogLadderLowpass`, and linear phase `firLowpassKernel` + `applyFir`.

```up
import up.audio

func main() {
    sr = 44100
    raw = oscSaw(110.0, 1.0, sr, 0.7)
    warm = moogLadderLowpass(raw, 950.0, 0.45)
    eqed = eqThreeBand(warm, 2.5, -1.5, 3.0, 200.0, 3800.0)
    print("centroid:", formatFloat(spectralCentroid(eqed, 1024), 1), "Hz")
}
```

## Spectral Analysis and MIR

Extract time-frequency features and pitch/onset metadata with `stft`, `melSpectrogram`, `mfcc`, `spectralCentroid`, `spectralRolloff`, `spectralFlux`, `onsetStrength`, `detectOnsets`, and `pitchEstimateYin`. Render standalone monochrome SVGs with `renderWaveformSvg` and `renderSpectrogramSvg`.

```up
import up.audio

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

Chain `fxDelay`, `fxReverb`, `fxChorus`, `fxFlanger`, `fxCompressor`, `fxDistortion`, `fxBitcrush`, `fxLimiter`, and `fxSoftLimiter`, or schedule tracks in `AudioMixer`.

```up
import up.audio

func main() {
    sr = 44100
    mix = AudioMixer(sr)
    mix.addTrack(karplusStrong(220.0, 1.0, sr, 0.996, 1), 0.75, -0.4, 0.0)
    mix.addTrack(karplusStrong(329.63, 1.0, sr, 0.996, 2), 0.75, 0.4, 0.25)
    master = fxSoftLimiter(fxReverb(mix.render(), 0.65, 0.35, 0.3), -0.5, 3.0)
    _ = saveWav("mix_master.wav", master)
}
```

## WAV, AU, and Lossless .upaud Codecs

Save and load 16 bit PCM WAV (`saveWav`, `loadWav`), 32 bit IEEE float WAV (`saveWavFloat`), Sun/NeXT AU (`saveAu`, `loadAu`), and delta plus zlib `.upaud` (`saveUpaud`, `loadUpaud`).
