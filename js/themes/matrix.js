// Matriz de LED — a sign made of individual red LEDs. The time is set in a chunky 5×7
// face at double size; below it a ticker steps the date along, one column at a time.
import { layer, surface, grain, roundRect, TAU } from '../lib/canvas.js';
import { columns57 } from '../lib/fonts.js';
import { DIAS, MESES, displayHour, pad2 } from '../time.js';
import { makeRng } from '../lib/rng.js';

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let lastKey = '';

  function layout(w, h) {
    const portrait = w / h < 1.0;
    const cols = portrait ? 30 : 96;
    const rows = portrait ? 51 : 27;
    const pitch = Math.min((w * 0.94) / (cols + 2), (h * 0.9) / (rows + 2));
    const PW = pitch * (cols + 2);
    const PH = pitch * (rows + 2);
    const X = (w - PW) / 2 + pitch;
    const Y = (h - PH) / 2 + pitch;
    return { portrait, cols, rows, pitch, X, Y, PW, PH };
  }

  function ledSprite(p, on, dpr) {
    const s = surface(p * 3, p * 3, dpr);
    const x = s.ctx;
    const c = p * 1.5;
    const r = p * 0.36;
    if (on) {
      const g = x.createRadialGradient(c, c, 0, c, c, p * 1.5);
      g.addColorStop(0, 'rgba(255,90,40,0.55)');
      g.addColorStop(0.3, 'rgba(255,40,10,0.22)');
      g.addColorStop(1, 'rgba(255,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, p * 3, p * 3);
      const core = x.createRadialGradient(c - r * 0.2, c - r * 0.25, 0, c, c, r);
      core.addColorStop(0, '#fff2e0');
      core.addColorStop(0.35, '#ff8a5c');
      core.addColorStop(0.8, '#ff2a12');
      core.addColorStop(1, '#b30d05');
      x.fillStyle = core;
      x.beginPath();
      x.arc(c, c, r, 0, TAU);
      x.fill();
    } else {
      const g = x.createRadialGradient(c - r * 0.3, c - r * 0.35, 0, c, c, r);
      g.addColorStop(0, '#5a2420');
      g.addColorStop(0.6, '#2e0f0c');
      g.addColorStop(1, '#170605');
      x.fillStyle = g;
      x.beginPath();
      x.arc(c, c, r, 0, TAU);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,0.12)';
      x.beginPath();
      x.ellipse(c - r * 0.35, c - r * 0.4, r * 0.28, r * 0.16, -0.6, 0, TAU);
      x.fill();
    }
    return s;
  }

  function build(w, h, dpr) {
    const g = layout(w, h);
    const { cols, rows, pitch, X, Y, PW, PH } = g;
    const back = surface(w, h, dpr);
    const b = back.ctx;
    const bg = b.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#141414');
    bg.addColorStop(1, '#070707');
    b.fillStyle = bg;
    b.fillRect(0, 0, w, h);
    grain(b, 0, 0, w, h, 0.05, 'overlay', 31);
    // anodised frame and the circuit board behind the LEDs
    const fx = X - pitch;
    const fy = Y - pitch;
    b.save();
    b.shadowColor = 'rgba(0,0,0,0.9)';
    b.shadowBlur = pitch * 2 * dpr;
    b.fillStyle = '#1b1b1d';
    b.beginPath();
    roundRect(b, fx - pitch * 0.6, fy - pitch * 0.6, PW + pitch * 1.2, PH + pitch * 1.2, pitch * 0.6);
    b.fill();
    b.restore();
    const fg = b.createLinearGradient(0, fy - pitch * 0.6, 0, fy + PH + pitch * 0.6);
    fg.addColorStop(0, '#3a3a3d');
    fg.addColorStop(0.5, '#1d1d1f');
    fg.addColorStop(1, '#0f0f10');
    b.strokeStyle = fg;
    b.lineWidth = pitch * 0.5;
    b.beginPath();
    roundRect(b, fx - pitch * 0.35, fy - pitch * 0.35, PW + pitch * 0.7, PH + pitch * 0.7, pitch * 0.5);
    b.stroke();
    b.fillStyle = '#0a0b0a';
    b.fillRect(fx, fy, PW, PH);
    b.strokeStyle = 'rgba(40,60,45,0.25)';
    b.lineWidth = Math.max(0.5, pitch * 0.05);
    b.beginPath();
    for (let c = 0; c <= cols; c++) {
      b.moveTo(X + c * pitch, Y - pitch * 0.5);
      b.lineTo(X + c * pitch, Y + rows * pitch);
    }
    for (let r = 0; r <= rows; r++) {
      b.moveTo(X - pitch * 0.5, Y + r * pitch);
      b.lineTo(X + cols * pitch, Y + r * pitch);
    }
    b.stroke();
    for (const [sx, sy] of [
      [fx - pitch * 0.3, fy - pitch * 0.3],
      [fx + PW + pitch * 0.3, fy - pitch * 0.3],
      [fx - pitch * 0.3, fy + PH + pitch * 0.3],
      [fx + PW + pitch * 0.3, fy + PH + pitch * 0.3],
    ]) {
      const sg = b.createRadialGradient(sx - pitch * 0.1, sy - pitch * 0.1, 0, sx, sy, pitch * 0.3);
      sg.addColorStop(0, '#d0d0d4');
      sg.addColorStop(1, '#3a3a3e');
      b.fillStyle = sg;
      b.beginPath();
      b.arc(sx, sy, pitch * 0.28, 0, TAU);
      b.fill();
    }
    const off = ledSprite(pitch, false, dpr);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) b.drawImage(off.canvas, X + c * pitch - pitch, Y + r * pitch - pitch, pitch * 3, pitch * 3);
    }
    // a faint light leak at the panel's lower edge, as from a lens
    const on = ledSprite(pitch, true, dpr);
    const rng = makeRng(7);
    const gain = new Float32Array(cols * rows).map(() => 0.85 + rng.next() * 0.15);
    return { w, h, dpr, g, back, on, gain, buf: new Uint8Array(cols * rows) };
  }

  function blit(buf, g, colsData, x0, y0, scale = 1) {
    for (let c = 0; c < colsData.length; c++) {
      const col = colsData[c];
      for (let r = 0; r < 7; r++) {
        if (!col[r]) continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const X = x0 + c * scale + sx;
            const Y = y0 + r * scale + sy;
            if (X >= 0 && X < g.cols && Y >= 0 && Y < g.rows) buf[Y * g.cols + X] = 1;
          }
        }
      }
    }
  }

  function width57(colsData, scale) {
    return colsData.length * scale;
  }

  let tickerText = '';
  let tickerCols = [];
  function frame(t) {
    if (!S) return;
    const g = S.g;
    const hh = displayHour(t.h, env.h24);
    const H = env.h24 ? pad2(hh) : String(hh).padStart(2, ' ');
    const colon = t.milli < 500;
    const text = `${DIAS[t.wday]}, ${t.day} de ${MESES[t.month]} de ${t.year}   ·   `.toUpperCase();
    if (text !== tickerText) {
      tickerText = text;
      tickerCols = columns57(text + text, 1);
    }
    const loop = tickerCols.length / 2;
    const step = Math.floor((t.ms / 1000) * 16) % loop;
    const key = `${H}${t.m}${t.s}${colon}${step}`;
    if (key === lastKey) return;
    lastKey = key;
    const buf = S.buf;
    buf.fill(0);
    const sep = colon ? ':' : ' ';
    if (!g.portrait) {
      const time = columns57(`${H}${sep}${pad2(t.m)}${sep}${pad2(t.s)}`, 1);
      const tw = width57(time, 2);
      blit(buf, g, time, Math.floor((g.cols - tw) / 2) + 1, 2, 2);
      blit(buf, g, tickerCols.slice(step, step + g.cols), 0, 19, 1);
    } else {
      const hcols = columns57(H, 1);
      const mcols = columns57(pad2(t.m), 1);
      blit(buf, g, hcols, Math.floor((g.cols - width57(hcols, 2)) / 2) + 1, 2, 2);
      blit(buf, g, mcols, Math.floor((g.cols - width57(mcols, 2)) / 2) + 1, 19, 2);
      if (colon) {
        buf[17 * g.cols + 14] = buf[17 * g.cols + 15] = 1;
      }
      const scols = columns57(pad2(t.s), 1);
      blit(buf, g, scols, Math.floor((g.cols - width57(scols, 1)) / 2) + 1, 35, 1);
      blit(buf, g, tickerCols.slice(step, step + g.cols), 0, 43, 1);
    }
    const x = ctx;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    x.save();
    x.globalCompositeOperation = 'lighter';
    const p = g.pitch;
    const sp = S.on.canvas;
    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        const i = r * g.cols + c;
        if (!buf[i]) continue;
        x.globalAlpha = S.gain[i];
        x.drawImage(sp, g.X + c * p - p, g.Y + r * p - p, p * 3, p * 3);
      }
    }
    x.restore();
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
      lastKey = '';
    },
    frame,
    destroy() {
      S = null;
    },
  };
}

export default { create };
