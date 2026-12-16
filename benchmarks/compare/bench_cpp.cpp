// C++20 reference audio DSP benchmark (JUCE-style idiomatic std::vector<double>)
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <iostream>
#include <string>
#include <vector>

static constexpr double AUDIO_PI = 3.141592653589793;
static constexpr double AUDIO_TAU = 6.283185307179586;

static std::vector<double> makeSignal(int n, int sr) {
    std::vector<double> s(n);
    double fsr = static_cast<double>(sr);
    for (int i = 0; i < n; ++i) {
        double t = static_cast<double>(i) / fsr;
        s[i] = 0.5 * std::sin(AUDIO_TAU * 440.0 * t)
             + 0.3 * std::sin(AUDIO_TAU * 1760.0 * t)
             + 0.2 * std::cos(AUDIO_TAU * 3520.0 * t);
    }
    return s;
}

static double sumAbs(const std::vector<double>& xs) {
    double acc = 0.0;
    for (double v : xs) acc += std::fabs(v);
    return acc;
}

struct Biquad {
    double b0, b1, b2, a1, a2;
    static Biquad lowpass(double cutoffHz, double q, int sr) {
        double w0 = AUDIO_TAU * cutoffHz / static_cast<double>(sr);
        double cw = std::cos(w0);
        double alpha = std::sin(w0) / (2.0 * std::max(0.05, q));
        double inv = 1.0 / (1.0 + alpha);
        return {
            0.5 * (1.0 - cw) * inv,
            (1.0 - cw) * inv,
            0.5 * (1.0 - cw) * inv,
            (-2.0 * cw) * inv,
            (1.0 - alpha) * inv
        };
    }
    std::vector<double> process(const std::vector<double>& in) const {
        std::vector<double> out(in.size());
        double z1 = 0.0, z2 = 0.0;
        for (size_t i = 0; i < in.size(); ++i) {
            double x = in[i];
            double y = b0 * x + z1;
            z1 = b1 * x - a1 * y + z2;
            z2 = b2 * x - a2 * y;
            out[i] = y;
        }
        return out;
    }
};

static std::vector<double> firLowpassKernel(double cutoffHz, int sr, int taps) {
    int m = (taps % 2 == 0) ? taps + 1 : taps;
    double fc = cutoffHz / static_cast<double>(sr);
    int half = m / 2;
    std::vector<double> k(m, 0.0);
    double tot = 0.0;
    for (int i = 0; i < m; ++i) {
        double n = static_cast<double>(i - half);
        double sinc = (std::fabs(n) > 1e-9) ? (std::sin(AUDIO_TAU * fc * n) / (AUDIO_PI * n)) : (2.0 * fc);
        double win = 0.54 - 0.46 * std::cos(AUDIO_TAU * static_cast<double>(i) / static_cast<double>(m - 1));
        k[i] = sinc * win;
        tot += k[i];
    }
    for (int i = 0; i < m; ++i) k[i] /= tot;
    return k;
}

static std::vector<double> applyFir(const std::vector<double>& in, const std::vector<double>& k) {
    int n = static_cast<int>(in.size());
    int m = static_cast<int>(k.size());
    int half = m / 2;
    std::vector<double> out(n, 0.0);
    for (int f = 0; f < n; ++f) {
        double acc = 0.0;
        for (int j = 0; j < m; ++j) {
            int sf = f + j - half;
            if (sf >= 0 && sf < n) acc += in[sf] * k[j];
        }
        out[f] = acc;
    }
    return out;
}

static void fftInPlace(std::vector<double>& re, std::vector<double>& im) {
    int n = static_cast<int>(re.size());
    int j = 0;
    for (int i = 1; i < n; ++i) {
        int bit = n >> 1;
        while ((j & bit) != 0) { j ^= bit; bit >>= 1; }
        j ^= bit;
        if (i < j) {
            std::swap(re[i], re[j]);
            std::swap(im[i], im[j]);
        }
    }
    for (int sz = 2; sz <= n; sz <<= 1) {
        int half = sz >> 1;
        double ang = -AUDIO_TAU / static_cast<double>(sz);
        double wlRe = std::cos(ang);
        double wlIm = std::sin(ang);
        for (int i = 0; i < n; i += sz) {
            double wRe = 1.0, wIm = 0.0;
            for (int k = 0; k < half; ++k) {
                double ur = re[i + k], ui = im[i + k];
                double vr = re[i + k + half], vi = im[i + k + half];
                double tr = wRe * vr - wIm * vi;
                double ti = wRe * vi + wIm * vr;
                re[i + k] = ur + tr; im[i + k] = ui + ti;
                re[i + k + half] = ur - tr; im[i + k + half] = ui - ti;
                double nr = wRe * wlRe - wIm * wlIm;
                wIm = wRe * wlIm + wIm * wlRe;
                wRe = nr;
            }
        }
    }
}

