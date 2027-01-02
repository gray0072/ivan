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
  mud:    { top: '#6b442f', edge: '#dcc4a6', deep: '#432819', thick: 0.86, kind: 'wet' },
  glaze:  { top: '#c3f1ff', edge: '#ffffff', deep: '#5f86e6', thick: 0.5, kind: 'shine' },      // mirror ice: paler and bluer below than the ice, with stars of light on it (render/barriers.js)
  bog:    { top: '#4d6b3a', edge: '#a9c65a', deep: '#2c4030', thick: 0.86, kind: 'wet' },      // dark green with reeds: not the brown of the mud, not the grass
  sand:   { top: '#f0cb7c', edge: '#fdebb0', deep: '#d3a354', thick: 0.40, kind: 'ripples' },
  dust:   { top: '#eadfc9', edge: '#fffaf0', deep: '#c0ac96', thick: 0.46, kind: 'ripples' },      // of the Moon: warm and pale, so that nobody takes it for its rock
  snow:   { top: '#f3f8ff', edge: '#ffffff', deep: '#a9c4ea', thick: 0.56, kind: 'soft' },
  ice:    { top: '#8fd6f2', edge: '#f2fdff', deep: '#4f9ed0', thick: 0.40, kind: 'shine' },
  water:  { top: '#4fb3e2', edge: '#c4f0ff', deep: '#2f86c0', thick: 0.30, kind: 'soft' },
  metal:  { top: '#8f9bb0', edge: '#d5deea', deep: '#5f6a80', thick: 0.24, kind: 'rivets' },
  wood:   { top: '#c68a4e', edge: '#eab87a', deep: '#8f5a30', thick: 0.24, kind: 'planks' },
  lava:   { top: '#6b3340', edge: '#ff9a3c', deep: '#b8351f', thick: 0.36, kind: 'cracks' }      // cooled, still hot inside: render/lava.js lets its cracks glow
};

// The water of a river, where a region says nothing else: behind the machine from the top to the bottom, in front of it, the line of its surface, what splashes.
const WATER_LOOK = { back: ['#5db4e4', '#2a6fae'], front: 'rgba(58,150,214,.5)', edge: '#d9f6ff', drop: ['#7fd0f2', '#dff6ff'] };

