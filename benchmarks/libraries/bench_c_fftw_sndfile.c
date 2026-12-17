/*
 * Fair DSP Peer-Library Benchmark: C99 + FFTW3 + libsndfile (-O3 -march=native)
 *
 * Uses production libfftw3 (fftw_plan_dft_r2c_1d with FFTW_MEASURE) for STFT
 * and Mel spectrogram, libsndfile (sf_open_virtual in-memory RIFF WAV PCM16)
 * for WAV encode/decode, and auto-vectorizable symmetric FIR + LUT FM synth
 * matching up.audio algorithmically.
 */

#define _POSIX_C_SOURCE 200809L
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#include <fftw3.h>
#include <sndfile.h>

static const double AUDIO_PI  = 3.141592653589793;
static const double AUDIO_TAU = 6.283185307179586;

static double now_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (double)ts.tv_sec * 1000.0 + (double)ts.tv_nsec * 1e-6;
}

static double *make_signal(int n, int sr) {
    double *s = (double *)malloc((size_t)n * sizeof(double));
    double fsr = (double)sr;
    for (int i = 0; i < n; ++i) {
        double t = (double)i / fsr;
        s[i] = 0.5 * sin(AUDIO_TAU * 440.0 * t)
             + 0.3 * sin(AUDIO_TAU * 1760.0 * t)
             + 0.2 * cos(AUDIO_TAU * 3520.0 * t);
    }
    return s;
}

static double sum_abs(const double *xs, int n) {
    double acc = 0.0;
    for (int i = 0; i < n; ++i) acc += fabs(xs[i]);
    return acc;
}

/* ==================== 1. RBJ Biquad Lowpass IIR ==================== */

typedef struct {
    double b0, b1, b2, a1, a2;
} Biquad;

static Biquad biquad_lowpass(double cutoff_hz, double q, int sr) {
    double w0 = AUDIO_TAU * cutoff_hz / (double)sr;
    double cw = cos(w0);
    double qsafe = q < 0.05 ? 0.05 : q;
    double alpha = sin(w0) / (2.0 * qsafe);
    double inv = 1.0 / (1.0 + alpha);
    Biquad bq;
    bq.b0 = 0.5 * (1.0 - cw) * inv;
    bq.b1 = (1.0 - cw) * inv;
    bq.b2 = 0.5 * (1.0 - cw) * inv;
    bq.a1 = (-2.0 * cw) * inv;
    bq.a2 = (1.0 - alpha) * inv;
    return bq;
}

static double *biquad_process(const Biquad *bq, const double *restrict in, int n) {
    double *restrict out = (double *)malloc((size_t)n * sizeof(double));
    double b0 = bq->b0, b1 = bq->b1, b2 = bq->b2, a1 = bq->a1, a2 = bq->a2;
    double z1 = 0.0, z2 = 0.0;
    for (int i = 0; i < n; ++i) {
        double x = in[i];
        double y = b0 * x + z1;
        z1 = b1 * x - a1 * y + z2;
        z2 = b2 * x - a2 * y;
        out[i] = y;
    }
    return out;
}

/* ==================== 2. 64th-Order (65-Tap) Symmetric FIR ==================== */

static double *fir_lowpass_kernel(double cutoff_hz, int sr, int taps, int *out_m) {
    int m = (taps % 2 == 0) ? (taps + 1) : taps;
    *out_m = m;
    double fc = cutoff_hz / (double)sr;
    int half = m / 2;
    double *k = (double *)calloc((size_t)m, sizeof(double));
    double tot = 0.0;
    for (int i = 0; i < m; ++i) {
        double n = (double)(i - half);
        double sinc = (fabs(n) > 1e-9) ? (sin(AUDIO_TAU * fc * n) / (AUDIO_PI * n)) : (2.0 * fc);
        double win = 0.54 - 0.46 * cos(AUDIO_TAU * (double)i / (double)(m - 1));
        k[i] = sinc * win;
        tot += k[i];
    }
    for (int i = 0; i < m; ++i) k[i] /= tot;
    return k;
}

