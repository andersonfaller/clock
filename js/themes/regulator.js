// Regulator — a wall regulator in a walnut case. Regulator dial (minutes from the
// centre, hours and seconds on their own circles), and through an opening in the dial
// the Graham dead-beat escapement: a 30-tooth escape wheel that steps half a tooth for
// every swing of the seconds pendulum, which passes the centre on each whole second.
// The weight sinks over the week, as if the clock were wound on Sunday.
import { layer, surface, grain, roundRect, TAU, clamp, ease, SERIF, roman } from '../lib/canvas.js';
import { wheelSprite, bezelRing, jewel, screw, sheen, METALS, circularGrain } from '../lib/gears.js';
import { makeRng } from '../lib/rng.js';

const AMP = 0.042; // pendulum amplitude, radians (≈ 2.4°)
const ALPHA = (51 * Math.PI) / 180; // half the angle the pallets span on the escape wheel

function wood(x, X, Y, W, H, seed, o = {}) {
  const base = o.base || '#5a371f';
  const rng = makeRng(seed);
  x.save();
  x.beginPath();
  x.rect(X, Y, W, H);
  x.clip();
  x.fillStyle = base;
  x.fillRect(X, Y, W, H);
  // broad figure: soft wavy bands of darker and lighter wood
  for (let i = 0; i < 16; i++) {
    const bx = X + rng.range(-0.1, 1.05) * W;
    const bw = rng.range(0.02, 0.14) * W;
    const dark = rng.next() < 0.55;
    x.fillStyle = dark ? `rgba(22,10,3,${rng.range(0.08, 0.22)})` : `rgba(170,105,55,${rng.range(0.05, 0.14)})`;
    const amp = rng.range(0.004, 0.025) * W;
    const fr = (rng.range(1, 4) / Math.max(H, 1)) * TAU;
    const ph = rng.range(0, TAU);
    x.beginPath();
    x.moveTo(bx + Math.sin(ph) * amp, Y);
    for (let k = 0; k <= 40; k++) {
      const yy = (H * k) / 40;
      x.lineTo(bx + Math.sin(ph + yy * fr) * amp, Y + yy);
    }
    for (let k = 40; k >= 0; k--) {
      const yy = (H * k) / 40;
      x.lineTo(bx + bw + Math.sin(ph + 0.7 + yy * fr) * amp * 1.4, Y + yy);
    }
    x.closePath();
    x.fill();
  }
  // fine grain
  const n = Math.min(260, Math.max(12, Math.floor(W / 2.2)));
  for (let i = 0; i < n; i++) {
    const lx = X + (i + rng.next()) * (W / n);
    const amp = rng.range(0.3, 2.5);
    const fr = (rng.range(0.5, 3) / Math.max(H, 1)) * TAU;
    const ph = rng.range(0, TAU);
    x.strokeStyle = `rgba(25,12,4,${rng.range(0.05, 0.2)})`;
    x.lineWidth = rng.range(0.4, 1.2);
    x.beginPath();
    for (let k = 0; k <= 24; k++) {
      const yy = (H * k) / 24;
      const px = lx + Math.sin(ph + yy * fr) * amp * (1 + Math.sin(ph * 3 + yy * fr * 0.3));
      if (k) x.lineTo(px, Y + yy);
      else x.moveTo(px, Y + yy);
    }
    x.stroke();
  }
  // pores
  const pores = Math.min(2500, (W * H) / 300);
  x.fillStyle = 'rgba(15,7,2,0.28)';
  for (let i = 0; i < pores; i++) x.fillRect(X + rng.next() * W, Y + rng.next() * H, 0.7, rng.range(1.5, 5));
  // French polish
  const gl = x.createLinearGradient(X, Y, X + W, Y + H * 0.3);
  gl.addColorStop(0, 'rgba(255,220,180,0.1)');
  gl.addColorStop(0.5, 'rgba(255,220,180,0)');
  gl.addColorStop(1, 'rgba(0,0,0,0.12)');
  x.fillStyle = gl;
  x.fillRect(X, Y, W, H);
  x.restore();
}

// horizontal molding: wood across, shaded with a profile of light and shadow bands
function molding(x, X, Y, W, H, seed, profile) {
  x.save();
  x.translate(X, Y + H);
  x.rotate(-Math.PI / 2);
  wood(x, 0, 0, H, W, seed);
  x.restore();
  const g = x.createLinearGradient(0, Y, 0, Y + H);
  for (const [p, c] of profile) g.addColorStop(p, c);
  x.fillStyle = g;
  x.fillRect(X, Y, W, H);
}

