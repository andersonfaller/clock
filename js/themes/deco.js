// Art déco — a mantel clock in black onyx and gilt: an octagonal stepped case with a
// fan-shaped crest, streamline "speed lines" at the sides, a champagne sunburst dial
// with a rising-sun fan, tall numerals on a black chapter ring, stepped hands.
import { layer, surface, grain, TAU, clamp, ease } from '../lib/canvas.js';
import { bezelRing } from '../lib/gears.js';

const DECO = "'Futura', 'Century Gothic', 'Avenir Next', 'Josefin Sans', 'Trebuchet MS', 'Helvetica Neue', Arial, sans-serif";
const G0 = '#fff1c4';
const G1 = '#e8c46a';
const G2 = '#b8862e';
const G3 = '#6e4a12';

function goldGrad(x, x0, y0, x1, y1) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, G3);
  g.addColorStop(0.25, G1);
  g.addColorStop(0.45, G0);
  g.addColorStop(0.6, G1);
  g.addColorStop(0.85, G2);
  g.addColorStop(1, G3);
  return g;
}

function octagon(x, cx, cy, r) {
  x.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i) x.lineTo(px, py);
    else x.moveTo(px, py);
  }
  x.closePath();
}

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const portrait = w / h < 0.8;
    const R = portrait ? Math.min(w * 0.34, h * 0.24) : Math.min(h * 0.28, w * 0.24);
    const cx = w / 2;
    const cy = h / 2 + R * 0.08;
    const s = { w, h, dpr, R, cx, cy };
    const back = surface(w, h, dpr);
    const x = back.ctx;

    // black lacquer with a gilt sunburst
    const bg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.7);
    bg.addColorStop(0, '#1d1a16');
    bg.addColorStop(1, '#050505');
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    {
      const ox = cx;
      const oy = h + R * 0.2;
      const n = 48;
      for (let i = 0; i < n; i++) {
        const a0 = Math.PI + (i / n) * Math.PI;
        const a1 = Math.PI + ((i + 0.5) / n) * Math.PI;
        const far = Math.hypot(w, h) * 1.2;
        x.fillStyle = i % 2 ? 'rgba(232,196,106,0.035)' : 'rgba(232,196,106,0.06)';
        x.beginPath();
        x.moveTo(ox, oy);
        x.lineTo(ox + Math.cos(a0) * far, oy + Math.sin(a0) * far);
        x.lineTo(ox + Math.cos(a1) * far, oy + Math.sin(a1) * far);
        x.closePath();
        x.fill();
      }
      // concentric arcs of the rising sun
      x.strokeStyle = 'rgba(232,196,106,0.12)';
      x.lineWidth = Math.max(1, R * 0.006);
      for (let k = 1; k <= 7; k++) {
        x.beginPath();
        x.arc(ox, oy, R * 0.5 * k * k * 0.18 + R * 0.4, Math.PI, TAU);
        x.stroke();
      }
    }
    // stepped borders at the edges
    x.strokeStyle = 'rgba(232,196,106,0.5)';
    x.lineWidth = Math.max(1, R * 0.006);
    const m = Math.min(w, h) * 0.035;
    for (let k = 0; k < 3; k++) {
      const d = m + k * R * 0.03;
      x.beginPath();
      x.moveTo(d + R * 0.15, d);
      x.lineTo(w - d - R * 0.15, d);
      x.lineTo(w - d - R * 0.15, d + R * 0.05);
      x.lineTo(w - d, d + R * 0.05);
      x.lineTo(w - d, h - d - R * 0.05);
      x.lineTo(w - d - R * 0.15, h - d - R * 0.05);
      x.lineTo(w - d - R * 0.15, h - d);
      x.lineTo(d + R * 0.15, h - d);
      x.lineTo(d + R * 0.15, h - d - R * 0.05);
      x.lineTo(d, h - d - R * 0.05);
      x.lineTo(d, d + R * 0.05);
      x.lineTo(d + R * 0.15, d + R * 0.05);
      x.closePath();
      x.stroke();
    }
    grain(x, 0, 0, w, h, 0.06, 'overlay', 3);

    // speed lines, left and right of the case
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const yy = cy - R * 0.32 + k * R * 0.16;
        const len = R * (0.9 + (k % 2 ? 0.25 : 0.55) - Math.abs(k - 2) * 0.12) * (portrait ? 0.5 : 1);
        const x0 = cx + side * R * 1.22;
        const x1 = x0 + side * len;
        x.fillStyle = goldGrad(x, 0, yy - R * 0.02, 0, yy + R * 0.02);
        x.beginPath();
        x.moveTo(x0, yy - R * 0.018);
        x.lineTo(x1, yy - R * 0.018);
        x.arc(x1, yy, R * 0.018, -Math.PI / 2, Math.PI / 2, side < 0);
        x.lineTo(x0, yy + R * 0.018);
        x.closePath();
        x.fill();
      }
    }

    // case: base steps, octagon, crest
    const OR = R * 1.3;
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.85)';
    x.shadowBlur = R * 0.15 * dpr;
    x.shadowOffsetY = R * 0.05 * dpr;
    x.fillStyle = '#0b0b0c';
    octagon(x, cx, cy, OR);
    x.fill();
    x.restore();
    // base: three gilt-edged steps under the octagon
    for (let k = 0; k < 3; k++) {
      const bw = R * (1.5 + k * 0.28);
      const bh = R * 0.11;
      const by = cy + OR * Math.cos(TAU / 16) - R * 0.04 + k * bh;
      x.fillStyle = '#0d0d0e';
      x.fillRect(cx - bw / 2, by, bw, bh);
      x.fillStyle = goldGrad(x, cx - bw / 2, 0, cx + bw / 2, 0);
      x.fillRect(cx - bw / 2, by, bw, Math.max(1.5, R * 0.012));
      const sh = x.createLinearGradient(0, by, 0, by + bh);
      sh.addColorStop(0, 'rgba(255,255,255,0.07)');
      sh.addColorStop(1, 'rgba(0,0,0,0.4)');
      x.fillStyle = sh;
      x.fillRect(cx - bw / 2, by, bw, bh);
    }
    // crest: a stepped fan above the octagon
    {
      const top = cy - OR * Math.cos(TAU / 16);
      const fw = R * 0.9;
      x.save();
      x.beginPath();
      x.moveTo(cx - fw / 2, top + R * 0.02);
      for (let k = 0; k < 4; k++) {
        const step = R * 0.07;
        x.lineTo(cx - fw / 2 + k * R * 0.08, top - k * step);
        x.lineTo(cx - fw / 2 + (k + 1) * R * 0.08, top - k * step);
      }
      x.lineTo(cx - fw / 2 + 4 * R * 0.08, top - 4 * R * 0.07);
      x.arc(cx, top - 4 * R * 0.07, fw / 2 - 4 * R * 0.08, Math.PI, TAU);
      for (let k = 3; k >= 0; k--) {
        x.lineTo(cx + fw / 2 - (k + 1) * R * 0.08, top - k * R * 0.07);
        x.lineTo(cx + fw / 2 - k * R * 0.08, top - k * R * 0.07);
      }
      x.lineTo(cx + fw / 2, top + R * 0.02);
      x.closePath();
      x.fillStyle = '#0c0c0d';
      x.fill();
      x.strokeStyle = goldGrad(x, cx - fw / 2, 0, cx + fw / 2, 0);
      x.lineWidth = Math.max(1, R * 0.012);
      x.stroke();
      // the fan's ribs
      const fcx = cx;
      const fcy = top - 4 * R * 0.07;
      const fr = fw / 2 - 4 * R * 0.08;
      x.clip();
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        x.strokeStyle = i % 2 ? 'rgba(232,196,106,0.5)' : 'rgba(232,196,106,0.9)';
        x.lineWidth = Math.max(0.8, R * 0.006);
        x.beginPath();
        x.moveTo(fcx + Math.cos(a) * fr * 0.18, fcy + Math.sin(a) * fr * 0.18);
        x.lineTo(fcx + Math.cos(a) * fr, fcy + Math.sin(a) * fr);
        x.stroke();
      }
      x.fillStyle = goldGrad(x, fcx - fr * 0.2, fcy - fr * 0.2, fcx + fr * 0.2, fcy);
      x.beginPath();
      x.arc(fcx, fcy, fr * 0.2, Math.PI, TAU);
      x.fill();
      x.restore();
    }
    // octagon: onyx with gilt bevels
    {
      const og = x.createLinearGradient(cx - OR, cy - OR, cx + OR, cy + OR);
      og.addColorStop(0, '#2a2a2c');
      og.addColorStop(0.4, '#0d0d0e');
      og.addColorStop(1, '#030303');
      x.fillStyle = og;
      octagon(x, cx, cy, OR);
      x.fill();
      x.lineJoin = 'miter';
      for (const [rr, lw] of [
        [OR - R * 0.012, 0.022],
        [OR * 0.93, 0.008],
      ]) {
        x.strokeStyle = goldGrad(x, cx - OR, cy - OR, cx + OR, cy + OR);
        x.lineWidth = R * lw;
        octagon(x, cx, cy, rr);
        x.stroke();
      }
      // onyx gloss
      x.save();
      octagon(x, cx, cy, OR * 0.92);
      x.clip();
      const gl = x.createLinearGradient(cx - OR, cy - OR, cx, cy);
      gl.addColorStop(0, 'rgba(255,255,255,0.12)');
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gl;
      x.fillRect(cx - OR, cy - OR, OR * 2, OR * 2);
      x.restore();
      // gilt chevrons in the octagon's corners
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + TAU / 16;
        const px = cx + Math.cos(a) * OR * 0.86;
        const py = cy + Math.sin(a) * OR * 0.86;
        x.save();
        x.translate(px, py);
        x.rotate(a + Math.PI / 2);
        x.strokeStyle = 'rgba(232,196,106,0.85)';
        x.lineWidth = Math.max(0.8, R * 0.006);
        for (let k = 0; k < 3; k++) {
          const d = k * R * 0.022;
          x.beginPath();
          x.moveTo(-R * 0.04 + d * 0.3, -d);
          x.lineTo(0, -R * 0.03 - d);
          x.lineTo(R * 0.04 - d * 0.3, -d);
          x.stroke();
        }
        x.restore();
      }
    }
    // fluted gilt bezel
    bezelRing(x, cx, cy, R * 1.0, R * 1.08, 'gold', -0.8);
    x.save();
    x.beginPath();
    x.arc(cx, cy, R * 1.08, 0, TAU);
    x.arc(cx, cy, R * 1.0, 0, TAU, true);
    x.clip('evenodd');
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU;
      x.strokeStyle = 'rgba(80,50,10,0.35)';
      x.lineWidth = Math.max(0.6, R * 0.006);
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      x.lineTo(cx + Math.cos(a) * R * 1.08, cy + Math.sin(a) * R * 1.08);
      x.stroke();
    }
    x.restore();

    // dial: champagne sunburst
    {
      x.save();
      x.beginPath();
      x.arc(cx, cy, R, 0, TAU);
      x.clip();
      const dg = x.createRadialGradient(cx, cy, 0, cx, cy, R);
      dg.addColorStop(0, '#f2dfb0');
      dg.addColorStop(1, '#c9a865');
      x.fillStyle = dg;
      x.fillRect(cx - R, cy - R, R * 2, R * 2);
      for (let i = 0; i < 720; i++) {
        const a = (i / 720) * TAU;
        x.strokeStyle = i % 2 ? 'rgba(255,248,225,0.18)' : 'rgba(110,74,18,0.12)';
        x.lineWidth = Math.max(0.5, (R * TAU) / 720 / 2);
        x.beginPath();
        x.moveTo(cx, cy);
        x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        x.stroke();
      }
      if (x.createConicGradient) {
        const cg = x.createConicGradient(-0.6, cx, cy);
        cg.addColorStop(0, 'rgba(255,255,255,0.25)');
        cg.addColorStop(0.15, 'rgba(0,0,0,0.08)');
        cg.addColorStop(0.5, 'rgba(255,255,255,0.22)');
        cg.addColorStop(0.65, 'rgba(0,0,0,0.08)');
        cg.addColorStop(1, 'rgba(255,255,255,0.25)');
        x.fillStyle = cg;
        x.fillRect(cx - R, cy - R, R * 2, R * 2);
      }
      // rising-sun fan in the lower half
      const fy = cy + R * 0.48;
      for (let i = 0; i < 9; i++) {
        const a0 = Math.PI + (i / 9) * Math.PI;
        const a1 = Math.PI + ((i + 1) / 9) * Math.PI;
        x.fillStyle = i % 2 ? 'rgba(110,74,18,0.18)' : 'rgba(255,248,225,0.15)';
        x.beginPath();
        x.moveTo(cx, fy);
        x.arc(cx, fy, R * 0.34, a0, a1);
        x.closePath();
        x.fill();
      }
      x.strokeStyle = 'rgba(110,74,18,0.45)';
      x.lineWidth = Math.max(0.6, R * 0.004);
      for (const rr of [0.12, 0.22, 0.34]) {
        x.beginPath();
        x.arc(cx, fy, R * rr, Math.PI, TAU);
        x.stroke();
      }
      x.restore();
    }
    // black chapter ring with tall gilt numerals
    {
      x.fillStyle = '#0c0c0d';
      x.beginPath();
      x.arc(cx, cy, R * 0.985, 0, TAU);
      x.arc(cx, cy, R * 0.74, 0, TAU, true);
      x.fill('evenodd');
      x.strokeStyle = goldGrad(x, cx - R, cy - R, cx + R, cy + R);
      for (const [rr, lw] of [
        [0.975, 0.008],
        [0.745, 0.01],
        [0.76, 0.003],
      ]) {
        x.lineWidth = R * lw;
        x.beginPath();
        x.arc(cx, cy, R * rr, 0, TAU);
        x.stroke();
      }
      for (let i = 0; i < 60; i++) {
        if (i % 5 === 0) continue;
        const a = (i / 60) * TAU - Math.PI / 2;
        x.fillStyle = G1;
        x.beginPath();
        x.arc(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94, R * 0.006, 0, TAU);
        x.fill();
      }
      const ng = x.createLinearGradient(0, cy - R, 0, cy + R);
      ng.addColorStop(0, G0);
      ng.addColorStop(0.5, G1);
      ng.addColorStop(1, '#d9b158');
      x.fillStyle = ng;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (let n = 1; n <= 12; n++) {
        const a = (n / 12) * TAU - Math.PI / 2;
        const px = cx + Math.cos(a) * R * 0.862;
        const py = cy + Math.sin(a) * R * 0.862;
        x.save();
        x.translate(px, py);
        x.scale(0.62, 1.35);
        x.font = `400 ${R * 0.15}px ${DECO}`;
        x.fillText(String(n), 0, R * 0.004);
        x.restore();
      }
      // small diamond markers between the numerals
      for (let n = 0; n < 12; n++) {
        const a = ((n + 0.5) / 12) * TAU - Math.PI / 2;
        x.save();
        x.translate(cx + Math.cos(a) * R * 0.955, cy + Math.sin(a) * R * 0.955);
        x.rotate(a);
        x.fillStyle = G1;
        x.beginPath();
        x.moveTo(-R * 0.012, 0);
        x.lineTo(0, -R * 0.006);
        x.lineTo(R * 0.012, 0);
        x.lineTo(0, R * 0.006);
        x.closePath();
        x.fill();
        x.restore();
      }
      x.save();
      x.translate(cx, cy - R * 0.36);
      x.scale(1, 1.15);
      x.font = `500 ${R * 0.045}px ${DECO}`;
      x.fillStyle = '#5a3c0c';
      const word = 'P A R I S   ·   1 9 2 5';
      x.fillText(word, 0, 0);
      x.restore();
    }
    s.back = back;

    // crystal reflection
    const glass = surface(R * 2, R * 2, dpr);
    {
      const g = glass.ctx;
      g.translate(R, R);
      g.beginPath();
      g.arc(0, 0, R, 0, TAU);
      g.clip();
      const gl = g.createLinearGradient(-R, -R, R * 0.3, R * 0.3);
      gl.addColorStop(0, 'rgba(255,255,255,0.22)');
      gl.addColorStop(0.5, 'rgba(255,255,255,0.03)');
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gl;
      g.beginPath();
      g.ellipse(-R * 0.3, -R * 0.45, R * 0.95, R * 0.42, -0.65, 0, TAU);
      g.fill();
    }
    s.glass = glass;
    return s;
  }

  // a stepped "skyscraper" hand: shaft, three setbacks, spire
  function steppedHand(x, len, wd, tail) {
    const p = new Path2D();
    const s1 = len * 0.55;
    const s2 = len * 0.72;
    const s3 = len * 0.84;
    p.moveTo(-wd * 0.35, tail);
    p.lineTo(-wd * 0.35, -s1);
    p.lineTo(-wd, -s1);
    p.lineTo(-wd, -s2);
    p.lineTo(-wd * 0.7, -s2);
    p.lineTo(-wd * 0.7, -s3);
    p.lineTo(-wd * 0.35, -s3);
    p.lineTo(0, -len);
    p.lineTo(wd * 0.35, -s3);
    p.lineTo(wd * 0.7, -s3);
    p.lineTo(wd * 0.7, -s2);
    p.lineTo(wd, -s2);
    p.lineTo(wd, -s1);
    p.lineTo(wd * 0.35, -s1);
    p.lineTo(wd * 0.35, tail);
    p.closePath();
    const inlay = new Path2D();
    inlay.rect(-wd * 0.12, -s2 + wd * 0.3, wd * 0.24, s2 - s1 - wd * 0.6);
    return { p, inlay, wd };
  }

  function drawHand(x, hand, ang, z) {
    const { cx, cy, R } = S;
    x.save();
    x.translate(cx + R * 0.007 * z, cy + R * 0.014 * z);
    x.rotate(ang);
    x.fillStyle = 'rgba(40,25,5,0.35)';
    x.fill(hand.p);
    x.restore();
    x.save();
    x.translate(cx, cy);
    x.rotate(ang);
    x.fillStyle = goldGrad(x, -hand.wd, 0, hand.wd, 0);
    x.fill(hand.p);
    x.strokeStyle = 'rgba(80,50,10,0.6)';
    x.lineWidth = Math.max(0.5, R * 0.003);
    x.stroke(hand.p);
    x.fillStyle = '#0c0c0d';
    x.fill(hand.inlay);
    x.restore();
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { R, cx, cy } = S;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    if (!S.hourH) {
      S.hourH = steppedHand(x, R * 0.56, R * 0.05, R * 0.1);
      S.minH = steppedHand(x, R * 0.84, R * 0.036, R * 0.12);
    }
    drawHand(x, S.hourH, ((t.hour % 12) / 12) * TAU, 1);
    drawHand(x, S.minH, (t.min / 60) * TAU, 1.6);
    // seconds: thin, with a diamond, ticking with a little recoil
    const sec = t.s + ease.tick(clamp(t.milli / 280, 0, 1));
    const sa = (sec / 60) * TAU;
    for (const pass of [0, 1]) {
      x.save();
      x.translate(cx + (pass ? 0 : R * 0.012), cy + (pass ? 0 : R * 0.024));
      x.rotate(sa);
      x.fillStyle = pass ? '#0c0c0d' : 'rgba(40,25,5,0.3)';
      x.fillRect(-R * 0.004, -R * 0.9, R * 0.008, R * 1.08);
      x.beginPath();
      x.moveTo(0, -R * 0.78);
      x.lineTo(-R * 0.022, -R * 0.72);
      x.lineTo(0, -R * 0.66);
      x.lineTo(R * 0.022, -R * 0.72);
      x.closePath();
      x.fill();
      if (pass) {
        x.fillStyle = G1;
        x.beginPath();
        x.moveTo(0, -R * 0.76);
        x.lineTo(-R * 0.012, -R * 0.72);
        x.lineTo(0, -R * 0.68);
        x.lineTo(R * 0.012, -R * 0.72);
        x.closePath();
        x.fill();
      }
      x.restore();
    }
    x.fillStyle = goldGrad(x, cx - R * 0.03, cy - R * 0.03, cx + R * 0.03, cy + R * 0.03);
    x.beginPath();
    x.arc(cx, cy, R * 0.028, 0, TAU);
    x.fill();
    x.drawImage(S.glass.canvas, cx - R, cy - R, R * 2, R * 2);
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