static double *apply_fir(const double *restrict in, int n, const double *restrict k, int m) {
    double *restrict out = (double *)calloc((size_t)n, sizeof(double));
    int half = m / 2;
    int left_lim = half < n ? half : n;
    for (int f = 0; f < left_lim; ++f) {
        double acc = 0.0;
        int j_start = half - f;
        int j_end = m < (n - f + half) ? m : (n - f + half);
        for (int j = j_start; j < j_end; ++j) acc += in[f + j - half] * k[j];
        out[f] = acc;
    }
    int right_edge = n - (m - 1 - half);
    if (right_edge < half) right_edge = half;
    double k_center = k[half];
    int m1 = m - 1;
    for (int f = half; f < right_edge; ++f) {
        int base = f - half;
        int top = base + m1;
        double acc = in[f] * k_center;
        for (int j = 0; j < half; ++j) {
            acc += (in[base + j] + in[top - j]) * k[j];
        }
        out[f] = acc;
    }
    for (int f = right_edge; f < n; ++f) {
        double acc = 0.0;
        int j_start = (half - f) > 0 ? (half - f) : 0;
        int j_end = m < (n - f + half) ? m : (n - f + half);
        for (int j = j_start; j < j_end; ++j) acc += in[f + j - half] * k[j];
        out[f] = acc;
    }
    return out;
}

/* ==================== 3 & 4. FFTW3 STFT 1024 + 40-Band Mel ==================== */

static double *hann_window(int n) {
    double *w = (double *)malloc((size_t)n * sizeof(double));
    double denom = (double)(n - 1);
    for (int i = 0; i < n; ++i) {
        w[i] = 0.5 * (1.0 - cos(AUDIO_TAU * (double)i / denom));
    }
    return w;
}

static double *stft_fftw3(
    const double *restrict mono, int frames, int n_fft, int hop,
    const double *restrict win, fftw_plan plan,
    double *restrict fft_in, fftw_complex *restrict fft_out,
    int *out_len
) {
    int bins = n_fft / 2 + 1;
    int n_frames = (frames > n_fft) ? ((frames - n_fft) / hop + 1) : 1;
    *out_len = n_frames * bins;
    double *restrict mag = (double *)malloc((size_t)(*out_len) * sizeof(double));
    for (int fi = 0; fi < n_frames; ++fi) {
        int start = fi * hop;
        for (int k = 0; k < n_fft; ++k) {
            fft_in[k] = mono[start + k] * win[k];
        }
        fftw_execute(plan);
        double *dst = mag + (size_t)fi * (size_t)bins;
        for (int b = 0; b < bins; ++b) {
            double re = fft_out[b][0];
            double im = fft_out[b][1];
            dst[b] = sqrt(re * re + im * im);
        }
    }
    return mag;
}

static double hz_to_mel(double hz) {
    return 2595.0 * log10(1.0 + hz / 700.0);
}

static double mel_to_hz(double mel) {
    return 700.0 * (pow(10.0, mel / 2595.0) - 1.0);
}

static int *mel_points(int sr, int n_fft, int n_mels) {
    int bins = n_fft / 2 + 1;
    double mel_min = hz_to_mel(0.0);
    double mel_max = hz_to_mel((double)sr * 0.5);
    int *pts = (int *)malloc((size_t)(n_mels + 2) * sizeof(int));
    for (int i = 0; i < n_mels + 2; ++i) {
        double m = mel_min + (mel_max - mel_min) * (double)i / (double)(n_mels + 1);
        double hz = mel_to_hz(m);
        int p = (int)floor((double)(n_fft + 1) * hz / (double)sr);
        if (p >= bins) p = bins - 1;
        if (p < 0) p = 0;
        pts[i] = p;
    }
    return pts;
}

