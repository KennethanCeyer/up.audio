// Go reference audio DSP benchmark (idiomatic []float64 slices)
package main

import (
	"encoding/binary"
	"fmt"
	"math"
	"strings"
	"time"
)

const (
	audioPi  = 3.141592653589793
	audioTau = 6.283185307179586
)

func makeSignal(n, sr int) []float64 {
	s := make([]float64, n)
	fsr := float64(sr)
	for i := 0; i < n; i++ {
		t := float64(i) / fsr
		s[i] = 0.5*math.Sin(audioTau*440.0*t) +
			0.3*math.Sin(audioTau*1760.0*t) +
			0.2*math.Cos(audioTau*3520.0*t)
	}
	return s
}

func sumAbs(xs []float64) float64 {
	acc := 0.0
	for _, v := range xs {
		acc += math.Abs(v)
	}
	return acc
}

type biquad struct {
	b0, b1, b2, a1, a2 float64
}

func biquadLowpass(cutoffHz, q float64, sr int) biquad {
	w0 := audioTau * cutoffHz / float64(sr)
	cw := math.Cos(w0)
	if q < 0.05 {
		q = 0.05
	}
	alpha := math.Sin(w0) / (2.0 * q)
	inv := 1.0 / (1.0 + alpha)
	return biquad{
		b0: 0.5 * (1.0 - cw) * inv,
		b1: (1.0 - cw) * inv,
		b2: 0.5 * (1.0 - cw) * inv,
		a1: (-2.0 * cw) * inv,
		a2: (1.0 - alpha) * inv,
	}
}

func (b biquad) process(in []float64) []float64 {
	out := make([]float64, len(in))
	z1, z2 := 0.0, 0.0
	for i, x := range in {
		y := b.b0*x + z1
		z1 = b.b1*x - b.a1*y + z2
		z2 = b.b2*x - b.a2*y
		out[i] = y
	}
	return out
}

func firLowpassKernel(cutoffHz float64, sr, taps int) []float64 {
	m := taps
	if m%2 == 0 {
		m++
	}
	fc := cutoffHz / float64(sr)
	half := m / 2
	k := make([]float64, m)
	tot := 0.0
	for i := 0; i < m; i++ {
		n := float64(i - half)
		sinc := 2.0 * fc
		if math.Abs(n) > 1e-9 {
			sinc = math.Sin(audioTau*fc*n) / (audioPi * n)
		}
		win := 0.54 - 0.46*math.Cos(audioTau*float64(i)/float64(m-1))
		k[i] = sinc * win
		tot += k[i]
	}
	for i := 0; i < m; i++ {
		k[i] /= tot
	}
	return k
}

func applyFir(in, k []float64) []float64 {
	n := len(in)
	m := len(k)
	half := m / 2
	out := make([]float64, n)
	for f := 0; f < n; f++ {
		acc := 0.0
		for j := 0; j < m; j++ {
			sf := f + j - half
			if sf >= 0 && sf < n {
				acc += in[sf] * k[j]
			}
		}
		out[f] = acc
	}
	return out
}

func fftInPlace(re, im []float64) {
	n := len(re)
	j := 0
	for i := 1; i < n; i++ {
		bit := n >> 1
		for (j & bit) != 0 {
			j ^= bit
			bit >>= 1
		}
		j ^= bit
		if i < j {
			re[i], re[j] = re[j], re[i]
			im[i], im[j] = im[j], im[i]
		}
	}
	for sz := 2; sz <= n; sz <<= 1 {
		half := sz >> 1
		ang := -audioTau / float64(sz)
		wlRe := math.Cos(ang)
		wlIm := math.Sin(ang)
		for i := 0; i < n; i += sz {
			wRe, wIm := 1.0, 0.0
			for k := 0; k < half; k++ {
				ur, ui := re[i+k], im[i+k]
				vr, vi := re[i+k+half], im[i+k+half]
				tr := wRe*vr - wIm*vi
				ti := wRe*vi + wIm*vr
				re[i+k], im[i+k] = ur+tr, ui+ti
				re[i+k+half], im[i+k+half] = ur-tr, ui-ti
				nr := wRe*wlRe - wIm*wlIm
				wIm = wRe*wlIm + wIm*wlRe
				wRe = nr
			}
		}
	}
}

