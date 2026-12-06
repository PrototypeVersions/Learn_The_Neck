// Progress and settings, saved in this browser. Backup to a file or a copy-paste code.
const KEY = 'learn-the-neck:v1';

export const DEFAULTS = () => ({
  v: 1,
  created: Date.now(),
  updated: Date.now(),
  settings: {
    theme: 'auto', voice: 'voice', voiceName: '',
    vol: { voice: 85, chime: 55, band: 60, click: 55, guitar: 70 },
    labels: 'degree', lefty: false, autoNext: true, wake: true, countIn: true,
    styles: { rock: true, blues: true, jazz: true, funk: true, soul: true, metal: false },
  },
  spaces: {}, // id -> { sec, plays, last, known, src, key, family }
  sessions: {}, // from the old lessons; kept so old backups still load
  checks: {}, // fret -> time ticked
  next: { code: '1.1', note: '' },
  resume: null, // { code, step, left, at }
  log: [], // { at, code, min, rating, note }
  charts: [], // { id, title, key, bpm, beats, groove, sections: [{ name, prog }], updated }
  phrases: [], // { at, key, home, notes }
  songId: null,
  tools: {},
  days: {}, // 'YYYY-MM-DD' -> minutes
});

let state = null;
let saveTimer = null;
const listeners = new Set();

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  const out = { ...base, ...saved };
  out.settings = { ...base.settings, ...(saved.settings || {}) };
  out.settings.vol = { ...base.settings.vol, ...((saved.settings || {}).vol || {}) };
  out.settings.styles = { ...base.settings.styles, ...((saved.settings || {}).styles || {}) };
  out.next = { ...base.next, ...(saved.next || {}) };
  for (const k of ['spaces', 'sessions', 'checks', 'tools', 'days']) out[k] = { ...(saved[k] || {}) };
  for (const k of ['log', 'charts', 'phrases']) out[k] = Array.isArray(saved[k]) ? saved[k] : [];
  return out;
}

export function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  state = merge(DEFAULTS(), saved);
  return state;
}
export function get() { return state || load(); }
export function save(now = false) {
  if (!state) return;
  state.updated = Date.now();
  clearTimeout(saveTimer);
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
    listeners.forEach((f) => f(state));
  };
  if (now) write(); else saveTimer = setTimeout(write, 200);
}
export function update(fn) { fn(get()); save(); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Ask the browser not to clear our storage when space is low.
export async function askPersist() {
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch (e) { /* not supported */ }
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function addMinutes(min) {
  const s = get();
  const k = dayKey();
  s.days[k] = Math.round(((s.days[k] || 0) + min) * 10) / 10;
}

export function streak() {
  const s = get();
  let n = 0;
  const d = new Date();
  if (!s.days[dayKey(d)]) d.setDate(d.getDate() - 1); // today not played yet: count from yesterday
  while (s.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function totals() {
  const s = get();
  const minutes = Object.values(s.days).reduce((a, b) => a + b, 0);
  const sessions = s.log.length;
  return { minutes: Math.round(minutes), sessions };
}

// ---------- backup ----------
export function exportJSON() { return JSON.stringify(get(), null, 1); }
export function importJSON(text) {
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object' || !data.settings || !(data.spaces || data.sessions)) throw new Error('This file isn’t a Learn the Neck backup.');
  state = merge(DEFAULTS(), data);
  save(true);
  return state;
}

const b64u = {
  enc(bytes) { let s = ''; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(str) { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, (c) => c.charCodeAt(0)); },
};
async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}
// Short code that carries your progress to another device.
export async function transferCode() {
  const s = get();
  const slim = { ...s, resume: null, log: s.log.slice(-300) };
  const bytes = new TextEncoder().encode(JSON.stringify(slim));
  if (typeof CompressionStream !== 'undefined') return 'LTN1.' + b64u.enc(await pipe(bytes, new CompressionStream('deflate-raw')));
  return 'LTN0.' + b64u.enc(bytes);
}
export async function readTransferCode(code) {
  const c = String(code).trim().replace(/\s+/g, '');
  let bytes;
  if (c.startsWith('LTN1.')) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser can’t read compressed codes. Use a backup file instead.');
    bytes = await pipe(b64u.dec(c.slice(5)), new DecompressionStream('deflate-raw'));
  } else if (c.startsWith('LTN0.')) bytes = b64u.dec(c.slice(5));
  else throw new Error('That doesn’t look like a progress code. It should start with LTN.');
  return importJSON(new TextDecoder().decode(bytes));
}
