#!/usr/bin/env node
'use strict';

// City Builder — every kind of map can be played to the end (plain Node, run by run-order.sh). MAPS maps of each kind
// (generateMap of sim/mapgen.js) are looked at:
//   field     the highway comes in from the left to an open field: free grass round its end
//   kind      it is what its name says: its water and its forest, and the lake near the highway on the map of lakes
//   airport   a lot of 4 x 8, and five lots of 3 x 3 beside it, on the highway's own bank
//   harbour   a lot of 2 x 2 on the shore that a road can reach
//   fair      a lot of 6 x 2 for the World Fair, beside all of them
//   capital   land for 15 000 residents: CAPITAL_LAND tiles, the most that the bot's careful city uses at the Capital (1300 to 1750) and some more
// River maps are the ones every older city stands on: the same seed gives the same land for ever (RIVERS: a sum over the first ones).
//
//   node city-builder/tools/map-check.js           (a few seconds)
//   node city-builder/tools/map-check.js --draw lakes 12      one map as text

const load = require('./sim-load');
const ctx = load(), g = ctx.api, N = g.MAP_SIZE;
const MAPS = 200;
const CAPITAL_LAND = 1800;
const RIVERS = 2280881685;
const LIMITS = {                 // water and forest, tiles: [least, most]
  river: { water: [100, 260], forest: [250, 1300] },
  lakes: { water: [70, 190], forest: [300, 520] },
  forest: { water: [48, 160], forest: [950, 1300] },
  plain: { water: [10, 45], forest: [80, 145] }
};

const args = process.argv.slice(2);
if (args[0] === '--draw') {
  const m = g.generateMap(+args[2] || 1, args[1]);
  for (let y = 0; y < N; y++) console.log(Array.from({ length: N }, (_, x) => (m.road[y * N + x] ? '=' : '.~^'[m.terrain[y * N + x]])).join(''));
  process.exit(0);
}

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
// the land a road can reach from the highway without a bridge
function bank(m) {
  const on = new Uint8Array(N * N), queue = [m.highwayY * N];
  on[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) for (const [dx, dy] of DIRS) {
    const x = queue[q] % N + dx, y = ((queue[q] / N) | 0) + dy, i = y * N + x;
    if (inMap(x, y) && !on[i] && m.terrain[i] !== g.T_WATER) { on[i] = 1; queue.push(i); }
  }
  return on;
}
function look(kind, seed) {
  const m = g.generateMap(seed, kind), bad = [], ter = m.terrain, on = bank(m);
  let water = 0, forest = 0;
  for (const t of ter) { if (t === g.T_WATER) water++; else if (t === g.T_FOREST) forest++; }
  const cx = g.HIGHWAY_LEN + 2, cy = m.highwayY;
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = g.HIGHWAY_LEN; x <= cx + 4; x++) if (Math.hypot(x - cx, y - cy) <= 4.5 && ter[y * N + x] !== g.T_GRASS) { bad.push('no open field at the highway'); y = N; break; }
  for (let x = 0; x < g.HIGHWAY_LEN; x++) if (!m.road[cy * N + x]) bad.push('the highway is broken');
  const L = LIMITS[kind];
  if (water < L.water[0] || water > L.water[1]) bad.push(water + ' tiles of water');
  if (forest < L.forest[0] || forest > L.forest[1]) bad.push(forest + ' tiles of forest');
  const near = Math.min(...Array.from(ter, (t, i) => (t === g.T_WATER ? Math.hypot(i % N - g.HIGHWAY_LEN + 1, ((i / N) | 0) - cy) : 99)));
  if (kind === 'lakes' && near > 10.5) bad.push('no lake near the highway: ' + near.toFixed(1));
  // lots, each taken as it is found, the highway's own road left out
  const used = Uint8Array.from(on, (v, i) => (v && !m.road[i] ? 0 : 1));
  const lot = (w, h, fits) => {
    for (let y = 0; y + h <= N; y++) for (let x = 0; x + w <= N; x++) {
      let ok = true;
      for (let k = 0; k < w * h && ok; k++) ok = !used[(y + ((k / w) | 0)) * N + x + k % w];
      if (!ok || (fits && !fits(x, y))) continue;
      for (let k = 0; k < w * h; k++) used[(y + ((k / w) | 0)) * N + x + k % w] = 1;
      return true;
    }
    return false;
  };
  const wet = (x, y) => DIRS.some(([dx, dy]) => inMap(x + dx, y + dy) && ter[(y + dy) * N + x + dx] === g.T_WATER);
  if (!lot(2, 2, (x, y) => wet(x, y) || wet(x + 1, y) || wet(x, y + 1) || wet(x + 1, y + 1))) bad.push('no lot for a harbour');
  if (!lot(4, 8)) bad.push('no field for the airport');
  for (let k = 0; k < 5; k++) if (!lot(3, 3)) { bad.push('no lot for landmark ' + (k + 1)); break; }
  if (!lot(6, 2)) bad.push('no lot for the World Fair');
  const land = N * N - water;
  if (land < CAPITAL_LAND) bad.push('only ' + land + ' tiles of land');
  return { bad, water, forest, land, bank: on.reduce((a, b) => a + b, 0) };
}

const t0 = Date.now();
let failed = 0;
const span = (list, f) => { const v = list.map(f); return Math.min(...v) + '-' + Math.max(...v); };
for (const kind of g.MAP_KINDS) {
  const list = [];
  for (let seed = 1; seed <= MAPS; seed++) {
    const r = look(kind, seed);
    list.push(r);
    if (r.bad.length && failed++ < 8) console.log('FAIL ' + kind + ' ' + seed + ': ' + r.bad.join(', '));
  }
  console.log(kind.padEnd(7) + ' water ' + span(list, (r) => r.water) + ', forest ' + span(list, (r) => r.forest) + ', land ' + span(list, (r) => r.land) + ', on the highway\'s bank ' + span(list, (r) => r.bank));
}
// 'random' gives every kind; the river's land is the old one
const kinds = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => g.kindFor('random', s)));
if (kinds.size !== g.MAP_KINDS.length) { failed++; console.log('FAIL a random map is never one of the kinds'); }
let sum = 0;
for (let seed = 1; seed <= 40; seed++) for (const t of g.generateMap(seed).terrain) sum = (Math.imul(sum, 31) + t) >>> 0;
if (sum !== RIVERS) { failed++; console.log('FAIL the river maps are not the ones older cities have: ' + sum); }
console.log((failed ? 'FAIL: ' + failed + ' maps' : 'ok: ' + MAPS + ' maps of each of the ' + g.MAP_KINDS.length + ' kinds have their field, their lots and land for the Capital') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(failed ? 1 : 0);
