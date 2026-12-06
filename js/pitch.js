// Microphone pitch detection (YIN) for the note finder and tuner.
import { ensureAudio } from './audio.js';
import { mod } from './music.js';

export class Listener {
  constructor(onPitch) {
    this.onPitch = onPitch;
    this.active = false;
    this.history = [];
  }
  static supported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  async start() {
    const ctx = ensureAudio();
    if (!ctx) throw new Error('No audio on this device.');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.src = ctx.createMediaStreamSource(this.stream);
    this.an = ctx.createAnalyser();
    this.an.fftSize = 2048;
    this.src.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    this.sr = ctx.sampleRate;
    this.active = true;
    this.timer = setInterval(() => this.read(), 40);
  }
  stop() {
    this.active = false;
    clearInterval(this.timer);
    try { this.src && this.src.disconnect(); } catch (e) { /* ignore */ }
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
  read() {
    if (!this.active) return;
    this.an.getFloatTimeDomainData(this.buf);
    let rms = 0;
    for (let i = 0; i < this.buf.length; i++) rms += this.buf[i] * this.buf[i];
    rms = Math.sqrt(rms / this.buf.length);
    if (rms < 0.008) { this.history = []; this.onPitch(null, rms); return; }
    const r = yin(this.buf, this.sr);
    if (!r) { this.onPitch(null, rms); return; }
    const midiF = 69 + 12 * Math.log2(r.freq / 440);
    const midi = Math.round(midiF);
    const cents = Math.round((midiF - midi) * 100);
    this.history.push(midi);
    if (this.history.length > 4) this.history.shift();
    const stable = this.history.length >= 3 && this.history.slice(-3).every((m) => mod(m) === mod(midi));
    this.onPitch({ freq: r.freq, midi, cents, pc: mod(midi), clarity: 1 - r.d, stable, rms }, rms);
  }
}

// YIN pitch detector. Returns {freq, d} or null.
export function yin(buf, sr, minF = 70, maxF = 1100, threshold = 0.13) {
  const tauMin = Math.max(2, Math.floor(sr / maxF));
  const tauMax = Math.min(Math.floor(sr / minF), Math.floor(buf.length / 2));
  const W = buf.length - tauMax;
  const cm = new Float32Array(tauMax + 1);
  cm[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
    run += s;
    cm[tau] = run > 0 ? (s * tau) / run : 1;
  }
  let tau = -1;
  for (let t = tauMin; t < tauMax; t++) {
    if (cm[t] < threshold) {
      while (t + 1 < tauMax && cm[t + 1] < cm[t]) t++;
      tau = t; break;
    }
  }
  if (tau < 1) return null;
  const x0 = cm[tau - 1], x1 = cm[tau], x2 = tau + 1 <= tauMax ? cm[tau + 1] : cm[tau];
  const denom = x0 + x2 - 2 * x1;
  const better = denom !== 0 ? tau + (x0 - x2) / (2 * denom) : tau;
  return { freq: sr / better, d: x1 };
}
