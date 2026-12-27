'use strict';

// City Builder — a new city on a random map of one of four kinds (MAP_KINDS): a river with a lake and patches of
// forest; five lakes and no river; a deep forest with a narrow river; a plain with one pond and hardly a tree. The
// highway comes in from the map's left edge on every one, to an open field. The same seed and kind always give the
// same map. Used by game.js (New City); tools/map-check.js looks at many of them.

// smooth noise 0..1: random values on a coarse grid, blended between the grid points
function valueNoise(rng, size, cell) {
  const n = Math.ceil(size / cell) + 2;
  const grid = [];
  for (let i = 0; i < n * n; i++) grid.push(rng());
  const at = (gx, gy) => grid[gy * n + gx];
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell;
    const gx = Math.floor(fx), gy = Math.floor(fy);
    const tx = smooth(fx - gx), ty = smooth(fy - gy);
    const a = lerp(at(gx, gy), at(gx + 1, gy), tx);
    const b = lerp(at(gx, gy + 1), at(gx + 1, gy + 1), tx);
    return lerp(a, b, ty);
  };
}

// a noise in which `share` of the tiles that `fits` lie above the level it returns, so that a map has as much forest as it should
function levelFor(noise, share, fits) {
  const all = [];
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (fits(y * MAP_SIZE + x)) all.push(noise(x, y));
  all.sort((a, b) => b - a);
  return all[Math.floor(all.length * share)];
}
// a lake (or a pond) with an uneven shore round (lx, ly)
function digLake(terrain, rng, lx, ly, lrx, lry) {
  const shore = valueNoise(rng, MAP_SIZE, 3);
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
    const d = Math.hypot((x - lx) / lrx, (y - ly) / lry);
    if (d < 1.25 && d < 0.8 + shore(x, y) * 0.45) terrain[y * MAP_SIZE + x] = T_WATER;
  }
}
// The water of each kind of map, and the forests: { woods (noise), share (of the land; without it the noise above 0.62) }
const LANDS = {
  // the river: from the top edge (y = 0) to the bottom one, meandering on the right part of the map; and a lake, away from the highway
  river(terrain, rng, highwayY) {
    let rx = 30 + rng() * 8, drift = 0;
    for (let y = 0; y < MAP_SIZE; y++) {
      const w = 2 + (rng() < 0.35 ? 1 : 0);
      const x0 = Math.round(rx - w / 2);
      for (let x = x0; x < x0 + w; x++) if (inMap(x, y)) terrain[y * MAP_SIZE + x] = T_WATER;
      drift = clamp(drift + (rng() - 0.5) * 0.5, -0.8, 0.8);
      rx = clamp(rx + drift, 26, 42);
      if (rx === 26 || rx === 42) drift = -drift * 0.5;
    }
    const lx = 7 + rng() * 10, ly = highwayY < 24 ? 35 + rng() * 6 : 7 + rng() * 6;
    const lrx = 3 + rng() * 2.5, lry = 3 + rng() * 2.5;
    digLake(terrain, rng, lx, ly, lrx, lry);
    return {};
  },
  // five lakes, well apart; the first a short walk from the end of the highway, so that the first streets already have a shore
  lakes(terrain, rng, highwayY) {
    const a = (rng() - 0.5) * 2, from = LAKE_NEAR_MIN + rng() * (LAKE_NEAR_MAX - LAKE_NEAR_MIN);
    const lakes = [[HIGHWAY_LEN + 2 + Math.cos(a) * from, highwayY + Math.sin(a) * from]];
    for (let k = 0; k < 400 && lakes.length < 5; k++) {
      const x = 5 + rng() * (MAP_SIZE - 10), y = 5 + rng() * (MAP_SIZE - 10);
      if (Math.hypot(x - HIGHWAY_LEN - 2, y - highwayY) < 12 || (x < 14 && Math.abs(y - highwayY) < 7)) continue;
      if (lakes.every(([u, v]) => Math.hypot(x - u, y - v) > (k < 200 ? 15 : 11))) lakes.push([x, y]);
    }
    for (const [x, y] of lakes) digLake(terrain, rng, x, y, 2.1 + rng() * 0.9, 2.1 + rng() * 0.9);
    return { share: 0.2 };
  },
  // a narrow river through a deep forest
  forest(terrain, rng) {
    let rx = 24 + rng() * 12, drift = 0, last = null;
    for (let y = 0; y < MAP_SIZE; y++) {
      const x0 = Math.round(rx), to = x0 + (rng() < 0.3 ? 1 : 0);
      // no gaps in its bends: it runs along the row from where it came in
      for (let x = Math.min(x0, last === null ? x0 : last); x <= Math.max(to, last === null ? to : last); x++) if (inMap(x, y)) terrain[y * MAP_SIZE + x] = T_WATER;
      last = x0;
      drift = clamp(drift + (rng() - 0.5) * 0.7, -1, 1);
      rx = clamp(rx + drift, 20, 40);
      if (rx === 20 || rx === 40) drift = -drift * 0.5;
    }
    return { share: 0.55, cell: 5 };
  },
  // one pond, away from the highway, and a few small groves
  plain(terrain, rng, highwayY) {
    digLake(terrain, rng, 20 + rng() * 18, highwayY < 24 ? 31 + rng() * 9 : 8 + rng() * 9, 2.4 + rng() * 0.8, 2.4 + rng() * 0.8);
    return { share: 0.06, cell: 3 };
  }
};

