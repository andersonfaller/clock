// Collage parts: torn sheets, headline scraps, halftone photographs, rotoreliefs,
// Duchamp's bicycle wheel, Picabia gears, stamps, tickets, tape, the manicule, red
// thread, the halftone eye and Man Ray's metronome.
// Adapted from the author's own dada-chess (js/art.js), where the same collage
// surrounds the chessboard.
import {
  P,
  TAU,
  INK,
  RED,
  clamp,
  scrap,
  blank,
  ink,
  halftone,
  headline,
  asemicRun,
  IMAGES,
  eyeFn,
  fillPaper,
  shade,
  withShadow,
  rgbaGrain,
} from './paint.js';

export const SHEET_KINDS = [
  ['news', 3],
  ['news2', 2],
  ['kraft', 2],
  ['cream', 2],
  ['white', 1],
  ['grid', 1],
  ['music', 1],
  ['crumple', 1],
  ['card', 1],
  ['grey', 1],
  ['black', 0.6],
  ['red', 0.35],
  ['ochre', 0.35],
  ['blue', 0.35],
  ['rose', 0.3],
];
export const LIGHT_KINDS = new Set(['news', 'news2', 'cream', 'white', 'grid', 'music', 'crumple', 'grey']);
export const STAMP_COLORS = ['#a8473a', '#557055', '#4f6683', '#6f5a86', '#b0813a', '#3d3d3d'];


export function sheet(rng, u, big = 1) {
  const kind = rng.weighted(SHEET_KINDS);
  const w = u * rng.range(15, 34) * big;
  const h = u * rng.range(17, 42) * big;
  const light = LIGHT_KINDS.has(kind);
  let decorate = null;
  const r = rng.next();
  if (light && r < 0.18) {
    decorate = (x, w2, h2, rr) => {
      x.save();
      x.translate(w2 * 0.08, h2 * 0.12);
      headline(x, 0, h2 * 0.05, w2 * 0.84, h2 * 0.1, rr, [INK, INK, RED]);
      x.restore();
    };
  } else if (r < 0.3) {
    decorate = (x, w2, h2, rr) => {
      const fn = IMAGES[rr.pick(['sphere', 'crowd', 'checker', 'moon', 'rings'])](rr);
      const bw = w2 * rr.range(0.5, 0.8);
      const bh = h2 * rr.range(0.35, 0.6);
      halftone(x, rr.range(0, w2 - bw), rr.range(0, h2 - bh), bw, bh, Math.max(2.2, u * 0.55), fn, light ? 'rgba(28,24,20,0.85)' : 'rgba(20,16,12,0.7)');
    };
  } else if (r < 0.4) {
    decorate = (x, w2, h2, rr) => {
      ink(
        x,
        (c) => {
          c.strokeStyle = rr.chance(0.6) ? RED : INK;
          c.lineWidth = u * rr.range(0.6, 1.6);
          c.beginPath();
          c.arc(rr.range(0.3, 0.7) * w2, rr.range(0.3, 0.7) * h2, Math.min(w2, h2) * rr.range(0.2, 0.38), 0, TAU);
          c.stroke();
        },
        { wear: 0.4, alpha: 0.85 },
      );
    };
  } else if (r < 0.48) {
    decorate = (x, w2, h2, rr) => {
      ink(
        x,
        (c) => {
          c.fillStyle = rr.chance(0.5) ? INK : RED;
          c.translate(rr.range(0.2, 0.8) * w2, rr.range(0.2, 0.8) * h2);
          c.rotate(rr.range(0, TAU));
          const s = Math.min(w2, h2) * rr.range(0.25, 0.45);
          if (rr.chance(0.5)) c.fillRect(-s / 2, -s / 2, s, s);
          else {
            c.beginPath();
            c.moveTo(0, -s / 2);
            c.lineTo(s / 2, s / 2);
            c.lineTo(-s / 2, s / 2);
            c.fill();
          }
        },
        { wear: 0.25, alpha: 0.9 },
      );
    };
  } else if (light && r < 0.58) {
    // a sound poem: tiny lines of nonsense script broken by big typographic shapes
    decorate = (x, w2, h2, rr) => {
      let y = h2 * 0.1;
      while (y < h2 * 0.92) {
        if (rr.chance(0.3)) {
          const hh = u * rr.range(1.4, 3);
          y += hh * 1.3;
          headline(x, w2 * rr.range(0.05, 0.3), y, w2 * rr.range(0.6, 0.95), hh, rr, rr.chance(0.3) ? [RED, INK] : [INK]);
        } else {
          const hh = u * rr.range(0.32, 0.45);
          y += hh * 3;
          x.strokeStyle = 'rgba(28,24,20,0.85)';
          x.lineWidth = Math.max(0.5, hh * 0.18);
          x.lineCap = 'round';
          x.beginPath();
          const x0 = w2 * rr.range(0.05, 0.3);
          asemicRun(x, x0, y, Math.min(w2 * 0.95, x0 + w2 * rr.range(0.3, 0.7)), hh, rr);
          x.stroke();
        }
      }
    };
  }
  return { sp: scrap(w, h, kind, rng, { decorate }), cls: 'sheet', mobility: 0.55 };
}

