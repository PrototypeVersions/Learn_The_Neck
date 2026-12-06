// Learn the Neck: screens and routing.
import * as M from './music.js';
import * as A from './audio.js';
import * as S from './store.js';
import { SPACES, STAGES, SPACE_BY_ID, MYSTERY_LOOPS } from './spaces.js';
import { LOOPS, SONGS, RIFFS, GENRES, GROOVES } from './songs.js';
import { chartEditor, newChart, MapEngine, RiffEngine, FindEngine, loopOptions, loopStep, stylesOn, songTitle } from './engines.js';
import { PlaygroundEngine } from './playground.js';
import { neckSVG } from './diagram.js';
import { Listener } from './pitch.js';
import { parseSpaceCode, spaceCode, SPACE_CODE_HELP } from './spacecode.js';
import { guideHTML, wireGuide } from './guide.js';
import { analyse, quickChord, frameSize, Capture, decodeFile, loopProg, chordToken, keyName as heardKey, chordName as heardChord } from './listen.js';
import { $, $$, esc, acc, chordCard, toast, ago, download, copyText, pick } from './ui.js';

const app = $('#app');
let current = null; // { engine, next, prev, cleanup }
let spaceTick = 0; // counts time in a space while the band plays
const QNAMES = { maj: 'Major', min: 'Minor', '5': 'Power chord (5)', '7': 'Dominant 7', maj7: 'Major 7', m7: 'Minor 7', '6': '6', '9': '9', m9: 'Minor 9', '13': '13', '7#9': '7♯9', m7b5: 'Half-diminished (m7♭5)', dim: 'Diminished', sus4: 'Sus4', sus2: 'Sus2' };

// ---------------------------------------------------------------- setup
function applySettings() {
  const st = S.get().settings;
  if (st.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = st.theme;
  A.setVolumes(st.vol);
  A.setVoice(st.voice, st.voiceName);
}
function stopCurrent() {
  clearInterval(spaceTick); spaceTick = 0;
  stopListening();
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
      S.save(); toast('Chart saved.');
    },
    onPhrase: (p) => { st.phrases.push(p); S.save(); },
    ...extra,
  };
}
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

// ---------------------------------------------------------------- spaces: where you are
const PLAYED_SEC = 30; // a space counts as played once you've played in it for half a minute
function spacesOn(st = S.get()) { const on = stylesOn(st); return SPACES.filter((x) => on(x.style)); }
function spaceRec(id) { const st = S.get(); st.spaces = st.spaces || {}; return st.spaces[id] || (st.spaces[id] = { sec: 0, plays: 0 }); }
function peekRec(id) { return (S.get().spaces || {})[id] || { sec: 0, plays: 0 }; }
const isPlayed = (id) => peekRec(id).sec >= PLAYED_SEC;
const isKnown = (id) => !!peekRec(id).known;
function nextNew(list = spacesOn()) { return list.find((x) => !isPlayed(x.id) && !isKnown(x.id)) || null; }
// The space you've played but not been back to for longest (ties: the one with the least time in it).
function revisit(list = spacesOn(), except = null) {
  const c = list.filter((x) => isPlayed(x.id) && !isKnown(x.id) && (!except || x.id !== except.id));
  c.sort((a, b) => (peekRec(a.id).last || 0) - (peekRec(b.id).last || 0) || peekRec(a.id).sec - peekRec(b.id).sec);
  return c[0] || null;
}
const mins = (sec) => Math.max(1, Math.round(sec / 60));
function spaceIndex(sp) { const list = SPACES.filter((x) => x.stage === sp.stage); return list.indexOf(sp) + 1; }

