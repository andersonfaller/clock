// Watchmaking parts: toothed wheels, pinions, escape wheels, jewels, screws and the
// classic finishes (perlage, Côtes de Genève, anglage). Parts are rendered once into
// sprites; animation then only rotates them.
import { TAU, surface, clamp } from './canvas.js';
import { makeRng } from './rng.js';

export const METALS = {
  gold: { base: '#c9a052', light: '#f8e6ad', mid: '#dcb86a', dark: '#7b571c', line: 'rgba(70,45,10,0.55)' },
  rose: { base: '#c98a6a', light: '#f7d2bd', mid: '#dda083', dark: '#7a4530', line: 'rgba(80,35,20,0.55)' },
  brass: { base: '#b48d3e', light: '#efd595', mid: '#cfab5c', dark: '#664c1a', line: 'rgba(60,40,10,0.55)' },
  steel: { base: '#b7bcc2', light: '#f6f8fa', mid: '#d3d7dc', dark: '#596068', line: 'rgba(30,35,40,0.55)' },
  rhodium: { base: '#c4c8cc', light: '#fbfcfd', mid: '#dde0e3', dark: '#6b7177', line: 'rgba(30,35,40,0.5)' },
  ruthenium: { base: '#4a4e55', light: '#9aa0a8', mid: '#62676f', dark: '#1f2226', line: 'rgba(0,0,0,0.6)' },
  blued: { base: '#253f8f', light: '#7a98ee', mid: '#3557b8', dark: '#0e1844', line: 'rgba(5,10,30,0.6)' },
};

const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];

/* ----------------------------------------------------------- tooth paths */

// Closed outline of a toothed part, centred on the origin.
// kind: wheel | pinion | ratchet | club | graham
export function toothedPath(n, r, kind = 'wheel', p = new Path2D()) {
  const hp = Math.PI / n;
  const m = (2 * r) / n;
  if (kind === 'wheel' || kind === 'pinion') {
    const pin = kind === 'pinion';
    const ra = r + m * (pin ? 0.85 : 1.3);
    const rf = r - m * (pin ? 1.35 : 1.55);
    const tw = pin ? 0.56 : 0.46; // tooth half-width at the pitch circle, in half-pitches
    const tr = pin ? 0.6 : 0.5; // at the root
    for (let i = 0; i < n; i++) {
      const a = i * 2 * hp;
      const s = polar(rf, a - hp);
      if (i === 0) p.moveTo(...s);
      p.arc(0, 0, rf, a - hp, a - hp * tr);
      p.lineTo(...polar(r, a - hp * tw));
      p.quadraticCurveTo(...polar(ra * 0.995, a - hp * tw * 0.82), ...polar(ra, a));
      p.quadraticCurveTo(...polar(ra * 0.995, a + hp * tw * 0.82), ...polar(r, a + hp * tw));
      p.lineTo(...polar(rf, a + hp * tr));
      p.arc(0, 0, rf, a + hp * tr, a + hp);
    }
    p.closePath();
    return p;
  }
  if (kind === 'ratchet') {
    const ra = r + m * 0.6;
    const rf = r - m * 0.9;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * hp;
      if (i === 0) p.moveTo(...polar(rf, a));
      p.lineTo(...polar(ra, a + hp * 0.25));
      p.lineTo(...polar(ra, a + hp * 0.5));
      p.quadraticCurveTo(...polar(r * 0.995, a + hp * 1.5), ...polar(rf, a + hp * 2));
    }
    p.closePath();
    return p;
  }
  if (kind === 'club') {
    // Swiss lever escape wheel: long slender teeth ending in a club (impulse face)
    const rr = r * 0.74;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * hp;
      const k = (2 * hp) / 0.419; // scale angular sizes for other tooth counts
      if (i === 0) p.moveTo(...polar(rr, a - 0.07 * k));
      p.quadraticCurveTo(...polar(r * 0.86, a + 0.02 * k), ...polar(r * 0.985, a + 0.13 * k));
      p.lineTo(...polar(r, a + 0.17 * k));
      p.lineTo(...polar(r * 0.94, a + 0.27 * k));
      p.quadraticCurveTo(...polar(r * 0.84, a + 0.17 * k), ...polar(rr, a + 0.13 * k));
      p.arc(0, 0, rr, a + 0.13 * k, a + 2 * hp - 0.07 * k);
    }
    p.closePath();
    return p;
  }
  if (kind === 'graham') {
    // dead-beat escape wheel of a regulator: thin teeth, radial fronts, curved backs
    const rr = r * 0.84;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * hp;
      if (i === 0) p.moveTo(...polar(rr, a - hp * 0.9));
      p.quadraticCurveTo(...polar(r * 0.93, a - hp * 0.75), ...polar(r, a));
      p.lineTo(...polar(r * 0.985, a + hp * 0.12));
      p.lineTo(...polar(rr, a + hp * 0.02));
      p.arc(0, 0, rr, a + hp * 0.02, a + 2 * hp - hp * 0.9);
    }
    p.closePath();
    return p;
  }
  throw new Error(`unknown tooth kind ${kind}`);
}