export function headlineScrap(rng, u) {
  const w = u * rng.range(13, 26);
  const h = u * rng.range(3.6, 6.5);
  const kind = rng.pick(['white', 'cream', 'news', 'grey', 'ochre', 'rose']);
  return {
    sp: scrap(w, h, kind, rng, {
      torn: [rng.chance(0.4), true, rng.chance(0.4), true],
      decorate: (x, w2, h2, rr) => headline(x, h2 * 0.25, h2 * 0.8, w2 - h2 * 0.25, h2 * 0.6, rr, rr.chance(0.3) ? [RED, INK] : [INK]),
    }),
    cls: 'mid',
    mobility: 1,
  };
}

export function photoScrap(rng, u) {
  const w = u * rng.range(9, 17);
  const h = u * rng.range(10, 19);
  const img = rng.pick(['sphere', 'crowd', 'checker', 'moon', 'rings', 'gradient', 'eye']);
  const tint = rng.chance(0.35) ? rng.pick(['rgba(170,40,30,0.18)', 'rgba(60,90,130,0.18)', 'rgba(200,150,50,0.2)']) : null;
  return {
    sp: scrap(w, h, rng.pick(['news', 'white', 'grey']), rng, {
      decorate: (x, w2, h2, rr) => {
        const m = Math.min(w2, h2) * 0.08;
        halftone(x, m, m, w2 - m * 2, h2 - m * 2, Math.max(2, u * 0.5), IMAGES[img](rr), 'rgba(26,22,18,0.88)');
        if (tint) {
          x.fillStyle = tint;
          x.globalCompositeOperation = 'multiply';
          x.fillRect(0, 0, w2, h2);
          x.globalCompositeOperation = 'source-over';
        }
      },
    }),
    cls: 'mid',
    mobility: 1,
  };
}

export function disc(rng, u) {
  const r = u * rng.range(2.5, 7.5);
  const kind = rng.pick(['red', 'black', 'ochre', 'blue', 'cream', 'red', 'black']);
  const clean = rng.chance(0.6);
  return {
    sp: scrap(r * 2, r * 2, kind, rng, { shape: 'circle', tornCircle: !clean, rim: clean ? 0 : undefined, amp: clean ? 0.4 : undefined }),
    cls: 'mid',
    mobility: 1.2,
  };
}

export function rotorelief(rng, u) {
  const r = u * rng.range(5.5, 9.5);
  const b = blank(r * 2, r * 2);
  const x = b.ctx;
  withShadow(x, b.res, 1, (x) => {
    x.fillStyle = '#efe9dc';
    x.beginPath();
    x.arc(r, r, r, 0, TAU);
    x.fill();
  });
  x.save();
  x.beginPath();
  x.arc(r, r, r, 0, TAU);
  x.clip();
  fillPaper(x, 'white', r * 2, r * 2, rng);
  const n = rng.int(5, 9);
  const accent = rng.int(0, n - 1);
  const accentC = rng.pick(['#c49641', '#6f8796', INK]);
  for (let i = 0; i < n; i++) {
    const k = 1 - i / n;
    const off = r * 0.16 * Math.sin(i * 1.3) * (1 - k * 0.3);
    x.strokeStyle = i === accent ? accentC : INK;
    x.lineWidth = r * rng.range(0.025, 0.07);
    x.beginPath();
    x.arc(r + off, r + off * 0.6, r * 0.93 * k, 0, TAU);
    x.stroke();
  }
  if (rng.chance(0.5)) {
    x.fillStyle = INK;
    x.beginPath();
    x.arc(r + r * 0.18, r + r * 0.1, r * 0.08, 0, TAU);
    x.fill();
  }
  shade(x, r * 2, r * 2, rng, 0.6);
  x.restore();
  x.lineWidth = Math.max(0.8, r * 0.015);
  x.strokeStyle = 'rgba(40,30,20,0.4)';
  x.beginPath();
  x.arc(r, r, r - 0.5, 0, TAU);
  x.stroke();
  return { sp: b, cls: 'mid', mobility: 0.8, spinner: { speed: rng.range(8, 16) * rng.sign() } };
}

