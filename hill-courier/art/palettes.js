// The colours and the scenery recipe of every region, the paints of the machine and the looks of the road's surfaces.
// A new region is only a new entry here (see spec/look.md). Used by art/ and render/.

// The paints of the machine; the garage shows them in this order.
const PAINTS = {
  red: '#e8463a', orange: '#f58a2c', yellow: '#f7c531', green: '#58b04a', teal: '#2bb5a6', blue: '#3f8fe0',
  violet: '#8a63d2', pink: '#f27da8', white: '#f4eee2', black: '#4a4458', gold: '#e5b13a'
};

// The surfaces: top = the coat, edge = its lit upper line, deep = its shadow, thick = m of the coat, kind = what is drawn on it.
const SURFACE_LOOK = {
  grass:  { top: '#79c843', edge: '#b9ec62', deep: '#4c9a38', thick: 0.30, kind: 'blades' },
  dirt:   { top: '#c08a52', edge: '#e6b981', deep: '#94613a', thick: 0.22, kind: 'pebbles' },
  rock:   { top: '#a9a3ad', edge: '#d6d0d2', deep: '#7d7489', thick: 0.42, kind: 'cracks' },
  mud:    { top: '#7a5136', edge: '#a87b52', deep: '#573725', thick: 0.36, kind: 'wet' },
  sand:   { top: '#f0cb7c', edge: '#fdebb0', deep: '#d3a354', thick: 0.40, kind: 'ripples' },
  snow:   { top: '#f3f8ff', edge: '#ffffff', deep: '#b9d0ee', thick: 0.48, kind: 'soft' },
  ice:    { top: '#a6e2f6', edge: '#e9fcff', deep: '#6bb4dc', thick: 0.34, kind: 'shine' },
  water:  { top: '#4fb3e2', edge: '#c4f0ff', deep: '#2f86c0', thick: 0.30, kind: 'soft' },
  metal:  { top: '#8f9bb0', edge: '#d5deea', deep: '#5f6a80', thick: 0.24, kind: 'rivets' },
  wood:   { top: '#c68a4e', edge: '#eab87a', deep: '#8f5a30', thick: 0.24, kind: 'planks' },
  lava:   { top: '#ff8a2a', edge: '#ffe27a', deep: '#c93a1c', thick: 0.30, kind: 'soft' }
};

