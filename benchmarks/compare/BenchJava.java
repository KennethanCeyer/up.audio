// Java 21 JIT-warmed reference audio DSP benchmark (primitive double[] arrays)
import java.util.Locale;

public class BenchJava {
    static final double AUDIO_PI = 3.141592653589793;
    static final double AUDIO_TAU = 6.283185307179586;

    static double[] makeSignal(int n, int sr) {
        double[] s = new double[n];
        double fsr = (double) sr;
        for (int i = 0; i < n; i++) {
            double t = (double) i / fsr;
            s[i] = 0.5 * Math.sin(AUDIO_TAU * 440.0 * t)
                 + 0.3 * Math.sin(AUDIO_TAU * 1760.0 * t)
                 + 0.2 * Math.cos(AUDIO_TAU * 3520.0 * t);
        }
        return s;
    }

    static double sumAbs(double[] xs) {
        double acc = 0.0;
        for (double v : xs) acc += Math.abs(v);
        return acc;
    }

    static class Biquad {
        final double b0, b1, b2, a1, a2;
        Biquad(double b0, double b1, double b2, double a0, double a1, double a2) {
            double inv = 1.0 / a0;
            this.b0 = b0 * inv;
            this.b1 = b1 * inv;
            this.b2 = b2 * inv;
            this.a1 = a1 * inv;
            this.a2 = a2 * inv;
        }
        static Biquad lowpass(double cutoffHz, double q, int sr) {
            double w0 = AUDIO_TAU * cutoffHz / (double) sr;
            double cw = Math.cos(w0);
            double alpha = Math.sin(w0) / (2.0 * Math.max(0.05, q));
            return new Biquad(0.5 * (1.0 - cw), 1.0 - cw, 0.5 * (1.0 - cw), 1.0 + alpha, -2.0 * cw, 1.0 - alpha);
        }
        double[] process(double[] in) {
            double[] out = new double[in.length];
            double z1 = 0.0, z2 = 0.0;
            for (int i = 0; i < in.length; i++) {
                double x = in[i];
                double y = b0 * x + z1;
                z1 = b1 * x - a1 * y + z2;
                z2 = b2 * x - a2 * y;
                out[i] = y;
            }
            return out;
        }
    }

    static double[] firLowpassKernel(double cutoffHz, int sr, int taps) {
        int m = (taps % 2 == 0) ? taps + 1 : taps;
        double fc = cutoffHz / (double) sr;
        int half = m / 2;
        double[] k = new double[m];
        double tot = 0.0;
        for (int i = 0; i < m; i++) {
            double n = (double) (i - half);
            double sinc = (Math.abs(n) > 1e-9) ? (Math.sin(AUDIO_TAU * fc * n) / (AUDIO_PI * n)) : (2.0 * fc);
            double win = 0.54 - 0.46 * Math.cos(AUDIO_TAU * (double) i / (double) (m - 1));
            k[i] = sinc * win;
            tot += k[i];
        }
        for (int i = 0; i < m; i++) k[i] /= tot;
        return k;
    }

    static double[] applyFir(double[] in, double[] k) {
        int n = in.length;
        int m = k.length;
        int half = m / 2;
        double[] out = new double[n];
        for (int f = 0; f < n; f++) {
            double acc = 0.0;
            for (int j = 0; j < m; j++) {
                int sf = f + j - half;
                if (sf >= 0 && sf < n) acc += in[sf] * k[j];
            }
            out[f] = acc;
        }
        return out;
    }

