// The playground: one layout for playing, the same every time.
// Chords at the top, the neck in the middle, the loop and its chords below.
// You choose what you play (a solo, the chords, or both in turns), where on the neck, and the chord order.
import * as M from './music.js';
import * as A from './audio.js';
import { neckSVG, degClass } from './diagram.js';
import { PlayEngine, voice, window5 } from './engines.js';
import { $$, esc, acc, chordCard, keyName, shuffle, pick } from './ui.js';
import { IDEAS } from './ideas.js';

export const SCALE_IDS = ['minpent', 'blues', 'majpent', 'minor', 'major', 'dorian', 'mixolydian', 'harmminor', 'phrygian'];
const LEVEL_GROUP = { fits: 'Fit every chord', bluesy: 'Fit, with blues grit', some: 'Rub on some chords', no: 'Rub on every chord' };
export const VIEW_DEFAULTS = { colours: 'chord', labels: 'number', hideClash: false, bendTargets: false, near: false, cues: true, bandChords: true };
const MAX_BARS = 16;

function barsFrom(sections, dom, meter = 4) {
  const out = [];
  for (const s of sections) {
    const p = M.parseProg(s.prog);
    p.chords.forEach((c0, i) => {
      const c = dom ? M.colorChord(c0, { dom: true }) : c0;
      out.push({ c: { ...c, beats: null }, beats: c0.beats || meter, section: i === 0 ? s.name || null : null });
    });
  }
  return out.length ? out : [{ c: M.parseChord('1'), beats: meter, section: null }];
}
function uniqueChords(list) {
  const seen = new Set();
  const out = [];
  for (const c of list) { const k = M.numberText(c); if (!seen.has(k)) { seen.add(k); out.push({ ...c, beats: null }); } }
  return out;
}
const names = (key, list) => {
  const n = list.map((c) => M.chordName(key, c));
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] || '';
};
const seg = (attr, label, items) => `<div class="seg" role="group" aria-label="${esc(label)}">${items.map(([v, t]) => `<button type="button" data-${attr}="${v}">${t}</button>`).join('')}</div>`;

export class PlaygroundEngine extends PlayEngine {
  constructor(el, step, ctx) {
    super(el, { ...step, source: null, prog: '1', sets: null, keys: [step.key || 'A'], loop: null }, ctx);
    const sections = step.sections && step.sections.length ? step.sections : [{ name: null, prog: step.prog || '1 4 5 1' }];
    this.title = step.name || step.title || '';
    this.minor = !!step.minor;
    this.styles = (ctx.settings && ctx.settings.styles) || {};
    this.sets = [{ name: this.title, passes: 99, minor: this.minor }];
    this.bars = barsFrom(sections, !!step.dom, this.meter);
    this.original = this.bars.map((b) => ({ ...b }));
    const pal = step.palette ? step.palette.map((t) => M.parseChord(t)).filter((c) => c && !c.error) : this.bars.map((b) => b.c);
    this.palette = uniqueChords(pal);
    // Songs and backings (no hand-picked palette) offer every chord that works, in groups; spaces keep theirs.
    this.dom = !!step.dom;
    this.groupPads = !step.palette || !!step.groupPads;
    this.extra = { label: step.extraLabel || 'Also heard', chords: (step.extraChords || []).map((t) => M.parseChord(t)).filter((c) => c && !c.error) };
    this.view = { ...VIEW_DEFAULTS, ...((ctx.settings && ctx.settings.pg) || {}) };
    this.bandChords = this.view.bandChords !== false;
    this.mode = ['solo', 'chords', 'trade'].includes(step.mode) ? step.mode : 'solo';
    this.follow = !!step.follow; this.tryEach = false; this.climb = !!step.climb && this.mode === 'chords'; this.mix = false;
    this.ideas = step.ideas || [];
    this.mystery = !!step.mystery; this.revealed = false;
    this.sel = null; this.dirty = false; this.pendingBars = null;
    this.scale = step.scale && M.SCALES[step.scale] ? step.scale : this.bestScale();
    this.homeScale = this.scale;
    this.areas = M.scaleAreas(this.key, this.scale);
    this.areaIdx = this.pickArea(step.area);
    this.zoneList = this.computeZones();
    this.setZoneNear(this.family === 'barre' ? M.barreDefaultZone(this.key) : this.zones[0], false);
    this.events = this.build({});
    this.playLabel = 'Play';
  }