const CORNICE = [
  [0, 'rgba(255,225,190,0.35)'],
  [0.12, 'rgba(0,0,0,0.15)'],
  [0.22, 'rgba(255,225,190,0.25)'],
  [0.4, 'rgba(0,0,0,0.05)'],
  [0.55, 'rgba(0,0,0,0.45)'],
  [0.62, 'rgba(255,225,190,0.2)'],
  [0.85, 'rgba(0,0,0,0.25)'],
  [1, 'rgba(0,0,0,0.6)'],
];
const BASE = [
  [0, 'rgba(0,0,0,0.5)'],
  [0.15, 'rgba(255,225,190,0.2)'],
  [0.35, 'rgba(0,0,0,0.1)'],
  [0.45, 'rgba(255,225,190,0.3)'],
  [0.6, 'rgba(0,0,0,0.3)'],
  [0.8, 'rgba(255,225,190,0.15)'],
  [1, 'rgba(0,0,0,0.55)'],
];

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const R = Math.min(h * 0.2, w * 0.38);
    const cx = w / 2;
    const cy = R * 1.32;
    const ec = { x: cx, y: cy - R * 0.43 }; // escape wheel arbor (seconds)
    const hc = { x: cx, y: cy + R * 0.43 }; // hour circle
    const er = R * 0.2;
    const pivot = { x: cx, y: ec.y - er / Math.cos(ALPHA) }; // anchor arbor and pendulum suspension
    const hoodTop = cy - R * 1.18;
    const hoodBot = cy + R * 1.18;
    const doorTop = hoodBot + R * 0.16;
    const by = Math.max(doorTop + R * 1.6, Math.min(h * 0.8, h - R * 0.75)); // bob centre
    const bobR = R * 0.34;
    const Lp = by - pivot.y;
    const doorBot = by + bobR + R * 0.55;
    const glass = { x: cx - R * 0.82, y: doorTop + R * 0.1, w: R * 1.64, h: doorBot - doorTop - R * 0.2 };
    const s = { w, h, dpr, R, cx, cy, ec, hc, er, pivot, by, bobR, Lp, glass, doorTop, doorBot };

    // ------------------------------------------------------------ wall + case
    const back = surface(w, h, dpr);
    const x = back.ctx;
    const wall = x.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#26302a');
    wall.addColorStop(1, '#151b17');
    x.fillStyle = wall;
    x.fillRect(0, 0, w, h);
    const stripe = R * 0.16;
    for (let sx = cx - stripe * 0.5 - Math.ceil(w / stripe) * stripe; sx < w; sx += stripe * 2) {
      x.fillStyle = 'rgba(255,240,200,0.035)';
      x.fillRect(sx, 0, stripe, h);
      x.fillStyle = 'rgba(210,180,110,0.05)';
      x.fillRect(sx + stripe * 0.08, 0, Math.max(1, stripe * 0.03), h);
      x.fillRect(sx + stripe * 0.89, 0, Math.max(1, stripe * 0.03), h);
    }
    grain(x, 0, 0, w, h, 0.08, 'overlay', 23);
    const lamp = x.createRadialGradient(cx, cy, R * 0.5, cx, cy + R, Math.hypot(w, h) * 0.7);
    lamp.addColorStop(0, 'rgba(255,220,160,0.12)');
    lamp.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = lamp;
    x.fillRect(0, 0, w, h);

    // the case's shadow on the wall
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = R * 0.25 * dpr;
    x.shadowOffsetX = R * 0.08 * dpr;
    x.shadowOffsetY = R * 0.06 * dpr;
    x.fillStyle = '#1a0f07';
    x.fillRect(cx - R * 1.38, hoodTop - R * 0.14, R * 2.76, hoodBot - hoodTop + R * 0.4);
    x.fillRect(cx - R * 1.12, hoodBot, R * 2.24, doorBot - hoodBot + R * 0.5);
    x.restore();

    // trunk
    wood(x, cx - R * 1.12, hoodBot, R * 2.24, doorBot - hoodBot + R * 0.2, 11);
    // fluted pilasters
    for (const side of [-1, 1]) {
      const px0 = cx + side * R * 1.03;
      for (let k = -1; k <= 1; k++) {
        const fx = px0 + k * R * 0.035;
        x.fillStyle = 'rgba(0,0,0,0.35)';
        x.fillRect(fx - R * 0.008, doorTop, R * 0.012, doorBot - doorTop);
        x.fillStyle = 'rgba(255,220,180,0.12)';
        x.fillRect(fx + R * 0.005, doorTop, R * 0.006, doorBot - doorTop);
      }
      x.fillStyle = 'rgba(0,0,0,0.3)';
      x.fillRect(cx + side * R * 0.94 - (side > 0 ? 0 : R * 0.012), hoodBot, R * 0.012, doorBot - hoodBot);
    }
    // door frame
    {
      const fx = cx - R * 0.93;
      const fw = R * 1.86;
      x.save();
      x.shadowColor = 'rgba(0,0,0,0.6)';
      x.shadowBlur = R * 0.05 * dpr;
      x.shadowOffsetY = R * 0.015 * dpr;
      x.fillStyle = '#3a2312';
      x.fillRect(fx, doorTop, fw, doorBot - doorTop);
      x.restore();
      wood(x, fx, doorTop, fw, doorBot - doorTop, 12, { base: '#5f3b21' });
      // inner bead around the glass
      x.strokeStyle = 'rgba(255,225,190,0.25)';
      x.lineWidth = R * 0.012;
      x.strokeRect(glass.x - R * 0.025, glass.y - R * 0.025, glass.w + R * 0.05, glass.h + R * 0.05);
      x.strokeStyle = 'rgba(0,0,0,0.5)';
      x.lineWidth = R * 0.01;
      x.strokeRect(glass.x - R * 0.008, glass.y - R * 0.008, glass.w + R * 0.016, glass.h + R * 0.016);
      // keyhole escutcheon
      const kx = cx + R * 0.875;
      const ky = (doorTop + doorBot) / 2;
      const kg = x.createLinearGradient(kx, ky - R * 0.06, kx, ky + R * 0.06);
      kg.addColorStop(0, '#fbe7a6');
      kg.addColorStop(1, '#8a6420');
      x.fillStyle = kg;
      x.beginPath();
      x.ellipse(kx, ky, R * 0.022, R * 0.05, 0, 0, TAU);
      x.fill();
      x.fillStyle = '#1a1006';
      x.beginPath();
      x.arc(kx, ky - R * 0.01, R * 0.007, 0, TAU);
      x.fillRect(kx - R * 0.003, ky - R * 0.01, R * 0.006, R * 0.03);
      x.fill();
    }
    // inside the trunk: the back board, shaded under the hood
    wood(x, glass.x, glass.y, glass.w, glass.h, 13, { base: '#3b2414' });
    {
      const sh = x.createLinearGradient(0, glass.y, 0, glass.y + R * 0.8);
      sh.addColorStop(0, 'rgba(0,0,0,0.6)');
      sh.addColorStop(1, 'rgba(0,0,0,0.1)');
      x.fillStyle = sh;
      x.fillRect(glass.x, glass.y, glass.w, glass.h);
      const side = x.createLinearGradient(glass.x, 0, glass.x + glass.w, 0);
      side.addColorStop(0, 'rgba(0,0,0,0.45)');
      side.addColorStop(0.12, 'rgba(0,0,0,0)');
      side.addColorStop(0.88, 'rgba(0,0,0,0)');
      side.addColorStop(1, 'rgba(0,0,0,0.45)');
      x.fillStyle = side;
      x.fillRect(glass.x, glass.y, glass.w, glass.h);
    }
    // beat scale
    {
      const rb = Lp + bobR + R * 0.25;
      const a0 = Math.PI / 2 - 0.11;
      const a1 = Math.PI / 2 + 0.11;
      x.save();
      x.beginPath();
      x.rect(glass.x, glass.y, glass.w, glass.h);
      x.clip();
      const bg = x.createLinearGradient(0, pivot.y + rb - R * 0.04, 0, pivot.y + rb + R * 0.08);
      bg.addColorStop(0, '#f4dc98');
      bg.addColorStop(0.5, '#c9a04a');
      bg.addColorStop(1, '#7a5a1c');
      x.fillStyle = bg;
      x.beginPath();
      x.arc(pivot.x, pivot.y, rb + R * 0.075, a0, a1);
      x.arc(pivot.x, pivot.y, rb - R * 0.02, a1, a0, true);
      x.closePath();
      x.shadowColor = 'rgba(0,0,0,0.5)';
      x.shadowBlur = R * 0.03 * dpr;
      x.shadowOffsetY = R * 0.01 * dpr;
      x.fill();
      x.shadowColor = 'transparent';
      x.strokeStyle = '#2a1d08';
      x.fillStyle = '#2a1d08';
      x.font = `600 ${R * 0.03}px ${SERIF}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (let d = -5; d <= 5; d++) {
        const a = Math.PI / 2 + (d * Math.PI) / 180;
        const r1 = rb + (d % 5 === 0 ? R * 0.04 : R * 0.025);
        x.lineWidth = Math.max(0.6, R * 0.004);
        x.beginPath();
        x.moveTo(pivot.x + Math.cos(a) * rb, pivot.y + Math.sin(a) * rb);
        x.lineTo(pivot.x + Math.cos(a) * r1, pivot.y + Math.sin(a) * r1);
        x.stroke();
        if (d % 5 === 0 || Math.abs(d) === 3) {
          x.fillText(String(Math.abs(d)), pivot.x + Math.cos(a) * (rb + R * 0.058), pivot.y + Math.sin(a) * (rb + R * 0.058));
        }
      }
      for (const sx of [-1, 1]) screw(x, pivot.x + Math.cos(Math.PI / 2 + sx * 0.095) * (rb + R * 0.03), pivot.y + Math.sin(Math.PI / 2 + sx * 0.095) * (rb + R * 0.03), R * 0.012, sx, 'steel');
      x.restore();
    }
    // base under the door
    molding(x, cx - R * 1.18, doorBot, R * 2.36, R * 0.16, 14, BASE);
    {
      // a turned finial below
      const fy = doorBot + R * 0.16;
      wood(x, cx - R * 1.0, fy, R * 2.0, R * 0.12, 15);
      const sh = x.createLinearGradient(0, fy, 0, fy + R * 0.12);
      sh.addColorStop(0, 'rgba(0,0,0,0.5)');
      sh.addColorStop(1, 'rgba(0,0,0,0.1)');
      x.fillStyle = sh;
      x.fillRect(cx - R * 1.0, fy, R * 2.0, R * 0.12);
      const p = new Path2D();
      p.moveTo(cx - R * 0.32, fy + R * 0.12);
      p.bezierCurveTo(cx - R * 0.3, fy + R * 0.3, cx - R * 0.08, fy + R * 0.32, cx - R * 0.04, fy + R * 0.48);
      p.lineTo(cx, fy + R * 0.56);
      p.lineTo(cx + R * 0.04, fy + R * 0.48);
      p.bezierCurveTo(cx + R * 0.08, fy + R * 0.32, cx + R * 0.3, fy + R * 0.3, cx + R * 0.32, fy + R * 0.12);
      p.closePath();
      x.save();
      x.clip(p);
      wood(x, cx - R * 0.35, fy, R * 0.7, R * 0.6, 16);
      const tg = x.createLinearGradient(cx - R * 0.32, 0, cx + R * 0.32, 0);
      tg.addColorStop(0, 'rgba(0,0,0,0.55)');
      tg.addColorStop(0.35, 'rgba(255,220,180,0.2)');
      tg.addColorStop(1, 'rgba(0,0,0,0.6)');
      x.fillStyle = tg;
      x.fillRect(cx - R * 0.35, fy, R * 0.7, R * 0.6);
      x.restore();
    }

    // hood
    wood(x, cx - R * 1.3, hoodTop, R * 2.6, hoodBot - hoodTop, 17);
    molding(x, cx - R * 1.4, hoodTop - R * 0.16, R * 2.8, R * 0.16, 18, CORNICE);
    molding(x, cx - R * 1.36, hoodBot, R * 2.72, R * 0.14, 19, BASE);
    // the front panel, slightly sunk
    x.strokeStyle = 'rgba(0,0,0,0.45)';
    x.lineWidth = R * 0.012;
    x.strokeRect(cx - R * 1.12, cy - R * 1.12, R * 2.24, R * 2.24);
    x.strokeStyle = 'rgba(255,225,190,0.18)';
    x.lineWidth = R * 0.008;
    x.strokeRect(cx - R * 1.105, cy - R * 1.105, R * 2.21, R * 2.21);
    // turned columns at the hood's corners
    for (const side of [-1, 1]) {
      const colX = cx + side * R * 1.215;
      const cw = R * 0.1;
      const cg = x.createLinearGradient(colX - cw / 2, 0, colX + cw / 2, 0);
      cg.addColorStop(0, '#1e1008');
      cg.addColorStop(0.3, '#8c5a34');
      cg.addColorStop(0.45, '#c08a5c');
      cg.addColorStop(0.7, '#4a2a14');
      cg.addColorStop(1, '#1a0d05');
      x.fillStyle = cg;
      x.fillRect(colX - cw / 2, hoodTop, cw, hoodBot - hoodTop);
      for (const [yy, hh] of [
        [hoodTop, R * 0.07],
        [hoodBot - R * 0.07, R * 0.07],
      ]) {
        const bg = x.createLinearGradient(colX - cw * 0.7, 0, colX + cw * 0.7, 0);
        bg.addColorStop(0, '#5a3c0c');
        bg.addColorStop(0.35, '#ffe7a0');
        bg.addColorStop(0.6, '#c99a3c');
        bg.addColorStop(1, '#4a3008');
        x.fillStyle = bg;
        x.fillRect(colX - cw * 0.7, yy, cw * 1.4, hh);
        x.fillStyle = 'rgba(0,0,0,0.3)';
        x.fillRect(colX - cw * 0.7, yy + hh * 0.45, cw * 1.4, hh * 0.1);
      }
    }
    // gilt spandrels in the four corners
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) spandrel(x, cx + sx * R * 1.1, cy + sy * R * 1.1, sx, sy, R);

    // movement plate seen through the opening
    {
      const pr = R * 0.29;
      x.save();
      x.beginPath();
      x.arc(ec.x, ec.y, pr, 0, TAU);
      x.clip();
      const pg = x.createRadialGradient(ec.x - pr * 0.4, ec.y - pr * 0.5, 0, ec.x, ec.y, pr * 1.3);
      pg.addColorStop(0, '#e9cf8c');
      pg.addColorStop(1, '#8c6a2c');
      x.fillStyle = pg;
      x.fillRect(ec.x - pr, ec.y - pr, pr * 2, pr * 2);
      grain(x, ec.x - pr, ec.y - pr, pr * 2, pr * 2, 0.3, 'overlay', 61);
      // the plate is pierced: we see the dark case behind it at the bottom
      x.fillStyle = 'rgba(20,10,4,0.85)';
      x.beginPath();
      x.arc(ec.x, ec.y + pr * 0.95, pr * 0.62, 0, TAU);
      x.fill();
      x.restore();
    }
    s.back = back;

    // -------------------------------------------------------------- dial
    const DS = R * 2.3;
    const dial = surface(DS, DS, dpr);
    const dx = dial.ctx;
    const ox = cx - DS / 2;
    const oy = cy - DS / 2;
    dx.translate(-ox, -oy);
    bezelRing(dx, cx, cy, R * 0.985, R * 1.075, 'gold', -0.6);
    {
      const dg = dx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, 0, cx, cy, R);
      dg.addColorStop(0, '#fbf8ef');
      dg.addColorStop(0.75, '#f1ebdc');
      dg.addColorStop(1, '#e2d9c4');
      dx.fillStyle = dg;
      dx.beginPath();
      dx.arc(cx, cy, R * 0.99, 0, TAU);
      dx.fill();
    }
    dx.save();
    dx.beginPath();
    dx.arc(cx, cy, R * 0.99, 0, TAU);
    dx.clip();
    grain(dx, cx - R, cy - R, R * 2, R * 2, 0.04, 'multiply', 9);
    // fine crazing of old enamel
    {
      const rng = makeRng(404);
      dx.strokeStyle = 'rgba(120,100,70,0.08)';
      dx.lineWidth = Math.max(0.4, R * 0.0012);
      for (let i = 0; i < 26; i++) {
        let px = cx + rng.range(-R, R);
        let py = cy + rng.range(-R, R);
        dx.beginPath();
        dx.moveTo(px, py);
        let a = rng.range(0, TAU);
        for (let k = 0; k < 6; k++) {
          a += rng.range(-0.8, 0.8);
          px += Math.cos(a) * R * 0.04;
          py += Math.sin(a) * R * 0.04;
          dx.lineTo(px, py);
        }
        dx.stroke();
      }
    }
    dx.restore();
    const ink = '#1c1a17';
    dx.strokeStyle = ink;
    dx.fillStyle = ink;
    // minute track
    for (const rr of [0.92, 0.96]) {
      dx.lineWidth = Math.max(0.6, R * 0.003);
      dx.beginPath();
      dx.arc(cx, cy, R * rr, 0, TAU);
      dx.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const big = i % 5 === 0;
      dx.lineWidth = Math.max(0.6, R * (big ? 0.008 : 0.003));
      dx.beginPath();
      dx.moveTo(cx + Math.cos(a) * R * (big ? 0.9 : 0.92), cy + Math.sin(a) * R * (big ? 0.9 : 0.92));
      dx.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96);
      dx.stroke();
    }
    dx.textAlign = 'center';
    dx.textBaseline = 'middle';
    dx.font = `500 ${R * 0.085}px ${SERIF}`;
    for (let i = 5; i <= 60; i += 5) {
      const a = (i / 60) * TAU - Math.PI / 2;
      dx.fillText(String(i), cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82 + R * 0.004);
    }
    // seconds ring around the opening
    for (const rr of [0.28, 0.335]) {
      dx.lineWidth = Math.max(0.5, R * 0.0025);
      dx.beginPath();
      dx.arc(ec.x, ec.y, R * rr, 0, TAU);
      dx.stroke();
    }
    dx.font = `500 ${R * 0.034}px ${SERIF}`;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const big = i % 5 === 0;
      dx.lineWidth = Math.max(0.4, R * (big ? 0.004 : 0.002));
      dx.beginPath();
      dx.moveTo(ec.x + Math.cos(a) * R * 0.28, ec.y + Math.sin(a) * R * 0.28);
      dx.lineTo(ec.x + Math.cos(a) * R * (big ? 0.31 : 0.296), ec.y + Math.sin(a) * R * (big ? 0.31 : 0.296));
      dx.stroke();
    }
    // hour circle
    for (const rr of [0.3, 0.32]) {
      dx.lineWidth = Math.max(0.5, R * 0.0025);
      dx.beginPath();
      dx.arc(hc.x, hc.y, R * rr, 0, TAU);
      dx.stroke();
    }
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU - Math.PI / 2;
      dx.lineWidth = Math.max(0.4, R * (i % 4 ? 0.002 : 0.005));
      dx.beginPath();
      dx.moveTo(hc.x + Math.cos(a) * R * 0.3, hc.y + Math.sin(a) * R * 0.3);
      dx.lineTo(hc.x + Math.cos(a) * R * 0.32, hc.y + Math.sin(a) * R * 0.32);
      dx.stroke();
    }
    dx.font = `500 ${R * 0.05}px ${SERIF}`;
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * TAU - Math.PI / 2;
      dx.save();
      dx.translate(hc.x + Math.cos(a) * R * 0.25, hc.y + Math.sin(a) * R * 0.25);
      dx.rotate(a + Math.PI / 2);
      dx.fillText(roman(n), 0, 0);
      dx.restore();
    }
    dx.font = `italic 500 ${R * 0.066}px ${SERIF}`;
    dx.fillText('Regulator', cx - R * 0.48, cy - R * 0.02);
    dx.font = `500 ${R * 0.05}px ${SERIF}`;
    dx.fillText('No. 1789', cx + R * 0.48, cy - R * 0.02);
    dx.font = `600 ${R * 0.024}px ${SERIF}`;
    dx.fillText('GRAHAM ESCAPEMENT', cx - R * 0.48, cy + R * 0.05);
    dx.fillText('GRIDIRON PENDULUM', cx + R * 0.48, cy + R * 0.05);
    // cut the opening and give it a polished brass edge
    dx.save();
    dx.globalCompositeOperation = 'destination-out';
    dx.beginPath();
    dx.arc(ec.x, ec.y, R * 0.262, 0, TAU);
    dx.fill();
    dx.restore();
    {
      const rg = dx.createLinearGradient(ec.x, ec.y - R * 0.28, ec.x, ec.y + R * 0.28);
      rg.addColorStop(0, '#7a5a1c');
      rg.addColorStop(0.5, '#f8e3a2');
      rg.addColorStop(1, '#8a6420');
      dx.strokeStyle = rg;
      dx.lineWidth = R * 0.016;
      dx.beginPath();
      dx.arc(ec.x, ec.y, R * 0.268, 0, TAU);
      dx.stroke();
      // inner shadow it casts into the movement
      const sh = dx.createRadialGradient(ec.x, ec.y + R * 0.02, R * 0.2, ec.x, ec.y + R * 0.02, R * 0.262);
      sh.addColorStop(0, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(0,0,0,0.35)');
      dx.fillStyle = sh;
      dx.beginPath();
      dx.arc(ec.x, ec.y, R * 0.262, 0, TAU);
      dx.fill();
    }
    // dial glass reflection, part of the same cache
    {
      dx.save();
      dx.beginPath();
      dx.arc(cx, cy, R * 0.99, 0, TAU);
      dx.clip();
      const gl = dx.createLinearGradient(cx - R, cy - R, cx + R * 0.3, cy + R * 0.3);
      gl.addColorStop(0, 'rgba(255,255,255,0.18)');
      gl.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      dx.fillStyle = gl;
      dx.beginPath();
      dx.ellipse(cx - R * 0.3, cy - R * 0.45, R * 0.95, R * 0.4, -0.65, 0, TAU);
      dx.fill();
      dx.restore();
    }
    s.dial = dial;
    s.dialAt = { x: ox, y: oy };

    // -------------------------------------------------------- moving parts
    s.wheel = wheelSprite(
      { n: 30, r: er, kind: 'graham', metal: 'brass', spokes: 4, spokeW: er * 0.07, curve: 0, hubR: er * 0.16, rimW: er * 0.09, arbor: er * 0.07, seed: 5 },
      dpr,
    );
    s.anchor = anchorParts(s);
    s.pend = pendulumSprite(s, false);
    s.pendShadow = pendulumSprite(s, true);
    s.weight = weightSprite(R, dpr);

    // door glass: reflections over the pendulum
    const gs = surface(glass.w, glass.h, dpr);
    {
      const g = gs.ctx;
      const lg = g.createLinearGradient(0, 0, glass.w, glass.h * 0.5);
      lg.addColorStop(0, 'rgba(255,255,255,0.0)');
      lg.addColorStop(0.18, 'rgba(255,255,255,0.07)');
      lg.addColorStop(0.24, 'rgba(255,255,255,0.0)');
      lg.addColorStop(0.62, 'rgba(255,255,255,0.0)');
      lg.addColorStop(0.66, 'rgba(255,255,255,0.05)');
      lg.addColorStop(0.75, 'rgba(255,255,255,0.0)');
      g.fillStyle = lg;
      g.fillRect(0, 0, glass.w, glass.h);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(0, 0, glass.w, Math.max(1, R * 0.006));
      g.fillRect(0, 0, Math.max(1, R * 0.006), glass.h);
    }
    s.glassSurf = gs;
    return s;
  }

  function spandrel(x, X, Y, sx, sy, R) {
    x.save();
    x.translate(X, Y);
    x.scale(sx, sy);
    const g = x.createLinearGradient(-R * 0.4, -R * 0.4, 0, 0);
    g.addColorStop(0, '#6b4a10');
    g.addColorStop(0.45, '#f6dc8e');
    g.addColorStop(0.7, '#c49a3a');
    g.addColorStop(1, '#5a3c08');
    x.fillStyle = g;
    x.strokeStyle = 'rgba(60,35,5,0.6)';
    x.lineWidth = Math.max(0.5, R * 0.004);
    x.shadowColor = 'rgba(0,0,0,0.5)';
    x.shadowBlur = R * 0.02;
    x.shadowOffsetY = R * 0.008;
    // acanthus scroll hugging the corner
    const leaf = (a, len, wd) => {
      x.save();
      x.rotate(a);
      x.beginPath();
      x.moveTo(0, 0);
      x.bezierCurveTo(len * 0.3, -wd, len * 0.7, -wd * 0.8, len, 0);
      x.bezierCurveTo(len * 0.7, wd * 0.5, len * 0.3, wd * 0.6, 0, 0);
      x.fill();
      x.stroke();
      x.restore();
    };
    x.translate(-R * 0.02, -R * 0.02);
    leaf(Math.PI + 0.785, R * 0.3, R * 0.07);
    leaf(Math.PI + 0.3, R * 0.24, R * 0.05);
    leaf(Math.PI + 1.27, R * 0.24, R * 0.05);
    leaf(Math.PI - 0.05, R * 0.16, R * 0.04);
    leaf(Math.PI + 1.62, R * 0.16, R * 0.04);
    x.beginPath();
    x.arc(-R * 0.05, -R * 0.05, R * 0.03, 0, TAU);
    x.fill();
    x.stroke();
    x.restore();
  }

  // the anchor of a Graham escapement, in coordinates centred on its arbor
  function anchorParts(s) {
    const { R, er } = s;
    const d = er / Math.cos(ALPHA);
    const rho = er * Math.tan(ALPHA);
    const phiL = Math.atan2(d - er * Math.cos(ALPHA), -er * Math.sin(ALPHA));
    const phiR = Math.PI - phiL;
    const arms = new Path2D();
    const aw = R * 0.034;
    for (const [phi, sgn] of [
      [phiL, -1],
      [phiR, 1],
    ]) {
      const ex = Math.cos(phi) * (rho + aw * 0.6);
      const ey = Math.sin(phi) * (rho + aw * 0.6);
      arms.moveTo(Math.cos(phi + sgn * 0.5) * aw, Math.sin(phi + sgn * 0.5) * aw);
      arms.quadraticCurveTo(ex * 0.75 + sgn * aw * 2.2, ey * 0.2, ex + Math.cos(phi + Math.PI / 2) * aw * 0.6, ey + Math.sin(phi + Math.PI / 2) * aw * 0.6);
      arms.lineTo(ex - Math.cos(phi + Math.PI / 2) * aw * 0.6, ey - Math.sin(phi + Math.PI / 2) * aw * 0.6);
      arms.quadraticCurveTo(ex * 0.7 + sgn * aw * 0.6, ey * 0.35, Math.cos(phi - sgn * 0.6) * aw, Math.sin(phi - sgn * 0.6) * aw);
      arms.closePath();
    }
    arms.moveTo(aw * 1.6, 0);
    arms.arc(0, 0, aw * 1.6, 0, TAU);
    // pallets: arcs about the arbor (dead-beat locking faces), reaching into the teeth
    const pallets = new Path2D();
    const half = er * 0.06;
    const depth = (er * 0.16) / rho;
    for (const [phi, sgn] of [
      [phiL, -1],
      [phiR, 1],
    ]) {
      const p0 = phi + sgn * 0.02;
      const p1 = phi - sgn * depth;
      pallets.moveTo(Math.cos(p0) * (rho + half), Math.sin(p0) * (rho + half));
      pallets.arc(0, 0, rho + half, p0, p1, sgn > 0);
      pallets.arc(0, 0, rho - half, p1, p0, sgn < 0);
      pallets.closePath();
    }
    return { arms, pallets, d };
  }

  function pendulumSprite(s, silhouette) {
    const { R, Lp, bobR, dpr, glass, pivot } = s;
    const W = R * 0.9;
    const H = Lp + bobR + R * 0.32;
    const sp = surface(W, H, dpr);
    const x = sp.ctx;
    x.translate(W / 2, 0);
    const steel = (x0, w, y0, y1) => {
      const g = x.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0);
      g.addColorStop(0, '#3e4349');
      g.addColorStop(0.4, '#eef1f4');
      g.addColorStop(0.65, '#9aa1a8');
      g.addColorStop(1, '#2d3136');
      x.fillStyle = g;
      x.fillRect(x0 - w / 2, y0, w, y1 - y0);
    };
    const brass = (x0, w, y0, y1) => {
      const g = x.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0);
      g.addColorStop(0, '#5a3e0c');
      g.addColorStop(0.4, '#ffe7a3');
      g.addColorStop(0.65, '#c99a3c');
      g.addColorStop(1, '#4a3008');
      x.fillStyle = g;
      x.fillRect(x0 - w / 2, y0, w, y1 - y0);
    };
    const bar = (y, wd, hh) => {
      const g = x.createLinearGradient(0, y - hh / 2, 0, y + hh / 2);
      g.addColorStop(0, '#fff0bd');
      g.addColorStop(0.5, '#c99a3c');
      g.addColorStop(1, '#5a3e0c');
      x.fillStyle = g;
      x.beginPath();
      roundRect(x, -wd / 2, y - hh / 2, wd, hh, hh * 0.3);
      x.fill();
      for (const sx of [-1, 1]) screw(x, sx * wd * 0.42, y, hh * 0.28, 0.5 * sx, 'steel');
    };
    // where the rod comes into view through the door, and where the gridiron sits
    const gTop = Math.max(Lp * 0.25, glass.y - pivot.y + R * 0.2);
    const gBot = Lp - bobR - R * 0.14;
    steel(0, R * 0.03, 0, gBot > gTop + R * 0.5 ? gTop : Lp);
    if (gBot > gTop + R * 0.5) {
      // gridiron: steel rods expand downward, brass rods upward, and cancel out
      const n = 9;
      const span = R * 0.3;
      for (let i = 0; i < n; i++) {
        const rx = -span / 2 + (span * i) / (n - 1);
        const isSteel = i % 2 === 0;
        (isSteel ? steel : brass)(rx, R * 0.022, gTop, gBot);
      }
      bar(gTop, span + R * 0.06, R * 0.045);
      bar(gBot, span + R * 0.06, R * 0.045);
      for (const f of [0.33, 0.66]) bar(gTop + (gBot - gTop) * f, span + R * 0.03, R * 0.03);
      steel(0, R * 0.03, gBot, Lp);
    }
    // the bob: a polished brass lens
    {
      x.save();
      x.shadowColor = 'rgba(0,0,0,0.5)';
      x.shadowBlur = R * 0.03 * dpr;
      x.shadowOffsetY = R * 0.01 * dpr;
      x.fillStyle = '#6b4a10';
      x.beginPath();
      x.arc(0, Lp, bobR, 0, TAU);
      x.fill();
      x.restore();
      x.save();
      x.beginPath();
      x.arc(0, Lp, bobR, 0, TAU);
      x.clip();
      const base = x.createRadialGradient(-bobR * 0.3, Lp - bobR * 0.35, 0, 0, Lp, bobR * 1.05);
      base.addColorStop(0, '#fff6d0');
      base.addColorStop(0.25, '#f2cf72');
      base.addColorStop(0.65, '#c08b2c');
      base.addColorStop(1, '#5e3f0c');
      x.fillStyle = base;
      x.fillRect(-bobR, Lp - bobR, bobR * 2, bobR * 2);
      sheen(x, 0, Lp, bobR, METALS.gold, -0.9, 0.35);
      x.translate(0, Lp);
      circularGrain(x, bobR, 8, 0.1);
      x.restore();
      x.strokeStyle = 'rgba(60,40,5,0.7)';
      x.lineWidth = Math.max(0.6, R * 0.006);
      x.beginPath();
      x.arc(0, Lp, bobR * 0.985, 0, TAU);
      x.stroke();
      x.strokeStyle = 'rgba(255,240,200,0.5)';
      x.lineWidth = Math.max(0.5, R * 0.004);
      x.beginPath();
      x.arc(0, Lp, bobR * 0.93, Math.PI * 1.05, Math.PI * 1.6);
      x.stroke();
      // rating nut and pointer
      steel(0, R * 0.022, Lp + bobR * 0.9, Lp + bobR + R * 0.05);
      const ny = Lp + bobR + R * 0.07;
      const ng = x.createLinearGradient(-R * 0.045, 0, R * 0.045, 0);
      ng.addColorStop(0, '#5a3e0c');
      ng.addColorStop(0.4, '#ffe7a3');
      ng.addColorStop(1, '#4a3008');
      x.fillStyle = ng;
      x.beginPath();
      roundRect(x, -R * 0.045, ny - R * 0.025, R * 0.09, R * 0.05, R * 0.01);
      x.fill();
      x.strokeStyle = 'rgba(60,40,5,0.6)';
      x.lineWidth = Math.max(0.4, R * 0.003);
      for (let k = -4; k <= 4; k++) {
        x.beginPath();
        x.moveTo(k * R * 0.01, ny - R * 0.025);
        x.lineTo(k * R * 0.01, ny + R * 0.025);
        x.stroke();
      }
      x.fillStyle = '#2b3036';
      x.beginPath();
      x.moveTo(-R * 0.008, ny + R * 0.025);
      x.lineTo(0, Lp + bobR + R * 0.27);
      x.lineTo(R * 0.008, ny + R * 0.025);
      x.closePath();
      x.fill();
    }
    if (silhouette) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#000';
      x.fillRect(0, 0, sp.canvas.width, sp.canvas.height);
    }
    sp.W = W;
    sp.H = H;
    return sp;
  }

  function weightSprite(R, dpr) {
    const W = R * 0.3;
    const H = R * 0.85;
    const sp = surface(W, H, dpr);
    const x = sp.ctx;
    const cxw = W / 2;
    const wr = R * 0.12;
    const top = R * 0.2;
    const bot = top + R * 0.52;
    const g = x.createLinearGradient(cxw - wr, 0, cxw + wr, 0);
    g.addColorStop(0, '#4a3008');
    g.addColorStop(0.3, '#ffeab0');
    g.addColorStop(0.5, '#d9ad52');
    g.addColorStop(0.8, '#7a5616');
    g.addColorStop(1, '#3a2405');
    x.fillStyle = g;
    x.fillRect(cxw - wr, top, wr * 2, bot - top);
    // rings at the ends
    for (const yy of [top, bot - R * 0.03]) {
      x.fillStyle = g;
      x.fillRect(cxw - wr * 1.06, yy, wr * 2.12, R * 0.03);
      x.fillStyle = 'rgba(0,0,0,0.3)';
      x.fillRect(cxw - wr * 1.06, yy + R * 0.025, wr * 2.12, R * 0.006);
    }
    // dome and finial
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cxw, top, wr, wr * 0.35, 0, Math.PI, TAU);
    x.fill();
    x.beginPath();
    x.moveTo(cxw - wr, bot);
    x.quadraticCurveTo(cxw - wr * 0.6, bot + R * 0.08, cxw, bot + R * 0.1);
    x.quadraticCurveTo(cxw + wr * 0.6, bot + R * 0.08, cxw + wr, bot);
    x.fill();
    // pulley
    const py = top - R * 0.1;
    x.fillStyle = '#7a5616';
    x.fillRect(cxw - R * 0.008, py, R * 0.016, R * 0.1);
    const pg = x.createRadialGradient(cxw - R * 0.02, py - R * 0.02, 0, cxw, py, R * 0.06);
    pg.addColorStop(0, '#fff0c0');
    pg.addColorStop(0.6, '#c99a3c');
    pg.addColorStop(1, '#4a3008');
    x.fillStyle = pg;
    x.beginPath();
    x.arc(cxw, py, R * 0.055, 0, TAU);
    x.fill();
    x.strokeStyle = 'rgba(60,40,5,0.7)';
    x.lineWidth = Math.max(0.5, R * 0.006);
    x.beginPath();
    x.arc(cxw, py, R * 0.04, 0, TAU);
    x.stroke();
    x.fillStyle = '#2b2b2b';
    x.beginPath();
    x.arc(cxw, py, R * 0.012, 0, TAU);
    x.fill();
    sp.W = W;
    sp.H = H;
    sp.pulleyY = py;
    sp.pulleyR = R * 0.055;
    return sp;
  }

  function blued(x, wd) {
    const g = x.createLinearGradient(-wd, 0, wd, 0);
    g.addColorStop(0, '#0d1747');
    g.addColorStop(0.45, '#3557c4');
    g.addColorStop(0.55, '#5f80e6');
    g.addColorStop(1, '#0b143c');
    return g;
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { R, cx, cy, ec, hc, pivot, glass } = S;
    const abs = t.abs;
    const theta = AMP * Math.sin(Math.PI * abs); // through the centre on each whole second
    const whole = Math.floor(abs);
    const f = ease.outBack(clamp((abs - whole) / 0.07, 0, 1));
    const sm = ((whole % 60) + 60) % 60;
    const stepped = sm - 1 + f; // seconds, as the escape wheel shows them

    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);

    // inside the trunk: weight, pendulum and their shadows
    x.save();
    x.beginPath();
    x.rect(glass.x, glass.y, glass.w, glass.h);
    x.clip();
    {
      const ws = S.weight;
      const run = clamp((t.wday * 24 + t.hour) / (8 * 24), 0, 1);
      const wx = cx - R * 0.66;
      const wTop = glass.y + R * 0.05 + run * Math.max(0, S.by - glass.y - R * 0.6);
      const pulleyY = wTop + ws.pulleyY;
      // the cable, doubled over the pulley
      x.strokeStyle = 'rgba(40,30,20,0.4)';
      x.lineWidth = Math.max(1, R * 0.01);
      for (const k of [-1, 1]) {
        x.beginPath();
        x.moveTo(wx + k * ws.pulleyR * 0.75 + R * 0.04, glass.y);
        x.lineTo(wx + k * ws.pulleyR * 0.75 + R * 0.04, pulleyY + R * 0.02);
        x.stroke();
      }
      x.globalAlpha = 0.35;
      x.drawImage(ws.canvas, wx - ws.W / 2 + R * 0.05, wTop + R * 0.03, ws.W, ws.H);
      x.globalAlpha = 1;
      const cg = x.createLinearGradient(0, glass.y, 0, pulleyY);
      cg.addColorStop(0, '#6d655a');
      cg.addColorStop(1, '#b5ab98');
      x.strokeStyle = cg;
      x.lineWidth = Math.max(0.8, R * 0.008);
      for (const k of [-1, 1]) {
        x.beginPath();
        x.moveTo(wx + k * ws.pulleyR * 0.75, glass.y);
        x.lineTo(wx + k * ws.pulleyR * 0.75, pulleyY);
        x.stroke();
      }
      x.drawImage(ws.canvas, wx - ws.W / 2, wTop, ws.W, ws.H);
    }
    for (const [sp, dxo, dyo, al] of [
      [S.pendShadow, R * 0.07, R * 0.04, 0.22],
      [S.pendShadow, R * 0.05, R * 0.03, 0.18],
      [S.pend, 0, 0, 1],
    ]) {
      x.save();
      x.globalAlpha = al;
      x.translate(pivot.x + dxo, pivot.y + dyo);
      x.rotate(theta);
      x.drawImage(sp.canvas, -sp.W / 2, 0, sp.W, sp.H);
      x.restore();
    }
    x.restore();
    x.drawImage(S.glassSurf.canvas, glass.x, glass.y, glass.w, glass.h);

    // the escapement, seen through the dial
    x.save();
    x.beginPath();
    x.arc(ec.x, ec.y, R * 0.265, 0, TAU);
    x.clip();
    {
      const wh = S.wheel;
      const rot = -Math.PI / 2 - ALPHA - 0.012 + (stepped * TAU) / 60;
      x.save();
      x.translate(ec.x, ec.y);
      x.rotate(rot);
      x.drawImage(wh.canvas, -wh.w / 2, -wh.h / 2, wh.w, wh.h);
      x.restore();
      const an = S.anchor;
      x.save();
      x.translate(pivot.x + R * 0.006, pivot.y + R * 0.012);
      x.rotate(theta);
      x.fillStyle = 'rgba(0,0,0,0.35)';
      x.fill(an.arms);
      x.restore();
      x.save();
      x.translate(pivot.x, pivot.y);
      x.rotate(theta);
      const sg = x.createLinearGradient(-R * 0.25, 0, R * 0.25, R * 0.25);
      sg.addColorStop(0, '#5b6168');
      sg.addColorStop(0.45, '#eef1f4');
      sg.addColorStop(0.55, '#b9c0c7');
      sg.addColorStop(1, '#4b5056');
      x.fillStyle = sg;
      x.fill(an.arms);
      x.strokeStyle = 'rgba(30,34,40,0.6)';
      x.lineWidth = Math.max(0.5, R * 0.003);
      x.stroke(an.arms);
      const rg = x.createLinearGradient(-R * 0.2, 0, R * 0.2, 0);
      rg.addColorStop(0, '#7a0620');
      rg.addColorStop(0.5, '#ff5a7a');
      rg.addColorStop(1, '#7a0620');
      x.fillStyle = rg;
      x.fill(an.pallets);
      x.restore();
      jewel(x, ec.x, ec.y, R * 0.016, 'gold');
    }
    x.restore();

    // dial (with its glass reflection)
    x.drawImage(S.dial.canvas, S.dialAt.x, S.dialAt.y, S.dial.w, S.dial.h);

    // hands — shadows first
    const minA = ((t.m + stepped / 60) / 60) * TAU;
    const hourA = (((t.h % 12) + (t.m + stepped / 60) / 60) / 12) * TAU;
    const secA = (stepped / 60) * TAU;
    for (const pass of [0, 1]) {
      const off = pass ? 0 : 1;
      // hour hand on its own circle
      x.save();
      x.translate(hc.x + off * R * 0.008, hc.y + off * R * 0.014);
      x.rotate(hourA);
      x.fillStyle = pass ? blued(x, R * 0.02) : 'rgba(20,15,5,0.25)';
      x.beginPath();
      x.moveTo(-R * 0.012, R * 0.05);
      x.lineTo(-R * 0.008, -R * 0.13);
      x.quadraticCurveTo(-R * 0.04, -R * 0.17, 0, -R * 0.23);
      x.quadraticCurveTo(R * 0.04, -R * 0.17, R * 0.008, -R * 0.13);
      x.lineTo(R * 0.012, R * 0.05);
      x.closePath();
      x.moveTo(R * 0.025, 0);
      x.arc(0, 0, R * 0.025, 0, TAU);
      x.fill();
      x.restore();
      // seconds hand on the escape wheel arbor
      x.save();
      x.translate(ec.x + off * R * 0.01, ec.y + off * R * 0.018);
      x.rotate(secA);
      x.fillStyle = pass ? blued(x, R * 0.01) : 'rgba(20,15,5,0.25)';
      x.beginPath();
      x.moveTo(-R * 0.005, R * 0.08);
      x.lineTo(-R * 0.0025, -R * 0.3);
      x.lineTo(R * 0.0025, -R * 0.3);
      x.lineTo(R * 0.005, R * 0.08);
      x.closePath();
      x.moveTo(R * 0.02, R * 0.08);
      x.arc(0, R * 0.08, R * 0.02, 0, TAU);
      x.moveTo(R * 0.012, 0);
      x.arc(0, 0, R * 0.012, 0, TAU);
      x.fill('nonzero');
      x.restore();
      // minute hand from the centre
      x.save();
      x.translate(cx + off * R * 0.012, cy + off * R * 0.022);
      x.rotate(minA);
      x.fillStyle = pass ? blued(x, R * 0.025) : 'rgba(20,15,5,0.25)';
      const p = new Path2D();
      p.moveTo(-R * 0.014, R * 0.2);
      p.lineTo(-R * 0.009, -R * 0.62);
      p.lineTo(-R * 0.03, -R * 0.7);
      p.lineTo(-R * 0.004, -R * 0.78);
      p.lineTo(0, -R * 0.93);
      p.lineTo(R * 0.004, -R * 0.78);
      p.lineTo(R * 0.03, -R * 0.7);
      p.lineTo(R * 0.009, -R * 0.62);
      p.lineTo(R * 0.014, R * 0.2);
      p.closePath();
      p.moveTo(R * 0.045, R * 0.2);
      p.arc(0, R * 0.2, R * 0.045, 0, TAU);
      p.moveTo(R * 0.03, 0);
      p.arc(0, 0, R * 0.03, 0, TAU);
      const hole = new Path2D();
      hole.moveTo(-R * 0.012, -R * 0.7);
      hole.lineTo(0, -R * 0.66);
      hole.lineTo(R * 0.012, -R * 0.7);
      hole.lineTo(0, -R * 0.74);
      hole.closePath();
      x.fill(p);
      if (pass) {
        x.fillStyle = '#f1ebdc';
        x.fill(hole);
      }
      x.restore();
    }
    const bg = x.createRadialGradient(cx - R * 0.008, cy - R * 0.008, 0, cx, cy, R * 0.02);
    bg.addColorStop(0, '#fff0bd');
    bg.addColorStop(1, '#8a6420');
    x.fillStyle = bg;
    x.beginPath();
    x.arc(cx, cy, R * 0.016, 0, TAU);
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
