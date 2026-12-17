#!/usr/bin/env python3
"""
Fair DSP Peer-Library Benchmark: SciPy (scipy.signal + scipy.io.wavfile + NumPy)
and librosa (+ soundfile I/O backend).

Runs ALL 6 workloads in SciPy/NumPy and all librosa-native spectral & I/O
workloads (STFT 1024, 40-band Mel Spectrogram, WAV PCM16 I/O via soundfile/librosa.load),
with 3 warmup runs + 9 timed iterations and verified output checksums.
"""

import io
import json
import math
import os
import statistics
import time

# Single-threaded BLAS/OpenMP for apples-to-apples single-thread DSP parity
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("NUMEXPR_NUM_THREADS", "1")

import numpy as np
import scipy
from scipy import signal as sp_signal
from scipy.io import wavfile as sp_wavfile

HAS_LIBROSA = False
HAS_SOUNDFILE = False
try:
    import librosa
    HAS_LIBROSA = True
except Exception:
    librosa = None

try:
    import soundfile as sf
    HAS_SOUNDFILE = True
except Exception:
    sf = None

AUDIO_PI = 3.141592653589793
AUDIO_TAU = 6.283185307179586


def make_signal(n: int, sr: int) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / float(sr)
    return (
        0.5 * np.sin(AUDIO_TAU * 440.0 * t)
        + 0.3 * np.sin(AUDIO_TAU * 1760.0 * t)
        + 0.2 * np.cos(AUDIO_TAU * 3520.0 * t)
    )


def rbj_lowpass_sos(cutoff_hz: float, q: float, sr: int) -> np.ndarray:
    w0 = AUDIO_TAU * cutoff_hz / float(sr)
    cw = math.cos(w0)
    alpha = math.sin(w0) / (2.0 * max(0.05, q))
    inv = 1.0 / (1.0 + alpha)
    b0 = 0.5 * (1.0 - cw) * inv
    b1 = (1.0 - cw) * inv
    b2 = 0.5 * (1.0 - cw) * inv
    a1 = (-2.0 * cw) * inv
    a2 = (1.0 - alpha) * inv
    return np.array([[b0, b1, b2, 1.0, a1, a2]], dtype=np.float64)


def fir_lowpass_kernel(cutoff_hz: float, sr: int, taps: int) -> np.ndarray:
    m = taps + 1 if taps % 2 == 0 else taps
    fc = cutoff_hz / float(sr)
    half = m // 2
    idx = np.arange(m, dtype=np.float64)
    n = idx - float(half)
    sinc = np.where(np.abs(n) > 1e-9, np.sin(AUDIO_TAU * fc * n) / (AUDIO_PI * np.where(np.abs(n) > 1e-9, n, 1.0)), 2.0 * fc)
    win = 0.54 - 0.46 * np.cos(AUDIO_TAU * idx / float(m - 1))
    k = sinc * win
    return k / np.sum(k)


def hann_sym(n: int) -> np.ndarray:
    idx = np.arange(n, dtype=np.float64)
    return 0.5 * (1.0 - np.cos(AUDIO_TAU * idx / float(n - 1)))


def build_mel_filterbank_htk(sr: int, n_fft: int, n_mels: int) -> np.ndarray:
    bins = n_fft // 2 + 1
    mel_min = 2595.0 * math.log10(1.0 + 0.0 / 700.0)
    mel_max = 2595.0 * math.log10(1.0 + (sr * 0.5) / 700.0)
    pts = []
    for i in range(n_mels + 2):
        m = mel_min + (mel_max - mel_min) * float(i) / float(n_mels + 1)
        hz = 700.0 * (10.0 ** (m / 2595.0) - 1.0)
        p = int(math.floor((n_fft + 1) * hz / float(sr)))
        pts.append(min(max(p, 0), bins - 1))
    fb = np.zeros((n_mels, bins), dtype=np.float64)
    for m in range(n_mels):
        b_l, b_c, b_r = pts[m], pts[m + 1], pts[m + 2]
        d1 = max(1, b_c - b_l)
        for b in range(b_l, b_c):
            fb[m, b] += float(b - b_l) / float(d1)
        d2 = max(1, b_r - b_c)
        for b in range(b_c, b_r + 1):
            fb[m, b] += float(b_r - b) / float(d2)
    return fb


