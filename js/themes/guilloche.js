// Guilhochê — a dress watch: a silver dial engine-turned into a rosette, Breguet
// numerals, blued "pomme" hands, a moon-phase display that follows the real Moon,
// a date window and small seconds. Rose-gold case with a fluted edge, alligator strap.
import { layer, surface, grain, roundRect, TAU, SERIF } from '../lib/canvas.js';
import { bezelRing } from '../lib/gears.js';
import { moonPhase } from '../time.js';
import { makeRng } from '../lib/rng.js';

const ITALIC = "italic 400 SIZE 'Bodoni 72', 'Didot', 'Libre Bodoni', Georgia, 'Times New Roman', serif";

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const Rc = Math.min(h * 0.4, w * 0.42);
    const R = Rc * 0.86;
    const cx = w / 2 - Rc * 0.03;
    const cy = h / 2;
    const s = { w, h, dpr, R, Rc, cx, cy };
    const back = surface(w, h, dpr);
    const x = back.ctx;

    // navy velvet
    const bg = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.65);
    bg.addColorStop(0, '#24304a');
    bg.addColorStop(0.6, '#121a2a');
    bg.addColorStop(1, '#05070c');
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.1, 'overlay', 41);

    // strap, top and bottom
    strap(x, s, -1);
    strap(x, s, 1);
    // lugs
    for (const sy of [-1, 1]) {
      for (const sx of [-1, 1]) {
        x.save();
        x.translate(cx, cy);
        x.scale(sx, sy);
        const p = new Path2D();
        p.moveTo(Rc * 0.5, -Rc * 0.8);
        p.bezierCurveTo(Rc * 0.53, -Rc * 0.98, Rc * 0.5, -Rc * 1.12, Rc * 0.46, -Rc * 1.22);
        p.quadraticCurveTo(Rc * 0.41, -Rc * 1.25, Rc * 0.36, -Rc * 1.21);
        p.bezierCurveTo(Rc * 0.36, -Rc * 1.1, Rc * 0.34, -Rc * 1.0, Rc * 0.28, -Rc * 0.9);
        p.closePath();
        x.shadowColor = 'rgba(0,0,0,0.6)';
        x.shadowBlur = Rc * 0.05 * dpr;
        const lg = x.createLinearGradient(Rc * 0.3, 0, Rc * 0.53, 0);
        lg.addColorStop(0, '#7a4433');
        lg.addColorStop(0.35, '#f3c7b0');
        lg.addColorStop(0.6, '#c58a6c');
        lg.addColorStop(1, '#6b3626');
        x.fillStyle = lg;
        x.fill(p);
        x.restore();
      }
    }
    // case shadow and crown
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.75)';
    x.shadowBlur = Rc * 0.1 * dpr;
    x.shadowOffsetY = Rc * 0.04 * dpr;
    x.fillStyle = '#5a3022';
    x.beginPath();
    x.arc(cx, cy, Rc, 0, TAU);
    x.fill();
    x.restore();
    {
      const crH = Rc * 0.17;
      const crW = Rc * 0.1;
      const crX = cx + Rc * 0.99;
      const cg = x.createLinearGradient(0, cy - crH / 2, 0, cy + crH / 2);
      cg.addColorStop(0, '#5d2c1e');
      cg.addColorStop(0.3, '#ffe6d8');
      cg.addColorStop(0.55, '#c98a6a');
      cg.addColorStop(1, '#4a2216');
      x.fillStyle = '#9a5f47';
      x.fillRect(crX - Rc * 0.02, cy - crH * 0.18, Rc * 0.05, crH * 0.36);
      x.fillStyle = cg;
      x.beginPath();
      roundRect(x, crX + Rc * 0.025, cy - crH / 2, crW, crH, crW * 0.3);
      x.fill();
      x.strokeStyle = 'rgba(60,25,15,0.45)';
      x.lineWidth = Math.max(0.5, Rc * 0.004);
      for (let i = 1; i < 14; i++) {
        const yy = cy - crH / 2 + (crH * i) / 14;
        x.beginPath();
        x.moveTo(crX + Rc * 0.03, yy);
        x.lineTo(crX + Rc * 0.025 + crW - Rc * 0.005, yy);
        x.stroke();
      }
      const bead = x.createRadialGradient(crX + Rc * 0.025 + crW, cy - crH * 0.1, 0, crX + Rc * 0.025 + crW, cy, crH * 0.22);
      bead.addColorStop(0, '#9fb6ff');
      bead.addColorStop(0.5, '#2441a8');
      bead.addColorStop(1, '#0b1440');
      x.fillStyle = bead;
      x.beginPath();
      x.ellipse(crX + Rc * 0.025 + crW, cy, crH * 0.08, crH * 0.2, 0, 0, TAU);
      x.fill();
    }
    // case: fluted outer band, then the polished bezel
    bezelRing(x, cx, cy, Rc * 0.9, Rc, 'rose', -0.9);
    x.save();
    x.beginPath();
    x.arc(cx, cy, Rc, 0, TAU);
    x.arc(cx, cy, Rc * 0.955, 0, TAU, true);
    x.clip('evenodd');
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * TAU;
      x.strokeStyle = i % 2 ? 'rgba(255,235,220,0.35)' : 'rgba(60,25,15,0.4)';
      x.lineWidth = Math.max(0.6, (Rc * TAU) / 180 / 2.2);
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * Rc * 0.955, cy + Math.sin(a) * Rc * 0.955);
      x.lineTo(cx + Math.cos(a) * Rc, cy + Math.sin(a) * Rc);
      x.stroke();
    }
    x.restore();
    bezelRing(x, cx, cy, R * 1.005, Rc * 0.905, 'rose', 2.1);

    // ---------------------------------------------------------- the dial
    const dg = x.createRadialGradient(cx - R * 0.3, cy - R * 0.35, 0, cx, cy, R);
    dg.addColorStop(0, '#f1f2f4');
    dg.addColorStop(0.7, '#d9dce1');
    dg.addColorStop(1, '#c4c8ce');
    x.fillStyle = dg;
    x.beginPath();
    x.arc(cx, cy, R, 0, TAU);
    x.fill();
    const moonC = { x: cx, y: cy - R * 0.43 };
    const secC = { x: cx, y: cy + R * 0.42 };
    const dateC = { x: cx + R * 0.6, y: cy };
    s.moonC = moonC;
    s.secC = secC;
    s.dateC = dateC;
    // rosette guilloché in the centre field
    x.save();
    x.beginPath();
    x.arc(cx, cy, R * 0.775, 0, TAU);
    x.moveTo(moonC.x + R * 0.25, moonC.y);
    x.arc(moonC.x, moonC.y, R * 0.25, 0, TAU, true);
    x.moveTo(secC.x + R * 0.2, secC.y);
    x.arc(secC.x, secC.y, R * 0.2, 0, TAU, true);
    x.clip('evenodd');
    const N = 120;
    for (const [col, off] of [
      ['rgba(255,255,255,0.55)', 0.7],
      ['rgba(70,78,92,0.42)', 0],
    ]) {
      x.strokeStyle = col;
      x.lineWidth = Math.max(0.45, R * 0.0016);
      x.beginPath();
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU;
        const px = cx + Math.cos(a) * R * 0.34 + off;
        const py = cy + Math.sin(a) * R * 0.34 + off;
        x.moveTo(px + R * 0.43, py);
        x.arc(px, py, R * 0.43, 0, TAU);
      }
      x.stroke();
    }
    x.restore();
    // concentric "azurage" in the sub-dials
    for (const [c, r] of [
      [moonC, R * 0.25],
      [secC, R * 0.2],
    ]) {
      x.save();
      x.beginPath();
      x.arc(c.x, c.y, r, 0, TAU);
      x.clip();
      x.fillStyle = 'rgba(0,0,0,0.04)';
      x.fill();
      for (let rr = R * 0.005; rr < r; rr += Math.max(1.1, R * 0.0055)) {
        x.strokeStyle = 'rgba(70,78,92,0.25)';
        x.lineWidth = Math.max(0.4, R * 0.0012);
        x.beginPath();
        x.arc(c.x, c.y, rr, 0, TAU);
        x.stroke();
      }
      x.restore();
      x.strokeStyle = 'rgba(70,78,92,0.6)';
      x.lineWidth = Math.max(0.6, R * 0.003);
      x.beginPath();
      x.arc(c.x, c.y, r, 0, TAU);
      x.stroke();
    }
    // chapter ring: satin, with a railway track and Breguet numerals
    x.save();
    x.beginPath();
    x.arc(cx, cy, R, 0, TAU);
    x.arc(cx, cy, R * 0.78, 0, TAU, true);
    x.clip('evenodd');
    x.fillStyle = 'rgba(255,255,255,0.25)';
    x.fillRect(cx - R, cy - R, R * 2, R * 2);
    grain(x, cx - R, cy - R, R * 2, R * 2, 0.06, 'overlay', 3);
    x.restore();
    x.strokeStyle = '#2c3240';
    x.lineWidth = Math.max(0.6, R * 0.0025);
    for (const rr of [0.78, 0.94, 0.965]) {
      x.beginPath();
      x.arc(cx, cy, R * rr, 0, TAU);
      x.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      x.lineWidth = Math.max(0.5, R * (i % 5 ? 0.0025 : 0.005));
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94);
      x.lineTo(cx + Math.cos(a) * R * 0.965, cy + Math.sin(a) * R * 0.965);
      x.stroke();
      if (i % 5 === 0) {
        x.fillStyle = '#2c3240';
        x.beginPath();
        x.arc(cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98, R * 0.006, 0, TAU);
        x.fill();
      }
    }
    x.fillStyle = '#1f2533';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = ITALIC.replace('SIZE', `${R * 0.12}px`);
    for (let n = 1; n <= 12; n++) {
      if (n === 3) continue; // the date window lives there
      const a = (n / 12) * TAU - Math.PI / 2;
      x.fillText(String(n), cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86 + R * 0.01);
    }
    // the moon's aperture and age scale
    s.moonA = R * 0.2;
    s.moonR = R * 0.072;
    s.moonOrbit = R * 0.115;
    s.moonY = moonC.y + R * 0.065;
    x.strokeStyle = '#2c3240';
    x.fillStyle = '#2c3240';
    x.font = `500 ${R * 0.028}px ${SERIF}`;
    for (let d = 0; d <= 29; d++) {
      const a = Math.PI + (d / 29.53) * Math.PI;
      const r0 = s.moonA + R * 0.012;
      const r1 = r0 + (d % 5 === 0 ? R * 0.018 : R * 0.009);
      x.lineWidth = Math.max(0.5, R * 0.002);
      x.beginPath();
      x.moveTo(moonC.x + Math.cos(a) * r0, s.moonY + Math.sin(a) * r0);
      x.lineTo(moonC.x + Math.cos(a) * r1, s.moonY + Math.sin(a) * r1);
      x.stroke();
    }
    x.font = `600 ${R * 0.026}px ${SERIF}`;
    x.fillText('FASE DA LUA', moonC.x, s.moonY + R * 0.07);
    // small seconds numbers
    x.font = ITALIC.replace('SIZE', `${R * 0.045}px`);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const r0 = R * 0.19;
      const r1 = r0 - (i % 5 ? R * 0.012 : R * 0.022);
      x.lineWidth = Math.max(0.4, R * (i % 5 ? 0.0015 : 0.003));
      x.beginPath();
      x.moveTo(secC.x + Math.cos(a) * r0, secC.y + Math.sin(a) * r0);
      x.lineTo(secC.x + Math.cos(a) * r1, secC.y + Math.sin(a) * r1);
      x.stroke();
      if (i % 15 === 0) x.fillText(String(i || 60), secC.x + Math.cos(a) * R * 0.135, secC.y + Math.sin(a) * R * 0.135);
    }
    // engraved signature
    x.font = ITALIC.replace('SIZE', `${R * 0.05}px`);
    x.fillStyle = '#1f2533';
    x.fillText('Guilhochê à mão', cx, cy - R * 0.1);
    x.font = `600 ${R * 0.024}px ${SERIF}`;
    x.fillText('CORDA MANUAL', cx, cy + R * 0.155);

    // date window frame
    const dw = R * 0.13;
    const dh = R * 0.1;
    s.dateRect = { x: dateC.x - dw / 2, y: dateC.y - dh / 2, w: dw, h: dh };
    x.fillStyle = '#7b4836';
    x.fillRect(dateC.x - dw / 2 - R * 0.012, dateC.y - dh / 2 - R * 0.012, dw + R * 0.024, dh + R * 0.024);
    const fg = x.createLinearGradient(0, dateC.y - dh / 2 - R * 0.012, 0, dateC.y + dh / 2 + R * 0.012);
    fg.addColorStop(0, '#ffe2d2');
    fg.addColorStop(1, '#a3644b');
    x.strokeStyle = fg;
    x.lineWidth = R * 0.01;
    x.strokeRect(dateC.x - dw / 2 - R * 0.006, dateC.y - dh / 2 - R * 0.006, dw + R * 0.012, dh + R * 0.012);

    // a lid layer for the moon: the dial with the aperture cut out, redrawn above the disc
    const moonLid = surface(R * 0.5, R * 0.5, dpr);
    {
      const m = moonLid.ctx;
      const ox = moonC.x - R * 0.25;
      const oy = moonC.y - R * 0.25;
      const k = back.canvas.width / w;
      m.drawImage(back.canvas, ox * k, oy * k, R * 0.5 * k, R * 0.5 * k, 0, 0, R * 0.5, R * 0.5);
      m.globalCompositeOperation = 'destination-out';
      m.beginPath();
      m.moveTo(moonC.x - ox - s.moonA, s.moonY - oy);
      m.arc(moonC.x - ox, s.moonY - oy, s.moonA, Math.PI, TAU);
      // the two humps
      const hr = s.moonR * 1.12;
      m.arc(moonC.x - ox + s.moonOrbit, s.moonY - oy, hr, 0, Math.PI, true);
      m.arc(moonC.x - ox - s.moonOrbit, s.moonY - oy, hr, 0, Math.PI, true);
      m.closePath();
      m.fill();
      m.globalCompositeOperation = 'source-over';
      // polished edge of the aperture
      m.strokeStyle = 'rgba(40,46,58,0.7)';
      m.lineWidth = Math.max(0.6, R * 0.003);
      m.stroke();
    }
    s.moonLid = moonLid;
    s.moonLidAt = { x: moonC.x - R * 0.25, y: moonC.y - R * 0.25 };
    s.moonDisc = moonDiscSprite(R, dpr);

    // crystal
    const glass = surface(w, h, dpr);
    const gx = glass.ctx;
    gx.save();
    gx.beginPath();
    gx.arc(cx, cy, R, 0, TAU);
    gx.clip();
    const ig = gx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R);
    ig.addColorStop(0, 'rgba(0,0,0,0)');
    ig.addColorStop(1, 'rgba(0,0,0,0.22)');
    gx.fillStyle = ig;
    gx.fillRect(cx - R, cy - R, R * 2, R * 2);
    const gl = gx.createLinearGradient(cx - R, cy - R, cx, cy);
    gl.addColorStop(0, 'rgba(255,255,255,0.16)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    gx.fillStyle = gl;
    gx.beginPath();
    gx.ellipse(cx - R * 0.3, cy - R * 0.4, R * 0.9, R * 0.45, -0.6, 0, TAU);
    gx.fill();
    gx.restore();
    s.back = back;
    s.glass = glass;
    return s;
  }

  function strap(x, s, dir) {
    const { cx, cy, Rc, w, h, dpr } = s;
    const sw = Rc * 0.7;
    const y0 = dir < 0 ? 0 : cy + Rc * 0.92;
    const y1 = dir < 0 ? cy - Rc * 0.92 : h;
    if (y1 <= y0) return;
    const rng = makeRng(dir < 0 ? 5 : 9);
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.6)';
    x.shadowBlur = Rc * 0.06 * dpr;
    x.fillStyle = '#2a170e';
    x.fillRect(cx - sw / 2, y0, sw, y1 - y0);
    x.restore();
    x.save();
    x.beginPath();
    x.rect(cx - sw / 2, y0, sw, y1 - y0);
    x.clip();
    // alligator scales: big tiles down the centre, smaller to the sides
    const cols = 7;
    const cw = sw / cols;
    for (let c = 0; c < cols; c++) {
      const centre = 1 - Math.abs(c - (cols - 1) / 2) / ((cols - 1) / 2);
      const th = cw * (0.6 + centre * 0.9);
      let yy = y0 - rng.range(0, th);
      while (yy < y1) {
        const hh = th * rng.range(0.75, 1.25);
        const g = x.createLinearGradient(0, yy, 0, yy + hh);
        g.addColorStop(0, '#5a3420');
        g.addColorStop(0.5, '#3d2213');
        g.addColorStop(1, '#22120a');
        x.fillStyle = g;
        x.beginPath();
        roundRect(x, cx - sw / 2 + c * cw + cw * 0.06, yy + hh * 0.05, cw * 0.88, hh * 0.9, Math.min(cw, hh) * 0.3);
        x.fill();
        x.strokeStyle = 'rgba(255,220,180,0.08)';
        x.lineWidth = 1;
        x.stroke();
        yy += hh;
      }
    }
    // stitches
    x.strokeStyle = 'rgba(230,205,170,0.55)';
    x.lineWidth = Math.max(0.8, Rc * 0.006);
    x.setLineDash([Rc * 0.025, Rc * 0.018]);
    for (const sx of [cx - sw / 2 + sw * 0.05, cx + sw / 2 - sw * 0.05]) {
      x.beginPath();
      x.moveTo(sx, y0);
      x.lineTo(sx, y1);
      x.stroke();
    }
    x.setLineDash([]);
    const sg = x.createLinearGradient(cx - sw / 2, 0, cx + sw / 2, 0);
    sg.addColorStop(0, 'rgba(0,0,0,0.5)');
    sg.addColorStop(0.2, 'rgba(0,0,0,0)');
    sg.addColorStop(0.8, 'rgba(0,0,0,0)');
    sg.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = sg;
    x.fillRect(cx - sw / 2, y0, sw, y1 - y0);
    x.restore();
    void w;
  }

  function moonDiscSprite(R, dpr) {
    const r = R * 0.235;
    const sp = surface(r * 2, r * 2, dpr);
    const x = sp.ctx;
    x.translate(r, r);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, '#1d3c9c');
    g.addColorStop(1, '#0a1a55');
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.fill();
    const rng = makeRng(77);
    for (let i = 0; i < 70; i++) {
      const a = rng.range(0, TAU);
      const d = rng.range(r * 0.05, r * 0.97);
      const sr = rng.range(0.4, 1.4) * R * 0.004;
      star(x, Math.cos(a) * d, Math.sin(a) * d, sr * 2.2, '#f2d27a');
    }
    for (const a of [0, Math.PI]) {
      const mx = Math.cos(a) * R * 0.115;
      const my = Math.sin(a) * R * 0.115;
      const mr = R * 0.072;
      const mg = x.createRadialGradient(mx - mr * 0.35, my - mr * 0.35, 0, mx, my, mr);
      mg.addColorStop(0, '#fff3c4');
      mg.addColorStop(0.55, '#e8c060');
      mg.addColorStop(1, '#9a7426');
      x.fillStyle = mg;
      x.beginPath();
      x.arc(mx, my, mr, 0, TAU);
      x.fill();
      x.fillStyle = 'rgba(120,85,20,0.25)';
      for (const [cx2, cy2, cr] of [
        [-0.3, -0.2, 0.22],
        [0.25, 0.1, 0.16],
        [-0.05, 0.38, 0.12],
        [0.35, -0.35, 0.1],
      ]) {
        x.beginPath();
        x.arc(mx + cx2 * mr, my + cy2 * mr, cr * mr, 0, TAU);
        x.fill();
      }
    }
    sp.r = r;
    return sp;
  }

  function star(x, px, py, s, col) {
    x.fillStyle = col;
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const rr = i % 2 ? s * 0.42 : s;
      if (i) x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      else x.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
    }
    x.closePath();
    x.fill();
  }

  // Breguet "pomme" hand: tapered shaft, an eccentric hollow ring, a fine needle tip.
  function pommeHand(len, ringAt, ringR, wd, tail) {
    const solid = new Path2D();
    solid.moveTo(-wd * 0.62, tail);
    solid.lineTo(-wd * 0.5, 0);
    solid.lineTo(-wd * 0.32, -ringAt + ringR * 0.8);
    solid.lineTo(wd * 0.32, -ringAt + ringR * 0.8);
    solid.lineTo(wd * 0.5, 0);
    solid.lineTo(wd * 0.62, tail);
    solid.closePath();
    solid.moveTo(-wd * 0.3, -ringAt - ringR * 0.8);
    solid.quadraticCurveTo(-wd * 0.26, -(ringAt + len) / 2 - ringR * 0.4, 0, -len);
    solid.quadraticCurveTo(wd * 0.26, -(ringAt + len) / 2 - ringR * 0.4, wd * 0.3, -ringAt - ringR * 0.8);
    solid.closePath();
    solid.moveTo(wd * 1.25, 0);
    solid.arc(0, 0, wd * 1.25, 0, TAU);
    const ring = new Path2D();
    ring.arc(0, -ringAt, ringR, 0, TAU);
    ring.moveTo(ringR * 0.6, -ringAt - ringR * 0.14);
    ring.arc(0, -ringAt - ringR * 0.14, ringR * 0.6, 0, TAU);
    return { solid, ring, wd };
  }

  function drawHand(x, hp, ang, z) {
    const { cx, cy, R } = S;
    x.save();
    x.translate(cx + R * 0.006 * z, cy + R * 0.012 * z);
    x.rotate(ang);
    x.fillStyle = 'rgba(10,15,30,0.28)';
    x.fill(hp.solid);
    x.fill(hp.ring, 'evenodd');
    x.restore();
    x.save();
    x.translate(cx, cy);
    x.rotate(ang);
    // heat-blued steel, with a polished ridge down the middle
    const g = x.createLinearGradient(-hp.wd * 1.2, 0, hp.wd * 1.2, 0);
    g.addColorStop(0, '#0f1d58');
    g.addColorStop(0.42, '#3a63d6');
    g.addColorStop(0.5, '#86a4f5');
    g.addColorStop(0.58, '#2747ad');
    g.addColorStop(1, '#0c1747');
    x.fillStyle = g;
    x.fill(hp.solid);
    x.fill(hp.ring, 'evenodd');
    x.restore();
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { R, cx, cy } = S;
    // the hands move continuously; the seconds hand of a lever watch steps 6× a second
    const secT = Math.floor(t.sec * 6) / 6;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    // date
    const dr = S.dateRect;
    x.fillStyle = '#fbfaf6';
    x.fillRect(dr.x, dr.y, dr.w, dr.h);
    x.fillStyle = '#1b1b1f';
    x.font = `500 ${dr.h * 0.78}px ${SERIF}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(t.day), dr.x + dr.w / 2, dr.y + dr.h * 0.54);
    const ish = x.createLinearGradient(0, dr.y, 0, dr.y + dr.h * 0.3);
    ish.addColorStop(0, 'rgba(0,0,0,0.25)');
    ish.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = ish;
    x.fillRect(dr.x, dr.y, dr.w, dr.h * 0.3);
    // moon disc behind the lid
    const ph = moonPhase(t.ms);
    const md = S.moonDisc;
    x.save();
    x.beginPath();
    x.arc(S.moonC.x, S.moonY, S.moonA * 1.05, Math.PI, TAU);
    x.closePath();
    x.clip();
    x.translate(S.moonC.x, S.moonY);
    x.rotate(Math.PI + ph * Math.PI);
    x.drawImage(md.canvas, -md.r, -md.r, md.w, md.h);
    x.restore();
    x.drawImage(S.moonLid.canvas, S.moonLidAt.x, S.moonLidAt.y, S.moonLid.w, S.moonLid.h);

    // small seconds hand
    const sa = (secT / 60) * TAU;
    for (const [ox, oy, col] of [
      [R * 0.004, R * 0.008, 'rgba(10,15,30,0.3)'],
      [0, 0, '#2a49b0'],
    ]) {
      x.save();
      x.translate(S.secC.x + ox, S.secC.y + oy);
      x.rotate(sa);
      x.fillStyle = col;
      x.fillRect(-R * 0.003, -R * 0.17, R * 0.006, R * 0.22);
      x.beginPath();
      x.arc(0, R * 0.035, R * 0.014, 0, TAU);
      x.fill();
      x.beginPath();
      x.arc(0, 0, R * 0.012, 0, TAU);
      x.fill();
      x.restore();
    }
    if (!S.hourP) {
      S.hourP = pommeHand(R * 0.64, R * 0.5, R * 0.058, R * 0.03, R * 0.1);
      S.minP = pommeHand(R * 0.9, R * 0.74, R * 0.044, R * 0.024, R * 0.13);
    }
    drawHand(x, S.hourP, ((t.hour % 12) / 12) * TAU, 1);
    drawHand(x, S.minP, ((t.min + (secT - t.sec) / 60) / 60) * TAU, 1.6);
    const cg = x.createRadialGradient(cx - R * 0.008, cy - R * 0.008, 0, cx, cy, R * 0.025);
    cg.addColorStop(0, '#6b8cf0');
    cg.addColorStop(1, '#101e55');
    x.fillStyle = cg;
    x.beginPath();
    x.arc(cx, cy, R * 0.022, 0, TAU);
    x.fill();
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
