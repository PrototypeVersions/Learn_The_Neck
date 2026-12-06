// Makes test audio for the listening engine: one of the app's songs played by a little band (strummed
// chords, bass line, drums and a "singer" wandering over the chords), heard the way a phone would hear it
// from a speaker: no deep bass, room noise, and a guitar tuned slightly off. Also writes WAV files.
import * as M from '../js/music.js';
import { writeFileSync } from 'node:fs';

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const hz = (midi, cents) => 440 * 2 ** ((midi - 69) / 12 + cents / 1200);

// Adds a decaying harmonic tone.
function tone(out, sr, t0, dur, f0, { amp = 0.2, partials = 6, tilt = 1.1, decay = 0.6, attack = 0.005, vibrato = 0 } = {}) {
  const i0 = Math.max(0, Math.round(t0 * sr)), i1 = Math.min(out.length, Math.round((t0 + dur) * sr));
  const amps = Array.from({ length: partials }, (_, h) => amp / (h + 1) ** tilt);
  let phase = new Float64Array(partials);
  for (let i = i0; i < i1; i++) {
    const t = (i - i0) / sr;
    const env = Math.min(1, t / attack) * Math.exp(-t / decay) * Math.min(1, (i1 - i) / (0.01 * sr));
    const f = f0 * (vibrato && t > 0.18 ? 2 ** ((vibrato * Math.sin(2 * Math.PI * 5.5 * t)) / 12) : 1);
    let v = 0;
    for (let h = 0; h < partials; h++) {
      const fh = f * (h + 1);
      if (fh > sr / 2 - 200) break;
      phase[h] += (2 * Math.PI * fh) / sr;
      v += amps[h] * Math.sin(phase[h]);
    }
    out[i] += v * env;
  }
}
function noiseHit(out, sr, t0, dur, amp, R, hiPass = false) {
  const i0 = Math.round(t0 * sr), i1 = Math.min(out.length, Math.round((t0 + dur) * sr));
  let prev = 0;
  for (let i = i0; i < i1; i++) {
    const t = (i - i0) / sr, w = R() * 2 - 1;
    const v = hiPass ? w - prev : w;
    prev = w;
    out[i] += v * amp * Math.exp(-t / (dur / 4));
  }
}

// truth: one entry per beat { t, root, minor, q } (q is the chord's full quality from the song chart).
export function synthSong(song, opt = {}) {
  const { seconds = 40, sr = 12000, seed = 1, detune = 0, noise = 0.025, vocal = true, highpass = 160, part = 0 } = opt;
  const R = rng(seed);
  const key = song.key;
  const chords = M.parseProg(song.parts[part].prog).chords;
  const tl = [];
  for (const c of chords) tl.push({ c, beats: c.beats || 4 });
  const loopBeats = tl.reduce((s, x) => s + x.beats, 0);
  const spb = 60 / song.bpm;
  const out = new Float32Array(Math.round(seconds * sr));
  const startBeat = 4 * Math.floor(R() * (loopBeats / 4));
  const scale = (song.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x) => x + M.keyOf(key).tonic.pc);
  const truth = [];
  const swing = ['shuffle', 'swing', 'slow'].includes(song.groove);
  for (let b = 0; b * spb < seconds; b++) {
    const t = b * spb + 0.05;
    let pos = (startBeat + b) % loopBeats, idx = 0;
    while (pos >= tl[idx].beats) { pos -= tl[idx].beats; idx++; }
    const c = tl[idx].c, tones = M.chordTones(key, c), root = tones[0].pc;
    const beatInBar = b % 4;
    truth.push({ t, root, minor: ['min', 'm7', 'm9', 'm7b5', 'dim'].includes(c.quality), q: c.quality });
    // Strummed chord on each beat (two strums when straight eighths), root position around E3–D♯4.
    const r0 = 52 + M.mod(root - 4);
    const notes = [r0, ...tones.slice(1).map((x) => r0 + M.mod(x.pc - root)), r0 + 12];
    const strums = swing ? [0] : [0, 0.5];
    for (const s of strums) notes.forEach((m, k) => tone(out, sr, t + s * spb + k * 0.012, spb * (swing ? 1 : 0.5) + 0.25, hz(m, detune), { amp: s ? 0.05 : 0.08, partials: 7, tilt: 1.15, decay: 0.45 }));
    // Bass: root on 1, fifth or root on 3, a walk-up note sometimes on 4.
    const bassRoot = 33 + M.mod(root - 9);
    if (beatInBar === 0) tone(out, sr, t, spb * 2, hz(bassRoot, detune), { amp: 0.3, partials: 5, tilt: 1.3, decay: 0.9 });
    if (beatInBar === 2) tone(out, sr, t, spb * 1.5, hz(bassRoot + (R() < 0.5 ? 7 : 0), detune), { amp: 0.28, partials: 5, tilt: 1.3, decay: 0.9 });
    if (beatInBar === 3 && R() < 0.4) tone(out, sr, t, spb * 0.9, hz(bassRoot + (R() < 0.5 ? 2 : -1), detune), { amp: 0.22, partials: 5, tilt: 1.3, decay: 0.6 });
    // Drums.
    if (beatInBar === 0 || beatInBar === 2) tone(out, sr, t, 0.15, 55, { amp: 0.5, partials: 2, decay: 0.05 });
    if (beatInBar === 1 || beatInBar === 3) noiseHit(out, sr, t, 0.14, 0.25, R);
    noiseHit(out, sr, t, 0.04, 0.08, R, true); noiseHit(out, sr, t + spb / 2, 0.04, 0.06, R, true);
    // Singer: mostly chord tones, some passing notes from the key.
    if (vocal && (b % 2 === 0 || R() < 0.5)) {
      const pool = R() < 0.65 ? tones.map((x) => x.pc) : scale;
      const pc = pool[Math.floor(R() * pool.length)];
      const m = 60 + M.mod(pc - 0) + (R() < 0.4 ? 12 : 0);
      tone(out, sr, t + (R() < 0.3 ? spb / 2 : 0), spb * (1.2 + R()), hz(Math.min(m, 78), detune), { amp: 0.09, partials: 9, tilt: 0.85, decay: 2, attack: 0.04, vibrato: 0.22 });
    }
  }
  // Phone hearing a speaker: no deep bass, a little room noise.
  if (highpass) {
    const a = Math.exp((-2 * Math.PI * highpass) / sr);
    let px = 0, py = 0;
    for (let i = 0; i < out.length; i++) { const y = a * (py + out[i] - px); px = out[i]; py = y; out[i] = y; }
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / peak) * 0.8 + noise * (R() * 2 - 1);
  return { samples: out, sr, truth, startBeat, loopBeats };
}

export function writeWav(path, samples, sr) {
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  writeFileSync(path, buf);
}
