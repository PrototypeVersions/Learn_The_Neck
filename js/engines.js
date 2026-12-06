// Engines for the tools: the band (the base for the playground), riffs, scale maps and the note finder.
// Nothing here is timed: every engine waits for you to press Play.
import * as M from './music.js';
import { neckSVG, whereInShape, degClass } from './diagram.js';
import * as A from './audio.js';
import { Listener } from './pitch.js';
import { LOOPS, SONGS, RIFFS, GROOVES } from './songs.js';
import { $$, esc, acc, pick, shuffle, chordCard, aimHTML, keyName } from './ui.js';

const QSAY = { maj: 'major', min: 'minor', '7': 'seven', m7: 'minor seven', maj7: 'major seven', '9': 'nine', '13': 'thirteen', m7b5: 'half diminished', dim: 'diminished', sus4: 'sus four', sus2: 'sus two', '6': 'six', '5': 'five', '7#9': 'seven sharp nine', m9: 'minor nine' };
const STR = M.STRING_NAME;

function spokenChord(key, c) {
  const root = M.chordRoot(key, c).name;
  const q = QSAY[c.quality];
  return `${root}${q && q !== 'major' && q !== 'five' ? ' ' + q : q === 'five' ? ' five' : ''}`;
}
export function voice(key, c, step, zone, tonic = null) {
  return M.placeChord(key, c, {
    family: step.family || 'barre', zone: zone ?? step.zone ?? 5, home: step.home || 'auto',
    anchor: step.anchor ?? null, tonic, anchorTonic: step.anchorTonic !== false, barreZone: step.barreZone ?? null,
  });
}
export function window5(lo, hi, min = 5) {
  let from = Math.max(0, lo - 1), to = Math.max(hi + 1, from + min);
  if (to > 22) { to = 22; from = Math.max(0, to - min); }
  return { from, to };
}
const playBtn = (label = 'Play') => `<button class="btn primary play-btn" type="button" data-a="toggle" aria-pressed="false">${label}</button>`;
const tempoCtl = () => '<div class="stepper" role="group" aria-label="Tempo"><button class="btn icon" data-a="slower" aria-label="Slower" type="button">−</button><span class="val bpm"></span><button class="btn icon" data-a="faster" aria-label="Faster" type="button">+</button></div>';

class Engine {
  constructor(el, step, ctx = {}) {
    this.el = el; this.step = step; this.ctx = ctx;
    const st = ctx.settings || {};
    this.labels = st.labels || 'degree'; this.lefty = !!st.lefty; this.countIn = st.countIn !== false;
    this.running = false; this.raf = 0;
  }
  $(sel) { return this.el.querySelector(sel); }
  mount() {}
  get hasTransport() { return false; }
  toggle() { if (this.running) this.stop(); else this.start(); }
  start() { if (this.running) return; A.ensureAudio(); this.running = true; this.setBtn(); this.onStart(); }
  stop() { if (!this.running) { this.onStop(); return; } this.running = false; cancelAnimationFrame(this.raf); this.setBtn(); this.onStop(); }
  setBtn() { const b = this.$('[data-a=toggle]'); if (b) { b.textContent = this.running ? 'Stop' : (this.playLabel || 'Play'); b.setAttribute('aria-pressed', String(this.running)); } }
  onStart() {} onStop() {}
  advance() { return false; }
  back() { return false; }
  wire() { const b = this.$('[data-a=toggle]'); if (b) b.onclick = () => this.toggle(); }
}