export function wheel(rng, u) {
  const r = u * rng.range(7, 11);
  const b = blank(r * 2, r * 2);
  const x = b.ctx;
  withShadow(x, b.res, 0.7, (x) => {
    x.strokeStyle = '#1f1c19';
    x.lineWidth = r * 0.07;
    x.beginPath();
    x.arc(r, r, r * 0.95, 0, TAU);
    x.stroke();
  });
  x.strokeStyle = 'rgba(160,160,155,0.95)';
  x.lineWidth = r * 0.025;
  x.beginPath();
  x.arc(r, r, r * 0.88, 0, TAU);
  x.stroke();
  x.strokeStyle = 'rgba(40,38,36,0.85)';
  x.lineWidth = Math.max(0.5, r * 0.007);
  const n = 32;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const hubA = a + (i % 2 ? 0.35 : -0.35);
    x.beginPath();
    x.moveTo(r + Math.cos(hubA) * r * 0.07, r + Math.sin(hubA) * r * 0.07);
    x.lineTo(r + Math.cos(a) * r * 0.88, r + Math.sin(a) * r * 0.88);
    x.stroke();
  }
  withShadow(x, b.res, 0.5, (x) => {
    const g = x.createRadialGradient(r - r * 0.03, r - r * 0.03, 0, r, r, r * 0.09);
    g.addColorStop(0, '#e8e8e4');
    g.addColorStop(1, '#6e6e6a');
    x.fillStyle = g;
    x.beginPath();
    x.arc(r, r, r * 0.09, 0, TAU);
    x.fill();
  });
  return { sp: b, cls: 'mid', mobility: 0.7, wheel: true };
}

export function gearPath(R, teeth, hole) {
  const p = new Path2D();
  const inner = R * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * TAU;
    const a1 = ((i + 0.18) / teeth) * TAU;
    const a2 = ((i + 0.32) / teeth) * TAU;
    const a3 = ((i + 0.5) / teeth) * TAU;
    const a4 = ((i + 0.68) / teeth) * TAU;
    if (i === 0) p.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    p.lineTo(Math.cos(a1) * inner, Math.sin(a1) * inner);
    p.lineTo(Math.cos(a2) * R, Math.sin(a2) * R);
    p.lineTo(Math.cos(a3) * R, Math.sin(a3) * R);
    p.lineTo(Math.cos(a4) * inner, Math.sin(a4) * inner);
  }
  p.closePath();
  p.moveTo(hole, 0);
  p.arc(0, 0, hole, 0, TAU, true);
  return p;
}

export function gearCanvas(R, teeth, kind, rng) {
  const b = blank(R * 2, R * 2);
  const x = b.ctx;
  const path = gearPath(R, teeth, R * 0.18);
  x.translate(R, R);
  withShadow(x, b.res, 0.9, (x) => {
    x.fillStyle = '#d8c7a6';
    x.fill(path, 'evenodd');
  });
  x.save();
  x.clip(path, 'evenodd');
  x.translate(-R, -R);
  fillPaper(x, kind, R * 2, R * 2, rng);
  shade(x, R * 2, R * 2, rng, 0.8);
  x.translate(R, R);
  if (rng.chance(0.6)) {
    // spokes drawn like a Picabia diagram
    x.strokeStyle = kind === 'black' ? 'rgba(230,220,200,0.6)' : 'rgba(28,24,20,0.7)';
    x.lineWidth = Math.max(0.6, R * 0.03);
    x.beginPath();
    x.arc(0, 0, R * 0.6, 0, TAU);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      x.moveTo(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2);
      x.lineTo(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6);
    }
    x.stroke();
  }
  x.restore();
  return b;
}

