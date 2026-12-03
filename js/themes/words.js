// Palavras — the time spelled out in Portuguese on a grid of letters, to five minutes;
// the four dots in the corners count the minutes in between.
import { pad2 } from '../time.js';

const GRID = [
  'ÉKSÃOUMADUASP',
  'TRÊSLQUATROVB',
  'CINCOSEISSETE',
  'OITONOVEXDEZB',
  'ONZERMEIO-DIA',
  'MEIA-NOITERSY',
  'HORASLEJVINTE',
  'TRINTAKMEIARZ',
  'QUARENTABDEZS',
  'CINQUENTAOEUL',
  'QUINZEMCINCOT',
];

// [row, start, length]
const W = {
  É: [0, 0, 1],
  SÃO: [0, 2, 3],
  UMA: [0, 5, 3],
  DUAS: [0, 8, 4],
  TRÊS: [1, 0, 4],
  QUATRO: [1, 5, 6],
  CINCO_H: [2, 0, 5],
  SEIS: [2, 5, 4],
  SETE: [2, 9, 4],
  OITO: [3, 0, 4],
  NOVE: [3, 4, 4],
  DEZ_H: [3, 9, 3],
  ONZE: [4, 0, 4],
  MEIODIA: [4, 5, 8],
  MEIANOITE: [5, 0, 10],
  HORA: [6, 0, 4],
  HORAS: [6, 0, 5],
  E: [6, 6, 1],
  VINTE: [6, 8, 5],
  TRINTA: [7, 0, 6],
  MEIA: [7, 7, 4],
  QUARENTA: [8, 0, 8],
  DEZ: [8, 9, 3],
  CINQUENTA: [9, 0, 9],
  E2: [9, 10, 1],
  QUINZE: [10, 0, 6],
  CINCO: [10, 7, 5],
};

const HOURS = ['UMA', 'DUAS', 'TRÊS', 'QUATRO', 'CINCO_H', 'SEIS', 'SETE', 'OITO', 'NOVE', 'DEZ_H', 'ONZE'];
const MINUTES = {
  0: [],
  5: ['CINCO'],
  10: ['DEZ'],
  15: ['QUINZE'],
  20: ['VINTE'],
  25: ['VINTE', 'E2', 'CINCO'],
  30: ['MEIA'],
  35: ['TRINTA', 'E2', 'CINCO'],
  40: ['QUARENTA'],
  45: ['QUARENTA', 'E2', 'CINCO'],
  50: ['CINQUENTA'],
  55: ['CINQUENTA', 'E2', 'CINCO'],
};

export function phrase(h, m) {
  const m5 = Math.floor(m / 5) * 5;
  const words = [];
  const h12 = h % 12;
  const special = h === 0 ? 'MEIANOITE' : h === 12 ? 'MEIODIA' : null;
  const singular = special || h12 === 1;
  words.push(singular ? 'É' : 'SÃO');
  words.push(special || HOURS[h12 - 1]);
  if (m5 === 0) {
    if (!special) words.push(h12 === 1 ? 'HORA' : 'HORAS');
  } else {
    words.push('E', ...MINUTES[m5]);
  }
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
