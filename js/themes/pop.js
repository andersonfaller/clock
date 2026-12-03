// Pop — a comic-book panel: a twin-bell alarm clock inked in thick black lines on a
// field of Ben-Day dots. "TIC!" and "TAC!" burst out on alternate seconds, a caption
// box keeps the time ("ENQUANTO ISSO, ÀS 10:09…") and someone off-panel exclaims it in
// words. On the hour, the bells ring. Cheap newsprint, slightly off-register.
import { layer, surface, TAU, clamp, ease, hasFont } from '../lib/canvas.js';
import { makeRng } from '../lib/rng.js';
import { displayHour, pad2 } from '../time.js';

const COMIC_FACE = "'Bangers', 'Komika Axis', 'Impact', 'Haettenschweiler', 'Arial Black', 'Helvetica Neue', sans-serif";
// condensed display faces have one weight; without them, ask the fallback for its heaviest italic
let comicStyle = null;
function comic(size) {
  if (comicStyle === null) comicStyle = ['Bangers', 'Komika Axis', 'Impact', 'Haettenschweiler'].some(hasFont) ? '400' : 'italic 900';
  return `${comicStyle} ${size}px ${COMIC_FACE}`;
}
const INK = '#141210';
const RED = '#e3262b';
const YEL = '#ffd31a';
const CYAN = '#25a8e0';
const PAPER = '#f7f0dc';

const UNITS = ['', 'UM', 'DOIS', 'TRÊS', 'QUATRO', 'CINCO', 'SEIS', 'SETE', 'OITO', 'NOVE'];
const TEENS = ['DEZ', 'ONZE', 'DOZE', 'TREZE', 'CATORZE', 'QUINZE', 'DEZESSEIS', 'DEZESSETE', 'DEZOITO', 'DEZENOVE'];
const TENS = ['', '', 'VINTE', 'TRINTA', 'QUARENTA', 'CINQUENTA'];
const HOURS_F = ['MEIA-NOITE', 'UMA', 'DUAS', 'TRÊS', 'QUATRO', 'CINCO', 'SEIS', 'SETE', 'OITO', 'NOVE', 'DEZ', 'ONZE', 'MEIO-DIA'];

function minutesWords(m) {
  if (m === 30) return 'MEIA';
  if (m < 10) return UNITS[m];
  if (m < 20) return TEENS[m - 10];
  const u = m % 10;
  return TENS[Math.floor(m / 10)] + (u ? ' E ' + UNITS[u] : '');
}