func stft(mono []float64, nFft, hopSize int) []float64 {
	frames := len(mono)
	win := make([]float64, nFft)
	for i := 0; i < nFft; i++ {
		win[i] = 0.5 * (1.0 - math.Cos(audioTau*float64(i)/float64(nFft-1)))
	}
	bins := nFft/2 + 1
	nFrames := 1
	if frames > nFft {
		nFrames = (frames-nFft)/hopSize + 1
	}
	mag := make([]float64, nFrames*bins)
	re := make([]float64, nFft)
	im := make([]float64, nFft)
	for fi := 0; fi < nFrames; fi++ {
		start := fi * hopSize
		for k := 0; k < nFft; k++ {
			im[k] = 0.0
			if start+k < frames {
				re[k] = mono[start+k] * win[k]
			} else {
				re[k] = 0.0
			}
		}
		fftInPlace(re, im)
		for b := 0; b < bins; b++ {
			mag[fi*bins+b] = math.Sqrt(re[b]*re[b] + im[b]*im[b])
		}
	}
	return mag
}

func synthChordFm(notes []float64, dur float64, sr int, modRatio, modIndex float64) []float64 {
	n := int(math.Round(dur * float64(sr)))
	acc := make([]float64, n)
	scale := 0.8 / float64(len(notes))
	aN := int(math.Round(0.015 * float64(sr)))
	if aN < 1 {
		aN = 1
	}
	dN := int(math.Round(0.15 * float64(sr)))
	if dN < 1 {
		dN = 1
	}
	rN := int(math.Round(0.25 * float64(sr)))
	if rN < 1 {
		rN = 1
	}
	rStart := n - rN
	if aN+dN > rStart {
		rStart = aN + dN
	}
	sustain := 0.65
	durSafe := dur
	if durSafe < 0.05 {
		durSafe = 0.05
	}
	for _, note := range notes {
		hz := 440.0 * math.Pow(2.0, (note-69.0)/12.0)
		modHz := hz * modRatio
		for i := 0; i < n; i++ {
			t := float64(i) / float64(sr)
			env := math.Exp(-3.0 * t / durSafe)
			mod := modIndex * env * math.Sin(audioTau*modHz*t)
			s := scale * math.Sin(audioTau*hz*t+mod)
			g := sustain
			if i < aN {
				g = float64(i) / float64(aN)
			} else if i < aN+dN {
				g = 1.0 - (1.0-sustain)*float64(i-aN)/float64(dN)
			} else if i >= rStart {
				denom := n - rStart
				if denom < 1 {
					denom = 1
				}
				g = sustain * (1.0 - float64(i-rStart)/float64(denom))
			}
			acc[i] += s * g
		}
	}
	return acc
}

func karplusStrong(freq, dur float64, sr int, decay float64, seed int64) []float64 {
	n := int(math.Round(dur * float64(sr)))
	if freq < 20.0 {
		freq = 20.0
	}
	delayLen := int(math.Round(float64(sr) / freq))
	if delayLen < 2 {
		delayLen = 2
	}
	ring := make([]float64, delayLen)
	st := seed + 918273
	for i := 0; i < delayLen; i++ {
		st = (st*1103515245 + 12345) & 2147483647
		ring[i] = float64(st)/1073741824.0 - 1.0
	}
	out := make([]float64, n)
	idx := 0
	for i := 0; i < n; i++ {
		nxt := (idx + 1) % delayLen
		cur := ring[idx]
		out[i] = cur
		ring[idx] = 0.5 * decay * (cur + ring[nxt])
		idx = nxt
	}
	return out
}

func wavEncode16(samples []float64, sr int) []byte {
	n := len(samples)
	dataBytes := uint32(n * 2)
	out := make([]byte, 44+n*2)
	copy(out[0:4], "RIFF")
	binary.LittleEndian.PutUint32(out[4:8], 36+dataBytes)
	copy(out[8:16], "WAVEfmt ")
	binary.LittleEndian.PutUint32(out[16:20], 16)
	binary.LittleEndian.PutUint16(out[20:22], 1)
	binary.LittleEndian.PutUint16(out[22:24], 1)
	binary.LittleEndian.PutUint32(out[24:28], uint32(sr))
	binary.LittleEndian.PutUint32(out[28:32], uint32(sr*2))
	binary.LittleEndian.PutUint16(out[32:34], 2)
	binary.LittleEndian.PutUint16(out[34:36], 16)
	copy(out[36:40], "data")
	binary.LittleEndian.PutUint32(out[40:44], dataBytes)
	for i, sample := range samples {
		s := sample
		if s > 1.0 {
			s = 1.0
		} else if s < -1.0 {
			s = -1.0
		}
		iv := int(math.Round(s * 32767.0))
		if iv > 32767 {
			iv = 32767
		} else if iv < -32768 {
			iv = -32768
		}
		binary.LittleEndian.PutUint16(out[44+i*2:46+i*2], uint16(int16(iv)))
	}
	return out
}

