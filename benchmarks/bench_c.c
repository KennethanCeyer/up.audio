/* C99 -O3 baseline matching benchmarks/bench_audio.up algorithms */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define AUDIO_PI 3.14159265358979323846
#define AUDIO_TAU 6.28318530717958647692

static double now_us(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (double)ts.tv_sec * 1e6 + (double)ts.tv_nsec * 1e-3;
}

static inline double clampd(double x, double lo, double hi) {
    return x < lo ? lo : (x > hi ? hi : x);
}

static void bench_line(const char *id, int iters, double total_us, int samples, int frames, double audio_sec) {
    double avg_us = total_us / (double)iters;
    double avg_ms = avg_us / 1000.0;
    double msps = avg_us > 0.0 ? (double)samples / avg_us : 0.0;
    double us_frame = frames > 0 ? avg_us / (double)frames : 0.0;
    double rtf = (avg_us > 0.0 && audio_sec > 0.0) ? (audio_sec * 1e6) / avg_us : 0.0;
    printf("RESULT %s avg_ms=%.4f msps=%.3f us_frame=%.2f rtf=%.2f iters=%d\n",
           id, avg_ms, msps, us_frame, rtf, iters);
}

static void fft_inplace(double *re, double *im, int n) {
    int j = 0;
    for (int i = 1; i < n; i++) {
        int bit = n >> 1;
        while (j & bit) { j ^= bit; bit >>= 1; }
        j ^= bit;
        if (i < j) {
            double tr = re[i]; re[i] = re[j]; re[j] = tr;
            double ti = im[i]; im[i] = im[j]; im[j] = ti;
        }
    }
    for (int sz = 2; sz <= n; sz <<= 1) {
        int half = sz >> 1;
        double ang = -AUDIO_TAU / (double)sz;
        double wl_re = cos(ang), wl_im = sin(ang);
        for (int i = 0; i < n; i += sz) {
            double w_re = 1.0, w_im = 0.0;
            for (int k = 0; k < half; k++) {
                double ur = re[i + k], ui = im[i + k];
                double vr = re[i + k + half], vi = im[i + k + half];
                double tr = w_re * vr - w_im * vi;
                double ti = w_re * vi + w_im * vr;
                re[i + k] = ur + tr; im[i + k] = ui + ti;
                re[i + k + half] = ur - tr; im[i + k + half] = ui - ti;
                double nr = w_re * wl_re - w_im * wl_im;
                w_im = w_re * wl_im + w_im * wl_re;
                w_re = nr;
            }
        }
    }
}

static void gen_fm(double *out, int n, double carrier, double mod_ratio, double mod_index, double duration, int sr, double amp) {
    double mod_hz = carrier * mod_ratio;
    double inv_sr = 1.0 / (double)sr;
    for (int i = 0; i < n; i++) {
        double t = (double)i * inv_sr;
        double env = exp(-3.0 * t / duration);
        double mod = mod_index * env * sin(AUDIO_TAU * mod_hz * t);
        out[i] = amp * sin(AUDIO_TAU * carrier * t + mod);
    }
}

static void run_biquad(const double *in, double *out, int n, double b0, double b1, double b2, double a1, double a2) {
    double z1 = 0.0, z2 = 0.0;
    for (int i = 0; i < n; i++) {
        double x = in[i];
        double y = b0 * x + z1;
        z1 = b1 * x - a1 * y + z2;
        z2 = b2 * x - a2 * y;
        out[i] = y;
    }
}

static void run_fir(const double *in, double *out, int n, const double *kern, int m) {
    int half = m / 2;
    for (int f = 0; f < n; f++) {
        double acc = 0.0;
        for (int j = 0; j < m; j++) {
            int sf = f + j - half;
            if (sf >= 0 && sf < n) acc += in[sf] * kern[j];
        }
        out[f] = acc;
    }
}

static void run_stft(const double *in, int n, int nfft, int hop, const double *win, double *mag, int nframes) {
    int bins = nfft / 2 + 1;
    double re[1024], im[1024];
    for (int fi = 0; fi < nframes; fi++) {
        int start = fi * hop;
        for (int k = 0; k < nfft; k++) {
            re[k] = (start + k < n) ? in[start + k] * win[k] : 0.0;
            im[k] = 0.0;
        }
        fft_inplace(re, im, nfft);
        for (int b = 0; b < bins; b++) {
            mag[fi * bins + b] = sqrt(re[b] * re[b] + im[b] * im[b]);
        }
    }
}

