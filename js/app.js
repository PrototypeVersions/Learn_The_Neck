// Learn the Neck: screens and routing.
import * as M from './music.js';
import * as A from './audio.js';
import * as S from './store.js';
import { UNITS, SESSIONS, byCode, nextCode, STEP_LABEL } from './curriculum.js';
import { LOOPS, SONGS, RIFFS, GENRES } from './songs.js';
import { makeEngine, chartEditor, newChart, MapEngine, RiffEngine, FindEngine, PlayEngine, loopOptions, loopStep, stylesOn } from './engines.js';
import { PlaygroundEngine } from './playground.js';
import { neckSVG } from './diagram.js';
import { Listener } from './pitch.js';
import { $, $$, esc, acc, chordCard, toast, ago, download, copyText } from './ui.js';

const app = $('#app');
let current = null; // { engine, next, prev, cleanup }
let sessionClock = { code: null, t0: 0 };
const QNAMES = { maj: 'Major', min: 'Minor', '5': 'Power chord (5)', '7': 'Dominant 7', maj7: 'Major 7', m7: 'Minor 7', '6': '6', '9': '9', m9: 'Minor 9', '13': '13', '7#9': '7♯9', m7b5: 'Half-diminished (m7♭5)', dim: 'Diminished', sus4: 'Sus4', sus2: 'Sus2' };