  // ---------- music
  roleAt(pass = this.pass) { return this.mode === 'trade' ? (pass % 2 === 0 ? 'chords' : 'solo') : this.mode; }
  syncBand() { this.parts.comp = this.roleAt() === 'solo' && this.bandChords; }
  get cues() { if (this.skipCue) { this.skipCue = false; return false; } return !!this.view && this.view.cues && this.roleAt() === 'chords'; }
  set cues(v) { /* decided by the role */ }
  chords() { return this.bars.map((b) => b.c); }
  scaleIds() { return SCALE_IDS.filter((id) => id !== 'phrygian' || this.styles.metal || this.scale === 'phrygian'); }
  bestScale() { const list = M.scaleChoices(this.key, this.chords(), this.scaleIds()); return list.length ? list[0].id : 'minpent'; }
  build({ key = this.key, pass = this.pass, zone = this.zone } = {}) {
    if (!this.bars) { const c = M.parseChord('1'); return [{ c, v: M.voiceChord(key, c, {}), beats: this.meter || 4 }]; }
    const bars = pass !== this.pass && this.pendingBars ? this.pendingBars : this.bars;
    const tonic = M.tonicOf(this.palette) || M.tonicOf(bars.map((b) => b.c));
    return bars.map((b) => {
      const v = voice(key, b.c, this.voiceStep(zone), zone, tonic);
      return { c: v.chord, v, beats: b.beats || this.meter, section: b.section };
    });
  }
  peekNext() {
    if (this.mix && !this.pendingBars) this.pendingBars = this.mixedBars();
    return super.peekNext();
  }
  mixedBars() {
    const pal = this.palette;
    const tonic = M.tonicOf(pal);
    let prev = null;
    return this.bars.map((b, i) => {
      let c;
      if (i === 0 && tonic) c = tonic;
      else {
        const choices = pal.filter((x) => !prev || M.numberText(x) !== M.numberText(prev));
        c = pick(choices.length ? choices : pal);
      }
      prev = c;
      return { c, beats: b.beats || this.meter, section: null };
    });
  }
  schedule(n, t) {
    const S = this.sched;
    if (S.phase === 'play' && this.mode === 'trade') {
      const evs = this.events;
      const ev = evs[S.ev];
      const cueAt = ev.beats >= 4 ? ev.beats - 2 : ev.beats - 1;
      if (S.ev === evs.length - 1 && S.beat === cueAt) {
        const next = this.roleAt(this.pass + 1);
        this.skipCue = true;
        this.clock.at(t, () => A.say(next === 'solo' ? 'Your solo.' : 'Your chords.'));
      }
    }
    super.schedule(n, t);
    this.skipCue = false;
  }
  endPass() {
    if (this.dirty) this.upcoming = null;
    const nx = this.upcoming || this.peekNext();
    this.upcoming = null; this.dirty = false;
    Object.assign(this, { pass: nx.pass, setIdx: 0, setPass: nx.setPass, keyIdx: nx.keyIdx, zoneIdx: nx.zoneIdx, key: nx.key });
    if (this.pendingBars) { this.bars = this.pendingBars; this.pendingBars = null; }
    if (nx.bpm !== this.bpm) { this.bpm = nx.bpm; this.clock.setBpm(this.bpm); }
    this.events = nx.events;
    this.sched.ev = 0;
    this.syncBand();
    let say = '';
    if (this.tryEach) {
      const list = this.tryList();
      if (list.length > 1) {
        const i = list.indexOf(this.scale);
        this.setScale(list[(i + 1) % list.length], false);
        say = `${keyName(this.key)} ${M.scaleWord(this.scale)}.`;
      }
    }
    const t = this.clock.next;
    this.clock.at(t, () => { this.renderAll(); if (say) A.say(say); });
  }
  onStart() { this.syncBand(); super.onStart(); this.renderLoop(); this.renderLook(); }
  // Stopped: step through the loop one chord at a time to see (and hear) each shape. Play then starts from that chord.
  look(d) {
    if (this.running) return false;
    const n = this.events.length;
    const i = (((this.shown || 0) + d) % n + n) % n;
    this.showEvent(i, this.events, true);
    this.renderLook();
    const ev = this.events[i];
    if (ev && !this.hidden) A.strum(ev.v.sounding.filter((x) => x != null));
    return true;
  }
  advance() { return this.look(1); }
  back() { return this.look(-1); }
  renderLook() {
    const box = this.$('.look-step');
    if (!box) return;
    box.hidden = this.running;
    const n = this.events.length;
    this.$('.look-val').textContent = `Chord ${Math.min(this.shown, n - 1) + 1} of ${n}`;
    $$('[data-a^=look]', box).forEach((b) => { b.disabled = n < 2; });
    $$('.loop-bars .bar', this.el).forEach((b) => b.classList.toggle('look', !this.running && +b.dataset.bar === this.shown));
  }
  onStop() { super.onStop(); this.pendingBars = null; if (this.dirty) { this.dirty = false; this.events = this.build({}); } this.renderAll(); }

