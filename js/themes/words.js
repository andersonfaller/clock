// Word clock — the time spelled out in English on a grid of letters, to five minutes;
// the four dots in the corners count the minutes in between.
import { pad2 } from '../time.js';

const GRID = [
  'ITEISVHALFMX',
  'AZQUARTERDCY',
  'TWENTYFIVEXW',
  'TENOPASTBTOK',
  'ONETWOTHREEL',
  'FOURFIVESIXQ',
  'SEVENEIGHTUY',
  'NINEKTWELVEX',
  'TENELEVENRXU',
  'MIDNIGHTNOON',
  'TIMEXO’CLOCK',
];

// [row, start, length]
const W = {
  IT: [0, 0, 2],
  IS: [0, 3, 2],
  HALF: [0, 6, 4],
  A: [1, 0, 1],
  QUARTER: [1, 2, 7],
  TWENTY: [2, 0, 6],
  FIVE: [2, 6, 4],
  TEN: [3, 0, 3],
  PAST: [3, 4, 4],
  TO: [3, 9, 2],
  ONE: [4, 0, 3],
  TWO: [4, 3, 3],
  THREE: [4, 6, 5],
  FOUR: [5, 0, 4],
  FIVE_H: [5, 4, 4],
  SIX: [5, 8, 3],
  SEVEN: [6, 0, 5],
  EIGHT: [6, 5, 5],
  NINE: [7, 0, 4],
  TWELVE: [7, 5, 6],
  TEN_H: [8, 0, 3],
  ELEVEN: [8, 3, 6],
  MIDNIGHT: [9, 0, 8],
  NOON: [9, 8, 4],
  OCLOCK: [10, 5, 7],
};

const HOURS = ['TWELVE', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE_H', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN_H', 'ELEVEN'];
const MINUTES = {
  5: ['FIVE', 'PAST'],
  10: ['TEN', 'PAST'],
  15: ['A', 'QUARTER', 'PAST'],
  20: ['TWENTY', 'PAST'],
  25: ['TWENTY', 'FIVE', 'PAST'],
  30: ['HALF', 'PAST'],
  35: ['TWENTY', 'FIVE', 'TO'],
  40: ['TWENTY', 'TO'],
  45: ['A', 'QUARTER', 'TO'],
  50: ['TEN', 'TO'],
  55: ['FIVE', 'TO'],
};

export function phrase(h, m) {
  const m5 = Math.floor(m / 5) * 5;
  const words = ['IT', 'IS'];
  if (m5 === 0) {
    if (h === 0) words.push('MIDNIGHT');
    else if (h === 12) words.push('NOON');
    else words.push(HOURS[h % 12], 'OCLOCK');
    return words;
  }
  const ref = m5 > 30 ? (h + 1) % 24 : h;
  words.push(...MINUTES[m5], HOURS[ref % 12]);
  return words;
}

const STYLE = `
.words {
  position: absolute; inset: 0;
  display: grid; place-items: center;
  background:
    radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.05), transparent 60%),
    linear-gradient(180deg, #1b1c1e, #0d0e0f);
  color: #2b2c2e;
}
.words::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(90deg, rgba(255,255,255,0.012) 0 1px, transparent 1px 3px);
}
.words .board { position: relative; display: grid; }
.words .l {
  display: grid; place-items: center;
  font-family: 'Futura', 'Century Gothic', 'Avenir Next', 'Helvetica Neue', Arial, sans-serif;
  font-weight: 500;
  color: rgba(255,255,255,0.11);
  text-shadow: 0 1px 0 rgba(0,0,0,0.6);
  transition: color 1.1s ease, text-shadow 1.1s ease;
}
.words .l.on {
  color: #fbf6ea;
  text-shadow: 0 0 0.25em rgba(255,240,210,0.65), 0 0 0.9em rgba(255,226,180,0.3);
}
.words .dot {
  position: absolute; width: 0.28em; height: 0.28em; border-radius: 50%;
  background: rgba(255,255,255,0.11);
  transition: background 1.1s ease, box-shadow 1.1s ease;
}
.words .dot.on { background: #fbf6ea; box-shadow: 0 0 0.6em rgba(255,240,210,0.7); }
@media (prefers-reduced-motion: reduce) { .words .l, .words .dot { transition: none; } }
`;

function create(root) {
  if (!document.getElementById('words-style')) {
    const st = document.createElement('style');
    st.id = 'words-style';
    st.textContent = STYLE;
    document.head.appendChild(st);
  }
  const wrap = document.createElement('div');
  wrap.className = 'words';
  wrap.setAttribute('aria-hidden', 'true');
  const board = document.createElement('div');
  board.className = 'board';
  const cells = [];
  GRID.forEach((row) => {
    const r = [];
    for (const ch of row) {
      const s = document.createElement('span');
      s.className = 'l';
      s.textContent = ch;
      board.appendChild(s);
      r.push(s);
    }
    cells.push(r);
  });
  const dots = [0, 1, 2, 3].map((i) => {
    const d = document.createElement('span');
    d.className = 'dot';
    d.dataset.i = i;
    board.appendChild(d);
    return d;
  });
  wrap.appendChild(board);
  root.appendChild(wrap);

  let lastKey = '';

  function resize(w, h) {
    const cols = GRID[0].length;
    const rows = GRID.length;
    const cell = Math.floor(Math.min((w * 0.86) / cols, (h * 0.8) / rows));
    board.style.gridTemplateColumns = `repeat(${cols}, ${cell}px)`;
    board.style.gridTemplateRows = `repeat(${rows}, ${cell}px)`;
    board.style.fontSize = `${cell * 0.56}px`;
    const off = cell * 0.55;
    const pos = [
      [-off, -off],
      [cols * cell + off, -off],
      [cols * cell + off, rows * cell + off],
      [-off, rows * cell + off],
    ];
    dots.forEach((d, i) => {
      d.style.left = `${pos[i][0]}px`;
      d.style.top = `${pos[i][1]}px`;
      d.style.transform = 'translate(-50%, -50%)';
    });
  }

  function frame(t) {
    const key = `${t.h}:${t.m}`;
    if (key === lastKey) return;
    lastKey = key;
    const lit = new Set();
    for (const w of phrase(t.h, t.m)) {
      const [r, c, n] = W[w];
      for (let k = 0; k < n; k++) lit.add(`${r},${c + k}`);
    }
    cells.forEach((row, r) => row.forEach((s, c) => s.classList.toggle('on', lit.has(`${r},${c}`))));
    const extra = t.m % 5;
    dots.forEach((d, i) => d.classList.toggle('on', i < extra));
    wrap.title = `${pad2(t.h)}:${pad2(t.m)}`;
  }

  return {
    resize,
    frame,
    destroy() {
      wrap.remove();
    },
  };
}

export default { create };
