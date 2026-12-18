// Chronograph — a steel racing chronograph, and a working one. The pusher at two
// starts and stops it; the one at four sends the hands flying back to zero (only when
// stopped, as on the real thing); the one at ten works the split-seconds hand: press
// it while the chronograph runs and the blued hand stops to hold the lap, press again
// and it catches up. Central chronograph seconds in 1/8-second steps (28,800 vph), a
// 30-minute counter that jumps at each full minute, a 12-hour counter, running small
// seconds, a tachymeter on the black bezel. Rally strap on carbon fibre.
import { layer, surface, grain, roundRect, TAU, SANS, CONDENSED, ease } from '../lib/canvas.js';
import { bezelRing } from '../lib/gears.js';

const deg = (d) => (d * Math.PI) / 180;
const PUSHERS = [
  { id: 'start', ang: deg(-30) }, // two o'clock
  { id: 'reset', ang: deg(30) }, // four o'clock
  { id: 'split', ang: deg(-150) }, // ten o'clock
];
const RED = '#d4261c';
const TACHY_MAJOR = [500, 400, 300, 250, 200, 180, 160, 140, 120, 110, 100, 90, 80, 75, 70, 65, 60];

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  const fx = env.fx;
  let S = null;

  // what the hands are doing beyond following the stopwatch
  let lastE = 0;
  let fly = null; // flyback to zero: { a: [sec, min, hr, split], t0 }
  let split = null; // the split hand held at a lap: { v, auto, until }
  let catchUp = null; // the split hand rejoining: { from, t0 }
  let lastAngles = [0, 0, 0];
  let lapCount = fx.swLaps().length;
  let ownLap = false;
  const pressedAt = {};

  /* ------------------------------------------------------------- input */

  function local(e) {
    const r = root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function hit(p) {
    if (!S) return null;
    for (const b of S.pushers) if (Math.hypot(p.x - b.hx, p.y - b.hy) < b.hr) return b.id;
    return null;
  }

  function press(id) {
    const now = performance.now();
    pressedAt[id] = now;
    if (fx.ringing()) fx.dismiss();
    if (id === 'start') fx.swToggle();
    else if (id === 'reset') {
      if (!fx.swRunning()) fx.swReset(); // blocked while running, as on a real chronograph
    } else if (id === 'split') {
      if (split) {
        catchUp = { from: splitAngle(now), t0: now };
        split = null;
      } else if (fx.swRunning()) {
        ownLap = true;
        fx.swLap();
        split = { v: fx.swLastLap(), auto: false };
      }
    }
  }

  root.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const id = hit(local(e));
    if (id) press(id);
  });
  root.addEventListener('pointermove', (e) => {
    root.style.cursor = hit(local(e)) ? 'pointer' : '';
  });

  /* ------------------------------------------------------------- build */

  function build(w, h, dpr) {
    const portrait = w / h < 0.9;
    const Rc = portrait ? Math.min(w * 0.4, h * 0.3) : Math.min(h * 0.4, w * 0.3);
    const R = Rc * 0.76; // the dial
    const cx = w / 2;
    const cy = h / 2;
    const s = { w, h, dpr, Rc, R, cx, cy };
    const back = surface(w, h, dpr);
    const x = back.ctx;

    carbon(x, w, h, dpr, Math.max(5, Math.min(w, h) * 0.011));
    const vg = x.createRadialGradient(cx, cy, Rc * 0.6, cx, cy, Math.hypot(w, h) * 0.6);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.7)');
    x.fillStyle = vg;
    x.fillRect(0, 0, w, h);

    strap(x, s, -1);
    strap(x, s, 1);
    lugs(x, s);

    // pusher tubes and the crown, under the case's shadow
    for (const p of PUSHERS) {
      x.save();
      x.translate(cx, cy);
      x.rotate(p.ang);
      steelBar(x, Rc * 0.95, -Rc * 0.042, Rc * 0.14, Rc * 0.084, true);
      x.restore();
    }
    crown(x, s);

    // the case
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.8)';
    x.shadowBlur = Rc * 0.1 * dpr;
    x.shadowOffsetY = Rc * 0.04 * dpr;
    x.fillStyle = '#6a7077';
    x.beginPath();
    x.arc(cx, cy, Rc, 0, TAU);
    x.fill();
    x.restore();
    bezelRing(x, cx, cy, Rc * 0.94, Rc, 'steel', -0.8);
    tachymeter(x, s);
    bezelRing(x, cx, cy, R * 1.0, Rc * 0.8, 'steel', 2.2);

    dial(x, s);

    // pusher sprites (drawn each frame, so they can be pressed in)
    s.pushers = PUSHERS.map((p) => {
      const hx = cx + Math.cos(p.ang) * Rc * 1.15;
      const hy = cy + Math.sin(p.ang) * Rc * 1.15;
      return { ...p, hx, hy, hr: Math.max(Rc * 0.16, 24) };
    });

    // the domed sapphire
    const front = surface(w, h, dpr);
    const f = front.ctx;
    f.save();
    f.beginPath();
    f.arc(cx, cy, Rc * 0.8, 0, TAU);
    f.clip();
    const rg = f.createLinearGradient(cx - R, cy - R, cx + R * 0.2, cy + R * 0.4);
    rg.addColorStop(0, 'rgba(255,255,255,0.2)');
    rg.addColorStop(0.45, 'rgba(255,255,255,0.03)');
    rg.addColorStop(0.46, 'rgba(255,255,255,0)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    f.fillStyle = rg;
    f.beginPath();
    f.ellipse(cx - R * 0.25, cy - R * 0.3, R * 0.95, R * 0.7, -0.6, 0, TAU);
    f.fill();
    const edge = f.createRadialGradient(cx, cy, R * 0.9, cx, cy, Rc * 0.8);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,0.25)');
    f.fillStyle = edge;
    f.fillRect(cx - Rc, cy - Rc, Rc * 2, Rc * 2);
    f.restore();
    s.back = back;
    s.front = front;
    s.hands = handPaths(R);
    return s;
  }

  // 2×2 twill carbon fibre: each tow a little cylinder of light
  function carbon(x, w, h, dpr, cell) {
    const n = Math.max(2, Math.round(cell * dpr));
    const tile = surface(n * 4, n * 4, 1);
    const t = tile.ctx;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const horiz = ((r + c) >> 1) % 2 === 0; // twill: diagonal runs of two
        const g = horiz ? t.createLinearGradient(0, r * n, 0, (r + 1) * n) : t.createLinearGradient(c * n, 0, (c + 1) * n, 0);
        g.addColorStop(0, '#0b0c0d');
        g.addColorStop(0.45, horiz ? '#2c2f33' : '#202326');
        g.addColorStop(0.6, horiz ? '#25282b' : '#1a1c1f');
        g.addColorStop(1, '#090a0b');
        t.fillStyle = g;
        t.fillRect(c * n, r * n, n, n);
      }
    }
    const pat = x.createPattern(tile.canvas, 'repeat');
    if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(1 / dpr));
    x.fillStyle = pat;
    x.fillRect(0, 0, w, h);
    // a broad sheen across the weave
    const sh = x.createLinearGradient(0, 0, w, h);
    sh.addColorStop(0, 'rgba(255,255,255,0.07)');
    sh.addColorStop(0.4, 'rgba(255,255,255,0)');
    sh.addColorStop(0.7, 'rgba(255,255,255,0.04)');
    sh.addColorStop(1, 'rgba(0,0,0,0.2)');
    x.fillStyle = sh;
    x.fillRect(0, 0, w, h);
  }

  function strap(x, s, dir) {
    const { cx, cy, Rc, h, dpr } = s;
    const sw = Rc * 0.66;
    const y0 = dir < 0 ? 0 : cy + Rc * 0.9;
    const y1 = dir < 0 ? cy - Rc * 0.9 : h;
    if (y1 <= y0) return;
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = Rc * 0.06 * dpr;
    const g = x.createLinearGradient(cx - sw / 2, 0, cx + sw / 2, 0);
    g.addColorStop(0, '#0c0c0d');
    g.addColorStop(0.08, '#232325');
    g.addColorStop(0.5, '#1b1b1d');
    g.addColorStop(0.92, '#232325');
    g.addColorStop(1, '#0c0c0d');
    x.fillStyle = g;
    x.fillRect(cx - sw / 2, y0, sw, y1 - y0);
    x.restore();
    x.save();
    x.beginPath();
    x.rect(cx - sw / 2, y0, sw, y1 - y0);
    x.clip();
    grain(x, cx - sw / 2, y0, sw, y1 - y0, 0.18, 'overlay', dir < 0 ? 3 : 4);
    // the rally holes, in pairs, running away from the case
    const step = Rc * 0.13;
    const hr = Rc * 0.034;
    const start = dir < 0 ? cy - Rc * 1.32 : cy + Rc * 1.32;
    for (let k = 0; ; k++) {
      const yy = start + dir * k * step;
      if (yy < y0 - hr || yy > y1 + hr) break;
      for (const sx of [-1, 1]) {
        const hx = cx + sx * sw * 0.17;
        x.fillStyle = '#9a1d16';
        x.beginPath();
        x.arc(hx, yy, hr, 0, TAU);
        x.fill();
        const hg = x.createRadialGradient(hx, yy - hr * 0.3, hr * 0.2, hx, yy, hr);
        hg.addColorStop(0, 'rgba(0,0,0,0.1)');
        hg.addColorStop(1, 'rgba(0,0,0,0.65)');
        x.fillStyle = hg;
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.12)';
        x.lineWidth = Math.max(0.5, hr * 0.15);
        x.beginPath();
        x.arc(hx, yy, hr * 1.05, deg(20), deg(160));
        x.stroke();
      }
    }
    // contrast stitching down both edges
    x.strokeStyle = 'rgba(220,48,36,0.85)';
    x.lineWidth = Math.max(0.8, Rc * 0.008);
    x.setLineDash([Rc * 0.03, Rc * 0.022]);
    for (const sx of [-1, 1]) {
      x.beginPath();
      x.moveTo(cx + sx * sw * 0.42, y0);
      x.lineTo(cx + sx * sw * 0.42, y1);
      x.stroke();
    }
    x.setLineDash([]);
    x.restore();
  }

  function lugs(x, s) {
    const { cx, cy, Rc, dpr } = s;
    for (const sy of [-1, 1]) {
      for (const sx of [-1, 1]) {
        x.save();
        x.translate(cx, cy);
        x.scale(sx, sy);
        const p = new Path2D();
        p.moveTo(Rc * 0.58, -Rc * 0.74);
        p.bezierCurveTo(Rc * 0.56, -Rc * 0.92, Rc * 0.5, -Rc * 1.04, Rc * 0.47, -Rc * 1.17);
        p.quadraticCurveTo(Rc * 0.4, -Rc * 1.21, Rc * 0.33, -Rc * 1.17);
        p.bezierCurveTo(Rc * 0.33, -Rc * 1.06, Rc * 0.31, -Rc * 0.99, Rc * 0.26, -Rc * 0.92);
        p.closePath();
        x.shadowColor = 'rgba(0,0,0,0.65)';
        x.shadowBlur = Rc * 0.05 * dpr;
        const lg = x.createLinearGradient(Rc * 0.32, 0, Rc * 0.6, 0);
        lg.addColorStop(0, '#5a6067');
        lg.addColorStop(0.3, '#eef1f4');
        lg.addColorStop(0.55, '#9aa1a9');
        lg.addColorStop(1, '#3e4349');
        x.fillStyle = lg;
        x.fill(p);
        x.shadowColor = 'transparent';
        // a polished chamfer along the outer edge
        x.strokeStyle = 'rgba(255,255,255,0.5)';
        x.lineWidth = Math.max(0.6, Rc * 0.008);
        x.beginPath();
        x.moveTo(Rc * 0.565, -Rc * 0.8);
        x.bezierCurveTo(Rc * 0.55, -Rc * 0.94, Rc * 0.5, -Rc * 1.04, Rc * 0.465, -Rc * 1.16);
        x.stroke();
        x.restore();
      }
    }
  }

  // a turned steel cylinder along +x, lit from above
  function steelBar(x, x0, y0, len, th, dark = false) {
    const g = x.createLinearGradient(0, y0, 0, y0 + th);
    g.addColorStop(0, dark ? '#3a3f45' : '#4d535a');
    g.addColorStop(0.3, '#f4f6f8');
    g.addColorStop(0.55, '#a3aab2');
    g.addColorStop(1, '#30353a');
    x.fillStyle = g;
    x.beginPath();
    roundRect(x, x0, y0, len, th, th * 0.18);
    x.fill();
  }

  function crown(x, s) {
    const { cx, cy, Rc } = s;
    x.save();
    x.translate(cx, cy);
    steelBar(x, Rc * 0.95, -Rc * 0.05, Rc * 0.1, Rc * 0.1, true);
    const x0 = Rc * 1.03;
    const cw = Rc * 0.11;
    const ch = Rc * 0.24;
    steelBar(x, x0, -ch / 2, cw, ch);
    // knurling
    x.strokeStyle = 'rgba(20,24,28,0.45)';
    x.lineWidth = Math.max(0.5, Rc * 0.005);
    for (let i = 1; i < 18; i++) {
      const yy = -ch / 2 + (ch * i) / 18;
      x.beginPath();
      x.moveTo(x0 + cw * 0.08, yy);
      x.lineTo(x0 + cw * 0.92, yy);
      x.stroke();
    }
    x.restore();
  }

  function tachymeter(x, s) {
    const { cx, cy, Rc, R } = s;
    const r0 = Rc * 0.8;
    const r1 = Rc * 0.945;
    // black anodised insert
    const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
    g.addColorStop(0, '#0d0e10');
    g.addColorStop(0.5, '#1c1e21');
    g.addColorStop(1, '#0a0b0c');
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, r1, 0, TAU);
    x.arc(cx, cy, r0, 0, TAU, true);
    x.fill('evenodd');
    if (x.createConicGradient) {
      const cg = x.createConicGradient(-0.9, cx, cy);
      cg.addColorStop(0, 'rgba(255,255,255,0.09)');
      cg.addColorStop(0.25, 'rgba(255,255,255,0)');
      cg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
      cg.addColorStop(0.75, 'rgba(255,255,255,0)');
      cg.addColorStop(1, 'rgba(255,255,255,0.09)');
      x.fillStyle = cg;
      x.beginPath();
      x.arc(cx, cy, r1, 0, TAU);
      x.arc(cx, cy, r0, 0, TAU, true);
      x.fill('evenodd');
    }
    const at = (v) => (3600 / v / 60) * TAU - Math.PI / 2;
    x.strokeStyle = '#eeeae0';
    x.fillStyle = '#eeeae0';
    // minor graduations
    const minor = [];
    for (let v = 60; v < 100; v += 5) minor.push(v);
    for (let v = 100; v < 200; v += 10) minor.push(v);
    for (let v = 200; v < 300; v += 25) minor.push(v);
    for (let v = 300; v <= 500; v += 50) minor.push(v);
    for (const v of minor) {
      const a = at(v);
      x.lineWidth = Math.max(0.5, Rc * 0.005);
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r0 * 1.005, cy + Math.sin(a) * r0 * 1.005);
      x.lineTo(cx + Math.cos(a) * (r0 + Rc * 0.028), cy + Math.sin(a) * (r0 + Rc * 0.028));
      x.stroke();
    }
    x.font = `600 ${Rc * 0.056}px ${CONDENSED}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    for (const v of TACHY_MAJOR) {
      const a = at(v);
      x.lineWidth = Math.max(0.8, Rc * 0.009);
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r0 * 1.005, cy + Math.sin(a) * r0 * 1.005);
      x.lineTo(cx + Math.cos(a) * (r0 + Rc * 0.04), cy + Math.sin(a) * (r0 + Rc * 0.04));
      x.stroke();
      x.save();
      x.translate(cx + Math.cos(a) * (r0 + Rc * 0.085), cy + Math.sin(a) * (r0 + Rc * 0.085));
      x.rotate(a + Math.PI / 2);
      x.fillText(String(v), 0, 0);
      x.restore();
    }
    // the unused arc before 500 carries the name of the scale
    arcText(x, cx, cy, r0 + Rc * 0.075, deg(-90 + 21), 'TACHYMETER', Rc * 0.05, '600', SANS, 0.25);
    void R;
  }

  function arcText(x, cx, cy, r, mid, text, size, weight, face, track = 0.15) {
    x.save();
    x.font = `${weight} ${size}px ${face}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const widths = [...text].map((ch) => x.measureText(ch).width + size * track);
    const total = widths.reduce((a, b) => a + b, 0);
    let a = mid - total / r / 2;
    [...text].forEach((ch, i) => {
      const aa = a + widths[i] / r / 2;
      x.save();
      x.translate(cx + Math.cos(aa) * r, cy + Math.sin(aa) * r);
      x.rotate(aa + Math.PI / 2);
      x.fillText(ch, 0, 0);
      x.restore();
      a += widths[i] / r;
    });
    x.restore();
  }

  function dial(x, s) {
    const { cx, cy, R, dpr } = s;
    // opaline silver-white
    const dg = x.createRadialGradient(cx - R * 0.3, cy - R * 0.35, 0, cx, cy, R);
    dg.addColorStop(0, '#f8f6f0');
    dg.addColorStop(0.7, '#e6e3db');
    dg.addColorStop(1, '#cfccc3');
    x.fillStyle = dg;
    x.beginPath();
    x.arc(cx, cy, R, 0, TAU);
    x.fill();
    x.save();
    x.beginPath();
    x.arc(cx, cy, R, 0, TAU);
    x.clip();
    grain(x, cx - R, cy - R, R * 2, R * 2, 0.09, 'overlay', 17);
    // inner shadow under the flange
    const ish = x.createRadialGradient(cx, cy, R * 0.9, cx, cy, R);
    ish.addColorStop(0, 'rgba(0,0,0,0)');
    ish.addColorStop(1, 'rgba(0,0,0,0.28)');
    x.fillStyle = ish;
    x.fillRect(cx - R, cy - R, R * 2, R * 2);
    x.restore();

    // chronograph track: quarter seconds, seconds, fives
    x.strokeStyle = '#1a1b1d';
    for (let i = 0; i < 240; i++) {
      const a = (i / 240) * TAU - Math.PI / 2;
      const big = i % 20 === 0;
      const sec = i % 4 === 0;
      const r0 = R * (big ? 0.885 : sec ? 0.915 : 0.935);
      x.lineWidth = Math.max(0.4, R * (big ? 0.008 : sec ? 0.005 : 0.0028));
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      x.lineTo(cx + Math.cos(a) * R * 0.965, cy + Math.sin(a) * R * 0.965);
      x.stroke();
    }
    x.lineWidth = Math.max(0.4, R * 0.003);
    x.beginPath();
    x.arc(cx, cy, R * 0.965, 0, TAU);
    x.stroke();

    // the counters
    const rs = R * 0.24;
    const subs = [
      { k: 'min', x: cx + R * 0.47, y: cy, n: 30, major: 5, labels: [10, 20, 30], minor: 1 },
      { k: 'hr', x: cx, y: cy + R * 0.47, n: 12, major: 3, labels: [3, 6, 9, 12], minor: 2 },
      { k: 'sec', x: cx - R * 0.47, y: cy, n: 60, major: 5, labels: [20, 40, 60], minor: 1 },
    ];
    s.subs = subs;
    s.rs = rs;
    for (const sd of subs) subdial(x, sd, rs, dpr);

    // applied indices: steel batons with luminous inlays
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      const atSub = i === 3 || i === 6 || i === 9;
      const r0 = R * (atSub ? 0.76 : 0.7);
      const r1 = R * 0.86;
      const bw = R * (i === 0 ? 0.03 : 0.036);
      const offs = i === 0 ? [-bw * 0.85, bw * 0.85] : [0];
      for (const o of offs) {
        x.save();
        x.translate(cx, cy);
        x.rotate(a + Math.PI / 2);
        x.translate(o, 0);
        x.fillStyle = 'rgba(0,0,0,0.3)';
        x.fillRect(-bw / 2 + R * 0.006, -r1 + R * 0.01, bw, r1 - r0);
        const g = x.createLinearGradient(-bw / 2, 0, bw / 2, 0);
        g.addColorStop(0, '#f7f9fb');
        g.addColorStop(0.5, '#c3c8ce');
        g.addColorStop(0.51, '#7d848c');
        g.addColorStop(1, '#4a5057');
        x.fillStyle = g;
        x.fillRect(-bw / 2, -r1, bw, r1 - r0);
        x.fillStyle = '#ebe6cf';
        x.fillRect(-bw * 0.24, -r1 + bw * 0.25, bw * 0.48, r1 - r0 - bw * 0.5);
        x.restore();
      }
    }

    // printing
    x.fillStyle = '#18191b';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `600 ${R * 0.058}px ${SANS}`;
    spaced(x, 'CHRONOGRAPH', cx, cy - R * 0.4, R * 0.016);
    x.fillStyle = RED;
    x.font = `600 ${R * 0.038}px ${SANS}`;
    spaced(x, 'SPLIT-SECONDS', cx, cy - R * 0.31, R * 0.01);
    // either side of the six
    x.fillStyle = 'rgba(24,25,27,0.65)';
    x.font = `500 ${R * 0.03}px ${SANS}`;
    spaced(x, '28,800 A/H', cx - R * 0.19, cy + R * 0.8, R * 0.005);
    spaced(x, 'COLUMN WHEEL', cx + R * 0.19, cy + R * 0.8, R * 0.005);
  }

  function spaced(x, text, px, py, track) {
    const widths = [...text].map((ch) => x.measureText(ch).width + track);
    const total = widths.reduce((a, b) => a + b, 0) - track;
    let xx = px - total / 2;
    const align = x.textAlign;
    x.textAlign = 'left';
    [...text].forEach((ch, i) => {
      x.fillText(ch, xx, py);
      xx += widths[i];
    });
    x.textAlign = align;
  }

  function subdial(x, sd, rs, dpr) {
    const { x: sx, y: sy } = sd;
    // the recess: black, snailed with fine concentric grooves
    x.save();
    x.beginPath();
    x.arc(sx, sy, rs, 0, TAU);
    x.clip();
    const g = x.createRadialGradient(sx - rs * 0.3, sy - rs * 0.3, 0, sx, sy, rs);
    g.addColorStop(0, '#26282b');
    g.addColorStop(1, '#0c0d0e');
    x.fillStyle = g;
    x.fillRect(sx - rs, sy - rs, rs * 2, rs * 2);
    const step = Math.max(1.2 / dpr, rs * 0.022);
    for (let r = step; r < rs; r += step) {
      x.strokeStyle = `rgba(255,255,255,${0.035 + 0.03 * Math.sin(r * 3.1)})`;
      x.lineWidth = step * 0.5;
      x.beginPath();
      x.arc(sx, sy, r, 0, TAU);
      x.stroke();
    }
    // light falls into the recess from the top left
    const sh = x.createLinearGradient(sx - rs, sy - rs, sx + rs, sy + rs);
    sh.addColorStop(0, 'rgba(0,0,0,0.5)');
    sh.addColorStop(0.3, 'rgba(0,0,0,0)');
    sh.addColorStop(0.8, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(255,255,255,0.12)');
    x.fillStyle = sh;
    x.fillRect(sx - rs, sy - rs, rs * 2, rs * 2);
    x.restore();
    bezelRing(x, sx, sy, rs, rs * 1.07, 'steel', 2.4);
    // scale
    x.strokeStyle = '#eceae3';
    x.fillStyle = '#eceae3';
    const ticks = sd.n * (sd.minor === 2 ? 2 : 1);
    for (let i = 0; i < ticks; i++) {
      const v = i / (sd.minor === 2 ? 2 : 1);
      const a = (i / ticks) * TAU - Math.PI / 2;
      const big = Number.isInteger(v) && v % sd.major === 0;
      const mid = Number.isInteger(v);
      const r0 = rs * (big ? 0.74 : mid ? 0.82 : 0.87);
      x.lineWidth = Math.max(0.5, rs * (big ? 0.03 : 0.014));
      x.beginPath();
      x.moveTo(sx + Math.cos(a) * r0, sy + Math.sin(a) * r0);
      x.lineTo(sx + Math.cos(a) * rs * 0.95, sy + Math.sin(a) * rs * 0.95);
      x.stroke();
    }
    x.font = `600 ${rs * 0.24}px ${CONDENSED}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    for (const v of sd.labels) {
      const a = ((v % sd.n) / sd.n) * TAU - Math.PI / 2;
      x.fillText(String(v), sx + Math.cos(a) * rs * 0.53, sy + Math.sin(a) * rs * 0.53 + rs * 0.01);
    }
  }

  /* ------------------------------------------------------------- hands */

  // Paths pointing up (−y) from the pivot at the origin.
  function handPaths(R) {
    const sword = (len, wd, tail) => {
      const p = new Path2D();
      p.moveTo(0, -len);
      p.lineTo(wd * 0.5, -len + wd * 1.4);
      p.lineTo(wd * 0.5, tail);
      p.lineTo(-wd * 0.5, tail);
      p.lineTo(-wd * 0.5, -len + wd * 1.4);
      p.closePath();
      p.moveTo(wd * 0.9, 0);
      p.arc(0, 0, wd * 0.9, 0, TAU);
      return p;
    };
    const lume = (len, wd, from) => {
      const p = new Path2D();
      p.moveTo(0, -len + wd * 0.5);
      p.lineTo(wd * 0.22, -len + wd * 1.3);
      p.lineTo(wd * 0.22, -from);
      p.lineTo(-wd * 0.22, -from);
      p.lineTo(-wd * 0.22, -len + wd * 1.3);
      p.closePath();
      return p;
    };
    const needle = (len, wd, tail, weight, ring) => {
      const p = new Path2D();
      p.moveTo(0, -len);
      p.lineTo(wd * 0.5, -len + wd * 6);
      p.lineTo(wd * 0.5, tail);
      p.lineTo(-wd * 0.5, tail);
      p.lineTo(-wd * 0.5, -len + wd * 6);
      p.closePath();
      p.moveTo(weight, ring);
      p.arc(0, ring, weight, 0, TAU);
      p.moveTo(wd * 2.2, 0);
      p.arc(0, 0, wd * 2.2, 0, TAU);
      return p;
    };
    const small = (len, wd) => {
      const p = new Path2D();
      p.moveTo(0, -len);
      p.lineTo(wd * 0.5, -len + wd * 2);
      p.lineTo(wd * 0.5, len * 0.22);
      p.lineTo(-wd * 0.5, len * 0.22);
      p.lineTo(-wd * 0.5, -len + wd * 2);
      p.closePath();
      p.moveTo(wd * 1.6, 0);
      p.arc(0, 0, wd * 1.6, 0, TAU);
      return p;
    };
    return {
      hour: sword(R * 0.5, R * 0.062, R * 0.1),
      hourLume: lume(R * 0.5, R * 0.062, R * 0.14),
      min: sword(R * 0.82, R * 0.048, R * 0.12),
      minLume: lume(R * 0.82, R * 0.048, R * 0.16),
      chrono: needle(R * 0.95, R * 0.013, R * 0.24, R * 0.034, R * 0.17),
      split: needle(R * 0.93, R * 0.009, R * 0.2, R * 0.026, R * 0.17),
      sub: small(R * 0.2, R * 0.016),
    };
  }

  function drawHand(x, px, py, ang, path, paint, lift) {
    const R = S.R;
    x.save();
    x.translate(px + R * 0.006 * lift, py + R * 0.012 * lift);
    x.rotate(ang);
    x.fillStyle = `rgba(0,0,0,${0.18 + lift * 0.06})`;
    x.fill(path);
    x.restore();
    x.save();
    x.translate(px, py);
    x.rotate(ang);
    paint(x, path);
    x.restore();
  }

  // polished steel, faceted down its length: light on one side, shade on the other
  function steelPaint(wd, lumePath) {
    return (x, path) => {
      const g = x.createLinearGradient(-wd / 2, 0, wd / 2, 0);
      g.addColorStop(0, '#f5f7f9');
      g.addColorStop(0.5, '#c0c6cc');
      g.addColorStop(0.5, '#6c737b');
      g.addColorStop(1, '#3d4248');
      x.fillStyle = g;
      x.fill(path);
      if (lumePath) {
        x.fillStyle = '#ece7cf';
        x.fill(lumePath);
      }
    };
  }

  const solid = (color) => (x, path) => {
    x.fillStyle = color;
    x.fill(path);
  };

  /* ------------------------------------------------------------- frame */

  // where the split hand points now
  function splitAngle(now) {
    const e = fx.swElapsed();
    const chronoA = chronoAngle(e);
    if (fly) return flyAngle(now, 3);
    if (split) return chronoAngle(split.v);
    if (catchUp) {
      const k = Math.min(1, (now - catchUp.t0) / 90);
      let d = chronoA - catchUp.from;
      if (d < 0) d += TAU;
      return catchUp.from + d * ease.outCubic(k);
    }
    return chronoA;
  }

  function chronoAngle(e) {
    const q = Math.floor(e / 125) * 125; // eight steps a second
    return ((q % 60000) / 60000) * TAU;
  }

  function flyAngle(now, i) {
    const k = Math.min(1, (now - fly.t0) / 260);
    return fly.a[i] * (1 - ease.outCubic(k));
  }

  function frame(t) {
    if (!S) return;
    const now = performance.now();
    const x = ctx;
    const { R, cx, cy, Rc } = S;
    const e = fx.swElapsed();

    // laps taken elsewhere (keyboard, panel) still stop the split hand, for a while
    const laps = fx.swLaps().length;
    if (laps > lapCount && !ownLap && fx.swRunning()) split = { v: fx.swLastLap(), auto: true, until: now + 5000 };
    lapCount = laps;
    ownLap = false;
    if (split?.auto && now > split.until) {
      catchUp = { from: chronoAngle(split.v), t0: now };
      split = null;
    }
    if (catchUp && now - catchUp.t0 > 90) catchUp = null;

    // counters
    const minE = Math.floor(e / 60000);
    let minV = minE % 30;
    const intoMin = e % 60000;
    if (minE > 0 && intoMin < 140) minV = (minE - 1) % 30 + ease.outCubic(intoMin / 140); // the jump
    let a = [chronoAngle(e), (minV / 30) * TAU, (((e / 3600000) % 12) / 12) * TAU];

    // back to zero: remember where the hands were and fly them home
    if (e === 0 && lastE > 0) {
      fly = { a: [...lastAngles, split ? chronoAngle(split.v) : lastAngles[0]], t0: now };
      split = null;
      catchUp = null;
    }
    lastE = e;
    if (fly) {
      if (now - fly.t0 > 260) fly = null;
      else a = [flyAngle(now, 0), flyAngle(now, 1), flyAngle(now, 2)];
    }
    lastAngles = a;
    const sa = splitAngle(now);

    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);

    // pushers: pressed in for a moment
    for (const p of S.pushers) {
      const k = Math.min(1, (now - (pressedAt[p.id] || -1e9)) / 220);
      const push = k < 1 ? Rc * 0.035 * (1 - ease.outCubic(k)) : 0;
      x.save();
      x.translate(cx, cy);
      x.rotate(p.ang);
      const x0 = Rc * 1.075 - push;
      steelBar(x, x0, -Rc * 0.07, Rc * 0.12, Rc * 0.14);
      x.fillStyle = 'rgba(255,255,255,0.3)';
      x.fillRect(x0 + Rc * 0.112, -Rc * 0.055, Rc * 0.006, Rc * 0.11);
      x.strokeStyle = 'rgba(20,24,28,0.35)';
      x.lineWidth = Math.max(0.5, Rc * 0.004);
      x.beginPath();
      x.moveTo(x0 + Rc * 0.03, -Rc * 0.068);
      x.lineTo(x0 + Rc * 0.03, Rc * 0.068);
      x.stroke();
      x.restore();
    }

    // counters' hands
    const [mS, hS, sS] = [S.subs[0], S.subs[1], S.subs[2]];
    const smallSec = (Math.floor(t.sec * 8) / 8 / 60) * TAU;
    drawHand(x, mS.x, mS.y, a[1], S.hands.sub, solid('#f4f2ea'), 0.6);
    drawHand(x, hS.x, hS.y, a[2], S.hands.sub, solid('#f4f2ea'), 0.6);
    drawHand(x, sS.x, sS.y, smallSec, S.hands.sub, solid('#f4f2ea'), 0.6);
    for (const sd of S.subs) {
      x.fillStyle = '#cfd3d8';
      x.beginPath();
      x.arc(sd.x, sd.y, R * 0.017, 0, TAU);
      x.fill();
    }

    // time
    const secQ = Math.floor(t.sec * 8) / 8;
    drawHand(x, cx, cy, ((t.hour % 12) / 12) * TAU, S.hands.hour, steelPaint(R * 0.062, S.hands.hourLume), 1);
    drawHand(x, cx, cy, ((t.m + secQ / 60) / 60) * TAU, S.hands.min, steelPaint(R * 0.048, S.hands.minLume), 1.4);
    // the split hand lies under the chronograph hand and only shows when apart
    drawHand(x, cx, cy, sa, S.hands.split, solid('#2c4fa8'), 1.8);
    drawHand(x, cx, cy, a[0], S.hands.chrono, solid(RED), 2.1);
    const cg = x.createRadialGradient(cx - R * 0.008, cy - R * 0.01, 0, cx, cy, R * 0.03);
    cg.addColorStop(0, '#ff7a6e');
    cg.addColorStop(1, '#8a120b');
    x.fillStyle = cg;
    x.beginPath();
    x.arc(cx, cy, R * 0.022, 0, TAU);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.6)';
    x.beginPath();
    x.arc(cx - R * 0.006, cy - R * 0.007, R * 0.006, 0, TAU);
    x.fill();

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
