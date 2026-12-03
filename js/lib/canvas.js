// Small drawing toolkit shared by the styles.

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const fract = (v) => v - Math.floor(v);

export const ease = {
  outCubic: (t) => 1 - (1 - t) ** 3,
  inCubic: (t) => t * t * t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t, s = 1.70158) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
  // a damped spring settling from 0 to 1, like a stepping seconds hand
  tick: (t) => (t >= 1 ? 1 : 1 - Math.exp(-t * 9) * Math.cos(t * 18)),
};

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// An off-screen surface measured in CSS px, stored at `scale` device px per CSS px.
export function surface(w, h, scale = 1) {
  const c = canvas(w * scale, h * scale);
  const ctx = c.getContext('2d');
  ctx.scale(c.width / w, c.height / h);
  return { canvas: c, ctx, w, h, scale };
}

// Device pixel ratio, capped so a full-window canvas never gets absurdly large.
export function pickDpr(w, h, maxPixels = 8.5e6) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  return Math.max(0.75, Math.min(dpr, Math.sqrt(maxPixels / Math.max(1, w * h))));
}

// A full-size canvas in the DOM.
export function layer(root, cls = '') {
  const c = document.createElement('canvas');
  if (cls) c.className = cls;
  root.appendChild(c);
  const ctx = c.getContext('2d');
  return {
    canvas: c,
    ctx,
    w: 0,
    h: 0,
    dpr: 1,
    resize(w, h, dpr) {
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      ctx.setTransform(c.width / w, 0, 0, c.height / h, 0, 0);
    },
    clear() {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.restore();
    },
  };
}

// Draw a surface (or any canvas measured w×h CSS px) with its pivot at (x, y), rotated.
export function drawSprite(ctx, s, x, y, rot = 0, ox = s.w / 2, oy = s.h / 2) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(s.canvas, -ox, -oy, s.w, s.h);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function circle(ctx, x, y, r) {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, TAU);
}

export function polar(r, a, cx = 0, cy = 0) {
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
}

// Angle on a clock face (0 at twelve, clockwise) → canvas angle.
export const clockAngle = (fraction) => fraction * TAU - Math.PI / 2;

/* --------------------------------------------------------------- texture */

const noiseCache = new Map();

// Grey value noise tile, for grain overlays.
export function noiseTile(size = 256, amp = 1, seed = 1) {
  const key = `${size}:${amp}:${seed}`;
  if (noiseCache.has(key)) return noiseCache.get(key);
  const c = canvas(size, size);
  const x = c.getContext('2d');
  const img = x.createImageData(size, size);
  let s = seed * 2654435761;
  for (let i = 0; i < size * size; i++) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    const v = 128 + (((s >>> 0) / 4294967296 - 0.5) * 255 * amp);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  noiseCache.set(key, c);
  return c;
}

export function grain(ctx, x, y, w, h, alpha = 0.08, mode = 'overlay', seed = 1) {
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = alpha;
  const m = ctx.getTransform();
  const sc = Math.hypot(m.a, m.b) || 1;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.scale(1 / sc, 1 / sc);
  ctx.fillStyle = ctx.createPattern(noiseTile(256, 1, seed), 'repeat');
  ctx.fillRect(x * sc, y * sc, w * sc, h * sc);
  ctx.restore();
}

export function vignette(ctx, w, h, strength = 0.55, color = '0,0,0') {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(1, `rgba(${color},${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Conic gradient with a radial fallback for old browsers.
export function conic(ctx, a, x, y, stops, fallbackR = 100) {
  let g;
  if (ctx.createConicGradient) g = ctx.createConicGradient(a, x, y);
  else g = ctx.createRadialGradient(x, y, 0, x, y, fallbackR);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

// Polished metal: a conic gradient with alternating light and dark lobes.
export function metalConic(ctx, x, y, base, light, dark, lobes = 4, phase = 0.3) {
  const stops = [];
  for (let i = 0; i <= lobes * 2; i++) {
    const o = i / (lobes * 2);
    stops.push([o, i % 2 ? dark : light]);
  }
  void base;
  return conic(ctx, phase, x, y, stops);
}

/* ----------------------------------------------------------------- fonts */

export const SERIF = "'Didot', 'Bodoni 72', 'Bodoni MT', 'Libre Bodoni', Georgia, 'Times New Roman', serif";
export const SANS = "'Helvetica Neue', Helvetica, Arial, 'Liberation Sans', sans-serif";
export const CONDENSED =
  "'Roboto Condensed', 'Arial Narrow', 'Helvetica Neue Condensed', 'Liberation Sans Narrow', 'Nimbus Sans Narrow', 'Helvetica Neue', Arial, sans-serif";
export const MONO = "'SF Mono', 'Menlo', 'Consolas', 'DejaVu Sans Mono', 'Liberation Mono', monospace";

// Measure text and squeeze it horizontally so it fits `maxW`.
export function fitText(ctx, text, x, y, maxW, mode = 'fill') {
  const w = ctx.measureText(text).width;
  ctx.save();
  ctx.translate(x, y);
  if (w > maxW) ctx.scale(maxW / w, 1);
  if (mode === 'fill') ctx.fillText(text, 0, 0);
  else ctx.strokeText(text, 0, 0);
  ctx.restore();
}

/* ----------------------------------------------------------------- roman */

export function roman(n) {
  return ['', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'][n];
}

export function romanTrue(n) {
  return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n];
}

// Is a locally installed font present? (compares glyph widths against a fallback)
const fontCache = new Map();
export function hasFont(name) {
  if (fontCache.has(name)) return fontCache.get(name);
  const c = canvas(10, 10).getContext('2d');
  const probe = 'mmmmmmmmmmlli10WQ@';
  let ok = false;
  for (const base of ['monospace', 'serif', 'sans-serif']) {
    c.font = `72px ${base}`;
    const w0 = c.measureText(probe).width;
    c.font = `72px '${name}', ${base}`;
    if (c.measureText(probe).width !== w0) ok = true;
  }
  fontCache.set(name, ok);
  return ok;
}
