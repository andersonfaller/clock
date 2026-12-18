// Split-flap — a split-flap board. Each module owns a ring of printed flaps and can only
// move forward, so a change flips through every flap in between, as on a station board.
// The upper half of the old flap falls over the hinge and becomes the lower half of the
// new one.
import { layer, surface, clamp, grain, roundRect, CONDENSED } from '../lib/canvas.js';
import { DAYS3, MONTHS3, displayHour, pad2 } from '../time.js';

const DIGITS = '0123456789'.split('');

function create(root, env) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let modules = [];
  let dirty = true;

  function mod(set, cls) {
    return { set, cls, idx: 0, target: 0, flip: null, x: 0, y: 0, w: 0, h: 0 };
  }

  // the board's modules and their flap rings
  const M = {
    h1: mod(['0', '1', '2'], 'big'),
    h2: mod(DIGITS, 'big'),
    m1: mod('012345'.split(''), 'big'),
    m2: mod(DIGITS, 'big'),
    s1: mod('012345'.split(''), 'small'),
    s2: mod(DIGITS, 'small'),
    wd: mod(DAYS3, 'word'),
    d1: mod(['0', '1', '2', '3'], 'date'),
    d2: mod(DIGITS, 'date'),
    mo: mod(MONTHS3, 'word'),
  };
  modules = Object.values(M);

  function layout(w, h) {
    const portrait = w / h < 0.95;
    let Wb;
    if (!portrait) {
      Wb = Math.min((w * 0.9) / 5.5, (h * 0.8) / 2.3);
    } else {
      Wb = Math.min((w * 0.82) / 2.12, (h * 0.86) / (2 * 1.47 + 0.66 + 0.5 + 0.4));
    }
    const Hb = Wb * 1.47;
    const g = Wb * 0.08;
    const Ws = Wb * 0.46;
    const Hs = Hb * 0.46;
    const Hd = Hb * 0.27;
    const Wd = Hd * 0.68;
    const Ww = Hd * 1.75;
    const place = (m, x, y, mw, mh) => Object.assign(m, { x, y, w: mw, h: mh });
    if (!portrait) {
      const total = 4 * Wb + 2 * g + Wb * 0.28 + Wb * 0.2 + 2 * Ws + g;
      const H = Hb + Hb * 0.16 + Hd;
      let x = (w - total) / 2;
      const y = (h - H) / 2;
      place(M.h1, x, y, Wb, Hb);
      x += Wb + g;
      place(M.h2, x, y, Wb, Hb);
      x += Wb + Wb * 0.28;
      place(M.m1, x, y, Wb, Hb);
      x += Wb + g;
      place(M.m2, x, y, Wb, Hb);
      x += Wb + Wb * 0.2;
      place(M.s1, x, y + Hb - Hs, Ws, Hs);
      place(M.s2, x + Ws + g, y + Hb - Hs, Ws, Hs);
      const dy = y + Hb + Hb * 0.16;
      const dTotal = Ww * 2 + Wd * 2 + g + Hd * 0.6;
      let dx = (w - dTotal) / 2;
      place(M.wd, dx, dy, Ww, Hd);
      dx += Ww + Hd * 0.3;
      place(M.d1, dx, dy, Wd, Hd);
      place(M.d2, dx + Wd + g, dy, Wd, Hd);
      dx += Wd * 2 + g + Hd * 0.3;
      place(M.mo, dx, dy, Ww, Hd);
    } else {
      const H = Hb * 2 + Hb * 0.12 + Hs + Hb * 0.14 + Hd + Hb * 0.14;
      let y = (h - H) / 2;
      const x0 = (w - (2 * Wb + g)) / 2;
      place(M.h1, x0, y, Wb, Hb);
      place(M.h2, x0 + Wb + g, y, Wb, Hb);
      y += Hb + Hb * 0.12;
      place(M.m1, x0, y, Wb, Hb);
      place(M.m2, x0 + Wb + g, y, Wb, Hb);
      y += Hb + Hb * 0.14;
      const xs = (w - (2 * Ws + g)) / 2;
      place(M.s1, xs, y, Ws, Hs);
      place(M.s2, xs + Ws + g, y, Ws, Hs);
      y += Hs + Hb * 0.14;
      const dTotal = Ww * 2 + Wd * 2 + g + Hd * 0.6;
      let dx = (w - dTotal) / 2;
      place(M.wd, dx, y, Ww, Hd);
      dx += Ww + Hd * 0.3;
      place(M.d1, dx, y, Wd, Hd);
      place(M.d2, dx + Wd + g, y, Wd, Hd);
      dx += Wd * 2 + g + Hd * 0.3;
      place(M.mo, dx, y, Ww, Hd);
    }
  }

  /* ------------------------------------------------------------- cards */

  const cards = new Map();
  function card(m, text) {
    const key = `${m.cls}:${m.w.toFixed(1)}:${text}`;
    let c = cards.get(key);
    if (c) return c;
    const { w, h } = m;
    c = surface(w, h, S.dpr);
    const x = c.ctx;
    const r = Math.min(w, h) * 0.06;
    x.save();
    x.beginPath();
    roundRect(x, 0, 0, w, h, r);
    x.clip();
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2c2c2f');
    g.addColorStop(0.5, '#232326');
    g.addColorStop(0.5, '#1c1c1e');
    g.addColorStop(1, '#151517');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.06, 'overlay', 4);
    // printed character
    const fs = h * (m.cls === 'word' ? 0.62 : 0.86);
    x.font = `700 ${fs}px ${CONDENSED}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const tw = x.measureText(text).width;
    const maxW = w * (m.cls === 'word' ? 0.84 : 0.78);
    x.save();
    x.translate(w / 2, h * 0.53);
    x.scale(Math.min(1, maxW / tw) * (m.cls === 'word' ? 1 : 0.92), 1);
    x.fillStyle = '#efe9da';
    x.fillText(text, 0, 0);
    x.restore();
    // a soft sheen on the upper flap
    const sh = x.createLinearGradient(0, 0, 0, h / 2);
    sh.addColorStop(0, 'rgba(255,255,255,0.06)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = sh;
    x.fillRect(0, 0, w, h / 2);
    x.restore();
    cards.set(key, c);
    return c;
  }

  function half(x, m, text, top, scaleY = 1, shade = 0) {
    const c = card(m, text);
    const hh = m.h / 2;
    const gap = Math.max(1, m.h * 0.008);
    x.save();
    if (top) {
      x.translate(m.x, m.y + hh);
      x.scale(1, scaleY);
      x.drawImage(c.canvas, 0, 0, c.canvas.width, c.canvas.height / 2, 0, -hh, m.w, hh - gap / 2);
      if (shade) {
        x.fillStyle = `rgba(0,0,0,${shade})`;
        x.fillRect(0, -hh, m.w, hh - gap / 2);
      }
    } else {
      x.translate(m.x, m.y + hh);
      x.scale(1, scaleY);
      x.drawImage(c.canvas, 0, c.canvas.height / 2, c.canvas.width, c.canvas.height / 2, 0, gap / 2, m.w, hh - gap / 2);
      if (shade) {
        x.fillStyle = shade > 0 ? `rgba(0,0,0,${shade})` : `rgba(255,255,255,${-shade})`;
        x.fillRect(0, gap / 2, m.w, hh - gap / 2);
      }
    }
    x.restore();
  }

  function build(w, h, dpr) {
    cards.clear();
    layout(w, h);
    const s = { w, h, dpr };
    S = s;
    const bg = surface(w, h, dpr);
    const x = bg.ctx;
    const g = x.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h / 2, Math.hypot(w, h) * 0.65);
    g.addColorStop(0, '#2a2a2c');
    g.addColorStop(1, '#0b0b0c');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    grain(x, 0, 0, w, h, 0.05, 'overlay', 8);
    for (const m of modules) {
      const p = m.h * 0.035;
      // the housing
      x.save();
      x.shadowColor = 'rgba(0,0,0,0.7)';
      x.shadowBlur = m.h * 0.08 * dpr;
      x.shadowOffsetY = m.h * 0.03 * dpr;
      x.fillStyle = '#101011';
      x.beginPath();
      roundRect(x, m.x - p, m.y - p, m.w + p * 2, m.h + p * 2, p * 1.6);
      x.fill();
      x.restore();
      const hg = x.createLinearGradient(0, m.y - p, 0, m.y + m.h + p);
      hg.addColorStop(0, '#2a2a2d');
      hg.addColorStop(1, '#0d0d0e');
      x.strokeStyle = hg;
      x.lineWidth = Math.max(1, p * 0.25);
      x.beginPath();
      roundRect(x, m.x - p, m.y - p, m.w + p * 2, m.h + p * 2, p * 1.6);
      x.stroke();
      // the cavity behind the flaps
      x.fillStyle = '#050505';
      x.beginPath();
      roundRect(x, m.x - p * 0.3, m.y - p * 0.3, m.w + p * 0.6, m.h + p * 0.6, p);
      x.fill();
    }
    s.bg = bg;
    dirty = true;
    return s;
  }

  /* ------------------------------------------------------------- frame */

  function setTarget(m, value) {
    const i = m.set.indexOf(value);
    if (i >= 0 && i !== m.target) {
      m.target = i;
      dirty = true;
    }
  }

  let first = true;
  function frame(t) {
    if (!S) return;
    const now = performance.now();
    const hh = displayHour(t.h, env.h24);
    const H = pad2(hh);
    setTarget(M.h1, H[0]);
    setTarget(M.h2, H[1]);
    const mm = pad2(t.m);
    setTarget(M.m1, mm[0]);
    setTarget(M.m2, mm[1]);
    const ss = pad2(t.s);
    setTarget(M.s1, ss[0]);
    setTarget(M.s2, ss[1]);
    setTarget(M.wd, DAYS3[t.wday]);
    const dd = pad2(t.day);
    setTarget(M.d1, dd[0]);
    setTarget(M.d2, dd[1]);
    setTarget(M.mo, MONTHS3[t.month]);
    if (first) {
      // arrive already showing the time
      for (const m of modules) m.idx = m.target;
      first = false;
    }

    let busy = false;
    for (const m of modules) {
      if (m.flip) {
        if (now - m.flip.t0 >= m.flip.dur) {
          m.idx = m.flip.to;
          m.flip = null;
          dirty = true;
        } else busy = true;
      }
      if (!m.flip && m.idx !== m.target) {
        const remaining = (m.target - m.idx + m.set.length) % m.set.length;
        const dur = env.reducedMotion ? 1 : remaining > 1 ? 85 : 230;
        m.flip = { from: m.idx, to: (m.idx + 1) % m.set.length, t0: now, dur };
        busy = true;
      }
    }
    if (!busy && !dirty) return;
    dirty = false;

    const x = ctx;
    x.drawImage(S.bg.canvas, 0, 0, S.w, S.h);
    for (const m of modules) {
      const cur = m.set[m.idx];
      if (!m.flip) {
        half(x, m, cur, true);
        half(x, m, cur, false);
      } else {
        const A = m.set[m.flip.from];
        const B = m.set[m.flip.to];
        let p = clamp((now - m.flip.t0) / m.flip.dur, 0, 1);
        p = p * p * (1.6 - 0.6 * p); // gravity: slow start, fast fall
        // behind: new top, old bottom
        half(x, m, B, true);
        half(x, m, A, false);
        if (p < 0.5) {
          const k = Math.cos((p / 0.5) * (Math.PI / 2));
          half(x, m, A, true, Math.max(0.001, k), (1 - k) * 0.55);
        } else {
          const k = Math.sin(((p - 0.5) / 0.5) * (Math.PI / 2));
          // the falling flap casts a shadow on the lower half
          x.fillStyle = `rgba(0,0,0,${(1 - k) * 0.45})`;
          x.fillRect(m.x, m.y + m.h / 2, m.w, m.h / 2);
          half(x, m, B, false, Math.max(0.001, k), (1 - k) * 0.4);
        }
      }
      // hinge pins and the split
      const pinW = m.w * 0.05;
      const pinH = m.h * 0.035;
      const cy = m.y + m.h / 2;
      x.fillStyle = '#000';
      x.fillRect(m.x, cy - Math.max(0.5, m.h * 0.004), m.w, Math.max(1, m.h * 0.008));
      for (const px of [m.x - pinW * 0.4, m.x + m.w - pinW * 0.6]) {
        const pg = x.createLinearGradient(0, cy - pinH, 0, cy + pinH);
        pg.addColorStop(0, '#5c5c60');
        pg.addColorStop(0.5, '#c7c7cc');
        pg.addColorStop(1, '#3a3a3d');
        x.fillStyle = pg;
        x.fillRect(px, cy - pinH / 2, pinW, pinH);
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
      cards.clear();
    },
  };
}

export default { create };
