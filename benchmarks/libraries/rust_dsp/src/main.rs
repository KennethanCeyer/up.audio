// Fair DSP Peer-Library Benchmark: Rust rustfft + hound (--release, target-cpu=native)
// Uses production rustfft (SIMD FFT planner) and hound (RIFF WAV codec) with
// branch-free symmetric FIR and LUT FM synthesis matching up.audio algorithmically.

use std::io::Cursor;
use std::time::Instant;

use hound::{SampleFormat, WavReader, WavSpec, WavWriter};
use rustfft::{num_complex::Complex, Fft, FftPlanner};

const AUDIO_PI: f64 = 3.141592653589793;
const AUDIO_TAU: f64 = 6.283185307179586;

fn make_signal(n: usize, sr: usize) -> Vec<f64> {
    let fsr = sr as f64;
    let mut s = vec![0.0_f64; n];
    for i in 0..n {
        let t = (i as f64) / fsr;
        s[i] = 0.5 * (AUDIO_TAU * 440.0 * t).sin()
            + 0.3 * (AUDIO_TAU * 1760.0 * t).sin()
            + 0.2 * (AUDIO_TAU * 3520.0 * t).cos();
    }
    s
}

fn sum_abs(xs: &[f64]) -> f64 {
    xs.iter().map(|v| v.abs()).sum()
}

struct Biquad {
    b0: f64,
    b1: f64,
    b2: f64,
    a1: f64,
    a2: f64,
}

impl Biquad {
    fn lowpass(cutoff_hz: f64, q: f64, sr: usize) -> Self {
        let w0 = AUDIO_TAU * cutoff_hz / (sr as f64);
        let cw = w0.cos();
        let alpha = w0.sin() / (2.0 * q.max(0.05));
        let inv = 1.0 / (1.0 + alpha);
        Self {
            b0: 0.5 * (1.0 - cw) * inv,
            b1: (1.0 - cw) * inv,
            b2: 0.5 * (1.0 - cw) * inv,
            a1: (-2.0 * cw) * inv,
            a2: (1.0 - alpha) * inv,
        }
    }

    fn process(&self, input: &[f64]) -> Vec<f64> {
        let mut out = vec![0.0_f64; input.len()];
        let (b0, b1, b2, a1, a2) = (self.b0, self.b1, self.b2, self.a1, self.a2);
        let mut z1 = 0.0_f64;
        let mut z2 = 0.0_f64;
        for (dst, &x) in out.iter_mut().zip(input.iter()) {
            let y = b0 * x + z1;
            z1 = b1 * x - a1 * y + z2;
            z2 = b2 * x - a2 * y;
            *dst = y;
        }
        out
    }
}

fn fir_lowpass_kernel(cutoff_hz: f64, sr: usize, taps: usize) -> Vec<f64> {
    let m = if taps % 2 == 0 { taps + 1 } else { taps };
    let fc = cutoff_hz / (sr as f64);
    let half = (m / 2) as isize;
    let mut k = vec![0.0_f64; m];
    let mut tot = 0.0_f64;
    for i in 0..m {
        let n = (i as isize - half) as f64;
        let sinc = if n.abs() > 1e-9 {
            (AUDIO_TAU * fc * n).sin() / (AUDIO_PI * n)
        } else {
            2.0 * fc
        };
        let win = 0.54 - 0.46 * (AUDIO_TAU * (i as f64) / ((m - 1) as f64)).cos();
        k[i] = sinc * win;
        tot += k[i];
    }
    for v in k.iter_mut() {
        *v /= tot;
    }
    k
}

// Fair branch-free symmetric linear-phase FIR convolution (auto-vectorizable by LLVM)
fn apply_fir(input: &[f64], kernel: &[f64]) -> Vec<f64> {
    let n = input.len();
    let m = kernel.len();
    let mut out = vec![0.0_f64; n];
    if n == 0 || m == 0 {
        return out;
    }
    let half = m / 2;
    let left_lim = half.min(n);
    for f in 0..left_lim {
        let mut acc = 0.0_f64;
        let j_start = half - f;
        let j_end = m.min(n - f + half);
        for j in j_start..j_end {
            acc += input[f + j - half] * kernel[j];
        }
        out[f] = acc;
    }
    let right_edge = n.saturating_sub(m - 1 - half).max(half);
    let k_center = kernel[half];
    let k_half = &kernel[..half];
    for f in half..right_edge {
        let base = f - half;
        let top = base + (m - 1);
        let mut acc = input[f] * k_center;
        let left_slice = &input[base..base + half];
        for j in 0..half {
            acc += (left_slice[j] + input[top - j]) * k_half[j];
        }
        out[f] = acc;
    }
    for f in right_edge..n {
        let mut acc = 0.0_f64;
        let j_start = half.saturating_sub(f);
        let j_end = m.min(n - f + half);
        for j in j_start..j_end {
            acc += input[f + j - half] * kernel[j];
        }
        out[f] = acc;
    }
    out
}

