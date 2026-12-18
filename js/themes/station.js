// Station — a platform clock hanging from the iron truss of an old train shed, in front
// of the great glazed arch at dusk. It behaves like a slave clock driven by the
// master clock's impulse: the minute hand jumps once a minute and shivers as it
// lands, and the seconds hand sweeps round a little fast, then waits at twelve for
// the impulse. Below it, the enamel name board of the station (your time zone).
import { layer, surface, grain, roundRect, TAU, CONDENSED, ease } from '../lib/canvas.js';
import { bezelRing } from '../lib/gears.js';
import { makeRng } from '../lib/rng.js';
import { PLACE } from '../time.js';

const GREEN = '#1f4a3a';
const IRON = '#121614';

function stationName() {
  const tz = PLACE.tz || '';
  const city = tz.includes('/') ? tz.split('/').pop().replace(/_/g, ' ') : '';
  if (!city || /^(GMT|UTC|UCT|Universal|Zulu)/i.test(city)) return 'CENTRAL';
  return city.toUpperCase();
}

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const portrait = w / h < 0.85;
    const R = portrait ? Math.min(w * 0.4, h * 0.24) : Math.min(h * 0.3, w * 0.28);
    const cx = w / 2;
    const cy = portrait ? h * 0.42 : h * 0.47;
    const Rd = R * 0.84; // dial
    const s = { w, h, dpr, R, Rd, cx, cy, portrait };
    const back = surface(w, h, dpr);
    const x = back.ctx;
    const rng = makeRng(23);

    // the wall of the shed: soot-dark brick
    x.fillStyle = '#1b1514';
    x.fillRect(0, 0, w, h);
    const bh = Math.max(6, Math.min(w, h) * 0.018);
    const bw = bh * 2.6;
    for (let yy = 0, row = 0; yy < h; yy += bh, row++) {
      for (let xx = row % 2 ? -bw / 2 : 0; xx < w; xx += bw) {
        const v = rng.range(0.75, 1.15);
        x.fillStyle = `rgb(${Math.round(52 * v)},${Math.round(32 * v)},${Math.round(28 * v)})`;
        x.fillRect(xx + 1, yy + 1, bw - 2, bh - 2);
      }
    }
    grain(x, 0, 0, w, h, 0.16, 'overlay', 5);

    // the great arch: a semicircle over a tall rectangle, glazed
    const springY = portrait ? h * 0.52 : h * 0.8;
    const RA = Math.min(w * 0.47, springY * 0.94);
    const ax = w / 2;
    const arch = new Path2D();
    arch.moveTo(ax - RA, h + 2);
    arch.lineTo(ax - RA, springY);
    arch.arc(ax, springY, RA, Math.PI, TAU);
    arch.lineTo(ax + RA, h + 2);
    arch.closePath();
    x.save();
    x.clip(arch);
    // dusk
    const sky = x.createLinearGradient(0, springY - RA, 0, h);
    sky.addColorStop(0, '#0b1630');
    sky.addColorStop(0.35, '#22365e');
    sky.addColorStop(0.62, '#6a5a78');
    sky.addColorStop(0.8, '#d88a55');
    sky.addColorStop(1, '#f2b46a');
    x.fillStyle = sky;
    x.fillRect(0, 0, w, h);
    // a few early stars
    for (let i = 0; i < 60; i++) {
      const sx = ax + rng.range(-RA, RA);
      const sy = springY - RA + rng.range(0, RA * 0.6);
      x.fillStyle = `rgba(255,255,240,${rng.range(0.15, 0.6)})`;
      x.fillRect(sx, sy, rng.range(0.6, 1.4), rng.range(0.6, 1.4));
    }
    // the city beyond, and its windows
    const base = h;
    const horizon = Math.min(h, springY + (h - springY) * 0.55) - RA * 0.06;
    let bx = ax - RA;
    while (bx < ax + RA) {
      const bwid = rng.range(RA * 0.05, RA * 0.16);
      const bht = rng.range(RA * 0.04, RA * 0.3);
      x.fillStyle = '#17141f';
      x.fillRect(bx, horizon - bht, bwid + 1, base - horizon + bht);
      if (rng.next() < 0.3) x.fillRect(bx + bwid * 0.4, horizon - bht - RA * 0.06, bwid * 0.12, RA * 0.06); // a chimney
      for (let wy = horizon - bht + RA * 0.02; wy < base; wy += RA * 0.025) {
        for (let wx = bx + RA * 0.012; wx < bx + bwid - RA * 0.012; wx += RA * 0.02) {
          if (rng.next() < 0.18) {
            x.fillStyle = `rgba(255,${Math.round(rng.range(170, 215))},120,${rng.range(0.35, 0.85)})`;
            x.fillRect(wx, wy, RA * 0.008, RA * 0.011);
          }
        }
      }
      bx += bwid;
    }
    // haze over it
    const haze = x.createLinearGradient(0, horizon - RA * 0.3, 0, h);
    haze.addColorStop(0, 'rgba(240,170,110,0)');
    haze.addColorStop(1, 'rgba(240,170,110,0.25)');
    x.fillStyle = haze;
    x.fillRect(0, 0, w, h);
    // grimy glass, pane by pane
    grain(x, 0, 0, w, h, 0.12, 'overlay', 9);
    x.restore();

    // glazing bars
    const bar = Math.max(1.5, RA * 0.007);
    x.strokeStyle = IRON;
    x.lineCap = 'butt';
    x.lineWidth = bar;
    for (let k = 1; k < 18; k++) {
      const a = Math.PI + (k / 18) * Math.PI;
      x.beginPath();
      x.moveTo(ax + Math.cos(a) * RA * 0.26, springY + Math.sin(a) * RA * 0.26);
      x.lineTo(ax + Math.cos(a) * RA, springY + Math.sin(a) * RA);
      x.stroke();
    }
    for (const f of [0.26, 0.52, 0.76]) {
      x.lineWidth = f === 0.26 ? bar * 2.2 : bar * 1.2;
      x.beginPath();
      x.arc(ax, springY, RA * f, Math.PI, TAU);
      x.stroke();
    }
    x.lineWidth = bar;
    for (let k = 1; k < 6; k++) {
      const a = Math.PI + (k / 6) * Math.PI;
      x.beginPath();
      x.moveTo(ax, springY);
      x.lineTo(ax + Math.cos(a) * RA * 0.26, springY + Math.sin(a) * RA * 0.26);
      x.stroke();
    }
    // below the springing line: mullions and transoms
    x.lineWidth = bar * 1.3;
    x.beginPath();
    x.moveTo(ax - RA, springY);
    x.lineTo(ax + RA, springY);
    x.stroke();
    x.lineWidth = bar;
    for (let k = 1; k < 8; k++) {
      const xx = ax - RA + (k / 8) * RA * 2;
      x.beginPath();
      x.moveTo(xx, springY);
      x.lineTo(xx, h);
      x.stroke();
    }
    for (let yy = springY + RA * 0.22; yy < h; yy += RA * 0.22) {
      x.beginPath();
      x.moveTo(ax - RA, yy);
      x.lineTo(ax + RA, yy);
      x.stroke();
    }
    // the iron rib framing the arch, riveted
    x.lineWidth = RA * 0.035;
    x.strokeStyle = '#1d2420';
    x.beginPath();
    x.moveTo(ax - RA, h + 4);
    x.lineTo(ax - RA, springY);
    x.arc(ax, springY, RA, Math.PI, TAU);
    x.lineTo(ax + RA, h + 4);
    x.stroke();
    x.fillStyle = 'rgba(150,160,150,0.25)';
    for (let k = 0; k <= 48; k++) {
      const a = Math.PI + (k / 48) * Math.PI;
      x.beginPath();
      x.arc(ax + Math.cos(a) * RA, springY + Math.sin(a) * RA, RA * 0.005, 0, TAU);
      x.fill();
    }

    // the truss across the top, the clock's hanger and two lamps
    const gy = Math.max(0, cy - R * 2.05);
    const gh = Math.max(R * 0.22, 18);
    truss(x, 0, gy, w, gh, s);
    s.gy = gy + gh;
    for (const sx of [-1, 1]) lamp(x, ax + sx * RA * 0.72, gy + gh, R * 0.12, s);

    // a pool of light spilling from the clock
    x.save();
    x.globalCompositeOperation = 'lighter';
    const glow = x.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.2);
    glow.addColorStop(0, 'rgba(255,235,200,0.22)');
    glow.addColorStop(1, 'rgba(255,235,200,0)');
    x.fillStyle = glow;
    x.fillRect(0, 0, w, h);
    x.restore();

    hanger(x, s);
    nameBoard(x, s);
    clockFace(x, s);

    // the glass over the dial
    const front = surface(w, h, dpr);
    const f = front.ctx;
    f.save();
    f.beginPath();
    f.arc(cx, cy, Rd, 0, TAU);
    f.clip();
    const rg = f.createLinearGradient(cx - Rd, cy - Rd, cx + Rd * 0.4, cy + Rd * 0.6);
    rg.addColorStop(0, 'rgba(255,255,255,0.22)');
    rg.addColorStop(0.42, 'rgba(255,255,255,0.03)');
    rg.addColorStop(0.43, 'rgba(255,255,255,0)');
    f.fillStyle = rg;
    f.beginPath();
    f.ellipse(cx - Rd * 0.3, cy - Rd * 0.35, Rd * 0.9, Rd * 0.6, -0.65, 0, TAU);
    f.fill();
    // the reflection of the arch's ribs
    f.strokeStyle = 'rgba(255,255,255,0.05)';
    f.lineWidth = Rd * 0.02;
    f.beginPath();
    f.arc(cx + Rd * 0.2, cy + Rd * 1.4, Rd * 1.6, Math.PI * 1.25, Math.PI * 1.6);
    f.stroke();
    const vg = f.createRadialGradient(cx, cy, Rd * 0.8, cx, cy, Rd);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(40,30,10,0.2)');
    f.fillStyle = vg;
    f.fillRect(cx - Rd, cy - Rd, Rd * 2, Rd * 2);
    f.restore();

    s.back = back;
    s.front = front;
    s.hands = hands(Rd);
    return s;
  }

  // a riveted lattice girder: two flanges and the diagonal lacing between them
  function truss(x, x0, y0, len, gh, s) {
    const fl = gh * 0.2;
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.6)';
    x.shadowBlur = gh * 0.3 * s.dpr;
    x.shadowOffsetY = gh * 0.15 * s.dpr;
    x.strokeStyle = '#26302b';
    x.lineWidth = gh * 0.07;
    x.beginPath();
    const step = gh * 1.1;
    for (let xx = x0 - step; xx < x0 + len + step; xx += step) {
      x.moveTo(xx, y0 + fl);
      x.lineTo(xx + step / 2, y0 + gh - fl);
      x.lineTo(xx + step, y0 + fl);
    }
    x.stroke();
    const g = x.createLinearGradient(0, y0, 0, y0 + fl);
    g.addColorStop(0, '#4a5a52');
    g.addColorStop(1, '#1c2420');
    x.fillStyle = g;
    x.fillRect(x0, y0, len, fl);
    x.fillRect(x0, y0 + gh - fl, len, fl);
    x.restore();
    x.fillStyle = 'rgba(200,210,200,0.22)';
    for (let xx = x0 + step / 4; xx < x0 + len; xx += step / 2) {
      for (const yy of [y0 + fl / 2, y0 + gh - fl / 2]) {
        x.beginPath();
        x.arc(xx, yy, fl * 0.16, 0, TAU);
        x.fill();
      }
    }
  }

  function lamp(x, lx, top, r, s) {
    const drop = r * 2.2;
    x.strokeStyle = '#0c0f0d';
    x.lineWidth = Math.max(1, r * 0.06);
    x.beginPath();
    x.moveTo(lx, top);
    x.lineTo(lx, top + drop);
    x.stroke();
    // enamel shade
    x.fillStyle = GREEN;
    x.beginPath();
    x.moveTo(lx - r * 0.18, top + drop);
    x.lineTo(lx + r * 0.18, top + drop);
    x.lineTo(lx + r * 0.9, top + drop + r * 0.5);
    x.lineTo(lx - r * 0.9, top + drop + r * 0.5);
    x.closePath();
    x.fill();
    x.save();
    x.globalCompositeOperation = 'lighter';
    const gl = x.createRadialGradient(lx, top + drop + r * 0.6, 0, lx, top + drop + r * 0.6, r * 4);
    gl.addColorStop(0, 'rgba(255,214,150,0.6)');
    gl.addColorStop(0.2, 'rgba(255,190,120,0.18)');
    gl.addColorStop(1, 'rgba(255,190,120,0)');
    x.fillStyle = gl;
    x.fillRect(lx - r * 4, top + drop - r * 4, r * 8, r * 8);
    x.restore();
    x.fillStyle = '#fff3d6';
    x.beginPath();
    x.ellipse(lx, top + drop + r * 0.52, r * 0.5, r * 0.14, 0, 0, TAU);
    x.fill();
    void s;
  }

  function hanger(x, s) {
    const { cx, cy, R, gy, dpr } = s;
    const top = gy;
    const yoke = cy - R * 1.08;
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.5)';
    x.shadowBlur = R * 0.04 * dpr;
    // the stem
    const sg = x.createLinearGradient(cx - R * 0.04, 0, cx + R * 0.04, 0);
    sg.addColorStop(0, '#0d1210');
    sg.addColorStop(0.4, '#3d4a43');
    sg.addColorStop(1, '#0d1210');
    x.fillStyle = sg;
    x.fillRect(cx - R * 0.035, top, R * 0.07, yoke - top + R * 0.05);
    // a ceiling rose where it meets the truss
    x.fillStyle = '#1c2420';
    x.beginPath();
    x.ellipse(cx, top + R * 0.02, R * 0.14, R * 0.05, 0, 0, TAU);
    x.fill();
    // the cast-iron cap the drum hangs from
    const cap = new Path2D();
    cap.moveTo(cx - R * 0.08, yoke - R * 0.02);
    cap.quadraticCurveTo(cx - R * 0.1, yoke + R * 0.08, cx - R * 0.32, cy - R * 0.94);
    cap.lineTo(cx + R * 0.32, cy - R * 0.94);
    cap.quadraticCurveTo(cx + R * 0.1, yoke + R * 0.08, cx + R * 0.08, yoke - R * 0.02);
    cap.closePath();
    const cg = x.createLinearGradient(cx - R * 0.3, 0, cx + R * 0.3, 0);
    cg.addColorStop(0, '#10241c');
    cg.addColorStop(0.35, '#3c6b58');
    cg.addColorStop(1, '#0d1d17');
    x.fillStyle = cg;
    x.fill(cap);
    x.restore();
    // finial ball
    const fg = x.createRadialGradient(cx - R * 0.02, yoke - R * 0.05, 0, cx, yoke - R * 0.03, R * 0.07);
    fg.addColorStop(0, '#f8e3a8');
    fg.addColorStop(0.5, '#b88a35');
    fg.addColorStop(1, '#4d3510');
    x.fillStyle = fg;
    x.beginPath();
    x.arc(cx, yoke - R * 0.03, R * 0.06, 0, TAU);
    x.fill();
  }

  function nameBoard(x, s) {
    const { cx, cy, R, w, dpr } = s;
    const name = stationName();
    const bwid = Math.min(w * 0.86, R * 2.4);
    const bht = R * 0.36;
    const by = cy + R * 1.22;
    // the rods it hangs from
    x.strokeStyle = '#141a17';
    x.lineWidth = Math.max(1.2, R * 0.016);
    for (const sx of [-1, 1]) {
      x.beginPath();
      x.moveTo(cx + sx * R * 0.5, cy + R * 0.86);
      x.lineTo(cx + sx * bwid * 0.32, by);
      x.stroke();
    }
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.55)';
    x.shadowBlur = R * 0.06 * dpr;
    x.shadowOffsetY = R * 0.03 * dpr;
    const eg = x.createLinearGradient(0, by, 0, by + bht);
    eg.addColorStop(0, '#2a4fa6');
    eg.addColorStop(1, '#173478');
    x.fillStyle = eg;
    x.beginPath();
    roundRect(x, cx - bwid / 2, by, bwid, bht, bht * 0.12);
    x.fill();
    x.restore();
    // white border, enamel gloss, chips at the corners, and the bolts
    x.strokeStyle = '#f4f1e8';
    x.lineWidth = bht * 0.045;
    x.beginPath();
    roundRect(x, cx - bwid / 2 + bht * 0.09, by + bht * 0.09, bwid - bht * 0.18, bht * 0.82, bht * 0.08);
    x.stroke();
    x.fillStyle = '#f4f1e8';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let fs = bht * 0.52;
    x.font = `700 ${fs}px ${CONDENSED}`;
    const maxW = bwid - bht * 0.6;
    const tw = x.measureText(name).width;
    if (tw > maxW) {
      fs *= maxW / tw;
      x.font = `700 ${fs}px ${CONDENSED}`;
    }
    x.fillText(name, cx, by + bht * 0.53);
    const gl = x.createLinearGradient(0, by, 0, by + bht * 0.5);
    gl.addColorStop(0, 'rgba(255,255,255,0.22)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gl;
    x.beginPath();
    roundRect(x, cx - bwid / 2, by, bwid, bht * 0.5, bht * 0.12);
    x.fill();
    const rng = makeRng(name.length + 3);
    x.fillStyle = '#20201f';
    for (let i = 0; i < 7; i++) {
      const ex = cx + (rng.next() < 0.5 ? -1 : 1) * (bwid / 2 - rng.range(0, bht * 0.4));
      const ey = by + (rng.next() < 0.5 ? rng.range(0, bht * 0.25) : bht - rng.range(0, bht * 0.25));
      x.beginPath();
      x.ellipse(ex, ey, rng.range(1, bht * 0.05), rng.range(1, bht * 0.035), rng.range(0, 3), 0, TAU);
      x.fill();
    }
    for (const sx of [-1, 1]) {
      const g = x.createRadialGradient(cx + sx * bwid * 0.32 - 1, by + bht * 0.2 - 1, 0, cx + sx * bwid * 0.32, by + bht * 0.2, bht * 0.06);
      g.addColorStop(0, '#d9dcd8');
      g.addColorStop(1, '#3d423f');
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx + sx * bwid * 0.32, by + bht * 0.2, bht * 0.05, 0, TAU);
      x.fill();
    }
  }

  function clockFace(x, s) {
    const { cx, cy, R, Rd, dpr } = s;
    // the drum: green enamel, lit by the lamps
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = R * 0.1 * dpr;
    x.shadowOffsetY = R * 0.05 * dpr;
    const dg = x.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.2, cx, cy, R);
    dg.addColorStop(0, '#3f7a62');
    dg.addColorStop(0.7, GREEN);
    dg.addColorStop(1, '#0e2219');
    x.fillStyle = dg;
    x.beginPath();
    x.arc(cx, cy, R, 0, TAU);
    x.fill();
    x.restore();
    x.strokeStyle = 'rgba(214,178,96,0.8)';
    x.lineWidth = Math.max(0.8, R * 0.008);
    x.beginPath();
    x.arc(cx, cy, R * 0.965, 0, TAU);
    x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.18)';
    x.lineWidth = R * 0.012;
    x.beginPath();
    x.arc(cx, cy, R * 0.99, Math.PI * 1.1, Math.PI * 1.6);
    x.stroke();
    bezelRing(x, cx, cy, Rd, R * 0.92, 'steel', -0.7);

    // the dial: opal glass, lit from within
    const og = x.createRadialGradient(cx, cy - Rd * 0.1, 0, cx, cy, Rd);
    og.addColorStop(0, '#fffdf6');
    og.addColorStop(0.75, '#f7f0df');
    og.addColorStop(1, '#e6dcc4');
    x.fillStyle = og;
    x.beginPath();
    x.arc(cx, cy, Rd, 0, TAU);
    x.fill();
    // minute track
    x.fillStyle = '#121212';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const hr = i % 5 === 0;
      x.save();
      x.translate(cx, cy);
      x.rotate(a + Math.PI / 2);
      if (hr) x.fillRect(-Rd * 0.028, -Rd * 0.95, Rd * 0.056, Rd * 0.16);
      else x.fillRect(-Rd * 0.009, -Rd * 0.95, Rd * 0.018, Rd * 0.06);
      x.restore();
    }
    // the hours, and the afternoon hours inside them in red
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `700 ${Rd * 0.17}px ${CONDENSED}`;
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * TAU - Math.PI / 2;
      x.fillStyle = '#121212';
      x.fillText(String(n), cx + Math.cos(a) * Rd * 0.63, cy + Math.sin(a) * Rd * 0.63 + Rd * 0.008);
    }
    x.font = `600 ${Rd * 0.072}px ${CONDENSED}`;
    x.fillStyle = '#b3261e';
    for (let n = 13; n <= 24; n++) {
      const a = ((n - 12) / 12) * TAU - Math.PI / 2;
      x.fillText(String(n), cx + Math.cos(a) * Rd * 0.43, cy + Math.sin(a) * Rd * 0.43 + Rd * 0.004);
    }
    // the light falls off towards the rim
    const ish = x.createRadialGradient(cx, cy, Rd * 0.85, cx, cy, Rd);
    ish.addColorStop(0, 'rgba(0,0,0,0)');
    ish.addColorStop(1, 'rgba(60,40,10,0.18)');
    x.fillStyle = ish;
    x.beginPath();
    x.arc(cx, cy, Rd, 0, TAU);
    x.fill();
  }

  function hands(Rd) {
    const bar = (len, w0, w1, tail) => {
      const p = new Path2D();
      p.moveTo(-w1 / 2, -len);
      p.lineTo(w1 / 2, -len);
      p.lineTo(w0 / 2, tail);
      p.lineTo(-w0 / 2, tail);
      p.closePath();
      return p;
    };
    const sec = new Path2D();
    sec.moveTo(0, -Rd * 0.9);
    sec.lineTo(Rd * 0.018, -Rd * 0.8);
    sec.lineTo(Rd * 0.007, -Rd * 0.78);
    sec.lineTo(Rd * 0.007, Rd * 0.12);
    sec.lineTo(Rd * 0.03, Rd * 0.12);
    sec.lineTo(Rd * 0.03, Rd * 0.27);
    sec.lineTo(-Rd * 0.03, Rd * 0.27);
    sec.lineTo(-Rd * 0.03, Rd * 0.12);
    sec.lineTo(-Rd * 0.007, Rd * 0.12);
    sec.lineTo(-Rd * 0.007, -Rd * 0.78);
    sec.lineTo(-Rd * 0.018, -Rd * 0.8);
    sec.closePath();
    return {
      hour: bar(Rd * 0.56, Rd * 0.085, Rd * 0.062, Rd * 0.16),
      min: bar(Rd * 0.88, Rd * 0.07, Rd * 0.045, Rd * 0.2),
      sec,
    };
  }

  function draw(x, path, ang, color, lift) {
    const { cx, cy, Rd } = S;
    x.save();
    x.translate(cx + Rd * 0.012 * lift, cy + Rd * 0.02 * lift);
    x.rotate(ang);
    x.fillStyle = 'rgba(40,30,10,0.22)';
    x.fill(path);
    x.restore();
    x.save();
    x.translate(cx, cy);
    x.rotate(ang);
    x.fillStyle = color;
    x.fill(path);
    x.restore();
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { cx, cy, Rd } = S;
    // the minute impulse arrives at :00 and the hand lands with a shiver
    const jump = env.reducedMotion ? 1 : ease.tick(Math.min(1, t.sec / 0.8));
    const minute = t.m - 1 + jump;
    const hour = (t.h % 12) + minute / 60;
    // seconds: round in 58.5 s, then wait for the impulse
    const sec = Math.min(1, t.sec / 58.5);
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    draw(x, S.hands.hour, (hour / 12) * TAU, '#141414', 1);
    draw(x, S.hands.min, (minute / 60) * TAU, '#141414', 1.5);
    draw(x, S.hands.sec, sec * TAU, '#b3261e', 2);
    x.fillStyle = '#141414';
    x.beginPath();
    x.arc(cx, cy, Rd * 0.045, 0, TAU);
    x.fill();
    x.fillStyle = '#b3261e';
    x.beginPath();
    x.arc(cx, cy, Rd * 0.022, 0, TAU);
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