def synth_fm_karplus_scipy(notes, sr: int):
    # Vectorized NumPy 4-voice polyphonic FM chord (1.0 s)
    dur = 1.0
    n = int(round(dur * sr))
    fsr = float(sr)
    t = np.arange(n, dtype=np.float64) / fsr
    scale = 0.8 / float(len(notes))
    mod_ratio = 2.0
    mod_index = 2.5
    mod_env = np.exp(-3.0 * t / max(0.05, dur))

    a_n = max(1, int(round(0.015 * fsr)))
    d_n = max(1, int(round(0.15 * fsr)))
    r_n = max(1, int(round(0.25 * fsr)))
    r_start = max(a_n + d_n, n - r_n)
    sustain = 0.65

    adsr = np.full(n, sustain, dtype=np.float64)
    adsr[:a_n] = np.arange(a_n, dtype=np.float64) / float(a_n)
    adsr[a_n : a_n + d_n] = 1.0 - (1.0 - sustain) * (np.arange(d_n, dtype=np.float64) / float(d_n))
    r_len = max(1, n - r_start)
    adsr[r_start:] = sustain * (1.0 - np.arange(n - r_start, dtype=np.float64) / float(r_len))

    fm = np.zeros(n, dtype=np.float64)
    for note in notes:
        hz = 440.0 * (2.0 ** ((note - 69.0) / 12.0))
        mod = (mod_index * mod_env) * np.sin(AUDIO_TAU * (hz * mod_ratio) * t)
        fm += (scale * adsr) * np.sin(AUDIO_TAU * hz * t + mod)

    # Exact Karplus-Strong plucked string via C-accelerated scipy.signal.lfilter:
    # y[i] = h * y[i - D] + h * y[i - D + 1] for all i >= D
    freq = 220.0
    decay = 0.996
    delay_len = max(2, int(round(fsr / max(20.0, freq))))
    half_decay = 0.5 * decay
    ring = np.empty(delay_len, dtype=np.float64)
    st = 42 + 918273
    for i in range(delay_len):
        st = (st * 1103515245 + 12345) & 2147483647
        ring[i] = float(st) / 1073741824.0 - 1.0

    a = np.zeros(delay_len + 1, dtype=np.float64)
    a[0] = 1.0
    a[delay_len - 1] = -half_decay
    a[delay_len] = -half_decay
    x = np.zeros(n, dtype=np.float64)
    x[:delay_len] = ring
    x[delay_len - 1] -= half_decay * ring[0]
    ks = sp_signal.lfilter([1.0], a, x)
    return fm, ks


def wav_scipy_roundtrip(sig: np.ndarray, sr: int) -> np.ndarray:
    bio = io.BytesIO()
    pcm = np.rint(np.clip(sig, -1.0, 1.0) * 32767.0).astype(np.int16)
    sp_wavfile.write(bio, sr, pcm)
    bio.seek(0)
    _, raw = sp_wavfile.read(bio)
    return raw.astype(np.float64) * (1.0 / 32768.0)


