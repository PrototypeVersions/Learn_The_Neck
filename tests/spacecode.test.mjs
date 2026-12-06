// Run with: node tests/spacecode.test.mjs
// Space codes: reading them forgivingly, writing them, and every built-in song surviving the round trip.
import * as M from '../js/music.js';
import { SONGS } from '../js/songs.js';
import { parseSpaceCode, spaceCode, SPACE_CODE_HELP } from '../js/spacecode.js';
let pass = 0, fail = 0; const failures = [];
const ok = (c, m) => { if (c) pass++; else { fail++; failures.push(m); } };
const nums = (prog) => M.parseProg(prog).chords.map((c) => `${M.numberText(c)}${c.beats ? ':' + c.beats : ''}`).join(' ');

// The example in the instructions, written the way Claude would.
const dylan = `\`\`\`
LTN space v1
Title: The Times They Are a-Changin’
Artist: Bob Dylan
Key: G
Tempo: 88
Time: 3/4
Feel: waltz
Shapes: open
Scale: majpent
Note: Strum open chords, bass note on one.
Verse: 1 6m 4 1 | 1 2m 4 5 | 1 6m 4 1 | 1 2m 5 5 | 1 4 5 1
\`\`\``;
let r = parseSpaceCode(dylan);
ok(r.chart, `the example reads: ${r.error}`);
ok(r.chart && r.chart.title === 'The Times They Are a-Changin’' && r.chart.artist === 'Bob Dylan', 'title and artist');
ok(r.chart && r.chart.key === 'G' && !r.chart.minor && r.chart.bpm === 88 && r.chart.meter === 3 && r.chart.groove === 'waltz', 'key, tempo, 3/4, waltz');
ok(r.chart && r.chart.family === 'open' && r.chart.scale === 'majpent' && /bass note/.test(r.chart.note), 'shapes, scale, note');
ok(r.chart && r.chart.sections.length === 1 && nums(r.chart.sections[0].prog) === '1 6m 4 1 1 2m 4 5 1 6m 4 1 1 2m 5 5 1 4 5 1', 'verse numbers');
ok(r.warnings && r.warnings.length === 0, `no warnings: ${r.warnings}`);

// Chord names instead of numbers, a minor key, two sections, sloppy labels.
r = parseSpaceCode(`Title: Test
key: E minor
TEMPO: 120
feel: Rock
Verse: Em C G D | Em C G:2 D:2
chorus: Am Em B7 Em`);
ok(r.chart && r.chart.minor && r.chart.key === 'E', 'minor key');
ok(r.chart && nums(r.chart.sections[0].prog) === '1m ♭6 ♭3 ♭7 1m ♭6 ♭3:2 ♭7:2', `names to numbers in a minor key: ${r.chart && nums(r.chart.sections[0].prog)}`);
ok(r.chart && nums(r.chart.sections[1].prog) === '4m 1m 5⁷ 1m', 'chorus');
ok(r.chart && r.chart.sections[1].name === 'chorus', 'section names keep their spelling');

