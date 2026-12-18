// Binary — the time in binary-coded decimal on a circuit board: one column of LEDs per
// digit (tens and units of hours, minutes and seconds), worth 8, 4, 2 and 1 from top
// to bottom. Green solder mask over copper traces, gold pads, white silkscreen, the
// driver chip, the crystal, a power LED and a 1 Hz blinker. Footprints for the bits a
// digit can never use are left empty, as on a real board. In a tall window the board
// turns: one row per digit, the bits running left to right.
import { layer, surface, grain, roundRect, TAU, SANS, MONO } from '../lib/canvas.js';
import { makeRng } from '../lib/rng.js';
import { displayHour } from '../time.js';

// bits each digit column can need (from the top: 8 4 2 1)
const USED = [
  [false, false, true, true], // tens of hours: 0–2
  [true, true, true, true],
  [false, true, true, true], // tens of minutes: 0–5
  [true, true, true, true],
  [false, true, true, true],
  [true, true, true, true],
];
const WEIGHTS = [8, 4, 2, 1];
const MASK = '#1d5a35';
const SILK = '#eef0e8';

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let lastKey = '';

  function build(w, h, dpr) {
    const portrait = w / h < 0.9;
    // grid: digit d (0–5), bit b (0–3)
    let p;
    let gx;
    let gy;
    let pos;
    if (!portrait) {
      p = Math.min(w * 0.095, h * 0.14);
      const gw = p * 7;
      gx = w / 2 - gw / 2 + p * 0.3;
      gy = h / 2 - p * 2 - p * 0.1;
      pos = (d, b) => ({ x: gx + d * p + Math.floor(d / 2) * p * 0.5 + p / 2, y: gy + b * p + p / 2 });
    } else {
      p = Math.min(w * 0.16, h * 0.095);
      const gh = p * 7;
      gx = w / 2 - p * 2 + p * 0.25;
      gy = h / 2 - gh / 2;
      pos = (d, b) => ({ x: gx + b * p + p / 2, y: gy + d * p + Math.floor(d / 2) * p * 0.5 + p / 2 });
    }
    const r = p * 0.3;
    const s = { w, h, dpr, portrait, p, r, pos };
    const back = surface(w, h, dpr);
    const x = back.ctx;
    const rng = makeRng(77);

    // the board, edge to edge: mask, copper showing through, a fibreglass weave
    const bg = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    bg.addColorStop(0, '#22663d');
    bg.addColorStop(1, '#123a22');
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.12, 'overlay', 78);
    // traces: copper under the mask reads as a lighter green
    x.lineCap = 'round';
    x.lineJoin = 'round';
    const tw = Math.max(1.2, p * 0.035);
    const traces = [];
    for (let d = 0; d < 6; d++) {
      for (let b = 0; b < 4; b++) {
        if (!USED[d][b]) continue;
        const c = pos(d, b);
        // each LED's cathode runs off to the driver below (or to the side)
        const path = [];
        if (!portrait) {
          const lane = c.x + r * 1.25;
          const endY = gy + p * 4 + p * 0.55 + (d * 4 + b) * tw * 2.2;
          path.push([c.x + r * 0.5, c.y], [lane, c.y + r * 0.75], [lane, endY], [w / 2 + (d - 2.5) * p * 0.18 + b * tw * 2, endY + p * 0.4]);
        } else {
          const lane = c.y + r * 1.25;
          const endX = gx + p * 4 + p * 0.45 + (d * 4 + b) * tw * 1.6;
          path.push([c.x, c.y + r * 0.5], [c.x + r * 0.75, lane], [endX, lane], [endX, h * 0.92]);
        }
        traces.push(path);
      }
    }
    // and a few busier nets wandering about the board
    for (let i = 0; i < 26; i++) {
      let px = rng.range(0, w);
      let py = rng.range(0, h);
      const path = [[px, py]];
      for (let k = 0; k < 4; k++) {
        const len = rng.range(p * 0.5, p * 2.2);
        const dir = rng.int(0, 7) * (Math.PI / 4);
        px += Math.cos(dir) * len;
        py += Math.sin(dir) * len;
        path.push([px, py]);
      }
      traces.push(path);
    }
    for (const path of traces) {
      x.strokeStyle = 'rgba(0,0,0,0.25)';
      x.lineWidth = tw + 1;
      x.beginPath();
      path.forEach(([px, py], i) => (i ? x.lineTo(px, py + 0.8) : x.moveTo(px, py + 0.8)));
      x.stroke();
      x.strokeStyle = '#3f8d58';
      x.lineWidth = tw;
      x.beginPath();
      path.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
      x.stroke();
      const [ex, ey] = path[path.length - 1];
      via(x, ex, ey, tw * 1.6);
    }
    // ground pour hatch in one corner
    x.save();
    x.beginPath();
    x.rect(w * 0.78, 0, w * 0.22, h * 0.2);
    x.clip();
    x.strokeStyle = 'rgba(90,170,110,0.18)';
    x.lineWidth = 1;
    for (let k = -h; k < w; k += 7) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k + h, h);
      x.stroke();
    }
    x.restore();

    // mounting holes in the corners
    const mh = Math.min(w, h) * 0.035;
    for (const [hx, hy] of [
      [mh * 1.6, mh * 1.6],
      [w - mh * 1.6, mh * 1.6],
      [mh * 1.6, h - mh * 1.6],
      [w - mh * 1.6, h - mh * 1.6],
    ]) {
      pad(x, hx, hy, mh, 'ring');
      x.fillStyle = '#0b0c0c';
      x.beginPath();
      x.arc(hx, hy, mh * 0.55, 0, TAU);
      x.fill();
    }

    // footprints and silkscreen
    x.strokeStyle = SILK;
    x.fillStyle = SILK;
    x.lineWidth = Math.max(1, p * 0.018);
    for (let d = 0; d < 6; d++) {
      for (let b = 0; b < 4; b++) {
        const c = pos(d, b);
        // the LED outline with its flat (cathode) side
        x.beginPath();
        x.arc(c.x, c.y, r * 1.28, -Math.PI * 0.42, Math.PI * 0.42 + TAU - Math.PI * 0.84);
        x.stroke();
        if (!USED[d][b]) {
          // nothing fitted: two bare pads
          for (const o of [-1, 1]) pad(x, c.x + o * r * 0.4, c.y, r * 0.22, 'round');
          x.font = `600 ${p * 0.09}px ${SANS}`;
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillStyle = 'rgba(238,240,232,0.6)';
          x.fillText('DNP', c.x, c.y + r * 0.75);
          x.fillStyle = SILK;
        }
        // a series resistor beside every LED
        const rx = portrait ? c.x : c.x - p * 0.5;
        const ry = portrait ? c.y + p * 0.5 : c.y;
        if (USED[d][b]) resistor(x, rx, ry, p * 0.17, portrait, rng);
      }
    }
    // weights and labels
    x.font = `700 ${p * 0.2}px ${SANS}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    WEIGHTS.forEach((v, b) => {
      const c0 = pos(0, b);
      if (!portrait) x.fillText(String(v), c0.x - p * 0.75, c0.y);
      else x.fillText(String(v), c0.x, c0.y - p * 0.7);
    });
    const names = ['HOURS', 'MINUTES', 'SECONDS'];
    x.font = `700 ${p * 0.15}px ${SANS}`;
    for (let g = 0; g < 3; g++) {
      const a = pos(g * 2, 3);
      const b2 = pos(g * 2 + 1, 3);
      if (!portrait) {
        const yy = a.y + p * 0.72;
        spaced(x, names[g], (a.x + b2.x) / 2, yy, p * 0.03);
        x.beginPath();
        x.moveTo(a.x - r, yy - p * 0.14);
        x.lineTo(b2.x + r, yy - p * 0.14);
        x.stroke();
      } else {
        const top = pos(g * 2, 3);
        const bot = pos(g * 2 + 1, 3);
        x.save();
        x.translate(top.x + p * 0.75, (top.y + bot.y) / 2);
        x.rotate(Math.PI / 2);
        spaced(x, names[g], 0, 0, p * 0.02);
        x.restore();
      }
    }
    // title block
    x.font = `700 ${p * 0.17}px ${SANS}`;
    x.textAlign = 'left';
    const tx = portrait ? w * 0.08 : w * 0.06;
    const ty = portrait ? h * 0.06 : h * 0.09;
    x.fillText('BCD CLOCK', tx, ty);
    x.font = `500 ${p * 0.11}px ${MONO}`;
    x.fillText('REV 2.1 · 24 LED · 1 Hz', tx, ty + p * 0.2);

    // the driver chip and the crystal
    const chip = portrait ? { x: w * 0.5 - p * 0.9, y: h * 0.885, w: p * 1.8, h: p * 0.55 } : { x: w / 2 - p * 0.9, y: gy * 0.5 - p * 0.31, w: p * 1.8, h: p * 0.62 };
    if (chip.y + chip.h < h - p * 0.1) {
      ic(x, chip, 'BCD-24', p);
      const xt = { x: chip.x + chip.w + p * 0.45, y: chip.y + chip.h / 2 };
      crystal(x, xt.x, xt.y, p);
    }
    // power LED and the 1 Hz blinker, with their legends
    const aux = portrait ? [{ x: w * 0.86, y: h * 0.08 }, { x: w * 0.86, y: h * 0.08 + p * 0.5 }] : [{ x: w * 0.88, y: h * 0.09 }, { x: w * 0.88, y: h * 0.09 + p * 0.5 }];
    s.aux = aux;
    x.font = `600 ${p * 0.11}px ${SANS}`;
    x.textAlign = 'right';
    x.fillText('PWR', aux[0].x - r * 0.7, aux[0].y);
    x.fillText('1 Hz', aux[1].x - r * 0.7, aux[1].y);

    s.back = back;
    s.ledOff = ledSprite(r, dpr, false);
    s.ledOn = ledSprite(r, dpr, true);
    s.small = { off: ledSprite(r * 0.4, dpr, false, '#ff3b2f'), on: ledSprite(r * 0.4, dpr, true, '#ff3b2f'), pwr: ledSprite(r * 0.4, dpr, true, '#3dff6e') };
    s.glow = glowSprite(r, dpr, '70,150,255');
    s.glowRed = glowSprite(r * 0.4, dpr, '255,70,50');
    s.glowGreen = glowSprite(r * 0.4, dpr, '70,255,120');
    return s;
  }

  function via(x, px, py, rr) {
    x.fillStyle = '#c9a75a';
    x.beginPath();
    x.arc(px, py, rr, 0, TAU);
    x.fill();
    x.fillStyle = '#163d24';
    x.beginPath();
    x.arc(px, py, rr * 0.45, 0, TAU);
    x.fill();
  }

  function pad(x, px, py, rr, kind) {
    const g = x.createRadialGradient(px - rr * 0.3, py - rr * 0.3, 0, px, py, rr);
    g.addColorStop(0, '#fff0b8');
    g.addColorStop(0.5, '#d6b25c');
    g.addColorStop(1, '#8a6a22');
    x.fillStyle = g;
    x.beginPath();
    if (kind === 'ring') x.arc(px, py, rr, 0, TAU);
    else x.arc(px, py, rr, 0, TAU);
    x.fill();
  }

  function resistor(x, px, py, len, vertical, rng) {
    x.save();
    x.translate(px, py);
    if (vertical) x.rotate(Math.PI / 2);
    for (const o of [-1, 1]) {
      x.fillStyle = '#d9d6cc';
      x.fillRect(o * len * 0.5 - len * 0.16, -len * 0.24, len * 0.32, len * 0.48);
    }
    x.fillStyle = '#16181a';
    x.fillRect(-len * 0.36, -len * 0.26, len * 0.72, len * 0.52);
    x.fillStyle = 'rgba(255,255,255,0.75)';
    x.font = `600 ${len * 0.26}px ${MONO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(rng.pick(['221', '331', '271']), 0, len * 0.01);
    x.restore();
  }

  function ic(x, c, label, p) {
    const pins = 10;
    x.fillStyle = '#d7d4cb';
    for (let i = 0; i < pins; i++) {
      const px = c.x + c.w * 0.06 + ((c.w * 0.88) / (pins - 1)) * i - p * 0.025;
      x.fillRect(px, c.y - p * 0.08, p * 0.05, p * 0.1);
      x.fillRect(px, c.y + c.h - p * 0.02, p * 0.05, p * 0.1);
    }
    const g = x.createLinearGradient(0, c.y, 0, c.y + c.h);
    g.addColorStop(0, '#2b2c2e');
    g.addColorStop(1, '#121314');
    x.fillStyle = g;
    x.fillRect(c.x, c.y, c.w, c.h);
    x.fillStyle = '#0b0b0c';
    x.beginPath();
    x.arc(c.x + c.h * 0.22, c.y + c.h * 0.72, c.h * 0.08, 0, TAU);
    x.fill();
    x.fillStyle = 'rgba(230,230,225,0.7)';
    x.font = `600 ${c.h * 0.26}px ${MONO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(label, c.x + c.w / 2, c.y + c.h * 0.42);
    x.font = `500 ${c.h * 0.16}px ${MONO}`;
    x.fillText('2651 A7', c.x + c.w / 2, c.y + c.h * 0.7);
  }

  function crystal(x, px, py, p) {
    const cw = p * 0.6;
    const ch = p * 0.26;
    const g = x.createLinearGradient(0, py - ch / 2, 0, py + ch / 2);
    g.addColorStop(0, '#f3f4f5');
    g.addColorStop(0.5, '#a8adb2');
    g.addColorStop(1, '#5b6066');
    x.fillStyle = g;
    x.beginPath();
    roundRect(x, px - cw / 2, py - ch / 2, cw, ch, ch / 2);
    x.fill();
    x.fillStyle = 'rgba(30,30,30,0.7)';
    x.font = `600 ${ch * 0.42}px ${MONO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('32.768', px, py);
  }

  function spaced(x, text, px, py, track) {
    const widths = [...text].map((ch) => x.measureText(ch).width + track);
    const total = widths.reduce((a, b) => a + b, 0) - track;
    let xx = px - total / 2;
    const al = x.textAlign;
    x.textAlign = 'left';
    [...text].forEach((ch, i) => {
      x.fillText(ch, xx, py);
      xx += widths[i];
    });
    x.textAlign = al;
  }

  // A 5 mm LED seen from above: the flange, the clear dome, the die and its anvil.
  function ledSprite(r, dpr, on, color = '#3c8bff') {
    const size = r * 3;
    const sp = surface(size, size, dpr);
    const x = sp.ctx;
    const c = size / 2;
    // shadow on the board
    x.fillStyle = 'rgba(0,0,0,0.35)';
    x.beginPath();
    x.arc(c + r * 0.12, c + r * 0.18, r * 1.12, 0, TAU);
    x.fill();
    // flange with its flat
    x.save();
    x.beginPath();
    x.arc(c, c, r * 1.12, -Math.PI * 0.4, Math.PI * 0.4 + TAU - Math.PI * 0.8);
    x.closePath();
    x.fillStyle = on ? color : 'rgba(170,200,230,0.55)';
    x.globalAlpha = on ? 0.85 : 1;
    x.fill();
    x.restore();
    // the dome
    const g = x.createRadialGradient(c - r * 0.3, c - r * 0.35, r * 0.05, c, c, r);
    if (on) {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.25, '#d7e8ff');
      g.addColorStop(0.6, color);
      g.addColorStop(1, '#1b4fb8');
    } else {
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.3, 'rgba(190,215,240,0.55)');
      g.addColorStop(1, 'rgba(70,100,140,0.75)');
    }
    x.fillStyle = g;
    x.beginPath();
    x.arc(c, c, r, 0, TAU);
    x.fill();
    // the lead frame inside: anvil and post
    x.fillStyle = on ? 'rgba(255,255,255,0.6)' : 'rgba(60,60,70,0.55)';
    x.fillRect(c - r * 0.42, c - r * 0.08, r * 0.38, r * 0.16);
    x.fillRect(c + r * 0.06, c - r * 0.12, r * 0.3, r * 0.24);
    x.fillStyle = on ? '#ffffff' : 'rgba(40,40,50,0.7)';
    x.beginPath();
    x.arc(c + r * 0.2, c, r * 0.07, 0, TAU);
    x.fill();
    // specular glint
    x.fillStyle = 'rgba(255,255,255,0.8)';
    x.beginPath();
    x.ellipse(c - r * 0.38, c - r * 0.45, r * 0.18, r * 0.1, -0.7, 0, TAU);
    x.fill();
    return sp;
  }

  function glowSprite(r, dpr, rgb) {
    const size = r * 9;
    const sp = surface(size, size, dpr);
    const x = sp.ctx;
    const c = size / 2;
    const g = x.createRadialGradient(c, c, r * 0.6, c, c, size / 2);
    g.addColorStop(0, `rgba(${rgb},0.55)`);
    g.addColorStop(0.25, `rgba(${rgb},0.18)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return sp;
  }

  function digits(t) {
    const hh = displayHour(t.h, env.h24);
    return [Math.floor(hh / 10), hh % 10, Math.floor(t.m / 10), t.m % 10, Math.floor(t.s / 10), t.s % 10];
  }

  function frame(t) {
    if (!S) return;
    const ds = digits(t);
    const blink = t.milli < 500;
    const key = `${ds.join('')}${blink}`;
    if (key === lastKey) return;
    lastKey = key;
    const x = ctx;
    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    const lit = [];
    for (let d = 0; d < 6; d++) {
      for (let b = 0; b < 4; b++) {
        if (!USED[d][b]) continue;
        const on = (ds[d] & WEIGHTS[b]) !== 0;
        const c = S.pos(d, b);
        const sp = on ? S.ledOn : S.ledOff;
        x.drawImage(sp.canvas, c.x - sp.w / 2, c.y - sp.h / 2, sp.w, sp.h);
        if (on) lit.push(c);
      }
    }
    const [pwr, hz] = S.aux;
    const sm = S.small;
    x.drawImage(sm.pwr.canvas, pwr.x - sm.pwr.w / 2, pwr.y - sm.pwr.h / 2, sm.pwr.w, sm.pwr.h);
    const hs = blink ? sm.on : sm.off;
    x.drawImage(hs.canvas, hz.x - hs.w / 2, hz.y - hs.h / 2, hs.w, hs.h);
    // light spilling onto the mask
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (const c of lit) x.drawImage(S.glow.canvas, c.x - S.glow.w / 2, c.y - S.glow.h / 2, S.glow.w, S.glow.h);
    x.drawImage(S.glowGreen.canvas, pwr.x - S.glowGreen.w / 2, pwr.y - S.glowGreen.h / 2, S.glowGreen.w, S.glowGreen.h);
    if (blink) x.drawImage(S.glowRed.canvas, hz.x - S.glowRed.w / 2, hz.y - S.glowRed.h / 2, S.glowRed.w, S.glowRed.h);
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