// ---------------------------------------------------------------- setup
function applySettings() {
  const st = S.get().settings;
  if (st.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = st.theme;
  A.setVolumes(st.vol);
  A.setVoice(st.voice, st.voiceName);
}
function stopCurrent() {
  if (current) {
    try { current.engine && current.engine.stop(); } catch (e) { /* ignore */ }
    try { current.cleanup && current.cleanup(); } catch (e) { /* ignore */ }
  }
  current = null;
  A.quiet();
}
function mySong() {
  const st = S.get();
  return st.charts.find((c) => c.id === st.songId) || [...st.charts].sort((a, b) => b.updated - a.updated)[0] || null;
}
function engineCtx(extra = {}) {
  const st = S.get();
  return {
    settings: st.settings, state: st, chart: mySong(),
    onChartSaved: (c, asSong) => {
      const i = st.charts.findIndex((x) => x.id === c.id);
      if (i >= 0) st.charts[i] = c; else st.charts.push(c);
      if (asSong) st.songId = c.id;
      S.save(); toast(asSong ? 'Saved as your piece.' : 'Chart saved under Songs.');
    },
    onPhrase: (p) => { st.phrases.push(p); S.save(); },
    ...extra,
  };
}
function status(code) { const r = S.get().sessions[code]; return r ? r.status || null : null; }
function setNav(name) { $$('.topnav a').forEach((a) => { if (a.dataset.nav === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
function head(title, sub) { return `<div class="page-head"><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`; }
const sel = (cls, label, opts, cur) => `<label class="field"><span>${esc(label)}</span><select class="${cls}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${acc(t)}</option>`).join('')}</select></label>`;
const keyOpts = () => M.KEYS.map((k) => [k, k]);
const scaleOpts = () => Object.entries(M.SCALES).map(([k, v]) => [k, v.name]);
const famOpts = () => Object.entries(M.FAMILIES).map(([k, v]) => [k, v.name]);

// wake lock while practising
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && S.get().settings.wake && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && current && current.awake) keepAwake(true); });

// ---------------------------------------------------------------- home
function screenHome() {
  setNav('home');
  const st = S.get();
  const s = byCode(st.next.code) || SESSIONS[0];
  const rec = st.sessions[s.code] || {};
  const doneCount = SESSIONS.filter((x) => status(x.code) === 'done' || status(x.code) === 'again').length;
  const fresh = doneCount === 0 && !rec.status;
  const resumeStep = rec.status === 'started' && rec.step > 0 ? rec.step : 0;
  const days = []; const d = new Date();
  for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); days.push(!!st.days[S.dayKey(x)]); }
  const streak = S.streak();
  app.innerHTML = `<div class="home">
    <section class="pickup" aria-labelledby="pick">
      <p class="pickup-label" id="pick">${fresh ? 'Start here' : 'Pick up at'}</p>
      <div class="pickup-code" aria-label="Session ${s.code}">${s.code}</div>
      <div class="pickup-main"><h1>${esc(s.title)}</h1><p class="piece"><span class="genre">${esc(GENRES[s.genre] || '')}.</span> ${esc(s.piece)}</p></div>
      ${st.next.note ? `<p class="pickup-note"><b>Your note:</b> ${esc(st.next.note)}</p>` : ''}
      <div class="pickup-actions">
        <a class="btn primary big" href="#/s/${s.code}">${resumeStep ? `Continue ${s.code} at step ${resumeStep + 1}` : `Start ${s.code}`}</a>
        <a class="btn big" href="#/path">Choose another session</a>
      </div>
    </section>
    <section class="neckline" aria-labelledby="yn">
      <h2 id="yn">Your neck</h2>
      ${miniNeck(s.fret)}
      <p class="neck-caption">Fret ${s.fret}: ${esc(s.unit.title)}. ${doneCount} of ${SESSIONS.length} sessions done.</p>
      <div class="week" aria-label="Days you practised this week">${days.map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('')}<span class="muted">&nbsp;${streak > 1 ? `${streak} days in a row` : 'this week'}</span></div>
    </section>
    <section class="tools" aria-labelledby="tl">
      <h2 id="tl">Tools</h2>
      <ul class="tools-list">
        <li><a href="#/jam"><b>Jam</b><span>Backing loops and 80 well-known songs. Solo, play the chords, or take turns. Works with your loop pedal.</span></a></li>
        <li><a href="#/shapes"><b>Shapes</b><span>Any chord, every place on the neck, in the shapes you choose.</span></a></li>
        <li><a href="#/neck"><b>Neck map</b><span>Scales and boxes across the whole neck.</span></a></li>
        <li><a href="#/riffs"><b>Riffs and licks</b><span>All ${Object.keys(RIFFS).length} riffs as tab, in any key, at any speed.</span></a></li>
        <li><a href="#/find"><b>Note finder</b><span>A game for learning where every note is. Can listen through the mic.</span></a></li>
        <li><a href="#/tuner"><b>Tuner</b><span>Uses the microphone.</span></a></li>
        <li><a href="#/songs"><b>Songs</b><span>Your charts, written as numbers. Play them in any key.</span></a></li>
      </ul>
    </section>
    <section><button class="btn" type="button" data-a="copy">Copy where I am</button> <span class="muted">for jotting down or texting to yourself</span></section>
  </div>`;
  $('[data-a=copy]').onclick = async () => { (await copyText(whereText())) ? toast('Copied. Paste it anywhere.') : toast('Couldn’t copy on this browser.'); };
}
function miniNeck(here) {
  const st = S.get();
  return `<a class="mini-neck" href="#/path" aria-label="Your progress up the neck. You are at fret ${here}. Open the session list."><span class="nut"></span>${UNITS.map((u) => {
    const done = u.sessions.filter((s) => ['done', 'again'].includes(status(s.code))).length;
    const inl = [3, 5, 7, 9].includes(u.fret) ? '<span class="inl"></span>' : u.fret === 12 ? '<span class="inl2"><i></i><i></i></span>' : '';
    return `<span class="mf"><span class="fill" style="height:${(done / u.sessions.length) * 100}%"></span>${inl}${u.fret === here ? '<span class="here"></span>' : ''}<span class="num">${u.fret}</span></span>`;
  }).join('')}</a>`;
}
function whereText() {
  const st = S.get();
  const s = byCode(st.next.code) || SESSIONS[0];
  const done = SESSIONS.filter((x) => ['done', 'again'].includes(status(x.code))).map((x) => x.code);
  const checks = Object.keys(st.checks).sort((a, b) => a - b);
  return [`Learn the Neck: next up ${s.code}, ${s.title}.`, st.next.note ? `Note: ${st.next.note}` : '', done.length ? `Done: ${done.join(', ')}` : 'Nothing done yet.', checks.length ? `Stage checks passed: fret ${checks.join(', ')}` : ''].filter(Boolean).join('\n');
}

// ---------------------------------------------------------------- path
function screenPath() {
  setNav('path');
  const st = S.get();
  const here = (byCode(st.next.code) || SESSIONS[0]);
  app.innerHTML = `<div class="path-head"><div><h1>Up the neck</h1><p>Twelve frets, three sessions each. Pick any session, in any order. Each one is about 20 minutes, built around one piece of music.</p></div>
    <form class="jump" novalidate><label class="field"><span>Go to a session</span><input name="code" placeholder="3.2" inputmode="decimal" autocomplete="off" aria-describedby="jump-err"></label><button class="btn" type="submit">Go</button></form></div>
    <p class="err" id="jump-err" role="status"></p>
    <ol class="frets">${UNITS.map((u) => {
      const passed = !!st.checks[u.fret];
      const inl = [3, 5, 7, 9].includes(u.fret) ? '<span class="inlay"></span>' : u.fret === 12 ? '<span class="inlay"></span><span class="inlay"></span>' : '';
      return `<li class="fret" id="fret-${u.fret}">
        <div class="fret-wood" aria-hidden="true"><span class="fret-num">${u.fret}</span>${inl}${here.fret === u.fret ? '<span class="fret-here"></span>' : ''}${passed ? '<span class="fret-star">★</span>' : ''}</div>
        <div class="fret-body">
          <h2>${esc(u.title)}</h2><p class="genres">${u.genres.map((g) => GENRES[g]).join(', ')}</p>
          <p class="goal">${acc(u.goal)}</p>
          <ul class="sess">${u.sessions.map((s) => sessRow(s, here.code)).join('')}</ul>
          <div class="check${passed ? ' passed' : ''}"><label class="chk"><input type="checkbox" data-check="${u.fret}"${passed ? ' checked' : ''}> Stage check${passed ? ' passed' : ''}</label><p>${acc(u.check)}</p></div>
        </div></li>`;
    }).join('')}</ol>`;
  const f = $('.jump');
  f.onsubmit = (e) => {
    e.preventDefault();
    const v = f.code.value.trim().replace(',', '.');
    if (byCode(v)) location.hash = `#/s/${v}`;
    else $('#jump-err').textContent = v ? `There’s no session ${v}. Codes run from 1.1 to 12.3.` : 'Type a session code, like 3.2.';
  };
  $$('[data-check]').forEach((cb) => { cb.onchange = () => { S.update((s) => { if (cb.checked) s.checks[cb.dataset.check] = Date.now(); else delete s.checks[cb.dataset.check]; }); screenPath(); document.getElementById(`fret-${cb.dataset.check}`)?.scrollIntoView({ block: 'center' }); }; });
  document.getElementById(`fret-${here.fret}`)?.scrollIntoView({ block: 'center' });
}
function sessRow(s, nextCodeNow) {
  const r = S.get().sessions[s.code] || {};
  const st = r.status;
  const meta = r.plays ? `Played ${r.plays === 1 ? 'once' : `${r.plays} times`}, ${ago(r.last)}${st === 'again' ? '. Marked to repeat' : ''}${r.note ? `. Note: ${r.note}` : ''}` : st === 'started' ? `Started, at step ${(r.step || 0) + 1}` : esc(s.piece);
  return `<li><a href="#/s/${s.code}"${s.code === nextCodeNow ? ' class="is-next"' : ''}><span class="mark ${st || ''}" aria-label="${st ? { done: 'Done', again: 'Repeat next time', started: 'Started' }[st] : 'Not started'}"></span><span class="code">${s.code}</span><span class="t">${esc(s.title)}${s.check ? ' <span class="muted">(stage check)</span>' : ''}</span><span class="g">${esc(GENRES[s.genre] || '')}</span><span class="meta">${acc(meta)}</span></a></li>`;
}

// ---------------------------------------------------------------- session player (untimed)
function screenSession(code, stepArg) {
  setNav('path');
  const s = byCode(code);
  if (!s) { app.innerHTML = `${head('Session not found', `There’s no session ${esc(code)}.`)}<a class="btn" href="#/path">See all sessions</a>`; return; }
  const st = S.get();
  const rec = st.sessions[code] || (st.sessions[code] = { plays: 0 });
  if (!rec.status) rec.status = 'started';
  rec.opened = Date.now();
  if (sessionClock.code !== code) sessionClock = { code, t0: Date.now() };
  S.save();
  let i = Number.isFinite(stepArg) ? stepArg : (rec.status === 'started' ? rec.step || 0 : 0);
  i = Math.max(0, Math.min(s.steps.length - 1, i));
  const seen = new Set(rec.seen || []);
  app.innerHTML = `<section class="session">
    <header class="s-head">
      <div class="crumbs"><a href="#/path">All sessions</a><a href="#/">Home</a></div>
      <div class="s-title"><span class="code">${s.code}</span><h1>${esc(s.title)}</h1></div>
      <p class="s-piece"><span class="genre">${esc(GENRES[s.genre] || '')}.</span> ${acc(s.piece)}</p>
      <p class="s-why">${acc(s.why)}</p>
    </header>
    <nav class="steps-nav" aria-label="Steps in this session">${s.steps.map((stp, n) => `<button type="button" data-step="${n}"><span class="n">${n + 1}</span>${esc(stp.title)}</button>`).join('')}</nav>
    <div class="s-body">
      <aside class="s-do" aria-live="polite"></aside>
      <div class="s-stage"></div>
    </div>
    <p class="keys-hint">Keys: <kbd>Space</kbd> play or stop, <kbd>→</kbd> next, <kbd>←</kbd> back. A page-turner pedal works too.</p>
  </section>
  <footer class="s-foot"><div class="inner"><button class="btn" type="button" data-a="prev">Back</button><span class="pos"></span><button class="btn primary" type="button" data-a="next">Next step</button></div></footer>`;
  const draw = (n) => {
    if (current && current.engine) { try { current.engine.stop(); } catch (e) { /* ignore */ } }
    i = n; rec.step = n; seen.add(n); rec.seen = [...seen]; S.save();
    const stp = s.steps[i];
    $$('[data-step]').forEach((b) => { const k = +b.dataset.step; b.toggleAttribute('aria-current', k === i); if (k === i) b.setAttribute('aria-current', 'step'); b.classList.toggle('seen', seen.has(k) && k !== i); });
    $('.s-do').innerHTML = `<p class="kind">Step ${i + 1} of ${s.steps.length}: ${esc(STEP_LABEL[stp.type] || '')}</p><h2>${acc(stp.title)}</h2><ol class="do">${stp.do.map((t) => `<li>${acc(t)}</li>`).join('')}</ol>`;
    const stage = $('.s-stage');
    const engine = makeEngine(stage, stp, engineCtx({
      requestNext: () => go(1),
      getNote: () => rec.draft || '',
      setNote: (t) => { rec.draft = t; S.save(); },
    }));
    engine.mount();
    current = { engine, awake: true, next: () => go(1), prev: () => go(-1), cleanup: () => keepAwake(false) };
    keepAwake(true);
    $('.s-foot .pos').textContent = `Step ${i + 1} of ${s.steps.length}`;
    $('.s-foot [data-a=prev]').disabled = i === 0;
    $('.s-foot [data-a=next]').textContent = i === s.steps.length - 1 ? 'Finish session' : 'Next step';
    $('.steps-nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  const go = (d) => {
    const n = i + d;
    if (n < 0) return;
    if (n >= s.steps.length) { location.hash = `#/s/${code}/done`; return; }
    draw(n);
    window.scrollTo({ top: Math.min(window.scrollY, $('.steps-nav').offsetTop - 70) });
  };
  $$('[data-step]').forEach((b) => { b.onclick = () => draw(+b.dataset.step); });
  $('.s-foot [data-a=prev]').onclick = () => go(-1);
  $('.s-foot [data-a=next]').onclick = () => go(1);
  draw(i);
}

function screenDone(code) {
  setNav('path');
  const s = byCode(code);
  if (!s) { location.hash = '#/path'; return; }
  const st = S.get();
  const rec = st.sessions[code] || (st.sessions[code] = { plays: 0 });
  const nx = nextCode(code);
  const nxs = nx ? byCode(nx) : null;
  app.innerHTML = `<form class="done" novalidate>
    <h1>${s.code} done</h1>
    <p>Where do you want to pick up next time?</p>
    <div class="choices">
      ${nxs ? `<label class="choice"><input type="radio" name="next" value="next" checked><span><b>Go on to ${nxs.code}: ${esc(nxs.title)}</b><span>${esc(GENRES[nxs.genre] || '')}. ${acc(nxs.piece)}</span></span></label>` : ''}
      <label class="choice"><input type="radio" name="next" value="again"${nxs ? '' : ' checked'}><span><b>Repeat ${s.code} next time</b><span>Repeating is normal. The pieces get better the second time round.</span></span></label>
    </div>
    ${s.check ? `<div class="check"><label class="chk"><input type="checkbox" name="check"${st.checks[s.fret] ? ' checked' : ''}> Stage check for fret ${s.fret}: tick it if this is true now</label><p>${acc(s.unit.check)}</p></div>` : ''}
    <label class="field"><span>Note for next time (optional)</span><textarea name="note" rows="3" placeholder="Like: the hammer-on is still sloppy; start at the triad step">${esc(rec.draft || '')}</textarea></label>
    <div class="actions"><button class="btn primary big" type="submit">Save and finish</button><a class="btn" href="#/s/${s.code}">Back to the session</a></div>
  </form>`;
  $('.done').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const choice = f.next.value || 'again';
    const note = f.note.value.trim();
    const mins = sessionClock.code === code ? Math.min(60, Math.max(1, Math.round((Date.now() - sessionClock.t0) / 60000))) : 20;
    S.update((x) => {
      const r = x.sessions[code] || (x.sessions[code] = {});
      r.plays = (r.plays || 0) + 1; r.last = Date.now(); r.status = choice === 'again' ? 'again' : 'done'; r.note = note; r.step = 0; r.draft = '';
      x.next = { code: choice === 'again' || !nx ? code : nx, note };
      x.log.push({ at: Date.now(), code, min: mins, rating: choice, note });
      if (x.log.length > 1000) x.log = x.log.slice(-1000);
      if (f.check && f.check.checked) x.checks[s.fret] = Date.now();
      else if (f.check && !f.check.checked) delete x.checks[s.fret];
      S.addMinutes(mins);
    });
    S.askPersist();
    sessionClock = { code: null, t0: 0 };
    A.chime('done');
    location.hash = '#/';
    setTimeout(() => toast(`Saved. Next up: ${S.get().next.code}.`), 50);
  };
}

// ---------------------------------------------------------------- tools
function screenTools() {
  setNav('tools');
  app.innerHTML = `${head('Tools', 'Everything from the sessions, free to use any time.')}
  <ul class="tools-list">
    <li><a href="#/jam"><b>Jam</b><span>Backing loops and 80 well-known songs, with the scales that fit them. Solo, play the chords, or take turns.</span></a></li>
    <li><a href="#/shapes"><b>Shapes</b><span>Any chord, every place on the neck: power chords, triads, shells, 9ths and 13ths, drop-2s.</span></a></li>
    <li><a href="#/neck"><b>Neck map</b><span>Pentatonic boxes, modes and arpeggios across the neck, with playback.</span></a></li>
    <li><a href="#/riffs"><b>Riffs and licks</b><span>Tab with playback, in any key, slowed down or sped up.</span></a></li>
    <li><a href="#/find"><b>Note finder</b><span>Find notes on a string, or chord tones inside a shape. Listens through the mic.</span></a></li>
    <li><a href="#/tuner"><b>Tuner</b><span>Uses the microphone.</span></a></li>
    <li><a href="#/songs"><b>Songs</b><span>Write charts as numbers and play them in any key, with any shapes.</span></a></li>
  </ul>`;
}

function toolState(name, defaults) {
  const st = S.get();
  st.tools[name] = { ...defaults, ...(st.tools[name] || {}) };
  return st.tools[name];
}
function mountTool(stage, E, step, extraCtx = {}) {
  if (current && current.engine) { try { current.engine.stop(); } catch (e) { /* ignore */ } }
  const engine = new E(stage, step, engineCtx(extraCtx));
  engine.mount();
  current = { engine, awake: true, cleanup: () => keepAwake(false) };
  keepAwake(true);
  return engine;
}

function whereOpts(scale) {
  const n = M.SCALES[scale].arp ? 0 : M.boxCount(scale);
  const o = [];
  for (let b = 1; b <= n; b++) o.push([`box${b}`, `Box ${b}`]);
  if (n >= 3) o.push(['boxes12', 'Boxes 1 and 2'], ['boxes123', 'Boxes 1, 2 and 3']);
  o.push(['neck', 'Whole neck']);
  return o;
}
function whereSpec(w) {
  if (w === 'neck') return { neck: true };
  if (w === 'boxes12') return { boxes: [1, 2] };
  if (w === 'boxes123') return { boxes: [1, 2, 3] };
  return { box: +(w || 'box1').replace('box', '') || 1 };
}

function screenJam() {
  setNav('jam');
  const st = S.get();
  const on = stylesOn(st);
  const styles = Object.keys(GENRES).filter((g) => g !== 'any' && on(g));
  const t = toolState('jam', { genre: 'any', src: 'l:shuffleA', key: 'A', scales: {}, fams: {}, mode: 'solo', center: null });
  if (t.genre !== 'any' && !styles.includes(t.genre)) t.genre = 'any';
  app.innerHTML = `${head('Jam', 'Pick a backing and a key, then play. Solo, play the chords, or take turns. Change the chord order below the neck.')}
    <div class="controls">
      ${sel('j-genre', 'Style', [['any', 'All my styles'], ...styles.map((g) => [g, GENRES[g]])], t.genre)}
      <label class="field"><span>Backing</span><select class="j-src"></select></label>
      ${sel('j-key', 'Key', keyOpts(), t.key)}
    </div>
    <div class="stage"></div>`;
  const $g = $('.j-genre'), $src = $('.j-src'), $key = $('.j-key');
  const fillSrc = () => {
    $src.innerHTML = loopOptions(st, $g.value);
    if ([...$src.options].some((o) => o.value === t.src)) $src.value = t.src;
    t.src = $src.value;
  };
  const mount = () => {
    if (!$src.value) { $('.stage').innerHTML = '<p class="muted">No backings in this style. Turn styles on in Settings.</p>'; return; }
    const id = $src.value;
    const { step } = loopStep(id, st);
    const pstep = {
      ...step, key: $key.value, mode: t.mode,
      scale: t.scales[id] || step.scale, family: t.fams[id] || step.family || 'triadTop',
      area: t.center != null ? { center: t.center } : null,
    };
    mountTool($('.stage'), PlaygroundEngine, pstep, {
      onChange: (e) => { t.scales[id] = e.scale; t.fams[id] = e.family; t.mode = e.mode; t.center = e.area.neck ? null : e.areaCenter(); S.save(); },
      onView: (v) => { S.get().settings.pg = v; S.save(); },
    });
    S.save();
  };
  fillSrc();
  $g.onchange = () => { t.genre = $g.value; fillSrc(); onSrc(); };
  // Songs can sit in keys like C♯ (for C♯ minor); give those their own spelling in the menu.
  const fillKeys = (extra) => {
    const list = [...M.KEYS];
    if (extra && !list.includes(extra)) list.splice(list.findIndex((k) => M.keyOf(k).tonic.pc === M.keyOf(extra).tonic.pc), 1, extra);
    $key.innerHTML = list.map((k) => `<option${k === t.key ? ' selected' : ''}>${k}</option>`).join('');
    if (![...$key.options].some((o) => o.value === t.key)) $key.value = list.find((k) => M.keyOf(k).tonic.pc === M.keyOf(t.key).tonic.pc) || 'A';
  };
  const onSrc = () => {
    t.src = $src.value;
    if (!t.src) { mount(); return; }
    const { step } = loopStep($src.value, st);
    if (step.key) { t.key = step.key; fillKeys(step.key); }
    t.key = $key.value;
    mount();
  };
  { const { step } = loopStep($src.value || t.src, st); fillKeys(step.key); }
  $src.onchange = onSrc;
  $key.onchange = () => { t.key = $key.value; mount(); };
  mount();
}

function screenShapes() {
  setNav('tools');
  const t = toolState('shapes', { root: 'A', q: 'maj', family: 'triadTop' });
  app.innerHTML = `${head('Shapes', 'Pick a chord and a shape family to see every place you can play it, low to high. Tap a diagram to hear it.')}
    <div class="controls">
      ${sel('s-root', 'Root', keyOpts(), t.root)}
      ${sel('s-q', 'Chord', Object.entries(QNAMES), t.q)}
      ${sel('s-fam', 'Shapes', famOpts(), t.family)}
    </div>
    <p class="s-note muted"></p>
    <div class="shape-overview"></div>
    <div class="shape-list"></div>`;
  const draw = () => {
    t.root = $('.s-root').value; t.q = $('.s-q').value; t.family = $('.s-fam').value; S.save();
    const c = { deg: 1, alter: 0, quality: t.q, explicit: true };
    let list = [];
    if (t.family === 'barre') {
      for (const fam of ['E', 'A']) { const base = M.mod(M.keyOf(t.root).tonic.pc - M.OPEN_PC[fam === 'E' ? 0 : 1]); for (const f of [base, base + 12]) { const v = M.shapeVoicing(t.root, c, fam, f); if (v && Math.max(...v.frets.filter((x) => x != null)) <= 17) list.push(v); } }
      list.sort((a, b) => a.rootFret - b.rootFret);
    } else if (t.family === 'open') { const v = M.openVoicing(t.root, c); if (v) list = [v]; }
    else list = M.gripPositions(t.root, c, t.family);
    const mapped = t.family !== 'barre' && t.family !== 'open' ? M.familyQuality(t.family, t.q) : t.q;
    const note = $('.s-note');
    if (!list.length) note.innerHTML = t.family === 'open' ? `There’s no common open shape for ${acc(t.root + M.QUAL[t.q].name)}. Try another family.` : `No ${esc(M.FAMILIES[t.family].short)} for this chord. Try another family.`;
    else note.innerHTML = mapped !== t.q ? `${esc(M.FAMILIES[t.family].name)} don’t have a plain ${esc(QNAMES[t.q].toLowerCase())}, so these are the nearest: ${acc(t.root + M.QUAL[mapped].name)}.` : `${list.length} place${list.length > 1 ? 's' : ''} on the neck.`;
    const lefty = S.get().settings.lefty;
    // One neck with every position, so you see how the shapes tile the whole fretboard.
    const seen = new Map();
    list.forEach((v) => v.frets.forEach((f, st2) => { if (f != null && f <= 17) seen.set(st2 + ':' + f, { string: st2, fret: f, label: v.labels[st2] }); }));
    $('.shape-overview').innerHTML = list.length ? `<div class="neck-wrap">${neckSVG({ lefty, from: 0, to: 17, notes: [...seen.values()] })}</div>` : '';
    $('.shape-list').innerHTML = list.map((v, n) => `<div class="shape-item"><p class="pos-n">Place ${n + 1}${v.grip ? `: ${esc(v.grip.name)}` : ''}</p>${chordCard(v, { size: 'md', num: false, labels: S.get().settings.labels, lefty })}</div>`).join('');
  };
  $$('.controls select').forEach((s) => { s.onchange = draw; });
  draw();
}

function screenNeck() {
  setNav('tools');
  const t = toolState('neck', { key: 'A', scale: 'minpent', where: 'box1', high: false });
  app.innerHTML = `${head('Neck map', 'Any scale, box by box or across the whole neck. Press Play to hear it up and down.')}
    <div class="controls">${sel('n-key', 'Key', keyOpts(), t.key)}${sel('n-scale', 'Scale', scaleOpts(), t.scale)}<label class="field"><span>Where</span><select class="n-where"></select></label><label class="chk"><input type="checkbox" class="n-high"${t.high ? ' checked' : ''}> Up an octave</label></div>
    <div class="stage"></div>`;
  const $w = $('.n-where');
  const fill = () => { $w.innerHTML = whereOpts($('.n-scale').value).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if ([...$w.options].some((o) => o.value === t.where)) $w.value = t.where; };
  const mount = () => {
    t.key = $('.n-key').value; t.scale = $('.n-scale').value; t.where = $w.value; t.high = $('.n-high').checked; S.save();
    const arp = M.SCALES[t.scale].arp;
    const spec = arp ? { neck: true } : whereSpec(t.where);
    mountTool($('.stage'), MapEngine, { type: 'map', key: t.key, scale: t.scale, ...spec, minFret: t.high ? 10 : 0, bpm: 84 });
  };
  fill();
  $('.n-key').onchange = mount; $w.onchange = mount; $('.n-high').onchange = mount;
  $('.n-scale').onchange = () => { fill(); mount(); };
  mount();
}

function screenRiffs() {
  setNav('tools');
  const t = toolState('riffs', { id: 'boogie', key: null });
  const on = stylesOn(S.get());
  const groups = {};
  for (const [id, r] of Object.entries(RIFFS)) if (on(r.genre)) (groups[r.genre] = groups[r.genre] || []).push([id, r]);
  if (!RIFFS[t.id] || !on(RIFFS[t.id].genre)) { t.id = 'boogie'; t.key = null; }
  app.innerHTML = `${head('Riffs and licks', 'Original riffs and licks in the styles you’re learning, as tab. Change the key and the tab moves with it.')}
    <div class="controls">
      <label class="field"><span>Riff</span><select class="r-id">${Object.entries(groups).map(([g, list]) => `<optgroup label="${esc(GENRES[g] || g)}">${list.map(([id, r]) => `<option value="${id}"${id === t.id ? ' selected' : ''}>${esc(r.title)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label class="field"><span>Key</span><select class="r-key"></select></label>
    </div><div class="stage"></div>`;
  const fillKey = () => { const r = RIFFS[$('.r-id').value]; $('.r-key').innerHTML = M.KEYS.map((k) => `<option${k === (t.key || r.key) ? ' selected' : ''}>${k}</option>`).join(''); };
  const mount = () => { t.id = $('.r-id').value; t.key = $('.r-key').value; S.save(); mountTool($('.stage'), RiffEngine, { type: 'riff', riff: t.id, key: t.key }); };
  fillKey();
  $('.r-id').onchange = () => { t.key = null; fillKey(); mount(); };
  $('.r-key').onchange = mount;
  mount();
}

function screenFind() {
  setNav('tools');
  const t = toolState('find', { mode: 'note', strings: [0, 1], all: false, key: 'A', family: 'shell', tones: ['3', '♭7'] });
  const NAT = ['E', 'F', 'G', 'A', 'B', 'C', 'D'];
  const ALL = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  app.innerHTML = `${head('Note finder', 'A quick game for learning the neck. Turn on the microphone and the app hears whether you found it.')}
    <div class="controls">
      <div class="seg" role="group" aria-label="Game"><button type="button" data-mode="note">Notes on a string</button><button type="button" data-mode="tone">Chord tones</button></div>
      <div class="opts"></div>
    </div><div class="stage"></div>`;
  const drawOpts = () => {
    $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === t.mode)));
    $('.opts').innerHTML = t.mode === 'note'
      ? `<div class="row">${[0, 1, 2, 3, 4, 5].map((s) => `<label class="chk"><input type="checkbox" data-s="${s}"${t.strings.includes(s) ? ' checked' : ''}> ${M.STRING_NAME[s]}</label>`).join('')}<label class="chk"><input type="checkbox" class="f-all"${t.all ? ' checked' : ''}> Sharps and flats too</label></div>`
      : `<div class="row">${sel('f-key', 'Key', keyOpts(), t.key)}${sel('f-fam', 'Shapes', famOpts().filter(([k]) => !['open', 'power', 'boogie'].includes(k)), t.family)}${['R', '3', '5', '♭7'].map((x) => `<label class="chk"><input type="checkbox" data-t="${x}"${t.tones.includes(x) ? ' checked' : ''}> ${acc(x === 'R' ? 'root' : 'the ' + x)}</label>`).join('')}</div>`;
    $$('.opts input, .opts select').forEach((el) => { el.onchange = () => { read(); mount(); }; });
  };
  const read = () => {
    if (t.mode === 'note') { t.strings = $$('[data-s]').filter((c) => c.checked).map((c) => +c.dataset.s); if (!t.strings.length) t.strings = [0]; t.all = $('.f-all').checked; }
    else { t.key = $('.f-key').value; t.family = $('.f-fam').value; t.tones = $$('[data-t]').filter((c) => c.checked).map((c) => c.dataset.t); if (!t.tones.length) t.tones = ['3']; }
    S.save();
  };
  const mount = () => {
    const step = t.mode === 'note'
      ? { type: 'find', mode: 'note', notes: t.all ? ALL : NAT, strings: t.strings }
      : { type: 'find', mode: 'tone', keys: [t.key], family: t.family, zone: 6, chords: ['1⁷', '4⁷', '5⁷', '2m7', '6m7', '1maj7'], tones: t.tones };
    mountTool($('.stage'), FindEngine, step);
  };
  $$('[data-mode]').forEach((b) => { b.onclick = () => { t.mode = b.dataset.mode; S.save(); drawOpts(); mount(); }; });
  drawOpts(); mount();
}