// ---------------------------------------------------------------- home
function screenHome() {
  setNav('home');
  const st = S.get();
  const list = spacesOn(st);
  const fresh = !list.some((x) => isPlayed(x.id) || isKnown(x.id));
  const nx = nextNew(list);
  const back = revisit(list, nx);
  const main = nx || back || list[0];
  const days = []; const d = new Date();
  for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); days.push(!!st.days[S.dayKey(x)]); }
  const streak = S.streak();
  const done = list.filter((x) => isPlayed(x.id) || isKnown(x.id)).length;
  app.innerHTML = `<div class="home">
    <section class="pickup" aria-labelledby="pick">
      <p class="pickup-label" id="pick">${fresh ? 'Start here' : nx ? 'Next new space' : 'Play again'}</p>
      <div class="pickup-code" aria-label="Stage ${main.stage}">${main.stage}</div>
      <div class="pickup-main"><p class="stage-name">Stage ${main.stage}: ${esc(STAGES[main.stage])}</p><h1>${acc(main.title)}</h1><p class="piece">${acc(main.new)}</p></div>
      <div class="pickup-actions">
        <a class="btn primary big" href="#/space/${main.id}">Play</a>
        ${back && back !== main ? `<a class="btn big" href="#/space/${back.id}">Revisit: ${acc(back.title)}</a>` : ''}
        <a class="btn big ghost" href="#/spaces">All spaces</a>
      </div>
      ${fresh ? '<p class="pickup-note">Already know some of this? Open <a href="#/spaces">All spaces</a> and tick the ones you know, and they won’t be suggested.</p>' : ''}
    </section>
    <section class="neckline" aria-labelledby="yn">
      <h2 id="yn">Your neck</h2>
      ${miniNeck(main.stage)}
      <p class="neck-caption">${done} of ${list.length} spaces played or known.</p>
      <div class="week" aria-label="Days you practised this week">${days.map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('')}<span class="muted">&nbsp;${streak > 1 ? `${streak} days in a row` : 'this week'}</span></div>
    </section>
    <section class="tools" aria-labelledby="tl">
      <h2 id="tl">Tools</h2>
      <ul class="tools-list">
        <li><a href="#/jam"><b>Jam</b><span>Backing loops and ${SONGS.length} well-known songs. Solo, play the chords, or take turns.</span></a></li>
        <li><a href="#/shapes"><b>Shapes</b><span>Any chord, every place on the neck, in the shapes you choose.</span></a></li>
        <li><a href="#/neck"><b>Neck map</b><span>Scales and boxes across the whole neck.</span></a></li>
        <li><a href="#/riffs"><b>Riffs and licks</b><span>Original riffs as tab, in any key, at any speed.</span></a></li>
        <li><a href="#/find"><b>Note finder</b><span>A game for learning where every note is. Can listen through the mic.</span></a></li>
        <li><a href="#/tuner"><b>Tuner</b><span>Uses the microphone.</span></a></li>
        <li><a href="#/songs"><b>Your charts</b><span>Write songs as numbers and play them in any key.</span></a></li>
      </ul>
    </section>
    <p class="guide-link"><a href="#/guide">New here, or want to know everything the app does? Read the guide</a></p>
    <section><button class="btn" type="button" data-a="copy">Copy where I am</button> <span class="muted">for jotting down or texting to yourself</span></section>
  </div>`;
  $('[data-a=copy]').onclick = async () => { (await copyText(whereText())) ? toast('Copied. Paste it anywhere.') : toast('Couldn’t copy on this browser.'); };
}
function miniNeck(here) {
  const list = spacesOn();
  return `<a class="mini-neck" href="#/spaces" aria-label="Your progress up the neck, stage ${here} of 12. Open all spaces."><span class="nut"></span>${Object.keys(STAGES).map(Number).map((n) => {
    const sp = list.filter((x) => x.stage === n);
    const done = sp.filter((x) => isPlayed(x.id) || isKnown(x.id)).length;
    const inl = [3, 5, 7, 9].includes(n) ? '<span class="inl"></span>' : n === 12 ? '<span class="inl2"><i></i><i></i></span>' : '';
    return `<span class="mf"><span class="fill" style="height:${sp.length ? (done / sp.length) * 100 : 0}%"></span>${inl}${n === here ? '<span class="here"></span>' : ''}<span class="num">${n}</span></span>`;
  }).join('')}</a>`;
}
function whereText() {
  const list = spacesOn();
  const nx = nextNew(list);
  const played = list.filter((x) => isPlayed(x.id)).map((x) => `${x.title} (${mins(peekRec(x.id).sec)} min)`);
  const known = list.filter((x) => isKnown(x.id)).map((x) => x.title);
  return ['Learn the Neck', nx ? `Next new space: ${nx.title} (stage ${nx.stage}).` : 'Every space played.', played.length ? `Played: ${played.join(', ')}.` : 'Nothing played yet.', known.length ? `Known: ${known.join(', ')}.` : ''].filter(Boolean).join('\n');
}

// ---------------------------------------------------------------- all spaces
function screenSpaces() {
  setNav('spaces');
  const list = spacesOn();
  const nx = nextNew(list);
  const hereStage = (nx || list[0]).stage;
  const mine = (S.get().charts || []).filter((c) => c.from === 'code').sort((a, b) => b.updated - a.updated);
  app.innerHTML = `<div class="path-head"><div><h1>Spaces</h1><p>Places to play, in twelve stages up the neck. Each space adds one new thing. Go in any order, stay as long as you like, and tick the ones you already know.</p>
      <p class="path-acts"><a class="btn" href="#/paste">Paste a space for a song</a></p></div></div>
    ${mine.length ? `<section class="your-spaces"><h2>Your song spaces</h2><ul class="sess spaces-list">${mine.map((c) => `<li><a href="#/songs/play/${c.id}"><span class="mark"></span><span class="code">♪</span><span class="t">${esc(c.title)}</span><span class="g">${esc(c.artist || '')}</span><span class="meta">Key of ${acc(c.key)}${c.minor ? ' minor' : ''}, ${c.bpm} bpm${c.meter === 3 ? ', in 3/4' : ''}.</span></a></li>`).join('')}</ul></section>` : ''}
    <ol class="frets">${Object.keys(STAGES).map(Number).map((n) => {
      const sp = list.filter((x) => x.stage === n);
      if (!sp.length) return '';
      const inl = [3, 5, 7, 9].includes(n) ? '<span class="inlay"></span>' : n === 12 ? '<span class="inlay"></span><span class="inlay"></span>' : '';
      return `<li class="fret" id="stage-${n}">
        <div class="fret-wood" aria-hidden="true"><span class="fret-num">${n}</span>${inl}${hereStage === n ? '<span class="fret-here"></span>' : ''}</div>
        <div class="fret-body"><h2>${esc(STAGES[n])}</h2>
          <ul class="sess spaces-list">${sp.map((x) => spaceRow(x, nx)).join('')}</ul>
        </div></li>`;
    }).join('')}</ol>`;
  $$('[data-known]').forEach((cb) => {
    cb.onchange = () => {
      const r = spaceRec(cb.dataset.known); r.known = cb.checked; S.save();
      const li = cb.closest('li'); if (li) li.outerHTML = spaceRow(SPACE_BY_ID[cb.dataset.known], nextNew());
      screenSpaces(); document.getElementById(`stage-${SPACE_BY_ID[cb.dataset.known].stage}`)?.scrollIntoView({ block: 'center' });
    };
  });
  document.getElementById(`stage-${hereStage}`)?.scrollIntoView({ block: 'center' });
}
function spaceRow(x, nx) {
  const r = peekRec(x.id);
  const state = r.known ? 'done' : isPlayed(x.id) ? 'started' : '';
  const meta = r.known ? 'You know this one.' : isPlayed(x.id) ? `Played ${mins(r.sec)} min, ${ago(r.last)}.` : x.new;
  return `<li><a href="#/space/${x.id}"${nx && nx.id === x.id ? ' class="is-next"' : ''}><span class="mark ${state}" aria-label="${r.known ? 'Known' : isPlayed(x.id) ? 'Played' : 'New'}"></span><span class="code">${x.stage}.${spaceIndex(x)}</span><span class="t">${acc(x.title)}</span><span class="g">${esc(GENRES[x.style] || '')}</span><span class="meta">${acc(meta)}</span></a>
    <label class="chk know"><input type="checkbox" data-known="${x.id}"${r.known ? ' checked' : ''}> I know this</label></li>`;
}

