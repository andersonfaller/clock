// Neoplástico — a painting in the manner of De Stijl that repaints itself: the hours
// and minutes are set in a type built from rectangles, the composition around them is
// redivided every hour and recoloured every minute, and a blue bar grows with the
// seconds. Oil on canvas: brush marks, canvas weave and a little craquelure.
import { layer, surface, clamp, ease } from '../lib/canvas.js';
import { makeRng } from '../lib/rng.js';
import { displayHour, pad2 } from '../time.js';

// glyphs on a 4×5 module grid, as rectangles [x, y, w, h]
const GLYPHS = {
  0: [[0, 0, 4, 1], [0, 4, 4, 1], [0, 1, 1, 3], [3, 1, 1, 3]],
  1: [[1, 0, 2, 1], [2, 1, 1, 3], [1, 4, 3, 1]],
  2: [[0, 0, 4, 1], [3, 1, 1, 1], [0, 2, 4, 1], [0, 3, 1, 1], [0, 4, 4, 1]],
  3: [[0, 0, 4, 1], [3, 1, 1, 1], [1, 2, 3, 1], [3, 3, 1, 1], [0, 4, 4, 1]],
  4: [[0, 0, 1, 3], [1, 2, 2, 1], [3, 0, 1, 5]],
  5: [[0, 0, 4, 1], [0, 1, 1, 1], [0, 2, 4, 1], [3, 3, 1, 1], [0, 4, 4, 1]],
  6: [[0, 0, 4, 1], [0, 1, 1, 3], [1, 2, 3, 1], [3, 3, 1, 1], [0, 4, 4, 1]],
  7: [[0, 0, 4, 1], [3, 1, 1, 4]],
  8: [[0, 0, 4, 1], [0, 1, 1, 1], [3, 1, 1, 1], [0, 2, 4, 1], [0, 3, 1, 1], [3, 3, 1, 1], [0, 4, 4, 1]],
  9: [[0, 0, 4, 1], [0, 1, 1, 1], [3, 1, 1, 3], [0, 2, 3, 1], [0, 4, 4, 1]],
};

