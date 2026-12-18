// Constructivist — a poster in red, black and the cream of cheap paper. A black disc is
// the dial: a red wedge for the hour, a bar for the minutes that runs out past the
// edge, a red point orbiting for the seconds. The hour is set across a red diagonal
// band in figures built from rectangles, the way the poster artists drew their
// letters with a ruler; the date runs along a black band. A patch of halftone, a few
// rules and squares, the misregistration of two printing plates.
import { layer, surface, grain, TAU, CONDENSED } from '../lib/canvas.js';
import { makeRng } from '../lib/rng.js';
import { DAYS, MONTHS, displayHour, pad2 } from '../time.js';

const PAPER = '#ebe2c8';
const RED = '#c8102e';
const INK = '#151311';

// Figures on a 4 × 7 grid, as rectangles [x, y, w, h]; verticals a little heavier.
const V = 1.35;
const FIG = {
  0: [[0, 0, 4, 1], [0, 6, 4, 1], [0, 0, V, 7], [4 - V, 0, V, 7]],
  1: [[1.3, 0, V + 0.1, 7], [0.2, 0.4, 1.3, 1]],
  2: [[0, 0, 4, 1], [4 - V, 0, V, 3.6], [0, 3, 4, 1], [0, 3, V, 4], [0, 6, 4, 1]],
  3: [[0, 0, 4, 1], [4 - V, 0, V, 7], [1, 3, 3, 1], [0, 6, 4, 1]],
  4: [[0, 0, V, 4], [0, 3, 4, 1], [4 - V, 0, V, 7]],
  5: [[0, 0, 4, 1], [0, 0, V, 3.6], [0, 3, 4, 1], [4 - V, 3, V, 4], [0, 6, 4, 1]],
  6: [[0, 0, 4, 1], [0, 0, V, 7], [0, 3, 4, 1], [4 - V, 3, V, 4], [0, 6, 4, 1]],
  7: [[0, 0, 4, 1], [4 - V, 0, V, 7]],
  8: [[0, 0, 4, 1], [0, 0, V, 7], [4 - V, 0, V, 7], [0, 3, 4, 1], [0, 6, 4, 1]],
  9: [[0, 0, 4, 1], [0, 0, V, 4], [4 - V, 0, V, 7], [0, 3, 4, 1], [0, 6, 4, 1]],
};
const LETTERS = {
  T: [[0, 0, 4, 1], [1.35, 0, V, 7]],
  I: [[0, 0, V, 7]],
  E: [[0, 0, V, 7], [0, 0, 4, 1], [0, 3, 3.2, 1], [0, 6, 4, 1]],
};

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const portrait = w / h < 0.85;
    const s = { w, h, dpr, portrait };
    if (!portrait) {
      s.R = Math.min(h * 0.37, w * 0.26);
      s.C = { x: w * 0.33, y: h * 0.54 };
      s.band = { x: w * 0.68, y: h * 0.43, a: -0.21, len: w * 1.6, th: s.R * 0.66 };
      // the black band comes out from under the disc and runs off the right edge
      s.black = { x: w * 0.7, y: h * 0.83, a: 0.16, th: s.R * 0.17 };
      s.black.from = (s.C.x - s.black.x) / Math.cos(s.black.a);
      s.black.to = w;
      s.word = { x: w * 0.6, y: h * 0.07, size: s.R * 0.3 };
      s.digitsAt = { x: w * 0.79, y: h * 0.4 };
    } else {
      s.R = Math.min(w * 0.38, h * 0.22);
      s.C = { x: w * 0.5, y: h * 0.34 };
      s.band = { x: w * 0.5, y: h * 0.68, a: -0.17, len: w * 2, th: s.R * 0.75 };
      s.black = { x: w * 0.5, y: h * 0.84, a: 0.1, len: w * 2, th: s.R * 0.22 };
      s.word = { x: w * 0.08, y: h * 0.045, size: s.R * 0.26 };
      s.digitsAt = { x: w * 0.5, y: h * 0.68 };
    }
    const { R, C } = s;
    const back = surface(w, h, dpr);
    const x = back.ctx;
    const rng = makeRng(1919);

    // paper: grain, stains, a fold
    x.fillStyle = PAPER;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const sx = rng.range(0, w);
      const sy = rng.range(0, h);
      const sr = rng.range(0.1, 0.35) * Math.max(w, h);
      const g = x.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g.addColorStop(0, `rgba(150,110,50,${rng.range(0.03, 0.08)})`);
      g.addColorStop(1, 'rgba(150,110,50,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    }
    grain(x, 0, 0, w, h, 0.22, 'multiply', 1919);
    const fold = portrait ? h * 0.5 : w * 0.5;
    x.fillStyle = 'rgba(255,255,255,0.18)';
    if (portrait) x.fillRect(0, fold, w, 1.5);
    else x.fillRect(fold, 0, 1.5, h);
    x.fillStyle = 'rgba(80,60,30,0.12)';
    if (portrait) x.fillRect(0, fold + 1.5, w, 1.5);
    else x.fillRect(fold + 1.5, 0, 1.5, h);

    // a patch of halftone, as if cut from a photograph
    halftone(x, s, rng);

    // rules and small squares
    x.fillStyle = INK;
    x.save();
    x.translate(C.x, C.y);
    x.rotate(-0.62);
    x.fillRect(-R * 2.6, -R * 1.35, R * 4.4, Math.max(1.5, R * 0.012));
    x.restore();
    x.save();
    x.translate(C.x, C.y);
    x.rotate(0.95);
    x.fillRect(-R * 1.9, R * 1.2, R * 3.2, Math.max(1, R * 0.008));
    x.restore();
    x.fillStyle = RED;
    x.fillRect(portrait ? w * 0.78 : w * 0.06, portrait ? h * 0.05 : h * 0.09, R * 0.2, R * 0.2);
    x.fillStyle = INK;
    x.fillRect(portrait ? w * 0.78 + R * 0.14 : w * 0.06 + R * 0.14, portrait ? h * 0.05 + R * 0.14 : h * 0.09 + R * 0.14, R * 0.1, R * 0.1);

    // the bands
    band(x, s.band, RED);
    band(x, s.black, INK);
    // the date along the black band
    {
      const b = s.black;
      x.save();
      x.translate(b.x, b.y);
      x.rotate(b.a);
      x.fillStyle = PAPER;
      x.font = `700 ${b.th * 0.62}px ${CONDENSED}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      s.dateFont = x.font;
      x.restore();
    }

    // TIME, built with a ruler
    word(x, 'TIME', s.word.x, s.word.y, s.word.size, INK);

    // the disc, its orbit and the marks
    x.strokeStyle = INK;
    x.lineWidth = Math.max(1, R * 0.008);
    x.beginPath();
    x.arc(C.x, C.y, R * 1.14, 0, TAU);
    x.stroke();
    x.fillStyle = INK;
    x.beginPath();
    x.arc(C.x, C.y, R, 0, TAU);
    x.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const big = i % 3 === 0;
      x.save();
      x.translate(C.x, C.y);
      x.rotate(a);
      x.fillStyle = big ? RED : PAPER;
      const bw = R * (big ? 0.07 : 0.035);
      x.fillRect(-bw / 2, -R * 0.94, bw, R * (big ? 0.2 : 0.12));
      x.restore();
    }
    grain(x, C.x - R, C.y - R, R * 2, R * 2, 0.18, 'overlay', 7);

    s.back = back;
    return s;
  }

  function band(x, b, color) {
    x.save();
    x.translate(b.x, b.y);
    x.rotate(b.a);
    x.fillStyle = color;
    const from = b.from ?? -b.len / 2;
    const to = b.to ?? b.len / 2;
    x.fillRect(from, -b.th / 2, to - from, b.th);
    x.restore();
  }

  function halftone(x, s, rng) {
    const { R, C, portrait, w, h } = s;
    const hx = portrait ? w * 0.06 : C.x - R * 1.25;
    const hy = portrait ? h * 0.5 : C.y + R * 0.45;
    const hw = R * (portrait ? 1.2 : 1.1);
    const hh = R * (portrait ? 0.6 : 0.75);
    const cell = Math.max(3.5, R * 0.035);
    x.save();
    x.translate(hx + hw / 2, hy + hh / 2);
    x.rotate(portrait ? 0.12 : -0.08);
    x.beginPath();
    x.rect(-hw / 2, -hh / 2, hw, hh);
    x.clip();
    x.fillStyle = 'rgba(21,19,17,0.85)';
    // tone: a dark mass to one side, as of a figure against the sky
    for (let yy = -hh / 2; yy < hh / 2; yy += cell) {
      for (let xx = -hw / 2; xx < hw / 2; xx += cell) {
        const u = (xx + hw / 2) / hw;
        const v = (yy + hh / 2) / hh;
        let tone = 0.15 + 0.6 * Math.exp(-((u - 0.35) ** 2 + (v - 0.6) ** 2 * 0.5) * 6) + v * 0.25;
        tone = Math.min(0.95, Math.max(0.04, tone + rng.range(-0.04, 0.04)));
        const r = (cell / 2) * Math.sqrt(tone) * 1.1;
        x.beginPath();
        x.arc(xx + cell / 2, yy + cell / 2, r, 0, TAU);
        x.fill();
      }
    }
    x.restore();
  }

  function word(x, text, px, py, size, color) {
    const u = size / 7;
    x.fillStyle = color;
    let xx = px;
    for (const ch of text) {
      if (ch === 'M') {
        x.fillRect(xx, py, u * 1.2, size);
        x.fillRect(xx + u * 3.6, py, u * 1.2, size);
        x.beginPath();
        x.moveTo(xx, py);
        x.lineTo(xx + u * 1.2, py);
        x.lineTo(xx + u * 2.4, py + u * 3.4);
        x.lineTo(xx + u * 3.6, py);
        x.lineTo(xx + u * 4.8, py);
        x.lineTo(xx + u * 2.4, py + u * 5.2);
        x.closePath();
        x.fill();
        xx += u * 6.2;
        continue;
      }
      const g = LETTERS[ch];
      for (const [gx, gy, gw, gh] of g) x.fillRect(xx + gx * u, py + gy * u, gw * u, gh * u);
      xx += (ch === 'I' ? V + 1.4 : 5.4) * u;
    }
  }

  function figures(x, text, size) {
    const u = size / 7;
    const widths = [...text].map((ch) => (ch === ':' ? 2.2 : ch === '1' ? 3.2 : 4) * u);
    const gap = u * 1.1;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
    let xx = -total / 2;
    [...text].forEach((ch, i) => {
      if (ch === ':') {
        x.fillRect(xx + u * 0.5, -size / 2 + u * 1.6, u * 1.2, u * 1.2);
        x.fillRect(xx + u * 0.5, -size / 2 + u * 4.2, u * 1.2, u * 1.2);
      } else {
        const off = ch === '1' ? -0.8 * u : 0;
        for (const [gx, gy, gw, gh] of FIG[ch]) x.fillRect(xx + off + gx * u, -size / 2 + gy * u, gw * u, gh * u);
      }
      xx += widths[i] + gap;
    });
    return total;
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { R, C } = S;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);

    // the hour, across the red band
    const hh = displayHour(t.h, env.h24);
    const text = `${env.h24 ? pad2(hh) : hh}:${pad2(t.m)}`;
    const b = S.band;
    x.save();
    x.translate(S.digitsAt.x, S.digitsAt.y);
    x.rotate(b.a);
    x.transform(1, 0, -0.12, 1, 0, 0);
    x.fillStyle = PAPER;
    figures(x, text, b.th * 0.7);
    x.restore();
    // the date, along the black band
    const k = S.black;
    x.save();
    x.translate(k.x, k.y);
    x.rotate(k.a);
    x.font = S.dateFont;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = PAPER;
    const date = `${DAYS[t.wday]}  ·  ${t.day} ${MONTHS[t.month]}  ·  ${t.year}`.toUpperCase();
    x.fillText(date.split('').join('\u200a'), 0, k.th * 0.04);
    x.restore();

    // minute bar: cream on the disc, black on the paper
    const ma = (t.min / 60) * TAU;
    const bar = (color) => {
      x.save();
      x.translate(C.x, C.y);
      x.rotate(ma);
      x.fillStyle = color;
      x.fillRect(-R * 0.03, -R * 1.42, R * 0.06, R * 1.6);
      x.restore();
    };
    bar(INK);
    x.save();
    x.beginPath();
    x.arc(C.x, C.y, R, 0, TAU);
    x.clip();
    bar(PAPER);
    x.restore();
    // the hour: a red wedge
    const ha = ((t.hour % 12) / 12) * TAU;
    x.save();
    x.translate(C.x + 0.6, C.y - 0.4); // the red plate never sits quite true
    x.rotate(ha);
    x.fillStyle = RED;
    x.beginPath();
    x.moveTo(0, -R * 0.64);
    x.lineTo(R * 0.12, R * 0.12);
    x.lineTo(-R * 0.12, R * 0.12);
    x.closePath();
    x.fill();
    x.restore();
    x.fillStyle = PAPER;
    x.beginPath();
    x.arc(C.x, C.y, R * 0.05, 0, TAU);
    x.fill();
    x.fillStyle = INK;
    x.beginPath();
    x.arc(C.x, C.y, R * 0.02, 0, TAU);
    x.fill();
    // the seconds: a red point on its orbit, and the line that ties it to the centre
    const sa = (t.sec / 60) * TAU - Math.PI / 2;
    const px = C.x + Math.cos(sa) * R * 1.14;
    const py = C.y + Math.sin(sa) * R * 1.14;
    x.strokeStyle = RED;
    x.lineWidth = Math.max(1, R * 0.008);
    x.beginPath();
    x.moveTo(C.x + Math.cos(sa) * R, C.y + Math.sin(sa) * R);
    x.lineTo(px, py);
    x.stroke();
    x.fillStyle = RED;
    x.strokeStyle = INK; // ringed, so it still reads where it crosses the red band
    x.lineWidth = Math.max(1, R * 0.014);
    x.beginPath();
    x.arc(px, py, R * 0.055, 0, TAU);
    x.fill();
    x.stroke();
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