  // ---------- where on the neck
  pickArea(spec) {
    const list = this.areas;
    if (spec && spec.neck) return list.length - 1;
    if (spec && spec.center != null) return this.nearestArea(spec.center);
    if (spec && spec.box) {
      const i = list.findIndex((a) => a.box === spec.box && (a.minFret || 0) === (spec.minFret || 0));
      if (i >= 0) return i;
      const j = list.findIndex((a) => a.box === spec.box);
      if (j >= 0) return j;
    }
    const k = list.findIndex((a) => a.box === 1 && a.lo >= 2);
    if (k >= 0) return k;
    const b1 = list.findIndex((a) => a.box === 1);
    return b1 >= 0 ? b1 : 0;
  }
  nearestArea(center) {
    let best = 0, bd = 99;
    this.areas.forEach((a, i) => { if (a.neck) return; const d = Math.abs((a.lo + a.hi) / 2 - center); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  get area() { return this.areas[this.areaIdx] || this.areas[0]; }
  areaCenter() { const a = this.area; return a.neck ? 7 : (a.lo + a.hi) / 2; }
  mainPos() { return M.areaPosition(this.key, this.scale, this.area); }
  posFor(ev) {
    if (!this.follow || !ev) return this.mainPos();
    const cs = M.chordScale(this.key, ev.c);
    const center = this.areaCenter();
    const id = `${cs.key}|${cs.scale}|${center}`;
    this.posCache = this.posCache || new Map();
    if (!this.posCache.has(id)) this.posCache.set(id, { ...M.positionNear(cs.key, cs.scale, center), tonic: cs.key, scaleId: cs.scale });
    return this.posCache.get(id);
  }
  setScale(id, render = true) {
    if (!M.SCALES[id]) return;
    const center = this.areaCenter();
    const wasNeck = this.area.neck;
    this.scale = id;
    this.areas = M.scaleAreas(this.key, id);
    this.areaIdx = wasNeck ? this.areas.length - 1 : this.nearestArea(center);
    if (render) this.renderAll();
    this.ctx.onChange?.(this);
  }
  tryList() { return M.scaleChoices(this.key, this.chords(), this.scaleIds()).filter((x) => x.level === 'fits' || x.level === 'bluesy').map((x) => x.id); }
  voiceStep(zone) { return { ...this.step, family: this.family, barreZone: this.family === 'barre' ? zone : null }; }
  computeZones() {
    if (this.family === 'barre') return M.barrePositions(this.key).map((p) => p.zone);
    if (this.family === 'open') return [5];
    const tonic = M.tonicOf(this.palette) || this.bars[0].c;
    const centres = M.gripPositions(this.key, tonic, this.family).map((v) => Math.round(v.center)).filter((x) => x >= 1 && x <= 15);
    const list = [...new Set(centres)].sort((a, b) => a - b);
    return list.length ? list : [5];
  }
  setZoneNear(z, rebuild = true) {
    const list = this.zoneList;
    let i = 0, bd = 99;
    list.forEach((x, k) => { const d = Math.abs(x - z); if (d < bd) { bd = d; i = k; } });
    this.zonePos = i;
    if (this.climb) {
      const up = list.slice(i).concat(list.slice(0, i));
      this.zones = up.length > 1 ? up : [list[i]];
      this.zoneIdx = 0;
    } else { this.zones = [list[i]]; this.zoneIdx = 0; }
    if (rebuild) { this.events = this.build({}); this.renderAll(); this.ctx.onChange?.(this); }
  }
  setFamily(fam) {
    this.family = fam;
    this.zoneList = this.computeZones();
    this.setZoneNear(fam === 'barre' ? M.barreDefaultZone(this.key) : this.zone);
    this.renderLoop();
  }

  // ---------- the loop
  applyEdit() {
    if (this.running) this.dirty = true;
    else { this.events = this.build({}); this.shown = Math.min(this.shown, this.events.length - 1); }
    this.renderAll();
  }
  shuffleBars() {
    const tonic = M.tonicOf(this.palette);
    const keep = tonic && M.numberText(this.bars[0].c) === M.numberText(tonic);
    const slots = this.bars.map((b) => b.beats);
    const chords = shuffle(this.bars.slice(keep ? 1 : 0).map((b) => b.c));
    const list = keep ? [this.bars[0].c, ...chords] : chords;
    this.bars = list.map((c, i) => ({ c, beats: slots[i] || 4, section: null }));
    this.applyEdit();
  }

  // ---------- drawing
  mount() {
    this.el.innerHTML = `<div class="eng pg${this.mystery ? ' mystery' : ''}">
      ${this.mystery ? '<div class="pg-myst"><p class="myst-msg">Mystery key. Press Play, find the home note by ear, then the scale that fits.</p><button class="btn" type="button" data-a="reveal">Show me</button></div>' : ''}
      <div class="pg-scale">
        <div class="pg-scale-main">
          <label class="field"><span>Scale</span><select class="sc-pick"></select></label>
          <div class="pg-step" role="group" aria-label="Where to play the scale"><button class="btn icon" type="button" data-a="area-" aria-label="Lower on the neck">‹</button><span class="area-val"></span><button class="btn icon" type="button" data-a="area+" aria-label="Higher on the neck">›</button></div>
        </div>
        <p class="sc-note muted"></p>
      </div>
      <div class="pg-chords">
        <div class="now-slot"></div>
        <div class="pg-info">
          <div class="pg-step look-step" role="group" aria-label="Look through the chords"><button class="btn icon" type="button" data-a="look-" aria-label="Previous chord">‹</button><span class="look-val"></span><button class="btn icon" type="button" data-a="look+" aria-label="Next chord">›</button></div>
          <div class="beats" aria-hidden="true"></div>
          <p class="pass-tag muted"></p>
          <div class="pg-step shapes-step" role="group" aria-label="Where to play the chords"><button class="btn icon" type="button" data-a="zone-" aria-label="Chord shapes lower">‹</button><span class="zone-val"></span><button class="btn icon" type="button" data-a="zone+" aria-label="Chord shapes higher">›</button></div>
          <label class="field fam-field"><span>Chord shapes</span><select class="fam-pick">${Object.entries(M.FAMILIES).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('')}</select></label>
        </div>
        <div class="next-slot"></div>
      </div>
      <div class="neck-wrap"><div class="pg-neck"></div></div>
      <div class="legend pg-legend"></div>
      <div class="eng-tools pg-transport">${'<button class="btn primary play-btn" type="button" data-a="toggle" aria-pressed="false">Play</button>'}
        <div class="stepper" role="group" aria-label="Tempo"><button class="btn icon" data-a="slower" aria-label="Slower" type="button">−</button><span class="val bpm"></span><button class="btn icon" data-a="faster" aria-label="Faster" type="button">+</button></div>
        <div class="pg-mode"><span class="pg-label">You play</span>${seg('mode', 'You play', [['solo', 'Solo'], ['chords', 'Chords'], ['trade', 'Both, in turns']])}</div>
        <button class="btn ghost" type="button" data-a="idea">Idea</button>
      </div>
      <p class="pg-idea" aria-live="polite"></p>
      <section class="pg-loop" aria-label="The chords">
        <div class="pg-loop-head"><h3>The loop</h3><span class="loop-msg muted" role="status"></span></div>
        <div class="loop-bars grid"></div>
        <h3 class="pads-h">Chords that go together</h3>
        <div class="pads"></div>
        <div class="row loop-tools">
          <button class="btn small" type="button" data-a="shuffle">Shuffle</button>
          <button class="btn small ghost" type="button" data-a="reset">Reset</button>
          <button class="btn small ghost" type="button" data-a="addbar" aria-label="Add a bar">+ Bar</button>
          <button class="btn small ghost" type="button" data-a="delbar" aria-label="Remove a bar">− Bar</button>
          <label class="chk"><input type="checkbox" data-o="mix"> New order each time round</label>
        </div>
      </section>
      <details class="pg-more"><summary>Display and band</summary>
        <div class="pg-more-body">
          <div class="row"><span class="pg-label">Dots</span>${seg('colours', 'Dot colours', [['chord', 'Follow the chord'], ['scale', 'Whole scale']])}</div>
          <div class="row"><span class="pg-label">Labels</span>${seg('labels', 'Dot labels', [['number', 'Numbers'], ['name', 'Note names'], ['none', 'None']])}</div>
          <div class="checks">
            <label class="chk"><input type="checkbox" data-v="hideClash"> Hide notes that rub against the chord</label>
            <label class="chk"><input type="checkbox" data-v="bendTargets"> Show chord notes the scale doesn’t have</label>
            <label class="chk"><input type="checkbox" data-v="near"> Show chord notes just outside the box</label>
            <label class="chk"><input type="checkbox" data-o="follow"> Scale follows each chord</label>
            <label class="chk"><input type="checkbox" data-o="tryEach"> Try a different scale each time round</label>
            <label class="chk"><input type="checkbox" data-o="climb"> Chords move up the neck each time round</label>
            <label class="chk"><input type="checkbox" data-v="cues"> Say the next chord when I’m playing chords</label>
          </div>
          <div class="band-parts" role="group" aria-label="Band">
            <label class="chk"><input type="checkbox" data-part="drums"${this.parts.drums ? ' checked' : ''}> Drums</label>
            <label class="chk"><input type="checkbox" data-part="bass"${this.parts.bass ? ' checked' : ''}> Bass</label>
            <label class="chk"><input type="checkbox" data-v="bandChords"> Band plays the chords while I solo</label>
          </div>
        </div>
      </details>
      </div>`;
    this.wire();
    const on = (sel, fn) => { const el = this.$(sel); if (el) el.onclick = fn; };
    on('[data-a=slower]', () => this.setBpm(this.bpm - 4));
    on('[data-a=faster]', () => this.setBpm(this.bpm + 4));
    $$('[data-part]', this.el).forEach((cb) => { cb.onchange = () => { this.parts[cb.dataset.part] = cb.checked; }; });
    this.$('.sc-pick').onchange = (e) => this.setScale(e.target.value);
    on('[data-a="area-"]', () => { if (this.areaIdx > 0) { this.areaIdx--; this.posCache = null; this.renderAll(); this.ctx.onChange?.(this); } });
    on('[data-a="area+"]', () => { if (this.areaIdx < this.areas.length - 1) { this.areaIdx++; this.posCache = null; this.renderAll(); this.ctx.onChange?.(this); } });
    on('[data-a="zone-"]', () => { if (this.zonePos > 0) this.setZoneNear(this.zoneList[this.zonePos - 1]); });
    on('[data-a="zone+"]', () => { if (this.zonePos < this.zoneList.length - 1) this.setZoneNear(this.zoneList[this.zonePos + 1]); });
    const fam = this.$('.fam-pick');
    fam.value = this.family;
    fam.onchange = () => this.setFamily(fam.value);
    $$('[data-mode]', this.el).forEach((b) => { b.onclick = () => { this.mode = b.dataset.mode; if (this.mode !== 'chords' && this.climb) { this.climb = false; this.setZoneNear(this.zone, false); } this.syncBand(); this.renderAll(); this.ctx.onChange?.(this); }; });
    $$('[data-colours]', this.el).forEach((b) => { b.onclick = () => { this.view.colours = b.dataset.colours; this.saveView(); }; });
    $$('[data-labels]', this.el).forEach((b) => { b.onclick = () => { this.view.labels = b.dataset.labels; this.saveView(); }; });
    $$('[data-v]', this.el).forEach((cb) => { cb.checked = !!this.view[cb.dataset.v]; cb.onchange = () => { this.view[cb.dataset.v] = cb.checked; if (cb.dataset.v === 'bandChords') { this.bandChords = cb.checked; this.syncBand(); } this.saveView(); }; });
    $$('[data-o]', this.el).forEach((cb) => {
      cb.checked = !!this[cb.dataset.o];
      cb.onchange = () => {
        const o = cb.dataset.o;
        this[o] = cb.checked;
        if (o === 'mix' && !cb.checked) this.pendingBars = null;
        if (o === 'climb') { if (cb.checked && this.mode !== 'chords') { this.mode = 'chords'; this.syncBand(); } this.setZoneNear(this.zone, false); }
        if (o === 'follow') this.posCache = null;
        this.renderAll();
      };
    });
    on('[data-a=idea]', () => this.idea());
    on('[data-a=shuffle]', () => this.shuffleBars());
    on('[data-a=reset]', () => { this.bars = this.original.map((b) => ({ ...b })); this.sel = null; this.applyEdit(); });
    on('[data-a=addbar]', () => { if (this.bars.length >= MAX_BARS) return; const src = this.bars[this.sel ?? this.bars.length - 1]; this.bars.splice((this.sel ?? this.bars.length - 1) + 1, 0, { c: src.c, beats: this.meter, section: null }); this.applyEdit(); });
    on('[data-a=delbar]', () => { if (this.bars.length <= 1) return; const i = this.sel ?? this.bars.length - 1; this.bars.splice(i, 1); this.sel = null; this.applyEdit(); });
    on('[data-a=reveal]', () => this.reveal());
    on('[data-a="look-"]', () => this.look(-1));
    on('[data-a="look+"]', () => this.look(1));
    this.renderAll();
  }
  saveView() { this.ctx.onView?.({ ...this.view }); this.renderAll(); }
  renderAll() {
    if (!this.$('.pg')) return;
    this.renderHead(); this.renderScale(); this.renderLoop(); this.renderLegend(); this.renderControls();
    this.showEvent(Math.min(this.shown, this.events.length - 1), this.events, !this.running);
    if (!this.running) this.renderBeats(this.events[0].beats, -1);
    this.renderLook();
  }
  renderHead() {
    const bpm = this.$('.bpm'); if (bpm) bpm.textContent = `${this.bpm} bpm`;
    const tag = this.$('.pass-tag');
    if (tag) {
      const bits = [];
      if (this.running && this.pass > 0) bits.push(`Round ${this.pass + 1}`);
      if (this.mode === 'trade') bits.push(this.roleAt() === 'solo' ? 'your solo' : 'your chords');
      tag.textContent = bits.join(', ');
    }
    const zi = this.zoneList.indexOf(this.zone);
    if (zi >= 0) this.zonePos = zi;
    const z = this.$('.zone-val');
    if (z) {
      if (this.family === 'barre') { const p = M.barreNear(this.key, this.zone); z.textContent = `${p.home === '6' ? 'E' : 'A'} shape, fret ${p.homeFret}`; }
      else z.textContent = this.family === 'open' ? 'Open shapes' : `Shapes at fret ${this.zone}`;
    }
    const a = this.$('.area-val');
    if (a) {
      const ar = this.area;
      a.textContent = this.follow ? `Around fret ${Math.round(this.areaCenter())}` : ar.neck ? 'Whole neck' : `${ar.label}, frets ${ar.lo}–${ar.hi}`;
    }
  }
  renderControls() {
    $$('[data-mode]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === this.mode)));
    $$('[data-colours]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.colours === this.view.colours)));
    $$('[data-labels]', this.el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.labels === this.view.labels)));
    $$('[data-o]', this.el).forEach((cb) => { cb.checked = !!this[cb.dataset.o]; });
    const zm = this.$('[data-a="zone-"]'), zp = this.$('[data-a="zone+"]');
    if (zm) zm.disabled = this.zonePos <= 0;
    if (zp) zp.disabled = this.zonePos >= this.zoneList.length - 1;
    const am = this.$('[data-a="area-"]'), ap = this.$('[data-a="area+"]');
    if (am) am.disabled = this.areaIdx <= 0;
    if (ap) ap.disabled = this.areaIdx >= this.areas.length - 1;
    const fam = this.$('.fam-pick'); if (fam && fam.value !== this.family) fam.value = this.family;
    this.el.querySelector('.pg').dataset.role = this.roleAt();
  }
  renderScale() {
    const sel = this.$('.sc-pick');
    if (!sel) return;
    const list = M.scaleChoices(this.key, this.chords(), this.scaleIds());
    if (!list.some((x) => x.id === this.scale)) list.push({ id: this.scale, ...M.scaleFit(this.key, this.chords(), this.scale) });
    const groups = {};
    for (const x of list) (groups[x.level] = groups[x.level] || []).push(x);
    sel.innerHTML = ['fits', 'bluesy', 'some', 'no'].filter((g) => groups[g]).map((g) => `<optgroup label="${LEVEL_GROUP[g]}">${groups[g].map((x) => `<option value="${x.id}"${x.id === this.scale ? ' selected' : ''}>${esc(keyName(this.key))} ${esc(M.scaleWord(x.id))}</option>`).join('')}</optgroup>`).join('');
    const cur = list.find((x) => x.id === this.scale);
    let note = M.SCALE_SOUND[this.scale] || '';
    if (this.follow) note = 'The scale follows each chord: a pentatonic built on the chord you’re on.';
    else if (cur && (cur.level === 'some' || cur.level === 'no')) note += ` It rubs on ${names(this.key, cur.bad)}: play through the faded notes there.`;
    else if (cur && cur.level === 'bluesy') note += ' Bend the blue notes (marked ▲) up a little.';
    this.$('.sc-note').innerHTML = acc(note);
  }
  renderLoop() {
    const k = this.key;
    const bars = this.$('.loop-bars');
    if (!bars) return;
    const playing = this.running && !this.dirty ? this.shown : -1;
    bars.innerHTML = this.bars.map((b, i) => `${b.section ? `<span class="sec-label">${esc(b.section)}</span>` : ''}<button type="button" class="bar${i === this.sel ? ' sel' : ''}${i === playing ? ' on' : ''}" data-bar="${i}" style="--span:${Math.min(2, (b.beats || this.meter) / this.meter)}" aria-pressed="${i === this.sel}" aria-label="Bar ${i + 1}: ${esc(M.chordName(k, b.c))}"><span class="bar-num">${M.numberHTML(b.c)}</span><span class="bar-name">${acc(M.chordName(k, b.c))}</span></button>`).join('');
    bars.classList.toggle('has-part', this.bars.some((b) => (b.beats || this.meter) < this.meter));
    const groups = this.padGroups();
    this.padList = groups.flatMap((g) => g.chords);
    const inLoop = new Set(this.bars.map((b) => M.numberText(b.c)));
    // With a bar picked, outline the chords that often come after the bar before it.
    const prev = this.sel != null && this.bars.length > 1 ? this.bars[(this.sel - 1 + this.bars.length) % this.bars.length].c : null;
    const next = this.groupPads ? M.goodNext(k, this.minor, prev) : new Set();
    let outlined = 0;
    const pad = (c) => {
      const isNext = next.size && next.has(M.triadToken(k, c));
      if (isNext) outlined++;
      return `<button type="button" class="pad${inLoop.has(M.numberText(c)) ? ' in-loop' : ''}${isNext ? ' next' : ''}" data-pad="${this.padList.indexOf(c)}"><span class="bar-num">${M.numberHTML(c)}</span><span class="bar-name">${acc(M.chordName(k, c))}</span></button>`;
    };
    this.$('.pads').innerHTML = groups.map((g) => (g.label ? `<div class="pad-group"><span class="pad-group-h">${esc(g.label)}</span><div class="pad-row">${g.chords.map(pad).join('')}</div></div>` : `<div class="pad-row">${g.chords.map(pad).join('')}</div>`)).join('');
    this.$('.loop-msg').textContent = this.sel != null
      ? `Bar ${this.sel + 1}: tap a chord below to put it there.${outlined ? ` Outlined chords often come after ${M.chordName(k, prev)}.` : ''}`
      : this.dirty && this.running ? 'Your changes start next time round.' : this.mix ? 'A new order each time round. Watch the Next card.' : 'Tap a bar, then a chord, to change the order.';
    $$('[data-bar]', this.el).forEach((b) => { b.onclick = () => { const i = +b.dataset.bar; this.sel = this.sel === i ? null : i; this.renderLoop(); }; });
    $$('[data-pad]', this.el).forEach((b) => {
      b.onclick = () => {
        const c = this.padList[+b.dataset.pad];
        if (this.sel == null) { const v = voice(this.key, c, this.voiceStep(this.zone), this.zone, M.tonicOf(this.palette)); A.strum(v.sounding.filter((x) => x != null)); return; }
        this.bars[this.sel] = { c, beats: this.bars[this.sel].beats || this.meter, section: this.bars[this.sel].section };
        this.sel = this.sel + 1 < this.bars.length ? this.sel + 1 : null;
        this.applyEdit();
      };
    });
    this.renderLook();
  }
  // The chords under the loop: a space's own palette, or for songs and backings every chord that works, grouped.
  padGroups() {
    if (!this.groupPads) return [{ id: 'all', label: '', chords: this.palette }];
    const groups = M.chordGroups(this.key, this.minor, this.bars.map((b) => b.c), { dom: this.dom, family: this.family });
    const shown = new Set(groups.flatMap((g) => g.chords.map((c) => M.numberText(c))));
    const extra = uniqueChords(this.extra.chords.filter((c) => !shown.has(M.numberText(c))));
    if (extra.length) groups.push({ id: 'extra', label: this.extra.label, chords: extra });
    return groups;
  }
  renderLegend() {
    const el = this.$('.pg-legend');
    if (!el) return;
    const sw = (cls, txt, inner = '') => `<span><i class="lg ${cls}">${inner}</i>${txt}</span>`;
    let html;
    if (this.roleAt() === 'chords') html = sw('d-R', 'root') + sw('d-3', '3rd') + sw('d-5', '5th') + sw('d-7', '7th') + sw('ghost', 'the next shape');
    else if (this.view.colours === 'scale') html = `<span>Colours show each note’s place in the key:</span>${sw('d-R', '1')}${sw('d-3', '3rd')}${sw('d-5', '5th')}${sw('d-7', '7th')}${sw('d-x', 'the rest')}`;
    else {
      html = `<span>The chord now:</span>${sw('d-R', 'root')}${sw('d-3', '3rd')}${sw('d-5', '5th')}${sw('d-7', '7th')}${sw('d-x', '9th or 13th')}${sw('scale', 'other scale notes')}`;
      if (!this.view.hideClash) html += sw('scale faded-lg', 'rubs: play through it');
      html += sw('scale bend-lg', 'blue note: bend it up', '▲');
      if (this.view.bendTargets) html += sw('dashed', 'chord note to bend or slide to');
      if (this.view.near) html += sw('near-lg', 'chord note just outside the box');
    }
    if (this.roleAt() !== 'chords' && !this.follow && this.scale !== this.homeScale) html += sw('scale new-lg', `notes ${keyName(this.key)} ${M.scaleWord(this.scale)} adds`);
    el.innerHTML = html;
  }
  labelFor(n, tonicName) {
    if (this.view.labels === 'none') return '';
    if (this.view.labels === 'name') return n.name || M.pcName(n.pc, M.keyOf(this.key).flats);
    if (tonicName && tonicName !== M.keyOf(this.key).name) return M.degreeLabel(this.key, n.pc);
    return n.label;
  }
  get hidden() { return this.mystery && !this.revealed; }
  reveal() {
    this.revealed = true;
    this.el.querySelector('.pg').classList.remove('mystery');
    const m = this.$('.myst-msg');
    if (m) m.innerHTML = `It’s <b>${acc(keyName(this.key, this.minor))}</b>. Were you close?`;
    const b = this.$('[data-a=reveal]'); if (b) b.remove();
    this.renderAll();
  }
  drawNeck(ev, nx) {
    const box = this.$('.pg-neck');
    if (!box) return;
    if (this.hidden) {
      const p = this.mainPos();
      const w = window5(p.lo, p.hi, 6);
      box.innerHTML = neckSVG({ lefty: this.lefty, from: w.from, to: w.to, notes: [] });
      return;
    }
    if (this.roleAt() === 'chords') { this.drawShapes(ev, nx); return; }
    const pos = this.posFor(ev);
    const w = this.neckWindow();
    const tones = ev ? M.chordTones(this.key, ev.c) : [];
    const byChord = this.view.colours === 'chord' && ev;
    // Notes this scale adds to the one the backing started with get an amber ring: that's what changes the sound.
    const home = !this.follow && this.scale !== this.homeScale ? M.scalePcs(this.key, this.homeScale) : null;
    const isNew = (n) => (home && !home.has(n.pc) && !n.added ? ' new' : '');
    const notes = [];
    for (const n of pos.notes) {
      if (n.fret < w.from || n.fret > w.to) continue;
      const label = this.labelFor(n, pos.tonic);
      if (!byChord) { notes.push({ string: n.string, fret: n.fret, label, cls: degClass(pos.tonic ? M.degreeLabel(this.key, n.pc) : n.label) + isNew(n) }); continue; }
      const r = M.noteRole(n.pc, tones);
      if (r.role === 'chord') notes.push({ string: n.string, fret: n.fret, label, cls: degClass(r.label) + isNew(n) });
      else if (r.role === 'clash') { if (!this.view.hideClash) notes.push({ string: n.string, fret: n.fret, label, cls: 'd-scale' + isNew(n), faded: true }); }
      else if (r.role === 'blue') notes.push({ string: n.string, fret: n.fret, label, cls: 'd-scale' + isNew(n), bend: true });
      else notes.push({ string: n.string, fret: n.fret, label, cls: 'd-scale' + isNew(n) });
    }
    if (byChord && (this.view.bendTargets || this.view.near)) {
      const inPos = new Set(pos.notes.map((n) => n.string + ':' + n.fret));
      const scalePcs = new Set(pos.notes.map((n) => n.pc));
      const lo = Math.max(w.from, pos.lo - 1), hi = Math.min(w.to, pos.hi + 1);
      for (let s = 0; s < 6; s++) for (let f = lo; f <= hi; f++) {
        if (inPos.has(s + ':' + f)) continue;
        const t = tones.find((x) => x.pc === M.pcAt(s, f));
        if (!t) continue;
        if (scalePcs.has(t.pc)) { if (this.view.near) notes.push({ string: s, fret: f, label: '', cls: degClass(t.label) + ' small near' }); }
        else if (this.view.bendTargets) notes.push({ string: s, fret: f, label: this.view.labels === 'none' ? '' : t.label, cls: degClass(t.label) + ' outside' });
      }
    }
    box.innerHTML = neckSVG({ lefty: this.lefty, from: w.from, to: w.to, notes });
  }
  neckWindow() {
    if (this.area.neck && !this.follow) return { from: 0, to: 17 };
    if (this.follow) {
      const ps = this.events.map((e) => this.posFor(e));
      const lo = Math.min(...ps.map((p) => p.lo)), hi = Math.max(...ps.map((p) => p.hi));
      return window5(lo, hi, 6);
    }
    const p = this.mainPos();
    return window5(p.lo, p.hi, 6);
  }
  drawShapes(ev, nx) {
    const frets = this.events.flatMap((e) => [...e.v.frets, ...(e.v.extra || []).map((x) => x.fret)].filter((f) => f != null));
    const lo = Math.min(...frets), hi = Math.max(...frets);
    const w = window5(lo, hi, 6);
    const notes = [];
    const lab = (v, s) => (this.view.labels === 'none' ? '' : this.view.labels === 'name' ? v.names[s] : v.labels[s]);
    if (nx && nx !== ev) nx.v.frets.forEach((f, s) => { if (f != null) notes.push({ string: s, fret: f, label: '', cls: 'ghost' }); });
    if (ev) {
      ev.v.frets.forEach((f, s) => { if (f != null) notes.push({ string: s, fret: f, label: lab(ev.v, s), cls: degClass(ev.v.labels[s]) }); });
      for (const x of ev.v.extra || []) notes.push({ string: x.string, fret: x.fret, label: this.view.labels === 'none' ? '' : x.label, cls: degClass(x.label) + ' extra' });
    }
    this.$('.pg-neck').innerHTML = neckSVG({ lefty: this.lefty, from: w.from, to: w.to, notes });
  }
  showEvent(i, evs, idle = false) {
    this.shown = i;
    const ev = evs[i];
    if (!ev) return;
    const nx = i + 1 < evs.length ? evs[i + 1] : (this.upcoming ? this.upcoming.events[0] : (this.pendingBars ? null : evs[0]));
    const big = this.roleAt() === 'chords';
    if (this.hidden) {
      this.$('.now-slot').innerHTML = `<div class="cc cc-md cc-hidden"><div class="cc-num">${M.numberHTML(ev.c)}</div><div class="q-box" aria-hidden="true">?</div></div>`;
      this.$('.next-slot').innerHTML = nx ? `<p class="next-label">Next</p><div class="cc cc-sm cc-hidden"><div class="cc-num">${M.numberHTML(nx.c)}</div></div>` : '';
    } else {
      this.$('.now-slot').innerHTML = chordCard(ev.v, { size: big ? 'lg' : 'md', labels: this.labels, lefty: this.lefty });
      this.$('.next-slot').innerHTML = nx ? `<p class="next-label">Next</p>${chordCard(nx.v, { size: 'sm', labels: this.labels, lefty: this.lefty, where: false })}` : '';
    }
    $$('.loop-bars .bar', this.el).forEach((b) => b.classList.toggle('on', +b.dataset.bar === i && !idle && !this.dirty));
    this.drawNeck(ev, nx);
  }
  idea() {
    const pool = [...(this.roleAt() === 'chords' ? IDEAS.chords : IDEAS.solo), ...IDEAS.loop];
    // A space's own ideas come up first, then the general ones.
    const own = this.ideas.filter((x) => x !== this.lastIdea);
    let txt = own.length && (!this.ideaCount || this.ideaCount % 3 === 0) ? pick(own) : pick(pool);
    this.ideaCount = (this.ideaCount || 0) + 1;
    for (let k = 0; k < 5 && txt === this.lastIdea; k++) txt = pick(pool);
    this.lastIdea = txt;
    this.$('.pg-idea').textContent = txt;
    A.say(txt);
  }
  // Long chords (a whole section on one chord) still show four beat dots: the bar you're in.
  renderBeats(total, lit) { super.renderBeats(Math.min(4, total), lit < 0 ? -1 : lit % 4); }
}
