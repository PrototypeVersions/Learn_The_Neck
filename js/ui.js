// Small DOM and formatting helpers shared by the screens and engines.
import { numberHTML, STRING_NAME, homeFret, keyOf } from './music.js';
import { chordSVG, whereInShape } from './diagram.js';

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
export function acc(s) { return esc(s).replace(/([♭♯])/g, '<span class="acc">$1</span>'); }
export function frag(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; }
export function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export function keyName(key, minor) {
  return keyOf(key).name + (minor ? ' minor' : '');
}
// "Key of G. The 1 is on the 6th string, fret 3."
export function keyLineHTML(key, home, minor = false) {
  const n = homeFret(key, home);
  const one = minor ? '1m' : '1';
  return `Key of <b>${acc(keyName(key, minor))}</b>. The ${one} is on the ${STRING_NAME[home === '5' ? 1 : 0]} string, fret ${n}.`;
}
export function keySay(key, home, minor = false) {
  return `Key of ${keyName(key, minor)}. One on the ${home === '5' ? 'five' : 'six'} string.`;
}

// A chord card: big number, diagram, name and where it sits. Tap to hear it.
export function chordCard(v, o = {}) {
  if (!v) return '<figure class="cc cc-empty"></figure>';
  const size = o.size || 'md';
  const svg = chordSVG(v, { labels: o.labels, lefty: o.lefty, highlight: o.highlight, focus: o.focus, dim: o.dim, mask: o.mask, reveal: o.reveal });
  const where = v.family === 'open' ? 'open position' : v.rootFret === 0 ? `${STRING_NAME[v.rootString]}-string root, open` : `${STRING_NAME[v.rootString]}-string root, fret ${v.rootFret}`;
  const num = o.num === false ? '' : `<div class="cc-num">${numberHTML(v.chord)}</div>`;
  const tag = o.tag ? `<span class="cc-tag">${esc(o.tag)}</span>` : '';
  return `<figure class="cc cc-${size}${o.cls ? ' ' + o.cls : ''}" data-strum='${JSON.stringify(v.sounding)}' title="Tap to hear it">
    ${num}<div class="cc-svg">${svg}</div>
    <figcaption><b class="cc-name">${acc(v.name)}</b>${o.where === false ? '' : `<span class="cc-where">${esc(where)}</span>`}${tag}</figcaption>
  </figure>`;
}
export function aimHTML(v, toneLabel) {
  const lab = v.labels.includes(toneLabel) ? toneLabel : toneLabel === '3' && v.labels.includes('♭3') ? '♭3' : toneLabel;
  const s = v.labels.findIndex((l) => l === lab);
  if (s < 0) return '';
  return `Aim for the <b>${acc(lab)}</b>: <b>${acc(v.names[s])}</b>, ${esc(whereInShape(v, lab))}`;
}

export function toast(msg, ms = 2600) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

export function ago(ts) {
  if (!ts) return '';
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d} days ago`;
  if (d < 14) return 'last week';
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    let okc = false; try { okc = document.execCommand('copy'); } catch (er) { okc = false; }
    ta.remove(); return okc;
  }
}
