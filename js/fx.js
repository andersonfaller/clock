// Stopwatch, countdown timer and alarm. One shared set of them drives the controls
// panel and every style that can show them (the digital watch, the chronograph, the
// terminal…). Stopwatch and timer run on the wall clock, so they keep going across
// reloads; the alarm follows the time on display.

const KEY = 'clock.fx';
const wall = () => Date.now();

const TIMER_RING_MS = 30000;
const ALARM_RING_MS = 60000;
export const SNOOZE_MS = 5 * 60000;
export const TIMER_PRESETS = [1, 3, 5, 10, 15, 25, 30, 60].map((m) => m * 60000);
const MAX_LAPS = 99;

function defaults() {
  return {
    sw: { run: false, t0: 0, acc: 0, laps: [] },
    tm: { dur: 5 * 60000, run: false, end: 0, left: 5 * 60000 },
    al: { on: false, h: 7, m: 0, snooze: 0, fired: '' },
  };
}

function load() {
  const d = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      Object.assign(d.sw, raw.sw);
      Object.assign(d.tm, raw.tm);
      Object.assign(d.al, raw.al);
      if (!Array.isArray(d.sw.laps)) d.sw.laps = [];
    }
  } catch {
    /* start fresh */
  }
  return d;
}

const st = load();
let ring = null; // { kind: 'timer' | 'alarm', at, until, label }
let rev = 1;
const listeners = new Set();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    /* private mode */
  }
}

function changed() {
  rev++;
  save();
  for (const f of listeners) f();
}

/* --------------------------------------------------------------- sound */

let actx = null;
let bus = null;

function audio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
  }
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}

// Browsers only let a page make sound after a gesture: open the context on the first.
function unlockOnce() {
  audio();
  window.removeEventListener('pointerdown', unlockOnce, true);
  window.removeEventListener('keydown', unlockOnce, true);
}
window.addEventListener('pointerdown', unlockOnce, true);
window.addEventListener('keydown', unlockOnce, true);

// One piezo beep: a square wave through a resonant low-pass, with a soft envelope.
function beep(a, dest, when, dur, freq, vol) {
  const o = a.createOscillator();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  o.type = 'square';
  o.frequency.value = freq;
  f.type = 'lowpass';
  f.frequency.value = freq * 1.6;
  f.Q.value = 4;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.004);
  g.gain.setValueAtTime(vol, when + dur - 0.01);
  g.gain.linearRampToValueAtTime(0, when + dur);
  o.connect(f).connect(g).connect(dest);
  o.start(when);
  o.stop(when + dur + 0.02);
}

function startSound(kind, ms) {
  stopSound();
  const a = audio();
  if (!a) return;
  bus = a.createGain();
  bus.gain.value = 1;
  bus.connect(a.destination);
  const t0 = a.currentTime + 0.05;
  const end = t0 + ms / 1000;
  if (kind === 'timer') {
    // quick bursts of four, like a kitchen timer
    for (let t = t0, n = 0; t < end; t += 1, n++) {
      for (let k = 0; k < 4; k++) beep(a, bus, t + k * 0.11, 0.06, 2900, 0.07);
    }
  } else {
    // an alarm that grows more insistent: pairs, then fours, then a steady trill
    for (let t = t0; t < end; ) {
      const el = t - t0;
      const n = el < 10 ? 2 : el < 25 ? 4 : 8;
      for (let k = 0; k < n; k++) beep(a, bus, t + k * 0.1, 0.055, 3100, 0.08);
      t += n * 0.1 + 0.55;
    }
  }
}

function stopSound() {
  if (!bus) return;
  try {
    bus.gain.setValueAtTime(0, actx.currentTime);
    bus.disconnect();
  } catch {
    /* already gone */
  }
  bus = null;
}

// A short sample of the alarm, from the settings.
export function preview() {
  if (ring) return;
  startSound('alarm', 1600);
}

// The little chirp of a digital watch's buttons.
export function chirp() {
  const a = audio();
  if (!a || a.state !== 'running') return;
  beep(a, a.destination, a.currentTime + 0.005, 0.035, 3400, 0.035);
}

/* ----------------------------------------------------------- stopwatch */

export function swElapsed(now = wall()) {
  return st.sw.acc + (st.sw.run ? Math.max(0, now - st.sw.t0) : 0);
}

export const swRunning = () => st.sw.run;
export const swLaps = () => st.sw.laps;
export const swIdle = () => !st.sw.run && st.sw.acc === 0;

export function swStart() {
  if (st.sw.run) return;
  st.sw.run = true;
  st.sw.t0 = wall();
  changed();
}

export function swStop() {
  if (!st.sw.run) return;
  st.sw.acc = swElapsed();
  st.sw.run = false;
  changed();
}

export function swToggle() {
  if (st.sw.run) swStop();
  else swStart();
}

export function swLap() {
  if (!st.sw.run) return false;
  st.sw.laps.push(swElapsed());
  if (st.sw.laps.length > MAX_LAPS) st.sw.laps.shift();
  changed();
  return true;
}

export function swReset() {
  st.sw.run = false;
  st.sw.acc = 0;
  st.sw.t0 = 0;
  st.sw.laps = [];
  changed();
}