    static void fftInPlace(double[] re, double[] im) {
        int n = re.length;
        int j = 0;
        for (int i = 1; i < n; i++) {
            int bit = n >> 1;
            while ((j & bit) != 0) { j ^= bit; bit >>= 1; }
            j ^= bit;
            if (i < j) {
                double tr = re[i]; re[i] = re[j]; re[j] = tr;
                double ti = im[i]; im[i] = im[j]; im[j] = ti;
            }
        }
        for (int sz = 2; sz <= n; sz <<= 1) {
            int half = sz >> 1;
            double ang = -AUDIO_TAU / (double) sz;
            double wlRe = Math.cos(ang);
            double wlIm = Math.sin(ang);
            for (int i = 0; i < n; i += sz) {
                double wRe = 1.0, wIm = 0.0;
                for (int k = 0; k < half; k++) {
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

    static double[] stft(double[] mono, int nFft, int hopSize) {
        int frames = mono.length;
        double[] win = new double[nFft];
        for (int i = 0; i < nFft; i++) {
            win[i] = 0.5 * (1.0 - Math.cos(AUDIO_TAU * (double) i / (double) (nFft - 1)));
        }
        int bins = nFft / 2 + 1;
        int nFrames = (frames > nFft) ? ((frames - nFft) / hopSize + 1) : 1;
        double[] mag = new double[nFrames * bins];
        double[] re = new double[nFft];
        double[] im = new double[nFft];
        for (int fi = 0; fi < nFrames; fi++) {
            int start = fi * hopSize;
            for (int k = 0; k < nFft; k++) {
                im[k] = 0.0;
                re[k] = (start + k < frames) ? (mono[start + k] * win[k]) : 0.0;
            }
            fftInPlace(re, im);
            for (int b = 0; b < bins; b++) {
                mag[fi * bins + b] = Math.sqrt(re[b] * re[b] + im[b] * im[b]);
            }
        }
        return mag;
    }

    static double[] synthChordFm(double[] notes, double dur, int sr, double modRatio, double modIndex) {
        int n = (int) Math.round(dur * (double) sr);
        double[] acc = new double[n];
        double scale = 0.8 / (double) Math.max(1, notes.length);
        int aN = Math.max(1, (int) Math.round(0.015 * sr));
        int dN = Math.max(1, (int) Math.round(0.15 * sr));
        int rN = Math.max(1, (int) Math.round(0.25 * sr));
        int rStart = Math.max(aN + dN, n - rN);
        double sustain = 0.65;
        double durSafe = Math.max(0.05, dur);
        for (double note : notes) {
            double hz = 440.0 * Math.pow(2.0, (note - 69.0) / 12.0);
            double modHz = hz * modRatio;
            for (int i = 0; i < n; i++) {
                double t = (double) i / (double) sr;
                double env = Math.exp(-3.0 * t / durSafe);
                double mod = modIndex * env * Math.sin(AUDIO_TAU * modHz * t);
                double s = scale * Math.sin(AUDIO_TAU * hz * t + mod);
                double g = sustain;
                if (i < aN) g = (double) i / (double) aN;
                else if (i < aN + dN) g = 1.0 - (1.0 - sustain) * (double) (i - aN) / (double) dN;
                else if (i >= rStart) g = sustain * (1.0 - (double) (i - rStart) / (double) Math.max(1, n - rStart));
                acc[i] += s * g;
            }
        }
        return acc;
    }

    static double[] karplusStrong(double freq, double dur, int sr, double decay, long seed) {
        int n = (int) Math.round(dur * (double) sr);
        int delayLen = Math.max(2, (int) Math.round((double) sr / Math.max(20.0, freq)));
        double[] ring = new double[delayLen];
        long st = seed + 918273L;
        for (int i = 0; i < delayLen; i++) {
            st = (st * 1103515245L + 12345L) & 2147483647L;
            ring[i] = (double) st / 1073741824.0 - 1.0;
        }
        double[] out = new double[n];
        int idx = 0;
        for (int i = 0; i < n; i++) {
            int nxt = (idx + 1) % delayLen;
            double cur = ring[idx];
            out[i] = cur;
            ring[idx] = 0.5 * decay * (cur + ring[nxt]);
            idx = nxt;
        }
        return out;
    }

    static void putU32Le(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xFF);
        b[off + 1] = (byte) ((v >>> 8) & 0xFF);
        b[off + 2] = (byte) ((v >>> 16) & 0xFF);
        b[off + 3] = (byte) ((v >>> 24) & 0xFF);
    }

    static void putU16Le(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xFF);
        b[off + 1] = (byte) ((v >>> 8) & 0xFF);
    }

    static byte[] wavEncode16(double[] samples, int sr) {
        int n = samples.length;
        int dataBytes = n * 2;
        byte[] out = new byte[44 + dataBytes];
        byte[] hdr1 = "RIFF".getBytes();
        System.arraycopy(hdr1, 0, out, 0, 4);
        putU32Le(out, 4, 36 + dataBytes);
        byte[] hdr2 = "WAVEfmt ".getBytes();
        System.arraycopy(hdr2, 0, out, 8, 8);
        putU32Le(out, 16, 16);
        putU16Le(out, 20, 1);
        putU16Le(out, 22, 1);
        putU32Le(out, 24, sr);
        putU32Le(out, 28, sr * 2);
        putU16Le(out, 32, 2);
        putU16Le(out, 34, 16);
        byte[] hdr3 = "data".getBytes();
        System.arraycopy(hdr3, 0, out, 36, 4);
        putU32Le(out, 40, dataBytes);
        for (int i = 0; i < n; i++) {
            double s = Math.max(-1.0, Math.min(1.0, samples[i]));
            int iv = (int) Math.round(s * 32767.0);
            if (iv > 32767) iv = 32767;
            if (iv < -32768) iv = -32768;
            out[44 + i * 2] = (byte) (iv & 0xFF);
            out[44 + i * 2 + 1] = (byte) ((iv >> 8) & 0xFF);
        }
        return out;
    }

    static double[] wavDecode16(byte[] data) {
        int dsz = (data[40] & 0xFF) | ((data[41] & 0xFF) << 8) | ((data[42] & 0xFF) << 16) | ((data[43] & 0xFF) << 24);
        int n = dsz / 2;
        double[] out = new double[n];
        for (int i = 0; i < n; i++) {
            short v = (short) ((data[44 + i * 2] & 0xFF) | ((data[44 + i * 2 + 1] & 0xFF) << 8));
            out[i] = (double) v / 32768.0;
        }
        return out;
    }

    static void printRun(String name, double[] times, double checksum) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.format(Locale.US, "BENCH|%s|%.6f|", name, checksum));
        for (int i = 0; i < times.length; i++) {
            if (i > 0) sb.append(",");
            sb.append(String.format(Locale.US, "%.4f", times[i]));
        }
        System.out.println(sb.toString());
    }

