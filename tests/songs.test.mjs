// Run with: node tests/songs.test.mjs
import * as M from '../js/music.js';
import { RIFFS, LOOPS, SONGS } from '../js/songs.js';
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
for (const s of SONGS) { const p = M.parseProg(s.prog); ok(!p.errors.length, 'song ' + s.id); }
console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log(failures.slice(0, 30).join('\n')); process.exit(1); }
