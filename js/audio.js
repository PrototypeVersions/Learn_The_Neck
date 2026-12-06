// Audio: one AudioContext, mix buses, a look-ahead clock, drums/bass grooves,
// a plucked-string synth, chimes, and speech.
import { mod } from './music.js';

let ctx = null;
let master = null;
const bus = {};
let noiseBuf = null;
const vol = { voice: 85, chime: 55, band: 60, click: 55, guitar: 70 };
let voiceMode = 'voice';
let voiceName = '';
let unlockedSpeech = false;

export function audioCtx() { return ctx; }
export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -10; master.knee.value = 12; master.ratio.value = 4;
    master.connect(ctx.destination);
    for (const b of ['chime', 'band', 'click', 'guitar']) {
      bus[b] = ctx.createGain();
      bus[b].connect(master);
    }
    // Comping guitar sits inside the band volume.
    bus.comp = ctx.createGain(); bus.comp.gain.value = 0.55; bus.comp.connect(bus.band);
    // Overdrive for riffs and metal comping.
    bus.drive = ctx.createGain();
    const pre = ctx.createGain(); pre.gain.value = 2.4;
    const shaper = ctx.createWaveShaper(); shaper.curve = driveCurve(7); shaper.oversample = '4x';
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100;
    const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3800; cab.Q.value = 0.9;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 800; mid.gain.value = -4; mid.Q.value = 0.8;
    const post = ctx.createGain(); post.gain.value = 0.3;
    bus.drive.connect(pre); pre.connect(shaper); shaper.connect(hp); hp.connect(mid); mid.connect(cab); cab.connect(post);
    post.connect(bus.guitar);
    bus.driveComp = ctx.createGain(); bus.driveComp.gain.value = 1; bus.driveComp.connect(pre);
    applyVolumes();
    const len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (!unlockedSpeech && 'speechSynthesis' in window) {
    // iOS needs one utterance from a user gesture before later ones will play.
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); unlockedSpeech = true; } catch (e) { /* ignore */ }
  }
  return ctx;
}
export const now = () => (ctx ? ctx.currentTime : 0);

function curve(v) { return Math.pow(v / 100, 1.6); }
function driveCurve(k) {
  const n = 2048, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}
function applyVolumes() {
  if (!ctx) return;
  bus.chime.gain.value = curve(vol.chime) * 0.9;
  bus.band.gain.value = curve(vol.band) * 0.9;
  bus.click.gain.value = curve(vol.click) * 0.9;
  bus.guitar.gain.value = curve(vol.guitar) * 1.0;
}
export function setVolumes(v) { Object.assign(vol, v || {}); applyVolumes(); }
export function setVoice(mode, name) { voiceMode = mode || 'voice'; voiceName = name || ''; }
export function getVolumes() { return { ...vol }; }

// ---------- primitive voices ----------
function env(g, t, peak, attack, decay) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
function tone(dest, freq, t, peak, decay, type = 'sine', attack = 0.004) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  o.connect(g); g.connect(dest);
  env(g, t, peak, attack, decay);
  o.start(t); o.stop(t + attack + decay + 0.05);
}
function noise(dest, t, peak, decay, filterType, freq, q = 0.8) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  s.connect(f); f.connect(g); g.connect(dest);
  env(g, t, peak, 0.002, decay);
  s.start(t, Math.random() * 0.5); s.stop(t + decay + 0.05);
}