// shape of a far layer: 'peaks' | 'hills' | 'mesas' | 'cones' | 'craters' | 'woods'
//   at = where its base line stands (share of the view's height), h = how high it rises, par = its speed against the road,
//   wave = px between two tops at a view 400 px high, c = colour, lit = its sunny side, snow = caps, deco = small things on it.
const REGION_ART = {
  valley: {
    n: 1, sky: ['#3f9fe0', '#8ed2f3', '#fdeec4'], sun: { x: 0.74, y: 0.24, r: 0.07, c: '#fffbe0', glow: '#fff0a8' }, cloud: ['#ffffff', '#cfe4f4'],
    layers: [
      { shape: 'peaks', at: 0.66, h: 0.36, par: 0.03, wave: 330, c: '#8fb9dd', lit: '#b4d4ec', snow: '#f5fbff', seed: 3 },
      { shape: 'hills', at: 0.72, h: 0.20, par: 0.07, wave: 300, c: '#92c9b4', lit: '#b1dcbd', seed: 5, deco: 'firs' },
      { shape: 'hills', at: 0.84, h: 0.20, par: 0.14, wave: 420, c: '#97cf86', lit: '#bce39a', seed: 9, deco: 'fields' }
    ],
    soil: ['#a8703f', '#8a5636', '#6d4231'], soilLine: '#5c3427', stone: ['#c9a27a', '#8f6a58'], bury: ['bone', 'shell', 'roots', 'pot'],
    lip: '#5fa63c', leaf: ['#6dbb45', '#8fd257', '#4a9a48'], trunk: '#8a5a3c', trees: ['oak', 'birch', 'fir', 'oak'], small: ['bush', 'flowers', 'fence', 'hay', 'stone', 'flowers'],
    haze: '#c8e6d8', air: 'pollen', light: 1
  },
  forest: {
    n: 2, sky: ['#7fa9b4', '#b9d3cc', '#f3ead0'], sun: { x: 0.7, y: 0.3, r: 0.06, c: '#fffbe6', glow: '#fdf3cc' }, cloud: ['#e9f1ec', '#c2d4d0'],
    layers: [
      { shape: 'peaks', at: 0.66, h: 0.30, par: 0.03, wave: 380, c: '#a4c0c0', lit: '#b7cfcb', seed: 13 },
      { shape: 'woods', at: 0.76, h: 0.26, par: 0.08, wave: 120, c: '#8fb3a6', lit: '#a5c5b3', seed: 15 },
      { shape: 'woods', at: 0.88, h: 0.32, par: 0.16, wave: 160, c: '#6f9c87', lit: '#88b398', seed: 19 }
    ],
    soil: ['#7f5a45', '#664639', '#4e3531'], soilLine: '#3e2828', stone: ['#a79a86', '#76695f'], bury: ['roots', 'shell', 'bone'],
    lip: '#4f7f42', leaf: ['#4f9a55', '#7bb85c', '#39794d'], trunk: '#6d4a3c', trees: ['fir', 'fir', 'oak', 'mushroom'], small: ['mushrooms', 'fern', 'stump', 'stone', 'bush'],
    haze: '#bfd6cc', air: 'mist', light: 0.92
  },
  canyon: {
    n: 3, sky: ['#38a5d8', '#9adbe2', '#ffe3ae'], sun: { x: 0.8, y: 0.16, r: 0.08, c: '#fffce8', glow: '#ffe28c' }, cloud: ['#fff8ec', '#f3d9bd'],
    layers: [
      { shape: 'mesas', at: 0.68, h: 0.30, par: 0.03, wave: 420, c: '#e2a78a', lit: '#f2c4a0', seed: 23 },
      { shape: 'mesas', at: 0.78, h: 0.30, par: 0.08, wave: 330, c: '#dd8d66', lit: '#f0ad7e', seed: 25 },
      { shape: 'hills', at: 0.88, h: 0.14, par: 0.15, wave: 420, c: '#e5a566', lit: '#f5c485', seed: 29 }
    ],
    soil: ['#c9693f', '#a94f36', '#883c33'], soilLine: '#6e2c2a', stone: ['#e79a68', '#a35a48'], bury: ['bone', 'shell', 'pot'],
    lip: '#cf8a48', leaf: ['#6fa84f', '#93c25a', '#4d8748'], trunk: '#8d5a42', trees: ['cactus', 'cactus', 'arch', 'dry'], small: ['stone', 'tumble', 'skull', 'cactusS', 'stone'],
    haze: '#f3cfa6', air: 'dust', light: 1
  },
  snow: {
    n: 4, sky: ['#5a83c8', '#a8c6ec', '#fbdcd0'], sun: { x: 0.68, y: 0.36, r: 0.06, c: '#fff6e6', glow: '#ffdcc0' }, cloud: ['#f8fbff', '#c5d5ee'],
    layers: [
      { shape: 'peaks', at: 0.70, h: 0.46, par: 0.03, wave: 300, c: '#93aedb', lit: '#c0d2ee', snow: '#ffffff', seed: 33 },
      { shape: 'peaks', at: 0.80, h: 0.30, par: 0.08, wave: 260, c: '#a9c2e6', lit: '#d3e1f5', snow: '#ffffff', seed: 35 },
      { shape: 'hills', at: 0.90, h: 0.18, par: 0.15, wave: 380, c: '#cddff5', lit: '#eef5ff', seed: 39, deco: 'firs' }
    ],
    soil: ['#7d8fb5', '#63749f', '#4d5b86'], soilLine: '#3d476e', stone: ['#a9b8d6', '#6b7ba6'], bury: ['shell', 'bone', 'pot'],
    lip: '#cfe0f5', leaf: ['#4d8f86', '#79b3a2', '#37716f'], trunk: '#7a5a58', trees: ['firSnow', 'firSnow', 'dry'], small: ['drift', 'stone', 'snowman', 'drift'],
    haze: '#d8e4f7', air: 'snow', light: 0.95
  },
  volcano: {
    n: 5, sky: ['#241b46', '#5b2a56', '#d9583c'], sun: { x: 0.3, y: 0.2, r: 0.045, c: '#ffe9c9', glow: '#ff9d6b' }, cloud: ['#5a3a5c', '#3e2a4a'],
    layers: [
      { shape: 'cones', at: 0.70, h: 0.44, par: 0.03, wave: 520, c: '#5a2f55', lit: '#8a4058', seed: 43 },
      { shape: 'peaks', at: 0.80, h: 0.26, par: 0.08, wave: 240, c: '#46284f', lit: '#6a3557', seed: 45 },
      { shape: 'hills', at: 0.90, h: 0.16, par: 0.15, wave: 340, c: '#382244', lit: '#55304f', seed: 49 }
    ],
    soil: ['#5a4052', '#463145', '#33243a'], soilLine: '#1f1428', stone: ['#8a6a74', '#503a50'], bury: ['ember', 'bone', 'ember'],
    lip: '#5b3b4c', leaf: ['#5d6b52', '#7d8a5a', '#434f48'], trunk: '#4d3640', trees: ['dry', 'crystal', 'dry'], small: ['stone', 'crystalS', 'ventS', 'stone'],
    haze: '#6d3a52', air: 'ash', light: 0.45
  },
  summit: {
    n: 6, sky: ['#3d4a78', '#7d8cb4', '#e7c9b0'], sun: { x: 0.8, y: 0.4, r: 0.05, c: '#fff2d6', glow: '#ffd9a6' }, cloud: ['#b9c2dc', '#7f8bb2'],
    layers: [
      { shape: 'peaks', at: 0.74, h: 0.50, par: 0.03, wave: 280, c: '#7482ae', lit: '#97a4c8', snow: '#dfe8f8', seed: 53 },
      { shape: 'peaks', at: 0.84, h: 0.34, par: 0.08, wave: 230, c: '#667399', lit: '#8794b8', seed: 55 },
      { shape: 'hills', at: 0.92, h: 0.16, par: 0.15, wave: 360, c: '#6d8a86', lit: '#8ba89a', seed: 59 }
    ],
    soil: ['#77727f', '#5f5a6c', '#494558'], soilLine: '#353146', stone: ['#a49eac', '#6c6679'], bury: ['shell', 'pot', 'bone'],
    lip: '#6c9458', leaf: ['#6a9a58', '#8bb566', '#4c7a50'], trunk: '#6d564e', trees: ['fir', 'dry', 'windmill'], small: ['stone', 'cairn', 'flags', 'bush'],
    haze: '#a3aecb', air: 'rain', light: 0.85
  },
  moon: {
    n: 7, sky: ['#0b0a24', '#1a1740', '#37306a'], sun: { x: 0.72, y: 0.24, r: 0.085, c: '#5fb8f0', glow: '#8fd0ff', earth: true }, cloud: null,
    layers: [
      { shape: 'craters', at: 0.74, h: 0.26, par: 0.02, wave: 420, c: '#5a5684', lit: '#8883ac', seed: 63 },
      { shape: 'craters', at: 0.86, h: 0.20, par: 0.07, wave: 340, c: '#6f6b97', lit: '#a09bbf', seed: 65 }
    ],
    soil: ['#8d89a8', '#716d90', '#585478'], soilLine: '#3f3b60', stone: ['#b8b4cc', '#77739a'], bury: ['ember', 'shell', 'bone'],
    lip: '#a19dba', leaf: ['#8d89a8', '#a9a5c0', '#6c688b'], trunk: '#77739a', trees: ['crystal'], small: ['stone', 'crater', 'flagS', 'stone'],
    haze: '#6b6794', air: 'stars', light: 0.7
  }
};