static void run_karplus(double *out, int n, double freq, int sr, double decay, int seed) {
    int dlen = (int)llround((double)sr / freq);
    if (dlen < 2) dlen = 2;
    double *ring = (double *)malloc((size_t)dlen * sizeof(double));
    int64_t st = seed + 918273;
    for (int i = 0; i < dlen; i++) {
        st = (st * 1103515245 + 12345) & 2147483647;
        ring[i] = (double)st / 1073741824.0 - 1.0;
    }
    int idx = 0;
    for (int i = 0; i < n; i++) {
        int nxt = (idx + 1) % dlen;
        double cur = ring[idx];
        out[i] = cur;
        ring[idx] = 0.5 * decay * (cur + ring[nxt]);
        idx = nxt;
    }
    free(ring);
}

int main(void) {
    const int sr = 44100;
    const int n2 = sr * 2;
    const int n1 = sr;
    const int nst = n2 * 2;
    double *sig2s = (double *)malloc((size_t)n2 * sizeof(double));
    double *sig1s = (double *)malloc((size_t)n1 * sizeof(double));
    double *stereo2s = (double *)malloc((size_t)nst * sizeof(double));
    double *tmp = (double *)malloc((size_t)n2 * sizeof(double));
    double *tmp2 = (double *)malloc((size_t)n2 * sizeof(double));
    gen_fm(sig2s, n2, 440.0, 2.0, 3.0, 2.0, sr, 0.7);
    gen_fm(sig1s, n1, 440.0, 2.0, 3.0, 1.0, sr, 0.7);
    for (int i = 0; i < n2; i++) {
        stereo2s[i * 2] = sig2s[i] * 0.70710678;
        stereo2s[i * 2 + 1] = sig2s[i] * 0.70710678;
    }
    volatile double sink = 0.0;

    /* 1. Biquad */
    double w0 = AUDIO_TAU * 1200.0 / (double)sr;
    double cw = cos(w0), alpha = sin(w0) / (2.0 * 0.707);
    double inv = 1.0 / (1.0 + alpha);
    double b0 = 0.5 * (1.0 - cw) * inv, b1 = (1.0 - cw) * inv, b2 = b0;
    double a1 = (-2.0 * cw) * inv, a2 = (1.0 - alpha) * inv;
    run_biquad(sig2s, tmp, n2, b0, b1, b2, a1, a2);
    int iters = 40;
    double t0 = now_us();
    for (int i = 0; i < iters; i++) { run_biquad(sig2s, tmp, n2, b0, b1, b2, a1, a2); sink += tmp[0]; }
    double t1 = now_us();
    bench_line("biquad_lowpass", iters, t1 - t0, n2, 1, 2.0);

    /* 2. FIR 65-tap */
    double kern[65];
    double fc = 2400.0 / (double)sr, tot = 0.0;
    for (int i = 0; i < 65; i++) {
        double nn = (double)(i - 32);
        double sc = fabs(nn) > 1e-9 ? sin(AUDIO_TAU * fc * nn) / (AUDIO_PI * nn) : 2.0 * fc;
        double w = 0.54 - 0.46 * cos(AUDIO_TAU * (double)i / 64.0);
        kern[i] = sc * w;
        tot += kern[i];
    }
    for (int i = 0; i < 65; i++) kern[i] /= tot;
    run_fir(sig1s, tmp, n1, kern, 65);
    iters = 16;
    t0 = now_us();
    for (int i = 0; i < iters; i++) { run_fir(sig1s, tmp, n1, kern, 65); sink += tmp[0]; }
    t1 = now_us();
    bench_line("fir_65tap", iters, t1 - t0, n1, 1, 1.0);

    /* 3. FFT 1024 */
    double re[1024], im[1024];
    iters = 1000;
    t0 = now_us();
    for (int i = 0; i < iters; i++) {
        for (int k = 0; k < 1024; k++) { re[k] = sig1s[k]; im[k] = 0.0; }
        fft_inplace(re, im, 1024);
        sink += re[1];
    }
    t1 = now_us();
    bench_line("fft_1024", iters, t1 - t0, 1024, 1, 1024.0 / (double)sr);

    /* 4. STFT */
    int nframes = (n2 - 1024) / 512 + 1;
    int bins = 513;
    double win[1024];
    for (int i = 0; i < 1024; i++) win[i] = 0.5 * (1.0 - cos(AUDIO_TAU * (double)i / 1023.0));
    double *mag = (double *)malloc((size_t)(nframes * bins) * sizeof(double));
    run_stft(sig2s, n2, 1024, 512, win, mag, nframes);
    iters = 20;
    t0 = now_us();
    for (int i = 0; i < iters; i++) { run_stft(sig2s, n2, 1024, 512, win, mag, nframes); sink += mag[1]; }
    t1 = now_us();
    bench_line("stft_2s", iters, t1 - t0, n2, nframes, 2.0);

    /* 5. MFCC (STFT + 40 Mel + 13 DCT) */
    int pts[42];
    double mel_min = 0.0, mel_max = 2595.0 * log10(1.0 + (double)sr * 0.5 / 700.0);
    for (int i = 0; i < 42; i++) {
        double m = mel_min + (mel_max - mel_min) * (double)i / 41.0;
        double hz = 700.0 * (pow(10.0, m / 2595.0) - 1.0);
        int p = (int)floor(1025.0 * hz / (double)sr);
        pts[i] = p >= bins ? bins - 1 : p;
    }
    double *mel_out = (double *)malloc((size_t)(nframes * 40) * sizeof(double));
    iters = 12;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        run_stft(sig2s, n2, 1024, 512, win, mag, nframes);
        for (int fi = 0; fi < nframes; fi++) {
            for (int m = 0; m < 40; m++) {
                int bL = pts[m], bC = pts[m + 1], bR = pts[m + 2];
                double acc = 0.0;
                for (int b = bL; b < bC; b++) {
                    double wt = (double)(b - bL) / (double)(bC - bL > 1 ? bC - bL : 1);
                    double p = mag[fi * bins + b];
                    acc += p * p * wt;
                }
                for (int b = bC; b <= bR; b++) {
                    double wt = (double)(bR - b) / (double)(bR - bC > 1 ? bR - bC : 1);
                    double p = mag[fi * bins + b];
                    acc += p * p * wt;
                }
                mel_out[fi * 40 + m] = log(acc + 1e-10);
            }
            for (int k = 0; k < 13; k++) {
                double acc = 0.0;
                for (int m = 0; m < 40; m++) acc += mel_out[fi * 40 + m] * cos(AUDIO_PI * (double)k * ((double)m + 0.5) / 40.0);
                sink += acc;
            }
        }
    }
    t1 = now_us();
    bench_line("mfcc_2s", iters, t1 - t0, n2, nframes, 2.0);

    /* 6. Polyphonic 4-voice FM chord */
    double notes[4] = {60.0, 64.0, 67.0, 71.0};
    iters = 10;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        memset(tmp, 0, (size_t)n2 * sizeof(double));
        for (int k = 0; k < 4; k++) {
            double hz = 440.0 * pow(2.0, (notes[k] - 69.0) / 12.0);
            gen_fm(tmp2, n2, hz, 2.0, 2.5, 2.0, sr, 0.2);
            for (int i = 0; i < n2; i++) tmp[i] += tmp2[i];
        }
        sink += tmp[100];
    }
    t1 = now_us();
    bench_line("fm_poly4", iters, t1 - t0, n2, 1, 2.0);

    /* 7. Karplus-Strong 4 notes x 0.5 s */
    int n_half = sr / 2;
    iters = 20;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        run_karplus(tmp, n_half, 220.0, sr, 0.996, 1);
        sink += tmp[10];
        run_karplus(tmp, n_half, 277.18, sr, 0.996, 2);
        sink += tmp[10];
        run_karplus(tmp, n_half, 329.63, sr, 0.996, 3);
        sink += tmp[10];
        run_karplus(tmp, n_half, 440.0, sr, 0.996, 4);
        sink += tmp[10];
    }
    t1 = now_us();
    bench_line("karplus_arp", iters, t1 - t0, n2, 1, 2.0);

    /* 8. Studio FX Chain (Delay + Schroeder Reverb + Compressor + Limiter) */
    int dframes = (int)llround(0.25 * sr);
    double *dring = (double *)calloc((size_t)dframes, sizeof(double));
    int comb_d[4] = {1116, 1188, 1277, 1356};
    int ap_d[2] = {225, 556};
    iters = 10;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        memset(dring, 0, (size_t)dframes * sizeof(double));
        int pos = 0;
        for (int f = 0; f < n2; f++) {
            double x = sig2s[f], d = dring[pos];
            dring[pos] = x + d * 0.35;
            pos = (pos + 1) % dframes;
            tmp[f] = x * 0.75 + d * 0.25;
        }
        memset(tmp2, 0, (size_t)n2 * sizeof(double));
        double fb = 0.55 + 0.7 * 0.35;
        for (int ci = 0; ci < 4; ci++) {
            int dl = comb_d[ci];
            double *ring = (double *)calloc((size_t)dl, sizeof(double));
            int p = 0; double lp = 0.0;
            for (int f = 0; f < n2; f++) {
                double y = ring[p];
                lp = y * 0.7 + lp * 0.3;
                ring[p] = tmp[f] + lp * fb;
                p = (p + 1) % dl;
                tmp2[f] += y * 0.25;
            }
            free(ring);
        }
        for (int ai = 0; ai < 2; ai++) {
            int dl = ap_d[ai];
            double *ring = (double *)calloc((size_t)dl, sizeof(double));
            int p = 0;
            for (int f = 0; f < n2; f++) {
                double x = tmp2[f], bo = ring[p];
                double y = -x + bo;
                ring[p] = x + bo * 0.5;
                p = (p + 1) % dl;
                tmp2[f] = y;
            }
            free(ring);
        }
        for (int f = 0; f < n2; f++) tmp[f] = clampd(tmp[f] * 0.7 + tmp2[f] * 0.3, -1.0, 1.0);
        double att = exp(-1.0 / (0.01 * sr)), rel = exp(-1.0 / (0.1 * sr));
        double makeup = pow(10.0, 2.0 / 20.0), env = 0.0, ceil_lin = pow(10.0, -0.5 / 20.0);
        for (int f = 0; f < n2; f++) {
            double pk = fabs(tmp[f]);
            env = pk > env ? att * env + (1.0 - att) * pk : rel * env + (1.0 - rel) * pk;
            double edb = env < 1e-12 ? -240.0 : 20.0 * log10(env);
            double gdb = edb > -12.0 ? (-12.0 - edb) * 0.75 : 0.0;
            double v = clampd(tmp[f] * pow(10.0, gdb / 20.0) * makeup, -1.0, 1.0);
            if (v > ceil_lin) v = ceil_lin;
            else if (v < -ceil_lin) v = -ceil_lin;
            tmp[f] = v;
        }
        sink += tmp[100];
    }
    t1 = now_us();
    bench_line("fx_chain", iters, t1 - t0, n2, 1, 2.0);
    free(dring);

    /* 9. WAV 16-bit encode (2.0 s stereo) */
    uint8_t *wbuf = (uint8_t *)malloc(44 + (size_t)nst * 2);
    iters = 40;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        memcpy(wbuf, "RIFF", 4);
        for (int i = 0; i < nst; i++) {
            double s = clampd(stereo2s[i], -1.0, 1.0);
            int32_t iv = (int32_t)llround(s * 32767.0);
            if (iv > 32767) iv = 32767;
            if (iv < -32768) iv = -32768;
            wbuf[44 + i * 2] = (uint8_t)(iv & 0xff);
            wbuf[44 + i * 2 + 1] = (uint8_t)((iv >> 8) & 0xff);
        }
        sink += (double)wbuf[44];
    }
    t1 = now_us();
    bench_line("wav_encode16", iters, t1 - t0, nst, 1, 2.0);

    /* 10. WAV 16-bit decode (2.0 s stereo) */
    double *dec = (double *)malloc((size_t)nst * sizeof(double));
    iters = 40;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        for (int i = 0; i < nst; i++) {
            int16_t v = (int16_t)((uint16_t)wbuf[44 + i * 2] | ((uint16_t)wbuf[44 + i * 2 + 1] << 8));
            dec[i] = (double)v / 32768.0;
        }
        sink += dec[0];
    }
    t1 = now_us();
    bench_line("wav_decode16", iters, t1 - t0, nst, 1, 2.0);

    /* 11. AU 16-bit roundtrip */
    iters = 24;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        for (int i = 0; i < nst; i++) {
            int32_t iv = (int32_t)llround(clampd(stereo2s[i], -1.0, 1.0) * 32767.0);
            wbuf[24 + i * 2] = (uint8_t)((iv >> 8) & 0xff);
            wbuf[24 + i * 2 + 1] = (uint8_t)(iv & 0xff);
        }
        for (int i = 0; i < nst; i++) {
            int16_t v = (int16_t)(((uint16_t)wbuf[24 + i * 2] << 8) | (uint16_t)wbuf[24 + i * 2 + 1]);
            dec[i] = (double)v / 32768.0;
        }
        sink += dec[0];
    }
    t1 = now_us();
    bench_line("au_roundtrip", iters, t1 - t0, nst, 1, 2.0);

    /* 12. 3 Band Parametric EQ (3 cascaded biquads on 2.0 s mono) */
    iters = 20;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        for (int b = 0; b < 3; b++) {
            double fc = (b == 0) ? 200.0 : ((b == 1) ? 894.4 : 4000.0);
            double w0 = 6.28318530717958647692 * fc / (double)sr;
            double cw = cos(w0), alpha = sin(w0) / 2.0;
            double inv = 1.0 / (1.0 + alpha);
            double b0 = (1.0 + alpha * 1.18) * inv, b1 = (-2.0 * cw) * inv, b2 = (1.0 - alpha * 1.18) * inv;
            double a1 = (-2.0 * cw) * inv, a2 = (1.0 - alpha) * inv;
            double z1 = 0.0, z2 = 0.0;
            const double *src = (b == 0) ? sig2s : tmp;
            for (int i = 0; i < n2; i++) {
                double x = src[i];
                double y = b0 * x + z1;
                z1 = b1 * x - a1 * y + z2;
                z2 = b2 * x - a2 * y;
                tmp[i] = y;
            }
        }
        sink += tmp[0];
    }
    t1 = now_us();
    bench_line("eq_3band", iters, t1 - t0, n2, 1, 2.0);

    /* 13. YIN Pitch Estimation (44.1 kHz, 80-1000 Hz, 2048 window) */
    int min_lag = (int)floor((double)sr / 1000.0);
    int max_lag = (int)ceil((double)sr / 80.0);
    double *ydiff = (double *)calloc((size_t)(max_lag + 1), sizeof(double));
    double *ycmnd = (double *)calloc((size_t)(max_lag + 1), sizeof(double));
    iters = 16;
    t0 = now_us();
    for (int it = 0; it < iters; it++) {
        for (int tau = 1; tau <= max_lag; tau++) {
            double acc = 0.0;
            for (int j = 0; j < 2048; j++) {
                double d = sig1s[j] - sig1s[j + tau];
                acc += d * d;
            }
            ydiff[tau] = acc;
        }
        double rsum = 0.0;
        ycmnd[0] = 1.0;
        for (int tau = 1; tau <= max_lag; tau++) {
            rsum += ydiff[tau];
            ycmnd[tau] = (rsum > 1e-12) ? (ydiff[tau] * (double)tau / rsum) : 1.0;
        }
        int best = min_lag;
        for (int tau = min_lag; tau < max_lag; tau++) {
            if (ycmnd[tau] < 0.15) {
                while (tau + 1 <= max_lag && ycmnd[tau + 1] < ycmnd[tau]) tau++;
                best = tau;
                break;
            }
        }
        sink += (double)sr / (double)best;
    }
    t1 = now_us();
    bench_line("yin_pitch", iters, t1 - t0, 2048, 1, 2048.0 / (double)sr);
    free(ydiff); free(ycmnd);

    printf("META sink=%.4f\n", sink);
    free(sig2s); free(sig1s); free(stereo2s); free(tmp); free(tmp2); free(mag); free(mel_out); free(wbuf); free(dec);
    return 0;
}