export function click(t, accent = false) {
  if (!ctx) return;
  tone(bus.click, accent ? 1760 : 1180, t, accent ? 0.5 : 0.32, 0.045, 'sine', 0.001);
}
function kick(t, v = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  o.connect(g); g.connect(bus.band);
  env(g, t, 0.95 * v, 0.003, 0.32);
  o.start(t); o.stop(t + 0.4);
  tone(bus.band, 1800, t, 0.05 * v, 0.012, 'square', 0.001);
}
function snare(t, v = 1) {
  noise(bus.band, t, 0.42 * v, 0.17, 'highpass', 1400, 0.7);
  tone(bus.band, 190, t, 0.22 * v, 0.08, 'triangle', 0.002);
}
function hat(t, v = 1) { noise(bus.band, t, 0.16 * v, 0.045, 'highpass', 7200, 0.9); }
function rim(t, v = 1) {
  tone(bus.band, 1700, t, 0.12 * v, 0.03, 'triangle', 0.001);
  noise(bus.band, t, 0.12 * v, 0.03, 'bandpass', 2600, 2);
}
function shaker(t, v = 1) { noise(bus.band, t, 0.08 * v, 0.06, 'bandpass', 6200, 1.2); }

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function bass(midi, t, dur, v = 1) {
  const f = mtof(midi);
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
  const lp = ctx.createBiquadFilter(), g = ctx.createGain();
  o1.type = 'sawtooth'; o2.type = 'sine';
  o1.frequency.value = f; o2.frequency.value = f;
  lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(900, t);
  lp.frequency.exponentialRampToValueAtTime(320, t + 0.25);
  const mix1 = ctx.createGain(); mix1.gain.value = 0.35;
  o1.connect(mix1); mix1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bus.band);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.55 * v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.28 * v, t + 0.2);
  const end = t + Math.max(0.12, dur);
  g.gain.setValueAtTime(0.28 * v, end - 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, end + 0.06);
  o1.start(t); o2.start(t); o1.stop(end + 0.1); o2.stop(end + 0.1);
}
// ---------- grooves ----------
function crash(t, v = 1) { noise(bus.band, t, 0.22 * v, 1.1, 'highpass', 5200, 0.6); }
function ride(t, v = 1) { tone(bus.band, 3150, t, 0.05 * v, 0.35, 'sine', 0.001); noise(bus.band, t, 0.07 * v, 0.22, 'highpass', 8000, 1.5); }
function chick(t, v = 1) { noise(bus.band, t, 0.1 * v, 0.03, 'highpass', 6500, 1); }
const MINORISH = new Set(['min', 'm7', 'dim', 'm7b5', 'm9']);