// The region's art by its name, its number or a part of its name ('green-valley' -> valley).
const regionArt = (id) => {
  if (REGION_ART[id]) return REGION_ART[id];
  const names = Object.keys(REGION_ART), s = String(id || '').toLowerCase();
  if (/^\d+$/.test(s)) return REGION_ART[names[(+s - 1 + 7) % 7]];
  return REGION_ART[names.find((n) => s.includes(n)) || (/mush|wood/.test(s) ? 'forest' : /red|desert/.test(s) ? 'canyon' : /ice|pass/.test(s) ? 'snow' : /kettle|cave/.test(s) ? 'volcano' : /storm/.test(s) ? 'summit' : 'valley')];
};

// The same region at night: a dark blue sky with stars and a moon, the far layers dipped in blue. Render lays the darkness with the lamps over it.
const nightArt = (a) => a.night || (a.night = (() => {
  const dip = (c, k) => c && Ink.mix(c, '#1e2a5e', k);
  return { ...a, sky: ['#121a45', '#2b3c7c', '#5b6ba6'], sun: a.sun.earth ? a.sun : { x: a.sun.x, y: 0.2, r: 0.05, c: '#fdf6dc', glow: '#93a9ea', moon: true }, cloud: a.cloud && a.cloud.map((c) => dip(c, 0.62)),
    layers: a.layers.map((l) => ({ ...l, c: dip(l.c, 0.6), lit: dip(l.lit, 0.55), snow: dip(l.snow, 0.35) })), haze: dip(a.haze, 0.6), air: a.air === 'pollen' || a.air === 'dust' ? 'glow' : a.air, light: 0.4 };
})());
