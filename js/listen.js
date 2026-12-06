// Listening: works out a song's tuning, tempo, key and chords from recorded audio, and the loop that
// repeats, so it can be played as a space. analyse() is plain number-crunching on mono samples, the same
// in the browser and in the tests; Capture (at the bottom) records from the microphone or a browser tab.
import { mod } from './music.js';

// ---------------------------------------------------------------- spectrum
const tableCache = new Map();
function tables(n) {
  let t = tableCache.get(n);
  if (t) return t;
  const bits = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((-2 * Math.PI * i) / n); sin[i] = Math.sin((-2 * Math.PI * i) / n); }
  const win = new Float64Array(n);
  for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  t = { rev, cos, sin, win, re: new Float64Array(n), im: new Float64Array(n) };
  tableCache.set(n, t);
  return t;
}
// In-place radix-2 FFT of a complex signal (length a power of two).
export function fft(re, im) {
  const n = re.length, { rev, cos, sin } = tables(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half;
        const tr = re[b] * cos[k] - im[b] * sin[k], ti = re[b] * sin[k] + im[b] * cos[k];
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
}
// Magnitude spectrum (bins 0..n/2) of samples[start, start + n), Hann-windowed, in amplitude units.
function spectrum(samples, start, n, out) {
  const t = tables(n), { re, im, win } = t;
  for (let i = 0; i < n; i++) { const s = start + i; re[i] = s >= 0 && s < samples.length ? samples[s] * win[i] : 0; im[i] = 0; }
  fft(re, im);
  const scale = 4 / n;
  for (let k = 0; k <= n / 2; k++) out[k] = Math.hypot(re[k], im[k]) * scale;
  return out;
}
// Window of about a third of a second: 4096 samples at 11–12 kHz, 8192 at 22–24 kHz.
export function frameSize(sr) { return 2 ** Math.round(Math.log2(sr * 0.37)); }

// ---------------------------------------------------------------- peaks and chroma
// Overtones 3, 5, 6 and 7 land on another note name (the 5th, 3rd, 5th and ♭7 of the note that made them);
// 2, 4 and 8 are octaves and do no harm.
const OVERTONES = [3, 5, 6, 7];
function framePeaks(mag, sr, n, lo = 40, hi = 2200) {
  const binHz = sr / n;
  const k0 = Math.max(2, Math.floor(lo / binHz)), k1 = Math.min(n / 2 - 2, Math.ceil(hi / binHz));
  let max = 0;
  for (let k = k0; k <= k1; k++) if (mag[k] > max) max = mag[k];
  const peaks = [];
  if (max <= 1e-9) return { peaks, max };
  const floor = max * 0.012, W = 8;
  let sum = 0;
  for (let k = k0 - W; k <= k0 + W; k++) sum += mag[k] || 0;
  for (let k = k0; k <= k1; k++) {
    if (k > k0) sum += (mag[k + W] || 0) - (mag[k - W - 1] || 0);
    const m = mag[k];
    if (m < floor || m <= mag[k - 1] || m < mag[k + 1]) continue;
    if (m < 2.5 * (sum / (2 * W + 1))) continue;
    const a = Math.log(mag[k - 1] + 1e-12), b = Math.log(m + 1e-12), c = Math.log(mag[k + 1] + 1e-12);
    const d = a - 2 * b + c;
    const dk = d < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0;
    peaks.push({ f: (k + dk) * binHz, m: Math.exp(b - 0.25 * (a - c) * dk), harm: false });
  }
  // Mark overtones of a lower, reasonably strong peak.
  for (let i = 0; i < peaks.length; i++) {
    const p = peaks[i];
    for (let j = 0; j < i && !p.harm; j++) {
      const q = peaks[j];
      if (q.m < 0.15 * p.m) continue;
      const r = p.f / q.f, h = Math.round(r);
      if (OVERTONES.includes(h) && Math.abs(1200 * Math.log2(r / h)) < 30) p.harm = true;
    }
  }
  return { peaks, max };
}
const pitchOf = (f) => 69 + 12 * Math.log2(f / 440);
// Treble and bass chroma (12 note names each) from one frame's peaks, after tuning correction.
function chromaOf(fr, tune) {
  const treble = new Float64Array(12), bass = new Float64Array(12);
  if (!fr.max) return { treble, bass, level: 0 };
  let level = 0;
  for (const p of fr.peaks) {
    const pitch = pitchOf(p.f) - tune, n = Math.round(pitch), dev = pitch - n;
    const w = Math.cos(Math.PI * dev) ** 2;
    const s = (p.m / fr.max) ** 0.6 * (p.harm ? 0.25 : 1) * w;
    if (p.f >= 95 && p.f <= 1800) treble[mod(n)] += s;
    if (p.f >= 38 && p.f <= 270) bass[mod(n)] += s;
    level += p.m;
  }
  return { treble, bass, level };
}
// Overall tuning offset in semitones (−0.5..0.5) from where the strong peaks sit between note centres.
function tuningOf(frames) {
  let X = 0, Y = 0;
  for (const fr of frames) {
    for (const p of fr.peaks) {
      if (p.harm || p.m < 0.1 * fr.max || p.f < 70 || p.f > 1600) continue;
      const pitch = pitchOf(p.f), dev = pitch - Math.round(pitch), w = p.m / fr.max;
      X += w * Math.cos(2 * Math.PI * dev); Y += w * Math.sin(2 * Math.PI * dev);
    }
  }
  return X || Y ? Math.atan2(Y, X) / (2 * Math.PI) : 0;
}

// ---------------------------------------------------------------- chords
// Chord index c: root = c >> 1, minor = c & 1; 24 is "no chord".
export const NC = 24;
const TPL = [];
for (let c = 0; c < 24; c++) {
  const r = c >> 1, t = new Float64Array(12);
  t[r] = 1; t[mod(r + (c & 1 ? 3 : 4))] = 1; t[mod(r + 7)] = 0.8;
  const norm = Math.hypot(...t);
  TPL.push(t.map((x) => x / norm));
}
function cosine(v, t) {
  let dot = 0, nv = 0;
  for (let i = 0; i < 12; i++) { dot += v[i] * t[i]; nv += v[i] * v[i]; }
  return nv > 0 ? dot / Math.sqrt(nv) : 0;
}
// How well each of the 24 triads fits one slice of sound (cosine of the chroma with the triad, plus a
// bonus when the bass is on its root).
function triadScores(treble, bass) {
  const out = new Float64Array(25);
  let bmax = 0, bsum = 0;
  for (let i = 0; i < 12; i++) { bmax = Math.max(bmax, bass[i]); bsum += bass[i]; }
  for (let c = 0; c < 24; c++) {
    const r = c >> 1;
    out[c] = cosine(treble, TPL[c]) + (bmax > 0 ? 0.22 * (bass[r] / bmax) * Math.min(1, bsum > 0 ? (2 * bass[r]) / bsum + 0.4 : 0) : 0);
  }
  out[NC] = 0.42;
  return out;
}
export function chordName(c, names = SHARPISH) {
  if (c === NC || c == null) return '–';
  return names[c >> 1] + (c & 1 ? 'm' : '');
}
const SHARPISH = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

// Best path through the chords, one step per beat (a hidden Markov model solved with Viterbi).
export const HMM = { kappa: 11, stay: 0.86 };
function viterbi(scores, prior, { kappa = HMM.kappa, stay = HMM.stay } = {}) {
  const T = scores.length, S = 25;
  if (!T) return [];
  const lStay = Math.log(stay), lMove = Math.log((1 - stay) / (S - 1));
  let prev = new Float64Array(S), cur = new Float64Array(S);
  const back = [];
  for (let s = 0; s < S; s++) prev[s] = kappa * scores[0][s] + (prior ? prior[s] : 0);
  for (let t = 1; t < T; t++) {
    let best = -Infinity, bestS = 0;
    for (let s = 0; s < S; s++) if (prev[s] > best) { best = prev[s]; bestS = s; }
    const bt = new Uint8Array(S);
    for (let s = 0; s < S; s++) {
      const viaStay = prev[s] + lStay, viaMove = best + lMove;
      if (viaStay >= viaMove || bestS === s) { cur[s] = viaStay; bt[s] = s; } else { cur[s] = viaMove; bt[s] = bestS; }
      cur[s] += kappa * scores[t][s] + (prior ? prior[s] : 0);
    }
    back.push(bt);
    [prev, cur] = [cur, prev];
  }
  let s = 0;
  for (let i = 1; i < S; i++) if (prev[i] > prev[s]) s = i;
  const path = new Array(T);
  path[T - 1] = s;
  for (let t = T - 1; t > 0; t--) { s = back[t - 1][s]; path[t - 1] = s; }
  return path;
}

// Runs of the same chord: [{ c, start, len }] in beats. Runs shorter than two beats are folded into
// whichever neighbour fits that sound better.
function segmentsOf(path, scores, minLen = 2) {
  let segs = [];
  for (let i = 0; i < path.length; i++) {
    const last = segs[segs.length - 1];
    if (last && last.c === path[i]) last.len++;
    else segs.push({ c: path[i], start: i, len: 1 });
  }
  for (let guard = 0; guard < 50; guard++) {
    const i = segs.findIndex((s, k) => s.len < minLen && segs.length > 1 && (k > 0 || segs.length > 1));
    if (i < 0) break;
    const s = segs[i], L = segs[i - 1], R = segs[i + 1];
    const fit = (c) => { let v = 0; for (let b = s.start; b < s.start + s.len; b++) v += scores[b][c]; return v; };
    const into = !L ? R : !R ? L : fit(L.c) >= fit(R.c) ? L : R;
    if (into === L) L.len += s.len; else { R.start = s.start; R.len += s.len; }
    segs.splice(i, 1);
    const merged = [];
    for (const x of segs) { const m = merged[merged.length - 1]; if (m && m.c === x.c) m.len += x.len; else merged.push({ ...x }); }
    segs = merged;
  }
  return segs;
}

// ---------------------------------------------------------------- key
// Krumhansl–Kessler key profiles, from the tonic up.
const KK_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KK_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
// How a chord (interval of its root above the tonic, minor or not) belongs in a major or minor key:
// 1 at home in the key, 0.55 a chord songs often borrow, 0 a stranger.
function belongs(iv, minor, minorKey, W = KEYW) {
  if (!minorKey) {
    if (minor) return { 2: 1, 4: 1, 9: 1, 5: 0.55, 7: 0.35, 0: 0.2 }[iv] || 0;
    return { 0: 1, 5: 1, 7: 1, 10: W.b7, 3: 0.5, 8: 0.5, 2: 0.45, 4: 0.4, 9: 0.3 }[iv] || 0;
  }
  if (minor) return { 0: 1, 5: 1, 7: 0.85, 2: 0.4, 9: 0.2 }[iv] || 0;
  return { 3: 1, 8: 1, 10: 1, 7: 0.9, 5: W.dor, 1: 0.35, 0: 0.2 }[iv] || 0;
}
function pearson(a, b) {
  const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
// All 24 keys scored from the chord runs and the overall sound; best first.
export const KEYW = { b7: 0.7, dor: 0.85, home: 0.45, ends: 0.08, prof: 0.7, minor: 0.04 };
export function keyScores(segs, total, W = KEYW) {
  const dur = segs.reduce((s, x) => s + (x.c === NC ? 0 : x.len), 0) || 1;
  const chords = segs.filter((s) => s.c !== NC);
  const out = [];
  for (let tonic = 0; tonic < 12; tonic++) {
    for (const minorKey of [false, true]) {
      let fit = 0, home = 0;
      for (const s of chords) {
        const iv = mod((s.c >> 1) - tonic), minor = !!(s.c & 1);
        fit += s.len * belongs(iv, minor, minorKey, W);
        if (iv === 0 && minor === minorKey) home += s.len;
      }
      const ends = chords.length ? ((chords[0].c === tonic * 2 + (minorKey ? 1 : 0)) + (chords[chords.length - 1].c === tonic * 2 + (minorKey ? 1 : 0))) / 2 : 0;
      const prof = pearson(Array.from({ length: 12 }, (_, i) => total[mod(tonic + i)]), minorKey ? KK_MIN : KK_MAJ);
      out.push({ tonic, minor: minorKey, score: fit / dur + W.home * (home / dur) + W.ends * ends + W.prof * prof - (minorKey ? W.minor : 0) });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
// Per-beat bias towards the chords that belong in the key.
function keyPrior(key) {
  const p = new Float64Array(25);
  for (let c = 0; c < 24; c++) {
    const b = belongs(mod((c >> 1) - key.tonic), !!(c & 1), key.minor);
    p[c] = b >= 1 ? 0 : b >= 0.5 ? -0.5 : b > 0 ? -0.9 : -1.6;
  }
  p[NC] = -0.6;
  return p;
}

// ---------------------------------------------------------------- tempo and beats
function onsetEnvelope(x, sr) {
  const n = sr > 16000 ? 1024 : 512, hop = n / 4, fps = sr / hop;
  const kHi = Math.min(n / 2, Math.round((5000 * n) / sr));
  const mag = new Float64Array(n / 2 + 1);
  let prev = null;
  const env = [];
  for (let start = 0; start + n <= x.length; start += hop) {
    spectrum(x, start, n, mag);
    const L = new Float64Array(kHi);
    for (let k = 1; k < kHi; k++) L[k] = Math.log1p(100 * mag[k]);
    let flux = 0;
    if (prev) for (let k = 1; k < kHi; k++) { const d = L[k] - prev[k]; if (d > 0) flux += d; }
    env.push(flux);
    prev = L;
  }
  // Take away the slow-moving level and keep the bumps.
  const w = Math.max(1, Math.round(fps * 0.25)), o = new Float64Array(env.length);
  let acc = 0;
  for (let i = 0; i < env.length; i++) {
    acc += env[i] - (i - 2 * w - 1 >= 0 ? env[i - 2 * w - 1] : 0);
    const lo = Math.max(0, i - 2 * w), mean = acc / (i - lo + 1);
    o[Math.max(0, i - w)] = Math.max(0, env[Math.max(0, i - w)] - mean);
  }
  let sd = 0;
  for (const v of o) sd += v * v;
  sd = Math.sqrt(sd / (o.length || 1)) || 1;
  for (let i = 0; i < o.length; i++) o[i] /= sd;
  return { o, fps, offset: n / 2 / sr };
}
function tempoOf(o, fps) {
  const lo = Math.max(2, Math.floor((fps * 60) / 200)), hi = Math.min(o.length - 2, Math.ceil((fps * 60) / 48));
  const ac = (lag) => { let s = 0; for (let i = 0; i + lag < o.length; i++) s += o[i] * o[i + lag]; return s / (o.length - lag); };
  const r = new Float64Array(hi * 2 + 2);
  for (let lag = lo; lag <= Math.min(hi * 2, o.length - 2); lag++) r[lag] = ac(lag);
  let best = 0, bestLag = lo, strength = 0;
  for (let lag = lo; lag <= hi; lag++) {
    const bpm = (60 * fps) / lag;
    const prior = Math.exp(-0.5 * (Math.log2(bpm / 112) / 0.9) ** 2);
    const v = (r[lag] + 0.5 * (r[2 * lag] || 0)) * prior;
    if (v > best) { best = v; bestLag = lag; strength = r[lag]; }
  }
  // Fine-tune the period between whole frames.
  const a = r[bestLag - 1] || 0, b = r[bestLag], c = r[bestLag + 1] || 0, d = a - 2 * b + c;
  const period = bestLag + (d < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0);
  return { period, bpm: (60 * fps) / period, strength };
}
// Dynamic-programming beat tracker (after Ellis 2007): beats that sit on onsets and keep a steady pace.
function beatsOf(o, period, tight = 100) {
  const N = o.length, C = new Float64Array(N), back = new Int32Array(N).fill(-1);
  const lo = Math.round(period / 2), hi = Math.round(period * 2);
  for (let t = 0; t < N; t++) {
    let best = -Infinity, bi = -1;
    for (let tau = t - hi; tau <= t - lo; tau++) {
      if (tau < 0) continue;
      const v = C[tau] - tight * Math.log((t - tau) / period) ** 2;
      if (v > best) { best = v; bi = tau; }
    }
    C[t] = o[t] + (bi >= 0 ? best : 0);
    back[t] = bi;
  }
  let t = N - 1;
  for (let i = Math.max(0, N - Math.round(period)); i < N; i++) if (C[i] > C[t]) t = i;
  const beats = [];
  while (t >= 0) { beats.push(t); t = back[t]; }
  return beats.reverse();
}

// ---------------------------------------------------------------- loop
const BLUES = [[0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 0]];
// Bars (4 beats, each half holding one chord) from the beat path, with bar lines where chords change.
function barsOf(path, segs) {
  let phase = 0, best = -1;
  for (let ph = 0; ph < 4; ph++) {
    let s = 0;
    for (const seg of segs.slice(1)) { const r = mod(seg.start - ph, 4); s += r === 0 ? 1 : r === 2 ? 0.35 : 0; }
    if (s > best) { best = s; phase = ph; }
  }
  const bars = [];
  for (let b = phase; b + 4 <= path.length; b += 4) {
    const half = (i) => { const x = path[b + i], y = path[b + i + 1]; return x === y ? x : x; };
    bars.push([half(0), half(2)]);
  }
  return { bars, phase };
}
const barKey = (b) => `${b[0]}|${b[1]}`;
// The shortest stretch of bars that keeps coming round, voted bar by bar across the repeats.
function loopOf(bars, key) {
  const n = bars.length;
  if (!n) return { bars: [], period: 0, agree: 0 };
  let period = 0, agree = 0;
  for (const L of [1, 2, 3, 4, 6, 8, 12, 16]) {
    if (n < L + Math.max(2, Math.ceil(L / 3))) continue;
    let same = 0;
    for (let i = 0; i + L < n; i++) if (barKey(bars[i]) === barKey(bars[i + L])) same++;
    const a = same / (n - L);
    if (a >= 0.72 && !(L === 1 && n > 2 && new Set(bars.map(barKey)).size > 1)) { period = L; agree = a; break; }
  }
  let loop;
  if (period) {
    loop = [];
    for (let j = 0; j < period; j++) {
      const votes = new Map();
      for (let i = j; i < n; i += period) { const k = barKey(bars[i]); votes.set(k, (votes.get(k) || 0) + 1); }
      const top = [...votes.entries()].sort((a, b) => b[1] - a[1])[0][0].split('|').map(Number);
      loop.push(top);
    }
  } else {
    // No clear repeat: a 12-bar blues heard once, or else the first eight bars.
    const roots = bars.map((b) => (b[0] === NC ? -1 : mod((b[0] >> 1) - key.tonic)));
    let blues = null;
    for (let start = 0; start + 12 <= n && !blues; start++) {
      for (const form of BLUES) {
        let hit = 0;
        for (let i = 0; i < 12; i++) if (roots[start + i] === form[i]) hit++;
        if (hit >= 10) { blues = bars.slice(start, start + 12); break; }
      }
    }
    loop = blues || bars.slice(0, Math.min(n, 8));
    agree = blues ? 0.8 : 0;
    period = loop.length;
  }
  // Start the loop on the home chord, at the start of a phrase: a 12-bar loop where the blues form fits
  // best, longer loops where the most four-bar phrases start at home, others after a bar away from home.
  const home = key.tonic * 2 + (key.minor ? 1 : 0);
  const L = loop.length;
  const rotated = (r) => loop.slice(r).concat(loop.slice(0, r));
  let rot = -1, best = -1;
  for (let r = 0; r < L; r++) {
    const lp = rotated(r);
    if (lp[0][0] !== home) continue;
    let s = lp[L - 1][1] !== home ? 0.5 : 0;
    if (L === 12) s += Math.max(...BLUES.map((form) => form.filter((iv, i) => lp[i][0] !== NC && mod((lp[i][0] >> 1) - key.tonic) === iv).length));
    else if (L % 4 === 0 && L >= 8) for (let i = 0; i < L; i += 4) s += lp[i][0] === home ? 1 : 0;
    if (s > best) { best = s; rot = r; }
  }
  if (rot > 0) loop = rotated(rot);
  return { bars: loop, period, agree };
}

// ---------------------------------------------------------------- sevenths
// A major or minor chord gets a 7th when the 7 (♭7 or major 7) is clearly there across its beats.
function seventhOf(c, beatChroma, path) {
  if (c === NC) return null;
  const sum = new Float64Array(12);
  let n = 0;
  for (let i = 0; i < path.length; i++) if (path[i] === c) { const v = beatChroma[i].treble; for (let k = 0; k < 12; k++) sum[k] += v[k]; n++; }
  if (n < 2) return c & 1 ? 'min' : 'maj';
  const r = c >> 1, third = mod(r + (c & 1 ? 3 : 4)), fifth = mod(r + 7), b7 = mod(r + 10), M7 = mod(r + 11);
  const triad = (sum[r] + sum[third] + sum[fifth]) / 3;
  const rest = [];
  for (let k = 0; k < 12; k++) if (![r, third, fifth, b7, M7].includes(k)) rest.push(sum[k]);
  const others = rest.reduce((a, b) => a + b, 0) / rest.length;
  const strong = (v) => v > 0.42 * triad && v > 2.2 * others;
  if (strong(sum[b7]) && sum[b7] > sum[M7] * 1.3) return c & 1 ? 'm7' : '7';
  if (!(c & 1) && strong(sum[M7]) && sum[M7] > sum[b7] * 1.3) return 'maj7';
  return c & 1 ? 'min' : 'maj';
}

// ---------------------------------------------------------------- the whole thing
// samples: mono Float32Array at sample rate sr (11–24 kHz works best). Returns what was heard, or
// { ok: false, reason } when there wasn't enough to go on.
export function analyse(samples, sr, opts = {}) {
  const secs = samples.length / sr;
  if (secs < 6) return { ok: false, reason: 'short' };
  let rms = 0;
  for (let i = 0; i < samples.length; i++) rms += samples[i] * samples[i];
  rms = Math.sqrt(rms / samples.length);
  if (rms < 2e-4) return { ok: false, reason: 'quiet' };
  const x = new Float32Array(samples.length);
  for (let i = 0; i < x.length; i++) x[i] = (samples[i] / rms) * 0.1;

  // Spectral peaks every ~90 ms.
  const n = frameSize(sr), hop = n / 4, mag = new Float64Array(n / 2 + 1);
  const frames = [];
  for (let start = 0; start + n <= x.length; start += hop) {
    spectrum(x, start, n, mag);
    const fr = framePeaks(mag, sr, n);
    fr.t = (start + n / 2) / sr;
    frames.push(fr);
  }
  const tune = tuningOf(frames);
  const chroma = frames.map((fr) => ({ t: fr.t, ...chromaOf(fr, tune) }));

  // Tempo and beats.
  const { o, fps, offset } = onsetEnvelope(x, sr);
  const tempo = tempoOf(o, fps);
  let beatTimes;
  if (tempo.strength > 0.08 && o.length > tempo.period * 6) beatTimes = beatsOf(o, tempo.period).map((f) => f / fps + offset);
  else { beatTimes = []; for (let t = 0.25; t < secs; t += 0.5) beatTimes.push(t); }
  const beatLen = beatTimes.length > 1 ? (beatTimes[beatTimes.length - 1] - beatTimes[0]) / (beatTimes.length - 1) : 0.5;
  const bpm = beatTimes.length > 4 ? 60 / beatLen : 120;

  // Chroma averaged over each beat.
  const beatChroma = [];
  let fi = 0;
  for (let b = 0; b < beatTimes.length; b++) {
    const t0 = beatTimes[b], t1 = b + 1 < beatTimes.length ? beatTimes[b + 1] : t0 + beatLen;
    const treble = new Float64Array(12), bass = new Float64Array(12);
    let level = 0, got = 0;
    while (fi < chroma.length && chroma[fi].t < t0) fi++;
    for (let j = fi; j < chroma.length && chroma[j].t < t1; j++) {
      for (let k = 0; k < 12; k++) { treble[k] += chroma[j].treble[k]; bass[k] += chroma[j].bass[k]; }
      level += chroma[j].level; got++;
    }
    if (!got) { const j = Math.min(chroma.length - 1, fi); if (j >= 0) { treble.set(chroma[j].treble); bass.set(chroma[j].bass); level = chroma[j].level; got = 1; } }
    beatChroma.push({ treble, bass, level: got ? level / got : 0 });
  }
  if (beatChroma.length < 8) return { ok: false, reason: 'short' };
  const levels = beatChroma.map((b) => b.level).sort((a, b) => a - b);
  const loud = levels[Math.floor(levels.length * 0.8)] || 1;
  const scores = beatChroma.map((b) => {
    const s = triadScores(b.treble, b.bass);
    if (b.level < 0.08 * loud) s[NC] = 2;
    return s;
  });

  // Chords without any idea of the key, then the key, then chords again leaning towards that key.
  const path1 = viterbi(scores, null);
  const total = new Float64Array(12);
  for (const b of beatChroma) for (let k = 0; k < 12; k++) total[k] += b.treble[k] + 0.5 * b.bass[k];
  const keys1 = keyScores(segmentsOf(path1, scores), total);
  const prior = keyPrior(keys1[0]);
  const path = viterbi(scores, prior);
  const segs = segmentsOf(path, scores);
  const keys = keyScores(segs, total);
  const key = keys[0];
  const smooth = [];
  for (const s of segs) for (let i = 0; i < s.len; i++) smooth.push(s.c);

  // Bars and the loop.
  const { bars } = barsOf(smooth, segs);
  if (!bars.length || segs.every((s) => s.c === NC)) return { ok: false, reason: 'nochords' };
  const loop = loopOf(bars, key);

  // Sevenths, for every chord heard.
  const qual = new Map();
  for (const s of segs) if (s.c !== NC && !qual.has(s.c)) qual.set(s.c, seventhOf(s.c, beatChroma, smooth));
  const chordOf = (c) => (c === NC ? null : { root: c >> 1, q: qual.get(c) || (c & 1 ? 'min' : 'maj') });
  const heard = new Map();
  for (const s of segs) if (s.c !== NC) heard.set(s.c, (heard.get(s.c) || 0) + s.len);

  // How sure: how well the chosen chords fit the sound, and how clearly the bars repeat.
  let fitSum = 0, fitN = 0;
  for (let i = 0; i < smooth.length; i++) if (smooth[i] !== NC) { fitSum += scores[i][smooth[i]]; fitN++; }
  const fit = fitN ? fitSum / fitN : 0;
  // Other keys to offer: close runners-up, the relative major or minor, and any chord heard for a good
  // share of the time taken as home (a song built on its ♭7 chord often feels at home a 4th away).
  const alts = [];
  const offer = (k) => { if (!(k.tonic === key.tonic && k.minor === key.minor) && !alts.some((a) => a.tonic === k.tonic && a.minor === k.minor)) alts.push(k); };
  keys.slice(1, 4).filter((k) => k.score > key.score - 0.25).forEach(offer);
  offer({ tonic: mod(key.tonic + (key.minor ? 3 : 9)), minor: !key.minor });
  const timeOf = new Map();
  for (const s of segs) if (s.c !== NC) timeOf.set(s.c, (timeOf.get(s.c) || 0) + s.len);
  const allTime = [...timeOf.values()].reduce((a, b) => a + b, 0) || 1;
  [...timeOf.entries()].sort((a, b) => b[1] - a[1]).filter(([, t]) => t / allTime >= 0.12).forEach(([c]) => offer({ tonic: c >> 1, minor: !!(c & 1) }));

  return {
    ok: true,
    seconds: secs,
    tune: Math.round(tune * 100),
    bpm: Math.round(bpm),
    beats: beatTimes,
    key: { tonic: key.tonic, minor: key.minor },
    keyAlts: alts.slice(0, 4).map((k) => ({ tonic: k.tonic, minor: k.minor })),
    loop: loop.bars.map((b) => (b[0] === b[1] ? [chordOf(b[0])] : [chordOf(b[0]), chordOf(b[1])]).filter(Boolean)).filter((b) => b.length),
    loopRepeats: loop.agree,
    heard: [...heard.entries()].sort((a, b) => b[1] - a[1]).map(([c, beats]) => ({ ...chordOf(c), beats })),
    path: smooth,
    fit,
    clear: fit > 0.78 && loop.agree >= 0.72,
    ...(opts.debug ? { debug: { segs, total } } : {}),
  };
}

// The chord heard in the last third of a second, for the live readout while listening.
export function quickChord(samples, sr) {
  const n = frameSize(sr);
  if (samples.length < n) return null;
  const mag = new Float64Array(n / 2 + 1);
  spectrum(samples, samples.length - n, n, mag);
  const fr = framePeaks(mag, sr, n);
  if (!fr.peaks.length) return null;
  const { treble, bass } = chromaOf(fr, 0);
  const s = triadScores(treble, bass);
  let best = 0;
  for (let c = 1; c < 24; c++) if (s[c] > s[best]) best = c;
  return s[best] > 0.62 ? { c: best, score: s[best] } : null;
}

// ---------------------------------------------------------------- numbers
const DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
// The Nashville number the app writes for a heard chord, counted from the key's 1.
export function chordToken(ch, key) {
  const iv = mod(ch.root - key.tonic), deg = DEG[iv], altered = deg.length > 1, d = +deg.slice(-1);
  const defMinor = !altered && (d === 2 || d === 3 || d === 6), defDim = !altered && d === 7;
  if (ch.q === 'maj') return deg + (defMinor || defDim ? 'M' : '');
  if (ch.q === 'min') return deg + 'm';
  if (ch.q === '7') return deg + '⁷';
  if (ch.q === 'm7') return deg + 'm7';
  if (ch.q === 'maj7') return deg + 'maj7';
  return deg;
}
// The loop as a progression the playground reads: one token a bar, or two 2-beat tokens.
export function loopProg(loop, key) {
  return loop.map((bar) => (bar.length === 1 ? chordToken(bar[0], key) : bar.map((ch) => `${chordToken(ch, key)}:2`).join(' '))).join(' ');
}
export const MINOR_KEY_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
export const MAJOR_KEY_NAMES = SHARPISH;
export function keyName(key) { return (key.minor ? MINOR_KEY_NAMES : MAJOR_KEY_NAMES)[key.tonic]; }

// ---------------------------------------------------------------- capture
// Records mono audio, filtered and thinned to about 11–12 kHz, from the microphone or (on a computer)
// a browser tab. onChunk(samples) gets each new piece as it arrives.
export class Capture {
  constructor(ctx, onChunk) { this.ctx = ctx; this.onChunk = onChunk; this.chunks = []; this.length = 0; }
  static micOK() { return !!(typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  static tabOK() {
    return !!(typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)
      && typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches && !/Android|iPhone|iPad/i.test(navigator.userAgent);
  }
  async start(kind = 'mic') {
    if (kind === 'tab') {
      this.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, selfBrowserSurface: 'exclude', systemAudio: 'include' });
      this.stream.getVideoTracks().forEach((t) => t.stop());
      if (!this.stream.getAudioTracks().length) { this.stop(); const e = new Error('no tab audio'); e.code = 'notabaudio'; throw e; }
    } else {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    }
    const ctx = this.ctx;
    if (ctx.state === 'suspended') await ctx.resume();
    this.D = Math.max(1, Math.round(ctx.sampleRate / 11025));
    this.sr = ctx.sampleRate / this.D;
    this.src = ctx.createMediaStreamSource(this.stream);
    // Two low-pass filters so thinning the samples doesn't fold high sounds down into the notes.
    this.lp1 = ctx.createBiquadFilter(); this.lp1.type = 'lowpass'; this.lp1.frequency.value = this.sr * 0.36;
    this.lp2 = ctx.createBiquadFilter(); this.lp2.type = 'lowpass'; this.lp2.frequency.value = this.sr * 0.36;
    this.mute = ctx.createGain(); this.mute.gain.value = 0;
    this.src.connect(this.lp1); this.lp1.connect(this.lp2);
    const take = (data) => { const c = new Float32Array(data); this.chunks.push(c); this.length += c.length; this.onChunk && this.onChunk(c); };
    if (ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
      try {
        if (!Capture.loaded) { await ctx.audioWorklet.addModule(new URL('./capture-worklet.js', import.meta.url).href); Capture.loaded = true; }
        this.node = new AudioWorkletNode(ctx, 'ltn-capture', { processorOptions: { D: this.D }, numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        this.node.port.onmessage = (e) => take(e.data);
      } catch (e) { this.node = null; }
    }
    if (!this.node) {
      // Older browsers: the deprecated script processor does the same job.
      this.node = ctx.createScriptProcessor(4096, 1, 1);
      let phase = 0;
      this.node.onaudioprocess = (e) => {
        const ch = e.inputBuffer.getChannelData(0), out = new Float32Array(Math.ceil(ch.length / this.D));
        let n = 0;
        for (let i = 0; i < ch.length; i++) if (phase++ % this.D === 0) out[n++] = ch[i];
        take(out.subarray(0, n));
      };
    }
    this.lp2.connect(this.node); this.node.connect(this.mute); this.mute.connect(ctx.destination);
    this.ended = new Promise((res) => { this.stream.getAudioTracks()[0].addEventListener('ended', res); });
  }
  samples() {
    const out = new Float32Array(this.length);
    let o = 0;
    for (const c of this.chunks) { out.set(c, o); o += c.length; }
    return out;
  }
  tail(n) {
    const out = new Float32Array(Math.min(n, this.length));
    let o = out.length;
    for (let i = this.chunks.length - 1; i >= 0 && o > 0; i--) {
      const c = this.chunks[i], take = Math.min(o, c.length);
      out.set(c.subarray(c.length - take), o - take); o -= take;
    }
    return out;
  }
  stop() {
    for (const n of [this.src, this.lp1, this.lp2, this.node, this.mute]) { try { n && n.disconnect(); } catch (e) { /* ignore */ } }
    if (this.node && this.node.port) this.node.port.onmessage = null;
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}

// A song file: decoded, mixed to mono and brought down to 22,050 samples a second.
export async function decodeFile(ctx, file, maxSeconds = 150) {
  const buf = await ctx.decodeAudioData(await file.arrayBuffer());
  const sr = 22050, len = Math.min(buf.duration, maxSeconds);
  try {
    const off = new OfflineAudioContext(1, Math.ceil(len * sr), sr);
    const src = off.createBufferSource();
    src.buffer = buf; src.connect(off.destination); src.start();
    const out = await off.startRendering();
    return { samples: out.getChannelData(0), sr };
  } catch (e) {
    // Fallback: average the channels and thin by hand.
    const D = Math.max(1, Math.round(buf.sampleRate / 11025)), n = Math.floor((len * buf.sampleRate) / D);
    const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < D; j++) for (const ch of chans) s += ch[i * D + j] || 0; out[i] = s / (D * chans.length); }
    return { samples: out, sr: buf.sampleRate / D };
  }
}