// Schedule one beat. info: {beatInBar, beatInChord, chordBeats, rootPc, quality, nextRootPc, spb, comp (midis)}
// parts: {drums, bass, comp}
export function grooveBeat(style, t, info, parts = { drums: true, bass: true, comp: false }) {
  if (!ctx || style === 'none') return;
  if (style === 'click') { if (parts.drums !== false) click(t, info.beatInBar === 0); return; }
  if (parts.drums !== false) drums(style, t, info);
  if (parts.bass !== false) bassLine(style, t, info);
  if (parts.comp && info.comp && info.comp.length) comp(style, t, info);
}
function drums(style, t, info) {
  const b = info.beatInBar, spb = info.spb;
  if (style === 'rock') {
    if (b % 2 === 0) kick(t, b === 0 ? 1 : 0.85); else snare(t);
    if (b === 2) kick(t + spb / 2, 0.6);
    hat(t, 0.9); hat(t + spb / 2, 0.55);
    if (b === 0 && info.barIndex % 4 === 0) crash(t, 0.6);
  } else if (style === 'metal') {
    kick(t, 0.95); kick(t + spb / 2, 0.8);
    if (b % 2 === 1) snare(t, 1.1);
    if (b === 0) crash(t, info.barIndex % 2 === 0 ? 0.9 : 0.5);
    else hat(t, 0.5);
  } else if (style === 'shuffle' || style === 'slow') {
    if (b % 2 === 0) kick(t, 0.85); else snare(t, style === 'slow' ? 0.9 : 0.85);
    if (style === 'slow') { hat(t, 0.7); hat(t + spb / 3, 0.35); hat(t + spb * 2 / 3, 0.5); }
    else { hat(t, 0.8); hat(t + spb * 2 / 3, 0.5); }
  } else if (style === 'swing') {
    ride(t, b % 2 === 1 ? 1 : 0.8);
    if (b % 2 === 1) { ride(t + spb * 2 / 3, 0.55); chick(t, 0.9); }
    kick(t, 0.18);
  } else if (style === 'funk') {
    for (let i = 0; i < 4; i++) hat(t + i * spb / 4, i === 0 ? 0.7 : 0.35);
    if (b === 0) kick(t, 1);
    if (b === 0) kick(t + spb * 0.75, 0.7);
    if (b === 2) { kick(t, 0.8); kick(t + spb / 2, 0.6); }
    if (b % 2 === 1) snare(t, 1);
    if (b === 1 || b === 3) snare(t + spb * 0.75, 0.25);
  } else if (style === 'two') {
    if (b % 2 === 0) kick(t, 0.7); else rim(t, 1);
    shaker(t, 0.7); shaker(t + spb / 2, 0.45);
  } else if (style === 'waltz') {
    // Oom-pah-pah: kick on one, brushed rim on two and three.
    if (b % 3 === 0) { kick(t, 0.8); if (info.barIndex % 4 === 0 && b === 0) crash(t, 0.35); } else rim(t, 0.5);
    shaker(t, 0.5); shaker(t + spb / 2, 0.28);
  } else if (style === 'ballad') {
    if (b === 0) kick(t, 0.85);
    if (b === 2) rim(t, 0.9);
    hat(t, 0.45);
  } else if (style === 'latin') {
    // Cha-cha feel: shaker 8ths, timbale rim on 4 and the "and" of 2, kick on 1 and 3.
    shaker(t, 0.75); shaker(t + spb / 2, 0.45);
    if (b === 0 || b === 2) kick(t, b === 0 ? 0.8 : 0.6);
    if (b === 3) rim(t, 0.9);
    if (b === 1) rim(t + spb / 2, 0.7);
    if (b === 3) rim(t + spb / 2, 0.45);
  } else if (style === 'bossa') {
    // Bossa nova: soft 8ths, kick on 1 and 3 with pickups, and a two-bar rim-click clave.
    hat(t, 0.32); hat(t + spb / 2, 0.22);
    if (b === 0 || b === 2) kick(t, 0.55);
    if (b === 1 || b === 3) kick(t + spb / 2, 0.3);
    const A = info.barIndex % 2 === 0;
    if (A && (b === 0 || b === 3)) rim(t, 0.7);
    if (A && b === 1) rim(t + spb / 2, 0.7);
    if (!A && b === 1) rim(t, 0.7);
    if (!A && b === 2) rim(t + spb / 2, 0.7);
  }
}
function bassLine(style, t, info) {
  const spb = info.spb, k = info.beatInChord;
  const root = bassMidi(info.rootPc);
  const minor = MINORISH.has(info.quality);
  if (style === 'rock') {
    if (k === 0) bass(root, t, Math.min(info.chordBeats, 2) * spb * 0.95);
    else if (k === 2) bass(root, t, spb * 1.6, 0.85);
    else if (info.beatInBar % 2 === 1 && info.chordBeats >= 4) bass(root, t + spb / 2, spb * 0.4, 0.6);
  } else if (style === 'metal') {
    bass(root, t, spb * 0.42, 0.9); bass(root, t + spb / 2, spb * 0.42, 0.75);
  } else if (style === 'shuffle') {
    const walk = minor ? [0, 3, 7, 10] : [0, 4, 7, 9];
    const n = k % 4;
    bass(root + walk[n], t, spb * 0.62, n === 0 ? 1 : 0.85);
    bass(root + walk[n], t + spb * 2 / 3, spb * 0.28, 0.5);
  } else if (style === 'slow') {
    const walk = minor ? [0, 3, 7, 10] : [0, 4, 7, 9];
    bass(root + walk[k % 4], t, spb * 0.6, k % 4 === 0 ? 1 : 0.8);
    bass(root + walk[k % 4] + (k % 4 === 3 ? 0 : 0), t + spb * 2 / 3, spb * 0.3, 0.45);
  } else if (style === 'swing') {
    // Walking bass: root, chord tone, chord tone, then a half step into the next root.
    const third = minor ? 3 : 4;
    const next = bassMidi(info.nextRootPc ?? info.rootPc);
    const last = k === info.chordBeats - 1;
    let m;
    if (k === 0) m = root;
    else if (last) m = next + (next > root ? -1 : 1);
    else m = root + (k % 2 === 1 ? third : 7);
    bass(m, t, spb * 0.85, k === 0 ? 0.95 : 0.8);
  } else if (style === 'funk') {
    const b = info.beatInBar;
    if (b === 0) { bass(root, t, spb * 0.4, 1); bass(root + 12, t + spb * 0.75, spb * 0.2, 0.7); }
    if (b === 1) bass(root, t + spb * 0.5, spb * 0.25, 0.8);
    if (b === 2) { bass(root, t, spb * 0.3, 0.9); bass(root + 10, t + spb * 0.5, spb * 0.25, 0.7); }
    if (b === 3) bass(root + 12, t + spb * 0.25, spb * 0.2, 0.6);
  } else if (style === 'two') {
    const fifthBelow = root - 5 < 33 ? root + 7 : root - 5;
    if (info.beatInBar % 2 === 0) bass(k % 4 === 2 ? fifthBelow : root, t, spb * 0.8);
  } else if (style === 'waltz') {
    // Root on the first bar of a chord, the 5th below on its second.
    const fifthBelow = root - 5 < 33 ? root + 7 : root - 5;
    if (k % 3 === 0) bass(k % 6 === 3 ? fifthBelow : root, t, spb * 0.9, 0.85);
  } else if (style === 'ballad') {
    if (k === 0) bass(root, t, Math.min(info.chordBeats, 4) * spb * 0.92, 0.9);
    else if (k === 2 && info.chordBeats >= 4) bass(root + 7, t, spb * 1.8, 0.65);
  } else if (style === 'latin') {
    // Tumbao: the bass lands ahead of the beat, on the "and" of 2 and on 4.
    const b = info.beatInBar;
    if (k === 0 && info.chordBeats < 4) bass(root, t, spb * 0.9, 0.85);
    if (b === 1) bass(root, t + spb / 2, spb * 1.3, 0.95);
    if (b === 3) bass(root + 7, t, spb * 0.9, 0.8);
  } else if (style === 'bossa') {
    if (k % 2 === 0) bass(k % 4 === 0 ? root : root + 7, t, spb * 1.4, 0.8);
    if (k % 2 === 1) bass(k % 4 === 1 ? root + 7 : root, t + spb / 2, spb * 0.45, 0.55);
  }
}
function comp(style, t, info) {
  const spb = info.spb, k = info.beatInChord, b = info.beatInBar;
  const notes = info.comp;
  const hit = (at, len, v = 0.7, down = true, drv = false) => compStrum(notes, at, len, v, down, drv);
  if (style === 'rock') { if (k === 0) hit(t, spb * 1.6, 0.75); if (b === 2) hit(t + spb / 2, spb * 0.9, 0.5, false); }
  else if (style === 'metal') { const pc = notes.slice(0, 2); compStrum(pc, t, spb * 0.22, 0.8, true, true); compStrum(pc, t + spb / 2, spb * 0.22, 0.65, true, true); }
  else if (style === 'shuffle') { if (b % 2 === 1) hit(t, spb * 0.35, 0.7); if (b % 2 === 1) hit(t + spb * 2 / 3, spb * 0.2, 0.35, false); }
  else if (style === 'slow') { if (k === 0) hit(t, spb * 2.5, 0.6); else if (b === 2) hit(t, spb * 0.8, 0.4); }
  else if (style === 'swing') { if (b % 2 === 0) hit(t, spb * 0.35, 0.55); if (b === 1) hit(t + spb * 2 / 3, spb * 0.3, 0.5, false); }
  else if (style === 'funk') { const pat = { 0: [0, 0.75], 1: [0.5], 2: [0.25, 0.75], 3: [0.5] }[b] || []; pat.forEach((o) => hit(t + o * spb, spb * 0.14, 0.6, o % 0.5 === 0)); }
  else if (style === 'two') { if (b % 2 === 1) hit(t, spb * 0.25, 0.6); }
  else if (style === 'waltz') { if (b % 3 !== 0) hit(t, spb * 0.45, b % 3 === 1 ? 0.55 : 0.45, b % 3 === 1); }
  else if (style === 'ballad') { if (k === 0) hit(t, spb * 3, 0.55); if (k === 2 && info.chordBeats >= 4) hit(t, spb * 1.5, 0.35, false); }
  else if (style === 'latin') { if (b === 0) hit(t, spb * 0.4, 0.6); if (b === 1) hit(t + spb / 2, spb * 0.4, 0.55, false); if (b === 2) hit(t + spb / 2, spb * 0.3, 0.45); if (b === 3) hit(t, spb * 0.4, 0.5, false); }
  else if (style === 'bossa') { const A = info.barIndex % 2 === 0; if (b === 0) hit(t, spb * 0.9, 0.5); if (A && b === 1) hit(t + spb / 2, spb * 0.9, 0.45); if (!A && b === 1) hit(t, spb * 0.9, 0.45); if (b === 2) hit(t + spb / 2, spb * 0.8, 0.4); if (!A && b === 3) hit(t + spb / 2, spb * 0.5, 0.35); }
}
function compStrum(notes, t, len, v, down, drv) {
  const list = down ? notes : [...notes].reverse();
  list.forEach((m, i) => pluck(m, t + i * 0.012, v * 0.8, len, { bus: drv ? bus.driveComp : bus.comp }));
}
// Bass register: roots between D2 and C#3
export function bassMidi(pc) { return 38 + mod(pc - 2); }

