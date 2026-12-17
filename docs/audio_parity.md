# up.audio 1:1 API Parity Matrix & Architecture Audit

This document tracks 1:1 feature parity between `up.audio` and 5 reference audio ecosystems: `librosa`, `torchaudio`, `scipy.signal`, JUCE, and Web Audio API, alongside the 5 `up`-native architectural pillars built directly into the library.

## 5 `up`-Native Architectural Pillars

| Pillar | `up.audio` API | What It Delivers | Measured Benchmark (`-O3`) |
| --- | --- | --- | --- |
| 1. Type Receiver Extensions | `samples.toAudio()`, `buf.highpass(80.0).compress().reverb().limiter(-1.0).normalizeLufs(-14.0).save("out.wav")`, `buf.encodeWav()`, `buf.encodeFlac()`, `buf.stft().toMel().toDb()`, `spec.istft()`, `buf.toNdArray()` | Fluent method chaining across `AudioBuffer`, `Spectrogram`, `[float]`, and `AudioArray` while keeping all procedural free functions (`decodeAudio`, `loadAudio`) backward compatible | Zero runtime wrapper overhead |
| 2. Modular `AudioGraph` & Builder Ergonomics | `audioGraph(48000, 2, (g: AudioGraph) => { ... })` with `addOscillator`, `addSampler`, `addBiquad`, `addSvf`, `addParametricEq`, `addGain`, `addPanner`, `addDelay`, `addReverb`, `addCompressor`, `addLimiter`, `addAnalyzer`, `connect`, `render` | DAG audio routing with multi-source fan-in summing and live `AnalyzerSnapshot` reporting | 0 bytes leaked under strict malloc tracking |
| 3. `upflow` Parallelism & Streaming | `AudioFlowPool`, `AudioFlowGroup`, `stftParallel`, `istftParallel`, `cqtParallel`, `batchExtractMfcc`, `batchExtractMel`, `batchExtractPitch`, `mixParallel`, plus `side func chunkOffsetStream`, `buf.chunks(512)`, and `streamProcessFile` (`AudioReader` + `Pipe` + `AudioWriter`) | Real multi-core OS threads via `up`/`down` + scope-owned `CMem`/`Ptr`, plus O(blockSize) cooperative streaming without full-file memory blowup | `cqtParallel` (60 bins, 4 workers): **36 ms vs 153 ms** (**4.25x faster**, max diff `0.0`) |
| 4. Lazy Block-Fused DSP Pipelines | `buf.lazy(512).gain(...).highpass(...).lowpass(...).peaking(...).waveshaper(...).compress(...).delay(...).reverb(...).limiter(-1.0).collect()` | Fuses chained processors into 1 cache-resident block pass with 0 intermediate full-length `AudioBuffer` allocations | 7 stage mastering chain (10 s @ 48 kHz): **83 ms vs 277 ms** (**3.34x faster**, 0 vs 7 intermediate full buffers) |
| 5. Reactive Automation & Metering | `watchParam("cutoffHz", 1200.0)` + `.stream().filter().map().subscribe().collect()`, linear/exponential `ParamSmoother`, `ReactiveDspProcessor`, `AudioMeter` (`peakStream`, `rmsStream`, `lufsStream`, `onsetStream`) | Zipper-free per-sample parameter sweeps and composable live metering pipelines | 0 bytes leaked (cycle-free closure binding) |

Reproduce the architectural benchmarks locally with:

```sh
up run -O3 benchmarks/bench_architecture.up
```

## 1. Spectral Analysis, Reconstruction & MIR (`librosa` / `torchaudio`)