// ---------------------------------------------------------------- play-along (and the base for jams)
export class PlayEngine extends Engine {
  get hasTransport() { return true; }
  constructor(el, step, ctx) {
    super(el, step, ctx);
    this.compact = !!ctx.compact;
    const chart = step.source === 'chart' ? ctx.chart : null;
    this.noChart = step.source === 'chart' && !chart;
    const loop = step.loop ? LOOPS.find((l) => l.id === step.loop) : null;
    if (chart) {
      this.sets = [{ name: chart.title || 'Your song', sections: (chart.sections || []).filter((s) => (s.prog || '').trim()), dom: !!chart.dom, minor: !!chart.minor, passes: 99 }];
      if (!this.sets[0].sections.length) this.sets = [{ prog: '1 6m 4 5', name: '1–6m–4–5', passes: 99 }];
      this.keys = (step.keyShifts || [0]).map((s) => M.transposeKey(chart.key, s));
      this.bpm = step.bpm || chart.bpm || 80;
      this.groove = step.groove || chart.groove || 'rock';
      this.family = step.family || chart.family || 'barre';
    } else {
      const prog = step.prog || (loop && loop.prog);
      this.sets = step.sets || [{ prog: prog || '1 4 5 1', name: step.name || (loop && loop.title) || '', dom: step.dom, minor: step.minor, passes: 99 }];
      if (this.noChart) this.sets = [{ prog: '1 6m 4 5', name: '1–6m–4–5 (no song saved yet)', passes: 99 }];
      this.keys = step.keys || [step.key || (loop && loop.key) || 'A'];
      this.bpm = step.bpm || (loop && loop.bpm) || 84;
      this.groove = step.groove || (loop && loop.groove) || 'rock';
      this.family = step.family || (loop && loop.family) || 'barre';
    }
    // Beats in a bar: 3 for waltzes (time 3/4), otherwise 4.
    this.meter = step.meter === 3 || (!step.meter && (step.groove || this.groove) === 'waltz') ? 3 : 4;
    this.beats = step.beats || this.meter;
    if (step.shuffleKeys) this.keys = shuffle(this.keys);
    this.zones = step.zones || [step.zone ?? (loop && loop.zone) ?? 5];
    this.zoneIdx = 0;
    this.voicing = step.voicing || 'plain';
    this.rotate = step.rotate || (this.keys.length > 1 ? 'pass' : 'none');
    this.rotateEvery = step.rotateEvery || 1;
    this.bpmStep = step.bpmStep || 0; this.bpmMax = step.bpmMax || 200;
    this.aim3 = !!step.aim3; this.hide = !!step.hide;
    this.parts = { drums: true, bass: true, comp: false, ...(step.band || {}) };
    this.setIdx = 0; this.setPass = 0; this.pass = 0; this.keyIdx = 0;
    this.key = this.keys[0];
    this.events = this.build({});
    this.shown = 0; this.peek = false;
    this.playLabel = 'Play';
  }
  get zone() { return this.zones[this.zoneIdx % this.zones.length]; }
  build({ setIdx = this.setIdx, key = this.key, pass = this.pass, zone = this.zone }) {
    const set = this.sets[setIdx];
    const parts = set.sections ? set.sections : [{ name: null, prog: set.prog }];
    const mode = this.voicing === 'color' || (this.voicing === 'alt' && pass % 2 === 1) ? 'color' : 'plain';
    const evs = [];
    const all = parts.flatMap((p) => M.parseProg(p.prog).chords);
    const t0 = M.tonicOf(all);
    const tonic = t0 ? M.colorChord(t0, { mode, dom: !!set.dom }) : null;
    for (const part of parts) {
      const chords = M.parseProg(part.prog).chords;
      chords.forEach((c, i) => {
        const next = chords[(i + 1) % chords.length];
        const cc = M.colorChord(c, { mode, dom: !!set.dom, country7: !!(set.country7 || this.step.country7), next });
        const v = voice(key, cc, { ...this.step, family: this.family }, zone, tonic);
        evs.push({ c: v.chord, v, beats: c.beats || this.beats, section: i === 0 ? part.name : null });
      });
    }
    if (!evs.length) { const c = M.parseChord('1'); evs.push({ c, v: M.voiceChord(key, c, {}), beats: this.beats }); }
    evs.mode = mode;
    return evs;
  }
  peekNext() {
    const pass = this.pass + 1;
    let setIdx = this.setIdx, setPass = this.setPass + 1;
    if (setPass >= (this.sets[setIdx].passes || 1)) { setIdx = (setIdx + 1) % this.sets.length; setPass = 0; }
    let keyIdx = this.keyIdx;
    if (this.rotate === 'pass' && this.keys.length > 1 && pass % this.rotateEvery === 0) keyIdx = (keyIdx + 1) % this.keys.length;
    const zoneIdx = this.zones.length > 1 ? this.zoneIdx + 1 : this.zoneIdx;
    const key = this.keys[keyIdx];
    const zone = this.zones[zoneIdx % this.zones.length];
    const bpm = Math.min(this.bpmMax, this.bpm + this.bpmStep);
    const events = this.build({ setIdx, key, pass, zone });
    return { pass, setIdx, setPass, keyIdx, zoneIdx, key, bpm, events, keyChanged: key !== this.key, zoneChanged: zone !== this.zone, setChanged: setIdx !== this.setIdx };
  }
  bandToggles() {
    return `<div class="band-parts" role="group" aria-label="Band">
      <label class="chk"><input type="checkbox" data-part="drums"${this.parts.drums ? ' checked' : ''}> Drums</label>
      <label class="chk"><input type="checkbox" data-part="bass"${this.parts.bass ? ' checked' : ''}> Bass</label>
      <label class="chk"><input type="checkbox" data-part="comp"${this.parts.comp ? ' checked' : ''}> Band plays the chords</label></div>`;
  }
  mount() {
    const set = this.sets[this.setIdx];
    this.el.innerHTML = `<div class="eng play${this.compact ? ' compact' : ''}${this.hide ? ' hidden-chart' : ''}">
      <div class="play-head"><p class="keyline"></p><p class="play-meta"><span class="set-name">${esc(set.name || '')}</span> <span class="pass-tag"></span></p></div>
      ${this.noChart ? '<p class="warn">You haven’t saved a song yet, so this plays 1–6m–4–5. Write one under Songs, or in session 12.1.</p>' : ''}
      <div class="pair"><div class="now-slot"></div><div class="next-slot"></div></div>
      <p class="aim-line"></p>
      <div class="beats" aria-hidden="true"></div>
      <div class="grid" aria-label="Chart"></div>
      <div class="eng-tools">${playBtn()}${tempoCtl()}${this.hide ? '<button class="btn ghost" type="button" data-a="peek">Peek</button>' : ''}</div>
      ${this.compact ? '' : this.bandToggles()}</div>`;
    this.wireCommon();
    const pk = this.$('[data-a=peek]');
    if (pk) pk.onclick = () => { this.peek = true; this.showEvent(this.shown, this.events); setTimeout(() => { this.peek = false; this.showEvent(this.shown, this.events); }, 2500); };
    this.renderHead(); this.renderGrid(); this.showEvent(0, this.events, true); this.renderBeats(this.events[0].beats, -1);
  }
  wireCommon() {
    this.wire();
    this.$('[data-a=slower]').onclick = () => this.setBpm(this.bpm - 4);
    this.$('[data-a=faster]').onclick = () => this.setBpm(this.bpm + 4);
    $$('[data-part]', this.el).forEach((cb) => { cb.onchange = () => { this.parts[cb.dataset.part] = cb.checked; }; });
  }
  setBpm(b) { this.bpm = Math.max(36, Math.min(220, b)); if (this.clock) this.clock.setBpm(this.bpm); this.$('.bpm').textContent = `${this.bpm} bpm`; }
  renderHead() {
    const fam = M.FAMILIES[this.family] ? M.FAMILIES[this.family].short : '';
    this.$('.keyline').innerHTML = `Key of <b>${acc(keyName(this.key, this.sets[this.setIdx].minor))}</b>${fam ? `, ${esc(fam)}` : ''}${this.zones.length > 1 || this.step.zone != null ? ` around fret ${this.zone}` : ''}.`;
    this.$('.bpm').textContent = `${this.bpm} bpm`;
    this.$('.set-name').textContent = this.sets[this.setIdx].name || '';
    const tags = [];
    if (this.voicing === 'alt') tags.push(this.events.mode === 'color' ? 'colour round' : 'plain round');
    if (this.pass > 0) tags.push(`round ${this.pass + 1}`);
    this.$('.pass-tag').textContent = tags.join(', ');
  }
  renderGrid() {
    const g = this.$('.grid');
    if (!g) return;
    if (this.hide) { g.innerHTML = '<p class="muted">Chart hidden. Count the bars; the voice calls the changes.</p>'; return; }
    g.innerHTML = this.events.map((e, i) => `${e.section ? `<span class="sec-label">${esc(e.section)}</span>` : ''}<div class="bar" data-i="${i}" style="--span:${Math.min(2, e.beats / 4)}"><span class="bar-num">${M.numberHTML(e.c)}</span><span class="bar-name">${acc(e.v.name)}</span></div>`).join('');
  }
  renderBeats(total, lit) {
    const el = this.$('.beats');
    if (el.childElementCount !== total) el.innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i === 0 ? 'one' : ''}"></i>`).join('');
    [...el.children].forEach((d, i) => d.classList.toggle('on', i === lit));
  }
  showCount(i, total) {
    this.renderBeats(total, i - 1);
    let badge = this.$('.now-slot .count-badge');
    if (!badge) { badge = document.createElement('span'); badge.className = 'count-badge'; this.$('.now-slot').prepend(badge); }
    badge.textContent = i === total ? 'Go' : String(total - i + 1);
  }
  cardFor(ev, size) {
    const hl = this.aim3 ? ['3', '♭3'] : null;
    return chordCard(ev.v, { size, labels: this.labels, lefty: this.lefty, highlight: hl, tag: this.voicing === 'alt' ? (this.events.mode === 'color' ? 'colour' : 'plain') : '' });
  }
  showEvent(i, evs, idle = false) {
    this.shown = i;
    const ev = evs[i];
    const nx = i + 1 < evs.length ? evs[i + 1] : (this.upcoming ? this.upcoming.events[0] : evs[0]);
    const hidden = this.hide && !this.peek;
    this.$('.now-slot').innerHTML = hidden
      ? `<div class="cc cc-xl cc-hidden"><div class="cc-num">${idle ? '' : `Bar ${i + 1}`}</div><div class="q-box" aria-hidden="true">?</div></div>`
      : this.cardFor(ev, this.compact ? 'md' : 'xl');
    this.$('.next-slot').innerHTML = hidden || !nx ? '' : `<p class="next-label">Next</p>${chordCard(nx.v, { size: 'sm', labels: this.labels, lefty: this.lefty, where: false })}`;
    const aim = this.$('.aim-line');
    if (aim) aim.innerHTML = this.aim3 && !hidden ? aimHTML(ev.v, '3') : '';
    $$('.bar', this.el).forEach((b) => b.classList.toggle('on', +b.dataset.i === i && !idle));
    this.onEvent?.(ev, idle);
  }
  onStart() {
    this.clock = new A.Clock({ bpm: this.bpm, schedule: (n, t) => this.schedule(n, t) });
    this.countTotal = this.meter || 4;
    this.sched = { phase: this.countIn ? 'count' : 'play', left: this.countIn ? this.countTotal : 0, ev: this.shown || 0, beat: 0 };
    this.barBeat = 0; this.barIndex = 0;
    if (!this.countIn) A.say(M.numberSay(this.events[this.sched.ev].c));
    this.clock.start(0.25);
  }
  onStop() { if (this.clock) this.clock.stop(); A.quiet(); this.upcoming = null; }
  compNotes(v) {
    const notes = v.sounding.filter((x) => x != null);
    if (v.family === 'power') return notes.slice(0, 2);
    return notes.length > 4 ? notes.slice(-4) : notes;
  }
  schedule(n, t) {
    const S = this.sched, clock = this.clock;
    if (S.phase === 'count') {
      const i = this.countTotal - S.left;
      A.click(t, i === 0);
      clock.at(t, () => this.showCount(i + 1, this.countTotal));
      if (i === this.countTotal - 2) { const ev = this.events[S.ev]; clock.at(t, () => A.say(M.numberSay(ev.c))); }
      S.left--;
      if (S.left <= 0) { S.phase = 'play'; S.beat = 0; this.barBeat = 0; }
      return;
    }
    const evs = this.events;
    const ev = evs[S.ev];
    const b = S.beat;
    const spb = clock.spb;
    const nextEv = S.ev + 1 < evs.length ? evs[S.ev + 1] : evs[0];
    A.grooveBeat(this.groove, t, {
      beatInBar: this.barBeat % (this.meter || 4), barIndex: Math.floor(this.barBeat / (this.meter || 4)), beatInChord: b, chordBeats: ev.beats,
      rootPc: ev.v.rootPc, quality: ev.c.quality, nextRootPc: nextEv.v.rootPc, spb, comp: this.compNotes(ev.v),
    }, this.parts);
    const evIdx = S.ev;
    if (b === 0) clock.at(t, () => { this.showEvent(evIdx, evs); this.renderHead(); });
    clock.at(t, () => this.renderBeats(ev.beats, b));
    const cueAt = ev.beats >= 4 ? ev.beats - 2 : ev.beats - 1;
    if (b === cueAt) {
      const last = S.ev === evs.length - 1;
      if (last && !this.upcoming) this.upcoming = this.peekNext();
      const nx = last ? this.upcoming.events[0] : evs[S.ev + 1];
      const slow = ev.beats * spb >= 1.6;
      const differs = M.numberText(nx.c) !== M.numberText(ev.c);
      if (last && this.upcoming.keyChanged) clock.at(t, () => A.say(`Key of ${keyName(this.upcoming.key)}.`));
      else if (last && this.upcoming.zoneChanged) clock.at(t, () => A.say(`Move to fret ${this.zones[this.upcoming.zoneIdx % this.zones.length]}.`));
      else if (this.cues !== false && ((slow && differs) || (last && this.upcoming.setChanged))) clock.at(t, () => A.say(M.numberSay(nx.c)));
    }
    S.beat++; this.barBeat++;
    if (S.beat >= ev.beats) {
      S.beat = 0; S.ev++;
      if (S.ev >= evs.length) this.endPass();
    }
  }
  endPass() {
    const nx = this.upcoming || this.peekNext();
    this.upcoming = null;
    const moved = nx.keyChanged || nx.zoneChanged;
    Object.assign(this, { pass: nx.pass, setIdx: nx.setIdx, setPass: nx.setPass, keyIdx: nx.keyIdx, zoneIdx: nx.zoneIdx, key: nx.key });
    if (nx.bpm !== this.bpm) { this.bpm = nx.bpm; this.clock.setBpm(this.bpm); }
    this.events = nx.events;
    this.sched.ev = 0;
    const t = this.clock.next;
    this.clock.at(t, () => { this.renderHead(); this.renderGrid(); this.onPassChange?.(); });
    if (moved) {
      this.sched.phase = 'count'; this.sched.left = this.countTotal;
      this.clock.at(t, () => this.showEvent(0, this.events, true));
    }
  }
}

