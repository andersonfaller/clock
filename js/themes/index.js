// The catalogue. Each style is a module loaded on demand whose default export is
// { create(root, env) → { resize(w, h, dpr), frame(t), destroy(), shows?() } }.
//
// `shows` lists the functions a style displays by itself (sw = stopwatch,
// tm = timer, al = alarm), so the shell does not repeat them in a corner. A style
// whose display changes (a watch with modes) can answer at run time with shows().

export const GROUPS = [
  { id: 'analog', name: 'Analog' },
  { id: 'digital', name: 'Digital' },
  { id: 'art', name: 'Art' },
];

export const THEMES = [
  { id: 'skeleton', name: 'Skeleton', group: 'analog', swatch: '#c9a45a', load: () => import('./skeleton.js') },
  { id: 'chronograph', name: 'Chronograph', group: 'analog', swatch: '#5d6d82', shows: ['sw'], load: () => import('./chronograph.js') },
  { id: 'regulator', name: 'Regulator', group: 'analog', swatch: '#7a3b22', load: () => import('./regulator.js') },
  { id: 'guilloche', name: 'Guilloché', group: 'analog', swatch: '#c3c8cf', load: () => import('./guilloche.js') },
  { id: 'astrolabe', name: 'Astrolabe', group: 'analog', swatch: '#b08d3c', load: () => import('./astrolabe.js') },
  { id: 'station', name: 'Station', group: 'analog', swatch: '#e9e6dc', load: () => import('./station.js') },
  { id: 'bauhaus', name: 'Bauhaus', group: 'analog', swatch: '#f2efe6', load: () => import('./bauhaus.js') },

  { id: 'nixie', name: 'Nixie', group: 'digital', swatch: '#ff7a1a', load: () => import('./nixie.js') },
  { id: 'split-flap', name: 'Split-flap', group: 'digital', swatch: '#e8e2d0', load: () => import('./flap.js') },
  { id: 'fluorescent', name: 'Fluorescent', group: 'digital', swatch: '#3dffd0', shows: ['al'], load: () => import('./vfd.js') },
  { id: 'lcd', name: 'Liquid crystal', group: 'digital', swatch: '#9aa58a', shows: ['al'], load: () => import('./lcd.js') },
  { id: 'led-matrix', name: 'LED matrix', group: 'digital', swatch: '#ff3b1f', load: () => import('./matrix.js') },
  { id: 'terminal', name: 'Terminal', group: 'digital', swatch: '#33ff66', shows: ['sw', 'tm', 'al'], load: () => import('./terminal.js') },
  { id: 'binary', name: 'Binary', group: 'digital', swatch: '#2a7a3b', load: () => import('./binary.js') },
  { id: 'word-clock', name: 'Word clock', group: 'digital', swatch: '#f5f0e0', load: () => import('./words.js') },

  { id: 'dada', name: 'Dada', group: 'art', swatch: '#ad271d', load: () => import('./dada.js') },
  { id: 'surreal', name: 'Surreal', group: 'art', swatch: '#d9a066', load: () => import('./surreal.js') },
  { id: 'neoplastic', name: 'Neoplastic', group: 'art', swatch: '#1d4fa0', load: () => import('./destijl.js') },
  { id: 'constructivist', name: 'Constructivist', group: 'art', swatch: '#c8102e', load: () => import('./constructivist.js') },
  { id: 'art-deco', name: 'Art Deco', group: 'art', swatch: '#c9a227', load: () => import('./deco.js') },
  { id: 'pop', name: 'Pop', group: 'art', swatch: '#ffd400', load: () => import('./pop.js') },
  { id: 'op-art', name: 'Op art', group: 'art', swatch: '#111111', load: () => import('./opart.js') },
];

// Earlier names of the styles, so old links and saved choices still work.
export const ALIASES = {
  esqueleto: 'skeleton',
  regulador: 'regulator',
  guilhoche: 'guilloche',
  astrolabio: 'astrolabe',
  palhetas: 'split-flap',
  fluorescente: 'fluorescent',
  cristal: 'lcd',
  matriz: 'led-matrix',
  palavras: 'word-clock',
  neoplastico: 'neoplastic',
  deco: 'art-deco',
};
