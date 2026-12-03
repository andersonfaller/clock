// Nixie — six cold-cathode tubes on a walnut plinth, two neon bulbs for the colons.
// Every cathode is a bent wire stacked behind the others; the lit one glows through
// the honeycomb anode. At the top of each minute the tubes run through all their
// digits, as real nixie clocks do to keep the cathodes healthy.
import { TAU, layer, surface, clamp, grain, ease } from '../lib/canvas.js';
import { NIXIE, NIXIE_DEPTH } from '../lib/fonts.js';
import { displayHour, pad2 } from '../time.js';
import { makeRng } from '../lib/rng.js';

const PATHS = Object.fromEntries(Object.entries(NIXIE).map(([d, p]) => [d, new Path2D(p)]));

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  const tubes = Array.from({ length: 6 }, () => ({ cur: -1, prev: -1, since: 0 }));
  const rng = makeRng(42);
  const flick = tubes.map(() => rng.range(0, 1000));

  function geometry(w, h) {
    const portrait = w / h < 0.9;
    let tw;
    const rows = [];
    if (!portrait) {
      tw = Math.min((w * 0.92) / 7.74, (h * 0.78) / 3.15);
      const gap = tw * 0.12;
      const cw = tw * 0.45;
      const total = 6 * tw + 2 * cw + 7 * gap;
      let x = (w - total) / 2;
      const items = [];
      for (let i = 0; i < 6; i++) {
        items.push({ kind: 'tube', i, x });
        x += tw + gap;
        if (i === 1 || i === 3) {
          items.push({ kind: 'colon', x, w: cw });
          x += cw + gap;
        }
      }
      rows.push({ items, x0: (w - total) / 2, x1: (w + total) / 2 });
    } else {
      tw = Math.min((w * 0.78) / 2.12, (h * 0.94) / 9.7);
      const gap = tw * 0.12;
      const total = 2 * tw + gap;
      for (let r = 0; r < 3; r++) {
        const x0 = (w - total) / 2;
        rows.push({
          items: [
            { kind: 'tube', i: r * 2, x: x0 },
            { kind: 'tube', i: r * 2 + 1, x: x0 + tw + gap },
          ],
          x0,
          x1: x0 + total,
        });
      }
    }
    const domeH = tw * 0.45;
    const bodyH = tw * 1.95;
    const th = domeH + bodyH;
    const rowH = th + tw * 0.75;
    const totalH = rows.length * rowH + (rows.length - 1) * tw * 0.2;
    let y = (h - totalH) / 2;
    for (const r of rows) {
      r.y = y; // top of the tubes
      r.base = y + th; // where the tubes meet the sockets
      y += rowH + tw * 0.2;
    }
    return { tw, domeH, bodyH, th, rows, portrait };
  }

  function tubeOutline(x, top, g) {
    const { tw, domeH, th } = g;
    const p = new Path2D();
    const r = tw * 0.5;
    p.moveTo(x, top + th);
    p.lineTo(x, top + domeH);
    p.bezierCurveTo(x, top + domeH * 0.2, x + r * 0.45, top, x + r, top);
    p.bezierCurveTo(x + tw - r * 0.45, top, x + tw, top + domeH * 0.2, x + tw, top + domeH);
    p.lineTo(x + tw, top + th);
    p.closePath();
    return p;
  }

  function digitBox(x, top, g) {
    const { tw, domeH } = g;
    const dw = tw * 0.6;
    const dh = tw * 1.0;
    return { x: x + (tw - dw) / 2, y: top + domeH + tw * 0.28, w: dw, h: dh, s: dw / 60 };
  }

  function wood(x, X, Y, W, H, seed) {
    const r = makeRng(seed);
    const g = x.createLinearGradient(0, Y, 0, Y + H);
    g.addColorStop(0, '#4a2c19');
    g.addColorStop(1, '#2a170c');
    x.fillStyle = g;
    x.fillRect(X, Y, W, H);
    x.save();
    x.beginPath();
    x.rect(X, Y, W, H);
    x.clip();
    for (let i = 0; i < 70; i++) {
      const yy = Y + r.range(-0.1, 1.1) * H;
      const amp = r.range(0.5, 3) * (H / 60);
      const freq = r.range(2, 7);
      const ph = r.range(0, TAU);
      x.strokeStyle = r.chance(0.5) ? `rgba(120,72,40,${r.range(0.08, 0.3)})` : `rgba(15,7,2,${r.range(0.1, 0.35)})`;
      x.lineWidth = r.range(0.4, 2.2) * (H / 80);
      x.beginPath();
      for (let k = 0; k <= 60; k++) {
        const xx = X + (k / 60) * W;
        const yv = yy + Math.sin((k / 60) * freq * TAU + ph) * amp + Math.sin((k / 60) * 23 + ph) * amp * 0.2;
        if (k) x.lineTo(xx, yv);
        else x.moveTo(xx, yv);
      }
      x.stroke();
    }
    x.restore();
    grain(x, X, Y, W, H, 0.12, 'overlay', seed);
  }

  function build(w, h, dpr) {
    const g = geometry(w, h);
    const { tw, th, domeH } = g;
    const back = surface(w, h, dpr);
    const front = surface(w, h, dpr);
    const b = back.ctx;
    const f = front.ctx;

    // the room
    const bg = b.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    bg.addColorStop(0, '#231a14');
    bg.addColorStop(0.55, '#110d0a');
    bg.addColorStop(1, '#050403');
    b.fillStyle = bg;
    b.fillRect(0, 0, w, h);
    grain(b, 0, 0, w, h, 0.06, 'overlay', 2);

    for (const row of g.rows) {
      const px0 = row.x0 - tw * 0.22;
      const px1 = row.x1 + tw * 0.22;
      const top = row.base + tw * 0.04;
      const topH = tw * 0.16;
      const frontH = tw * 0.42;
      // plinth shadow
      b.save();
      b.shadowColor = 'rgba(0,0,0,0.8)';
      b.shadowBlur = tw * 0.35 * dpr;
      b.shadowOffsetY = tw * 0.12 * dpr;
      b.fillStyle = '#1a0f08';
      b.fillRect(px0, top, px1 - px0, topH + frontH);
      b.restore();
      // top face (seen slightly from above) and front face
      wood(b, px0, top, px1 - px0, topH, 5);
      b.fillStyle = 'rgba(255,220,180,0.08)';
      b.fillRect(px0, top, px1 - px0, topH);
      wood(b, px0, top + topH, px1 - px0, frontH, 9);
      const fg = b.createLinearGradient(0, top + topH, 0, top + topH + frontH);
      fg.addColorStop(0, 'rgba(0,0,0,0.1)');
      fg.addColorStop(1, 'rgba(0,0,0,0.45)');
      b.fillStyle = fg;
      b.fillRect(px0, top + topH, px1 - px0, frontH);
      b.fillStyle = 'rgba(255,230,200,0.35)';
      b.fillRect(px0, top + topH - 1, px1 - px0, 1.2);
      // a small brass plate
      const bw = tw * 0.9;
      const bh = tw * 0.16;
      const bx = (px0 + px1) / 2 - bw / 2;
      const by = top + topH + frontH * 0.5 - bh / 2;
      const brass = b.createLinearGradient(bx, by, bx, by + bh);
      brass.addColorStop(0, '#f0d38c');
      brass.addColorStop(0.5, '#b38a3c');
      brass.addColorStop(1, '#7d5c22');
      b.fillStyle = brass;
      b.fillRect(bx, by, bw, bh);
      b.fillStyle = 'rgba(60,40,10,0.85)';
      b.font = `600 ${bh * 0.5}px Georgia, serif`;
      b.textAlign = 'center';
      b.textBaseline = 'middle';
      b.fillText(row === g.rows[0] ? 'ИН-14' : '', bx + bw / 2, by + bh * 0.54);
      for (const sx of [bx + bh * 0.3, bx + bw - bh * 0.3]) {
        b.fillStyle = '#6b4e1a';
        b.beginPath();
        b.arc(sx, by + bh / 2, bh * 0.12, 0, TAU);
        b.fill();
      }
    }

    for (const row of g.rows) {
      for (const it of row.items) {
        const topY = row.y;
        if (it.kind === 'colon') {
          drawColonBulbs(b, f, it.x, it.w, row, g);
          continue;
        }
        const x = it.x;
        const outline = tubeOutline(x, topY, g);
        // socket
        const sy = row.base;
        b.fillStyle = '#0b0b0c';
        b.beginPath();
        b.ellipse(x + tw / 2, sy + tw * 0.08, tw * 0.56, tw * 0.1, 0, 0, TAU);
        b.fill();
        const sg = b.createLinearGradient(x - tw * 0.06, 0, x + tw * 1.06, 0);
        sg.addColorStop(0, '#2a2a2c');
        sg.addColorStop(0.3, '#8d8e92');
        sg.addColorStop(0.5, '#3a3a3d');
        sg.addColorStop(1, '#151516');
        b.fillStyle = sg;
        b.fillRect(x - tw * 0.06, sy - tw * 0.1, tw * 1.12, tw * 0.16);
        b.beginPath();
        b.ellipse(x + tw / 2, sy - tw * 0.1, tw * 0.56, tw * 0.07, 0, 0, TAU);
        b.fillStyle = '#1c1c1e';
        b.fill();

        // tube interior
        b.save();
        b.clip(outline);
        const ig = b.createLinearGradient(x, 0, x + tw, 0);
        ig.addColorStop(0, 'rgba(70,58,50,0.32)');
        ig.addColorStop(0.18, 'rgba(25,20,17,0.22)');
        ig.addColorStop(0.82, 'rgba(25,20,17,0.22)');
        ig.addColorStop(1, 'rgba(70,58,50,0.36)');
        b.fillStyle = ig;
        b.fillRect(x, topY, tw, th);
        const box = digitBox(x, topY, g);
        // back of the anode cage
        hexMesh(b, box.x - tw * 0.06, box.y - tw * 0.05, box.w + tw * 0.12, box.h + tw * 0.1, tw * 0.035, 'rgba(110,100,92,0.18)', tw * 0.004);
        // support rods
        b.strokeStyle = 'rgba(150,145,140,0.6)';
        b.lineWidth = tw * 0.012;
        for (const rx of [box.x - tw * 0.08, box.x + box.w + tw * 0.08]) {
          b.beginPath();
          b.moveTo(rx, box.y - tw * 0.12);
          b.lineTo(rx, topY + th + tw * 0.02);
          b.stroke();
        }
        // the stack of cathodes, back to front
        for (let k = NIXIE_DEPTH.length - 1; k >= 0; k--) {
          const d = NIXIE_DEPTH[k];
          const depth = k / 9;
          const sc = 1 - depth * 0.05;
          b.save();
          b.translate(box.x + box.w / 2, box.y + box.h / 2 - depth * tw * 0.02);
          b.scale(box.s * sc, box.s * sc);
          b.translate(-30, -50);
          b.lineCap = 'round';
          b.lineJoin = 'round';
          b.strokeStyle = `rgba(20,16,14,${0.5 - depth * 0.2})`;
          b.lineWidth = 3.4;
          b.stroke(PATHS[d]);
          const v = Math.round(118 - depth * 50);
          b.strokeStyle = `rgba(${v + 10},${v},${v - 8},${0.9 - depth * 0.4})`;
          b.lineWidth = 1.5;
          b.stroke(PATHS[d]);
          b.restore();
        }
        // mica spacers, edge-on
        for (const my of [box.y - tw * 0.1, box.y + box.h + tw * 0.08]) {
          const mg = b.createLinearGradient(0, my - tw * 0.02, 0, my + tw * 0.02);
          mg.addColorStop(0, 'rgba(230,225,215,0)');
          mg.addColorStop(0.5, 'rgba(230,225,215,0.35)');
          mg.addColorStop(1, 'rgba(230,225,215,0)');
          b.fillStyle = mg;
          b.fillRect(x + tw * 0.08, my - tw * 0.02, tw * 0.84, tw * 0.04);
        }
        // getter flash on the dome
        const gg = b.createRadialGradient(x + tw * 0.5, topY + domeH * 0.35, 0, x + tw * 0.5, topY + domeH * 0.4, tw * 0.5);
        gg.addColorStop(0, 'rgba(190,190,198,0.5)');
        gg.addColorStop(0.5, 'rgba(110,110,118,0.2)');
        gg.addColorStop(1, 'rgba(60,60,64,0)');
        b.fillStyle = gg;
        b.fillRect(x, topY, tw, domeH);
        // stem and leads
        b.strokeStyle = 'rgba(170,165,160,0.5)';
        b.lineWidth = tw * 0.008;
        for (let i = 0; i < 9; i++) {
          const lx = x + tw * (0.18 + i * 0.08);
          b.beginPath();
          b.moveTo(lx, box.y + box.h + tw * 0.1);
          b.lineTo(lx + (i - 4) * tw * 0.01, topY + th);
          b.stroke();
        }
        b.restore();

        // front: the honeycomb anode and the glass
        f.save();
        f.clip(outline);
        hexMesh(f, box.x - tw * 0.05, box.y - tw * 0.04, box.w + tw * 0.1, box.h + tw * 0.08, tw * 0.04, 'rgba(40,34,30,0.55)', tw * 0.006);
        // mesh frame
        f.strokeStyle = 'rgba(90,82,76,0.6)';
        f.lineWidth = tw * 0.01;
        f.strokeRect(box.x - tw * 0.05, box.y - tw * 0.04, box.w + tw * 0.1, box.h + tw * 0.08);
        // glass reflections
        const hl = f.createLinearGradient(x, 0, x + tw, 0);
        hl.addColorStop(0, 'rgba(255,255,255,0.0)');
        hl.addColorStop(0.08, 'rgba(255,255,255,0.22)');
        hl.addColorStop(0.16, 'rgba(255,255,255,0.03)');
        hl.addColorStop(0.78, 'rgba(255,255,255,0.0)');
        hl.addColorStop(0.88, 'rgba(255,255,255,0.12)');
        hl.addColorStop(0.95, 'rgba(255,255,255,0.02)');
        hl.addColorStop(1, 'rgba(255,255,255,0.0)');
        f.fillStyle = hl;
        f.fillRect(x, topY, tw, th);
        const dg = f.createRadialGradient(x + tw * 0.32, topY + domeH * 0.4, 0, x + tw * 0.32, topY + domeH * 0.4, tw * 0.3);
        dg.addColorStop(0, 'rgba(255,255,255,0.32)');
        dg.addColorStop(1, 'rgba(255,255,255,0)');
        f.fillStyle = dg;
        f.fillRect(x, topY, tw, domeH);
        f.restore();
        f.strokeStyle = 'rgba(255,255,255,0.18)';
        f.lineWidth = tw * 0.012;
        f.stroke(outline);
        // exhaust tip
        f.fillStyle = 'rgba(210,210,215,0.4)';
        f.beginPath();
        f.ellipse(x + tw / 2, topY - tw * 0.03, tw * 0.05, tw * 0.06, 0, 0, TAU);
        f.fill();
        it.box = digitBox(x, topY, g);
      }
    }

    // glow sprites for the ten digits
    const box0 = g.rows[0].items.find((i) => i.kind === 'tube').box;
    const pad = tw * 0.25;
    const glows = {};
    for (let d = 0; d <= 9; d++) {
      const sp = surface(box0.w + pad * 2, box0.h + pad * 2, dpr);
      const x = sp.ctx;
      x.translate(pad, pad);
      x.scale(box0.s, box0.s);
      x.lineCap = 'round';
      x.lineJoin = 'round';
      const blur = (v) => v * box0.s * dpr;
      x.shadowColor = 'rgba(255,80,0,0.9)';
      x.shadowBlur = blur(14);
      x.strokeStyle = 'rgba(255,90,10,0.55)';
      x.lineWidth = 5.5;
      x.stroke(PATHS[d]);
      x.shadowBlur = blur(5);
      x.strokeStyle = 'rgba(255,120,30,0.9)';
      x.lineWidth = 3.2;
      x.stroke(PATHS[d]);
      x.shadowBlur = 0;
      x.strokeStyle = '#ffc27a';
      x.lineWidth = 1.7;
      x.stroke(PATHS[d]);
      x.strokeStyle = 'rgba(255,245,225,0.9)';
      x.lineWidth = 0.7;
      x.stroke(PATHS[d]);
      glows[d] = sp;
    }
    return { w, h, dpr, g, back, front, glows, pad };
  }

  function hexMesh(x, X, Y, W, H, cell, color, lw) {
    x.save();
    x.beginPath();
    x.rect(X, Y, W, H);
    x.clip();
    x.strokeStyle = color;
    x.lineWidth = lw;
    const hx = cell * Math.sqrt(3);
    x.beginPath();
    for (let row = 0, yy = Y - cell; yy < Y + H + cell; row++, yy += cell * 1.5) {
      for (let xx = X - hx + (row % 2) * (hx / 2); xx < X + W + hx; xx += hx) {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU + Math.PI / 6;
          const px = xx + Math.cos(a) * cell;
          const py = yy + Math.sin(a) * cell;
          if (k) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.closePath();
      }
    }
    x.stroke();
    x.restore();
  }

  function drawColonBulbs(b, f, X, W, row, g) {
    const { tw } = g;
    const cx = X + W / 2;
    const ys = [row.base - g.bodyH * 0.62, row.base - g.bodyH * 0.32];
    row.colons = row.colons || [];
    for (const cy of ys) {
      const bw = tw * 0.13;
      const bh = tw * 0.36;
      // leads
      b.strokeStyle = 'rgba(160,150,140,0.6)';
      b.lineWidth = tw * 0.008;
      b.beginPath();
      b.moveTo(cx - bw * 0.15, cy + bh / 2);
      b.lineTo(cx - bw * 0.15, row.base + tw * 0.05);
      b.moveTo(cx + bw * 0.15, cy + bh / 2);
      b.lineTo(cx + bw * 0.15, row.base + tw * 0.05);
      b.stroke();
      // glass capsule
      b.fillStyle = 'rgba(70,55,48,0.45)';
      b.beginPath();
      b.ellipse(cx, cy, bw / 2, bh / 2, 0, 0, TAU);
      b.fill();
      b.fillStyle = 'rgba(110,100,95,0.7)';
      b.fillRect(cx - bw * 0.22, cy - bh * 0.1, bw * 0.12, bh * 0.25);
      b.fillRect(cx + bw * 0.1, cy - bh * 0.1, bw * 0.12, bh * 0.25);
      f.strokeStyle = 'rgba(255,255,255,0.25)';
      f.lineWidth = tw * 0.008;
      f.beginPath();
      f.ellipse(cx, cy, bw / 2, bh / 2, 0, 0, TAU);
      f.stroke();
      f.fillStyle = 'rgba(255,255,255,0.3)';
      f.beginPath();
      f.ellipse(cx - bw * 0.2, cy - bh * 0.2, bw * 0.08, bh * 0.18, 0, 0, TAU);
      f.fill();
      row.colons.push({ x: cx, y: cy, r: bw * 0.42 });
    }
  }

  /* ---------------------------------------------------------------- frame */

  let lastDrawn = '';
  function targetDigits(t) {
    const hh = displayHour(t.h, env.h24);
    return (pad2(hh) + pad2(t.m) + pad2(t.s)).split('').map(Number);
  }

  function frame(t) {
    if (!S) return;
    const now = performance.now();
    const target = targetDigits(t);
    // anti-poisoning sweep in the first moments of each minute
    const sweep = !env.reducedMotion && t.s === 0 && t.milli < 650;
    const shown = target.map((d, i) => {
      if (!sweep) return d;
      const k = Math.floor(t.milli / 45) + i * 2;
      const stop = 280 + i * 60;
      return t.milli > stop ? d : NIXIE_DEPTH[k % 10];
    });
    shown.forEach((d, i) => {
      const tb = tubes[i];
      if (tb.cur !== d) {
        tb.prev = tb.cur;
        tb.cur = d;
        tb.since = now;
      }
    });
    const colonOn = t.milli < 500;
    const key = shown.join('') + colonOn + Math.floor(now / 60);
    if (key === lastDrawn && !sweep) {
      // still redraw now and then for the gentle flicker
    }
    lastDrawn = key;

    const x = ctx;
    const { g, glows, pad } = S;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (const row of g.rows) {
      for (const it of row.items) {
        if (it.kind !== 'tube') continue;
        const tb = tubes[it.i];
        const box = it.box;
        const fl = 0.93 + 0.07 * Math.sin(now * 0.013 + flick[it.i]) * Math.sin(now * 0.0071 + flick[it.i] * 2);
        const age = now - tb.since;
        const inA = clamp(age / 70, 0, 1);
        const outA = 1 - clamp(age / 160, 0, 1);
        // haze inside the tube
        const hz = x.createRadialGradient(box.x + box.w / 2, box.y + box.h / 2, 0, box.x + box.w / 2, box.y + box.h / 2, g.tw * 0.85);
        hz.addColorStop(0, `rgba(255,90,20,${0.16 * fl})`);
        hz.addColorStop(1, 'rgba(255,60,0,0)');
        x.fillStyle = hz;
        x.fillRect(box.x - g.tw * 0.5, box.y - g.tw * 0.6, box.w + g.tw, box.h + g.tw * 1.2);
        // glow reflected on the plinth
        const rx = box.x + box.w / 2;
        const ry = row.base + g.tw * 0.12;
        const rg = x.createRadialGradient(rx, ry, 0, rx, ry, g.tw * 0.7);
        rg.addColorStop(0, `rgba(255,100,30,${0.22 * fl})`);
        rg.addColorStop(1, 'rgba(255,80,0,0)');
        x.fillStyle = rg;
        x.save();
        x.translate(rx, ry);
        x.scale(1, 0.35);
        x.translate(-rx, -ry);
        x.fillRect(rx - g.tw, ry - g.tw, g.tw * 2, g.tw * 2);
        x.restore();
        if (tb.prev >= 0 && outA > 0) {
          x.globalAlpha = outA * fl;
          x.drawImage(glows[tb.prev].canvas, box.x - pad, box.y - pad, glows[tb.prev].w, glows[tb.prev].h);
        }
        x.globalAlpha = inA * fl;
        x.drawImage(glows[tb.cur].canvas, box.x - pad, box.y - pad, glows[tb.cur].w, glows[tb.cur].h);
        x.globalAlpha = 1;
      }
      // neon colons
      if (row.colons) {
        for (const c of row.colons) {
          const a = colonOn ? 1 : 0.0;
          if (!a) continue;
          const cg = x.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 5);
          cg.addColorStop(0, 'rgba(255,190,120,0.95)');
          cg.addColorStop(0.15, 'rgba(255,100,30,0.75)');
          cg.addColorStop(0.45, 'rgba(255,60,10,0.18)');
          cg.addColorStop(1, 'rgba(255,40,0,0)');
          x.fillStyle = cg;
          x.fillRect(c.x - c.r * 5, c.y - c.r * 5, c.r * 10, c.r * 10);
        }
      }
    }
    x.restore();
    x.drawImage(S.front.canvas, 0, 0, S.w, S.h);
    void ease;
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