// shape of a far layer: 'peaks' | 'hills' | 'mesas' | 'cones' | 'craters' | 'woods' | 'shrooms' | 'sea' (the tops of clouds below the road; drift = px a second)
//   at = where its base line stands (share of the view's height), h = how high it rises, par = its speed against the road,
//   wave = px between two tops at a view 400 px high, c = colour, lit = its sunny side, snow = caps, deco = small things on it.
//   fog = how white the foot of every far layer is (0.55), mist = the colour of the fog that drifts over the road, block = what a tunnel is made of (Blocks in render/ground.js),
//   strata = colour of the level layers in the soil, life = kinds of small inhabitants (CRITTER in art/plants.js), folk = who waits in the village (People.FOLK),
//   names = surfaces that are something else here (their name and sign in the scouting), water = the colours of its rivers { back, front, edge, drop, salt },
//   coat = surfaces with colours of their own here, bare = no blades of grass, dark = it is night already in these colours (nightArt changes nothing),
//   cave = what grows and lives where a zone is dark, and the tones of the cave's wall (render/caves.js).
const REGION_ART = {
  valley: {
    n: 1, sky: ['#3f9fe0', '#8ed2f3', '#fdeec4'], sun: { x: 0.74, y: 0.24, r: 0.07, c: '#fffbe0', glow: '#fff0a8' }, cloud: ['#ffffff', '#cfe4f4'],
    layers: [
      { shape: 'peaks', at: 0.66, h: 0.36, par: 0.03, wave: 330, c: '#8fb9dd', lit: '#b4d4ec', snow: '#f5fbff', seed: 3 },
      { shape: 'hills', at: 0.72, h: 0.20, par: 0.07, wave: 300, c: '#92c9b4', lit: '#b1dcbd', seed: 5, deco: 'firs' },
      { shape: 'hills', at: 0.84, h: 0.20, par: 0.14, wave: 420, c: '#97cf86', lit: '#bce39a', seed: 9, deco: 'fields' }
    ],
    soil: ['#a8703f', '#8a5636', '#6d4231'], soilLine: '#5c3427', stone: ['#c9a27a', '#8f6a58'], bury: ['bone', 'shell', 'roots', 'pot'],
    lip: '#5fa63c', leaf: ['#6dbb45', '#8fd257', '#4a9a48'], trunk: '#8a5a3c', trees: ['oak', 'birch', 'fir', 'oak'], small: ['bush', 'flowers', 'fence', 'hay', 'stone', 'flowers', 'logs'],
    haze: '#c8e6d8', air: 'pollen', light: 1
  },
  forest: {
    n: 2, sky: ['#7db4b6', '#bfe0cf', '#fdf0c8'], sun: { x: 0.7, y: 0.26, r: 0.06, c: '#fffbe6', glow: '#fff1b4' }, cloud: null, fog: 0.95,
    layers: [
      { shape: 'woods', at: 0.62, h: 0.34, par: 0.03, wave: 150, c: '#a3cbc2', lit: '#b5d8ca', seed: 13 },
      { shape: 'shrooms', at: 0.74, h: 0.46, par: 0.08, wave: 210, c: '#7fb0a4', lit: '#a3cbb2', caps: ['#bfa19c', '#a9a3c0', '#c6b491'], seed: 15, beams: true },
      { shape: 'shrooms', at: 0.89, h: 0.40, par: 0.16, wave: 260, c: '#5d9483', lit: '#86b592', caps: ['#b08580', '#8d86ad', '#b89f78'], seed: 19 }
    ],
    soil: ['#7f5a45', '#664639', '#4e3531'], soilLine: '#3e2828', stone: ['#a79a86', '#76695f'], bury: ['roots', 'shell', 'bone'],
    lip: '#4f7f42', leaf: ['#4f9a55', '#7bb85c', '#39794d'], trunk: '#7d5644', trees: ['giant', 'fir', 'mushroom', 'slender', 'mushroom', 'rootArch'], small: ['mushrooms', 'fern', 'stump', 'fern', 'lantern', 'bush'],
    names: { glaze: 'slime' }, coat: { glaze: { top: '#b4e2a4', edge: '#ffffff', deep: '#5f9f86', thick: 0.55, kind: 'slime' } },      // here it is what the giant snail left behind: green silver, with bubbles and threads
    haze: '#cfe6d6', air: 'mist', light: 0.92, block: 'roots', life: ['shroom', 'snail', 'shroom'], mist: '#eef8ea'
  },
  canyon: {
    n: 3, sky: ['#2f9fd6', '#a5dcd6', '#ffd99a'], sun: { x: 0.8, y: 0.17, r: 0.085, c: '#fffce8', glow: '#ffdc7a' }, cloud: ['#fff8ec', '#f6d7b4'],
    layers: [
      { shape: 'mesas', at: 0.68, h: 0.32, par: 0.03, wave: 420, c: '#e0a48c', lit: '#f4c5a2', seed: 23 },
      { shape: 'mesas', at: 0.80, h: 0.36, par: 0.08, wave: 330, c: '#d98764', lit: '#f2ad7c', seed: 25, gate: true },
      { shape: 'hills', at: 0.90, h: 0.15, par: 0.15, wave: 420, c: '#e3a067', lit: '#f7c888', seed: 29, deco: 'cacti' }
    ],
    soil: ['#c9693f', '#a94f36', '#883c33'], soilLine: '#6e2c2a', stone: ['#e79a68', '#a35a48'], bury: ['bone', 'shell', 'pot'],
    lip: '#cf8a48', leaf: ['#6fa84f', '#93c25a', '#4d8748'], trunk: '#8d5a42', trees: ['cactus', 'arch', 'cactus', 'hoodoo', 'dry'], small: ['stone', 'tumble', 'skull', 'cactusS', 'cactusS', 'mineCart'],
    names: { water: 'salt' }, water: { back: ['#e0606a', '#a82a48'], front: 'rgba(222,72,88,.6)', edge: '#ffe9e2', drop: ['#ee6a74', '#ffd9d2'], salt: true },      // the rivers are red and salty, with a white crust
    haze: '#f6cd9c', air: 'dust', light: 1, block: 'rock', strata: 'rgba(246,176,116,.38)', life: ['meerkat', 'lizard', 'meerkat']
  },
  snow: {
    n: 4, sky: ['#5a83c8', '#a8c6ec', '#fbdcd0'], sun: { x: 0.68, y: 0.36, r: 0.06, c: '#fff6e6', glow: '#ffdcc0' }, cloud: ['#f8fbff', '#c5d5ee'],
    layers: [
      { shape: 'peaks', at: 0.70, h: 0.46, par: 0.03, wave: 300, c: '#93aedb', lit: '#c0d2ee', snow: '#ffffff', seed: 33 },
      { shape: 'peaks', at: 0.80, h: 0.30, par: 0.08, wave: 260, c: '#a9c2e6', lit: '#d3e1f5', snow: '#ffffff', seed: 35 },
      { shape: 'hills', at: 0.90, h: 0.18, par: 0.15, wave: 380, c: '#c3d7f2', lit: '#eef5ff', seed: 39, deco: 'cabins' }
    ],
    soil: ['#7d8fb5', '#63749f', '#4d5b86'], soilLine: '#3d476e', stone: ['#a9b8d6', '#6b7ba6'], bury: ['shell', 'bone', 'pot'],
    lip: '#cfe0f5', leaf: ['#4d8f86', '#79b3a2', '#37716f'], trunk: '#7a5a58', trees: ['firSnow', 'firSnow', 'den', 'firSnow', 'dry'], small: ['drift', 'iceRock', 'snowman', 'drift', 'snowLamp'],
    haze: '#d8e4f7', air: 'snow', light: 0.95, block: 'ice', life: ['penguin']
  },
  volcano: {
    n: 5, sky: ['#1b1742', '#5a2b5e', '#e56f43'], sun: { x: 0.22, y: 0.17, r: 0.036, c: '#ffe6c6', glow: '#ff9d6b', moon: true }, cloud: ['#74486a', '#4c3355'],
    layers: [
      { shape: 'cones', at: 0.72, h: 0.50, par: 0.03, wave: 560, c: '#643460', lit: '#99485e', seed: 43 },
      { shape: 'peaks', at: 0.82, h: 0.26, par: 0.08, wave: 240, c: '#4d2c57', lit: '#753b5e', seed: 45 },
      { shape: 'hills', at: 0.90, h: 0.18, par: 0.15, wave: 360, c: '#412850', lit: '#66385a', seed: 49, deco: 'forges' }
    ],
    soil: ['#614459', '#4a334c', '#35253d'], soilLine: '#1f1428', stone: ['#93788a', '#55405c'], bury: ['gem', 'ember', 'gem', 'bone'],
    lip: '#56604f', leaf: ['#7d8f66', '#a3b078', '#566a58'], trunk: '#5a3f4c', trees: ['basalt', 'emberTree', 'basalt', 'emberTree'], small: ['lavaStone', 'stone', 'anvilS', 'bush', 'lavaStone', 'stone'],
    haze: '#c0767a', air: 'ash', light: 0.45, dark: true, block: 'basalt', life: ['kettle', 'newt', 'kettle'], folk: ['smith', 'girl', 'baker', 'boy'],
    coat: {
      grass: { top: '#7e8d5e', edge: '#c0c98a', deep: '#53614a', thick: 0.30, kind: 'blades' }, dirt: { top: '#8c6168', edge: '#cf9f90', deep: '#5f414e', thick: 0.24, kind: 'pebbles' },
      rock: { top: '#8f84a0', edge: '#d8cbdc', deep: '#5d5272', thick: 0.42, kind: 'cracks' }, sand: { top: '#a8969a', edge: '#dccbc6', deep: '#786873', thick: 0.40, kind: 'ripples' }
    },
    cave: { wall: '#4a3155', near: '#38254a', deep: '#2b1c3c', trees: ['glowShroom', 'crystal', 'stalagmite', 'glowShroom'], small: ['crystalS', 'caveLamp', 'stalagmite', 'crystalS', 'mushrooms'], life: ['bat', 'newt'] }
  },
  summit: {
    n: 6, sky: ['#3f4d82', '#8090bd', '#f3cfa8'], sun: { x: 0.8, y: 0.42, r: 0.05, c: '#fff4d8', glow: '#ffdca6' }, cloud: ['#b4bdd8', '#7480ab'],
    layers: [
      { shape: 'peaks', at: 0.72, h: 0.46, par: 0.03, wave: 290, c: '#7e8dbb', lit: '#a7b4d8', snow: '#eef3fc', seed: 53, deco: 'light' },
      { shape: 'peaks', at: 0.84, h: 0.30, par: 0.07, wave: 230, c: '#6b7aa6', lit: '#91a0c6', seed: 55 },
      { shape: 'sea', at: 0.93, h: 0.17, par: 0.11, wave: 150, c: '#b7c1dc', lit: '#eef1f8', seed: 57, drift: 9 },
      { shape: 'sea', at: 1.0, h: 0.15, par: 0.17, wave: 210, c: '#c7cfe4', lit: '#ffffff', seed: 59, drift: 17 }
    ],
    soil: ['#7d7887', '#645f73', '#4c475d'], soilLine: '#353146', stone: ['#b0aab8', '#736c82'], bury: ['shell', 'gear', 'bone'], fog: 0.4,
    lip: '#7d9a50', leaf: ['#93ad55', '#bccb70', '#5d8453'], trunk: '#6d564e', trees: ['windFir', 'windFir', 'fir'], small: ['cairn', 'heather', 'heather', 'stone', 'bush'],
    haze: '#c2cbe2', air: 'rain', light: 0.65, block: 'rock', life: ['flag', 'marmot', 'whirl', 'flag'], folk: ['selma', 'granny', 'girl', 'boy'],
    coat: { grass: { top: '#a3b85a', edge: '#e2e994', deep: '#728f48', thick: 0.30, kind: 'blades' } }
  },
  moon: {
    n: 7, sky: ['#0d0b2a', '#1f1b4a', '#4a4180'], sun: { x: 0.74, y: 0.25, r: 0.125, c: '#4f9fdc', glow: '#8fd0ff', earth: true }, cloud: null,
    layers: [
      { shape: 'craters', at: 0.76, h: 0.26, par: 0.02, wave: 420, c: '#5f5a8c', lit: '#8f89b6', seed: 63 },
      { shape: 'craters', at: 0.88, h: 0.20, par: 0.07, wave: 340, c: '#7671a2', lit: '#aaa4ca', seed: 65, deco: 'domes' }
    ],
    soil: ['#8f8aac', '#736e93', '#59547a'], soilLine: '#3f3b60', stone: ['#c4c0d8', '#827da4'], bury: ['cheese', 'gem', 'cheese', 'gear'],
    lip: '#a8a3c2', leaf: ['#8d89a8', '#a9a5c0', '#6c688b'], trunk: '#77739a', trees: ['spire', 'spire', 'solar'], small: ['crater', 'stone', 'flagS', 'crater', 'flowerDome', 'rover'],
    haze: '#837ead', air: 'stars', light: 0.72, dark: true, block: 'rock', bare: true, life: ['moonling', 'mouse', 'moonling'], folk: ['astro', 'astroS', 'astro', 'astroS'],
    coat: {
      grass: { top: '#c9c5dc', edge: '#f7f5ff', deep: '#9691b4', thick: 0.32, kind: 'soft' }, dirt: { top: '#bcb7d2', edge: '#ecebfa', deep: '#8a85aa', thick: 0.30, kind: 'pebbles' },
      sand: { top: '#d6d2e4', edge: '#ffffff', deep: '#a39ebe', thick: 0.40, kind: 'ripples' }, rock: { top: '#a7a2c0', edge: '#e2dff0', deep: '#77729a', thick: 0.42, kind: 'cracks' }
    }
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
const nightArt = (a) => a.dark ? a : a.night || (a.night = (() => {
  const dip = (c, k) => c && Ink.mix(c, '#1e2a5e', k);
  return { ...a, sky: ['#121a45', '#2b3c7c', '#5b6ba6'], sun: a.sun.earth ? a.sun : { x: a.sun.x, y: 0.2, r: 0.05, c: '#fdf6dc', glow: '#93a9ea', moon: true }, cloud: a.cloud && a.cloud.map((c) => dip(c, 0.62)),
    layers: a.layers.map((l) => ({ ...l, c: dip(l.c, 0.6), lit: dip(l.lit, 0.55), snow: dip(l.snow, 0.35) })), haze: dip(a.haze, 0.6), air: a.air === 'pollen' || a.air === 'dust' ? 'glow' : a.air, light: 0.4 };
})());