// the kind of map a new city gets: the one picked, or for 'random' one by the seed
function kindFor(picked, seed) { return MAP_KINDS.includes(picked) ? picked : MAP_KINDS[seed % MAP_KINDS.length]; }

function generateMap(seed, kind = 'river') {
  const rng = seededRandom(seed);
  const N = MAP_SIZE;
  const terrain = new Uint8Array(N * N);
  const road = new Uint8Array(N * N);
  const highwayY = 18 + Math.floor(rng() * 12);
  const land = LANDS[kind](terrain, rng, highwayY);

  // forests: where a smooth noise is high, plus a few small groves
  const woods = valueNoise(rng, N, land.cell || 7);
  const groves = valueNoise(rng, N, 2.5);
  const level = land.share ? levelFor(woods, land.share, (i) => terrain[i] !== T_WATER) : 0.62;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (terrain[i] === T_WATER) continue;
    if (woods(x, y) > level || (!land.share && groves(x, y) > 0.86)) terrain[i] = T_FOREST;
  }

  // the highway and an open field where it ends, for the first houses
  const hx = HIGHWAY_LEN;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (terrain[i] === T_FOREST && (Math.hypot(x - hx - 2, y - highwayY) < 6 || (Math.abs(y - highwayY) <= 1 && x < hx))) terrain[i] = T_GRASS;
  }
  for (let x = 0; x < HIGHWAY_LEN; x++) {
    terrain[highwayY * N + x] = T_GRASS;
    road[highwayY * N + x] = 1;
  }
  return { terrain, road, highwayY };
}

// `kind`: one of MAP_KINDS, or 'random' (by the seed)
function newCity(difficulty, seed, kind = 'river') {
  seed = seed === undefined ? Math.floor(Math.random() * 2147483647) : seed;
  const mapKind = kindFor(kind, seed), map = generateMap(seed, mapKind);
  city = {
    name: CITY_NAMES[seed % CITY_NAMES.length],
    seed, difficulty, mapKind,
    money: DIFFICULTY[difficulty].startMoney,
    tax: TAX_DEFAULT,
    month: 0, tick: 0, rules: RULES_VERSION,
    terrain: map.terrain, road: map.road, highwayY: map.highwayY,
    buildings: [], nextId: 1,
    milestone: 0, titledAt: [0], safeFrom: 0, cheated: false, cheatUnlockAll: false,
    debtMonths: 0,
    stats: { population: 0, jobs: 0, workforce: 0, employed: 0, unemployment: 0, draw: 0, turnedAway: 0, income: 0, expense: 0,
      taxRes: 0, taxBiz: 0, upkeepRoads: 0, upkeepBuildings: 0 },
    flood: null
  };
  reindex();
  return city;
}
