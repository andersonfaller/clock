// Liquid crystal — a giant digital wristwatch, and a working one: its four buttons run
// the alarm, the 1/100-second chronograph (with splits) and the countdown timer, as on
// the real thing. The reflective LCD shows its segments with the little shadow they
// cast on the reflector behind the glass, faint ghosts of the unlit ones, and a
// backlight that comes on with the LIGHT button or a touch of the face.
import { layer, surface, grain, roundRect, CONDENSED, SANS, TAU } from '../lib/canvas.js';
import { SEG_DIGITS, segmentPolys, polyPath } from '../lib/fonts.js';
import { DAYS2, displayHour, pad2 } from '../time.js';

const SEGS = segmentPolys(100, 180, 15, 2.6);
const SLANT = 0.09;
const MODES = ['time', 'chr', 'tmr', 'alm'];
// the four pushers: [side, height] on the case, and what is printed beside them
const BUTTONS = [
  { id: 'light', sx: -1, sy: -0.27, label: 'LIGHT' },
  { id: 'mode', sx: -1, sy: 0.27, label: 'MODE' },
  { id: 'start', sx: 1, sy: -0.27, label: 'START·STOP' },
  { id: 'reset', sx: 1, sy: 0.27, label: 'LAP·RESET' },
];

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  const fx = env.fx;
  let S = null;
  let lastKey = '';
  let lightUntil = 0;
  let mode = 'time';
  let lastPress = 0;
  let pressed = null; // { id, until }
  let hold = null; // { id, t0, next } — a button held down to run through values
  let split = null; // { value, lap, until }

  function local(e) {
    const r = root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function hit(p) {
    if (!S) return null;
    for (const b of S.buttons) if (p.x >= b.hx0 && p.x <= b.hx1 && p.y >= b.hy0 && p.y <= b.hy1) return b.id;
    return null;
  }

  // what a held button keeps doing
  function repeatable(id) {
    if (id !== 'reset') return false;
    if (mode === 'alm') return true;
    return mode === 'tmr' && fx.tmAtStart();
  }

  function stepHeld(id, big) {
    if (id !== 'reset') return;
    if (mode === 'alm') fx.alNudge(big ? 10 : 1);
    else if (mode === 'tmr') {
      const d = fx.tmDuration() + (big ? 10 : 1) * 60000;
      fx.tmSet(d >= 24 * 3600000 ? 60000 : d);
    }
  }

  function press(id) {
    const now = performance.now();
    lastPress = now;
    pressed = { id, until: now + 160 };
    lastKey = '';
    if (id === 'light') {
      lightUntil = now + 3500;
      return;
    }
    fx.chirp();
    if (fx.ringing()) {
      fx.dismiss(); // any button silences it, as on a watch
      return;
    }
    if (id === 'mode') {
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      split = null;
      return;
    }
    if (mode === 'chr') {
      if (id === 'start') fx.swToggle();
      else if (fx.swRunning()) {
        fx.swLap();
        split = { value: fx.swLastLap(), lap: fx.swLaps().length, until: now + 4000 };
      } else {
        fx.swReset();
        split = null;
      }
    } else if (mode === 'tmr') {
      if (id === 'start') fx.tmToggle();
      else if (fx.tmRunning()) return;
      else if (!fx.tmAtStart()) fx.tmReset();
      else stepHeld(id, false);
    } else if (mode === 'alm') {
      if (id === 'start') fx.alToggle();
      else stepHeld(id, false);
    }
  }

  root.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const id = hit(local(e));
    if (!id) {
      lightUntil = performance.now() + 3500; // a touch of the face lights it
      lastKey = '';
      return;
    }
    press(id);
    if (repeatable(id)) hold = { id, t0: performance.now(), next: performance.now() + 480 };
  });
  const release = () => (hold = null);
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
  root.addEventListener('pointerleave', release);
  root.addEventListener('pointermove', (e) => {
    root.style.cursor = hit(local(e)) ? 'pointer' : '';
  });

  function layout(w, h) {
    // the case is wider than tall; it fills the window by its width or height
    const aspect = 1.42;
    let CW = Math.min(w * 0.94, h * 0.9 * aspect);
    let CH = CW / aspect;
    if (w / h < 1) {
      CW = w * 0.86;
      CH = CW / 1.18;
    }
    const cx = w / 2;
    const cy = h / 2;
    const P = {
      x: cx - CW * 0.37,
      y: cy - CH * 0.25,
      w: CW * 0.74,
      h: CH * 0.5,
    };
    return { CW, CH, cx, cy, P, portrait: w / h < 1 };
  }

  function elements(P) {
    const u = P.w / 100;
    const v = P.h / 100;
    const els = [];
    // day pointer marks along the top
    for (let i = 0; i < 7; i++) els.push({ type: 'tri', key: `wd${i}`, x: P.x + u * (8.5 + i * 13.8), y: P.y + v * 6, s: v * 4.5 });
    // date at the top right: day . month
    const ds = v * 20;
    const dw = ds * 0.56;
    els.push({ type: 'digit', key: 'd1', x: P.x + u * 63, y: P.y + v * 14, w: dw, h: ds });
    els.push({ type: 'digit', key: 'd2', x: P.x + u * 70.5, y: P.y + v * 14, w: dw, h: ds });
    els.push({ type: 'dot', key: 'dot', x: P.x + u * 78.6, y: P.y + v * 33, r: v * 1.4 });
    els.push({ type: 'digit', key: 'o1', x: P.x + u * 80.5, y: P.y + v * 14, w: dw, h: ds });
    els.push({ type: 'digit', key: 'o2', x: P.x + u * 88, y: P.y + v * 14, w: dw, h: ds });
    // indicators on the left of the top row
    els.push({ type: 'text', key: 'pm', text: 'PM', x: P.x + u * 8, y: P.y + v * 24, s: v * 9 });
    els.push({ type: 'text', key: 'h24', text: '24', x: P.x + u * 19, y: P.y + v * 24, s: v * 9 });
    els.push({ type: 'bell', key: 'bell', x: P.x + u * 32, y: P.y + v * 24, s: v * 10 });
    els.push({ type: 'text', key: 'spl', text: 'SPL', x: P.x + u * 46, y: P.y + v * 24, s: v * 9 });
    // the time, sized so the whole row fits the panel
    let th = v * 52;
    const fitW = P.w * 0.92;
    th = Math.min(th, fitW / (0.56 * 6.62));
    const tw = th * 0.56;
    const ty = P.y + v * 40 + (v * 52 - th) * 0.5;
    const sh = th * 0.615;
    const sw = sh * 0.56;
    let xx = P.x + (P.w - (tw * 5.25 + sw * 2.2)) / 2;
    els.push({ type: 'digit', key: 'h1', x: xx, y: ty, w: tw, h: th });
    xx += tw * 1.2;
    els.push({ type: 'digit', key: 'h2', x: xx, y: ty, w: tw, h: th });
    xx += tw * 1.25;
    els.push({ type: 'colon', key: 'colon', x: xx, y: ty, h: th });
    xx += tw * 0.35;
    els.push({ type: 'digit', key: 'm1', x: xx, y: ty, w: tw, h: th });
    xx += tw * 1.2;
    els.push({ type: 'digit', key: 'm2', x: xx, y: ty, w: tw, h: th });
    xx += tw * 1.25;
    els.push({ type: 'digit', key: 's1', x: xx, y: ty + th - sh, w: sw, h: sh });
    els.push({ type: 'digit', key: 's2', x: xx + sw * 1.2, y: ty + th - sh, w: sw, h: sh });
    return els;
  }

  function drawEl(x, e, lit, on) {
    if (e.type === 'digit') {
      const segs = on ? SEG_DIGITS[lit[e.key] ?? ' '] || '' : 'abcdefg';
      if (!segs) return;
      x.beginPath();
      for (const s of segs) polyPath(x, SEGS[s], e.x, e.y, e.w / 100, e.h / 180, SLANT, 180);
      x.fill();
    } else if (e.type === 'colon') {
      if (on && !lit.colon) return;
      for (const yy of [0.3, 0.7]) {
        const s = e.h * 0.07;
        const px = e.x + (1 - yy) * e.h * SLANT * 0.5;
        const py = e.y + e.h * yy;
        x.beginPath();
        x.moveTo(px, py - s / 2);
        x.lineTo(px + s / 2, py);
        x.lineTo(px, py + s / 2);
        x.lineTo(px - s / 2, py);
        x.closePath();
        x.fill();
      }
    } else if (e.type === 'tri') {
      if (on && !lit[e.key]) return;
      x.beginPath();
      x.moveTo(e.x - e.s, e.y - e.s * 0.6);
      x.lineTo(e.x + e.s, e.y - e.s * 0.6);
      x.lineTo(e.x, e.y + e.s * 0.6);
      x.closePath();
      x.fill();
    } else if (e.type === 'dot') {
      if (on && !lit.dot) return;
      x.beginPath();
      x.arc(e.x, e.y, e.r, 0, TAU);
      x.fill();
    } else if (e.type === 'text') {
      if (on && !lit[e.key]) return;
      x.font = `800 ${e.s}px ${CONDENSED}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.save();
      x.translate(e.x, e.y);
      x.transform(1, 0, -SLANT, 1, 0, 0);
      x.fillText(e.text, 0, 0);
      x.restore();
    } else if (e.type === 'bell') {
      if (on && !lit[e.key]) return;
      const s = e.s;
      x.beginPath();
      x.moveTo(e.x - s * 0.42, e.y + s * 0.28);
      x.quadraticCurveTo(e.x - s * 0.34, e.y - s * 0.42, e.x, e.y - s * 0.42);
      x.quadraticCurveTo(e.x + s * 0.34, e.y - s * 0.42, e.x + s * 0.42, e.y + s * 0.28);
      x.closePath();
      x.fill();
      x.beginPath();
      x.arc(e.x, e.y + s * 0.4, s * 0.1, 0, TAU);
      x.fill();
    }
  }

  function button(x, bx, by, bw, bh, dpr) {
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = bh * 0.3 * dpr;
    const g = x.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, '#5a5d61');
    g.addColorStop(0.35, '#d9dce0');
    g.addColorStop(0.6, '#8b8f94');
    g.addColorStop(1, '#3a3c3f');
    x.fillStyle = g;
    x.beginPath();
    roundRect(x, bx, by, bw, bh, bh * 0.25);
    x.fill();
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,0.3)';
    x.lineWidth = Math.max(0.5, bh * 0.02);
    for (let i = 1; i < 6; i++) {
      const xx = bx + (bw * i) / 6;
      x.beginPath();
      x.moveTo(xx, by + bh * 0.1);
      x.lineTo(xx, by + bh * 0.9);
      x.stroke();
    }
  }

  function build(w, h, dpr) {
    const g = layout(w, h);
    const { CW, CH, cx, cy, P } = g;
    const els = elements(P);
    const back = surface(w, h, dpr);
    const b = back.ctx;
    // a dark desk
    const bg = b.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.6);
    bg.addColorStop(0, '#2b2e31');
    bg.addColorStop(1, '#0c0d0e');
    b.fillStyle = bg;
    b.fillRect(0, 0, w, h);
    grain(b, 0, 0, w, h, 0.06, 'overlay', 12);

    // the strap, running off the top and bottom of the window
    {
      const sw = CW * 0.56;
      for (const dir of [-1, 1]) {
        const y0 = dir < 0 ? 0 : cy + CH * 0.4;
        const y1 = dir < 0 ? cy - CH * 0.4 : h;
        const sg = b.createLinearGradient(cx - sw / 2, 0, cx + sw / 2, 0);
        sg.addColorStop(0, '#0b0b0c');
        sg.addColorStop(0.12, '#232427');
        sg.addColorStop(0.5, '#1a1b1d');
        sg.addColorStop(0.88, '#232427');
        sg.addColorStop(1, '#0b0b0c');
        b.fillStyle = sg;
        b.fillRect(cx - sw / 2, y0, sw, y1 - y0);
        b.fillStyle = 'rgba(255,255,255,0.035)';
        const step = CH * 0.035;
        for (let yy = y0; yy < y1; yy += step) b.fillRect(cx - sw * 0.42, yy, sw * 0.84, step * 0.35);
        if (dir > 0) {
          for (let k = 0; k < 6; k++) {
            const hy = cy + CH * 0.62 + k * CH * 0.13;
            if (hy > h) break;
            b.fillStyle = '#050505';
            b.beginPath();
            b.ellipse(cx, hy, sw * 0.05, sw * 0.035, 0, 0, TAU);
            b.fill();
            b.strokeStyle = 'rgba(255,255,255,0.08)';
            b.lineWidth = 1;
            b.stroke();
          }
        }
      }
    }
    // buttons on the sides, and the generous areas that press them
    const bw = CW * 0.05;
    const bh = CH * 0.07;
    const buttons = BUTTONS.map((d) => {
      const bx = d.sx < 0 ? cx - CW / 2 - bw * 0.7 : cx + CW / 2 - bw * 0.3;
      const by = cy + d.sy * CH - bh / 2;
      const edge = cx + (d.sx * CW) / 2;
      const reach = Math.max(CW * 0.14, 36);
      const tall = Math.max(CH * 0.24, 44);
      return {
        ...d,
        bx,
        by,
        bw,
        bh,
        edge,
        hx0: d.sx < 0 ? edge - bw * 2 : edge - reach,
        hx1: d.sx < 0 ? edge + reach : edge + bw * 2,
        hy0: cy + d.sy * CH - tall / 2,
        hy1: cy + d.sy * CH + tall / 2,
      };
    });
    // the desk and strap alone, to patch in behind a pushed-in button
    // (with the case's shadow, which falls there too)
    const bare = surface(w, h, dpr);
    {
      const c = bare.ctx;
      c.drawImage(back.canvas, 0, 0, w, h);
      c.save();
      c.shadowColor = 'rgba(0,0,0,0.8)';
      c.shadowBlur = CH * 0.08 * dpr;
      c.shadowOffsetY = CH * 0.03 * dpr;
      c.fillStyle = '#151618';
      c.beginPath();
      roundRect(c, cx - CW / 2, cy - CH / 2, CW, CH, CH * 0.22);
      c.fill();
      c.restore();
    }
    for (const k of buttons) button(b, k.bx, k.by, k.bw, k.bh, dpr);
    // the resin case
    const r = CH * 0.22;
    b.save();
    b.shadowColor = 'rgba(0,0,0,0.8)';
    b.shadowBlur = CH * 0.08 * dpr;
    b.shadowOffsetY = CH * 0.03 * dpr;
    const cg = b.createLinearGradient(0, cy - CH / 2, 0, cy + CH / 2);
    cg.addColorStop(0, '#2c2e31');
    cg.addColorStop(0.5, '#151618');
    cg.addColorStop(1, '#0a0a0b');
    b.fillStyle = cg;
    b.beginPath();
    roundRect(b, cx - CW / 2, cy - CH / 2, CW, CH, r);
    b.fill();
    b.restore();
    grain(b, cx - CW / 2, cy - CH / 2, CW, CH, 0.08, 'overlay', 3);
    // moulded rim highlight
    b.strokeStyle = 'rgba(255,255,255,0.12)';
    b.lineWidth = CH * 0.006;
    b.beginPath();
    roundRect(b, cx - CW / 2 + CH * 0.01, cy - CH / 2 + CH * 0.01, CW - CH * 0.02, CH - CH * 0.02, r * 0.95);
    b.stroke();
    // inner bezel plate: brushed metal
    const IB = { x: P.x - CW * 0.07, y: P.y - CH * 0.16, w: P.w + CW * 0.14, h: P.h + CH * 0.3 };
    const ig = b.createLinearGradient(IB.x, IB.y, IB.x, IB.y + IB.h);
    ig.addColorStop(0, '#7d8186');
    ig.addColorStop(0.5, '#4a4d51');
    ig.addColorStop(1, '#2b2d30');
    b.fillStyle = ig;
    b.beginPath();
    roundRect(b, IB.x, IB.y, IB.w, IB.h, CH * 0.06);
    b.fill();
    b.save();
    b.beginPath();
    roundRect(b, IB.x, IB.y, IB.w, IB.h, CH * 0.06);
    b.clip();
    b.strokeStyle = 'rgba(255,255,255,0.05)';
    b.lineWidth = 1;
    for (let yy = IB.y; yy < IB.y + IB.h; yy += 1.5) {
      b.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(yy * 1.7));
      b.beginPath();
      b.moveTo(IB.x, yy);
      b.lineTo(IB.x + IB.w, yy);
      b.stroke();
    }
    b.restore();
    // printed legends
    const ls = CH * 0.034;
    b.fillStyle = '#e9e7e1';
    b.font = `700 ${ls}px ${SANS}`;
    b.textBaseline = 'middle';
    b.textAlign = 'left';
    b.fillText(BUTTONS[0].label, IB.x + CW * 0.012, IB.y + CH * 0.04);
    b.fillText(BUTTONS[1].label, IB.x + CW * 0.012, IB.y + IB.h - CH * 0.04);
    b.textAlign = 'right';
    b.fillText(BUTTONS[2].label, IB.x + IB.w - CW * 0.012, IB.y + CH * 0.04);
    b.fillText(BUTTONS[3].label, IB.x + IB.w - CW * 0.012, IB.y + IB.h - CH * 0.04);
    b.textAlign = 'center';
    b.font = `800 ${ls * 1.1}px ${SANS}`;
    b.fillText('ALARM  CHRONOGRAPH', cx, IB.y + CH * 0.04);
    b.font = `600 ${ls * 0.85}px ${SANS}`;
    b.fillStyle = 'rgba(233,231,225,0.75)';
    b.fillText('LIQUID CRYSTAL · QUARTZ', cx, IB.y + IB.h - CH * 0.04);
    // accent stripes
    b.fillStyle = '#c8312a';
    b.fillRect(IB.x + IB.w * 0.3, IB.y + CH * 0.072, IB.w * 0.4, CH * 0.006);
    b.fillStyle = '#2f5fb3';
    b.fillRect(IB.x + IB.w * 0.3, IB.y + CH * 0.082, IB.w * 0.4, CH * 0.006);
    // weekday legends above the pointer marks
    b.fillStyle = '#e9e7e1';
    b.font = `700 ${CH * 0.026}px ${SANS}`;
    els.filter((e) => e.type === 'tri').forEach((e, i) => b.fillText(DAYS2[i], e.x, P.y - CH * 0.025));
    // window recess
    b.fillStyle = '#0d0e0f';
    b.beginPath();
    roundRect(b, P.x - CH * 0.018, P.y - CH * 0.018, P.w + CH * 0.036, P.h + CH * 0.036, CH * 0.03);
    b.fill();

    // two versions of the panel: daylight and backlight
    const panels = [false, true].map((lit) => {
      const p = surface(w, h, dpr);
      const x = p.ctx;
      x.save();
      x.beginPath();
      roundRect(x, P.x, P.y, P.w, P.h, CH * 0.02);
      x.clip();
      const pg = x.createLinearGradient(P.x, P.y, P.x + P.w * 0.3, P.y + P.h);
      if (lit) {
        pg.addColorStop(0, '#6ad6cf');
        pg.addColorStop(0.5, '#9af0e3');
        pg.addColorStop(1, '#4fbab6');
      } else {
        pg.addColorStop(0, '#aab29a');
        pg.addColorStop(0.55, '#bcc4ab');
        pg.addColorStop(1, '#949c85');
      }
      x.fillStyle = pg;
      x.fillRect(P.x, P.y, P.w, P.h);
      grain(x, P.x, P.y, P.w, P.h, 0.09, 'overlay', 21);
      // ghosts of every segment
      x.fillStyle = 'rgba(20,30,20,0.045)';
      for (const e of els) drawEl(x, e, {}, false);
      x.restore();
      return p;
    });
    // the glass in front
    const front = surface(w, h, dpr);
    const f = front.ctx;
    f.save();
    f.beginPath();
    roundRect(f, P.x, P.y, P.w, P.h, CH * 0.02);
    f.clip();
    const rg = f.createLinearGradient(P.x, P.y, P.x + P.w, P.y + P.h);
    rg.addColorStop(0, 'rgba(255,255,255,0.22)');
    rg.addColorStop(0.3, 'rgba(255,255,255,0.04)');
    rg.addColorStop(0.31, 'rgba(255,255,255,0)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    f.fillStyle = rg;
    f.fillRect(P.x, P.y, P.w, P.h);
    const ish = f.createLinearGradient(0, P.y, 0, P.y + P.h * 0.12);
    ish.addColorStop(0, 'rgba(0,0,0,0.3)');
    ish.addColorStop(1, 'rgba(0,0,0,0)');
    f.fillStyle = ish;
    f.fillRect(P.x, P.y, P.w, P.h * 0.12);
    f.restore();
    return { w, h, dpr, g, els, back, bare, buttons, panels, front };
  }

  // What the display shows in each mode.
  function readout(t, now) {
    const wallNow = Date.now();
    const ring = fx.ringing();
    const flash = (wallNow % 1000) < 500;
    const al = fx.alarm();
    const lit = { pm: false, h24: false, bell: al.on && !(ring?.kind === 'alarm' && !flash), spl: false };
    let H;
    let M;
    let Sx;
    let top = ['', '', '', ''];
    let dot = false;
    let colon = true;
    if (mode === 'time') {
      const hh = displayHour(t.h, env.h24);
      H = env.h24 ? pad2(hh) : String(hh).padStart(2, ' ');
      M = pad2(t.m);
      Sx = pad2(t.s);
      top = [...String(t.day).padStart(2, ' '), ...String(t.month + 1).padStart(2, ' ')];
      dot = true;
      colon = t.milli < 500;
      lit.pm = !env.h24 && t.h >= 12;
      lit.h24 = env.h24;
      lit[`wd${t.wday}`] = true;
    } else if (mode === 'chr') {
      let v = fx.swElapsed(wallNow);
      if (split && (now > split.until || !fx.swRunning())) split = null;
      if (split) v = split.value;
      const cs = Math.floor(v / 10);
      const hrs = Math.floor(cs / 360000);
      H = pad2(Math.floor(cs / 6000) % 60);
      M = pad2(Math.floor(cs / 100) % 60);
      Sx = pad2(cs % 100);
      top = split ? ['S', 'P', ...String(split.lap % 100).padStart(2, ' ')] : ['S', 't', ...(hrs ? String(hrs % 100).padStart(2, ' ') : '  ')];
      lit.spl = Boolean(split);
    } else if (mode === 'tmr') {
      const total = Math.ceil(fx.tmRemaining(wallNow) / 1000);
      H = String(Math.floor(total / 3600)).padStart(2, ' ');
      M = pad2(Math.floor(total / 60) % 60);
      Sx = pad2(total % 60);
      top = ['t', 'r', ' ', ' '];
      colon = !fx.tmRunning() || (wallNow % 1000) < 500;
      if (ring?.kind === 'timer' && !flash) H = M = Sx = '  ';
    } else {
      const hh = displayHour(al.h, env.h24);
      H = env.h24 ? pad2(hh) : String(hh).padStart(2, ' ');
      M = pad2(al.m);
      Sx = '  ';
      top = ['A', 'L', ...(al.on ? 'on' : '--')];
      lit.pm = !env.h24 && al.h >= 12;
      lit.h24 = env.h24;
    }
    Object.assign(lit, {
      h1: H[0],
      h2: H[1],
      m1: M[0],
      m2: M[1],
      s1: Sx[0],
      s2: Sx[1],
      d1: top[0],
      d2: top[1],
      o1: top[2],
      o2: top[3],
      dot,
      colon,
    });
    return lit;
  }

  function frame(t) {
    if (!S) return;
    const now = performance.now();
    if (hold) {
      if (!repeatable(hold.id)) hold = null;
      else
        while (hold && now >= hold.next) {
          stepHeld(hold.id, now - hold.t0 > 2600);
          hold.next += 75;
          pressed = { id: hold.id, until: now + 120 };
        }
    }
    // the alarm setting gives up after a minute untouched, like a real watch
    if (mode === 'alm' && now - lastPress > 60000) mode = 'time';
    const light = now < lightUntil;
    const down = pressed && now < pressed.until ? pressed.id : '';
    const lit = readout(t, now);
    let key = `${mode}${light}${down}`;
    for (const k in lit) key += `${k}${lit[k]}`;
    if (key === lastKey) return;
    lastKey = key;
    const x = ctx;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    if (down) pushIn(x, S.buttons.find((b) => b.id === down));
    x.drawImage(S.panels[light ? 1 : 0].canvas, 0, 0, S.w, S.h);
    const P = S.g.P;
    x.save();
    x.beginPath();
    roundRect(x, P.x, P.y, P.w, P.h, S.g.CH * 0.02);
    x.clip();
    // the shadow each segment casts on the reflector
    x.save();
    x.translate(P.w * 0.004, P.h * 0.012);
    x.fillStyle = 'rgba(20,30,20,0.16)';
    for (const e of S.els) drawEl(x, e, lit, true);
    x.restore();
    x.fillStyle = light ? '#0f2422' : '#1b1e17';
    for (const e of S.els) drawEl(x, e, lit, true);
    x.restore();
    x.drawImage(S.front.canvas, 0, 0, S.w, S.h);
  }

  // A pusher held in: patch the desk back over it and draw it sunk into the case.
  function pushIn(x, b) {
    const d = S.dpr;
    const pad = b.bh * 0.6;
    const rx = b.sx < 0 ? b.bx - pad : b.edge;
    const rw = b.sx < 0 ? b.edge - rx : b.bx + b.bw + pad - b.edge;
    const ry = b.by - pad;
    const rh = b.bh + pad * 2;
    x.drawImage(S.bare.canvas, rx * d, ry * d, rw * d, rh * d, rx, ry, rw, rh);
    x.save();
    x.beginPath();
    x.rect(rx, ry, rw, rh);
    x.clip();
    button(x, b.bx - b.sx * b.bw * 0.45, b.by, b.bw, b.bh, 0.4);
    x.restore();
  }

  function shows() {
    return SHOWS[mode];
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
      lastKey = '';
    },
    frame,
    shows,
    destroy() {
      S = null;
    },
  };
}

const SHOWS = {
  time: new Set(['al']),
  chr: new Set(['sw', 'al']),
  tmr: new Set(['tm', 'al']),
  alm: new Set(['al']),
};

export default { create };