function screenTuner() {
  setNav('tools');
  const targets = [40, 45, 50, 55, 59, 64];
  app.innerHTML = `${head('Tuner', 'Play one string at a time. Standard tuning: E A D G B E.')}
    <div class="tuner"><div class="tuner-note" aria-live="polite">–</div><div class="tuner-bar" aria-hidden="true"><i></i></div><div class="tuner-cents">Press Start and allow the microphone.</div>
    <button class="btn primary big" type="button" data-a="go">Start</button></div>`;
  let mic = null;
  const btn = $('[data-a=go]');
  const stop = () => { if (mic) { mic.stop(); mic = null; } btn.textContent = 'Start'; };
  btn.onclick = async () => {
    if (mic) { stop(); return; }
    try {
      mic = new Listener((p) => {
        if (!p) return;
        const near = targets.reduce((a, b) => (Math.abs(b - p.midi) < Math.abs(a - p.midi) ? b : a));
        const name = M.pcName(p.pc, false);
        $('.tuner-note').textContent = name;
        $('.tuner-bar i').style.left = `${50 + Math.max(-50, Math.min(50, p.cents))}%`;
        $('.tuner-cents').textContent = `${p.cents > 0 ? '+' : ''}${p.cents} cents${Math.abs(p.midi - near) <= 1 ? `, nearest string: ${M.STRING_NAME[targets.indexOf(near)]}` : ''}`;
        $('.tuner').classList.toggle('in-tune', Math.abs(p.cents) <= 5);
      });
      await mic.start();
      btn.textContent = 'Stop';
    } catch (e) { mic = null; $('.tuner-cents').textContent = 'The microphone isn’t available. Check that this site is allowed to use it.'; }
  };
  current = { engine: null, cleanup: stop };
}