fn hann_window(n: usize) -> Vec<f64> {
    let denom = (n - 1) as f64;
    (0..n)
        .map(|i| 0.5 * (1.0 - (AUDIO_TAU * (i as f64) / denom).cos()))
        .collect()
}

fn stft_rustfft(
    mono: &[f64],
    n_fft: usize,
    hop_size: usize,
    win: &[f64],
    fft: &dyn Fft<f64>,
    buf: &mut [Complex<f64>],
    scratch: &mut [Complex<f64>],
) -> Vec<f64> {
    let frames = mono.len();
    let bins = n_fft / 2 + 1;
    let n_frames = if frames > n_fft {
        (frames - n_fft) / hop_size + 1
    } else {
        1
    };
    let mut mag = vec![0.0_f64; n_frames * bins];
    for fi in 0..n_frames {
        let start = fi * hop_size;
        let slice = &mono[start..start + n_fft];
        for k in 0..n_fft {
            buf[k] = Complex::new(slice[k] * win[k], 0.0);
        }
        fft.process_with_scratch(buf, scratch);
        let dst = &mut mag[fi * bins..(fi + 1) * bins];
        for b in 0..bins {
            dst[b] = buf[b].norm();
        }
    }
    mag
}

fn hz_to_mel(hz: f64) -> f64 {
    2595.0 * (1.0 + hz / 700.0).log10()
}

fn mel_to_hz(mel: f64) -> f64 {
    700.0 * (10.0_f64.powf(mel / 2595.0) - 1.0)
}

fn mel_points(sr: usize, n_fft: usize, n_mels: usize) -> Vec<usize> {
    let bins = n_fft / 2 + 1;
    let mel_min = hz_to_mel(0.0);
    let mel_max = hz_to_mel((sr as f64) * 0.5);
    let mut pts = vec![0_usize; n_mels + 2];
    for i in 0..(n_mels + 2) {
        let m = mel_min + (mel_max - mel_min) * (i as f64) / ((n_mels + 1) as f64);
        let hz = mel_to_hz(m);
        let p = (((n_fft + 1) as f64) * hz / (sr as f64)).floor() as usize;
        pts[i] = p.min(bins - 1);
    }
    pts
}

fn mel_spectrogram_rustfft(
    mono: &[f64],
    n_fft: usize,
    hop_size: usize,
    n_mels: usize,
    win: &[f64],
    pts: &[usize],
    fft: &dyn Fft<f64>,
    buf: &mut [Complex<f64>],
    scratch: &mut [Complex<f64>],
) -> Vec<f64> {
    let frames = mono.len();
    let bins = n_fft / 2 + 1;
    let n_frames = if frames > n_fft {
        (frames - n_fft) / hop_size + 1
    } else {
        1
    };
    let mut out = vec![0.0_f64; n_frames * n_mels];
    let mut power = vec![0.0_f64; bins];
    for fi in 0..n_frames {
        let start = fi * hop_size;
        let slice = &mono[start..start + n_fft];
        for k in 0..n_fft {
            buf[k] = Complex::new(slice[k] * win[k], 0.0);
        }
        fft.process_with_scratch(buf, scratch);
        for b in 0..bins {
            power[b] = buf[b].norm_sqr();
        }
        let row = &mut out[fi * n_mels..(fi + 1) * n_mels];
        for m in 0..n_mels {
            let (b_l, b_c, b_r) = (pts[m], pts[m + 1], pts[m + 2]);
            let mut acc = 0.0_f64;
            let d1 = (b_c.saturating_sub(b_l)).max(1) as f64;
            for b in b_l..b_c {
                acc += power[b] * ((b - b_l) as f64 / d1);
            }
            let d2 = (b_r.saturating_sub(b_c)).max(1) as f64;
            for b in b_c..=b_r {
                acc += power[b] * ((b_r - b) as f64 / d2);
            }
            row[m] = (acc + 1e-10).ln();
        }
    }
    out
}

