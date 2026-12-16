#!/usr/bin/env python3
"""Pure Python 3.12 baseline matching benchmarks/bench_audio.up algorithms."""
import math
import struct
import time

PI = math.pi
TAU = 2.0 * math.pi


def bench_line(bid: str, iters: int, total_us: float, samples: int, frames: int, audio_sec: float) -> None:
    avg_us = total_us / iters
    avg_ms = avg_us / 1000.0
    msps = samples / avg_us if avg_us > 0 else 0.0
    us_frame = avg_us / frames if frames > 0 else 0.0
    rtf = (audio_sec * 1e6) / avg_us if avg_us > 0 and audio_sec > 0 else 0.0
    print(f"RESULT {bid} avg_ms={avg_ms:.4f} msps={msps:.3f} us_frame={us_frame:.2f} rtf={rtf:.2f} iters={iters}")


def gen_fm(n: int, carrier: float, mod_ratio: float, mod_index: float, dur: float, sr: int, amp: float) -> list[float]:
    mod_hz = carrier * mod_ratio
    inv_sr = 1.0 / sr
    out = [0.0] * n
    sin = math.sin
    exp = math.exp
    for i in range(n):
        t = i * inv_sr
        env = exp(-3.0 * t / dur)
        mod = mod_index * env * sin(TAU * mod_hz * t)
        out[i] = amp * sin(TAU * carrier * t + mod)
    return out


def fft_inplace(re: list[float], im: list[float]) -> None:
    n = len(re)
    j = 0
    for i in range(1, n):
        bit = n >> 1
        while j & bit:
            j ^= bit
            bit >>= 1
        j ^= bit
        if i < j:
            re[i], re[j] = re[j], re[i]
            im[i], im[j] = im[j], im[i]
    sz = 2
    cos = math.cos
    sin = math.sin
    while sz <= n:
        half = sz >> 1
        ang = -TAU / sz
        wl_re = cos(ang)
        wl_im = sin(ang)
        for i in range(0, n, sz):
            w_re = 1.0
            w_im = 0.0
            for k in range(half):
                ur = re[i + k]
                ui = im[i + k]
                vr = re[i + k + half]
                vi = im[i + k + half]
                tr = w_re * vr - w_im * vi
                ti = w_re * vi + w_im * vr
                re[i + k] = ur + tr
                im[i + k] = ui + ti
                re[i + k + half] = ur - tr
                im[i + k + half] = ui - ti
                nr = w_re * wl_re - w_im * wl_im
                w_im = w_re * wl_im + w_im * wl_re
                w_re = nr
        sz <<= 1


def run_biquad(inp: list[float], b0: float, b1: float, b2: float, a1: float, a2: float) -> list[float]:
    n = len(inp)
    out = [0.0] * n
    z1 = 0.0
    z2 = 0.0
    for i in range(n):
        x = inp[i]
        y = b0 * x + z1
        z1 = b1 * x - a1 * y + z2
        z2 = b2 * x - a2 * y
        out[i] = y
    return out


def run_fir(inp: list[float], kern: list[float]) -> list[float]:
    n = len(inp)
    m = len(kern)
    half = m // 2
    out = [0.0] * n
    for f in range(n):
        acc = 0.0
        for j in range(m):
            sf = f + j - half
            if 0 <= sf < n:
                acc += inp[sf] * kern[j]
        out[f] = acc
    return out


def run_stft(inp: list[float], nfft: int, hop: int, win: list[float]) -> list[list[float]]:
    n = len(inp)
    nframes = (n - nfft) // hop + 1
    bins = nfft // 2 + 1
    sqrt = math.sqrt
    res = []
    for fi in range(nframes):
        st = fi * hop
        re = [inp[st + k] * win[k] if st + k < n else 0.0 for k in range(nfft)]
        im = [0.0] * nfft
        fft_inplace(re, im)
        res.append([sqrt(re[b] * re[b] + im[b] * im[b]) for b in range(bins)])
    return res


def run_karplus(n: int, freq: float, sr: int, decay: float, seed: int) -> list[float]:
    dlen = max(2, round(sr / freq))
    ring = [0.0] * dlen
    st = seed + 918273
    for i in range(dlen):
        st = (st * 1103515245 + 12345) & 2147483647
        ring[i] = st / 1073741824.0 - 1.0
    out = [0.0] * n
    idx = 0
    for i in range(n):
        nxt = (idx + 1) % dlen
        cur = ring[idx]
        out[i] = cur
        ring[idx] = 0.5 * decay * (cur + ring[nxt])
        idx = nxt
    return out