// The second button of every stopwatch: lap while running, reset when stopped.
export function swLapOrReset() {
  if (st.sw.run) swLap();
  else swReset();
}

// When the last lap was taken (in elapsed time), for displays that freeze a split.
export function swLastLap() {
  const l = st.sw.laps;
  return l.length ? l[l.length - 1] : null;
}

/* --------------------------------------------------------------- timer */

export function tmRemaining(now = wall()) {
  return st.tm.run ? Math.max(0, st.tm.end - now) : st.tm.left;
}

export const tmRunning = () => st.tm.run;
export const tmDuration = () => st.tm.dur;
export const tmAtStart = () => !st.tm.run && st.tm.left === st.tm.dur;
export const tmActive = () => st.tm.run || (st.tm.left > 0 && st.tm.left < st.tm.dur);

export function tmStart() {
  if (st.tm.run) return;
  if (st.tm.left <= 0) st.tm.left = st.tm.dur;
  st.tm.run = true;
  st.tm.end = wall() + st.tm.left;
  changed();
}

export function tmPause() {
  if (!st.tm.run) return;
  st.tm.left = tmRemaining();
  st.tm.run = false;
  changed();
}

export function tmToggle() {
  if (st.tm.run) tmPause();
  else tmStart();
}

export function tmReset() {
  st.tm.run = false;
  st.tm.left = st.tm.dur;
  changed();
}

export function tmSet(ms) {
  const d = Math.max(1000, Math.min(ms, 24 * 3600000 - 1000));
  st.tm.dur = d;
  st.tm.left = d;
  st.tm.run = false;
  changed();
}

// Nudge the timer: while it runs this moves the finish; otherwise the setting.
export function tmAdd(ms) {
  if (st.tm.run) {
    st.tm.end = Math.max(wall() + 1000, st.tm.end + ms);
    changed();
  } else if (tmAtStart()) tmSet(st.tm.dur + ms);
  else {
    st.tm.left = Math.max(1000, st.tm.left + ms);
    changed();
  }
}

/* --------------------------------------------------------------- alarm */

export const alarm = () => st.al;

export function alSet(h, m) {
  st.al.h = ((h % 24) + 24) % 24;
  st.al.m = ((m % 60) + 60) % 60;
  st.al.on = true;
  st.al.snooze = 0;
  st.al.fired = '';
  changed();
}

export function alToggle(on = !st.al.on) {
  st.al.on = on;
  st.al.snooze = 0;
  changed();
}

// Move the alarm by a number of minutes (the watch's "hold to set" button).
export function alNudge(min) {
  const t = (st.al.h * 60 + st.al.m + min + 1440) % 1440;
  st.al.h = Math.floor(t / 60);
  st.al.m = t % 60;
  st.al.fired = '';
  changed();
}

/* ------------------------------------------------------------- ringing */

export const ringing = () => ring;

function startRing(kind, label) {
  const ms = kind === 'timer' ? TIMER_RING_MS : ALARM_RING_MS;
  ring = { kind, label, at: wall(), until: wall() + ms };
  startSound(kind, ms);
  try {
    navigator.vibrate?.([200, 100, 200, 100, 200]);
  } catch {
    /* no vibration */
  }
  changed();
}

export function dismiss() {
  if (!ring) return;
  ring = null;
  stopSound();
  changed();
}

export function snooze() {
  if (!ring) return;
  if (ring.kind === 'alarm') {
    st.al.snooze = wall() + SNOOZE_MS;
  }
  dismiss();
}

const two = (n) => String(n).padStart(2, '0');

// Called on every frame with the time on display.
export function tick(t) {
  const now = wall();
  if (st.tm.run && now >= st.tm.end) {
    st.tm.run = false;
    st.tm.left = 0;
    startRing('timer', fmtDuration(st.tm.dur));
  }
  if (st.al.on) {
    const key = `${t.year}-${t.month}-${t.day} ${t.h}:${t.m}`;
    if (t.h === st.al.h && t.m === st.al.m && st.al.fired !== key) {
      st.al.fired = key;
      st.al.snooze = 0;
      startRing('alarm', `${two(st.al.h)}:${two(st.al.m)}`);
    } else if (st.al.snooze && now >= st.al.snooze) {
      st.al.snooze = 0;
      startRing('alarm', `${two(st.al.h)}:${two(st.al.m)}`);
    }
  }
  if (ring && now >= ring.until) dismiss();
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const version = () => rev;

/* ---------------------------------------------------------- formatting */

// 1:02:03.45 · 02:03.45
export function fmtStopwatch(ms, digits = 2) {
  const cs = Math.floor(ms / 10);
  const h = Math.floor(cs / 360000);
  const m = Math.floor(cs / 6000) % 60;
  const s = Math.floor(cs / 100) % 60;
  const frac = digits === 2 ? two(cs % 100) : String(Math.floor((cs % 100) / 10));
  const main = h ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
  return digits ? `${main}.${frac}` : main;
}

// 1:02:03 · 4:05 — rounded up, so it reads 0:01 until the very end
export function fmtTimer(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

export function fmtDuration(ms) {
  const min = Math.round(ms / 60000);
  if (min >= 60 && min % 60 === 0) return `${min / 60} h`;
  if (ms % 60000) return fmtTimer(ms);
  return `${min} min`;
}