| Capability | `librosa` / `torchaudio` | `up.audio` API | Status |
| --- | --- | --- | --- |
| Window functions | `scipy.signal.get_window` / `torch.hann_window` | `windowHann`, `windowHamming`, `windowBlackman`, `windowKaiser` | Complete |
| Complex STFT | `librosa.stft` / `torchaudio.transforms.Spectrogram` | `stft`, `buf.stft()`, `stftParallel`, `buf.stftParallel()` | Complete |
| Overlap-add ISTFT (COLA) | `librosa.istft` / `torchaudio.transforms.InverseSpectrogram` | `istft`, `spec.istft()`, `istftParallel`, `spec.istftParallel()` | Complete (< 1e-10 interior RMSE) |
| Phase reconstruction | `librosa.griffinlim` / `torchaudio.transforms.GriffinLim` | `griffinLim`, `spec.griffinLim()` (Fast Perraudin momentum) | Complete |
| Constant-Q Transform | `librosa.cqt` | `cqt`, `buf.cqt()`, `cqtParallel`, `buf.cqtParallel()` | Complete |
| Chromagram | `librosa.feature.chroma_stft` | `chromaStft`, `buf.chromaStft()` | Complete |
| Mel filterbank (Slaney + HTK) | `librosa.filters.mel` / `torchaudio.functional.melscale_fbanks` | `melFilterbank(sr, nFft, nMels, fMin, fMax, htk)`, `spec.toMel()` | Complete |
| Mel spectrogram | `librosa.feature.melspectrogram` | `melSpectrogram`, `buf.melSpectrogram()`, `spec.toMel().toDb()` | Complete |
| MFCC + Delta + Delta-Delta | `librosa.feature.mfcc`, `librosa.feature.delta` | `mfcc`, `buf.mfcc()`, `mfccDelta`, `mfccDeltaDelta` | Complete |
| Power / Amplitude dB scaling | `power_to_db`, `amplitude_to_db`, `db_to_power`, `db_to_amplitude` | `powerToDb`, `amplitudeToDb`, `dbToPower`, `dbToAmplitude`, `spec.toDb()`, `spec.fromDb()` | Complete |
| Spectral descriptors | `spectral_centroid`, `spectral_bandwidth`, `spectral_contrast`, `spectral_flatness`, `spectral_rolloff` | `spectralCentroid`, `spectralBandwidth`, `spectralContrast`, `spectralFlatness`, `spectralRolloff`, `spectralFlux` | Complete |
| Onset detection | `librosa.onset.onset_strength`, `librosa.onset.onset_detect` | `onsetStrength`, `onsetDetect`, `detectOnsets` | Complete |
| Tempo & Beat tracking | `librosa.feature.tempo`, `librosa.beat.beat_track` | `tempo`, `buf.tempo()`, `beatTrack`, `buf.beatTrack()` | Complete |
| Harmonic-Percussive Separation | `librosa.effects.hpss` | `hpss`, `buf.hpss()` (median filter + Wiener soft mask + ISTFT) | Complete |
| Time stretch & Pitch shift | `librosa.effects.time_stretch`, `librosa.effects.pitch_shift` | `timeStretch`, `buf.timeStretch()`, `pitchShift`, `buf.pitchShift()` | Complete |
| Pitch tracking (YIN / pYIN) | `librosa.yin`, `librosa.pyin` | `yin`, `buf.yin()`, `pyin`, `buf.pyin()`, `pitchEstimateYin`, `detectPitchAutocorr` | Complete |
| Voice Activity & Silence Split | `torchaudio.functional.vad`, `librosa.effects.split` | `vad`, `splitSilence`, `buf.splitSilence()`, `buf.trimSilence()` | Complete |
| Pre/De-emphasis & Quality Metrics | `librosa.effects.preemphasis`, `deemphasis` | `preEmphasis`, `deEmphasis`, `snrDb`, `thdPercent`, `zeroCrossingRate` | Complete |

## 2. Scientific Filter Design & Signal Processing (`scipy.signal`)

| Capability | `scipy.signal` | `up.audio` API | Status |
| --- | --- | --- | --- |
| Butterworth IIR (LP/HP/BP/BS) | `scipy.signal.butter(..., output='sos')` | `butterworth(order, cutoffHz, sr, ftype, highHz)` | Complete |
| Chebyshev Type I IIR | `scipy.signal.cheby1(..., output='sos')` | `chebyshev1(order, rippleDb, cutoffHz, sr, ftype, highHz)` | Complete |
| Chebyshev Type II IIR | `scipy.signal.cheby2(..., output='sos')` | `chebyshev2(order, stopAttenDb, cutoffHz, sr, ftype, highHz)` | Complete |
| Bessel-Thomson IIR | `scipy.signal.bessel(..., output='sos')` | `bessel(order, cutoffHz, sr, ftype, highHz)` | Complete |
| Elliptic (Cauer) IIR | `scipy.signal.ellip(..., output='sos')` | `elliptic(order, rippleDb, stopAttenDb, cutoffHz, sr, ftype, highHz)` | Complete |
| Forward & Zero-Phase SOS | `scipy.signal.sosfilt`, `scipy.signal.sosfiltfilt` | `sosfilt`, `buf.sosfilt()`, `sosfiltfilt`, `buf.sosfiltfilt()` | Complete |
| General rational IIR/FIR | `scipy.signal.lfilter` | `lfilter(b, a, buf)`, `buf.lfilter(b, a)` | Complete |
| Windowed-sinc FIR design | `scipy.signal.firwin` | `firwin(taps, cutoffHz, sr, window, passZero, highHz, kaiserBeta)` | Complete |
| Analytic signal & envelope | `scipy.signal.hilbert` | `hilbert(buf)`, `buf.hilbert()` (`envelope`, `phase`, `instantaneousFrequency`) | Complete |
| Direct & Partitioned FFT Convolution | `scipy.signal.convolve`, `scipy.signal.fftconvolve` | `convolve(a, b, mode)`, `fftConvolve(buf, ir, blockSize)`, `buf.fftConvolve()` | Complete |
| Decimation & Polyphase Resampling | `scipy.signal.decimate`, `scipy.signal.resample_poly` | `decimate`, `resamplePoly`, `resampleSinc`, `resampleLinear` | Complete |
| Detrend & Correlation | `scipy.signal.detrend`, `scipy.signal.correlate` | `detrend`, `autocorrelate`, `crossCorrelate` | Complete |

