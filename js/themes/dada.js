// Dadá — a clock glued together "according to the laws of chance".
// The hour hand is a manicule ☞, the minute hand a strip torn from a newspaper with a
// red paper arrow, the seconds a red sewing thread with a button. The numerals are cut
// from different papers, like a ransom note. Around it: Duchamp's bicycle wheel and
// rotoreliefs spinning, Picabia gears ticking, Man Ray's metronome with an eye, and a
// halftone eye that follows the seconds. Each minute the whole collage jolts; each
// hour (or with a click) it is torn up and glued again by chance.
import { layer, surface, clamp, ease } from '../lib/canvas.js';
import { makeRng } from '../lib/rng.js';
import { P, TAU, INK, RED, setupPaint, scrap, blank, ink, withShadow, fillPaper, rgbaGrain, headline, asemicRun } from '../lib/paint.js';
import {
  sheet,
  headlineScrap,
  photoScrap,
  disc,
  rotorelief,
  wheel,
  gears,
  stamp,
  ticket,
  bar,
  tape,
  handPath,
  star,
  arrowCut,
  thread,
  eyeComposite,
  metronomeParts,
} from '../lib/collage.js';

const FONTS = [
  (s) => `900 ${s}px 'Arial Black', 'Helvetica Neue', Arial, sans-serif`,
  (s) => `bold ${s}px Georgia, 'Times New Roman', serif`,
  (s) => `italic 700 ${s}px 'Times New Roman', Times, serif`,
  (s) => `bold ${s}px 'Courier New', Courier, monospace`,
  (s) => `${s}px Impact, 'Arial Narrow', 'Helvetica Neue', sans-serif`,
  (s) => `300 ${s}px 'Didot', 'Bodoni 72', Georgia, serif`,
  (s) => `bold ${s}px 'Trebuchet MS', Verdana, sans-serif`,
];
const LIGHT = ['white', 'cream', 'news', 'grey', 'ochre', 'rose', 'grid', 'news2'];
const DARK = ['black', 'red', 'kraft', 'blue', 'dark', 'black'];

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let seed = (Math.random() * 2 ** 32) >>> 0;
  let lastMinute = -1;
  let lastHour = -1;
  let fade = null;
  let blinkUntil = 0;
  let nextBlink = performance.now() + 3000;
  let lastT = performance.now();

  root.addEventListener('click', () => reshuffle());

  /* ---------------------------------------------------------- pieces */

  function piece(sp, x, y, rot = 0, mob = 1) {
    return { sp, x, y, rot, mob, dx: 0, dy: 0, dr: 0, vx: 0, vy: 0, vr: 0 };
  }

  function drawPiece(x, p) {
    const sp = p.sp;
    x.save();
    x.translate(p.x + p.dx, p.y + p.dy);
    x.rotate(p.rot + p.dr);
    x.drawImage(sp.canvas, -sp.W / 2, -sp.H / 2, sp.W, sp.H);
    x.restore();
  }

  function numeral(n, size, rng) {
    const pieces = [];
    const split = n >= 10 && rng.chance(0.55);
    const parts = split ? String(n).split('') : [String(n)];
    for (const text of parts) {
      const dark = rng.chance(0.3);
      const kind = rng.pick(dark ? DARK : LIGHT);
      const fontFn = rng.pick(FONTS);
      const s = size * rng.range(0.82, 1.18);
      const meas = surface(4, 4, 1).ctx;
      meas.font = fontFn(s);
      const tw = meas.measureText(text).width;
      const style = rng.weighted([
        ['fill', 6],
        ['outline', 1.2],
        ['stencil', 1],
        ['shadow', 1],
      ]);
      const color = dark ? '#f1e9d6' : rng.chance(0.3) ? RED : INK;
      const w = tw + s * rng.range(0.25, 0.5);
      const h = s * rng.range(1.0, 1.2);
      const sp = scrap(w, h, kind, rng, {
        texRot: 0,
        decorate: (x, w2, h2) => {
          ink(
            x,
            (c) => {
              c.font = fontFn(s);
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              c.fillStyle = color;
              c.strokeStyle = color;
              const cy = h2 / 2 + s * 0.05;
              if (style === 'outline') {
                c.lineWidth = s * 0.05;
                c.strokeText(text, w2 / 2, cy);
              } else if (style === 'shadow') {
                c.globalAlpha = 0.45;
                c.fillText(text, w2 / 2 + s * 0.05, cy + s * 0.05);
                c.globalAlpha = 1;
                c.fillText(text, w2 / 2, cy);
              } else {
                c.fillText(text, w2 / 2, cy);
                if (style === 'stencil') {
                  c.globalCompositeOperation = 'destination-out';
                  c.fillRect(0, cy - s * 0.04, w2, s * 0.08);
                  c.fillRect(w2 / 2 - s * 0.02, 0, s * 0.04, h2);
                }
              }
            },
            { wear: rng.range(0.15, 0.4), alpha: 0.95, mode: dark ? 'source-over' : 'multiply' },
          );
        },
      });
      pieces.push({ sp, w });
    }
    return pieces;
  }

  /* ----------------------------------------------------------- hands */

  function handSprites(rd, rng) {
    const u = P.u;
    // minute: a torn newsprint strip
    const mL = rd * 0.84;
    const mTail = rd * 0.16;
    const mT = rd * 0.06;
    const strip = scrap(mL * 0.86 + mTail, mT, rng.pick(['news', 'white', 'news2']), rng, {
      torn: [true, false, true, false],
      shadow: 0,
      decorate: (x, w2, h2, rr) => {
        if (rr.chance(0.5)) headline(x, h2 * 0.4, h2 * 0.78, w2 - h2, h2 * 0.5, rr, [INK, RED]);
      },
    });
    const aw = rd * 0.17;
    const ah = rd * 0.12;
    const arrow = blank(aw, ah, { pad: 2 });
    {
      const x = arrow.ctx;
      const p = new Path2D();
      p.moveTo(0, ah * 0.08);
      p.lineTo(aw, ah / 2);
      p.lineTo(0, ah * 0.92);
      p.lineTo(aw * 0.18, ah / 2);
      p.closePath();
      x.save();
      x.clip(p);
      fillPaper(x, 'red', aw, ah, rng);
      x.restore();
    }
    // hour: a kraft strip ending in a manicule
    const hL = rd * 0.55;
    const hTail = rd * 0.12;
    const hT = rd * 0.075;
    const hStrip = scrap(hL * 0.55 + hTail, hT, rng.pick(['kraft', 'black', 'ochre', 'card']), rng, {
      torn: [true, false, true, false],
      shadow: 0,
    });
    const mw = hL * 0.52;
    const mh = mw * 0.6;
    const mani = blank(mw, mh, { pad: 2 });
    {
      const x = mani.ctx;
      const paths = handPath();
      x.save();
      x.scale(mw / 100, mh / 60);
      x.fillStyle = '#efe8d6';
      paths.forEach((p) => x.fill(p));
      x.restore();
      ink(
        x,
        (c) => {
          c.scale(mw / 100, mh / 60);
          c.strokeStyle = INK;
          c.lineWidth = 2.6;
          c.lineJoin = 'round';
          paths.forEach((p) => c.stroke(p));
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(58, 25);
          c.lineTo(44, 25);
          c.moveTo(58, 32);
          c.lineTo(46, 32);
          c.moveTo(58, 40);
          c.lineTo(46, 40);
          c.moveTo(57, 48);
          c.lineTo(46, 48);
          c.moveTo(34, 22);
          c.quadraticCurveTo(40, 30, 32, 38);
          for (let i = 0; i < 3; i++) {
            c.moveTo(7, 24 + i * 9);
            c.lineTo(19, 24 + i * 9);
          }
          c.stroke();
        },
        { wear: 0.25, alpha: 0.95 },
      );
    }
    // the button at the centre
    const br = rd * 0.07;
    const button = blank(br * 2, br * 2, { pad: Math.ceil(u * 0.8) });
    {
      const x = button.ctx;
      x.translate(br, br);
      withShadow(x, button.res, 0.7, (c) => {
        c.fillStyle = '#888';
        c.beginPath();
        c.arc(0, 0, br, 0, TAU);
        c.fill();
      });
      const pal = rng.pick([
        ['#fffaf0', '#efe5cd', '#bfae8c'],
        ['#a87a62', '#76503d', '#3e271c'],
        ['#e06a55', '#b8382a', '#5e1a12'],
        ['#f4f4f0', '#d6d6d0', '#8f8f8a'],
      ]);
      const g = x.createRadialGradient(-br * 0.35, -br * 0.4, br * 0.05, 0, 0, br);
      g.addColorStop(0, pal[0]);
      g.addColorStop(0.55, pal[1]);
      g.addColorStop(1, pal[2]);
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, br, 0, TAU);
      x.fill();
      rgbaGrain(x, br * 2, br * 2, 0.15);
      x.strokeStyle = 'rgba(0,0,0,0.25)';
      x.lineWidth = br * 0.08;
      x.beginPath();
      x.arc(0, 0, br * 0.78, 0, TAU);
      x.stroke();
      x.fillStyle = 'rgba(25,15,10,0.85)';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        x.beginPath();
        x.arc(Math.cos(a) * br * 0.28, Math.sin(a) * br * 0.28, br * 0.11, 0, TAU);
        x.fill();
      }
      x.strokeStyle = '#a3261c';
      x.lineWidth = br * 0.09;
      x.lineCap = 'round';
      x.beginPath();
      const q = br * 0.2;
      x.moveTo(-q, -q);
      x.lineTo(q, q);
      x.moveTo(q, -q);
      x.lineTo(-q, q);
      x.stroke();
    }
    return { strip, arrow, mL, mTail, hStrip, mani, hL, hTail, button };
  }

  /* --------------------------------------------------------- compose */

  function build(w, h, dpr) {
    const rng = makeRng(seed);
    const u = Math.min(w, h) / 100;
    setupPaint(u, dpr, seed);
    const s = { w, h, dpr, u };
    const cx = w / 2;
    const cy = h / 2;
    const rd = Math.min(w, h) * (w < h * 0.8 ? 0.46 : 0.41);
    s.cx = cx;
    s.cy = cy;
    s.rd = rd;

    // the wall
    s.base = surface(w, h, dpr);
    fillPaper(s.base.ctx, rng.pick(['kraft', 'card', 'grey']), w, h, rng, 0);
    s.wall = [];
    const area = w * h;
    const n = Math.round(clamp(area / (u * u * 520), 14, 40));
    const cols = Math.max(2, Math.round(Math.sqrt((n * w) / h)));
    const rows = Math.max(2, Math.ceil(n / cols));
    for (let i = 0; i < cols * rows; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const it = sheet(rng, u, 1.35);
      const x = ((c + 0.5 + rng.gauss() * 0.3) / cols) * w;
      const y = ((r + 0.5 + rng.gauss() * 0.3) / rows) * h;
      s.wall.push(piece(it.sp, x, y, rng.gauss() * 0.12, 0.5));
    }
    rng.shuffle(s.wall);
    const scatter = (fn, k, mob = 1) => {
      for (let i = 0; i < k; i++) {
        const it = fn(rng, u);
        s.wall.push(piece(it.sp, rng.range(0, w), rng.range(0, h), rng.gauss() * 0.4, mob));
      }
    };
    scatter(headlineScrap, rng.int(3, 5));
    scatter(photoScrap, rng.int(2, 3));
    scatter(disc, rng.int(2, 4), 1.2);
    scatter(stamp, rng.int(2, 4), 1.4);
    scatter(ticket, rng.int(1, 3), 1.3);
    scatter(bar, rng.int(2, 4));
    scatter(star, rng.int(1, 2), 1.4);
    scatter(arrowCut, rng.int(1, 2), 1.2);

    // animated objects, placed where the dial leaves room
    s.ornaments = [];
    const placed = [];
    const place = (r) => {
      let best = null;
      let bestScore = -Infinity;
      for (let i = 0; i < 300; i++) {
        const x = rng.range(r * 0.4, w - r * 0.4);
        const y = rng.range(r * 0.4, h - r * 0.4);
        const dd = Math.hypot(x - cx, y - cy) - rd - r * 0.45;
        let score = Math.min(dd, r * 0.6);
        for (const q of placed) score = Math.min(score, Math.hypot(x - q.x, y - q.y) - (r + q.r) * 0.75);
        score += rng.range(0, r * 0.15);
        if (score > bestScore) {
          bestScore = score;
          best = { x, y, r };
        }
      }
      placed.push(best);
      return best;
    };
    {
      const wh = wheel(rng, u);
      const at = place(wh.sp.w / 2);
      s.ornaments.push({ type: 'wheel', sp: wh.sp, x: at.x, y: at.y, speed: rng.range(0.15, 0.35) * rng.sign(), p: piece(wh.sp, at.x, at.y) });
    }
    {
      const ew = u * rng.range(19, 24);
      const eye = eyeComposite(rng, ew);
      const at = place(ew * 0.55);
      s.ornaments.push({ type: 'eye', eye, x: at.x, y: at.y, rot: rng.gauss() * 0.1, p: piece(null, at.x, at.y) });
    }
    {
      const size = u * rng.range(20, 25);
      const m = metronomeParts(size, rng);
      const at = place(size * 0.55);
      s.ornaments.push({ type: 'metro', m, size, x: at.x, y: at.y, p: piece(null, at.x, at.y) });
    }
    {
      const g = gears(rng, u);
      const at = place(Math.max(g.box.W, g.box.H) / 2);
      s.ornaments.push({ type: 'gears', g, x: at.x, y: at.y, p: piece(null, at.x, at.y) });
    }
    for (let i = 0; i < rng.int(1, 2); i++) {
      const rr = rotorelief(rng, u);
      const at = place(rr.sp.w / 2);
      s.ornaments.push({ type: 'spin', sp: rr.sp, x: at.x, y: at.y, speed: (rr.spinner.speed * Math.PI) / 180, p: piece(rr.sp, at.x, at.y) });
    }

    // the dial: a big disc of paper with inked minute marks and an off-centre rotorelief
    s.top = [];
    const dialKind = rng.pick(['cream', 'news', 'white', 'music', 'grid', 'news2', 'crumple']);
    const dial = scrap(rd * 2, rd * 2, dialKind, rng, {
      shape: 'circle',
      decorate: (x, w2, h2, rr) => {
        const r = w2 / 2;
        if (dialKind.startsWith('news') || dialKind === 'music') {
          x.fillStyle = 'rgba(240,234,220,0.55)';
          x.beginPath();
          x.arc(r, r, r * 0.86, 0, TAU);
          x.fill();
        }
        ink(
          x,
          (c) => {
            const accent = rr.pick([RED, '#c49641', '#4f6683']);
            const k = rr.int(4, 7);
            for (let i = 0; i < k; i++) {
              const q = 1 - i / k;
              const off = r * 0.1 * Math.sin(i * 1.3);
              c.strokeStyle = i === 2 ? accent : 'rgba(28,24,20,0.35)';
              c.lineWidth = r * rr.range(0.008, 0.02);
              c.beginPath();
              c.arc(r + off, r + off * 0.6, r * 0.62 * q, 0, TAU);
              c.stroke();
            }
            c.strokeStyle = INK;
            c.lineCap = 'round';
            for (let i = 0; i < 60; i++) {
              const a = (i / 60) * TAU + rr.gauss() * 0.006;
              const big = i % 5 === 0;
              const r0 = r * (big ? 0.84 : 0.88) + rr.gauss() * r * 0.004;
              const r1 = r * 0.93 + rr.gauss() * r * 0.004;
              c.lineWidth = r * (big ? 0.016 : 0.007);
              c.beginPath();
              c.moveTo(r + Math.cos(a) * r0, r + Math.sin(a) * r0);
              c.lineTo(r + Math.cos(a) * r1, r + Math.sin(a) * r1);
              c.stroke();
            }
            c.strokeStyle = RED;
            c.lineWidth = r * 0.012;
            c.beginPath();
            c.arc(r, r, r * 0.955, rr.range(0, TAU), rr.range(0, TAU) + rr.range(1.5, 3.5));
            c.stroke();
          },
          { wear: 0.35, alpha: 0.9 },
        );
      },
    });
    s.top.push(piece(dial, cx, cy, rng.range(0, TAU), 0.35));
    // the numerals, ransom-note style; one of them upside down, by chance
    const flip = rng.pick([1, 2, 4, 5, 7, 8, 10, 11]);
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * TAU - Math.PI / 2;
      const rr = rd * (0.665 + rng.gauss() * 0.012);
      const parts = numeral(n, rd * 0.2, rng);
      const totalW = parts.reduce((acc, p) => acc + p.w * 0.92, 0);
      let off = -totalW / 2;
      for (const p of parts) {
        const px = cx + Math.cos(a) * rr + (off + p.w * 0.46);
        const py = cy + Math.sin(a) * rr + rng.gauss() * rd * 0.01;
        const rot = rng.gauss() * 0.16 + (n === flip ? Math.PI : 0);
        s.top.push(piece(p.sp, px, py, rot, 0.9));
        off += p.w * 0.92;
      }
    }
    // tape and thread on top
    for (let i = 0; i < rng.int(2, 4); i++) {
      const a = rng.range(0, TAU);
      const tp = tape(rng, u);
      s.top.push(piece(tp.sp, cx + Math.cos(a) * rd * 0.97, cy + Math.sin(a) * rd * 0.97, a + Math.PI / 2 + rng.gauss() * 0.3, 1.4));
    }
    for (let i = 0; i < rng.int(1, 2); i++) {
      const th = thread(rng, u, u * rng.range(25, 50));
      s.top.push(piece(th.sp, rng.range(0, w), rng.range(0, h), rng.range(0, TAU), 1.2));
    }
    for (const o of s.ornaments) {
      if (o.type === 'wheel' || o.type === 'spin') continue;
      if (rng.chance(0.6)) {
        const tp = tape(rng, u);
        s.top.push(piece(tp.sp, o.x + rng.range(-1, 1) * u * 8, o.y + rng.range(-1, 1) * u * 8, rng.range(0, TAU), 1.4));
      }
    }

    s.hands = handSprites(rd, rng);
    s.cacheA = renderCache(s, [s.base], s.wall);
    s.cacheB = renderCache(s, [], s.top);
    s.all = [...s.wall, ...s.top, ...s.ornaments.map((o) => o.p)];
    return s;
  }

  function renderCache(s, bases, pieces) {
    const c = surface(s.w, s.h, s.dpr);
    for (const b of bases) c.ctx.drawImage(b.canvas, 0, 0, s.w, s.h);
    for (const p of pieces) drawPiece(c.ctx, p);
    return c;
  }

  function reshuffle() {
    if (!S) return;
    const snap = surface(S.w, S.h, S.dpr);
    snap.ctx.drawImage(L.canvas, 0, 0, S.w, S.h);
    seed = (Math.random() * 2 ** 32) >>> 0;
    S = build(S.w, S.h, S.dpr);
    fade = { snap, t0: performance.now() };
  }

  function jolt(k = 1) {
    if (!S) return;
    const rng = makeRng((Math.random() * 1e9) | 0);
    for (const p of S.all) {
      const m = p.mob * k;
      p.vx += rng.gauss() * S.u * 14 * m;
      p.vy += rng.gauss() * S.u * 14 * m - S.u * 6 * m;
      p.vr += rng.gauss() * 0.5 * m;
    }
  }

  function settle(dt) {
    let moving = false;
    for (const p of S.all) {
      const kx = 70;
      const c = 7.5;
      p.vx += (-kx * p.dx - c * p.vx) * dt;
      p.vy += (-kx * p.dy - c * p.vy) * dt;
      p.vr += (-kx * p.dr - c * p.vr) * dt;
      p.dx += p.vx * dt;
      p.dy += p.vy * dt;
      p.dr += p.vr * dt;
      if (Math.abs(p.dx) + Math.abs(p.dy) > 0.05 || Math.abs(p.dr) > 0.0005 || Math.abs(p.vx) + Math.abs(p.vy) > 0.5) moving = true;
      else {
        p.dx = p.dy = p.dr = p.vx = p.vy = p.vr = 0;
      }
    }
    return moving;
  }

  /* ------------------------------------------------------------ frame */

  function drawOrnament(x, o, t, now) {
    const p = o.p;
    const ox = p.dx;
    const oy = p.dy;
    const or = p.dr;
    if (o.type === 'wheel' || o.type === 'spin') {
      const rot = (now / 1000) * o.speed * (o.type === 'wheel' ? TAU : 1);
      x.save();
      x.translate(o.x + ox, o.y + oy);
      x.rotate(rot + or);
      x.drawImage(o.sp.canvas, -o.sp.W / 2, -o.sp.H / 2, o.sp.W, o.sp.H);
      x.restore();
    } else if (o.type === 'gears') {
      const g = o.g;
      const tk = t.s + ease.tick(clamp(t.milli / 450, 0, 1)) - 1;
      const base = (tk / 60) * TAU * 2;
      x.save();
      x.translate(o.x + ox, o.y + oy);
      x.rotate(or);
      for (const part of g.parts) {
        const R = part.c;
        const a = (base * part.dir * g.parts[0].teeth) / part.teeth;
        x.save();
        x.translate(part.x - g.box.W / 2, part.y - g.box.H / 2);
        x.rotate(a);
        x.drawImage(R.canvas, -R.W / 2, -R.H / 2, R.W, R.H);
        x.restore();
      }
      x.restore();
    } else if (o.type === 'eye') {
      const e = o.eye;
      // look at the tip of the seconds thread
      const sa = ((t.s + ease.tick(clamp(t.milli / 400, 0, 1)) - 1) / 60) * TAU - Math.PI / 2;
      const tipX = S.cx + Math.cos(sa) * S.rd * 0.85;
      const tipY = S.cy + Math.sin(sa) * S.rd * 0.85;
      const ex = o.x + ox;
      const ey = o.y + oy;
      const dx = tipX - ex;
      const dy = tipY - ey;
      const d = Math.hypot(dx, dy) || 1;
      const k = clamp(d / (S.rd * 0.8), 0.3, 1);
      x.save();
      x.translate(ex, ey);
      x.rotate(o.rot + or);
      x.translate(-e.W / 2, -e.H / 2);
      x.drawImage(e.back.canvas, 0, 0, e.back.W, e.back.H);
      const ix = e.centre.x + (dx / d) * e.range.x * k - e.iris.W / 2;
      const iy = e.centre.y + (dy / d) * e.range.y * k - e.iris.H / 2;
      x.drawImage(e.iris.canvas, ix, iy, e.iris.W, e.iris.H);
      x.drawImage(e.front.canvas, 0, 0, e.front.W, e.front.H);
      if (now < blinkUntil) x.drawImage(e.lid.canvas, 0, 0, e.lid.W, e.lid.H);
      x.restore();
    } else if (o.type === 'metro') {
      const m = o.m;
      const body = m.body;
      const bx = o.x + ox;
      const by = o.y + oy;
      x.save();
      x.translate(bx, by);
      x.rotate(or);
      x.drawImage(body.canvas, -body.W / 2, -body.H / 2, body.W, body.H);
      const pivotY = -body.h / 2 + m.pivotY;
      const ang = 0.38 * Math.sin(Math.PI * t.abs);
      const arm = m.arm;
      x.translate(0, pivotY);
      x.rotate(ang);
      x.drawImage(arm.canvas, -arm.pad - arm.w / 2, -arm.pad - arm.h * 0.98, arm.W, arm.H);
      x.restore();
    }
  }

  function drawHands(x, t) {
    const { cx, cy, hands: H } = S;
    const minA = (t.min / 60) * TAU - Math.PI / 2;
    const hourA = ((t.hour % 12) / 12) * TAU - Math.PI / 2;
    const secT = t.s - 1 + ease.tick(clamp(t.milli / 420, 0, 1));
    const secA = (secT / 60) * TAU - Math.PI / 2;
    const sh = (fn) => {
      x.save();
      x.shadowColor = 'rgba(30,20,10,0.45)';
      x.shadowBlur = S.u * 1.2 * S.dpr;
      x.shadowOffsetX = S.u * 0.35 * S.dpr;
      x.shadowOffsetY = S.u * 0.7 * S.dpr;
      fn();
      x.restore();
    };
    // hour
    sh(() => {
      x.translate(cx, cy);
      x.rotate(hourA);
      const st = H.hStrip;
      x.drawImage(st.canvas, -H.hTail - st.pad, -st.h / 2 - st.pad, st.W, st.H);
      const mn = H.mani;
      x.drawImage(mn.canvas, H.hL * 0.5 - mn.pad, -mn.h / 2 - mn.pad, mn.W, mn.H);
    });
    // minute
    sh(() => {
      x.translate(cx, cy);
      x.rotate(minA);
      const st = H.strip;
      x.drawImage(st.canvas, -H.mTail - st.pad, -st.h / 2 - st.pad, st.W, st.H);
      const ar = H.arrow;
      x.drawImage(ar.canvas, H.mL * 0.84 - ar.pad, -ar.h / 2 - ar.pad, ar.W, ar.H);
    });
    // seconds: a red thread
    x.save();
    x.translate(cx, cy);
    x.rotate(secA);
    const L = S.rd * 0.85;
    x.strokeStyle = 'rgba(30,20,10,0.25)';
    x.lineWidth = S.u * 0.32;
    x.beginPath();
    x.moveTo(-S.rd * 0.2 + S.u * 0.4, S.u * 0.7);
    x.quadraticCurveTo(L * 0.4, S.u * 1.1, L + S.u * 0.4, S.u * 0.7);
    x.stroke();
    x.strokeStyle = '#a3261c';
    x.lineWidth = S.u * 0.26;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-S.rd * 0.2, 0);
    x.quadraticCurveTo(L * 0.4, S.u * 0.35, L, 0);
    x.stroke();
    x.strokeStyle = 'rgba(255,200,180,0.4)';
    x.lineWidth = S.u * 0.07;
    x.setLineDash([S.u * 0.4, S.u * 0.5]);
    x.stroke();
    x.setLineDash([]);
    x.fillStyle = '#1c1916';
    x.beginPath();
    x.arc(L, 0, S.u * 0.75, 0, TAU);
    x.fill();
    x.fillStyle = '#e9dfc7';
    x.beginPath();
    x.arc(L, 0, S.u * 0.22, 0, TAU);
    x.fill();
    x.restore();
    const b = H.button;
    x.drawImage(b.canvas, cx - b.W / 2, cy - b.H / 2, b.W, b.H);
  }

  function frame(t) {
    if (!S) return;
    const now = performance.now();
    const dt = clamp((now - lastT) / 1000, 0, 0.05);
    lastT = now;
    if (lastHour >= 0 && t.h !== lastHour) reshuffle();
    lastHour = t.h;
    if (lastMinute >= 0 && t.m !== lastMinute) jolt(1);
    lastMinute = t.m;
    if (now > nextBlink) {
      blinkUntil = now + 140;
      nextBlink = now + 2500 + Math.random() * 6000;
    }
    const moving = settle(dt);
    const x = ctx;
    if (moving) {
      x.drawImage(S.base.canvas, 0, 0, S.w, S.h);
      for (const p of S.wall) drawPiece(x, p);
    } else x.drawImage(S.cacheA.canvas, 0, 0, S.w, S.h);
    for (const o of S.ornaments) drawOrnament(x, o, t, now);
    if (moving) for (const p of S.top) drawPiece(x, p);
    else x.drawImage(S.cacheB.canvas, 0, 0, S.w, S.h);
    drawHands(x, t);
    if (fade) {
      const k = (now - fade.t0) / 900;
      if (k >= 1) fade = null;
      else {
        x.globalAlpha = 1 - ease.inOutCubic(k);
        x.drawImage(fade.snap.canvas, 0, 0, S.w, S.h);
        x.globalAlpha = 1;
      }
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

// keep tree-shakers and linters quiet about helpers used only in some compositions
void asemicRun;