// ---------------------------------------------------------------- songs
function screenSongs() {
  setNav('tools');
  const st = S.get();
  const charts = [...st.charts].sort((a, b) => b.updated - a.updated);
  app.innerHTML = `${head('Songs', 'Charts written as numbers, so they work in any key and with any shapes. Your piece is the one sessions 12.1 to 12.3 use.')}
    <p><a class="btn primary" href="#/songs/edit/new">New chart</a></p>
    ${charts.length ? `<ul class="list-plain">${charts.map((c) => `<li><div><span class="title">${esc(c.title)}</span>${c.id === st.songId ? ' <span class="muted">(your piece)</span>' : ''}<br><span class="muted">Key of ${acc(c.key)}${c.minor ? ' minor' : ''}, ${c.bpm} bpm. ${c.sections.map((s) => `${esc(s.name)}: ${acc(s.prog)}`).join('. ')}</span></div>
      <div class="row"><a class="btn" href="#/songs/play/${c.id}">Play</a><a class="btn ghost" href="#/songs/edit/${c.id}">Edit</a>${c.id !== st.songId ? `<button class="btn ghost" type="button" data-song="${c.id}">Make it my piece</button>` : ''}<button class="btn ghost danger" type="button" data-del="${c.id}">Delete</button></div></li>`).join('')}</ul>`
      : '<p class="muted">No charts yet. Write one here, or in session 12.1.</p>'}
    ${st.phrases.length ? `<h2 style="margin-top:28px;font:700 28px/1 var(--display)">Phrases you saved</h2><ul class="list-plain">${st.phrases.slice().reverse().map((p) => `<li><span><b>${acc(p.notes)}</b> <span class="muted">in ${acc(p.key)}, ${esc((M.SCALES[p.scale] || {}).name || '')}, ${ago(p.at)}</span></span></li>`).join('')}</ul>` : ''}`;
  $$('[data-song]').forEach((b) => { b.onclick = () => { S.update((x) => { x.songId = b.dataset.song; }); screenSongs(); toast('That’s your piece now.'); }; });
  $$('[data-del]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.armed) { S.update((x) => { x.charts = x.charts.filter((c) => c.id !== b.dataset.del); if (x.songId === b.dataset.del) x.songId = null; }); screenSongs(); toast('Chart deleted.'); }
      else { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Delete'; } }, 4000); }
    };
  });
}
function screenSongEdit(id) {
  setNav('tools');
  const st = S.get();
  const chart = id === 'new' ? newChart() : st.charts.find((c) => c.id === id);
  if (!chart) { location.hash = '#/songs'; return; }
  app.innerHTML = `${head(id === 'new' ? 'New chart' : 'Edit chart')}<div class="ed"></div><p><a href="#/songs">Back to Songs</a></p>`;
  chartEditor($('.ed'), chart, { onSave: (c) => { engineCtx().onChartSaved(c, !S.get().songId); location.hash = `#/songs/play/${c.id}`; } });
}
function screenSongPlay(id) {
  setNav('tools');
  const st = S.get();
  const chart = st.charts.find((c) => c.id === id);
  if (!chart) { location.hash = '#/songs'; return; }
  const t = toolState('songplay', { family: chart.family || 'triadTop', zone: 6 });
  app.innerHTML = `${head(chart.title, `Key of ${acc(chart.key)}${chart.minor ? ' minor' : ''}. <a href="#/songs/edit/${chart.id}">Edit the chart</a>`)}
    <div class="controls">${sel('p-key', 'Key', keyOpts(), chart.key)}${sel('p-fam', 'Shapes', famOpts(), chart.family || t.family)}${sel('p-zone', 'Around fret', [[3, '3'], [5, '5'], [7, '7'], [9, '9'], [12, '12']], t.zone)}</div>
    <div class="stage"></div>`;
  const mount = () => {
    t.family = $('.p-fam').value; t.zone = +$('.p-zone').value; S.save();
    mountTool($('.stage'), PlayEngine, { type: 'play', source: 'chart', family: t.family, zone: t.zone }, { chart: { ...chart, key: $('.p-key').value, family: t.family } });
  };
  $$('.controls select').forEach((s) => { s.onchange = mount; });
  mount();
}

