// Space codes: a short block of text that holds a song as a space (key, tempo, feel, chord shapes, scale and
// its sections as numbers), so a song can be written anywhere, for example by Claude in a chat, and pasted
// into the app. parseSpaceCode() is forgiving about how a code is written; spaceCode() writes one.
import * as M from './music.js';
import { GROOVES } from './songs.js';

export const SPACE_CODE_HEADER = 'LTN space v1';
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const FIELDS = {
  title: 'title', song: 'title', songtitle: 'title',
  artist: 'artist', by: 'artist', band: 'artist',
  key: 'key',
  tempo: 'bpm', bpm: 'bpm',
  feel: 'groove', groove: 'groove', style: 'groove', rhythm: 'groove',
  time: 'meter', timesignature: 'meter', meter: 'meter',
  shapes: 'family', shape: 'family', chordshapes: 'family', chordtype: 'family', chordtypes: 'family', family: 'family',
  scale: 'scale',
  note: 'note', notes: 'note', tip: 'note', tips: 'note',
};
// Names and everyday words for feels, shapes and scales, all squashed to letters and digits.
const lookup = (table, extra) => {
  const out = { ...extra };
  for (const [id, v] of Object.entries(table)) { out[norm(id)] = id; out[norm(typeof v === 'string' ? v : v.name)] = id; }
  return out;
};
const FEELS = lookup(GROOVES, {
  country: 'two', countrytwobeat: 'two', twobeat: 'two', folk: 'two', train: 'two', pop: 'rock', straight: 'rock',
  blues: 'shuffle', bluesshuffle: 'shuffle', slowblues: 'slow', jazz: 'swing', bossanova: 'bossa', chacha: 'latin',
  silent: 'none', clickonly: 'click', threefour: 'waltz', '34': 'waltz',
});
const SHAPES = lookup(M.FAMILIES, {
  powerchords: 'power', triads: 'triadTop', triad: 'triadTop', toptriads: 'triadTop', triadstop: 'triadTop',
  triadsmiddle: 'triadMid', middletriads: 'triadMid', triadsmid: 'triadMid', shells: 'shell', shellvoicings: 'shell',
  compactchords: 'compact', drop2s: 'drop2', barres: 'barre', barrechords: 'barre', fullbarre: 'barre', openchords: 'open',
});
const SCALES = lookup(M.SCALES, {
  minorpentatonic: 'minpent', pentatonicminor: 'minpent', majorpentatonic: 'majpent', pentatonicmajor: 'majpent',
  blues: 'blues', minor: 'minor', aeolian: 'minor', major: 'major', ionian: 'major', mixo: 'mixolydian',
});

