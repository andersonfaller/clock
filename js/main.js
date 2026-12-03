// Shell: picks a style, keeps it fed with the time, and hosts the discreet controls.
import { THEMES, GROUPS } from './themes/index.js';
import { nowMs, timeAt, pad2, DIAS, MESES } from './time.js';
import { pickDpr } from './lib/canvas.js';

const stage = document.getElementById('stage');
const ui = document.getElementById('ui');
const btnStyle = document.getElementById('btn-style');
const btnFs = document.getElementById('btn-fs');
const panel = document.getElementById('panel');
const panelGroups = document.getElementById('panel-groups');
const panelOpts = document.getElementById('panel-opts');
const toastEl = document.getElementById('toast');
const srEl = document.getElementById('sr-time');

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};

// Options every style can read on each frame.
const env = {
  h24: store.get('relogio.h24', true),
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  rev: 0, // bumped whenever an option changes
};

/* ------------------------------------------------------------ the stage */

let current = null; // { def, inst, root }
const live = []; // instances being drawn (two while cross-fading)
let token = 0;

function measure() {
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  return { w, h, dpr: pickDpr(w, h) };
}

function findTheme(id) {
  return THEMES.find((t) => t.id === id);
}

async function select(id, how = {}) {
  const def = findTheme(id) || THEMES[0];
  if (current && current.def === def) return;
  const my = ++token;
  let mod;
  try {
    mod = await def.load();
  } catch (err) {
    console.error(err);
    return;
  }
  if (my !== token) return;
  const root = document.createElement('div');
  root.className = 'theme entering';
  root.dataset.theme = def.id;
  stage.appendChild(root);
  const inst = mod.default.create(root, env);
  const { w, h, dpr } = measure();
  inst.resize(w, h, dpr);
  inst.frame(timeAt(nowMs()));
  const entry = { def, inst, root, size: `${w}x${h}@${dpr}` };
  const old = current;
  current = entry;
  live.push(entry);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('entering')));
  if (old) {
    setTimeout(() => {
      const i = live.indexOf(old);
      if (i >= 0) live.splice(i, 1);
      try {
        old.inst.destroy?.();
      } catch (err) {
        console.error(err);
      }
      old.root.remove();
    }, 650);
  }
  store.set('relogio.estilo', def.id);
  if (location.hash.slice(1) !== def.id) history.replaceState(null, '', `#${def.id}`);
  document.title = `Relógio · ${def.name}`;
  markCurrent();
  if (how.toast) toast(def.name);
  srEl.textContent = `Estilo ${def.name}`;
}

function step(dir) {
  const i = THEMES.indexOf(current?.def);
  const next = THEMES[(i + dir + THEMES.length) % THEMES.length];
  select(next.id, { toast: true });
}

let resizeTimer = 0;
function onResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const { w, h, dpr } = measure();
    const key = `${w}x${h}@${dpr}`;
    for (const e of live) {
      if (e.size === key) continue;
      e.size = key;
      e.inst.resize(w, h, dpr);
    }
  }, 90);
}
new ResizeObserver(onResize).observe(stage);
window.addEventListener('resize', onResize);

/* ---------------------------------------------------------------- loop */

let lastMinute = -1;
function loop() {
  const t = timeAt(nowMs());
  for (const e of live) {
    try {
      e.inst.frame(t);
    } catch (err) {
      console.error(err);
    }
  }
  if (t.m !== lastMinute) {
    lastMinute = t.m;
    stage.setAttribute('aria-label', `Relógio: ${pad2(t.h)}:${pad2(t.m)}, ${DIAS[t.wday]}, ${t.day} de ${MESES[t.month]}`);
  }
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------ controls */

let awakeTimer = 0;
function wake(ms = 2600) {
  document.body.classList.add('awake');
  document.body.classList.remove('idle');
  clearTimeout(awakeTimer);
  awakeTimer = setTimeout(() => {
    if (panelOpen()) return;
    document.body.classList.remove('awake');
    document.body.classList.add('idle');
  }, ms);
}

let lastMove = 0;
window.addEventListener('pointermove', (e) => {
  // ignore the synthetic move some browsers fire on load / on scroll
  if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) < 1) return;
  const n = performance.now();
  if (n - lastMove > 60) {
    lastMove = n;
    wake();
  }
});
window.addEventListener('pointerdown', (e) => wake(e.pointerType === 'touch' ? 4200 : 2600));

function panelOpen() {
  return !panel.hidden;
}

