// The catalogue. Each style is a module loaded on demand whose default export is
// { create(root, env) → { resize(w, h, dpr), frame(t), destroy() } }.

export const GROUPS = [
  { id: 'analog', name: 'Analógicos' },
  { id: 'digital', name: 'Digitais' },
  { id: 'art', name: 'Artísticos' },
];

export const THEMES = [
  { id: 'esqueleto', name: 'Esqueleto', group: 'analog', swatch: '#c9a45a', load: () => import('./skeleton.js') },
  { id: 'regulador', name: 'Regulador', group: 'analog', swatch: '#7a3b22', load: () => import('./regulator.js') },
  { id: 'guilhoche', name: 'Guilhochê', group: 'analog', swatch: '#c3c8cf', load: () => import('./guilloche.js') },
  { id: 'astrolabio', name: 'Astrolábio', group: 'analog', swatch: '#b08d3c', load: () => import('./astrolabe.js') },
  { id: 'bauhaus', name: 'Bauhaus', group: 'analog', swatch: '#f2efe6', load: () => import('./bauhaus.js') },

  { id: 'nixie', name: 'Nixie', group: 'digital', swatch: '#ff7a1a', load: () => import('./nixie.js') },
  { id: 'palhetas', name: 'Palhetas', group: 'digital', swatch: '#e8e2d0', load: () => import('./flap.js') },
  { id: 'fluorescente', name: 'Fluorescente', group: 'digital', swatch: '#3dffd0', load: () => import('./vfd.js') },
  { id: 'cristal', name: 'Cristal líquido', group: 'digital', swatch: '#9aa58a', load: () => import('./lcd.js') },
  { id: 'matriz', name: 'Matriz de LED', group: 'digital', swatch: '#ff3b1f', load: () => import('./matrix.js') },
  { id: 'palavras', name: 'Palavras', group: 'digital', swatch: '#f5f0e0', load: () => import('./words.js') },

  { id: 'dada', name: 'Dadá', group: 'art', swatch: '#ad271d', load: () => import('./dada.js') },
  { id: 'surreal', name: 'Surreal', group: 'art', swatch: '#d9a066', load: () => import('./surreal.js') },
  { id: 'neoplastico', name: 'Neoplástico', group: 'art', swatch: '#1d4fa0', load: () => import('./destijl.js') },
  { id: 'deco', name: 'Art déco', group: 'art', swatch: '#c9a227', load: () => import('./deco.js') },
  { id: 'pop', name: 'Pop', group: 'art', swatch: '#ffd400', load: () => import('./pop.js') },
];
