// Learn the Neck: music theory engine.
// Strings are indexed 0..5 from the low E (6th string) to the high E (1st string).

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = [0, 2, 4, 5, 7, 9, 11];
export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const OPEN_PC = [4, 9, 2, 7, 11, 4];
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
export const STRING_NAME = ['6th', '5th', '4th', '3rd', '2nd', '1st'];
export const STRING_WORD = ['six', 'five', 'four', 'three', 'two', 'one'];
export const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const WORD = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export const mod = (n, m = 12) => ((n % m) + m) % m;
const wrap = (x) => mod(x + 6) - 6;
const accStr = (a) => (a > 0 ? '♯'.repeat(a) : a < 0 ? '♭'.repeat(-a) : '');

export function pcAt(string, fret) { return mod(OPEN_PC[string] + fret); }
export function midiAt(string, fret) { return OPEN_MIDI[string] + fret; }

// ---------- notes and keys ----------
export function parseNote(s) {
  const m = /^([A-Ga-g])([#♯b♭]{0,2})/.exec(String(s).trim());
  if (!m) return null;
  const li = LETTERS.indexOf(m[1].toUpperCase());
  let acc = 0;
  for (const c of m[2]) acc += (c === '#' || c === '♯') ? 1 : -1;
  return { li, acc, pc: mod(NAT[li] + acc), name: LETTERS[li] + accStr(acc), len: m[0].length };
}

export function pcName(pc, preferFlat = true) { return (preferFlat ? FLAT_NAMES : SHARP_NAMES)[mod(pc)]; }

const keyCache = new Map();
export function keyOf(name) {
  const k = String(name);
  if (keyCache.has(k)) return keyCache.get(k);
  const t = parseNote(k);
  if (!t) throw new Error('Unknown key ' + name);
  const notes = [];
  for (let d = 0; d < 7; d++) {
    const li = (t.li + d) % 7;
    const pc = mod(t.pc + MAJOR[d]);
    const acc = wrap(pc - NAT[li]);
    notes.push({ li, acc, pc, name: LETTERS[li] + accStr(acc) });
  }
  const flats = notes.some((n) => n.acc < 0) || t.name === 'F';
  const key = { name: t.name, tonic: t, notes, flats };
  keyCache.set(k, key);
  return key;
}

// The spelled note for a scale degree (1..7), optionally altered (-1 flat, +1 sharp).
export function degreeNote(keyName, deg, alter = 0) {
  const key = keyOf(keyName);
  const base = key.notes[deg - 1];
  const pc = mod(base.pc + alter);
  const acc = base.acc + alter;
  if (Math.abs(acc) > 1) return { li: -1, acc: 0, pc, name: pcName(pc, alter < 0 || key.flats) };
  return { li: base.li, acc, pc, name: LETTERS[base.li] + accStr(acc) };
}

// Degree label of a pitch class inside a key, e.g. '1', '♭3', '5'.
export function degreeLabel(keyName, pc) {
  const key = keyOf(keyName);
  const iv = mod(pc - key.tonic.pc);
  return ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'][iv];
}

// ---------- chord qualities ----------
// iv: [semitones above root, degree label]
export const QUAL = {
  maj: { name: '', nn: '', sup: '', say: '', iv: [[0, 'R'], [4, '3'], [7, '5']] },
  min: { name: 'm', nn: 'm', sup: '', say: ' minor', iv: [[0, 'R'], [3, '♭3'], [7, '5']] },
  dim: { name: '°', nn: '°', sup: '', say: ' diminished', iv: [[0, 'R'], [3, '♭3'], [6, '♭5']] },
  '7': { name: '7', nn: '', sup: '7', say: ' seven', iv: [[0, 'R'], [4, '3'], [7, '5'], [10, '♭7']] },
  m7: { name: 'm7', nn: 'm', sup: '7', say: ' minor seven', iv: [[0, 'R'], [3, '♭3'], [7, '5'], [10, '♭7']] },
  maj7: { name: 'maj7', nn: '', sup: 'maj7', say: ' major seven', iv: [[0, 'R'], [4, '3'], [7, '5'], [11, '7']] },
  m7b5: { name: 'm7♭5', nn: '', sup: 'ø', say: ' half diminished', iv: [[0, 'R'], [3, '♭3'], [6, '♭5'], [10, '♭7']] },
  '9': { name: '9', nn: '', sup: '9', say: ' nine', iv: [[0, 'R'], [4, '3'], [7, '5'], [10, '♭7'], [2, '9']] },
  '13': { name: '13', nn: '', sup: '13', say: ' thirteen', iv: [[0, 'R'], [4, '3'], [7, '5'], [10, '♭7'], [2, '9'], [9, '13']] },
  sus4: { name: 'sus4', nn: '', sup: 'sus4', say: ' sus four', iv: [[0, 'R'], [5, '4'], [7, '5']] },
  sus2: { name: 'sus2', nn: '', sup: 'sus2', say: ' sus two', iv: [[0, 'R'], [2, '2'], [7, '5']] },
  '6': { name: '6', nn: '', sup: '6', say: ' six', iv: [[0, 'R'], [4, '3'], [7, '5'], [9, '6']] },
  '5': { name: '5', nn: '', sup: '', say: '', iv: [[0, 'R'], [7, '5']] },
  '7#9': { name: '7♯9', nn: '', sup: '7♯9', say: ' seven sharp nine', iv: [[0, 'R'], [4, '3'], [7, '5'], [10, '♭7'], [3, '♯9']] },
  m9: { name: 'm9', nn: 'm', sup: '9', say: ' minor nine', iv: [[0, 'R'], [3, '♭3'], [7, '5'], [10, '♭7'], [2, '9']] },
};
// Tones a voicing of this quality has to contain.
const REQUIRED = {
  maj: ['R', '3'], min: ['R', '♭3'], dim: ['R', '♭3', '♭5'], '7': ['R', '3', '♭7'], m7: ['R', '♭3', '♭7'],
  maj7: ['R', '3', '7'], m7b5: ['R', '♭3', '♭5', '♭7'], '9': ['R', '3', '♭7', '9'], '13': ['R', '3', '♭7', '13'],
  sus4: ['R', '4', '5'], sus2: ['R', '2', '5'], '6': ['R', '3', '6'],
  '5': ['R', '5'], '7#9': ['R', '3', '♭7', '♯9'], m9: ['R', '♭3', '♭7', '9'],
};
export function requiredTones(q) { return REQUIRED[q]; }

const Q_TOKENS = [
  ['m7b5', 'm7b5'], ['m7♭5', 'm7b5'], ['min7b5', 'm7b5'], ['ø7', 'm7b5'], ['ø', 'm7b5'],
  ['maj7', 'maj7'], ['Maj7', 'maj7'], ['ma7', 'maj7'], ['M7', 'maj7'], ['Δ7', 'maj7'], ['Δ', 'maj7'],
  ['min7', 'm7'], ['mi7', 'm7'], ['m7', 'm7'], ['-7', 'm7'],
  ['dim', 'dim'], ['°', 'dim'], ['o', 'dim'],
  ['sus4', 'sus4'], ['sus2', 'sus2'], ['sus', 'sus4'],
  ['maj', 'maj'], ['M', 'maj'],
  ['min', 'min'], ['mi', 'min'], ['m', 'min'], ['-', 'min'],
  ['7#9', '7#9'], ['7♯9', '7#9'], ['m9', 'm9'], ['-9', 'm9'],
  ['13', '13'], ['9', '9'], ['7', '7'], ['6', '6'], ['5', '5'],
];
const SUPER = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

export function defaultQuality(deg, alter) {
  if (alter) return 'maj';
  if (deg === 2 || deg === 3 || deg === 6) return 'min';
  if (deg === 7) return 'dim';
  return 'maj';
}

// Parse one Nashville-number token: "1", "6m", "5⁷", "♭7", "2m7", "4maj7", "1^13", "5:2" (2 beats).
export function parseChord(token) {
  let s = String(token).trim();
  if (!s) return null;
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPER[c]).replace(/[\^()]/g, '');
  let beats = null;
  const bm = /:(\d+(?:\.\d+)?)$/.exec(s);
  if (bm) { beats = parseFloat(bm[1]); s = s.slice(0, bm.index); }
  const m = /^([♭b#♯]?)([1-7])(.*)$/.exec(s);
  if (!m) return { error: `“${token}” isn’t a number from 1 to 7` };
  const alter = m[1] === '' ? 0 : (m[1] === 'b' || m[1] === '♭') ? -1 : 1;
  const deg = +m[2];
  let rest = m[3];
  let quality = null;
  if (rest) {
    for (const [tok, q] of Q_TOKENS) {
      if (rest === tok) { quality = q; break; }
    }
    if (!quality) return { error: `“${token}”: I don’t know “${rest}” (try m, 7, m7, maj7, 9, 13, sus4)` };
  }
  return {
    deg, alter, quality: quality || defaultQuality(deg, alter), explicit: !!quality,
    beats: beats && beats > 0 ? beats : null, src: String(token).trim(),
  };
}

// A progression string -> list of chords. Separators: spaces, bar lines, commas, dashes between numbers.
export function parseProg(str) {
  const out = [];
  const errors = [];
  const cleaned = String(str || '')
    .replace(/[–—]/g, ' ')
    .replace(/(\d|m|°)\s*-\s*(?=[♭b#♯]?[1-7])/g, '$1 ');
  for (const t of cleaned.split(/[\s|,]+/)) {
    if (!t) continue;
    const c = parseChord(t);
    if (!c) continue;
    if (c.error) errors.push(c.error); else out.push(c);
  }
  return { chords: out, errors };
}

export function chordRoot(keyName, c) { return degreeNote(keyName, c.deg, c.alter); }

export function chordName(keyName, c) {
  return chordRoot(keyName, c).name + QUAL[c.quality].name;
}

// Nashville label parts: main ('6m', '♭7') and superscript ('7', 'maj7', '13').
export function numberParts(c) {
  const q = QUAL[c.quality];
  const majOnMinor = c.quality === 'maj' && defaultQuality(c.deg, c.alter) !== 'maj';
  return { main: accStr(c.alter) + c.deg + (majOnMinor ? 'M' : q.nn), sup: q.sup };
}
const SUP_DIG = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function numberText(c) {
  const p = numberParts(c);
  return p.main + (p.sup ? p.sup.replace(/\d/g, (d) => SUP_DIG[d]) : '');
}
export function numberHTML(c) {
  const p = numberParts(c);
  const main = p.main.replace(/([♭♯])/g, '<span class="acc">$1</span>');
  return main + (p.sup ? `<sup>${p.sup.replace(/([♭♯])/g, '<span class="acc">$1</span>')}</sup>` : '');
}
export function numberSay(c) {
  const pre = c.alter < 0 ? 'flat ' : c.alter > 0 ? 'sharp ' : '';
  return pre + WORD[c.deg] + QUAL[c.quality].say;
}
export function degreeSay(label) {
  const map = { R: 'root', '1': 'one', '♭2': 'flat two', '2': 'two', '♭3': 'flat three', '3': 'three', '4': 'four', '♭5': 'flat five', '5': 'five', '♭6': 'flat six', '6': 'six', '♭7': 'flat seven', '7': 'seven', '9': 'nine', '♯9': 'sharp nine', '13': 'thirteen' };
  return map[label] || label;
}

// Spelled chord tones: [{label:'3', name:'B', pc}]
export function chordTones(keyName, c) {
  const root = chordRoot(keyName, c);
  const steps = { R: 0, '2': 1, '♭3': 2, '3': 2, '4': 3, '♭5': 4, '5': 4, '6': 5, '♭7': 6, '7': 6, '9': 1, '♯9': 1, '13': 5 };
  return QUAL[c.quality].iv.map(([semi, label]) => {
    const pc = mod(root.pc + semi);
    if (root.li < 0) return { label, pc, name: pcName(pc, true) };
    const li = (root.li + steps[label]) % 7;
    const acc = wrap(pc - NAT[li]);
    return { label, pc, name: Math.abs(acc) > 1 ? pcName(pc, acc < 0) : LETTERS[li] + accStr(acc) };
  });
}
export function toneName(keyName, c, label) {
  const t = chordTones(keyName, c).find((x) => x.label === label);
  return t ? t.name : '';
}

// ---------- voicings ----------
// f: fret offsets from the root fret per string (null = muted); g: fingers; b: barre [fromString, toString] at offset 0.
const SHAPES = {
  E: {
    maj: { f: [0, 2, 2, 1, 0, 0], g: [1, 3, 4, 2, 1, 1], b: [0, 5] },
    min: { f: [0, 2, 2, 0, 0, 0], g: [1, 3, 4, 1, 1, 1], b: [0, 5] },
    '7': { f: [0, 2, 0, 1, 0, 0], g: [1, 3, 1, 2, 1, 1], b: [0, 5] },
    m7: { f: [0, 2, 0, 0, 0, 0], g: [1, 3, 1, 1, 1, 1], b: [0, 5] },
    maj7: { f: [0, null, 1, 1, 0, null], g: [2, 0, 3, 4, 1, 0] },
    '9': { f: [0, null, 0, 1, 0, 2], g: [2, 0, 1, 3, 1, 4], b: [2, 4] },
    '13': { f: [0, null, 0, 1, 2, null], g: [1, 0, 2, 3, 4, 0] },
    m7b5: { f: [0, null, 0, 0, -1, null], g: [2, 0, 3, 4, 1, 0] },
    dim: { f: [0, 1, 2, 0, null, null], g: [1, 2, 3, 1, 0, 0] },
    sus4: { f: [0, 2, 2, 2, 0, 0], g: [1, 2, 3, 4, 1, 1], b: [0, 5] },
    '6': { f: [0, null, -1, 1, 0, null], g: [2, 0, 1, 4, 3, 0] },
  },
  A: {
    maj: { f: [null, 0, 2, 2, 2, 0], g: [0, 1, 3, 3, 3, 1], b: [1, 5] },
    min: { f: [null, 0, 2, 2, 1, 0], g: [0, 1, 3, 4, 2, 1], b: [1, 5] },
    '7': { f: [null, 0, 2, 0, 2, 0], g: [0, 1, 3, 1, 4, 1], b: [1, 5] },
    m7: { f: [null, 0, 2, 0, 1, 0], g: [0, 1, 3, 1, 2, 1], b: [1, 5] },
    maj7: { f: [null, 0, 2, 1, 2, 0], g: [0, 1, 3, 2, 4, 1], b: [1, 5] },
    '9': { f: [null, 0, -1, 0, 0, 0], g: [0, 2, 1, 3, 3, 3], b: [3, 5] },
    '13': { f: [null, 0, null, 0, 2, 2], g: [0, 1, 0, 2, 3, 4] },
    m7b5: { f: [null, 0, 1, 0, 1, null], g: [0, 1, 3, 2, 4, 0] },
    dim: { f: [null, 0, 1, 2, 1, null], g: [0, 1, 2, 4, 3, 0] },
    sus4: { f: [null, 0, 2, 2, 3, 0], g: [0, 1, 2, 3, 4, 1], b: [1, 5] },
    sus2: { f: [null, 0, 2, 2, 0, 0], g: [0, 1, 3, 4, 1, 1], b: [1, 5] },
    '6': { f: [null, 0, 2, 2, 2, 2], g: [0, 1, 3, 3, 3, 3] },
  },
};
const FAMILY_STRING = { E: 0, A: 1 };

// Open-position chords: frets low E -> high E (-1 muted) and fingers.
const OPEN = {
  C: ['x32010', 'x32010'], C7: ['x32310', 'x32410'], Cmaj7: ['x32000', 'x32000'], C6: ['x32210', 'x42310'],
  D: ['xx0232', 'xx0132'], D7: ['xx0212', 'xx0213'], Dm: ['xx0231', 'xx0231'], Dm7: ['xx0211', 'xx0211'], Dmaj7: ['xx0222', 'xx0123'],
  Dsus4: ['xx0233', 'xx0134'], Dsus2: ['xx0230', 'xx0130'],
  E: ['022100', '023100'], E7: ['020100', '020100'], Em: ['022000', '023000'], Em7: ['020000', '020000'], Esus4: ['022200', '023400'],
  Fmaj7: ['xx3210', 'xx3210'],
  G: ['320003', '210003'], G7: ['320001', '320001'], Gmaj7: ['320002', '320001'], G6: ['320000', '210000'],
  A: ['x02220', 'x01230'], A7: ['x02020', 'x02030'], Am: ['x02210', 'x02310'], Am7: ['x02010', 'x02010'], Amaj7: ['x02120', 'x02130'],
  Asus4: ['x02230', 'x01240'], Asus2: ['x02200', 'x01200'],
  B7: ['x21202', 'x21304'],
};
// Enharmonic aliases so "B♭" style names can look up sharps/flats consistently.
function openKey(name) { return name.replace('♯', '#').replace('♭', 'b'); }
const OPEN_N = Object.fromEntries(Object.entries(OPEN).map(([k, v]) => [openKey(k), v]));

function labelFor(c, rootPc, pc) {
  const iv = mod(pc - rootPc);
  const hit = QUAL[c.quality].iv.find(([s]) => s === iv);
  if (hit) return hit[1];
  return ['R', '♭9', '9', '♭3', '3', '4', '♭5', '5', '♯5', '6', '♭7', '7'][iv];
}

function makeVoicing(keyName, c, frets, fingers, meta) {
  const root = chordRoot(keyName, c);
  const labels = frets.map((f, s) => (f == null ? null : labelFor(c, root.pc, pcAt(s, f))));
  const names = frets.map((f, s) => (f == null ? null : toneNameFromPc(keyName, c, pcAt(s, f))));
  const sounding = frets.map((f, s) => (f == null ? null : midiAt(s, f)));
  return {
    frets, fingers, labels, names, sounding, rootPc: root.pc,
    name: chordName(keyName, c), number: numberText(c), chord: c, key: keyName, ...meta,
  };
}
function toneNameFromPc(keyName, c, pc) {
  const t = chordTones(keyName, c).find((x) => x.pc === pc);
  return t ? t.name : pcName(pc, keyOf(keyName).flats);
}

export function shapeVoicing(keyName, c, family, rootFret) {
  const sh = SHAPES[family][c.quality];
  if (!sh) return null;
  const frets = sh.f.map((o) => (o == null ? null : rootFret + o));
  if (frets.some((f) => f != null && (f < 0 || f > 20))) return null;
  let fingers = sh.g.slice();
  let barre = sh.b ? { fret: rootFret, from: sh.b[0], to: sh.b[1] } : null;
  if (rootFret === 0) {
    // Open position: no barre; index finger is free, so shift fingers down one.
    fingers = frets.map((f, i) => (f == null || f === 0 ? 0 : Math.max(1, sh.g[i] - 1)));
    barre = null;
  }
  const v = makeVoicing(keyName, c, frets, fingers, { family, rootFret, rootString: FAMILY_STRING[family], barre, open: rootFret === 0 });
  return v;
}

export function openVoicing(keyName, c) {
  const nm = openKey(chordName(keyName, c));
  const hit = OPEN_N[nm];
  if (!hit) return null;
  const frets = [...hit[0]].map((ch) => (ch === 'x' ? null : +ch));
  const fingers = [...hit[1]].map((ch) => (ch === 'x' ? 0 : +ch));
  const rootPc = chordRoot(keyName, c).pc;
  let rootString = frets.findIndex((f, s) => f != null && pcAt(s, f) === rootPc);
  if (rootString < 0) rootString = frets.findIndex((f) => f != null);
  return makeVoicing(keyName, c, frets, fingers, { family: 'open', rootFret: 0, rootString, barre: null, open: true });
}

// Where the 1 sits for a key and home string ('6' or '5'), in frets 1..12.
export function homeFret(keyName, home) {
  const pc = keyOf(keyName).tonic.pc;
  let f = mod(pc - (home === '5' ? 9 : 4));
  if (f === 0) f = 12;
  return f;
}
// Pick a comfortable home string for a key: prefer frets 2..9, then the lower one.
export function autoHome(keyName) {
  const f6 = homeFret(keyName, '6');
  const f5 = homeFret(keyName, '5');
  const ok6 = f6 >= 2 && f6 <= 9;
  const ok5 = f5 >= 2 && f5 <= 9;
  if (ok6 && ok5) return f6 <= f5 ? '6' : '5';
  if (ok6) return '6';
  if (ok5) return '5';
  return f6 <= f5 ? '6' : '5';
}

// The box: where each diatonic chord's root sits, relative to the 1's fret N.
const BOX = {
  '6': { 1: ['E', 0], 2: ['E', 2], 3: ['A', -1], 4: ['A', 0], 5: ['A', 2], 6: ['A', 4], 7: ['E', -1] },
  '5': { 1: ['A', 0], 2: ['A', 2], 3: ['A', 4], 4: ['E', -2], 5: ['E', 0], 6: ['E', 2], 7: ['A', -1] },
};

// Voice a chord inside the box for a key. opts: {home:'6'|'5'|'auto', open:bool}
export function voiceInBox(keyName, c, opts = {}) {
  if (opts.open) {
    const ov = openVoicing(keyName, c);
    if (ov) return ov;
  }
  const home = opts.home === '5' || opts.home === '6' ? opts.home : autoHome(keyName);
  const N = opts.homeFret ?? homeFret(keyName, home);
  const root = chordRoot(keyName, c);
  const center = N + (home === '6' ? 1.5 : 1);
  if (!SHAPES.E[c.quality] && !SHAPES.A[c.quality]) {
    // No full barre shape for this sound (power chords, 7♯9, m9): use the compact grip nearest the box.
    const list = gripPositions(keyName, c, c.quality === '5' ? 'power' : 'compact');
    list.sort((a, b) => Math.abs(a.center - center) - Math.abs(b.center - center));
    if (list.length) return list[0];
  }
  const tryShape = (fam, fret) => {
    for (const f of [fret, fret + 12, fret - 12]) {
      if (f < 0) continue;
      const v = shapeVoicing(keyName, c, fam, f);
      if (v) return v;
    }
    return null;
  };
  if (c.alter === 0) {
    const [fam, off] = BOX[home][c.deg];
    let fret = N + off;
    if (fret < 0) fret += 12;
    const v = tryShape(fam, fret);
    if (v) return v;
  }
  // Nearest valid position to the middle of the box.
  const cands = [];
  for (const fam of ['E', 'A']) {
    if (!SHAPES[fam][c.quality]) continue;
    const base = mod(root.pc - OPEN_PC[FAMILY_STRING[fam]]);
    for (const f of [base, base + 12]) {
      const v = shapeVoicing(keyName, c, fam, f);
      if (v) cands.push({ v, d: Math.abs(f - center) + (fam === 'E' ? 0 : 0.01) });
    }
  }
  cands.sort((a, b) => a.d - b.d);
  return cands.length ? cands[0].v : null;
}

// Fret span of the voiced notes (for the diagram window).
export function fretWindow(v, minSize = 4) {
  const fretted = v.frets.filter((f) => f != null && f > 0);
  if (!fretted.length) return { start: 1, size: minSize, nut: true };
  const lo = Math.min(...fretted);
  const hi = Math.max(...fretted);
  if (hi <= minSize) return { start: 1, size: minSize, nut: true };
  const size = Math.max(minSize, hi - lo + 1);
  return { start: lo, size, nut: lo === 1 };
}

// Describe where a voicing sits in words.
export function whereText(v) {
  if (v.family === 'open') return 'open position';
  if (v.open) return `open ${v.family}-shape`;
  return `${STRING_NAME[v.rootString]}-string root, fret ${v.rootFret}`;
}

// ---------- colouring a progression ----------
// mode: 'plain' | 'color'. dom: blues-style (every chord a 7th). country7: 5 -> 5⁷, 1 -> 1⁷ before a 4.
// Colour rules: maj7 on major chords, m7 on minors, 13 on the 5. Blues: 13 on 1 and 5, 9 on the 4.
export function colorChord(c, { mode = 'plain', dom = false, country7 = false, next = null } = {}) {
  let q = c.quality;
  if (dom && q === 'maj' && !c.explicit) q = '7';
  else if (country7 && !dom && c.alter === 0 && q === 'maj') {
    if (c.deg === 5) q = '7';
    else if (c.deg === 1 && next && next.deg === 4 && next.alter === 0 && ['maj', '7', 'maj7', '6', '9', '13'].includes(next.quality)) q = '7';
  }
  if (mode === 'color') {
    if (q === '7') q = dom && c.deg === 4 && c.alter === 0 ? '9' : '13';
    else if (q === 'maj') q = c.deg === 5 && c.alter === 0 ? '13' : 'maj7';
    else if (q === 'min') q = 'm7';
    else if (q === 'dim') q = 'm7b5';
  }
  return { ...c, quality: q };
}

// ---------- scale positions ----------
// [string, fret offset from the 1's fret, degree, octave]
const POS = {
  '6': [
    [0, -1, 7, -1], [0, 0, 1, 0], [0, 2, 2, 0],
    [1, -1, 3, 0], [1, 0, 4, 0], [1, 2, 5, 0],
    [2, -1, 6, 0], [2, 1, 7, 0], [2, 2, 1, 1],
    [3, -1, 2, 1], [3, 1, 3, 1], [3, 2, 4, 1],
    [4, 0, 5, 1], [4, 2, 6, 1],
    [5, -1, 7, 1], [5, 0, 1, 2], [5, 2, 2, 2],
  ],
  '5': [
    [0, 0, 5, -1], [0, 2, 6, -1],
    [1, -1, 7, -1], [1, 0, 1, 0], [1, 2, 2, 0],
    [2, -1, 3, 0], [2, 0, 4, 0], [2, 2, 5, 0],
    [3, -1, 6, 0], [3, 1, 7, 0], [3, 2, 1, 1],
    [4, 0, 2, 1], [4, 2, 3, 1], [4, 3, 4, 1],
    [5, 0, 5, 1], [5, 2, 6, 1],
  ],
};
// span: 'octave' (1 up to the next 1) or 'full' (whole position)
export function scalePosition(keyName, home, span = 'octave') {
  const h = home === '5' ? '5' : '6';
  let N = homeFret(keyName, h);
  // keep every note at fret >= 0
  const minOff = Math.min(...POS[h].map((p) => p[1]));
  if (N + minOff < 0) N += 12;
  const notes = POS[h]
    .filter(([, , d, o]) => (span === 'full' ? true : (o === 0 || (o === 1 && d === 1))))
    .map(([s, off, d, o]) => ({ string: s, fret: N + off, deg: d, oct: o, label: String(d), midi: midiAt(s, N + off) }));
  return { home: h, N, notes };
}
export function findInPosition(pos, deg, oct) {
  return pos.notes.find((n) => n.deg === deg && n.oct === oct) || null;
}

// ---------- melodies ----------
// "5:.75 5:.25 6 5 1' 7:2" -> [{deg, oct, beats, alter}] ; "r" = rest ; ' = octave up ; , = octave down
export function parseMelody(str) {
  const out = [];
  for (const t of String(str).split(/[\s|]+/)) {
    if (!t) continue;
    const m = /^([♭b#♯]?)([1-7r])([',]*)(?::(\d*\.?\d+))?$/.exec(t);
    if (!m) continue;
    const beats = m[4] ? parseFloat(m[4]) : 1;
    if (m[2] === 'r') { out.push({ rest: true, beats }); continue; }
    let oct = 0;
    for (const ch of m[3]) oct += ch === "'" ? 1 : -1;
    const alter = m[1] === '' ? 0 : (m[1] === 'b' || m[1] === '♭') ? -1 : 1;
    out.push({ deg: +m[2], oct, alter, beats });
  }
  return out;
}
export function melodyText(n) {
  if (n.rest) return '–';
  return (n.alter < 0 ? '♭' : n.alter > 0 ? '♯' : '') + n.deg + (n.oct > 0 ? "'".repeat(n.oct) : n.oct < 0 ? ','.repeat(-n.oct) : '');
}

// ---------- names to numbers ----------
// "G Em C D" in G -> "1 6m 4 5"
export function namesToNumbers(keyName, str) {
  const key = keyOf(keyName);
  const out = [];
  const errors = [];
  const EXTRA = { add9: 'maj', '5': 'maj', m9: 'm7', maj9: 'maj7', '7sus4': '7', m6: 'min', '11': '7', '7#9': '7', '7♯9': '7', '7b9': '7', '7♭9': '7', '69': '6', '6/9': '6' };
  for (const raw of String(str).split(/[\s|,]+/)) {
    if (!raw) continue;
    const t = raw.split('/')[0];
    const n = parseNote(t);
    if (!n) { errors.push(`“${raw}” isn’t a chord name`); continue; }
    const rest = t.slice(n.len);
    const iv = mod(n.pc - key.tonic.pc);
    const map = { 0: [1, 0], 1: [2, -1], 2: [2, 0], 3: [3, -1], 4: [3, 0], 5: [4, 0], 6: [5, -1], 7: [5, 0], 8: [6, -1], 9: [6, 0], 10: [7, -1], 11: [7, 0] };
    const [deg, alter] = map[iv];
    let qs = rest;
    let quality = null;
    if (!qs) quality = 'maj';
    else {
      for (const [tok, q] of Q_TOKENS) { if (qs === tok) { quality = q; break; } }
      if (!quality && EXTRA[qs]) quality = EXTRA[qs];
    }
    if (!quality) { errors.push(`“${raw}”: I don’t know “${qs}”`); continue; }
    const c = { deg, alter, quality, explicit: true };
    // Write diatonic qualities the short way (2m stays 2m, plain major 1 stays 1).
    out.push(numberText(c));
  }
  return { text: out.join(' '), errors };
}

export function transposeKey(keyName, semis) {
  const pc = mod(keyOf(keyName).tonic.pc + semis);
  return KEYS[pc];
}

// =====================================================================
// Movable grips: compact shapes you can slide anywhere on the neck.
// notes: [string, fret offset from the root fret, label]; anchor: the string that holds the root.
// =====================================================================
const G = (fam, q, anchor, notes, name, extra = null) => ({ fam, q, anchor, notes, name, extra });
export const GRIPS = {
  p5_6: G('power', '5', 0, [[0, 0, 'R'], [1, 2, '5'], [2, 2, 'R']], 'root on the 6th string'),
  p5_5: G('power', '5', 1, [[1, 0, 'R'], [2, 2, '5'], [3, 2, 'R']], 'root on the 5th string'),
  p5_4: { ...G('power', '5', 2, [[2, 0, 'R'], [3, 2, '5'], [4, 3, 'R']], 'root on the 4th string'), penalty: 3 },
  boogie_6: G('boogie', '7', 0, [[0, 0, 'R'], [1, 2, '5']], 'root on the 6th string', [[1, 4, '6']]),
  boogie_5: G('boogie', '7', 1, [[1, 0, 'R'], [2, 2, '5']], 'root on the 5th string', [[2, 4, '6']]),
  sh7_6: G('shell', '7', 0, [[0, 0, 'R'], [2, 0, '♭7'], [3, 1, '3']], 'root on the 6th string'),
  shmaj7_6: G('shell', 'maj7', 0, [[0, 0, 'R'], [2, 1, '7'], [3, 1, '3']], 'root on the 6th string'),
  shm7_6: G('shell', 'm7', 0, [[0, 0, 'R'], [2, 0, '♭7'], [3, 0, '♭3']], 'root on the 6th string'),
  sh6_6: G('shell', '6', 0, [[0, 0, 'R'], [2, -1, '6'], [3, 1, '3']], 'root on the 6th string'),
  shm7b5_6: G('shell', 'm7b5', 0, [[0, 0, 'R'], [2, 0, '♭7'], [3, 0, '♭3'], [4, -1, '♭5']], 'root on the 6th string'),
  sh7_5: G('shell', '7', 1, [[1, 0, 'R'], [2, -1, '3'], [3, 0, '♭7']], 'root on the 5th string'),
  shmaj7_5: G('shell', 'maj7', 1, [[1, 0, 'R'], [2, -1, '3'], [3, 1, '7']], 'root on the 5th string'),
  shm7_5: G('shell', 'm7', 1, [[1, 0, 'R'], [2, -2, '♭3'], [3, 0, '♭7']], 'root on the 5th string'),
  sh6_5: G('shell', '6', 1, [[1, 0, 'R'], [2, -1, '3'], [3, -1, '6']], 'root on the 5th string'),
  shm7b5_5: G('shell', 'm7b5', 1, [[1, 0, 'R'], [2, 1, '♭5'], [3, 0, '♭7'], [4, 1, '♭3']], 'root on the 5th string'),
  tt_maj_r: G('triadTop', 'maj', 3, [[3, 0, 'R'], [4, 0, '3'], [5, -2, '5']], 'root on the bottom'),
  tt_maj_1: G('triadTop', 'maj', 5, [[3, 1, '3'], [4, 0, '5'], [5, 0, 'R']], '3rd on the bottom'),
  tt_maj_2: G('triadTop', 'maj', 4, [[3, -1, '5'], [4, 0, 'R'], [5, -1, '3']], '5th on the bottom'),
  tt_min_r: G('triadTop', 'min', 3, [[3, 0, 'R'], [4, -1, '♭3'], [5, -2, '5']], 'root on the bottom'),
  tt_min_1: G('triadTop', 'min', 5, [[3, 0, '♭3'], [4, 0, '5'], [5, 0, 'R']], '♭3 on the bottom'),
  tt_min_2: G('triadTop', 'min', 4, [[3, -1, '5'], [4, 0, 'R'], [5, -2, '♭3']], '5th on the bottom'),
  tt_dim_r: G('triadTop', 'dim', 3, [[3, 0, 'R'], [4, -1, '♭3'], [5, -3, '♭5']], 'root on the bottom'),
  tt_dim_1: G('triadTop', 'dim', 5, [[3, 0, '♭3'], [4, -1, '♭5'], [5, 0, 'R']], '♭3 on the bottom'),
  tt_dim_2: G('triadTop', 'dim', 4, [[3, -2, '♭5'], [4, 0, 'R'], [5, -2, '♭3']], '♭5 on the bottom'),
  tm_maj_r: G('triadMid', 'maj', 2, [[2, 0, 'R'], [3, -1, '3'], [4, -2, '5']], 'root on the bottom'),
  tm_maj_1: G('triadMid', 'maj', 4, [[2, 1, '3'], [3, -1, '5'], [4, 0, 'R']], '3rd on the bottom'),
  tm_maj_2: G('triadMid', 'maj', 3, [[2, 0, '5'], [3, 0, 'R'], [4, 0, '3']], '5th on the bottom'),
  tm_min_r: G('triadMid', 'min', 2, [[2, 0, 'R'], [3, -2, '♭3'], [4, -2, '5']], 'root on the bottom'),
  tm_min_1: G('triadMid', 'min', 4, [[2, 0, '♭3'], [3, -1, '5'], [4, 0, 'R']], '♭3 on the bottom'),
  tm_min_2: G('triadMid', 'min', 3, [[2, 0, '5'], [3, 0, 'R'], [4, -1, '♭3']], '5th on the bottom'),
  c7_6: G('compact', '7', 0, [[0, 0, 'R'], [2, 0, '♭7'], [3, 1, '3'], [4, 0, '5']], 'root on the 6th string'),
  c7_5: G('compact', '7', 1, [[1, 0, 'R'], [3, 0, '♭7'], [4, 2, '3']], 'root on the 5th string'),
  cmaj7_6: G('compact', 'maj7', 0, [[0, 0, 'R'], [2, 1, '7'], [3, 1, '3'], [4, 0, '5']], 'root on the 6th string'),
  cmaj7_5: G('compact', 'maj7', 1, [[1, 0, 'R'], [3, 1, '7'], [4, 2, '3']], 'root on the 5th string'),
  cm7_6: G('compact', 'm7', 0, [[0, 0, 'R'], [2, 0, '♭7'], [3, 0, '♭3'], [4, 0, '5']], 'root on the 6th string'),
  cm7_5: G('compact', 'm7', 1, [[1, 0, 'R'], [3, 0, '♭7'], [4, 1, '♭3']], 'root on the 5th string'),
  c9_5: G('compact', '9', 1, [[1, 0, 'R'], [2, -1, '3'], [3, 0, '♭7'], [4, 0, '9']], 'root on the 5th string'),
  cm9_5: G('compact', 'm9', 1, [[1, 0, 'R'], [2, -2, '♭3'], [3, 0, '♭7'], [4, 0, '9']], 'root on the 5th string'),
  c13_6: G('compact', '13', 0, [[0, 0, 'R'], [2, 0, '♭7'], [3, 1, '3'], [4, 2, '13']], 'root on the 6th string'),
  c13_5: G('compact', '13', 1, [[1, 0, 'R'], [3, 0, '♭7'], [4, 2, '3'], [5, 2, '13']], 'root on the 5th string'),
  c7s9_5: G('compact', '7#9', 1, [[1, 0, 'R'], [2, -1, '3'], [3, 0, '♭7'], [4, 1, '♯9']], 'root on the 5th string'),
  cm7b5_5: G('compact', 'm7b5', 1, [[1, 0, 'R'], [2, 1, '♭5'], [3, 0, '♭7'], [4, 1, '♭3']], 'root on the 5th string'),
};
// Drop-2 voicings on the top four strings, all four inversions, derived from maj7.
(function addDrop2() {
  const maj7 = {
    r: [2, [[2, 0, 'R'], [3, 2, '5'], [4, 2, '7'], [5, 2, '3']], 'root on the bottom'],
    i1: [4, [[2, 1, '3'], [3, 3, '7'], [4, 0, 'R'], [5, 2, '5']], '3rd on the bottom'],
    i2: [3, [[2, 0, '5'], [3, 0, 'R'], [4, 0, '3'], [5, 2, '7']], '5th on the bottom'],
    i3: [5, [[2, 1, '7'], [3, 1, '3'], [4, 0, '5'], [5, 0, 'R']], '7th on the bottom'],
  };
  const lower = { '7': { '7': '♭7' }, m7: { '7': '♭7', '3': '♭3' }, m7b5: { '7': '♭7', '3': '♭3', '5': '♭5' } };
  for (const [inv, [anchor, notes, name]] of Object.entries(maj7)) {
    GRIPS[`d2maj7_${inv}`] = G('drop2', 'maj7', anchor, notes, name);
    for (const [q, map] of Object.entries(lower)) {
      const nn = notes.map(([st, off, lab]) => (map[lab] ? [st, off - 1, map[lab]] : [st, off, lab]));
      GRIPS[`d2${q}_${inv}`] = G('drop2', q, anchor, nn, name.replace('3rd', q === '7' ? '3rd' : '♭3').replace('7th', '♭7').replace('5th', q === 'm7b5' ? '♭5' : '5th'));
    }
  }
})();

export const FAMILIES = {
  power: { name: 'Power chords', short: 'power chords' },
  triadTop: { name: 'Triads, top 3 strings', short: 'triads on the top strings' },
  triadMid: { name: 'Triads, middle strings', short: 'triads on the middle strings' },
  shell: { name: 'Shells (root, 3rd, 7th)', short: 'shell voicings' },
  compact: { name: 'Compact 7ths and colours', short: 'compact chords' },
  drop2: { name: 'Drop-2 (top 4 strings)', short: 'drop-2 chords' },
  boogie: { name: 'Boogie shapes', short: 'boogie shapes' },
  barre: { name: 'Full barre shapes', short: 'barre chords' },
  open: { name: 'Open chords', short: 'open chords' },
};
// When a family has no grip for a quality, fall back along these lines.
const FALLBACK = {
  power: () => '5',
  boogie: () => '7',
  triadTop: (q) => (['min', 'm7', 'm9'].includes(q) ? 'min' : ['dim', 'm7b5'].includes(q) ? 'dim' : 'maj'),
  triadMid: (q) => (['min', 'm7', 'm9'].includes(q) ? 'min' : 'maj'),
  shell: (q) => ({ maj: 'maj7', min: 'm7', m9: 'm7', dim: 'm7b5', '9': '7', '13': '7', '7#9': '7', sus4: '7', sus2: 'maj7', '5': 'maj7' }[q] || q),
  compact: (q) => ({ maj: 'maj7', min: 'm7', dim: 'm7b5', '6': 'maj7', sus4: '7', sus2: 'maj7', '5': 'maj7' }[q] || q),
  drop2: (q) => ({ maj: 'maj7', min: 'm7', m9: 'm7', dim: 'm7b5', '9': '7', '13': '7', '7#9': '7', '6': 'maj7', sus4: '7', '5': 'maj7' }[q] || q),
};
export function familyQuality(family, q) {
  const list = Object.values(GRIPS).filter((g) => g.fam === family);
  if (list.some((g) => g.q === q)) return q;
  const f = FALLBACK[family];
  return f ? f(q) : q;
}
function fingersFor(frets) {
  const fr = frets.map((f, s) => [f, s]).filter(([f]) => f != null && f > 0);
  if (!fr.length) return frets.map(() => 0);
  const lo = Math.min(...fr.map(([f]) => f));
  return frets.map((f) => (f == null || f === 0 ? 0 : Math.min(4, 1 + (f - lo))));
}
function placeGrip(keyName, c, grip, rootFret) {
  const frets = [null, null, null, null, null, null];
  for (const [st, off] of grip.notes) frets[st] = rootFret + off;
  if (frets.some((f) => f != null && (f < 0 || f > 20))) return null;
  const v = makeVoicing(keyName, c, frets, fingersFor(frets), { family: grip.fam, grip, rootFret, rootString: grip.anchor, barre: null, open: false });
  if (grip.extra) v.extra = grip.extra.map(([st, off, label]) => ({ string: st, fret: rootFret + off, label, midi: midiAt(st, rootFret + off) }));
  const fretted = frets.filter((f) => f != null);
  v.center = fretted.reduce((a, b) => a + b, 0) / fretted.length;
  v.span = [Math.min(...fretted), Math.max(...fretted)];
  return v;
}
// Every place a chord can be played with a family, low to high.
export function gripPositions(keyName, c0, family) {
  const q = familyQuality(family, c0.quality);
  const c = { ...c0, quality: q };
  const root = chordRoot(keyName, c);
  const out = [];
  for (const grip of Object.values(GRIPS)) {
    if (grip.fam !== family || grip.q !== q) continue;
    const base = mod(root.pc - OPEN_PC[grip.anchor]);
    for (const rf of [base, base + 12, base + 24]) {
      const v = placeGrip(keyName, c, grip, rf);
      if (v && v.span[1] <= 17) out.push(v);
    }
  }
  return out.sort((a, b) => a.center - b.center);
}
// The best voicing of a chord for a family, near a zone (fret number).
// Where full barre shapes can sit for a key: the 1 chord as an E shape (root on the 6th string)
// or an A shape (root on the 5th), an octave up where it fits. zone is the position's centre fret.
export function barrePositions(keyName) {
  const out = [];
  for (const home of ['6', '5']) {
    const n0 = homeFret(keyName, home);
    for (const N of [n0 - 12, n0, n0 + 12]) {
      if (N < 1 || N > 13) continue;
      out.push({ home, homeFret: N, zone: Math.round(N + (home === '6' ? 1.5 : 1)) });
    }
  }
  out.sort((a, b) => a.zone - b.zone);
  return out.filter((p, i) => !i || p.zone !== out[i - 1].zone);
}
export function barreNear(keyName, zone) {
  const list = barrePositions(keyName);
  let best = list[0];
  for (const p of list) if (Math.abs(p.zone - zone) < Math.abs(best.zone - zone)) best = p;
  return best;
}
// The barre position a key starts in when nothing has been moved: the one voiceInBox picks by itself.
export function barreDefaultZone(keyName) {
  const home = autoHome(keyName);
  const N = homeFret(keyName, home);
  return Math.round(N + (home === '6' ? 1.5 : 1));
}
export function voiceChord(keyName, c, { family = 'barre', zone = 5, home = 'auto', open = false, barreZone = null } = {}) {
  if (family === 'open') return voiceInBox(keyName, c, { home, open: true });
  if (family === 'barre' && barreZone != null) {
    const p = barreNear(keyName, barreZone);
    return voiceInBox(keyName, c, { home: p.home, homeFret: p.homeFret, open });
  }
  if (family === 'barre') return voiceInBox(keyName, c, { home, open });
  const all = gripPositions(keyName, c, family);
  if (!all.length) return voiceInBox(keyName, c, { home });
  const score = (v) => Math.abs(v.center - zone) + ((v.grip && v.grip.penalty) || 0);
  all.sort((a, b) => score(a) - score(b) || a.center - b.center);
  return all[0];
}
// Families where players centre on the tonic chord's shape and voice everything else around it.
const TONIC_FAMS = new Set(['shell', 'compact', 'drop2', 'boogie']);
export function tonicOf(chords) { return chords.find((c) => c && c.deg === 1 && c.alter === 0) || chords[0] || null; }
// Place a chord the way the sessions do: near a zone, optionally on one root string,
// and (for shells, compact chords and drop-2s) centred on where the key's 1 chord sits.
export function placeChord(keyName, c, { family = 'barre', zone = 5, home = 'auto', anchor = null, tonic = null, anchorTonic = true, barreZone = null } = {}) {
  let z = zone;
  if (anchorTonic && tonic && TONIC_FAMS.has(family)) {
    const tv = voiceChord(keyName, tonic, { family, zone });
    if (tv && tv.center != null) z = tv.center;
  }
  if (anchor != null && family !== 'barre' && family !== 'open') {
    const list = gripPositions(keyName, c, family).filter((v) => v.rootString === anchor);
    if (list.length) { list.sort((a, b) => Math.abs(a.center - z) - Math.abs(b.center - z)); return list[0]; }
  }
  return voiceChord(keyName, c, { family, zone: z, home, barreZone });
}

// =====================================================================
// Scales and positions across the neck
// =====================================================================
export const SCALES = {
  minpent: { name: 'Minor pentatonic', iv: [0, 3, 5, 7, 10], lab: ['1', '♭3', '4', '5', '♭7'], nps: 2 },
  majpent: { name: 'Major pentatonic', iv: [0, 2, 4, 7, 9], lab: ['1', '2', '3', '5', '6'], nps: 2 },
  blues: { name: 'Blues scale', iv: [0, 3, 5, 7, 10], lab: ['1', '♭3', '4', '5', '♭7'], nps: 2, add: [[6, '♭5']] },
  minor: { name: 'Natural minor', iv: [0, 2, 3, 5, 7, 8, 10], lab: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], nps: 3 },
  major: { name: 'Major scale', iv: [0, 2, 4, 5, 7, 9, 11], lab: ['1', '2', '3', '4', '5', '6', '7'], nps: 3 },
  dorian: { name: 'Dorian', iv: [0, 2, 3, 5, 7, 9, 10], lab: ['1', '2', '♭3', '4', '5', '6', '♭7'], nps: 3 },
  mixolydian: { name: 'Mixolydian', iv: [0, 2, 4, 5, 7, 9, 10], lab: ['1', '2', '3', '4', '5', '6', '♭7'], nps: 3 },
  phrygian: { name: 'Phrygian', iv: [0, 1, 3, 5, 7, 8, 10], lab: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'], nps: 3 },
  harmminor: { name: 'Harmonic minor', iv: [0, 2, 3, 5, 7, 8, 11], lab: ['1', '2', '♭3', '4', '5', '♭6', '7'], nps: 3 },
  arp_maj: { name: 'Major arpeggio', iv: [0, 4, 7], lab: ['1', '3', '5'], nps: 0, arp: true },
  arp_min: { name: 'Minor arpeggio', iv: [0, 3, 7], lab: ['1', '♭3', '5'], nps: 0, arp: true },
  arp_7: { name: 'Dominant 7 arpeggio', iv: [0, 4, 7, 10], lab: ['1', '3', '5', '♭7'], nps: 0, arp: true },
  arp_m7: { name: 'Minor 7 arpeggio', iv: [0, 3, 7, 10], lab: ['1', '♭3', '5', '♭7'], nps: 0, arp: true },
  arp_maj7: { name: 'Major 7 arpeggio', iv: [0, 4, 7, 11], lab: ['1', '3', '5', '7'], nps: 0, arp: true },
  arp_m7b5: { name: 'Half-diminished arpeggio', iv: [0, 3, 6, 10], lab: ['1', '♭3', '♭5', '♭7'], nps: 0, arp: true },
  arp_dim: { name: 'Diminished arpeggio', iv: [0, 3, 6], lab: ['1', '♭3', '♭5'], nps: 0, arp: true },
};
// What each scale sounds like, in a few words.
export const SCALE_SOUND = {
  minpent: 'Gritty and bluesy: the rock and blues go-to.',
  blues: 'Minor pentatonic plus the ♭5 passing note: extra grit.',
  majpent: 'Bright and sweet: country, Southern rock, soul.',
  minor: 'Dark and singing: minor rock and ballads.',
  major: 'Bright and complete: pop, soul and jazz in major keys.',
  dorian: 'Minor with a hopeful 6th: funk, Santana, jazz vamps.',
  mixolydian: 'Major with a bluesy ♭7: rock, funk and jam bands.',
  phrygian: 'Dark and Spanish, from the ♭2: metal.',
  harmminor: 'Dramatic, from the raised 7th: great over the 5 chord in minor.',
};
const LAB_STEP = { '1': [0, 0], '♭2': [1, 1], '2': [1, 2], '♭3': [2, 3], '3': [2, 4], '4': [3, 5], '♯4': [3, 6], '♭5': [4, 6], '5': [4, 7], '♭6': [5, 8], '6': [5, 9], '♭7': [6, 10], '7': [6, 11] };
// Spell a scale degree from a tonic: spellLabel('A', '♭3') -> 'C'
export function spellLabel(tonicName, label) {
  const t = parseNote(tonicName);
  const [step, semi] = LAB_STEP[label] || [0, 0];
  const pc = mod(t.pc + semi);
  const li = (t.li + step) % 7;
  const acc = wrap(pc - NAT[li]);
  if (Math.abs(acc) > 1) return pcName(pc, acc < 0);
  return LETTERS[li] + accStr(acc);
}
function scaleTones(keyName, scaleId) {
  const sc = SCALES[scaleId];
  const tonic = keyOf(keyName).tonic;
  const tones = sc.iv.map((iv, i) => ({ pc: mod(tonic.pc + iv), label: sc.lab[i] }));
  return { sc, tonic, tones };
}
// One box/position. Boxes are numbered from the scale tone that starts on the 6th string: box 1 starts on the 1.
export function scaleBox(keyName, scaleId, box = 1, { minFret = 0 } = {}) {
  const { sc, tonic, tones } = scaleTones(keyName, scaleId);
  const n = sc.iv.length;
  const b = mod(box - 1, n);
  let startFret = mod(tones[b].pc - OPEN_PC[0]);
  const build = (sf) => {
    const notes = [];
    let midi = OPEN_MIDI[0] + sf;
    const isScale = (m) => tones.find((t) => t.pc === mod(m));
    for (let st = 0; st < 6; st++) {
      for (let k = 0; k < sc.nps; k++) {
        if (!(st === 0 && k === 0)) { midi++; while (!isScale(midi)) midi++; }
        const fret = midi - OPEN_MIDI[st];
        if (fret < 0) return null;
        notes.push({ string: st, fret, midi, pc: mod(midi), label: isScale(midi).label });
      }
    }
    return notes;
  };
  let notes = build(startFret);
  if (!notes || startFret < minFret) { startFret += 12; notes = build(startFret); }
  if (notes && Math.max(...notes.map((x) => x.fret)) > 19 && startFret >= 12) { const lower = build(startFret - 12); if (lower) { notes = lower; startFret -= 12; } }
  if (sc.add) {
    const lo = Math.min(...notes.map((x) => x.fret)), hi = Math.max(...notes.map((x) => x.fret));
    for (const [semi, lab] of sc.add) {
      const pc = mod(tonic.pc + semi);
      for (let st = 0; st < 6; st++) {
        for (let f = lo; f <= hi; f++) if (pcAt(st, f) === pc) notes.push({ string: st, fret: f, midi: midiAt(st, f), pc, label: lab, added: true });
      }
    }
  }
  return finishPosition(keyName, notes, { box: b + 1, scale: scaleId });
}
function finishPosition(keyName, notes, meta) {
  notes.sort((a, b) => a.midi - b.midi || a.string - b.string);
  const roots = notes.filter((x) => x.label === '1').map((x) => x.midi);
  const t0 = roots.length ? Math.min(...roots) : notes[0].midi;
  for (const x of notes) {
    x.oct = Math.floor((x.midi - t0) / 12);
    x.name = spellLabel(keyOf(keyName).name, x.label);
    x.deg = x.label;
  }
  const frets = notes.map((x) => x.fret);
  return { notes, lo: Math.min(...frets), hi: Math.max(...frets), ...meta };
}
// All scale notes between two frets.
export function scaleOnNeck(keyName, scaleId, from = 0, to = 15) {
  const { sc, tonic, tones } = scaleTones(keyName, scaleId);
  const all = [...tones];
  if (sc.add) for (const [semi, lab] of sc.add) all.push({ pc: mod(tonic.pc + semi), label: lab });
  const notes = [];
  for (let st = 0; st < 6; st++) for (let f = from; f <= to; f++) {
    const t = all.find((x) => x.pc === pcAt(st, f));
    if (t) notes.push({ string: st, fret: f, midi: midiAt(st, f), pc: t.pc, label: t.label });
  }
  return finishPosition(keyName, notes, { scale: scaleId, box: 0 });
}
export function boxCount(scaleId) { return SCALES[scaleId].iv.length; }
// Find a degree/octave in a position (for melodies and licks written as numbers).
export function noteInPosition(pos, label, oct) {
  return pos.notes.find((n) => n.label === label && n.oct === oct) || null;
}

// =====================================================================
// Riffs and licks written as tab: "6.0+5.2:1 pm.6.0 3.7b 2.5h" (string.fret, :beats, default an 8th)
// =====================================================================
export function parseTab(str, shift = 0) {
  const out = [];
  let at = 0;
  for (const raw of String(str).split(/[\s|]+/)) {
    if (!raw) continue;
    let t = raw;
    let beats = 0.5;
    const dm = /:(\d*\.?\d+)$/.exec(t);
    if (dm) { beats = parseFloat(dm[1]); t = t.slice(0, dm.index); }
    if (t === 'r') { out.push({ rest: true, beats, at }); at += beats; continue; }
    if (t === 'x') { out.push({ mute: true, beats, at, notes: [] }); at += beats; continue; }
    let pm = false;
    if (t.startsWith('pm.')) { pm = true; t = t.slice(3); }
    let mod2 = '';
    const mm = /(b1|b|h|p|\/|~)$/.exec(t);
    if (mm) { mod2 = mm[1]; t = t.slice(0, mm.index); }
    const notes = t.split('+').map((p) => {
      const [sNum, f] = p.split('.').map(Number);
      return { string: 6 - sNum, fret: f + shift };
    });
    if (notes.some((n) => Number.isNaN(n.fret) || n.string < 0 || n.string > 5)) continue;
    out.push({ notes, beats, at, pm, mod: mod2 });
    at += beats;
  }
  return { events: out, length: at };
}
// Shift that moves a riff from its home key to another, keeping frets on the neck.
export function riffShift(fromKey, toKey, minFret) {
  let d = mod(keyOf(toKey).tonic.pc - keyOf(fromKey).tonic.pc);
  if (d > 6) d -= 12;
  if (minFret + d < 0) d += 12;
  return d;
}

// Scale notes inside a fret window, e.g. frets 7 to 10.
export function scaleWindow(keyName, scaleId, lo, hi) {
  const p = scaleOnNeck(keyName, scaleId, lo, hi);
  p.window = [lo, hi];
  return p;
}
// One place to ask for "where to play": a box, several boxes, a fret window or the whole neck.
export function positionFor({ key, scale, box, boxes, window: win, neck, minFret = 0 }) {
  const k = key, sc = scale || 'minpent';
  if (win) return scaleWindow(k, sc, win[0], win[1]);
  if (neck) return scaleOnNeck(k, sc, 0, 17);
  if (boxes && boxes.length) {
    const seen = new Map();
    const parts = boxes.map((b) => scaleBox(k, sc, b, { minFret }));
    parts.forEach((p, i) => p.notes.forEach((n) => { const id = n.string + ':' + n.fret; if (!seen.has(id)) seen.set(id, { ...n, box: boxes[i] }); }));
    const pos = finishPosition(k, [...seen.values()], { scale: sc, boxes });
    pos.parts = parts;
    return pos;
  }
  return scaleBox(k, sc, box || 1, { minFret });
}
// A run that climbs diagonally: two strings from each box, low to high.
export function diagonalRun(keyName, scaleId, boxes = [1, 2, 3]) {
  const parts = boxes.map((b) => scaleBox(keyName, scaleId, b));
  const notes = [];
  parts.forEach((p, i) => {
    const strings = i === 0 ? [0, 1] : i === parts.length - 1 ? [2 * i, 2 * i + 1, 4, 5].filter((x, j, a) => x <= 5 && a.indexOf(x) === j) : [2 * i, 2 * i + 1];
    p.notes.filter((n) => strings.includes(n.string)).forEach((n) => notes.push(n));
  });
  const up = notes.filter((n, i) => !notes.slice(0, i).some((m) => m.string === n.string && m.fret === n.fret)).sort((a, b) => a.midi - b.midi);
  return up;
}

// =====================================================================
// How scales sit over chords
// =====================================================================
// The pitch classes of a scale, leaving out passing notes like the blues ♭5.
export function scalePcs(keyName, scaleId) {
  const sc = SCALES[scaleId];
  const t = keyOf(keyName).tonic.pc;
  return new Set(sc.iv.map((i) => mod(t + i)));
}
// Every ordinary 7-note scale (the modes of major and of harmonic minor) in all 12 keys, as bit masks.
const PARENTS = (() => {
  const out = [];
  for (const iv of [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 11]]) {
    for (let t = 0; t < 12; t++) { let m = 0; for (const x of iv) m |= 1 << mod(x + t); out.push(m); }
  }
  return out;
})();
const maskOf = (pcs) => { let m = 0; for (const p of pcs) m |= 1 << mod(p); return m; };
// Notes that fit inside one ordinary scale don't fight each other.
export function fitsTogether(pcs) { const m = maskOf(pcs); return PARENTS.some((p) => (m & p) === m); }

// What a note does over a chord:
//   chord: one of the chord's own notes (label says which: R, 3, 5, ♭7, 9...)
//   blue:  the ♭3 against a major 3rd. It rubs, and bending it up to the 3rd is the blues sound.
//   clash: rubs against the chord (a half step above one of its notes, or the flat version of its 5th or 7th).
//          Fine to pass through; it sounds wrong when you land and hold it.
//   free:  fine to play and hold.
const FLAT_BELOW = new Set(['5', '7', '4']);
export function noteRole(pc, tones) {
  const p = mod(pc);
  const t = tones.find((x) => x.pc === p);
  if (t) return { role: 'chord', label: t.label };
  const third = tones.find((x) => x.label === '3');
  if (third && mod(third.pc - 1) === p) return { role: 'blue' };
  if (tones.some((x) => mod(x.pc + 1) === p)) return { role: 'clash' };
  if (tones.some((x) => FLAT_BELOW.has(x.label) && mod(x.pc - 1) === p)) return { role: 'clash' };
  return { role: 'free' };
}

// How well a scale fits a set of chords.
//   fits:   it sits inside every chord
//   bluesy: the only rub is the blue ♭3 against major chords (the blues and rock sound)
//   some:   it rubs on some chords (listed in bad)
//   no:     it rubs on every chord
// Only the blues-family scales get the blue-note pass: that rub is their sound, not other scales'.
const BLUE_OK = new Set(['minpent', 'blues', 'dorian', 'minor']);
export function scaleFit(keyName, chords, scaleId) {
  const sp = [...scalePcs(keyName, scaleId)];
  const seen = new Set();
  const uniq = chords.filter((c) => { const k = numberText(c); if (seen.has(k)) return false; seen.add(k); return true; });
  const bad = [], blue = [];
  for (const c of uniq) {
    // Judge against the chord's core (root, 3rd, 5th, 7th). 9ths, 13ths and the ♯9 are colour on top:
    // a scale doesn't have to contain them, and the minor pentatonic over a 7♯9 is the whole point.
    const tones = chordTones(keyName, c).filter((t) => !['9', '13', '♯9'].includes(t.label));
    const cp = tones.map((t) => t.pc);
    if (fitsTogether([...sp, ...cp])) continue;
    const third = BLUE_OK.has(scaleId) && tones.find((t) => t.label === '3');
    if (third) {
      const without = sp.filter((p) => p !== mod(third.pc - 1));
      if (without.length < sp.length && fitsTogether([...without, ...cp])) { blue.push(c); continue; }
    }
    bad.push(c);
  }
  const level = bad.length === 0 ? (blue.length ? 'bluesy' : 'fits') : bad.length < uniq.length ? 'some' : 'no';
  return { level, bad, blue };
}
const FIT_RANK = { fits: 0, bluesy: 1, some: 2, no: 3 };
// The scales worth offering over some chords, best fits first.
export function scaleChoices(keyName, chords, ids) {
  return ids.map((id, i) => ({ id, i, ...scaleFit(keyName, chords, id) }))
    .sort((a, b) => FIT_RANK[a.level] - FIT_RANK[b.level] || a.i - b.i);
}

// For playing "over the changes": each chord's own scale, rooted on the chord.
export function chordScale(keyName, c) {
  const root = chordRoot(keyName, c).name;
  const q = c.quality;
  if (['min', 'm7', 'm9', '5', '7#9', 'sus4'].includes(q)) return { key: root, scale: 'minpent' };
  if (q === 'm7b5') return { key: root, scale: 'arp_m7b5' };
  if (q === 'dim') return { key: root, scale: 'arp_dim' };
  return { key: root, scale: 'majpent' };
}

// Every box of a scale up the neck (both octaves where they fit), low to high, then the whole neck.
export function scaleAreas(keyName, scaleId) {
  const sc = SCALES[scaleId];
  const out = [];
  if (sc.nps) {
    const seen = new Set();
    for (let b = 1; b <= sc.iv.length; b++) {
      for (const minFret of [0, 12]) {
        const p = scaleBox(keyName, scaleId, b, { minFret });
        if (!p || p.hi > 19 || seen.has(p.lo + ':' + b)) continue;
        seen.add(p.lo + ':' + b);
        out.push({ box: b, minFret, lo: p.lo, hi: p.hi, label: `Box ${b}` });
      }
    }
    out.sort((a, b) => a.lo - b.lo || a.hi - b.hi);
  } else {
    for (const lo of [0, 3, 5, 7, 9, 12]) out.push({ window: [lo, lo + 4], lo, hi: lo + 4, label: `Frets ${lo}–${lo + 4}` });
  }
  out.push({ neck: true, lo: 0, hi: 17, label: 'Whole neck' });
  return out;
}
export function areaPosition(keyName, scaleId, area) {
  if (area.neck) return scaleOnNeck(keyName, scaleId, 0, 17);
  if (area.window) return scaleWindow(keyName, scaleId, area.window[0], area.window[1]);
  return scaleBox(keyName, scaleId, area.box, { minFret: area.minFret || 0 });
}
// The box of a scale nearest a spot on the neck (used when the scale follows each chord).
export function positionNear(keyName, scaleId, center, width = 4) {
  const sc = SCALES[scaleId];
  if (!sc.nps) {
    const lo = Math.max(0, Math.round(center - width / 2));
    return scaleWindow(keyName, scaleId, lo, lo + width);
  }
  let best = null;
  for (let b = 1; b <= sc.iv.length; b++) {
    for (const minFret of [0, 12]) {
      const p = scaleBox(keyName, scaleId, b, { minFret });
      if (!p || p.hi > 19) continue;
      const d = Math.abs((p.lo + p.hi) / 2 - center);
      if (!best || d < best.d) best = { p, d };
    }
  }
  return best.p;
}
// A scale's name for the middle of a sentence. The modes keep their capital letter.
export function scaleWord(id) {
  const n = SCALES[id] ? SCALES[id].name : id;
  return /^(Dorian|Mixolydian|Phrygian)/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1);
}

// ---------------------------------------------------------------- chords that go together
// What to offer beside a loop, in groups: the key's own chords, their 7ths where the chosen shapes can be heard
// playing the 7th, chords from a scale on the same 1
// that holds everything in the loop (pick a ♭7 and 5m fits), chords songs often borrow, and whatever else the
// loop already has. Each chord is listed once, in the first group it belongs to.
const HOME_MODES = {
  major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], harmminor: [0, 2, 3, 5, 7, 8, 11],
};
const DEGS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
// The number the app writes for a chord whose root is iv semitones above the 1: 'maj', 'min', '7', 'm7' or 'maj7'.
export function numberToken(iv, q) {
  const deg = DEGS[mod(iv)], altered = deg.length > 1, d = +deg.slice(-1);
  if (q === 'maj') return deg + (!altered && [2, 3, 6, 7].includes(d) ? 'M' : '');
  if (q === 'min') return deg + 'm';
  if (q === '7') return deg + '⁷';
  return deg + q;
}
// A chord cut down to its triad, as a number: 5⁷ → 5, 2m7 → 2m.
export function triadToken(keyName, c) {
  const tones = chordTones(keyName, c);
  return numberToken(tones[0].pc - keyOf(keyName).tonic.pc, tones.some((t) => t.label === '♭3') ? 'min' : 'maj');
}
export function chordGroups(keyName, minor, loop, { dom = false, family = null } = {}) {
  const tonic = keyOf(keyName).tonic.pc;
  const shown = new Set();
  const take = (list) => {
    const out = [];
    for (const x of list) {
      let c = typeof x === 'string' ? parseChord(x) : x;
      if (!c || c.error) continue;
      if (dom && typeof x === 'string') c = colorChord(c, { dom: true });
      const k = numberText(c);
      if (!shown.has(k)) { shown.add(k); out.push({ ...c, beats: null }); }
    }
    return out;
  };
  const groups = [];
  const add = (id, label, list) => { const chords = take(list); if (chords.length) groups.push({ id, label, chords }); };
  add('key', 'In the key', minor ? ['1m', '♭3', '4m', '5m', '5', '♭6', '♭7'] : ['1', '2m', '3m', '4', '5', '6m']);
  // 7ths only where the shapes actually play the 7th: triads and power chords leave it out, so they'd sound the same.
  if (family && !dom) {
    const pairs = minor ? [['1m7', '1m'], ['♭3maj7', '♭3'], ['4m7', '4m'], ['5⁷', '5'], ['♭6maj7', '♭6'], ['♭7⁷', '♭7']] : [['1maj7', '1'], ['2m7', '2m'], ['3m7', '3m'], ['4maj7', '4'], ['5⁷', '5'], ['6m7', '6m']];
    const heard = (t) => { const v = voiceChord(keyName, parseChord(t), { family }); return [...new Set((v.sounding || []).filter((m) => m != null).map((m) => mod(m)))].sort((a, b) => a - b).join(','); };
    // Leave one out when the loop already plays that chord with the other kind of 7th (a blues' 1⁷ rather than 1maj7).
    const sev = (c) => chordTones(keyName, c).find((t) => t.label === '7' || t.label === '♭7')?.label;
    const loop7 = loop.map((c) => [triadToken(keyName, c), sev(c)]).filter(([, s]) => s);
    const clash = (t) => { const c = parseChord(t), tt = triadToken(keyName, c), s = sev(c); return loop7.some(([a, b]) => a === tt && b !== s); };
    add('sevenths', 'With a 7th', pairs.filter(([seventh, plain]) => heard(seventh) !== heard(plain) && !clash(seventh)).map(([seventh]) => seventh));
  }
  // When the loop steps outside the key's own scale, the scales on the same 1 that still hold all of it.
  const used = new Set();
  for (const c of loop) for (const t of chordTones(keyName, c)) if (!['9', '♯9', '13'].includes(t.label)) used.add(mod(t.pc - tonic));
  const fit = Object.entries(HOME_MODES).filter(([, iv]) => [...used].every((p) => iv.includes(p)));
  const own = minor ? ['minor', 'harmminor'] : ['major'];
  if (fit.length && !fit.some(([name]) => own.includes(name))) {
    const toks = [];
    for (const [, iv] of fit) {
      for (let i = 0; i < 7; i++) {
        const r = iv[i], third = mod(iv[(i + 2) % 7] - r), fifth = mod(iv[(i + 4) % 7] - r);
        if (fifth === 7) toks.push({ r, t: numberToken(r, third === 3 ? 'min' : 'maj') });
      }
    }
    add('fits', 'Also fits your loop', toks.sort((a, b) => a.r - b.r).map((x) => x.t));
  }
  add('borrowed', 'Borrowed, for colour', minor ? ['4', '2m'] : ['♭7', '♭3', '♭6', '4m', '2M']);
  add('loop', 'Also in your loop', loop);
  return groups;
}
// Chords that often come next after a chord, as triad numbers (from how songs usually move).
const NEXT_MAJ = { '1': ['4', '5', '6m', '2m'], '2m': ['5', '4'], '3m': ['6m', '4'], '4': ['1', '5', '2m'], '5': ['1', '6m', '4'], '6m': ['4', '2m', '5'], '♭7': ['1', '4'], '♭3': ['4', '♭7'], '♭6': ['♭7', '5'], '4m': ['1'], '2M': ['5'], '5m': ['1', '4'], '3M': ['6m'] };
const NEXT_MIN = { '1m': ['♭6', '♭7', '4m', '♭3'], '♭3': ['♭7', '♭6', '4m'], '4m': ['5', '1m', '♭7'], '5m': ['1m', '♭6'], '5': ['1m'], '♭6': ['♭7', '♭3', '5'], '♭7': ['1m', '♭3', '♭6'], '4': ['1m', '♭7'], '2m': ['5', '1m'] };
export function goodNext(keyName, minor, prev) {
  if (!prev) return new Set();
  return new Set((minor ? NEXT_MIN : NEXT_MAJ)[triadToken(keyName, prev)] || []);
}