// ---------------------------------------------------------------- riff: tab with playback
export class RiffEngine extends Engine {
  get hasTransport() { return true; }
  constructor(el, step, ctx) {
    super(el, step, ctx);
    this.riff = RIFFS[step.riff] || Object.values(RIFFS)[0];
    this.key = step.key || this.riff.key;
    this.bpm = step.bpm || this.riff.bpm;
    this.withDrums = false;
    this.load();
  }
  load() {
    const base = M.parseTab(this.riff.tab);
    const min = Math.min(...base.events.flatMap((e) => (e.notes || []).map((n) => n.fret)));
    const shift = this.key === this.riff.key ? 0 : M.riffShift(this.riff.key, this.key, min);
    this.tab = M.parseTab(this.riff.tab, shift);
    const frets = this.tab.events.flatMap((e) => (e.notes || []).map((n) => n.fret));
    this.lo = Math.min(...frets); this.hi = Math.max(...frets);
    this.tonic = M.keyOf(this.key).tonic.pc;
  }
  mount() {
    const r = this.riff;
    this.el.innerHTML = `<div class="eng riff">
      <div class="riff-head"><p class="riff-title"><b>${esc(r.title)}</b> <span class="muted">in ${acc(keyName(this.key))}${r.swing ? ', swung' : ''}</span></p></div>
      <div class="tab-wrap"><div class="tab"></div></div>
      <div class="neck-wrap"><div class="riff-neck"></div></div>
      <ul class="tips">${(r.tips || []).map((t) => `<li>${acc(t)}</li>`).join('')}</ul>
      <div class="eng-tools">${playBtn()}${tempoCtl()}
        <label class="chk"><input type="checkbox" data-a="drums"> With drums</label>
        <label class="chk"><input type="checkbox" data-a="hear" checked> Hear the riff</label>
      </div></div>`;
    this.hear = true;
    this.wire();
    this.$('[data-a=slower]').onclick = () => this.setBpm(this.bpm - 6);
    this.$('[data-a=faster]').onclick = () => this.setBpm(this.bpm + 6);
    this.$('[data-a=drums]').onchange = (e) => { this.withDrums = e.target.checked; };
    this.$('[data-a=hear]').onchange = (e) => { this.hear = e.target.checked; };
    this.setBpm(this.bpm);
    this.drawTab(-1); this.drawNeck(-1);
  }
  setBpm(b) { this.bpm = Math.max(30, Math.min(220, b)); if (this.clock) this.clock.setBpm(this.bpm); const el = this.$('.bpm'); if (el) el.textContent = `${this.bpm} bpm`; }
  label(pc) { return M.degreeLabel(this.key, pc).replace(/^1$/, 'R'); }
  drawTab(cur) {
    const ev = this.tab.events;
    let x = 40;
    const cols = ev.map((e) => { const c = { x, e }; x += Math.max(24, e.beats * 52); return c; });
    const W = x + 12, top = 22, gap = 17, H = top + gap * 5 + 34;
    let svg = `<svg class="tab-svg" viewBox="0 0 ${W.toFixed(0)} ${H}" role="img" aria-label="Tab, ${esc(this.riff.title)}">`;
    ['e', 'B', 'G', 'D', 'A', 'E'].forEach((n, s) => { svg += `<text class="tabstr" x="12" y="${top + s * gap + 4}" text-anchor="middle">${n}</text>`; });
    for (let s = 0; s < 6; s++) svg += `<line class="tabline" x1="24" x2="${W - 6}" y1="${top + s * gap}" y2="${top + s * gap}"/>`;
    // beat ticks
    let beatAt = 0;
    cols.forEach((c) => { if (Math.abs(c.e.at - Math.round(c.e.at)) < 1e-6 && Math.round(c.e.at) % 4 === 0 && c.e.at > 0) svg += `<line class="barline" x1="${c.x - 8}" x2="${c.x - 8}" y1="${top}" y2="${top + gap * 5}"/>`; beatAt += c.e.beats; });
    cols.forEach((c, i) => {
      const e = c.e;
      const on = i === cur ? ' on' : '';
      if (e.rest) { svg += `<text class="tabrest${on}" x="${c.x}" y="${top + gap * 2.5 + 4}" text-anchor="middle">–</text>`; return; }
      if (e.mute) { for (const s of [2, 3, 4]) svg += `<text class="tabnum mute${on}" x="${c.x}" y="${top + s * gap + 4}" text-anchor="middle">x</text>`; return; }
      for (const n of e.notes) {
        const y = top + (5 - n.string) * gap;
        svg += `<rect class="tabbg${on}" x="${c.x - 9}" y="${y - 8}" width="18" height="16" rx="3"/><text class="tabnum${on}" x="${c.x}" y="${y + 4.5}" text-anchor="middle">${n.fret}</text>`;
      }
      const yTop = top + (5 - Math.max(...e.notes.map((n) => n.string))) * gap;
      const modTxt = { b: 'bend', b1: '½', h: 'h', p: 'p', '/': '/', '~': '~' }[e.mod];
      if (modTxt) svg += `<text class="tabmod" x="${c.x + 11}" y="${yTop - 9}">${modTxt}</text>`;
      if (e.pm) svg += `<text class="tabpm" x="${c.x}" y="${H - 8}" text-anchor="middle">PM</text>`;
    });
    svg += '</svg>';
    this.$('.tab').innerHTML = svg;
  }
  drawNeck(cur) {
    const seen = new Map();
    this.tab.events.forEach((e, i) => (e.notes || []).forEach((n) => {
      const id = n.string + ':' + n.fret;
      const lab = this.label(M.pcAt(n.string, n.fret));
      const ring = i === cur;
      if (!seen.has(id) || ring) seen.set(id, { string: n.string, fret: n.fret, label: lab, cls: degClass(lab === 'R' ? 'R' : lab), ring, faded: cur >= 0 && !ring });
    }));
    const w = window5(this.lo, this.hi, 5);
    this.$('.riff-neck').innerHTML = neckSVG({ lefty: this.lefty, from: w.from, to: w.to, notes: [...seen.values()] });
  }
  onStart() {
    this.clock = new A.Clock({ bpm: this.bpm, schedule: (n, t) => this.schedule(n, t) });
    this.beat = -4; // one bar count-in
    this.clock.start(0.25);
  }
  onStop() { if (this.clock) this.clock.stop(); this.drawTab(-1); this.drawNeck(-1); }
  swingAt(at) {
    if (!this.riff.swing) return at;
    const whole = Math.floor(at), frac = at - whole;
    if (Math.abs(frac - 0.5) < 1e-6) return whole + 2 / 3;
    return at;
  }
  schedule(n, t) {
    const spb = this.clock.spb;
    if (this.beat < 0) { A.click(t, this.beat === -4); this.beat++; return; }
    const u = this.beat;
    if (this.withDrums) A.grooveBeat(this.riff.groove || 'rock', t, { beatInBar: u % 4, barIndex: Math.floor(u / 4), beatInChord: u % 4, chordBeats: 4, rootPc: this.tonic, quality: 'maj', spb }, { drums: true, bass: false });
    else A.click(t, u % 4 === 0);
    this.tab.events.forEach((e, i) => {
      if (e.at >= u && e.at < u + 1) {
        const time = t + (this.swingAt(e.at) - u) * spb;
        const dur = e.beats * spb * 0.95;
        if (this.hear && e.notes && e.notes.length) {
          e.notes.forEach((nt, k) => A.pluck(M.midiAt(nt.string, nt.fret), time + k * 0.008, e.pm ? 0.9 : 0.85, dur, { pm: e.pm, drive: !!this.riff.drive, bend: e.mod === 'b' ? 2 : e.mod === 'b1' ? 1 : 0 }));
        } else if (this.hear && e.mute) A.scratch(time, 0.8, !!this.riff.drive);
        this.clock.at(time, () => { this.drawTab(i); this.drawNeck(i); });
      }
    });
    this.beat++;
    if (this.beat >= this.tab.length) this.beat = 0;
  }
}