// Fair LUT-based 4-voice polyphonic FM chord matching up.audio algorithmically
fn synth_chord_fm_lut(notes: &[f64], dur: f64, sr: usize, mod_ratio: f64, mod_index: f64) -> Vec<f64> {
    let n = (dur * (sr as f64)).round() as usize;
    let mut acc = vec![0.0_f64; n];
    const LUT_N: usize = 4096;
    const LUT_MASK: usize = 4095;
    let mut lut = [0.0_f64; LUT_N + 1];
    let lut_step = AUDIO_TAU / (LUT_N as f64);
    for k in 0..=LUT_N {
        lut[k] = ((k as f64) * lut_step).sin();
    }
    let fsr = sr as f64;
    let f_lut = LUT_N as f64;
    let scale = 0.8 / (notes.len().max(1) as f64);
    let mod_scale = mod_index * f_lut / AUDIO_TAU;
    let env_step = (-3.0 / (dur.max(0.05) * fsr)).exp();

    let a_n = ((0.015 * fsr).round() as usize).max(1);
    let d_n = ((0.15 * fsr).round() as usize).max(1);
    let r_n = ((0.25 * fsr).round() as usize).max(1);
    let r_start = (a_n + d_n).max(n.saturating_sub(r_n));
    let sustain = 0.65_f64;
    let inv_a = 1.0 / (a_n as f64);
    let inv_d = (1.0 - sustain) / (d_n as f64);
    let inv_r = sustain / ((n - r_start).max(1) as f64);

    for &note in notes {
        let hz = 440.0 * 2.0_f64.powf((note - 69.0) / 12.0);
        let car_inc = hz * f_lut / fsr;
        let mod_inc = (hz * mod_ratio) * f_lut / fsr;
        let mut env = 1.0_f64;
        let mut car_pos = 0.0_f64;
        let mut mod_pos = 0.0_f64;
        for i in 0..n {
            let mi = mod_pos as usize;
            let mf = mod_pos - (mi as f64);
            let mi0 = mi & LUT_MASK;
            let m_sin = lut[mi0] + mf * (lut[mi0 + 1] - lut[mi0]);

            let c_pos = car_pos + (mod_scale * env) * m_sin;
            let ci = c_pos.floor() as isize;
            let cf = c_pos - (ci as f64);
            let ci0 = (ci as usize) & LUT_MASK;
            let c_sin = lut[ci0] + cf * (lut[ci0 + 1] - lut[ci0]);

            let g = if i < a_n {
                (i as f64) * inv_a
            } else if i < a_n + d_n {
                1.0 - ((i - a_n) as f64) * inv_d
            } else if i >= r_start {
                sustain - ((i - r_start) as f64) * inv_r
            } else {
                sustain
            };
            acc[i] += scale * g * c_sin;
            car_pos += car_inc;
            if car_pos >= f_lut {
                car_pos -= f_lut;
            }
            mod_pos += mod_inc;
            if mod_pos >= f_lut {
                mod_pos -= f_lut;
            }
            env *= env_step;
        }
    }
    acc
}

fn karplus_strong(freq: f64, dur: f64, sr: usize, decay: f64, seed: i64) -> Vec<f64> {
    let n = (dur * (sr as f64)).round() as usize;
    let delay_len = (((sr as f64) / freq.max(20.0)).round() as usize).max(2);
    let mut ring = vec![0.0_f64; delay_len];
    let mut st: i64 = seed + 918273;
    for v in ring.iter_mut() {
        st = (st.wrapping_mul(1103515245).wrapping_add(12345)) & 2147483647;
        *v = (st as f64) / 1073741824.0 - 1.0;
    }
    let mut out = vec![0.0_f64; n];
    let half_decay = 0.5 * decay;
    let mut idx = 0_usize;
    for o in out.iter_mut() {
        let mut nxt = idx + 1;
        if nxt == delay_len {
            nxt = 0;
        }
        let cur = ring[idx];
        *o = cur;
        ring[idx] = half_decay * (cur + ring[nxt]);
        idx = nxt;
    }
    out
}

fn wav_hound_roundtrip(samples: &[f64], sr: u32) -> Vec<f64> {
    let spec = WavSpec {
        channels: 1,
        sample_rate: sr,
        bits_per_sample: 16,
        sample_format: SampleFormat::Int,
    };
    let mut cursor = Cursor::new(Vec::with_capacity(44 + samples.len() * 2));
    {
        let mut writer = WavWriter::new(&mut cursor, spec).expect("hound WavWriter");
        for &s in samples {
            let clamped = s.clamp(-1.0, 1.0);
            let iv = (clamped * 32767.0).round().clamp(-32768.0, 32767.0) as i16;
            writer.write_sample(iv).expect("hound write_sample");
        }
        writer.finalize().expect("hound finalize");
    }
    let raw = cursor.into_inner();
    let mut reader = WavReader::new(Cursor::new(raw.as_slice())).expect("hound WavReader");
    let inv = 1.0 / 32768.0;
    let mut out = Vec::with_capacity(samples.len());
    for s in reader.samples::<i16>() {
        out.push((s.expect("hound read sample") as f64) * inv);
    }
    out
}

