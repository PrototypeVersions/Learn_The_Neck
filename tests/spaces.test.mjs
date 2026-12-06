// Run with: node tests/spaces.test.mjs
import * as M from '../js/music.js';
import { SPACES, STAGES, SPACE_BY_ID, MYSTERY_LOOPS } from '../js/spaces.js';
import { SONGS, GROOVES, GENRES } from '../js/songs.js';
let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); } };
const SONG = Object.fromEntries(SONGS.map((s) => [s.id, s]));
const report = process.argv.includes('--report');
ok(SPACES.length >= 30, 'at least 30 spaces');
for (const sp of SPACES) {
  const where = `space ${sp.id}`;
  ok(SPACE_BY_ID[sp.id] === sp, `${where}: unique id`);
  ok(!!STAGES[sp.stage], `${where}: stage`);
  ok(sp.title && sp.new && sp.why, `${where}: words`);
  ok(!!GENRES[sp.style], `${where}: style`);
  ok(!!GROOVES[sp.groove], `${where}: groove`);
  ok(!!M.FAMILIES[sp.family], `${where}: family`);
  ok(!!M.SCALES[sp.scale], `${where}: scale`);
  ok(['solo', 'chords', 'trade'].includes(sp.mode), `${where}: mode`);
  const loop = M.parseProg(sp.loop);
  ok(!loop.errors.length && loop.chords.length, `${where}: loop ${loop.errors}`);
  const beats = loop.chords.reduce((a, c) => a + (c.beats || 4), 0);
  ok(beats % 4 === 0, `${where}: loop is ${beats} beats`);
  const pal = sp.palette.map((t) => M.parseChord(t));
  ok(pal.every((c) => c && !c.error), `${where}: palette`);
  // Every loop chord is on the pads, so a loop built from pads can always get back to the original.
  for (const c of loop.chords) ok(pal.some((p) => M.numberText(p) === M.numberText({ ...c, beats: null })), `${where}: ${M.numberText(c)} isn't on the pads`);
  for (const key of [sp.key, 'C', 'F♯', 'B♭']) for (const c of [...loop.chords, ...pal]) ok(!!M.voiceChord(key, c, { family: sp.family, zone: sp.zone }), `${where} in ${key}: no ${sp.family} shape for ${M.numberText(c)}`);
  const fit = M.scaleFit(sp.key, loop.chords, sp.scale);
  if (!sp.follow) ok(fit.level === 'fits' || fit.level === 'bluesy', `${where}: ${sp.scale} is ${fit.level} over the loop (${fit.bad.map((c) => M.chordName(sp.key, c))})`);
  const palFit = M.scaleFit(sp.key, pal, sp.scale);
  if (!sp.follow && !['harmonic-minor', 'metal-harmonic', 'make-loop', 'mystery', 'jazz-blues'].includes(sp.id)) ok(palFit.level === 'fits' || palFit.level === 'bluesy', `${where}: ${sp.scale} rubs on pads ${palFit.bad.map((c) => M.chordName(sp.key, c))}`);
  if (sp.area && sp.area.box) { const areas = M.scaleAreas(sp.key, sp.scale); ok(areas.some((a) => a.box === sp.area.box), `${where}: no box ${sp.area.box}`); }
  for (const id of sp.songs) {
    const s = SONG[id];
    ok(!!s, `${where}: no song ${id}`);
    if (!s) continue;
    ok(s.genre === sp.style || sp.style !== 'metal', `${where}: ${id} style`);
    if (sp.follow || s.follow) continue;
    const chords = s.parts.flatMap((p) => M.parseProg(p.prog).chords);
    const f = M.scaleFit(s.key, chords, sp.scale);
    ok(f.level === 'fits' || f.level === 'bluesy' || id === 'lightmyfire', `${where}: ${sp.scale} is ${f.level} over ${id} (${f.bad.map((c) => M.chordName(s.key, c))})`);
    for (const c of chords) ok(!!M.voiceChord(s.key, c, { family: sp.family, zone: sp.zone }), `${where}: ${id} has no ${sp.family} shape for ${M.numberText(c)}`);
  }
  if (report) console.log(`${sp.stage}. ${sp.title} [${sp.key}${sp.minor ? 'm' : ''}, ${sp.scale}, ${sp.family}] ${sp.loop} — scale ${fit.level}`);
}
for (const m of MYSTERY_LOOPS) { const p = M.parseProg(m.loop); ok(!p.errors.length, 'mystery loop'); ok(['fits', 'bluesy'].includes(M.scaleFit('A', p.chords, m.scale).level), 'mystery loop fits ' + m.loop); }
for (const st of Object.keys(STAGES)) ok(SPACES.some((s) => String(s.stage) === st && s.style !== 'metal'), `stage ${st} has a space without metal`);
console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log(failures.slice(0, 40).join('\n')); process.exit(1); }