## 3. Studio FX, Dynamics & Synthesis (JUCE / Web Audio API)

| Capability | JUCE / Web Audio API | `up.audio` API | Status |
| --- | --- | --- | --- |
| Biquad & Zero-Delay-Feedback SVF | `BiquadFilterNode`, `juce::dsp::StateVariableTPTFilter` | `BiquadFilter`, `SvfFilter` (LP/HP/BP/Notch/Peak/Allpass), `moogLadderLowpass` | Complete |
| Multi-band Parametric EQ | `juce::dsp::ProcessorChain` + EQ bands | `ParametricEq`, `eqThreeBand` | Complete |
| Compressor (RMS/Peak, Knee, Lookahead, Sidechain) | `DynamicsCompressorNode`, `juce::dsp::Compressor` | `Compressor`, `fxCompressor`, `buf.compress()`, `buf.compressSidechain()` | Complete |
| Multiband Compressor | 3 band mastering dynamics | `MultibandCompressor`, `buf.multibandCompress()` | Complete |
| True-Peak Lookahead Limiter | `juce::dsp::Limiter` | `Limiter` (4x cubic inter-sample peak), `fxLimiter`, `fxSoftLimiter`, `buf.limiter()` | Complete |
| Noise Gate & De-Esser | `juce::dsp::NoiseGate`, vocal sibilance suppressor | `NoiseGate`, `buf.noiseGate()`, `DeEsser`, `buf.deEsser()` | Complete |
| Modulation FX | `juce::dsp::Chorus`, `juce::dsp::Phaser`, flanger | `fxChorus`, `fxFlanger`, `fxPhaser`, `buf.chorus()`, `buf.flanger()`, `buf.phaser()` | Complete |
| Spatial & Nonlinear FX | `StereoPannerNode`, `WaveShaperNode` | `fxStereoWidener` (M/S), `fxWaveshaper`, `fxTubeSaturation`, `fxDistortion`, `fxBitcrush` | Complete |
| Algorithmic & Convolution Reverb | `juce::dsp::Reverb`, `ConvolverNode` | `fxReverb`, `FdnReverb` (4x4 Hadamard), `ConvolutionReverb`, `buf.fdnReverb()`, `buf.convolutionReverb()` | Complete |
| Envelopes & LFO Matrix | `juce::ADSR`, Web Audio `AudioParam` automation | `AdsrEnvelope`, `AhdsrEnvelope`, `Lfo`, `WatchParam`, `ParamSmoother` | Complete |
| Synthesizers & Musical Theory | `OscillatorNode`, wavetable/FM/additive/granular/KS | `oscSine/Saw/Square/Triangle/Fm/Wavetable`, `WavetableSynth`, `FmSynth`, `AdditiveSynth`, `GranularSynth`, `KarplusStrong`, `midiToFreq`, `freqToMidi`, `scaleNotes`, `chordNotes`, `bpmToMs`, `noteDurationSec` | Complete |

## 4. Codecs, Broadcast Loudness & Interop

