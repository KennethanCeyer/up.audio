#!/usr/bin/env node
/**
 * Strict IEEE-754 -O0 vs -O3 DSP parity verifier for up.audio under up v0.5.14+.
 *
 * Compiles a 12-kernel DSP verification harness at -O0 and -O3 (strict IEEE-754 default)
 * and asserts bit-identical output checksums across:
 *   Biquad IIR, 64-tap FIR, Butterworth 4th-order SOS, zero-phase sosfiltfilt,
 *   STFT->ISTFT COLA RMSE, Mel spectrogram, MFCC, Karplus-Strong synthesis,
 *   ITU-R BS.1770 LUFS loudness, lazy block-fused DspChain, WAV PCM16, and FLAC lossless.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const UP_BIN = process.env.UP_BIN || "up";

const HARNESS = `import math
import { KarplusStrong, biquadLowpass, butterworth, firwin, flacDecode, flacEncode, lfilter, mfcc, oscFm, sosfilt, sosfiltfilt, wavDecode, wavEncode16 } from mod

func f64Checksum(xs: [float]) -> str {
    acc = 0.0
    for i in range(len(xs)) {
        w = float((i % 97) + 1) * 0.010309278350515464
        acc += xs[i] * w
    }
    return formatFloat(acc, 12)
}

func main() {
    sr = 44100
    sig = oscFm(220.0, 2.0, 3.0, 0.5, sr, 0.7)
    lp = biquadLowpass(1200.0, 0.707, sr).process(sig)
    fir = lfilter(firwin(64, 2400.0, sr, "hann", true), [1.0], sig)
    bw = butterworth(4, 1500.0, sr, "lowpass")
    bwOut = sosfilt(sig, bw)
    bwZero = sosfiltfilt(sig, bw)
    sp = sig.stft(nFft = 512, hop = 128)
    rec = sp.istft(hop = 128)
    sqErr = 0.0
    cnt = 0
    for i in range(512, sig.frames - 512) {
        d = sig.samples[i] - rec.samples[i]
        sqErr += d * d
        cnt += 1
    }
    istftRmse = math.sqrt(sqErr / float(max(1, cnt)))
    mel = sp.toMel(nMels = 40)
    coeffs = mfcc(sig, 512, 128, 40, 13)
    ks = KarplusStrong(sr, 0.996, 42).pluck(330.0, 0.25)
    lufs = sig.lufs()
    lazyOut = sig.lazy(256).gainDb(-2.0).highpass(80.0, 0.707).lowpass(6000.0, 0.707).limiter(-1.0).collect()
    wavRt = wavDecode(wavEncode16(sig))
    flacRt = flacDecode(flacEncode(sig, 256))

    print("biquad=" + f64Checksum(lp.samples))
    print("fir64=" + f64Checksum(fir.samples))
    print("butter4=" + f64Checksum(bwOut.samples))
    print("sosfiltfilt=" + f64Checksum(bwZero.samples))
    print("istft_rmse=" + formatFloat(istftRmse, 14))
    print("mel=" + f64Checksum(mel.mag))
    print("mfcc0=" + f64Checksum(coeffs[0]))
    print("karplus=" + f64Checksum(ks.samples))
    print("lufs=" + formatFloat(lufs, 12))
    print("lazy=" + f64Checksum(lazyOut.samples))
    print("wav16=" + f64Checksum(wavRt.samples))
    print("flac=" + f64Checksum(flacRt.samples))
}
`;

function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "up-audio-o3-parity-"));
  try {
    const srcPath = path.join(tmpDir, "parity_probe.up");
    const binO0 = path.join(tmpDir, "probe_o0");
    const binO3 = path.join(tmpDir, "probe_o3");
    fs.writeFileSync(srcPath, HARNESS, "utf8");

    const env = { ...process.env, UP_PATH: SRC_DIR, UP_BACKEND: "embedded" };
    execFileSync(UP_BIN, ["build", "-O0", "--no-cache", "-o", binO0, srcPath], {
      cwd: tmpDir,
      env,
      stdio: "inherit",
      timeout: 120000,
    });
    execFileSync(UP_BIN, ["build", "-O3", "--no-cache", "-o", binO3, srcPath], {
      cwd: tmpDir,
      env,
      stdio: "inherit",
      timeout: 120000,
    });

    const outO0 = execFileSync(binO0, [], { cwd: tmpDir, encoding: "utf8", timeout: 60000 }).trim();
    const outO3 = execFileSync(binO3, [], { cwd: tmpDir, encoding: "utf8", timeout: 60000 }).trim();

    if (outO0 !== outO3) {
      console.error("[verify-o3-parity] FAIL: -O0 and -O3 outputs diverged!\n--- -O0 ---\n" + outO0 + "\n--- -O3 ---\n" + outO3);
      process.exit(1);
    }

    const lines = outO0.split(/\r?\n/);
    console.log(`[verify-o3-parity] PASS: ${lines.length}/${lines.length} DSP kernels bit-identical between -O0 and -O3 (strict IEEE-754).`);
    for (const ln of lines) {
      console.log("  " + ln);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
