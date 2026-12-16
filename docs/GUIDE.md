# DSP and Synthesis Guide

This guide walks through the core modules in `up.audio` for developers building audio synthesis, filtering, spectral analysis, effects chains, and file I/O pipelines in `up`. Every example compiles directly with `up build -O3`.

## Audio Buffers

`AudioBuffer` holds interleaved 64 bit floating point samples with explicit frame count, channel count, and sample rate. Operations return new buffers rather than mutating inputs in place.

```up
import mod

func main() {
    sr = 44100
    tone = oscSine(440.0, 1.0, sr, 0.8)
    stereo = tone.toStereo(-0.2).fadeIn(0.02).fadeOut(0.05).normalize(0.95)
    print("duration:", formatFloat(stereo.duration(), 2), "rmsDb:", formatFloat(stereo.rmsDb(), 2))
}
```

Use `slice`, `concat`, `mixAt`, `resampleLinear`, and `trimSilence` for editing and sample rate conversion.

## Synthesis and Envelopes

`src/synth.up` provides band-limited PolyBLEP oscillators (`oscSaw`, `oscSquare`), pure waveforms (`oscSine`, `oscTriangle`), 2 operator FM synthesis (`oscFm`, `synthChordFm`), Karplus-Strong plucked strings (`karplusStrong`), deterministic white noise (`noiseWhite`), and linear ADSR envelopes (`applyAdsr`).

```up
import mod

func main() {
    sr = 44100
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 1.5, sr, 2.0, 2.4)
    pluck = karplusStrong(midiToFreq(64.0), 1.2, sr, 0.996, 42)
    out = chord.mixAt(pluck, 0, 0.6)
    _ = saveWav("synth.wav", out.toStereo(0.0))
}
```

## Filters

`src/filter.up` implements three filter families alongside conditioning utilities:

- RBJ Biquad IIR sections: `biquadLowpass`, `biquadHighpass`, `biquadBandpass`, `biquadNotch`, and `biquadPeaking`
- Resonant 4 pole ladder filter: `moogLadderLowpass`
- Linear phase FIR filtering: `firLowpassKernel` paired with `applyFir`
- Conditioning helpers: `dcBlock` and `preEmphasis`

```up
import mod

func main() {
    sr = 44100
    saw = oscSaw(110.0, 1.0, sr, 0.75)
    lp = biquadLowpass(1400.0, 0.707, sr).process(saw)
    warm = moogLadderLowpass(lp, 900.0, 0.55)
    _ = saveWav("filtered.wav", warm)
}
```

## Spectral Analysis

`src/dsp.up` contains Hann and Hamming windows, in-place radix 2 FFT/IFFT (`audioFftInPlace`), Short-Time Fourier Transform (`stft`), HTK Mel filterbanks (`melSpectrogram`), Mel-Frequency Cepstral Coefficients (`mfcc`), zero crossing rate (`zeroCrossingRate`), spectral centroid (`spectralCentroid`), autocorrelation pitch tracking (`detectPitchAutocorr`), and SVG waveform export (`renderWaveformSvg`).

```up
import mod

func main() {
    sr = 44100
    sig = oscFm(220.0, 2.0, 3.0, 1.0, sr, 0.7)
    spec = stft(sig, 1024, 512)
    coeffs = mfcc(sig, 1024, 512, 40, 13)
    print("frames:", spec.frames, "mfcc dims:", len(coeffs[0]))
}
```

## Studio Effects and Multi-Track Mixing

Chain `fxDelay`, `fxReverb`, `fxChorus`, `fxCompressor`, `fxLimiter`, `fxDistortion`, and `fxBitcrush`, or arrange stems on a stereo timeline with `AudioMixer`.

```up
import mod

func main() {
    sr = 44100
    mix = AudioMixer(sr)
    mix.addTrack(karplusStrong(220.0, 1.0, sr, 0.996, 1), 0.75, -0.4, 0.0)
    mix.addTrack(karplusStrong(329.63, 1.0, sr, 0.996, 2), 0.75, 0.4, 0.25)
    master = fxReverb(mix.render(), 0.7, 0.35, 0.28)
    _ = saveWav("mix.wav", master)
}
```

## Audio Codecs

`src/codec.up` reads and writes standard PCM containers with zero external codec libraries:

- 16 bit PCM WAV: `wavEncode16`, `wavDecode`, `saveWav`, `loadWav`
- 32 bit IEEE float WAV: `wavEncodeF32`, `wavDecode`, `saveWavFloat`
- Sun/NeXT 16 bit PCM AU: `auEncode16`, `auDecode`, `saveAu`, `loadAu`
- Lossless delta plus zlib `.upaud`: `upaudEncode`, `upaudDecode`, `saveUpaud`, `loadUpaud`

See [docs/REFERENCE.md](./REFERENCE.md) for the complete generated signature and parameter reference for all 95 exported symbols.