    public static void main(String[] args) {
        int sr = 44100;
        int warmup = 10;
        int runs = 11;
        double[] sig262k = makeSignal(262144, sr);
        double[] sig65k = makeSignal(65536, sr);

        Biquad lp = Biquad.lowpass(1200.0, 0.707, sr);
        double chk1 = 0.0;
        for (int w = 0; w < warmup; w++) chk1 = sumAbs(lp.process(sig262k));
        double[] t1 = new double[runs];
        for (int r = 0; r < runs; r++) {
            long s0 = System.nanoTime();
            double[] out = lp.process(sig262k);
            long s1 = System.nanoTime();
            chk1 = sumAbs(out);
            t1[r] = (s1 - s0) / 1e6;
        }
        printRun("biquad_lowpass", t1, chk1);

        double[] kern = firLowpassKernel(2400.0, sr, 65);
        double chk2 = 0.0;
        for (int w = 0; w < warmup; w++) chk2 = sumAbs(applyFir(sig65k, kern));
        double[] t2 = new double[runs];
        for (int r = 0; r < runs; r++) {
            long s0 = System.nanoTime();
            double[] out = applyFir(sig65k, kern);
            long s1 = System.nanoTime();
            chk2 = sumAbs(out);
            t2[r] = (s1 - s0) / 1e6;
        }
        printRun("fir_64tap", t2, chk2);

        double chk3 = 0.0;
        for (int w = 0; w < warmup; w++) chk3 = sumAbs(stft(sig65k, 1024, 256));
        double[] t3 = new double[runs];
        for (int r = 0; r < runs; r++) {
            long s0 = System.nanoTime();
            double[] sp = stft(sig65k, 1024, 256);
            long s1 = System.nanoTime();
            chk3 = sumAbs(sp);
            t3[r] = (s1 - s0) / 1e6;
        }
        printRun("stft_1024", t3, chk3);

        double[] notes = {60.0, 64.0, 67.0, 71.0};
        double chk4 = 0.0;
        for (int w = 0; w < warmup; w++) {
            double[] fm = synthChordFm(notes, 1.0, sr, 2.0, 2.5);
            double[] ks = karplusStrong(220.0, 1.0, sr, 0.996, 42L);
            chk4 = sumAbs(fm) + sumAbs(ks);
        }
        double[] t4 = new double[runs];
        for (int r = 0; r < runs; r++) {
            long s0 = System.nanoTime();
            double[] fm = synthChordFm(notes, 1.0, sr, 2.0, 2.5);
            double[] ks = karplusStrong(220.0, 1.0, sr, 0.996, 42L);
            long s1 = System.nanoTime();
            chk4 = sumAbs(fm) + sumAbs(ks);
            t4[r] = (s1 - s0) / 1e6;
        }
        printRun("synth_fm_ks", t4, chk4);

        double chk5 = 0.0;
        for (int w = 0; w < warmup; w++) {
            byte[] raw = wavEncode16(sig262k, sr);
            double[] dec = wavDecode16(raw);
            chk5 = sumAbs(dec);
        }
        double[] t5 = new double[runs];
        for (int r = 0; r < runs; r++) {
            long s0 = System.nanoTime();
            byte[] raw = wavEncode16(sig262k, sr);
            double[] dec = wavDecode16(raw);
            long s1 = System.nanoTime();
            chk5 = sumAbs(dec);
            t5[r] = (s1 - s0) / 1e6;
        }
        printRun("wav_16bit_io", t5, chk5);
    }
}