def main() -> None:
    sr = 44100
    n2 = sr * 2
    n1 = sr
    sig2s = gen_fm(n2, 440.0, 2.0, 3.0, 2.0, sr, 0.7)
    sig1s = sig2s[:n1]
    stereo2s = [0.0] * (n2 * 2)
    for i in range(n2):
        v = sig2s[i] * 0.70710678
        stereo2s[i * 2] = v
        stereo2s[i * 2 + 1] = v
    sink = 0.0

    # 1. Biquad
    w0 = TAU * 1200.0 / sr
    cw = math.cos(w0)
    alpha = math.sin(w0) / (2.0 * 0.707)
    inv = 1.0 / (1.0 + alpha)
    b0, b1, b2 = 0.5 * (1.0 - cw) * inv, (1.0 - cw) * inv, 0.5 * (1.0 - cw) * inv
    a1, a2 = (-2.0 * cw) * inv, (1.0 - alpha) * inv
    t0 = time.perf_counter()
    for _ in range(3):
        r = run_biquad(sig2s, b0, b1, b2, a1, a2)
        sink += r[0]
    bench_line("biquad_lowpass", 3, (time.perf_counter() - t0) * 1e6, n2, 1, 2.0)

    # 2. FIR 65-tap
    fc = 2400.0 / sr
    kern = []
    for i in range(65):
        nn = i - 32
        sc = math.sin(TAU * fc * nn) / (PI * nn) if abs(nn) > 1e-9 else 2.0 * fc
        w = 0.54 - 0.46 * math.cos(TAU * i / 64.0)
        kern.append(sc * w)
    tot = sum(kern)
    kern = [v / tot for v in kern]
    t0 = time.perf_counter()
    r = run_fir(sig1s, kern)
    sink += r[0]
    bench_line("fir_65tap", 1, (time.perf_counter() - t0) * 1e6, n1, 1, 1.0)

    # 3. FFT 1024
    t0 = time.perf_counter()
    for _ in range(25):
        re = sig1s[:1024]
        im = [0.0] * 1024
        fft_inplace(re, im)
        sink += re[1]
    bench_line("fft_1024", 25, (time.perf_counter() - t0) * 1e6, 1024, 1, 1024.0 / sr)

    # 4. STFT
    win = [0.5 * (1.0 - math.cos(TAU * i / 1023.0)) for i in range(1024)]
    nframes = (n2 - 1024) // 512 + 1
    t0 = time.perf_counter()
    sp = run_stft(sig2s, 1024, 512, win)
    sink += sp[0][1]
    bench_line("stft_2s", 1, (time.perf_counter() - t0) * 1e6, n2, nframes, 2.0)

    # 5. MFCC
    bins = 513
    mel_max = 2595.0 * math.log10(1.0 + sr * 0.5 / 700.0)
    pts = [min(bins - 1, int(math.floor(1025.0 * (700.0 * (10.0 ** ((mel_max * i / 41.0) / 2595.0) - 1.0)) / sr))) for i in range(42)]
    t0 = time.perf_counter()
    sp = run_stft(sig2s, 1024, 512, win)
    for fi in range(nframes):
        mel_row = []
        row = sp[fi]
        for m in range(40):
            bL, bC, bR = pts[m], pts[m + 1], pts[m + 2]
            acc = 0.0
            for b in range(bL, bC):
                p = row[b]
                acc += p * p * ((b - bL) / max(1, bC - bL))
            for b in range(bC, bR + 1):
                p = row[b]
                acc += p * p * ((bR - b) / max(1, bR - bC))
            mel_row.append(math.log(acc + 1e-10))
        for k in range(13):
            sink += sum(mel_row[m] * math.cos(PI * k * (m + 0.5) / 40.0) for m in range(40))
    bench_line("mfcc_2s", 1, (time.perf_counter() - t0) * 1e6, n2, nframes, 2.0)

    # 6. Polyphonic 4-voice FM
    notes = [60.0, 64.0, 67.0, 71.0]
    t0 = time.perf_counter()
    acc = [0.0] * n2
    for note in notes:
        hz = 440.0 * (2.0 ** ((note - 69.0) / 12.0))
        v = gen_fm(n2, hz, 2.0, 2.5, 2.0, sr, 0.2)
        for i in range(n2):
            acc[i] += v[i]
    sink += acc[100]
    bench_line("fm_poly4", 1, (time.perf_counter() - t0) * 1e6, n2, 1, 2.0)

    # 7. Karplus-Strong
    n_half = sr // 2
    t0 = time.perf_counter()
    for idx, hz in enumerate([220.0, 277.18, 329.63, 440.0], start=1):
        p = run_karplus(n_half, hz, sr, 0.996, idx)
        sink += p[10]
    bench_line("karplus_arp", 1, (time.perf_counter() - t0) * 1e6, n2, 1, 2.0)

    # 8. FX Chain
    dframes = round(0.25 * sr)
    t0 = time.perf_counter()
    dring = [0.0] * dframes
    pos = 0
    tmp = [0.0] * n2
    for f in range(n2):
        x = sig2s[f]
        d = dring[pos]
        dring[pos] = x + d * 0.35
        pos = (pos + 1) % dframes
        tmp[f] = x * 0.75 + d * 0.25
    acc_r = [0.0] * n2
    fb = 0.55 + 0.7 * 0.35
    for dl in (1116, 1188, 1277, 1356):
        ring = [0.0] * dl
        p = 0
        lp = 0.0
        for f in range(n2):
            y = ring[p]
            lp = y * 0.7 + lp * 0.3
            ring[p] = tmp[f] + lp * fb
            p = (p + 1) % dl
            acc_r[f] += y * 0.25
    for dl in (225, 556):
        ring = [0.0] * dl
        p = 0
        for f in range(n2):
            x = acc_r[f]
            bo = ring[p]
            ring[p] = x + bo * 0.5
            p = (p + 1) % dl
            acc_r[f] = -x + bo
    att = math.exp(-1.0 / (0.01 * sr))
    rel = math.exp(-1.0 / (0.1 * sr))
    makeup = 10.0 ** (2.0 / 20.0)
    ceil_lin = 10.0 ** (-0.5 / 20.0)
    env = 0.0
    for f in range(n2):
        s = max(-1.0, min(1.0, tmp[f] * 0.7 + acc_r[f] * 0.3))
        pk = abs(s)
        env = att * env + (1.0 - att) * pk if pk > env else rel * env + (1.0 - rel) * pk
        edb = -240.0 if env < 1e-12 else 20.0 * math.log10(env)
        gdb = (-12.0 - edb) * 0.75 if edb > -12.0 else 0.0
        v = max(-ceil_lin, min(ceil_lin, s * (10.0 ** (gdb / 20.0)) * makeup))
        tmp[f] = v
    sink += tmp[100]
    bench_line("fx_chain", 1, (time.perf_counter() - t0) * 1e6, n2, 1, 2.0)

    # 9. WAV encode
    nst = len(stereo2s)
    t0 = time.perf_counter()
    for _ in range(3):
        ints = [max(-32768, min(32767, round(max(-1.0, min(1.0, s)) * 32767.0))) for s in stereo2s]
        raw = struct.pack(f"<{nst}h", *ints)
        sink += len(raw)
    bench_line("wav_encode16", 3, (time.perf_counter() - t0) * 1e6, nst, 1, 2.0)

    # 10. WAV decode
    t0 = time.perf_counter()
    for _ in range(3):
        vals = struct.unpack(f"<{nst}h", raw)
        dec = [v / 32768.0 for v in vals]
        sink += dec[0]
    bench_line("wav_decode16", 3, (time.perf_counter() - t0) * 1e6, nst, 1, 2.0)

    # 11. AU roundtrip
    t0 = time.perf_counter()
    for _ in range(2):
        ints = [max(-32768, min(32767, round(max(-1.0, min(1.0, s)) * 32767.0))) for s in stereo2s]
        raw_be = struct.pack(f">{nst}h", *ints)
        vals = struct.unpack(f">{nst}h", raw_be)
        dec = [v / 32768.0 for v in vals]
        sink += dec[0]
    bench_line("au_roundtrip", 2, (time.perf_counter() - t0) * 1e6, nst, 1, 2.0)

    # 12. 3 Band Parametric EQ
    t0 = time.perf_counter()
    cur = list(sig2s)
    for fc in (200.0, 894.4, 4000.0):
        w0 = TAU * fc / sr
        cw = math.cos(w0)
        alpha = math.sin(w0) / 2.0
        inv = 1.0 / (1.0 + alpha)
        b0, b1, b2 = (1.0 + alpha * 1.18) * inv, (-2.0 * cw) * inv, (1.0 - alpha * 1.18) * inv
        a1, a2 = (-2.0 * cw) * inv, (1.0 - alpha) * inv
        z1 = z2 = 0.0
        nxt = [0.0] * n2
        for i, x in enumerate(cur):
            y = b0 * x + z1
            z1 = b1 * x - a1 * y + z2
            z2 = b2 * x - a2 * y
            nxt[i] = y
        cur = nxt
    sink += cur[0]
    bench_line("eq_3band", 1, (time.perf_counter() - t0) * 1e6, n2, 1, 2.0)

    # 13. YIN Pitch Estimation
    min_lag = int(math.floor(sr / 1000.0))
    max_lag = int(math.ceil(sr / 80.0))
    t0 = time.perf_counter()
    diff = [0.0] * (max_lag + 1)
    for tau in range(1, max_lag + 1):
        acc = 0.0
        for j in range(2048):
            d = sig1s[j] - sig1s[j + tau]
            acc += d * d
        diff[tau] = acc
    cmnd = [1.0] * (max_lag + 1)
    rsum = 0.0
    for tau in range(1, max_lag + 1):
        rsum += diff[tau]
        if rsum > 1e-12:
            cmnd[tau] = diff[tau] * tau / rsum
    best = min_lag
    for tau in range(min_lag, max_lag):
        if cmnd[tau] < 0.15:
            while tau + 1 <= max_lag and cmnd[tau + 1] < cmnd[tau]:
                tau += 1
            best = tau
            break
    sink += sr / best
    bench_line("yin_pitch", 1, (time.perf_counter() - t0) * 1e6, 2048, 1, 2048.0 / sr)

    print(f"META sink={sink:.4f}")


if __name__ == "__main__":
    main()