const RED = '#c8281e';
const BLUE = '#1f3f94';
const YELLOW = '#f1c22a';
const BLACK = '#141414';
const WHITES = ['#f3f0e7', '#eeeadf', '#f6f4ec', '#ebe6da'];

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let cur = null; // { key, canvas }
  let prev = null;
  let fadeStart = 0;

  function geometry(w, h) {
    const portrait = w / h < 0.85;
    // module size, so the time field fits
    const cols = portrait ? 12 : 24;
    const rows = portrait ? 17 : 10;
    const m = Math.floor(Math.min((w * (portrait ? 0.86 : 0.8)) / cols, (h * (portrait ? 0.72 : 0.56)) / rows));
    return { portrait, m, fw: cols * m, fh: rows * m, T: Math.max(4, Math.round(m * 0.5)) };
  }

  function weaveTile(dpr) {
    const n = Math.max(4, Math.round(5 * dpr));
    const t = surface(n, n, 1);
    const x = t.ctx;
    x.fillStyle = 'rgba(0,0,0,0.0)';
    x.fillRect(0, 0, n, n);
    x.fillStyle = 'rgba(60,50,30,0.5)';
    for (let i = 0; i < n; i++) {
      x.fillRect(i, (i * 2) % n, 1, 1);
      x.fillRect((i * 3) % n, i, 1, 1);
    }
    return t.canvas;
  }

  function build(w, h, dpr) {
    const g = geometry(w, h);
    const s = { w, h, dpr, ...g };
    // craquelure, shared by all compositions
    const crack = surface(w, h, dpr);
    {
      const x = crack.ctx;
      const rng = makeRng(808);
      x.strokeStyle = 'rgba(40,30,20,0.13)';
      x.lineWidth = Math.max(0.5, 0.6 / dpr + 0.2);
      const n = Math.round((w * h) / 9000);
      for (let i = 0; i < n; i++) {
        let px = rng.next() * w;
        let py = rng.next() * h;
        let a = rng.range(0, Math.PI * 2);
        x.beginPath();
        x.moveTo(px, py);
        const steps = rng.int(3, 9);
        for (let k = 0; k < steps; k++) {
          a += rng.range(-1.1, 1.1);
          const len = rng.range(4, 14);
          px += Math.cos(a) * len;
          py += Math.sin(a) * len;
          x.lineTo(px, py);
        }
        x.stroke();
      }
      const pat = x.createPattern(weaveTile(dpr), 'repeat');
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = 0.16;
      x.fillStyle = pat;
      x.fillRect(0, 0, crack.canvas.width, crack.canvas.height);
      x.restore();
      // light from the upper left, a vignette from the frame
      const v = x.createRadialGradient(w * 0.35, h * 0.3, 0, w / 2, h / 2, Math.hypot(w, h) * 0.65);
      v.addColorStop(0, 'rgba(255,250,235,0.06)');
      v.addColorStop(1, 'rgba(40,30,15,0.16)');
      x.fillStyle = v;
      x.fillRect(0, 0, w, h);
    }
    s.crack = crack;
    return s;
  }

  // divide a rectangle into cells with lines that stop where they meet other lines
  function split(rect, depth, rng, lines, cells, minSize) {
    const [x0, y0, x1, y1] = rect;
    const W = x1 - x0;
    const H = y1 - y0;
    const can = depth > 0 && (W > minSize * 2.2 || H > minSize * 2.2) && rng.next() < 0.85;
    if (!can) {
      cells.push(rect);
      return;
    }
    const vertical = W > minSize * 2.2 && (H <= minSize * 2.2 || rng.next() < W / (W + H));
    if (vertical) {
      const sx = Math.round(x0 + W * rng.range(0.28, 0.72));
      lines.push([sx, y0, sx, y1]);
      split([x0, y0, sx, y1], depth - 1, rng, lines, cells, minSize);
      split([sx, y0, x1, y1], depth - 1, rng, lines, cells, minSize);
    } else {
      const sy = Math.round(y0 + H * rng.range(0.28, 0.72));
      lines.push([x0, sy, x1, sy]);
      split([x0, y0, x1, sy], depth - 1, rng, lines, cells, minSize);
      split([x0, sy, x1, y1], depth - 1, rng, lines, cells, minSize);
    }
  }

  function paintBlock(x, r, color, rng, T) {
    const [x0, y0, x1, y1] = r;
    const W = x1 - x0;
    const H = y1 - y0;
    if (W <= 0 || H <= 0) return;
    x.fillStyle = color;
    x.fillRect(x0, y0, W, H);
    // brush marks along the longer side
    x.save();
    x.beginPath();
    x.rect(x0, y0, W, H);
    x.clip();
    const horiz = W >= H;
    const n = Math.min(260, Math.round((W * H) / 420));
    for (let i = 0; i < n; i++) {
      const light = rng.next() < 0.5;
      x.strokeStyle = light ? `rgba(255,255,250,${rng.range(0.02, 0.05)})` : `rgba(40,30,20,${rng.range(0.015, 0.04)})`;
      x.lineWidth = rng.range(1.5, 5);
      const len = Math.min(horiz ? W : H, 260) * rng.range(0.15, 0.5);
      const px = x0 + rng.next() * W;
      const py = y0 + rng.next() * H;
      x.beginPath();
      if (horiz) {
        x.moveTo(px - len / 2, py);
        x.quadraticCurveTo(px, py + rng.range(-1.5, 1.5), px + len / 2, py + rng.range(-1, 1));
      } else {
        x.moveTo(px, py - len / 2);
        x.quadraticCurveTo(px + rng.range(-1.5, 1.5), py, px + rng.range(-1, 1), py + len / 2);
      }
      x.stroke();
    }
    x.restore();
    void T;
  }

  function paintLine(x, l, T, rng) {
    const [x0, y0, x1, y1] = l;
    x.fillStyle = BLACK;
    const j = () => rng.range(-0.35, 0.35);
    x.beginPath();
    if (x0 === x1) {
      x.moveTo(x0 - T / 2 + j(), y0 - T / 2);
      x.lineTo(x0 - T / 2 + j(), (y0 + y1) / 2);
      x.lineTo(x0 - T / 2 + j(), y1 + T / 2);
      x.lineTo(x0 + T / 2 + j(), y1 + T / 2);
      x.lineTo(x0 + T / 2 + j(), (y0 + y1) / 2);
      x.lineTo(x0 + T / 2 + j(), y0 - T / 2);
    } else {
      x.moveTo(x0 - T / 2, y0 - T / 2 + j());
      x.lineTo((x0 + x1) / 2, y0 - T / 2 + j());
      x.lineTo(x1 + T / 2, y0 - T / 2 + j());
      x.lineTo(x1 + T / 2, y0 + T / 2 + j());
      x.lineTo((x0 + x1) / 2, y0 + T / 2 + j());
      x.lineTo(x0 - T / 2, y0 + T / 2 + j());
    }
    x.closePath();
    x.fill();
  }

  function compose(t, H, M) {
    const { w, h, dpr, m, fw, fh, T, portrait } = S;
    const hourSeed = t.year * 10000 + t.month * 400 + t.day * 25 + t.h;
    const rs = makeRng(hourSeed * 7 + 3);
    // where the time field sits: off centre, as these paintings never are centred
    const mx = w - fw;
    const my = h - fh;
    const fx0 = Math.round(mx * rs.range(0.32, 0.68));
    const fy0 = Math.round(my * rs.range(0.3, 0.7));
    const fx1 = fx0 + fw;
    const fy1 = fy0 + fh;
    const lines = [];
    const cells = [];
    const minSize = Math.max(m * 1.6, T * 4);
    const outer = (rect, depth) => {
      if (rect[2] - rect[0] < T * 2 || rect[3] - rect[1] < T * 2) {
        cells.push(rect);
        return;
      }
      split(rect, depth, rs, lines, cells, minSize);
    };
    lines.push([0, fy0, w, fy0], [0, fy1, w, fy1], [fx0, fy0, fx0, fy1], [fx1, fy0, fx1, fy1]);
    outer([0, 0, w, fy0], 3);
    outer([0, fy1, w, h], 3);
    outer([0, fy0, fx0, fy1], 2);
    outer([fx1, fy0, w, fy1], 2);

    // colours: a new arrangement every minute
    const rc = makeRng(hourSeed * 61 + t.m * 13 + 1);
    const order = cells.map((c, i) => ({ i, area: (c[2] - c[0]) * (c[3] - c[1]), r: rc.next() }));
    order.sort((a, b) => b.area * (0.4 + b.r) - a.area * (0.4 + a.r));
    const colors = cells.map(() => WHITES[rc.int(0, WHITES.length - 1)]);
    const palette = [RED, BLUE, YELLOW];
    if (rc.next() < 0.6) palette.push(BLACK);
    if (rc.next() < 0.4) palette.push(rc.next() < 0.5 ? RED : YELLOW);
    let k = 0;
    for (const o of order) {
      if (k >= palette.length) break;
      const c = cells[o.i];
      const W = c[2] - c[0];
      const Hh = c[3] - c[1];
      if (W < T * 2 || Hh < T * 2) continue;
      if (palette[k] === BLACK && W * Hh > (w * h) / 40) continue; // black only for small blocks
      if (rc.next() < 0.3 && k > 0) continue;
      colors[o.i] = palette[k++];
    }

    const pc = surface(w, h, dpr);
    const x = pc.ctx;
    const rb = makeRng(hourSeed * 3 + t.m);
    cells.forEach((c, i) => paintBlock(x, c, colors[i], rb, T));
    paintBlock(x, [fx0, fy0, fx1, fy1], '#f6f4ee', rb, T);
    // the time, in rectangles
    const glyph = (d, gx, gy) => {
      // one path, so the modules join without seams
      x.fillStyle = BLACK;
      x.beginPath();
      for (const [a, b, cw, ch] of GLYPHS[d]) x.rect(Math.round(gx + a * m), Math.round(gy + b * m), cw * m, ch * m);
      x.fill('nonzero');
    };
    const field = { fx0, fy0, fx1, fy1 };
    if (!portrait) {
      // 24 × 10 modules: padding 1.5, digits 21 wide, seconds bar below
      const gx = Math.round(fx0 + 1.5 * m);
      const gy = Math.round(fy0 + 1.5 * m);
      glyph(H[0], gx, gy);
      glyph(H[1], gx + 5 * m, gy);
      glyph(M[0], gx + 12 * m, gy);
      glyph(M[1], gx + 17 * m, gy);
      field.colon = [
        [gx + 10 * m, gy + 1 * m],
        [gx + 10 * m, gy + 3 * m],
      ];
      field.bar = { x: gx, y: gy + 6.5 * m, w: 21 * m, h: m * 0.9 };
    } else {
      // 12 × 17 modules: hours over minutes
      const gx = Math.round(fx0 + 1.5 * m);
      const gy = Math.round(fy0 + 1.5 * m);
      glyph(H[0], gx, gy);
      glyph(H[1], gx + 5 * m, gy);
      glyph(M[0], gx, gy + 7 * m);
      glyph(M[1], gx + 5 * m, gy + 7 * m);
      field.colon = [
        [gx + 3 * m, gy + 5.5 * m],
        [gx + 5 * m, gy + 5.5 * m],
      ];
      field.bar = { x: gx, y: gy + 13 * m, w: 9 * m, h: m * 0.9 };
    }
    const rl = makeRng(hourSeed * 5 + 11);
    for (const l of lines) paintLine(x, l, T, rl);
    x.drawImage(S.crack.canvas, 0, 0, w, h);
    return { canvas: pc.canvas, field };
  }

  function frame(t) {
    if (!S) return;
    const hh = displayHour(t.h, env.h24);
    const H = env.h24 ? pad2(hh) : String(hh).padStart(2, '0');
    const M = pad2(t.m);
    const key = `${t.h}:${t.m}:${env.h24}`;
    if (!cur || cur.key !== key) {
      if (cur) {
        prev = cur;
        fadeStart = t.ms;
      }
      cur = { key, ...compose(t, H, M) };
    }
    const x = ctx;
    const { w, h, m } = S;
    const f = prev ? clamp((t.ms - fadeStart) / 1400, 0, 1) : 1;
    if (prev && f < 1) {
      x.globalAlpha = 1;
      x.drawImage(prev.canvas, 0, 0, w, h);
      x.globalAlpha = ease.inOutCubic(f);
      x.drawImage(cur.canvas, 0, 0, w, h);
      x.globalAlpha = 1;
    } else {
      prev = null;
      x.drawImage(cur.canvas, 0, 0, w, h);
    }
    // colon squares trade colours each second; the bar grows with the seconds
    const fd = cur.field;
    const swap = t.s % 2 === 0;
    fd.colon.forEach(([cx, cy], i) => {
      x.fillStyle = (i === 0) === swap ? RED : YELLOW;
      x.fillRect(cx, cy, m, m);
    });
    const b = fd.bar;
    const grow = ease.outCubic(clamp(t.milli / 220, 0, 1));
    const sw = Math.round(b.w * ((t.s + grow) / 60));
    x.fillStyle = BLUE;
    x.fillRect(b.x, b.y, sw, b.h);
    x.fillStyle = BLACK;
    for (let i = 1; i < 12; i++) {
      const tx = Math.round(b.x + (b.w * i) / 12);
      x.fillRect(tx - 0.5, b.y + b.h * (i % 3 === 0 ? 0.0 : 0.55), 1.2, b.h * (i % 3 === 0 ? 1 : 0.45));
    }
    x.fillRect(b.x, b.y + b.h, b.w, Math.max(1.5, m * 0.08));
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
      cur = null;
      prev = null;
    },
    frame,
    destroy() {
      S = null;
    },
  };
}

export default { create };
