// Run with: node tests/songs.test.mjs
import * as M from '../js/music.js';
import { RIFFS, LOOPS, SONGS, GROOVES, GENRES } from '../js/songs.js';
let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); } };
for (const [id, r] of Object.entries(RIFFS)) {
  const t = M.parseTab(r.tab);
  ok(t.events.length > 0, id + ' parses');
  ok(Math.abs(t.length % 4) < 1e-9, `${id}: ${t.length} beats is not whole bars`);
  const sc = M.SCALES[r.scale];
  ok(!!sc, id + ' scale');
  const tonic = M.keyOf(r.key).tonic.pc;
  const pcs = new Set(sc.iv.map((i) => M.mod(tonic + i)));
  if (sc.add) for (const [semi] of sc.add) pcs.add(M.mod(tonic + semi));
  const outside = new Set((r.outside || []).map((n) => M.parseNote(n).pc));
  for (const e of t.events) {
    if (!e.notes || e.mod === '/') continue;
    for (const n of e.notes) {
      ok(n.fret >= 0 && n.fret <= 20, `${id}: fret ${n.fret}`);
      const pc = M.pcAt(n.string, n.fret);
      ok(pcs.has(pc) || outside.has(pc), `${id}: ${M.pcName(pc)} (string ${6 - n.string} fret ${n.fret}) is outside ${r.scale}`);
    }
  }
  // transposes onto the neck in every key
  for (const k of M.KEYS) {
    const min = Math.min(...t.events.flatMap((e) => (e.notes || []).map((n) => n.fret)));
    const sh = M.riffShift(r.key, k, min);
    const max = Math.max(...t.events.flatMap((e) => (e.notes || []).map((n) => n.fret)));
    ok(min + sh >= 0 && max + sh <= 24, `${id} in ${k}: frets ${min + sh}-${max + sh}`);
  }
}
for (const l of LOOPS) {
  const p = M.parseProg(l.prog); ok(!p.errors.length && p.chords.length, 'loop ' + l.id + ' ' + p.errors);
  ok(!!M.SCALES[l.scale], 'loop scale ' + l.id);
  for (const c of p.chords) ok(!!M.voiceChord(l.key, c, { family: l.family, zone: 5 }), `loop ${l.id}: no ${l.family} voicing for ${M.numberText(c)}`);
}
const ids = new Set();
for (const s of SONGS) {
  ok(!ids.has(s.id), 'duplicate song id ' + s.id); ids.add(s.id);
  ok(s.title && s.artist, 'song needs a title and artist: ' + s.id);
  ok(!!GENRES[s.genre] && s.genre !== 'any', 'song genre ' + s.id);
  ok(!!GROOVES[s.groove], 'song groove ' + s.id);
  ok(!!M.FAMILIES[s.family], 'song family ' + s.id);
  ok(!!M.SCALES[s.scale], 'song scale ' + s.id);
  ok(Array.isArray(s.parts) && s.parts.length > 0, 'song parts ' + s.id);
  const chords = [];
  for (const part of s.parts) {
    const p = M.parseProg(part.prog);
    ok(!p.errors.length && p.chords.length, `song ${s.id} ${part.name}: ${p.errors}`);
    const beats = p.chords.reduce((a, c) => a + (c.beats || 4), 0);
    ok(beats % 4 === 0, `song ${s.id} ${part.name}: ${beats} beats is not whole bars`);
    chords.push(...p.chords);
  }
  // Every chord has a shape in the song's own family and in the common families, in the song's key and in C.
  for (const key of [s.key, 'C', 'F♯']) for (const fam of [s.family, 'triadTop', 'shell', 'power']) for (const c of chords) {
    ok(!!M.voiceChord(key, c, { family: fam, zone: 5 }), `song ${s.id} in ${key}: no ${fam} voicing for ${M.numberText(c)}`);
  }
  // The suggested scale never rubs on every chord, and simple songs get a scale that fits.
  const f = M.scaleFit(s.key, chords, s.scale);
  ok(f.level !== 'no', `song ${s.id}: ${s.scale} rubs on every chord`);
  if (!s.follow) ok(f.level !== 'some' || ['lightmyfire', 'mrpc'].includes(s.id), `song ${s.id}: ${s.scale} rubs on ${f.bad.map((c) => M.chordName(s.key, c))}`);
}
ok(SONGS.length >= 75, 'lots of songs');
console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log(failures.slice(0, 30).join('\n')); process.exit(1); }
