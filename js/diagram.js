// SVG diagrams: chord boxes, scale boxes and a horizontal neck map.
import { fretWindow, pcAt, STRING_NAME } from './music.js';

export function degClass(label) {
  if (!label) return 'd-x';
  if (label === 'R' || label === '1') return 'd-R';
  if (label === '3' || label === '♭3') return 'd-3';
  if (label === '5') return 'd-5';
  if (label === '♭5' || label === '♯5' || label === '♯4') return 'd-b5';
  if (label === '♭7' || label === '7') return 'd-7';
  return 'd-x';
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// Wrap accidentals so the symbol font draws them.
function labelSpans(text) {
  return esc(text).replace(/([♭♯])/g, '<tspan class="acc">$1</tspan>');
}

// v: voicing from music.js
// opts: labels ('degree'|'note'|'finger'|'none'), lefty, highlight (array of degree labels to ring),
//       focus (array of string indexes to ring), dim (bool: fade the rest), mask (hide labels/colours),
//       reveal (string indexes shown even when masked), frets (min window size), compact
export function chordSVG(v, opts = {}) {
  if (!v) return '<svg viewBox="0 0 200 220" class="chord-svg empty" aria-hidden="true"></svg>';
  const labels = opts.labels || 'degree';
  const win = fretWindow(v.extra ? { frets: [...v.frets, ...v.extra.map((x) => x.fret)] } : v, opts.frets || 4);
  const W = 204, ml = 44, mr = 14, tm = 38, sy = 38;
  const sx = (W - ml - mr) / 5;
  const H = tm + win.size * sy + 12;
  const r = 13.2;
  const col = (s) => ml + (opts.lefty ? 5 - s : s) * sx;
  const rowY = (f) => tm + (f - win.start + 0.5) * sy;
  const hl = new Set(opts.highlight || []);
  const focus = new Set(opts.focus || []);
  const reveal = new Set(opts.reveal || []);
  const ringed = (s) => focus.has(s) || (v.labels[s] && hl.has(v.labels[s]));
  const anyRing = v.frets.some((f, s) => f != null && ringed(s));
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chord-svg" role="img" aria-label="${esc(v.name)} chord diagram">`;
  // frets
  for (let i = 0; i <= win.size; i++) {
    const y = tm + i * sy;
    out += `<line class="fretline" x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}"/>`;
  }
  if (win.nut) out += `<rect class="nut" x="${ml - 1.5}" y="${tm - 5}" width="${W - ml - mr + 3}" height="6" rx="1.5"/>`;
  else out += `<text class="fretnum" x="${ml - 18}" y="${tm + sy * 0.5 + 7}" text-anchor="end">${win.start}</text>`;
  // strings (thicker low strings)
  for (let s = 0; s < 6; s++) {
    const x = col(s);
    out += `<line class="stringline" x1="${x}" x2="${x}" y1="${tm}" y2="${tm + win.size * sy}" style="stroke-width:${(1.9 - s * 0.18).toFixed(2)}"/>`;
  }
  // barre
  if (v.barre && !opts.mask && v.barre.fret >= win.start) {
    const y = rowY(v.barre.fret);
    const x1 = col(v.barre.from), x2 = col(v.barre.to);
    const xa = Math.min(x1, x2), xb = Math.max(x1, x2);
    out += `<rect class="barre" x="${xa - r}" y="${y - r}" width="${xb - xa + 2 * r}" height="${2 * r}" rx="${r}"/>`;
  }
  // muted / open markers
  for (let s = 0; s < 6; s++) {
    const f = v.frets[s];
    const x = col(s);
    if (f == null) {
      out += `<text class="mute" x="${x}" y="${tm - 14}" text-anchor="middle">×</text>`;
    } else if (f === 0) {
      const lab = v.labels[s];
      const masked = opts.mask && !reveal.has(s);
      const cls = masked ? 'd-ghost' : degClass(lab);
      const fade = opts.dim && anyRing && !ringed(s) ? ' faded' : '';
      out += `<g class="open ${cls}${fade}"><circle cx="${x}" cy="${tm - 18}" r="10.5"/>`;
      if (!masked && labels !== 'none') out += `<text x="${x}" y="${tm - 13.6}" text-anchor="middle">${labelSpans(textFor(v, s, labels, true))}</text>`;
      out += '</g>';
      if (!masked && ringed(s)) out += `<circle class="ring" cx="${x}" cy="${tm - 18}" r="15"/>`;
    }
  }
  // dots
  for (let s = 0; s < 6; s++) {
    const f = v.frets[s];
    if (f == null || f === 0) continue;
    const x = col(s), y = rowY(f);
    const masked = opts.mask && !reveal.has(s);
    const cls = masked ? 'd-ghost' : degClass(v.labels[s]);
    const fade = opts.dim && anyRing && !ringed(s) ? ' faded' : '';
    out += `<g class="dot ${cls}${fade}"><circle cx="${x}" cy="${y}" r="${r}"/>`;
    if (!masked && labels !== 'none') out += `<text x="${x}" y="${y + 4.6}" text-anchor="middle">${labelSpans(textFor(v, s, labels))}</text>`;
    out += '</g>';
    if ((!masked || reveal.has(s)) && ringed(s)) out += `<circle class="ring" cx="${x}" cy="${y}" r="${r + 4.5}"/>`;
  }
  // reach notes (like the boogie 6th), drawn dashed
  for (const x of v.extra || []) {
    if (x.fret < win.start || x.fret >= win.start + win.size) continue;
    const xx = col(x.string), y = rowY(x.fret);
    out += `<g class="dot extra ${degClass(x.label)}"><circle cx="${xx}" cy="${y}" r="${r}"/>`;
    if (labels !== 'none') out += `<text x="${xx}" y="${y + 4.6}" text-anchor="middle">${labelSpans(x.label)}</text>`;
    out += '</g>';
  }
  out += '</svg>';
  return out;
}
function textFor(v, s, mode, open) {
  if (mode === 'note') return v.names[s] || '';
  if (mode === 'finger') return open ? '0' : String(v.fingers[s] || '');
  return v.labels[s] || '';
}

// Scale box: pos from music.scalePosition; current = note object to ring
export function scaleSVG(pos, opts = {}) {
  const notes = pos.notes;
  const frets = notes.map((n) => n.fret);
  const lo = Math.min(...frets.filter((f) => f > 0), 99);
  const hi = Math.max(...frets);
  let start = hi <= 5 ? 1 : lo;
  const size = Math.max(4, hi - start + 1);
  const nut = start === 1;
  const W = 204, ml = 44, mr = 14, tm = 38, sy = 36;
  const sx = (W - ml - mr) / 5;
  const H = tm + size * sy + 12;
  const r = 12.5;
  const col = (s) => ml + (opts.lefty ? 5 - s : s) * sx;
  const rowY = (f) => tm + (f - start + 0.5) * sy;
  const curList = Array.isArray(opts.current) ? opts.current : opts.current ? [opts.current] : [];
  const isCur = (n) => curList.some((c) => c && n.string === c.string && n.fret === c.fret);
  let out = `<svg viewBox="0 0 ${W} ${H}" class="chord-svg scale-svg" role="img" aria-label="Scale position">`;
  for (let i = 0; i <= size; i++) out += `<line class="fretline" x1="${ml}" x2="${W - mr}" y1="${tm + i * sy}" y2="${tm + i * sy}"/>`;
  if (nut) out += `<rect class="nut" x="${ml - 1.5}" y="${tm - 5}" width="${W - ml - mr + 3}" height="6" rx="1.5"/>`;
  else out += `<text class="fretnum" x="${ml - 18}" y="${tm + sy * 0.5 + 7}" text-anchor="end">${start}</text>`;
  for (let s = 0; s < 6; s++) {
    const x = col(s);
    out += `<line class="stringline" x1="${x}" x2="${x}" y1="${tm}" y2="${tm + size * sy}" style="stroke-width:${(1.9 - s * 0.18).toFixed(2)}"/>`;
  }
  for (const n of notes) {
    const x = col(n.string);
    const open = n.fret === 0;
    const y = open ? tm - 18 : rowY(n.fret);
    const cur = isCur(n);
    const hidden = opts.mask && !cur;
    const cls = hidden ? 'd-ghost' : degClass(String(n.deg));
    const fade = opts.dim && curList.length && !cur ? ' faded' : '';
    out += `<g class="dot ${cls}${fade}${n.oct !== 0 ? ' alt-oct' : ''}"><circle cx="${x}" cy="${y}" r="${open ? 10.5 : r}"/>`;
    if (!hidden && opts.labels !== 'none') out += `<text x="${x}" y="${y + 4.4}" text-anchor="middle">${opts.labels === 'note' ? labelSpans(n.name || '') : n.deg}</text>`;
    out += '</g>';
    if (cur) out += `<circle class="ring" cx="${x}" cy="${y}" r="${(open ? 10.5 : r) + 4.5}"/>`;
  }
  out += '</svg>';
  return out;
}

// Horizontal neck: high E on top, like tab. notes: [{string, fret, label, cls, ring, faded}]
// cls can include 'small' (a quiet scale dot), 'outside' (dashed: a chord note outside the scale), 'extra',
// 'ghost' (an outline: the next chord's shape). bend: true adds a small arrow (a blue note to bend up).
export function neckSVG(opts = {}) {
  const from = opts.from ?? 0, to = opts.to ?? 15;
  const ml = 34, mt = 22, sy = 26, H = mt + 5 * sy + 40;
  const fw = (f) => 64 - (f - from) * 0.9;
  const xs = [ml + 28];
  for (let f = from + 1; f <= to; f++) xs.push(xs[xs.length - 1] + fw(f));
  const W = xs[xs.length - 1] + 18;
  const L = !!opts.lefty;
  const X = (x) => (L ? W - x : x);
  const yOf = (s) => mt + (5 - s) * sy;
  const xMid = (f) => (f === from ? (from === 0 ? ml + 10 : xs[0] - 12) : (xs[f - from - 1] + xs[f - from]) / 2);
  let out = `<svg viewBox="0 0 ${W.toFixed(0)} ${H}" class="neck-svg" style="max-width:${Math.round(W * 1.5)}px" role="img" aria-label="Fretboard, frets ${from} to ${to}">`;
  const bx1 = X(xs[0]), bx2 = X(xs[xs.length - 1]);
  out += `<rect class="board" x="${Math.min(bx1, bx2)}" y="${mt - 8}" width="${Math.abs(bx2 - bx1)}" height="${5 * sy + 16}" rx="3"/>`;
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    if (f <= from || f > to) continue;
    const x = X(xMid(f));
    if (f === 12) out += `<circle class="inlay" cx="${x}" cy="${mt + 1.5 * sy}" r="5"/><circle class="inlay" cx="${x}" cy="${mt + 3.5 * sy}" r="5"/>`;
    else out += `<circle class="inlay" cx="${x}" cy="${mt + 2.5 * sy}" r="5"/>`;
  }
  xs.forEach((x0, i) => {
    const f = from + i;
    out += `<line class="${f === 0 ? 'nutline' : 'fretwire'}" x1="${X(x0)}" x2="${X(x0)}" y1="${mt - 8}" y2="${mt + 5 * sy + 8}"/>`;
    if (f > 0 && f > from) out += `<text class="fretno" x="${X(xMid(f))}" y="${H - 8}" text-anchor="middle">${f}</text>`;
  });
  for (let s = 0; s < 6; s++) {
    out += `<line class="stringline" x1="${X(ml)}" x2="${X(W - 10)}" y1="${yOf(s)}" y2="${yOf(s)}" style="stroke-width:${(1.8 - s * 0.17).toFixed(2)}"/>`;
    out += `<text class="strname" x="${L ? W - ml + 12 : ml - 12}" y="${yOf(s) + 4}" text-anchor="${L ? 'start' : 'end'}">${['E', 'A', 'D', 'G', 'B', 'e'][s]}</text>`;
  }
  for (const nt of opts.notes || []) {
    if (nt.fret < from || nt.fret > to) continue;
    const x = X(xMid(nt.fret)), y = yOf(nt.string);
    const cls = nt.cls || degClass(nt.label);
    const small = /\bsmall\b/.test(cls);
    const r = small ? 6 : 10.5;
    out += `<g class="dot ${cls}${nt.faded ? ' faded' : ''}" data-s="${nt.string}" data-f="${nt.fret}"><circle cx="${x}" cy="${y}" r="${r}"/>`;
    if (nt.label && !small) out += `<text x="${x}" y="${y + 4}" text-anchor="middle">${labelSpans(nt.label)}</text>`;
    out += '</g>';
    if (nt.ring) out += `<circle class="ring" cx="${x}" cy="${y}" r="14.5"/>`;
    // A blue note: a small arrow up and toward the next fret says "bend me up".
    if (nt.bend) { const ax = x + (L ? -9 : 9), ay = y - 18; out += `<path class="bend-mark" d="M${ax} ${ay} L${ax + 4.5} ${ay + 7} L${ax - 4.5} ${ay + 7} Z"/>`; }
  }
  out += '</svg>';
  return out;
}

// Words for where a degree sits inside a voicing, e.g. "3rd string, 1 fret above the root".
export function whereInShape(v, label) {
  const spots = [];
  v.frets.forEach((f, s) => {
    if (f == null || v.labels[s] !== label) return;
    const off = f - v.rootFret;
    const rel = off === 0 ? 'at the root fret' : off > 0 ? `${off} fret${off > 1 ? 's' : ''} up` : `${-off} fret${off < -1 ? 's' : ''} down`;
    spots.push(`${STRING_NAME[s]} string, ${rel}`);
  });
  return spots.join(', or ');
}

export function pcOfDot(s, f) { return pcAt(s, f); }
