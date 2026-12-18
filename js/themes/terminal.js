// Terminal — a green-phosphor CRT on a putty-coloured monitor, logged into a shell
// that keeps printing the time: `date`, the hour in big half-block letters, and the
// state of the stopwatch, timer and alarm (this style shows all three by itself).
// Phosphor glow, scanlines, a slow refresh band rolling down, the curve of the glass.
import { layer, surface, grain, roundRect, TAU, MONO, SANS } from '../lib/canvas.js';
import { columns57 } from '../lib/fonts.js';
import { DAYS, MONTHS, displayHour, pad2 } from '../time.js';

const GREEN = '#57ff8c';
const DIM = 'rgba(87,255,140,0.5)';
const BRIGHT = '#b8ffd0';

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  const fx = env.fx;
  let S = null;
  let lastText = '';
  let lastRender = 0;
  let bootedAt = null; // the session began a little before the first frame

  function build(w, h, dpr) {
    const portrait = w / h < 0.9;
    let SW;
    let SH;
    if (portrait) {
      SW = w * 0.84;
      SH = Math.min(h * 0.66, SW * 1.55);
    } else {
      SH = h * 0.74;
      SW = Math.min(w * 0.82, SH * 1.5);
    }
    const cx = w / 2;
    const cy = portrait ? h * 0.46 : h * 0.47;
    const scr = { x: cx - SW / 2, y: cy - SH / 2, w: SW, h: SH, r: Math.min(SW, SH) * 0.06 };
    const cols = portrait ? 30 : 54;
    const rows = portrait ? 22 : 19;
    const pad = Math.min(SW, SH) * 0.06;
    const fs = Math.min((SW - pad * 2) / (cols * 0.6), (SH - pad * 2) / (rows * 1.22));
    const s = { w, h, dpr, portrait, scr, cols, rows, fs, lh: fs * 1.22, cw: fs * 0.6, pad };

    const back = surface(w, h, dpr);
    const x = back.ctx;
    // a dim room, and the desk the monitor stands on
    const bg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.6);
    bg.addColorStop(0, '#202423');
    bg.addColorStop(1, '#070808');
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.08, 'overlay', 61);
    // the monitor's housing
    const hp = Math.min(SW, SH) * (portrait ? 0.07 : 0.09);
    const H = { x: scr.x - hp, y: scr.y - hp, w: SW + hp * 2, h: SH + hp * 2.9 };
    const deskY = H.y + H.h + hp * 0.25;
    if (deskY < h) {
      const dg = x.createLinearGradient(0, deskY, 0, h);
      dg.addColorStop(0, '#3a2c22');
      dg.addColorStop(1, '#1a130f');
      x.fillStyle = dg;
      x.fillRect(0, deskY, w, h - deskY);
      grain(x, 0, deskY, w, h - deskY, 0.15, 'overlay', 62);
      // the phosphor lights the desk
      const sp = x.createRadialGradient(cx, deskY, 0, cx, deskY, SW * 0.7);
      sp.addColorStop(0, 'rgba(80,255,140,0.08)');
      sp.addColorStop(1, 'rgba(80,255,140,0)');
      x.fillStyle = sp;
      x.fillRect(0, deskY, w, h - deskY);
    }
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = hp * 0.8 * dpr;
    x.shadowOffsetY = hp * 0.3 * dpr;
    const pg = x.createLinearGradient(0, H.y, 0, H.y + H.h);
    pg.addColorStop(0, '#d9d1bd');
    pg.addColorStop(0.5, '#cbc2ac');
    pg.addColorStop(1, '#a99f88');
    x.fillStyle = pg;
    x.beginPath();
    roundRect(x, H.x, H.y, H.w, H.h, hp * 0.6);
    x.fill();
    x.restore();
    grain(x, H.x, H.y, H.w, H.h, 0.12, 'overlay', 63);
    x.strokeStyle = 'rgba(255,255,255,0.35)';
    x.lineWidth = Math.max(1, hp * 0.03);
    x.beginPath();
    roundRect(x, H.x + hp * 0.04, H.y + hp * 0.04, H.w - hp * 0.08, H.h - hp * 0.08, hp * 0.55);
    x.stroke();
    // the recess around the tube
    const rp = hp * 0.35;
    const rg = x.createLinearGradient(0, scr.y - rp, 0, scr.y + SH + rp);
    rg.addColorStop(0, '#6f6858');
    rg.addColorStop(0.1, '#958c76');
    rg.addColorStop(0.9, '#b8af98');
    rg.addColorStop(1, '#ddd5c2');
    x.fillStyle = rg;
    x.beginPath();
    roundRect(x, scr.x - rp, scr.y - rp, SW + rp * 2, SH + rp * 2, scr.r + rp * 0.8);
    x.fill();
    // badge, vents, power lamp, knobs
    const by = scr.y + SH + hp * 1.15;
    x.fillStyle = 'rgba(70,64,52,0.75)';
    x.font = `700 ${hp * 0.32}px ${SANS}`;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillText('T E R M I N A L', scr.x, by);
    x.font = `500 ${hp * 0.22}px ${SANS}`;
    x.fillStyle = 'rgba(70,64,52,0.55)';
    x.fillText('MODEL 54 · 80 × 24', scr.x, by + hp * 0.38);
    for (let i = 0; i < 9; i++) {
      x.fillStyle = 'rgba(60,54,44,0.5)';
      x.beginPath();
      roundRect(x, cx - hp * 1.4 + i * hp * 0.33, by - hp * 0.2, hp * 0.12, hp * 0.55, hp * 0.06);
      x.fill();
    }
    for (let i = 0; i < 2; i++) {
      const kx = scr.x + SW - hp * (0.4 + i * 0.75);
      const kg = x.createRadialGradient(kx - hp * 0.08, by - hp * 0.08, 0, kx, by, hp * 0.24);
      kg.addColorStop(0, '#5b5548');
      kg.addColorStop(1, '#25221c');
      x.fillStyle = kg;
      x.beginPath();
      x.arc(kx, by + hp * 0.05, hp * 0.22, 0, TAU);
      x.fill();
    }
    x.fillStyle = '#3cff7a';
    x.shadowColor = '#3cff7a';
    x.shadowBlur = hp * 0.3 * dpr;
    x.beginPath();
    x.arc(scr.x + SW - hp * 2.05, by + hp * 0.05, hp * 0.07, 0, TAU);
    x.fill();
    x.shadowBlur = 0;
    x.shadowColor = 'transparent';

    // the dark glass of the tube
    x.save();
    x.beginPath();
    roundRect(x, scr.x, scr.y, SW, SH, scr.r);
    x.clip();
    const tg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(SW, SH) * 0.55);
    tg.addColorStop(0, '#0b2414');
    tg.addColorStop(0.7, '#06150b');
    tg.addColorStop(1, '#020603');
    x.fillStyle = tg;
    x.fillRect(scr.x, scr.y, SW, SH);
    x.restore();

    // over the text: scanlines, the curve of the glass, its reflections
    const front = surface(w, h, dpr);
    const f = front.ctx;
    f.save();
    f.beginPath();
    roundRect(f, scr.x, scr.y, SW, SH, scr.r);
    f.clip();
    const step = Math.max(2, fs * 0.16);
    f.fillStyle = 'rgba(0,0,0,0.28)';
    for (let yy = scr.y; yy < scr.y + SH; yy += step) f.fillRect(scr.x, yy, SW, step * 0.45);
    const curve = f.createRadialGradient(cx, cy, Math.min(SW, SH) * 0.35, cx, cy, Math.hypot(SW, SH) * 0.55);
    curve.addColorStop(0, 'rgba(0,0,0,0)');
    curve.addColorStop(1, 'rgba(0,0,0,0.6)');
    f.fillStyle = curve;
    f.fillRect(scr.x, scr.y, SW, SH);
    const refl = f.createLinearGradient(scr.x, scr.y, scr.x + SW * 0.5, scr.y + SH * 0.6);
    refl.addColorStop(0, 'rgba(255,255,255,0.1)');
    refl.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    refl.addColorStop(0.51, 'rgba(255,255,255,0)');
    f.fillStyle = refl;
    f.beginPath();
    f.ellipse(scr.x + SW * 0.28, scr.y + SH * 0.2, SW * 0.45, SH * 0.3, -0.35, 0, TAU);
    f.fill();
    f.restore();
    // the inner lip of the bezel shades the glass
    f.strokeStyle = 'rgba(0,0,0,0.5)';
    f.lineWidth = Math.max(2, rp * 0.4);
    f.beginPath();
    roundRect(f, scr.x, scr.y, SW, SH, scr.r);
    f.stroke();

    const text = surface(w, h, dpr);
    lastText = '';
    return { ...s, back, front, text };
  }

  /* ------------------------------------------------------------ content */

  function lines(t) {
    const P = S.portrait;
    const d = t.date;
    const tz = (() => {
      const o = -d.getTimezoneOffset();
      return `${o < 0 ? '-' : '+'}${pad2(Math.floor(Math.abs(o) / 60))}${Math.abs(o) % 60 ? pad2(Math.abs(o) % 60) : ''}`;
    })();
    const hh = displayHour(t.h, env.h24);
    const H = env.h24 ? pad2(hh) : String(hh);
    const ampm = env.h24 ? '' : t.h < 12 ? ' AM' : ' PM';
    const out = [];
    bootedAt ??= new Date(t.ms - 7 * 60000);
    const login = bootedAt;
    const dateStr = `${DAYS[t.wday].slice(0, 3)} ${MONTHS[t.month].slice(0, 3)} ${String(t.day).padStart(2, ' ')} ${pad2(t.h)}:${pad2(t.m)}:${pad2(t.s)} ${tz} ${t.year}`;
    if (!P) {
      out.push({ t: `Last login: ${DAYS[login.getDay()].slice(0, 3)} ${MONTHS[login.getMonth()].slice(0, 3)} ${login.getDate()} ${pad2(login.getHours())}:${pad2(login.getMinutes())} on tty1`, c: DIM });
      out.push({ t: '' });
    }
    out.push({ t: '$ date', c: GREEN });
    if (P) {
      out.push({ t: `${DAYS[t.wday].slice(0, 3)} ${MONTHS[t.month].slice(0, 3)} ${t.day} ${t.year}`, c: GREEN });
      out.push({ t: `${pad2(t.h)}:${pad2(t.m)}:${pad2(t.s)} ${tz}`, c: GREEN });
    } else out.push({ t: dateStr, c: GREEN });
    out.push({ t: '' });
    out.push({ t: P ? '$ clock -b' : '$ clock --big', c: GREEN });
    out.push({ big: P ? `${H}:${pad2(t.m)}` : `${H}:${pad2(t.m)}:${pad2(t.s)}` });
    if (P) out.push({ t: `:${pad2(t.s)}${ampm}`.padStart(28), c: DIM });
    else if (ampm) out.push({ t: `${' '.repeat(48)}${ampm.trim()}`, c: DIM });
    out.push({ t: '' });

    // the functions
    const now = Date.now();
    const sw = fx.swElapsed(now);
    const swState = fx.swRunning() ? 'running' : fx.swIdle() ? 'ready' : 'stopped';
    const laps = fx.swLaps().length;
    const swV = fx.fmtStopwatch(sw);
    const tr = fx.tmRemaining(now);
    const tmState = fx.ringing()?.kind === 'timer' ? 'DONE' : fx.tmRunning() ? 'running' : fx.tmAtStart() ? 'ready' : tr === 0 ? 'done' : 'paused';
    const al = fx.alarm();
    const alV = env.h24 ? `${pad2(al.h)}:${pad2(al.m)}` : `${displayHour(al.h, false)}:${pad2(al.m)} ${al.h < 12 ? 'AM' : 'PM'}`;
    const bar = (frac, n) => `[${'#'.repeat(Math.round(frac * n))}${'.'.repeat(n - Math.round(frac * n))}]`;
    const frac = fx.tmDuration() ? tr / fx.tmDuration() : 0;
    out.push({ t: P ? '$ fx' : '$ fx status', c: GREEN });
    if (!P) {
      out.push({ t: `stopwatch  ${swV.padStart(11)}  ${swState}${laps ? `, ${laps} lap${laps > 1 ? 's' : ''}` : ''}`, c: fx.swRunning() ? BRIGHT : GREEN });
      if (laps) {
        const L = fx.swLaps();
        out.push({ t: `           lap ${String(laps).padStart(2, ' ')}  ${fx.fmtStopwatch(L[laps - 1] - (laps > 1 ? L[laps - 2] : 0))}`, c: DIM });
      }
      out.push({ t: `timer      ${fx.fmtTimer(tr).padStart(11)}  ${tmState} ${bar(frac, 14)}`, c: fx.tmRunning() ? BRIGHT : GREEN });
      out.push({ t: `alarm      ${alV.padStart(11)}  ${al.on ? (al.snooze ? 'snoozed' : 'on') : 'off'}`, c: al.on ? BRIGHT : GREEN });
    } else {
      out.push({ t: `sw  ${swV.padStart(11)} ${swState.slice(0, 7)}`, c: fx.swRunning() ? BRIGHT : GREEN });
      out.push({ t: `tmr ${fx.fmtTimer(tr).padStart(11)} ${tmState.slice(0, 7)}`, c: fx.tmRunning() ? BRIGHT : GREEN });
      out.push({ t: `    ${bar(frac, 20)}`, c: DIM });
      out.push({ t: `alm ${alV.padStart(11)} ${al.on ? 'on' : 'off'}`, c: al.on ? BRIGHT : GREEN });
    }
    out.push({ t: '' });
    out.push({ t: '$ ', c: GREEN, cursor: true });
    return out;
  }

  function render(list, cursorOn) {
    const T = S.text.ctx;
    T.save();
    T.setTransform(1, 0, 0, 1, 0, 0);
    T.clearRect(0, 0, S.text.canvas.width, S.text.canvas.height);
    T.restore();
    const { scr, pad, lh, cw, fs, dpr } = S;
    const x0 = scr.x + pad;
    // rows from the bottom up, like a scrolling terminal
    const rowsUsed = list.reduce((n, l) => n + (l.big ? 4 : 1), 0);
    let y = scr.y + pad + Math.max(0, (S.rows - rowsUsed) * lh);
    T.font = `500 ${fs}px ${MONO}`;
    T.textBaseline = 'top';
    T.shadowBlur = fs * 0.5 * dpr;
    for (const l of list) {
      if (l.big) {
        const cols = columns57(l.big, 1);
        T.fillStyle = BRIGHT;
        T.shadowColor = 'rgba(90,255,150,0.9)';
        // half-block pixels: two rows of the 5×7 font per line of text
        for (let c = 0; c < cols.length; c++) {
          for (let r = 0; r < 7; r++) {
            if (!cols[c][r]) continue;
            T.fillRect(x0 + c * cw + cw * 0.06, y + r * (lh / 2) + lh * 0.03, cw * 0.9, lh / 2 - lh * 0.06);
          }
        }
        y += lh * 4;
        continue;
      }
      if (l.t) {
        T.fillStyle = l.c || GREEN;
        T.shadowColor = 'rgba(70,255,130,0.75)';
        T.fillText(l.t, x0, y + lh * 0.1);
      }
      if (l.cursor && cursorOn) {
        T.fillStyle = GREEN;
        T.fillRect(x0 + l.t.length * cw, y + lh * 0.12, cw * 0.9, lh * 0.8);
      }
      y += lh;
    }
  }

  function frame(t) {
    if (!S) return;
    const now = performance.now();
    const list = lines(t);
    const cursorOn = Math.floor(now / 530) % 2 === 0;
    const key = list.map((l) => l.t ?? l.big).join('\n') + cursorOn;
    // a real terminal repaints at its own pace: at most about 15 times a second
    if (key !== lastText && now - lastRender > 66) {
      lastText = key;
      lastRender = now;
      render(list, cursorOn);
    }
    const x = ctx;
    const { scr } = S;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    x.save();
    x.beginPath();
    roundRect(x, scr.x, scr.y, scr.w, scr.h, scr.r);
    x.clip();
    x.globalAlpha = env.reducedMotion ? 1 : 0.94 + 0.06 * Math.sin(now * 0.05) * Math.sin(now * 0.013);
    x.drawImage(S.text.canvas, 0, 0, S.w, S.h);
    x.globalAlpha = 1;
    // the refresh band rolling down the tube
    if (!env.reducedMotion) {
      const by = scr.y + ((now / 7000) % 1.2) * scr.h * 1.2 - scr.h * 0.1;
      const band = x.createLinearGradient(0, by - scr.h * 0.08, 0, by);
      band.addColorStop(0, 'rgba(120,255,170,0)');
      band.addColorStop(1, 'rgba(120,255,170,0.05)');
      x.fillStyle = band;
      x.fillRect(scr.x, by - scr.h * 0.08, scr.w, scr.h * 0.08);
    }
    x.restore();
    x.drawImage(S.front.canvas, 0, 0, S.w, S.h);
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
    },
    frame,
    destroy() {
      S = null;
    },
  };
}

export default { create };