// ---------------------------------------------------------------- map: a scale position, played up and down
export class MapEngine extends Engine {
  get hasTransport() { return true; }
  constructor(el, step, ctx) {
    super(el, step, ctx);
    this.key = step.key || 'A';
    this.scale = step.scale || 'minpent';
    this.bpm = step.bpm || 80;
    this.hear = true;
    this.labelMode = 'degree';
    this.build();
  }
  build() {
    const st = this.step;
    if (st.diagonal) {
      const up = M.diagonalRun(this.key, this.scale, st.diagonal);
      this.pos = M.positionFor({ key: this.key, scale: this.scale, boxes: st.diagonal });
      this.seq = [...up, ...up.slice(0, -1).reverse()];
    } else {
      this.pos = M.positionFor({ key: this.key, scale: this.scale, box: st.box, boxes: st.boxes, window: st.window, neck: st.neck, minFret: st.minFret || 0 });
      const up = [...this.pos.notes].sort((a, b) => a.midi - b.midi || a.fret - b.fret);
      const uniq = up.filter((n, i) => i === 0 || n.midi !== up[i - 1].midi);
      this.seq = [...uniq, ...uniq.slice(0, -1).reverse()];
    }
    this.w = st.neck ? { from: 0, to: 17 } : window5(this.pos.lo, this.pos.hi, 5);
  }
  mount() {
    const sc = M.SCALES[this.scale];
    const where = this.step.diagonal ? `climbing through boxes ${this.step.diagonal.join(', ')}` : this.step.neck ? 'across the whole neck' : this.step.window ? `frets ${this.step.window[0]}–${this.step.window[1]}` : this.step.boxes ? `boxes ${this.step.boxes.join(' and ')}` : `box ${this.pos.box}`;
    this.el.innerHTML = `<div class="eng map">
      <p class="keyline"><b>${acc(keyName(this.key))} ${esc(M.scaleWord(this.scale))}</b>, ${esc(where)}, frets ${this.pos.lo}–${this.pos.hi}.</p>
      <div class="neck-wrap"><div class="map-neck"></div></div>
      <p class="map-now muted">The red dots are the root, ${acc(M.spellLabel(keyName(this.key), '1'))}. Press Play to hear the shape up and down, one note per click.</p>
      <div class="eng-tools">${playBtn()}${tempoCtl()}
        <div class="seg" role="group" aria-label="Dot labels"><button type="button" data-l="degree">Degrees</button><button type="button" data-l="note">Note names</button></div>
        <label class="chk"><input type="checkbox" data-a="hear" checked> Hear it</label>
      </div></div>`;
    this.wire();
    this.$('[data-a=slower]').onclick = () => this.setBpm(this.bpm - 6);
    this.$('[data-a=faster]').onclick = () => this.setBpm(this.bpm + 6);
    this.$('[data-a=hear]').onchange = (e) => { this.hear = e.target.checked; };
    $$('[data-l]', this.el).forEach((b) => { b.onclick = () => { this.labelMode = b.dataset.l; this.renderSeg(); this.draw(this.cur ?? -1); }; });
    this.renderSeg(); this.setBpm(this.bpm); this.draw(-1);
  }
  renderSeg() { $$('[data-l]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === this.labelMode))); }
  setBpm(b) { this.bpm = Math.max(30, Math.min(220, b)); if (this.clock) this.clock.setBpm(this.bpm); const el = this.$('.bpm'); if (el) el.textContent = `${this.bpm} bpm`; }
  draw(i) {
    this.cur = i;
    const c = this.seq[i];
    const notes = this.pos.notes.map((n) => ({
      string: n.string, fret: n.fret, label: this.labelMode === 'note' ? n.name : n.label,
      cls: degClass(n.label) + (n.added ? ' blue-note' : ''), ring: c && c.string === n.string && c.fret === n.fret, faded: !!c && !(c.string === n.string && c.fret === n.fret),
    }));
    this.$('.map-neck').innerHTML = neckSVG({ lefty: this.lefty, from: this.w.from, to: this.w.to, notes });
    if (c) this.$('.map-now').innerHTML = `<b>${acc(c.label)}</b> (${acc(c.name)}): ${STR[c.string]} string, fret ${c.fret}`;
  }
  onStart() {
    this.clock = new A.Clock({ bpm: this.bpm, schedule: (n, t) => {
      if (this.k == null) this.k = -4;
      if (this.k < 0) { A.click(t, this.k === -4); this.k++; return; }
      const i = this.k % (this.seq.length + 2);
      A.click(t, i === 0);
      if (i < this.seq.length) {
        const n = this.seq[i];
        if (this.hear) A.pluck(n.midi, t, 0.85, this.clock.spb * 0.9);
        this.clock.at(t, () => this.draw(i));
      } else this.clock.at(t, () => this.draw(-1));
      this.k++;
    } });
    this.k = -4;
    this.clock.start(0.25);
  }
  onStop() { if (this.clock) this.clock.stop(); this.k = null; this.draw(-1); }
}

// ---------------------------------------------------------------- find: play a note (microphone optional)
export class FindEngine extends Engine {
  get hasTransport() { return true; }
  constructor(el, step, ctx) {
    super(el, step, ctx);
    this.mode = step.mode || 'tone';
    this.keys = step.keys || [step.key || 'A'];
    this.chords = step.chords || ['1⁷'];
    this.tones = step.tones || ['3'];
    this.notes = step.notes || ['E', 'F', 'G', 'A', 'B', 'C', 'D'];
    this.strings = step.strings || [0, 1];
    this.found = 0; this.times = []; this.lastQ = null; this.mic = null; this.quietUntil = 0;
    this.playLabel = 'Start';
  }
  mount() {
    this.el.innerHTML = `<div class="eng find">
      <div class="find-q"><p class="find-ask">Press Start for the first note.</p></div>
      <div class="find-stage"></div>
      <p class="find-where"></p>
      <div class="eng-tools">${playBtn(this.playLabel)}
        <button class="btn" type="button" data-a="mic" aria-pressed="false">Listen with the microphone</button>
        <button class="btn ghost" type="button" data-a="show">Show me</button>
        <button class="btn ghost" type="button" data-a="next">Next</button>
        <span class="score muted"></span>
      </div>
      <p class="mic-status muted"></p></div>`;
    this.wire();
    this.$('[data-a=mic]').onclick = () => this.toggleMic();
    this.$('[data-a=show]').onclick = () => this.reveal(false);
    this.$('[data-a=next]').onclick = () => { if (!this.running) this.start(); else this.newPrompt(); };
    this.$('.mic-status').textContent = Listener.supported() ? 'With the microphone on, the app hears the note and moves on by itself. Without it, play the note and press Show me.' : 'This browser can’t use the microphone here. Play the note, then press Show me.';
  }
  renderScore() {
    const avg = this.times.length ? (this.times.reduce((a, b) => a + b, 0) / this.times.length / 1000).toFixed(1) : null;
    this.$('.score').textContent = this.found ? `Found ${this.found}${avg ? `, ${avg} s on average` : ''}` : '';
  }
  async toggleMic() {
    const btn = this.$('[data-a=mic]');
    if (this.mic) { this.mic.stop(); this.mic = null; btn.textContent = 'Listen with the microphone'; btn.setAttribute('aria-pressed', 'false'); this.$('.mic-status').textContent = 'Microphone off.'; return; }
    try {
      this.mic = new Listener((p) => this.onPitch(p));
      await this.mic.start();
      btn.textContent = 'Stop listening'; btn.setAttribute('aria-pressed', 'true');
      this.$('.mic-status').textContent = 'Listening. If you play through an amp with headphones, the mic can’t hear you; use Show me instead.';
      if (!this.running) this.start();
    } catch (e) {
      this.mic = null;
      this.$('.mic-status').textContent = 'The microphone isn’t available (permission was blocked or there’s no mic). Use Show me instead.';
    }
  }
  newPrompt() {
    clearTimeout(this.nextT);
    this.done = false;
    if (this.mode === 'note') {
      let q;
      for (let tries = 0; tries < 8; tries++) { q = { note: pick(this.notes), string: pick(this.strings) }; if (q.note + q.string !== this.lastQ) break; }
      this.lastQ = q.note + q.string;
      const pc = M.parseNote(q.note).pc;
      const fret = M.mod(pc - M.OPEN_PC[q.string]);
      this.target = { pc, spots: [{ string: q.string, fret }, ...(fret + 12 <= 15 ? [{ string: q.string, fret: fret + 12 }] : [])], name: q.note, string: q.string };
      this.$('.find-ask').innerHTML = `Find <b>${acc(q.note)}</b> on the <b>${STR[q.string]}</b> string`;
      this.$('.find-stage').innerHTML = neckSVG({ lefty: this.lefty, from: 0, to: 15, notes: [] });
      A.say(`${q.note} on the ${M.STRING_WORD[q.string]} string.`);
    } else {
      const key = pick(this.keys);
      let tok = pick(this.chords.filter((c) => c + key !== this.lastQ));
      if (!tok) tok = pick(this.chords);
      this.lastQ = tok + key;
      const c = M.parseChord(tok);
      const v = voice(key, c, this.step, null, M.tonicOf(this.chords.map((x) => M.parseChord(x))));
      let tone = pick(this.tones);
      const has = (l) => v.labels.includes(l);
      if (tone === '3' && !has('3') && has('♭3')) tone = '♭3';
      if (tone === '♭7' && !has('♭7') && has('7')) tone = '7';
      if (!has(tone)) tone = has('3') ? '3' : has('♭3') ? '♭3' : 'R';
      const strings = v.labels.map((l, i) => (l === tone ? i : -1)).filter((i) => i >= 0);
      this.target = { key, c, v, tone, strings, pc: M.chordTones(key, v.chord).find((t) => t.label === tone).pc };
      this.$('.find-ask').innerHTML = `<span class="find-name">${acc(v.name)}</span>: find the <b>${acc(tone === 'R' ? 'root' : tone)}</b>`;
      this.$('.find-stage').innerHTML = chordCard(v, { size: 'lg', lefty: this.lefty, mask: true, num: false });
      A.say(`${spokenChord(key, v.chord)}. The ${M.degreeSay(tone)}.`);
    }
    this.$('.find-where').textContent = '';
    this.t0 = performance.now();
    this.quietUntil = performance.now() + 1500;
  }
  onPitch(p) {
    if (!this.running || !this.target || this.done) return;
    if (performance.now() < this.quietUntil || A.isSpeaking()) return;
    if (!p) return;
    this.$('.mic-status').innerHTML = `Hearing <b>${acc(M.pcName(p.pc, true))}</b>`;
    if (p.stable && p.pc === this.target.pc) {
      if (this.mode === 'note') {
        const s = this.target.string;
        const okRange = p.midi >= M.OPEN_MIDI[s] - 1 && p.midi <= M.OPEN_MIDI[s] + 16;
        if (!okRange) return;
      }
      this.reveal(true);
    }
  }
  reveal(heard) {
    if (!this.target || this.done) return;
    this.done = true;
    if (this.mode === 'note') {
      const notes = this.target.spots.map((s) => ({ ...s, label: this.target.name, cls: 'd-R', ring: true }));
      this.$('.find-stage').innerHTML = neckSVG({ lefty: this.lefty, from: 0, to: 15, notes });
      this.$('.find-where').innerHTML = `${heard ? '<b class="good">Got it.</b> ' : ''}${acc(this.target.name)} is at fret ${this.target.spots.map((s) => s.fret).join(' and ')} on the ${STR[this.target.string]} string.`;
    } else {
      const { v, tone, strings } = this.target;
      this.$('.find-stage').innerHTML = chordCard(v, { size: 'lg', lefty: this.lefty, mask: true, reveal: strings, focus: strings, num: false });
      this.$('.find-where').innerHTML = `${heard ? '<b class="good">Got it.</b> ' : ''}The ${acc(tone === 'R' ? 'root' : tone)} is <b>${acc(v.names[strings[0]])}</b>: ${esc(whereInShape(v, tone))}.`;
    }
    if (heard) { A.chime('ok'); this.found++; this.times.push(performance.now() - this.t0); this.renderScore(); }
    if (heard || this.mic) this.nextT = setTimeout(() => { if (this.running) this.newPrompt(); }, heard ? 1400 : 3000);
  }
  onStart() { this.newPrompt(); }
  onStop() { clearTimeout(this.nextT); A.quiet(); if (this.mic) { this.mic.stop(); this.mic = null; const b = this.$('[data-a=mic]'); if (b) { b.textContent = 'Listen with the microphone'; b.setAttribute('aria-pressed', 'false'); } } }
  advance() { if (this.running) { this.newPrompt(); return true; } return false; }
}

// ---------------------------------------------------------------- write: charts, phrases, notes
export function newChart(over = {}) {
  return { id: 'c' + Date.now().toString(36), title: 'My song', key: 'A', minor: false, bpm: 84, beats: 4, groove: 'rock', family: 'triadTop', sections: [{ name: 'Verse', prog: '' }, { name: 'Chorus', prog: '' }], updated: Date.now(), ...over };
}
export function chartEditor(el, chart, { onSave, saveLabel = 'Save chart' } = {}) {
  const c = JSON.parse(JSON.stringify(chart));
  const opt = (obj, cur) => Object.entries(obj).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(typeof v === 'string' ? v : v.name)}</option>`).join('');
  el.innerHTML = `<form class="chart-ed" novalidate>
    <label class="field"><span>Title</span><input name="title" value="${esc(c.title)}" maxlength="80"></label>
    <div class="row">
      <label class="field"><span>Key</span><select name="key">${M.KEYS.map((k) => `<option${k === c.key ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="field"><span>Tempo</span><input name="bpm" type="number" inputmode="numeric" min="40" max="220" value="${c.bpm}"></label>
      <label class="field"><span>Feel</span><select name="groove">${opt(GROOVES, c.groove || 'rock')}</select></label>
      <label class="field"><span>Time</span><select name="meter"><option value="4"${c.meter === 3 ? '' : ' selected'}>4/4</option><option value="3"${c.meter === 3 ? ' selected' : ''}>3/4 (waltz)</option></select></label>
      <label class="field"><span>Shapes</span><select name="family">${opt(M.FAMILIES, c.family || 'triadTop')}</select></label>
    </div>
    <div class="row"><label class="chk"><input type="checkbox" name="minor"${c.minor ? ' checked' : ''}> Minor key</label>
      <label class="chk"><input type="checkbox" name="dom"${c.dom ? ' checked' : ''}> Blues (every chord a 7th)</label></div>
    <div class="secs"></div>
    <button type="button" class="btn ghost" data-a="add">Add a section</button>
    <details class="conv"><summary>Know the chord names? Turn them into numbers</summary>
      <div class="row"><input class="conv-in" placeholder="Am G F G" aria-label="Chord names"><button type="button" class="btn ghost" data-a="conv">Convert</button></div>
      <p class="conv-out muted">Uses the key above.</p>
    </details>
    <p class="note muted">One number per bar: 1 to 7. 2, 3 and 6 are minor unless you add M (3M). Add m, 7, m7, maj7, 9 or 13; put ♭ or b in front for ♭7, ♭3 and ♭6; add :2 for a two-beat chord.</p>
    <div class="actions"><button type="submit" class="btn primary">${esc(saveLabel)}</button><span class="saved muted" role="status"></span></div>
  </form>`;
  const f = el.querySelector('form');
  const secs = el.querySelector('.secs');
  const preview = (d, i) => {
    const p = M.parseProg(c.sections[i].prog);
    const key = f.key.value;
    d.querySelector('.sec-preview').innerHTML = (p.errors.length ? `<p class="err">${p.errors.map(esc).join('<br>')}</p>` : '')
      + `<div class="chips">${p.chords.map((ch) => `<span class="chip"><b>${M.numberHTML(ch)}</b> ${acc(M.chordName(key, ch))}${ch.beats ? ` <small>${ch.beats} beats</small>` : ''}</span>`).join('')}</div>`;
  };
  const drawSecs = () => {
    secs.innerHTML = c.sections.map((s, i) => `<div class="sec" data-i="${i}">
      <div class="row"><input class="sec-name" value="${esc(s.name)}" aria-label="Section name" maxlength="30">
      <button type="button" class="btn icon ghost" data-del="${i}" aria-label="Remove this section">×</button></div>
      <textarea class="sec-prog" rows="2" placeholder="1 ♭7 4 1" aria-label="${esc(s.name)} numbers">${esc(s.prog)}</textarea>
      <div class="sec-preview"></div></div>`).join('');
    $$('.sec', secs).forEach((d) => {
      const i = +d.dataset.i;
      d.querySelector('.sec-name').oninput = (e) => { c.sections[i].name = e.target.value; };
      const ta = d.querySelector('.sec-prog');
      ta.oninput = () => { c.sections[i].prog = ta.value; preview(d, i); };
      preview(d, i);
    });
    $$('[data-del]', secs).forEach((b) => { b.onclick = () => { c.sections.splice(+b.dataset.del, 1); drawSecs(); }; });
  };
  f.key.onchange = () => $$('.sec', secs).forEach((d) => preview(d, +d.dataset.i));
  el.querySelector('[data-a=add]').onclick = () => { c.sections.push({ name: c.sections.length === 1 ? 'Chorus' : 'Bridge', prog: '' }); drawSecs(); };
  el.querySelector('[data-a=conv]').onclick = () => {
    const r = M.namesToNumbers(f.key.value, el.querySelector('.conv-in').value);
    const out = el.querySelector('.conv-out');
    out.innerHTML = r.errors.length ? `<span class="err">${r.errors.map(esc).join(' ')}</span>` : `<b>${acc(r.text)}</b> <button type="button" class="btn ghost small" data-a="use">Add to the last section</button>`;
    const use = out.querySelector('[data-a=use]');
    if (use) use.onclick = () => { if (!c.sections.length) c.sections.push({ name: 'Verse', prog: '' }); const last = c.sections[c.sections.length - 1]; last.prog = (last.prog ? last.prog.trim() + ' ' : '') + r.text; drawSecs(); };
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    c.title = f.title.value.trim() || 'My song';
    c.key = f.key.value; c.bpm = Math.max(40, Math.min(220, +f.bpm.value || 84));
    c.groove = f.groove.value; c.family = f.family.value; c.minor = f.minor.checked; c.dom = f.dom.checked; c.meter = +f.meter.value === 3 ? 3 : 4;
    c.sections = c.sections.filter((s) => s.prog.trim() || s.name.trim());
    c.updated = Date.now();
    onSave && onSave(c);
    el.querySelector('.saved').textContent = 'Saved.';
  };
  drawSecs();
}

// ---------------------------------------------------------------- free play, with an optional band
// Styles the player has switched on (Settings). Metal is off unless they turn it on.
export function stylesOn(state) {
  const st = (state && state.settings && state.settings.styles) || {};
  return (g) => (g in st ? !!st[g] : g !== 'metal');
}
export function songTitle(s) { return `${s.title}${s.artist ? ` (${s.artist})` : ''}`; }
export function loopOptions(state, genre) {
  const on = stylesOn(state);
  const want = (g) => on(g) && (!genre || genre === 'any' || g === genre);
  const charts = (state.charts || []).map((c) => `<option value="c:${c.id}">${esc(c.title)}</option>`).join('');
  const loops = LOOPS.filter((l) => want(l.genre));
  const songs = SONGS.filter((x) => want(x.genre)).sort((a, b) => a.title.localeCompare(b.title));
  return `${loops.length ? `<optgroup label="Backing loops">${loops.map((l) => `<option value="l:${l.id}">${esc(l.title)}</option>`).join('')}</optgroup>` : ''}
    ${songs.length ? `<optgroup label="Songs">${songs.map((x) => `<option value="s:${x.id}">${esc(songTitle(x))}</option>`).join('')}</optgroup>` : ''}
    ${charts ? `<optgroup label="Your charts">${charts}</optgroup>` : ''}`;
}
export function loopStep(value, state) {
  const [kind, id] = String(value || '').split(':');
  if (kind === 'c') {
    const c = (state.charts || []).find((x) => x.id === id);
    if (c) {
      const sections = (c.sections || []).filter((x) => (x.prog || '').trim());
      return { step: { source: 'chart', family: c.family, name: c.title, sections, key: c.key, minor: !!c.minor, bpm: c.bpm, groove: c.groove, meter: c.meter === 3 ? 3 : 4, scale: c.scale, dom: !!c.dom, genre: 'rock' }, chart: c };
    }
  }
  if (kind === 's') {
    const s = SONGS.find((x) => x.id === id);
    if (s) {
      const sections = s.parts || [{ name: null, prog: s.prog }];
      return { step: { song: s.id, prog: sections.map((x) => x.prog).join(' | '), sections, name: songTitle(s), key: s.key, minor: !!s.minor, bpm: s.bpm, groove: s.groove, family: s.family || 'triadTop', scale: s.scale, zone: s.zone ?? 5, genre: s.genre, follow: !!s.follow } };
    }
  }
  const l = LOOPS.find((x) => x.id === id) || LOOPS[0];
  return { step: { loop: l.id, prog: l.prog, sections: [{ name: null, prog: l.prog }], name: l.title, key: l.key, minor: !!l.minor, bpm: l.bpm, groove: l.groove, family: l.family, scale: l.scale, zone: l.zone ?? 5, genre: l.genre } };
}
