# up.audio Examples

Every folder below is a self-contained runnable example compiled natively with `up run -O3`, with codec size charts rendered via [`up.plot`](https://github.com/KennethanCeyer/up.plot) ([plot.uplang.dev](https://plot.uplang.dev)).

## Setup

Install the example package dependencies (`up.plot`) once before running the examples:

```bash
(cd examples && up pkg install)
```

## Gallery

| Example | Description | Run Command |
| --- | --- | --- |
| [FM Polyphonic Chords](./01_fm_chords/) | 2 operator FM chord progression through chorus, Schroeder reverb, and soft limiter. | `up run -O3 examples/01_fm_chords/main.up` |
| [Karplus-Strong Pluck](./02_karplus_pluck/) | Physical modeling plucked acoustic arpeggio panned across a stereo mixer with delay and reverb. | `up run -O3 examples/02_karplus_pluck/main.up` |
| [Moog Ladder Synth](./03_moog_synth/) | Detuned PolyBLEP sawtooth bassline filtered with a resonant 4 pole Moog ladder lowpass. | `up run -O3 examples/03_moog_synth/main.up` |
| [Studio FX Chain](./04_studio_fx_chain/) | Dry vs wet comparison running 3 band parametric EQ, flanger, reverb, and soft limiter. | `up run -O3 examples/04_studio_fx_chain/main.up` |
| [Spectral Analysis](./05_spectral_analysis/) | STFT, 40 band Mel spectrogram SVG rendering, 13 coefficient MFCC, and YIN pitch tracking. | `up run -O3 examples/05_spectral_analysis/main.up` |
| [Codecs and Mixer](./06_codecs_and_mixer/) | Multi-track AudioMixer bounce exported to WAV PCM16, WAV Float32, Sun AU, and lossless `.upaud`, charted with `up.plot`. | `up run -O3 examples/06_codecs_and_mixer/main.up` |