static std::vector<double> stft(const std::vector<double>& mono, int nFft, int hopSize) {
    int frames = static_cast<int>(mono.size());
    std::vector<double> win(nFft);
    for (int i = 0; i < nFft; ++i) {
        win[i] = 0.5 * (1.0 - std::cos(AUDIO_TAU * static_cast<double>(i) / static_cast<double>(nFft - 1)));
    }
    int bins = nFft / 2 + 1;
    int nFrames = (frames > nFft) ? ((frames - nFft) / hopSize + 1) : 1;
    std::vector<double> mag(nFrames * bins, 0.0);
    std::vector<double> re(nFft), im(nFft);
    for (int fi = 0; fi < nFrames; ++fi) {
        int start = fi * hopSize;
        std::fill(im.begin(), im.end(), 0.0);
        for (int k = 0; k < nFft; ++k) {
            re[k] = (start + k < frames) ? (mono[start + k] * win[k]) : 0.0;
        }
        fftInPlace(re, im);
        for (int b = 0; b < bins; ++b) {
            mag[fi * bins + b] = std::sqrt(re[b] * re[b] + im[b] * im[b]);
        }
    }
    return mag;
}

static std::vector<double> synthChordFm(const std::vector<double>& midiNotes, double dur, int sr, double modRatio, double modIndex) {
    int n = static_cast<int>(std::llround(dur * static_cast<double>(sr)));
    std::vector<double> acc(n, 0.0);
    double scale = 0.8 / static_cast<double>(std::max<size_t>(1, midiNotes.size()));
    int aN = std::max(1, static_cast<int>(std::llround(0.015 * sr)));
    int dN = std::max(1, static_cast<int>(std::llround(0.15 * sr)));
    int rN = std::max(1, static_cast<int>(std::llround(0.25 * sr)));
    int rStart = std::max(aN + dN, n - rN);
    double sustain = 0.65;
    double durSafe = std::max(0.05, dur);
    for (double note : midiNotes) {
        double hz = 440.0 * std::pow(2.0, (note - 69.0) / 12.0);
        double modHz = hz * modRatio;
        for (int i = 0; i < n; ++i) {
            double t = static_cast<double>(i) / static_cast<double>(sr);
            double env = std::exp(-3.0 * t / durSafe);
            double mod = modIndex * env * std::sin(AUDIO_TAU * modHz * t);
            double s = scale * std::sin(AUDIO_TAU * hz * t + mod);
            double g = sustain;
            if (i < aN) g = static_cast<double>(i) / static_cast<double>(aN);
            else if (i < aN + dN) g = 1.0 - (1.0 - sustain) * static_cast<double>(i - aN) / static_cast<double>(dN);
            else if (i >= rStart) g = sustain * (1.0 - static_cast<double>(i - rStart) / static_cast<double>(std::max(1, n - rStart)));
            acc[i] += s * g;
        }
    }
    return acc;
}

static std::vector<double> karplusStrong(double freq, double dur, int sr, double decay, int64_t seed) {
    int n = static_cast<int>(std::llround(dur * static_cast<double>(sr)));
    int delayLen = std::max(2, static_cast<int>(std::llround(static_cast<double>(sr) / std::max(20.0, freq))));
    std::vector<double> ring(delayLen);
    int64_t st = seed + 918273;
    for (int i = 0; i < delayLen; ++i) {
        st = (st * 1103515245LL + 12345LL) & 2147483647LL;
        ring[i] = static_cast<double>(st) / 1073741824.0 - 1.0;
    }
    std::vector<double> out(n);
    int idx = 0;
    for (int i = 0; i < n; ++i) {
        int nxt = (idx + 1) % delayLen;
        double cur = ring[idx];
        out[i] = cur;
        ring[idx] = 0.5 * decay * (cur + ring[nxt]);
        idx = nxt;
    }
    return out;
}

static std::vector<uint8_t> wavEncode16(const std::vector<double>& samples, int sr) {
    int n = static_cast<int>(samples.size());
    int dataBytes = n * 2;
    std::vector<uint8_t> out(44 + dataBytes);
    std::memcpy(out.data(), "RIFF", 4);
    uint32_t riffSz = 36 + dataBytes;
    std::memcpy(out.data() + 4, &riffSz, 4);
    std::memcpy(out.data() + 8, "WAVEfmt ", 8);
    uint32_t fmtSz = 16; std::memcpy(out.data() + 16, &fmtSz, 4);
    uint16_t pcm = 1, ch = 1; std::memcpy(out.data() + 20, &pcm, 2); std::memcpy(out.data() + 22, &ch, 2);
    uint32_t srU = sr, byteRate = sr * 2; std::memcpy(out.data() + 24, &srU, 4); std::memcpy(out.data() + 28, &byteRate, 4);
    uint16_t align = 2, bits = 16; std::memcpy(out.data() + 32, &align, 2); std::memcpy(out.data() + 34, &bits, 2);
    std::memcpy(out.data() + 36, "data", 4);
    uint32_t dSz = dataBytes; std::memcpy(out.data() + 40, &dSz, 4);
    for (int i = 0; i < n; ++i) {
        double s = std::clamp(samples[i], -1.0, 1.0);
        int iv = static_cast<int>(std::llround(s * 32767.0));
        if (iv > 32767) iv = 32767;
        if (iv < -32768) iv = -32768;
        int16_t v = static_cast<int16_t>(iv);
        std::memcpy(out.data() + 44 + i * 2, &v, 2);
    }
    return out;
}