/* --------------------------------------------------------------- finishes */

// Satin "soleil" finish: concentric hairlines (invisible when the part turns).
export function circularGrain(ctx, r, seed = 1, alpha = 0.14) {
  const rng = makeRng(seed);
  const m = ctx.getTransform();
  const sc = Math.hypot(m.a, m.b) || 1;
  const step = 0.9 / sc;
  ctx.save();
  ctx.lineWidth = step * 0.9;
  for (let rr = step; rr < r; rr += step * rng.range(0.8, 2.2)) {
    const light = rng.chance(0.5);
    ctx.strokeStyle = light ? `rgba(255,255,255,${alpha * rng.range(0.3, 1)})` : `rgba(0,0,0,${alpha * rng.range(0.3, 1)})`;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// Sunray brushing: radial hairlines.
export function sunray(ctx, r, seed = 1, alpha = 0.12, count = 900) {
  const rng = makeRng(seed);
  ctx.save();
  const m = ctx.getTransform();
  ctx.lineWidth = 0.8 / (Math.hypot(m.a, m.b) || 1);
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, TAU);
    ctx.strokeStyle = rng.chance(0.5) ? `rgba(255,255,255,${alpha * rng.next()})` : `rgba(0,0,0,${alpha * rng.next()})`;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.05, Math.sin(a) * r * 0.05);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

// A broad metallic sheen: conic lobes, multiplied over a base colour.
export function sheen(ctx, x, y, r, metal, phase = -0.6, strength = 1) {
  const M = METALS[metal] || metal;
  if (ctx.createConicGradient) {
    const g = ctx.createConicGradient(phase, x, y);
    g.addColorStop(0, M.light);
    g.addColorStop(0.13, M.mid);
    g.addColorStop(0.27, M.dark);
    g.addColorStop(0.4, M.mid);
    g.addColorStop(0.5, M.light);
    g.addColorStop(0.63, M.mid);
    g.addColorStop(0.77, M.dark);
    g.addColorStop(0.9, M.mid);
    g.addColorStop(1, M.light);
    ctx.save();
    ctx.globalAlpha = 0.55 * strength;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  const rg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r * 1.1);
  rg.addColorStop(0, 'rgba(255,255,255,0.18)');
  rg.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = rg;
  ctx.fill();
}

// Perlage (circular graining): overlapping spots, each a tiny swirl of light.
export function perlage(ctx, w, h, spot, base, seed = 7) {
  const rng = makeRng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const step = spot * 0.62;
  let row = 0;
  for (let y = -spot; y < h + spot; y += step, row++) {
    for (let x = -spot + (row % 2) * step * 0.5; x < w + spot; x += step) {
      const px = x + rng.gauss() * spot * 0.06;
      const py = y + rng.gauss() * spot * 0.06;
      let g;
      if (ctx.createConicGradient) {
        g = ctx.createConicGradient(rng.range(0, TAU), px, py);
        g.addColorStop(0, 'rgba(255,255,255,0.28)');
        g.addColorStop(0.25, 'rgba(0,0,0,0.16)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.24)');
        g.addColorStop(0.75, 'rgba(0,0,0,0.18)');
        g.addColorStop(1, 'rgba(255,255,255,0.28)');
      } else {
        g = ctx.createRadialGradient(px - spot * 0.2, py - spot * 0.2, 0, px, py, spot);
        g.addColorStop(0, 'rgba(255,255,255,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0.15)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, spot * 0.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.07)';
      ctx.lineWidth = spot * 0.03;
      ctx.stroke();
    }
  }
}

// Côtes de Genève: broad parallel waves of light, clipped by the caller.
export function cotes(ctx, x0, y0, w, h, stripe, angle, metal, k = 1) {
  const M = METALS[metal] || metal;
  ctx.save();
  ctx.translate(x0 + w / 2, y0 + h / 2);
  ctx.rotate(angle);
  const R = Math.hypot(w, h) / 2 + stripe;
  const base = ctx.createLinearGradient(0, -R, 0, R);
  base.addColorStop(0, M.mid);
  base.addColorStop(0.5, M.base);
  base.addColorStop(1, M.mid);
  ctx.fillStyle = base;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  for (let x = -R; x < R; x += stripe) {
    const g = ctx.createLinearGradient(x, 0, x + stripe, 0);
    g.addColorStop(0, `rgba(0,0,0,${0.16 * k})`);
    g.addColorStop(0.3, `rgba(255,255,255,${0.1 * k})`);
    g.addColorStop(0.55, `rgba(255,255,255,${0.32 * k})`);
    g.addColorStop(0.8, `rgba(255,255,255,${0.06 * k})`);
    g.addColorStop(1, `rgba(0,0,0,${0.16 * k})`);
    ctx.fillStyle = g;
    // each stripe is an arc segment in real life: curve the band a little
    ctx.beginPath();
    ctx.moveTo(x, -R);
    ctx.quadraticCurveTo(x + stripe * 0.6, 0, x, R);
    ctx.lineTo(x + stripe, R);
    ctx.quadraticCurveTo(x + stripe * 1.6, 0, x + stripe, -R);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// A polished case ring with a convex profile and environment reflections.
export function bezelRing(ctx, cx, cy, r0, r1, metal = 'steel', phase = -0.8) {
  const pal = {
    steel: ['#fbfcfd', '#9ba1a8', '#3f444a', '#dfe3e7', '#767d85', '#f3f5f7', '#565c63', '#c6cbd1', '#3b4046'],
    rose: ['#fff0e6', '#d49a7e', '#6b3626', '#f6c9b2', '#a8664c', '#ffe6d8', '#82432f', '#e7b096', '#5d2c1e'],
    gold: ['#fff6d8', '#d8b25e', '#6e4f16', '#f6e0a0', '#a8822e', '#fff1c4', '#83621e', '#e7c879', '#5e4312'],
    black: ['#7b7f86', '#2a2c30', '#0b0c0e', '#55595f', '#1d1f22', '#6b6f75', '#141517', '#45484d', '#0a0b0c'],
  }[metal];
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r1, 0, TAU);
  ctx.arc(cx, cy, r0, 0, TAU, true);
  ctx.clip('evenodd');
  if (ctx.createConicGradient) {
    const g = ctx.createConicGradient(phase, cx, cy);
    const n = pal.length;
    pal.forEach((c, i) => g.addColorStop(i / n, c));
    g.addColorStop(1, pal[0]);
    ctx.fillStyle = g;
  } else ctx.fillStyle = pal[1];
  ctx.fillRect(cx - r1, cy - r1, r1 * 2, r1 * 2);
  // convex profile: dark at both edges, a bright crest
  const rg = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  rg.addColorStop(0, 'rgba(0,0,0,0.6)');
  rg.addColorStop(0.08, 'rgba(0,0,0,0.15)');
  rg.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0)');
  rg.addColorStop(0.85, 'rgba(0,0,0,0.18)');
  rg.addColorStop(1, 'rgba(0,0,0,0.65)');
  ctx.fillStyle = rg;
  ctx.fillRect(cx - r1, cy - r1, r1 * 2, r1 * 2);
  // a crisp highlight line on the crest, strongest top-left
  ctx.lineWidth = (r1 - r0) * 0.05;
  const lg = ctx.createLinearGradient(cx - r1, cy - r1, cx + r1, cy + r1);
  lg.addColorStop(0, 'rgba(255,255,255,0.75)');
  lg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  lg.addColorStop(1, 'rgba(255,255,255,0.4)');
  ctx.strokeStyle = lg;
  ctx.beginPath();
  ctx.arc(cx, cy, r0 + (r1 - r0) * 0.36, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------ small parts */

export function jewel(ctx, x, y, r, chaton = 'gold') {
  const M = METALS[chaton];
  if (chaton) {
    const g = ctx.createRadialGradient(x - r * 0.5, y - r * 0.5, r * 0.2, x, y, r * 1.7);
    g.addColorStop(0, M.light);
    g.addColorStop(0.6, M.base);
    g.addColorStop(1, M.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.65, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,25,5,0.5)';
    ctx.lineWidth = r * 0.12;
    ctx.stroke();
  }
  const rg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  rg.addColorStop(0, '#ff9bb0');
  rg.addColorStop(0.35, '#e0204a');
  rg.addColorStop(0.8, '#8a0622');
  rg.addColorStop(1, '#4a0010');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  // olive-cut hole and the glint
  ctx.fillStyle = 'rgba(40,0,8,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.12, -0.7, 0, TAU);
  ctx.fill();
}

export function screw(ctx, x, y, r, angle = 0, metal = 'blued') {
  const M = METALS[metal];
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(x + r * 0.12, y + r * 0.18, r * 1.05, 0, TAU);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r);
  g.addColorStop(0, M.light);
  g.addColorStop(0.5, M.base);
  g.addColorStop(1, M.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  // polished chamfer
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, Math.PI * 0.9, Math.PI * 1.7);
  ctx.stroke();
  // slot
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(5,8,20,0.9)';
  ctx.fillRect(-r * 0.95, -r * 0.13, r * 1.9, r * 0.26);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-r * 0.95, r * 0.13, r * 1.9, r * 0.06);
  ctx.restore();
}

/* ---------------------------------------------------------------- wheels */

// Bevel trick: given a mask of holes, paint a light crescent on one side of each hole
// edge and a dark one on the other — reads as polished anglage.
export function bevelFromMask(ctx, mask, d, light, dark) {
  const W = mask.width;
  const H = mask.height;
  for (const [dx, dy, col] of [
    [d, d, light],
    [-d, -d, dark],
  ]) {
    const e = surface(W, H, 1);
    e.ctx.drawImage(mask, 0, 0);
    e.ctx.globalCompositeOperation = 'destination-out';
    e.ctx.drawImage(mask, dx, dy);
    e.ctx.globalCompositeOperation = 'source-in';
    e.ctx.fillStyle = col;
    e.ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(e.canvas, 0, 0);
    ctx.restore();
  }
}

/*
  Render a wheel into a sprite.
  o: {
    n, r, kind,              teeth
    metal,                   key of METALS
    spokes, spokeW, curve,   crossings (0 = solid)
    hubR, rimW,
    pinion: { n, r, metal }, a pinion on the same arbor, drawn on top
    jewel,                   ruby at the arbor
    arbor,                   polished arbor radius
    seed
  }
  Returns a surface whose centre is the arbor.
*/
export function wheelSprite(o, scale) {
  const kind = o.kind || 'wheel';
  const m = (2 * o.r) / o.n;
  const outer = o.r + m * 1.6;
  const pad = Math.max(2, outer * 0.04);
  const S = (outer + pad) * 2;
  const s = surface(S, S, scale);
  const x = s.ctx;
  x.translate(S / 2, S / 2);
  const M = METALS[o.metal || 'gold'];
  const rng = makeRng(o.seed || 1);

  const teeth = toothedPath(o.n, o.r, kind);
  // soft contact shadow
  x.save();
  x.translate(outer * 0.012, outer * 0.02);
  x.fillStyle = 'rgba(0,0,0,0.35)';
  x.fill(teeth);
  x.restore();

  x.save();
  x.fillStyle = M.base;
  x.fill(teeth);
  x.clip(teeth);
  x.beginPath();
  x.arc(0, 0, outer, 0, TAU);
  sheen(x, 0, 0, outer, M, rng.range(0, TAU), 0.9);
  circularGrain(x, outer, o.seed || 1, 0.1);
  x.restore();
  x.strokeStyle = M.line;
  x.lineWidth = Math.max(0.4, outer * 0.006);
  x.stroke(teeth);

  // crossings
  const spokes = o.spokes ?? 5;
  if (spokes > 0) {
    const rf = kind === 'club' ? o.r * 0.74 : kind === 'graham' ? o.r * 0.84 : o.r - m * 1.55;
    const rimIn = rf - (o.rimW ?? Math.max(m * 1.8, o.r * 0.07));
    const hubR = o.hubR ?? o.r * 0.18;
    const sw = o.spokeW ?? Math.max(o.r * 0.055, 1.2);
    const curve = o.curve ?? 0.35;
    const mask = surface(S, S, scale);
    const k = mask.ctx;
    k.translate(S / 2, S / 2);
    k.fillStyle = '#fff';
    k.beginPath();
    k.arc(0, 0, rimIn, 0, TAU);
    k.arc(0, 0, hubR, 0, TAU, true);
    k.fill();
    k.globalCompositeOperation = 'destination-out';
    k.strokeStyle = '#000';
    k.lineCap = 'round';
    k.lineWidth = sw;
    const a0 = rng.range(0, TAU);
    for (let i = 0; i < spokes; i++) {
      const a = a0 + (i / spokes) * TAU;
      k.beginPath();
      k.moveTo(...polar(hubR * 0.9, a));
      const mid = (hubR + rimIn) / 2;
      k.quadraticCurveTo(...polar(mid, a + curve * 0.25), ...polar(rimIn + sw, a + curve * 0.55));
      k.stroke();
      // a fillet where the spoke meets rim and hub
      k.lineWidth = sw * 2.2;
      k.beginPath();
      k.moveTo(...polar(rimIn + sw * 0.4, a + curve * 0.55 - 0.001));
      k.lineTo(...polar(rimIn + sw * 0.4, a + curve * 0.55 + 0.001));
      k.stroke();
      k.lineWidth = sw;
    }
    // cut the holes
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-out';
    x.drawImage(mask.canvas, 0, 0);
    x.restore();
    bevelFromMask(x, mask.canvas, Math.max(1, scale * 0.9), 'rgba(40,25,5,0.6)', 'rgba(255,248,225,0.8)');
  }

  // pinion
  if (o.pinion) {
    const P = o.pinion;
    const PM = METALS[P.metal || 'steel'];
    const pp = toothedPath(P.n, P.r, 'pinion');
    x.save();
    x.translate(P.r * 0.05, P.r * 0.1);
    x.fillStyle = 'rgba(0,0,0,0.4)';
    x.fill(pp);
    x.restore();
    x.save();
    x.fillStyle = PM.base;
    x.fill(pp);
    x.clip(pp);
    x.beginPath();
    x.arc(0, 0, P.r * 1.4, 0, TAU);
    sheen(x, 0, 0, P.r * 1.4, PM, 0.4, 1.2);
    x.restore();
    x.strokeStyle = PM.line;
    x.lineWidth = Math.max(0.4, P.r * 0.03);
    x.stroke(pp);
    // the leaves' polished ends
    x.strokeStyle = 'rgba(255,255,255,0.35)';
    x.lineWidth = Math.max(0.3, P.r * 0.025);
    x.beginPath();
    x.arc(0, 0, P.r * 0.55, 0, TAU);
    x.stroke();
  }

  const arbor = o.arbor ?? o.r * 0.06;
  if (arbor > 0) {
    const g = x.createRadialGradient(-arbor * 0.4, -arbor * 0.4, 0, 0, 0, arbor);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#b9bec4');
    g.addColorStop(1, '#4b5056');
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, arbor, 0, TAU);
    x.fill();
  }
  if (o.jewel) jewel(x, 0, 0, o.jewel, 'gold');
  return s;
}

export function moduleOf(n, r) {
  return (2 * r) / n;
}

// Pitch radius of a pinion with `n` leaves meshing a wheel of module m.
export function pitchR(n, m) {
  return (n * m) / 2;
}

// Intersection of two circles (for placing a wheel that meshes two others).
export function circleMeet(ax, ay, ra, bx, by, rb, side = 1) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  const a = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, ra * ra - a * a));
  const mx = ax + (dx * a) / d;
  const my = ay + (dy * a) / d;
  return [mx - (side * dy * h) / d, my + (side * dx * h) / d];
}

export { clamp };