// ---------- plucked string (Karplus-Strong) ----------
const pluckCache = new Map();
function pluckBuffer(midi) {
  if (pluckCache.has(midi)) return pluckCache.get(midi);
  const sr = ctx.sampleRate;
  const freq = mtof(midi);
  const dur = midi < 52 ? 2.6 : midi < 64 ? 2.1 : 1.6;
  const N = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, N, sr);
  const y = buf.getChannelData(0);
  const D = sr / freq - 0.5;
  const t60 = midi < 52 ? 3.2 : midi < 64 ? 2.4 : 1.6;
  const g = Math.pow(0.001, 1 / (freq * t60));
  const P = Math.ceil(D) + 2;
  // pick-like excitation: filtered noise burst
  let prev = 0;
  for (let i = 0; i < P; i++) {
    const r = Math.random() * 2 - 1;
    prev = prev * 0.45 + r * 0.55;
    y[i] = prev;
  }
  for (let n = P; n < N; n++) {
    const k = n - D;
    const i0 = Math.floor(k), fr = k - i0;
    const a = y[i0] * (1 - fr) + y[i0 + 1] * fr;
    const b = y[i0 - 1] * (1 - fr) + y[i0] * fr;
    y[n] = g * 0.5 * (a + b);
  }
  // fade out the tail and soften the attack click
  for (let i = 0; i < 64; i++) y[i] *= i / 64;
  const tail = Math.floor(sr * 0.08);
  for (let i = 0; i < tail; i++) y[N - 1 - i] *= i / tail;
  pluckCache.set(midi, buf);
  return buf;
}
export function pluck(midi, t, v = 1, dur = null, o = {}) {
  if (!ensureAudio()) return;
  const s = ctx.createBufferSource();
  s.buffer = pluckBuffer(midi);
  const g = ctx.createGain(); g.gain.value = 0.55 * v;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.pm ? 1100 : 3800;
  s.connect(lp); lp.connect(g); g.connect(o.bus || (o.drive ? bus.drive : bus.guitar));
  const start = t ?? ctx.currentTime + 0.01;
  if (o.bend) {
    s.playbackRate.setValueAtTime(1, start + 0.06);
    s.playbackRate.linearRampToValueAtTime(Math.pow(2, o.bend / 12), start + 0.22);
  }
  s.start(start);
  const len = o.pm ? Math.min(dur || 0.15, 0.15) : dur;
  if (len) { g.gain.setValueAtTime(0.55 * v, start + len); g.gain.exponentialRampToValueAtTime(0.0001, start + len + (o.pm ? 0.04 : 0.12)); s.stop(start + len + 0.15); }
}
// A muted "chk" scratch for funk rhythm.
export function scratch(t, v = 1, drive = false) {
  if (!ensureAudio()) return;
  noise(drive ? bus.drive : bus.guitar, t ?? ctx.currentTime, 0.2 * v, 0.035, 'bandpass', 1900, 1.2);
}
// Strum a voicing's sounding notes (array of midi or nulls, low to high)
export function strum(notes, t, { down = true, spread = 0.022, v = 0.9 } = {}) {
  if (!ensureAudio()) return;
  const list = notes.filter((m) => m != null);
  const order = down ? list : [...list].reverse();
  const start = t ?? ctx.currentTime + 0.02;
  order.forEach((m, i) => pluck(m, start + i * spread, v * (0.8 + 0.2 * Math.random())));
}

