# API Reference

Complete API reference for up.audio across 34 modules and 630 exported symbols.

## Modules

| Module | Source | Symbols | Summary |
| --- | --- | ---: | --- |
| [Module Entry](#mod) | `src/mod.up` | 1 | Package metadata and unified re-exports for all up.audio submodules. |
| [Audio Buffers & Core Math](#buffer) | `src/buffer.up` | 47 | Interleaved multi-channel PCM container, channel layout conversions, AudioArray (NdArray interop), and fluent buffer receivers. |
| [Bandlimited Polyphase Resampler](#resample) | `src/resample.up` | 10 | Kaiser-windowed polyphase sinc resampler (SoX VHQ >120 dB stopband), decimation, rational resampling, detrend, and correlation. |
| [Lock-Free Ring Buffer](#ringbuffer) | `src/ringbuffer.up` | 12 | Fixed-capacity power-of-2 zero-allocation circular sample AudioRingBuffer for real-time streaming DSP. |
| [Real-FFT Planner](#rfft) | `src/rfft.up` | 8 | Reusable Stockham Radix-8/Radix-4 Real-to-Complex FFT planner (RfftPlan) for zero-allocation batched spectral processing. |
| [Window Functions](#dsp_window) | `src/dsp/window.up` | 2 | Hann, Hamming, Blackman, and Kaiser analysis windows plus modified Bessel I0 and Kaiser beta helpers. |
| [FFT, STFT & Reconstruction](#dsp_stft) | `src/dsp/stft.up` | 26 | Radix-2 FFT/IFFT, complex Spectrogram, COLA-verified ISTFT, Fast Griffin-Lim, StftProcessor, and StreamingOverlapAdd. |
| [Spectral Features & Mel/MFCC](#dsp_features) | `src/dsp/features.up` | 25 | Slaney/HTK Mel filterbanks, MelStreamProcessor, MFCC + deltas, spectral centroid/rolloff/flux, onset detection, and YIN pitch. |
| [ITU-R BS.1770-4 Loudness & True Peak](#dsp_loudness) | `src/dsp/loudness.up` | 14 | K-weighted dual-gating EBU R128 LUFS metering, 4x oversampled inter-sample true peak, LUFS normalization, SNR, THD, and SINAD. |
| [Spectral Noise Reduction](#dsp_denoise) | `src/dsp/denoise.up` | 6 | STFT noise-profile estimation and Wiener / spectral-subtraction denoiser with temporal smoothing and COLA reconstruction. |
| [Waveform & Spectrogram SVG](#dsp_viz) | `src/dsp/viz.up` | 2 | Vector SVG renderers for audio waveforms and log-magnitude spectrograms. |
| [Audio Metadata & MD5](#codec_metadata) | `src/codec_metadata.up` | 24 | Pure-up RFC 1321 MD5 checksums, ID3v2.3/v2.4, VorbisComment, WAV LIST/INFO, and Broadcast Wave Format (BWF) bext codecs. |
| [FLAC Bitstream & CRCs](#codec_bitstream) | `src/codec_bitstream.up` | 18 | MSB-first BitWriter/BitReader, FLAC CRC-8/CRC-16 checksums, and FlacStreamInfo descriptor. |
| [FLAC RFC 9639 Lossless Codec](#codec_flac) | `src/codec_flac.up` | 12 | Pure-up RFC 9639 FLAC encoder/decoder with real PCM MD5 verification, 16/24-bit PCM, Mid-Side/Left-Side/Right-Side decorrelation, LPC, and VorbisComment. |
| [WAV, RF64, BWF & G.711 Codecs](#codec_wav) | `src/codec_wav.up` | 25 | RIFF WAV (8/16/24-bit PCM, 32-bit IEEE float), EBU RF64 (4GB+ ds64), BWF bext, LIST/INFO, and ITU-T G.711 mu-Law/A-Law codecs. |
| [OGG Container & Vorbis Codebooks](#codec_ogg) | `src/codec_ogg.up` | 15 | RFC 3533 OggS page framing, CRC-32 verification, LSB bitreader, and Vorbis I canonical Huffman/VQ codebook parser. |
| [OGG Vorbis I Decoder](#codec_vorbis) | `src/codec_vorbis.up` | 15 | Pure-up Vorbis I audio decoder supporting Floor 1 synthesis, Residue 0/1/2, polar channel coupling, fast IMDCT, and overlap-add. |
| [AIFF, AU, .upaud & Streaming I/O](#codec_aiff_au) | `src/codec_aiff_au.up` | 35 | Apple AIFF, Sun/NeXT AU, .upaud lossless codecs, unified decodeAudio/loadAudio/saveAudio, and streaming AudioReader/AudioWriter. |
| [Oscillators, Envelopes & Music Theory](#synth) | `src/synth.up` | 23 | PolyBLEP oscillators, FM/wavetable/polyphonic chord synthesis, white/pink noise, Karplus-Strong, ADSR, LFO, and scale/chord/tempo helpers. |
| [Object-Oriented Synthesizers](#synth_instruments) | `src/synth_instruments.up` | 21 | AhdsrEnvelope, Lfo, WavetableSynth, FmSynth, AdditiveSynth, GranularSynth, and KarplusStrong instrument classes. |
| [Biquad, Moog & FIR Filters](#filter) | `src/filter.up` | 21 | RBJ Biquad IIR sections with magnitude/phase response, 4-pole Moog ladder, 3-band EQ, FIR filtering, DC block, and pre/de-emphasis. |
| [SOS, SVF & Parametric EQ](#filter_eq) | `src/filter_eq.up` | 40 | SosSection/SosFilter cascades, Cytomic TPT SvfFilter, multi-band ParametricEq with frequency/phase curves, and fluent filter receivers. |
| [Partitioned FFT Convolution](#convolution) | `src/convolution.up` | 7 | Direct linear convolution and stateful Uniformly Partitioned FFT Overlap-Add (PartitionedConvolver) for real-time long impulse responses. |
| [Scientific Filter Design & Hilbert](#filter_design) | `src/filter_design.up` | 15 | Butterworth, Chebyshev1/2, Bessel, and Elliptic SOS design, sosfilt/sosfiltfilt, lfilter, firwin (Hann/Hamming/Blackman/Kaiser), and Hilbert analytic signal. |
| [MIR & Pitch Analysis](#mir) | `src/mir.up` | 20 | Constant-Q Transform, chromaStft, spectral descriptors, onset detection, tempo and beat tracking, HPSS source separation, phase-vocoder timeStretch/pitchShift, YIN/pYIN, VAD, and splitSilence. |
| [Formant Pitch Shift & MIR Receivers](#mir_receivers) | `src/mir_receivers.up` | 11 | Cepstral spectral-envelope formant-preserving pitchShiftFormant and fluent AudioBuffer MIR receiver extensions. |
| [Core Studio Effects](#fx) | `src/fx.up` | 13 | Delay, Schroeder reverb, LFO chorus, flanger, compressor, limiter, distortion, bitcrusher, and multi-track AudioMixer. |
| [Mastering & Spatial FX](#fx_studio) | `src/fx_studio.up` | 31 | Sidechain/lookahead Compressor, MultibandCompressor, true-peak Limiter, NoiseGate, DeEsser, Phaser, M/S StereoWidener, TubeSaturation, FdnReverb, and Partitioned ConvolutionReverb. |
| [Studio FX Fluent Receivers](#fx_receivers) | `src/fx_receivers.up` | 21 | Fluent AudioBuffer studio effect chaining extensions. |
| [Lazy Pipelines & Automation Curves](#pipeline) | `src/pipeline.up` | 29 | Single-pass cache-resident lazy block-fused DspChain (buf.lazy()) and sample-accurate linear/exponential/step AutomationCurve. |
| [AudioGraph DAG & PDC](#audio_graph) | `src/audio_graph.up` | 28 | Modular node-based AudioGraph DAG with topological sorting, automatic Plugin Delay Compensation (PDC), automated gain, and Analyzer nodes. |
| [upflow Parallelism & Streaming](#parallel) | `src/parallel.up` | 18 | Multi-core AudioFlowPool and AudioFlowGroup backed by up/down OS threads and Pipe queues, parallel STFT/ISTFT/batch/stem mixing, and cooperative side-routine streaming. |
| [Parallel CQT & Chunking Receivers](#parallel_ext) | `src/parallel_ext.up` | 5 | Multi-core cqtParallel, AudioBuffer.chunks() cooperative chunking, and fluent parallel Spectrogram receivers. |
| [Reactive Automation & K-Weighted Metering](#reactive) | `src/reactive.up` | 30 | Watched DSP parameters (WatchParam / .stream() / .subscribe()), zipper-free linear/exponential ParamSmoother, ReactiveDspProcessor, and ITU-R BS.1770-4 K-weighted AudioMeter streams. |

## Module Entry

<a id="mod"></a>

Package metadata and unified re-exports for all up.audio submodules. Source file: `src/mod.up`.

### `upAudioVersion`

```text
func upAudioVersion() -> str
```

Return the current semantic version string of the up.audio package.

Returns: Semantic version string such as "0.1.0".

```up
import { upAudioVersion } from up.audio
func main() {
    print(upAudioVersion())
}
```

## Audio Buffers & Core Math

<a id="buffer"></a>

Interleaved multi-channel PCM container, channel layout conversions, AudioArray (NdArray interop), and fluent buffer receivers. Source file: `src/buffer.up`.

### `AUDIO_PI`

```text
const AUDIO_PI: float = 3.14159265358979323846
```

Ratio of a circle's circumference to its diameter (pi).

### `AUDIO_TAU`

```text
const AUDIO_TAU: float = 6.28318530717958647692
```

Full turn in radians (2 * pi).

### `clampF`

```text
func clampF(x: float, lo: float, hi: float) -> float
```

Clamp a floating-point value to the inclusive interval [lo, hi].

Parameters:
- `x`: Input value.
- `lo`: Lower bound.
- `hi`: Upper bound.

Returns: Value clamped to [lo, hi].

### `clampI`

```text
func clampI(x: int, lo: int, hi: int) -> int
```

Clamp an integer value to the inclusive interval [lo, hi].

Parameters:
- `x`: Input integer.
- `lo`: Lower bound.
- `hi`: Upper bound.

Returns: Integer clamped to [lo, hi].

### `dbToLinear`

```text
func dbToLinear(db: float) -> float
```

Convert a decibel value to a linear amplitude multiplier.

Parameters:
- `db`: Level in decibels (0.0 maps to 1.0).

Returns: Linear amplitude factor.

```up
import { dbToLinear } from up.audio
func main() {
    gain = dbToLinear(-6.0)
    print(formatFloat(gain, 4))
}
```

### `linearToDb`

```text
func linearToDb(lin: float) -> float
```

Convert a linear amplitude value to decibels.

Values below 1e-12 clamp to -240.0 dB to avoid undefined logarithms.

Parameters:
- `lin`: Linear sample or RMS amplitude.

Returns: Level in decibels.

### `AudioArray`

```text
class AudioArray
```

N-dimensional float64 tensor container matching up.num NdArray row-major layout.

Enables seamless zero-dependency interoperability between AudioBuffer, Spectrogram, and up.num numerical arrays using identical shape, strides, and flat data fields.

### `AudioArray.init`

```text
func AudioArray.init(shape: List<int>, data: List<float>)
```

Construct an AudioArray from a shape and contiguous row-major float64 data.

Parameters:
- `shape`: Dimension sizes from outermost to innermost axis.
- `data`: Flat row-major sample list matching the product of shape.

### `AudioArray.ndim`

```text
func AudioArray.ndim() -> int
```

Return the number of dimensions (rank) of this array.

Returns: Number of axes in shape.

### `AudioArray.size`

```text
func AudioArray.size() -> int
```

Return the total number of scalar elements stored in this array.

Returns: Element count.

### `AudioArray.at2d`

```text
func AudioArray.at2d(row: int, col: int) -> float
```

Read a 2D element at (row, col) using row-major strides.

Parameters:
- `row`: Zero-based row index.
- `col`: Zero-based column index.

Returns: Scalar float64 value at (row, col).

### `AudioArray.reshape`

```text
func AudioArray.reshape(newShape: List<int>) -> AudioArray
```

Return a reshaped AudioArray view sharing a cloned data buffer.

Parameters:
- `newShape`: New dimension sizes whose product equals size().

Returns: Reshaped AudioArray.

### `AudioBuffer`

```text
class AudioBuffer
```

Interleaved multi-channel floating-point PCM audio buffer.

Samples are stored as 64 bit floats in interleaved frame order (frame * channels + channel), typically normalized to [-1.0, 1.0].

### `AudioBuffer.init`

```text
func AudioBuffer.init(frames: int, channels: int, sampleRate: int, samples: List<float>)
```

Construct an AudioBuffer from explicit dimensions and an interleaved sample list.

Parameters:
- `frames`: Number of audio frames.
- `channels`: Number of channels per frame.
- `sampleRate`: Sampling rate in Hz.
- `samples`: Interleaved float samples of length frames * channels.

### `AudioBuffer.duration`

```text
func AudioBuffer.duration() -> float
```

Return the total playback duration of the buffer in seconds.

Returns: Duration in seconds, or 0.0 if sampleRate is non-positive.

### `AudioBuffer.get`

```text
func AudioBuffer.get(frame: int, ch: int) -> float
```

Read a single sample at the given frame and channel index.

Out of bounds coordinates return 0.0 without throwing.

Parameters:
- `frame`: Zero based frame index.
- `ch`: Zero based channel index.

Returns: Sample amplitude at (frame, ch), or 0.0 if out of range.

### `AudioBuffer.set`

```text
func AudioBuffer.set(frame: int, ch: int, v: float) -> nil
```

Write a single sample at the given frame and channel index.

Out of bounds writes are ignored safely.

Parameters:
- `frame`: Zero based frame index.
- `ch`: Zero based channel index.
- `v`: New sample value.

Returns: nil

### `AudioBuffer.clone`

```text
func AudioBuffer.clone() -> AudioBuffer
```

Return an independent deep copy of this AudioBuffer.

Returns: Cloned AudioBuffer with copied sample memory.

### `AudioBuffer.toMono`

```text
func AudioBuffer.toMono() -> AudioBuffer
```

Downmix all channels to a single mono channel by averaging per frame.

Returns: Single channel AudioBuffer with the same frame count and sample rate.

### `AudioBuffer.toStereo`

```text
func AudioBuffer.toStereo(pan: float = 0.0) -> AudioBuffer
```

Convert the buffer to stereo using constant power panning.

Parameters:
- `pan`: Stereo position clamped to [-1.0, 1.0] where -1.0 is left and 1.0 is right.

Returns: Stereo AudioBuffer with equal power left and right gains.

### `AudioBuffer.toChannels`

```text
func AudioBuffer.toChannels(targetChannels: int) -> AudioBuffer
```

Convert the buffer to an arbitrary channel count by downmixing or replicating/zero-padding channels.

Parameters:
- `targetChannels`: Target channel count (>= 1).

Returns: AudioBuffer with targetChannels interleaved channels.

### `AudioBuffer.slice`

```text
func AudioBuffer.slice(startFrame: int, endFrame: int) -> AudioBuffer
```

Extract a contiguous range of frames [startFrame, endFrame).

Parameters:
- `startFrame`: Inclusive start frame index, clamped to [0, frames].
- `endFrame`: Exclusive end frame index, clamped to [startFrame, frames].

Returns: New AudioBuffer containing the sliced frame range.

### `AudioBuffer.concat`

```text
func AudioBuffer.concat(other: AudioBuffer) -> AudioBuffer
```

Concatenate another AudioBuffer directly after this buffer.

Throws an Error if channel counts or sample rates do not match.

Parameters:
- `other`: Buffer to append.

Returns: Combined AudioBuffer with length frames + other.frames.

### `AudioBuffer.mixAt`

```text
func AudioBuffer.mixAt(other: AudioBuffer, offsetFrames: int = 0, gain: float = 1.0) -> AudioBuffer
```

Mix another AudioBuffer into this buffer at a frame offset with a linear gain.

Automatically expands output length and channel count to fit both inputs.

Parameters:
- `other`: Source buffer to overlay.
- `offsetFrames`: Frame offset where other begins.
- `gain`: Linear gain multiplier applied to other.

Returns: New mixed AudioBuffer.

### `AudioBuffer.applyGain`

```text
func AudioBuffer.applyGain(gain: float) -> AudioBuffer
```

Scale every sample in the buffer by a constant linear gain factor.

Parameters:
- `gain`: Linear amplitude multiplier.

Returns: Scaled AudioBuffer.

### `AudioBuffer.peak`

```text
func AudioBuffer.peak() -> float
```

Compute the maximum absolute sample amplitude across all channels.

Returns: Peak linear amplitude in [0.0, +inf).

### `AudioBuffer.rms`

```text
func AudioBuffer.rms() -> float
```

Compute the root mean square (RMS) amplitude across all samples.

Returns: Linear RMS amplitude, or 0.0 for an empty buffer.

### `AudioBuffer.rmsDb`

```text
func AudioBuffer.rmsDb() -> float
```

Compute the root mean square (RMS) loudness in decibels.

Returns: RMS level in dBFS.

### `AudioBuffer.normalize`

```text
func AudioBuffer.normalize(targetPeak: float = 0.95) -> AudioBuffer
```

Peak normalize the buffer so its highest sample equals targetPeak.

Parameters:
- `targetPeak`: Desired peak linear amplitude (for example 0.95).

Returns: Normalized AudioBuffer, or a clone if the buffer is silent.

### `AudioBuffer.fadeIn`

```text
func AudioBuffer.fadeIn(seconds: float) -> AudioBuffer
```

Apply a linear fade in ramp over the leading duration in seconds.

Parameters:
- `seconds`: Fade duration in seconds.

Returns: New AudioBuffer with the fade in applied.

### `AudioBuffer.fadeOut`

```text
func AudioBuffer.fadeOut(seconds: float) -> AudioBuffer
```

Apply a linear fade out ramp over the trailing duration in seconds.

Parameters:
- `seconds`: Fade duration in seconds.

Returns: New AudioBuffer with the fade out applied.

### `AudioBuffer.resampleLinear`

```text
func AudioBuffer.resampleLinear(targetSr: int) -> AudioBuffer
```

Resample the buffer to a new sample rate using linear interpolation.

Parameters:
- `targetSr`: Target sampling rate in Hz.

Returns: Resampled AudioBuffer at targetSr.

### `AudioBuffer.trimSilence`

```text
func AudioBuffer.trimSilence(threshDb: float = -50.0) -> AudioBuffer
```

Remove leading and trailing frames whose amplitude stays below threshDb.

Parameters:
- `threshDb`: Silence threshold in dBFS (for example -50.0).

Returns: Trimmed AudioBuffer, or an empty buffer if all frames are silent.

### `AudioBuffer.resampleSinc`

```text
func AudioBuffer.resampleSinc(targetSr: int, halfWidth: int = 8) -> AudioBuffer
```

Resample the buffer using a Hann windowed sinc interpolation kernel.

Provides lower aliasing than linear interpolation when downsampling or upsampling.

Parameters:
- `targetSr`: Target sampling rate in Hz.
- `halfWidth`: Number of zero crossings on each side of the sinc kernel (for example 8).

Returns: Resampled AudioBuffer at targetSr.

### `AudioBuffer.normalizeRms`

```text
func AudioBuffer.normalizeRms(targetDb: float = -16.0) -> AudioBuffer
```

Normalize the buffer so its RMS loudness matches targetDb in dBFS.

Parameters:
- `targetDb`: Target RMS loudness in dBFS (for example -16.0).

Returns: Gain adjusted AudioBuffer, or a clone if the buffer is silent.

### `AudioBuffer.reverse`

```text
func AudioBuffer.reverse() -> AudioBuffer
```

Reverse the temporal order of all audio frames while preserving channel layout.

Returns: Time reversed AudioBuffer.

### `AudioBuffer.pan`

```text
func AudioBuffer.pan(position: float = 0.0) -> AudioBuffer
```

Apply constant power stereo panning to a mono or stereo AudioBuffer.

Parameters:
- `position`: Pan position in [-1.0, 1.0] where -1.0 is hard left and 1.0 is hard right.

Returns: Stereo AudioBuffer with constant power pan applied.

### `audioNew`

```text
func audioNew(frames: int, channels: int, sampleRate: int) -> AudioBuffer
```

Allocate a silent zero filled AudioBuffer with the given geometry.

Parameters:
- `frames`: Number of frames to allocate.
- `channels`: Number of interleaved channels.
- `sampleRate`: Sampling rate in Hz.

Returns: Zero initialized AudioBuffer.

```up
import { audioNew } from up.audio
func main() {
    buf = audioNew(44100, 2, 44100)
    print(buf.frames, buf.channels)
}
```

### `audioFromMono`

```text
func audioFromMono(samples: List<float>, sampleRate: int = 48000) -> AudioBuffer
```

Create a mono AudioBuffer by cloning a list of floating point samples.

Parameters:
- `samples`: Mono sample list.
- `sampleRate`: Sampling rate in Hz.

Returns: Single channel AudioBuffer.

### `monoToStereo`

```text
func monoToStereo(buf: AudioBuffer, panPos: float = 0.0) -> AudioBuffer
```

Convert an AudioBuffer to stereo using constant power panning.

Parameters:
- `buf`: Input AudioBuffer.
- `panPos`: Pan position in [-1.0, 1.0].

Returns: Stereo AudioBuffer.

### `stereoToMono`

```text
func stereoToMono(buf: AudioBuffer) -> AudioBuffer
```

Downmix a multi-channel AudioBuffer to mono by averaging channels.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Single channel AudioBuffer.

### `normalizePeak`

```text
func normalizePeak(buf: AudioBuffer, targetPeak: float = 0.95) -> AudioBuffer
```

Peak normalize an AudioBuffer to a target linear amplitude.

Parameters:
- `buf`: Input AudioBuffer.
- `targetPeak`: Target peak amplitude in (0.0, 1.0].

Returns: Peak normalized AudioBuffer.

### `[float].toAudio`

```text
func [float].toAudio(sampleRate: int = 48000, channels: int = 1) -> AudioBuffer
```

Convert a float sample list directly into an AudioBuffer via a receiver extension.

Parameters:
- `sampleRate`: Sampling rate in Hz (default 48000).
- `channels`: Number of interleaved channels (default 1).

Returns: AudioBuffer wrapping the cloned samples.

```up
import { toAudio } from up.audio
func main() {
    buf = [0.0, 0.5, 1.0, 0.5, 0.0, -0.5].toAudio(sampleRate = 48000)
    print(buf.frames, buf.sampleRate)
}
```

### `AudioBuffer.toNdArray`

```text
func AudioBuffer.toNdArray() -> AudioArray
```

Convert an AudioBuffer into an up.num-compatible AudioArray of shape [frames, channels].

Returns: AudioArray with shape [frames] for mono or [frames, channels] for multi-channel audio.

### `AudioArray.toAudio`

```text
func AudioArray.toAudio(sampleRate: int = 48000) -> AudioBuffer
```

Convert an up.num-compatible AudioArray back into an AudioBuffer.

Parameters:
- `sampleRate`: Sampling rate in Hz (default 48000).

Returns: AudioBuffer matching the array dimensions.

### `AudioBuffer.gain`

```text
func AudioBuffer.gain(factor: float) -> AudioBuffer
```

Multiply all samples in an AudioBuffer by a linear gain factor and return a new AudioBuffer.

Parameters:
- `factor`: Linear gain multiplier.

Returns: Gain-scaled AudioBuffer.

### `AudioBuffer.gainDb`

```text
func AudioBuffer.gainDb(db: float) -> AudioBuffer
```

Adjust an AudioBuffer level by gainDb decibels and return a new AudioBuffer.

Parameters:
- `db`: Gain adjustment in decibels.

Returns: Gain-adjusted AudioBuffer.

## Bandlimited Polyphase Resampler

<a id="resample"></a>

Kaiser-windowed polyphase sinc resampler (SoX VHQ >120 dB stopband), decimation, rational resampling, detrend, and correlation. Source file: `src/resample.up`.

### `PolyphaseResampler`

```text
class PolyphaseResampler
```

Precomputed Kaiser-windowed polyphase sinc resampler supporting SoX VHQ (>120 dB stopband) arbitrary-ratio conversion.

### `PolyphaseResampler.init`

```text
func PolyphaseResampler.init(srcRate: int, dstRate: int, quality: str = "vhq")
```

Construct and precompute a Kaiser-windowed polyphase filter bank for srcRate -> dstRate conversion.

Quality presets: - "fast": ~72 dB stopband (24 taps/phase, 64 phases) - "hq": ~105 dB stopband (48 taps/phase, 128 phases) - "vhq": >125 dB stopband (96 taps/phase, 256 phases, SoX VHQ class)

Parameters:
- `srcRate`: Source sampling rate in Hz.
- `dstRate`: Target sampling rate in Hz.
- `quality`: Preset string: "fast", "hq", or "vhq" (default "vhq").

### `PolyphaseResampler.process`

```text
func PolyphaseResampler.process(buf: AudioBuffer) -> AudioBuffer
```

Resample a multi-channel AudioBuffer using the precomputed polyphase Kaiser-sinc filter bank.

Uses linear interpolation between adjacent polyphase sub-filters for >135 dB phase accuracy.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Bandlimited resampled AudioBuffer at dstRate.

### `PolyphaseResampler.prototypeResponseDb`

```text
func PolyphaseResampler.prototypeResponseDb(normFreq: float) -> float
```

Evaluate the prototype filter's stopband magnitude response in dB at normalized frequency normFreq (0..0.5).

Parameters:
- `normFreq`: Normalized frequency in [0.0, 0.5] relative to the input sample rate.

Returns: Magnitude response in dB of phase 0 of the polyphase prototype filter.

### `resamplePolyphase`

```text
func resamplePolyphase(buf: AudioBuffer, targetSr: int, quality: str = "vhq") -> AudioBuffer
```

Resample an AudioBuffer to targetSr using the bandlimited Kaiser-windowed polyphase sinc resampler.

Parameters:
- `buf`: Input AudioBuffer.
- `targetSr`: Target sampling rate in Hz.
- `quality`: Quality preset: "fast", "hq", or "vhq" (default "vhq", >120 dB stopband).

Returns: High-precision resampled AudioBuffer at targetSr.

### `AudioBuffer.resamplePolyphase`

```text
func AudioBuffer.resamplePolyphase(targetSr: int, quality: str = "vhq") -> AudioBuffer
```

Fluent receiver resampling an AudioBuffer via the Kaiser-windowed polyphase sinc resampler.

Parameters:
- `targetSr`: Target sampling rate in Hz.
- `quality`: Quality preset: "fast", "hq", or "vhq" (default "vhq").

Returns: High-precision resampled AudioBuffer at targetSr.

### `resample`

```text
func resample(buf: AudioBuffer, targetSr: int) -> AudioBuffer
```

Resample an AudioBuffer to a target sample rate using windowed sinc interpolation.

Parameters:
- `buf`: Input AudioBuffer.
- `targetSr`: Target sampling rate in Hz.

Returns: Resampled AudioBuffer at targetSr.

### `decimate`

```text
func decimate(buf: AudioBuffer, factor: int) -> AudioBuffer
```

Decimate an AudioBuffer by an integer factor after anti-aliasing lowpass filtering (scipy.signal.decimate parity).

Parameters:
- `buf`: Input AudioBuffer.
- `factor`: Integer downsampling factor (>= 2).

Returns: Decimated AudioBuffer at sampleRate / factor.

### `resamplePoly`

```text
func resamplePoly(buf: AudioBuffer, upFactor: int, downFactor: int) -> AudioBuffer
```

Resample an AudioBuffer by a rational up/down ratio using Kaiser polyphase windowed-sinc interpolation (scipy.signal.resample_poly parity).

Parameters:
- `buf`: Input AudioBuffer.
- `upFactor`: Integer upsampling factor (>= 1).
- `downFactor`: Integer downsampling factor (>= 1).

Returns: Resampled AudioBuffer at sampleRate * upFactor / downFactor.

### `detrend`

```text
func detrend(buf: AudioBuffer, mode: str = "linear") -> AudioBuffer
```

Remove constant mean or linear trend from each channel (scipy.signal.detrend parity).

Parameters:
- `buf`: Input AudioBuffer.
- `mode`: Detrend mode: "linear" (default) or "constant".

Returns: Detrended AudioBuffer.

## Lock-Free Ring Buffer

<a id="ringbuffer"></a>

Fixed-capacity power-of-2 zero-allocation circular sample AudioRingBuffer for real-time streaming DSP. Source file: `src/ringbuffer.up`.

### `AudioRingBuffer`

```text
class AudioRingBuffer
```

Fixed-capacity zero-allocation circular sample ring buffer for real-time streaming audio DSP.

Uses a power-of-2 backing array with bitmask wraparound so pushBlock, popBlock, peekBlock, pushSample, and popSample execute with zero heap allocations in steady-state audio callbacks.

### `AudioRingBuffer.init`

```text
func AudioRingBuffer.init(capacity: int)
```

Construct an AudioRingBuffer whose capacity is rounded up to a power of 2 (>= 16).

Parameters:
- `capacity`: Requested minimum sample capacity.

### `AudioRingBuffer.capacity`

```text
func AudioRingBuffer.capacity() -> int
```

Return the total power-of-2 sample capacity of this ring buffer.

Returns: Capacity in samples.

### `AudioRingBuffer.available`

```text
func AudioRingBuffer.available() -> int
```

Return the number of unread samples currently buffered.

Returns: Sample count ready to read or peek.

### `AudioRingBuffer.freeSpace`

```text
func AudioRingBuffer.freeSpace() -> int
```

Return the remaining writable capacity in samples.

Returns: Free sample slots before the ring buffer fills.

### `AudioRingBuffer.clear`

```text
func AudioRingBuffer.clear() -> nil
```

Reset read and write cursors to empty without reallocating storage.

Returns: nil

### `AudioRingBuffer.pushSample`

```text
func AudioRingBuffer.pushSample(sample: float) -> bool
```

Push a single sample into the ring buffer without allocating.

Parameters:
- `sample`: Sample value to enqueue.

Returns: true if written, false if the ring buffer is full.

### `AudioRingBuffer.popSample`

```text
func AudioRingBuffer.popSample() -> float
```

Pop a single sample from the ring buffer without allocating (returns 0.0 when empty).

Returns: Oldest buffered sample, or 0.0 if empty.

### `AudioRingBuffer.pushBlock`

```text
func AudioRingBuffer.pushBlock(src: List<float>, srcOff: int = 0, n: int = -1) -> int
```

Push a contiguous slice of samples from src into the ring buffer without allocating.

Parameters:
- `src`: Source sample array.
- `srcOff`: Starting index in src (default 0).
- `n`: Number of samples to push (default -1 pushes remaining elements from srcOff).

Returns: Number of samples actually written (clamped to freeSpace()).

### `AudioRingBuffer.peekBlock`

```text
func AudioRingBuffer.peekBlock(dst: List<float>, dstOff: int = 0, n: int = -1) -> int
```

Copy up to n buffered samples into dst without advancing the read cursor.

Parameters:
- `dst`: Destination pre-allocated sample buffer.
- `dstOff`: Starting offset in dst (default 0).
- `n`: Number of samples to peek.

Returns: Number of samples copied (clamped to available()).

### `AudioRingBuffer.dropSamples`

```text
func AudioRingBuffer.dropSamples(n: int) -> int
```

Advance the read cursor by n samples (discarding consumed samples without allocating).

Parameters:
- `n`: Number of samples to drop.

Returns: Number of samples actually dropped.

### `AudioRingBuffer.popBlock`

```text
func AudioRingBuffer.popBlock(dst: List<float>, dstOff: int = 0, n: int = -1) -> int
```

Pop up to n buffered samples into dst and advance the read cursor without allocating.

Parameters:
- `dst`: Destination pre-allocated sample buffer.
- `dstOff`: Starting offset in dst (default 0).
- `n`: Number of samples to pop.

Returns: Number of samples popped.

## Real-FFT Planner

<a id="rfft"></a>

Reusable Stockham Radix-8/Radix-4 Real-to-Complex FFT planner (RfftPlan) for zero-allocation batched spectral processing. Source file: `src/rfft.up`.

### `RfftPlan`

```text
class RfftPlan
```

Reusable Real-to-Complex Fast Fourier Transform (RFFT) plan with cached Hann window, Stockham Radix-8/Radix-4 twiddle tables, unpack twiddles, and pre-allocated scratch buffers.

Computes real-input N-point FFTs via a half-size (N/2) complex FFT followed by a symmetric O(N/2) unpack pass, halving butterfly count and keeping working sets L1-cache resident.

### `RfftPlan.init`

```text
func RfftPlan.init(nFft: int)
```

Construct a reusable RfftPlan for a power-of-2 transform length nFft >= 4.

Parameters:
- `nFft`: Power-of-2 FFT window size in samples (e.g. 256, 512, 1024, 2048).

### `RfftPlan.runGeneralHalfFft`

```text
func RfftPlan.runGeneralHalfFft(sig: List<float>, start: int, totalFrames: int) -> nil
```

Execute the internal general half-size complex FFT on scratch buffers (bRe, bIm).

Parameters:
- `sig`: Input mono signal samples.
- `start`: Start sample offset into sig.
- `totalFrames`: Total available samples in sig.

Returns: nil

### `RfftPlan.forwardFrameInto`

```text
func RfftPlan.forwardFrameInto(sig: List<float>, start: int, totalFrames: int, outRe: List<float>, outIm: List<float>, outMag: List<float>, outOff: int) -> nil
```

Compute a single windowed RFFT frame into caller-supplied complex and magnitude buffers (zero allocations).

Parameters:
- `sig`: Input mono signal samples.
- `start`: Start sample offset in sig.
- `totalFrames`: Total available samples in sig.
- `outRe`: Destination real component buffer (at least outOff + bins).
- `outIm`: Destination imaginary component buffer (at least outOff + bins).
- `outMag`: Destination magnitude buffer (at least outOff + bins).
- `outOff`: Starting bin offset in output buffers.

Returns: nil

### `RfftPlan.forwardPowerInto`

```text
func RfftPlan.forwardPowerInto(sig: List<float>, start: int, totalFrames: int, outPower: List<float>) -> nil
```

Compute a single windowed RFFT power spectrum (re^2 + im^2) into outPower (zero allocations).

Parameters:
- `sig`: Input mono signal samples.
- `start`: Start sample offset in sig.
- `totalFrames`: Total available samples in sig.
- `outPower`: Destination power spectrum buffer of length at least bins.

Returns: nil

### `RfftPlan.runStockham1024`

```text
func RfftPlan.runStockham1024(sig: List<float>, st: int) -> nil
```

Run one 1024-point Hann-windowed half-size (512-point) Stockham Radix-8/Radix-4 FFT into this.cRe/this.cIm.

Parameters:
- `sig`: Input mono signal samples (must have at least st + 1024 elements).
- `st`: Starting sample index in sig.

Returns: nil

### `RfftPlan.batchMagnitude`

```text
func RfftPlan.batchMagnitude(sig: List<float>, totalFrames: int, hopSize: int, nFrames: int, mag: List<float>) -> nil
```

Execute batched magnitude-only RFFT across nFrames into mag (uses Stockham Radix-8/Radix-4 for nFft=1024).

Parameters:
- `sig`: Input mono signal samples.
- `totalFrames`: Total available samples in sig.
- `hopSize`: Hop stride between consecutive frames.
- `nFrames`: Number of frames to transform.
- `mag`: Flattened output magnitude array of length nFrames * bins.

Returns: nil

### `RfftPlan.batchComplex`

```text
func RfftPlan.batchComplex(sig: List<float>, totalFrames: int, hopSize: int, nFrames: int, outRe: List<float>, outIm: List<float>, mag: List<float>) -> nil
```

Execute batched complex + magnitude RFFT across nFrames into outRe, outIm, and mag.

Parameters:
- `sig`: Input mono signal samples.
- `totalFrames`: Total available samples in sig.
- `hopSize`: Hop stride between consecutive frames.
- `nFrames`: Number of frames to transform.
- `outRe`: Flattened output real array of length nFrames * bins.
- `outIm`: Flattened output imaginary array of length nFrames * bins.
- `mag`: Flattened output magnitude array of length nFrames * bins.

Returns: nil

## Window Functions

<a id="dsp_window"></a>

Hann, Hamming, Blackman, and Kaiser analysis windows plus modified Bessel I0 and Kaiser beta helpers. Source file: `src/dsp/window.up`.

### `besselI0`

```text
func besselI0(x: float) -> float
```

Evaluate the modified Bessel function of the first kind of order zero I0(x).

Used by Kaiser windows, FIR filter design, and bandlimited polyphase sinc resamplers.

Parameters:
- `x`: Real input argument.

Returns: Approximate value of I0(x) accurate to machine precision for typical window betas.

### `kaiserBetaForAtten`

```text
func kaiserBetaForAtten(attenDb: float) -> float
```

Compute the Kaiser window beta parameter required for a given stopband attenuation in dB.

Follows Kaiser's empirical formula (Oppenheim & Schafer).

Parameters:
- `attenDb`: Desired stopband attenuation in dB (e.g. 120.0 for VHQ resampling).

Returns: Kaiser beta shape parameter.

## FFT, STFT & Reconstruction

<a id="dsp_stft"></a>

Radix-2 FFT/IFFT, complex Spectrogram, COLA-verified ISTFT, Fast Griffin-Lim, StftProcessor, and StreamingOverlapAdd. Source file: `src/dsp/stft.up`.

### `audioFftInPlace`

```text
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
import { audioFftInPlace } from up.audio
func main() {
    re = [1.0, 0.0, -1.0, 0.0]
    im = [0.0, 0.0, 0.0, 0.0]
    audioFftInPlace(re, im, false)
    print(formatFloat(re[1], 2), formatFloat(im[1], 2))
}
```

### `Spectrogram`

```text
class Spectrogram
```

Time frequency complex and magnitude matrix returned by STFT and Mel spectrogram routines.

### `Spectrogram.init`

```text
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

```text
func Spectrogram.at(frame: int, bin: int) -> float
```

Return the magnitude value at a specific time frame and frequency bin.

Parameters:
- `frame`: Time frame index starting at 0.
- `bin`: Frequency bin index starting at 0.

Returns: Magnitude value at (frame, bin).

### `Spectrogram.hasComplex`

```text
func Spectrogram.hasComplex() -> bool
```

Return true when complex real and imaginary spectra are populated for exact phase ISTFT.

Returns: True if complex buffers match frames * bins.

### `Spectrogram.realAt`

```text
func Spectrogram.realAt(frame: int, bin: int) -> float
```

Return the real spectral component at (frame, bin), or magnitude if phase is absent.

Parameters:
- `frame`: Time frame index starting at 0.
- `bin`: Frequency bin index starting at 0.

Returns: Real part value.

### `Spectrogram.imagAt`

```text
func Spectrogram.imagAt(frame: int, bin: int) -> float
```

Return the imaginary spectral component at (frame, bin), or 0.0 if phase is absent.

Parameters:
- `frame`: Time frame index starting at 0.
- `bin`: Frequency bin index starting at 0.

Returns: Imaginary part value.

### `stft`

```text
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
import { oscSine, stft } from up.audio
func main() {
    buf = oscSine(440.0, 0.25, 44100, 0.8)
    spec = stft(buf, 1024, 256)
    print(spec.frames, spec.bins)
}
```

### `stftMagnitude`

```text
func stftMagnitude(buf: AudioBuffer, nFft: int, hopSize: int) -> Spectrogram
```

Compute a magnitude-only Short-Time Fourier Transform (STFT) Spectrogram using a Stockham RFFT plan.

Skips allocating complex real/imaginary planes when phase reconstruction is not required.

Parameters:
- `buf`: Input AudioBuffer (downmixed to mono automatically).
- `nFft`: Power of 2 FFT window length in samples.
- `hopSize`: Hop advance between frames in samples.

Returns: Spectrogram containing linear FFT magnitudes.

### `StftProcessor`

```text
class StftProcessor
```

Reusable Short-Time Fourier Transform processor caching an RfftPlan, Hann window, and scratch buffers.

Amortizes FFT planning across repeated offline calls or zero-allocation frame-by-frame streaming.

### `StftProcessor.init`

```text
func StftProcessor.init(nFft: int = 1024, hopSize: int = 256)
```

Construct a reusable StftProcessor for power-of-2 window length nFft and hopSize.

Parameters:
- `nFft`: Power-of-2 FFT window length in samples (default 1024).
- `hopSize`: Frame hop stride in samples (default 256).

### `StftProcessor.process`

```text
func StftProcessor.process(buf: AudioBuffer) -> Spectrogram
```

Compute the full complex + magnitude Spectrogram of an AudioBuffer using the cached RFFT plan.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Spectrogram with populated mag, re, and im arrays.

### `StftProcessor.processMagnitude`

```text
func StftProcessor.processMagnitude(buf: AudioBuffer) -> Spectrogram
```

Compute a magnitude-only Spectrogram of an AudioBuffer using the cached RFFT plan.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Spectrogram containing linear magnitudes.

### `StftProcessor.processFrame`

```text
func StftProcessor.processFrame(samples: List<float>, offset: int, outRe: List<float>, outIm: List<float>, outMag: List<float>) -> nil
```

Transform a single mono frame slice into pre-allocated complex and magnitude buffers without allocating.

Parameters:
- `samples`: Input mono sample buffer.
- `offset`: Starting index in samples.
- `outRe`: Destination real component buffer of length >= bins.
- `outIm`: Destination imaginary component buffer of length >= bins.
- `outMag`: Destination magnitude buffer of length >= bins.

Returns: nil

### `StreamingOverlapAdd`

```text
class StreamingOverlapAdd
```

Zero-allocation streaming overlap-add spectral processor backed by an AudioRingBuffer.

Feeds arbitrary-sized input audio blocks into windowed FFT frames, applies a caller-supplied spectral gain mask across frequency bins, and reconstructs continuous output via COLA overlap-add.

### `StreamingOverlapAdd.init`

```text
func StreamingOverlapAdd.init(nFft: int = 512, hopSize: int = 128)
```

Construct a StreamingOverlapAdd processor for power-of-2 nFft and COLA hopSize (default nFft/4).

Parameters:
- `nFft`: Power-of-2 FFT window length in samples (default 512).
- `hopSize`: Hop advance in samples (default 128).

### `StreamingOverlapAdd.pushSamples`

```text
func StreamingOverlapAdd.pushSamples(input: List<float>, spectralGain: List<float>) -> int
```

Push mono samples and process every ready overlap-add frame with per-bin spectralGain multipliers.

Parameters:
- `input`: Incoming mono sample block.
- `spectralGain`: Optional per-bin gain list of length >= bins (pass empty list for unity pass-through).

Returns: Number of output samples now ready in the output ring buffer.

### `StreamingOverlapAdd.popSamples`

```text
func StreamingOverlapAdd.popSamples(dst: List<float>, n: int = -1) -> int
```

Pop up to n reconstructed mono samples from the output ring buffer into dst without allocating.

Parameters:
- `dst`: Pre-allocated destination buffer.
- `n`: Maximum samples to pop (default -1 pops up to len(dst)).

Returns: Number of samples copied into dst.

### `StreamingOverlapAdd.available`

```text
func StreamingOverlapAdd.available() -> int
```

Return the number of reconstructed samples currently available to pop.

Returns: Available output sample count.

### `StreamingOverlapAdd.reset`

```text
func StreamingOverlapAdd.reset() -> nil
```

Clear all ring and overlap-add state without reallocating buffers.

Returns: nil

### `AudioBuffer.stftMagnitude`

```text
func AudioBuffer.stftMagnitude(nFft: int = 1024, hop: int = 256) -> Spectrogram
```

Fluent receiver shorthand computing a magnitude-only STFT Spectrogram of this AudioBuffer.

Parameters:
- `nFft`: Power-of-2 FFT window size (default 1024).
- `hop`: Hop stride between frames (default 256).

Returns: Magnitude-only Spectrogram.

### `istft`

```text
func istft(spec: Spectrogram, hopSize: int = 0) -> AudioBuffer
```

Reconstruct a time-domain AudioBuffer from a Spectrogram via COLA-normalized overlap-add Inverse STFT.

Uses exact complex re/im spectra when available, achieving near-machine-epsilon round-trip reconstruction for Hann-windowed STFTs with hop <= nFft / 2.

Parameters:
- `spec`: Input Spectrogram produced by stft().
- `hopSize`: Optional hop size override (defaults to spec.hopSize when <= 0).

Returns: Reconstructed mono AudioBuffer.

### `griffinLim`

```text
func griffinLim(spec: Spectrogram, nIter: int = 32, momentum: float = 0.99) -> AudioBuffer
```

Reconstruct a time-domain AudioBuffer from a magnitude-only Spectrogram using Fast Griffin-Lim iteration.

Parameters:
- `spec`: Magnitude Spectrogram.
- `nIter`: Number of Griffin-Lim iterations (default 32).
- `momentum`: Perraudin fast-momentum factor in [0.0, 0.99] (default 0.99).

Returns: Reconstructed mono AudioBuffer.

### `AudioBuffer.stft`

```text
func AudioBuffer.stft(nFft: int = 1024, hop: int = 256) -> Spectrogram
```

Compute the complex and magnitude STFT Spectrogram directly from an AudioBuffer.

Parameters:
- `nFft`: Power of 2 FFT window length (default 1024).
- `hop`: Frame hop stride in samples (default 256).

Returns: Spectrogram with populated magnitude and complex re/im spectra.

### `Spectrogram.istft`

```text
func Spectrogram.istft(hop: int = 0) -> AudioBuffer
```

Reconstruct a time-domain AudioBuffer from a Spectrogram via overlap-add ISTFT.

Parameters:
- `hop`: Optional hop override (default 0 uses spec.hopSize).

Returns: Reconstructed AudioBuffer.

### `Spectrogram.griffinLim`

```text
func Spectrogram.griffinLim(nIter: int = 32, momentum: float = 0.99) -> AudioBuffer
```

Reconstruct a time-domain AudioBuffer from a magnitude Spectrogram via Fast Griffin-Lim.

Parameters:
- `nIter`: Iteration count (default 32).
- `momentum`: Momentum factor (default 0.99).

Returns: Reconstructed AudioBuffer.

## Spectral Features & Mel/MFCC

<a id="dsp_features"></a>

Slaney/HTK Mel filterbanks, MelStreamProcessor, MFCC + deltas, spectral centroid/rolloff/flux, onset detection, and YIN pitch. Source file: `src/dsp/features.up`.

### `MelStreamProcessor`

```text
class MelStreamProcessor
```

Reusable log-Mel spectrogram processor caching an RfftPlan, sparse contiguous Mel filterbank, and scratch buffers.

Supports both high-throughput batch AudioBuffer processing and zero-allocation streaming frame extraction.

### `MelStreamProcessor.init`

```text
func MelStreamProcessor.init(sampleRate: int = 44100, nFft: int = 1024, hopSize: int = 256, nMels: int = 40)
```

Construct a reusable MelStreamProcessor with precomputed sparse HTK Mel triangular filterbank.

Parameters:
- `sampleRate`: Audio sample rate in Hz (default 44100).
- `nFft`: Power-of-2 FFT window length in samples (default 1024).
- `hopSize`: Hop stride in samples (default 256).
- `nMels`: Number of Mel bands (default 40).

### `MelStreamProcessor.process`

```text
func MelStreamProcessor.process(buf: AudioBuffer) -> Spectrogram
```

Compute a log power Mel filterbank Spectrogram for an AudioBuffer using fused RFFT + sparse Mel projection.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Spectrogram whose bins hold log Mel energies per frame.

### `MelStreamProcessor.processFrame`

```text
func MelStreamProcessor.processFrame(samples: List<float>, offset: int, outMels: List<float>) -> nil
```

Compute one log-Mel frame from a sample slice into pre-allocated outMels without allocating.

Parameters:
- `samples`: Input mono sample buffer.
- `offset`: Starting index in samples.
- `outMels`: Pre-allocated output list of length >= nMels.

Returns: nil

### `MelStreamProcessor.pushChunk`

```text
func MelStreamProcessor.pushChunk(chunk: List<float>, outFlat: List<float>) -> int
```

Feed an arbitrary-sized streaming mono chunk into the internal ring buffer and extract all ready log-Mel frames.

Parameters:
- `chunk`: Incoming mono sample block.
- `outFlat`: Destination flat buffer receiving ready frames (nMels floats per frame).

Returns: Number of complete Mel frames extracted into outFlat.

### `MelStreamProcessor.reset`

```text
func MelStreamProcessor.reset() -> nil
```

Reset internal streaming ring buffer state without reallocating memory.

Returns: nil

### `hzToMel`

```text
func hzToMel(hz: float) -> float
```

Convert a frequency in Hertz to the HTK Mel scale.

Parameters:
- `hz`: Frequency in Hz.

Returns: Corresponding Mel scale value.

### `melToHz`

```text
func melToHz(mel: float) -> float
```

Convert a value on the HTK Mel scale back to Hertz.

Parameters:
- `mel`: Frequency in Mels.

Returns: Corresponding frequency in Hz.

### `melSpectrogram`

```text
func melSpectrogram(buf: AudioBuffer, nFft: int, hopSize: int, nMels: int) -> Spectrogram
```

Compute a log power Mel filterbank spectrogram from an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length in samples.
- `hopSize`: Frame hop stride in samples.
- `nMels`: Number of triangular Mel filterbank bands.

Returns: Spectrogram whose bins hold log Mel energies per frame.

### `zeroCrossingRate`

```text
func zeroCrossingRate(buf: AudioBuffer) -> float
```

Compute the normalized sign-change (zero crossing) rate across the buffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Fraction of adjacent mono sample pairs that cross 0.0, in [0.0, 1.0].

### `spectralCentroid`

```text
func spectralCentroid(buf: AudioBuffer, nFft: int) -> float
```

Estimate the spectral centroid (center of mass of the magnitude spectrum) in Hz.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length used for the spectrum.

Returns: Weighted mean frequency in Hz, or 0.0 for silent input.

### `detectPitchAutocorr`

```text
func detectPitchAutocorr(buf: AudioBuffer, minHz: float, maxHz: float) -> float
```

Estimate the fundamental pitch in Hz using time domain autocorrelation.

Parameters:
- `buf`: Input AudioBuffer.
- `minHz`: Lower bound of the search range in Hz.
- `maxHz`: Upper bound of the search range in Hz.

Returns: Estimated fundamental frequency in Hz.

### `hzToMelSlaney`

```text
func hzToMelSlaney(hz: float) -> float
```

Convert a frequency in Hz to the Slaney Mel scale (linear below 1000 Hz, logarithmic above 1000 Hz).

Parameters:
- `hz`: Frequency in Hz.

Returns: Slaney Mel frequency.

### `melToHzSlaney`

```text
func melToHzSlaney(mel: float) -> float
```

Convert a Slaney Mel frequency back to Hz.

Parameters:
- `mel`: Slaney Mel value.

Returns: Frequency in Hz.

### `powerToDb`

```text
func powerToDb(power: float, ref: float = 1.0, amin: float = 1e-10) -> float
```

Convert a power value (or power spectrogram) to decibels 10 * log10(max(amin, p) / ref).

Parameters:
- `power`: Non-negative power value.
- `ref`: Reference power (default 1.0).
- `amin`: Minimum floor value to prevent log(0) (default 1e-10).

Returns: Value in decibels.

### `amplitudeToDb`

```text
func amplitudeToDb(amp: float, ref: float = 1.0, amin: float = 1e-5) -> float
```

Convert an amplitude value to decibels 20 * log10(max(amin, amp) / ref).

Parameters:
- `amp`: Non-negative amplitude value.
- `ref`: Reference amplitude (default 1.0).
- `amin`: Minimum floor value (default 1e-5).

Returns: Value in decibels.

### `dbToPower`

```text
func dbToPower(db: float, ref: float = 1.0) -> float
```

Convert decibels back to linear power ref * 10^(db / 10).

Parameters:
- `db`: Value in decibels.
- `ref`: Reference power (default 1.0).

Returns: Linear power value.

### `dbToAmplitude`

```text
func dbToAmplitude(db: float, ref: float = 1.0) -> float
```

Convert decibels back to linear amplitude ref * 10^(db / 20).

Parameters:
- `db`: Value in decibels.
- `ref`: Reference amplitude (default 1.0).

Returns: Linear amplitude value.

### `AudioBuffer.melSpectrogram`

```text
func AudioBuffer.melSpectrogram(nFft: int = 1024, hop: int = 256, nMels: int = 64) -> Spectrogram
```

Compute a log-Mel Spectrogram directly from an AudioBuffer.

Parameters:
- `nFft`: FFT window length (default 1024).
- `hop`: Frame hop stride (default 256).
- `nMels`: Number of Mel bands (default 64).

Returns: Mel Spectrogram.

### `Spectrogram.toMel`

```text
func Spectrogram.toMel(nMels: int = 128, fMin: float = 0.0, fMax: float = 0.0, htk: bool = false) -> Spectrogram
```

Project a linear STFT Spectrogram onto a Slaney or HTK Mel filterbank.

Parameters:
- `nMels`: Number of Mel bands (default 128).
- `fMin`: Minimum frequency in Hz (default 0.0).
- `fMax`: Maximum frequency in Hz (0.0 uses Nyquist).
- `htk`: Use HTK scale when true, Slaney when false (default false).

Returns: Mel power Spectrogram.

### `Spectrogram.toDb`

```text
func Spectrogram.toDb(ref: float = 1.0, topDb: float = 80.0) -> Spectrogram
```

Convert Spectrogram power or magnitude bins to decibels clamped by topDb below the peak.

Parameters:
- `ref`: Reference value (default 1.0).
- `topDb`: Maximum dynamic range below peak in dB (default 80.0).

Returns: Decibel-scaled Spectrogram.

### `Spectrogram.toPower`

```text
func Spectrogram.toPower(exponent: float = 2.0) -> Spectrogram
```

Raise every Spectrogram magnitude bin to an exponent (default 2.0 for power spectrogram).

Parameters:
- `exponent`: Power exponent (default 2.0).

Returns: Transformed Spectrogram.

### `Spectrogram.fromDb`

```text
func Spectrogram.fromDb(ref: float = 1.0) -> Spectrogram
```

Convert a decibel Spectrogram back to linear power values.

Parameters:
- `ref`: Reference power (default 1.0).

Returns: Linear power Spectrogram.

### `spectralRolloff`

```text
func spectralRolloff(buf: AudioBuffer, nFft: int, rollPercent: float) -> float
```

Compute the spectral rolloff frequency below which rollPercent of spectral energy lies.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: Power of 2 FFT window length.
- `rollPercent`: Cumulative energy fraction in (0.0, 1.0], typically 0.85.

Returns: Rolloff frequency in Hz, or 0.0 for silent input.

### `pitchEstimateYin`

```text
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
import { oscSine, pitchEstimateYin } from up.audio
func main() {
    buf = oscSine(440.0, 0.25, 44100, 0.8)
    hz = pitchEstimateYin(buf, 80.0, 1200.0, 0.15)
    print(formatFloat(hz, 2))
}
```

## ITU-R BS.1770-4 Loudness & True Peak

<a id="dsp_loudness"></a>

K-weighted dual-gating EBU R128 LUFS metering, 4x oversampled inter-sample true peak, LUFS normalization, SNR, THD, and SINAD. Source file: `src/dsp/loudness.up`.

### `LoudnessReport`

```text
class LoudnessReport
```

ITU-R BS.1770-4 / EBU R128 loudness and true-peak measurement report.

### `LoudnessReport.init`

```text
func LoudnessReport.init(integratedLufs: float, shortTermMaxLufs: float, momentaryMaxLufs: float, truePeakDbfs: float, truePeakLinear: float, loudnessRangeLu: float)
```

Construct a LoudnessReport with full EBU R128 loudness metrics.

Parameters:
- `integratedLufs`: Gated integrated loudness in LUFS.
- `shortTermMaxLufs`: Maximum 3-second short-term loudness in LUFS.
- `momentaryMaxLufs`: Maximum 400 ms momentary loudness in LUFS.
- `truePeakDbfs`: 4x oversampled inter-sample true peak in dBTP.
- `truePeakLinear`: 4x oversampled linear true peak amplitude.
- `loudnessRangeLu`: EBU R128 loudness range (LRA) in LU.

### `measureTruePeakLinear`

```text
func measureTruePeakLinear(buf: AudioBuffer) -> float
```

Measure 4x oversampled inter-sample true peak amplitude using a 48-tap 4-phase Kaiser-sinc polyphase FIR.

Evaluates all frames with zero-padded boundary extensions so inter-sample overshoots near buffer edges are also detected accurately.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Linear true-peak amplitude across all channels.

### `bs1770DualGate`

```text
func bs1770DualGate(momEnergies: List<float>) -> float
```

Compute ITU-R BS.1770-4 dual-gated integrated loudness (-70 LUFS absolute, -10 LU relative) from 400 ms block energies.

Parameters:
- `momEnergies`: List of K-weighted 400 ms block mean-square energies.

Returns: Gated integrated loudness in LUFS, or -240.0 when all blocks fall below -70 LUFS.

### `computeEbuLra`

```text
func computeEbuLra(stEnergies: List<float>) -> float
```

Compute EBU Tech 3342 Loudness Range (LRA) in LU from 3-second short-term block energies.

Applies -70 LUFS absolute gating and -20 LU relative gating, then returns the 95th minus 10th percentile.

Parameters:
- `stEnergies`: List of K-weighted 3-second short-term block mean-square energies.

Returns: Loudness Range (LRA) in LU.

### `measureLoudness`

```text
func measureLoudness(buf: AudioBuffer) -> LoudnessReport
```

Measure ITU-R BS.1770-4 / EBU R128 loudness metrics on an AudioBuffer.

Applies two-stage K-weighting (head acoustics high-shelf + RLB high-pass), evaluates 400 ms momentary blocks at 100 ms hop and 3-second short-term blocks, applies BS.1770-4 dual gating (-70 LUFS absolute and -10 LU relative), and measures 4x oversampled true peak.

Parameters:
- `buf`: Input AudioBuffer.

Returns: LoudnessReport containing integrated, short-term, momentary, LRA, and true-peak values.

```up
import { measureLoudness, oscSine } from up.audio
func main() {
    tone = oscSine(1000.0, 1.0, 48000, 0.5).toStereo(0.0)
    rep = measureLoudness(tone)
    print(formatFloat(rep.integratedLufs, 2), formatFloat(rep.truePeakDbfs, 2))
}
```

### `normalizeLufs`

```text
func normalizeLufs(buf: AudioBuffer, targetLufs: float = -14.0, truePeakMax: float = -1.0) -> AudioBuffer
```

Normalize an AudioBuffer to an ITU-R BS.1770-4 integrated LUFS target with 4x true-peak ceiling protection.

Computes integrated loudness via K-weighting + dual gating, scales the signal toward targetLufs, and caps gain when necessary so the 4x oversampled true peak never exceeds truePeakMax dBTP.

Parameters:
- `buf`: Input AudioBuffer.
- `targetLufs`: Target integrated loudness in LUFS (default -14.0).
- `truePeakMax`: Maximum allowed 4x oversampled true peak in dBTP (default -1.0).

Returns: Loudness-normalized AudioBuffer, or a clone if silent.

### `snrDb`

```text
func snrDb(clean: AudioBuffer, noisy: AudioBuffer) -> float
```

Compute the Signal-to-Noise Ratio (SNR) in decibels between a clean reference and a noisy buffer.

Parameters:
- `clean`: Reference clean AudioBuffer.
- `noisy`: Degraded or reconstructed AudioBuffer.

Returns: SNR in dB (returns 240.0 when error energy is below 1e-18).

### `thdPercent`

```text
func thdPercent(buf: AudioBuffer, fundamentalHz: float, harmonics: int = 5) -> float
```

Estimate Total Harmonic Distortion (THD) as a percentage at a given fundamental frequency.

Measures harmonic powers via Goertzel DFT evaluation at k * fundamentalHz for k = 1..harmonics.

Parameters:
- `buf`: Input AudioBuffer.
- `fundamentalHz`: Fundamental tone frequency in Hz.
- `harmonics`: Highest harmonic order to include (default 5).

Returns: THD percentage (0.0 for a pure sine wave).

### `sinadDb`

```text
func sinadDb(buf: AudioBuffer, fundamentalHz: float, marginFrames: int = 64) -> float
```

Compute SINAD / THD+N ratio in decibels for a sine-wave test buffer at fundamentalHz.

Fits the exact amplitude and phase of the fundamental tone via least-squares sinusoidal projection over the interior (skipping edge transients) and computes 10*log10(signalPower / residualPower).

Parameters:
- `buf`: Input AudioBuffer containing a test sine wave.
- `fundamentalHz`: Fundamental tone frequency in Hz.
- `marginFrames`: Leading and trailing frames to skip (default 64).

Returns: Signal-to-noise-and-distortion ratio in dB (higher is cleaner; >95 dB for VHQ resamplers).

### `AudioBuffer.measureLoudness`

```text
func AudioBuffer.measureLoudness() -> LoudnessReport
```

Measure full ITU-R BS.1770-4 / EBU R128 loudness metrics on an AudioBuffer.

Returns: LoudnessReport with integrated, short-term, momentary, LRA, and true-peak dBTP.

### `AudioBuffer.normalizeLufs`

```text
func AudioBuffer.normalizeLufs(targetLufs: float = -14.0, truePeakMax: float = -1.0) -> AudioBuffer
```

Normalize an AudioBuffer to an integrated ITU-R BS.1770-4 LUFS target with true-peak ceiling protection.

Parameters:
- `targetLufs`: Target integrated loudness in LUFS (default -14.0).
- `truePeakMax`: Maximum allowed 4x oversampled true peak in dBTP (default -1.0).

Returns: Loudness-normalized AudioBuffer.

### `AudioBuffer.lufs`

```text
func AudioBuffer.lufs() -> float
```

Return the integrated ITU-R BS.1770-4 loudness of an AudioBuffer in LUFS.

Returns: Integrated gated loudness in LUFS.

### `AudioBuffer.truePeakDb`

```text
func AudioBuffer.truePeakDb() -> float
```

Return the 4x oversampled inter-sample true peak of an AudioBuffer in dBTP.

Returns: True peak in dBTP.

## Spectral Noise Reduction

<a id="dsp_denoise"></a>

STFT noise-profile estimation and Wiener / spectral-subtraction denoiser with temporal smoothing and COLA reconstruction. Source file: `src/dsp/denoise.up`.

### `SpectralDenoiser`

```text
class SpectralDenoiser
```

Spectral noise reducer using STFT noise-profile estimation and Wiener or spectral-subtraction gain masks.

### `SpectralDenoiser.init`

```text
func SpectralDenoiser.init(nFft: int = 1024, hopSize: int = 256, alpha: float = 1.5, floorGain: float = 0.05, smooth: float = 0.5, mode: str = "wiener")
```

Construct a SpectralDenoiser with STFT and gain-mask parameters.

Parameters:
- `nFft`: Power-of-2 STFT window length (default 1024).
- `hopSize`: Frame hop stride (default 256).
- `alpha`: Noise oversubtraction factor >= 0.0 (default 1.5).
- `floorGain`: Minimum spectral gain floor in [0.0, 1.0] preventing musical noise (default 0.05).
- `smooth`: Temporal gain smoothing factor in [0.0, 0.95] (default 0.5).
- `mode`: Denoising mode: "wiener" (default) or "subtract".

### `SpectralDenoiser.learnNoiseProfile`

```text
func SpectralDenoiser.learnNoiseProfile(noiseBuf: AudioBuffer) -> SpectralDenoiser
```

Estimate the per-bin average noise power spectrum from a noise-only AudioBuffer.

Parameters:
- `noiseBuf`: AudioBuffer containing representative background noise.

Returns: This SpectralDenoiser for fluent chaining.

### `SpectralDenoiser.processMono`

```text
func SpectralDenoiser.processMono(mono: AudioBuffer) -> AudioBuffer
```

Apply spectral denoising to a single channel AudioBuffer using the learned or auto-estimated noise profile.

Parameters:
- `mono`: Single-channel AudioBuffer.

Returns: Denoised mono AudioBuffer trimmed to mono.frames.

### `SpectralDenoiser.process`

```text
func SpectralDenoiser.process(buf: AudioBuffer) -> AudioBuffer
```

Apply spectral noise reduction across all channels of an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer (mono or multi-channel).

Returns: Denoised AudioBuffer preserving channel count, frame count, and sample rate.

### `AudioBuffer.spectralDenoise`

```text
func AudioBuffer.spectralDenoise(alpha: float = 1.5, floorGain: float = 0.05, mode: str = "wiener") -> AudioBuffer
```

Fluent receiver applying STFT Wiener or spectral-subtraction noise reduction directly on an AudioBuffer.

Parameters:
- `alpha`: Oversubtraction strength (default 1.5).
- `floorGain`: Spectral gain floor in [0.0, 1.0] (default 0.05).
- `mode`: Filter mode: "wiener" (default) or "subtract".

Returns: Denoised AudioBuffer.

## Waveform & Spectrogram SVG

<a id="dsp_viz"></a>

Vector SVG renderers for audio waveforms and log-magnitude spectrograms. Source file: `src/dsp/viz.up`.

### `renderWaveformSvg`

```text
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

### `renderSpectrogramSvg`

```text
func renderSpectrogramSvg(spec: Spectrogram, width: int, height: int, darkTheme: bool) -> str
```

Render a Spectrogram as a vector SVG heatmap suitable for light or dark documentation themes.

Parameters:
- `spec`: Spectrogram produced by stft() or melSpectrogram().
- `width`: Output SVG width in pixels.
- `height`: Output SVG height in pixels.
- `darkTheme`: True for a dark canvas (#0a0a0a), false for a light canvas (#ffffff).

Returns: Complete SVG markup string.

## Audio Metadata & MD5

<a id="codec_metadata"></a>

Pure-up RFC 1321 MD5 checksums, ID3v2.3/v2.4, VorbisComment, WAV LIST/INFO, and Broadcast Wave Format (BWF) bext codecs. Source file: `src/codec_metadata.up`.

### `AudioMetadata`

```text
class AudioMetadata
```

Structured audio tag metadata shared across ID3v2, VorbisComment (FLAC/OGG), and WAV LIST/INFO.

### `AudioMetadata.setCustom`

```text
func AudioMetadata.setCustom(key: str, val: str) -> AudioMetadata
```

Set or update a custom metadata key/value pair.

Parameters:
- `key`: Tag key name.
- `val`: Tag value string.

Returns: This AudioMetadata for fluent chaining.

### `AudioMetadata.getCustom`

```text
func AudioMetadata.getCustom(key: str) -> str
```

Read a custom metadata value by key, returning empty string if absent.

Parameters:
- `key`: Tag key name.

Returns: Stored value or empty string.

### `BwfMetadata`

```text
class BwfMetadata
```

Broadcast Wave Format (EBU Tech 3285 BWF) `bext` chunk metadata.

### `md5RotL`

```text
func md5RotL(x: int, s: int) -> int
```

Rotate a 32-bit unsigned integer left by s bits.

Parameters:
- `x`: 32-bit unsigned integer.
- `s`: Shift amount in [0, 31].

Returns: Rotated 32-bit unsigned integer.

### `md5Digest`

```text
func md5Digest(data: Bytes) -> Bytes
```

Compute the 16-byte RFC 1321 MD5 message digest of a Bytes buffer.

Used for RFC 9639 FLAC STREAMINFO raw-PCM integrity signatures and general hashing.

Parameters:
- `data`: Input Bytes buffer.

Returns: 16-byte MD5 digest as Bytes.

### `bytesToHex`

```text
func bytesToHex(digest: Bytes) -> str
```

Format a 16-byte digest Bytes buffer as a lowercase 32-character hexadecimal string.

Parameters:
- `digest`: 16-byte digest buffer.

Returns: Lowercase hexadecimal string.

### `md5Hex`

```text
func md5Hex(data: Bytes) -> str
```

Compute the lowercase 32-character hexadecimal RFC 1321 MD5 hash of a Bytes buffer.

Parameters:
- `data`: Input Bytes buffer.

Returns: 32-character lowercase hex MD5 string.

### `pushU32Le`

```text
func pushU32Le(dst: List<int>, v: int) -> nil
```

Append a 32-bit little-endian integer into a List<int> byte accumulator.

Parameters:
- `dst`: Destination byte list.
- `v`: Unsigned 32-bit integer value.

Returns: nil

### `pushVorbisStr`

```text
func pushVorbisStr(dst: List<int>, s: str) -> nil
```

Append a length-prefixed UTF-8 string (32-bit LE length + bytes) for VorbisComment encoding.

Parameters:
- `dst`: Destination byte list.
- `s`: String payload.

Returns: nil

### `vorbisCommentEncode`

```text
func vorbisCommentEncode(meta: AudioMetadata, vendor: str = "up.audio 0.1.0") -> Bytes
```

Encode an AudioMetadata record into a standard VorbisComment binary payload (used by FLAC and OGG Vorbis).

Parameters:
- `meta`: Source AudioMetadata tags.
- `vendor`: Vendor string (default "up.audio 0.1.0").

Returns: Encoded VorbisComment Bytes.

### `asciiUpper`

```text
func asciiUpper(s: str) -> str
```

Convert an ASCII string to uppercase for case-insensitive tag key comparison.

Parameters:
- `s`: Input string.

Returns: Uppercased ASCII string.

### `bytesSliceStr`

```text
func bytesSliceStr(data: Bytes, start: int, end: int) -> str
```

Decode a byte subrange [start, end) into a UTF-8 string.

Parameters:
- `data`: Source Bytes buffer.
- `start`: Inclusive start offset.
- `end`: Exclusive end offset.

Returns: Decoded string slice.

### `strSub`

```text
func strSub(s: str, start: int, end: int) -> str
```

Extract a substring [start, end) from a string.

Parameters:
- `s`: Source string.
- `start`: Inclusive start index.
- `end`: Exclusive end index.

Returns: Substring slice.

### `vorbisCommentDecode`

```text
func vorbisCommentDecode(data: Bytes) -> AudioMetadata
```

Decode a standard VorbisComment binary payload (FLAC block type 4 or OGG Vorbis packet 1 body) into AudioMetadata.

Parameters:
- `data`: Raw VorbisComment bytes starting at the vendor length field.

Returns: Parsed AudioMetadata.

### `pushId3TextFrame`

```text
func pushId3TextFrame(dst: List<int>, frameId: str, text: str) -> nil
```

Append one ID3v2.4 UTF-8 text frame (4-byte frame ID + synchsafe size + 2 flag bytes + encoding 3 + text).

Parameters:
- `dst`: Destination byte accumulator.
- `frameId`: 4-character ID3v2 frame identifier (e.g. "TIT2", "TPE1").
- `text`: UTF-8 text value.

Returns: nil

### `id3v2Encode`

```text
func id3v2Encode(meta: AudioMetadata) -> Bytes
```

Encode an AudioMetadata record into a standard ID3v2.4 tag header + frames block.

Parameters:
- `meta`: Source AudioMetadata record.

Returns: Complete ID3v2.4 Bytes block starting with "ID3".

### `id3v2SkipOffset`

```text
func id3v2SkipOffset(data: Bytes) -> int
```

Return the total byte length of a leading ID3v2 tag if present at offset 0, or 0 otherwise.

Parameters:
- `data`: Raw audio file bytes.

Returns: Total byte size of leading ID3v2 header + body, or 0 if no ID3v2 header is present.

### `trimNulSlice`

```text
func trimNulSlice(data: Bytes, start: int, end: int) -> str
```

Trim trailing NUL (0x00) bytes from a decoded metadata string slice.

Parameters:
- `data`: Source Bytes buffer.
- `start`: Inclusive start byte offset.
- `end`: Exclusive end byte offset.

Returns: Decoded string with trailing NUL padding removed.

### `id3v2Decode`

```text
func id3v2Decode(data: Bytes) -> AudioMetadata
```

Decode an ID3v2.3 or ID3v2.4 metadata tag from the beginning of a Bytes buffer.

Parameters:
- `data`: Raw ID3v2 tag bytes (or audio stream prefixed with an ID3v2 tag).

Returns: Parsed AudioMetadata record.

### `wavBextEncode`

```text
func wavBextEncode(bwf: BwfMetadata) -> Bytes
```

Encode a Broadcast Wave Format (BWF) `bext` chunk body (602 bytes, version 1).

Parameters:
- `bwf`: Source BwfMetadata record.

Returns: 602-byte `bext` chunk payload (without the 8-byte chunk header).

### `wavBextDecode`

```text
func wavBextDecode(body: Bytes) -> BwfMetadata
```

Decode a Broadcast Wave Format (BWF) `bext` chunk payload into BwfMetadata.

Parameters:
- `body`: Raw `bext` chunk body (at least 348 bytes).

Returns: Parsed BwfMetadata record.

### `wavListInfoEncode`

```text
func wavListInfoEncode(meta: AudioMetadata) -> Bytes
```

Encode an AudioMetadata record as a RIFF WAV `LIST` chunk body starting with `INFO`.

Parameters:
- `meta`: Source AudioMetadata tags.

Returns: `LIST` chunk body bytes (without the outer 8-byte `LIST` + size header).

### `wavListInfoDecode`

```text
func wavListInfoDecode(body: Bytes) -> AudioMetadata
```

Decode a RIFF WAV `LIST` chunk body (beginning with `INFO`) into an AudioMetadata record.

Parameters:
- `body`: `LIST` chunk body bytes.

Returns: Parsed AudioMetadata.

## FLAC Bitstream & CRCs

<a id="codec_bitstream"></a>

MSB-first BitWriter/BitReader, FLAC CRC-8/CRC-16 checksums, and FlacStreamInfo descriptor. Source file: `src/codec_bitstream.up`.

### `FlacStreamInfo`

```text
class FlacStreamInfo
```

Decoded metadata summary from a FLAC STREAMINFO block.

### `FlacStreamInfo.init`

```text
func FlacStreamInfo.init(sampleRate: int, channels: int, bitsPerSample: int, totalSamples: int, md5Str: str)
```

Construct a FlacStreamInfo record.

Parameters:
- `sampleRate`: Sampling rate in Hz.
- `channels`: Channel count (1..8).
- `bitsPerSample`: Sample bit depth (8, 16, or 24).
- `totalSamples`: Total inter-channel frame count.
- `md5Str`: Lowercase 32-char hexadecimal raw-PCM MD5 digest from STREAMINFO.

### `flacCrc8`

```text
func flacCrc8(data: Bytes, start: int, end: int) -> int
```

Compute FLAC CRC-8 checksum (polynomial x^8 + x^2 + x + 1, 0x07) over a byte slice.

Parameters:
- `data`: Source Bytes buffer.
- `start`: Inclusive start offset.
- `end`: Exclusive end offset.

Returns: 8-bit CRC integer in [0, 255].

### `flacCrc16`

```text
func flacCrc16(data: Bytes, start: int, end: int) -> int
```

Compute FLAC CRC-16 checksum (polynomial x^16 + x^15 + x^2 + 1, 0x8005) over a byte slice.

Parameters:
- `data`: Source Bytes buffer.
- `start`: Inclusive start offset.
- `end`: Exclusive end offset.

Returns: 16-bit CRC integer in [0, 65535].

### `BitWriter`

```text
class BitWriter
```

Bitstream writer helper for RFC 9639 FLAC frame encoding.

### `BitWriter.init`

```text
func BitWriter.init()
```

Initialize an empty BitWriter.

### `BitWriter.writeBits`

```text
func BitWriter.writeBits(val: int, nBits: int) -> nil
```

Write the lowest nBits bits of val in MSB-first order.

Parameters:
- `val`: Integer value (masked to nBits).
- `nBits`: Number of bits to write (1..32).

Returns: nil

### `BitWriter.alignByte`

```text
func BitWriter.alignByte() -> nil
```

Pad the current partial byte with zero bits to align on a byte boundary.

Returns: nil

### `BitWriter.writeUtf8Num`

```text
func BitWriter.writeUtf8Num(v: int) -> nil
```

Write a FLAC UTF-8 style variable-length frame/sample number.

Parameters:
- `v`: Non-negative integer to encode.

Returns: nil

### `BitWriter.bitLen`

```text
func BitWriter.bitLen() -> int
```

Return total bits currently written into this BitWriter.

Returns: Bit count.

### `BitWriter.toBytes`

```text
func BitWriter.toBytes() -> Bytes
```

Materialize all written bytes into a Bytes buffer.

Returns: Bytes containing the encoded bitstream.

### `BitReader`

```text
class BitReader
```

Bitstream reader helper for RFC 9639 FLAC frame decoding.

### `BitReader.init`

```text
func BitReader.init(data: Bytes, startByte: int)
```

Construct a BitReader starting at a byte offset in data.

Parameters:
- `data`: Source Bytes buffer.
- `startByte`: Starting byte offset.

### `BitReader.readBits`

```text
func BitReader.readBits(nBits: int) -> int
```

Read nBits unsigned bits in MSB-first order.

Parameters:
- `nBits`: Number of bits to read.

Returns: Unsigned integer value.

### `BitReader.readSignedBits`

```text
func BitReader.readSignedBits(nBits: int) -> int
```

Read nBits signed two's complement bits in MSB-first order.

Parameters:
- `nBits`: Bit width of the signed integer.

Returns: Signed integer value.

### `BitReader.alignByte`

```text
func BitReader.alignByte() -> nil
```

Advance to the next byte boundary if currently mid-byte.

Returns: nil

### `BitReader.readUtf8Num`

```text
func BitReader.readUtf8Num() -> int
```

Read a FLAC UTF-8 style variable-length frame/sample number.

Returns: Decoded integer value.

### `BitReader.readUnary`

```text
func BitReader.readUnary() -> int
```

Read a unary-coded quotient (count of leading zeros terminated by a 1 bit).

Returns: Non-negative quotient integer.

## FLAC RFC 9639 Lossless Codec

<a id="codec_flac"></a>

Pure-up RFC 9639 FLAC encoder/decoder with real PCM MD5 verification, 16/24-bit PCM, Mid-Side/Left-Side/Right-Side decorrelation, LPC, and VorbisComment. Source file: `src/codec_flac.up`.

### `flacPcmMd5`

```text
func flacPcmMd5(pcm: List<int>, bitsPerSample: int) -> Bytes
```

Compute the RFC 9639 STREAMINFO MD5 digest over interleaved little-endian signed integer PCM samples.

Parameters:
- `pcm`: Interleaved signed integer PCM samples (frames * channels).
- `bitsPerSample`: Bit depth per sample (8, 16, or 24).

Returns: 16-byte MD5 digest as Bytes.

### `flacComputeMd5`

```text
func flacComputeMd5(buf: AudioBuffer, bitsPerSample: int = 16) -> Bytes
```

Compute the RFC 9639 raw-PCM MD5 digest directly from an AudioBuffer and bit depth.

Parameters:
- `buf`: Input AudioBuffer.
- `bitsPerSample`: Bit depth (16 or 24, default 16).

Returns: 16-byte MD5 digest as Bytes.

### `flacWriteResiduals`

```text
func flacWriteResiduals(fw: BitWriter, residuals: List<int>, riceK: int, resMethod: int) -> nil
```

Write a single-partition Rice-coded residual block into fw.

Parameters:
- `fw`: Target BitWriter.
- `residuals`: Residual integers to encode.
- `riceK`: Rice parameter k.
- `resMethod`: Residual coding method (0 = 4-bit param, 1 = 5-bit param).

Returns: nil

### `flacEncodeSubframe`

```text
func flacEncodeSubframe(fw: BitWriter, qS: List<int>, subBits: int) -> int
```

Encode a single FLAC subframe using the minimum-bit strategy among Constant, Fixed (0..4), LPC (orders 2,4,6,8), and Verbatim.

Parameters:
- `fw`: Target BitWriter.
- `qS`: Signed integer samples for this channel/frame.
- `subBits`: Effective bit depth for this subframe (bits or bits + 1 for side channel).

Returns: Estimated bit count written for this subframe.

### `flacEncodeFrame`

```text
func flacEncodeFrame(pcm: List<int>, ch: int, pos: int, curBs: int, sr: int, bps: int, frameIdx: int) -> Bytes
```

Encode one FLAC frame into complete CRC-8 and CRC-16 protected bytes, choosing optimal stereo decorrelation.

Parameters:
- `pcm`: Interleaved quantized signed PCM samples.
- `ch`: Number of channels (1..8).
- `pos`: Starting frame index.
- `curBs`: Samples in this frame.
- `sr`: Sample rate in Hz.
- `bps`: Bits per sample (16 or 24).
- `frameIdx`: Sequential frame index.

Returns: Encoded FLAC frame bytes including trailing 16-bit CRC.

### `flacEncodeWithMeta`

```text
func flacEncodeWithMeta(buf: AudioBuffer, meta: AudioMetadata, blockSize: int = 1024, bitsPerSample: int = 16) -> Bytes
```

Encode an AudioBuffer into a compliant RFC 9639 lossless FLAC bitstream with real MD5, 16/24-bit PCM, Mid-Side decorrelation, LPC, and optional VorbisComment metadata.

Parameters:
- `buf`: Input AudioBuffer (1..8 channels).
- `meta`: Optional AudioMetadata written as a VorbisComment metadata block (pass empty metadata to omit).
- `blockSize`: Samples per FLAC frame (default 1024).
- `bitsPerSample`: Sample bit depth: 16 (default) or 24.

Returns: Complete lossless FLAC file payload as Bytes.

### `flacEncode`

```text
func flacEncode(buf: AudioBuffer, blockSize: int = 1024, bitsPerSample: int = 16) -> Bytes
```

Encode an AudioBuffer into a compliant RFC 9639 lossless FLAC bitstream (16-bit or 24-bit PCM with real MD5, Mid-Side, and LPC).

Parameters:
- `buf`: Input AudioBuffer (1..8 channels).
- `blockSize`: Samples per FLAC frame (default 1024).
- `bitsPerSample`: Sample bit depth: 16 (default) or 24.

Returns: Complete lossless FLAC file payload as Bytes.

### `flacEncode24`

```text
func flacEncode24(buf: AudioBuffer, blockSize: int = 1024) -> Bytes
```

Encode an AudioBuffer into a compliant 24-bit RFC 9639 lossless FLAC bitstream with real MD5, Mid-Side, and LPC.

Parameters:
- `buf`: Input AudioBuffer (1..8 channels).
- `blockSize`: Samples per FLAC frame (default 1024).

Returns: Complete 24-bit lossless FLAC file payload as Bytes.

### `flacInspect`

```text
func flacInspect(data: Bytes) -> FlacStreamInfo
```

Inspect a FLAC byte buffer and return its STREAMINFO parameters including the stored MD5 hex digest.

Parameters:
- `data`: Raw FLAC file bytes starting with `fLaC`.

Returns: FlacStreamInfo record.

### `flacDecodeVorbisBlock`

```text
func flacDecodeVorbisBlock(data: Bytes, start: int, length: int) -> AudioMetadata
```

Decode a VorbisComment metadata block slice from a FLAC byte buffer.

Parameters:
- `data`: Full FLAC Bytes buffer.
- `start`: Start byte offset of the VorbisComment payload.
- `length`: Byte length of the payload.

Returns: Parsed AudioMetadata.

### `flacReadMetadata`

```text
func flacReadMetadata(data: Bytes) -> AudioMetadata
```

Extract VorbisComment metadata tags from a FLAC byte buffer (block type 4).

Parameters:
- `data`: Raw FLAC file bytes.

Returns: Parsed AudioMetadata (empty if no VorbisComment block is present).

### `flacDecode`

```text
func flacDecode(data: Bytes) -> AudioBuffer
```

Decode a lossless RFC 9639 FLAC byte buffer (8/16/24-bit, Constant/Verbatim/Fixed/LPC, Mid-Side/Left-Side/Right-Side) with CRC-8, CRC-16, and MD5 verification.

Parameters:
- `data`: Raw FLAC file bytes starting with `fLaC`.

Returns: Decoded AudioBuffer.

## WAV, RF64, BWF & G.711 Codecs

<a id="codec_wav"></a>

RIFF WAV (8/16/24-bit PCM, 32-bit IEEE float), EBU RF64 (4GB+ ds64), BWF bext, LIST/INFO, and ITU-T G.711 mu-Law/A-Law codecs. Source file: `src/codec_wav.up`.

### `writeU16Be`

```text
func writeU16Be(b: Bytes, off: int, v: int) -> nil
```

Write an unsigned 16 bit integer in big endian byte order into a Bytes buffer.

Parameters:
- `b`: Destination Bytes buffer.
- `off`: Byte offset to write at.
- `v`: Integer value whose lower 16 bits are written.

Returns: nil

### `readU16Be`

```text
func readU16Be(b: Bytes, off: int) -> int
```

Read an unsigned 16 bit big endian integer from a Bytes buffer.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset to read from.

Returns: Unsigned integer in [0, 65535].

### `readI16Be`

```text
func readI16Be(b: Bytes, off: int) -> int
```

Read a signed 16 bit two's complement big endian integer from a Bytes buffer.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset to read from.

Returns: Signed integer in [-32768, 32767].

### `writeI24Le`

```text
func writeI24Le(b: Bytes, off: int, v: int) -> nil
```

Write a 24 bit signed integer in little endian byte order into a Bytes buffer.

Parameters:
- `b`: Destination Bytes buffer.
- `off`: Byte offset to write at.
- `v`: Signed integer in [-8388608, 8388607].

Returns: nil

### `readI24Le`

```text
func readI24Le(b: Bytes, off: int) -> int
```

Read a 24 bit signed integer in little endian byte order from a Bytes buffer.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset to read from.

Returns: Signed integer in [-8388608, 8388607].

### `readI24Be`

```text
func readI24Be(b: Bytes, off: int) -> int
```

Read a 24 bit signed integer in big endian byte order from a Bytes buffer.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset to read from.

Returns: Signed integer in [-8388608, 8388607].

### `wavEncode8`

```text
func wavEncode8(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into RIFF WAVE 8 bit unsigned linear PCM bytes.

Parameters:
- `buf`: Input AudioBuffer with samples in [-1.0, 1.0].

Returns: Complete 8-bit WAV file payload as Bytes.

### `wavEncode16`

```text
func wavEncode16(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into RIFF WAVE 16 bit signed linear PCM bytes.

Parameters:
- `buf`: Input AudioBuffer with samples in [-1.0, 1.0].

Returns: Complete WAV file payload as Bytes.

### `wavEncode24`

```text
func wavEncode24(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into RIFF WAVE 24 bit signed linear PCM bytes.

Parameters:
- `buf`: Input AudioBuffer with samples in [-1.0, 1.0].

Returns: Complete 24-bit WAV file payload as Bytes.

### `wavEncodeF32`

```text
func wavEncodeF32(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into RIFF WAVE 32 bit IEEE floating point bytes.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete IEEE float WAV payload as Bytes.

### `writeU64Le`

```text
func writeU64Le(b: Bytes, off: int, v: int) -> nil
```

Write a 64-bit unsigned integer in little-endian byte order into Bytes b at offset off.

Parameters:
- `b`: Destination Bytes buffer.
- `off`: Starting byte offset (writes 8 bytes).
- `v`: Non-negative integer value.

Returns: nil

### `readU64Le`

```text
func readU64Le(b: Bytes, off: int) -> int
```

Read a 64-bit unsigned integer in little-endian byte order from Bytes b at offset off.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Starting byte offset (reads 8 bytes).

Returns: Decoded integer value.

### `wavDecodePayload`

```text
func wavDecodePayload(data: Bytes, body: int, csz: int, audioFmt: int, channels: int, sr: int, bits: int) -> AudioBuffer
```

Decode WAV PCM/Float/G.711 payload bytes into an AudioBuffer given validated format parameters.

Parameters:
- `data`: Full WAV Bytes buffer.
- `body`: Start byte offset of data chunk body.
- `csz`: Byte length of audio payload.
- `audioFmt`: WAV format tag (1=PCM, 3=IEEE Float, 6=A-Law, 7=mu-Law).
- `channels`: Channel count.
- `sr`: Sampling rate in Hz.
- `bits`: Bits per sample.

Returns: Decoded AudioBuffer.

### `wavDecode`

```text
func wavDecode(data: Bytes) -> AudioBuffer
```

Decode a RIFF WAV or EBU RF64 (4GB+) byte buffer (8/16/24-bit PCM, 32-bit IEEE float, G.711 mu-Law/A-Law) into an AudioBuffer.

Automatically handles RF64 `ds64` 64-bit chunk sizes as well as BWF `bext` and `LIST/INFO` metadata chunks.

Parameters:
- `data`: Raw WAV or RF64 file bytes.

Returns: Decoded AudioBuffer.

### `wavEncodeBwf`

```text
func wavEncodeBwf(buf: AudioBuffer, bwf: BwfMetadata, meta: AudioMetadata = AudioMetadata(), bitDepth: int = 16) -> Bytes
```

Encode an AudioBuffer into a Broadcast Wave Format (BWF) RIFF WAV container with `bext` and optional `LIST/INFO` chunks.

Parameters:
- `buf`: Input AudioBuffer.
- `bwf`: Broadcast Wave Format `bext` metadata.
- `meta`: Optional AudioMetadata written as a `LIST/INFO` chunk.
- `bitDepth`: Bit depth: 16 (default) or 24.

Returns: Complete BWF WAV file bytes.

### `wavDecodeListChunk`

```text
func wavDecodeListChunk(data: Bytes, body: int, csz: int) -> AudioMetadata
```

Decode a `LIST/INFO` chunk slice from a WAV/RF64 byte buffer.

Parameters:
- `data`: Full WAV/RF64 Bytes buffer.
- `body`: Chunk body start offset.
- `csz`: Chunk body byte length.

Returns: Parsed AudioMetadata.

### `wavDecodeBextChunk`

```text
func wavDecodeBextChunk(data: Bytes, body: int, csz: int) -> BwfMetadata
```

Decode a BWF `bext` chunk slice from a WAV/RF64 byte buffer.

Parameters:
- `data`: Full WAV/RF64 Bytes buffer.
- `body`: Chunk body start offset.
- `csz`: Chunk body byte length.

Returns: Parsed BwfMetadata.

### `wavReadMetadata`

```text
func wavReadMetadata(data: Bytes) -> AudioMetadata
```

Read `LIST/INFO` metadata tags from a RIFF WAV or RF64 byte buffer.

Parameters:
- `data`: Raw WAV or RF64 file bytes.

Returns: Parsed AudioMetadata (empty if no LIST/INFO chunk is present).

### `wavReadBwf`

```text
func wavReadBwf(data: Bytes) -> BwfMetadata
```

Read Broadcast Wave Format (BWF) `bext` metadata from a RIFF WAV or RF64 byte buffer.

Parameters:
- `data`: Raw WAV or RF64 file bytes.

Returns: Parsed BwfMetadata (empty if no `bext` chunk is present).

### `muLawEncode`

```text
func muLawEncode(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into raw 8-bit ITU-T G.711 mu-law companded bytes.

Parameters:
- `buf`: Input AudioBuffer with samples in [-1.0, 1.0].

Returns: Raw mu-law encoded byte stream (1 byte per sample).

### `muLawDecode`

```text
func muLawDecode(data: Bytes, sr: int = 8000, channels: int = 1, offset: int = 0, length: int = -1) -> AudioBuffer
```

Decode raw 8-bit ITU-T G.711 mu-law bytes into an AudioBuffer.

Parameters:
- `data`: Raw mu-law encoded byte stream.
- `sr`: Sample rate in Hz (default 8000).
- `channels`: Channel count (default 1).
- `offset`: Starting byte offset inside data (default 0).
- `length`: Number of bytes to decode (default -1 decodes to end).

Returns: Decoded AudioBuffer normalized to [-1.0, 1.0].

### `aLawEncode`

```text
func aLawEncode(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into raw 8-bit ITU-T G.711 A-law companded bytes.

Parameters:
- `buf`: Input AudioBuffer with samples in [-1.0, 1.0].

Returns: Raw A-law encoded byte stream (1 byte per sample).

### `aLawDecode`

```text
func aLawDecode(data: Bytes, sr: int = 8000, channels: int = 1, offset: int = 0, length: int = -1) -> AudioBuffer
```

Decode raw 8-bit ITU-T G.711 A-law bytes into an AudioBuffer.

Parameters:
- `data`: Raw A-law encoded byte stream.
- `sr`: Sample rate in Hz (default 8000).
- `channels`: Channel count (default 1).
- `offset`: Starting byte offset inside data (default 0).
- `length`: Number of bytes to decode (default -1 decodes to end).

Returns: Decoded AudioBuffer normalized to [-1.0, 1.0].

### `wavEncodeMuLaw`

```text
func wavEncodeMuLaw(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into a RIFF WAVE container using 8-bit G.711 mu-law (format 7).

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete RIFF WAV mu-law file payload as Bytes.

### `wavEncodeALaw`

```text
func wavEncodeALaw(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into a RIFF WAVE container using 8-bit G.711 A-law (format 6).

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete RIFF WAV A-law file payload as Bytes.

## OGG Container & Vorbis Codebooks

<a id="codec_ogg"></a>

RFC 3533 OggS page framing, CRC-32 verification, LSB bitreader, and Vorbis I canonical Huffman/VQ codebook parser. Source file: `src/codec_ogg.up`.

### `oggCrc32`

```text
func oggCrc32(data: Bytes, start: int, length: int) -> int
```

Compute the standard RFC 3533 Ogg page CRC-32 (polynomial 0x04C11DB7, MSB-first, init 0, no final XOR).

Parameters:
- `data`: Page bytes (bytes 22..25 are treated as zero during CRC calculation).
- `start`: Inclusive start byte offset of the page.
- `length`: Total byte length of the page.

Returns: Unsigned 32-bit CRC integer.

### `oggWrapPackets`

```text
func oggWrapPackets(packets: List<Bytes>, serial: int = 1) -> Bytes
```

Wrap a list of logical packets into valid CRC-32 protected RFC 3533 Ogg pages.

Parameters:
- `packets`: List of packet Bytes buffers.
- `serial`: Bitstream serial number (default 1).

Returns: Complete RFC 3533 Ogg container Bytes.

### `oggReadMetadata`

```text
func oggReadMetadata(data: Bytes) -> AudioMetadata
```

Read VorbisComment metadata tags from an Ogg Vorbis byte buffer (packet 1).

Parameters:
- `data`: Raw Ogg Vorbis file bytes.

Returns: Parsed AudioMetadata record.

### `vorbisIlog`

```text
func vorbisIlog(x: int) -> int
```

Return the Vorbis specification integer logarithm ilog(x) = floor(log2(x)) + 1 for x > 0, else 0.

Parameters:
- `x`: Non-negative integer.

Returns: Number of bits needed to represent x.

### `vorbisFloat32Unpack`

```text
func vorbisFloat32Unpack(raw: int) -> float
```

Unpack a 32-bit Vorbis custom floating-point value (sign, 10-bit binary exponent, 21-bit mantissa).

Parameters:
- `raw`: 32-bit unsigned packed integer.

Returns: Decoded float64 value.

### `vorbisLookup1Vals`

```text
func vorbisLookup1Vals(entries: int, dims: int) -> int
```

Compute Vorbis codebook lookup type 1 multiplicand count floor(entries^(1/dims)).

Parameters:
- `entries`: Number of codebook entries.
- `dims`: Vector dimensionality.

Returns: Integer lookup1_values count.

### `OggBitReader`

```text
class OggBitReader
```

LSB-first bit reader for Vorbis I packet decoding.

### `OggBitReader.init`

```text
func OggBitReader.init(data: Bytes, startByte: int = 0)
```

Construct an OggBitReader positioned at byte offset startByte.

Parameters:
- `data`: Packet Bytes buffer.
- `startByte`: Initial byte offset (default 0).

### `OggBitReader.readBits`

```text
func OggBitReader.readBits(nBits: int) -> int
```

Read nBits unsigned bits in LSB-first order.

Parameters:
- `nBits`: Number of bits to read (0..32).

Returns: Unsigned integer value.

### `VorbisCodebook`

```text
class VorbisCodebook
```

Decoded Vorbis I canonical Huffman + VQ codebook.

### `VorbisCodebook.init`

```text
func VorbisCodebook.init(dims: int, entries: int, lookupType: int, left: List<int>, right: List<int>, sym: List<int>, vqTable: List<float>)
```

Construct a VorbisCodebook with prebuilt Huffman tree arrays and optional VQ vectors.

Parameters:
- `dims`: Vector dimensions.
- `entries`: Total codebook entries.
- `lookupType`: VQ lookup type (0, 1, or 2).
- `left`: Huffman tree left-child indices (-1 if leaf/unused).
- `right`: Huffman tree right-child indices (-1 if leaf/unused).
- `sym`: Symbol index at leaf nodes (-1 for internal nodes).
- `vqTable`: Flattened VQ vectors of length entries * dims (empty if lookupType == 0).

### `VorbisCodebook.decodeScalar`

```text
func VorbisCodebook.decodeScalar(r: OggBitReader) -> int
```

Decode one scalar Huffman symbol index from OggBitReader r.

Parameters:
- `r`: Active OggBitReader.

Returns: Decoded symbol index in [0, entries - 1], or -1 on EOF/error.

### `vorbisTreeInsert`

```text
func vorbisTreeInsert(node: int, depth: int, symVal: int, left: List<int>, right: List<int>, sym: List<int>, full: List<bool>) -> bool
```

Recursively insert one symbol at the leftmost unused node of depth d in a Vorbis canonical Huffman tree.

Parameters:
- `node`: Current tree node index.
- `depth`: Remaining depth to descend.
- `symVal`: Symbol index to assign at leaf.
- `left`: Left-child index array.
- `right`: Right-child index array.
- `sym`: Leaf symbol array.
- `full`: Subtree-full flag array.

Returns: true if inserted successfully.

### `vorbisBuildTree`

```text
func vorbisBuildTree(lengths: List<int>, left: List<int>, right: List<int>, sym: List<int>) -> nil
```

Build a Vorbis I canonical Huffman binary tree from entry codeword lengths per Vorbis spec 3.2.1.

Parameters:
- `lengths`: Codeword bit-length per symbol (0 for unused symbols).
- `left`: Output left-child array (root at index 0).
- `right`: Output right-child array.
- `sym`: Output leaf symbol array (-1 for internal nodes).

Returns: nil

### `vorbisReadCodebook`

```text
func vorbisReadCodebook(r: OggBitReader) -> VorbisCodebook
```

Read and unpack one Vorbis I codebook (Huffman tree + optional VQ table) from OggBitReader r.

Parameters:
- `r`: Active OggBitReader positioned at the codebook sync pattern 0x564342.

Returns: Decoded VorbisCodebook.

## OGG Vorbis I Decoder

<a id="codec_vorbis"></a>

Pure-up Vorbis I audio decoder supporting Floor 1 synthesis, Residue 0/1/2, polar channel coupling, fast IMDCT, and overlap-add. Source file: `src/codec_vorbis.up`.

### `VorbisFloor1`

```text
class VorbisFloor1
```

Vorbis Floor 1 specification configuration for a single floor setup entry.

### `VorbisResidue`

```text
class VorbisResidue
```

Vorbis Residue (types 0, 1, and 2) configuration.

### `VorbisResidue.init`

```text
func VorbisResidue.init(resType: int, begin: int, end: int, partSize: int, classifications: int, classBook: int, cascade: List<int>, books: List<int>)
```

Construct a VorbisResidue configuration.

Parameters:
- `resType`: Residue format (0, 1, or 2).
- `begin`: Start vector offset.
- `end`: End vector offset.
- `partSize`: Partition size in samples.
- `classifications`: Number of classification categories.
- `classBook`: Classification codebook index.
- `cascade`: Per-class 8-bit pass bitmasks.
- `books`: Flattened classifications * 8 stage codebook indices (-1 if unused).

### `VorbisMapping`

```text
class VorbisMapping
```

Vorbis channel mapping configuration (coupling steps and submap floor/residue links).

### `VorbisMapping.init`

```text
func VorbisMapping.init(submaps: int, couplingMag: List<int>, couplingAng: List<int>, mux: List<int>, subFloor: List<int>, subResidue: List<int>)
```

Construct a VorbisMapping configuration.

Parameters:
- `submaps`: Number of submaps.
- `couplingMag`: Polar coupling magnitude channel indices.
- `couplingAng`: Polar coupling angle channel indices.
- `mux`: Per-channel submap index.
- `subFloor`: Per-submap floor index.
- `subResidue`: Per-submap residue index.

### `VorbisMode`

```text
class VorbisMode
```

Vorbis frame mode descriptor selecting block size (short vs long) and channel mapping.

### `VorbisMode.init`

```text
func VorbisMode.init(blockFlag: int, mapping: int)
```

Construct a VorbisMode entry.

Parameters:
- `blockFlag`: 0 for short blocksize_0, 1 for long blocksize_1.
- `mapping`: Channel mapping index.

### `VorbisStream`

```text
class VorbisStream
```

Complete parsed Vorbis I stream state holding headers, codebooks, floors, residues, mappings, and modes.

### `vorbisReadFloor1`

```text
func vorbisReadFloor1(r: OggBitReader) -> VorbisFloor1
```

Parse a Vorbis Floor 1 configuration from OggBitReader r.

Parameters:
- `r`: Active OggBitReader positioned after floorType == 1.

Returns: Parsed VorbisFloor1.

### `vorbisParseSetup`

```text
func vorbisParseSetup(pkt: Bytes, channels: int, sampleRate: int, bs0: int, bs1: int) -> VorbisStream
```

Parse Vorbis setup packet (packet 2) into a complete VorbisStream ready for audio decoding.

Parameters:
- `pkt`: Setup packet Bytes starting with [0x05, "vorbis"].
- `channels`: Channel count from identification packet.
- `sampleRate`: Sample rate from identification packet.
- `bs0`: Short block size.
- `bs1`: Long block size.

Returns: Parsed VorbisStream.

### `vorbisRenderPoint`

```text
func vorbisRenderPoint(x0: int, y0: int, x1: int, y1: int, x: int) -> int
```

Linearly interpolate a Vorbis Floor 1 control point Y value between neighbors (x0, y0) and (x1, y1).

Parameters:
- `x0`: Left neighbor X.
- `y0`: Left neighbor Y.
- `x1`: Right neighbor X.
- `y1`: Right neighbor Y.
- `x`: Target X coordinate.

Returns: Predicted integer Y coordinate.

### `vorbisDecodeFloor1`

```text
func vorbisDecodeFloor1(fl: VorbisFloor1, books: List<VorbisCodebook>, r: OggBitReader, n2: int, outCurve: List<float>) -> bool
```

Decode and synthesize a Vorbis Floor 1 linear-amplitude envelope curve of length n2.

Parameters:
- `fl`: Floor 1 configuration.
- `books`: Stream codebooks.
- `r`: Active OggBitReader.
- `n2`: Half block size (spectrum length).
- `outCurve`: Output linear amplitude floor curve of length n2.

Returns: true if this channel is non-zero, false if floor is silent.

### `vorbisApplyWindow`

```text
func vorbisApplyWindow(block: List<float>, n: int, leftN: int, rightN: int) -> nil
```

Apply the Vorbis I sine-squared slope window in-place to an N-sample IMDCT block.

Parameters:
- `block`: Time-domain block of length n (mutated in-place).
- `n`: Current block size.
- `leftN`: Left overlap window size (bs0 or n).
- `rightN`: Right overlap window size (bs0 or n).

Returns: nil

### `vorbisDecodePacket`

```text
func vorbisDecodePacket(st: VorbisStream, pkt: Bytes, outBlocks: List<List<float>>) -> int
```

Decode one Vorbis I audio packet into per-channel windowed time-domain blocks.

Parameters:
- `st`: Parsed VorbisStream.
- `pkt`: Raw audio packet Bytes.
- `outBlocks`: Output list populated with channels windowed time blocks.

Returns: Block size N of this decoded packet (0 if packet is non-audio or invalid).

### `oggVorbisDecode`

```text
func oggVorbisDecode(data: Bytes) -> AudioBuffer
```

Decode an Ogg Vorbis I (.ogg) byte buffer into a multi-channel AudioBuffer.

Supports RFC 3533 Ogg page CRC-32 verification, Floor 1 synthesis, Residue 0/1/2, stereo/multi-channel polar coupling, short/long MDCT window switching, and overlap-add.

Parameters:
- `data`: Raw Ogg Vorbis file bytes starting with `OggS`.

Returns: Decoded AudioBuffer.

## AIFF, AU, .upaud & Streaming I/O

<a id="codec_aiff_au"></a>

Apple AIFF, Sun/NeXT AU, .upaud lossless codecs, unified decodeAudio/loadAudio/saveAudio, and streaming AudioReader/AudioWriter. Source file: `src/codec_aiff_au.up`.

### `writeIeee80Sr`

```text
func writeIeee80Sr(b: Bytes, off: int, sr: int) -> nil
```

Write a positive sample rate into an AIFF 80 bit IEEE 754 extended float field.

Parameters:
- `b`: Destination Bytes buffer.
- `off`: Byte offset (writes 10 bytes).
- `sr`: Positive sample rate in Hz.

Returns: nil

### `readIeee80Sr`

```text
func readIeee80Sr(b: Bytes, off: int) -> int
```

Read an integer sample rate from an AIFF 80 bit IEEE 754 extended float field.

Parameters:
- `b`: Source Bytes buffer.
- `off`: Byte offset (reads 10 bytes).

Returns: Decoded sample rate in Hz.

### `aiffEncode16`

```text
func aiffEncode16(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into standard AIFF (FORM/AIFF) 16 bit big endian PCM bytes.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete AIFF file payload as Bytes.

### `aiffDecode`

```text
func aiffDecode(data: Bytes) -> AudioBuffer
```

Decode an AIFF (FORM/AIFF) 16 bit or 24 bit big endian PCM byte buffer into an AudioBuffer.

Parameters:
- `data`: Raw AIFF file bytes.

Returns: Decoded AudioBuffer.

### `auEncode16`

```text
func auEncode16(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into Sun/NeXT AU big endian 16 bit linear PCM bytes.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Complete AU file payload as Bytes.

### `auDecode`

```text
func auDecode(data: Bytes) -> AudioBuffer
```

Decode a Sun/NeXT AU 16 bit linear PCM byte buffer into an AudioBuffer.

Parameters:
- `data`: Raw AU file bytes.

Returns: Decoded AudioBuffer.

### `upaudEncode`

```text
func upaudEncode(buf: AudioBuffer) -> Bytes
```

Encode an AudioBuffer into the lossless delta plus zlib compressed .upaud format.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Compressed .upaud payload as Bytes.

### `upaudDecode`

```text
func upaudDecode(data: Bytes) -> AudioBuffer
```

Decode a lossless compressed .upaud byte buffer back into an AudioBuffer.

Parameters:
- `data`: Raw .upaud file bytes.

Returns: Decoded AudioBuffer.

### `decodeAudio`

```text
func decodeAudio(data: Bytes) -> AudioBuffer
```

Automatically detect the container format (RIFF WAV, RF64 WAV, FLAC, AIFF, Sun AU, .upaud, or Ogg Vorbis) and decode into an AudioBuffer.

Leading ID3v2 tags are automatically skipped before format detection.

Parameters:
- `data`: Raw audio file bytes.

Returns: Decoded AudioBuffer.

### `loadOgg`

```text
func loadOgg(path: str) -> AudioBuffer
```

Load and decode an Ogg Vorbis (.ogg) file from disk into an AudioBuffer.

Parameters:
- `path`: Source .ogg file path.

Returns: Decoded AudioBuffer.

### `loadAudio`

```text
func loadAudio(path: str) -> AudioBuffer
```

Read an audio file from disk and automatically decode its container format into an AudioBuffer.

Parameters:
- `path`: Source filesystem path.

Returns: Decoded AudioBuffer.

### `saveAudio`

```text
func saveAudio(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk inferring the container format from the file extension.

Supports .wav (16-bit PCM), .aif/.aiff, .flac, .au, and .upaud.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to encode and save.

Returns: Number of bytes written.

### `AudioReader`

```text
class AudioReader
```

Streaming chunked WAV audio reader that yields fixed-size AudioBuffer blocks on demand.

### `AudioReader.init`

```text
func AudioReader.init(path: str)
```

Open a WAV file path for chunked streaming reads.

Parameters:
- `path`: Source WAV file path (8/16/24-bit PCM or 32-bit IEEE float).

### `AudioReader.eof`

```text
func AudioReader.eof() -> bool
```

Return true when all frames have been read.

Returns: True at end of stream.

### `AudioReader.readChunk`

```text
func AudioReader.readChunk(maxFrames: int = 512) -> AudioBuffer
```

Read up to maxFrames frames from the stream into a new AudioBuffer chunk.

Parameters:
- `maxFrames`: Maximum number of frames to read in this block.

Returns: AudioBuffer containing the next chunk (0 frames at EOF).

### `AudioWriter`

```text
class AudioWriter
```

Streaming chunked WAV audio writer that encodes incoming blocks sequentially to disk.

### `AudioWriter.init`

```text
func AudioWriter.init(path: str, sampleRate: int = 48000, channels: int = 2)
```

Create a streaming WAV writer for the given destination path and PCM geometry.

Parameters:
- `path`: Destination WAV file path.
- `sampleRate`: Sampling rate in Hz (default 48000).
- `channels`: Channel count (default 2).

### `AudioWriter.writeChunk`

```text
func AudioWriter.writeChunk(chunk: AudioBuffer) -> int
```

Encode and enqueue an AudioBuffer chunk as 16-bit PCM bytes.

Parameters:
- `chunk`: AudioBuffer block to append.

Returns: Number of frames written in this chunk.

### `AudioWriter.close`

```text
func AudioWriter.close() -> int
```

Finalize the RIFF/WAVE header with exact chunk sizes and flush the file to disk.

Returns: Total file size written in bytes.

### `saveWav`

```text
func saveWav(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 16 bit PCM WAV file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `saveWav24`

```text
func saveWav24(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 24 bit PCM WAV file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `saveWavFloat`

```text
func saveWavFloat(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 32 bit IEEE float WAV file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadWav`

```text
func loadWav(path: str) -> AudioBuffer
```

Read and decode a WAV file from disk into an AudioBuffer.

Parameters:
- `path`: Source WAV file path.

Returns: Decoded AudioBuffer.

### `saveAiff`

```text
func saveAiff(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 16 bit big endian AIFF file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadAiff`

```text
func loadAiff(path: str) -> AudioBuffer
```

Read and decode an AIFF file from disk into an AudioBuffer.

Parameters:
- `path`: Source AIFF file path.

Returns: Decoded AudioBuffer.

### `saveFlac`

```text
func saveFlac(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a lossless RFC 9639 FLAC file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadFlac`

```text
func loadFlac(path: str) -> AudioBuffer
```

Read and decode a lossless FLAC file from disk into an AudioBuffer.

Parameters:
- `path`: Source FLAC file path.

Returns: Decoded AudioBuffer.

### `saveAu`

```text
func saveAu(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk as a 16 bit PCM Sun/NeXT AU file.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadAu`

```text
func loadAu(path: str) -> AudioBuffer
```

Read and decode a Sun/NeXT AU file from disk into an AudioBuffer.

Parameters:
- `path`: Source AU file path.

Returns: Decoded AudioBuffer.

### `saveUpaud`

```text
func saveUpaud(path: str, buf: AudioBuffer) -> int
```

Encode and write an AudioBuffer to disk in the lossless .upaud format.

Parameters:
- `path`: Destination filesystem path.
- `buf`: AudioBuffer to save.

Returns: Number of bytes written.

### `loadUpaud`

```text
func loadUpaud(path: str) -> AudioBuffer
```

Read and decode a lossless .upaud file from disk into an AudioBuffer.

Parameters:
- `path`: Source .upaud file path.

Returns: Decoded AudioBuffer.

### `AudioBuffer.save`

```text
func AudioBuffer.save(path: str) -> int
```

Save this AudioBuffer to disk inferring the container format from the file extension.

Parameters:
- `path`: Destination path (.wav, .aif, .aiff, .flac, .au, or .upaud).

Returns: Number of bytes written.

### `AudioBuffer.encodeWav`

```text
func AudioBuffer.encodeWav(bitDepth: int = 16) -> Bytes
```

Encode this AudioBuffer into WAV bytes at the requested bit depth (8, 16, 24, or 32 float).

Parameters:
- `bitDepth`: Target bit depth: 8, 16 (default), 24, or 32 (IEEE float).

Returns: Encoded WAV Bytes payload.

### `AudioBuffer.encodeFlac`

```text
func AudioBuffer.encodeFlac(blockSize: int = 1024) -> Bytes
```

Encode this AudioBuffer into RFC 9639 lossless FLAC bytes.

Parameters:
- `blockSize`: FLAC frame block size (default 1024).

Returns: Encoded FLAC Bytes payload.

## Oscillators, Envelopes & Music Theory

<a id="synth"></a>

PolyBLEP oscillators, FM/wavetable/polyphonic chord synthesis, white/pink noise, Karplus-Strong, ADSR, LFO, and scale/chord/tempo helpers. Source file: `src/synth.up`.

### `midiToFreq`

```text
func midiToFreq(note: float) -> float
```

Convert a MIDI note number to frequency in Hz using A4 = 440 Hz equal temperament.

Parameters:
- `note`: MIDI note number (69.0 corresponds to A4 at 440.0 Hz).

Returns: Frequency in Hz.

### `freqToMidi`

```text
func freqToMidi(hz: float) -> float
```

Convert a frequency in Hz to a continuous MIDI note number.

Parameters:
- `hz`: Frequency in Hz (must be positive).

Returns: MIDI note number (440.0 Hz maps to 69.0).

### `polyBlep`

```text
func polyBlep(t: float, dt: float) -> float
```

Compute the polynomial band-limited step (PolyBLEP) residual for discontinuity antialiasing.

Parameters:
- `t`: Normalized oscillator phase in [0.0, 1.0).
- `dt`: Phase increment per sample (frequency / sampleRate).

Returns: Correction term to subtract from or add to naive waveform transitions.

### `oscSine`

```text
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

```text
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

```text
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

```text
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

```text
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
import { oscFm } from up.audio
func main() {
    ep = oscFm(261.63, 2.0, 3.5, 0.25, 44100, 0.7)
    print(ep.frames, formatFloat(ep.peak(), 3))
}
```

### `noiseWhite`

```text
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

```text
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

```text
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

```text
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
import { synthChordFm } from up.audio
func main() {
    chord = synthChordFm([60.0, 64.0, 67.0, 71.0], 0.25, 44100, 2.0, 2.5)
    print(chord.frames, formatFloat(chord.peak(), 3))
}
```

### `bpmToMs`

```text
func bpmToMs(bpm: float, beats: float = 1.0) -> float
```

Convert a tempo in BPM and beat count into milliseconds for tempo-synced delays and LFOs.

Parameters:
- `bpm`: Tempo in beats per minute (> 0).
- `beats`: Number of quarter-note beats (default 1.0; e.g. 0.5 for eighth note, 0.75 for dotted eighth).

Returns: Duration in milliseconds.

### `noteDurationSec`

```text
func noteDurationSec(bpm: float, division: float = 4.0) -> float
```

Convert a tempo in BPM and musical note division into seconds (division = 4 for quarter, 8 for eighth, 16 for sixteenth).

Parameters:
- `bpm`: Tempo in beats per minute (> 0).
- `division`: Note division denominator (default 4.0 for quarter note).

Returns: Duration in seconds.

### `noisePink`

```text
func noisePink(duration: float, sr: int, amp: float, seed: int) -> AudioBuffer
```

Generate deterministic Paul Kellet pink noise (-3 dB/octave spectrum).

Parameters:
- `duration`: Duration in seconds.
- `sr`: Sampling rate in Hz.
- `amp`: Approximate peak output amplitude.
- `seed`: Integer seed (must not be 0) for reproducible output.

Returns: Mono AudioBuffer containing pink noise.

### `AdsrEnvelope`

```text
class AdsrEnvelope
```

Reusable Attack, Decay, Sustain, Release (ADSR) amplitude envelope generator.

### `AdsrEnvelope.init`

```text
func AdsrEnvelope.init(attack: float, decay: float, sustain: float, release: float)
```

Construct an AdsrEnvelope with timing in seconds and sustain level in [0.0, 1.0].

Parameters:
- `attack`: Attack duration in seconds.
- `decay`: Decay duration in seconds.
- `sustain`: Sustain amplitude level in [0.0, 1.0].
- `release`: Release duration in seconds.

### `AdsrEnvelope.sampleAt`

```text
func AdsrEnvelope.sampleAt(t: float, noteDur: float) -> float
```

Evaluate the envelope amplitude at time t within a note of length noteDur.

Parameters:
- `t`: Elapsed time in seconds.
- `noteDur`: Total note duration in seconds.

Returns: Envelope multiplier in [0.0, 1.0].

### `AdsrEnvelope.apply`

```text
func AdsrEnvelope.apply(buf: AudioBuffer) -> AudioBuffer
```

Apply this ADSR envelope to every channel of an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Enveloped AudioBuffer.

### `applyLfoTremolo`

```text
func applyLfoTremolo(buf: AudioBuffer, rateHz: float, depth: float) -> AudioBuffer
```

Apply sinusoidal LFO amplitude modulation (tremolo) to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: LFO modulation frequency in Hz.
- `depth`: Modulation depth clamped to [0.0, 1.0].

Returns: Amplitude modulated AudioBuffer.

### `applyLfoVibrato`

```text
func applyLfoVibrato(buf: AudioBuffer, rateHz: float, depthMs: float) -> AudioBuffer
```

Apply sinusoidal LFO pitch modulation (vibrato) using a fractional delay line.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: Vibrato modulation rate in Hz (typically 4.0 to 7.0).
- `depthMs`: Peak delay sweep depth in milliseconds (typically 1.0 to 4.0).

Returns: Pitch modulated AudioBuffer.

### `oscWavetable`

```text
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

```text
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

## Object-Oriented Synthesizers

<a id="synth_instruments"></a>

AhdsrEnvelope, Lfo, WavetableSynth, FmSynth, AdditiveSynth, GranularSynth, and KarplusStrong instrument classes. Source file: `src/synth_instruments.up`.

### `AhdsrEnvelope`

```text
class AhdsrEnvelope
```

Five-stage Attack-Hold-Decay-Sustain-Release (AHDSR) amplitude envelope generator.

### `AhdsrEnvelope.init`

```text
func AhdsrEnvelope.init(attack: float = 0.01, hold: float = 0.02, decay: float = 0.1, sustain: float = 0.7, release: float = 0.15)
```

Construct an AhdsrEnvelope with stage timings in seconds and sustain level in [0.0, 1.0].

Parameters:
- `attack`: Attack rise duration in seconds (default 0.01).
- `hold`: Full-peak hold duration in seconds (default 0.02).
- `decay`: Decay duration in seconds (default 0.1).
- `sustain`: Sustain level in [0.0, 1.0] (default 0.7).
- `release`: Release fade duration in seconds (default 0.15).

### `AhdsrEnvelope.apply`

```text
func AhdsrEnvelope.apply(buf: AudioBuffer) -> AudioBuffer
```

Apply this AHDSR envelope in place to a cloned copy of an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Envelope-shaped AudioBuffer.

### `Lfo`

```text
class Lfo
```

Low-Frequency Oscillator (LFO) modulation source supporting sine, triangle, saw, and square shapes.

### `Lfo.init`

```text
func Lfo.init(rateHz: float = 2.0, waveform: str = "sine", phaseOffset: float = 0.0)
```

Construct an Lfo.

Parameters:
- `rateHz`: Modulation rate in Hz (default 2.0).
- `waveform`: Waveform shape: "sine", "triangle", "saw", or "square" (default "sine").
- `phaseOffset`: Initial phase in [0.0, 1.0) (default 0.0).

### `Lfo.valueAt`

```text
func Lfo.valueAt(tSec: float) -> float
```

Evaluate the LFO value in [-1.0, 1.0] at time tSec seconds.

Parameters:
- `tSec`: Time position in seconds.

Returns: Bipolar modulation value in [-1.0, 1.0].

### `WavetableSynth`

```text
class WavetableSynth
```

Class-based wavetable synthesizer supporting custom single-cycle tables and AHDSR shaping.

### `WavetableSynth.init`

```text
func WavetableSynth.init(table: List<float>, sampleRate: int = 48000)
```

Construct a WavetableSynth with a wavetable cycle, sample rate, and optional AHDSR envelope.

Parameters:
- `table`: Single-cycle wavetable samples (length >= 2).
- `sampleRate`: Sampling rate in Hz (default 48000).

### `WavetableSynth.render`

```text
func WavetableSynth.render(freqHz: float, durationSec: float, amp: float = 0.7) -> AudioBuffer
```

Render a note at frequency freqHz for durationSec seconds.

Parameters:
- `freqHz`: Fundamental frequency in Hz.
- `durationSec`: Note duration in seconds.
- `amp`: Peak amplitude (default 0.7).

Returns: Rendered mono AudioBuffer.

### `FmSynth`

```text
class FmSynth
```

Class-based 2-operator FM synthesizer with configurable modulator ratio, index, and AHDSR envelope.

### `FmSynth.init`

```text
func FmSynth.init(modRatio: float = 2.0, modIndex: float = 3.0, sampleRate: int = 48000)
```

Construct an FmSynth.

Parameters:
- `modRatio`: Modulator-to-carrier frequency ratio (default 2.0).
- `modIndex`: Modulation index controlling harmonic brightness (default 3.0).
- `sampleRate`: Sampling rate in Hz (default 48000).

### `FmSynth.render`

```text
func FmSynth.render(carrierHz: float, durationSec: float, amp: float = 0.7) -> AudioBuffer
```

Render an FM tone at carrierHz for durationSec seconds.

Parameters:
- `carrierHz`: Carrier frequency in Hz.
- `durationSec`: Note duration in seconds.
- `amp`: Peak amplitude (default 0.7).

Returns: Rendered mono AudioBuffer.

### `AdditiveSynth`

```text
class AdditiveSynth
```

Harmonic additive synthesizer summing weighted sinusoidal partials below Nyquist.

### `AdditiveSynth.init`

```text
func AdditiveSynth.init(partials: List<float>, sampleRate: int = 48000)
```

Construct an AdditiveSynth from a list of harmonic partial amplitudes [h1, h2, h3, ...].

Parameters:
- `partials`: Harmonic amplitudes starting at fundamental (index 0 = 1st harmonic).
- `sampleRate`: Sampling rate in Hz (default 48000).

### `AdditiveSynth.render`

```text
func AdditiveSynth.render(freqHz: float, durationSec: float, amp: float = 0.7) -> AudioBuffer
```

Synthesize an additive tone at freqHz for durationSec seconds.

Parameters:
- `freqHz`: Fundamental frequency in Hz.
- `durationSec`: Duration in seconds.
- `amp`: Overall amplitude scaling (default 0.7).

Returns: Rendered mono AudioBuffer.

### `GranularSynth`

```text
class GranularSynth
```

Overlap-add granular synthesizer extracting Hann-windowed micro-grains from a source AudioBuffer.

### `GranularSynth.init`

```text
func GranularSynth.init(source: AudioBuffer, grainMs: float = 40.0, densityHz: float = 35.0, pitchRatio: float = 1.0)
```

Construct a GranularSynth bound to a source AudioBuffer.

Parameters:
- `source`: Source sample AudioBuffer.
- `grainMs`: Grain duration in milliseconds (default 40.0).
- `densityHz`: Number of grains spawned per second (default 35.0).
- `pitchRatio`: Grain playback speed multiplier (default 1.0).

### `GranularSynth.render`

```text
func GranularSynth.render(durationSec: float, scatter: float = 0.1, seed: int = 42) -> AudioBuffer
```

Render a granular cloud of durationSec seconds scanning smoothly across the source buffer.

Parameters:
- `durationSec`: Output duration in seconds.
- `scatter`: Normalized random position scatter in [0.0, 1.0] (default 0.1).
- `seed`: Deterministic PRNG seed (default 42).

Returns: Granular synthesized mono AudioBuffer.

### `KarplusStrong`

```text
class KarplusStrong
```

Physical-modeling Karplus-Strong plucked string synthesizer class.

### `KarplusStrong.init`

```text
func KarplusStrong.init(sampleRate: int = 48000, decay: float = 0.996, seed: int = 1337)
```

Construct a KarplusStrong plucked-string instrument.

Parameters:
- `sampleRate`: Sampling rate in Hz (default 48000).
- `decay`: Loop lowpass damping factor in [0.9, 0.9999] (default 0.996).
- `seed`: Deterministic excitation burst seed (default 1337).

### `KarplusStrong.pluck`

```text
func KarplusStrong.pluck(freqHz: float, durationSec: float) -> AudioBuffer
```

Pluck the string at freqHz for durationSec seconds.

Parameters:
- `freqHz`: Fundamental pitch in Hz.
- `durationSec`: Pluck decay duration in seconds.

Returns: Rendered mono AudioBuffer.

## Biquad, Moog & FIR Filters

<a id="filter"></a>

RBJ Biquad IIR sections with magnitude/phase response, 4-pole Moog ladder, 3-band EQ, FIR filtering, DC block, and pre/de-emphasis. Source file: `src/filter.up`.

### `BiquadFilter`

```text
class BiquadFilter
```

Transposed Direct Form II second order IIR (Biquad) audio filter.

Coefficients are normalized by a0 upon construction so process() executes 5 multiplications and 4 additions per sample with minimal numerical drift.

### `BiquadFilter.init`

```text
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

### `BiquadFilter.magnitudeAt`

```text
func BiquadFilter.magnitudeAt(w: float) -> float
```

Evaluate the linear magnitude response |H(e^jw)| of this biquad at digital radian frequency w.

Parameters:
- `w`: Digital radian frequency in [0, pi] (2*pi*freqHz/sampleRate).

Returns: Linear magnitude gain |H(e^jw)|.

### `BiquadFilter.phaseAt`

```text
func BiquadFilter.phaseAt(w: float) -> float
```

Evaluate the phase response arg(H(e^jw)) of this biquad in radians at digital radian frequency w.

Parameters:
- `w`: Digital radian frequency in [0, pi].

Returns: Phase angle in radians in [-pi, pi].

### `BiquadFilter.magnitudeDbAt`

```text
func BiquadFilter.magnitudeDbAt(freqHz: float, sampleRate: int) -> float
```

Evaluate the magnitude response of this biquad in decibels at freqHz for a given sampleRate.

Parameters:
- `freqHz`: Frequency in Hz.
- `sampleRate`: Sampling rate in Hz.

Returns: Magnitude response in dB.

### `BiquadFilter.processMono`

```text
func BiquadFilter.processMono(inS: List<float>, frames: int, outS: List<float>) -> nil
```

Process a mono sample list using 4-step exact state-space lookahead IIR when coefficients are well-conditioned.

Parameters:
- `inS`: Input mono samples.
- `frames`: Frame count.
- `outS`: Pre-allocated output sample list.

Returns: nil

### `BiquadFilter.processMulti`

```text
func BiquadFilter.processMulti(inS: List<float>, frames: int, ch: int, outS: List<float>) -> nil
```

Process a multi-channel interleaved sample list with independent per-channel DF-II transposed state.

Parameters:
- `inS`: Input interleaved samples.
- `frames`: Frame count.
- `ch`: Channel count (>= 2).
- `outS`: Pre-allocated output sample list.

Returns: nil

### `BiquadFilter.process`

```text
func BiquadFilter.process(buf: AudioBuffer) -> AudioBuffer
```

Filter every channel of an AudioBuffer independently using this biquad section.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Newly allocated filtered AudioBuffer.

```up
import { biquadLowpass, oscSaw } from up.audio
func main() {
    buf = oscSaw(220.0, 0.25, 44100, 0.7)
    lp = biquadLowpass(1200.0, 0.707, 44100)
    filtered = lp.process(buf)
    print(filtered.frames, formatFloat(filtered.rmsDb(), 2))
}
```

### `biquadLowpass`

```text
func biquadLowpass(cutoffHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ second order lowpass biquad filter.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor controlling resonance (0.707 for maximally flat Butterworth).
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadHighpass`

```text
func biquadHighpass(cutoffHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ second order highpass biquad filter.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor controlling resonance.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadBandpass`

```text
func biquadBandpass(centerHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ constant skirt gain bandpass biquad filter.

Parameters:
- `centerHz`: Center frequency in Hz.
- `q`: Quality factor controlling passband narrowness.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadNotch`

```text
func biquadNotch(centerHz: float, q: float, sr: int) -> BiquadFilter
```

Design an RBJ band reject (notch) biquad filter.

Parameters:
- `centerHz`: Center rejection frequency in Hz.
- `q`: Quality factor controlling notch width.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadPeaking`

```text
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

```text
func biquadLowShelf(cutoffHz: float, gainDb: float, sr: int) -> BiquadFilter
```

Design an RBJ low shelf biquad equalizer filter.

Parameters:
- `cutoffHz`: Shelf transition frequency in Hz.
- `gainDb`: Boost or cut in decibels.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `biquadHighShelf`

```text
func biquadHighShelf(cutoffHz: float, gainDb: float, sr: int) -> BiquadFilter
```

Design an RBJ high shelf biquad equalizer filter.

Parameters:
- `cutoffHz`: Shelf transition frequency in Hz.
- `gainDb`: Boost or cut in decibels.
- `sr`: Sampling rate in Hz.

Returns: Configured BiquadFilter instance.

### `eqThreeBand`

```text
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
import { eqThreeBand, oscSaw } from up.audio
func main() {
    buf = oscSaw(110.0, 0.25, 44100, 0.6)
    eqed = eqThreeBand(buf, 2.5, -1.5, 3.0, 200.0, 4000.0)
    print(eqed.frames, formatFloat(eqed.rmsDb(), 2))
}
```

### `moogLadderLowpass`

```text
func moogLadderLowpass(buf: AudioBuffer, cutoffHz: float, resonance: float) -> AudioBuffer
```

Apply a resonant 4 pole Moog style ladder lowpass filter to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `cutoffHz`: Filter cutoff frequency in Hz.
- `resonance`: Feedback resonance amount clamped to [0.0, 0.95].

Returns: Filtered AudioBuffer clamped to [-1.0, 1.0].

### `applyFir`

```text
func applyFir(buf: AudioBuffer, kernel: List<float>) -> AudioBuffer
```

Convolve each channel of an AudioBuffer with a symmetric centered FIR kernel.

Parameters:
- `buf`: Input AudioBuffer.
- `kernel`: FIR tap coefficients (for example from firLowpassKernel).

Returns: Filtered AudioBuffer of identical length and channel count.

### `dcBlock`

```text
func dcBlock(buf: AudioBuffer) -> AudioBuffer
```

Remove constant DC offset using a first order highpass blocking filter (r = 0.995).

Parameters:
- `buf`: Input AudioBuffer.

Returns: DC blocked AudioBuffer.

### `preEmphasis`

```text
func preEmphasis(buf: AudioBuffer, coeff: float = 0.97) -> AudioBuffer
```

Apply a first order high frequency pre-emphasis filter y[n] = x[n] - coeff * x[n - 1].

Commonly used with coeff around 0.97 before speech MFCC extraction.

Parameters:
- `buf`: Input AudioBuffer.
- `coeff`: Pre-emphasis coefficient (typically 0.95 to 0.97, default 0.97).

Returns: Pre-emphasized AudioBuffer.

### `deEmphasis`

```text
func deEmphasis(buf: AudioBuffer, coeff: float = 0.97) -> AudioBuffer
```

Invert a first order pre-emphasis filter via y[n] = x[n] + coeff * y[n - 1].

Parameters:
- `buf`: Pre-emphasized AudioBuffer.
- `coeff`: De-emphasis coefficient matching the prior preEmphasis call (default 0.97).

Returns: Restored AudioBuffer.

## SOS, SVF & Parametric EQ

<a id="filter_eq"></a>

SosSection/SosFilter cascades, Cytomic TPT SvfFilter, multi-band ParametricEq with frequency/phase curves, and fluent filter receivers. Source file: `src/filter_eq.up`.

### `SosSection`

```text
class SosSection
```

Normalized second-order section (SOS) storing biquad transfer coefficients [b0, b1, b2, 1.0, a1, a2].

### `SosSection.init`

```text
func SosSection.init(b0: float, b1: float, b2: float, a1: float, a2: float)
```

Construct a normalized SosSection.

Parameters:
- `b0`: Feedforward coefficient b0.
- `b1`: Feedforward coefficient b1.
- `b2`: Feedforward coefficient b2.
- `a1`: Feedback coefficient a1 (normalized by a0 = 1).
- `a2`: Feedback coefficient a2 (normalized by a0 = 1).

### `SosSection.toBiquad`

```text
func SosSection.toBiquad() -> BiquadFilter
```

Convert this SosSection into a stateful BiquadFilter ready for sample or buffer processing.

Returns: Initialized BiquadFilter with identical transfer coefficients.

### `SosSection.magnitudeAt`

```text
func SosSection.magnitudeAt(w: float) -> float
```

Evaluate the linear magnitude response |H(e^jw)| of this second-order section at digital radian frequency w.

Parameters:
- `w`: Digital radian frequency in [0, pi].

Returns: Linear gain magnitude |H(e^jw)|.

### `SosSection.phaseAt`

```text
func SosSection.phaseAt(w: float) -> float
```

Evaluate the phase response arg(H(e^jw)) of this second-order section in radians at digital radian frequency w.

Parameters:
- `w`: Digital radian frequency in [0, pi].

Returns: Phase angle in radians in [-pi, pi].

### `SosFilter`

```text
class SosFilter
```

Stateful cascade of second-order IIR sections (SOS) for high-order numerically stable filtering.

### `SosFilter.init`

```text
func SosFilter.init(sections: List<SosSection>)
```

Construct a SosFilter from a list of SosSection descriptors.

Parameters:
- `sections`: Ordered cascade of second-order sections.

### `SosFilter.reset`

```text
func SosFilter.reset() -> nil
```

Clear internal delay states across all cascaded sections.

Returns: nil

### `SosFilter.processSample`

```text
func SosFilter.processSample(x: float) -> float
```

Process a single sample through the full cascaded SOS chain using Direct Form II Transposed.

Parameters:
- `x`: Input sample.

Returns: Filtered output sample.

### `SosFilter.processBuffer`

```text
func SosFilter.processBuffer(buf: AudioBuffer) -> AudioBuffer
```

Process an entire AudioBuffer independently per channel through this SOS cascade.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Filtered AudioBuffer.

### `SvfFilter`

```text
class SvfFilter
```

Topology-preserving transform (Cytomic TPT) zero-delay-feedback state-variable filter.

Supports smooth real-time cutoff and resonance modulation without zipper artifacts.

### `SvfFilter.init`

```text
func SvfFilter.init(mode: str = "lowpass", cutoffHz: float = 1000.0, q: float = 0.70710678, sampleRate: int = 48000)
```

Create an SvfFilter configured for a given mode, cutoff, Q, and sample rate.

Parameters:
- `mode`: Filter mode: "lowpass", "highpass", "bandpass", "notch", "peak", or "allpass".
- `cutoffHz`: Cutoff or center frequency in Hz.
- `q`: Resonance Q factor (default 0.707).
- `sampleRate`: Sampling rate in Hz (default 48000).

### `SvfFilter.setParams`

```text
func SvfFilter.setParams(cutoffHz: float, q: float) -> nil
```

Recompute TPT SVF coefficients for a new cutoff frequency and Q factor without clearing state.

Parameters:
- `cutoffHz`: New cutoff frequency in Hz.
- `q`: New resonance Q factor.

Returns: nil

### `SvfFilter.reset`

```text
func SvfFilter.reset() -> nil
```

Reset integrator states to 0.

Returns: nil

### `SvfFilter.processSample`

```text
func SvfFilter.processSample(v0: float) -> float
```

Process a single input sample through the zero-delay-feedback SVF topology.

Parameters:
- `v0`: Input sample.

Returns: Filtered output sample for the active mode.

### `SvfFilter.processBuffer`

```text
func SvfFilter.processBuffer(buf: AudioBuffer) -> AudioBuffer
```

Process an AudioBuffer through this SVF filter independently per channel.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Filtered AudioBuffer.

### `ParametricEq`

```text
class ParametricEq
```

Multi-band parametric equalizer chaining arbitrary shelf, peaking, notch, lowpass, and highpass bands.

### `ParametricEq.init`

```text
func ParametricEq.init(sampleRate: int = 48000)
```

Create an empty ParametricEq bound to a sampling rate.

Parameters:
- `sampleRate`: Sampling rate in Hz (default 48000).

### `ParametricEq.addBand`

```text
func ParametricEq.addBand(kind: str, freqHz: float, q: float = 0.70710678, gainDb: float = 0.0) -> ParametricEq
```

Append a filter band by kind ("lowpass", "highpass", "bandpass", "notch", "peaking", "lowshelf", "highshelf").

Parameters:
- `kind`: Filter band type string.
- `freqHz`: Band frequency in Hz.
- `q`: Band Q factor (default 0.707).
- `gainDb`: Band gain in dB for peaking and shelf bands (default 0.0).

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.addPeaking`

```text
func ParametricEq.addPeaking(freqHz: float, gainDb: float, q: float = 1.0) -> ParametricEq
```

Append a peaking bell EQ band.

Parameters:
- `freqHz`: Center frequency in Hz.
- `gainDb`: Boost or cut in dB.
- `q`: Quality factor (default 1.0).

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.addLowShelf`

```text
func ParametricEq.addLowShelf(freqHz: float, gainDb: float) -> ParametricEq
```

Append a low-shelf EQ band.

Parameters:
- `freqHz`: Shelf corner frequency in Hz.
- `gainDb`: Boost or cut in dB.

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.addHighShelf`

```text
func ParametricEq.addHighShelf(freqHz: float, gainDb: float) -> ParametricEq
```

Append a high-shelf EQ band.

Parameters:
- `freqHz`: Shelf corner frequency in Hz.
- `gainDb`: Boost or cut in dB.

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.addHighpass`

```text
func ParametricEq.addHighpass(freqHz: float, q: float = 0.70710678) -> ParametricEq
```

Append a highpass cut band.

Parameters:
- `freqHz`: Cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.addLowpass`

```text
func ParametricEq.addLowpass(freqHz: float, q: float = 0.70710678) -> ParametricEq
```

Append a lowpass cut band.

Parameters:
- `freqHz`: Cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.bandCount`

```text
func ParametricEq.bandCount() -> int
```

Process an AudioBuffer through all configured parametric EQ bands in series.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Band count.

### `ParametricEq.clear`

```text
func ParametricEq.clear() -> ParametricEq
```

Remove all configured EQ bands from this ParametricEq.

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.setBand`

```text
func ParametricEq.setBand(idx: int, kind: str, freqHz: float, q: float = 0.70710678, gainDb: float = 0.0) -> ParametricEq
```

Replace an existing band at index idx with updated parameters.

Parameters:
- `idx`: Zero-based band index.
- `kind`: Filter band type string.
- `freqHz`: Center or cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).
- `gainDb`: Gain in dB (default 0.0).

Returns: This ParametricEq for fluent chaining.

### `ParametricEq.process`

```text
func ParametricEq.process(buf: AudioBuffer) -> AudioBuffer
```

Process an AudioBuffer through all configured parametric EQ bands in series.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Equalized AudioBuffer.

### `AudioBuffer.lowpass`

```text
func AudioBuffer.lowpass(cutoffHz: float, q: float = 0.70710678) -> AudioBuffer
```

Apply a second-order RBJ lowpass filter to an AudioBuffer.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).

Returns: Filtered AudioBuffer.

### `AudioBuffer.highpass`

```text
func AudioBuffer.highpass(cutoffHz: float, q: float = 0.70710678) -> AudioBuffer
```

Apply a second-order RBJ highpass filter to an AudioBuffer.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).

Returns: Filtered AudioBuffer.

### `AudioBuffer.bandpass`

```text
func AudioBuffer.bandpass(centerHz: float, q: float = 1.0) -> AudioBuffer
```

Apply a second-order RBJ bandpass filter to an AudioBuffer.

Parameters:
- `centerHz`: Center frequency in Hz.
- `q`: Quality factor (default 1.0).

Returns: Filtered AudioBuffer.

### `AudioBuffer.notch`

```text
func AudioBuffer.notch(centerHz: float, q: float = 4.0) -> AudioBuffer
```

Apply a second-order RBJ notch filter to an AudioBuffer.

Parameters:
- `centerHz`: Notch frequency in Hz.
- `q`: Quality factor (default 4.0).

Returns: Filtered AudioBuffer.

### `AudioBuffer.peaking`

```text
func AudioBuffer.peaking(centerHz: float, gainDb: float, q: float = 1.0) -> AudioBuffer
```

Apply a peaking bell EQ band to an AudioBuffer.

Parameters:
- `centerHz`: Center frequency in Hz.
- `gainDb`: Gain in dB.
- `q`: Quality factor (default 1.0).

Returns: Filtered AudioBuffer.

### `AudioBuffer.lowShelf`

```text
func AudioBuffer.lowShelf(cutoffHz: float, gainDb: float) -> AudioBuffer
```

Apply a low-shelf EQ filter to an AudioBuffer.

Parameters:
- `cutoffHz`: Shelf corner frequency in Hz.
- `gainDb`: Gain in dB.

Returns: Filtered AudioBuffer.

### `AudioBuffer.highShelf`

```text
func AudioBuffer.highShelf(cutoffHz: float, gainDb: float) -> AudioBuffer
```

Apply a high-shelf EQ filter to an AudioBuffer.

Parameters:
- `cutoffHz`: Shelf corner frequency in Hz.
- `gainDb`: Gain in dB.

Returns: Filtered AudioBuffer.

### `AudioBuffer.moogLowpass`

```text
func AudioBuffer.moogLowpass(cutoffHz: float, resonance: float = 0.5) -> AudioBuffer
```

Apply a 4 pole resonant Moog ladder lowpass filter to an AudioBuffer.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `resonance`: Resonance feedback factor in [0.0, 4.0] (default 0.5).

Returns: Filtered AudioBuffer.

### `AudioBuffer.dcBlock`

```text
func AudioBuffer.dcBlock() -> AudioBuffer
```

Remove constant DC offset from an AudioBuffer.

Returns: DC blocked AudioBuffer.

### `AudioBuffer.preEmphasis`

```text
func AudioBuffer.preEmphasis(coeff: float = 0.97) -> AudioBuffer
```

Apply first-order pre-emphasis to an AudioBuffer.

Parameters:
- `coeff`: Pre-emphasis coefficient (default 0.97).

Returns: Pre-emphasized AudioBuffer.

### `AudioBuffer.deEmphasis`

```text
func AudioBuffer.deEmphasis(coeff: float = 0.97) -> AudioBuffer
```

Apply first-order de-emphasis to an AudioBuffer.

Parameters:
- `coeff`: De-emphasis coefficient (default 0.97).

Returns: Restored AudioBuffer.

### `AudioBuffer.eqThreeBand`

```text
func AudioBuffer.eqThreeBand(lowGainDb: float, midGainDb: float, highGainDb: float, lowFreq: float = 200.0, highFreq: float = 3500.0) -> AudioBuffer
```

Apply 3 band shelving and peaking EQ to an AudioBuffer.

Parameters:
- `lowGainDb`: Low shelf gain in dB.
- `midGainDb`: Mid peaking gain in dB.
- `highGainDb`: High shelf gain in dB.
- `lowFreq`: Low shelf crossover Hz (default 200.0).
- `highFreq`: High shelf crossover Hz (default 3500.0).

Returns: Equalized AudioBuffer.

## Partitioned FFT Convolution

<a id="convolution"></a>

Direct linear convolution and stateful Uniformly Partitioned FFT Overlap-Add (PartitionedConvolver) for real-time long impulse responses. Source file: `src/convolution.up`.

### `PartitionedConvolver`

```text
class PartitionedConvolver
```

Stateful Uniformly Partitioned FFT Overlap-Add (UPOLA) convolver for real-time long impulse responses.

Precomputes all IR partition spectra once and uses a frequency-domain delay line (FDL) so each input block requires only ONE forward FFT and ONE inverse FFT regardless of IR partition count.

### `PartitionedConvolver.init`

```text
func PartitionedConvolver.init(ir: AudioBuffer, blockSize: int = 512)
```

Construct a PartitionedConvolver and precompute all FFT partitions for the impulse response ir.

Parameters:
- `ir`: Impulse response AudioBuffer (mono or multi-channel).
- `blockSize`: Partition block size in samples (rounded up to power of 2 >= 64, default 512).

### `PartitionedConvolver.reset`

```text
func PartitionedConvolver.reset() -> nil
```

Reset frequency-domain delay lines and overlap tails to silence without reallocating.

Returns: nil

### `PartitionedConvolver.processChannelBlock`

```text
func PartitionedConvolver.processChannelBlock(channel: int, inBlock: List<float>, inLen: int, outBlock: List<float>, advanceFdl: bool = true) -> nil
```

Process a single mono block of up to blockSize samples into outBlock using zero per-partition IFFTs.

Parameters:
- `channel`: Channel index in [0, irChannels - 1].
- `inBlock`: Input sample block (length <= blockSize).
- `inLen`: Active sample count in inBlock.
- `outBlock`: Destination output sample array (length >= blockSize).
- `advanceFdl`: Advance FDL cursor after this channel (pass true on the last channel of a frame block).

Returns: nil

### `PartitionedConvolver.process`

```text
func PartitionedConvolver.process(buf: AudioBuffer) -> AudioBuffer
```

Convolve a full AudioBuffer (including the complete reverb/IR tail) via partitioned overlap-add.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Full convolved AudioBuffer of length buf.frames + irFrames - 1.

### `fftConvolve`

```text
func fftConvolve(buf: AudioBuffer, ir: AudioBuffer, blockSize: int = 1024) -> AudioBuffer
```

Perform fast uniformly partitioned FFT overlap-add convolution of an AudioBuffer with an impulse response (IR).

Scales to long acoustic room impulse responses in O(N log B) time with exact linear convolution accuracy.

Parameters:
- `buf`: Input AudioBuffer.
- `ir`: Impulse response AudioBuffer (mono or matching channel count).
- `blockSize`: Partition block size in samples (power of 2, default 1024).

Returns: Convolved AudioBuffer of length buf.frames + ir.frames - 1.

### `AudioBuffer.fftConvolve`

```text
func AudioBuffer.fftConvolve(ir: AudioBuffer, blockSize: int = 1024) -> AudioBuffer
```

Convolve an AudioBuffer with an impulse response via fast partitioned FFT convolution.

Parameters:
- `ir`: Impulse response AudioBuffer.
- `blockSize`: FFT partition size (default 1024).

Returns: Convolved AudioBuffer.

## Scientific Filter Design & Hilbert

<a id="filter_design"></a>

Butterworth, Chebyshev1/2, Bessel, and Elliptic SOS design, sosfilt/sosfiltfilt, lfilter, firwin (Hann/Hamming/Blackman/Kaiser), and Hilbert analytic signal. Source file: `src/filter_design.up`.

### `sosSectionGainAt`

```text
func sosSectionGainAt(s: SosSection, w: float) -> float
```

Evaluate normalized magnitude response |H(e^jw)| of a second-order section at digital radian frequency w.

Parameters:
- `s`: Second-order section.
- `w`: Digital radian frequency in [0, pi].

Returns: Linear gain magnitude |H(e^jw)|.

### `bilinearAnalogBiquad`

```text
func bilinearAnalogBiquad(b2s: float, b1s: float, b0s: float, a2s: float, a1s: float, a0s: float) -> SosSection
```

Bilinear transform of a continuous-time biquad (b2*s^2 + b1*s + b0) / (a2*s^2 + a1*s + a0) into a normalized SosSection.

Uses K = 2.0 matching prewarped analog frequencies W = 2 * tan(pi * fc / sr).

Parameters:
- `b2s`: Analog numerator s^2 coefficient.
- `b1s`: Analog numerator s^1 coefficient.
- `b0s`: Analog numerator s^0 coefficient.
- `a2s`: Analog denominator s^2 coefficient.
- `a1s`: Analog denominator s^1 coefficient.
- `a0s`: Analog denominator s^0 coefficient.

Returns: Normalized discrete-time SosSection.

### `pushPrototypeSection`

```text
func pushPrototypeSection(pr: float, pi: float, hasZero: bool, wz: float, ftype: str, w1: float, w2: float, out: List<SosSection>) -> nil
```

Transform a normalized prototype conjugate pole pair (pr +/- j*pi) and optional imaginary zero pair (+/- j*wz) into digital SOS sections.

Parameters:
- `pr`: Prototype pole real part (< 0 for stability).
- `pi`: Prototype pole imaginary part (>= 0; 0 for real pole).
- `hasZero`: True if prototype has finite imaginary zero pair at +/- j*wz.
- `wz`: Prototype imaginary zero frequency (used when hasZero is true).
- `ftype`: Filter type: "lowpass", "highpass", "bandpass", or "bandstop".
- `w1`: Prewarped primary analog frequency 2*tan(pi*fc/sr).
- `w2`: Prewarped upper analog frequency for bandpass/bandstop.
- `out`: Destination SosSection list.

Returns: nil

### `passbandRefOmega`

```text
func passbandRefOmega(ftype: str, fc1: float, fc2: float, sr: int) -> float
```

Compute the passband reference digital frequency (in radians) for gain normalization.

Parameters:
- `ftype`: Filter type ("lowpass", "highpass", "bandpass", "bandstop").
- `fc1`: Primary cutoff frequency in Hz.
- `fc2`: Upper cutoff frequency in Hz (for bandpass/bandstop).
- `sr`: Sampling rate in Hz.

Returns: Reference digital radian frequency in [0, pi].

### `sosfilt`

```text
func sosfilt(buf: AudioBuffer, sos: List<SosSection>) -> AudioBuffer
```

Filter an AudioBuffer forward through a cascade of second-order sections (SOS).

Parameters:
- `buf`: Input AudioBuffer.
- `sos`: List of SosSection descriptors.

Returns: Filtered AudioBuffer.

### `sosfiltfilt`

```text
func sosfiltfilt(buf: AudioBuffer, sos: List<SosSection>) -> AudioBuffer
```

Apply zero-phase forward-backward SOS filtering with odd-reflected boundary padding (matching scipy.signal.sosfiltfilt).

Eliminates phase distortion while squaring the filter magnitude response.

Parameters:
- `buf`: Input AudioBuffer.
- `sos`: List of SosSection descriptors.

Returns: Zero-phase filtered AudioBuffer.

### `lfilter`

```text
func lfilter(b: List<float>, a: List<float>, buf: AudioBuffer) -> AudioBuffer
```

Filter an AudioBuffer with a general Direct Form II Transposed IIR/FIR rational transfer function B(z)/A(z).

Parameters:
- `b`: Feedforward numerator coefficients [b0, b1, ...].
- `a`: Feedback denominator coefficients [a0, a1, ...] (a0 != 0).
- `buf`: Input AudioBuffer.

Returns: Filtered AudioBuffer.

### `AnalyticSignal`

```text
class AnalyticSignal
```

Analytic signal container returned by hilbert(), holding real and quadrature (Hilbert) components.

### `AnalyticSignal.init`

```text
func AnalyticSignal.init(real: List<float>, imag: List<float>, sampleRate: int)
```

Construct an AnalyticSignal from real and imaginary sample lists.

Parameters:
- `real`: Real signal samples.
- `imag`: Quadrature (90-degree shifted) imaginary samples.
- `sampleRate`: Sampling rate in Hz.

### `hilbert`

```text
func hilbert(buf: AudioBuffer) -> AnalyticSignal
```

Compute the discrete analytic signal via FFT Hilbert transform (matching scipy.signal.hilbert).

Parameters:
- `buf`: Input AudioBuffer (mixed to mono if multi-channel).

Returns: AnalyticSignal providing envelope(), phase(), and instantaneousFrequency().

### `AudioBuffer.sosfilt`

```text
func AudioBuffer.sosfilt(sos: List<SosSection>) -> AudioBuffer
```

Apply forward SOS filtering directly to an AudioBuffer.

Parameters:
- `sos`: Cascade of SosSection descriptors.

Returns: Filtered AudioBuffer.

### `AudioBuffer.sosfiltfilt`

```text
func AudioBuffer.sosfiltfilt(sos: List<SosSection>) -> AudioBuffer
```

Apply zero-phase forward-backward SOS filtering directly to an AudioBuffer.

Parameters:
- `sos`: Cascade of SosSection descriptors.

Returns: Zero-phase filtered AudioBuffer.

### `AudioBuffer.lfilter`

```text
func AudioBuffer.lfilter(b: List<float>, a: List<float>) -> AudioBuffer
```

Apply general rational IIR/FIR filtering directly to an AudioBuffer.

Parameters:
- `b`: Feedforward numerator coefficients.
- `a`: Feedback denominator coefficients.

Returns: Filtered AudioBuffer.

### `AudioBuffer.fir`

```text
func AudioBuffer.fir(kernel: List<float>) -> AudioBuffer
```

Apply an FIR kernel directly to an AudioBuffer.

Parameters:
- `kernel`: FIR impulse response weights.

Returns: Filtered AudioBuffer.

### `AudioBuffer.hilbert`

```text
func AudioBuffer.hilbert() -> AnalyticSignal
```

Compute the Hilbert analytic signal of an AudioBuffer.

Returns: AnalyticSignal with envelope(), phase(), and instantaneousFrequency().

## MIR & Pitch Analysis

<a id="mir"></a>

Constant-Q Transform, chromaStft, spectral descriptors, onset detection, tempo and beat tracking, HPSS source separation, phase-vocoder timeStretch/pitchShift, YIN/pYIN, VAD, and splitSilence. Source file: `src/mir.up`.

### `HpssResult`

```text
class HpssResult
```

Pair of harmonic and percussive AudioBuffers returned by hpss().

### `HpssResult.init`

```text
func HpssResult.init(harmonic: AudioBuffer, percussive: AudioBuffer)
```

Construct an HpssResult from separated harmonic and percussive buffers.

Parameters:
- `harmonic`: Sustained tonal component buffer.
- `percussive`: Transient percussive component buffer.

### `BeatResult`

```text
class BeatResult
```

Estimated tempo and beat timestamps returned by beatTrack().

### `BeatResult.init`

```text
func BeatResult.init(bpm: float, beatTimesSec: List<float>, beatFrames: List<int>)
```

Construct a BeatResult.

Parameters:
- `bpm`: Estimated tempo in beats per minute.
- `beatTimesSec`: Beat onset timestamps in seconds.
- `beatFrames`: Beat onset STFT frame indices.

### `PitchTrack`

```text
class PitchTrack
```

Frame-by-frame pitch contour and voicing confidence returned by yin() and pyin().

### `PitchTrack.init`

```text
func PitchTrack.init(f0Hz: List<float>, voiced: List<bool>, voicedProb: List<float>, sampleRate: int, hopSize: int)
```

Construct a PitchTrack.

Parameters:
- `f0Hz`: Per-frame fundamental frequency in Hz (0.0 when unvoiced).
- `voiced`: Per-frame boolean voicing decision.
- `voicedProb`: Per-frame voicing probability in [0.0, 1.0].
- `sampleRate`: Audio sample rate in Hz.
- `hopSize`: Frame hop stride in samples.

### `AudioInterval`

```text
class AudioInterval
```

Sample-index interval [startFrame, endFrame) returned by splitSilence().

### `AudioInterval.init`

```text
func AudioInterval.init(startFrame: int, endFrame: int)
```

Construct an AudioInterval.

Parameters:
- `startFrame`: Inclusive start sample frame.
- `endFrame`: Exclusive end sample frame.

### `cqt`

```text
func cqt(buf: AudioBuffer, hopSize: int = 512, fMin: float = 32.70319566, nBins: int = 60, binsPerOctave: int = 12) -> Spectrogram
```

Compute the Constant-Q Transform (CQT) magnitude spectrogram with logarithmically spaced frequency bins.

Parameters:
- `buf`: Input AudioBuffer (mixed to mono if multi-channel).
- `hopSize`: Frame hop stride in samples (default 512).
- `fMin`: Lowest bin frequency in Hz (default 32.703 for C1).
- `nBins`: Total number of logarithmically spaced bins (default 60, 5 octaves).
- `binsPerOctave`: Number of bins per octave (default 12 for semitone resolution).

Returns: Spectrogram whose bins correspond to Constant-Q frequencies.

### `chromaStft`

```text
func chromaStft(buf: AudioBuffer, nFft: int = 2048, hopSize: int = 512, nChroma: int = 12) -> Spectrogram
```

Compute a normalized 12-class (or nChroma-class) pitch chromagram from an STFT magnitude spectrogram.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: FFT window length (default 2048).
- `hopSize`: Frame hop stride (default 512).
- `nChroma`: Number of pitch classes per octave (default 12).

Returns: Spectrogram with bins = nChroma normalized per frame.

### `spectralBandwidth`

```text
func spectralBandwidth(buf: AudioBuffer, nFft: int = 1024, p: float = 2.0) -> float
```

Compute p-norm spectral bandwidth in Hz around the spectral centroid.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: FFT window length (default 1024).
- `p`: Norm order (default 2.0).

Returns: Mean spectral bandwidth in Hz across frames.

### `spectralFlatness`

```text
func spectralFlatness(buf: AudioBuffer, nFft: int = 1024) -> float
```

Compute spectral flatness (Wiener entropy: ratio of geometric mean to arithmetic mean of power spectrum).

Values near 1.0 indicate noise-like spectra; values near 0.0 indicate tonal sinusoidal spectra.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: FFT window length (default 1024).

Returns: Mean spectral flatness in [0.0, 1.0].

### `tempo`

```text
func tempo(buf: AudioBuffer, nFft: int = 1024, hopSize: int = 256, minBpm: float = 60.0, maxBpm: float = 180.0) -> float
```

Estimate global musical tempo in BPM via onset-strength autocorrelation with Gaussian tempo prior.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: FFT window length (default 1024).
- `hopSize`: Hop stride in samples (default 256).
- `minBpm`: Minimum candidate tempo in BPM (default 60.0).
- `maxBpm`: Maximum candidate tempo in BPM (default 180.0).

Returns: Estimated tempo in beats per minute (BPM).

### `beatTrack`

```text
func beatTrack(buf: AudioBuffer, nFft: int = 1024, hopSize: int = 256, minBpm: float = 60.0, maxBpm: float = 180.0) -> BeatResult
```

Estimate tempo and track beat locations using Ellis dynamic programming over onset strength.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: FFT window length (default 1024).
- `hopSize`: Hop stride in samples (default 256).
- `minBpm`: Minimum tempo in BPM (default 60.0).
- `maxBpm`: Maximum tempo in BPM (default 180.0).

Returns: BeatResult containing BPM, beat times in seconds, and beat frame indices.

### `medianFloat`

```text
func medianFloat(vals: List<float>) -> float
```

Compute the median value of a small float list via insertion sort.

Parameters:
- `vals`: Input list of floats.

Returns: Median value.

### `hpss`

```text
func hpss(buf: AudioBuffer, nFft: int = 1024, hopSize: int = 256, kernelSize: int = 17, power: float = 2.0) -> HpssResult
```

Separate an AudioBuffer into harmonic (sustained) and percussive (transient) components via FitzGerald median-filter HPSS.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: STFT window length (default 1024).
- `hopSize`: STFT hop stride (default 256).
- `kernelSize`: Odd median filter length along time and frequency axes (default 17).
- `power`: Wiener soft-mask power exponent (default 2.0).

Returns: HpssResult containing harmonic and percussive AudioBuffers.

### `timeStretch`

```text
func timeStretch(buf: AudioBuffer, rate: float, nFft: int = 1024, hopSize: int = 256) -> AudioBuffer
```

Time-stretch an AudioBuffer without changing pitch using a phase vocoder.

Rate > 1.0 speeds up playback (shorter duration); rate < 1.0 slows down playback (longer duration).

Parameters:
- `buf`: Input AudioBuffer.
- `rate`: Speed multiplier (> 0.1, e.g. 1.25 faster or 0.75 slower).
- `nFft`: STFT window length (default 1024).
- `hopSize`: Analysis and synthesis hop stride (default 256).

Returns: Time-stretched mono AudioBuffer.

### `pitchShift`

```text
func pitchShift(buf: AudioBuffer, semitones: float, nFft: int = 1024, hopSize: int = 256) -> AudioBuffer
```

Pitch-shift an AudioBuffer by semitones while preserving original duration using phase vocoder + resampling.

Parameters:
- `buf`: Input AudioBuffer.
- `semitones`: Pitch shift in semitones (positive shifts up, negative shifts down).
- `nFft`: STFT window length (default 1024).
- `hopSize`: Hop stride in samples (default 256).

Returns: Pitch-shifted mono AudioBuffer matching buf.frames.

### `yin`

```text
func yin(buf: AudioBuffer, frameLen: int = 2048, hopSize: int = 512, minHz: float = 60.0, maxHz: float = 1000.0, threshold: float = 0.15) -> PitchTrack
```

Track frame-by-frame fundamental frequency (F0) across an AudioBuffer using the YIN estimator.

Parameters:
- `buf`: Input AudioBuffer.
- `frameLen`: Analysis frame length in samples (default 2048).
- `hopSize`: Frame hop stride in samples (default 512).
- `minHz`: Minimum candidate F0 in Hz (default 60.0).
- `maxHz`: Maximum candidate F0 in Hz (default 1000.0).
- `threshold`: CMNDF voicing threshold (default 0.15).

Returns: PitchTrack containing per-frame F0, voiced flags, and confidence probabilities.

### `pyin`

```text
func pyin(buf: AudioBuffer, frameLen: int = 2048, hopSize: int = 512, minHz: float = 60.0, maxHz: float = 1000.0) -> PitchTrack
```

Probabilistic YIN (pYIN) pitch tracker evaluating multi-threshold voicing probabilities and median contour smoothing.

Parameters:
- `buf`: Input AudioBuffer.
- `frameLen`: Analysis frame length in samples (default 2048).
- `hopSize`: Frame hop stride in samples (default 512).
- `minHz`: Minimum candidate F0 in Hz (default 60.0).
- `maxHz`: Maximum candidate F0 in Hz (default 1000.0).

Returns: PitchTrack with smoothed F0, voiced flags, and calibrated voicing probabilities in [0.0, 1.0].

## Formant Pitch Shift & MIR Receivers

<a id="mir_receivers"></a>

Cepstral spectral-envelope formant-preserving pitchShiftFormant and fluent AudioBuffer MIR receiver extensions. Source file: `src/mir_receivers.up`.

### `pitchShiftFormant`

```text
func pitchShiftFormant(buf: AudioBuffer, semitones: float, nFft: int = 1024, hopSize: int = 256, cepstralOrder: int = 32) -> AudioBuffer
```

Pitch-shift an AudioBuffer by semitones while preserving original vocal/instrument formant resonances.

Uses phase-vocoder pitch shifting followed by per-frame cepstral spectral-envelope transfer so the shifted harmonics inherit the original formant envelope instead of sounding chipmunk/dark.

Parameters:
- `buf`: Input AudioBuffer.
- `semitones`: Pitch shift in semitones (positive shifts up, negative shifts down).
- `nFft`: STFT window length (default 1024).
- `hopSize`: STFT hop stride (default 256).
- `cepstralOrder`: Quefrency cutoff controlling formant smoothness (default 32).

Returns: Formant-preserved pitch-shifted mono AudioBuffer matching buf.frames.

### `AudioBuffer.pitchShiftFormant`

```text
func AudioBuffer.pitchShiftFormant(semitones: float) -> AudioBuffer
```

Formant-preserving pitch-shift directly on an AudioBuffer via cepstral spectral-envelope transfer.

Parameters:
- `semitones`: Semitone shift.

Returns: Formant-preserved pitch-shifted AudioBuffer.

### `AudioBuffer.cqt`

```text
func AudioBuffer.cqt(hopSize: int = 512, fMin: float = 32.70319566, nBins: int = 60, binsPerOctave: int = 12) -> Spectrogram
```

Compute the Constant-Q Transform spectrogram directly on an AudioBuffer.

Parameters:
- `hopSize`: Frame hop stride (default 512).
- `fMin`: Lowest bin frequency in Hz (default 32.703).
- `nBins`: Number of CQT bins (default 60).
- `binsPerOctave`: Bins per octave (default 12).

Returns: Constant-Q Spectrogram.

### `AudioBuffer.chromaStft`

```text
func AudioBuffer.chromaStft(nFft: int = 2048, hopSize: int = 512, nChroma: int = 12) -> Spectrogram
```

Compute the pitch chromagram directly on an AudioBuffer.

Parameters:
- `nFft`: FFT length (default 2048).
- `hopSize`: Hop stride (default 512).
- `nChroma`: Pitch classes per octave (default 12).

Returns: Chroma Spectrogram.

### `AudioBuffer.hpss`

```text
func AudioBuffer.hpss(nFft: int = 1024, hopSize: int = 256, kernelSize: int = 17) -> HpssResult
```

Separate an AudioBuffer into harmonic and percussive components via HPSS.

Parameters:
- `nFft`: FFT length (default 1024).
- `hopSize`: Hop stride (default 256).
- `kernelSize`: Median filter length (default 17).

Returns: HpssResult with harmonic and percussive AudioBuffers.

### `AudioBuffer.timeStretch`

```text
func AudioBuffer.timeStretch(rate: float) -> AudioBuffer
```

Time-stretch an AudioBuffer without changing pitch.

Parameters:
- `rate`: Speed multiplier (> 1.0 faster, < 1.0 slower).

Returns: Time-stretched AudioBuffer.

### `AudioBuffer.pitchShift`

```text
func AudioBuffer.pitchShift(semitones: float) -> AudioBuffer
```

Pitch-shift an AudioBuffer by semitones while preserving duration.

Parameters:
- `semitones`: Semitone shift.

Returns: Pitch-shifted AudioBuffer.

### `AudioBuffer.tempo`

```text
func AudioBuffer.tempo() -> float
```

Estimate global tempo in BPM on an AudioBuffer.

Returns: Tempo in beats per minute.

### `AudioBuffer.beatTrack`

```text
func AudioBuffer.beatTrack() -> BeatResult
```

Run dynamic-programming beat tracking on an AudioBuffer.

Returns: BeatResult with BPM and beat timestamps.

### `AudioBuffer.yin`

```text
func AudioBuffer.yin(minHz: float = 60.0, maxHz: float = 1000.0) -> PitchTrack
```

Run frame-by-frame YIN pitch tracking on an AudioBuffer.

Parameters:
- `minHz`: Minimum F0 in Hz (default 60.0).
- `maxHz`: Maximum F0 in Hz (default 1000.0).

Returns: PitchTrack contour.

### `AudioBuffer.pyin`

```text
func AudioBuffer.pyin(minHz: float = 60.0, maxHz: float = 1000.0) -> PitchTrack
```

Run probabilistic pYIN pitch tracking on an AudioBuffer.

Parameters:
- `minHz`: Minimum F0 in Hz (default 60.0).
- `maxHz`: Maximum F0 in Hz (default 1000.0).

Returns: PitchTrack contour with voicing probabilities.

## Core Studio Effects

<a id="fx"></a>

Delay, Schroeder reverb, LFO chorus, flanger, compressor, limiter, distortion, bitcrusher, and multi-track AudioMixer. Source file: `src/fx.up`.

### `fxDelay`

```text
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
import { fxDelay, oscSine } from up.audio
func main() {
    buf = oscSine(440.0, 0.25, 44100, 0.6).toStereo(0.0)
    echoed = fxDelay(buf, 0.25, 0.4, 0.3)
    print(echoed.frames, echoed.channels)
}
```

### `fxReverb`

```text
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

```text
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

```text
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

```text
func fxLimiter(buf: AudioBuffer, ceilingDb: float) -> AudioBuffer
```

Hard limit every sample in the buffer to a decibel ceiling.

Parameters:
- `buf`: Input AudioBuffer.
- `ceilingDb`: Maximum permitted amplitude in dBFS (for example -0.5).

Returns: Peak limited AudioBuffer.

### `fxSoftLimiter`

```text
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

```text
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

```text
func fxDistortion(buf: AudioBuffer, drive: float, mix: float) -> AudioBuffer
```

Apply hyperbolic tangent soft clipping saturation with a dry/wet blend.

Parameters:
- `buf`: Input AudioBuffer.
- `drive`: Pre-saturation input gain multiplier.
- `mix`: Dry/wet blend clamped to [0.0, 1.0].

Returns: Saturated AudioBuffer.

### `fxBitcrush`

```text
func fxBitcrush(buf: AudioBuffer, bitDepth: int, holdFrames: int) -> AudioBuffer
```

Reduce effective bit depth and sample rate via sample and hold quantization.

Parameters:
- `buf`: Input AudioBuffer.
- `bitDepth`: Target quantization resolution clamped to [2, 16].
- `holdFrames`: Number of frames to hold each quantized sample (minimum 1).

Returns: Bitcrushed AudioBuffer.

### `AudioMixer`

```text
class AudioMixer
```

Multi-track stereo mixer with per-track gain, equal power panning, time offsets, and master limiting.

### `AudioMixer.init`

```text
func AudioMixer.init(sr: int)
```

Initialize an empty AudioMixer at the given output sample rate.

Parameters:
- `sr`: Master output sampling rate in Hz.

### `AudioMixer.addTrack`

```text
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

```text
func AudioMixer.render() -> AudioBuffer
```

Mix all scheduled tracks into a stereo master bus and apply a -0.5 dBFS limiter.

Returns: Rendered stereo AudioBuffer.

```up
import { AudioMixer, oscSine } from up.audio
func main() {
    lead = oscSine(440.0, 0.25, 44100, 0.7)
    mix = AudioMixer(44100)
    mix.addTrack(lead, 0.8, -0.3, 0.0)
    master = mix.render()
    print(master.frames, master.channels)
}
```

## Mastering & Spatial FX

<a id="fx_studio"></a>

Sidechain/lookahead Compressor, MultibandCompressor, true-peak Limiter, NoiseGate, DeEsser, Phaser, M/S StereoWidener, TubeSaturation, FdnReverb, and Partitioned ConvolutionReverb. Source file: `src/fx_studio.up`.

### `Compressor`

```text
class Compressor
```

Studio dynamic range compressor supporting peak/RMS detection, soft knee, lookahead, and sidechain input.

### `Compressor.init`

```text
func Compressor.init(thresholdDb: float = -18.0, ratio: float = 4.0, kneeDb: float = 6.0, attackMs: float = 10.0, releaseMs: float = 100.0, makeupDb: float = 0.0, lookaheadMs: float = 2.0, useRms: bool = false)
```

Construct a Compressor with studio dynamics controls.

Parameters:
- `thresholdDb`: Compression threshold in dBFS (default -18.0).
- `ratio`: Compression ratio >= 1.0 (default 4.0).
- `kneeDb`: Soft knee width in dB (0.0 for hard knee, default 6.0).
- `attackMs`: Attack time constant in milliseconds (default 10.0).
- `releaseMs`: Release time constant in milliseconds (default 100.0).
- `makeupDb`: Post-compression makeup gain in dB (default 0.0).
- `lookaheadMs`: Lookahead delay in milliseconds (default 2.0).
- `useRms`: Use RMS envelope detector when true, peak detector when false (default false).

### `Compressor.gainReductionDb`

```text
func Compressor.gainReductionDb(levelDb: float) -> float
```

Compute gain reduction in dB for an input level in dB with smooth soft-knee transition.

Parameters:
- `levelDb`: Detected envelope level in dBFS.

Returns: Attenuation in dB (<= 0.0).

### `Compressor.processSidechain`

```text
func Compressor.processSidechain(buf: AudioBuffer, sidechain: AudioBuffer) -> AudioBuffer
```

Compress an AudioBuffer using a separate sidechain AudioBuffer as the level detector trigger.

Parameters:
- `buf`: Main AudioBuffer to attenuate.
- `sidechain`: External trigger AudioBuffer (truncated or zero-padded to buf.frames).

Returns: Compressed AudioBuffer.

### `Compressor.process`

```text
func Compressor.process(buf: AudioBuffer) -> AudioBuffer
```

Compress an AudioBuffer using its own signal for level detection.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Compressed AudioBuffer.

### `MultibandCompressor`

```text
class MultibandCompressor
```

3-band mastering multiband compressor splitting audio at lowFreq and highFreq crossovers.

### `MultibandCompressor.init`

```text
func MultibandCompressor.init(lowFreq: float = 200.0, highFreq: float = 3000.0, lowThreshDb: float = -20.0, midThreshDb: float = -18.0, highThreshDb: float = -16.0, ratio: float = 3.0)
```

Create a 3-band MultibandCompressor with configurable crossovers and per-band dynamics.

Parameters:
- `lowFreq`: Low/mid crossover frequency in Hz (default 200.0).
- `highFreq`: Mid/high crossover frequency in Hz (default 3000.0).
- `lowThreshDb`: Low band threshold in dBFS (default -20.0).
- `midThreshDb`: Mid band threshold in dBFS (default -18.0).
- `highThreshDb`: High band threshold in dBFS (default -16.0).
- `ratio`: Shared compression ratio across bands (default 3.0).

### `MultibandCompressor.process`

```text
func MultibandCompressor.process(buf: AudioBuffer) -> AudioBuffer
```

Process an AudioBuffer through all 3 crossover bands and recombine cleanly.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Multiband-compressed AudioBuffer.

### `Limiter`

```text
class Limiter
```

True-peak lookahead brickwall mastering limiter estimating inter-sample peaks via Catmull-Rom cubic interpolation.

### `Limiter.init`

```text
func Limiter.init(ceilingDb: float = -1.0, lookaheadMs: float = 3.0, releaseMs: float = 60.0)
```

Construct a true-peak lookahead Limiter.

Parameters:
- `ceilingDb`: Maximum true-peak output ceiling in dBTP (default -1.0).
- `lookaheadMs`: Lookahead window in milliseconds (default 3.0).
- `releaseMs`: Gain recovery time constant in milliseconds (default 60.0).

### `Limiter.process`

```text
func Limiter.process(buf: AudioBuffer) -> AudioBuffer
```

Apply true-peak lookahead limiting to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Brickwall-limited AudioBuffer guaranteed within ceilingDb.

### `NoiseGate`

```text
class NoiseGate
```

Studio noise gate attenuating signals below a threshold with attack, hold, and release envelopes.

### `NoiseGate.init`

```text
func NoiseGate.init(thresholdDb: float = -40.0, rangeDb: float = -60.0, attackMs: float = 2.0, holdMs: float = 30.0, releaseMs: float = 80.0)
```

Construct a NoiseGate.

Parameters:
- `thresholdDb`: Gate open threshold in dBFS (default -40.0).
- `rangeDb`: Maximum attenuation in dB when closed (default -60.0).
- `attackMs`: Gate opening time in milliseconds (default 2.0).
- `holdMs`: Hold duration in milliseconds before closing (default 30.0).
- `releaseMs`: Gate closing time in milliseconds (default 80.0).

### `NoiseGate.process`

```text
func NoiseGate.process(buf: AudioBuffer) -> AudioBuffer
```

Apply noise gating to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Gated AudioBuffer.

### `DeEsser`

```text
class DeEsser
```

Vocal de-esser attenuating high-frequency sibilance using a bandpass sidechain detector.

### `DeEsser.init`

```text
func DeEsser.init(freqHz: float = 6500.0, q: float = 2.0, thresholdDb: float = -24.0, ratio: float = 4.0)
```

Construct a DeEsser.

Parameters:
- `freqHz`: Sibilance center frequency in Hz (default 6500.0).
- `q`: Sidechain bandpass Q factor (default 2.0).
- `thresholdDb`: Sibilance trigger threshold in dBFS (default -24.0).
- `ratio`: Sibilance compression ratio (default 4.0).

### `DeEsser.process`

```text
func DeEsser.process(buf: AudioBuffer) -> AudioBuffer
```

Process an AudioBuffer, selectively compressing high-frequency sibilance bursts.

Parameters:
- `buf`: Input AudioBuffer.

Returns: De-essed AudioBuffer.

### `fxPhaser`

```text
func fxPhaser(buf: AudioBuffer, rateHz: float = 0.5, minHz: float = 300.0, maxHz: float = 2400.0, stages: int = 4, feedback: float = 0.4, mix: float = 0.5) -> AudioBuffer
```

Apply a multi-stage LFO-swept allpass phaser effect to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: LFO sweep frequency in Hz (default 0.5).
- `minHz`: Minimum notch frequency in Hz (default 300.0).
- `maxHz`: Maximum notch frequency in Hz (default 2400.0).
- `stages`: Number of cascaded first-order allpass stages (default 4).
- `feedback`: Feedback amount in [-0.9, 0.9] (default 0.4).
- `mix`: Wet/dry mix in [0.0, 1.0] (default 0.5).

Returns: Phased AudioBuffer.

### `fxStereoWidener`

```text
func fxStereoWidener(buf: AudioBuffer, width: float = 1.3) -> AudioBuffer
```

Adjust stereo width using Mid/Side (M/S) matrix processing.

width = 0.0 collapses stereo to mono; width = 1.0 preserves original; width > 1.0 widens side energy.

Parameters:
- `buf`: Input AudioBuffer (mono buffers are promoted to stereo first).
- `width`: Stereo width factor in [0.0, 2.5] (default 1.3).

Returns: Width-adjusted stereo AudioBuffer.

### `fxWaveshaper`

```text
func fxWaveshaper(buf: AudioBuffer, drive: float = 2.5, curve: str = "tanh", mix: float = 1.0) -> AudioBuffer
```

Apply nonlinear waveshaping ("tanh", "softclip", "hardclip", or "foldback") to an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.
- `drive`: Pre-shaper input drive multiplier (default 2.5).
- `curve`: Shaping curve: "tanh", "softclip", "hardclip", or "foldback" (default "tanh").
- `mix`: Wet/dry blend in [0.0, 1.0] (default 1.0).

Returns: Waveshaped AudioBuffer.

### `fxTubeSaturation`

```text
func fxTubeSaturation(buf: AudioBuffer, drive: float = 3.0, bias: float = 0.15, mix: float = 0.8) -> AudioBuffer
```

Apply warm asymmetric vacuum-tube triode saturation introducing even and odd harmonics.

Parameters:
- `buf`: Input AudioBuffer.
- `drive`: Tube input drive >= 0.5 (default 3.0).
- `bias`: Asymmetric grid bias adding warm 2nd harmonic content (default 0.15).
- `mix`: Wet/dry blend in [0.0, 1.0] (default 0.8).

Returns: Tube-saturated AudioBuffer.

### `FdnReverb`

```text
class FdnReverb
```

4x4 Hadamard Feedback Delay Network (FDN) algorithmic reverb with per-line lowpass damping.

### `FdnReverb.init`

```text
func FdnReverb.init(roomSize: float = 0.78, damping: float = 0.35, wetMix: float = 0.3)
```

Construct an FdnReverb.

Parameters:
- `roomSize`: Decay feedback factor in [0.1, 0.96] (default 0.78).
- `damping`: High-frequency absorption factor in [0.0, 0.95] (default 0.35).
- `wetMix`: Wet signal mix in [0.0, 1.0] (default 0.3).

### `FdnReverb.process`

```text
func FdnReverb.process(buf: AudioBuffer) -> AudioBuffer
```

Render an AudioBuffer through the 4-line Hadamard FDN reverberator.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Reverberated AudioBuffer.

### `ConvolutionReverb`

```text
class ConvolutionReverb
```

Impulse-response convolution reverberator powered by partitioned FFT convolution.

### `ConvolutionReverb.init`

```text
func ConvolutionReverb.init(ir: AudioBuffer, wetMix: float = 0.35, blockSize: int = 1024, normalizeIr: bool = true)
```

Construct a ConvolutionReverb from an acoustic impulse response buffer backed by PartitionedConvolver.

Parameters:
- `ir`: Impulse response AudioBuffer.
- `wetMix`: Wet/dry blend in [0.0, 1.0] (default 0.35).
- `blockSize`: Partitioned FFT block size (default 1024).
- `normalizeIr`: Energy-normalize IR gain when true, or preserve exact raw IR gain when false (default true).

### `ConvolutionReverb.process`

```text
func ConvolutionReverb.process(buf: AudioBuffer) -> AudioBuffer
```

Convolve an AudioBuffer with the stored impulse response and blend wet/dry signals.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Reverberated AudioBuffer (full convolved length with wet/dry blend).

### `fxTremolo`

```text
func fxTremolo(buf: AudioBuffer, rateHz: float = 5.0, depth: float = 0.6, stereoPhaseDeg: float = 90.0) -> AudioBuffer
```

Apply LFO-driven amplitude modulation (tremolo) with optional stereo phase offset.

Parameters:
- `buf`: Input AudioBuffer.
- `rateHz`: Modulation LFO frequency in Hz (default 5.0).
- `depth`: Modulation depth in [0.0, 1.0] (default 0.6).
- `stereoPhaseDeg`: Stereo phase spread in degrees between channels (default 90.0).

Returns: Tremolo-modulated AudioBuffer.

### `fxRingMod`

```text
func fxRingMod(buf: AudioBuffer, carrierHz: float = 220.0, mix: float = 1.0) -> AudioBuffer
```

Apply sinusoidal carrier ring modulation for metallic and harmonic sideband synthesis.

Parameters:
- `buf`: Input AudioBuffer.
- `carrierHz`: Carrier sine frequency in Hz (default 220.0).
- `mix`: Wet/dry blend in [0.0, 1.0] (default 1.0).

Returns: Ring-modulated AudioBuffer.

### `fxAutoWah`

```text
func fxAutoWah(buf: AudioBuffer, minHz: float = 350.0, maxHz: float = 2800.0, q: float = 3.5, sensitivity: float = 2.5, mix: float = 0.85) -> AudioBuffer
```

Apply an envelope-follower resonant bandpass Auto-Wah filter effect.

Tracks instantaneous input amplitude and sweeps a Cytomic TPT state-variable bandpass filter between minHz and maxHz.

Parameters:
- `buf`: Input AudioBuffer.
- `minHz`: Minimum sweep cutoff frequency in Hz (default 350.0).
- `maxHz`: Maximum sweep cutoff frequency in Hz (default 2800.0).
- `q`: Filter resonance quality factor (default 3.5).
- `sensitivity`: Envelope sweep sensitivity multiplier (default 2.5).
- `mix`: Wet/dry blend in [0.0, 1.0] (default 0.85).

Returns: Auto-Wah processed AudioBuffer.

### `fxTapeDelay`

```text
func fxTapeDelay(buf: AudioBuffer, delayMs: float = 280.0, feedback: float = 0.45, toneHz: float = 3200.0, drive: float = 1.4, mix: float = 0.35) -> AudioBuffer
```

Apply a warm analog-style tape delay with feedback lowpass damping and soft tape saturation.

Parameters:
- `buf`: Input AudioBuffer.
- `delayMs`: Delay time in milliseconds (default 280.0).
- `feedback`: Feedback amount clamped to [0.0, 0.92] (default 0.45).
- `toneHz`: Feedback lowpass damping cutoff in Hz (default 3200.0).
- `drive`: Tape saturation drive in feedback loop (default 1.4).
- `mix`: Wet/dry blend in [0.0, 1.0] (default 0.35).

Returns: Tape-delay processed AudioBuffer.

## Studio FX Fluent Receivers

<a id="fx_receivers"></a>

Fluent AudioBuffer studio effect chaining extensions. Source file: `src/fx_receivers.up`.

### `AudioBuffer.delay`

```text
func AudioBuffer.delay(delaySec: float = 0.25, feedback: float = 0.35, mix: float = 0.3) -> AudioBuffer
```

Apply feedback echo delay directly on an AudioBuffer.

Parameters:
- `delaySec`: Delay time in seconds (default 0.25).
- `feedback`: Feedback amount in [0.0, 0.95] (default 0.35).
- `mix`: Wet mix in [0.0, 1.0] (default 0.3).

Returns: Delayed AudioBuffer.

### `AudioBuffer.reverb`

```text
func AudioBuffer.reverb(roomSize: float = 0.6, damping: float = 0.3, wet: float = 0.25) -> AudioBuffer
```

Apply Schroeder reverb directly on an AudioBuffer.

Parameters:
- `roomSize`: Room size in [0.0, 0.95] (default 0.6).
- `damping`: High-frequency damping in [0.0, 0.9] (default 0.3).
- `wet`: Wet mix in [0.0, 1.0] (default 0.25).

Returns: Reverberated AudioBuffer.

### `AudioBuffer.fdnReverb`

```text
func AudioBuffer.fdnReverb(roomSize: float = 0.78, damping: float = 0.35, wet: float = 0.3) -> AudioBuffer
```

Apply 4x4 Hadamard FDN algorithmic reverb directly on an AudioBuffer.

Parameters:
- `roomSize`: Decay factor (default 0.78).
- `damping`: High-frequency damping (default 0.35).
- `wet`: Wet mix (default 0.3).

Returns: Reverberated AudioBuffer.

### `AudioBuffer.convolutionReverb`

```text
func AudioBuffer.convolutionReverb(ir: AudioBuffer, wet: float = 0.35) -> AudioBuffer
```

Apply impulse-response convolution reverb directly on an AudioBuffer.

Parameters:
- `ir`: Impulse response AudioBuffer.
- `wet`: Wet mix (default 0.35).

Returns: Convolved reverberated AudioBuffer.

### `AudioBuffer.chorus`

```text
func AudioBuffer.chorus(rateHz: float = 1.5, depthMs: float = 3.0, mix: float = 0.4) -> AudioBuffer
```

Apply LFO chorus directly on an AudioBuffer.

Parameters:
- `rateHz`: LFO rate in Hz (default 1.5).
- `depthMs`: Modulation depth in ms (default 3.0).
- `mix`: Wet mix (default 0.4).

Returns: Chorused AudioBuffer.

### `AudioBuffer.flanger`

```text
func AudioBuffer.flanger(rateHz: float = 0.4, depthMs: float = 2.0, feedback: float = 0.4, mix: float = 0.5) -> AudioBuffer
```

Apply feedback flanger directly on an AudioBuffer.

Parameters:
- `rateHz`: LFO rate in Hz (default 0.4).
- `depthMs`: Modulation depth in ms (default 2.0).
- `feedback`: Feedback amount (default 0.4).
- `mix`: Wet mix (default 0.5).

Returns: Flanged AudioBuffer.

### `AudioBuffer.phaser`

```text
func AudioBuffer.phaser(rateHz: float = 0.5, minHz: float = 300.0, maxHz: float = 2400.0, stages: int = 4, feedback: float = 0.4, mix: float = 0.5) -> AudioBuffer
```

Apply multi-stage allpass phaser directly on an AudioBuffer.

Parameters:
- `rateHz`: LFO sweep rate in Hz (default 0.5).
- `minHz`: Lower sweep frequency in Hz (default 300.0).
- `maxHz`: Upper sweep frequency in Hz (default 2400.0).
- `stages`: Number of allpass stages (default 4).
- `feedback`: Feedback factor (default 0.4).
- `mix`: Wet mix (default 0.5).

Returns: Phased AudioBuffer.

### `AudioBuffer.compress`

```text
func AudioBuffer.compress(thresholdDb: float = -18.0, ratio: float = 4.0, kneeDb: float = 6.0, attackMs: float = 10.0, releaseMs: float = 100.0, makeupDb: float = 0.0) -> AudioBuffer
```

Apply studio dynamic range compression directly on an AudioBuffer.

Parameters:
- `thresholdDb`: Threshold in dBFS (default -18.0).
- `ratio`: Compression ratio (default 4.0).
- `kneeDb`: Soft knee width in dB (default 6.0).
- `attackMs`: Attack time in ms (default 10.0).
- `releaseMs`: Release time in ms (default 100.0).
- `makeupDb`: Makeup gain in dB (default 0.0).

Returns: Compressed AudioBuffer.

### `AudioBuffer.compressSidechain`

```text
func AudioBuffer.compressSidechain(sidechain: AudioBuffer, thresholdDb: float = -20.0, ratio: float = 6.0) -> AudioBuffer
```

Apply sidechain-triggered compression directly on an AudioBuffer.

Parameters:
- `sidechain`: External detector AudioBuffer.
- `thresholdDb`: Threshold in dBFS (default -20.0).
- `ratio`: Compression ratio (default 6.0).

Returns: Sidechain-compressed AudioBuffer.

### `AudioBuffer.multibandCompress`

```text
func AudioBuffer.multibandCompress(lowFreq: float = 200.0, highFreq: float = 3000.0) -> AudioBuffer
```

Apply 3-band multiband compression directly on an AudioBuffer.

Parameters:
- `lowFreq`: Low/mid crossover Hz (default 200.0).
- `highFreq`: Mid/high crossover Hz (default 3000.0).

Returns: Multiband-compressed AudioBuffer.

### `AudioBuffer.limiter`

```text
func AudioBuffer.limiter(ceilingDb: float = -1.0) -> AudioBuffer
```

Apply true-peak lookahead brickwall limiting directly on an AudioBuffer.

Parameters:
- `ceilingDb`: Maximum true-peak output ceiling in dBTP (default -1.0).

Returns: Limited AudioBuffer.

### `AudioBuffer.noiseGate`

```text
func AudioBuffer.noiseGate(thresholdDb: float = -40.0, rangeDb: float = -60.0) -> AudioBuffer
```

Apply a studio noise gate directly on an AudioBuffer.

Parameters:
- `thresholdDb`: Gate threshold in dBFS (default -40.0).
- `rangeDb`: Attenuation floor in dB (default -60.0).

Returns: Gated AudioBuffer.

### `AudioBuffer.deEsser`

```text
func AudioBuffer.deEsser(freqHz: float = 6500.0, thresholdDb: float = -24.0) -> AudioBuffer
```

Apply vocal sibilance de-essing directly on an AudioBuffer.

Parameters:
- `freqHz`: Center sibilance frequency in Hz (default 6500.0).
- `thresholdDb`: Detector threshold in dBFS (default -24.0).

Returns: De-essed AudioBuffer.

### `AudioBuffer.stereoWiden`

```text
func AudioBuffer.stereoWiden(width: float = 1.3) -> AudioBuffer
```

Adjust stereo width using Mid/Side processing directly on an AudioBuffer.

Parameters:
- `width`: Width factor (0.0 mono, 1.0 unchanged, > 1.0 wider; default 1.3).

Returns: Width-adjusted stereo AudioBuffer.

### `AudioBuffer.saturate`

```text
func AudioBuffer.saturate(drive: float = 2.5, mix: float = 0.8) -> AudioBuffer
```

Apply warm tube saturation directly on an AudioBuffer.

Parameters:
- `drive`: Input drive multiplier (default 2.5).
- `mix`: Wet/dry blend (default 0.8).

Returns: Saturated AudioBuffer.

### `AudioBuffer.waveshape`

```text
func AudioBuffer.waveshape(drive: float = 2.5, curve: str = "tanh", mix: float = 1.0) -> AudioBuffer
```

Apply nonlinear waveshaping directly on an AudioBuffer.

Parameters:
- `drive`: Input drive multiplier (default 2.5).
- `curve`: Shaping curve ("tanh", "softclip", "hardclip", "foldback"; default "tanh").
- `mix`: Wet/dry blend (default 1.0).

Returns: Waveshaped AudioBuffer.

### `AudioBuffer.bitcrush`

```text
func AudioBuffer.bitcrush(bitDepth: int = 8, holdFrames: int = 4) -> AudioBuffer
```

Apply lo-fi bitcrushing and sample-rate decimation directly on an AudioBuffer.

Parameters:
- `bitDepth`: Quantization bit depth (default 8).
- `holdFrames`: Sample-and-hold decimation factor (default 4).

Returns: Bitcrushed AudioBuffer.

### `AudioBuffer.tremolo`

```text
func AudioBuffer.tremolo(rateHz: float = 5.0, depth: float = 0.6, stereoPhaseDeg: float = 90.0) -> AudioBuffer
```

Apply LFO tremolo directly on an AudioBuffer.

Parameters:
- `rateHz`: Modulation LFO frequency in Hz (default 5.0).
- `depth`: Modulation depth in [0.0, 1.0] (default 0.6).
- `stereoPhaseDeg`: Stereo phase spread in degrees (default 90.0).

Returns: Tremolo-modulated AudioBuffer.

### `AudioBuffer.ringMod`

```text
func AudioBuffer.ringMod(carrierHz: float = 220.0, mix: float = 1.0) -> AudioBuffer
```

Apply carrier ring modulation directly on an AudioBuffer.

Parameters:
- `carrierHz`: Carrier frequency in Hz (default 220.0).
- `mix`: Wet/dry blend in [0.0, 1.0] (default 1.0).

Returns: Ring-modulated AudioBuffer.

### `AudioBuffer.autoWah`

```text
func AudioBuffer.autoWah(minHz: float = 350.0, maxHz: float = 2800.0, q: float = 3.5, sensitivity: float = 2.5, mix: float = 0.85) -> AudioBuffer
```

Apply envelope-following Auto-Wah directly on an AudioBuffer.

Parameters:
- `minHz`: Minimum cutoff Hz (default 350.0).
- `maxHz`: Maximum cutoff Hz (default 2800.0).
- `q`: Filter resonance Q (default 3.5).
- `sensitivity`: Envelope sweep multiplier (default 2.5).
- `mix`: Wet/dry blend (default 0.85).

Returns: Auto-Wah processed AudioBuffer.

### `AudioBuffer.tapeDelay`

```text
func AudioBuffer.tapeDelay(delayMs: float = 280.0, feedback: float = 0.45, toneHz: float = 3200.0, drive: float = 1.4, mix: float = 0.35) -> AudioBuffer
```

Apply warm saturated tape delay directly on an AudioBuffer.

Parameters:
- `delayMs`: Delay time in milliseconds (default 280.0).
- `feedback`: Feedback amount (default 0.45).
- `toneHz`: Lowpass damping cutoff Hz (default 3200.0).
- `drive`: Feedback saturation drive (default 1.4).
- `mix`: Wet/dry blend (default 0.35).

Returns: Tape-delay processed AudioBuffer.

## Lazy Pipelines & Automation Curves

<a id="pipeline"></a>

Single-pass cache-resident lazy block-fused DspChain (buf.lazy()) and sample-accurate linear/exponential/step AutomationCurve. Source file: `src/pipeline.up`.

### `DspStage`

```text
class DspStage
```

Descriptor for a single fused stage inside a lazy DspChain pipeline.

### `DspStage.init`

```text
func DspStage.init(kind: int, p0: float, p1: float, p2: float, p3: float, p4: float, s0: str)
```

Construct a DspStage descriptor.

Parameters:
- `kind`: Stage opcode (1=gain, 2=pan, 3=biquad, 4=waveshaper, 5=compress, 6=limiter, 7=delay, 8=reverb).
- `p0`: Primary parameter (e.g. gain, pan, b0, drive, thresholdDb, ceilingDb, delaySec, roomSize).
- `p1`: Secondary parameter (e.g. b1, mix, ratio, feedback, damping).
- `p2`: Third parameter (e.g. b2, attackMs, mix, wet).
- `p3`: Fourth parameter (e.g. a1, releaseMs).
- `p4`: Fifth parameter (e.g. a2, makeupDb).
- `s0`: Optional mode string (e.g. waveshaper curve).

### `DspChain`

```text
class DspChain
```

Lazy block-fused DSP pipeline executing chained processors in a single cache-resident block pass with zero intermediate full-buffer allocations.

### `DspChain.init`

```text
func DspChain.init(source: AudioBuffer, blockSize: int = 512)
```

Construct a DspChain bound to a source AudioBuffer and processing block size.

Parameters:
- `source`: Source AudioBuffer.
- `blockSize`: Cache-resident block size in frames (default 512).

### `DspChain.stageCount`

```text
func DspChain.stageCount() -> int
```

Return the number of fused DSP stages currently queued in this lazy chain.

Returns: Stage count.

### `DspChain.gain`

```text
func DspChain.gain(factor: float) -> DspChain
```

Queue linear gain multiplication in the fused block pass.

Parameters:
- `factor`: Linear gain multiplier.

Returns: This DspChain for fluent chaining.

### `DspChain.gainDb`

```text
func DspChain.gainDb(db: float) -> DspChain
```

Queue decibel gain adjustment in the fused block pass.

Parameters:
- `db`: Gain in decibels.

Returns: This DspChain for fluent chaining.

### `DspChain.pan`

```text
func DspChain.pan(position: float = 0.0) -> DspChain
```

Queue equal-power stereo panning (-1.0 left, 0.0 center, +1.0 right) in the fused block pass.

Parameters:
- `position`: Pan position in [-1.0, 1.0].

Returns: This DspChain for fluent chaining.

### `DspChain.biquad`

```text
func DspChain.biquad(bq: BiquadFilter) -> DspChain
```

Queue a pre-computed BiquadFilter section into the fused block pass.

Parameters:
- `bq`: BiquadFilter coefficients.

Returns: This DspChain for fluent chaining.

### `DspChain.sos`

```text
func DspChain.sos(sections: List<SosSection>) -> DspChain
```

Queue an entire cascade of SosSection IIR filters into the fused block pass.

Parameters:
- `sections`: List of SosSection descriptors.

Returns: This DspChain for fluent chaining.

### `DspChain.lowpass`

```text
func DspChain.lowpass(cutoffHz: float, q: float = 0.70710678) -> DspChain
```

Queue a second-order RBJ lowpass filter into the fused block pass.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).

Returns: This DspChain for fluent chaining.

### `DspChain.highpass`

```text
func DspChain.highpass(cutoffHz: float, q: float = 0.70710678) -> DspChain
```

Queue a second-order RBJ highpass filter into the fused block pass.

Parameters:
- `cutoffHz`: Cutoff frequency in Hz.
- `q`: Quality factor (default 0.707).

Returns: This DspChain for fluent chaining.

### `DspChain.bandpass`

```text
func DspChain.bandpass(centerHz: float, q: float = 1.0) -> DspChain
```

Queue a second-order RBJ bandpass filter into the fused block pass.

Parameters:
- `centerHz`: Center frequency in Hz.
- `q`: Quality factor (default 1.0).

Returns: This DspChain for fluent chaining.

### `DspChain.notch`

```text
func DspChain.notch(centerHz: float, q: float = 4.0) -> DspChain
```

Queue a second-order RBJ notch filter into the fused block pass.

Parameters:
- `centerHz`: Notch frequency in Hz.
- `q`: Quality factor (default 4.0).

Returns: This DspChain for fluent chaining.

### `DspChain.peaking`

```text
func DspChain.peaking(centerHz: float, gainDb: float, q: float = 1.0) -> DspChain
```

Queue a peaking bell EQ filter into the fused block pass.

Parameters:
- `centerHz`: Center frequency in Hz.
- `gainDb`: Gain in dB.
- `q`: Quality factor (default 1.0).

Returns: This DspChain for fluent chaining.

### `DspChain.waveshaper`

```text
func DspChain.waveshaper(drive: float = 2.0, curve: str = "tanh", mix: float = 1.0) -> DspChain
```

Queue nonlinear waveshaping saturation into the fused block pass.

Parameters:
- `drive`: Pre-shaper input drive (default 2.0).
- `curve`: Shaping curve: "tanh", "softclip", "hardclip", or "foldback" (default "tanh").
- `mix`: Wet/dry mix in [0.0, 1.0] (default 1.0).

Returns: This DspChain for fluent chaining.

### `DspChain.compress`

```text
func DspChain.compress(thresholdDb: float = -18.0, ratio: float = 4.0, attackMs: float = 10.0, releaseMs: float = 100.0, makeupDb: float = 0.0) -> DspChain
```

Queue dynamic range compression into the fused block pass.

Parameters:
- `thresholdDb`: Threshold in dBFS (default -18.0).
- `ratio`: Compression ratio >= 1.0 (default 4.0).
- `attackMs`: Attack time in ms (default 10.0).
- `releaseMs`: Release time in ms (default 100.0).
- `makeupDb`: Makeup gain in dB (default 0.0).

Returns: This DspChain for fluent chaining.

### `DspChain.limiter`

```text
func DspChain.limiter(ceilingDb: float = -1.0) -> DspChain
```

Queue brickwall ceiling limiting into the fused block pass.

Parameters:
- `ceilingDb`: Ceiling in dBFS (default -1.0).

Returns: This DspChain for fluent chaining.

### `DspChain.delay`

```text
func DspChain.delay(delaySec: float = 0.25, feedback: float = 0.35, mix: float = 0.3) -> DspChain
```

Queue feedback delay line processing into the fused block pass.

Parameters:
- `delaySec`: Delay time in seconds (default 0.25).
- `feedback`: Feedback amount in [0.0, 0.95] (default 0.35).
- `mix`: Wet mix in [0.0, 1.0] (default 0.3).

Returns: This DspChain for fluent chaining.

### `DspChain.reverb`

```text
func DspChain.reverb(roomSize: float = 0.6, damping: float = 0.3, wet: float = 0.25) -> DspChain
```

Queue lightweight Schroeder/comb reverb into the fused block pass.

Parameters:
- `roomSize`: Feedback decay in [0.1, 0.95] (default 0.6).
- `damping`: High-frequency damping in [0.0, 0.9] (default 0.3).
- `wet`: Wet mix in [0.0, 1.0] (default 0.25).

Returns: This DspChain for fluent chaining.

### `DspChain.collect`

```text
func DspChain.collect() -> AudioBuffer
```

Execute all queued stages in a single block-by-block streaming pass with zero intermediate full-buffer allocations.

Returns: Final materialized AudioBuffer.

### `AudioBuffer.lazy`

```text
func AudioBuffer.lazy(blockSize: int = 512) -> DspChain
```

Begin a lazy block-fused DSP pipeline over an AudioBuffer with zero intermediate full-buffer allocations.

Parameters:
- `blockSize`: Cache-resident processing block size in frames (default 512).

Returns: DspChain ready for fluent stage chaining and .collect().

### `AutomationPoint`

```text
class AutomationPoint
```

Single timestamped breakpoint inside a sample-accurate AutomationCurve.

### `AutomationPoint.init`

```text
func AutomationPoint.init(sample: int, value: float, curve: str = "linear")
```

Construct an AutomationPoint at an exact sample index.

Parameters:
- `sample`: Sample index (>= 0).
- `value`: Target parameter value at this sample.
- `curve`: Interpolation mode toward the NEXT point: "linear" (default), "exp", or "step".

### `AutomationCurve`

```text
class AutomationCurve
```

Sample-accurate automation envelope supporting linear, exponential, and step parameter curves.

### `AutomationCurve.init`

```text
func AutomationCurve.init(defaultValue: float = 1.0)
```

Construct an AutomationCurve with a fallback defaultValue.

Parameters:
- `defaultValue`: Value returned when no automation breakpoints are defined (default 1.0).

### `AutomationCurve.addPoint`

```text
func AutomationCurve.addPoint(sample: int, value: float, curve: str = "linear") -> AutomationCurve
```

Insert a breakpoint at an exact sample index (automatically kept sorted by sample).

Parameters:
- `sample`: Sample index (>= 0).
- `value`: Parameter value at sample.
- `curve`: Interpolation mode to the next point: "linear" (default), "exp", or "step".

Returns: This AutomationCurve for fluent chaining.

### `AutomationCurve.valueAt`

```text
func AutomationCurve.valueAt(sampleIdx: int) -> float
```

Evaluate the automation curve at exact integer sample index sampleIdx.

Parameters:
- `sampleIdx`: Frame index to evaluate.

Returns: Interpolated float64 parameter value.

### `AutomationCurve.applyGain`

```text
func AutomationCurve.applyGain(buf: AudioBuffer) -> AudioBuffer
```

Apply this automation curve as sample-accurate gain modulation over an AudioBuffer.

Parameters:
- `buf`: Input AudioBuffer.

Returns: Gain-modulated AudioBuffer.

## AudioGraph DAG & PDC

<a id="audio_graph"></a>

Modular node-based AudioGraph DAG with topological sorting, automatic Plugin Delay Compensation (PDC), automated gain, and Analyzer nodes. Source file: `src/audio_graph.up`.

### `AnalyzerSnapshot`

```text
class AnalyzerSnapshot
```

Live spectral and loudness snapshot captured by an Analyzer node inside an AudioGraph.

### `AnalyzerSnapshot.init`

```text
func AnalyzerSnapshot.init(rmsDb: float, peakDb: float, centroidHz: float, frames: int)
```

Construct an AnalyzerSnapshot.

Parameters:
- `rmsDb`: Root-mean-square level in dBFS.
- `peakDb`: Peak sample amplitude in dBFS.
- `centroidHz`: Spectral centroid in Hz.
- `frames`: Total frames analyzed.

### `AudioGraphNode`

```text
class AudioGraphNode
```

Internal processing node inside a modular AudioGraph DAG.

### `AudioGraph`

```text
class AudioGraph
```

Modular DAG audio routing graph with topological execution, automatic Plugin Delay Compensation (PDC), and sample-accurate automation.

### `AudioGraph.init`

```text
func AudioGraph.init(sampleRate: int = 48000, channels: int = 2)
```

Construct an empty AudioGraph with target sampleRate and channel count.

Parameters:
- `sampleRate`: Graph sampling rate in Hz (default 48000).
- `channels`: Output channel count (default 2).

### `AudioGraph.setPdcEnabled`

```text
func AudioGraph.setPdcEnabled(enabled: bool) -> AudioGraph
```

Enable or disable automatic Plugin Delay Compensation (PDC) on parallel fan-in merges.

Parameters:
- `enabled`: true to enable PDC (default), false to bypass branch delay alignment.

Returns: This AudioGraph for fluent chaining.

### `AudioGraph.setLatency`

```text
func AudioGraph.setLatency(nodeId: int, samples: int) -> AudioGraph
```

Declare intrinsic processing latency in samples on nodeId for automatic PDC alignment.

Parameters:
- `nodeId`: Target node ID.
- `samples`: Non-negative processing latency in samples.

Returns: This AudioGraph for fluent chaining.

### `AudioGraph.addOscillator`

```text
func AudioGraph.addOscillator(wave: str = "saw", freqHz: float = 220.0, amp: float = 0.5) -> int
```

Add an Oscillator source node ("sine", "saw", "square", "triangle").

Parameters:
- `wave`: Waveform string (default "saw").
- `freqHz`: Frequency in Hz (default 220.0).
- `amp`: Peak amplitude (default 0.5).

Returns: Node ID.

### `AudioGraph.addSampler`

```text
func AudioGraph.addSampler(buf: AudioBuffer, gain: float = 1.0) -> int
```

Add a Sampler playback source node backed by an AudioBuffer.

Parameters:
- `buf`: AudioBuffer to emit from this node.
- `gain`: Playback gain multiplier (default 1.0).

Returns: Node ID.

### `AudioGraph.addGain`

```text
func AudioGraph.addGain(gain: float = 1.0) -> int
```

Add a linear Gain node.

Parameters:
- `gain`: Linear gain multiplier (default 1.0).

Returns: Node ID.

### `AudioGraph.addAutomatedGain`

```text
func AudioGraph.addAutomatedGain(curve: AutomationCurve) -> int
```

Add a sample-accurate Automated Gain node driven by an AutomationCurve.

Parameters:
- `curve`: AutomationCurve defining per-sample gain multipliers.

Returns: Node ID.

### `AudioGraph.addLatencyNode`

```text
func AudioGraph.addLatencyNode(delaySamples: int) -> int
```

Add a pure sample-delay processing node that shifts audio by delaySamples and reports that latency to PDC.

Parameters:
- `delaySamples`: Exact sample latency introduced by this node.

Returns: Node ID.

### `AudioGraph.addPanner`

```text
func AudioGraph.addPanner(pan: float = 0.0) -> int
```

Add an equal-power stereo Panner node.

Parameters:
- `pan`: Pan position in [-1.0, 1.0] (default 0.0).

Returns: Node ID.

### `AudioGraph.addBiquad`

```text
func AudioGraph.addBiquad(mode: str = "lowpass", freqHz: float = 1200.0, q: float = 0.70710678, gainDb: float = 0.0) -> int
```

Add a BiquadFilter node ("lowpass", "highpass", "bandpass", "notch", "peaking", "lowshelf", "highshelf").

Parameters:
- `mode`: Filter mode string (default "lowpass").
- `freqHz`: Cutoff or center frequency in Hz (default 1200.0).
- `q`: Quality factor (default 0.707).
- `gainDb`: Gain in dB for peaking/shelf modes (default 0.0).

Returns: Node ID.

### `AudioGraph.addSvf`

```text
func AudioGraph.addSvf(mode: str = "lowpass", cutoffHz: float = 1200.0, q: float = 0.70710678) -> int
```

Add a zero-delay-feedback TPT SvfFilter node.

Parameters:
- `mode`: Filter mode ("lowpass", "highpass", "bandpass", "notch", "peak", "allpass"; default "lowpass").
- `cutoffHz`: Cutoff frequency in Hz (default 1200.0).
- `q`: Resonance Q factor (default 0.707).

Returns: Node ID.

### `AudioGraph.addParametricEq`

```text
func AudioGraph.addParametricEq(eq: ParametricEq) -> int
```

Add a multi-band ParametricEq node.

Parameters:
- `eq`: Configured ParametricEq instance.

Returns: Node ID.

### `AudioGraph.addDelay`

```text
func AudioGraph.addDelay(delaySec: float = 0.25, feedback: float = 0.35, mix: float = 0.25) -> int
```

Add a feedback Delay node.

Parameters:
- `delaySec`: Delay time in seconds (default 0.25).
- `feedback`: Feedback amount (default 0.35).
- `mix`: Wet mix (default 0.25).

Returns: Node ID.

### `AudioGraph.addReverb`

```text
func AudioGraph.addReverb(roomSize: float = 0.6, damping: float = 0.3, wet: float = 0.25) -> int
```

Add an algorithmic Reverb node.

Parameters:
- `roomSize`: Room decay in [0.1, 0.95] (default 0.6).
- `damping`: High-frequency damping (default 0.3).
- `wet`: Wet mix (default 0.25).

Returns: Node ID.

### `AudioGraph.addCompressor`

```text
func AudioGraph.addCompressor(thresholdDb: float = -18.0, ratio: float = 4.0, makeupDb: float = 0.0) -> int
```

Add a dynamics Compressor node.

Parameters:
- `thresholdDb`: Threshold in dBFS (default -18.0).
- `ratio`: Compression ratio (default 4.0).
- `makeupDb`: Makeup gain in dB (default 0.0).

Returns: Node ID.

### `AudioGraph.addLimiter`

```text
func AudioGraph.addLimiter(ceilingDb: float = -1.0) -> int
```

Add a brickwall Limiter node.

Parameters:
- `ceilingDb`: Maximum ceiling in dBFS (default -1.0).

Returns: Node ID.

### `AudioGraph.addAnalyzer`

```text
func AudioGraph.addAnalyzer() -> int
```

Add a pass-through Analyzer node recording RMS, peak, and spectral centroid during render().

Returns: Node ID.

### `AudioGraph.connect`

```text
func AudioGraph.connect(srcId: int, dstId: int) -> AudioGraph
```

Connect the output of source node srcId into destination node dstId.

Parameters:
- `srcId`: Source node ID.
- `dstId`: Destination node ID.

Returns: This AudioGraph for fluent chaining.

### `AudioGraph.setOutput`

```text
func AudioGraph.setOutput(nodeId: int) -> AudioGraph
```

Explicitly choose which node ID serves as the graph's master output.

Parameters:
- `nodeId`: Master output node ID.

Returns: This AudioGraph for fluent chaining.

### `AudioGraph.analyzerReport`

```text
func AudioGraph.analyzerReport(nodeId: int) -> AnalyzerSnapshot
```

Retrieve the recorded AnalyzerSnapshot for a given Analyzer node ID after render().

Parameters:
- `nodeId`: Analyzer node ID.

Returns: AnalyzerSnapshot (zeroed if nodeId has not been rendered yet).

### `AudioGraph.totalLatency`

```text
func AudioGraph.totalLatency() -> int
```

Return the total end-to-end compensated latency in samples at the graph's master output node.

Returns: Total latency in samples.

### `AudioGraph.evalNode`

```text
func AudioGraph.evalNode(nd: AudioGraphNode, acc: AudioBuffer, frames: int, durationSec: float) -> AudioBuffer
```

Render a single AudioGraphNode given its summed, PDC-aligned input buffer acc.

Parameters:
- `nd`: Node descriptor.
- `acc`: Summed input buffer.
- `frames`: Render frame count.
- `durationSec`: Render duration in seconds.

Returns: Rendered node output AudioBuffer.

### `AudioGraph.render`

```text
func AudioGraph.render(durationSec: float) -> AudioBuffer
```

Render the AudioGraph DAG in topological order with automatic Plugin Delay Compensation (PDC).

Parameters:
- `durationSec`: Render length in seconds.

Returns: Rendered AudioBuffer with graph sampleRate and channels.

### `audioGraph`

```text
func audioGraph(sampleRate: int = 48000, channels: int = 2, build: (AudioGraph) -> nil) -> AudioGraph
```

Construct and configure a modular AudioGraph using ergonomic builder callback syntax.

Parameters:
- `sampleRate`: Graph sample rate in Hz (default 48000).
- `channels`: Output channel count (default 2).
- `build`: Graph configuration callback (AudioGraph) -> nil.

Returns: Configured AudioGraph ready for .render(durationSec).

## upflow Parallelism & Streaming

<a id="parallel"></a>

Multi-core AudioFlowPool and AudioFlowGroup backed by up/down OS threads and Pipe queues, parallel STFT/ISTFT/batch/stem mixing, and cooperative side-routine streaming. Source file: `src/parallel.up`.

### `floatsToCmem`

```text
func floatsToCmem(xs: List<float>) -> CMem
```

Copy a List<float> into a scope-owned CMem raw float64 buffer.

Parameters:
- `xs`: Source float list.

Returns: Scope-owned CMem containing len(xs) * 8 bytes.

### `stftFrameWorker`

```text
func stftFrameWorker(sigPtr: Ptr, totalFrames: int, winPtr: Ptr, revPtr: Ptr, twRePtr: Ptr, twImPtr: Ptr, outMagPtr: Ptr, outRePtr: Ptr, outImPtr: Ptr, nFft: int, hopSize: int, fStart: int, fEnd: int) -> int
```

Parallel upflow worker computing STFT frames [fStart, fEnd) directly into raw CMem magnitude/real/imag buffers.

Parameters:
- `sigPtr`: Raw float64 pointer to mono input samples.
- `totalFrames`: Total number of input samples.
- `winPtr`: Raw float64 pointer to Hann window of length nFft.
- `revPtr`: Raw int32 pointer to bit-reversal permutation table of length nFft.
- `twRePtr`: Raw float64 pointer to twiddle cosine table of length nFft.
- `twImPtr`: Raw float64 pointer to twiddle sine table of length nFft.
- `outMagPtr`: Output raw float64 magnitude matrix pointer.
- `outRePtr`: Output raw float64 real matrix pointer.
- `outImPtr`: Output raw float64 imaginary matrix pointer.
- `nFft`: Power-of-2 FFT window length.
- `hopSize`: Hop stride in samples.
- `fStart`: Inclusive starting frame index.
- `fEnd`: Exclusive ending frame index.

Returns: Number of STFT frames computed by this worker.

### `stftParallel`

```text
func stftParallel(buf: AudioBuffer, nFft: int = 1024, hopSize: int = 256, workers: int = 4) -> Spectrogram
```

Compute the Short-Time Fourier Transform (STFT) in parallel across multi-core upflow threads.

Produces deterministic output bit-for-bit identical to single-threaded stft().

Parameters:
- `buf`: Input AudioBuffer (downmixed to mono automatically).
- `nFft`: Power-of-2 FFT window length (default 1024).
- `hopSize`: Hop advance between frames (default 256).
- `workers`: Number of parallel worker flows (1, 2, or 4; default 4).

Returns: Complex and magnitude Spectrogram.

### `istftFrameWorker`

```text
func istftFrameWorker(inRePtr: Ptr, inImPtr: Ptr, winPtr: Ptr, revPtr: Ptr, twRePtr: Ptr, twImPtr: Ptr, frameOutPtr: Ptr, nFft: int, bins: int, fStart: int, fEnd: int) -> int
```

Parallel upflow worker computing inverse FFT frames [fStart, fEnd) weighted by the synthesis Hann window.

Parameters:
- `inRePtr`: Input real spectrum pointer.
- `inImPtr`: Input imaginary spectrum pointer.
- `winPtr`: Hann window pointer.
- `revPtr`: Bit-reversal table pointer.
- `twRePtr`: Inverse twiddle cosine pointer.
- `twImPtr`: Inverse twiddle sine pointer.
- `frameOutPtr`: Output pointer storing nFrames * nFft windowed time-domain frames.
- `nFft`: FFT length.
- `bins`: Frequency bin count (nFft / 2 + 1).
- `fStart`: Inclusive frame start.
- `fEnd`: Exclusive frame end.

Returns: Number of frames inverted.

### `istftParallel`

```text
func istftParallel(spec: Spectrogram, hopSize: int = 0, workers: int = 4) -> AudioBuffer
```

Reconstruct a time-domain AudioBuffer from a Spectrogram in parallel across upflow workers.

Parameters:
- `spec`: Input Spectrogram.
- `hopSize`: Optional hop size override (0 uses spec.hopSize).
- `workers`: Parallel worker count (1, 2, or 4; default 4).

Returns: Reconstructed mono AudioBuffer matching single-threaded istft().

### `mixStemStripWorker`

```text
func mixStemStripWorker(srcPtr: Ptr, srcCh: int, srcFrames: int, dstPtr: Ptr, gainL: float, gainR: float, fStart: int, fEnd: int) -> int
```

Parallel upflow worker mixing a stereo stem buffer slice [fStart, fEnd) into a shared stereo bus.

Parameters:
- `srcPtr`: Input stem float64 pointer.
- `srcCh`: Input stem channel count.
- `srcFrames`: Input stem frame count.
- `dstPtr`: Destination stereo master float64 pointer.
- `gainL`: Left channel gain.
- `gainR`: Right channel gain.
- `fStart`: Inclusive start frame.
- `fEnd`: Exclusive end frame.

Returns: Frames mixed.

### `audioPipeWorker`

```text
func audioPipeWorker(inPipe: int, outPipe: int) -> int
```

Pipe-backed upflow worker executing DSP task indices from an input Pipe and reporting completion on an output Pipe.

Parameters:
- `inPipe`: Input bounded Pipe handle carrying integer task IDs (-1 stops worker).
- `outPipe`: Output bounded Pipe handle receiving completed task IDs.

Returns: Number of tasks completed by this worker.

### `AudioFlowPool`

```text
class AudioFlowPool
```

Multi-core upflow worker pool coordinating parallel STFT/ISTFT, batch feature extraction, and pipe-scheduled DSP tasks.

### `AudioFlowPool.init`

```text
func AudioFlowPool.init(workers: int = 4)
```

Construct an AudioFlowPool with concurrency clamped to [1, 8].

Parameters:
- `workers`: Number of concurrent upflow threads (default 4).

### `AudioFlowPool.stft`

```text
func AudioFlowPool.stft(buf: AudioBuffer, nFft: int = 1024, hopSize: int = 256) -> Spectrogram
```

Run multi-core parallel STFT using this pool's worker count.

Parameters:
- `buf`: Input AudioBuffer.
- `nFft`: FFT size (default 1024).
- `hopSize`: Hop stride (default 256).

Returns: Complex and magnitude Spectrogram.

### `AudioFlowPool.istft`

```text
func AudioFlowPool.istft(spec: Spectrogram, hopSize: int = 0) -> AudioBuffer
```

Run multi-core parallel ISTFT using this pool's worker count.

Parameters:
- `spec`: Input Spectrogram.
- `hopSize`: Optional hop stride (default 0).

Returns: Reconstructed AudioBuffer.

### `AudioFlowPool.dispatchPipeTasks`

```text
func AudioFlowPool.dispatchPipeTasks(taskCount: int) -> int
```

Dispatch a batch of task IDs through bounded Pipes across parallel upflow workers and return completed count.

Parameters:
- `taskCount`: Number of logical tasks to coordinate across workers.

Returns: Total tasks acknowledged across output Pipe.

### `AudioFlowGroup`

```text
class AudioFlowGroup
```

Multi-stem parallel mixing coordinator backed by upflow workers over shared CMem master slices.

### `AudioFlowGroup.init`

```text
func AudioFlowGroup.init(sampleRate: int = 48000)
```

Construct an empty AudioFlowGroup for parallel multi-stem bus mixing.

Parameters:
- `sampleRate`: Master bus sample rate in Hz (default 48000).

### `AudioFlowGroup.addStem`

```text
func AudioFlowGroup.addStem(stem: AudioBuffer, gain: float = 1.0, pan: float = 0.0) -> AudioFlowGroup
```

Register an audio stem with linear gain and equal-power pan [-1.0, 1.0].

Parameters:
- `stem`: Input AudioBuffer.
- `gain`: Linear gain multiplier (default 1.0).
- `pan`: Stereo pan position in [-1.0, 1.0] (default 0.0).

Returns: This AudioFlowGroup for fluent chaining.

### `AudioFlowGroup.mixParallel`

```text
func AudioFlowGroup.mixParallel(workers: int = 4) -> AudioBuffer
```

Mix all registered stems into a stereo master bus in parallel across upflow workers.

Parameters:
- `workers`: Number of parallel worker flows (1, 2, or 4; default 4).

Returns: Stereo master AudioBuffer.

### `chunkOffsetStream`

```text
func chunkOffsetStream(totalFrames: int, blockSize: int) -> int
```

Cooperative user-space side routine yielding sequential block start frame offsets [0, blockSize, 2*blockSize, ...].

Parameters:
- `totalFrames`: Total number of frames to stream.
- `blockSize`: Chunk size in frames.

Returns: Final frame offset upon exhaustion.

### `streamProcessFile`

```text
func streamProcessFile(inputPath: str, outputPath: str, blockSize: int = 512, gain: float = 1.0, clipCeiling: float = 0.99) -> int
```

Stream an audio file from inputPath through a chunked gain/DSP processor via side-routine + Pipe scheduling into outputPath with O(blockSize) working memory.

Parameters:
- `inputPath`: Source audio file path (WAV/AU/AIFF/FLAC/.upaud).
- `outputPath`: Destination WAV file path written incrementally by AudioWriter.
- `blockSize`: Chunk frame size (default 512).
- `gain`: Linear gain applied to every streamed chunk (default 1.0).
- `clipCeiling`: Peak ceiling clamp applied to every streamed chunk (default 0.99).

Returns: Total number of frames streamed and written.

## Parallel CQT & Chunking Receivers

<a id="parallel_ext"></a>

Multi-core cqtParallel, AudioBuffer.chunks() cooperative chunking, and fluent parallel Spectrogram receivers. Source file: `src/parallel_ext.up`.

### `AudioBuffer.stftParallel`

```text
func AudioBuffer.stftParallel(nFft: int = 1024, hop: int = 256, workers: int = 4) -> Spectrogram
```

Compute multi-core parallel STFT directly on an AudioBuffer.

Parameters:
- `nFft`: FFT window length (default 1024).
- `hop`: Hop stride in samples (default 256).
- `workers`: Worker thread count (default 4).

Returns: Complex and magnitude Spectrogram.

### `Spectrogram.istftParallel`

```text
func Spectrogram.istftParallel(hop: int = 0, workers: int = 4) -> AudioBuffer
```

Reconstruct a time-domain AudioBuffer from a Spectrogram using multi-core parallel ISTFT.

Parameters:
- `hop`: Optional hop override (default 0 uses spec.hopSize).
- `workers`: Worker thread count (default 4).

Returns: Reconstructed AudioBuffer.

### `cqtBinWorker`

```text
func cqtBinWorker(sigPtr: Ptr, totalFrames: int, sr: float, hop: int, fMin: float, nBins: int, bpo: int, nFrames: int, outMagPtr: Ptr, bStart: int, bEnd: int) -> int
```

Parallel upflow worker computing Constant-Q Transform bins [bStart, bEnd) directly into raw CMem output.

Parameters:
- `sigPtr`: Raw float64 pointer to mono input samples.
- `totalFrames`: Number of audio frames.
- `sr`: Sampling rate in Hz.
- `hop`: Frame hop stride.
- `fMin`: Lowest CQT frequency in Hz.
- `nBins`: Total CQT bins.
- `bpo`: Bins per octave.
- `nFrames`: Number of output time frames.
- `outMagPtr`: Output raw float64 magnitude matrix pointer [nFrames * nBins].
- `bStart`: Inclusive starting bin index.
- `bEnd`: Exclusive ending bin index.

Returns: Number of CQT bins computed by this worker.

### `cqtParallel`

```text
func cqtParallel(buf: AudioBuffer, hopSize: int = 512, fMin: float = 32.70319566, nBins: int = 60, binsPerOctave: int = 12, workers: int = 4) -> Spectrogram
```

Compute the Constant-Q Transform (CQT) in parallel across multi-core upflow threads.

Distributes frequency bins across worker flows with zero locks and bit-exact equivalence to cqt().

Parameters:
- `buf`: Input AudioBuffer.
- `hopSize`: Frame hop stride in samples (default 512).
- `fMin`: Lowest bin frequency in Hz (default 32.703).
- `nBins`: Total number of CQT bins (default 60).
- `binsPerOctave`: Bins per octave (default 12).
- `workers`: Number of parallel worker flows (1, 2, or 4; default 4).

Returns: Constant-Q Spectrogram.

### `AudioBuffer.cqtParallel`

```text
func AudioBuffer.cqtParallel(hopSize: int = 512, fMin: float = 32.70319566, nBins: int = 60, binsPerOctave: int = 12, workers: int = 4) -> Spectrogram
```

Compute multi-core parallel Constant-Q Transform directly on an AudioBuffer.

Parameters:
- `hopSize`: Frame hop stride (default 512).
- `fMin`: Lowest frequency in Hz (default 32.703).
- `nBins`: Number of bins (default 60).
- `binsPerOctave`: Bins per octave (default 12).
- `workers`: Worker thread count (default 4).

Returns: Constant-Q Spectrogram.

## Reactive Automation & K-Weighted Metering

<a id="reactive"></a>

Watched DSP parameters (WatchParam / .stream() / .subscribe()), zipper-free linear/exponential ParamSmoother, ReactiveDspProcessor, and ITU-R BS.1770-4 K-weighted AudioMeter streams. Source file: `src/reactive.up`.

### `AudioParamStream`

```text
class AudioParamStream
```

Composable reactive stream of float64 audio parameter or metering events supporting filter, map, subscribe, and collect.

### `AudioParamStream.init`

```text
func AudioParamStream.init()
```

Initialize an empty AudioParamStream.

### `AudioParamStream.emit`

```text
func AudioParamStream.emit(v: float) -> nil
```

Emit a new float64 event synchronously to all registered subscribers.

Parameters:
- `v`: Emitted float64 value.

Returns: nil

### `AudioParamStream.subscribe`

```text
func AudioParamStream.subscribe(cb: (float) -> nil) -> AudioParamStream
```

Subscribe a callback invoked for every incoming float64 event.

Parameters:
- `cb`: Callback (float) -> nil.

Returns: This AudioParamStream for fluent chaining.

### `AudioParamStream.filter`

```text
func AudioParamStream.filter(pred: (float) -> bool) -> AudioParamStream
```

Derive a downstream AudioParamStream forwarding only values that satisfy pred.

Parameters:
- `pred`: Filter predicate (float) -> bool.

Returns: Downstream filtered AudioParamStream.

### `AudioParamStream.map`

```text
func AudioParamStream.map(f: (float) -> float) -> AudioParamStream
```

Derive a downstream AudioParamStream mapping every incoming value through f.

Parameters:
- `f`: Mapping function (float) -> float.

Returns: Downstream transformed AudioParamStream.

### `WatchParam`

```text
class WatchParam
```

Reactive watched DSP parameter mirroring up's watch / .stream() / .subscribe() dataflow pattern.

### `WatchParam.init`

```text
func WatchParam.init(name: str, initVal: float, minVal: float = -1000000000.0, maxVal: float = 1000000000.0)
```

Construct a WatchParam with name, initial value, and optional clamp bounds.

Parameters:
- `name`: Logical parameter name (e.g. "cutoffHz", "drive", "gainDb").
- `initVal`: Initial parameter value.
- `minVal`: Minimum clamped value (default -1e9).
- `maxVal`: Maximum clamped value (default 1e9).

### `WatchParam.get`

```text
func WatchParam.get() -> float
```

Read the current parameter value.

Returns: Current float64 parameter value.

### `WatchParam.set`

```text
func WatchParam.set(nextVal: float) -> nil
```

Update the parameter value and broadcast to all change listeners and downstream .stream() chains.

Parameters:
- `nextVal`: Target parameter value (clamped to [minVal, maxVal]).

Returns: nil

### `WatchParam.onChange`

```text
func WatchParam.onChange(cb: (float, float) -> nil) -> WatchParam
```

Register a (oldVal, newVal) transition subscriber on this parameter.

Parameters:
- `cb`: Callback receiving previous and new values.

Returns: This WatchParam for chaining.

### `WatchParam.stream`

```text
func WatchParam.stream() -> AudioParamStream
```

Access the reactive AudioParamStream emitted on every .set() call.

Returns: AudioParamStream for .filter(), .map(), .subscribe(), and .collect().

### `watchParam`

```text
func watchParam(name: str, initVal: float, minVal: float = -1000000000.0, maxVal: float = 1000000000.0) -> WatchParam
```

Construct a reactive WatchParam for real-time DSP parameter automation.

Parameters:
- `name`: Logical parameter name (e.g. "cutoffHz", "drive", "gainDb").
- `initVal`: Starting float64 value.
- `minVal`: Minimum bound (default -1e9).
- `maxVal`: Maximum bound (default 1e9).

Returns: Initialized WatchParam.

### `ParamSmoother`

```text
class ParamSmoother
```

Zipper-free per-sample parameter smoother supporting linear ramp and exponential one-pole modes.

### `ParamSmoother.init`

```text
func ParamSmoother.init(initVal: float, sampleRate: int = 48000, rampMs: float = 15.0, exponential: bool = false)
```

Construct a ParamSmoother initialized at initVal.

Parameters:
- `initVal`: Starting smoothed value.
- `sampleRate`: Audio sample rate in Hz (default 48000).
- `rampMs`: Smoothing time constant in milliseconds (default 15.0).
- `exponential`: Use exponential one-pole smoothing when true, linear ramp when false (default false).

### `ParamSmoother.setTarget`

```text
func ParamSmoother.setTarget(nextTarget: float) -> nil
```

Set a new target value to ramp smoothly toward over rampMs milliseconds.

Parameters:
- `nextTarget`: New target value.

Returns: nil

### `ParamSmoother.next`

```text
func ParamSmoother.next() -> float
```

Advance the smoother by 1 audio sample and return the smoothed parameter value.

Returns: Zipper-free smoothed sample value.

### `ReactiveDspProcessor`

```text
class ReactiveDspProcessor
```

Real-time reactive DSP processor binding watched cutoffHz, drive, and gainDb parameters with zipper-free smoothing.

### `ReactiveDspProcessor.init`

```text
func ReactiveDspProcessor.init(sampleRate: int = 48000, initCutoffHz: float = 1200.0, initDrive: float = 1.0, initGainDb: float = 0.0, smoothMs: float = 12.0)
```

Construct a ReactiveDspProcessor and wire WatchParam listeners directly to internal smoothers.

Parameters:
- `sampleRate`: Sampling rate in Hz (default 48000).
- `initCutoffHz`: Initial SVF lowpass cutoff in Hz (default 1200.0).
- `initDrive`: Initial saturation drive (default 1.0).
- `initGainDb`: Initial output gain in dB (default 0.0).
- `smoothMs`: Zipper-free smoothing ramp duration in ms (default 12.0).

### `ReactiveDspProcessor.processBlock`

```text
func ReactiveDspProcessor.processBlock(block: AudioBuffer) -> AudioBuffer
```

Process a single audio block applying per-sample smoothed cutoff, drive, and gain automation.

Parameters:
- `block`: Input AudioBuffer chunk.

Returns: Processed AudioBuffer chunk with zipper-free parameter transitions.

### `AudioMeter`

```text
class AudioMeter
```

Reactive real-time audio meter emitting peak dBFS, 4x true-peak dBTP, RMS dBFS, ITU-R BS.1770-4 K-weighted momentary/short-term LUFS, and onset timestamps into composable streams.

### `AudioMeter.init`

```text
func AudioMeter.init(sampleRate: int = 48000, onsetFluxThresh: float = 0.08)
```

Construct an AudioMeter bound to a sample rate with persistent BS.1770-4 K-weighting state.

Parameters:
- `sampleRate`: Sampling rate in Hz (default 48000).
- `onsetFluxThresh`: Linear RMS jump threshold triggering onsetStream events (default 0.08).

### `AudioMeter.peakStream`

```text
func AudioMeter.peakStream() -> AudioParamStream
```

Access the reactive peak level stream (dBFS per block).

Returns: AudioParamStream emitting peak dBFS values.

### `AudioMeter.truePeakStream`

```text
func AudioMeter.truePeakStream() -> AudioParamStream
```

Access the reactive 4x oversampled true-peak level stream (dBTP per block).

Returns: AudioParamStream emitting true-peak dBTP values.

### `AudioMeter.rmsStream`

```text
func AudioMeter.rmsStream() -> AudioParamStream
```

Access the reactive RMS level stream (dBFS per block).

Returns: AudioParamStream emitting RMS dBFS values.

### `AudioMeter.lufsStream`

```text
func AudioMeter.lufsStream() -> AudioParamStream
```

Access the reactive ITU-R BS.1770-4 K-weighted 400 ms momentary loudness stream (LUFS).

Returns: AudioParamStream emitting momentary K-weighted LUFS values.

### `AudioMeter.shortTermLufsStream`

```text
func AudioMeter.shortTermLufsStream() -> AudioParamStream
```

Access the reactive ITU-R BS.1770-4 K-weighted 3-second short-term loudness stream (LUFS).

Returns: AudioParamStream emitting short-term K-weighted LUFS values.

### `AudioMeter.onsetStream`

```text
func AudioMeter.onsetStream() -> AudioParamStream
```

Access the reactive transient onset stream (timestamps in seconds).

Returns: AudioParamStream emitting onset times in seconds.

### `AudioMeter.feed`

```text
func AudioMeter.feed(block: AudioBuffer) -> nil
```

Feed a single audio block into the meter, broadcasting peak, true-peak, RMS, K-weighted LUFS, and onset events.

Parameters:
- `block`: AudioBuffer block to measure.

Returns: nil

### `AudioMeter.analyzeBuffer`

```text
func AudioMeter.analyzeBuffer(buf: AudioBuffer, blockSize: int = 512) -> int
```

Feed an entire AudioBuffer into this meter block-by-block with continuous K-weighting state.

Parameters:
- `buf`: Input AudioBuffer.
- `blockSize`: Block frame size (default 512).

Returns: Total blocks metered.