static double *mel_spectrogram_fftw3(
    const double *restrict mono, int frames, int n_fft, int hop, int n_mels,
    const double *restrict win, const int *restrict pts, fftw_plan plan,
    double *restrict fft_in, fftw_complex *restrict fft_out,
    int *out_len
) {
    int bins = n_fft / 2 + 1;
    int n_frames = (frames > n_fft) ? ((frames - n_fft) / hop + 1) : 1;
    *out_len = n_frames * n_mels;
    double *restrict out = (double *)malloc((size_t)(*out_len) * sizeof(double));
    double *restrict power = (double *)malloc((size_t)bins * sizeof(double));
    for (int fi = 0; fi < n_frames; ++fi) {
        int start = fi * hop;
        for (int k = 0; k < n_fft; ++k) {
            fft_in[k] = mono[start + k] * win[k];
        }
        fftw_execute(plan);
        for (int b = 0; b < bins; ++b) {
            double re = fft_out[b][0];
            double im = fft_out[b][1];
            power[b] = re * re + im * im;
        }
        double *row = out + (size_t)fi * (size_t)n_mels;
        for (int m = 0; m < n_mels; ++m) {
            int bL = pts[m], bC = pts[m + 1], bR = pts[m + 2];
            double acc = 0.0;
            int d1 = (bC - bL) > 1 ? (bC - bL) : 1;
            double inv1 = 1.0 / (double)d1;
            for (int b = bL; b < bC; ++b) {
                acc += power[b] * ((double)(b - bL) * inv1);
            }
            int d2 = (bR - bC) > 1 ? (bR - bC) : 1;
            double inv2 = 1.0 / (double)d2;
            for (int b = bC; b <= bR; ++b) {
                acc += power[b] * ((double)(bR - b) * inv2);
            }
            row[m] = log(acc + 1e-10);
        }
    }
    free(power);
    return out;
}

/* ==================== 5. Polyphonic FM Chord (LUT) + Karplus-Strong ==================== */

static double *synth_chord_fm_lut(const double *notes, int n_notes, double dur, int sr, double mod_ratio, double mod_index, int *out_n) {
    int n = (int)llround(dur * (double)sr);
    *out_n = n;
    double *acc = (double *)calloc((size_t)n, sizeof(double));
    const int lut_n = 4096;
    const int lut_mask = 4095;
    double lut[4097];
    double lut_step = AUDIO_TAU / (double)lut_n;
    for (int k = 0; k <= lut_n; ++k) lut[k] = sin((double)k * lut_step);

    double fsr = (double)sr;
    double f_lut = (double)lut_n;
    double scale = 0.8 / (double)(n_notes > 0 ? n_notes : 1);
    double mod_scale = mod_index * f_lut / AUDIO_TAU;
    double dur_safe = dur > 0.05 ? dur : 0.05;
    double env_step = exp(-3.0 / (dur_safe * fsr));

    int aN = (int)llround(0.015 * fsr); if (aN < 1) aN = 1;
    int dN = (int)llround(0.15 * fsr);  if (dN < 1) dN = 1;
    int rN = (int)llround(0.25 * fsr);  if (rN < 1) rN = 1;
    int rStart = (aN + dN) > (n - rN) ? (aN + dN) : (n - rN);
    double sustain = 0.65;
    double invA = 1.0 / (double)aN;
    double invD = (1.0 - sustain) / (double)dN;
    int rSpan = (n - rStart) > 1 ? (n - rStart) : 1;
    double invR = sustain / (double)rSpan;

    for (int k = 0; k < n_notes; ++k) {
        double hz = 440.0 * pow(2.0, (notes[k] - 69.0) / 12.0);
        double car_inc = hz * f_lut / fsr;
        double mod_inc = (hz * mod_ratio) * f_lut / fsr;
        double env = 1.0;
        double car_pos = 0.0;
        double mod_pos = 0.0;
        for (int i = 0; i < n; ++i) {
            int mi = (int)mod_pos;
            double mf = mod_pos - (double)mi;
            int mi0 = mi & lut_mask;
            double m_sin = lut[mi0] + mf * (lut[mi0 + 1] - lut[mi0]);

            double c_pos = car_pos + (mod_scale * env) * m_sin;
            int ci = (int)floor(c_pos);
            double cf = c_pos - (double)ci;
            int ci0 = ci & lut_mask;
            double c_sin = lut[ci0] + cf * (lut[ci0 + 1] - lut[ci0]);

            double g = sustain;
            if (i < aN) g = (double)i * invA;
            else if (i < aN + dN) g = 1.0 - (double)(i - aN) * invD;
            else if (i >= rStart) g = sustain - (double)(i - rStart) * invR;

            acc[i] += scale * g * c_sin;
            car_pos += car_inc;
            if (car_pos >= f_lut) car_pos -= f_lut;
            mod_pos += mod_inc;
            if (mod_pos >= f_lut) mod_pos -= f_lut;
            env *= env_step;
        }
    }
    return acc;
}