fn print_run(name: &str, times: &[f64], checksum: f64) {
    let joined: Vec<String> = times.iter().map(|t| format!("{:.4}", t)).collect();
    println!("BENCH|{}|{:.6}|{}", name, checksum, joined.join(","));
}

fn main() {
    let sr = 44100_usize;
    let warmup = 3;
    let runs = 9;

    println!("VERSION|Rust rustfft 6.2 + hound 3.5 (--release)");

    let sig262k = make_signal(262144, sr);
    let sig65k = make_signal(65536, sr);

    // 1. Biquad IIR
    let lp = Biquad::lowpass(1200.0, 0.707, sr);
    let mut chk1 = 0.0;
    for _ in 0..warmup {
        chk1 = sum_abs(&lp.process(&sig262k));
    }
    let mut t1 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let out = lp.process(&sig262k);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk1 = sum_abs(&out);
        t1.push(dt);
    }
    print_run("biquad_lowpass", &t1, chk1);

    // 2. 64th-order (65-tap) FIR
    let kern = fir_lowpass_kernel(2400.0, sr, 65);
    let mut chk2 = 0.0;
    for _ in 0..warmup {
        chk2 = sum_abs(&apply_fir(&sig65k, &kern));
    }
    let mut t2 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let out = apply_fir(&sig65k, &kern);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk2 = sum_abs(&out);
        t2.push(dt);
    }
    print_run("fir_64tap", &t2, chk2);

    // 3. STFT 1024 via rustfft
    let win = hann_window(1024);
    let mut planner = FftPlanner::<f64>::new();
    let fft = planner.plan_fft_forward(1024);
    let mut fft_buf = vec![Complex::new(0.0, 0.0); 1024];
    let mut scratch = vec![Complex::new(0.0, 0.0); fft.get_inplace_scratch_len()];
    let mut chk3 = 0.0;
    for _ in 0..warmup {
        chk3 = sum_abs(&stft_rustfft(&sig65k, 1024, 256, &win, fft.as_ref(), &mut fft_buf, &mut scratch));
    }
    let mut t3 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let sp = stft_rustfft(&sig65k, 1024, 256, &win, fft.as_ref(), &mut fft_buf, &mut scratch);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk3 = sum_abs(&sp);
        t3.push(dt);
    }
    print_run("stft_1024", &t3, chk3);

    // 4. 40-band Mel Spectrogram via rustfft
    let pts = mel_points(sr, 1024, 40);
    let mut chk4 = 0.0;
    for _ in 0..warmup {
        chk4 = sum_abs(&mel_spectrogram_rustfft(&sig65k, 1024, 256, 40, &win, &pts, fft.as_ref(), &mut fft_buf, &mut scratch));
    }
    let mut t4 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let mel = mel_spectrogram_rustfft(&sig65k, 1024, 256, 40, &win, &pts, fft.as_ref(), &mut fft_buf, &mut scratch);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk4 = sum_abs(&mel);
        t4.push(dt);
    }
    print_run("mel_spectrogram", &t4, chk4);

    // 5. Polyphonic FM Chord + Karplus-Strong
    let notes = [60.0, 64.0, 67.0, 71.0];
    let mut chk5 = 0.0;
    for _ in 0..warmup {
        let fm = synth_chord_fm_lut(&notes, 1.0, sr, 2.0, 2.5);
        let ks = karplus_strong(220.0, 1.0, sr, 0.996, 42);
        chk5 = sum_abs(&fm) + sum_abs(&ks);
    }
    let mut t5 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let fm = synth_chord_fm_lut(&notes, 1.0, sr, 2.0, 2.5);
        let ks = karplus_strong(220.0, 1.0, sr, 0.996, 42);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk5 = sum_abs(&fm) + sum_abs(&ks);
        t5.push(dt);
    }
    print_run("synth_fm_ks", &t5, chk5);

    // 6. WAV PCM16 Encode + Decode via hound
    let mut chk6 = 0.0;
    for _ in 0..warmup {
        chk6 = sum_abs(&wav_hound_roundtrip(&sig262k, sr as u32));
    }
    let mut t6 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let dec = wav_hound_roundtrip(&sig262k, sr as u32);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk6 = sum_abs(&dec);
        t6.push(dt);
    }
    print_run("wav_16bit_io", &t6, chk6);
}
