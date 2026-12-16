// Rust reference audio DSP benchmark (dasp/rustfft-style idiomatic f64 slices)
use std::time::Instant;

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
        let mut z1 = 0.0_f64;
        let mut z2 = 0.0_f64;
        for (i, &x) in input.iter().enumerate() {
            let y = self.b0 * x + z1;
            z1 = self.b1 * x - self.a1 * y + z2;
            z2 = self.b2 * x - self.a2 * y;
            out[i] = y;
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

fn apply_fir(input: &[f64], kernel: &[f64]) -> Vec<f64> {
    let n = input.len();
    let m = kernel.len();
    let half = (m / 2) as isize;
    let mut out = vec![0.0_f64; n];
    for f in 0..n {
        let mut acc = 0.0_f64;
        for j in 0..m {
            let sf = (f as isize) + (j as isize) - half;
            if sf >= 0 && (sf as usize) < n {
                acc += input[sf as usize] * kernel[j];
            }
        }
        out[f] = acc;
    }
    out
}

fn fft_in_place(re: &mut [f64], im: &mut [f64]) {
    let n = re.len();
    let mut j = 0_usize;
    for i in 1..n {
        let mut bit = n >> 1;
        while (j & bit) != 0 {
            j ^= bit;
            bit >>= 1;
        }
        j ^= bit;
        if i < j {
            re.swap(i, j);
            im.swap(i, j);
        }
    }
    let mut sz = 2_usize;
    while sz <= n {
        let half = sz >> 1;
        let ang = -AUDIO_TAU / (sz as f64);
        let wl_re = ang.cos();
        let wl_im = ang.sin();
        let mut i = 0_usize;
        while i < n {
            let mut w_re = 1.0_f64;
            let mut w_im = 0.0_f64;
            for k in 0..half {
                let ur = re[i + k];
                let ui = im[i + k];
                let vr = re[i + k + half];
                let vi = im[i + k + half];
                let tr = w_re * vr - w_im * vi;
                let ti = w_re * vi + w_im * vr;
                re[i + k] = ur + tr;
                im[i + k] = ui + ti;
                re[i + k + half] = ur - tr;
                im[i + k + half] = ui - ti;
                let nr = w_re * wl_re - w_im * wl_im;
                w_im = w_re * wl_im + w_im * wl_re;
                w_re = nr;
            }
            i += sz;
        }
        sz <<= 1;
    }
}

fn stft(mono: &[f64], n_fft: usize, hop_size: usize) -> Vec<f64> {
    let frames = mono.len();
    let mut win = vec![0.0_f64; n_fft];
    for i in 0..n_fft {
        win[i] = 0.5 * (1.0 - (AUDIO_TAU * (i as f64) / ((n_fft - 1) as f64)).cos());
    }
    let bins = n_fft / 2 + 1;
    let n_frames = if frames > n_fft {
        (frames - n_fft) / hop_size + 1
    } else {
        1
    };
    let mut mag = vec![0.0_f64; n_frames * bins];
    let mut re = vec![0.0_f64; n_fft];
    let mut im = vec![0.0_f64; n_fft];
    for fi in 0..n_frames {
        let start = fi * hop_size;
        im.fill(0.0);
        for k in 0..n_fft {
            re[k] = if start + k < frames {
                mono[start + k] * win[k]
            } else {
                0.0
            };
        }
        fft_in_place(&mut re, &mut im);
        for b in 0..bins {
            mag[fi * bins + b] = (re[b] * re[b] + im[b] * im[b]).sqrt();
        }
    }
    mag
}

fn synth_chord_fm(notes: &[f64], dur: f64, sr: usize, mod_ratio: f64, mod_index: f64) -> Vec<f64> {
    let n = (dur * (sr as f64)).round() as usize;
    let mut acc = vec![0.0_f64; n];
    let scale = 0.8 / (notes.len().max(1) as f64);
    let a_n = ((0.015 * (sr as f64)).round() as usize).max(1);
    let d_n = ((0.15 * (sr as f64)).round() as usize).max(1);
    let r_n = ((0.25 * (sr as f64)).round() as usize).max(1);
    let r_start = (a_n + d_n).max(n.saturating_sub(r_n));
    let sustain = 0.65_f64;
    let dur_safe = dur.max(0.05);
    for &note in notes {
        let hz = 440.0 * 2.0_f64.powf((note - 69.0) / 12.0);
        let mod_hz = hz * mod_ratio;
        for i in 0..n {
            let t = (i as f64) / (sr as f64);
            let env = (-3.0 * t / dur_safe).exp();
            let m = mod_index * env * (AUDIO_TAU * mod_hz * t).sin();
            let s = scale * (AUDIO_TAU * hz * t + m).sin();
            let g = if i < a_n {
                (i as f64) / (a_n as f64)
            } else if i < a_n + d_n {
                1.0 - (1.0 - sustain) * ((i - a_n) as f64) / (d_n as f64)
            } else if i >= r_start {
                sustain * (1.0 - ((i - r_start) as f64) / ((n - r_start).max(1) as f64))
            } else {
                sustain
            };
            acc[i] += s * g;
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
    let mut idx = 0_usize;
    for o in out.iter_mut() {
        let nxt = (idx + 1) % delay_len;
        let cur = ring[idx];
        *o = cur;
        ring[idx] = 0.5 * decay * (cur + ring[nxt]);
        idx = nxt;
    }
    out
}

fn wav_encode16(samples: &[f64], sr: usize) -> Vec<u8> {
    let n = samples.len();
    let data_bytes = (n * 2) as u32;
    let mut out = vec![0_u8; 44 + (data_bytes as usize)];
    out[0..4].copy_from_slice(b"RIFF");
    out[4..8].copy_from_slice(&(36 + data_bytes).to_le_bytes());
    out[8..16].copy_from_slice(b"WAVEfmt ");
    out[16..20].copy_from_slice(&16_u32.to_le_bytes());
    out[20..22].copy_from_slice(&1_u16.to_le_bytes());
    out[22..24].copy_from_slice(&1_u16.to_le_bytes());
    out[24..28].copy_from_slice(&(sr as u32).to_le_bytes());
    out[28..32].copy_from_slice(&((sr * 2) as u32).to_le_bytes());
    out[32..34].copy_from_slice(&2_u16.to_le_bytes());
    out[34..36].copy_from_slice(&16_u16.to_le_bytes());
    out[36..40].copy_from_slice(b"data");
    out[40..44].copy_from_slice(&data_bytes.to_le_bytes());
    for (i, &sample) in samples.iter().enumerate() {
        let s = sample.clamp(-1.0, 1.0);
        let iv = (s * 32767.0).round().clamp(-32768.0, 32767.0) as i16;
        let b = iv.to_le_bytes();
        out[44 + i * 2] = b[0];
        out[44 + i * 2 + 1] = b[1];
    }
    out
}

fn wav_decode16(data: &[u8]) -> Vec<f64> {
    let dsz = u32::from_le_bytes([data[40], data[41], data[42], data[43]]) as usize;
    let n = dsz / 2;
    let mut out = vec![0.0_f64; n];
    for i in 0..n {
        let v = i16::from_le_bytes([data[44 + i * 2], data[44 + i * 2 + 1]]);
        out[i] = (v as f64) / 32768.0;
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
    let runs = 11;
    let sig262k = make_signal(262144, sr);
    let sig65k = make_signal(65536, sr);

    let lp = Biquad::lowpass(1200.0, 0.707, sr);
    let mut chk1 = 0.0;
    for _ in 0..warmup { chk1 = sum_abs(&lp.process(&sig262k)); }
    let mut t1 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let out = lp.process(&sig262k);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk1 = sum_abs(&out);
        t1.push(dt);
    }
    print_run("biquad_lowpass", &t1, chk1);

    let kern = fir_lowpass_kernel(2400.0, sr, 65);
    let mut chk2 = 0.0;
    for _ in 0..warmup { chk2 = sum_abs(&apply_fir(&sig65k, &kern)); }
    let mut t2 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let out = apply_fir(&sig65k, &kern);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk2 = sum_abs(&out);
        t2.push(dt);
    }
    print_run("fir_64tap", &t2, chk2);

    let mut chk3 = 0.0;
    for _ in 0..warmup { chk3 = sum_abs(&stft(&sig65k, 1024, 256)); }
    let mut t3 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let sp = stft(&sig65k, 1024, 256);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk3 = sum_abs(&sp);
        t3.push(dt);
    }
    print_run("stft_1024", &t3, chk3);

    let notes = [60.0, 64.0, 67.0, 71.0];
    let mut chk4 = 0.0;
    for _ in 0..warmup {
        let fm = synth_chord_fm(&notes, 1.0, sr, 2.0, 2.5);
        let ks = karplus_strong(220.0, 1.0, sr, 0.996, 42);
        chk4 = sum_abs(&fm) + sum_abs(&ks);
    }
    let mut t4 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let fm = synth_chord_fm(&notes, 1.0, sr, 2.0, 2.5);
        let ks = karplus_strong(220.0, 1.0, sr, 0.996, 42);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk4 = sum_abs(&fm) + sum_abs(&ks);
        t4.push(dt);
    }
    print_run("synth_fm_ks", &t4, chk4);

    let mut chk5 = 0.0;
    for _ in 0..warmup {
        let raw = wav_encode16(&sig262k, sr);
        let dec = wav_decode16(&raw);
        chk5 = sum_abs(&dec);
    }
    let mut t5 = Vec::with_capacity(runs);
    for _ in 0..runs {
        let s0 = Instant::now();
        let raw = wav_encode16(&sig262k, sr);
        let dec = wav_decode16(&raw);
        let dt = s0.elapsed().as_secs_f64() * 1000.0;
        chk5 = sum_abs(&dec);
        t5.push(dt);
    }
    print_run("wav_16bit_io", &t5, chk5);
}