static double *karplus_strong(double freq, double dur, int sr, double decay, int64_t seed, int *out_n) {
    int n = (int)llround(dur * (double)sr);
    *out_n = n;
    double f_safe = freq > 20.0 ? freq : 20.0;
    int delay_len = (int)llround((double)sr / f_safe);
    if (delay_len < 2) delay_len = 2;
    double *ring = (double *)malloc((size_t)delay_len * sizeof(double));
    int64_t st = seed + 918273;
    for (int i = 0; i < delay_len; ++i) {
        st = (st * 1103515245LL + 12345LL) & 2147483647LL;
        ring[i] = (double)st / 1073741824.0 - 1.0;
    }
    double *out = (double *)malloc((size_t)n * sizeof(double));
    double half_decay = 0.5 * decay;
    int idx = 0;
    for (int i = 0; i < n; ++i) {
        int nxt = idx + 1;
        if (nxt == delay_len) nxt = 0;
        double cur = ring[idx];
        out[i] = cur;
        ring[idx] = half_decay * (cur + ring[nxt]);
        idx = nxt;
    }
    free(ring);
    return out;
}

/* ==================== 6. libsndfile Virtual In-Memory WAV PCM16 ==================== */

typedef struct {
    uint8_t *data;
    sf_count_t len;
    sf_count_t cap;
    sf_count_t pos;
} MemBuf;

static sf_count_t vio_get_filelen(void *ud) {
    MemBuf *m = (MemBuf *)ud;
    return m->len;
}

static sf_count_t vio_seek(sf_count_t offset, int whence, void *ud) {
    MemBuf *m = (MemBuf *)ud;
    sf_count_t np = m->pos;
    if (whence == SEEK_SET) np = offset;
    else if (whence == SEEK_CUR) np = m->pos + offset;
    else if (whence == SEEK_END) np = m->len + offset;
    else return -1;
    if (np < 0) return -1;
    if (np > m->len) np = m->len;
    m->pos = np;
    return m->pos;
}

static sf_count_t vio_read(void *ptr, sf_count_t count, void *ud) {
    MemBuf *m = (MemBuf *)ud;
    if (m->pos >= m->len) return 0;
    sf_count_t avail = m->len - m->pos;
    sf_count_t n = count < avail ? count : avail;
    memcpy(ptr, m->data + m->pos, (size_t)n);
    m->pos += n;
    return n;
}

static sf_count_t vio_write(const void *ptr, sf_count_t count, void *ud) {
    MemBuf *m = (MemBuf *)ud;
    sf_count_t need = m->pos + count;
    if (need > m->cap) {
        sf_count_t ncap = m->cap ? m->cap * 2 : 65536;
        while (ncap < need) ncap *= 2;
        uint8_t *nb = (uint8_t *)realloc(m->data, (size_t)ncap);
        if (!nb) return 0;
        m->data = nb;
        m->cap = ncap;
    }
    memcpy(m->data + m->pos, ptr, (size_t)count);
    m->pos += count;
    if (m->pos > m->len) m->len = m->pos;
    return count;
}

