// Esqueleto — an open-worked mechanical movement, running.
// The gear train keeps real ratios: barrel 84 → centre pinion 12, centre wheel 80 →
// third pinion 10, third wheel 75 → fourth pinion 10 (so the fourth wheel turns once a
// minute and carries the small seconds), fourth wheel 70 → escape pinion 7, a 15-tooth
// club escape wheel and a lever fork driven by a balance beating 18 000 times an hour.
// The motion works under the hands (cannon pinion 12 → minute wheel 36 / pinion 10 →
// hour wheel 40) give the 12:1 reduction for the hour hand.
import { TAU, layer, surface, ease, SERIF, grain, clamp } from '../lib/canvas.js';
import {
  METALS,
  wheelSprite,
  toothedPath,
  perlage,
  cotes,
  jewel,
  screw,
  circleMeet,
  sheen,
  circularGrain,
  bevelFromMask,
  bezelRing,
} from '../lib/gears.js';
import { makeRng } from '../lib/rng.js';

const BEATS = 5; // per second (2.5 Hz balance)
const AMP = 4.3; // balance amplitude, radians (~245°)
const deg = (d) => (d * Math.PI) / 180;

function geometry() {
  const G = {};
  G.center = { x: 0, y: 0, n: 80, r: 0.3 };
  const mC = (2 * G.center.r) / G.center.n;
  G.barrel = { n: 84, r: 0.33 };
  const mB = (2 * G.barrel.r) / G.barrel.n;
  G.cPin = { n: 12, r: (12 * mB) / 2 };
  const bD = G.barrel.r + G.cPin.r;
  G.barrel.x = Math.cos(deg(-45)) * bD;
  G.barrel.y = Math.sin(deg(-45)) * bD;

  G.third = { n: 75, r: 0.2 };
  const m3 = (2 * G.third.r) / G.third.n;
  G.tPin = { n: 10, r: (10 * mC) / 2 };
  G.fourth = { n: 70, r: 0.17, x: 0, y: 0.52 };
  const m4 = (2 * G.fourth.r) / G.fourth.n;
  G.fPin = { n: 10, r: (10 * m3) / 2 };
  const a = circleMeet(0, 0, G.center.r + G.tPin.r, G.fourth.x, G.fourth.y, G.third.r + G.fPin.r, 1);
  const b = circleMeet(0, 0, G.center.r + G.tPin.r, G.fourth.x, G.fourth.y, G.third.r + G.fPin.r, -1);
  const T = a[0] > b[0] ? a : b;
  G.third.x = T[0];
  G.third.y = T[1];

  G.escape = { n: 15, r: 0.095 };
  G.ePin = { n: 7, r: (7 * m4) / 2 };
  const eD = G.fourth.r + G.ePin.r;
  G.escape.x = G.fourth.x + Math.cos(deg(165)) * eD;
  G.escape.y = G.fourth.y + Math.sin(deg(165)) * eD;

  G.u = deg(205); // line of centres escape → pallets → balance
  G.pallet = { x: G.escape.x + Math.cos(G.u) * 0.13, y: G.escape.y + Math.sin(G.u) * 0.13 };
  G.balance = { x: G.pallet.x + Math.cos(G.u) * 0.22, y: G.pallet.y + Math.sin(G.u) * 0.22, r: 0.17 };

  // keyless works: ratchet on the barrel arbor, crown wheel towards the crown
  G.ratchet = { x: G.barrel.x, y: G.barrel.y, n: 56, r: 0.175 };
  G.crownW = { n: 36, r: 0.095 };
  const cD = G.ratchet.r + G.crownW.r;
  G.crownW.x = G.barrel.x + Math.cos(deg(18)) * cD;
  G.crownW.y = G.barrel.y + Math.sin(deg(18)) * cD;

  // motion works
  G.hourW = { n: 40, r: 0.08 };
  G.minW = { n: 36, r: 0.075 };
  G.cannon = { n: 12, r: 0.025 };
  G.minPin = { n: 10, r: 0.02 };
  G.minW.x = Math.cos(deg(200)) * 0.1;
  G.minW.y = Math.sin(deg(200)) * 0.1;
  return G;
}

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  const G = geometry();
  let S = null; // everything that depends on size

  function build(w, h, dpr) {
    const crownExtra = 0.16;
    const caseK = 1.12; // case radius / movement radius
    const R = Math.min((h * 0.485) / caseK, (w * 0.485) / (caseK + crownExtra * 0.5));
    const cx = w / 2 - R * crownExtra * 0.25;
    const cy = h / 2;
    const s = { w, h, dpr, R, cx, cy, caseR: R * caseK };
    const P = (p) => [cx + p.x * R, cy + p.y * R];
    s.P = P;
    const sc = dpr;

    // ------------------------------------------------------------ sprites
    s.barrel = wheelSprite({ n: G.barrel.n, r: G.barrel.r * R, metal: 'gold', spokes: 0, arbor: 0, seed: 3 }, sc);
    decorateBarrel(s.barrel, G.barrel.r * R);
    s.center = wheelSprite(
      { n: 80, r: G.center.r * R, metal: 'gold', spokes: 5, curve: 0.5, pinion: { n: 12, r: G.cPin.r * R }, jewel: R * 0.014, seed: 11 },
      sc,
    );
    s.third = wheelSprite(
      { n: 75, r: G.third.r * R, metal: 'gold', spokes: 5, curve: 0.45, pinion: { n: 10, r: G.tPin.r * R }, arbor: R * 0.008, seed: 17 },
      sc,
    );
    s.fourth = wheelSprite(
      { n: 70, r: G.fourth.r * R, metal: 'gold', spokes: 4, curve: 0.4, pinion: { n: 10, r: G.fPin.r * R }, arbor: R * 0.007, seed: 23 },
      sc,
    );
    s.escape = wheelSprite(
      {
        n: 15,
        r: G.escape.r * R,
        kind: 'club',
        metal: 'steel',
        spokes: 4,
        curve: 0.15,
        spokeW: R * 0.008,
        hubR: G.escape.r * R * 0.22,
        rimW: G.escape.r * R * 0.1,
        pinion: { n: 7, r: G.ePin.r * R },
        arbor: R * 0.006,
        seed: 29,
      },
      sc,
    );
    s.hourW = wheelSprite({ n: 40, r: G.hourW.r * R, metal: 'brass', spokes: 0, arbor: 0, seed: 31 }, sc);
    s.minW = wheelSprite(
      { n: 36, r: G.minW.r * R, metal: 'brass', spokes: 4, curve: 0.2, pinion: { n: 10, r: G.minPin.r * R }, arbor: R * 0.006, seed: 37 },
      sc,
    );
    s.cannon = wheelSprite({ n: 12, r: G.cannon.r * R, kind: 'pinion', metal: 'steel', spokes: 0, arbor: R * 0.012, seed: 41 }, sc);
    s.pallet = palletSprite(R, sc);
    s.balance = balanceSprite(R, sc);

    s.under = buildUnder(s);
    s.over = buildOver(s);
    s.glass = buildGlass(s);
    return s;
  }

  /* ------------------------------------------------------------- barrel */

  function decorateBarrel(sp, r) {
    const x = sp.ctx; // already centred
    // recessed cover with windows onto the mainspring
    x.save();
    x.beginPath();
    x.arc(0, 0, r * 0.86, 0, TAU);
    x.fillStyle = METALS.gold.mid;
    x.fill();
    sheen(x, 0, 0, r, 'gold', 1.1, 0.7);
    circularGrain(x, r * 0.86, 5, 0.16);
    x.restore();
    x.strokeStyle = 'rgba(60,40,10,0.6)';
    x.lineWidth = r * 0.01;
    x.beginPath();
    x.arc(0, 0, r * 0.86, 0, TAU);
    x.stroke();
    const win = new Path2D();
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + 0.12;
      const a1 = a0 + TAU / n - 0.32;
      win.moveTo(Math.cos(a0) * r * 0.8, Math.sin(a0) * r * 0.8);
      win.arc(0, 0, r * 0.8, a0, a1);
      win.arc(0, 0, r * 0.4, a1 + 0.08, a0 + 0.08, true);
      win.closePath();
    }
    x.save();
    x.clip(win);
    x.fillStyle = '#15181d';
    x.fillRect(-r, -r, r * 2, r * 2);
    // the coiled mainspring
    x.strokeStyle = '#5d6a86';
    x.lineWidth = r * 0.012;
    x.beginPath();
    for (let i = 0; i <= 900; i++) {
      const t = i / 900;
      const rr = r * (0.18 + 0.62 * t);
      const a = t * TAU * 13;
      if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    x.stroke();
    x.strokeStyle = 'rgba(190,205,235,0.35)';
    x.lineWidth = r * 0.004;
    x.stroke();
    x.restore();
    x.strokeStyle = 'rgba(255,240,200,0.6)';
    x.lineWidth = r * 0.012;
    x.stroke(win);
  }

  /* ------------------------------------------------------- pallet fork */

  function palletSprite(R, sc) {
    const size = 0.56 * R;
    const sp = surface(size, size, sc);
    const x = sp.ctx;
    x.translate(size / 2, size / 2);
    // local frame: +x towards the balance, escape wheel centre at (-0.13, 0)
    const u = R;
    const stones = [
      [-0.13 + Math.cos(deg(38)) * 0.095, Math.sin(deg(38)) * 0.095],
      [-0.13 + Math.cos(deg(-38)) * 0.095, Math.sin(deg(-38)) * 0.095],
    ];
    const body = new Path2D();
    // lever to the fork
    body.moveTo(0, -0.012 * u);
    body.lineTo(0.19 * u, -0.009 * u);
    body.lineTo(0.215 * u, -0.017 * u);
    body.lineTo(0.222 * u, -0.006 * u);
    body.lineTo(0.205 * u, -0.004 * u);
    body.lineTo(0.205 * u, 0.004 * u);
    body.lineTo(0.222 * u, 0.006 * u);
    body.lineTo(0.215 * u, 0.017 * u);
    body.lineTo(0.19 * u, 0.009 * u);
    body.lineTo(0, 0.012 * u);
    body.closePath();
    // the anchor's arms
    for (const [sx, sy] of stones) {
      const ax = sx * 0.78 * u;
      const ay = sy * 0.78 * u;
      const nx = -sy;
      const ny = sx;
      const l = Math.hypot(nx, ny);
      const k = (0.011 * u) / l;
      body.moveTo(-nx * k, -ny * k);
      body.lineTo(ax - nx * k, ay - ny * k);
      body.lineTo(ax + nx * k, ay + ny * k);
      body.lineTo(nx * k, ny * k);
      body.closePath();
    }
    x.save();
    x.translate(0.004 * u, 0.008 * u);
    x.fillStyle = 'rgba(0,0,0,0.4)';
    x.fill(body, 'nonzero');
    x.restore();
    x.save();
    x.fillStyle = METALS.steel.base;
    x.fill(body, 'nonzero');
    x.clip(body);
    const g = x.createLinearGradient(-0.1 * u, -0.08 * u, 0.2 * u, 0.08 * u);
    g.addColorStop(0, '#f2f4f7');
    g.addColorStop(0.45, '#9aa1a9');
    g.addColorStop(0.7, '#e3e7eb');
    g.addColorStop(1, '#6d747c');
    x.fillStyle = g;
    x.fillRect(-0.3 * u, -0.3 * u, 0.6 * u, 0.6 * u);
    x.restore();
    x.strokeStyle = 'rgba(20,25,30,0.6)';
    x.lineWidth = 0.002 * u;
    x.stroke(body);
    // ruby pallet stones, pointing at the escape wheel centre
    for (const [sx, sy] of stones) {
      const ang = Math.atan2(sy, sx + 0.13);
      x.save();
      x.translate(sx * u, sy * u);
      x.rotate(ang);
      const sg = x.createLinearGradient(0, -0.006 * u, 0, 0.006 * u);
      sg.addColorStop(0, '#ff7d92');
      sg.addColorStop(0.5, '#c4143a');
      sg.addColorStop(1, '#6b0418');
      x.fillStyle = sg;
      x.fillRect(-0.008 * u, -0.0055 * u, 0.03 * u, 0.011 * u);
      x.restore();
    }
    // guard pin and the pivot jewel
    x.fillStyle = '#d7dbe0';
    x.fillRect(0.18 * u, -0.0015 * u, 0.035 * u, 0.003 * u);
    jewel(x, 0, 0, 0.011 * u, 'gold');
    sp.ox = size / 2;
    sp.oy = size / 2;
    return sp;
  }

  /* ----------------------------------------------------------- balance */

  function balanceSprite(R, sc) {
    const rb = G.balance.r * R;
    const size = rb * 2.5;
    const sp = surface(size, size, sc);
    const x = sp.ctx;
    x.translate(size / 2, size / 2);
    const rimW = rb * 0.1;
    const M = { base: '#d2ad62', light: '#fbe6b0', mid: '#e3c27f', dark: '#86622a', line: 'rgba(70,45,10,0.6)' };
    // timing screws
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const px = Math.cos(a) * (rb + rimW * 0.15);
      const py = Math.sin(a) * (rb + rimW * 0.15);
      const sr = rb * 0.055;
      const g = x.createRadialGradient(px - sr * 0.3, py - sr * 0.3, 0, px, py, sr);
      g.addColorStop(0, M.light);
      g.addColorStop(0.6, M.base);
      g.addColorStop(1, M.dark);
      x.fillStyle = g;
      x.beginPath();
      x.arc(Math.cos(a) * (rb + sr * 0.9), Math.sin(a) * (rb + sr * 0.9), sr, 0, TAU);
      x.fill();
      x.strokeStyle = 'rgba(60,35,5,0.8)';
      x.lineWidth = sr * 0.25;
      x.beginPath();
      const qx = Math.cos(a) * (rb + sr * 0.9);
      const qy = Math.sin(a) * (rb + sr * 0.9);
      x.moveTo(qx - Math.sin(a) * sr * 0.8, qy + Math.cos(a) * sr * 0.8);
      x.lineTo(qx + Math.sin(a) * sr * 0.8, qy - Math.cos(a) * sr * 0.8);
      x.stroke();
    }
    // rim and arms
    const body = new Path2D();
    body.arc(0, 0, rb, 0, TAU);
    body.arc(0, 0, rb - rimW, 0, TAU, true);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.3;
      const c = Math.cos(a);
      const s2 = Math.sin(a);
      const ww = rb * 0.035;
      body.moveTo(-s2 * ww, c * ww);
      body.lineTo(c * (rb - rimW * 0.5) - s2 * ww, s2 * (rb - rimW * 0.5) + c * ww);
      body.lineTo(c * (rb - rimW * 0.5) + s2 * ww, s2 * (rb - rimW * 0.5) - c * ww);
      body.lineTo(s2 * ww, -c * ww);
      body.closePath();
    }
    x.save();
    x.translate(rb * 0.02, rb * 0.04);
    x.fillStyle = 'rgba(0,0,0,0.35)';
    x.fill(body, 'nonzero');
    x.restore();
    x.save();
    x.fillStyle = M.base;
    x.fill(body, 'nonzero');
    x.clip(body, 'nonzero');
    x.beginPath();
    x.arc(0, 0, rb * 1.1, 0, TAU);
    sheen(x, 0, 0, rb, M, 0.2, 1.1);
    x.restore();
    x.strokeStyle = M.line;
    x.lineWidth = rb * 0.008;
    x.stroke(body);
    // roller with its impulse jewel
    x.fillStyle = '#c9ced4';
    x.beginPath();
    x.arc(0, 0, rb * 0.17, 0, TAU);
    x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.35)';
    x.stroke();
    x.fillStyle = '#d0163e';
    x.beginPath();
    x.arc(rb * 0.13, 0, rb * 0.03, 0, TAU);
    x.fill();
    sp.ox = size / 2;
    sp.oy = size / 2;
    sp.rb = rb;
    return sp;
  }

  /* ------------------------------------------------------- static under */

  function buildUnder(s) {
    const { w, h, dpr, R, cx, cy, caseR } = s;
    const sf = surface(w, h, dpr);
    const x = sf.ctx;
    // a dark presentation cushion
    const bg = x.createRadialGradient(cx, cy * 0.9, caseR * 0.3, cx, cy, Math.hypot(w, h) * 0.7);
    bg.addColorStop(0, '#2b2d31');
    bg.addColorStop(0.5, '#16171a');
    bg.addColorStop(1, '#050506');
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.07, 'overlay', 3);
    // the case's shadow on the cushion
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.75)';
    x.shadowBlur = caseR * 0.12 * dpr;
    x.shadowOffsetY = caseR * 0.05 * dpr;
    x.fillStyle = '#111';
    x.beginPath();
    x.arc(cx, cy, caseR * 0.99, 0, TAU);
    x.fill();
    x.restore();
    // the dark well behind the movement
    const well = x.createRadialGradient(cx - R * 0.2, cy - R * 0.3, R * 0.1, cx, cy, R);
    well.addColorStop(0, '#24262b');
    well.addColorStop(1, '#08090b');
    x.fillStyle = well;
    x.beginPath();
    x.arc(cx, cy, R, 0, TAU);
    x.fill();

    // the main plate, skeletonised
    const pl = surface(R * 2, R * 2, dpr);
    const p = pl.ctx;
    perlage(p, R * 2, R * 2, R * 0.05, METALS.ruthenium.base, 9);
    p.globalCompositeOperation = 'destination-in';
    p.beginPath();
    p.arc(R, R, R * 0.975, 0, TAU);
    p.fill();
    p.globalCompositeOperation = 'source-over';
    const mask = surface(R * 2, R * 2, dpr);
    const k = mask.ctx;
    k.translate(R, R);
    k.fillStyle = '#fff';
    k.beginPath();
    k.arc(0, 0, R * 0.82, 0, TAU);
    k.fill();
    k.globalCompositeOperation = 'destination-out';
    k.strokeStyle = '#000';
    k.fillStyle = '#000';
    k.lineCap = 'round';
    const boss = (q, r) => {
      k.beginPath();
      k.arc(q.x * R, q.y * R, r * R, 0, TAU);
      k.fill();
    };
    const arm = (q, ang, bend, wdt) => {
      k.lineWidth = wdt * R;
      const ex = Math.cos(ang) * 0.9;
      const ey = Math.sin(ang) * 0.9;
      const mx = (q.x + ex) / 2 + Math.cos(ang + Math.PI / 2) * bend;
      const my = (q.y + ey) / 2 + Math.sin(ang + Math.PI / 2) * bend;
      k.beginPath();
      k.moveTo(q.x * R, q.y * R);
      k.quadraticCurveTo(mx * R, my * R, ex * R, ey * R);
      k.stroke();
    };
    const O = { x: 0, y: 0 };
    boss(O, 0.11);
    arm(O, deg(-90), 0.04, 0.06);
    arm(O, deg(180), -0.05, 0.06);
    arm(O, deg(35), 0.05, 0.05);
    boss(G.barrel, 0.07);
    arm(G.barrel, deg(-45), 0.03, 0.06);
    boss(G.third, 0.05);
    boss(G.fourth, 0.06);
    arm(G.fourth, deg(90), 0, 0.055);
    boss(G.escape, 0.045);
    arm(G.escape, deg(120), 0.03, 0.045);
    boss(G.pallet, 0.035);
    boss(G.balance, 0.06);
    arm(G.balance, Math.atan2(G.balance.y, G.balance.x), 0.05, 0.05);
    arm(G.balance, deg(200), -0.04, 0.04);
    boss(G.crownW, 0.045);
    arm(G.crownW, deg(5), 0.02, 0.045);
    p.globalCompositeOperation = 'destination-out';
    p.drawImage(mask.canvas, 0, 0, R * 2, R * 2);
    p.globalCompositeOperation = 'source-over';
    bevelFromMask(p, mask.canvas, Math.max(1, dpr * 1.2), 'rgba(0,0,0,0.6)', 'rgba(235,240,245,0.7)');
    // polished outer edge of the plate
    p.strokeStyle = 'rgba(220,225,232,0.55)';
    p.lineWidth = R * 0.006;
    p.beginPath();
    p.arc(R, R, R * 0.972, 0, TAU);
    p.stroke();
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.6)';
    x.shadowBlur = R * 0.02 * dpr;
    x.shadowOffsetY = R * 0.01 * dpr;
    x.drawImage(pl.canvas, cx - R, cy - R, R * 2, R * 2);
    x.restore();

    // engraving on the plate ring, upper left
    arcText(x, cx, cy, R * 0.858, deg(-128), 'FEITO À MÃO  ·  VINTE E CINCO RUBIS', R * 0.03);
    arcText(x, cx, cy, R * 0.858, deg(-52), 'CALIBRE 25 · 18 000 A/H', R * 0.026);
    return sf;
  }

  function arcText(x, cx, cy, r, mid, text, size) {
    x.save();
    x.font = `600 ${size}px ${SERIF}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const spacing = size * 0.18;
    const widths = [...text].map((c) => x.measureText(c).width + spacing);
    const total = widths.reduce((a, b) => a + b, 0);
    let a = mid - total / r / 2;
    for (let i = 0; i < text.length; i++) {
      const ca = a + widths[i] / r / 2;
      x.save();
      x.translate(cx + Math.cos(ca) * r, cy + Math.sin(ca) * r);
      x.rotate(ca + Math.PI / 2);
      x.fillStyle = 'rgba(0,0,0,0.7)';
      x.fillText(text[i], 0, size * 0.06);
      x.fillStyle = '#d9b46a';
      x.fillText(text[i], 0, 0);
      x.restore();
      a += widths[i] / r;
    }
    x.restore();
  }

  /* -------------------------------------------------------- static over */

  function band(s, pts, width, bosses, metal, angle) {
    // a bridge: a curved band with round bosses, Côtes de Genève, polished bevels
    const { w, h, dpr, R } = s;
    const m = surface(w, h, dpr);
    const k = m.ctx;
    k.fillStyle = '#fff';
    k.strokeStyle = '#fff';
    k.lineCap = 'round';
    k.lineJoin = 'round';
    k.lineWidth = width * R;
    k.beginPath();
    const Q = pts.map(s.P);
    k.moveTo(...Q[0]);
    for (let i = 1; i < Q.length - 1; i++) {
      const mx = (Q[i][0] + Q[i + 1][0]) / 2;
      const my = (Q[i][1] + Q[i + 1][1]) / 2;
      k.quadraticCurveTo(Q[i][0], Q[i][1], mx, my);
    }
    k.lineTo(...Q[Q.length - 1]);
    k.stroke();
    for (const [q, r] of bosses) {
      const [bx, by] = s.P(q);
      k.beginPath();
      k.arc(bx, by, r * R, 0, TAU);
      k.fill();
    }
    const f = surface(w, h, dpr);
    const fx = f.ctx;
    cotes(fx, 0, 0, w, h, R * 0.11, angle, metal, 0.8);
    fx.globalCompositeOperation = 'destination-in';
    fx.drawImage(m.canvas, 0, 0, w, h);
    fx.globalCompositeOperation = 'source-over';
    bevelFromMask(fx, m.canvas, Math.max(1, dpr * 1.3), 'rgba(255,255,255,0.85)', 'rgba(20,25,30,0.55)');
    return f;
  }

  function placeShadowed(x, s, sf, k = 1) {
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.55)';
    x.shadowBlur = s.R * 0.025 * s.dpr * k;
    x.shadowOffsetX = s.R * 0.008 * s.dpr * k;
    x.shadowOffsetY = s.R * 0.018 * s.dpr * k;
    x.drawImage(sf.canvas, 0, 0, s.w, s.h);
    x.restore();
  }

  function buildOver(s) {
    const { w, h, dpr, R, cx, cy, caseR } = s;
    const sf = surface(w, h, dpr);
    const x = sf.ctx;
    const ring = (a, r = 0.9) => ({ x: Math.cos(deg(a)) * r, y: Math.sin(deg(a)) * r });

    // barrel bridge (under the ratchet and crown wheels)
    const bb = band(s, [ring(-72), { x: G.barrel.x - 0.02, y: G.barrel.y - 0.12 }, G.barrel, G.crownW, ring(6)], 0.1, [
      [G.barrel, 0.12],
      [G.crownW, 0.07],
    ], 'rhodium', deg(-20));
    placeShadowed(x, s, bb);

    // train bridge over third, fourth and escape arbors
    const tb = band(s, [ring(40), { x: G.third.x + 0.12, y: G.third.y - 0.04 }, G.third, G.fourth, ring(96)], 0.085, [
      [G.third, 0.055],
      [G.fourth, 0.06],
    ], 'rhodium', deg(-20));
    placeShadowed(x, s, tb);

    // escape-wheel cock and pallet cock: slender fingers, so the escapement stays visible
    const ec = band(s, [ring(104), { x: G.escape.x + 0.03, y: G.escape.y + 0.12 }, G.escape], 0.038, [
      [G.escape, 0.03],
    ], 'rhodium', deg(-20));
    placeShadowed(x, s, ec);
    const pc = band(s, [ring(128), { x: G.pallet.x - 0.04, y: G.pallet.y + 0.14 }, G.pallet], 0.034, [
      [G.pallet, 0.026],
    ], 'rhodium', deg(-20));
    placeShadowed(x, s, pc);

    // balance cock — broad at the foot, slender over the balance
    const foot = ring(168, 0.9);
    const bc = cock(s, foot, G.balance);
    placeShadowed(x, s, bc, 1.3);

    // jewels in the bridges
    for (const [q, r] of [
      [G.third, 0.016],
      [G.fourth, 0.017],
      [G.escape, 0.014],
      [G.pallet, 0.012],
    ]) {
      const [jx, jy] = s.P(q);
      jewel(x, jx, jy, r * R, 'gold');
    }
    // shock protection on the balance: jewel and a gold lyre spring
    {
      const [bx, by] = s.P(G.balance);
      jewel(x, bx, by, R * 0.017, 'gold');
      x.save();
      x.translate(bx, by);
      x.rotate(G.u);
      x.strokeStyle = '#e6c46e';
      x.lineWidth = R * 0.006;
      x.beginPath();
      x.moveTo(-R * 0.04, -R * 0.02);
      x.quadraticCurveTo(-R * 0.01, -R * 0.045, R * 0.03, -R * 0.03);
      x.moveTo(-R * 0.04, R * 0.02);
      x.quadraticCurveTo(-R * 0.01, R * 0.045, R * 0.03, R * 0.03);
      x.stroke();
      x.restore();
    }

    // ratchet wheel with snailing, its screw, click and click spring
    {
      const [rx, ry] = s.P(G.ratchet);
      const rr = G.ratchet.r * R;
      const path = toothedPath(G.ratchet.n, rr, 'ratchet');
      x.save();
      x.translate(rx, ry);
      x.save();
      x.translate(R * 0.006, R * 0.012);
      x.fillStyle = 'rgba(0,0,0,0.45)';
      x.fill(path);
      x.restore();
      x.save();
      x.fillStyle = METALS.steel.base;
      x.fill(path);
      x.clip(path);
      x.beginPath();
      x.arc(0, 0, rr * 1.1, 0, TAU);
      sheen(x, 0, 0, rr, 'steel', 0.6, 1.2);
      snailing(x, rr);
      x.restore();
      x.strokeStyle = 'rgba(30,35,40,0.6)';
      x.lineWidth = R * 0.0015;
      x.stroke(path);
      x.restore();
      screw(x, rx, ry, R * 0.032, 0.5, 'steel');
      // click
      const ca = deg(-150);
      const kx = rx + Math.cos(ca) * rr * 1.05;
      const ky = ry + Math.sin(ca) * rr * 1.05;
      x.save();
      x.translate(kx, ky);
      x.rotate(ca + Math.PI / 2);
      x.fillStyle = '#cfd4da';
      x.strokeStyle = 'rgba(0,0,0,0.5)';
      x.lineWidth = R * 0.0015;
      x.beginPath();
      x.moveTo(-R * 0.05, -R * 0.012);
      x.lineTo(R * 0.03, -R * 0.004);
      x.lineTo(R * 0.035, R * 0.012);
      x.lineTo(-R * 0.05, R * 0.014);
      x.closePath();
      x.fill();
      x.stroke();
      x.restore();
      screw(x, kx - Math.cos(ca + Math.PI / 2) * R * 0.035, ky - Math.sin(ca + Math.PI / 2) * R * 0.035, R * 0.012, 1.2, 'blued');
      x.strokeStyle = '#aab2bb';
      x.lineWidth = R * 0.004;
      x.beginPath();
      x.moveTo(kx + R * 0.03, ky - R * 0.04);
      x.quadraticCurveTo(kx + R * 0.07, ky - R * 0.01, kx + R * 0.02, ky + R * 0.03);
      x.stroke();
    }
    // crown wheel
    {
      const [qx, qy] = s.P(G.crownW);
      const cr = G.crownW.r * R;
      const path = toothedPath(G.crownW.n, cr, 'wheel');
      x.save();
      x.translate(qx, qy);
      x.save();
      x.translate(R * 0.005, R * 0.01);
      x.fillStyle = 'rgba(0,0,0,0.45)';
      x.fill(path);
      x.restore();
      x.save();
      x.fillStyle = METALS.steel.base;
      x.fill(path);
      x.clip(path);
      x.beginPath();
      x.arc(0, 0, cr * 1.1, 0, TAU);
      sheen(x, 0, 0, cr, 'steel', 2.2, 1.2);
      snailing(x, cr);
      x.restore();
      x.restore();
      screw(x, qx, qy, R * 0.022, -0.4, 'steel');
    }

    // screws holding the bridges
    const screws = [
      [ring(-72, 0.872), 0.3],
      [ring(6, 0.872), 1.1],
      [ring(40, 0.872), 2.0],
      [ring(96, 0.872), 0.7],
      [ring(104, 0.872), 1.6],
      [ring(128, 0.872), 2.2],
      [ring(160, 0.862), 2.4],
      [ring(176, 0.862), 0.2],
    ];
    for (const [q, a] of screws) {
      const [sx, sy] = s.P(q);
      screw(x, sx, sy, R * 0.019, a, 'blued');
    }

    // chapter ring: silvered, printed minute track and roman numerals
    chapterRing(x, s);
    // small seconds ring
    subRing(x, s);
    // the case
    caseBezel(x, s);
    void cx;
    void cy;
    void caseR;
    return sf;
  }

  function snailing(x, r) {
    x.save();
    const m = x.getTransform();
    x.lineWidth = 0.7 / (Math.hypot(m.a, m.b) || 1);
    for (let i = 0; i < 70; i++) {
      const rr = (i / 70) * r;
      x.strokeStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
      x.beginPath();
      x.arc(r * 0.04 * Math.sin(i), r * 0.04 * Math.cos(i), rr, 0, TAU);
      x.stroke();
    }
    x.restore();
  }

  function cock(s, foot, tip) {
    const { w, h, dpr, R } = s;
    const m = surface(w, h, dpr);
    const k = m.ctx;
    const [fx, fy] = s.P(foot);
    const [tx, ty] = s.P(tip);
    const ang = Math.atan2(ty - fy, tx - fx);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const wf = R * 0.085;
    const wt = R * 0.03;
    k.fillStyle = '#fff';
    k.beginPath();
    k.moveTo(fx + nx * wf, fy + ny * wf);
    k.quadraticCurveTo((fx + tx) / 2 + nx * wt * 1.2, (fy + ty) / 2 + ny * wt * 1.2, tx + nx * wt, ty + ny * wt);
    k.lineTo(tx - nx * wt, ty - ny * wt);
    k.quadraticCurveTo((fx + tx) / 2 - nx * wt * 1.2, (fy + ty) / 2 - ny * wt * 1.2, fx - nx * wf, fy - ny * wf);
    k.closePath();
    k.fill();
    k.beginPath();
    k.arc(tx, ty, R * 0.058, 0, TAU);
    k.fill();
    k.beginPath();
    k.arc(fx, fy, wf, 0, TAU);
    k.fill();
    const f = surface(w, h, dpr);
    const c = f.ctx;
    cotes(c, 0, 0, w, h, R * 0.11, deg(-20), 'rhodium', 0.8);
    // regulator index and its scale
    c.save();
    c.translate(tx, ty);
    c.rotate(ang + Math.PI);
    c.font = `600 ${R * 0.022}px ${SERIF}`;
    c.fillStyle = 'rgba(20,20,25,0.75)';
    c.textAlign = 'center';
    c.fillText('−', -R * 0.03, -R * 0.065 + R * 0.12);
    c.fillText('+', R * 0.03, -R * 0.065 + R * 0.12);
    c.strokeStyle = 'rgba(20,20,25,0.6)';
    c.lineWidth = R * 0.002;
    for (let i = -5; i <= 5; i++) {
      const a = Math.PI / 2 + i * 0.07;
      c.beginPath();
      c.moveTo(Math.cos(a) * R * 0.075, Math.sin(a) * R * 0.075);
      c.lineTo(Math.cos(a) * R * (i % 5 ? 0.083 : 0.09), Math.sin(a) * R * (i % 5 ? 0.083 : 0.09));
      c.stroke();
    }
    c.restore();
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(m.canvas, 0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    bevelFromMask(c, m.canvas, Math.max(1, dpr * 1.4), 'rgba(255,255,255,0.9)', 'rgba(20,25,30,0.6)');
    // index arm
    c.save();
    c.translate(tx, ty);
    c.rotate(ang + Math.PI / 2 + 0.05);
    const ig = c.createLinearGradient(-R * 0.006, 0, R * 0.006, 0);
    ig.addColorStop(0, '#f4f6f8');
    ig.addColorStop(1, '#7b828a');
    c.fillStyle = ig;
    c.beginPath();
    c.moveTo(-R * 0.006, 0);
    c.lineTo(-R * 0.002, R * 0.1);
    c.lineTo(R * 0.002, R * 0.1);
    c.lineTo(R * 0.006, 0);
    c.closePath();
    c.fill();
    c.restore();
    return f;
  }

  function chapterRing(x, s) {
    const { R, cx, cy } = s;
    const r0 = R * 0.9;
    const r1 = R * 0.985;
    x.save();
    x.beginPath();
    x.arc(cx, cy, r1, 0, TAU);
    x.arc(cx, cy, r0, 0, TAU, true);
    x.shadowColor = 'rgba(0,0,0,0.5)';
    x.shadowBlur = R * 0.02 * s.dpr;
    x.shadowOffsetY = R * 0.008 * s.dpr;
    const g = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    g.addColorStop(0, '#eceae4');
    g.addColorStop(0.5, '#d5d3cc');
    g.addColorStop(1, '#bfbcb4');
    x.fillStyle = g;
    x.fill('evenodd');
    x.restore();
    x.save();
    x.beginPath();
    x.arc(cx, cy, r1, 0, TAU);
    x.arc(cx, cy, r0, 0, TAU, true);
    x.clip('evenodd');
    grain(x, cx - R, cy - R, R * 2, R * 2, 0.12, 'overlay', 5);
    x.restore();
    // railway minute track
    x.strokeStyle = '#1b1b1d';
    x.lineWidth = R * 0.0025;
    x.beginPath();
    x.arc(cx, cy, r1 - R * 0.012, 0, TAU);
    x.stroke();
    x.beginPath();
    x.arc(cx, cy, r1 - R * 0.03, 0, TAU);
    x.stroke();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      x.lineWidth = R * (i % 5 ? 0.0025 : 0.006);
      x.beginPath();
      x.moveTo(cx + c * (r1 - R * 0.012), cy + sn * (r1 - R * 0.012));
      x.lineTo(cx + c * (r1 - R * 0.03), cy + sn * (r1 - R * 0.03));
      x.stroke();
    }
    // roman numerals, radial
    x.fillStyle = '#18181a';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const fs = R * 0.052;
    x.font = `500 ${fs}px ${SERIF}`;
    const romans = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      const rr = (r0 + r1 - R * 0.03) / 2 - R * 0.004;
      x.save();
      x.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      x.rotate(a + Math.PI / 2);
      const tw = x.measureText(romans[i]).width;
      const maxW = R * 0.11;
      if (tw > maxW) x.scale(maxW / tw, 1);
      x.fillText(romans[i], 0, fs * 0.04);
      x.restore();
    }
    // polished inner edge
    x.strokeStyle = 'rgba(255,255,255,0.7)';
    x.lineWidth = R * 0.004;
    x.beginPath();
    x.arc(cx, cy, r0, Math.PI * 0.6, Math.PI * 1.6);
    x.stroke();
    x.strokeStyle = 'rgba(0,0,0,0.35)';
    x.beginPath();
    x.arc(cx, cy, r0, Math.PI * 1.6, Math.PI * 2.6);
    x.stroke();
  }

  function subRing(x, s) {
    const { R } = s;
    const [fx, fy] = s.P(G.fourth);
    const r1 = R * 0.15;
    const r0 = R * 0.12;
    x.save();
    x.beginPath();
    x.arc(fx, fy, r1, 0, TAU);
    x.arc(fx, fy, r0, 0, TAU, true);
    x.shadowColor = 'rgba(0,0,0,0.45)';
    x.shadowBlur = R * 0.012 * s.dpr;
    x.shadowOffsetY = R * 0.005 * s.dpr;
    x.fillStyle = 'rgba(232,230,224,0.94)';
    x.fill('evenodd');
    x.restore();
    x.strokeStyle = '#1b1b1d';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const l = i % 15 === 0 ? 0.022 : i % 5 === 0 ? 0.014 : 0.008;
      x.lineWidth = R * (i % 5 ? 0.0015 : 0.003);
      x.beginPath();
      x.moveTo(fx + Math.cos(a) * (r1 - R * 0.004), fy + Math.sin(a) * (r1 - R * 0.004));
      x.lineTo(fx + Math.cos(a) * (r1 - R * (0.004 + l)), fy + Math.sin(a) * (r1 - R * (0.004 + l)));
      x.stroke();
    }
    x.fillStyle = '#1b1b1d';
    x.font = `500 ${R * 0.016}px ${SERIF}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    for (const [n, a] of [
      ['60', -90],
      ['15', 0],
      ['30', 90],
      ['45', 180],
    ]) {
      const ra = deg(a);
      void n;
      void ra;
    }
  }

  function caseBezel(x, s) {
    const { R, cx, cy, caseR } = s;
    // crown at three o'clock
    const crR = caseR * 0.1;
    const crX = cx + caseR * 1.0;
    x.save();
    x.fillStyle = '#8d9399';
    x.fillRect(cx + caseR * 0.95, cy - crR * 0.35, caseR * 0.09, crR * 0.7);
    const cg = x.createLinearGradient(0, cy - crR, 0, cy + crR);
    cg.addColorStop(0, '#5f656c');
    cg.addColorStop(0.25, '#f2f4f6');
    cg.addColorStop(0.5, '#a6acb3');
    cg.addColorStop(0.8, '#e1e4e8');
    cg.addColorStop(1, '#4a4f55');
    x.fillStyle = cg;
    x.beginPath();
    x.roundRect ? x.roundRect(crX + caseR * 0.03, cy - crR, caseR * 0.11, crR * 2, crR * 0.25) : x.rect(crX + caseR * 0.03, cy - crR, caseR * 0.11, crR * 2);
    x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.35)';
    x.lineWidth = Math.max(0.5, caseR * 0.004);
    for (let i = 0; i < 18; i++) {
      const yy = cy - crR + (i + 0.5) * ((crR * 2) / 18);
      x.beginPath();
      x.moveTo(crX + caseR * 0.035, yy);
      x.lineTo(crX + caseR * 0.135, yy);
      x.stroke();
    }
    x.restore();
    // bezel
    bezelRing(x, cx, cy, R * 0.99, caseR, 'steel', -0.9);
    x.strokeStyle = 'rgba(0,0,0,0.8)';
    x.lineWidth = R * 0.008;
    x.beginPath();
    x.arc(cx, cy, R * 0.992, 0, TAU);
    x.stroke();
  }

  function buildGlass(s) {
    const { w, h, dpr, R, cx, cy } = s;
    const sf = surface(w, h, dpr);
    const x = sf.ctx;
    x.save();
    x.beginPath();
    x.arc(cx, cy, R * 0.99, 0, TAU);
    x.clip();
    // inner shadow of the bezel
    const ig = x.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 0.99);
    ig.addColorStop(0, 'rgba(0,0,0,0)');
    ig.addColorStop(1, 'rgba(0,0,0,0.35)');
    x.fillStyle = ig;
    x.fillRect(cx - R, cy - R, R * 2, R * 2);
    // a broad soft reflection across the crystal
    x.beginPath();
    x.ellipse(cx - R * 0.35, cy - R * 0.45, R * 0.95, R * 0.5, -0.6, 0, TAU);
    const g = x.createLinearGradient(cx - R, cy - R, cx, cy);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fill();
    x.restore();
    // bright rim arc
    x.strokeStyle = 'rgba(255,255,255,0.18)';
    x.lineWidth = R * 0.006;
    x.beginPath();
    x.arc(cx, cy, R * 0.975, deg(195), deg(250));
    x.stroke();
    return sf;
  }

  /* --------------------------------------------------------------- hands */

  function dauphine(x, L, wdt, tail, metal) {
    const hand = new Path2D();
    hand.moveTo(0, -L);
    hand.lineTo(wdt, -L * 0.16);
    hand.lineTo(wdt * 0.55, tail);
    hand.lineTo(-wdt * 0.55, tail);
    hand.lineTo(-wdt, -L * 0.16);
    hand.closePath();
    const left = new Path2D();
    left.moveTo(0, -L);
    left.lineTo(-wdt, -L * 0.16);
    left.lineTo(-wdt * 0.55, tail);
    left.lineTo(0, tail);
    left.closePath();
    x.fillStyle = metal === 'gold' ? '#c79d4f' : '#9aa2ab';
    x.fill(hand);
    x.fillStyle = metal === 'gold' ? '#fbe7b2' : '#f5f7f9';
    x.fill(left);
    x.strokeStyle = 'rgba(10,10,12,0.75)';
    x.lineWidth = Math.max(0.6, wdt * 0.08);
    x.stroke(hand);
    return hand;
  }

  function drawHands(t, a) {
    const { R, cx, cy } = S;
    const x = ctx;
    const hourA = a.hour;
    const minA = a.minute;
    // shadows
    for (const [ang, L, wdt, tail, off] of [
      [hourA, R * 0.52, R * 0.042, R * 0.1, 0.018],
      [minA, R * 0.83, R * 0.032, R * 0.12, 0.026],
    ]) {
      x.save();
      x.translate(cx + R * off * 0.4, cy + R * off);
      x.rotate(ang);
      x.fillStyle = 'rgba(0,0,0,0.42)';
      x.beginPath();
      x.moveTo(0, -L);
      x.lineTo(wdt, -L * 0.16);
      x.lineTo(wdt * 0.55, tail);
      x.lineTo(-wdt * 0.55, tail);
      x.lineTo(-wdt, -L * 0.16);
      x.closePath();
      x.fill();
      x.restore();
    }
    x.save();
    x.translate(cx, cy);
    x.rotate(hourA);
    dauphine(x, R * 0.52, R * 0.042, R * 0.1, 'steel');
    x.restore();
    x.save();
    x.translate(cx, cy);
    x.rotate(minA);
    dauphine(x, R * 0.83, R * 0.032, R * 0.12, 'steel');
    x.restore();
    // centre cap
    const cg = x.createRadialGradient(cx - R * 0.01, cy - R * 0.01, 0, cx, cy, R * 0.028);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.6, '#a7aeb6');
    cg.addColorStop(1, '#3c4147');
    x.fillStyle = cg;
    x.beginPath();
    x.arc(cx, cy, R * 0.026, 0, TAU);
    x.fill();
    // small seconds on the fourth wheel arbor: blued needle
    const [fx, fy] = S.P(G.fourth);
    x.save();
    x.translate(fx + R * 0.004, fy + R * 0.008);
    x.rotate(a.sec);
    x.strokeStyle = 'rgba(0,0,0,0.4)';
    x.lineWidth = R * 0.006;
    x.beginPath();
    x.moveTo(0, R * 0.04);
    x.lineTo(0, -R * 0.135);
    x.stroke();
    x.restore();
    x.save();
    x.translate(fx, fy);
    x.rotate(a.sec);
    x.strokeStyle = '#2f55c4';
    x.lineWidth = R * 0.0055;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(0, R * 0.04);
    x.lineTo(0, -R * 0.135);
    x.stroke();
    x.fillStyle = '#2f55c4';
    x.beginPath();
    x.arc(0, 0, R * 0.012, 0, TAU);
    x.fill();
    x.beginPath();
    x.arc(0, R * 0.03, R * 0.01, 0, TAU);
    x.lineWidth = R * 0.004;
    x.stroke();
    x.restore();
    void t;
  }

  /* --------------------------------------------------------------- frame */

  function hairspring(phi) {
    const { R } = S;
    const [bx, by] = S.P(G.balance);
    const ri = R * 0.022;
    const ro = R * 0.105;
    const N = 11;
    const th0 = G.u + Math.PI * 0.85;
    const x = ctx;
    x.beginPath();
    const steps = 520;
    for (let i = 0; i <= steps; i++) {
      const sN = i / steps;
      const r = ri + (ro - ri) * sN;
      const a = th0 - TAU * N * (1 - sN) + phi * (1 - sN) * 0.5;
      const px = bx + Math.cos(a) * r;
      const py = by + Math.sin(a) * r;
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    }
    // the outer terminal runs to the stud
    const ae = th0;
    x.lineTo(bx + Math.cos(ae + 0.25) * ro * 1.08, by + Math.sin(ae + 0.25) * ro * 1.08);
    x.strokeStyle = 'rgba(0,0,0,0.35)';
    x.lineWidth = R * 0.0042;
    x.stroke();
    x.strokeStyle = '#4a6fd6';
    x.lineWidth = R * 0.0026;
    x.stroke();
    // stud
    x.fillStyle = '#c3c8ce';
    x.beginPath();
    x.arc(bx + Math.cos(ae + 0.25) * ro * 1.1, by + Math.sin(ae + 0.25) * ro * 1.1, R * 0.007, 0, TAU);
    x.fill();
    // collet
    x.fillStyle = '#d8dce1';
    x.beginPath();
    x.arc(bx, by, ri * 1.05, 0, TAU);
    x.fill();
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    // beats since local midnight drive everything, so all parts stay in phase
    const beats = t.hour * 3600 * BEATS;
    const k = Math.floor(beats);
    const f = beats - k;
    const stepE = f < 0.09 ? ease.outBack(f / 0.09, 2.2) : 1;
    const stepped = (k + stepE) / BEATS; // seconds since midnight, stepping 5×/s
    const th4 = (TAU * stepped) / 60;
    const thC = (TAU * stepped) / 3600;
    const th3 = (-th4 * 10) / 75;
    const thB = (-thC * 12) / 84;
    const thE = -th4 * 10;
    const thMW = (-thC * 12) / 36;
    const thH = thC / 12;
    const phi = AMP * Math.sin(Math.PI * beats);
    const side = k % 2 ? 1 : -1;
    const sw = clamp(f / 0.07, 0, 1);
    const fork = 0.11 * (-side + 2 * side * ease.inOutCubic(sw));

    x.drawImage(S.under.canvas, 0, 0, S.w, S.h);
    const at = (sp, q, rot) => {
      const [px, py] = S.P(q);
      x.save();
      x.translate(px, py);
      x.rotate(rot);
      x.drawImage(sp.canvas, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
      x.restore();
    };
    at(S.barrel, G.barrel, thB);
    at(S.center, G.center, thC);
    at(S.third, G.third, th3);
    at(S.fourth, G.fourth, th4);
    at(S.escape, G.escape, thE);
    at(S.pallet, G.pallet, G.u + fork);
    // balance with a touch of motion blur
    const vel = Math.abs(Math.cos(Math.PI * beats));
    const ghosts = vel > 0.25 ? 3 : 1;
    for (let i = ghosts - 1; i >= 0; i--) {
      const ph = AMP * Math.sin(Math.PI * (beats - i * 0.022));
      x.globalAlpha = i === 0 ? 1 : 0.28;
      at(S.balance, G.balance, ph);
    }
    x.globalAlpha = 1;
    hairspring(phi);

    x.drawImage(S.over.canvas, 0, 0, S.w, S.h);
    at(S.hourW, G.center, thH);
    at(S.minW, G.minW, thMW);
    at(S.cannon, G.center, thC);
    drawHands(t, { hour: thH, minute: thC, sec: th4 });
    x.drawImage(S.glass.canvas, 0, 0, S.w, S.h);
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
