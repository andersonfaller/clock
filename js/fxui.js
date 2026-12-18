// The stopwatch / timer / alarm controls: the popover, the readouts in the corner
// and the banner shown when something goes off.
import * as fx from './fx.js';
import { pad2, hour12 } from './time.js';

const $ = (id) => document.getElementById(id);

const ICONS = {
  sw: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 3h4M12 3v2.5"/></svg>',
  tm: '<svg viewBox="0 0 24 24"><path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/></svg>',
  al: '<svg viewBox="0 0 24 24"><path d="M6 17h12l-1.6-2.2V10a4.4 4.4 0 0 0-8.8 0v4.8z"/><path d="M10.2 19.5a2 2 0 0 0 3.6 0"/></svg>',
};

export function formatClock(h, m, h24) {
  return h24 ? `${pad2(h)}:${pad2(m)}` : `${hour12(h)}:${pad2(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

export function initFxUi({ env, store, onOpen, shown }) {
  const panel = $('fx-panel');
  const btn = $('btn-fx');
  const tabs = [...panel.querySelectorAll('[role="tab"]')];
  const panes = { sw: $('pane-sw'), tm: $('pane-tm'), al: $('pane-al') };
  const hint = $('fx-hint');

  /* ---------------------------------------------------------------- tabs */

  let tab = store.get('clock.fxTab', 'sw');
  if (!panes[tab]) tab = 'sw';

  const HINTS = {
    sw: 'Space start / stop · R lap / reset',
    tm: 'Pick a length, then Start',
    al: 'Rings at the time shown on the clock',
  };

  function selectTab(id, focus = false) {
    tab = id;
    store.set('clock.fxTab', id);
    for (const b of tabs) {
      const on = b.dataset.tab === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    }
    for (const [k, p] of Object.entries(panes)) p.hidden = k !== id;
    hint.textContent = HINTS[id];
    last = {};
  }

  for (const b of tabs) b.addEventListener('click', () => selectTab(b.dataset.tab));
  panel.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    const i = tabs.findIndex((b) => b.dataset.tab === tab);
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    selectTab(n.dataset.tab, true);
  });

  /* ----------------------------------------------------------- stopwatch */

  const swRead = $('sw-read');
  const swMain = swRead.firstChild;
  const swFrac = swRead.querySelector('small');
  const swA = $('sw-a');
  const swB = $('sw-b');
  const laps = $('sw-laps');
  let liveLap = null;

  swA.addEventListener('click', () => fx.swToggle());
  swB.addEventListener('click', () => fx.swLapOrReset());

  function buildLaps() {
    laps.textContent = '';
    liveLap = null;
    const L = fx.swLaps();
    if (!L.length) return;
    const splits = L.map((v, i) => v - (i ? L[i - 1] : 0));
    let best = -1;
    let worst = -1;
    if (L.length >= 3) {
      best = splits.indexOf(Math.min(...splits));
      worst = splits.indexOf(Math.max(...splits));
    }
    const row = (n, split, total, cls) => {
      const li = document.createElement('li');
      if (cls) li.className = cls;
      for (const text of [`Lap ${n}`, split, total]) {
        const s = document.createElement('span');
        s.textContent = text;
        li.appendChild(s);
      }
      laps.appendChild(li);
      return li;
    };
    liveLap = row(L.length + 1, '', '', 'live');
    for (let i = L.length - 1; i >= 0; i--) {
      row(i + 1, fx.fmtStopwatch(splits[i]), fx.fmtStopwatch(L[i]), i === best ? 'best' : i === worst ? 'worst' : '');
    }
  }

  /* --------------------------------------------------------------- timer */

  const tmRead = $('tm-read');
  const tmBar = $('tm-bar');
  const tmA = $('tm-a');
  const tmB = $('tm-b');
  const presets = $('tm-presets');
  for (const ms of fx.TIMER_PRESETS) {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = 'chip';
    c.dataset.ms = String(ms);
    c.textContent = fx.fmtDuration(ms);
    c.addEventListener('click', () => fx.tmSet(ms));
    presets.appendChild(c);
  }
  for (const c of panel.querySelectorAll('[data-add]')) c.addEventListener('click', () => fx.tmAdd(Number(c.dataset.add)));
  tmA.addEventListener('click', () => fx.tmToggle());
  tmB.addEventListener('click', () => fx.tmReset());

  /* --------------------------------------------------------------- alarm */

  const alTime = $('al-time');
  const alOn = $('al-on');
  const alNote = $('al-note');
  alTime.addEventListener('change', () => {
    const m = /^(\d{1,2}):(\d{2})/.exec(alTime.value);
    if (m) fx.alSet(+m[1], +m[2]);
  });
  alOn.addEventListener('click', () => fx.alToggle());
  $('al-test').addEventListener('click', () => fx.preview());

  /* ----------------------------------------------------------------- hud */

  const hud = $('fx-hud');
  const items = {};
  for (const k of ['sw', 'tm', 'al']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hud-item';
    b.hidden = true;
    b.tabIndex = -1;
    b.innerHTML = ICONS[k];
    const span = document.createElement('span');
    b.appendChild(span);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      selectTab(k);
      onOpen(true);
    });
    hud.appendChild(b);
    items[k] = { b, span, text: '', cls: '' };
  }

  function setItem(k, show, text = '', cls = '') {
    const it = items[k];
    if (it.b.hidden === show) it.b.hidden = !show;
    if (!show) return;
    if (it.text !== text) it.span.textContent = it.text = text;
    if (it.cls !== cls) {
      it.cls = cls;
      it.b.className = `hud-item ${cls}`;
    }
  }

  /* ---------------------------------------------------------------- ring */

  const ring = $('ring');
  const ringTitle = $('ring-title');
  const ringSub = $('ring-sub');
  const ringSnooze = $('ring-snooze');
  const ringStop = $('ring-stop');
  ringStop.addEventListener('click', () => fx.dismiss());
  ringSnooze.addEventListener('click', () => fx.snooze());

  function syncRing() {
    const r = fx.ringing();
    const was = !ring.hidden;
    if (r && !was) {
      if (r.kind === 'timer') {
        ringTitle.textContent = 'Time’s up';
        ringSub.textContent = `${r.label} timer`;
      } else {
        const a = fx.alarm();
        ringTitle.textContent = 'Alarm';
        ringSub.textContent = formatClock(a.h, a.m, env.h24);
      }
      ringSnooze.hidden = r.kind !== 'alarm';
      ring.hidden = false;
      document.body.classList.add('ringing');
      ringStop.focus({ preventScroll: true });
    } else if (!r && was) {
      ring.hidden = true;
      document.body.classList.remove('ringing');
      if (document.activeElement === ringStop || document.activeElement === ringSnooze) document.activeElement.blur();
    }
  }

  /* -------------------------------------------------------------- update */

  let last = {};
  const set = (key, el, prop, v) => {
    if (last[key] === v) return;
    last[key] = v;
    el[prop] = v;
  };

  // Things that only change when the state does.
  function onChange() {
    last = {};
    syncRing();
    buildLaps();
    const run = fx.swRunning();
    swA.textContent = run ? 'Stop' : fx.swIdle() ? 'Start' : 'Resume';
    swA.classList.toggle('stop', run);
    swB.textContent = run ? 'Lap' : 'Reset';
    swB.disabled = fx.swIdle();
    const trun = fx.tmRunning();
    tmA.textContent = trun ? 'Pause' : fx.tmAtStart() || fx.tmRemaining() === 0 ? 'Start' : 'Resume';
    tmA.classList.toggle('stop', trun);
    tmB.disabled = fx.tmAtStart();
    for (const c of presets.children) c.setAttribute('aria-pressed', String(Number(c.dataset.ms) === fx.tmDuration()));
    const a = fx.alarm();
    alOn.setAttribute('aria-checked', String(a.on));
    const v = `${pad2(a.h)}:${pad2(a.m)}`;
    if (alTime.value !== v && document.activeElement !== alTime) alTime.value = v;
    tabs[0].classList.toggle('busy', run);
    tabs[1].classList.toggle('busy', trun);
    tabs[2].classList.toggle('busy', a.on);
  }
  fx.subscribe(onChange);
  selectTab(tab);
  onChange();

  // Readouts, on every frame.
  function update(t) {
    const now = Date.now();
    const sh = shown();
    const el = fx.swElapsed(now);
    const rem = fx.tmRemaining(now);
    const a = fx.alarm();

    setItem('sw', !fx.swIdle() && !sh.has('sw'), fx.fmtStopwatch(el, 1), fx.swRunning() ? '' : 'paused');
    setItem('tm', (fx.tmRunning() || fx.tmActive()) && !sh.has('tm'), fx.fmtTimer(rem), fx.tmRunning() ? '' : 'paused');
    setItem('al', a.on && !sh.has('al'), formatClock(a.h, a.m, env.h24) + (a.snooze ? ' · zz' : ''), 'quiet');

    if (panel.hidden) return;
    if (tab === 'sw') {
      const s = fx.fmtStopwatch(el);
      const i = s.lastIndexOf('.');
      set('swm', swMain, 'nodeValue', s.slice(0, i));
      set('swf', swFrac, 'textContent', s.slice(i));
      if (liveLap && fx.swRunning()) {
        const L = fx.swLaps();
        const v = fx.fmtStopwatch(el - L[L.length - 1]);
        set('live', liveLap.children[1], 'textContent', v);
        set('live2', liveLap.children[2], 'textContent', fx.fmtStopwatch(el));
      }
    } else if (tab === 'tm') {
      set('tmr', tmRead, 'textContent', fx.fmtTimer(rem));
      set('tmd', tmRead, 'className', rem === 0 ? 'readout done' : 'readout');
      const f = fx.tmDuration() ? rem / fx.tmDuration() : 0;
      set('tmb', tmBar.style, 'transform', `scaleX(${Math.round(f * 1000) / 1000})`);
    } else {
      let note = 'Off';
      if (a.on) {
        if (a.snooze) {
          const d = new Date(a.snooze);
          note = `Snoozed until ${formatClock(d.getHours(), d.getMinutes(), env.h24)}`;
        } else {
          let secs = (a.h * 3600 + a.m * 60 - (t.h * 3600 + t.m * 60 + t.s) + 86400) % 86400;
          if (secs === 0) secs = 86400;
          const mins = Math.ceil(secs / 60);
          const hh = Math.floor(mins / 60);
          const mm = mins % 60;
          if (secs < 60) note = 'Rings in under a minute';
          else note = `Rings in ${hh ? `${hh} h${mm ? ` ${mm} min` : ''}` : `${mm} min`}`;
        }
      }
      set('aln', alNote, 'textContent', note);
    }
  }

  return {
    panel,
    btn,
    update,
    selectTab,
    refresh: onChange,
  };
}