func wavDecode16(data []byte) []float64 {
	dsz := int(binary.LittleEndian.Uint32(data[40:44]))
	n := dsz / 2
	out := make([]float64, n)
	for i := 0; i < n; i++ {
		v := int16(binary.LittleEndian.Uint16(data[44+i*2 : 46+i*2]))
		out[i] = float64(v) / 32768.0
	}
	return out
}

func printRun(name string, times []float64, checksum float64) {
	parts := make([]string, len(times))
	for i, t := range times {
		parts[i] = fmt.Sprintf("%.4f", t)
	}
	fmt.Printf("BENCH|%s|%.6f|%s\n", name, checksum, strings.Join(parts, ","))
}

func main() {
	sr := 44100
	warmup := 3
	runs := 11
	sig262k := makeSignal(262144, sr)
	sig65k := makeSignal(65536, sr)

	lp := biquadLowpass(1200.0, 0.707, sr)
	chk1 := 0.0
	for w := 0; w < warmup; w++ {
		chk1 = sumAbs(lp.process(sig262k))
	}
	t1 := make([]float64, runs)
	for r := 0; r < runs; r++ {
		s0 := time.Now()
		out := lp.process(sig262k)
		t1[r] = float64(time.Since(s0).Nanoseconds()) / 1e6
		chk1 = sumAbs(out)
	}
	printRun("biquad_lowpass", t1, chk1)

	kern := firLowpassKernel(2400.0, sr, 65)
	chk2 := 0.0
	for w := 0; w < warmup; w++ {
		chk2 = sumAbs(applyFir(sig65k, kern))
	}
	t2 := make([]float64, runs)
	for r := 0; r < runs; r++ {
		s0 := time.Now()
		out := applyFir(sig65k, kern)
		t2[r] = float64(time.Since(s0).Nanoseconds()) / 1e6
		chk2 = sumAbs(out)
	}
	printRun("fir_64tap", t2, chk2)

	chk3 := 0.0
	for w := 0; w < warmup; w++ {
		chk3 = sumAbs(stft(sig65k, 1024, 256))
	}
	t3 := make([]float64, runs)
	for r := 0; r < runs; r++ {
		s0 := time.Now()
		sp := stft(sig65k, 1024, 256)
		t3[r] = float64(time.Since(s0).Nanoseconds()) / 1e6
		chk3 = sumAbs(sp)
	}
	printRun("stft_1024", t3, chk3)

	notes := []float64{60.0, 64.0, 67.0, 71.0}
	chk4 := 0.0
	for w := 0; w < warmup; w++ {
		fm := synthChordFm(notes, 1.0, sr, 2.0, 2.5)
		ks := karplusStrong(220.0, 1.0, sr, 0.996, 42)
		chk4 = sumAbs(fm) + sumAbs(ks)
	}
	t4 := make([]float64, runs)
	for r := 0; r < runs; r++ {
		s0 := time.Now()
		fm := synthChordFm(notes, 1.0, sr, 2.0, 2.5)
		ks := karplusStrong(220.0, 1.0, sr, 0.996, 42)
		t4[r] = float64(time.Since(s0).Nanoseconds()) / 1e6
		chk4 = sumAbs(fm) + sumAbs(ks)
	}
	printRun("synth_fm_ks", t4, chk4)

	chk5 := 0.0
	for w := 0; w < warmup; w++ {
		raw := wavEncode16(sig262k, sr)
		dec := wavDecode16(raw)
		chk5 = sumAbs(dec)
	}
	t5 := make([]float64, runs)
	for r := 0; r < runs; r++ {
		s0 := time.Now()
		raw := wavEncode16(sig262k, sr)
		dec := wavDecode16(raw)
		t5[r] = float64(time.Since(s0).Nanoseconds()) / 1e6
		chk5 = sumAbs(dec)
	}
	printRun("wav_16bit_io", t5, chk5)
}