export function gears(rng, u) {
  const R1 = u * rng.range(3.5, 6.5);
  const t1 = Math.max(8, Math.round(R1 / (u * 0.45)));
  const pair = rng.chance(0.65);
  const R2 = pair ? u * rng.range(2.5, 5) : 0;
  const t2 = pair ? Math.max(7, Math.round((t1 * R2) / R1)) : 0;
  const k1 = rng.pick(['black', 'kraft', 'grey', 'ochre', 'red']);
  const k2 = rng.pick(['black', 'kraft', 'cream', 'blue']);
  const g1 = gearCanvas(R1, t1, k1, rng);
  const a = rng.range(0, TAU);
  const dist = (R1 + R2) * 0.9;
  const W = pair ? Math.max(R1 * 2, R1 + Math.abs(Math.cos(a)) * dist + R2) + Math.abs(Math.cos(a)) * dist : R1 * 2;
  const H = pair ? Math.max(R1 * 2, R1 + Math.abs(Math.sin(a)) * dist + R2) + Math.abs(Math.sin(a)) * dist : R1 * 2;
  const box = { W: W + g1.pad * 2, H: H + g1.pad * 2 };
  const cx = box.W / 2;
  const cy = box.H / 2;
  const parts = [{ c: g1, x: cx - (pair ? (Math.cos(a) * dist) / 2 : 0), y: cy - (pair ? (Math.sin(a) * dist) / 2 : 0), teeth: t1, dir: 1 }];
  if (pair) {
    const g2 = gearCanvas(R2, t2, k2, rng);
    parts.push({ c: g2, x: parts[0].x + Math.cos(a) * dist, y: parts[0].y + Math.sin(a) * dist, teeth: t2, dir: -1 });
  }
  return { box, parts, cls: 'mid', mobility: 0.7, gears: true };
}