// ---------- chimes ----------
export function chime(kind = 'step') {
  if (!ensureAudio()) return;
  const t = ctx.currentTime + 0.02;
  const bell = (f, at, p) => {
    tone(bus.chime, f, at, 0.28 * p, 1.4, 'sine', 0.004);
    tone(bus.chime, f * 2.76, at, 0.05 * p, 0.5, 'sine', 0.002);
    tone(bus.chime, f * 5.4, at, 0.02 * p, 0.25, 'sine', 0.002);
  };
  if (kind === 'done') { bell(523.25, t, 1); bell(659.25, t + 0.22, 1); bell(783.99, t + 0.44, 1); }
  else if (kind === 'ok') { bell(880, t, 0.6); bell(1318.5, t + 0.09, 0.45); }
  else if (kind === 'warn') { bell(587.33, t, 0.7); }
  else { bell(783.99, t, 1); bell(523.25, t + 0.26, 1); }
}
export function beep() {
  if (!ensureAudio()) return;
  tone(bus.chime, 880, ctx.currentTime + 0.01, 0.4 * curve(vol.voice) / curve(55), 0.16, 'sine', 0.003);
}

// ---------- speech ----------
export function speakable(text) {
  return String(text)
    .replace(/([A-G])♭/g, '$1 flat').replace(/([A-G])♯/g, '$1 sharp')
    .replace(/♭/g, 'flat ').replace(/♯/g, 'sharp ')
    .replace(/⁷/g, ' seven').replace(/–/g, ', ');
}
let cachedVoice = null;
export function voices() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
}
function pickVoice() {
  const list = voices();
  if (!list.length) return null;
  if (voiceName) { const v = list.find((x) => x.name === voiceName); if (v) return v; }
  const prefs = [/Samantha/, /Google US English/, /Aria|Jenny|Guy/, /Daniel/, /Karen|Moira|Tessa/, /en-US/];
  for (const p of prefs) { const v = list.find((x) => p.test(x.name) || p.test(x.lang)); if (v) return v; }
  return list[0];
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { cachedVoice = null; };
export function hasSpeech() { return typeof window !== 'undefined' && 'speechSynthesis' in window; }
export function say(text, { interrupt = true, force = false } = {}) {
  if (!text) return;
  const mode = force ? 'voice' : voiceMode;
  if (mode === 'off') return;
  if (mode === 'beep' || !hasSpeech()) { beep(); return; }
  try {
    if (interrupt && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speakable(text));
    if (!cachedVoice) cachedVoice = pickVoice();
    if (cachedVoice) u.voice = cachedVoice;
    u.rate = 1.04; u.pitch = 1; u.volume = Math.min(1, vol.voice / 100);
    speechSynthesis.speak(u);
  } catch (e) { beep(); }
}
export function quiet() { try { if (hasSpeech()) speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
export function isSpeaking() { return hasSpeech() && speechSynthesis.speaking; }

// ---------- look-ahead clock ----------
// A worker timer keeps ticking when the main thread is busy.
let worker = null;
const tickers = new Set();
function startTicker() {
  if (worker) return;
  try {
    const src = 'let id=null;onmessage=e=>{if(e.data==="start"&&!id)id=setInterval(()=>postMessage(0),25);if(e.data==="stop"){clearInterval(id);id=null}}';
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = () => tickers.forEach((f) => f());
    worker.postMessage('start');
  } catch (e) {
    worker = { postMessage() {}, fallback: setInterval(() => tickers.forEach((f) => f()), 25) };
  }
}

// Clock: calls schedule(beatIndex, time) slightly ahead of each beat and
// onBeat(beatIndex) at (about) the moment the beat sounds.
export class Clock {
  constructor({ bpm = 80, schedule, onBeat }) {
    this.bpm = bpm; this.schedule = schedule; this.onBeat = onBeat;
    this.running = false; this.beat = 0; this.next = 0; this.timeouts = new Set();
    this._tick = () => this.tick();
  }
  get spb() { return 60 / this.bpm; }
  start(delay = 0.12) {
    if (!ensureAudio()) return;
    startTicker();
    this.running = true;
    this.next = ctx.currentTime + delay;
    tickers.add(this._tick);
    this.tick();
  }
  stop() {
    this.running = false;
    tickers.delete(this._tick);
    this.timeouts.forEach(clearTimeout); this.timeouts.clear();
  }
  setBpm(b) { this.bpm = Math.max(30, Math.min(240, b)); }
  tick() {
    if (!this.running) return;
    while (this.next < ctx.currentTime + 0.12) {
      const n = this.beat, t = this.next;
      this.schedule && this.schedule(n, t);
      if (this.onBeat) {
        const id = setTimeout(() => { this.timeouts.delete(id); if (this.running) this.onBeat(n, t); }, Math.max(0, (t - ctx.currentTime) * 1000));
        this.timeouts.add(id);
      }
      this.beat++;
      this.next += this.spb;
    }
  }
  // Re-anchor the beat grid: the next beat sounds at time t.
  resync(t) {
    this.timeouts.forEach(clearTimeout); this.timeouts.clear();
    this.next = t;
  }
  // Run fn at audio time t (for UI or speech tied to the music)
  at(t, fn) {
    const id = setTimeout(() => { this.timeouts.delete(id); if (this.running) fn(); }, Math.max(0, (t - ctx.currentTime) * 1000));
    this.timeouts.add(id);
  }
}
