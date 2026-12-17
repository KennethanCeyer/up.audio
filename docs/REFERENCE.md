# API Reference

Complete API reference for up.audio across 7 modules and 125 exported symbols.

## Modules

| Module | Source | Symbols | Summary |
| --- | --- | ---: | --- |
| [Module Entry](#mod) | `src/mod.up` | 1 | Package metadata and unified re-exports for all up.audio submodules. |
| [Audio Buffers](#buffer) | `src/buffer.up` | 35 | Interleaved multi-channel PCM container, mixing, panning, loudness, fades, and resampling. |
| [Synthesis](#synth) | `src/synth.up` | 21 | PolyBLEP oscillators, FM synthesis, Karplus-Strong plucked strings, white noise, and ADSR envelopes. |
| [Filters](#filter) | `src/filter.up` | 16 | RBJ Biquad IIR sections, 4 pole Moog ladder lowpass, windowed-sinc FIR kernels, DC block, and pre-emphasis. |
| [Spectral DSP](#dsp) | `src/dsp.up` | 22 | Hann and Hamming windows, in-place radix 2 FFT/IFFT, STFT, Mel spectrograms, MFCC, pitch detection, and SVG waveforms. |
| [Studio Effects](#fx) | `src/fx.up` | 13 | Delay, Schroeder reverb, LFO chorus, dynamic compressor, peak limiter, saturation, bitcrusher, and multi-track mixer. |
| [Audio Codecs](#codec) | `src/codec.up` | 17 | RIFF WAV (16 bit PCM and 32 bit IEEE float), Sun/NeXT AU, and lossless delta plus zlib .upaud codecs. |

## Module Entry

<a id="mod"></a>

Package metadata and unified re-exports for all up.audio submodules. Source file: `src/mod.up`.

### `upAudioVersion`

```up
func upAudioVersion() -> str
```

Return the current semantic version string of the up.audio package.

Returns: Semantic version string such as "0.1.0".

```up
import up.audio
func main() {
    print(upAudioVersion())
}
```

## Audio Buffers

<a id="buffer"></a>

Interleaved multi-channel PCM container, mixing, panning, loudness, fades, and resampling. Source file: `src/buffer.up`.

### `AUDIO_PI`

```up
const AUDIO_PI: float = 3.14159265358979323846
```

Ratio of a circle's circumference to its diameter (pi).

### `AUDIO_TAU`

```up
const AUDIO_TAU: float = 6.28318530717958647692
```

Full turn in radians (2 * pi).

### `dbToLinear`

```up
func dbToLinear(db: float) -> float
```

Convert a decibel value to a linear amplitude multiplier.

Parameters:
- `db`: Level in decibels (0.0 maps to 1.0).

Returns: Linear amplitude factor.

```up
import up.audio
func main() {
    gain = dbToLinear(-6.0)
    print(formatFloat(gain, 4))
}
```

### `linearToDb`

```up
func linearToDb(lin: float) -> float
```

Convert a linear amplitude value to decibels.

Values below 1e-12 clamp to -240.0 dB to avoid undefined logarithms.

Parameters:
- `lin`: Linear sample or RMS amplitude.

Returns: Level in decibels.

### `AudioBuffer`

```up
class AudioBuffer
```

Interleaved multi-channel floating-point PCM audio buffer.

Samples are stored as 64 bit floats in interleaved frame order (frame * channels + channel), typically normalized to [-1.0, 1.0].

### `AudioBuffer.init`

```up
func AudioBuffer.init(frames: int, channels: int, sampleRate: int, samples: List<float>)
```

Construct an AudioBuffer from explicit dimensions and an interleaved sample list.

Parameters:
- `frames`: Number of audio frames.
- `channels`: Number of channels per frame.
- `sampleRate`: Sampling rate in Hz.
- `samples`: Interleaved float samples of length frames * channels.

### `AudioBuffer.duration`

```up
func AudioBuffer.duration() -> float
```

Return the total playback duration of the buffer in seconds.

Returns: Duration in seconds, or 0.0 if sampleRate is non-positive.

### `AudioBuffer.get`

```up
func AudioBuffer.get(frame: int, ch: int) -> float
```

Read a single sample at the given frame and channel index.

Out of bounds coordinates return 0.0 without throwing.

Parameters:
- `frame`: Frame index starting at 0.
- `ch`: Channel index starting at 0.

Returns: Sample amplitude at (frame, ch), or 0.0 if out of range.

### `AudioBuffer.set`

```up
func AudioBuffer.set(frame: int, ch: int, v: float) -> nil
```

Write a single sample at the given frame and channel index.

Out of bounds writes are ignored safely.

Parameters:
- `frame`: Frame index starting at 0.
- `ch`: Channel index starting at 0.
- `v`: New sample value.

Returns: nil

### `AudioBuffer.clone`

```up
func AudioBuffer.clone() -> AudioBuffer
```

Return an independent deep copy of this AudioBuffer.

Returns: Cloned AudioBuffer with copied sample memory.

### `AudioBuffer.toMono`

```up
func AudioBuffer.toMono() -> AudioBuffer
```

Downmix all channels to a single mono channel by averaging per frame.

Returns: Single channel AudioBuffer with the same frame count and sample rate.

### `AudioBuffer.toStereo`

```up
func AudioBuffer.toStereo(pan: float) -> AudioBuffer
```

Convert the buffer to stereo using constant power panning.

Parameters:
- `pan`: Stereo position clamped to [-1.0, 1.0] where -1.0 is left and 1.0 is right.

Returns: Stereo AudioBuffer with equal power left and right gains.

### `AudioBuffer.slice`

```up
func AudioBuffer.slice(startFrame: int, endFrame: int) -> AudioBuffer
```

Extract a contiguous range of frames [startFrame, endFrame).

Parameters:
- `startFrame`: Inclusive start frame index, clamped to [0, frames].
- `endFrame`: Exclusive end frame index, clamped to [startFrame, frames].

Returns: New AudioBuffer containing the sliced frame range.

### `AudioBuffer.concat`

```up
func AudioBuffer.concat(other: AudioBuffer) -> AudioBuffer
```

Concatenate another AudioBuffer directly after this buffer.

Throws an Error if channel counts or sample rates do not match.

Parameters:
- `other`: Buffer to append.

Returns: Combined AudioBuffer with length frames + other.frames.

### `AudioBuffer.mixAt`

```up
func AudioBuffer.mixAt(other: AudioBuffer, offsetFrames: int, gain: float) -> AudioBuffer
```

Mix another AudioBuffer into this buffer at a frame offset with a linear gain.

Automatically expands output length and channel count to fit both inputs.

Parameters:
- `other`: Source buffer to overlay.
- `offsetFrames`: Frame offset where other begins.
- `gain`: Linear gain multiplier applied to other.

Returns: New mixed AudioBuffer.

### `AudioBuffer.applyGain`

```up
func AudioBuffer.applyGain(gain: float) -> AudioBuffer
```

Scale every sample in the buffer by a constant linear gain factor.

Parameters:
- `gain`: Linear amplitude multiplier.

Returns: Scaled AudioBuffer.

### `AudioBuffer.peak`

```up
func AudioBuffer.peak() -> float
```

Compute the maximum absolute sample amplitude across all channels.

Returns: Peak linear amplitude in [0.0, +inf).

### `AudioBuffer.rms`

```up
func AudioBuffer.rms() -> float
```

Compute the root mean square (RMS) amplitude across all samples.

Returns: Linear RMS amplitude, or 0.0 for an empty buffer.

### `AudioBuffer.rmsDb`

```up
func AudioBuffer.rmsDb() -> float
```

Compute the root mean square (RMS) loudness in decibels.

Returns: RMS level in dBFS.

### `AudioBuffer.normalize`

```up
func AudioBuffer.normalize(targetPeak: float) -> AudioBuffer
```

Peak normalize the buffer so its highest sample equals targetPeak.

Parameters:
- `targetPeak`: Desired peak linear amplitude (for example 0.95).

Returns: Normalized AudioBuffer, or a clone if the buffer is silent.

### `AudioBuffer.fadeIn`

```up
func AudioBuffer.fadeIn(seconds: float) -> AudioBuffer
```

Apply a linear fade in ramp over the leading duration in seconds.

Parameters:
- `seconds`: Fade duration in seconds.

Returns: New AudioBuffer with the fade in applied.

### `AudioBuffer.fadeOut`

```up
func AudioBuffer.fadeOut(seconds: float) -> AudioBuffer
```

Apply a linear fade out ramp over the trailing duration in seconds.

Parameters:
- `seconds`: Fade duration in seconds.

Returns: New AudioBuffer with the fade out applied.

### `AudioBuffer.resampleLinear`

```up
func AudioBuffer.resampleLinear(targetSr: int) -> AudioBuffer
```

Resample the buffer to a new sample rate using linear interpolation.

Parameters:
- `targetSr`: Target sampling rate in Hz.

Returns: Resampled AudioBuffer at targetSr.

### `AudioBuffer.trimSilence`

```up
func AudioBuffer.trimSilence(threshDb: float) -> AudioBuffer
```

Remove leading and trailing frames whose amplitude stays below threshDb.

Parameters:
- `threshDb`: Silence threshold in dBFS (for example -50.0).

Returns: Trimmed AudioBuffer, or an empty buffer if all frames are silent.

### `AudioBuffer.resampleSinc`

```up
func AudioBuffer.resampleSinc(targetSr: int, halfWidth: int) -> AudioBuffer
```

Resample the buffer using a Hann windowed sinc interpolation kernel.

Provides lower aliasing than linear interpolation when downsampling or upsampling.

Parameters:
- `targetSr`: Target sampling rate in Hz.
- `halfWidth`: Number of zero crossings on each side of the sinc kernel (for example 8).

Returns: Resampled AudioBuffer at targetSr.

### `AudioBuffer.normalizeRms`

```up
func AudioBuffer.normalizeRms(targetDb: float) -> AudioBuffer
```

Normalize the buffer so its RMS loudness matches targetDb in dBFS.

Parameters:
- `targetDb`: Target RMS loudness in dBFS (for example -16.0).

Returns: Gain adjusted AudioBuffer, or a clone if the buffer is silent.

### `AudioBuffer.normalizeLufs`

```up
func AudioBuffer.normalizeLufs(targetLufs: float) -> AudioBuffer
```

Normalize the buffer to an integrated K weighted loudness target in LUFS.

Applies a first order highpass pre-weighting at 60 Hz to approximate ITU-R BS.1770 perceptual loudness before scaling the original signal cleanly.

Parameters:
- `targetLufs`: Target integrated loudness in LUFS (for example -14.0).

Returns: Loudness normalized AudioBuffer, or a clone if silent.

### `AudioBuffer.reverse`

```up
func AudioBuffer.reverse() -> AudioBuffer
```

Reverse the temporal order of all audio frames while preserving channel layout.

Returns: Time reversed AudioBuffer.

### `AudioBuffer.pan`

```up
func AudioBuffer.pan(position: float) -> AudioBuffer
```

Apply constant power stereo panning to a mono or stereo AudioBuffer.

Parameters:
- `position`: Pan position in [-1.0, 1.0] where -1.0 is hard left and 1.0 is hard right.

Returns: Stereo AudioBuffer with constant power pan applied.

### `audioNew`

```up
func audioNew(frames: int, channels: int, sampleRate: int) -> AudioBuffer
```

Allocate a silent AudioBuffer filled with 0.0 samples for the given geometry.

Parameters:
- `frames`: Number of frames to allocate.
- `channels`: Number of interleaved channels.
- `sampleRate`: Sampling rate in Hz.

Returns: Silent AudioBuffer initialized to 0.0.

```up
import up.audio
func main() {
    buf = audioNew(44100, 2, 44100)
    print(buf.frames, buf.channels)
}
```

### `audioFromMono`

```up
func audioFromMono(samples: List<float>, sampleRate: int) -> AudioBuffer
```

Create a mono AudioBuffer by cloning a list of floating point samples.

Parameters:
- `samples`: Mono sample list.
- `sampleRate`: Sampling rate in Hz.

Returns: Single channel AudioBuffer.

### `monoToStereo`

```up
func monoToStereo(buf: AudioBuffer, panPos: float) -> AudioBuffer
```

Convert an AudioBuffer to stereo using constant power panning.

Parameters:
- `buf`: Input AudioBuffer.
- `panPos`: Pan position in [-1.0, 1.0].

Returns: Stereo AudioBuffer.

### `stereoToMono`

```up
func stereoToMono(buf: AudioBuffer) -> AudioBuffer
```

Downmix a multi-channel AudioBuffer to mono by averaging channels.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Single channel AudioBuffer.

### `normalizePeak`

```up
func normalizePeak(buf: AudioBuffer, targetPeak: float) -> AudioBuffer
```

Peak normalize an AudioBuffer to a target linear amplitude.

Parameters:
- `buf`: Input AudioBuffer.
- `targetPeak`: Target peak amplitude in (0.0, 1.0].

Returns: Peak normalized AudioBuffer.

### `resample`

```up
func resample(buf: AudioBuffer, targetSr: int) -> AudioBuffer
```

Resample an AudioBuffer to a target sample rate using windowed sinc interpolation.

Parameters:
- `buf`: Input AudioBuffer.
- `targetSr`: Target sampling rate in Hz.

Returns: Resampled AudioBuffer at targetSr.

## Synthesis

<a id="synth"></a>

PolyBLEP oscillators, FM synthesis, Karplus-Strong plucked strings, white noise, and ADSR envelopes. Source file: `src/synth.up`.

### `midiToFreq`

```up
func midiToFreq(note: float) -> float
```

Convert a MIDI note number to frequency in Hz using A4 = 440 Hz equal temperament.

Parameters:
- `note`: MIDI note number (69.0 corresponds to A4 at 440.0 Hz).

Returns: Frequency in Hz.

### `freqToMidi`

```up
func freqToMidi(hz: float) -> float
```

Convert a frequency in Hz to a continuous MIDI note number.

Parameters:
- `hz`: Frequency in Hz (must be positive).

Returns: MIDI note number (440.0 Hz maps to 69.0).

### `polyBlep`

```up
func polyBlep(t: float, dt: float) -> float
```

Compute the polynomial band-limited step (PolyBLEP) residual for discontinuity antialiasing.

Parameters:
- `t`: Normalized oscillator phase in [0.0, 1.0).
- `dt`: Phase increment per sample (frequency / sampleRate).

Returns: Correction term to subtract from or add to naive waveform transitions.

### `oscSine`

```up
func oscSine(freq: float, duration: float, sr: int, amp: float) -> AudioBuffer
```

Synthesize a pure mono sine wave oscillator buffer.

Parameters:
- `freq`: Fundamental frequency in Hz.
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude.

Returns: Mono AudioBuffer containing the sine wave.

### `oscSaw`

```up
func oscSaw(freq: float, duration: float, sr: int, amp: float) -> AudioBuffer
```

Synthesize a PolyBLEP antialiased sawtooth wave oscillator buffer.

Parameters:
- `freq`: Fundamental frequency in Hz.
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude.

Returns: Mono AudioBuffer containing the sawtooth wave.

### `oscSquare`

```up
func oscSquare(freq: float, duration: float, sr: int, amp: float) -> AudioBuffer
```

Synthesize a PolyBLEP antialiased square wave oscillator buffer.

Parameters:
- `freq`: Fundamental frequency in Hz.
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude.

Returns: Mono AudioBuffer containing the square wave.

### `oscTriangle`

```up
func oscTriangle(freq: float, duration: float, sr: int, amp: float) -> AudioBuffer
```

Synthesize a mono triangle wave oscillator buffer.

Parameters:
- `freq`: Fundamental frequency in Hz.
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude.

Returns: Mono AudioBuffer containing the triangle wave.

### `oscFm`

```up
func oscFm(carrierHz: float, modRatio: float, modIndex: float, duration: float, sr: int, amp: float) -> AudioBuffer
```

Synthesize a 2 operator phase modulated (FM) voice with exponential index decay.

Parameters:
- `carrierHz`: Carrier frequency in Hz.
- `modRatio`: Modulator to carrier frequency ratio.
- `modIndex`: Initial modulation index controlling harmonic brightness.
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude.

Returns: Mono AudioBuffer containing the FM voice.

```up
import up.audio
func main() {
    ep = oscFm(261.63, 2.0, 3.5, 0.25, 44100, 0.7)
    print(ep.frames, formatFloat(ep.peak(), 3))
}
```

### `noiseWhite`

```up
func noiseWhite(duration: float, sr: int, amp: float, seed: int) -> AudioBuffer
```

Generate deterministic uniform white noise using a linear congruential generator.

Parameters:
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude.
- `seed`: Integer seed (must not be 0) for reproducible output.

Returns: Mono AudioBuffer containing white noise.

### `karplusStrong`

```up
func karplusStrong(freq: float, duration: float, sr: int, decay: float, seed: int) -> AudioBuffer
```

Synthesize a plucked string note via the Karplus-Strong waveguide algorithm.

Parameters:
- `freq`: Pitch frequency in Hz (clamped above 20.0 Hz).
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `decay`: Loop damping factor near 1.0 (for example 0.996).
- `seed`: Deterministic excitation noise seed.

Returns: Mono AudioBuffer containing the plucked string tone.

### `applyAdsr`

```up
func applyAdsr(buf: AudioBuffer, attack: float, decay: float, sustain: float, release: float) -> AudioBuffer
```

Shape an AudioBuffer with a linear Attack, Decay, Sustain, Release (ADSR) amplitude envelope.

Parameters:
- `buf`: Input AudioBuffer.
- `attack`: Attack time in seconds.
- `decay`: Decay time in seconds.
- `sustain`: Sustain level in [0.0, 1.0].
- `release`: Release time in seconds at the end of the buffer.

Returns: Enveloped AudioBuffer.

### `synthChordFm`

```up
func synthChordFm(midiNotes: List<float>, duration: float, sr: int, modRatio: float, modIndex: float) -> AudioBuffer
```

Synthesize a polyphonic FM chord from a list of MIDI note numbers.

Each voice is scaled evenly and shaped with a default ADSR envelope to prevent clipping.

Parameters:
- `midiNotes`: List of MIDI note numbers to sound simultaneously.
- `duration`: Chord length in seconds.
- `sr`: Sampling rate in Hz.
- `modRatio`: FM modulator to carrier ratio.
- `modIndex`: Initial FM modulation index.

Returns: Mono AudioBuffer containing the summed polyphonic chord.

```up
import up.audio
func main() {
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 0.25, 44100, 2.0, 2.5)
    print(chord.frames, formatFloat(chord.peak(), 3))
}
```

### `noisePink`

```up
func noisePink(duration: float, sr: int, amp: float, seed: int) -> AudioBuffer
```

Generate deterministic pink (1/f) noise using Paul Kellet's 7 stage IIR filter.

Parameters:
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Approximate peak output amplitude.
- `seed`: Integer seed (must not be 0) for reproducible output.

Returns: Mono AudioBuffer containing pink noise.

### `AdsrEnvelope`

```up
class AdsrEnvelope
```

Reusable Attack, Decay, Sustain, Release (ADSR) amplitude envelope generator.

### `AdsrEnvelope.init`

```up
func AdsrEnvelope.init(attack: float, decay: float, sustain: float, release: float)
```

Construct an AdsrEnvelope with timing in seconds and sustain level in [0.0, 1.0].

Parameters:
- `attack`: Attack duration in seconds.
- `decay`: Decay duration in seconds.
- `sustain`: Sustain amplitude level in [0.0, 1.0].
- `release`: Release duration in seconds.

### `AdsrEnvelope.sampleAt`

```up
func AdsrEnvelope.sampleAt(t: float, noteDur: float) -> float
```

Evaluate the envelope amplitude at time t within a note of length noteDur.

Parameters:
- `t`: Elapsed time in seconds.
- `noteDur`: Total note duration in seconds.

Returns: Envelope multiplier in [0.0, 1.0].

### `AdsrEnvelope.apply`

```up
func AdsrEnvelope.apply(buf: AudioBuffer) -> AudioBuffer
```

Apply this ADSR envelope to every channel of an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Enveloped AudioBuffer.

### `applyLfoTremolo`

```up
func applyLfoTremolo(buf: AudioBuffer, rateHz: float, depth: float) -> AudioBuffer
```

Apply sinusoidal LFO amplitude modulation (tremolo) to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: LFO modulation frequency in Hz.
- `depth`: Modulation depth clamped to [0.0, 1.0].

Returns: Amplitude modulated AudioBuffer.

### `applyLfoVibrato`

```up
func applyLfoVibrato(buf: AudioBuffer, rateHz: float, depthMs: float) -> AudioBuffer
```

Apply sinusoidal LFO pitch modulation (vibrato) using a fractional delay line.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: Vibrato modulation rate in Hz (typically 4.0 to 7.0).
- `depthMs`: Peak delay sweep depth in milliseconds (typically 1.0 to 4.0).

Returns: Pitch modulated AudioBuffer.

### `oscWavetable`

```up
func oscWavetable(table: List<float>, freq: float, duration: float, sr: int, amp: float) -> AudioBuffer
```

Synthesize a single cycle wavetable oscillator using linear phase interpolation.

Parameters:
- `table`: Single cycle waveform samples (must be non-empty).
- `freq`: Fundamental frequency in Hz.
- `duration`: Length in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Peak amplitude multiplier.

Returns: Mono AudioBuffer synthesized from table.

### `synthChordPoly`

```up
func synthChordPoly(midiNotes: List<float>, wave: str, duration: float, sr: int, attack: float, decay: float, sustain: float, release: float) -> AudioBuffer
```

Synthesize a polyphonic chord using any standard oscillator waveform and ADSR envelope.

Supported waveforms: "sine", "saw", "square", and "triangle".

Parameters:
- `midiNotes`: List of MIDI note numbers to mix simultaneously.
- `wave`: Waveform selector string ("sine", "saw", "square", or "triangle").
- `duration`: Chord duration in seconds.
- `sr`: Sampling rate in Hz.
- `attack`: Attack time in seconds.
- `decay`: Decay time in seconds.
- `sustain`: Sustain level in [0.0, 1.0].
- `release`: Release time in seconds.

Returns: Mono AudioBuffer containing the summed polyphonic chord.

## Filters

<a id="filter"></a>

RBJ Biquad IIR sections, 4 pole Moog ladder lowpass, windowed-sinc FIR kernels, DC block, and pre-emphasis. Source file: `src/filter.up`.

### `BiquadFilter`

```up
class BiquadFilter
```

Transposed Direct Form II second order IIR (Biquad) audio filter.

Coefficients are normalized by a0 upon construction so process() executes 5 multiplications and 4 additions per sample with minimal numerical drift.

### `BiquadFilter.init`

```up
func BiquadFilter.init(b0: float, b1: float, b2: float, a0: float, a1: float, a2: float)
```

Construct a BiquadFilter from raw transfer function coefficients.

Parameters:
- `b0`: Feedforward coefficient 0.
- `b1`: Feedforward coefficient 1.
- `b2`: Feedforward coefficient 2.
- `a0`: Feedback normalization denominator (must not be 0).
- `a1`: Feedback coefficient 1.
- `a2`: Feedback coefficient 2.

### `BiquadFilter.process`

```up
func BiquadFilter.process(buf: AudioBuffer) -> AudioBuffer
```

Filter every channel of an AudioBuffer independently using this biquad section.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Newly allocated filtered AudioBuffer.

```up
import mod
func main() {
    buf = oscSaw(220.0, 0.25, 44100, 0.7)
    lp = biquadLowpass(1200.0, 0.707, 44100)
    filtered = lp.process(buf)
    print(filtered.frames, formatFloat(filtered.rmsDb(), 2))
}
```

### `biquadLowpass`

```up
func biquadLowpass(cutoffHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ second order lowpass biquad filter.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor controlling resonance (0.707 for maximally flat Butterworth).
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadHighpass`

```up
func biquadHighpass(cutoffHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ second order highpass biquad filter.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor controlling resonance.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadBandpass`

```up
func biquadBandpass(centerHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ constant skirt gain bandpass biquad filter.

Parameters:
- `centerHz`: Center frequency in Hz.
- `q`: Quality factor controlling passband narrowness.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadNotch`

```up
func biquadNotch(centerHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ band reject (notch) biquad filter.

Parameters:
- `centerHz`: Center rejection frequency in Hz.
- `q`: Quality factor controlling notch width.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadPeaking`

```up
func biquadPeaking(centerHz: float, q: float, gainDb: float, sr: int) -> BiquadFilter
```

Design an RBJ parametric peaking equalizer biquad filter.

Parameters:
- `centerHz`: Center frequency in Hz.
- `q`: Quality factor controlling bandwidth.
- `gainDb`: Boost or cut in decibels.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadLowShelf`

```up
func biquadLowShelf(cutoffHz: float, gainDb: float, sr: int) -> BiquadFilter
```

Design an RBJ low shelf biquad equalizer filter.

Parameters:
- `cutoffHz`: Shelf transition frequency in Hz.
- `gainDb`: Boost or cut in decibels.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadHighShelf`

```up
func biquadHighShelf(cutoffHz: float, gainDb: float, sr: int) -> BiquadFilter
```

Design an RBJ high shelf biquad equalizer filter.

Parameters:
- `cutoffHz`: Shelf transition frequency in Hz.
- `gainDb`: Boost or cut in decibels.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `eqThreeBand`

```up
func eqThreeBand(buf: AudioBuffer, lowGainDb: float, midGainDb: float, highGainDb: float, lowFreq: float, highFreq: float) -> AudioBuffer
```

Apply a 3 band parametric equalizer chaining low shelf, mid peaking, and high shelf sections.

Parameters:
- `buf`: Input AudioBuffer.
- `lowGainDb`: Low shelf gain in dB.
- `midGainDb`: Mid band peaking gain in dB.
- `highGainDb`: High shelf gain in dB.
- `lowFreq`: Low shelf crossover frequency in Hz (for example 200.0).
- `highFreq`: High shelf crossover frequency in Hz (for example 4000.0).

Returns: Equalized AudioBuffer.

```up
import up.audio
func main() {
    buf = oscSaw(110.0, 0.25, 44100, 0.6)
    eqed = eqThreeBand(buf, 2.5, -1.5, 3.0, 200.0, 4000.0)
    print(eqed.frames, formatFloat(eqed.rmsDb(), 2))
}
```

### `moogLadderLowpass`

```up
func moogLadderLowpass(buf: AudioBuffer, cutoffHz: float, resonance: float) -> AudioBuffer
```

Apply a resonant 4 pole Moog style ladder lowpass filter to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `cutoffHz`: Filter cutoff frequency in Hz.
- `resonance`: Feedback resonance amount clamped to [0.0, 0.95].

Returns: Filtered AudioBuffer clamped to [-1.0, 1.0].

### `firLowpassKernel`

```up
func firLowpassKernel(cutoffHz: float, sr: int, taps: int) -> List<float>
```

Design a linear phase Hamming windowed sinc lowpass FIR filter kernel.

Even tap counts are rounded up by 1 so the impulse response stays symmetric.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `sr`: Sampling rate in Hz.
- `taps`: Desired number of filter taps (odd length enforced).

Returns: Normalized FIR impulse response kernel summing to 1.0.

### `applyFir`

```up
func applyFir(buf: AudioBuffer, kernel: List<float>) -> AudioBuffer
```

Convolve each channel of an AudioBuffer with a symmetric centered FIR kernel.

Parameters:
- `buf`: Input AudioBuffer.
- `kernel`: FIR tap coefficients (for example from firLowpassKernel).

Returns: Filtered AudioBuffer of identical length and channel count.

### `dcBlock`

```up
func dcBlock(buf: AudioBuffer) -> AudioBuffer
```

Remove constant DC offset using a first order highpass blocking filter (r = 0.995).

Parameters:
- `buf`: Input AudioBuffer.

Returns: DC blocked AudioBuffer.

### `preEmphasis`

```up
func preEmphasis(buf: AudioBuffer, coeff: float) -> AudioBuffer
```

Apply a first order high frequency pre-emphasis filter y[n] = x[n] - coeff * x[n - 1].

Commonly used with coeff around 0.97 before speech MFCC extraction.

Parameters:
- `buf`: Input AudioBuffer.
- `coeff`: Pre-emphasis coefficient (typically 0.95 to 0.97).

Returns: Pre-emphasized AudioBuffer.

## Spectral DSP

<a id="dsp"></a>

Hann and Hamming windows, in-place radix 2 FFT/IFFT, STFT, Mel spectrograms, MFCC, pitch detection, and SVG waveforms. Source file: `src/dsp.up`.

### `windowHann`

```up
func windowHann(n: int) -> List<float>
```

Generate a symmetric Hann analysis window of length n.

Parameters:
- `n`: Window length in samples.

Returns: List of n Hann window weights in [0.0, 1.0].

### `windowHamming`

```up
func windowHamming(n: int) -> List<float>
```

Generate a symmetric Hamming analysis window of length n.

Parameters:
- `n`: Window length in samples.

Returns: List of n Hamming window weights.

### `windowBlackman`

```up
func windowBlackman(n: int) -> List<float>
```

Generate a symmetric Blackman analysis window of length n.

Offers stronger sidelobe suppression than Hann or Hamming windows at a wider main lobe.

Parameters:
- `n`: Window length in samples.

Returns: List of n Blackman window weights.

### `audioFftInPlace`

```up
func audioFftInPlace(re: List<float>, im: List<float>, inverse: bool) -> nil
```

Compute an in place radix 2 Cooley-Tukey FFT or inverse FFT.

The lengths of re and im must be identical powers of 2.

Parameters:
- `re`: Real component array, mutated in place.
- `im`: Imaginary component array, mutated in place.
- `inverse`: Set true for inverse FFT (scaled by 1 / n), false for forward FFT.

Returns: nil

```up
import up.audio
func main() {
    re = [1.0, 0.0, -1.0, 0.0]
    im = [0.0, 0.0, 0.0, 0.0]
    audioFftInPlace(re, im, false)
    print(formatFloat(re[1], 2), formatFloat(im[1], 2))
}
```

### `Spectrogram`

```up
class Spectrogram
```

Time frequency magnitude matrix returned by STFT and Mel spectrogram routines.

### `Spectrogram.init`

```up
func Spectrogram.init(frames: int, bins: int, sr: int, nFft: int, hop: int, mag: List<float>)
```

Construct a Spectrogram from dimensions and row major magnitude data.

Parameters:
- `frames`: Number of time frames.
- `bins`: Number of frequency or Mel bins per frame.
- `sr`: Original audio sample rate in Hz.
- `nFft`: FFT window size in samples.
- `hop`: Hop stride between consecutive frames in samples.
- `mag`: Flattened magnitude buffer of length frames * bins.

### `Spectrogram.at`

```up
func Spectrogram.at(frame: int, bin: int) -> float
```

Return the magnitude value at a specific time frame and frequency bin.

Parameters:
- `frame`: Time frame index starting at 0.
- `bin`: Frequency bin index starting at 0.

Returns: Magnitude value at (frame, bin).

### `stft`

```up
func stft(buf: AudioBuffer, nFft: int, hopSize: int) -> Spectrogram
```

Compute the Short-Time Fourier Transform (STFT) magnitude spectrogram of an AudioBuffer.

Uses a Hann window and computes nFft / 2 + 1 non-negative frequency bins per frame.

Parameters:
- `buf`: Input AudioBuffer (downmixed to mono automatically).
- `nFft`: Power of 2 FFT window length in samples.
- `hopSize`: Hop advance between frames in samples.

Returns: Spectrogram containing linear FFT magnitudes.

```up
import up.audio
func main() {
    buf = oscSine(440.0, 0.25, 44100, 0.8)
    spec = stft(buf, 1024, 256)
    print(spec.frames, spec.bins)
}
```

### `hzToMel`

```up
func hzToMel(hz: float) -> float
```

Convert a frequency in Hertz to the HTK Mel scale.

Parameters:
- `hz`: Frequency in Hz.

Returns: Corresponding Mel scale value.

### `melToHz`

```up
func melToHz(mel: float) -> float
```

Convert a value on the HTK Mel scale back to Hertz.

Parameters:
- `mel`: Frequency in Mels.

Returns: Corresponding frequency in Hz.

### `melSpectrogram`

```up
func melSpectrogram(buf: AudioBuffer, nFft: int, hopSize: int, nMels: int) -> Spectrogram
```

Compute a log power Mel filterbank spectrogram from an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length in samples.
- `hopSize`: Frame hop stride in samples.
- `nMels`: Number of triangular Mel filterbank bands.

Returns: Spectrogram whose bins hold log Mel energies per frame.

### `mfcc`

```up
func mfcc(buf: AudioBuffer, nFft: int, hopSize: int, nMels: int, nMfcc: int) -> List<List<float>>
```

Extract Mel-Frequency Cepstral Coefficients (MFCC) per analysis frame.

Applies a Type II Discrete Cosine Transform across the log Mel spectrogram bands.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length in samples.
- `hopSize`: Frame hop stride in samples.
- `nMels`: Number of Mel filterbank channels.
- `nMfcc`: Number of cepstral coefficients to return per frame.

Returns: List of frames, each containing nMfcc float coefficients.

```up
import up.audio
func main() {
    buf = oscFm(440.0, 2.0, 2.0, 0.25, 44100, 0.7)
    coeffs = mfcc(buf, 1024, 512, 40, 13)
    print(len(coeffs), len(coeffs[0]))
}
```

### `zeroCrossingRate`

```up
func zeroCrossingRate(buf: AudioBuffer) -> float
```

Compute the normalized sign-change (zero crossing) rate across the buffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Fraction of adjacent mono sample pairs that cross 0.0, in [0.0, 1.0].

### `spectralCentroid`

```up
func spectralCentroid(buf: AudioBuffer, nFft: int) -> float
```

Estimate the spectral centroid (center of mass of the magnitude spectrum) in Hz.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length used for the spectrum.

Returns: Weighted mean frequency in Hz, or 0.0 for silent input.

### `detectPitchAutocorr`

```up
func detectPitchAutocorr(buf: AudioBuffer, minHz: float, maxHz: float) -> float
```

Estimate the fundamental pitch in Hz using time domain autocorrelation.

Parameters:
- `buf`: Input AudioBuffer.
- `minHz`: Lower bound of the search range in Hz.
- `maxHz`: Upper bound of the search range in Hz.

Returns: Estimated fundamental frequency in Hz.

### `renderWaveformSvg`

```up
func renderWaveformSvg(buf: AudioBuffer, width: int, height: int, strokeHex: str, bgHex: str) -> str
```

Render a mono peak envelope waveform of an AudioBuffer as a standalone SVG string.

Parameters:
- `buf`: Input AudioBuffer.
- `width`: Output SVG width in pixels.
- `height`: Output SVG height in pixels.
- `strokeHex`: CSS hex color for the waveform bars.
- `bgHex`: CSS hex color for the background rectangle.

Returns: Complete SVG markup string.

### `spectralRolloff`

```up
func spectralRolloff(buf: AudioBuffer, nFft: int, rollPercent: float) -> float
```

Compute the spectral rolloff frequency below which rollPercent of spectral energy lies.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length.
- `rollPercent`: Cumulative energy fraction in (0.0, 1.0], typically 0.85.

Returns: Rolloff frequency in Hz, or 0.0 for silent input.

### `spectralFlux`

```up
func spectralFlux(buf: AudioBuffer, nFft: int, hopSize: int) -> List<float>
```

Compute frame by frame half wave rectified spectral flux from an STFT.

Positive changes in magnitude across frequency bins highlight percussive transients and note attacks.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length.
- `hopSize`: Frame hop stride in samples.

Returns: List of non-negative spectral flux values, 1 per STFT frame.

### `onsetStrength`

```up
func onsetStrength(buf: AudioBuffer, nFft: int, hopSize: int) -> List<float>
```

Compute a normalized onset strength envelope in [0.0, 1.0] per STFT frame.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length.
- `hopSize`: Frame hop stride in samples.

Returns: Normalized onset strength curve across all frames.

### `detectOnsets`

```up
func detectOnsets(buf: AudioBuffer, nFft: int, hopSize: int, threshold: float) -> List<float>
```

Detect note and transient onset timestamps in seconds using peak picking on onsetStrength.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length.
- `hopSize`: Frame hop stride in samples.
- `threshold`: Relative peak threshold in (0.0, 1.0), for example 0.35.

Returns: List of detected onset timestamps in seconds.

```up
import up.audio
func main() {
    buf = karplusStrong(220.0, 0.5, 44100, 0.996, 42)
    onsets = detectOnsets(buf, 1024, 256, 0.35)
    print(len(onsets))
}
```

### `pitchEstimateYin`

```up
func pitchEstimateYin(buf: AudioBuffer, minHz: float, maxHz: float, threshold: float) -> float
```

Estimate the fundamental frequency in Hz using the YIN cumulative mean normalized difference algorithm.

Applies parabolic interpolation around the detected lag minimum for sub-sample pitch precision.

Parameters:
- `buf`: Input AudioBuffer.
- `minHz`: Minimum searchable pitch in Hz.
- `maxHz`: Maximum searchable pitch in Hz.
- `threshold`: Aperiodicity threshold in (0.0, 1.0), typically 0.15.

Returns: Estimated fundamental frequency in Hz, or 0.0 if no periodic lag is found.

```up
import up.audio
func main() {
    buf = oscSine(440.0, 0.25, 44100, 0.8)
    hz = pitchEstimateYin(buf, 80.0, 1200.0, 0.15)
    print(formatFloat(hz, 2))
}
```

### `renderSpectrogramSvg`

```up
func renderSpectrogramSvg(spec: Spectrogram, width: int, height: int, darkTheme: bool) -> str
```

Render a monochrome STFT or Mel Spectrogram as a standalone SVG string.

Uses an 8 step achromatic luminance ramp matching the flat Light and Dark design tokens.

Parameters:
- `spec`: Spectrogram produced by stft() or melSpectrogram().
- `width`: Output SVG width in pixels.
- `height`: Output SVG height in pixels.
- `darkTheme`: True for a dark canvas (#0a0a0a), false for a light canvas (#ffffff).

Returns: Complete SVG markup string.

## Studio Effects

<a id="fx"></a>

Delay, Schroeder reverb, LFO chorus, dynamic compressor, peak limiter, saturation, bitcrusher, and multi-track mixer. Source file: `src/fx.up`.

### `fxDelay`

```up
func fxDelay(buf: AudioBuffer, delaySec: float, feedback: float, mix: float) -> AudioBuffer
```

Apply a feedback echo delay line independently to every channel.

Parameters:
- `buf`: Input AudioBuffer.
- `delaySec`: Delay time in seconds.
- `feedback`: Feedback amount clamped to [0.0, 0.92].
- `mix`: Dry/wet blend clamped to [0.0, 1.0].

Returns: Processed AudioBuffer.

```up
import up.audio
func main() {
    buf = oscSine(440.0, 0.25, 44100, 0.6).toStereo(0.0)
    echoed = fxDelay(buf, 0.25, 0.4, 0.3)
    print(echoed.frames, echoed.channels)
}
```

### `fxReverb`

```up
func fxReverb(buf: AudioBuffer, roomSize: float, damping: float, wetMix: float) -> AudioBuffer
```

Apply a Schroeder algorithmic reverb using 4 parallel damped comb filters and 2 series all-pass diffusers.

Delay lengths scale automatically with the buffer sample rate and include stereo decorrelation offsets.

Parameters:
- `buf`: Input AudioBuffer.
- `roomSize`: Room decay scaling clamped to [0.0, 1.0].
- `damping`: High frequency damping clamped to [0.0, 0.9].
- `wetMix`: Wet signal blend clamped to [0.0, 1.0].

Returns: Reverberated AudioBuffer clamped to [-1.0, 1.0].

### `fxChorus`

```up
func fxChorus(buf: AudioBuffer, rateHz: float, depthMs: float, mix: float) -> AudioBuffer
```

Apply an LFO modulated stereo chorus effect with linear fractional delay interpolation.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: LFO modulation frequency in Hz.
- `depthMs`: Peak modulation depth in milliseconds.
- `mix`: Dry/wet blend clamped to [0.0, 1.0].

Returns: Chorused AudioBuffer.

### `fxCompressor`

```up
func fxCompressor(buf: AudioBuffer, threshDb: float, ratio: float, attackMs: float, releaseMs: float, makeupDb: float) -> AudioBuffer
```

Apply a linked stereo dynamic range compressor with peak envelope detection.

Parameters:
- `buf`: Input AudioBuffer.
- `threshDb`: Compression threshold in dBFS.
- `ratio`: Compression ratio (values >= 1.0, for example 4.0 for 4:1).
- `attackMs`: Envelope attack time in milliseconds.
- `releaseMs`: Envelope release time in milliseconds.
- `makeupDb`: Output makeup gain in decibels.

Returns: Compressed AudioBuffer clamped to [-1.0, 1.0].

### `fxLimiter`

```up
func fxLimiter(buf: AudioBuffer, ceilingDb: float) -> AudioBuffer
```

Hard limit every sample in the buffer to a decibel ceiling.

Parameters:
- `buf`: Input AudioBuffer.
- `ceilingDb`: Maximum permitted amplitude in dBFS (for example -0.5).

Returns: Peak limited AudioBuffer.

### `fxSoftLimiter`

```up
func fxSoftLimiter(buf: AudioBuffer, ceilingDb: float, kneeDb: float) -> AudioBuffer
```

Apply a smooth hyperbolic tangent soft clipping limiter below ceilingDb.

Preserves transient punch while rounding peaks gradually above the knee threshold.

Parameters:
- `buf`: Input AudioBuffer.
- `ceilingDb`: Maximum output amplitude in dBFS (for example -0.5).
- `kneeDb`: Soft saturation knee width below ceiling in dB (for example 3.0).

Returns: Soft limited AudioBuffer.

### `fxFlanger`

```up
func fxFlanger(buf: AudioBuffer, rateHz: float, depthMs: float, feedback: float, mix: float) -> AudioBuffer
```

Apply an LFO modulated stereo flanger with short comb delay and feedback.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: LFO sweep rate in Hz (typically 0.2 to 2.0).
- `depthMs`: Peak delay sweep depth in milliseconds (typically 1.0 to 5.0).
- `feedback`: Comb feedback amount clamped to [-0.85, 0.85].
- `mix`: Dry/wet blend clamped to [0.0, 1.0].

Returns: Flanged AudioBuffer clamped to [-1.0, 1.0].

### `fxDistortion`

```up
func fxDistortion(buf: AudioBuffer, drive: float, mix: float) -> AudioBuffer
```

Apply hyperbolic tangent soft clipping saturation with a dry/wet blend.

Parameters:
- `buf`: Input AudioBuffer.
- `drive`: Pre-saturation input gain multiplier.
- `mix`: Dry/wet blend clamped to [0.0, 1.0].

Returns: Saturated AudioBuffer.

### `fxBitcrush`

```up
func fxBitcrush(buf: AudioBuffer, bitDepth: int, holdFrames: int) -> AudioBuffer
```

Reduce effective bit depth and sample rate via sample and hold quantization.

Parameters:
- `buf`: Input AudioBuffer.
- `bitDepth`: Target quantization resolution clamped to [2, 16].
- `holdFrames`: Number of frames to hold each quantized sample (minimum 1).

Returns: Bitcrushed AudioBuffer.

### `AudioMixer`

```up
class AudioMixer
```

Multi-track stereo mixer with per-track gain, equal power panning, time offsets, and master limiting.

### `AudioMixer.init`

```up
func AudioMixer.init(sr: int)
```

Initialize an empty AudioMixer at the given output sample rate.

Parameters:
- `sr`: Master output sampling rate in Hz.

### `AudioMixer.addTrack`

```up
func AudioMixer.addTrack(buf: AudioBuffer, gain: float, pan: float, offsetSec: float) -> nil
```

Schedule an AudioBuffer track on the mixer timeline.

Parameters:
- `buf`: Track AudioBuffer.
- `gain`: Linear track gain multiplier.
- `pan`: Stereo pan position in [-1.0, 1.0].
- `offsetSec`: Start time offset in seconds from timeline start (0.0).

Returns: nil

### `AudioMixer.render`

```up
func AudioMixer.render() -> AudioBuffer
```

Mix all scheduled tracks into a stereo master bus and apply a -0.5 dBFS limiter.

Returns: Rendered stereo AudioBuffer.

```up
import mod
func main() {
    lead = oscSine(440.0, 0.25, 44100, 0.7)
    mix = AudioMixer(44100)
    mix.addTrack(lead, 0.8, -0.3, 0.0)
    master = mix.render()
    print(master.frames, master.channels)
}
```

## Audio Codecs

<a id="codec"></a>

RIFF WAV (16 bit PCM and 32 bit IEEE float), Sun/NeXT AU, and lossless delta plus zlib .upaud codecs. Source file: `src/codec.up`.

### `writeU16Be`

```up
func writeU16Be(b: Bytes, off: int, v: int) -> nil
```

Write an unsigned 16 bit integer in big endian byte order into a Bytes buffer.

Parameters:
- `b`: Destination Bytes buffer.
- `off`: Byte offset to write at.
- `v`: Integer value whose lower 16 bits are written.

Returns: nil

### `readU16Be`

```up
func readU16Be(b: Bytes, off: int) -> int
```

Read an unsigned 16 bit big endian integer from a Bytes buffer.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset to read from.

Returns: Unsigned integer in [0, 65535].

### `readI16Be`

```up
func readI16Be(b: Bytes, off: int) -> int
```

Read a signed 16 bit big endian integer from a Bytes buffer.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset to read from.

Returns: Signed integer in [-32768, 32767].

### `wavEncode16`

```up
func wavEncode16(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into RIFF WAVE 16 bit signed linear PCM bytes.

Parameters:
- `buf`: Input AudioBuffer with samples in [-1.0, 1.0].

Returns: Complete WAV file payload as Bytes.

### `wavEncodeF32`

```up
func wavEncodeF32(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into RIFF WAVE 32 bit IEEE floating point bytes.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete IEEE float WAV payload as Bytes.

### `wavDecode`

```up
func wavDecode(data: Bytes) -> AudioBuffer
```

Decode a RIFF WAVE byte buffer supporting 16 bit integer PCM and 32 bit IEEE float.

Throws an Error on malformed headers, unsupported formats, or missing data chunks.

Parameters:
- `data`: Raw WAV file bytes.

Returns: Decoded AudioBuffer.

### `auEncode16`

```up
func auEncode16(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into Sun/NeXT AU big endian 16 bit linear PCM bytes.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete AU file payload as Bytes.

### `auDecode`

```up
func auDecode(data: Bytes) -> AudioBuffer
```

Decode a Sun/NeXT AU 16 bit linear PCM byte buffer into an AudioBuffer.

Parameters:
- `data`: Raw AU file bytes.

Returns: Decoded AudioBuffer.

### `upaudEncode`

```up
func upaudEncode(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into the lossless delta plus zlib compressed .upaud format.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Compressed .upaud payload as Bytes.

### `upaudDecode`

```up
func upaudDecode(data: Bytes) -> AudioBuffer
```

Decode a lossless compressed .upaud byte buffer back into an AudioBuffer.

Parameters:
- `data`: Raw .upaud file bytes.

Returns: Decoded AudioBuffer.

### `saveWav`

```up
func saveWav(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 16 bit PCM WAV file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `saveWavFloat`

```up
func saveWavFloat(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 32 bit IEEE float WAV file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadWav`

```up
func loadWav(path: str) -> AudioBuffer
```

Read and decode a WAV file from disk into an AudioBuffer.

Parameters:
- `path`: Source WAV file path.

Returns: Decoded AudioBuffer.

### `saveAu`

```up
func saveAu(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 16 bit PCM Sun/NeXT AU file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadAu`

```up
func loadAu(path: str) -> AudioBuffer
```

Read and decode a Sun/NeXT AU file from disk into an AudioBuffer.

Parameters:
- `path`: Source AU file path.

Returns: Decoded AudioBuffer.

### `saveUpaud`

```up
func saveUpaud(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk in the lossless .upaud format.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadUpaud`

```up
func loadUpaud(path: str) -> AudioBuffer
```

Read and decode a lossless .upaud file from disk into an AudioBuffer.

Parameters:
- `path`: Source .upaud file path.

Returns: Decoded AudioBuffer.
