// Astrolábio — an astronomical clock in the manner of the old town-hall clocks. The
// plate is a stereographic projection of the sky for the viewer's latitude (guessed
// from the time zone): blue day sky above the horizon, the bands of twilight, night,
// and the curved lines of the twelve unequal hours. Over it turns the rete — the
// ecliptic ring and the bright stars — at the pace of sidereal time. The golden hand
// carries the Sun and points to the hour on the 24-hour ring; the silver one carries
// the Moon, showing its phase. Southern skies are drawn mirrored so time still runs
// clockwise.
import { layer, surface, grain, TAU, clamp, SERIF } from '../lib/canvas.js';
import { bezelRing } from '../lib/gears.js';
import { makeRng } from '../lib/rng.js';
import { PLACE, OBLIQUITY, moonPhase, sunLongitude, moonLongitude, siderealAngle, eclipticToEquatorial } from '../time.js';

const DEG = Math.PI / 180;
const GOLD = '#e2bd62';
const GOLD_DARK = '#7a5418';

// name, RA°, Dec°
const STARS = [
  ['Sírius', 101.29, -16.72],
  ['Canopo', 95.99, -52.7],
  ['Arcturo', 213.92, 19.18],
  ['Vega', 279.23, 38.78],
  ['Capela', 79.17, 46.0],
  ['Rigel', 78.63, -8.2],
  ['Prócion', 114.83, 5.22],
  ['Betelgeuse', 88.79, 7.41],
  ['Aldebarã', 68.98, 16.51],
  ['Espiga', 201.3, -11.16],
  ['Altair', 297.7, 8.87],
  ['Deneb', 310.36, 45.28],
  ['Régulo', 152.09, 11.97],
  ['Pólux', 116.33, 28.03],
  ['Achernar', 24.43, -57.24],
  ['Rigil Kent.', 219.9, -60.83],
  ['Acrux', 186.65, -63.1],
  ['Antares', 247.35, -26.43],
  ['Fomalhaut', 344.41, -29.62],
  ['Hamal', 31.79, 23.46],
  ['Alphard', 141.9, -8.66],
  ['Mirfak', 51.08, 49.86],
];
const SIGNS = ['ARIES', 'TAVRVS', 'GEMINI', 'CANCER', 'LEO', 'VIRGO', 'LIBRA', 'SCORPIO', 'SAGITTARIVS', 'CAPRICORNVS', 'AQVARIVS', 'PISCES'];

