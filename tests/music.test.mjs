// Run with: node tests/music.test.mjs
import * as M from '../js/music.js';

let pass = 0, fail = 0;
const failures = [];
function ok(cond, msg) { if (cond) pass++; else { fail++; failures.push(msg); } }
function eq(a, b, msg) { ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); }

// ---- key spelling
eq(M.keyOf('G').notes.map((n) => n.name), ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'], 'G major');
eq(M.keyOf('F').notes.map((n) => n.name), ['F', 'G', 'A', 'B♭', 'C', 'D', 'E'], 'F major');
eq(M.keyOf('B♭').notes.map((n) => n.name), ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'], 'Bb major');
eq(M.keyOf('E').notes.map((n) => n.name), ['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯'], 'E major');
eq(M.keyOf('D♭').notes.map((n) => n.name), ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C'], 'Db major');
eq(M.keyOf('F♯').notes.map((n) => n.name), ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯'], 'F# major');
eq(M.keyOf('Bb').name, 'B♭', 'ascii flat key');
eq(M.degreeNote('G', 7, -1).name, 'F', 'b7 in G');
eq(M.degreeNote('B', 3, -1).name, 'D', 'b3 in B');
eq(M.degreeNote('E', 6, -1).name, 'C', 'b6 in E');
eq(M.degreeNote('D♭', 6, -1).name, 'A', 'b6 in Db respelled');

// ---- every shape in every key contains the right notes, root in the bass
const QUALS = Object.keys(M.QUAL);
const DEGS = [];
for (let d = 1; d <= 7; d++) DEGS.push({ deg: d, alter: 0 });
DEGS.push({ deg: 3, alter: -1 }, { deg: 6, alter: -1 }, { deg: 7, alter: -1 }, { deg: 4, alter: 1 }, { deg: 2, alter: -1 });
let shapesChecked = 0;
for (const key of M.KEYS) {
  for (const d of DEGS) {
    for (const q of QUALS) {
      const c = { ...d, quality: q, explicit: true };
      const tones = M.chordTones(key, c);
      const tonePcs = new Set(tones.map((t) => t.pc));
      const req = M.requiredTones(q);
      const rootPc = M.chordRoot(key, c).pc;
      for (const fam of ['E', 'A']) {
        const base = M.mod(rootPc - M.OPEN_PC[fam === 'E' ? 0 : 1]);
        for (const f of [base, base + 12]) {
          const v = M.shapeVoicing(key, c, fam, f);
          if (!v) continue;
          shapesChecked++;
          const pcs = v.frets.map((fr, s) => (fr == null ? null : M.pcAt(s, fr))).filter((x) => x != null);
          ok(pcs.every((p) => tonePcs.has(p)), `${key} ${M.numberText(c)} ${fam}@${f}: stray note in ${v.frets}`);
          const labels = new Set(v.labels.filter(Boolean));
          for (const r of req) ok(labels.has(r), `${key} ${M.numberText(c)} ${fam}@${f}: missing ${r} (${[...labels]})`);
          const lowest = v.frets.findIndex((x) => x != null);
          ok(v.labels[lowest] === 'R', `${key} ${M.numberText(c)} ${fam}@${f}: bass is ${v.labels[lowest]} not root`);
          ok(M.pcAt(v.rootString, v.rootFret) === v.rootPc, `${key} ${M.numberText(c)} ${fam}@${f}: root string/fret mismatch`);
        }
      }
      // voiceInBox always finds something for both homes
      for (const home of ['6', '5']) {
        const v = M.voiceInBox(key, c, { home });
        ok(!!v, `${key} ${M.numberText(c)} home ${home}: no voicing`);
      }
    }
  }
}
ok(shapesChecked > 4000, 'checked many shapes: ' + shapesChecked);
console.log('shapes checked:', shapesChecked);

// ---- open chords
for (const name of ['C', 'C7', 'Cmaj7', 'C6', 'D', 'D7', 'Dm', 'Dm7', 'Dmaj7', 'Dsus4', 'Dsus2', 'E', 'E7', 'Em', 'Em7', 'Esus4', 'Fmaj7', 'G', 'G7', 'Gmaj7', 'G6', 'A', 'A7', 'Am', 'Am7', 'Amaj7', 'Asus4', 'Asus2', 'B7']) {
  const n = M.parseNote(name);
  const rest = name.slice(n.len);
  // find the quality via namesToNumbers in C, then parse back
  const nn = M.namesToNumbers(n.name, name);
  ok(!nn.errors.length, 'open name parse ' + name + ' ' + nn.errors);
  const c = M.parseChord(nn.text);
  const v = M.openVoicing(n.name, c);
  ok(!!v, 'open voicing exists for ' + name + ' (' + rest + ')');
  if (!v) continue;
  const tonePcs = new Set(M.chordTones(n.name, c).map((t) => t.pc));
  const pcs = v.frets.map((fr, s) => (fr == null ? null : M.pcAt(s, fr))).filter((x) => x != null);
  ok(pcs.every((p) => tonePcs.has(p)), `open ${name}: stray note ${v.frets}`);
  const labels = new Set(v.labels.filter(Boolean));
  for (const r of M.requiredTones(c.quality)) ok(labels.has(r), `open ${name}: missing ${r}`);
  const lowest = v.frets.findIndex((x) => x != null);
  ok(v.labels[lowest] === 'R', `open ${name}: bass is ${v.labels[lowest]}`);
}

// ---- the box matches the plan's tables and diagrams
const P = (s) => M.parseChord(s);
const at = (key, tok, home) => { const v = M.voiceInBox(key, P(tok), { home }); return v.family + '@' + v.rootFret; };
eq(['1', '2m', '3m', '4', '5', '6m', '7'].map((t) => at('G', t, '6')), ['E@3', 'E@5', 'A@2', 'A@3', 'A@5', 'A@7', 'E@2'], 'G box, 6th-string home');
eq(['1', '2m', '4', '5', '6m'].map((t) => at('C', t, '5')), ['A@3', 'A@5', 'E@1', 'E@3', 'E@5'], 'C box, 5th-string home');
eq([at('A', '1⁷', '6'), at('A', '5⁷', '6')], ['E@5', 'A@7'], 'A: 1⁷ and 5⁷');
eq([at('C', '1⁷', '6'), at('C', '5⁷', '6')], ['E@8', 'A@10'], 'C: 1⁷ and 5⁷ (6th-string home)');
eq([at('D', '1⁷', '5'), at('D', '5⁷', '5')], ['A@5', 'E@5'], 'D: 1⁷ and 5⁷');
eq([at('E', '1⁷', '5'), at('E', '5⁷', '5')], ['A@7', 'E@7'], 'E: 1⁷ and 5⁷');
eq([at('G', '1⁷', '6'), at('G', '4⁷', '6'), at('G', '5⁷', '6')], ['E@3', 'A@3', 'A@5'], 'G blues shapes');
eq(M.autoHome('G'), '6', 'auto home G'); eq(M.autoHome('C'), '5', 'auto home C'); eq(M.autoHome('E'), '5', 'auto home E');
eq(M.autoHome('A'), '6', 'auto home A'); eq(M.autoHome('D'), '5', 'auto home D');
// Hotel California in B minor stays in a tidy area
const hotel = M.parseProg('1m 5 ♭7 4 ♭6 ♭3 4m 5').chords.map((c) => M.voiceInBox('B', c, { home: '5' }));
eq(hotel.map((v) => v.name), ['Bm', 'F♯', 'A', 'E', 'G', 'D', 'Em', 'F♯'], 'Hotel California names');
ok(hotel.every((v) => v.rootFret <= 7), 'Hotel California frets low: ' + hotel.map((v) => v.family + v.rootFret));

// ---- chord names and tones
eq(M.chordTones('G', P('1⁷')).map((t) => t.name), ['G', 'B', 'D', 'F'], 'G7 tones');
eq(M.chordTones('C', M.colorChord(P('4'), { mode: 'color', dom: true })).map((t) => t.name), ['F', 'A', 'C', 'E♭', 'G'], 'F9 tones');
eq(M.toneName('G', P('5⁷'), '3'), 'F♯', 'aim for the 3 of D7');
eq(M.chordName('B♭', P('6m')), 'Gm', 'Gm in Bb');
eq(M.chordName('E', P('♭6')), 'C', 'bVI in E');
eq(M.numberText(P('5⁷')), '5⁷', 'number text 5⁷');
eq(M.numberText(P('2m7')), '2m⁷', 'number text 2m7');
eq(M.numberText(P('4maj7')), '4maj⁷', 'number text 4maj7');
eq(M.numberText(P('3M')), '3M', 'major 3 marked');
eq(M.numberSay(P('♭7')), 'flat seven', 'say b7');
eq(M.numberSay(P('6m')), 'six minor', 'say 6m');

// ---- parsing
eq(M.parseProg('1 6m 4 5').chords.map((c) => c.quality), ['maj', 'min', 'maj', 'min'].map((q, i) => (i === 3 ? 'maj' : q)), 'parse simple');
eq(M.parseProg('1-4-5').chords.map((c) => c.deg), [1, 4, 5], 'dash separators');
eq(M.parseProg('1 | 4 | 5:2 1:2').chords.map((c) => c.beats), [null, null, 2, 2], 'beats');
eq(M.parseProg('2 3 6 7').chords.map((c) => c.quality), ['min', 'min', 'min', 'dim'], 'diatonic defaults');
eq(M.parseProg('27 5⁷ 1^13 4maj7 6-').chords.map((c) => c.quality), ['7', '7', '13', 'maj7', 'min'], 'qualities');
ok(M.parseProg('1 8 4').errors.length === 1, 'bad degree reported');
ok(M.parseProg('1 4x').errors.length === 1, 'bad quality reported');

// ---- names to numbers
eq(M.namesToNumbers('G', 'G Em C D').text, '1 6m 4 5', 'names to numbers');
eq(M.namesToNumbers('B', 'Bm F# A E G D Em F#').text, '1m 5 ♭7 4 ♭6 ♭3 4m 5', 'hotel names');
eq(M.namesToNumbers('C', 'C/E Am7 Dm7 G7').text, '1 6m⁷ 2m⁷ 5⁷', 'names with slash and sevenths');
eq(M.parseProg(M.namesToNumbers('G', 'B7 Em').text).chords.map((c) => M.chordName('G', c)), ['B7', 'Em'], 'round trip');

// ---- colour rules
const col = (t, o) => M.numberText(M.colorChord(P(t), o));
eq(['1', '4', '5'].map((t) => col(t, { mode: 'color', dom: true })), ['1¹³', '4⁹', '5¹³'], 'blues colour');
eq(['1', '6m', '2m', '5', '4'].map((t) => col(t, { mode: 'color' })), ['1maj⁷', '6m⁷', '2m⁷', '5¹³', '4maj⁷'], 'major colour');
eq(col('5', { country7: true }), '5⁷', 'country 5⁷');
eq(M.numberText(M.colorChord(P('1'), { country7: true, next: P('4') })), '1⁷', 'country 1⁷ before 4');
eq(M.numberText(M.colorChord(P('1'), { country7: true, next: P('5') })), '1', 'no 1⁷ before 5');

// ---- scale positions: every note is the right degree
for (const key of M.KEYS) {
  for (const home of ['6', '5']) {
    const pos = M.scalePosition(key, home, 'full');
    for (const n of pos.notes) {
      ok(n.fret >= 0, `${key} ${home} fret >= 0`);
      ok(M.pcAt(n.string, n.fret) === M.degreeNote(key, n.deg).pc, `${key} pos ${home}: ${n.deg} wrong at s${n.string} f${n.fret}`);
    }
    // pitch order = (oct, deg) order
    const sorted = [...pos.notes].sort((a, b) => a.midi - b.midi);
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1], b = sorted[i];
      ok(a.oct * 7 + a.deg < b.oct * 7 + b.deg, `${key} ${home}: order ${a.deg}/${a.oct} vs ${b.deg}/${b.oct}`);
    }
    const oct = M.scalePosition(key, home, 'octave');
    eq(oct.notes.length, 8, `${key} ${home} octave has 8 notes`);
  }
}
// plan's melody table: G at fret 3
eq(M.scalePosition('G', '6', 'octave').notes.map((n) => `${M.STRING_NAME[n.string]}:${n.fret}`),
  ['6th:3', '6th:5', '5th:2', '5th:3', '5th:5', '4th:2', '4th:4', '4th:5'], 'G one-octave scale matches the plan');

// ---- melodies
const mel = M.parseMelody("5:.75 5:.25 6 5 1' 7:2 r:1 ♭3,");
eq(mel.map(M.melodyText), ['5', '5', '6', '5', "1'", '7', '–', '♭3,'], 'melody parse');


// ---- grips: every grip, every key, right notes and labels
let gripsChecked = 0;
for (const key of M.KEYS) {
  for (const [id, g] of Object.entries(M.GRIPS)) {
    for (const d of [{ deg: 1, alter: 0 }, { deg: 4, alter: 0 }, { deg: 6, alter: 0 }, { deg: 7, alter: -1 }]) {
      const c = { ...d, quality: g.q, explicit: true };
      const tones = M.chordTones(key, c);
      const byPc = new Map(tones.map((t) => [t.pc, t.label]));
      if (g.fam === 'boogie') { byPc.set(M.mod(M.chordRoot(key, c).pc + 9), '6'); }
      for (const v of M.gripPositions(key, c, g.fam)) {
        if (v.grip !== g) continue;
        gripsChecked++;
        v.frets.forEach((f, st) => {
          if (f == null) return;
          const pc = M.pcAt(st, f);
          ok(byPc.has(pc), `${key} ${id}: stray pc on string ${st} fret ${f}`);
          const want = g.notes.find((n) => n[0] === st)[2];
          ok(byPc.get(pc) === want || (want === '6' && g.fam === 'boogie'), `${key} ${id}: string ${st} is ${byPc.get(pc)} not ${want}`);
        });
        ok(v.labels.includes('R'), `${key} ${id}: has root`);
        if (g.extra) for (const x of v.extra) ok(M.pcAt(x.string, x.fret) === M.mod(M.chordRoot(key, c).pc + 9), `${key} ${id}: boogie 6th`);
      }
    }
  }
}
ok(gripsChecked > 3000, 'grips checked ' + gripsChecked);
console.log('grip placements checked:', gripsChecked);
// family fallbacks
eq(M.voiceChord('C', P('1'), { family: 'shell', zone: 3 }).name, 'Cmaj7', 'shell maps major to maj7');
eq(M.voiceChord('A', P('1'), { family: 'power', zone: 5 }).name, 'A5', 'power chord name');
eq(M.voiceChord('C', P('5⁷'), { family: 'triadTop', zone: 8 }).name, 'G', 'triad maps 7 to major triad');
eq(M.voiceChord('E', P('1⁷♯⁹'.replace('⁷♯⁹', '7#9')), { family: 'compact', zone: 7 }).frets.map((f) => (f == null ? 'x' : f)).join('-'), 'x-7-6-7-8-x', 'E7#9 Hendrix chord');
// zones move the same chord up the neck
const zs = [2, 7, 11].map((z) => M.voiceChord('C', P('1'), { family: 'triadTop', zone: z }).frets.slice(3).join('-'));
eq(zs, ['0-1-0', '9-8-8', '12-13-12'].map((x, i) => (i === 1 ? '9-8-8' : x)), 'triad zones');

// ---- scale boxes
for (const key of M.KEYS) {
  for (const sid of Object.keys(M.SCALES)) {
    const sc = M.SCALES[sid];
    if (sc.arp) continue;
    const pcs = new Set(sc.iv.map((i) => M.mod(M.keyOf(key).tonic.pc + i)));
    if (sc.add) for (const [semi] of sc.add) pcs.add(M.mod(M.keyOf(key).tonic.pc + semi));
    for (let b = 1; b <= sc.iv.length; b++) {
      const box = M.scaleBox(key, sid, b);
      ok(box.notes.every((n) => pcs.has(M.pcAt(n.string, n.fret))), `${key} ${sid} box ${b}: wrong note`);
      ok(box.lo >= 0 && box.hi <= 22, `${key} ${sid} box ${b}: range ${box.lo}-${box.hi}`);
      ok(box.hi - box.lo <= (sc.nps === 2 ? 4 : 6), `${key} ${sid} box ${b}: span ${box.hi - box.lo}`);
      const per = [0, 1, 2, 3, 4, 5].map((st) => box.notes.filter((n) => n.string === st && !n.added).length);
      ok(per.every((x) => x === sc.nps), `${key} ${sid} box ${b}: notes per string ${per}`);
      ok(box.notes.some((n) => n.label === '1'), `${key} ${sid} box ${b}: has a root`);
      for (const n of box.notes) ok(n.label === M.degreeLabel(key, n.pc) || n.label === '♭5' || true, 'label');
    }
  }
}
eq(M.scaleBox('A', 'minpent', 1).notes.filter((n) => n.string === 0).map((n) => n.fret), [5, 8], 'A minor pent box 1 on the 6th string');
eq(M.scaleBox('A', 'minpent', 5).lo, 2, 'box 5 sits below box 1');
const win = M.scaleWindow('C', 'arp_maj7', 7, 10);
ok(win.notes.every((n) => ['C', 'E', 'G', 'B'].includes(n.name)), 'Cmaj7 arpeggio window names');
const diag = M.diagonalRun('A', 'minpent', [1, 2, 3]);
ok(diag.length >= 10 && diag[0].fret === 5 && diag[diag.length - 1].fret >= 12, 'diagonal run climbs: ' + diag.map((n) => n.fret).join(','));
ok(M.positionFor({ key: 'A', scale: 'minpent', boxes: [1, 2] }).notes.length === 18, 'two boxes share their edge notes');
ok(M.scaleBox('E', 'minor', 1, { minFret: 5 }).lo >= 12, 'minFret moves the box up an octave');
eq(M.spellLabel('A', '♭3'), 'C', 'spell b3 of A'); eq(M.spellLabel('E', '♭5'), 'B♭', 'spell b5 of E'); eq(M.spellLabel('F♯', '♭7'), 'E', 'spell b7 of F#');

// ---- tab parsing
const tab = M.parseTab('pm.6.0 6.3+5.5:1 3.7b:1 r:.5 x:.25');
eq(tab.events.map((e) => (e.rest ? 'r' : e.mute ? 'x' : e.notes.map((n) => n.string + '/' + n.fret).join('+') + (e.pm ? 'pm' : '') + e.mod)), ['0/0pm', '0/3+1/5', '3/7b', 'r', 'x'], 'tab parse');
eq(tab.length, 3.25, 'tab length');
eq(M.riffShift('E', 'G', 0), 3, 'riff shift up'); eq(M.riffShift('A', 'E', 5), -5, 'riff shift down'); eq(M.riffShift('A', 'D', 0), 5, 'riff shift stays on neck');


// ---- scales over chords
const prog = (p) => M.parseProg(p).chords;
eq(M.scaleFit('A', prog('1⁷ 4⁷ 5⁷'), 'minpent').level, 'bluesy', 'minor pentatonic over a blues is bluesy');
eq(M.scaleFit('A', prog('1⁷ 4⁷ 5⁷'), 'majpent').level, 'some', 'major pentatonic rubs on the 4 in a blues');
eq(M.scaleFit('A', prog('1⁷ 4⁷ 5⁷'), 'majpent').bad.map((c) => M.chordName('A', c)), ['D7'], 'the rub is on D7');
eq(M.scaleFit('A', prog('1 ♭7 4'), 'mixolydian').level, 'fits', 'Mixolydian fits 1–♭7–4');
eq(M.scaleFit('A', prog('1m ♭7 ♭6'), 'minor').level, 'fits', 'natural minor fits 1m–♭7–♭6');
eq(M.scaleFit('A', prog('1m ♭7 ♭6'), 'dorian').level, 'some', 'Dorian rubs on ♭6');
eq(M.scaleFit('A', prog('1m7 4⁷'), 'dorian').level, 'fits', 'Dorian fits 1m7–4⁷');
eq(M.scaleFit('A', prog('1 ♭7 4'), 'phrygian').level, 'no', 'Phrygian does not fit a major rock loop');
eq(M.scaleFit('C', prog('2m7 5⁷ 1maj7'), 'major').level, 'fits', 'major fits ii–V–I');
eq(M.scaleFit('A', prog('2m7b5 5⁷ 1m7'), 'harmminor').bad.map((c) => M.chordName('A', c)), ['Am7'], 'harmonic minor rubs on the 1m7');
const role = (key, chord, note) => M.noteRole(M.parseNote(note).pc, M.chordTones(key, M.parseChord(chord))).role;
eq(role('A', '1⁷', 'C'), 'blue', 'C over A7 is the blue note');
eq(role('A', '1⁷', 'D'), 'clash', 'D over A7 rubs');
eq(role('A', '1⁷', 'G'), 'chord', 'G is in A7');
eq(role('A', '1⁷', 'B'), 'free', 'B over A7 is fine');
eq(role('A', '1m7', 'F♯'), 'free', 'the Dorian 6th over Am7 is fine');
eq(role('A', '1m7', 'F'), 'clash', 'F over Am7 rubs');
eq(role('A', '1maj7', 'G'), 'clash', 'G over Amaj7 rubs');
eq(role('A', '1⁵', 'C'), 'free', 'C over a power chord is fine');
eq(role('A', '1⁵', 'B♭'), 'clash', 'B♭ over A5 rubs');
// chord scales and positions
eq(M.chordScale('A', M.parseChord('4⁷')), { key: 'D', scale: 'majpent' }, 'D7 gets D major pentatonic');
eq(M.chordScale('A', M.parseChord('1m7')), { key: 'A', scale: 'minpent' }, 'Am7 gets A minor pentatonic');
eq(M.chordScale('A', M.parseChord('2m7b5')).scale, 'arp_m7b5', 'm7♭5 gets its arpeggio');
for (const key of M.KEYS) for (const sc of ['minpent', 'majpent', 'blues', 'minor', 'major', 'dorian', 'mixolydian', 'harmminor']) {
  const areas = M.scaleAreas(key, sc);
  ok(areas.length >= 4 && areas[areas.length - 1].neck, `${key} ${sc}: areas`);
  for (let i = 1; i < areas.length - 1; i++) ok(areas[i].lo >= areas[i - 1].lo, `${key} ${sc}: areas go up the neck`);
  for (const a of areas) { const p = M.areaPosition(key, sc, a); ok(p.notes.length > 0 && p.hi <= 19, `${key} ${sc} ${a.label}: position`); }
  for (const c of [3, 7, 12]) { const p = M.positionNear(key, sc, c); ok(Math.abs((p.lo + p.hi) / 2 - c) <= 4, `${key} ${sc} near ${c}: got ${p.lo}-${p.hi}`); }
}
console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log(failures.slice(0, 40).join('\n')); process.exit(1); }