// ---------------------------------------------------------------- one space
function screenSpace(id) {
  setNav('spaces');
  const sp = SPACE_BY_ID[id];
  if (!sp) { location.hash = '#/spaces'; return; }
  const st = S.get();
  const rec = spaceRec(id);
  const list = spacesOn(st);
  const i = list.indexOf(sp);
  const prev = i > 0 ? list[i - 1] : null;
  const next = i >= 0 && i < list.length - 1 ? list[i + 1] : null;
  const on = stylesOn(st);
  const songs = sp.songs.map((s) => SONGS.find((x) => x.id === s)).filter((s) => s && on(s.genre));
  app.innerHTML = `<section class="space">
    <header class="sp-head">
      <div class="crumbs"><a href="#/spaces">All spaces</a><a href="#/">Home</a></div>
      <p class="sp-stage">Stage ${sp.stage}: ${esc(STAGES[sp.stage])}</p>
      <h1>${acc(sp.title)}</h1>
      <p class="sp-new">${acc(sp.new)}</p>
      <div class="sp-acts"><button class="btn small ghost" type="button" data-a="why" aria-expanded="false" aria-controls="sp-why">Why?</button>
        <label class="chk"><input type="checkbox" class="sp-known"${rec.known ? ' checked' : ''}> I know this one</label></div>
      <div class="sp-why" id="sp-why" hidden><p>${acc(sp.why)}</p></div>
    </header>
    ${sp.mystery ? '' : `<div class="controls sp-controls">
      <label class="field"><span>Backing</span><select class="sp-src"><option value="x:space">This space’s loop</option>${songs.length ? `<optgroup label="Songs with this sound">${songs.map((s) => `<option value="s:${s.id}">${esc(songTitle(s))}</option>`).join('')}</optgroup>` : ''}</select></label>
      <label class="field"><span>Key</span><select class="sp-key"></select></label>
    </div>`}
    <div class="stage"></div>
    <nav class="sp-nav" aria-label="Other spaces">${prev ? `<a class="btn ghost" href="#/space/${prev.id}">‹ ${acc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/space/${next.id}">Next: ${acc(next.title)} ›</a>` : ''}</nav>
  </section>`;
  $('[data-a=why]').onclick = (e) => { const w = $('#sp-why'); w.hidden = !w.hidden; e.currentTarget.setAttribute('aria-expanded', String(!w.hidden)); };
  $('.sp-known').onchange = (e) => { rec.known = e.target.checked; S.save(); toast(e.target.checked ? 'Ticked. It won’t be suggested as new.' : 'Unticked.'); };
  const $src = $('.sp-src'), $key = $('.sp-key');
  if ($src && rec.src && [...$src.options].some((o) => o.value === rec.src)) $src.value = rec.src;
  const fillKeys = (k) => {
    const keys = [...M.KEYS];
    if (!keys.includes(k)) keys.splice(keys.findIndex((x) => M.keyOf(x).tonic.pc === M.keyOf(k).tonic.pc), 1, k);
    $key.innerHTML = keys.map((x) => `<option${x === k ? ' selected' : ''}>${x}</option>`).join('');
  };
  const baseStep = () => ({
    name: sp.title, key: sp.key, minor: !!sp.minor, bpm: sp.bpm, groove: sp.groove, genre: sp.style,
    sections: [{ name: null, prog: sp.loop }], palette: sp.palette,
  });
  const mount = () => {
    let step;
    if (sp.mystery) {
      const m = pick(MYSTERY_LOOPS);
      step = { ...baseStep(), key: pick(M.KEYS.filter((k) => k !== rec.lastMystery)), minor: m.minor, sections: [{ name: null, prog: m.loop }], palette: m.palette, scale: m.scale, groove: m.groove || sp.groove };
      rec.lastMystery = step.key;
    } else if ($src.value.startsWith('s:')) {
      const s = loopStep($src.value, st).step;
      step = { ...s, key: $key.value, sections: s.sections };
    } else step = { ...baseStep(), key: $key.value };
    const pstep = {
      ...step, family: rec.family || sp.family, zone: sp.zone, mode: sp.mode, climb: sp.climb, ideas: sp.ideas,
      scale: step.follow || sp.follow ? (step.scale || sp.scale) : sp.scale, follow: !!(sp.follow || step.follow),
      area: sp.area, mystery: sp.mystery,
    };
    mountTool($('.stage'), PlaygroundEngine, pstep, {
      onChange: (e) => { rec.family = e.family !== sp.family ? e.family : undefined; S.save(); },
      onView: (v) => { S.get().settings.pg = v; S.save(); },
    });
  };
  if ($src) {
    const keyFor = () => ($src.value.startsWith('s:') ? loopStep($src.value, st).step.key : sp.key);
    fillKeys(rec.src === $src.value && rec.key ? rec.key : keyFor());
    $src.onchange = () => { rec.src = $src.value; rec.key = keyFor(); fillKeys(rec.key); S.save(); mount(); };
    $key.onchange = () => { rec.src = $src.value; rec.key = $key.value; S.save(); mount(); };
  }
  mount();
  // Time in a space counts while the band is playing.
  let counted = false;
  clearInterval(spaceTick);
  spaceTick = setInterval(() => {
    const e = current && current.engine;
    if (!e || !e.running) return;
    rec.sec = (rec.sec || 0) + 5; rec.last = Date.now();
    if (!counted) { counted = true; rec.plays = (rec.plays || 0) + 1; }
    S.addMinutes(5 / 60);
    S.save();
  }, 5000);
}

// ---------------------------------------------------------------- listen
// Play a song near the phone (or pick a song file, or on a computer share another tab): the app works out
// the key, tempo and chords, and opens them as a space with the shapes and scales that fit.
let heardLast = null; // the last song heard, kept while the app is open: { r, key, groove, name }
let listening = null; // { cap, timer } while recording
function stopListening() {
  if (!listening) return;
  clearInterval(listening.timer);
  try { listening.cap.stop(); } catch (e) { /* ignore */ }
  listening = null;
  keepAwake(false);
}
const HOME_CHORDS = { maj: ['1', '2m', '3m', '4', '5', '6m'], min: ['1m', '♭3', '4m', '5m', '♭6', '♭7'] };
const sameKey = (a, b) => a.tonic === b.tonic && a.minor === b.minor;
const keyWords = (k) => `${heardKey(k)}${k.minor ? ' minor' : ''}`;
const clampBpm = (b) => Math.max(50, Math.min(200, Math.round(b)));
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function screenListen() {
  setNav('tools');
  const micOK = Capture.micOK(), tabOK = Capture.tabOK();
  app.innerHTML = `<section class="listen">
    ${head('Listen to a song', 'Play a song and I’ll work out its key, its chords and the scales that fit, ready to play along with.')}
    <div class="ls-start">
      <div class="ls-acts">
        ${micOK ? '<button class="btn primary big" type="button" data-a="mic">Listen</button>' : ''}
        ${tabOK ? '<button class="btn big" type="button" data-a="tab">Listen to another tab</button>' : ''}
        <label class="btn big ghost ls-file">Use a song file<input type="file" accept="audio/*"></label>
      </div>
      ${micOK ? '' : '<p class="note">This browser can’t use the microphone here, but a song file works.</p>'}
      <ul class="ls-tips">
        <li>Play the song from another device or a speaker, near your phone.</li>
        <li>Let it run until the part you want has come round twice: usually half a minute to a minute, longer for a slow blues.</li>
        <li>Keep the guitar quiet while it listens.</li>
      </ul>
    </div>
    <div class="ls-live" hidden>
      <p class="ls-now" aria-live="polite">Listening</p>
      <div class="ls-meter" aria-hidden="true"><i></i></div>
      <p class="ls-hint"></p>
      <p class="ls-heard"></p>
      <div class="ls-acts"><button class="btn primary big" type="button" data-a="done">Done</button><button class="btn ghost" type="button" data-a="cancel">Cancel</button></div>
    </div>
    <div class="ls-result" hidden></div>
  </section>`;
  const $start = $('.ls-start'), $live = $('.ls-live'), $res = $('.ls-result');
  const show = (which) => { $start.hidden = which !== 'start'; $live.hidden = which !== 'live'; $res.hidden = which !== 'result'; };

  const renderResult = (r) => {
    show('result');
    if (!r.ok) {
      const why = {
        short: 'That was too short to go on. Let it play for at least 15 seconds.',
        quiet: 'I couldn’t hear anything. Check the volume, and that this site may use the microphone.',
        nochords: 'I couldn’t make out any chords. Try a part where the band is playing chords, not just drums or talking.',
        file: 'I couldn’t read that file. Try an MP3, M4A or WAV.',
      }[r.reason] || 'Something went wrong working that out. Try again.';
      $res.innerHTML = `<p class="ls-msg">${why}</p><div class="ls-acts"><button class="btn primary" type="button" data-a="again">Listen again</button></div>`;
      $('[data-a=again]', $res).onclick = () => show('start');
      return;
    }
    const h = heardLast;
    const keys = [r.key, ...r.keyAlts];
    const st = S.get();
    const feels = Object.entries(GROOVES).filter(([g]) => g !== 'metal' || stylesOn(st)('metal')).map(([g, n]) => [g, g === 'none' ? 'Silent, to play over the record' : g === 'click' ? 'Click only, to play over the record' : n]);
    $res.innerHTML = `
      <p class="ls-summary"><b>Key of ${acc(keyWords(r.key))}</b>, about ${clampBpm(r.bpm)} beats a minute. ${r.clear ? 'The chords came through clearly.' : 'Some of it was hard to make out, so check the chords by ear: tap a bar in the loop, then a chord, to change it.'}</p>
      <div class="controls ls-controls">
        <label class="field"><span>Key</span><select class="ls-key">${keys.map((k, i) => `<option value="${i}"${sameKey(k, h.key) ? ' selected' : ''}>${acc(keyWords(k))}${i === 0 ? ' (what I heard)' : ''}</option>`).join('')}</select></label>
        ${sel('ls-feel', 'Feel', feels, h.groove)}
      </div>
      <p class="note muted">If another key feels more like home, pick it: the chords stay the same, but the numbers and the scales count from there.</p>
      <div class="stage"></div>
      <div class="ls-save">
        <label class="field"><span>Name</span><input class="ls-name" value="${esc(h.name)}" maxlength="80"></label>
        <button class="btn" type="button" data-a="save">Save to my songs</button>
        <button class="btn ghost" type="button" data-a="again">Listen again</button>
      </div>`;
    const mount = () => {
      const k = h.key;
      const palette = [...new Set([...r.heard.map((ch) => chordToken(ch, k)), ...HOME_CHORDS[k.minor ? 'min' : 'maj']])].slice(0, 10);
      // Shapes: the ones picked here last time, or shells when the song is full of 7th chords.
      const sevenths = r.loop.some((bar) => bar.some((ch) => ch.q !== 'maj' && ch.q !== 'min'));
      const fam = toolState('listen', {}).family || (sevenths ? 'shell' : 'triadTop');
      mountTool($('.stage', $res), PlaygroundEngine, {
        name: h.name, key: heardKey(k), minor: k.minor, bpm: clampBpm(r.bpm), groove: h.groove, genre: 'rock',
        sections: [{ name: null, prog: loopProg(r.loop, k) }], palette, family: fam, mode: 'solo',
      }, {
        onChange: (e) => { if (e && e.family && e.family !== fam) { toolState('listen', {}).family = e.family; S.save(); } },
        onView: (v) => { S.get().settings.pg = v; S.save(); },
      });
    };
    $('.ls-key', $res).onchange = (e) => { h.key = keys[+e.target.value]; mount(); };
    $('.ls-feel', $res).onchange = (e) => { h.groove = e.target.value; mount(); };
    $('.ls-name', $res).oninput = (e) => { h.name = e.target.value; };
    $('[data-a=again]', $res).onclick = () => { stopCurrent(); show('start'); };
    $('[data-a=save]', $res).onclick = () => {
      const eng = current && current.engine;
      const bars = eng && eng.bars;
      const prog = bars && bars.length
        ? bars.map((b) => { const tk = String(b.c.src || M.numberText(b.c)).replace(/:.*$/, ''); return b.beats !== 4 ? `${tk}:${b.beats}` : tk; }).join(' ')
        : loopProg(r.loop, h.key);
      const chart = newChart({ title: h.name.trim() || 'Song I heard', key: heardKey(h.key), minor: h.key.minor, bpm: clampBpm(r.bpm), groove: h.groove, family: (eng && eng.family) || 'triadTop', sections: [{ name: 'Loop', prog }] });
      S.get().charts.unshift(chart);
      S.save();
      toast('Saved. It’s in your songs, and in Jam under “Your charts”.', 3600);
    };
    mount();
  };

  const work = (samples, sr) => {
    show('result');
    $res.innerHTML = '<p class="ls-working">Working it out…</p>';
    setTimeout(() => {
      let r;
      try { r = analyse(samples, sr); } catch (e) { r = { ok: false, reason: 'error' }; }
      if (r.ok) heardLast = { r, key: r.key, groove: r.bpm < 72 ? 'ballad' : 'rock', name: 'Song I heard' };
      if (!$res.isConnected) return;
      renderResult(r);
    }, 60);
  };
  const finish = () => {
    if (!listening) return;
    const cap = listening.cap, samples = cap.samples(), sr = cap.sr;
    stopListening();
    work(samples, sr);
  };
  const begin = async (kind) => {
    stopCurrent();
    const ctx = A.ensureAudio();
    if (!ctx) { toast('There’s no audio on this device.'); return; }
    const cap = new Capture(ctx, null);
    try { await cap.start(kind); } catch (e) {
      const msg = e && e.code === 'notabaudio' ? 'That tab’s sound wasn’t shared. Try again and turn on “Share tab audio” when you pick the tab.'
        : e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? (kind === 'tab' ? 'No tab was shared.' : 'The microphone is blocked for this site. Allow it in your browser’s settings, then try again.')
          : e && e.name === 'NotFoundError' ? 'I couldn’t find a microphone.' : 'I couldn’t start listening.';
      toast(msg, 5000);
      return;
    }
    listening = { cap, timer: 0 };
    keepAwake(true);
    show('live');
    const t0 = performance.now(), heard = new Map();
    let shown = null, last = null, quietFrom = 0;
    const $now = $('.ls-now'), $meter = $('.ls-meter i'), $hint = $('.ls-hint'), $heard = $('.ls-heard');
    $now.textContent = 'Listening';
    $heard.innerHTML = '';
    listening.timer = setInterval(() => {
      if (!listening || listening.cap !== cap || !$now.isConnected) return;
      const secs = (performance.now() - t0) / 1000;
      const tail = cap.tail(Math.round(cap.sr * 0.4));
      let rms = 0;
      for (const v of tail) rms += v * v;
      rms = Math.sqrt(rms / (tail.length || 1));
      const level = Math.max(0, Math.min(1, (20 * Math.log10(rms + 1e-9) + 60) / 50));
      $meter.style.width = `${Math.round(level * 100)}%`;
      if (level < 0.15) quietFrom = quietFrom || secs; else quietFrom = 0;
      const q = level >= 0.15 ? quickChord(cap.tail(frameSize(cap.sr)), cap.sr) : null;
      const c = q ? q.c : null;
      if (c != null && c === last) { shown = c; heard.set(c, (heard.get(c) || 0) + 0.3); }
      last = c;
      $now.textContent = shown != null ? heardChord(shown) : 'Listening';
      const chips = [...heard.entries()].filter(([, t]) => t >= 1.5).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([x]) => `<span>${acc(heardChord(x))}</span>`).join('');
      $heard.innerHTML = chips ? `Heard so far ${chips}` : '';
      $hint.textContent = quietFrom && secs - quietFrom > 3 ? 'I can barely hear it. Turn it up or bring the phone closer.'
        : secs < 12 ? `${mmss(secs)}. Keep it playing.`
          : secs < 40 ? `${mmss(secs)}. Let the part come round twice, then tap Done.`
            : `${mmss(secs)}. Tap Done whenever you’re ready.`;
      if (secs >= 150) finish();
    }, 300);
    cap.ended.then(() => { if (listening && listening.cap === cap) finish(); });
  };

  const $mic = $('[data-a=mic]'), $tab = $('[data-a=tab]');
  if ($mic) $mic.onclick = () => begin('mic');
  if ($tab) $tab.onclick = () => begin('tab');
  $('[data-a=done]').onclick = finish;
  $('[data-a=cancel]').onclick = () => { stopListening(); show('start'); };
  $('.ls-file input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    stopCurrent();
    const ctx = A.ensureAudio();
    show('result');
    $res.innerHTML = '<p class="ls-working">Reading the song…</p>';
    try { const { samples, sr } = await decodeFile(ctx, f); work(samples, sr); } catch (err) { renderResult({ ok: false, reason: 'file' }); }
  };
  if (heardLast) renderResult(heardLast.r); else show('start');
}

// ---------------------------------------------------------------- paste a space
// A space code from Claude (or anywhere) becomes one of your song spaces.
function screenPaste() {
  setNav('spaces');
  const canRead = !!(navigator.clipboard && navigator.clipboard.readText);
  app.innerHTML = `${head('Paste a space', 'Ask Claude for a space for any song, then paste the code it writes here.')}
    <div class="paste">
      <label class="field"><span>Space code</span><textarea class="pc-text" rows="9" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="LTN space v1&#10;Title: …&#10;Key: …&#10;Verse: 1 6m 4 5"></textarea></label>
      <div class="ls-acts">${canRead ? '<button class="btn" type="button" data-a="clip">Paste from clipboard</button>' : ''}<button class="btn primary" type="button" data-a="open" disabled>Open the space</button></div>
      <div class="pc-out" aria-live="polite"></div>
      <section class="pc-how">
        <h2>Getting a code</h2>
        <p>In any chat with Claude, ask something like “Make me an LTN space for The Times They Are a-Changin’ by Bob Dylan” or “Make me an LTN space for a dark blues sound”, then copy the code it writes and paste it above.</p>
        <p>If Claude doesn’t know the format, copy these instructions into the chat first.</p>
        <button class="btn ghost" type="button" data-a="help">Copy the instructions for Claude</button>
        <p>Or add the Learn the Neck skill to Claude once and just ask: <a href="#/guide">see the guide</a> for the download and steps. You can ask for a sound too, like “an LTN space for a dark blues sound”.</p>
      </section>
    </div>`;
  const $t = $('.pc-text'), $out = $('.pc-out'), $open = $('[data-a=open]');
  let parsed = null;
  const show = () => {
    const text = $t.value;
    if (!text.trim()) { parsed = null; $out.innerHTML = ''; $open.disabled = true; return; }
    const r = parseSpaceCode(text);
    parsed = r.chart ? r : null;
    $open.disabled = !parsed;
    if (r.error) { $out.innerHTML = `<p class="err">${esc(r.error)}</p>`; return; }
    const c = r.chart;
    const bits = [`Key of ${acc(c.key)}${c.minor ? ' minor' : ''}`, `${c.bpm} bpm`, c.meter === 3 ? 'in 3/4' : '', (GROOVES[c.groove] || c.groove).replace(/\s*\(3\/4\)/, '').toLowerCase(), M.FAMILIES[c.family].name.toLowerCase(), c.scale ? M.SCALES[c.scale].name.toLowerCase() : ''].filter(Boolean);
    $out.innerHTML = `<div class="pc-card"><h2>${esc(c.title)}</h2><p class="muted">${c.artist ? `${esc(c.artist)}. ` : ''}${bits.join(', ')}.</p>
      ${c.sections.map((s) => `<div class="pc-sec"><b>${esc(s.name)}</b><div class="chips">${M.parseProg(s.prog).chords.map((ch) => `<span class="chip"><b>${M.numberHTML(ch)}</b> ${acc(M.chordName(c.key, ch))}${ch.beats ? ` <small>${ch.beats} beats</small>` : ''}</span>`).join('')}</div></div>`).join('')}
      ${r.warnings.length ? `<ul class="pc-warn">${r.warnings.map((w) => `<li>${acc(esc(w))}</li>`).join('')}</ul>` : ''}</div>`;
  };
  $t.oninput = show;
  const clip = $('[data-a=clip]');
  if (clip) clip.onclick = async () => {
    try { $t.value = await navigator.clipboard.readText(); show(); } catch (e) { toast('The clipboard is locked here: press and hold in the box and choose Paste.', 4200); $t.focus(); }
  };
  $open.onclick = () => {
    if (!parsed) return;
    const st = S.get();
    const c = parsed.chart;
    // Pasting the same song again updates it rather than adding a copy.
    const same = st.charts.find((x) => x.from === 'code' && x.title.toLowerCase() === c.title.toLowerCase() && (x.artist || '').toLowerCase() === (c.artist || '').toLowerCase());
    const chart = same ? Object.assign(same, c, { updated: Date.now() }) : { ...c, id: 'c' + Date.now().toString(36), updated: Date.now() };
    if (!same) st.charts.unshift(chart);
    S.save();
    toast(same ? 'Updated your space for this song.' : 'Saved to your song spaces.');
    location.hash = `#/songs/play/${chart.id}`;
  };
  $('[data-a=help]').onclick = async () => { toast(await copyText(SPACE_CODE_HELP) ? 'Copied. Paste it into the chat, then name your song.' : 'Couldn’t copy here.', 3600); };
}