static sf_count_t vio_tell(void *ud) {
    MemBuf *m = (MemBuf *)ud;
    return m->pos;
}

static double *wav_libsndfile_roundtrip(const double *samples, int n, int sr) {
    SF_VIRTUAL_IO vio;
    vio.get_filelen = vio_get_filelen;
    vio.seek = vio_seek;
    vio.read = vio_read;
    vio.write = vio_write;
    vio.tell = vio_tell;

    MemBuf mem;
    mem.cap = (sf_count_t)(44 + n * 2 + 4096);
    mem.data = (uint8_t *)malloc((size_t)mem.cap);
    mem.len = 0;
    mem.pos = 0;

    SF_INFO winfo;
    memset(&winfo, 0, sizeof(winfo));
    winfo.samplerate = sr;
    winfo.channels = 1;
    winfo.format = SF_FORMAT_WAV | SF_FORMAT_PCM_16;
    SNDFILE *wf = sf_open_virtual(&vio, SFM_WRITE, &winfo, &mem);
    if (!wf) {
        fprintf(stderr, "libsndfile write error: %s\n", sf_strerror(NULL));
        exit(1);
    }
    sf_writef_double(wf, samples, (sf_count_t)n);
    sf_close(wf);

    mem.pos = 0;
    SF_INFO rinfo;
    memset(&rinfo, 0, sizeof(rinfo));
    SNDFILE *rf = sf_open_virtual(&vio, SFM_READ, &rinfo, &mem);
    if (!rf) {
        fprintf(stderr, "libsndfile read error: %s\n", sf_strerror(NULL));
        exit(1);
    }
    double *dec = (double *)malloc((size_t)n * sizeof(double));
    sf_readf_double(rf, dec, (sf_count_t)n);
    sf_close(rf);

    free(mem.data);
    return dec;
}

static void print_run(const char *name, const double *times, int runs, double checksum) {
    printf("BENCH|%s|%.6f|", name, checksum);
    for (int i = 0; i < runs; ++i) {
        if (i > 0) printf(",");
        printf("%.4f", times[i]);
    }
    printf("\n");
}

