// Run with: node tests/curriculum.test.mjs   (add --report to print every voicing for review)
import { UNITS, SESSIONS } from '../js/curriculum.js';
import { RIFFS, LOOPS } from '../js/songs.js';
import * as M from '../js/music.js';

let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); } };
const report = process.argv.includes('--report');
const TYPES = ['learn', 'riff', 'play', 'jam', 'map', 'call', 'find', 'write', 'free'];
const fr = (v) => v.frets.map((f) => (f == null ? 'x' : f)).join('-');

ok(UNITS.length === 12, '12 frets');
const codes = new Set();
for (const u of UNITS) {
  ok(u.goal && u.check && u.title && u.genres, `unit ${u.fret} fields`);
  ok(u.sessions.length >= 3, `unit ${u.fret} has 3 sessions`);
  u.sessions.forEach((s, i) => {
    ok(s.code === `${u.fret}.${i + 1}`, `code ${s.code}`);
    ok(!codes.has(s.code), 'unique ' + s.code); codes.add(s.code);
    ok(s.title && s.why && s.piece && s.genre, `${s.code} fields`);
    ok(s.steps.length >= 2 && s.steps.length <= 5, `${s.code} step count`);
    if (report) console.log(`\n${s.code} ${s.title}`);
    for (const st of s.steps) {
      const where = `${s.code} ${st.title}`;
      ok(TYPES.includes(st.type), `${where}: type ${st.type}`);
      ok(Array.isArray(st.do) && st.do.length, `${where}: instructions`);
      const loop = st.loop ? LOOPS.find((l) => l.id === st.loop) : null;
      if (st.loop) ok(!!loop, `${where}: loop ${st.loop}`);
      const key = st.key || (loop && loop.key);
      if (st.source !== 'chart' && ['learn', 'play', 'jam', 'call', 'map'].includes(st.type)) ok(!!(key || st.keys), `${where}: key`);
      const fam = st.family || (loop && loop.family) || 'barre';
      const zones = st.zones || [st.zone ?? (loop && loop.zone) ?? 5];
      const prog = st.prog || (loop && loop.prog);
      const toks = [];
      if (st.chords) toks.push(...st.chords.map((c) => (typeof c === 'string' ? c : c.c)));
      if (st.pool) toks.push(...st.pool);
      if (prog) { const p = M.parseProg(prog); ok(!p.errors.length, `${where}: ${p.errors}`); toks.push(...p.chords.map((c) => c.src)); }
      for (const k of st.keys || (key ? [key] : [])) {
        for (const z of zones) {
          const line = [];
          const tonic = M.tonicOf(toks.map((t) => M.parseChord(t)));
          for (const t of toks) {
            const c = M.parseChord(t);
            ok(c && !c.error, `${where}: chord ${t}`);
            const v = M.placeChord(k, c, { family: fam, zone: z, anchor: st.anchor ?? null, tonic });
            ok(!!v, `${where}: no ${fam} voicing for ${t} in ${k}`);
            if (v) {
              line.push(`${v.name} ${fr(v)}`);
              if (st.anchor == null && fam !== 'barre' && fam !== 'open') ok(Math.abs(v.center - z) <= 6, `${where}: ${v.name} at ${v.center.toFixed(1)} is far from zone ${z}`);
            }
          }
          if (report && line.length) console.log(`  ${st.type} ${k} z${z}: ${[...new Set(line)].join(' | ')}`);
        }
      }
      if (st.positionsOf) {
        const list = M.gripPositions(key, M.parseChord(st.positionsOf), fam);
        ok(list.length >= 3, `${where}: positions ${list.length}`);
        if (report) console.log(`  positions: ${list.map(fr).join(' | ')}`);
      }
      if (st.type === 'riff') ok(!!RIFFS[st.riff], `${where}: riff ${st.riff}`);
      if (st.type === 'map' || st.type === 'jam') {
        const scale = st.scale || (loop && loop.scale);
        ok(!!M.SCALES[scale], `${where}: scale ${scale}`);
        if (key && scale) {
          const pos = st.diagonal ? M.positionFor({ key, scale, boxes: st.diagonal }) : M.positionFor({ key: (loop && loop.scaleKey) || key, scale, box: st.box, boxes: st.boxes, window: st.window, neck: st.neck, minFret: st.minFret || 0 });
          ok(pos.notes.length >= 6, `${where}: position notes ${pos.notes.length}`);
          ok(pos.lo >= 0 && pos.hi <= 22, `${where}: frets ${pos.lo}-${pos.hi}`);
          if (report) console.log(`  ${st.type} ${scale} frets ${pos.lo}-${pos.hi} (${pos.notes.length} notes)`);
        }
      }
      if (st.type === 'find') ok(st.mode === 'note' ? st.notes && st.strings : st.chords && st.tones, `${where}: find config`);
      if (st.type === 'write') ok(['chart', 'phrase', 'note'].includes(st.what), `${where}: write what`);
      if (st.type === 'call') ok(st.mode === 'chords' && st.every > 0, `${where}: call config`);
    }
  });
}
ok(SESSIONS.length === codes.size, 'flat list');
console.log('sessions:', SESSIONS.length);
console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log(failures.slice(0, 40).join('\n')); process.exit(1); }