function openPanel(open) {
  panel.hidden = !open;
  btnStyle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('panel-open', open);
  if (open) {
    const cur = panel.querySelector('.opt[aria-current="true"]') || panel.querySelector('.opt');
    cur?.focus({ preventScroll: true });
  } else wake();
}

function buildPanel() {
  panelGroups.textContent = '';
  for (const g of GROUPS) {
    const sec = document.createElement('section');
    sec.className = 'grp';
    const h = document.createElement('h2');
    h.textContent = g.name;
    sec.appendChild(h);
    const ul = document.createElement('ul');
    for (const def of THEMES.filter((t) => t.group === g.id)) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.dataset.id = def.id;
      const sw = document.createElement('span');
      sw.className = 'sw';
      sw.style.background = def.swatch;
      b.append(sw, document.createTextNode(def.name));
      b.addEventListener('click', () => select(def.id));
      li.appendChild(b);
      ul.appendChild(li);
    }
    sec.appendChild(ul);
    panelGroups.appendChild(sec);
  }

  panelOpts.textContent = '';
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chip';
  chip.textContent = '24 h';
  chip.setAttribute('aria-pressed', String(env.h24));
  chip.title = 'Mostrar as horas de 0 a 23 nos relógios digitais';
  chip.addEventListener('click', () => {
    env.h24 = !env.h24;
    env.rev++;
    store.set('relogio.h24', env.h24);
    chip.setAttribute('aria-pressed', String(env.h24));
  });
  const hint = document.createElement('span');
  hint.className = 'hint';
  hint.textContent = '← → trocar · F tela cheia';
  panelOpts.append(chip, hint);
}

function markCurrent() {
  for (const b of panel.querySelectorAll('.opt')) b.setAttribute('aria-current', String(b.dataset.id === current?.def.id));
}

btnStyle.addEventListener('click', (e) => {
  e.stopPropagation();
  openPanel(!panelOpen());
});

document.addEventListener('pointerdown', (e) => {
  if (!panelOpen()) return;
  if (panel.contains(e.target) || ui.contains(e.target)) return;
  openPanel(false);
});

let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
}

/* ---------------------------------------------------------- fullscreen */

const fsEnabled = document.fullscreenEnabled || document.webkitFullscreenEnabled;
if (!fsEnabled) document.body.classList.add('no-fs');

function isFs() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function toggleFs() {
  if (!fsEnabled) return;
  if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.catch) p.catch(() => {});
  }
}

let wakeLock = null;
async function syncFs() {
  const fs = isFs();
  document.body.classList.toggle('fullscreen', fs);
  btnFs.setAttribute('aria-label', fs ? 'Sair da tela cheia' : 'Tela cheia');
  // a clock on display should not let the screen go to sleep
  try {
    if (fs && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    } else if (!fs && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    /* not allowed — fine */
  }
}
document.addEventListener('fullscreenchange', syncFs);
document.addEventListener('webkitfullscreenchange', syncFs);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') syncFs();
});
btnFs.addEventListener('click', toggleFs);

/* ------------------------------------------------------------ keyboard */

window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const inPanel = panel.contains(document.activeElement);
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      if (inPanel) return moveFocus(1, e);
      step(1);
      break;
    case 'ArrowLeft':
    case 'ArrowUp':
      if (inPanel) return moveFocus(-1, e);
      step(-1);
      break;
    case 'f':
    case 'F':
      toggleFs();
      break;
    case 'Escape':
      if (panelOpen()) openPanel(false);
      break;
    case 'e':
    case 'E':
      openPanel(!panelOpen());
      break;
    default:
      return;
  }
  wake();
});

function moveFocus(dir, e) {
  e.preventDefault();
  const opts = [...panel.querySelectorAll('.opt')];
  const i = opts.indexOf(document.activeElement);
  const next = opts[(i + dir + opts.length) % opts.length];
  next.focus();
  select(next.dataset.id);
}

// swipe sideways on touch screens to change style
let swipe = null;
stage.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
});
stage.addEventListener('pointerup', (e) => {
  if (!swipe || e.pointerType !== 'touch') return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  if (Math.abs(dx) > 70 && Math.abs(dy) < 50 && performance.now() - swipe.t < 700) step(dx < 0 ? 1 : -1);
  swipe = null;
});

window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (findTheme(id)) select(id);
});

/* --------------------------------------------------------------- start */

buildPanel();
const first = findTheme(location.hash.slice(1))?.id || store.get('relogio.estilo', null) || THEMES[0].id;
select(first);
requestAnimationFrame(loop);

// warm the module cache so switching is instant
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1500));
idle(() => THEMES.forEach((t) => t.load().catch(() => {})));