// ---------------------------------------------------------------- settings
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
function screenSettings() {
  setNav('settings');
  const st = S.get();
  const set = st.settings;
  const vols = [['voice', 'Spoken calls'], ['band', 'Band'], ['click', 'Click'], ['guitar', 'Guitar sounds'], ['chime', 'Chimes']];
  app.innerHTML = `<div class="settings">
    ${head('Settings')}
    <section><h2>Sound</h2>
      ${vols.map(([k, l]) => `<div class="vol"><label for="v-${k}">${l}</label><input id="v-${k}" type="range" min="0" max="100" step="5" value="${set.vol[k]}" data-vol="${k}"><output for="v-${k}">${set.vol[k]}%</output></div>`).join('')}
      <div class="row">${sel('voice', 'Calls and cues', [['voice', 'Spoken'], ['beep', 'Beep'], ['off', 'Silent']], set.voice)}
        <label class="field"><span>Voice</span><select class="voiceName"><option value="">Automatic</option>${A.voices().map((v) => `<option${v.name === set.voiceName ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
        <button class="btn" type="button" data-a="test">Test</button></div>
      <label class="chk"><input type="checkbox" class="countIn"${set.countIn ? ' checked' : ''}> Count in before the band starts</label>
    </section>
    <section><h2>Styles</h2>
      <p>Backings, riffs and suggestions only come from the styles you switch on.</p>
      <div class="row">${Object.entries(GENRES).filter(([g]) => g !== 'any').map(([g, name]) => `<label class="chk"><input type="checkbox" data-style="${g}"${stylesOn(st)(g) ? ' checked' : ''}> ${esc(name)}</label>`).join('')}</div>
    </section>
    <section><h2>Display</h2>
      <div class="row">${sel('theme', 'Theme', [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']], set.theme)}${sel('labels', 'Dots on chord diagrams show', [['degree', 'Degrees (R, 3, 5, ♭7)'], ['note', 'Note names'], ['finger', 'Fingers']], set.labels)}</div>
      <label class="chk"><input type="checkbox" class="lefty"${set.lefty ? ' checked' : ''}> Left-handed diagrams</label>
      <label class="chk"><input type="checkbox" class="wake"${set.wake ? ' checked' : ''}> Keep the screen on while practising</label>
    </section>
    <section><h2>Install</h2>
      <p>Add Learn the Neck to your home screen or dock and it works offline, like an app. On iPhone or iPad: tap Share, then Add to Home Screen.</p>
      <div class="row"><button class="btn" type="button" data-a="install"${installEvt ? '' : ' hidden'}>Install the app</button></div>
    </section>
    <section><h2>Your progress</h2>
      <p>Progress saves in this browser automatically. To move it to another device, copy your progress code here and paste it there.</p>
      <div class="row"><button class="btn" type="button" data-a="code">Copy my progress code</button><button class="btn" type="button" data-a="where">Copy where I am</button><button class="btn" type="button" data-a="backup">Download a backup</button>
        <label class="btn ghost">Restore a backup<input type="file" accept="application/json,.json" class="restore" hidden></label></div>
      <label class="field"><span>Paste a progress code from another device</span><textarea class="paste" rows="2" placeholder="LTN1..."></textarea></label>
      <div class="row"><button class="btn" type="button" data-a="load">Load this code</button><span class="load-msg muted" role="status"></span></div>
      <div class="row"><button class="btn ghost danger" type="button" data-a="reset">Erase all progress</button></div>
    </section>
    <section><h2>About</h2>
      <p>Learn the Neck: play your way around the guitar neck in rock, blues, jazz, funk and soul, with movable chord shapes and solos everywhere on the neck. It grew out of a 12-week “Guitar by Numbers” plan, so chords are named by number (1, 4, 5, 6m) as well as by letter.</p>
      <p class="muted">Fonts: Big Shoulders and Atkinson Hyperlegible Next (SIL Open Font License); flat and sharp signs from DejaVu Sans. All riffs and licks are original. Song backings use each song’s chords only; the band and its parts are the app’s own.</p>
    </section></div>`;
  const save = () => { S.save(); applySettings(); };
  $$('[data-vol]').forEach((r) => { r.oninput = () => { set.vol[r.dataset.vol] = +r.value; r.nextElementSibling.textContent = `${r.value}%`; save(); }; });
  $('.voice').onchange = (e) => { set.voice = e.target.value; save(); };
  $('.voiceName').onchange = (e) => { set.voiceName = e.target.value; save(); };
  $('[data-a=test]').onclick = () => { A.ensureAudio(); A.say('Five seven. Key of B flat.'); A.chime('step'); };
  $('.countIn').onchange = (e) => { set.countIn = e.target.checked; save(); };
  $$('[data-style]').forEach((cb) => { cb.onchange = () => { set.styles = { ...(set.styles || {}), [cb.dataset.style]: cb.checked }; save(); }; });
  $('.theme').onchange = (e) => { set.theme = e.target.value; save(); };
  $('.labels').onchange = (e) => { set.labels = e.target.value; save(); };
  $('.lefty').onchange = (e) => { set.lefty = e.target.checked; save(); };
  $('.wake').onchange = (e) => { set.wake = e.target.checked; save(); };
  const ib = $('[data-a=install]');
  ib.onclick = async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; ib.hidden = true; } };
  $('[data-a=code]').onclick = async () => { const code = await S.transferCode(); (await copyText(code)) ? toast('Progress code copied. Paste it on your other device.') : toast('Couldn’t copy on this browser.'); };
  $('[data-a=where]').onclick = async () => { (await copyText(whereText())) && toast('Copied.'); };
  $('[data-a=backup]').onclick = () => download(`learn-the-neck-backup-${S.dayKey()}.json`, S.exportJSON());
  $('.restore').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { S.importJSON(await file.text()); applySettings(); toast('Backup restored.'); screenSettings(); } catch (err) { toast(err.message || 'That file couldn’t be read.'); }
  };
  $('[data-a=load]').onclick = async () => {
    const msg = $('.load-msg');
    try { await S.readTransferCode($('.paste').value); applySettings(); msg.textContent = 'Progress loaded.'; toast('Progress loaded.'); } catch (err) { msg.textContent = err.message || 'That code couldn’t be read.'; }
  };
  const rb = $('[data-a=reset]');
  rb.onclick = () => {
    if (rb.dataset.armed) { localStorage.removeItem('learn-the-neck:v1'); S.load(); applySettings(); toast('Progress erased.'); location.hash = '#/'; }
    else { rb.dataset.armed = '1'; rb.textContent = 'Tap again to erase everything'; setTimeout(() => { if (rb.isConnected) { delete rb.dataset.armed; rb.textContent = 'Erase all progress'; } }, 4000); }
  };
}

// ---------------------------------------------------------------- router
function route() {
  stopCurrent();
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  window.scrollTo(0, 0);
  const [a, b, c] = parts;
  if (!a) screenHome();
  else if (a === 'path') screenPath();
  else if (a === 's' && b && c === 'done') screenDone(b);
  else if (a === 's' && b) screenSession(b, c != null ? Number(c) : undefined);
  else if (a === 'jam') screenJam();
  else if (a === 'tools') screenTools();
  else if (a === 'shapes') screenShapes();
  else if (a === 'neck') screenNeck();
  else if (a === 'riffs') screenRiffs();
  else if (a === 'find') screenFind();
  else if (a === 'tuner') screenTuner();
  else if (a === 'songs' && b === 'edit') screenSongEdit(c || 'new');
  else if (a === 'songs' && b === 'play') screenSongPlay(c);
  else if (a === 'songs') screenSongs();
  else if (a === 'settings') screenSettings();
  else screenHome();
  app.focus({ preventScroll: true });
}

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (!current || !current.engine) return;
  if (e.code === 'Space') {
    if (e.target.closest('button, a, summary, label')) return;
    e.preventDefault();
    if (current.engine.hasTransport) current.engine.toggle();
  } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault();
    if (!current.engine.advance() && current.next) current.next();
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    if (!current.engine.back() && current.prev) current.prev();
  }
});
document.addEventListener('click', (e) => {
  const fig = e.target.closest('[data-strum]');
  if (fig && !e.target.closest('button, a')) {
    try { A.strum(JSON.parse(fig.dataset.strum).filter((x) => x != null)); } catch (err) { /* ignore */ }
  }
});
window.addEventListener('pointerdown', () => { A.ensureAudio(); }, { once: true });
window.addEventListener('hashchange', route);

S.load();
applySettings();
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