int main(void) {
    const int sr = 44100;
    const int warmup = 3;
    const int runs = 9;

    printf("VERSION|C FFTW3 + libsndfile (-O3)\n");
    printf("LIBVER|sndfile|%s\n", sf_version_string());

    double *sig262k = make_signal(262144, sr);
    double *sig65k = make_signal(65536, sr);

    /* 1. Biquad IIR */
    Biquad lp = biquad_lowpass(1200.0, 0.707, sr);
    double chk1 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        double *out = biquad_process(&lp, sig262k, 262144);
        chk1 = sum_abs(out, 262144);
        free(out);
    }
    double t1[16];
    for (int r = 0; r < runs; ++r) {
        double s0 = now_ms();
        double *out = biquad_process(&lp, sig262k, 262144);
        double s1 = now_ms();
        chk1 = sum_abs(out, 262144);
        free(out);
        t1[r] = s1 - s0;
    }
    print_run("biquad_lowpass", t1, runs, chk1);

    /* 2. 64th-order (65-tap) FIR */
    int m = 0;
    double *kern = fir_lowpass_kernel(2400.0, sr, 65, &m);
    double chk2 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        double *out = apply_fir(sig65k, 65536, kern, m);
        chk2 = sum_abs(out, 65536);
        free(out);
    }
    double t2[16];
    for (int r = 0; r < runs; ++r) {
        double s0 = now_ms();
        double *out = apply_fir(sig65k, 65536, kern, m);
        double s1 = now_ms();
        chk2 = sum_abs(out, 65536);
        free(out);
        t2[r] = s1 - s0;
    }
    print_run("fir_64tap", t2, runs, chk2);

    /* 3. STFT 1024 via FFTW3 */
    const int n_fft = 1024;
    const int hop = 256;
    double *win = hann_window(n_fft);
    double *fft_in = (double *)fftw_malloc(sizeof(double) * (size_t)n_fft);
    fftw_complex *fft_out = (fftw_complex *)fftw_malloc(sizeof(fftw_complex) * (size_t)(n_fft / 2 + 1));
    fftw_plan plan = fftw_plan_dft_r2c_1d(n_fft, fft_in, fft_out, FFTW_MEASURE);

    double chk3 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        int out_len = 0;
        double *sp = stft_fftw3(sig65k, 65536, n_fft, hop, win, plan, fft_in, fft_out, &out_len);
        chk3 = sum_abs(sp, out_len);
        free(sp);
    }
    double t3[16];
    for (int r = 0; r < runs; ++r) {
        double s0 = now_ms();
        int out_len = 0;
        double *sp = stft_fftw3(sig65k, 65536, n_fft, hop, win, plan, fft_in, fft_out, &out_len);
        double s1 = now_ms();
        chk3 = sum_abs(sp, out_len);
        free(sp);
        t3[r] = s1 - s0;
    }
    print_run("stft_1024", t3, runs, chk3);

    /* 4. 40-band Mel Spectrogram via FFTW3 */
    int *pts = mel_points(sr, n_fft, 40);
    double chk4 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        int out_len = 0;
        double *mel = mel_spectrogram_fftw3(sig65k, 65536, n_fft, hop, 40, win, pts, plan, fft_in, fft_out, &out_len);
        chk4 = sum_abs(mel, out_len);
        free(mel);
    }
    double t4[16];
    for (int r = 0; r < runs; ++r) {
        double s0 = now_ms();
        int out_len = 0;
        double *mel = mel_spectrogram_fftw3(sig65k, 65536, n_fft, hop, 40, win, pts, plan, fft_in, fft_out, &out_len);
        double s1 = now_ms();
        chk4 = sum_abs(mel, out_len);
        free(mel);
        t4[r] = s1 - s0;
    }
    print_run("mel_spectrogram", t4, runs, chk4);

    fftw_destroy_plan(plan);
    fftw_free(fft_in);
    fftw_free(fft_out);
    free(win);
    free(pts);

    /* 5. FM Chord + Karplus-Strong */
    const double notes[4] = {60.0, 64.0, 67.0, 71.0};
    double chk5 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        int nfm = 0, nks = 0;
        double *fm = synth_chord_fm_lut(notes, 4, 1.0, sr, 2.0, 2.5, &nfm);
        double *ks = karplus_strong(220.0, 1.0, sr, 0.996, 42, &nks);
        chk5 = sum_abs(fm, nfm) + sum_abs(ks, nks);
        free(fm);
        free(ks);
    }
    double t5[16];
    for (int r = 0; r < runs; ++r) {
        double s0 = now_ms();
        int nfm = 0, nks = 0;
        double *fm = synth_chord_fm_lut(notes, 4, 1.0, sr, 2.0, 2.5, &nfm);
        double *ks = karplus_strong(220.0, 1.0, sr, 0.996, 42, &nks);
        double s1 = now_ms();
        chk5 = sum_abs(fm, nfm) + sum_abs(ks, nks);
        free(fm);
        free(ks);
        t5[r] = s1 - s0;
    }
    print_run("synth_fm_ks", t5, runs, chk5);

    /* 6. WAV PCM16 Encode + Decode via libsndfile */
    double chk6 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        double *dec = wav_libsndfile_roundtrip(sig262k, 262144, sr);
        chk6 = sum_abs(dec, 262144);
        free(dec);
    }
    double t6[16];
    for (int r = 0; r < runs; ++r) {
        double s0 = now_ms();
        double *dec = wav_libsndfile_roundtrip(sig262k, 262144, sr);
        double s1 = now_ms();
        chk6 = sum_abs(dec, 262144);
        free(dec);
        t6[r] = s1 - s0;
    }
    print_run("wav_16bit_io", t6, runs, chk6);

    free(kern);
    free(sig262k);
    free(sig65k);
    return 0;
}