function create(root) {
  const L = layer(root);
  const ctx = L.ctx;
  let S = null;
  let lastKey = -1;
  const south = PLACE.lat < 0;
  const phi = Math.max(1.5, Math.abs(PLACE.lat)) * DEG;
  const decOf = (d) => (south ? -d : d); // mirror the southern sky

  function build(w, h, dpr) {
    const portrait = h > w * 1.45;
    let R = Math.min(w, h) * 0.455;
    const cx = w / 2;
    let cy = h / 2;
    let cal = null;
    if (portrait) {
      R = Math.min(w * 0.455, h * 0.3);
      const Rc = Math.min(w * 0.4, (h - R * 2.12 - h * 0.08) / 2.25);
      const total = R * 2.12 + h * 0.03 + Rc * 2.2;
      cy = (h - total) / 2 + R * 1.06;
      cal = { x: cx, y: cy + R * 1.06 + h * 0.03 + Rc * 1.1, r: Rc };
    }
    const Rp = R * 0.8; // the plate ends at the tropic of Capricorn
    const Req = Rp / Math.tan((Math.PI / 2 + OBLIQUITY) / 2);
    const rOf = (dec) => Req * Math.tan((Math.PI / 2 - dec) / 2);
    const pt = (H, dec) => {
      const r = rOf(dec);
      return [r * Math.sin(H), -r * Math.cos(H)];
    };
    const s = { w, h, dpr, R, cx, cy, Rp, Req, rOf, pt };

    const back = surface(w, h, dpr);
    const x = back.ctx;
    stoneWall(x, w, h, R, dpr);

    // lacquered square with gilt scrolls
    const F = R * 1.06;
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = R * 0.08 * dpr;
    x.shadowOffsetY = R * 0.02 * dpr;
    x.fillStyle = '#10213f';
    x.fillRect(cx - F, cy - F, F * 2, F * 2);
    x.restore();
    {
      const lg = x.createRadialGradient(cx, cy, R * 0.9, cx, cy, F * 1.45);
      lg.addColorStop(0, '#1b3a6b');
      lg.addColorStop(1, '#0b1730');
      x.fillStyle = lg;
      x.fillRect(cx - F, cy - F, F * 2, F * 2);
      grain(x, cx - F, cy - F, F * 2, F * 2, 0.12, 'overlay', 5);
      x.strokeStyle = GOLD;
      x.lineWidth = R * 0.012;
      x.strokeRect(cx - F + R * 0.02, cy - F + R * 0.02, F * 2 - R * 0.04, F * 2 - R * 0.04);
      x.strokeStyle = 'rgba(226,189,98,0.5)';
      x.lineWidth = R * 0.004;
      x.strokeRect(cx - F + R * 0.045, cy - F + R * 0.045, F * 2 - R * 0.09, F * 2 - R * 0.09);
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) scroll(x, cx + sx * (F - R * 0.05), cy + sy * (F - R * 0.05), sx, sy, R);
    }
    bezelRing(x, cx, cy, R * 0.995, R * 1.045, 'gold', -0.7);

    // ---------------------------------------------------------------- plate
    x.save();
    x.translate(cx, cy);
    x.beginPath();
    x.arc(0, 0, Rp, 0, TAU);
    x.clip();
    x.fillStyle = '#08080c';
    x.fillRect(-Rp, -Rp, Rp * 2, Rp * 2);
    {
      const rng = makeRng(99);
      for (let i = 0; i < 260; i++) {
        const a = rng.range(0, TAU);
        const r = Math.sqrt(rng.next()) * Rp;
        x.fillStyle = `rgba(255,240,210,${rng.range(0.15, 0.6)})`;
        x.beginPath();
        x.arc(Math.cos(a) * r, Math.sin(a) * r, rng.range(0.3, 1.1) * Math.max(0.6, R * 0.0025), 0, TAU);
        x.fill();
      }
    }
    const bands = [
      [-18, '#2f170b'],
      [-12, '#4a220d'],
      [-6, '#6b3212'],
    ];
    for (const [alt, col] of bands) {
      x.fillStyle = col;
      almucantarRegion(x, alt * DEG, Req, Rp);
      x.fill('evenodd');
    }
    {
      const sky = x.createLinearGradient(0, -Rp, 0, Rp * 0.4);
      sky.addColorStop(0, '#3a6fc4');
      sky.addColorStop(1, '#1f4a94');
      x.fillStyle = sky;
      almucantarRegion(x, 0, Req, Rp);
      x.fill('evenodd');
    }
    grain(x, -Rp, -Rp, Rp * 2, Rp * 2, 0.1, 'overlay', 12);
    // tropics and equator
    x.strokeStyle = GOLD;
    for (const [dec, lw] of [
      [OBLIQUITY, 0.005],
      [0, 0.006],
    ]) {
      x.lineWidth = R * lw;
      x.beginPath();
      x.arc(0, 0, rOf(dec), 0, TAU);
      x.stroke();
    }
    // the meridian and the east–west line, faintly
    x.strokeStyle = 'rgba(226,189,98,0.35)';
    x.lineWidth = R * 0.003;
    x.beginPath();
    x.moveTo(0, -Rp);
    x.lineTo(0, Rp);
    x.moveTo(-Rp, 0);
    x.lineTo(Rp, 0);
    x.stroke();
    // twilight and horizon lines
    for (const [alt, lw, dash] of [
      [-18, 0.003, true],
      [-12, 0.003, true],
      [-6, 0.003, true],
      [0, 0.008, false],
    ]) {
      x.strokeStyle = alt === 0 ? GOLD : 'rgba(226,189,98,0.55)';
      x.lineWidth = R * lw;
      x.setLineDash(dash ? [R * 0.015, R * 0.012] : []);
      almucantarCircle(x, alt * DEG, Req);
      x.stroke();
    }
    x.setLineDash([]);
    // unequal hours: twelve parts of each day's arc, from sunrise to sunset
    {
      const H0 = (dec) => Math.acos(clamp(-Math.tan(phi) * Math.tan(dec), -1, 1));
      x.strokeStyle = 'rgba(10,10,20,0.75)';
      x.lineWidth = R * 0.005;
      for (let k = 1; k < 12; k++) {
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const dec = -OBLIQUITY + (2 * OBLIQUITY * i) / 40;
          const [px, py] = pt(H0(dec) * (k / 6 - 1), dec);
          if (i) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.stroke();
      }
      x.fillStyle = GOLD;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `600 ${R * 0.045}px ${SERIF}`;
      for (let k = 1; k <= 12; k++) {
        const dec = -OBLIQUITY + 4.5 * DEG;
        const H = H0(dec) * ((2 * k - 1) / 12 - 1);
        const [px, py] = pt(H, dec);
        x.save();
        x.translate(px, py);
        x.rotate(H);
        x.fillText(String(k), 0, 0);
        x.restore();
      }
    }
    // Latin labels along the horizon and the twilight
    {
      x.fillStyle = GOLD;
      x.font = `600 ${R * 0.034}px ${SERIF}`;
      const lab = (text, alt, side, inset) => {
        const c = circleOf(alt * DEG, Req);
        // find where this circle sits well inside the plate, on the chosen side
        let best = null;
        for (let i = 1; i < 720; i++) {
          const a = (i / 720) * TAU;
          const px = Math.sin(a) * c.r;
          const py = c.yc - Math.cos(a) * c.r;
          const d = Math.hypot(px, py);
          if (Math.sign(px) !== side) continue;
          const score = Math.abs(d - Rp * 0.76);
          if (!best || score < best.score) best = { a, px, py, score };
        }
        if (!best) return;
        // place the text just below the line, tangent to it
        const nx = Math.sin(best.a);
        const ny = -Math.cos(best.a);
        const k = c.inverted ? -1 : 1;
        x.save();
        x.translate(best.px + nx * inset * k, best.py + ny * inset * k);
        let ang = best.a + Math.PI / 2;
        if (Math.cos(ang) < 0) ang += Math.PI;
        x.rotate(ang);
        letterSpaced(x, text, R * 0.008);
        x.restore();
      };
      lab('ORTVS', -3, -1, R * 0.03);
      lab('OCCASVS', -3, 1, R * 0.03);
      lab('AVRORA', -15, -1, R * 0.0);
      lab('CREPVSCVLVM', -15, 1, R * 0.0);
    }
    x.restore();
    // a gilded lip around the plate
    x.strokeStyle = GOLD;
    x.lineWidth = R * 0.01;
    x.beginPath();
    x.arc(cx, cy, Rp, 0, TAU);
    x.stroke();
    // place, engraved along the foot of the plate
    {
      const city = (PLACE.tz.split('/').pop() || '').replace(/_/g, ' ').toUpperCase();
      const lat = Math.abs(PLACE.lat).toFixed(1).replace('.', ',');
      const text = `LATITVDO ${lat}° ${PLACE.lat < 0 ? 'S' : 'N'}${city ? ' · ' + city : ''}`;
      x.font = `600 ${R * 0.03}px ${SERIF}`;
      x.fillStyle = 'rgba(226,189,98,0.7)';
      x.textBaseline = 'middle';
      x.save();
      x.translate(cx, cy);
      arcText(x, text, Rp * 0.945, Math.PI / 2, R * 0.006);
      x.restore();
    }
    if (cal) calendarFrame(x, cal, R, dpr);
    s.cal = cal;
    if (cal) s.calDisc = calendarDisc(cal.r, dpr);
    s.back = back;
    s.ring = ringSprite(R, dpr);
    s.rete = reteSprite(s);
    return s;
  }

  function circleOf(alt, Req) {
    const tt = Math.tan((Math.PI - phi - alt) / 2);
    const yt = -Req * tt;
    const yb = Req * Math.tan((phi - alt) / 2);
    return { yc: (yt + yb) / 2, r: Math.abs(yb - yt) / 2, inverted: tt < 0 };
  }
  function almucantarCircle(x, alt, Req) {
    const c = circleOf(alt, Req);
    x.beginPath();
    x.arc(0, c.yc, c.r, 0, TAU);
  }
  // the part of the plate above altitude `alt`
  function almucantarRegion(x, alt, Req, Rp) {
    const c = circleOf(alt, Req);
    x.beginPath();
    if (c.inverted) {
      x.arc(0, 0, Rp * 1.01, 0, TAU);
      x.moveTo(c.r, c.yc);
    }
    x.arc(0, c.yc, c.r, 0, TAU);
  }

  function letterSpaced(x, text, sp) {
    let total = 0;
    const ws = [...text].map((ch) => {
      const m = x.measureText(ch).width;
      total += m + sp;
      return m;
    });
    total -= sp;
    let px = -total / 2;
    x.textAlign = 'left';
    [...text].forEach((ch, i) => {
      x.fillText(ch, px, 0);
      px += ws[i] + sp;
    });
    x.textAlign = 'center';
  }

  // text along a circle, centred at angle `at` (canvas radians), reading left to right
  function arcText(x, text, r, at, sp, outward = false) {
    const chars = [...text];
    const ws = chars.map((ch) => x.measureText(ch).width + sp);
    const total = ws.reduce((a, b) => a + b, 0) - sp;
    const bottom = outward ? false : Math.sin(at) > 0;
    let a = at + ((bottom ? 1 : -1) * total) / 2 / r;
    x.textAlign = 'center';
    chars.forEach((ch, i) => {
      const da = (ws[i] - (i === chars.length - 1 ? sp : 0)) / r;
      const mid = a + ((bottom ? -1 : 1) * da) / 2;
      x.save();
      x.translate(Math.cos(mid) * r, Math.sin(mid) * r);
      x.rotate(mid + (bottom ? -Math.PI / 2 : Math.PI / 2));
      x.fillText(ch, 0, 0);
      x.restore();
      a += ((bottom ? -1 : 1) * ws[i]) / r;
    });
  }

  function stoneWall(x, w, h, R, dpr) {
    const rng = makeRng(321);
    x.fillStyle = '#1d1a17';
    x.fillRect(0, 0, w, h);
    const rowH = Math.max(40, R * 0.3);
    const gap = Math.max(1.5, rowH * 0.03);
    for (let y = -rng.range(0, rowH); y < h; y += rowH) {
      let bx = -rng.range(0, rowH * 2);
      while (bx < w) {
        const bw = rowH * rng.range(1.3, 2.7);
        const X0 = bx + gap;
        const Y0 = y + gap;
        const W0 = bw - gap * 2;
        const H0 = rowH - gap * 2;
        x.fillStyle = `hsl(${rng.range(24, 40)}, ${rng.range(10, 22)}%, ${rng.range(22, 34)}%)`;
        x.fillRect(X0, Y0, W0, H0);
        // weathering: soft blotches
        for (let k = 0; k < 5; k++) {
          const bxk = X0 + rng.next() * W0;
          const byk = Y0 + rng.next() * H0;
          const rr = rowH * rng.range(0.2, 0.7);
          const g = x.createRadialGradient(bxk, byk, 0, bxk, byk, rr);
          const dark = rng.next() < 0.6;
          g.addColorStop(0, dark ? 'rgba(0,0,0,0.18)' : 'rgba(255,235,200,0.08)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          x.save();
          x.beginPath();
          x.rect(X0, Y0, W0, H0);
          x.clip();
          x.fillStyle = g;
          x.fillRect(bxk - rr, byk - rr, rr * 2, rr * 2);
          x.restore();
        }
        // chamfered edges: lit from above
        x.fillStyle = 'rgba(255,240,215,0.12)';
        x.fillRect(X0, Y0, W0, gap * 1.2);
        x.fillStyle = 'rgba(0,0,0,0.35)';
        x.fillRect(X0, Y0 + H0 - gap * 1.4, W0, gap * 1.4);
        x.fillStyle = 'rgba(0,0,0,0.15)';
        x.fillRect(X0 + W0 - gap, Y0, gap, H0);
        bx += bw;
      }
    }
    grain(x, 0, 0, w, h, 0.3, 'overlay', 77);
    grain(x, 0, 0, w, h, 0.15, 'multiply', 78);
    const v = x.createRadialGradient(w / 2, h / 2, R * 0.8, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    v.addColorStop(0, 'rgba(255,200,140,0.08)');
    v.addColorStop(1, 'rgba(0,0,0,0.6)');
    x.fillStyle = v;
    x.fillRect(0, 0, w, h);
    void dpr;
  }

  // the calendar dial under the clock (portrait only): fixed gilt frame and pointer
  function calendarFrame(x, cal, R, dpr) {
    const { x: X, y: Y, r } = cal;
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.7)';
    x.shadowBlur = r * 0.1 * dpr;
    x.shadowOffsetY = r * 0.03 * dpr;
    x.fillStyle = '#0d1a33';
    x.beginPath();
    x.arc(X, Y, r * 1.06, 0, TAU);
    x.fill();
    x.restore();
    bezelRing(x, X, Y, r * 1.0, r * 1.07, 'gold', -0.4);
    void R;
  }

  const MESES_UP = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  const MONTH_DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const DIAS_UP = ['DOMINGO', 'SEGUNDA-FEIRA', 'TERÇA-FEIRA', 'QUARTA-FEIRA', 'QUINTA-FEIRA', 'SEXTA-FEIRA', 'SÁBADO'];

  // the turning calendar disc: day ticks, month names, and the signs of the zodiac
  function calendarDisc(r, dpr) {
    const S2 = r * 2.02;
    const sp = surface(S2, S2, dpr);
    const x = sp.ctx;
    x.translate(S2 / 2, S2 / 2);
    const g = x.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
    g.addColorStop(0, '#1d3d74');
    g.addColorStop(1, '#0e2146');
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.fill();
    grain(x, -r, -r, r * 2, r * 2, 0.12, 'overlay', 31);
    const year = 365.25;
    const angOf = (day) => (day / year) * TAU - Math.PI / 2; // day 0 = 1 January at the top
    // month bands
    let d0 = 0;
    MESES_UP.forEach((name, i) => {
      const d1 = d0 + MONTH_DAYS[i];
      x.fillStyle = i % 2 ? 'rgba(160,40,30,0.55)' : 'rgba(10,20,45,0.45)';
      x.beginPath();
      x.arc(0, 0, r * 0.86, angOf(d0), angOf(d1));
      x.arc(0, 0, r * 0.66, angOf(d1), angOf(d0), true);
      x.closePath();
      x.fill();
      x.strokeStyle = GOLD;
      x.lineWidth = r * 0.008;
      x.beginPath();
      x.moveTo(Math.cos(angOf(d0)) * r * 0.66, Math.sin(angOf(d0)) * r * 0.66);
      x.lineTo(Math.cos(angOf(d0)) * r * 0.98, Math.sin(angOf(d0)) * r * 0.98);
      x.stroke();
      // the month's name, along the band
      x.fillStyle = GOLD;
      x.font = `600 ${r * 0.06}px ${SERIF}`;
      x.textBaseline = 'middle';
      const mid = angOf((d0 + d1) / 2);
      x.save();
      arcText(x, name, r * 0.76, mid, r * 0.006, true);
      x.restore();
      // days: a tick each, longer every fifth, numbers on the 1st, 10th and 20th
      for (let k = 0; k < Math.floor(MONTH_DAYS[i]); k++) {
        const a = angOf(d0 + k + 0.5);
        const big = (k + 1) % 5 === 0 || k === 0;
        x.lineWidth = r * (big ? 0.006 : 0.003);
        x.beginPath();
        x.moveTo(Math.cos(a) * r * 0.87, Math.sin(a) * r * 0.87);
        x.lineTo(Math.cos(a) * r * (big ? 0.93 : 0.9), Math.sin(a) * r * (big ? 0.93 : 0.9));
        x.stroke();
        if (k === 0 || k === 9 || k === 19) {
          x.font = `600 ${r * 0.032}px ${SERIF}`;
          x.save();
          x.rotate(a + Math.PI / 2);
          x.fillText(String(k + 1), 0, -r * 0.955);
          x.restore();
        }
      }
      d0 = d1;
    });
    x.strokeStyle = GOLD;
    for (const rr of [0.98, 0.86, 0.66]) {
      x.lineWidth = r * 0.008;
      x.beginPath();
      x.arc(0, 0, r * rr, 0, TAU);
      x.stroke();
    }
    // zodiac on the inner ring (the sun enters Aries around 20 March)
    const aries = 78.8;
    x.font = `italic 600 ${r * 0.045}px ${SERIF}`;
    SIGNS.forEach((name, i) => {
      const a0 = angOf(aries + i * 30.44);
      x.lineWidth = r * 0.004;
      x.beginPath();
      x.moveTo(Math.cos(a0) * r * 0.5, Math.sin(a0) * r * 0.5);
      x.lineTo(Math.cos(a0) * r * 0.66, Math.sin(a0) * r * 0.66);
      x.stroke();
      const mid = angOf(aries + i * 30.44 + 15.2);
      arcText(x, name.charAt(0) + name.slice(1).toLowerCase(), r * 0.575, mid, r * 0.004, true);
    });
    x.beginPath();
    x.arc(0, 0, r * 0.5, 0, TAU);
    x.stroke();
    sp.S2 = S2;
    return sp;
  }

  function scroll(x, X, Y, sx, sy, R) {
    x.save();
    x.translate(X, Y);
    x.scale(sx, sy);
    x.strokeStyle = GOLD;
    x.fillStyle = GOLD;
    x.lineWidth = R * 0.008;
    x.lineCap = 'round';
    const spiral = (ox, oy, r0, turns, dir) => {
      x.beginPath();
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        const a = dir * t * turns * TAU;
        const r = r0 * (1 - t * 0.85);
        const px = ox + Math.cos(a) * r;
        const py = oy + Math.sin(a) * r;
        if (i) x.lineTo(px, py);
        else x.moveTo(px, py);
      }
      x.stroke();
    };
    x.beginPath();
    x.moveTo(-R * 0.02, -R * 0.02);
    x.bezierCurveTo(-R * 0.12, -R * 0.02, -R * 0.2, -R * 0.08, -R * 0.26, -R * 0.03);
    x.moveTo(-R * 0.02, -R * 0.02);
    x.bezierCurveTo(-R * 0.02, -R * 0.12, -R * 0.08, -R * 0.2, -R * 0.03, -R * 0.26);
    x.stroke();
    spiral(-R * 0.28, -R * 0.07, R * 0.045, 1.2, 1);
    spiral(-R * 0.07, -R * 0.28, R * 0.045, 1.2, -1);
    x.beginPath();
    x.arc(-R * 0.03, -R * 0.03, R * 0.018, 0, TAU);
    x.fill();
    for (const k of [0.45, 0.62]) {
      x.beginPath();
      x.arc(-R * k * 0.33, -R * k * 0.33, R * 0.008, 0, TAU);
      x.fill();
    }
    x.restore();
  }

  function ringSprite(R, dpr) {
    const S2 = R * 2.02;
    const sp = surface(S2, S2, dpr);
    const x = sp.ctx;
    x.translate(S2 / 2, S2 / 2);
    const r0 = R * 0.805;
    const r1 = R * 0.995;
    x.fillStyle = '#0d1a33';
    x.beginPath();
    x.arc(0, 0, r1, 0, TAU);
    x.arc(0, 0, r0, 0, TAU, true);
    x.fill('evenodd');
    grain(x, -r1, -r1, r1 * 2, r1 * 2, 0.1, 'overlay', 4);
    x.strokeStyle = GOLD;
    for (const [rr, lw] of [
      [r0 + R * 0.005, 0.008],
      [r1 - R * 0.006, 0.008],
      [R * 0.86, 0.003],
      [R * 0.95, 0.003],
    ]) {
      x.lineWidth = R * lw;
      x.beginPath();
      x.arc(0, 0, rr, 0, TAU);
      x.stroke();
    }
    // 5-minute ticks between r0 and 0.86R, quarter-hour dots in the outer band
    for (let i = 0; i < 24 * 12; i++) {
      const a = (i / (24 * 12)) * TAU - Math.PI / 2;
      const big = i % 12 === 0;
      const mid = i % 3 === 0;
      x.lineWidth = R * (big ? 0.006 : mid ? 0.004 : 0.0022);
      const ra = R * 0.815;
      const rb = big ? R * 0.86 : mid ? R * 0.85 : R * 0.838;
      x.beginPath();
      x.moveTo(Math.cos(a) * ra, Math.sin(a) * ra);
      x.lineTo(Math.cos(a) * rb, Math.sin(a) * rb);
      x.stroke();
    }
    x.fillStyle = GOLD;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `700 ${R * 0.062}px ${SERIF}`;
    const ROM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU - Math.PI / 2;
      x.save();
      x.rotate(a + Math.PI / 2);
      x.translate(0, -R * 0.905);
      x.fillText(ROM[i % 12], 0, 0);
      x.restore();
    }
    // small gilt stars at the half hours
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * TAU - Math.PI / 2;
      star(x, Math.cos(a) * R * 0.972, Math.sin(a) * R * 0.972, R * 0.011);
    }
    return sp;
  }

  function star(x, px, py, s) {
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const r = i % 2 ? s * 0.42 : s;
      if (i) x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r);
      else x.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
  }

  // the rete, in coordinates where a point of right ascension α sits at angle −α
  function reteSprite(s) {
    const { R, Rp, Req, rOf, dpr } = s;
    const S2 = Rp * 2.04;
    const sp = surface(S2, S2, dpr);
    const x = sp.ctx;
    x.translate(S2 / 2, S2 / 2);
    const at = (ra, dec) => {
      const r = rOf(dec);
      return [-r * Math.sin(ra), -r * Math.cos(ra)];
    };
    const ecl = (lam) => {
      const { ra, dec } = eclipticToEquatorial(lam);
      return at(ra, decOf(dec));
    };
    const pA = ecl(90 * DEG);
    const pB = ecl(270 * DEG);
    const ec = { x: (pA[0] + pB[0]) / 2, y: (pA[1] + pB[1]) / 2, r: Math.hypot(pA[0] - pB[0], pA[1] - pB[1]) / 2 };
    s.ecl = ecl;
    const bw = R * 0.075; // band width, inward from the ecliptic
    const shadow = (fn) => {
      x.save();
      x.shadowColor = 'rgba(0,0,0,0.55)';
      x.shadowBlur = R * 0.012 * dpr;
      x.shadowOffsetX = R * 0.006 * dpr;
      x.shadowOffsetY = R * 0.01 * dpr;
      fn();
      x.restore();
    };
    const gold = x.createLinearGradient(-Rp, -Rp, Rp, Rp);
    gold.addColorStop(0, '#fbe6a6');
    gold.addColorStop(0.45, '#d4a64a');
    gold.addColorStop(0.55, '#f2d184');
    gold.addColorStop(1, '#9a6c22');
    // frame: equator ring and colure bars
    shadow(() => {
      x.strokeStyle = gold;
      x.lineWidth = R * 0.01;
      x.beginPath();
      x.arc(0, 0, Req, 0, TAU);
      x.stroke();
      x.lineWidth = R * 0.012;
      x.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        x.moveTo(Math.sin(a) * R * 0.04, -Math.cos(a) * R * 0.04);
        x.lineTo(Math.sin(a) * Rp * 0.995, -Math.cos(a) * Rp * 0.995);
      }
      x.stroke();
    });
    // stars
    const shown = STARS.map(([name, ra, dec]) => [name, ra * DEG, decOf(dec * DEG)]).filter(([, , d]) => rOf(d) < Rp * 0.97);
    x.font = `italic 600 ${R * 0.024}px ${SERIF}`;
    x.textBaseline = 'middle';
    for (const [name, ra, dec] of shown) {
      const [px, py] = at(ra, dec);
      const r = Math.hypot(px, py);
      const ux = px / r;
      const uy = py / r;
      // attach to whichever ring is nearer: the equator or the rim
      const toRing = Math.abs(r - Req) < Math.abs(Rp - r) ? Req : Rp * 0.99;
      const dir = toRing > r ? 1 : -1;
      const baseR = r + dir * R * 0.05;
      shadow(() => {
        x.strokeStyle = gold;
        x.lineWidth = R * 0.006;
        x.beginPath();
        x.moveTo(ux * baseR, uy * baseR);
        x.quadraticCurveTo(ux * (baseR + toRing) * 0.5 - uy * R * 0.02, uy * (baseR + toRing) * 0.5 + ux * R * 0.02, ux * toRing, uy * toRing);
        x.stroke();
        // flame-shaped pointer
        x.fillStyle = gold;
        x.beginPath();
        x.moveTo(px, py);
        const bx = ux * baseR;
        const by = uy * baseR;
        x.quadraticCurveTo(bx - uy * R * 0.022 - ux * dir * R * 0.01, by + ux * R * 0.022 - uy * dir * R * 0.01, bx, by);
        x.quadraticCurveTo(bx + uy * R * 0.022 - ux * dir * R * 0.01, by - ux * R * 0.022 - uy * dir * R * 0.01, px, py);
        x.fill();
      });
      x.fillStyle = '#fff6da';
      x.beginPath();
      x.arc(px, py, R * 0.006, 0, TAU);
      x.fill();
      x.save();
      x.translate(px, py);
      x.fillStyle = 'rgba(255,240,200,0.85)';
      x.textAlign = 'left';
      x.fillText(name, R * 0.014, -R * 0.016);
      x.restore();
    }
    // the ecliptic ring
    shadow(() => {
      x.fillStyle = '#122650';
      x.beginPath();
      x.arc(ec.x, ec.y, ec.r, 0, TAU);
      x.arc(ec.x, ec.y, ec.r - bw, 0, TAU, true);
      x.fill('evenodd');
    });
    x.strokeStyle = gold;
    x.lineWidth = R * 0.008;
    for (const rr of [ec.r - R * 0.003, ec.r - bw + R * 0.003]) {
      x.beginPath();
      x.arc(ec.x, ec.y, rr, 0, TAU);
      x.stroke();
    }
    const psi = (lam) => {
      const [px, py] = ecl(lam);
      return Math.atan2(py - ec.y, px - ec.x);
    };
    x.lineWidth = R * 0.0035;
    for (let d = 0; d < 360; d += 5) {
      const a = psi(d * DEG);
      const len = d % 30 === 0 ? bw : d % 10 === 0 ? bw * 0.28 : bw * 0.16;
      x.lineWidth = R * (d % 30 === 0 ? 0.005 : 0.0025);
      x.beginPath();
      x.moveTo(ec.x + Math.cos(a) * ec.r, ec.y + Math.sin(a) * ec.r);
      x.lineTo(ec.x + Math.cos(a) * (ec.r - len), ec.y + Math.sin(a) * (ec.r - len));
      x.stroke();
    }
    x.fillStyle = GOLD;
    x.font = `600 ${R * 0.028}px ${SERIF}`;
    x.textBaseline = 'middle';
    SIGNS.forEach((name, i) => {
      const a0 = psi(i * 30 * DEG);
      let a1 = psi((i + 1) * 30 * DEG);
      // walk the same way round as the longitudes go
      const span = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      a1 = a0 + span;
      const mid = a0 + span / 2;
      const rr = ec.r - bw * 0.58;
      const chars = [...name];
      const wsum = chars.reduce((acc, ch) => acc + x.measureText(ch).width + R * 0.004, 0);
      const maxSpan = Math.abs(span) * rr * 0.85;
      const k = Math.min(1, maxSpan / wsum);
      x.save();
      x.translate(ec.x, ec.y);
      if (k < 1) x.font = `600 ${R * 0.028 * k}px ${SERIF}`;
      // letters upright as seen from outside the ring, reading clockwise
      const dir = Math.sign(span) || 1;
      let a = mid - (dir * (wsum * Math.min(1, k))) / 2 / rr;
      for (const ch of chars) {
        const cw = (x.measureText(ch).width + R * 0.004 * k) / rr;
        const am = a + (dir * cw) / 2;
        x.save();
        x.translate(Math.cos(am) * rr, Math.sin(am) * rr);
        x.rotate(am + (dir > 0 ? Math.PI / 2 : -Math.PI / 2));
        x.textAlign = 'center';
        x.fillText(ch, 0, 0);
        x.restore();
        a += dir * cw;
      }
      x.restore();
      x.font = `600 ${R * 0.028}px ${SERIF}`;
    });
    // the first point of Aries, marked with a small star on the ring
    {
      const [px, py] = ecl(0);
      x.fillStyle = '#fff1c0';
      star(x, px, py, R * 0.018);
    }
    // central hub
    const hub = x.createRadialGradient(-R * 0.01, -R * 0.01, 0, 0, 0, R * 0.05);
    hub.addColorStop(0, '#fff3c8');
    hub.addColorStop(0.6, '#c9973a');
    hub.addColorStop(1, '#5a3c0c');
    x.fillStyle = hub;
    x.beginPath();
    x.arc(0, 0, R * 0.045, 0, TAU);
    x.fill();
    sp.S2 = S2;
    return sp;
  }

  function sunGlyph(x, px, py, r) {
    x.save();
    x.translate(px, py);
    x.shadowColor = 'rgba(0,0,0,0.5)';
    x.shadowBlur = r * 0.4;
    x.shadowOffsetY = r * 0.12;
    const g = x.createRadialGradient(-r * 0.2, -r * 0.25, 0, 0, 0, r * 1.6);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.5, '#efc35c');
    g.addColorStop(1, '#8a5c14');
    x.fillStyle = g;
    x.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      const rr = i % 2 ? r * 1.05 : i % 4 === 0 ? r * 1.75 : r * 1.45;
      if (i) x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    x.closePath();
    x.fill();
    x.shadowColor = 'transparent';
    const f = x.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
    f.addColorStop(0, '#fffbe6');
    f.addColorStop(0.6, '#f4cf6c');
    f.addColorStop(1, '#b07a1c');
    x.fillStyle = f;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.fill();
    x.strokeStyle = 'rgba(120,80,20,0.6)';
    x.lineWidth = r * 0.06;
    x.stroke();
    x.restore();
  }

  function moonGlyph(x, px, py, r, phase) {
    x.save();
    x.translate(px, py);
    x.shadowColor = 'rgba(0,0,0,0.6)';
    x.shadowBlur = r * 0.5;
    x.shadowOffsetY = r * 0.15;
    x.fillStyle = '#16161c';
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.fill();
    x.shadowColor = 'transparent';
    // lit part: the right side while waxing (left in the southern hemisphere)
    const waxing = phase < 0.5;
    const k = Math.cos(phase * TAU); // 1 new … −1 full
    const flip = (waxing ? 1 : -1) * (south ? -1 : 1);
    x.scale(flip, 1);
    const lit = x.createRadialGradient(r * 0.3, -r * 0.3, 0, 0, 0, r);
    lit.addColorStop(0, '#ffffff');
    lit.addColorStop(0.6, '#d9dce4');
    lit.addColorStop(1, '#8e94a3');
    x.fillStyle = lit;
    x.beginPath();
    x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    x.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    x.fill();
    x.restore();
    x.strokeStyle = 'rgba(226,189,98,0.8)';
    x.lineWidth = r * 0.1;
    x.beginPath();
    x.arc(px, py, r, 0, TAU);
    x.stroke();
  }

  function frame(t) {
    if (!S) return;
    const key = Math.floor(t.ms / 250);
    if (key === lastKey) return;
    lastKey = key;
    const x = ctx;
    const { R, cx, cy, rOf } = S;
    const lst = siderealAngle(t.ms, PLACE.lon);
    const sunLon = sunLongitude(t.ms);
    const sun = eclipticToEquatorial(sunLon);
    const moon = eclipticToEquatorial(moonLongitude(t.ms));
    const Hs = lst - sun.ra;
    const Hm = lst - moon.ra;
    // the 24-hour ring is set so the sun hand reads civil time
    const civil = ((t.hour - 12) / 24) * TAU;
    const delta = Math.atan2(Math.sin(Hs - civil), Math.cos(Hs - civil));

    x.drawImage(S.back.canvas, 0, 0, S.w, S.h);
    const rg = S.ring;
    x.save();
    x.translate(cx, cy);
    x.rotate(delta);
    x.drawImage(rg.canvas, -rg.w / 2, -rg.h / 2, rg.w, rg.h);
    x.restore();
    const rt = S.rete;
    x.save();
    x.translate(cx, cy);
    x.rotate(lst);
    x.drawImage(rt.canvas, -rt.S2 / 2, -rt.S2 / 2, rt.S2, rt.S2);
    x.restore();

    if (S.cal) {
      const { cal, calDisc } = S;
      const start = new Date(t.year, 0, 1).getTime();
      const day = (t.ms - start) / 86400000;
      x.save();
      x.translate(cal.x, cal.y);
      x.rotate((-day / 365.25) * TAU);
      x.drawImage(calDisc.canvas, -calDisc.S2 / 2, -calDisc.S2 / 2, calDisc.S2, calDisc.S2);
      x.restore();
      // the fixed pointer and the medallion with today's date
      const r = cal.r;
      x.fillStyle = '#f2d184';
      x.beginPath();
      x.moveTo(cal.x, cal.y - r * 0.86);
      x.lineTo(cal.x - r * 0.04, cal.y - r * 1.06);
      x.lineTo(cal.x + r * 0.04, cal.y - r * 1.06);
      x.closePath();
      x.fill();
      const mg = x.createRadialGradient(cal.x - r * 0.1, cal.y - r * 0.12, 0, cal.x, cal.y, r * 0.48);
      mg.addColorStop(0, '#f6e7b8');
      mg.addColorStop(0.7, '#d6b46a');
      mg.addColorStop(1, '#8a6420');
      x.save();
      x.shadowColor = 'rgba(0,0,0,0.5)';
      x.shadowBlur = r * 0.05;
      x.fillStyle = mg;
      x.beginPath();
      x.arc(cal.x, cal.y, r * 0.44, 0, TAU);
      x.fill();
      x.restore();
      x.fillStyle = '#2a1c08';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `600 ${r * 0.24}px ${SERIF}`;
      x.fillText(String(t.day), cal.x, cal.y - r * 0.02);
      x.font = `600 ${r * 0.055}px ${SERIF}`;
      x.fillText(DIAS_UP[t.wday], cal.x, cal.y - r * 0.22);
      x.fillText(`${MESES_UP[t.month]} · ${t.year}`, cal.x, cal.y + r * 0.2);
    }

    // moon hand (silver) and sun hand (gold)
    const hand = (H, len, wd, colA, colB, tip) => {
      for (const pass of [0, 1]) {
        x.save();
        x.translate(cx + (pass ? 0 : R * 0.008), cy + (pass ? 0 : R * 0.014));
        x.rotate(H);
        if (pass) {
          const g = x.createLinearGradient(-wd, 0, wd, 0);
          g.addColorStop(0, colB);
          g.addColorStop(0.45, colA);
          g.addColorStop(1, colB);
          x.fillStyle = g;
        } else x.fillStyle = 'rgba(0,0,0,0.35)';
        x.beginPath();
        x.moveTo(-wd * 0.6, R * 0.12);
        x.lineTo(-wd * 0.5, -len + tip);
        x.lineTo(-wd * 1.6, -len + tip * 0.9);
        x.lineTo(0, -len);
        x.lineTo(wd * 1.6, -len + tip * 0.9);
        x.lineTo(wd * 0.5, -len + tip);
        x.lineTo(wd * 0.6, R * 0.12);
        x.closePath();
        x.fill();
        x.beginPath();
        x.arc(0, R * 0.12, wd * 1.8, 0, TAU);
        x.fill();
        x.restore();
      }
    };
    hand(Hm, R * 0.8, R * 0.008, '#f4f6fa', '#7d8494', R * 0.05);
    const [mx, my] = S.pt(Hm, decOf(moon.dec));
    moonGlyph(x, cx + mx, cy + my, R * 0.04, moonPhase(t.ms));
    hand(Hs, R * 0.9, R * 0.011, '#fbe6a6', '#8a5c14', R * 0.07);
    const sr = rOf(decOf(sun.dec));
    sunGlyph(x, cx + Math.sin(Hs) * sr, cy - Math.cos(Hs) * sr, R * 0.042);
    const hub = x.createRadialGradient(cx - R * 0.008, cy - R * 0.008, 0, cx, cy, R * 0.028);
    hub.addColorStop(0, '#fff3c8');
    hub.addColorStop(1, '#7a5418');
    x.fillStyle = hub;
    x.beginPath();
    x.arc(cx, cy, R * 0.024, 0, TAU);
    x.fill();
    void GOLD_DARK;
  }

  return {
    resize(w, h, dpr) {
      L.resize(w, h, dpr);
      S = build(w, h, dpr);
      lastKey = -1;
    },
    frame,
    destroy() {
      S = null;
    },
  };
}

export default { create };