| Capability | Reference Standard / Peer | `up.audio` API | Status |
| --- | --- | --- | --- |
| WAV PCM 8 / 16 / 24 bit + IEEE 32 bit float | `scipy.io.wavfile`, `libsndfile`, `hound` | `wavEncode8`, `wavEncode16`, `wavEncode24`, `wavEncodeF32`, `wavDecode`, `buf.encodeWav()` | Complete (pure `up`) |
| AIFF 16 bit PCM | Apple AIFF / `libsndfile` | `aiffEncode16`, `aiffDecode`, `saveAiff`, `loadAiff` | Complete (pure `up`) |
| Sun/NeXT AU 16 bit PCM | Sun/NeXT `.au` | `auEncode16`, `auDecode`, `saveAu`, `loadAu` | Complete (pure `up`) |
| FLAC Lossless (RFC 9639) | `libsndfile` / `libFLAC` | `flacEncode`, `flacDecode`, `saveFlac`, `loadFlac` (CRC-8, CRC-16, fixed/LPC, Rice) | Complete (pure `up`) |
| `.upaud` Native Lossless | `up.audio` delta + zlib container | `upaudEncode`, `upaudDecode`, `saveUpaud`, `loadUpaud` | Complete (pure `up`) |
| Unified Auto-Detect I/O & Streaming | `soundfile.read` / `torchaudio.load` | `decodeAudio`, `loadAudio`, `saveAudio`, `buf.save(path)`, `buf.encodeWav()`, `buf.encodeFlac()`, `AudioReader`, `AudioWriter` | Complete |
| Lossy Codecs (OGG/Vorbis, MP3) | `libvorbis` / `lame` / `ffmpeg` | External FFI / system decoder scope (pure `up` prioritizes deterministic lossless PCM/FLAC/AU/AIFF/WAV codecs with zero binary dependencies) | Documented scope |
| ITU-R BS.1770-4 / EBU R128 Loudness | `pyloudnorm` / EBU R128 | `measureLoudness`, `buf.measureLoudness()`, `buf.lufs()`, `buf.truePeakDb()`, `buf.normalizeLufs(-14.0)` | Complete |
| `up.num` `NdArray` Interop | `numpy.ndarray` / `torch.Tensor` | `AudioArray`, `buf.toNdArray()`, `arr.toAudio()` | Complete |

## `up` Compiler & Runtime Engineering Notes

During this overhaul (tested on `up 0.2.0` and `up 0.3.0`), 5 concrete compiler/runtime behaviors were verified and cleanly handled:

1. **Sendable thread boundaries in `upflow`**: `up worker(...)` enforces `Sendable` parameters and return types (`List<T>` cannot cross thread boundaries directly). `src/parallel.up` marshals buffers cleanly via scope-owned `CMem` (`c.alloc` / `Ptr`) and coordinates workers via `import pipe`, while copying read-only tables once into thread-local `List<float>` inside workers for full LLVM vectorization speed.
2. **Closure capture of mutable scalars**: Mutating a captured primitive local (`count += 1`) inside a closure emits invalid LLVM IR in `up 0.2.0`/`0.3.0`. Capturing a `List<T>` or class instance (e.g. `log.push(val)` or `smoother.setTarget(v)`) compiles cleanly with 0 leaks.
3. **Reference cycles under deterministic RC**: Because `up` uses deterministic reference counting without a tracing GC, subscribing a closure inside `class.init` that captures `this` creates a reference cycle. `ReactiveDspProcessor` captures only its leaf `ParamSmoother` handles (`cs`, `ds`, `gs`) instead of `this`, guaranteeing **0 leaked bytes** under `UP_LEAK_STRICT=1`.
4. **Reserved `side` keyword & `watch` keyword**: `side` is reserved for cooperative stackful coroutines (`side func` / `side fn()`), so M/S processing names the side channel `sideSig`. Because the `watch` statement keyword is not yet parsed in the self-hosted compiler, `WatchParam` + `AudioParamStream` provides the full `.stream().filter().map().subscribe().collect()` reactive programming model today.
5. **Runtime `pipe.close()` descriptor retention**: `pipe.close(handle)` marks the runtime pipe closed without freeing its 160-byte internal descriptor table entry; all non-pipe allocations across `audio_test.up`, `parity_test.up`, `stftParallel`, `istftParallel`, `cqtParallel`, `chunks()`, `AudioGraph`, `DspChain`, and `WatchParam` pass `UP_LEAK_STRICT=1` with **0 leaked bytes**.
6. **Multi-package builtin receiver isolation (`loader.up`)**: In `up 0.2.0`/`0.3.0`, `loaderExtractTopDecls` records the token immediately following `func` as a package-owned symbol without checking for a receiver `.`, so defining `func List<float>.toAudio(...)`, `func Bytes.decodeAudio()`, or `func str.loadAudio()` causes multi-package isolation (when importing both `up.audio` and `up.plot`) to mangle builtin `List`/`Bytes`/`str` tokens. Using `func [float].toAudio(...)` (bracket syntax avoids `TokKind.Ident`) and keeping `decodeAudio(bytes)` / `loadAudio(path)` as free functions plus `AudioBuffer.save` / `AudioBuffer.encodeWav` / `AudioBuffer.encodeFlac` completely avoids this collision across multi-package builds.
