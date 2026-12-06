// Step engines. Nothing here is timed: every engine waits for you to press Play, Next or Stop.
import * as M from './music.js';
import { chordSVG, scaleSVG, neckSVG, whereInShape, degClass } from './diagram.js';
import * as A from './audio.js';
import { Listener } from './pitch.js';
import { LOOPS, SONGS, RIFFS, GROOVES } from './songs.js';
import { $$, esc, acc, pick, shuffle, chordCard, aimHTML, keyName } from './ui.js';

const QSAY = { maj: 'major', min: 'minor', '7': 'seven', m7: 'minor seven', maj7: 'major seven', '9': 'nine', '13': 'thirteen', m7b5: 'half diminished', dim: 'diminished', sus4: 'sus four', sus2: 'sus two', '6': 'six', '5': 'five', '7#9': 'seven sharp nine', m9: 'minor nine' };
const STR = M.STRING_NAME;

export function chartTokens(chart) {
  const seen = new Set(); const out = [];
  for (const s of chart.sections || []) for (const c of M.parseProg(s.prog).chords) {
    const t = M.numberText(c);
    if (!seen.has(t)) { seen.add(t); out.push(t); }
  }
  return out.length ? out : ['1', '4', '5'];
}
function spokenChord(key, c) {
  const root = M.chordRoot(key, c).name;
  const q = QSAY[c.quality];
  return `${root}${q && q !== 'major' && q !== 'five' ? ' ' + q : q === 'five' ? ' five' : ''}`;
}
export function voice(key, c, step, zone, tonic = null) {
  return M.placeChord(key, c, {
    family: step.family || 'barre', zone: zone ?? step.zone ?? 5, home: step.home || 'auto',
    anchor: step.anchor ?? null, tonic, anchorTonic: step.anchorTonic !== false,
  });
}
export function window5(lo, hi, min = 5) {
  let from = Math.max(0, lo - 1), to = Math.max(hi + 1, from + min);
  if (to > 22) { to = 22; from = Math.max(0, to - min); }
  return { from, to };
}
function neckOf(v, extra = {}) {
  const notes = v.frets.map((f, s) => (f == null ? null : { string: s, fret: f, label: v.labels[s] })).filter(Boolean);
  for (const x of v.extra || []) notes.push({ string: x.string, fret: x.fret, label: x.label, cls: degClass(x.label) + ' extra' });
  return neckSVG({ from: 0, to: 15, notes, ...extra });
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

// ---------------------------------------------------------------- learn: shapes, one at a time
export class LearnEngine extends Engine {
  constructor(el, step, ctx) {
    super(el, step, ctx);
    const chart = step.source === 'chart' ? ctx.chart : null;
    this.key = chart ? chart.key : (step.key || 'A');
    if (step.positionsOf) {
      const c = M.parseChord(step.positionsOf);
      const fam = step.family || 'triadTop';
      const list = M.gripPositions(this.key, c, fam);
      this.items = list.map((v, i) => ({ v, c: v.chord, note: `Position ${i + 1} of ${list.length}: ${v.grip ? v.grip.name : ''}, around fret ${Math.round(v.center)}` }));
    } else {
      const tokens = chart ? chartTokens(chart) : (step.chords || ['1']);
      const tonic = M.tonicOf(tokens.map((t) => M.parseChord(typeof t === 'string' ? t : t.c)));
      this.items = tokens.map((t) => {
        const o = typeof t === 'string' ? { c: t } : t;
        let c = M.parseChord(o.c);
        if (o.color || step.color) c = M.colorChord(c, { mode: 'color', dom: !!step.dom });
        const st = { ...step, ...(o.family ? { family: o.family } : {}), ...(o.open ? { family: 'open' } : {}) };
        const v = voice(this.key, c, st, o.zone ?? step.zone, o.family ? null : tonic);
        return { v, c: v.chord, note: o.note };
      });
    }
    this.i = 0;
  }
  mount() {
    this.el.innerHTML = `<div class="eng learn">
      <div class="pair"><div class="now-slot"></div><div class="next-slot"></div></div>
      <p class="hint-line"></p>
      <div class="neck-strip" aria-label="Where this shape sits on the neck"></div>
      <div class="eng-tools">
        <button class="btn ghost" type="button" data-a="prev">Previous</button>
        <span class="count"></span>
        <button class="btn ghost" type="button" data-a="hear">Hear it</button>
        <button class="btn" type="button" data-a="next">Next shape</button>
      </div></div>`;
    this.$('[data-a=prev]').onclick = () => this.back();
    this.$('[data-a=next]').onclick = () => { if (!this.advance()) this.ctx.requestNext?.(); };
    this.$('[data-a=hear]').onclick = () => A.strum(this.items[this.i].v.sounding.filter((x) => x != null));
    this.render();
  }
  render() {
    const it = this.items[this.i];
    const nx = this.items[this.i + 1];
    const hl = this.step.highlight ? [this.step.highlight, this.step.highlight === '3' ? '♭3' : this.step.highlight] : null;
    this.$('.now-slot').innerHTML = chordCard(it.v, { size: 'xl', labels: this.labels, lefty: this.lefty, highlight: hl });
    this.$('.next-slot').innerHTML = nx ? `<p class="next-label">Next</p>${chordCard(nx.v, { size: 'sm', labels: this.labels, lefty: this.lefty, where: false })}` : '<p class="next-label">Last one</p>';
    this.$('.count').textContent = `${this.i + 1} of ${this.items.length}`;
    let hint = it.note ? esc(it.note) : '';
    if (this.step.highlight) hint = aimHTML(it.v, this.step.highlight).replace('Aim for', 'Find');
    this.$('.hint-line').innerHTML = hint;
    this.$('.neck-strip').innerHTML = neckOf(it.v, { lefty: this.lefty });
    this.$('[data-a=next]').textContent = this.i === this.items.length - 1 ? 'Done with these' : 'Next shape';
  }
  advance() { if (this.i >= this.items.length - 1) return false; this.i++; this.render(); return true; }
  back() { if (this.i === 0) return false; this.i--; this.render(); return true; }
}

// ---------------------------------------------------------------- call: a number drill
export class CallEngine extends Engine {
  get hasTransport() { return true; }
  constructor(el, step, ctx) {
    super(el, step, ctx);
    const chart = step.source === 'chart' ? ctx.chart : null;
    this.mode = step.mode || 'chords';
    this.keys = chart ? [chart.key] : (step.keys || [step.key || 'A']);
    this.keyIdx = 0; this.key = this.keys[0];
    this.pool = chart ? chartTokens(chart) : (step.pool || ['1', '4', '5']);
    this.every = step.every || 4; this.reveal = step.reveal || 'half';
    this.rotate = step.rotate || 0; this.auto = true;
    this.zone = step.zone ?? 5;
    this.calls = 0; this.last = null; this.timer = null; this.q = null;
    this.tonic = M.tonicOf(this.pool.map((t) => M.parseChord(t)));
    this.playLabel = 'Start calling';
  }
  mount() {
    this.el.innerHTML = `<div class="eng call">
      <p class="keyline"></p>
      <div class="call-stage">
        <div class="call-q"><div class="call-num" aria-live="assertive"></div><p class="call-sub"></p></div>
        <div class="call-a"><div class="call-diagram"></div><p class="call-answer"></p></div>
      </div>
      <div class="item-bar" aria-hidden="true"><i></i></div>
      <div class="eng-tools">
        ${playBtn(this.playLabel)}
        <button class="btn" type="button" data-a="nextcall">Next call</button>
        <div class="seg" role="group" aria-label="Calls come"><button type="button" data-m="auto">Every <span class="every"></span></button><button type="button" data-m="manual">When I press Next</button></div>
        <div class="stepper" role="group" aria-label="Time between calls"><button class="btn icon" type="button" data-a="slower" aria-label="More time">−</button><button class="btn icon" type="button" data-a="faster" aria-label="Less time">+</button></div>
        <div class="seg" role="group" aria-label="Show the answer"><button type="button" data-r="now">Answer now</button><button type="button" data-r="half">Halfway</button><button type="button" data-r="never">Hide</button></div>
      </div></div>`;
    this.wire();
    this.$('[data-a=nextcall]').onclick = () => { if (!this.running) this.start(); else this.newCall(); };
    this.$('[data-a=slower]').onclick = () => { this.every = Math.min(12, this.every + 1); this.renderTools(); };
    this.$('[data-a=faster]').onclick = () => { this.every = Math.max(1, this.every - 1); this.renderTools(); };
    $$('[data-m]', this.el).forEach((b) => { b.onclick = () => { this.auto = b.dataset.m === 'auto'; this.renderTools(); if (this.running) this.schedule(); }; });
    $$('[data-r]', this.el).forEach((b) => { b.onclick = () => { this.reveal = b.dataset.r; this.renderTools(); if (this.reveal === 'now') this.showAnswer(); }; });
    this.renderTools(); this.renderKey(); this.idle();
  }
  renderTools() {
    this.$('.every').textContent = `${this.every} s`;
    $$('[data-r]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === this.reveal)));
    $$('[data-m]', this.el).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.m === 'auto') === this.auto)));
  }
  renderKey() { this.$('.keyline').innerHTML = `Key of <b>${acc(keyName(this.key))}</b>, ${esc(M.FAMILIES[this.step.family || 'barre'].short)}${this.step.zone != null ? ` around fret ${this.zone}` : ''}.`; }
  idle() {
    const v = voice(this.key, this.tonic, this.step, this.zone, this.tonic);
    this.$('.call-num').innerHTML = '<span class="ready">Ready</span>';
    this.$('.call-sub').textContent = 'Press Start. Play each chord the moment you hear it, and say the number.';
    this.$('.call-diagram').innerHTML = chordCard(v, { size: 'lg', labels: this.labels, lefty: this.lefty });
  }
  onStart() { this.calls = 0; this.newCall(`Key of ${keyName(this.key)}. `); }
  onStop() { clearTimeout(this.timer); A.quiet(); }
  schedule() {
    clearTimeout(this.timer);
    this.callStart = performance.now();
    this.callDur = this.every * 1000 + (this.extra || 0);
    if (this.auto) this.timer = setTimeout(() => this.newCall(), this.callDur);
    const loop = () => {
      if (!this.running) return;
      const p = this.auto ? Math.min(1, (performance.now() - this.callStart) / this.callDur) : 0;
      this.$('.item-bar i').style.width = `${this.auto ? (1 - p) * 100 : 0}%`;
      if (this.reveal === 'half' && (this.auto ? p >= 0.5 : performance.now() - this.callStart > this.every * 500) && !this.revealed) this.showAnswer();
      this.raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(loop);
  }
  newCall(pre = '') {
    if (!this.running) return;
    this.extra = 0;
    if (this.calls > 0 && this.rotate && this.keys.length > 1 && this.calls % this.rotate === 0) {
      this.keyIdx = (this.keyIdx + 1) % this.keys.length; this.key = this.keys[this.keyIdx];
      pre = `Key of ${keyName(this.key)}. `; this.extra = 2000; this.renderKey();
    }
    this.calls++;
    let pool = this.pool.filter((t) => t !== this.last);
    if (!pool.length) pool = this.pool;
    const tok = pick(pool); this.last = tok;
    let c = M.parseChord(tok);
    if (this.step.color) c = M.colorChord(c, { mode: 'color', dom: !!this.step.dom });
    const v = voice(this.key, c, this.step, this.zone, this.tonic);
    this.q = { v, c: v.chord };
    this.revealed = false;
    const num = this.$('.call-num');
    num.innerHTML = M.numberHTML(v.chord);
    num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
    this.$('.call-sub').textContent = '';
    this.$('.call-diagram').innerHTML = '<div class="cc cc-lg cc-hidden"><div class="q-box" aria-hidden="true">?</div></div>';
    this.$('.call-answer').innerHTML = '';
    if (this.reveal === 'now') this.showAnswer();
    A.say(pre + M.numberSay(v.chord));
    this.schedule();
  }
  showAnswer() {
    if (!this.q || this.revealed) return;
    this.revealed = true;
    this.$('.call-diagram').innerHTML = chordCard(this.q.v, { size: 'lg', labels: this.labels, lefty: this.lefty, num: false });
  }
  advance() { if (this.running) { this.newCall(); return true; } return false; }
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
    this.beats = step.beats || 4;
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
    this.countTotal = 4;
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
      beatInBar: this.barBeat % 4, barIndex: Math.floor(this.barBeat / 4), beatInChord: b, chordBeats: ev.beats,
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

// ---------------------------------------------------------------- jam: solo over the band (or your loop pedal)
export class JamEngine extends PlayEngine {
  constructor(el, step, ctx) {
    super(el, { ...step, band: { drums: true, bass: true, comp: true, ...(step.band || {}) } }, ctx);
    const loop = step.loop ? LOOPS.find((l) => l.id === step.loop) : null;
    this.scale = step.scale || (loop && loop.scale) || 'minpent';
    this.scaleKey = step.scaleKey || (loop && loop.scaleKey) || null;
    this.where = { box: step.box, boxes: step.boxes, window: step.window, neck: step.neck, minFret: step.minFret || 0 };
    this.target = step.target || '3';
    this.pedal = false;
    this.cues = false;
    this.show = 'chord';
  }
  pos() {
    const k = this.scaleKey || this.key;
    return M.positionFor({ key: k, scale: this.scale, ...this.where });
  }
  mount() {
    const sc = M.SCALES[this.scale];
    this.el.innerHTML = `<div class="eng jam">
      <div class="play-head"><p class="keyline"></p><p class="play-meta"><span class="set-name"></span> <span class="pass-tag"></span></p></div>
      <div class="jam-top"><div class="now-slot"></div><div class="jam-info"><p class="scale-name"><b>${esc(sc.name)}</b> <span class="where-name"></span></p><p class="aim-line"></p><div class="beats" aria-hidden="true"></div></div><div class="next-slot"></div></div>
      <div class="neck-wrap"><div class="jam-neck"></div></div>
      <div class="legend"><span><i class="lg d-R"></i>root of the chord</span><span><i class="lg d-3"></i>3rd</span><span><i class="lg d-5"></i>5th</span><span><i class="lg d-7"></i>7th</span><span><i class="lg dashed"></i>chord note that isn’t in the scale</span><span><i class="lg scale"></i>other scale notes</span></div>
      <div class="grid" aria-label="Chart"></div>
      <div class="eng-tools">${playBtn()}${tempoCtl()}
        <div class="seg" role="group" aria-label="Dots show"><button type="button" data-show="chord">Chord tones</button><button type="button" data-show="scale">Scale degrees</button><button type="button" data-show="names">Note names</button></div>
      </div>
      ${this.bandToggles()}
      <details class="pedal"${this.step.pedal ? ' open' : ''}><summary>Use my loop pedal</summary>
        <ol class="pedal-steps">
          <li>Press Record bars below. The app counts you in and plays drums only.</li>
          <li>Start recording on your pedal right on bar 1, play the chords for <b class="bars-n"></b> bars, and close the loop on the next bar 1.</li>
          <li>Solo over your loop. If the dots drift from your loop, press Tap on 1 on the first beat of your loop.</li>
        </ol>
        <div class="row"><button class="btn" type="button" data-a="record">Record bars</button><button class="btn ghost" type="button" data-a="tap">Tap on 1</button><span class="pedal-msg muted" role="status"></span></div>
      </details></div>`;
    this.wireCommon();
    $$('[data-show]', this.el).forEach((b) => { b.onclick = () => { this.show = b.dataset.show; this.renderShow(); this.drawNeck(this.events[this.shown]); }; });
    this.$('[data-a=record]').onclick = () => this.recordMode();
    this.$('[data-a=tap]').onclick = () => this.tap();
    this.$('.bars-n').textContent = String(this.barCount());
    this.renderShow(); this.renderHead(); this.renderGrid(); this.showEvent(0, this.events, true); this.renderBeats(this.events[0].beats, -1);
  }
  barCount() { return Math.ceil(this.events.reduce((a, e) => a + e.beats, 0) / 4); }
  renderShow() { $$('[data-show]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === this.show))); }
  cardFor(ev) { return chordCard(ev.v, { size: 'md', labels: this.labels, lefty: this.lefty, where: false }); }
  onEvent(ev) { this.drawNeck(ev); }
  onPassChange() { this.drawNeck(this.events[this.shown]); }
  drawNeck(ev) {
    const pos = this.pos();
    const w = this.where.neck ? { from: 0, to: 17 } : window5(pos.lo, pos.hi, 6);
    const tones = ev ? M.chordTones(this.key, ev.c) : [];
    const toneOf = new Map(tones.map((t) => [t.pc, t]));
    const notes = [];
    const inScale = new Set();
    for (const n of pos.notes) {
      inScale.add(n.string + ':' + n.fret);
      const t = toneOf.get(n.pc);
      if (this.show === 'chord' && t) notes.push({ string: n.string, fret: n.fret, label: t.label, cls: degClass(t.label), ring: t.label === '3' || t.label === '♭3' ? this.target === '3' : false });
      else if (this.show === 'names') notes.push({ string: n.string, fret: n.fret, label: n.name, cls: n.label === '1' ? 'd-R' : 'd-scale' });
      else notes.push({ string: n.string, fret: n.fret, label: this.show === 'chord' ? '' : n.label, cls: this.show === 'scale' ? degClass(n.label) : 'd-scale small' });
    }
    if (this.show === 'chord' && ev) {
      const scalePcs = new Set(M.scaleOnNeck(this.scaleKey || this.key, this.scale, 0, 11).notes.map((n) => n.pc));
      for (let s = 0; s < 6; s++) for (let f = w.from; f <= w.to; f++) {
        if (inScale.has(s + ':' + f)) continue;
        const t = toneOf.get(M.pcAt(s, f));
        if (!t) continue;
        // In the scale but just outside this box: a quiet hint. Not in the scale at all: a dashed ring.
        if (scalePcs.has(t.pc)) notes.push({ string: s, fret: f, label: '', cls: degClass(t.label) + ' small near' });
        else notes.push({ string: s, fret: f, label: t.label, cls: degClass(t.label) + ' outside' });
      }
    }
    this.$('.jam-neck').innerHTML = neckSVG({ lefty: this.lefty, from: w.from, to: w.to, notes });
    this.$('.where-name').textContent = this.where.neck ? 'across the neck' : this.where.window ? `frets ${this.where.window[0]}–${this.where.window[1]}` : this.where.boxes ? `boxes ${this.where.boxes.join(', ')}` : `box ${pos.box || 1}`;
    if (ev) {
      const t3 = tones.find((t) => t.label === '3' || t.label === '♭3');
      const t7 = tones.find((t) => t.label === '♭7' || t.label === '7');
      const out = t3 && !pos.notes.some((n) => n.pc === t3.pc);
      const bits = [];
      if (t3) bits.push(`its ${acc(t3.label)} is <b>${acc(t3.name)}</b>${out ? ' (outside the scale: bend or slide into it)' : ''}`);
      if (t7) bits.push(`its ${acc(t7.label)} is <b>${acc(t7.name)}</b>`);
      const t5 = tones.find((t) => t.label === '5');
      if (!t3 && t5) bits.push(`its 5 is <b>${acc(t5.name)}</b>`);
      bits.push(`the root is <b>${acc(tones[0].name)}</b>`);
      this.$('.aim-line').innerHTML = `Over <b>${acc(ev.v.name)}</b>: ${bits.join('; ')}.`;
    }
  }
  recordMode() {
    this.parts.comp = false; this.parts.bass = false; this.parts.drums = true;
    $$('[data-part]', this.el).forEach((cb) => { cb.checked = !!this.parts[cb.dataset.part]; });
    if (this.running) this.stop();
    this.shown = 0;
    this.$('.pedal-msg').textContent = 'Counting in. Start recording on bar 1.';
    this.start();
    this.recording = true;
  }
  tap() {
    if (!this.running || !this.clock) { this.$('.pedal-msg').textContent = 'Press Play first, then tap on the first beat of your loop.'; return; }
    const t = A.audioCtx().currentTime;
    this.sched = { phase: 'play', left: 0, ev: 0, beat: 1 };
    this.barBeat = 1;
    this.clock.resync(t + this.clock.spb);
    this.showEvent(0, this.events);
    this.$('.pedal-msg').textContent = 'Synced to your loop.';
  }
  schedule(n, t) {
    super.schedule(n, t);
    if (this.recording && this.sched.phase === 'play' && this.sched.ev === 0 && this.sched.beat === 1 && this.pass > 0) {
      this.recording = false;
      this.clock.at(t, () => { this.$('.pedal-msg').textContent = 'Loop closed? Now solo over it.'; });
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
    c.groove = f.groove.value; c.family = f.family.value; c.minor = f.minor.checked; c.dom = f.dom.checked;
    c.sections = c.sections.filter((s) => s.prog.trim() || s.name.trim());
    c.updated = Date.now();
    onSave && onSave(c);
    el.querySelector('.saved').textContent = 'Saved.';
  };
  drawSecs();
}

export class WriteEngine extends Engine {
  mount() {
    const what = this.step.what;
    if (what === 'chart') {
      this.el.innerHTML = '<div class="eng write"><div class="ed"></div></div>';
      const chart = (this.step.song && this.ctx.chart) ? this.ctx.chart : newChart({ title: this.step.song ? 'My piece' : 'A song I play', family: this.step.family || 'triadTop', groove: this.step.groove || 'rock' });
      chartEditor(this.$('.ed'), chart, { onSave: (c) => this.ctx.onChartSaved?.(c, !!this.step.song), saveLabel: this.step.song ? 'Save as my piece' : 'Save chart' });
    } else if (what === 'phrase') {
      this.key = this.step.key || 'A'; this.scale = this.step.scale || 'minpent';
      this.pos = M.positionFor({ key: this.key, scale: this.scale, box: this.step.box || 1 });
      this.el.innerHTML = `<div class="eng write phrase-write">
        <p class="keyline"><b>${acc(keyName(this.key))} ${esc(M.scaleWord(this.scale))}</b>, box ${this.pos.box}.</p>
        <div class="neck-wrap"><div class="pw-neck"></div></div>
        <label class="field"><span>Your phrase, as degrees</span><input class="pw-in" placeholder="♭3 4 5 ♭7 1′" autocomplete="off"></label>
        <p class="note muted">Use the numbers on the dots. Add ′ (or ') for the higher octave and , for the lower one: 1′ is the next root up. Rhythm: 5:2 holds a note for 2 beats.</p>
        <div class="row"><button type="button" class="btn" data-a="play">Play it back</button><button type="button" class="btn ghost" data-a="save">Save phrase</button><span class="pw-msg muted" role="status"></span></div></div>`;
      const inp = this.$('.pw-in');
      const parse = () => {
        const out = [];
        for (const raw of inp.value.replace(/′/g, "'").split(/\s+/)) {
          if (!raw) continue;
          const m = /^([♭b#♯]?[1-7])([',]*)(?::(\d*\.?\d+))?$/.exec(raw);
          if (!m) continue;
          const label = m[1].replace('b', '♭').replace('#', '♯');
          let oct = 0; for (const ch of m[2]) oct += ch === "'" ? 1 : -1;
          out.push({ label, oct, beats: m[3] ? parseFloat(m[3]) : 1, n: M.noteInPosition(this.pos, label, oct) });
        }
        return out;
      };
      const draw = () => {
        const ph = parse();
        const ids = new Set(ph.filter((x) => x.n).map((x) => x.n.string + ':' + x.n.fret));
        const notes = this.pos.notes.map((n) => ({ string: n.string, fret: n.fret, label: n.label, cls: degClass(n.label), ring: ids.has(n.string + ':' + n.fret), faded: ids.size > 0 && !ids.has(n.string + ':' + n.fret) }));
        const w = window5(this.pos.lo, this.pos.hi, 5);
        this.$('.pw-neck').innerHTML = neckSVG({ lefty: this.lefty, from: w.from, to: w.to, notes });
        const missing = ph.filter((x) => !x.n).length;
        this.$('.pw-msg').textContent = missing ? `${missing} note${missing > 1 ? 's aren’t' : ' isn’t'} in this box, so ${missing > 1 ? 'they’re' : 'it’s'} skipped.` : '';
        return ph;
      };
      inp.oninput = draw; draw();
      this.$('[data-a=play]').onclick = () => {
        const ac = A.ensureAudio(); if (!ac) return;
        let t = ac.currentTime + 0.1; const spb = 0.45;
        for (const x of draw()) { if (x.n) A.pluck(x.n.midi, t, 0.9, x.beats * spb * 0.95); t += x.beats * spb; }
      };
      this.$('[data-a=save]').onclick = () => { if (inp.value.trim()) { this.ctx.onPhrase?.({ at: Date.now(), key: this.key, scale: this.scale, box: this.pos.box, notes: inp.value.trim() }); this.$('.pw-msg').textContent = 'Saved under Songs.'; } };
    } else {
      this.el.innerHTML = `<div class="eng write"><label class="field"><span>${esc(this.step.prompt || 'Your note')}</span>
        <textarea class="note-in" rows="4" placeholder="Write a line or two"></textarea></label><p class="muted">This goes into your note for this session.</p></div>`;
      const ta = this.$('.note-in');
      ta.value = this.ctx.getNote?.() || '';
      ta.oninput = () => this.ctx.setNote?.(ta.value);
    }
  }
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
      return { step: { source: 'chart', family: c.family, name: c.title, sections, key: c.key, minor: !!c.minor, bpm: c.bpm, groove: c.groove, dom: !!c.dom, genre: 'rock' }, chart: c };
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

export class FreeEngine extends Engine {
  mount() {
    const st = this.step;
    if (!st.band) {
      this.el.innerHTML = '<div class="eng free"><p class="free-big">Your time</p><p class="muted">No backing here. Follow the notes, and move on when you’re ready.</p></div>';
      return;
    }
    const state = this.ctx.state || {};
    this.el.innerHTML = `<div class="eng free band">
      <p class="band-intro">Pick a backing loop and press Play, or just play on your own.</p>
      <div class="row band-pick">
        <label class="field"><span>Backing</span><select class="b-src">${loopOptions(state)}</select></label>
        <label class="field"><span>Key</span><select class="b-key">${M.KEYS.map((k) => `<option>${k}</option>`).join('')}</select></label>
        <button class="btn primary b-play" type="button">Play</button>
      </div>
      <div class="band-stage"></div></div>`;
    const src = this.$('.b-src'), key = this.$('.b-key');
    src.value = st.loop ? `l:${st.loop}` : 'l:rockA';
    const sync = () => { const { step, chart } = loopStep(src.value, state); key.value = chart ? chart.key : step.key; };
    sync();
    src.onchange = () => { sync(); if (this.band) this.playBand(); };
    key.onchange = () => { if (this.band) this.playBand(); };
    this.$('.b-play').onclick = () => (this.band ? this.stopBand() : this.playBand());
  }
  playBand() {
    this.stopBand(true);
    const state = this.ctx.state || {};
    const { step, chart } = loopStep(this.$('.b-src').value, state);
    const k = this.$('.b-key').value;
    const s = { ...step, key: k, keys: [k], band: { drums: true, bass: true, comp: true } };
    this.band = new PlayEngine(this.$('.band-stage'), s, { ...this.ctx, compact: true, chart: chart ? { ...chart, key: k } : this.ctx.chart });
    this.band.cues = false;
    this.band.mount(); this.band.start();
    this.$('.b-play').textContent = 'Stop';
  }
  stopBand(quietly) {
    if (this.band) { this.band.stop(); this.band = null; }
    if (!quietly) { this.$('.band-stage').innerHTML = ''; this.$('.b-play').textContent = 'Play'; }
  }
  stop() { this.stopBand(true); }
}

export const ENGINES = { learn: LearnEngine, call: CallEngine, play: PlayEngine, jam: JamEngine, riff: RiffEngine, map: MapEngine, find: FindEngine, write: WriteEngine, free: FreeEngine };
export function makeEngine(el, step, ctx) {
  const E = ENGINES[step.type] || FreeEngine;
  return new E(el, step, ctx);
}