// Keys written every which way.
for (const [k, name, minor] of [['F#m', 'F♯', true], ['Bb', 'B♭', false], ['B♭ minor', 'B♭', true], ['C major', 'C', false], ['A (capo 2)', 'A', false], ['E blues', 'E', false], ['Dm', 'D', true], ['g', 'G', false]]) {
  const x = parseSpaceCode(`Key: ${k}\nVerse: 1 4 5`);
  ok(x.chart && x.chart.key === name && x.chart.minor === minor, `key “${k}” → ${name}${minor ? ' minor' : ''} (got ${x.chart && x.chart.key}${x.chart && x.chart.minor ? 'm' : ''}${x.error || ''})`);
}
// Waltz time from the feel alone, and 6/8.
r = parseSpaceCode('Key: D\nFeel: waltz\nVerse: 1 4 5 1');
ok(r.chart && r.chart.meter === 3, 'waltz means 3/4');
r = parseSpaceCode('Key: D\nTime: 6/8\nFeel: ballad\nVerse: 1 4 5 1');
ok(r.chart && r.chart.meter === 3 && r.chart.groove === 'waltz' && r.warnings.length === 1, '6/8 plays as a waltz, with a note');
// Feels, shapes and scales by name.
r = parseSpaceCode('Key: A\nFeel: Country two-beat\nShapes: Shells (root, 3rd, 7th)\nScale: A minor pentatonic\nVerse: 1 4');
ok(r.chart && r.chart.groove === 'two' && r.chart.family === 'shell' && r.chart.scale === 'minpent', 'names for feel, shapes and scale');
r = parseSpaceCode('Key: A\nFeel: polka\nShapes: banjo\nScale: klezmer\nVerse: 1 4');
ok(r.chart && r.chart.groove === 'rock' && r.chart.family === 'triadTop' && !r.chart.scale && r.warnings.length === 3, 'unknown feel, shapes and scale fall back with notes');
// Bad chords are left out with a note; a line carries on the section above.
r = parseSpaceCode('Key: C\nVerse: 1 4 Xyz 5 (x2) N.C.\n6m 4 5 1');
ok(r.chart && nums(r.chart.sections[0].prog) === '1 4 5 6m 4 5 1' && r.warnings.length === 3, `skips with notes: ${r.chart && nums(r.chart.sections[0].prog)} ${r.warnings}`);
// Errors.
ok(parseSpaceCode('').error, 'empty');
ok(parseSpaceCode('Title: x\nVerse: 1 4 5').error, 'no key');
ok(parseSpaceCode('Key: H\nVerse: 1 4 5').error, 'unknown key');
ok(parseSpaceCode('Key: C\nVerse: hello').error, 'no chords');
// JSON with curly quotes.
r = parseSpaceCode('{“title”: “J”, “key”: “A”, “minor”: true, “bpm”: 100, “sections”: [{“name”: “Verse”, “prog”: “1m 4m 5”}]}');
ok(r.chart && r.chart.minor && r.chart.bpm === 100 && nums(r.chart.sections[0].prog) === '1m 4m 5', `JSON: ${r.error}`);

// Every built-in song survives being written as a code and read back.
for (const s of SONGS) {
  const chart = { title: s.title, artist: s.artist, key: s.key, minor: !!s.minor, bpm: s.bpm, groove: s.groove, family: s.family || 'triadTop', scale: s.scale, sections: s.parts.map((p) => ({ name: p.name, prog: p.prog })) };
  const code = spaceCode(chart);
  const back = parseSpaceCode(code);
  const where = `${s.id}`;
  ok(back.chart, `${where} reads back: ${back.error}`);
  if (!back.chart) continue;
  ok(back.chart.title === s.title && back.chart.artist === s.artist, `${where}: title and artist`);
  ok(back.chart.key === s.key && back.chart.minor === !!s.minor && back.chart.bpm === s.bpm, `${where}: key and tempo`);
  ok(back.chart.groove === s.groove && back.chart.family === (s.family || 'triadTop') && back.chart.scale === s.scale, `${where}: feel, shapes, scale`);
  ok(back.chart.sections.length === s.parts.length && back.chart.sections.every((x, i) => nums(x.prog) === nums(s.parts[i].prog)), `${where}: chords`);
  ok(back.warnings.length === 0, `${where}: no warnings ${back.warnings}`);
}
// The instructions only name feels, shapes and scales the app knows.
const listIn = (label) => (new RegExp(`^${label}: <([^>]*)>`, 'm').exec(SPACE_CODE_HELP) || [])[1] || '';
for (const w of listIn('Feel').replace(/ or /, ', ').split(/,\s*/)) ok(parseSpaceCode(`Key: C\nFeel: ${w}\nVerse: 1`).warnings.length === 0, `help feel ${w}`);
for (const w of listIn('Shapes').replace(/ or /, ', ').split(/,\s*/)) ok(parseSpaceCode(`Key: C\nShapes: ${w}\nVerse: 1`).warnings.length === 0, `help shapes ${w}`);
for (const w of listIn('Scale').split(':')[0].replace(/ or /, ', ').split(/,\s*/)) ok(parseSpaceCode(`Key: C\nScale: ${w}\nVerse: 1`).warnings.length === 0, `help scale ${w}`);

console.log(`${pass} passed, ${fail} failed`);
if (failures.length) { console.log(failures.slice(0, 30).join('\n')); process.exit(1); }
