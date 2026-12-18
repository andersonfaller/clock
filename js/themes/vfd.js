// Fluorescent — a vacuum fluorescent display behind smoked acrylic. Phosphor
// segments glow blue-green under a fine control grid; the tungsten filaments are
// stretched across the glass; unlit segments and labels remain faintly visible. The
// ALARM annunciator lights when the alarm is set.
import { layer, surface, grain, roundRect, CONDENSED, TAU } from '../lib/canvas.js';
import { SEG_DIGITS, segmentPolys, polyPath } from '../lib/fonts.js';
import { DAYS3, MONTHS3, displayHour, pad2 } from '../time.js';

const ON = '#8affea';
const GLOW = 'rgba(30,255,196,0.95)';
const OFF = 'rgba(70,200,170,0.07)';
const SLANT = 0.12;
const SEGS = segmentPolys(100, 180, 17, 3.5);

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let lastKey = '';

  function layout(w, h) {
    const portrait = w / h < 1.05;
    const els = [];
    let DW;
    let DH;
    if (!portrait) {
      DW = Math.min(w * 0.92, h * 0.84 * 2.9);
      DH = DW / 2.9;
    } else {
      DW = Math.min(w * 0.9, h * 0.8 * 0.85);
      DH = DW / 0.85;
    }
    const X = (w - DW) / 2;
    const Y = (h - DH) / 2;
    const u = DW / 100;
    const v = DH / 100;
    if (!portrait) {
      // top row: weekdays
      DAYS3.forEach((d, i) => els.push({ type: 'label', text: d, key: `wd${i}`, x: X + u * (9 + i * 9.2), y: Y + v * 14, s: v * 6.5 }));
      els.push({ type: 'label', text: 'ALARM', key: 'al', x: X + u * 80, y: Y + v * 14, s: v * 6 });
      els.push({ type: 'icon', icon: 'bell', key: 'al', x: X + u * 90, y: Y + v * 13.2, s: v * 7 });
      // big digits
      const dh = v * 50;
      const dw = dh * 0.56;
      const y0 = Y + v * 24;
      const xs = [7, 23.5, 45, 61.5];
      ['h1', 'h2', 'm1', 'm2'].forEach((k, i) => els.push({ type: 'digit', key: k, x: X + u * xs[i], y: y0, w: dw, h: dh }));
      els.push({ type: 'colon', key: 'colon', x: X + u * 39.6, y: y0, h: dh });
      // seconds
      const sh = v * 27;
      els.push({ type: 'digit', key: 's1', x: X + u * 80, y: y0 + dh - sh, w: sh * 0.56, h: sh });
      els.push({ type: 'digit', key: 's2', x: X + u * 88.5, y: y0 + dh - sh, w: sh * 0.56, h: sh });
      els.push({ type: 'label', text: 'AM', key: 'am', x: X + u * 82, y: y0 + v * 4, s: v * 6 });
      els.push({ type: 'label', text: 'PM', key: 'pm', x: X + u * 91, y: y0 + v * 4, s: v * 6 });
      els.push({ type: 'label', text: '24H', key: 'h24', x: X + u * 86.5, y: y0 + v * 13, s: v * 5.5 });
      // bottom: months, date and the seconds bar
      MONTHS3.forEach((m, i) => els.push({ type: 'label', text: m, key: `mo${i}`, x: X + u * (8 + i * 5.6), y: Y + v * 84, s: v * 5 }));
      const dd = v * 9;
      els.push({ type: 'digit', key: 'd1', x: X + u * 76, y: Y + v * 79.5, w: dd * 0.56, h: dd, thin: true });
      els.push({ type: 'digit', key: 'd2', x: X + u * 79.4, y: Y + v * 79.5, w: dd * 0.56, h: dd, thin: true });
      for (let i = 0; i < 4; i++) els.push({ type: 'digit', key: `y${i}`, x: X + u * (84.2 + i * 3.4), y: Y + v * 79.5, w: dd * 0.56, h: dd, thin: true });
      for (let i = 0; i < 60; i++) els.push({ type: 'bar', key: `b${i}`, x: X + u * (7 + i * 1.433), y: Y + v * 92, w: u * 1.05, h: v * 2.6 });
    } else {
      DAYS3.forEach((d, i) => els.push({ type: 'label', text: d, key: `wd${i}`, x: X + u * (10 + (i % 4) * 22 + (i >= 4 ? 11 : 0)), y: Y + v * (7 + (i >= 4 ? 5 : 0)), s: v * 3.6 }));
      const dh = v * 31;
      const dw = dh * 0.56;
      ['h1', 'h2'].forEach((k, i) => els.push({ type: 'digit', key: k, x: X + u * (14 + i * 39), y: Y + v * 17, w: dw, h: dh }));
      ['m1', 'm2'].forEach((k, i) => els.push({ type: 'digit', key: k, x: X + u * (14 + i * 39), y: Y + v * 52, w: dw, h: dh }));
      const sh = v * 12;
      els.push({ type: 'digit', key: 's1', x: X + u * 36, y: Y + v * 85, w: sh * 0.56, h: sh });
      els.push({ type: 'digit', key: 's2', x: X + u * 52, y: Y + v * 85, w: sh * 0.56, h: sh });
      els.push({ type: 'label', text: 'AM', key: 'am', x: X + u * 15, y: Y + v * 88, s: v * 3.4 });
      els.push({ type: 'label', text: 'PM', key: 'pm', x: X + u * 15, y: Y + v * 93, s: v * 3.4 });
      els.push({ type: 'label', text: '24H', key: 'h24', x: X + u * 84, y: Y + v * 90.5, s: v * 3.4 });
      els.push({ type: 'icon', icon: 'bell', key: 'al', x: X + u * 84, y: Y + v * 84.5, s: v * 3.6 });
      for (let i = 0; i < 60; i++) els.push({ type: 'bar', key: `b${i}`, x: X + u * (7 + i * 1.433), y: Y + v * 98, w: u * 1.05, h: v * 1.3 });
    }
    return { X, Y, DW, DH, els, u, v, portrait };
  }

  function digitPath(x, e, which) {
    const sx = e.w / 100;
    const sy = e.h / 180;
    x.beginPath();
    for (const s of which) polyPath(x, SEGS[s], e.x, e.y, sx, sy, SLANT, 180);
  }

  function drawEl(x, e, lit, on) {
    if (e.type === 'digit') {
      const segs = on ? SEG_DIGITS[lit[e.key] ?? ' '] || '' : 'abcdefg';
      if (!segs) return;
      digitPath(x, e, segs);
      x.fill();
    } else if (e.type === 'colon') {
      if (on && !lit.colon) return;
      const r = e.h * 0.045;
      for (const yy of [0.32, 0.68]) {
        x.beginPath();
        x.arc(e.x + (1 - yy) * e.h * SLANT * 0.55, e.y + e.h * yy, r, 0, TAU);
        x.fill();
      }
    } else if (e.type === 'label') {
      if (on && !lit[e.key]) return;
      x.font = `700 ${e.s}px ${CONDENSED}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(e.text, e.x, e.y);
    } else if (e.type === 'bar') {
      if (on && !lit[e.key]) return;
      x.beginPath();
      x.moveTo(e.x + e.h * SLANT, e.y);
      x.lineTo(e.x + e.w + e.h * SLANT, e.y);
      x.lineTo(e.x + e.w, e.y + e.h);
      x.lineTo(e.x, e.y + e.h);
      x.closePath();
      x.fill();
    } else if (e.type === 'icon') {
      if (on && !lit[e.key]) return;
      const s = e.s;
      x.beginPath();
      x.moveTo(e.x - s * 0.4, e.y + s * 0.3);
      x.quadraticCurveTo(e.x - s * 0.38, e.y - s * 0.45, e.x, e.y - s * 0.45);
      x.quadraticCurveTo(e.x + s * 0.38, e.y - s * 0.45, e.x + s * 0.4, e.y + s * 0.3);
      x.closePath();
      x.fill();
      x.beginPath();
      x.arc(e.x, e.y + s * 0.42, s * 0.1, 0, TAU);
      x.fill();
    }
  }

  function build(w, h, dpr) {
    const g = layout(w, h);
    const { X, Y, DW, DH } = g;
    const back = surface(w, h, dpr);
    const b = back.ctx;
    // the instrument's front panel
    const bg = b.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#16181a');
    bg.addColorStop(1, '#08090a');
    b.fillStyle = bg;
    b.fillRect(0, 0, w, h);
    // brushed aluminium strip under the window
    grain(b, 0, 0, w, h, 0.07, 'overlay', 6);
    const pad = Math.min(DW, DH) * 0.06;
    b.save();
    b.shadowColor = 'rgba(0,0,0,0.9)';
    b.shadowBlur = pad * 0.6 * dpr;
    b.fillStyle = '#020303';
    b.beginPath();
    roundRect(b, X - pad, Y - pad, DW + pad * 2, DH + pad * 2, pad * 0.5);
    b.fill();
    b.restore();
    // bezel edge highlight
    b.strokeStyle = 'rgba(255,255,255,0.08)';
    b.lineWidth = Math.max(1, pad * 0.05);
    b.beginPath();
    roundRect(b, X - pad, Y - pad, DW + pad * 2, DH + pad * 2, pad * 0.5);
    b.stroke();
    // inside the tube: black substrate with silver conductor traces
    b.save();
    b.beginPath();
    roundRect(b, X - pad * 0.55, Y - pad * 0.55, DW + pad * 1.1, DH + pad * 1.1, pad * 0.35);
    b.clip();
    b.fillStyle = '#060807';
    b.fillRect(X - pad, Y - pad, DW + pad * 2, DH + pad * 2);
    b.strokeStyle = 'rgba(160,170,165,0.06)';
    b.lineWidth = Math.max(0.5, g.u * 0.12);
    for (const e of g.els) {
      if (e.type !== 'digit') continue;
      b.beginPath();
      b.moveTo(e.x + e.w * 0.5, e.y + e.h);
      b.lineTo(e.x + e.w * 0.5, Y + DH + pad * 0.5);
      b.stroke();
    }
    b.fillStyle = OFF;
    for (const e of g.els) drawEl(b, e, {}, false);
    b.restore();

    const front = surface(w, h, dpr);
    const f = front.ctx;
    f.save();
    f.beginPath();
    roundRect(f, X - pad * 0.55, Y - pad * 0.55, DW + pad * 1.1, DH + pad * 1.1, pad * 0.35);
    f.clip();
    // control grids over each digit: a fine diagonal mesh
    for (const e of g.els) {
      if (e.type !== 'digit') continue;
      const gx = e.x - e.w * 0.08;
      const gy = e.y - e.h * 0.05;
      const gw = e.w * 1.16 + e.h * SLANT;
      const gh = e.h * 1.1;
      f.save();
      f.beginPath();
      f.rect(gx, gy, gw, gh);
      f.clip();
      f.strokeStyle = 'rgba(0,0,0,0.45)';
      f.lineWidth = Math.max(0.4, e.h * 0.004);
      const step = Math.max(2.2, e.h * 0.022);
      f.beginPath();
      for (let k = -gh; k < gw + gh; k += step) {
        f.moveTo(gx + k, gy);
        f.lineTo(gx + k - gh, gy + gh);
        f.moveTo(gx + k - gh, gy);
        f.lineTo(gx + k, gy + gh);
      }
      f.stroke();
      f.strokeStyle = 'rgba(120,130,125,0.12)';
      f.strokeRect(gx, gy, gw, gh);
      f.restore();
    }
    // filaments, with their tensioning springs
    const nf = g.portrait ? 6 : 4;
    for (let i = 0; i < nf; i++) {
      const fy = Y + DH * ((i + 0.6) / (nf + 0.2));
      f.strokeStyle = 'rgba(0,0,0,0.55)';
      f.lineWidth = Math.max(0.6, g.v * 0.14);
      f.beginPath();
      f.moveTo(X - pad * 0.4, fy);
      f.lineTo(X + DW + pad * 0.4, fy);
      f.stroke();
      f.strokeStyle = 'rgba(255,170,120,0.07)';
      f.lineWidth = Math.max(0.4, g.v * 0.07);
      f.stroke();
      for (const sx of [X - pad * 0.42, X + DW + pad * 0.3]) {
        f.strokeStyle = 'rgba(180,180,175,0.25)';
        f.lineWidth = Math.max(0.5, g.v * 0.1);
        f.beginPath();
        for (let k = 0; k <= 12; k++) {
          const px = sx + (k / 12) * pad * 0.12;
          const py = fy + (k % 2 ? -1 : 1) * g.v * 0.5;
          if (k) f.lineTo(px, py);
          else f.moveTo(px, py);
        }
        f.stroke();
      }
    }
    // smoked acrylic and a reflection
    f.fillStyle = 'rgba(10,30,28,0.18)';
    f.fillRect(X - pad, Y - pad, DW + pad * 2, DH + pad * 2);
    const rg = f.createLinearGradient(X, Y - pad, X + DW * 0.6, Y + DH);
    rg.addColorStop(0, 'rgba(255,255,255,0.07)');
    rg.addColorStop(0.35, 'rgba(255,255,255,0.015)');
    rg.addColorStop(0.36, 'rgba(255,255,255,0)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    f.fillStyle = rg;
    f.fillRect(X - pad, Y - pad, DW + pad * 2, DH + pad * 2);
    f.restore();
    // exhaust tip and getter of the glass
    f.fillStyle = 'rgba(160,165,170,0.25)';
    f.beginPath();
    f.ellipse(X + DW + pad * 0.42, Y + DH * 0.5, pad * 0.08, pad * 0.18, 0, 0, TAU);
    f.fill();
    f.fillStyle = 'rgba(120,125,130,0.35)';
    f.fillRect(X - pad * 0.5, Y - pad * 0.5, pad * 0.5, pad * 0.25);

    const lit = surface(w, h, dpr);
    return { w, h, dpr, g, back, front, lit, pad };
  }

  function frame(t) {
    if (!S) return;
    const hh = displayHour(t.h, env.h24);
    const H = env.h24 ? pad2(hh) : String(hh).padStart(2, ' ');
    const M = pad2(t.m);
    const Sx = pad2(t.s);
    const D = pad2(t.day);
    const Yr = String(t.year);
    const colon = t.milli < 500;
    // the alarm annunciator follows the alarm, and flashes while it rings
    const ring = env.fx.ringing();
    const al = env.fx.alarm().on && !(ring?.kind === 'alarm' && colon);
    const key = `${H}${M}${Sx}${D}${t.month}${t.wday}${colon}${env.h24}${al}`;
    if (key === lastKey) return;
    lastKey = key;
    const lit = {
      h1: H[0],
      h2: H[1],
      m1: M[0],
      m2: M[1],
      s1: Sx[0],
      s2: Sx[1],
      d1: D[0],
      d2: D[1],
      colon,
      am: !env.h24 && t.h < 12,
      pm: !env.h24 && t.h >= 12,
      h24: env.h24,
      al,
      [`wd${t.wday}`]: true,
      [`mo${t.month}`]: true,
    };
    for (let i = 0; i < 4; i++) lit[`y${i}`] = Yr[i];
    for (let i = 0; i <= t.s; i++) lit[`b${i}`] = true;

    const l = S.lit.ctx;
    l.save();
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.clearRect(0, 0, S.lit.canvas.width, S.lit.canvas.height);
    l.restore();
    // glow pass, then a crisp pass with a whiter core
    l.save();
    l.shadowColor = GLOW;
    l.shadowBlur = Math.max(8, S.g.v * 6) * S.dpr;
    l.fillStyle = 'rgba(40,255,200,0.35)';
    for (const e of S.g.els) drawEl(l, e, lit, true);
    l.shadowBlur = Math.max(4, S.g.v * 2) * S.dpr;
    l.fillStyle = 'rgba(60,255,210,0.8)';
    for (const e of S.g.els) drawEl(l, e, lit, true);
    l.restore();
    l.fillStyle = ON;
    for (const e of S.g.els) drawEl(l, e, lit, true);
    l.save();
    l.globalCompositeOperation = 'lighter';
    l.fillStyle = 'rgba(200,255,240,0.18)';
    for (const e of S.g.els) drawEl(l, e, lit, true);
    l.restore();

    const x = ctx;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.drawImage(S.lit.canvas, 0, 0, S.w, S.h);
    x.restore();
    x.drawImage(S.front.canvas, 0, 0, S.w, S.h);
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
      lastKey = '';
    },
    frame,
    destroy() {
      S = null;
    },
  };
}

export default { create };