// ---------------------------------------------------------------- tools
function screenTools() {
  setNav('tools');
  app.innerHTML = `${head('Tools', 'Everything from the spaces, free to use any time.')}
  <ul class="tools-list">
    <li><a href="#/guide"><b>How to use Learn the Neck</b><span>The guide: installing it, every feature, getting spaces for any song or sound from Claude, and things to try.</span></a></li>
    <li><a href="#/listen"><b>Listen to a song</b><span>Play any song and get its key, its chords and the scales that fit, ready to play along with.</span></a></li>
    <li><a href="#/paste"><b>Paste a space</b><span>Ask Claude in a chat for a space for any song, then paste its code here.</span></a></li>
    <li><a href="#/jam"><b>Jam</b><span>Backing loops and ${SONGS.length} well-known songs, with the scales that fit them. Solo, play the chords, or take turns.</span></a></li>
    <li><a href="#/shapes"><b>Shapes</b><span>Any chord, every place on the neck: power chords, triads, shells, 9ths and 13ths, drop-2s.</span></a></li>
    <li><a href="#/neck"><b>Neck map</b><span>Pentatonic boxes, modes and arpeggios across the neck, with playback.</span></a></li>
    <li><a href="#/riffs"><b>Riffs and licks</b><span>Tab with playback, in any key, slowed down or sped up.</span></a></li>
    <li><a href="#/find"><b>Note finder</b><span>Find notes on a string, or chord tones inside a shape. Listens through the mic.</span></a></li>
    <li><a href="#/tuner"><b>Tuner</b><span>Uses the microphone.</span></a></li>
    <li><a href="#/songs"><b>Your charts</b><span>Write songs as numbers and play them in any key, with any shapes.</span></a></li>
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
  app.innerHTML = `${head('Jam', 'Pick a backing and a key, then play. Solo, play the chords, or take turns. Change the chord order below the neck. Or <a href="#/listen">listen to a song</a> and play along with that.')}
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
  app.innerHTML = `${head('Your charts', 'Write a song as numbers (1, 4, 5, 6m) and play it in any key, with any chord shapes. Your charts also show up as backings in Jam.')}
    <p><a class="btn primary" href="#/songs/edit/new">New chart</a></p>
    ${charts.length ? `<ul class="list-plain">${charts.map((c) => `<li><div><span class="title">${esc(c.title)}</span><br><span class="muted">Key of ${acc(c.key)}${c.minor ? ' minor' : ''}, ${c.bpm} bpm. ${c.sections.map((x) => `${esc(x.name)}: ${acc(x.prog)}`).join('. ')}</span></div>
      <div class="row"><a class="btn" href="#/songs/play/${c.id}">Play</a><a class="btn ghost" href="#/songs/edit/${c.id}">Edit</a><button class="btn ghost danger" type="button" data-del="${c.id}">Delete</button></div></li>`).join('')}</ul>`
      : '<p class="muted">No charts yet.</p>'}`;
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
  app.innerHTML = `${head(id === 'new' ? 'New chart' : 'Edit chart')}<div class="ed"></div><p><a href="#/songs">Back to your charts</a></p>`;
  chartEditor($('.ed'), chart, { onSave: (c) => { engineCtx().onChartSaved(c, false); location.hash = `#/songs/play/${c.id}`; } });
}
function screenSongPlay(id) {
  const st = S.get();
  const chart = st.charts.find((c) => c.id === id);
  if (!chart) { location.hash = '#/songs'; return; }
  setNav(chart.from === 'code' ? 'spaces' : 'tools');
  const about = `${chart.artist ? `${esc(chart.artist)}. ` : ''}Key of ${acc(chart.key)}${chart.minor ? ' minor' : ''}, ${chart.bpm} bpm${chart.meter === 3 ? ', in 3/4' : ''}.${chart.note ? ` ${acc(esc(chart.note))}` : ''}`;
  app.innerHTML = `${head(chart.title, about)}
    <p class="song-acts"><a class="btn small ghost" href="#/songs/edit/${chart.id}">Edit the chords</a><button class="btn small ghost" type="button" data-a="code">Copy the space code</button>${chart.from === 'code' ? '<a class="btn small ghost" href="#/paste">Paste another</a>' : ''}<button class="btn small ghost danger" type="button" data-a="del">${chart.from === 'code' ? 'Delete this space' : 'Delete this chart'}</button></p>
    <div class="controls">${sel('p-key', 'Key', keyOpts(), chart.key)}</div>
    <div class="stage"></div>`;
  const del = $('[data-a=del]');
  del.onclick = () => {
    if (!del.dataset.armed) {
      del.dataset.armed = '1'; del.textContent = 'Tap again to delete';
      setTimeout(() => { if (del.isConnected) { delete del.dataset.armed; del.textContent = chart.from === 'code' ? 'Delete this space' : 'Delete this chart'; } }, 4000);
      return;
    }
    stopCurrent();
    S.update((x) => { x.charts = x.charts.filter((c) => c.id !== chart.id); if (x.songId === chart.id) x.songId = null; });
    toast(chart.from === 'code' ? 'Space deleted.' : 'Chart deleted.');
    location.hash = chart.from === 'code' ? '#/spaces' : '#/songs';
  };
  $('[data-a=code]').onclick = async () => { toast(await copyText(spaceCode(chart)) ? 'Copied. Paste it anywhere to keep or share this space.' : 'Couldn’t copy here.'); };
  const mount = () => {
    const { step } = loopStep(`c:${chart.id}`, st);
    const fam = chart.family || 'triadTop';
    mountTool($('.stage'), PlaygroundEngine, { ...step, key: $('.p-key').value, family: fam }, {
      onChange: (e) => { if (e && e.family && e.family !== fam) { chart.family = e.family; S.save(); } },
      onView: (v) => { S.get().settings.pg = v; S.save(); },
    });
  };
  $('.p-key').onchange = mount;
  mount();
}

