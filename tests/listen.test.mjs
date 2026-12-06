// Run with: node tests/listen.test.mjs [--report]
// Checks the listening engine: the FFT, the chord numbers it writes, and how well it hears the app's own
// songs played by a synthesized band through a "phone" (no deep bass, room noise, slightly off tuning).
import * as M from '../js/music.js';
import { SONGS } from '../js/songs.js';
import { fft, analyse, chordToken, loopProg, keyName } from '../js/listen.js';
import { synthSong } from './synth.mjs';
let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); } };
const report = process.argv.includes('--report');
const only = process.argv.find((a) => a.startsWith('--only='));

// FFT against a slow DFT.
{
  const n = 64, re = new Float64Array(n), im = new Float64Array(n), x = [];
  for (let i = 0; i < n; i++) { x.push(Math.sin(i * 0.7) + 0.3 * Math.cos(i * 2.1)); re[i] = x[i]; }
  fft(re, im);
  let worst = 0;
  for (let k = 0; k < n; k++) {
    let r = 0, j = 0;
    for (let t = 0; t < n; t++) { r += x[t] * Math.cos((-2 * Math.PI * k * t) / n); j += x[t] * Math.sin((-2 * Math.PI * k * t) / n); }
    worst = Math.max(worst, Math.abs(r - re[k]), Math.abs(j - im[k]));
  }
  ok(worst < 1e-9, `fft matches the DFT (${worst})`);
}

// Chord numbers.
const K = (tonic, minor = false) => ({ tonic, minor });
const tok = (root, q, key) => chordToken({ root, q }, key);
ok(tok(0, 'maj', K(0)) === '1', '1');
ok(tok(9, 'min', K(0)) === '6m', '6m');
ok(tok(2, 'maj', K(0)) === '2M', '2 major');
ok(tok(7, '7', K(0)) === '5⁷', '5⁷');
ok(tok(10, 'maj', K(0)) === '♭7', '♭7');
ok(tok(9, 'min', K(9, true)) === '1m', '1m in a minor key');
ok(tok(0, 'maj', K(9, true)) === '♭3', '♭3 in a minor key');
ok(tok(4, '7', K(9, true)) === '5⁷', '5⁷ in a minor key');
ok(tok(2, 'm7', K(0)) === '2m7', '2m7');
ok(tok(5, 'maj7', K(0)) === '4maj7', '4maj7');
ok(tok(4, 'min', K(9, true)) === '5m', '5m');
ok(tok(11, 'maj', K(0)) === '7M', '7 major');
for (const t of ['1', '6m', '2M', '5⁷', '♭7', '1m', '♭3', '2m7', '4maj7', '5m', '7M']) {
  const c = M.parseChord(t);
  ok(c && !c.error, `the app reads ${t}`);
}
ok(M.parseProg(loopProg([[{ root: 0, q: 'maj' }], [{ root: 7, q: 'maj' }, { root: 9, q: 'min' }]], K(0))).chords.map((c) => c.beats || 4).join(',') === '4,2,2', 'loop with a shared bar');
ok(keyName(K(1, true)) === 'C♯' && keyName(K(1)) === 'D♭' && keyName(K(8, true)) === 'G♯', 'key names');

