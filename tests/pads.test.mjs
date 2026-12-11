// Run with: node tests/pads.test.mjs
// The chords offered under a loop: grouped, each listed once, all readable, and the "good next" outlines.
import * as M from '../js/music.js';
import { SONGS } from '../js/songs.js';
let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); } };
const groups = (key, minor, prog, o) => M.chordGroups(key, minor, M.parseProg(prog).chords, o);
const list = (g, id) => (g.find((x) => x.id === id) || { chords: [] }).chords.map((c) => M.numberText(c)).join(' ');

// The number for every root and quality reads back as the same chord.
for (let iv = 0; iv < 12; iv++) for (const q of ['maj', 'min', '7', 'm7', 'maj7']) {
  const t = M.numberToken(iv, q), c = M.parseChord(t);
  const tones = c && !c.error ? M.chordTones('C', c) : null;
  ok(tones && tones[0].pc === iv && c.quality === q, `numberToken(${iv}, ${q}) = ${t}`);
}
// Groups for every key: readable chords, none listed twice, the key's chords always first.
for (const key of M.KEYS) for (const minor of [false, true]) for (const prog of ['1', '1 4 5', '1 ♭7 4', '1m ♭6 ♭3 ♭7', '1⁷ 4⁷ 5⁷', '2m7 5⁷ 1maj7', '1 3M 6m 4']) {
  const g = groups(key, minor, prog);
  const all = g.flatMap((x) => x.chords.map((c) => M.numberText(c)));
  ok(new Set(all).size === all.length, `${key}${minor ? 'm' : ''} ${prog}: no chord twice`);
  ok(g[0].id === 'key' && g[0].chords.length === (minor ? 7 : 6), `${key} ${prog}: key chords first`);
  ok(g.every((x) => x.chords.every((c) => !c.error && M.chordTones(key, c).length >= 3)), `${key} ${prog}: all readable`);
  const loopToks = M.parseProg(prog).chords.map((c) => M.numberText(c));
  ok(loopToks.every((t) => all.includes(t)), `${key}${minor ? 'm' : ''} ${prog}: every loop chord is offered`);
}
// What shows up when.
let g = groups('C', false, '1 4');
ok(list(g, 'key') === '1 2m 3m 4 5 6m', 'key chords in a major key');
ok(!g.some((x) => x.id === 'fits') && !g.some((x) => x.id === 'loop'), 'an in-key loop adds nothing extra');
ok(list(g, 'borrowed') === '♭7 ♭3 ♭6 4m 2M', 'borrowed chords');
g = groups('A', false, '1 ♭7 4');
ok(list(g, 'fits').split(' ').includes('5m'), `a ♭7 brings in 5m (mixolydian): ${list(g, 'fits')}`);
g = groups('E', true, '1m 4 ♭7');
ok(list(g, 'fits') === '2m 4', `a major 4 in minor brings in 2m (dorian): ${list(g, 'fits')}`);
g = groups('A', false, '1 4 5', { dom: true });
ok(list(g, 'key').startsWith('1⁷ 2m 3m 4⁷ 5⁷'), `a blues offers 7th chords: ${list(g, 'key')}`);
g = groups('G', false, '1 5 6m 4 3M');
ok(list(g, 'loop') === '3M', 'a chord outside every group is still offered');
// 7ths only when the shapes play them.
const fam = (f, minor = false) => list(M.chordGroups('C', minor, M.parseProg('1 4').chords, { family: f }), 'sevenths');
ok(fam('triadTop') === '' && fam('power') === '' && fam('triadMid') === '', `triads and power chords: no 7ths (${fam('triadTop')})`);
ok(fam('open') === '1maj⁷ 2m⁷ 3m⁷ 4maj⁷ 5⁷ 6m⁷' && fam('barre') === fam('open'), `open and barre shapes: all 7ths (${fam('open')})`);
ok(fam('shell').split(' ').includes('5⁷') && !fam('shell').split(' ').includes('1maj⁷'), `shells: only the 7ths that sound different (${fam('shell')})`);
ok(fam('open', true).split(' ').length === 6, `open shapes in a minor key (${fam('open', true)})`);
ok(list(M.chordGroups('A', false, M.parseProg('1 4 5').chords, { family: 'open', dom: true }), 'sevenths') === '', 'a blues already plays 7ths');
const shuffle = list(M.chordGroups('A', false, M.parseProg('1⁷ 4⁷ 1⁷ 5⁷').chords, { family: 'open' }), 'sevenths');
ok(shuffle === '2m⁷ 3m⁷ 5⁷ 6m⁷', `a shuffle that plays 1⁷ and 4⁷ is not offered 1maj7 or 4maj7 (${shuffle})`);
const nine = list(M.chordGroups('A', false, M.parseProg('1⁹ 4').chords, { family: 'open' }), 'sevenths');
ok(!nine.split(' ').includes('1maj⁷') && nine.split(' ').includes('4maj⁷'), `a 1⁹ (which has the ♭7) rules out 1maj7 only (${nine})`);
const same = M.chordGroups('C', false, M.parseProg('1 2m7 5⁷').chords, { family: 'open' });
ok(list(same, 'sevenths') === '1maj⁷ 2m⁷ 3m⁷ 4maj⁷ 5⁷ 6m⁷' && list(same, 'loop') === '', `the loop's own 2m7 and 5⁷ stay in the 7th group (${list(same, 'sevenths')} / ${list(same, 'loop')})`);
for (const key of M.KEYS) for (const minor of [false, true]) for (const f of Object.keys(M.FAMILIES)) {
  const all = M.chordGroups(key, minor, M.parseProg('1 ♭7 4 5⁷').chords, { family: f }).flatMap((x) => x.chords.map((c) => M.numberText(c)));
  ok(new Set(all).size === all.length, `${key}${minor ? 'm' : ''} ${f}: no chord twice`);
}
// Good next chords.
const nx = (key, minor, t) => [...M.goodNext(key, minor, M.parseChord(t))].join(' ');
ok(nx('C', false, '5⁷') === '1 6m 4', 'after 5');
ok(nx('C', false, '1maj7') === '4 5 6m 2m', 'after 1maj7, as after 1');
ok(nx('A', true, '♭6') === '♭7 ♭3 5', 'after ♭6 in a minor key');
ok(M.goodNext('C', false, null).size === 0, 'nothing before the first bar');
// Every built-in song's chords are offered when its loop is open.
for (const s of SONGS) {
  const chords = s.parts.flatMap((p) => M.parseProg(p.prog).chords);
  const all = M.chordGroups(s.key, !!s.minor, chords).flatMap((x) => x.chords.map((c) => M.numberText(c)));
  ok(chords.every((c) => all.includes(M.numberText({ ...c, beats: null }))), `${s.id}: all its chords offered`);
}
console.log(`${pass} passed, ${fail} failed`);
if (failures.length) { console.log(failures.slice(0, 20).join('\n')); process.exit(1); }
