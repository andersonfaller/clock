// Op art — black and white concentric rings that the eye cannot hold still. The hands
// and the hour marks are not drawn on top: they are cut out of the rings and filled
// with stripes running the other way, so they appear only by the clash of the two.
// A lens travels round the dial with the seconds and swells the rings it passes
// over, as if the surface bulged into a sphere.
import { layer, surface, TAU } from '../lib/canvas.js';

const PAPER = '#f1ede3';
const INK = '#000';

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let last = -1e9;

  function build(w, h, dpr) {
    const m = Math.min(w, h);
    const period = Math.max(7, m / 64);
    const s = {
      w,
      h,
      cx: w / 2,
      cy: h / 2,
      m,
      period,
      Rm: m * 0.46,
      reach: Math.hypot(w, h) / 2 + period * 2,
      sig: m * 0.15,
      k: 0.72,
      fresh: true,
    };
    s.n = Math.ceil(s.reach / period);
    s.nRays = Math.round((TAU * s.Rm * 0.45) / (period * 2));
    s.marks = marksPath(s);
    // the rings at rest, and the marks cut into them: only the lens needs repainting
    const cache = surface(w, h, dpr);
    const c = cache.ctx;
    c.fillStyle = PAPER;
    c.fillRect(0, 0, w, h);
    c.beginPath();
    for (let i = 1; i <= s.n; i++) {
      const r = i * period;
      c.moveTo(s.cx + r, s.cy);
      c.arc(s.cx, s.cy, r, 0, TAU);
    }
    c.fillStyle = INK;
    c.fill('evenodd');
    S = s;
    rays(c, s.marks, s.nRays * 2);
    s.cache = cache;
    return s;
  }

  function marksPath(s) {
    const { cx, cy, Rm } = s;
    const p = new Path2D();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const big = i % 3 === 0;
      const half = (big ? 0.045 : 0.025) * Rm;
      const r0 = Rm * (big ? 0.86 : 0.9);
      const r1 = Rm * 1.02;
      const ux = Math.sin(a);
      const uy = -Math.cos(a);
      p.moveTo(cx + ux * r0 - uy * half, cy + uy * r0 + ux * half);
      p.lineTo(cx + ux * r1 - uy * half, cy + uy * r1 + ux * half);
      p.lineTo(cx + ux * r1 + uy * half, cy + uy * r1 - ux * half);
      p.lineTo(cx + ux * r0 + uy * half, cy + uy * r0 - ux * half);
      p.closePath();
    }
    return p;
  }

  function wedgePath(a, len, half, tail) {
    const { cx, cy } = S;
    // pointing along angle a (0 = up)
    const ux = Math.sin(a);
    const uy = -Math.cos(a);
    const vx = -uy;
    const vy = ux;
    const p = new Path2D();
    p.moveTo(cx + ux * len, cy + uy * len);
    p.lineTo(cx + vx * half - ux * tail, cy + vy * half - uy * tail);
    p.lineTo(cx - vx * half - ux * tail, cy - vy * half - uy * tail);
    p.closePath();
    return p;
  }

  // Fill a region with fine rays from the centre, crossing the rings at right angles.
  function rays(x, path, n) {
    const { cx, cy, reach } = S;
    x.save();
    x.clip(path);
    x.fillStyle = PAPER;
    x.fill(path);
    x.fillStyle = INK;
    x.beginPath();
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU;
      const a1 = ((i + 0.5) / n) * TAU;
      x.moveTo(cx, cy);
      x.lineTo(cx + Math.cos(a0) * reach, cy + Math.sin(a0) * reach);
      x.lineTo(cx + Math.cos(a1) * reach, cy + Math.sin(a1) * reach);
      x.closePath();
    }
    x.fill();
    x.restore();
  }

  // Repaint the rings inside the lens, bulged: every point pushed away from the lens
  // centre, most strongly close to it.
  function lens(x, lx, ly) {
    const { cx, cy, period, n, sig, k } = S;
    const sig2 = sig * sig;
    const RL = sig * 2.7; // beyond this the push is under half a pixel
    const dC = Math.hypot(lx - cx, ly - cy);
    const aL = Math.atan2(ly - cy, lx - cx);
    x.save();
    x.beginPath();
    x.arc(lx, ly, RL, 0, TAU);
    x.clip();
    x.fillStyle = PAPER;
    x.fillRect(lx - RL, ly - RL, RL * 2, RL * 2);
    x.beginPath();
    let iMax = 0;
    const D = RL + period * 2;
    for (let i = Math.max(1, Math.floor((dC - D) / period)); i <= n; i++) {
      const r = i * period;
      if (r > dC + D) break;
      iMax = i;
      // the part of this ring near the lens is bent; the rest stays a true arc
      const cosB = (r * r + dC * dC - D * D) / (2 * r * Math.max(dC, 1e-6));
      const beta = cosB <= -1 ? Math.PI : Math.acos(Math.min(1, cosB));
      const steps = Math.max(12, Math.ceil((2 * beta * r) / 7));
      for (let j = 0; j <= steps; j++) {
        const a = aL - beta + (2 * beta * j) / steps;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        const dx = px - lx;
        const dy = py - ly;
        const f = 1 + k * Math.exp(-(dx * dx + dy * dy) / sig2);
        if (j) x.lineTo(lx + dx * f, ly + dy * f);
        else x.moveTo(lx + dx * f, ly + dy * f);
      }
      if (beta < Math.PI) x.arc(cx, cy, r, aL + beta, aL - beta + TAU);
      x.closePath();
    }
    // rings left out beyond the lens still count for which bands are black
    if ((n - iMax) % 2 === 1) {
      x.moveTo(cx + S.reach * 3, cy);
      x.arc(cx, cy, S.reach * 3, 0, TAU);
    }
    x.fillStyle = INK;
    x.fill('evenodd');
    rays(x, S.marks, S.nRays * 2);
    x.restore();
  }

  function frame(t) {
    if (!S) return;
    // the lens moves slowly: thirty paintings a second are plenty
    const now = performance.now();
    if (now - last < 30 && !S.fresh) return;
    last = now;
    S.fresh = false;
    const x = ctx;
    const { cx, cy, Rm } = S;
    const sec = env.reducedMotion ? t.s : t.sec;
    const la = (sec / 60) * TAU - Math.PI / 2;
    const lr = Rm * 0.62;

    x.drawImage(S.cache.canvas, 0, 0, S.w, S.h);
    lens(x, cx + Math.cos(la) * lr, cy + Math.sin(la) * lr);

    const hp = wedgePath(((t.hour % 12) / 12) * TAU, Rm * 0.58, Rm * 0.1, Rm * 0.09);
    const mp = wedgePath((t.min / 60) * TAU, Rm * 0.92, Rm * 0.07, Rm * 0.11);
    x.lineWidth = Math.max(1.5, S.period * 0.25);
    x.strokeStyle = INK;
    for (const p of [hp, mp]) {
      rays(x, p, S.nRays);
      x.stroke(p);
    }
    x.fillStyle = INK;
    x.beginPath();
    x.arc(cx, cy, Rm * 0.05, 0, TAU);
    x.fill();
    x.fillStyle = PAPER;
    x.beginPath();
    x.arc(cx, cy, Rm * 0.025, 0, TAU);
    x.fill();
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