// Hearing the songs.
const triad = (q) => (['min', 'm7', 'm9', 'm7b5', 'dim'].includes(q) ? 'min' : 'maj');
const stats = { n: 0, key: 0, keyRel: 0, keyAlt: 0, loop: 0, beats: 0, tempo: 0, sevenths: 0, sevenTotal: 0 };
const rows = [];
const songs = only ? SONGS.filter((s) => s.id === only.split('=')[1]) : SONGS;
const t0 = Date.now();
for (const [i, song] of songs.entries()) {
  const { samples, sr, truth } = synthSong(song, { seed: i + 7, seconds: 40, detune: ((i % 7) - 3) * 8 });
  const res = analyse(samples, sr);
  stats.n++;
  if (!res.ok) { rows.push(`${song.id}: nothing (${res.reason})`); continue; }
  const want = { tonic: M.keyOf(song.key).tonic.pc, minor: !!song.minor };
  const same = (a, b) => a.tonic === b.tonic && a.minor === b.minor;
  const rel = { tonic: M.mod(want.tonic + (want.minor ? 3 : 9)), minor: !want.minor };
  const keyHit = same(res.key, want), relHit = same(res.key, rel), altHit = res.keyAlts.some((k) => same(k, want));
  stats.key += keyHit; stats.keyRel += keyHit || relHit; stats.keyAlt += keyHit || altHit;
  // Beat by beat, at the level of major / minor triads.
  let hit = 0, tot = 0;
  for (let b = 0; b < res.path.length && b < res.beats.length; b++) {
    const t = res.beats[b] + 0.05;
    const tr = truth.filter((x) => x.t <= t).pop();
    if (!tr || res.path[b] === 24) continue;
    tot++;
    if (res.path[b] >> 1 === tr.root && !!(res.path[b] & 1) === tr.minor) hit++;
  }
  const beatAcc = tot ? hit / tot : 0;
  stats.beats += beatAcc;
  // Loop: the song's first part, as bars of triads, against what was heard (any rotation).
  const barsOf = (chords) => {
    const out = [];
    let cur = [];
    for (const c of chords) {
      const tones = M.chordTones(song.key, c), lab = `${tones[0].pc}${triad(c.quality)}`;
      const beats = c.beats || 4;
      for (let k = 0; k < beats; k += 2) cur.push(lab);
      while (cur.length >= 2) { out.push(cur[0] === cur[1] ? cur[0] : `${cur[0]}|${cur[1]}`); cur = cur.slice(2); }
    }
    return out;
  };
  const wantBars = barsOf(M.parseProg(song.parts[0].prog).chords);
  const gotBars = res.loop.map((bar) => bar.map((ch) => `${ch.root}${triad(ch.q)}`)).map((b) => (b.length === 1 ? b[0] : b[0] === b[1] ? b[0] : `${b[0]}|${b[1]}`));
  const norm = (bars) => { // collapse a loop that is the same short loop repeated
    for (let L = 1; L <= bars.length; L++) if (bars.length % L === 0 && bars.every((b, j) => b === bars[j % L])) return bars.slice(0, L);
    return bars;
  };
  // The order of chord changes, going round (ignores double or half time and where the loop starts).
  const changes = (bars) => {
    const halves = bars.flatMap((b) => (b.includes('|') ? b.split('|') : [b, b]));
    const seq = halves.filter((h, j) => h !== halves[(j - 1 + halves.length) % halves.length]);
    return norm(seq.length ? seq : [halves[0]]);
  };
  const w = changes(wantBars), g = changes(gotBars);
  let loopHit = false;
  if (w.length === g.length) for (let r = 0; r < w.length && !loopHit; r++) loopHit = w.every((b, j) => b === g[(j + r) % g.length]);
  stats.loop += loopHit;
  const tempoHit = [1, 2, 0.5].some((m) => Math.abs(res.bpm / (song.bpm * m) - 1) < 0.05);
  stats.tempo += tempoHit;
  // Sevenths on chords whose chart has a 7.
  for (const ch of res.heard) {
    const inSong = M.parseProg(song.parts[0].prog).chords.find((c) => M.chordTones(song.key, c)[0].pc === ch.root && triad(c.quality) === triad(ch.q));
    if (!inSong) continue;
    stats.sevenTotal++;
    const has7 = ['7', 'm7', '9', '13', '7#9', 'm9', 'm7b5'].includes(inSong.quality) ? '7' : inSong.quality === 'maj7' ? 'maj7' : '';
    const got7 = ch.q === '7' || ch.q === 'm7' ? '7' : ch.q === 'maj7' ? 'maj7' : '';
    stats.sevenths += has7 === got7;
  }
  const prog = loopProg(res.loop, res.key);
  rows.push(`${(keyHit ? 'K' : relHit ? 'r' : altHit ? 'a' : '·')}${loopHit ? 'L' : '·'}${tempoHit ? 'T' : '·'} ${song.id.padEnd(16)} ${String(Math.round(beatAcc * 100)).padStart(3)}% beats | heard ${keyName(res.key)}${res.key.minor ? 'm' : ''} ${res.bpm}bpm: ${prog}   | chart ${song.key}${song.minor ? 'm' : ''} ${song.bpm}: ${song.parts[0].prog}`);
}
const pct = (x) => Math.round((100 * x) / stats.n);
if (report || only) { console.log(rows.join('\n')); }
console.log(`songs ${stats.n} in ${((Date.now() - t0) / 1000).toFixed(1)}s | key exact ${pct(stats.key)}% (or relative ${pct(stats.keyRel)}%, or offered ${pct(stats.keyAlt)}%) | loop ${pct(stats.loop)}% | beats ${pct(stats.beats)}% | tempo ${pct(stats.tempo)}% | 7ths right ${Math.round((100 * stats.sevenths) / (stats.sevenTotal || 1))}%`);
if (!only) {
  ok(pct(stats.keyRel) >= 85, `key (or its relative) right for at least 85% of songs: ${pct(stats.keyRel)}%`);
  ok(pct(stats.beats) >= 75, `chords right on at least 75% of beats: ${pct(stats.beats)}%`);
  ok(pct(stats.loop) >= 60, `loop right for at least 60% of songs: ${pct(stats.loop)}%`);
}
console.log(`${pass} passed, ${fail} failed`);
if (failures.length) { console.log(failures.slice(0, 30).join('\n')); process.exit(1); }