def bench(fn, checksum_fn, warmup=3, runs=9):
    last = None
    for _ in range(warmup):
        last = fn()
    times = []
    for _ in range(runs):
        t0 = time.perf_counter()
        last = fn()
        times.append((time.perf_counter() - t0) * 1000.0)
    chk = float(checksum_fn(last))
    times_sorted = sorted(times)
    med = times_sorted[len(times_sorted) // 2]
    p95 = times_sorted[min(len(times_sorted) - 1, math.ceil(len(times_sorted) * 0.95) - 1)]
    return {
        "checksum": round(chk, 6),
        "medianMs": round(med, 4),
        "p95Ms": round(p95, 4),
        "timesMs": [round(t, 4) for t in times],
        "runs": runs,
    }


def main():
    sr = 44100
    warmup = 3
    runs = 9

    sig262k = make_signal(262144, sr)
    sig65k = make_signal(65536, sr)
    sos_lp = rbj_lowpass_sos(1200.0, 0.707, sr)
    fir_k = fir_lowpass_kernel(2400.0, sr, 65)
    win = hann_sym(1024)
    win_sum = float(np.sum(win))
    mel_fb = build_mel_filterbank_htk(sr, 1024, 40)
    mel_fb_scaled = mel_fb * (win_sum * win_sum)
    notes = [60.0, 64.0, 67.0, 71.0]

    scipy_res = {}

    # 1. Biquad IIR
    scipy_res["biquad_lowpass"] = bench(
        lambda: sp_signal.sosfilt(sos_lp, sig262k),
        lambda out: np.sum(np.abs(out)),
        warmup,
        runs,
    )

    # 2. 64th-order (65-tap) Linear-Phase FIR
    scipy_res["fir_64tap"] = bench(
        lambda: sp_signal.convolve(sig65k, fir_k, mode="same", method="auto"),
        lambda out: np.sum(np.abs(out)),
        warmup,
        runs,
    )

    # 3. STFT 1024 (253 frames x 513 bins, scaling="spectrum" -> multiply checksum by win_sum outside timing)
    def run_scipy_stft():
        _, _, zxx = sp_signal.stft(
            sig65k,
            fs=sr,
            window=win,
            nperseg=1024,
            noverlap=768,
            boundary=None,
            padded=False,
            detrend=False,
            scaling="spectrum",
        )
        return np.abs(zxx)

    scipy_res["stft_1024"] = bench(
        run_scipy_stft,
        lambda mag: np.sum(mag) * win_sum,
        warmup,
        runs,
    )

    # 4. 40-band Log Mel Spectrogram
    def run_scipy_mel():
        _, _, zxx = sp_signal.stft(
            sig65k,
            fs=sr,
            window=win,
            nperseg=1024,
            noverlap=768,
            boundary=None,
            padded=False,
            detrend=False,
            scaling="spectrum",
        )
        power = zxx.real * zxx.real + zxx.imag * zxx.imag
        return np.log(mel_fb_scaled @ power + 1e-10)

    scipy_res["mel_spectrogram"] = bench(
        run_scipy_mel,
        lambda mel: np.sum(np.abs(mel)),
        warmup,
        runs,
    )

    # 5. FM Chord + Karplus-Strong
    scipy_res["synth_fm_ks"] = bench(
        lambda: synth_fm_karplus_scipy(notes, sr),
        lambda pair: np.sum(np.abs(pair[0])) + np.sum(np.abs(pair[1])),
        warmup,
        runs,
    )

    # 6. WAV PCM16 Encode + Decode
    scipy_res["wav_16bit_io"] = bench(
        lambda: wav_scipy_roundtrip(sig262k, sr),
        lambda dec: np.sum(np.abs(dec)),
        warmup,
        runs,
    )

    librosa_res = {}
    librosa_ver = ""
    soundfile_ver = ""
    wav_io_mode = ""

    if HAS_LIBROSA:
        librosa_ver = librosa.__version__

        # STFT 1024 via librosa.stft
        librosa_res["stft_1024"] = bench(
            lambda: np.abs(
                librosa.stft(
                    sig65k,
                    n_fft=1024,
                    hop_length=256,
                    win_length=1024,
                    window=win,
                    center=False,
                    dtype=np.complex128,
                )
            ),
            lambda mag: np.sum(mag),
            warmup,
            runs,
        )

        # 40-band Log Mel Spectrogram via librosa.feature.melspectrogram (HTK scale, unnormalized triangles)
        def run_librosa_mel():
            s = librosa.feature.melspectrogram(
                y=sig65k,
                sr=sr,
                n_fft=1024,
                hop_length=256,
                win_length=1024,
                window=win,
                center=False,
                power=2.0,
                n_mels=40,
                htk=True,
                norm=None,
            )
            assert s.shape == (40, 253), f"Unexpected librosa mel shape: {s.shape}"
            return np.log(s + 1e-10)

        librosa_res["mel_spectrogram"] = bench(
            run_librosa_mel,
            lambda mel: np.sum(np.abs(mel)),
            warmup,
            runs,
        )

    if HAS_SOUNDFILE:
        soundfile_ver = sf.__version__
        # Probe whether librosa.load accepts BytesIO directly; otherwise use soundfile.read (librosa's backend)
        use_librosa_load = False
        if HAS_LIBROSA:
            try:
                probe = io.BytesIO()
                sf.write(probe, sig262k[:1024], sr, format="WAV", subtype="PCM_16")
                probe.seek(0)
                y_p, _ = librosa.load(probe, sr=None, mono=False, dtype=np.float64)
                if len(y_p) == 1024:
                    use_librosa_load = True
            except Exception:
                use_librosa_load = False

        wav_io_mode = "librosa.load + soundfile" if use_librosa_load else "soundfile"

        def run_sf_wav():
            bio = io.BytesIO()
            sf.write(bio, sig262k, sr, format="WAV", subtype="PCM_16")
            bio.seek(0)
            if use_librosa_load:
                y, _ = librosa.load(bio, sr=None, mono=False, dtype=np.float64)
                return y
            y, _ = sf.read(bio, dtype="float64")
            return y

        librosa_res["wav_16bit_io"] = bench(
            run_sf_wav,
            lambda dec: np.sum(np.abs(dec)),
            warmup,
            runs,
        )

    payload = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "librosa": librosa_ver,
            "soundfile": soundfile_ver,
            "wavIoMode": wav_io_mode,
        },
        "scipy": scipy_res,
        "librosa": librosa_res,
    }
    print(json.dumps(payload, indent=2))


if __name__ == "__main__":
    main()
