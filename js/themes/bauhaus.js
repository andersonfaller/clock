// Bauhaus — a wall clock reduced to what it needs: a spun-aluminium rim, a matte
// dial, precise strokes, three hands lying at different heights (so their shadows
// differ) and a sweeping seconds hand.
import { layer, surface, grain, TAU, SANS } from '../lib/canvas.js';

const GEOMETRIC = "'Futura', 'Century Gothic', 'Avenir Next', 'Avenir', 'Trebuchet MS', " + SANS;

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const R = Math.min(w, h) * 0.45;
    const cx = w / 2;
    const cy = h / 2;
    const back = surface(w, h, dpr);
    const x = back.ctx;
    // a plastered wall, lit from above
    const wall = x.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#e2ddd2');
    wall.addColorStop(1, '#c9c3b5');
    x.fillStyle = wall;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.09, 'soft-light', 17);
    const spot = x.createRadialGradient(cx, cy - R * 0.6, 0, cx, cy, Math.hypot(w, h) * 0.6);
    spot.addColorStop(0, 'rgba(255,255,255,0.25)');
    spot.addColorStop(1, 'rgba(0,0,0,0.12)');
    x.fillStyle = spot;
    x.fillRect(0, 0, w, h);
    // the clock's shadow on the wall
    x.save();
    x.shadowColor = 'rgba(40,30,20,0.45)';
    x.shadowBlur = R * 0.12 * dpr;
    x.shadowOffsetY = R * 0.06 * dpr;
    x.fillStyle = '#ddd';
    x.beginPath();
    x.arc(cx, cy, R * 1.04, 0, TAU);
    x.fill();
    x.restore();
    // spun aluminium rim: concentric lathe marks with a conic sheen
    x.save();
    x.beginPath();
    x.arc(cx, cy, R * 1.04, 0, TAU);
    x.arc(cx, cy, R * 0.985, 0, TAU, true);
    x.clip('evenodd');
    if (x.createConicGradient) {
      const cg = x.createConicGradient(-0.7, cx, cy);
      cg.addColorStop(0, '#f6f7f8');
      cg.addColorStop(0.12, '#9ea3a8');
      cg.addColorStop(0.25, '#e4e7ea');
      cg.addColorStop(0.38, '#8d9298');
      cg.addColorStop(0.5, '#f1f3f4');
      cg.addColorStop(0.62, '#a3a8ad');
      cg.addColorStop(0.75, '#dfe2e5');
      cg.addColorStop(0.88, '#93989e');
      cg.addColorStop(1, '#f6f7f8');
      x.fillStyle = cg;
    } else x.fillStyle = '#c9ccd0';
    x.fillRect(cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2);
    for (let i = 0; i < 50; i++) {
      x.strokeStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)';
      x.lineWidth = Math.max(0.4, R * 0.0012);
      x.beginPath();
      x.arc(cx, cy, R * (0.985 + (i / 50) * 0.055), 0, TAU);
      x.stroke();
    }
    x.restore();
    // dial
    const dg = x.createRadialGradient(cx - R * 0.2, cy - R * 0.3, 0, cx, cy, R);
    dg.addColorStop(0, '#f8f6f0');
    dg.addColorStop(1, '#ebe7dd');
    x.fillStyle = dg;
    x.beginPath();
    x.arc(cx, cy, R * 0.985, 0, TAU);
    x.fill();
    x.save();
    x.beginPath();
    x.arc(cx, cy, R * 0.985, 0, TAU);
    x.clip();
    grain(x, cx - R, cy - R, R * 2, R * 2, 0.06, 'multiply', 5);
    // the rim's shadow on the dial
    const rs = x.createRadialGradient(cx, cy, R * 0.9, cx, cy + R * 0.02, R * 0.99);
    rs.addColorStop(0, 'rgba(0,0,0,0)');
    rs.addColorStop(1, 'rgba(0,0,0,0.16)');
    x.fillStyle = rs;
    x.fillRect(cx - R, cy - R, R * 2, R * 2);
    x.restore();
    // strokes
    x.fillStyle = '#16161a';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      const big = i % 5 === 0;
      const len = big ? R * 0.11 : R * 0.035;
      const wd = big ? R * 0.024 : R * 0.007;
      x.save();
      x.translate(cx, cy);
      x.rotate(a);
      x.fillRect(-wd / 2, -R * 0.93, wd, len);
      x.restore();
    }
    // numerals, small and geometric
    x.font = `400 ${R * 0.085}px ${GEOMETRIC}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#16161a';
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * TAU - Math.PI / 2;
      x.fillText(String(n), cx + Math.cos(a) * R * 0.71, cy + Math.sin(a) * R * 0.71 + R * 0.004);
    }
    // a single, quiet line of type
    x.font = `500 ${R * 0.03}px ${GEOMETRIC}`;
    x.fillStyle = 'rgba(22,22,26,0.55)';
    x.fillText('W E I M A R   ·   1 9 1 9', cx, cy + R * 0.36);

    const glass = surface(w, h, dpr);
    const gx = glass.ctx;
    gx.save();
    gx.beginPath();
    gx.arc(cx, cy, R * 0.985, 0, TAU);
    gx.clip();
    const gl = gx.createLinearGradient(cx - R, cy - R, cx + R * 0.2, cy + R * 0.2);
    gl.addColorStop(0, 'rgba(255,255,255,0.28)');
    gl.addColorStop(0.45, 'rgba(255,255,255,0.04)');
    gl.addColorStop(0.46, 'rgba(255,255,255,0)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    gx.fillStyle = gl;
    gx.beginPath();
    gx.ellipse(cx - R * 0.25, cy - R * 0.35, R * 0.95, R * 0.62, -0.75, 0, TAU);
    gx.fill();
    gx.restore();
    return { w, h, R, cx, cy, back, glass };
  }

  function hand(x, ang, len, tail, wd, color, sh, z) {
    const { cx, cy, R } = S;
    // shadow first, offset by how high the hand sits above the dial
    x.save();
    x.translate(cx + R * 0.006 * z, cy + R * 0.014 * z);
    x.rotate(ang);
    x.fillStyle = `rgba(30,20,10,${sh})`;
    x.beginPath();
    x.moveTo(-wd / 2, tail);
    x.lineTo(-wd / 2, -len);
    x.lineTo(wd / 2, -len);
    x.lineTo(wd / 2, tail);
    x.closePath();
    x.fill();
    x.restore();
    x.save();
    x.translate(cx, cy);
    x.rotate(ang);
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(-wd / 2, tail);
    x.lineTo(-wd / 2, -len);
    x.lineTo(wd / 2, -len);
    x.lineTo(wd / 2, tail);
    x.closePath();
    x.fill();
    x.restore();
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { R, cx, cy } = S;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    const hourA = ((t.hour % 12) / 12) * TAU;
    const minA = (t.min / 60) * TAU;
    const secA = (t.sec / 60) * TAU;
    hand(x, hourA, R * 0.55, R * 0.12, R * 0.05, '#16161a', 0.2, 1);
    hand(x, minA, R * 0.86, R * 0.14, R * 0.034, '#16161a', 0.2, 1.6);
    // seconds: a fine red needle with a counterweight
    x.save();
    x.translate(cx + R * 0.012 * 2.2, cy + R * 0.028 * 2.2 * 0.5);
    x.rotate(secA);
    x.fillStyle = 'rgba(30,20,10,0.16)';
    x.fillRect(-R * 0.005, -R * 0.9, R * 0.01, R * 1.12);
    x.restore();
    x.save();
    x.translate(cx, cy);
    x.rotate(secA);
    x.fillStyle = '#d03a22';
    x.fillRect(-R * 0.0055, -R * 0.9, R * 0.011, R * 1.12);
    x.fillRect(-R * 0.018, R * 0.12, R * 0.036, R * 0.1);
    x.beginPath();
    x.arc(0, 0, R * 0.028, 0, TAU);
    x.fill();
    x.restore();
    x.fillStyle = '#16161a';
    x.beginPath();
    x.arc(cx, cy, R * 0.012, 0, TAU);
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