static std::vector<double> wavDecode16(const std::vector<uint8_t>& data) {
    uint32_t dSz = 0;
    std::memcpy(&dSz, data.data() + 40, 4);
    int n = static_cast<int>(dSz / 2);
    std::vector<double> out(n);
    for (int i = 0; i < n; ++i) {
        int16_t v = 0;
        std::memcpy(&v, data.data() + 44 + i * 2, 2);
        out[i] = static_cast<double>(v) / 32768.0;
    }
    return out;
}

static void printRun(const char* name, const std::vector<double>& times, double checksum) {
    std::printf("BENCH|%s|%.6f|", name, checksum);
    for (size_t i = 0; i < times.size(); ++i) {
        if (i > 0) std::printf(",");
        std::printf("%.4f", times[i]);
    }
    std::printf("\n");
}

int main() {
    const int sr = 44100;
    const int warmup = 3;
    const int runs = 11;
    auto sig262k = makeSignal(262144, sr);
    auto sig65k = makeSignal(65536, sr);
    using clk = std::chrono::steady_clock;

    // 1. Biquad Lowpass
    auto lp = Biquad::lowpass(1200.0, 0.707, sr);
    double chk1 = 0.0;
    for (int w = 0; w < warmup; ++w) chk1 = sumAbs(lp.process(sig262k));
    std::vector<double> t1;
    for (int r = 0; r < runs; ++r) {
        auto s0 = clk::now();
        auto out = lp.process(sig262k);
        auto s1 = clk::now();
        chk1 = sumAbs(out);
        t1.push_back(std::chrono::duration<double, std::milli>(s1 - s0).count());
    }
    printRun("biquad_lowpass", t1, chk1);

    // 2. 65-tap FIR
    auto kern = firLowpassKernel(2400.0, sr, 65);
    double chk2 = 0.0;
    for (int w = 0; w < warmup; ++w) chk2 = sumAbs(applyFir(sig65k, kern));
    std::vector<double> t2;
    for (int r = 0; r < runs; ++r) {
        auto s0 = clk::now();
        auto out = applyFir(sig65k, kern);
        auto s1 = clk::now();
        chk2 = sumAbs(out);
        t2.push_back(std::chrono::duration<double, std::milli>(s1 - s0).count());
    }
    printRun("fir_64tap", t2, chk2);

    // 3. STFT 1024
    double chk3 = 0.0;
    for (int w = 0; w < warmup; ++w) chk3 = sumAbs(stft(sig65k, 1024, 256));
    std::vector<double> t3;
    for (int r = 0; r < runs; ++r) {
        auto s0 = clk::now();
        auto sp = stft(sig65k, 1024, 256);
        auto s1 = clk::now();
        chk3 = sumAbs(sp);
        t3.push_back(std::chrono::duration<double, std::milli>(s1 - s0).count());
    }
    printRun("stft_1024", t3, chk3);

    // 4. Polyphonic FM + Karplus-Strong
    std::vector<double> notes = {60.0, 64.0, 67.0, 71.0};
    double chk4 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        auto fm = synthChordFm(notes, 1.0, sr, 2.0, 2.5);
        auto ks = karplusStrong(220.0, 1.0, sr, 0.996, 42);
        chk4 = sumAbs(fm) + sumAbs(ks);
    }
    std::vector<double> t4;
    for (int r = 0; r < runs; ++r) {
        auto s0 = clk::now();
        auto fm = synthChordFm(notes, 1.0, sr, 2.0, 2.5);
        auto ks = karplusStrong(220.0, 1.0, sr, 0.996, 42);
        auto s1 = clk::now();
        chk4 = sumAbs(fm) + sumAbs(ks);
        t4.push_back(std::chrono::duration<double, std::milli>(s1 - s0).count());
    }
    printRun("synth_fm_ks", t4, chk4);

    // 5. WAV 16-bit Encode + Decode
    double chk5 = 0.0;
    for (int w = 0; w < warmup; ++w) {
        auto raw = wavEncode16(sig262k, sr);
        auto dec = wavDecode16(raw);
        chk5 = sumAbs(dec);
    }
    std::vector<double> t5;
    for (int r = 0; r < runs; ++r) {
        auto s0 = clk::now();
        auto raw = wavEncode16(sig262k, sr);
        auto dec = wavDecode16(raw);
        auto s1 = clk::now();
        chk5 = sumAbs(dec);
        t5.push_back(std::chrono::duration<double, std::milli>(s1 - s0).count());
    }
    printRun("wav_16bit_io", t5, chk5);
    return 0;
}