// "JÁ SÃO DEZ E NOVE" / "DA MANHÃ?!"
export function exclaim(h, m) {
  const h12 = h === 0 || h === 12 ? h : h % 12;
  const name = h12 === 0 ? HOURS_F[0] : h12 === 12 ? HOURS_F[12] : HOURS_F[h12];
  const singular = h12 === 0 || h12 === 12 || h12 === 1;
  let line = `JÁ ${singular ? 'É' : 'SÃO'} ${name}`;
  if (m === 0) {
    if (h12 !== 0 && h12 !== 12) line += h12 === 1 ? ' HORA' : ' HORAS';
  } else line += ` E ${minutesWords(m)}`;
  let part = '';
  if (h12 !== 0 && h12 !== 12) part = h < 6 ? 'DA MADRUGADA' : h < 12 ? 'DA MANHÃ' : h < 18 ? 'DA TARDE' : 'DA NOITE';
  return part ? [line, `${part}?!`] : [`${line}?!`];
}

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;

  function build(w, h, dpr) {
    const portrait = w / h < 0.85;
    const R = portrait ? Math.min(w * 0.33, h * 0.2) : Math.min(h * 0.3, w * 0.22);
    const cx = portrait ? w / 2 : w * 0.44;
    const cy = portrait ? h * 0.47 : h * 0.53;
    const s = { w, h, dpr, R, cx, cy, portrait };
    const back = surface(w, h, dpr);
    const x = back.ctx;
    const gut = Math.min(w, h) * 0.025;
    s.gut = gut;
    // page and panel
    x.fillStyle = PAPER;
    x.fillRect(0, 0, w, h);
    const px0 = gut;
    const py0 = gut;
    const pw = w - gut * 2;
    const ph = h - gut * 2;
    x.save();
    x.beginPath();
    x.rect(px0, py0, pw, ph);
    x.clip();
    x.fillStyle = YEL;
    x.fillRect(px0, py0, pw, ph);
    // radial burst behind the clock
    const n = 36;
    const far = Math.hypot(w, h);
    for (let i = 0; i < n; i++) {
      if (i % 2) continue;
      const a0 = (i / n) * TAU;
      const a1 = ((i + 1) / n) * TAU;
      x.fillStyle = '#ffb81a';
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx + Math.cos(a0) * far, cy + Math.sin(a0) * far);
      x.lineTo(cx + Math.cos(a1) * far, cy + Math.sin(a1) * far);
      x.closePath();
      x.fill();
    }
    // Ben-Day dots, growing away from the clock
    {
      const step = Math.max(7, Math.min(w, h) * 0.018);
      x.fillStyle = 'rgba(227,38,43,0.55)';
      const maxD = Math.hypot(w, h) * 0.6;
      x.save();
      x.translate(cx, cy);
      x.rotate(Math.PI / 4);
      const ext = far;
      for (let gy = -ext; gy < ext; gy += step) {
        for (let gx = -ext; gx < ext; gx += step) {
          // back to screen space to test bounds
          const sx = cx + (gx - gy) * Math.SQRT1_2;
          const sy = cy + (gx + gy) * Math.SQRT1_2;
          if (sx < px0 - step || sx > px0 + pw + step || sy < py0 - step || sy > py0 + ph + step) continue;
          const d = Math.hypot(sx - cx, sy - cy);
          const r = step * 0.42 * clamp((d - R * 1.1) / maxD, 0, 1) ** 0.8;
          if (r < 0.4) continue;
          x.beginPath();
          x.arc(gx, gy, r, 0, TAU);
          x.fill();
        }
      }
      x.restore();
    }
    x.restore();
    x.strokeStyle = INK;
    x.lineWidth = Math.max(3, Math.min(w, h) * 0.007);
    x.strokeRect(px0, py0, pw, ph);
    s.panel = { x: px0, y: py0, w: pw, h: ph };

    // the clock's flat comic shadow, in dots
    {
      x.save();
      x.beginPath();
      x.ellipse(cx + R * 0.12, cy + R * 1.32, R * 1.05, R * 0.16, 0, 0, TAU);
      x.clip();
      x.fillStyle = INK;
      const st = Math.max(4, R * 0.04);
      for (let yy = cy + R * 1.1; yy < cy + R * 1.55; yy += st) {
        for (let xx = cx - R; xx < cx + R * 1.3; xx += st) x.fillRect(xx + ((yy / st) % 2) * st * 0.5, yy, st * 0.45, st * 0.45);
      }
      x.restore();
    }
    s.back = back;
    s.body = bodySprite(R, dpr);
    s.grainTile = null;
    return s;
  }

  // ink a path: off-register cyan first, then the black line
  function ink(x, path, lw, R) {
    x.save();
    x.translate(R * 0.012, R * 0.008);
    x.strokeStyle = 'rgba(37,168,224,0.55)';
    x.lineWidth = lw;
    x.stroke(path);
    x.restore();
    x.strokeStyle = INK;
    x.lineWidth = lw;
    x.stroke(path);
  }

  function dots(x, path, R, color, from, to) {
    // halftone shading along a direction, inside a path
    x.save();
    x.clip(path);
    const st = Math.max(3, R * 0.035);
    x.fillStyle = color;
    for (let yy = -R * 1.6; yy < R * 1.6; yy += st) {
      for (let xx = -R * 1.6; xx < R * 1.6; xx += st) {
        const ox = xx + (Math.round(yy / st) % 2 ? st / 2 : 0);
        const f = clamp(((ox - from[0]) * (to[0] - from[0]) + (yy - from[1]) * (to[1] - from[1])) / ((to[0] - from[0]) ** 2 + (to[1] - from[1]) ** 2), 0, 1);
        const r = st * 0.5 * f;
        if (r < 0.35) continue;
        x.beginPath();
        x.arc(ox, yy, r, 0, TAU);
        x.fill();
      }
    }
    x.restore();
  }

  function bodySprite(R, dpr) {
    const S2 = R * 3.2;
    const sp = surface(S2, S2, dpr);
    const x = sp.ctx;
    x.translate(S2 / 2, S2 / 2);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    const lw = R * 0.045;
    // legs
    for (const sx of [-1, 1]) {
      const leg = new Path2D();
      leg.moveTo(sx * R * 0.55, R * 0.8);
      leg.lineTo(sx * R * 0.82, R * 1.22);
      leg.lineTo(sx * R * 0.62, R * 1.26);
      leg.lineTo(sx * R * 0.4, R * 0.9);
      leg.closePath();
      x.fillStyle = '#c9ccd2';
      x.fill(leg);
      ink(x, leg, lw * 0.8, R);
      const foot = new Path2D();
      foot.ellipse(sx * R * 0.74, R * 1.25, R * 0.16, R * 0.07, 0, 0, TAU);
      x.fillStyle = INK;
      x.fill(foot);
    }
    // bells and their stems
    for (const sx of [-1, 1]) {
      x.save();
      x.translate(sx * R * 0.62, -R * 0.86);
      x.rotate(sx * 0.62);
      const bell = new Path2D();
      bell.moveTo(-R * 0.42, R * 0.12);
      bell.bezierCurveTo(-R * 0.42, -R * 0.32, -R * 0.2, -R * 0.42, 0, -R * 0.42);
      bell.bezierCurveTo(R * 0.2, -R * 0.42, R * 0.42, -R * 0.32, R * 0.42, R * 0.12);
      bell.closePath();
      x.fillStyle = '#d7dae0';
      x.fill(bell);
      dots(x, bell, R, 'rgba(20,18,16,0.55)', [-R * 0.2, -R * 0.3], [R * 0.5, R * 0.1]);
      // shine
      x.strokeStyle = '#fff';
      x.lineWidth = R * 0.04;
      x.beginPath();
      x.arc(0, R * 0.05, R * 0.3, -2.6, -2.0);
      x.stroke();
      ink(x, bell, lw, R);
      const knob = new Path2D();
      knob.arc(0, -R * 0.46, R * 0.07, 0, TAU);
      x.fillStyle = '#d7dae0';
      x.fill(knob);
      ink(x, knob, lw * 0.7, R);
      x.restore();
    }
    // handle arc over the top
    {
      const hp = new Path2D();
      hp.arc(0, -R * 0.62, R * 0.62, Math.PI * 1.18, Math.PI * 1.82);
      x.strokeStyle = INK;
      x.lineWidth = R * 0.11;
      x.stroke(hp);
      x.strokeStyle = '#c9ccd2';
      x.lineWidth = R * 0.05;
      x.stroke(hp);
    }
    // body: red drum
    const body = new Path2D();
    body.arc(0, 0, R, 0, TAU);
    x.fillStyle = RED;
    x.fill(body);
    dots(x, body, R, 'rgba(110,8,12,0.6)', [-R * 0.3, -R * 0.3], [R * 0.9, R * 0.9]);
    x.strokeStyle = '#fff';
    x.lineWidth = R * 0.05;
    x.beginPath();
    x.arc(0, 0, R * 0.9, -2.75, -2.25);
    x.stroke();
    x.beginPath();
    x.arc(0, 0, R * 0.9, -2.12, -2.0);
    x.stroke();
    ink(x, body, lw * 1.2, R);
    // face
    const face = new Path2D();
    face.arc(0, 0, R * 0.8, 0, TAU);
    x.fillStyle = '#fffdf4';
    x.fill(face);
    dots(x, face, R, 'rgba(20,18,16,0.3)', [-R * 0.1, -R * 0.1], [R * 0.9, R * 0.8]);
    ink(x, face, lw * 0.8, R);
    // ticks and numerals
    x.strokeStyle = INK;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const big = i % 5 === 0;
      if (!big) {
        x.fillStyle = INK;
        x.beginPath();
        x.arc(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72, R * 0.01, 0, TAU);
        x.fill();
      }
    }
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = comic(R * 0.2);
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * TAU - Math.PI / 2;
      const px = Math.cos(a) * R * 0.58;
      const py = Math.sin(a) * R * 0.58;
      x.save();
      x.translate(px, py);
      x.rotate(-0.08);
      x.fillStyle = 'rgba(37,168,224,0.6)';
      x.fillText(String(n), R * 0.01, R * 0.008);
      x.fillStyle = INK;
      x.fillText(String(n), 0, 0);
      x.restore();
    }
    x.font = comic(R * 0.075);
    x.fillStyle = RED;
    x.fillText('SUPER RELÓGIO', 0, R * 0.3);
    sp.S2 = S2;
    return sp;
  }

  function burst(x, px, py, r, seed, text, scale, alpha, rot, color) {
    const rng = makeRng(seed);
    const n = 16;
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const rr = i % 2 ? r * rng.range(0.55, 0.68) : r * rng.range(0.9, 1.15);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.78]);
    }
    x.save();
    x.globalAlpha = alpha;
    x.translate(px, py);
    x.rotate(rot);
    x.scale(scale, scale);
    const path = new Path2D();
    pts.forEach(([a, b], i) => (i ? path.lineTo(a, b) : path.moveTo(a, b)));
    path.closePath();
    x.fillStyle = color;
    x.fill(path);
    x.save();
    x.scale(0.78, 0.78);
    x.fillStyle = '#fff6b0';
    x.fill(path);
    x.restore();
    x.lineJoin = 'round';
    x.strokeStyle = INK;
    x.lineWidth = r * 0.05;
    x.stroke(path);
    x.font = comic(r * 0.62);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = r * 0.1;
    x.strokeStyle = INK;
    x.strokeText(text, 0, r * 0.04);
    x.fillStyle = color;
    x.fillText(text, 0, r * 0.04);
    x.restore();
  }

  function caption(x, text, X, Y, maxW, size) {
    x.font = comic(size);
    const tw = Math.min(maxW, x.measureText(text).width);
    const pad = size * 0.45;
    x.save();
    x.fillStyle = INK;
    x.fillRect(X + size * 0.12, Y + size * 0.12, tw + pad * 2, size + pad * 1.4);
    x.fillStyle = '#fff1a8';
    x.fillRect(X, Y, tw + pad * 2, size + pad * 1.4);
    x.strokeStyle = INK;
    x.lineWidth = Math.max(2, size * 0.08);
    x.strokeRect(X, Y, tw + pad * 2, size + pad * 1.4);
    x.fillStyle = INK;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillText(text, X + pad, Y + (size + pad * 1.4) / 2 + size * 0.04, maxW);
    x.restore();
  }

  function balloon(x, lines, cxB, cyB, size, tailTo, maxW) {
    x.font = comic(size);
    let tw = Math.max(...lines.map((l) => x.measureText(l).width));
    if (tw * 1.24 + size * 2.8 > maxW) {
      size *= maxW / (tw * 1.24 + size * 2.8);
      x.font = comic(size);
      tw = Math.max(...lines.map((l) => x.measureText(l).width));
    }
    const bw = tw * 0.62 + size * 1.4;
    const bh = (lines.length * size * 1.1) * 0.62 + size * 1.1;
    const path = new Path2D();
    path.ellipse(cxB, cyB, bw, bh, 0, 0, TAU);
    // tail
    const a = Math.atan2(tailTo[1] - cyB, tailTo[0] - cxB);
    const bx = cxB + Math.cos(a) * bw * 0.85;
    const by = cyB + Math.sin(a) * bh * 0.85;
    const tail = new Path2D();
    tail.moveTo(bx - Math.sin(a) * size * 0.6, by + Math.cos(a) * size * 0.6);
    tail.quadraticCurveTo((bx + tailTo[0]) / 2, (by + tailTo[1]) / 2 - size * 0.4, tailTo[0], tailTo[1]);
    tail.quadraticCurveTo((bx + tailTo[0]) / 2 + size * 0.2, (by + tailTo[1]) / 2, bx + Math.sin(a) * size * 0.6, by - Math.cos(a) * size * 0.6);
    tail.closePath();
    x.save();
    x.lineJoin = 'round';
    x.fillStyle = '#fff';
    x.strokeStyle = INK;
    x.lineWidth = Math.max(2, size * 0.09);
    x.stroke(tail);
    x.stroke(path);
    x.fill(tail);
    x.fill(path);
    x.fillStyle = INK;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, cxB, cyB + (i - (lines.length - 1) / 2) * size * 1.1 + size * 0.05));
    x.restore();
  }

  function frame(t) {
    if (!S) return;
    const x = ctx;
    const { R, cx, cy, w, h, panel, portrait } = S;
    x.drawImage(S.back.canvas, 0, 0, w, h);
    const ringing = t.m === 0 && t.s < 4;
    const shake = ringing ? Math.sin(t.ms / 22) * 0.05 : Math.sin(t.ms / 60) * 0.004 * (t.milli < 120 ? 1 : 0);
    const hop = ringing ? Math.abs(Math.sin(t.ms / 45)) * R * 0.03 : 0;

    x.save();
    x.beginPath();
    x.rect(panel.x, panel.y, panel.w, panel.h);
    x.clip();
    x.save();
    x.translate(cx, cy - hop);
    x.rotate(shake);
    const b = S.body;
    x.drawImage(b.canvas, -b.S2 / 2, -b.S2 / 2, b.S2, b.S2);
    // hammer between the bells
    {
      const ha = ringing ? Math.sin(t.ms / 18) * 0.5 : 0;
      x.save();
      x.translate(0, -R * 0.98);
      x.rotate(ha);
      x.strokeStyle = INK;
      x.lineWidth = R * 0.05;
      x.beginPath();
      x.moveTo(0, R * 0.05);
      x.lineTo(0, -R * 0.22);
      x.stroke();
      x.fillStyle = '#c9ccd2';
      x.beginPath();
      x.arc(0, -R * 0.26, R * 0.07, 0, TAU);
      x.fill();
      x.lineWidth = R * 0.03;
      x.stroke();
      x.restore();
    }
    // speed arcs behind the seconds hand
    const sec = t.s + ease.outBack(clamp(t.milli / 160, 0, 1));
    const sa = (sec / 60) * TAU - Math.PI / 2;
    x.strokeStyle = INK;
    x.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const rr = R * (0.38 + k * 0.1);
      x.lineWidth = R * 0.018;
      x.globalAlpha = 0.65 - k * 0.15;
      x.beginPath();
      x.arc(0, 0, rr, sa - 0.42 + k * 0.05, sa - 0.12);
      x.stroke();
    }
    x.globalAlpha = 1;
    const hand = (ang, len, wd, color) => {
      x.save();
      x.rotate(ang);
      const p = new Path2D();
      p.moveTo(-wd, R * 0.1);
      p.lineTo(-wd * 0.8, -len + wd * 2);
      p.lineTo(0, -len);
      p.lineTo(wd * 0.8, -len + wd * 2);
      p.lineTo(wd, R * 0.1);
      p.closePath();
      x.save();
      x.translate(R * 0.012, R * 0.008);
      x.strokeStyle = 'rgba(37,168,224,0.55)';
      x.lineWidth = R * 0.03;
      x.stroke(p);
      x.restore();
      x.fillStyle = color;
      x.fill(p);
      x.strokeStyle = INK;
      x.lineWidth = R * 0.03;
      x.lineJoin = 'round';
      x.stroke(p);
      x.strokeStyle = 'rgba(255,255,255,0.8)';
      x.lineWidth = R * 0.012;
      x.beginPath();
      x.moveTo(-wd * 0.3, -R * 0.02);
      x.lineTo(-wd * 0.25, -len * 0.7);
      x.stroke();
      x.restore();
    };
    hand(((t.hour % 12) / 12) * TAU, R * 0.42, R * 0.055, INK);
    hand((t.min / 60) * TAU, R * 0.66, R * 0.04, INK);
    x.save();
    x.rotate(sa + Math.PI / 2);
    x.fillStyle = RED;
    x.strokeStyle = INK;
    x.lineWidth = R * 0.018;
    x.beginPath();
    x.rect(-R * 0.012, -R * 0.7, R * 0.024, R * 0.84);
    x.fill();
    x.stroke();
    x.restore();
    x.fillStyle = INK;
    x.beginPath();
    x.arc(0, 0, R * 0.06, 0, TAU);
    x.fill();
    x.fillStyle = YEL;
    x.beginPath();
    x.arc(0, 0, R * 0.025, 0, TAU);
    x.fill();
    x.restore();

    // TIC! / TAC! / TRIIIM!
    {
      const pop = ease.outBack(clamp(t.milli / 150, 0, 1));
      const fade = 1 - clamp((t.milli - 700) / 300, 0, 1);
      const even = t.s % 2 === 0;
      const text = ringing ? 'TRIIIM!' : even ? 'TIC!' : 'TAC!';
      const br = R * (ringing ? 0.62 : 0.42);
      let bx;
      let by;
      if (portrait) {
        bx = ringing ? cx : cx + (even ? 1 : -1) * R * 0.85;
        by = ringing ? cy - R * 1.75 : cy - R * 1.5;
      } else {
        bx = ringing ? cx + R * 1.45 : cx + (even ? 1 : -1) * R * 1.25;
        by = ringing ? cy - R * 0.85 : cy - R * 1.05;
      }
      const col = ringing ? RED : even ? RED : CYAN;
      burst(x, bx, by, br, t.s * 7 + 1, text, 0.6 + 0.4 * pop, ringing ? 1 : fade, (even ? 0.12 : -0.12) + (ringing ? Math.sin(t.ms / 40) * 0.05 : 0), col);
    }
    x.restore();

    // caption and the exclamation
    const hh = displayHour(t.h, env.h24);
    const hs = env.h24 ? pad2(hh) : String(hh);
    const capSize = Math.max(14, Math.min(w, h) * (portrait ? 0.042 : 0.038));
    caption(x, `ENQUANTO ISSO, ÀS ${hs}:${pad2(t.m)}…`, panel.x + capSize * 0.6, panel.y + capSize * 0.6, panel.w * 0.8, capSize);
    const lines = exclaim(t.h, t.m);
    const bs = Math.max(13, Math.min(w, h) * (portrait ? 0.04 : 0.036));
    if (portrait) {
      balloon(x, lines, w * 0.5, h - S.gut - bs * 3.4, bs, [w - S.gut, h - S.gut * 0.5], panel.w * 0.92);
    } else {
      balloon(x, lines, w * 0.78, h * 0.78, bs, [w - S.gut * 0.5, h - S.gut], w * 0.4);
    }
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