// "G", "E minor", "F#m", "Bb", "C major" -> { name: 'F♯', minor: true }
function parseKey(v) {
  const m = /^\s*([A-Ga-g])\s*([#♯b♭]?)\s*(major|maj|minor|min|m|M)?(?![a-z])/.exec(v);
  if (!m) return null;
  const name = m[1].toUpperCase() + (m[2] === '#' || m[2] === '♯' ? '♯' : m[2] ? '♭' : '');
  try { M.keyOf(name); } catch (e) { return null; }
  const q = m[3] || '';
  return { name, minor: q === 'm' || /^min/i.test(q) };
}
function parseMeter(v) {
  const s = String(v).toLowerCase();
  if (/(^|\D)3\s*\/\s*4|(^|\D)6\s*\/\s*8|waltz|^\s*3\s*$/.test(s)) return 3;
  return 4;
}
// A chord written as a number (5, 6m, ♭7⁷) or a name (G, F♯m7), with or without a two-beat mark.
function chordish(w) {
  const t = w.replace(/:\d+(?:\.\d+)?$/, '');
  if (!t) return false;
  if (/^[A-G]/.test(t)) return !M.namesToNumbers('C', t).errors.length;
  const c = M.parseChord(t);
  return !!c && !c.error;
}
// One section's chords: numbers kept, chord names turned into numbers in the key, bar lines kept.
function progOf(text, keyName, where, warn) {
  const out = [];
  for (const raw of String(text).replace(/[–—]/g, ' ').replace(/\|/g, ' | ').split(/[\s,]+/)) {
    if (!raw) continue;
    if (raw === '|') { if (out.length && out[out.length - 1] !== '|') out.push('|'); continue; }
    if (/^\(?[x×]\d+\)?$/i.test(raw) || /^\(.*\)$/.test(raw)) { warn(`${where}: left out “${raw}”. Write the bars out instead.`); continue; }
    let t = raw;
    const dm = /:(\d+(?:\.\d+)?)$/.exec(t);
    const dur = dm ? dm[0] : '';
    if (dm) t = t.slice(0, dm.index);
    if (/^(n\.?c\.?|%|\/|-)$/i.test(t)) { warn(`${where}: left out “${raw}”.`); continue; }
    if (/^[A-G]/.test(t)) {
      const r = M.namesToNumbers(keyName, t);
      if (r.errors.length || !r.text) { warn(`${where}: left out “${raw}”, a chord I don’t know.`); continue; }
      t = r.text;
    }
    const c = M.parseChord(t);
    if (!c || c.error) { warn(`${where}: left out “${raw}”${c && c.error ? ` (${c.error.replace(/^“[^”]*”:?\s*/, '')})` : ''}.`); continue; }
    out.push(t + dur);
  }
  while (out[out.length - 1] === '|') out.pop();
  return out.join(' ');
}

// Reads a space code (or the same fields as JSON). Returns { chart, warnings } or { error }.
export function parseSpaceCode(text) {
  let src = String(text || '')
    .replace(/\r/g, '')
    .replace(/^\s*```[a-z]*\s*$/gim, '')
    .trim();
  if (!src) return { error: 'Paste a space code first.' };
  const f = { sections: [] };
  if (src.startsWith('{')) {
    let j;
    try { j = JSON.parse(src.replace(/[“”]/g, '"').replace(/[‘’]/g, '\'')); } catch (e) { return { error: 'That looks like JSON but it doesn’t read: check it was copied whole.' }; }
    for (const [k, v] of Object.entries(j)) {
      const field = FIELDS[norm(k)];
      if (field) f[field] = v;
      else if (norm(k) === 'minor') f.minorFlag = !!v;
      else if (norm(k) === 'sections' || norm(k) === 'parts') for (const s of v || []) f.sections.push({ name: String(s.name || 'Loop'), prog: String(s.prog || s.chords || '') });
    }
  } else {
    let last = null;
    for (const line of src.split('\n')) {
      const l = line.trim();
      if (!l || /^ltn\s*space/i.test(l) || /^#/.test(l)) continue;
      // A label ends at the first colon, unless that colon is a two-beat chord (5:2, G:2) in a line of chords.
      const i = l.indexOf(':');
      const label = i > 0 ? l.slice(0, i).trim() : '';
      const after = i > 0 ? l.slice(i + 1) : '';
      const isLabel = i > 0 && label.length <= 40 && (!!FIELDS[norm(label)] || /^\s|^$/.test(after) || !label.split(/\s+/).every(chordish));
      if (!isLabel) { if (last) last.prog += ` ${l}`; continue; }
      const value = after.trim();
      const field = FIELDS[norm(label)];
      if (field) { f[field] = value; last = null; } else { last = { name: label.replace(/^[-*•\s]+/, ''), prog: value }; f.sections.push(last); }
    }
  }
  const warnings = [];
  const key = parseKey(String(f.key || ''));
  if (!key) return { error: f.key ? `I don’t know the key “${f.key}”. Write it like Key: G or Key: F♯ minor.` : 'There’s no Key line. Add one, like Key: G or Key: E minor.' };
  if (f.minorFlag) key.minor = true;
  const bpm = Math.round(parseFloat(f.bpm));
  const groove = f.groove ? FEELS[norm(String(f.groove).replace(/\(.*\)/, ''))] : null;
  if (f.groove && !groove) warnings.push(`I don’t know the feel “${f.groove}”, so it’s set to rock.`);
  let meter = f.meter ? parseMeter(f.meter) : groove === 'waltz' ? 3 : 4;
  const family = f.family ? SHAPES[norm(f.family)] : null;
  if (f.family && !family) warnings.push(`I don’t know the shapes “${f.family}”, so it starts on triads.`);
  let scale = null;
  if (f.scale) {
    const s = norm(String(f.scale).replace(/^\s*[A-G][#♯b♭]?\s+/, ''));
    scale = SCALES[s] || null;
    if (!scale) warnings.push(`I don’t know the scale “${f.scale}”, so it starts on the best fit.`);
  }
  const sections = [];
  for (const s of f.sections) {
    const prog = progOf(s.prog, key.name, s.name, (w) => warnings.push(w));
    if (prog.replace(/\|/g, '').trim()) sections.push({ name: s.name.slice(0, 30), prog });
  }
  if (!sections.length) return { error: 'There are no chords in it. Each section needs a line like Verse: 1 6m 4 5.' };
  let feel = groove || (meter === 3 ? 'waltz' : 'rock');
  if (meter === 3 && !['waltz', 'none', 'click'].includes(feel)) { warnings.push(`It’s in 3/4, so the band plays a waltz instead of ${GROOVES[feel] || feel}.`); feel = 'waltz'; }
  if (meter === 4 && feel === 'waltz') meter = 3;
  const title = String(f.title || '').trim().slice(0, 80) || 'Untitled song';
  return {
    chart: {
      title, artist: String(f.artist || '').trim().slice(0, 80) || '', key: key.name, minor: key.minor,
      bpm: Number.isFinite(bpm) ? Math.max(40, Math.min(220, bpm)) : 90, meter, beats: meter,
      groove: feel, family: family || 'triadTop', scale: scale || undefined,
      note: String(f.note || '').trim().slice(0, 300) || undefined, sections, from: 'code',
    },
    warnings,
  };
}

// The code for a saved song, to copy or share.
export function spaceCode(c) {
  const lines = [SPACE_CODE_HEADER, `Title: ${c.title}`];
  if (c.artist) lines.push(`Artist: ${c.artist}`);
  lines.push(`Key: ${c.key}${c.minor ? ' minor' : ''}`, `Tempo: ${c.bpm}`);
  if (c.meter === 3) lines.push('Time: 3/4');
  lines.push(`Feel: ${c.groove || 'rock'}`, `Shapes: ${c.family || 'triadTop'}`);
  if (c.scale) lines.push(`Scale: ${c.scale}`);
  if (c.note) lines.push(`Note: ${String(c.note).replace(/\s+/g, ' ')}`);
  for (const s of c.sections || []) {
    const prog = String(s.prog || '').replace(/\s+/g, ' ').trim();
    if (!prog) continue;
    let name = String(s.name || 'Loop').replace(/:/g, '').trim() || 'Loop';
    if (FIELDS[norm(name)]) name += ' part';
    lines.push(`${name}: ${prog}`);
  }
  return lines.join('\n');
}

// What to tell Claude (or any assistant) so it writes a code the app can read.
export const SPACE_CODE_HELP = `Write a Learn the Neck space code for the song or sound I name. Reply with the code in one code block, then one short line on anything you're unsure of. No lyrics.

For a song, use the original recording's key, tempo and chords. For a sound or style ("a dark blues sound", "something like 70s soul in E"), write an original loopable progression that makes that sound, with Title: a short name for the sound and its key, and Artist: Original.

LTN space v1
Title: <song>
Artist: <artist>
Key: <key of the original recording, like G or F♯ minor>
Tempo: <beats per minute of the original>
Time: 3/4   <- only for waltzes and 6/8 songs; leave this line out for 4/4
Feel: <rock, shuffle, slow, swing, funk, two, ballad, waltz, latin or bossa>
Shapes: <open, barre, power, triadTop, triadMid, shell, compact, drop2 or boogie>
Scale: <majpent, minpent, blues, major, minor, dorian, mixolydian or harmminor: what fits for soloing>
Note: <one short line of playing tips, no lyrics>
Intro: <chords>
Verse: <chords>
Chorus: <chords>

Chords are Nashville numbers counted from the key's 1, one number per bar (repeat a number for each bar it lasts). In a minor key count from the minor root (1m ♭3 4m 5 ♭6 ♭7). 2, 3 and 6 are minor unless written with M (2M); write m on other minor chords (1m, 4m, 5m). Add 7, m7, maj7, 9, 13, sus4, dim or m7b5 where the song has them. Put ♭ in front of borrowed chords (♭7, ♭3, ♭6). Add :2 for a chord that lasts two beats. Use | between lines of bars if you like. Write each section once, in the order it's played: no lyrics, no repeat signs.`;