// ---------------------------------------------------------------- settings
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); installEvt = e;
  const ib = document.querySelector('[data-a=install]');
  if (ib) { ib.parentElement.hidden = false; const m = document.querySelector('.install-manual'); if (m) m.hidden = true; }
});
window.addEventListener('appinstalled', () => { installEvt = null; });
// Which device and browser this is, for install steps that match it.
function installTarget() {
  const ua = navigator.userAgent;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const iOS = iPad || /iPhone|iPod/.test(ua);
  if (standalone) return 'installed';
  if (iOS) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : iPad ? 'ipad' : 'iphone';
  if (/Android/.test(ua)) return 'android';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome\/|Chromium|Edg\//.test(ua)) return 'mac-safari';
  return 'desktop';
}
const INSTALL_STEPS = {
  iphone: ['iPhone', ['Open this page in <b>Safari</b>.', 'Tap the <b>Share</b> button: the square with an arrow pointing up, in the bar at the bottom. (If you don’t see the bar, tap the bottom of the screen; on newer iPhones it may be under the <b>⋯</b> button.)', 'Scroll down the list and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>. Learn the Neck is now on your home screen and opens full screen, without the browser around it.']],
  ipad: ['iPad', ['Open this page in <b>Safari</b>.', 'Tap the <b>Share</b> button: the square with an arrow pointing up, at the top right next to the address bar.', 'Tap <b>Add to Home Screen</b> (scroll down the list if you don’t see it).', 'Tap <b>Add</b>. Learn the Neck is now on your home screen and opens full screen, without the browser around it.']],
  android: ['Android', ['Open this page in <b>Chrome</b>.', 'Tap <b>Install the app</b> above if it shows. If not, tap the <b>⋮</b> menu at the top right, then <b>Install app</b> or <b>Add to Home screen</b>.', 'Tap <b>Install</b>. It goes on your home screen and in your app list.']],
  desktop: ['Windows or Mac, in Chrome or Edge', ['Click <b>Install the app</b> above if it shows.', 'If not: in Chrome, click the install icon (a screen with a down arrow) at the right of the address bar, or the <b>⋮</b> menu, then <b>Cast, save and share</b>, then <b>Install page as app</b>. In Edge, click the <b>⋯</b> menu, then <b>Apps</b>, then <b>Install this site as an app</b>.', 'It opens in its own window, with an icon in your Start menu or Dock and taskbar, and works offline.']],
  'mac-safari': ['Mac, in Safari', ['In the menu bar, choose <b>File</b>, then <b>Add to Dock</b> (or click the <b>Share</b> button in the toolbar, then <b>Add to Dock</b>). This needs macOS Sonoma or newer.', 'Click <b>Add</b>. It opens from the Dock in its own window and works offline.']],
};
function installBlock() {
  return `<div class="row install-row"${installEvt ? '' : ' hidden'}><button class="btn primary" type="button" data-a="install">Install the app</button></div>${installHelp()}`;
}
function wireInstall() {
  const ib = $('[data-a=install]');
  if (ib) ib.onclick = async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; ib.parentElement.hidden = true; } };
}
function screenGuide() {
  setNav('');
  app.innerHTML = guideHTML({ installHelp: installBlock(), songCount: SONGS.length, spaceCount: SPACES.length, stageCount: Object.keys(STAGES).length });
  wireInstall();
  wireGuide(app);
}
function installHelp() {
  const t = installTarget();
  const list = (k) => `<ol class="install-steps">${INSTALL_STEPS[k][1].map((x) => `<li>${x}</li>`).join('')}</ol>`;
  let mine;
  if (t === 'installed') mine = '<p><b>You’re using the installed app.</b> It works offline, and updates itself when you’re online.</p>';
  else if (t === 'ios-other') mine = `<p>On iPhone and iPad, Learn the Neck installs from <b>Safari</b>. Copy this page’s address, open it in Safari, then:</p>${list(/iPad|Macintosh/.test(navigator.userAgent) ? 'ipad' : 'iphone')}`;
  else if (t === 'firefox') mine = '<p>Firefox on a computer can’t install web apps. Open this page in <b>Chrome</b> or <b>Edge</b> (or <b>Safari</b> on a Mac) and install it from there. Your progress stays with each browser, so copy your progress code below first.</p>';
  else mine = `<p class="install-manual"${installEvt ? ' hidden' : ''}><b>On this ${esc(INSTALL_STEPS[t][0])}:</b></p>${installEvt ? '' : list(t)}`;
  const others = Object.keys(INSTALL_STEPS).filter((k) => k !== t && !(t === 'ios-other' && (k === 'iphone' || k === 'ipad')));
  return `${mine}<details class="install-more"><summary>Steps for other devices</summary>${others.map((k) => `<h3>${esc(INSTALL_STEPS[k][0])}</h3>${list(k)}`).join('')}</details>`;
}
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
      <p>Install Learn the Neck on your phone, tablet or computer and it opens like an app, in its own window with its own icon, and works offline. It’s the same app everywhere, nothing to download from a store, and it updates itself.</p>
      ${installBlock()}
    </section>
    <section><h2>Your progress</h2>
      <p>Progress saves in this browser automatically. To move it to another device, copy your progress code here and paste it there.</p>
      <div class="row"><button class="btn" type="button" data-a="code">Copy my progress code</button><button class="btn" type="button" data-a="where">Copy where I am</button><button class="btn" type="button" data-a="backup">Download a backup</button>
        <label class="btn ghost">Restore a backup<input type="file" accept="application/json,.json" class="restore" hidden></label></div>
      <label class="field"><span>Paste a progress code from another device</span><textarea class="paste" rows="2" placeholder="LTN1..."></textarea></label>
      <div class="row"><button class="btn" type="button" data-a="load">Load this code</button><span class="load-msg muted" role="status"></span></div>
      <div class="row"><button class="btn ghost danger" type="button" data-a="reset">Erase all progress</button></div>
    </section>
    <section><h2>Help</h2><p><a href="#/guide">How to use Learn the Neck</a>: the full guide, including adding the Learn the Neck skill to Claude.</p></section>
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
  wireInstall();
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
  else if (a === 'spaces' || a === 'path' || a === 's') screenSpaces();
  else if (a === 'space' && b) screenSpace(b);
  else if (a === 'jam') screenJam();
  else if (a === 'tools') screenTools();
  else if (a === 'listen') screenListen();
  else if (a === 'paste') screenPaste();
  else if (a === 'guide') screenGuide();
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