export function stamp(rng, u) {
  const w = u * rng.range(5, 8);
  const h = w * rng.range(1.15, 1.35);
  const col = rng.pick(STAMP_COLORS);
  const b = blank(w, h);
  const x = b.ctx;
  const bite = Math.max(1.2, u * 0.32);
  const path = new Path2D();
  path.rect(0, 0, w, h);
  withShadow(x, b.res, 0.8, (x) => {
    x.fillStyle = '#f3efe4';
    x.fill(path);
  });
  x.save();
  x.globalCompositeOperation = 'destination-out';
  for (let px = bite; px < w; px += bite * 2.4) {
    for (const py of [0, h]) {
      x.beginPath();
      x.arc(px, py, bite * 0.7, 0, TAU);
      x.fill();
    }
  }
  for (let py = bite; py < h; py += bite * 2.4) {
    for (const px of [0, w]) {
      x.beginPath();
      x.arc(px, py, bite * 0.7, 0, TAU);
      x.fill();
    }
  }
  x.restore();
  const m = w * 0.13;
  x.save();
  x.beginPath();
  x.rect(m, m, w - m * 2, h - m * 2);
  x.clip();
  x.fillStyle = col;
  x.globalAlpha = 0.9;
  x.fillRect(m, m, w - m * 2, h - m * 2);
  x.globalAlpha = 1;
  const t = rng.int(0, 3);
  if (t === 0) halftone(x, m, m, w - m * 2, h - m * 2, Math.max(1.6, u * 0.35), IMAGES.sphere(), 'rgba(20,15,10,0.6)');
  else if (t === 1) {
    // a big numeral, printed in cream
    ink(
      x,
      (c) => {
        c.fillStyle = '#f4ecd8';
        c.font = `900 ${Math.min(w, h) * 0.62}px Georgia, 'Times New Roman', serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(rng.int(1, 12)), w / 2, h / 2 + h * 0.03);
      },
      { wear: 0.25, mode: 'source-over', alpha: 0.95 },
    );
  } else if (t === 2) {
    x.strokeStyle = 'rgba(245,238,220,0.85)';
    x.lineWidth = w * 0.04;
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.arc(w / 2, h / 2, (i + 1) * w * 0.09, 0, TAU);
      x.stroke();
    }
  } else {
    halftone(x, m, m, w - m * 2, h - m * 2, Math.max(1.6, u * 0.35), IMAGES.eye(), 'rgba(20,15,10,0.62)');
  }
  rgbaGrain(x, w, h, 0.15);
  x.restore();
  if (rng.chance(0.6)) {
    // a cancellation mark (wavy lines)
    ink(
      x,
      (c) => {
        c.strokeStyle = INK;
        c.lineWidth = Math.max(0.6, w * 0.025);
        const ox = rng.range(-w * 0.3, w * 0.3);
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          for (let k = 0; k <= 20; k++) {
            const px = ox + (k / 20) * w * 1.2;
            const py = h * 0.3 + i * h * 0.1 + Math.sin(k * 0.9) * h * 0.03;
            if (k) c.lineTo(px, py);
            else c.moveTo(px, py);
          }
          c.stroke();
        }
      },
      { wear: 0.45, alpha: 0.7 },
    );
  }
  return { sp: b, cls: 'small', mobility: 1.4 };
}

export function ticket(rng, u) {
  const w = u * rng.range(9, 14);
  const h = u * rng.range(3.8, 5.5);
  const kind = rng.pick(['ochre', 'rose', 'blue', 'cream', 'grey']);
  return {
    sp: scrap(w, h, kind, rng, {
      torn: [false, rng.chance(0.5), false, rng.chance(0.5)],
      decorate: (x, w2, h2, rr) => {
        x.strokeStyle = 'rgba(30,25,20,0.55)';
        x.setLineDash([u * 0.3, u * 0.3]);
        x.lineWidth = Math.max(0.5, u * 0.08);
        x.beginPath();
        x.moveTo(w2 * 0.72, 0);
        x.lineTo(w2 * 0.72, h2);
        x.stroke();
        x.setLineDash([]);
        x.strokeStyle = 'rgba(28,24,20,0.8)';
        x.lineWidth = Math.max(0.6, u * 0.12);
        x.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          x.beginPath();
          asemicRun(x, w2 * 0.08, h2 * (0.35 + i * 0.22), w2 * 0.66, h2 * 0.08, rr);
          x.stroke();
        }
        x.globalCompositeOperation = 'destination-out';
        x.beginPath();
        x.arc(w2 * 0.86, h2 * 0.5, h2 * 0.13, 0, TAU);
        x.fill();
        x.globalCompositeOperation = 'source-over';
      },
    }),
    cls: 'small',
    mobility: 1.3,
  };
}

export function bar(rng, u) {
  const horiz = rng.chance(0.6);
  const L = u * rng.range(10, 28);
  const T = u * rng.range(1.2, 2.6);
  return {
    sp: scrap(horiz ? L : T, horiz ? T : L, rng.pick(['black', 'black', 'red', 'ochre']), rng, {
      torn: horiz ? [false, true, false, true] : [true, false, true, false],
    }),
    cls: 'small',
    mobility: 1,
  };
}

export function tape(rng, u, len) {
  const w = len ?? u * rng.range(6, 12);
  const h = u * rng.range(2, 2.8);
  const b = blank(w, h, { pad: Math.ceil(u * 0.6) });
  const x = b.ctx;
  const p = new Path2D();
  const zig = (x0, dir) => {
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const yy = (i / n) * h;
      const xx = x0 + dir * (i % 2 ? h * 0.06 : 0) + rng.gauss() * h * 0.03;
      if (dir > 0) p.lineTo(xx, h - yy);
      else p.lineTo(xx, yy);
    }
  };
  p.moveTo(0, 0);
  zig(w, -1);
  zig(0, 1);
  p.closePath();
  withShadow(x, b.res, 0.3, (x) => {
    x.fillStyle = 'rgba(226,212,172,0.82)';
    x.fill(p);
  });
  x.save();
  x.clip(p);
  rgbaGrain(x, w, h, 0.18);
  x.fillStyle = 'rgba(255,255,240,0.12)';
  x.fillRect(0, 0, w, h * 0.12);
  x.fillStyle = 'rgba(120,100,60,0.12)';
  x.fillRect(0, h * 0.88, w, h * 0.12);
  x.restore();
  return { sp: b, cls: 'tape', mobility: 1.6 };
}


export function handPath() {
  // a manicule ☞ in a 100×60 box, pointing right
  const p = new Path2D();
  p.moveTo(4, 18);
  p.lineTo(22, 18);
  p.lineTo(22, 50);
  p.lineTo(4, 50);
  p.closePath();
  const q = new Path2D(
    'M22 20 C30 14 38 12 46 14 L92 14 C98 14 99 23 92 24 L58 25 C60 27 60 30 58 32 C62 34 62 38 58 40 C61 42 61 46 57 48 C58 51 56 54 52 54 L30 54 C26 54 22 52 22 48 Z',
  );
  return [p, q];
}

export function hand(rng, u) {
  const w = u * rng.range(11, 15);
  const h = w * 0.6;
  const b = blank(w, h);
  const x = b.ctx;
  const paths = handPath();
  x.save();
  x.scale(w / 100, h / 60);
  withShadow(x, b.res, 0.8, (x) => {
    x.fillStyle = '#efe8d6';
    paths.forEach((p) => x.fill(p));
  });
  x.restore();
  x.save();
  x.scale(w / 100, h / 60);
  x.clip(paths[1]);
  x.restore();
  ink(
    x,
    (c) => {
      c.scale(w / 100, h / 60);
      c.strokeStyle = INK;
      c.fillStyle = INK;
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
  return { sp: b, cls: 'special', mobility: 0.6, hand: true };
}

export function star(rng, u) {
  const r = u * rng.range(2.5, 5);
  const b = blank(r * 2, r * 2);
  const x = b.ctx;
  const n = rng.int(5, 12);
  const p = new Path2D();
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const rr = i % 2 ? r * rng.range(0.25, 0.45) : r * rng.range(0.85, 1);
    const px = r + Math.cos(a) * rr;
    const py = r + Math.sin(a) * rr;
    if (i) p.lineTo(px, py);
    else p.moveTo(px, py);
  }
  p.closePath();
  const kind = rng.pick(['black', 'red', 'ochre', 'news']);
  withShadow(x, b.res, 0.8, (x) => {
    x.fillStyle = '#ddd';
    x.fill(p);
  });
  x.save();
  x.clip(p);
  fillPaper(x, kind, r * 2, r * 2, rng);
  x.restore();
  return { sp: b, cls: 'small', mobility: 1.4 };
}

export function arrowCut(rng, u) {
  const L = u * rng.range(8, 15);
  const T = L * 0.42;
  const b = blank(L, T);
  const x = b.ctx;
  const p = new Path2D();
  p.moveTo(0, T * 0.35);
  p.lineTo(L * 0.62, T * 0.35);
  p.lineTo(L * 0.62, 0);
  p.lineTo(L, T / 2);
  p.lineTo(L * 0.62, T);
  p.lineTo(L * 0.62, T * 0.65);
  p.lineTo(0, T * 0.65);
  p.closePath();
  const kind = rng.pick(['black', 'red', 'kraft', 'news']);
  withShadow(x, b.res, 0.8, (x) => {
    x.fillStyle = '#ccc';
    x.fill(p);
  });
  x.save();
  x.clip(p);
  fillPaper(x, kind, L, T, rng);
  x.restore();
  return { sp: b, cls: 'small', mobility: 1.2 };
}

export function thread(rng, u, len) {
  const w = len;
  const h = u * rng.range(4, 9);
  const b = blank(w, h, { pad: Math.ceil(u * 1.2) });
  const x = b.ctx;
  const pts = [];
  const n = 5;
  for (let i = 0; i <= n; i++) pts.push([(i / n) * w, h / 2 + rng.gauss() * h * 0.3]);
  const path = new Path2D();
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [qx, qy] = pts[i];
    path.bezierCurveTo(px + (qx - px) * 0.5, py, px + (qx - px) * 0.5, qy, qx, qy);
  }
  withShadow(x, b.res, 0.35, (x) => {
    x.strokeStyle = '#a3261c';
    x.lineWidth = Math.max(1, u * 0.2);
    x.lineCap = 'round';
    x.stroke(path);
  });
  x.strokeStyle = 'rgba(255,200,180,0.35)';
  x.lineWidth = Math.max(0.4, u * 0.05);
  x.setLineDash([u * 0.4, u * 0.5]);
  x.stroke(path);
  x.setLineDash([]);
  x.fillStyle = '#7f1b13';
  for (const [px, py] of [pts[0], pts[pts.length - 1]]) {
    x.beginPath();
    x.arc(px, py, Math.max(1.2, u * 0.32), 0, TAU);
    x.fill();
  }
  return { sp: b, cls: 'thread', mobility: 1.2 };
}

/* ----------------------------------------------------------- composites */

export function eyeComposite(rng, w) {
  const h = w * 0.58;
  const u = P.u;
  const pad = Math.ceil(clamp(u * 1.1, 4, 14));
  const W = w + pad * 2;
  const H = h + pad * 2;
  const rect = { x: w * 0.06, y: h * 0.04, w: w * 0.88, h: h * 0.92 };
  const cell = Math.max(1.8, u * 0.4);
  const almond = new Path2D();
  const N = 40;
  const at = (uu, top) => {
    const xx = (uu - 0.5) * 2;
    const lid = 0.46 * Math.pow(Math.max(0, 1 - xx * xx), 0.75);
    const yy = (top ? -lid : lid) - 0.04 * (1 - xx * xx);
    return [rect.x + uu * rect.w, rect.y + (0.55 + yy / 2) * rect.h];
  };
  for (let i = 0; i <= N; i++) {
    const [px, py] = at(i / N, true);
    if (i) almond.lineTo(px, py);
    else almond.moveTo(px, py);
  }
  for (let i = N; i >= 0; i--) {
    const [px, py] = at(i / N, false);
    almond.lineTo(px, py);
  }
  almond.closePath();

  // front: torn newsprint with the halftone face and an almond-shaped hole
  const front = scrap(w, h, rng.pick(['news', 'white', 'grey']), rng, {
    pad,
    texRot: 0,
    decorate: (x) => {
      x.fillStyle = 'rgba(240,235,225,0.55)';
      x.fillRect(0, 0, w, h);
      halftone(x, rect.x, rect.y, rect.w, rect.h, cell, eyeFn(0, 0, false), 'rgba(24,20,16,0.9)');
    },
  });
  const fx = front.canvas.getContext('2d');
  fx.save();
  fx.setTransform(front.res, 0, 0, front.res, pad * front.res, pad * front.res);
  fx.globalCompositeOperation = 'destination-out';
  fx.fill(almond);
  fx.restore();

  // back: the white of the eye
  const back = blank(w, h, { pad });
  back.ctx.save();
  back.ctx.clip(almond);
  back.ctx.fillStyle = '#ebe5d6';
  back.ctx.fillRect(0, 0, w, h);
  halftone(back.ctx, rect.x, rect.y, rect.w, rect.h, cell, (uu, vv) => {
    const xx = (uu - 0.5) * 2;
    const yy = (vv - 0.55) * 2;
    return 0.05 + Math.max(0, Math.abs(yy) - 0.15) * 0.4 + Math.abs(xx) * 0.06;
  }, 'rgba(24,20,16,0.85)');
  back.ctx.restore();

  // iris
  const ir = rect.w * 0.17;
  const iris = blank(ir * 2, ir * 2, { pad: 2 });
  halftone(iris.ctx, 0, 0, ir * 2, ir * 2, cell * 0.8, (uu, vv) => {
    const dx = (uu - 0.5) * 2;
    const dy = (vv - 0.5) * 2;
    const q = Math.hypot(dx, dy);
    if (q > 1) return 0;
    if (Math.hypot(dx + 0.32, dy + 0.34) < 0.17) return 0;
    if (q < 0.4) return 1;
    if (q > 0.86) return 0.95;
    return 0.42 + (q - 0.4) * 0.5;
  }, 'rgba(24,20,16,0.92)');

  // lid (for blinking)
  const lid = blank(w, h, { pad });
  lid.ctx.save();
  lid.ctx.clip(almond);
  lid.ctx.fillStyle = '#ddd5c2';
  lid.ctx.fillRect(0, 0, w, h);
  halftone(lid.ctx, rect.x, rect.y, rect.w, rect.h, cell, () => 0.3, 'rgba(24,20,16,0.9)');
  lid.ctx.strokeStyle = 'rgba(24,20,16,0.9)';
  lid.ctx.lineWidth = u * 0.4;
  const [lx0, ly0] = at(0, false);
  lid.ctx.beginPath();
  lid.ctx.moveTo(lx0, ly0);
  for (let i = 1; i <= N; i++) lid.ctx.lineTo(...at(i / N, false));
  lid.ctx.stroke();
  lid.ctx.restore();

  const centre = { x: pad + rect.x + rect.w / 2, y: pad + rect.y + rect.h * 0.53 };
  return { W, H, front, back, iris, lid, centre, range: { x: rect.w * 0.22, y: rect.h * 0.1 }, almondTop: pad + rect.y + rect.h * 0.3 };
}

export function metronomeParts(size, rng) {
  const u = P.u;
  const w = size * 0.62;
  const h = size;
  const body = blank(w, h, { pad: Math.ceil(u * 0.8) });
  const x = body.ctx;
  const p = new Path2D();
  p.moveTo(w * 0.32, 0);
  p.lineTo(w * 0.68, 0);
  p.lineTo(w, h);
  p.lineTo(0, h);
  p.closePath();
  withShadow(x, body.res, 0.9, (x) => {
    x.fillStyle = '#5a3b26';
    x.fill(p);
  });
  x.save();
  x.clip(p);
  fillPaper(x, 'dark', w, h, rng, Math.PI / 2);
  // wood grain
  x.strokeStyle = 'rgba(30,15,5,0.25)';
  x.lineWidth = Math.max(0.5, w * 0.01);
  for (let i = 0; i < 18; i++) {
    const xx = rng.range(0, w);
    x.beginPath();
    x.moveTo(xx, 0);
    x.bezierCurveTo(xx + rng.gauss() * w * 0.05, h * 0.3, xx + rng.gauss() * w * 0.05, h * 0.7, xx + rng.gauss() * w * 0.03, h);
    x.stroke();
  }
  // the scale plate
  const pw = w * 0.28;
  x.fillStyle = '#ece4cf';
  x.fillRect(w / 2 - pw / 2, h * 0.08, pw, h * 0.66);
  x.strokeStyle = INK;
  x.lineWidth = Math.max(0.5, w * 0.012);
  for (let i = 0; i < 16; i++) {
    const yy = h * 0.1 + i * h * 0.04;
    const l = i % 4 === 0 ? pw * 0.7 : pw * 0.35;
    x.beginPath();
    x.moveTo(w / 2 - l / 2, yy);
    x.lineTo(w / 2 + l / 2, yy);
    x.stroke();
  }
  shade(x, w, h, rng, 1.2);
  x.restore();
  // brass foot
  x.fillStyle = '#9b7a3c';
  x.fillRect(0, h * 0.94, w, h * 0.06);

  // arm: rod + weight + an eye cut from a photograph (after Man Ray)
  const aw = size * 0.3;
  const ah = size * 0.95;
  const arm = blank(aw, ah, { pad: Math.ceil(u * 0.6) });
  const a = arm.ctx;
  withShadow(a, arm.res, 0.6, (a) => {
    a.strokeStyle = '#b9b6ae';
    a.lineWidth = Math.max(1, aw * 0.05);
    a.beginPath();
    a.moveTo(aw / 2, ah * 0.98);
    a.lineTo(aw / 2, ah * 0.1);
    a.stroke();
    a.fillStyle = '#8f8a80';
    a.fillRect(aw / 2 - aw * 0.14, ah * 0.5, aw * 0.28, ah * 0.07);
  });
  const ew = aw;
  const eh = aw * 0.62;
  const eye = scrap(ew, eh, 'white', rng, {
    pad: 0,
    shadow: 0,
    torn: [true, false, true, false],
    decorate: (c) => halftone(c, ew * 0.05, eh * 0.02, ew * 0.9, eh * 0.96, Math.max(1.6, u * 0.32), IMAGES.eye(), 'rgba(24,20,16,0.9)'),
  });
  withShadow(a, arm.res, 0.6, (a) => {
    a.drawImage(eye.canvas, 0, ah * 0.02, ew, eh);
  });
  return { body, arm, pivotY: h * 0.88 };
}
