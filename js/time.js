// The system clock, plus a little astronomy for the styles that show the sky.
//
// Debug / demo parameters (never needed in normal use):
//   ?t=10:09:30            start the clock at that time of today
//   ?t=2026-06-21T18:30    start at that local date and time
//   ?speed=60              run sixty times faster (lets the gears visibly turn)

const params = new URLSearchParams(location.search);
const speed = Math.max(0.01, Number(params.get('speed')) || 1);
let origin = null;
const tParam = params.get('t');
if (tParam) {
  const hm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(tParam);
  if (hm) {
    const d = new Date();
    d.setHours(+hm[1], +hm[2], +(hm[3] || 0), 0);
    origin = d.getTime();
  } else {
    const p = Date.parse(tParam);
    if (!Number.isNaN(p)) origin = p;
  }
}
const perf0 = performance.now();
const date0 = origin ?? Date.now();
const virtual = origin !== null || speed !== 1;

export function nowMs() {
  return virtual ? date0 + (performance.now() - perf0) * speed : Date.now();
}

export const isVirtual = virtual;

export function timeAt(ms) {
  const d = new Date(ms);
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  const milli = d.getMilliseconds() + (ms - Math.floor(ms));
  const sec = s + milli / 1000;
  const min = m + sec / 60;
  const hour = h + min / 60;
  return {
    ms,
    date: d,
    h,
    m,
    s,
    milli,
    sec, // fractional seconds   [0, 60)
    min, // fractional minutes   [0, 60)
    hour, // fractional hours    [0, 24)
    wday: d.getDay(),
    day: d.getDate(),
    month: d.getMonth(),
    year: d.getFullYear(),
    // monotonic-ish seconds counter, handy for oscillators that must stay in phase
    // with the displayed seconds (pendulums, balance wheels)
    abs: ms / 1000,
  };
}

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAYS3 = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const DAYS2 = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const MONTHS3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export const pad2 = (n) => String(n).padStart(2, '0');

export function hour12(h) {
  const r = h % 12;
  return r === 0 ? 12 : r;
}

export function displayHour(h, h24) {
  return h24 ? h : hour12(h);
}

export function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

/* -------------------------------------------------------------- astronomy */

const DEG = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);

// Fraction of the synodic month: 0 = new moon, 0.5 = full moon.
export function moonPhase(ms) {
  const synodic = 29.530588853;
  const ref = Date.UTC(2000, 0, 6, 18, 14);
  const days = (ms - ref) / 86400000;
  return (((days % synodic) + synodic) % synodic) / synodic;
}

// Apparent ecliptic longitude of the sun, in radians (good to ~0.01°).
export function sunLongitude(ms) {
  const d = (ms - J2000) / 86400000;
  const g = (357.529 + 0.98560028 * d) * DEG;
  const q = 280.459 + 0.98564736 * d;
  const L = q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  return ((((L % 360) + 360) % 360) * DEG);
}

// Rough ecliptic longitude of the moon (radians) — enough to place it on a dial.
export function moonLongitude(ms) {
  const d = (ms - J2000) / 86400000;
  const L = 218.316 + 13.176396 * d;
  const M = (134.963 + 13.064993 * d) * DEG;
  const lon = L + 6.289 * Math.sin(M);
  return ((((lon % 360) + 360) % 360) * DEG);
}

export const OBLIQUITY = 23.4393 * DEG;

// Local sidereal time as an angle (radians) for a longitude in degrees east.
export function siderealAngle(ms, lonDeg) {
  const d = (ms - J2000) / 86400000;
  const gmst = 280.46061837 + 360.98564736629 * d;
  return (((((gmst + lonDeg) % 360) + 360) % 360) * DEG);
}

export function eclipticToEquatorial(lon, lat = 0) {
  const e = OBLIQUITY;
  const sl = Math.sin(lon);
  const ra = Math.atan2(sl * Math.cos(e) - Math.tan(lat) * Math.sin(e), Math.cos(lon));
  const dec = Math.asin(Math.sin(lat) * Math.cos(e) + Math.cos(lat) * Math.sin(e) * sl);
  return { ra: (ra + Math.PI * 2) % (Math.PI * 2), dec };
}

// Altitude of the sun above the horizon (radians).
export function sunAltitude(ms, latDeg, lonDeg) {
  const { ra, dec } = eclipticToEquatorial(sunLongitude(ms));
  const H = siderealAngle(ms, lonDeg) - ra;
  const lat = latDeg * DEG;
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
}

// Where is the viewer? We never ask for permission: the time zone is a fair guess.
const ZONES = {
  'America/Sao_Paulo': [-23.5, -46.6],
  'America/Bahia': [-13, -38.5],
  'America/Fortaleza': [-3.7, -38.5],
  'America/Recife': [-8.05, -34.9],
  'America/Belem': [-1.45, -48.5],
  'America/Maceio': [-9.67, -35.7],
  'America/Araguaina': [-7.2, -48.2],
  'America/Cuiaba': [-15.6, -56.1],
  'America/Campo_Grande': [-20.45, -54.6],
  'America/Manaus': [-3.1, -60],
  'America/Porto_Velho': [-8.76, -63.9],
  'America/Boa_Vista': [2.8, -60.7],
  'America/Rio_Branco': [-9.97, -67.8],
  'America/Noronha': [-3.85, -32.4],
  'America/Argentina/Buenos_Aires': [-34.6, -58.4],
  'America/Montevideo': [-34.9, -56.2],
  'America/Santiago': [-33.4, -70.7],
  'America/Lima': [-12, -77],
  'America/Bogota': [4.7, -74.1],
  'America/Mexico_City': [19.4, -99.1],
  'America/New_York': [40.7, -74],
  'America/Chicago': [41.9, -87.6],
  'America/Denver': [39.7, -105],
  'America/Los_Angeles': [34, -118.2],
  'America/Toronto': [43.7, -79.4],
  'Europe/Lisbon': [38.7, -9.1],
  'Europe/London': [51.5, -0.1],
  'Europe/Madrid': [40.4, -3.7],
  'Europe/Paris': [48.9, 2.35],
  'Europe/Berlin': [52.5, 13.4],
  'Europe/Rome': [41.9, 12.5],
  'Europe/Zurich': [47.4, 8.5],
  'Africa/Luanda': [-8.8, 13.2],
  'Africa/Maputo': [-25.97, 32.6],
  'Asia/Tokyo': [35.7, 139.7],
  'Asia/Shanghai': [31.2, 121.5],
  'Asia/Kolkata': [19, 72.8],
  'Australia/Sydney': [-33.9, 151.2],
};

export const PLACE = (() => {
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    /* ignore */
  }
  const lonGuess = (-new Date().getTimezoneOffset() / 60) * 15;
  if (ZONES[tz]) return { lat: ZONES[tz][0], lon: ZONES[tz][1], tz };
  let lat = 40;
  if (tz.startsWith('America/') && lonGuess > -60) lat = -15;
  else if (tz.startsWith('Australia/') || tz.startsWith('Antarctica/')) lat = -30;
  else if (tz.startsWith('Africa/')) lat = 0;
  return { lat, lon: lonGuess, tz };
})();
