// Surreal — a pocket watch gone soft, draped over the edge of a stone block on an
// endless tiled plain at dusk. Long shadows, a doorway standing alone at the horizon,
// a stone that forgot to fall, a ladder into a cloud, and the Moon in its real phase.
// Every few seconds a drop of time gathers at the lowest point and falls.
import { layer, surface, grain, TAU, SERIF, roman } from '../lib/canvas.js';
import { bezelRing } from '../lib/gears.js';
import { makeRng } from '../lib/rng.js';
import { moonPhase } from '../time.js';

const EDGE = 0.4; // fraction of the watch lying on top of the block

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let lastSec = -1;

  function build(w, h, dpr) {
    const portrait = w / h < 0.85;
    const hy = h * (portrait ? 0.46 : 0.5); // horizon
    const W = portrait ? Math.min(w * 0.74, h * 0.4) : Math.min(w * 0.3, h * 0.5); // watch diameter
    const bx0 = portrait ? w * 0.5 - W * 0.62 : w * 0.43 - W * 0.62; // block front face
    const bx1 = bx0 + W * 1.24;
    const Ey = portrait ? h * 0.56 : h * 0.55; // block's top front edge
    const by1 = Math.min(h * 0.97, Ey + W * 1.05);
    const topD = W * 0.2; // visible depth of the top face
    const sideD = W * 0.16;
    const cx = (bx0 + bx1) / 2;
    const s = { w, h, dpr, portrait, hy, W, bx0, bx1, Ey, by1, topD, sideD, cx };

    const back = surface(w, h, dpr);
    const x = back.ctx;
    // sky
    const sky = x.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#16324a');
    sky.addColorStop(0.45, '#3f7a8c');
    sky.addColorStop(0.8, '#bcd3b8');
    sky.addColorStop(1, '#f2dca6');
    x.fillStyle = sky;
    x.fillRect(0, 0, w, hy + 1);
    {
      const rng = makeRng(17);
      for (let i = 0; i < 90; i++) {
        x.fillStyle = `rgba(255,250,235,${rng.range(0.15, 0.6)})`;
        x.beginPath();
        x.arc(rng.next() * w, rng.next() * hy * 0.35, rng.range(0.4, 1.2), 0, TAU);
        x.fill();
      }
      // long, flat clouds lit from below
      for (let i = 0; i < 7; i++) {
        const cy = hy * rng.range(0.25, 0.8);
        const cxc = rng.next() * w;
        const cw = w * rng.range(0.15, 0.4);
        const ch = hy * rng.range(0.015, 0.04);
        for (let k = 0; k < 6; k++) {
          const ox = cxc + rng.range(-cw * 0.4, cw * 0.4);
          const oy = cy + rng.range(-ch, ch);
          const g = x.createRadialGradient(ox, oy, 0, ox, oy, cw * 0.4);
          g.addColorStop(0, `rgba(255,226,200,${rng.range(0.2, 0.4)})`);
          g.addColorStop(1, 'rgba(255,226,200,0)');
          x.save();
          x.translate(ox, oy);
          x.scale(1, ch / (cw * 0.4));
          x.translate(-ox, -oy);
          x.fillStyle = g;
          x.fillRect(ox - cw * 0.4, oy - cw * 0.4, cw * 0.8, cw * 0.8);
          x.restore();
        }
      }
    }
    // distant sea and a headland
    x.fillStyle = '#6f9aa0';
    x.fillRect(0, hy - h * 0.012, w, h * 0.012);
    x.fillStyle = 'rgba(255,240,200,0.5)';
    x.fillRect(0, hy - h * 0.012, w, Math.max(1, h * 0.0015));
    {
      const rng = makeRng(23);
      const x0 = w * (portrait ? 0.55 : 0.68);
      x.beginPath();
      x.moveTo(x0, hy);
      let px = x0;
      let py = hy - h * 0.01;
      x.lineTo(px, py);
      while (px < w + 20) {
        px += w * rng.range(0.01, 0.04);
        py = hy - h * (0.02 + 0.07 * Math.sin(((px - x0) / (w - x0 + 1)) * Math.PI * 0.9) + rng.range(-0.008, 0.008));
        x.lineTo(px, py);
      }
      x.lineTo(w + 20, hy);
      x.closePath();
      const hg = x.createLinearGradient(0, hy - h * 0.1, 0, hy);
      hg.addColorStop(0, '#c08a55');
      hg.addColorStop(1, '#7a5034');
      x.fillStyle = hg;
      x.fill();
      x.fillStyle = 'rgba(40,25,30,0.25)';
      x.fill();
    }
    // the tiled plain, in perspective
    {
      const vx = w * 0.5;
      const ground = x.createLinearGradient(0, hy, 0, h);
      ground.addColorStop(0, '#e2c08a');
      ground.addColorStop(1, '#b8804c');
      x.fillStyle = ground;
      x.fillRect(0, hy, w, h - hy);
      const H0 = (h - hy) * 0.9;
      const rows = [];
      for (let z = 1; z < 60; z++) rows.push(hy + H0 / z);
      rows.reverse();
      const tile = w * 0.11;
      for (let r = 0; r < rows.length - 1; r++) {
        const y0 = rows[r];
        const y1 = rows[r + 1];
        const f0 = (y0 - hy) / H0;
        const f1 = (y1 - hy) / H0;
        for (let c = -40; c < 40; c++) {
          if ((c + r) % 2) continue;
          const xa0 = vx + c * tile * f0;
          const xb0 = vx + (c + 1) * tile * f0;
          const xa1 = vx + c * tile * f1;
          const xb1 = vx + (c + 1) * tile * f1;
          if (Math.max(xb0, xb1) < 0 || Math.min(xa0, xa1) > w) continue;
          x.fillStyle = 'rgba(150,80,40,0.16)';
          x.beginPath();
          x.moveTo(xa0, y0);
          x.lineTo(xb0, y0);
          x.lineTo(xb1, y1);
          x.lineTo(xa1, y1);
          x.closePath();
          x.fill();
        }
      }
      // haze at the horizon
      const hz = x.createLinearGradient(0, hy, 0, hy + (h - hy) * 0.35);
      hz.addColorStop(0, 'rgba(242,220,166,0.9)');
      hz.addColorStop(1, 'rgba(242,220,166,0)');
      x.fillStyle = hz;
      x.fillRect(0, hy, w, (h - hy) * 0.35);
    }
    // long shadows (sun low on the left)
    const shadow = (pts) => {
      x.fillStyle = 'rgba(70,40,30,0.35)';
      x.beginPath();
      pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
      x.closePath();
      x.fill();
    };
    const slen = w * 0.9;
    // the doorway at the horizon
    {
      const dx = portrait ? w * 0.18 : w * 0.8;
      const dy = hy + (h - hy) * 0.1;
      const dw = W * 0.18;
      const dh = W * 0.36;
      shadow([
        [dx - dw / 2, dy],
        [dx + dw / 2, dy],
        [dx + dw / 2 + slen * 0.35, dy + dh * 0.05],
        [dx - dw / 2 + slen * 0.35, dy + dh * 0.02],
      ]);
      const p = new Path2D();
      p.rect(dx - dw / 2, dy - dh, dw, dh);
      const hole = new Path2D();
      hole.moveTo(dx - dw * 0.28, dy);
      hole.lineTo(dx - dw * 0.28, dy - dh * 0.62);
      hole.arc(dx, dy - dh * 0.62, dw * 0.28, Math.PI, TAU);
      hole.lineTo(dx + dw * 0.28, dy);
      hole.closePath();
      x.save();
      x.fillStyle = '#d9b48a';
      x.fill(p);
      x.fillStyle = 'rgba(60,35,25,0.35)';
      x.fillRect(dx, dy - dh, dw / 2, dh);
      // through the doorway: more sky
      x.clip(hole);
      x.fillStyle = sky;
      x.fillRect(dx - dw, dy - dh, dw * 2, dh);
      x.restore();
    }
    // a ladder into a cloud
    {
      const lx = portrait ? w * 0.8 : w * 0.14;
      const ly = hy + (h - hy) * 0.16;
      const top = hy * 0.18;
      x.strokeStyle = 'rgba(70,45,30,0.85)';
      x.lineWidth = Math.max(1, W * 0.006);
      x.beginPath();
      x.moveTo(lx - W * 0.03, ly);
      x.lineTo(lx - W * 0.012, top);
      x.moveTo(lx + W * 0.03, ly);
      x.lineTo(lx + W * 0.012, top);
      for (let k = 0; k < 40; k++) {
        const f = k / 40;
        const yy = ly + (top - ly) * f;
        const half = W * (0.03 - 0.018 * f);
        x.moveTo(lx - half, yy);
        x.lineTo(lx + half, yy);
      }
      x.stroke();
      shadow([
        [lx - W * 0.03, ly],
        [lx + W * 0.03, ly],
        [lx + slen * 0.5, ly + h * 0.05],
        [lx + slen * 0.5 - W * 0.02, ly + h * 0.052],
      ]);
      x.save();
      x.translate(lx, top);
      x.scale(1.6, 0.6);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, W * 0.35);
      g.addColorStop(0, 'rgba(255,240,225,0.95)');
      g.addColorStop(0.5, 'rgba(255,230,210,0.6)');
      g.addColorStop(1, 'rgba(255,230,210,0)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, W * 0.35, 0, TAU);
      x.fill();
      x.restore();
    }
    // the block: shadow, side, front, top
    {
      const { bx0: a, bx1: b } = s;
      shadow([
        [b, by1],
        [b + sideD, by1 - topD * 0.6],
        [b + sideD + slen, by1 - topD * 0.6 + h * 0.03],
        [b + slen, by1 + h * 0.04],
        [a + slen * 0.8, by1 + h * 0.045],
        [a, by1],
      ]);
      const side = new Path2D();
      side.moveTo(b, Ey);
      side.lineTo(b + sideD, Ey - topD);
      side.lineTo(b + sideD, by1 - topD * 0.6);
      side.lineTo(b, by1);
      side.closePath();
      x.fillStyle = '#7d5a44';
      x.fill(side);
      const fg = x.createLinearGradient(a, 0, b, 0);
      fg.addColorStop(0, '#e9cfa6');
      fg.addColorStop(1, '#c9a47c');
      x.fillStyle = fg;
      x.fillRect(a, Ey, b - a, by1 - Ey);
      const top = new Path2D();
      top.moveTo(a, Ey);
      top.lineTo(a + sideD, Ey - topD);
      top.lineTo(b + sideD, Ey - topD);
      top.lineTo(b, Ey);
      top.closePath();
      x.fillStyle = '#f3e0bf';
      x.fill(top);
      // stone texture
      x.save();
      x.beginPath();
      x.rect(a, Ey, b - a, by1 - Ey);
      x.clip();
      grain(x, a, Ey, b - a, by1 - Ey, 0.25, 'multiply', 9);
      const rng = makeRng(5);
      x.strokeStyle = 'rgba(90,60,40,0.18)';
      x.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        let px = a + rng.next() * (b - a);
        let py = Ey + rng.next() * (by1 - Ey);
        x.beginPath();
        x.moveTo(px, py);
        for (let k = 0; k < 5; k++) {
          px += rng.range(-W * 0.04, W * 0.04);
          py += rng.range(0, W * 0.05);
          x.lineTo(px, py);
        }
        x.stroke();
      }
      x.restore();
      x.strokeStyle = 'rgba(255,248,230,0.6)';
      x.lineWidth = Math.max(1, W * 0.004);
      x.beginPath();
      x.moveTo(a, Ey);
      x.lineTo(b, Ey);
      x.stroke();
    }
    grain(x, 0, 0, w, h, 0.08, 'overlay', 41);
    const v = x.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.65);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(30,15,20,0.45)');
    x.fillStyle = v;
    x.fillRect(0, 0, w, h);
    s.back = back;
    // the stone that forgot to fall
    s.stone = { x: portrait ? w * 0.72 : w * 0.7, y: hy * 0.72, r: W * 0.09, gy: hy + (h - hy) * 0.32 };

    // watch texture and its warped renderings
    const N = Math.round(Math.min(1024, W * dpr));
    s.N = N;
    s.tex = surface(N, N, 1);
    s.sil = surface(N, N, 1);
    s.layer = surface(w, h, dpr);
    s.shadowLayer = surface(w, h, dpr);
    s.dialBase = dialBase(N);
    return s;
  }

  function dialBase(N) {
    const sp = surface(N, N, 1);
    const x = sp.ctx;
    const r = N / 2;
    x.translate(r, r);
    const R = r * 0.86;
    // bow and crown at twelve
    x.strokeStyle = '#a8792c';
    x.lineWidth = r * 0.05;
    x.beginPath();
    x.ellipse(0, -R * 1.12, R * 0.14, R * 0.1, 0, 0, TAU);
    x.stroke();
    x.fillStyle = '#c99a3c';
    x.fillRect(-R * 0.06, -R * 1.08, R * 0.12, R * 0.1);
    bezelRing(x, 0, 0, R, R * 1.08, 'gold', -0.8);
    const dg = x.createRadialGradient(-R * 0.3, -R * 0.3, 0, 0, 0, R);
    dg.addColorStop(0, '#fffaf0');
    dg.addColorStop(1, '#efe4cf');
    x.fillStyle = dg;
    x.beginPath();
    x.arc(0, 0, R, 0, TAU);
    x.fill();
    x.strokeStyle = '#2a2420';
    x.fillStyle = '#2a2420';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      x.lineWidth = i % 5 ? r * 0.006 : r * 0.014;
      x.beginPath();
      x.moveTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
      x.lineTo(Math.cos(a) * R * (i % 5 ? 0.96 : 0.98), Math.sin(a) * R * (i % 5 ? 0.96 : 0.98));
      x.stroke();
    }
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `500 ${R * 0.17}px ${SERIF}`;
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * TAU - Math.PI / 2;
      x.save();
      x.translate(Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76);
      x.rotate(a + Math.PI / 2);
      x.fillText(roman(n), 0, 0);
      x.restore();
    }
    // small seconds at six
    x.lineWidth = r * 0.006;
    x.beginPath();
    x.arc(0, R * 0.42, R * 0.2, 0, TAU);
    x.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      x.beginPath();
      x.moveTo(Math.cos(a) * R * 0.17, R * 0.42 + Math.sin(a) * R * 0.17);
      x.lineTo(Math.cos(a) * R * 0.2, R * 0.42 + Math.sin(a) * R * 0.2);
      x.stroke();
    }
    x.font = `italic 500 ${R * 0.07}px ${SERIF}`;
    x.fillText('Memória', 0, -R * 0.36);
    return sp;
  }

  function paintTexture(t) {
    const { tex, sil, N, dialBase: base } = S;
    const x = tex.ctx;
    x.clearRect(0, 0, N, N);
    x.drawImage(base.canvas, 0, 0);
    const r = N / 2;
    const R = r * 0.86;
    x.save();
    x.translate(r, r);
    const hand = (ang, len, wd) => {
      x.save();
      x.rotate(ang);
      x.beginPath();
      x.moveTo(-wd * 0.5, R * 0.12);
      x.lineTo(-wd * 0.35, -len * 0.7);
      x.quadraticCurveTo(-wd * 1.6, -len * 0.78, 0, -len);
      x.quadraticCurveTo(wd * 1.6, -len * 0.78, wd * 0.35, -len * 0.7);
      x.lineTo(wd * 0.5, R * 0.12);
      x.closePath();
      x.fill();
      x.restore();
    };
    x.fillStyle = '#1c1814';
    hand(((t.hour % 12) / 12) * TAU, R * 0.52, R * 0.045);
    hand((t.min / 60) * TAU, R * 0.8, R * 0.032);
    x.beginPath();
    x.arc(0, 0, R * 0.04, 0, TAU);
    x.fill();
    x.save();
    x.translate(0, R * 0.42);
    x.rotate((t.s / 60) * TAU);
    x.fillRect(-R * 0.006, -R * 0.18, R * 0.012, R * 0.22);
    x.restore();
    x.restore();
    const sx = sil.ctx;
    sx.clearRect(0, 0, N, N);
    sx.drawImage(tex.canvas, 0, 0);
    sx.globalCompositeOperation = 'source-in';
    sx.fillStyle = 'rgb(50,25,15)'; // opaque, so overlapping triangles don't darken the seams
    sx.fillRect(0, 0, N, N);
    sx.globalCompositeOperation = 'source-over';
  }

  // where texture point (u, v) lands on screen: flat on the block, then soft and sagging
  function warp(u, v, sway) {
    const { cx, Ey, W } = S;
    if (v <= EDGE) {
      const depth = (EDGE - v) / EDGE;
      const ripple = Math.sin(u * 9 + 1.1) * 0.012 * depth;
      return [cx + (u - 0.5) * W * (1 - 0.1 * depth) + depth * S.sideD * 0.5, Ey - depth * S.topD * 0.95 + W * ripple];
    }
    const d = (v - EDGE) / (1 - EDGE);
    const b = Math.sin(Math.PI * u) ** 1.4;
    const uneven = 0.22 * Math.sin(5.3 * u + 0.7) + 0.12 * Math.sin(11.1 * u + 2.1 + sway * 0.3);
    const len = W * (1 - EDGE) * 1.1;
    const fold = W * 0.035 * Math.sin(Math.PI * Math.min(1, d * 2.5)) * (1 - d);
    const yy = Ey + len * (d + (0.5 + uneven + sway * 0.04) * b * d * d) - fold;
    const lean = W * 0.06 * d * d * (1 + 0.5 * Math.sin(3 * u));
    const ripple = W * 0.014 * Math.sin(d * 9 + u * 4 + sway * 0.5) * d;
    const xx = cx + (u - 0.5) * W * (1 - 0.32 * d ** 1.3) + lean + ripple;
    return [xx, yy];
  }

  // affine-map one texture triangle onto the screen
  function tri(x, img, s0, s1, s2, d0, d1, d2) {
    const [x0, y0] = s0;
    const [x1, y1] = s1;
    const [x2, y2] = s2;
    const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1);
    if (!den) return;
    const [u0, v0] = d0;
    const [u1, v1] = d1;
    const [u2, v2] = d2;
    const a = (u0 * (y1 - y2) + u1 * (y2 - y0) + u2 * (y0 - y1)) / den;
    const c = (u0 * (x2 - x1) + u1 * (x0 - x2) + u2 * (x1 - x0)) / den;
    const e = (u0 * (x1 * y2 - x2 * y1) + u1 * (x2 * y0 - x0 * y2) + u2 * (x0 * y1 - x1 * y0)) / den;
    const b = (v0 * (y1 - y2) + v1 * (y2 - y0) + v2 * (y0 - y1)) / den;
    const d = (v0 * (x2 - x1) + v1 * (x0 - x2) + v2 * (x1 - x0)) / den;
    const f = (v0 * (x1 * y2 - x2 * y1) + v1 * (x2 * y0 - x0 * y2) + v2 * (x0 * y1 - x1 * y0)) / den;
    // grow the clip a little so neighbouring triangles overlap without seams
    const mx = (u0 + u1 + u2) / 3;
    const my = (v0 + v1 + v2) / 3;
    const grow = (px, py) => {
      const dx = px - mx;
      const dy = py - my;
      const l = Math.hypot(dx, dy) || 1;
      return [px + (dx / l) * 0.7, py + (dy / l) * 0.7];
    };
    const p0 = grow(u0, v0);
    const p1 = grow(u1, v1);
    const p2 = grow(u2, v2);
    x.save();
    x.beginPath();
    x.moveTo(p0[0], p0[1]);
    x.lineTo(p1[0], p1[1]);
    x.lineTo(p2[0], p2[1]);
    x.closePath();
    x.clip();
    x.transform(a, b, c, d, e, f);
    const sx = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - 1);
    const sy = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - 1);
    const sw = Math.min(img.width - sx, Math.ceil(Math.max(x0, x1, x2)) - sx + 2);
    const sh = Math.min(img.height - sy, Math.ceil(Math.max(y0, y1, y2)) - sy + 2);
    if (sw > 0 && sh > 0) x.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh);
    x.restore();
  }

  function renderWarp(t) {
    const { layer: lay, shadowLayer, tex, sil, N, w, h, Ey, W } = S;
    const sway = Math.sin(t.abs * 0.21);
    const C = 22;
    const vs = [0, EDGE * 0.5, EDGE];
    for (let j = 1; j <= 16; j++) vs.push(EDGE + ((1 - EDGE) * j) / 16);
    // screen positions of the mesh, computed once for both passes
    const P = vs.map((v) => Array.from({ length: C + 1 }, (_, i) => warp(i / C, v, sway)));
    for (const [target, src, ox, oy] of [
      [shadowLayer, sil, W * 0.05, W * 0.03],
      [lay, tex, 0, 0],
    ]) {
      const x = target.ctx;
      x.clearRect(0, 0, w, h);
      x.save();
      x.translate(ox, oy);
      for (let k = 0; k < vs.length - 1; k++) {
        for (let i = 0; i < C; i++) {
          const um = (i + 0.5) / C;
          const vm = (vs[k] + vs[k + 1]) / 2;
          if (Math.hypot(um - 0.5, vm - 0.5) > 0.56) continue;
          const s00 = [(i / C) * N, vs[k] * N];
          const s10 = [((i + 1) / C) * N, vs[k] * N];
          const s01 = [(i / C) * N, vs[k + 1] * N];
          const s11 = [((i + 1) / C) * N, vs[k + 1] * N];
          tri(x, src.canvas, s00, s10, s11, P[k][i], P[k][i + 1], P[k + 1][i + 1]);
          tri(x, src.canvas, s00, s11, s01, P[k][i], P[k + 1][i + 1], P[k + 1][i]);
        }
      }
      x.restore();
    }
    // light: the fold catches it, the hanging part falls into shade
    const x = lay.ctx;
    x.save();
    x.globalCompositeOperation = 'source-atop';
    const g = x.createLinearGradient(0, Ey - W * 0.2, 0, Ey + W * 0.9);
    g.addColorStop(0, 'rgba(255,240,210,0.0)');
    g.addColorStop(0.17, 'rgba(255,245,225,0.0)');
    g.addColorStop(0.2, 'rgba(255,250,235,0.35)');
    g.addColorStop(0.26, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(60,30,15,0.35)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.restore();
    // lowest point, for the drip
    let low = [S.cx, Ey];
    for (let i = 0; i <= 40; i++) {
      const u = 0.25 + (i / 40) * 0.5;
      const vEnd = 0.5 + Math.sqrt(Math.max(0, 0.25 - (u - 0.5) ** 2)) * 0.97;
      const p = warp(u, vEnd, sway);
      if (p[1] > low[1]) low = p;
    }
    S.low = low;
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { w, h } = S;
    if (t.s !== lastSec || !S.low) {
      lastSec = t.s;
      paintTexture(t);
      renderWarp(t);
    }
    x.drawImage(S.back.canvas, 0, 0, w, h);
    // the floating stone and its shadow
    {
      const st = S.stone;
      const bob = Math.sin(t.abs * 0.6) * st.r * 0.15;
      x.fillStyle = 'rgba(70,40,30,0.3)';
      x.beginPath();
      x.ellipse(st.x + st.r * 2.5, st.gy, st.r * (1.4 - bob / st.r * 0.3), st.r * 0.25, 0, 0, TAU);
      x.fill();
      const g = x.createRadialGradient(st.x - st.r * 0.4, st.y + bob - st.r * 0.4, 0, st.x, st.y + bob, st.r * 1.2);
      g.addColorStop(0, '#f1e4cc');
      g.addColorStop(0.6, '#b49778');
      g.addColorStop(1, '#5a4334');
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(st.x, st.y + bob, st.r * 1.15, st.r, -0.2, 0, TAU);
      x.fill();
    }
    // the Moon, in its phase
    {
      const mx = S.portrait ? w * 0.22 : w * 0.86;
      const my = S.hy * 0.22;
      const mr = Math.min(w, h) * 0.035;
      const ph = moonPhase(t.ms);
      const k = Math.cos(ph * TAU);
      x.save();
      x.translate(mx, my);
      x.fillStyle = 'rgba(255,250,235,0.08)';
      x.beginPath();
      x.arc(0, 0, mr, 0, TAU);
      x.fill();
      x.scale(ph < 0.5 ? 1 : -1, 1);
      x.fillStyle = '#fff6dc';
      x.shadowColor = 'rgba(255,240,200,0.6)';
      x.shadowBlur = mr * 0.8;
      x.beginPath();
      x.arc(0, 0, mr, -Math.PI / 2, Math.PI / 2);
      x.ellipse(0, 0, Math.abs(k) * mr, mr, 0, Math.PI / 2, -Math.PI / 2, k > 0);
      x.fill();
      x.restore();
    }
    x.globalAlpha = 0.42;
    x.drawImage(S.shadowLayer.canvas, 0, 0, w, h);
    x.globalAlpha = 1;
    x.drawImage(S.layer.canvas, 0, 0, w, h);
    // a drop of time: gathers for four seconds, then falls
    if (S.low) {
      const cyc = (t.abs % 6) / 6;
      const [lx, ly] = S.low;
      const dr = S.W * 0.018;
      if (cyc < 0.7) {
        const g = cyc / 0.7;
        x.fillStyle = 'rgba(240,228,205,0.9)';
        x.beginPath();
        x.ellipse(lx, ly + dr * g, dr * 0.7 * g, dr * (0.8 + g * 0.6) * g, 0, 0, TAU);
        x.fill();
      } else {
        const f = (cyc - 0.7) / 0.3;
        const fy = ly + dr + f * f * (S.by1 - ly);
        if (fy < S.by1) {
          x.fillStyle = 'rgba(240,228,205,0.9)';
          x.beginPath();
          x.ellipse(lx, fy, dr * 0.6, dr * 1.1, 0, 0, TAU);
          x.fill();
        }
      }
    }
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
      lastSec = -1;
    },
    frame,
    destroy() {
      S = null;
    },
  };
}

export default { create };
