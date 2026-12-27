'use strict';

// City Builder — what the land gives (spec/plan-2.md § 3.1, session S3): the houses by the water and among the trees are
// happier, the trees the player plants grow up, a big forest is a sight. And the question the House tool asks for every free
// lot: how happy would a house be here? Used by sim/city.js (happinessOf, monthStep), sim/build.js (planting),
// sim/economy.js (sights), render/render.js (the tint), game.js (the tip) and tools/bot.js.

// ---------- two maps of the land, made again only when it changes ----------
const byWater = new Uint8Array(MAP_SIZE * MAP_SIZE);          // 1: water within NATURE_WATER_REACH tiles
const treesNear = new Uint8Array(MAP_SIZE * MAP_SIZE);        // grown trees in the 5 × 5 tiles round it (its own among them)
let forestCount = 0;                                          // tiles of grown trees in the city
let natureCity = null;                                        // the city the maps were made for …
const natureFrom = new Uint8Array(MAP_SIZE * MAP_SIZE);       // … and its land at that time: compared, so no change can be forgotten

function updateNature() {
  const ter = city.terrain, N = MAP_SIZE;
  let water = false;
  if (city !== natureCity) { natureFrom.fill(T_GRASS); treesNear.fill(0); byWater.fill(0); forestCount = 0; natureCity = city; }
  for (let i = 0; i < ter.length; i++) {
    const was = natureFrom[i];
    if (ter[i] === was) continue;
    natureFrom[i] = ter[i];
    if (ter[i] === T_WATER || was === T_WATER) water = true;
    const d = (ter[i] === T_FOREST) - (was === T_FOREST);       // one tree more or less, for the tiles round it
    if (!d) continue;
    forestCount += d;
    const x = i % N, y = (i / N) | 0;
    for (let v = Math.max(0, y - 2); v <= Math.min(N - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(N - 1, x + 2); u++) treesNear[v * N + u] += d;
  }
  if (!water) return;
  byWater.fill(0);
  const lot = { w: 1, h: 1 };
  for (let i = 0; i < ter.length; i++) if (ter[i] === T_WATER) eachInReach({ x: i % N, y: (i / N) | 0 }, lot, NATURE_WATER_REACH, (j) => { byWater[j] = 1; });
}
// the trees a house on the tile has round it: the one it stands on would be cut
function treesRound(i) { return treesNear[i] - (city.terrain[i] === T_FOREST ? 1 : 0); }
function forestTiles() { updateNature(); return forestCount; }
// how many houses would no longer have the trees they need near them if those on the w × h lot at (x, y) were cut
function treesLost(x, y, w, h) {
  updateNature();
  const lost = new Map();
  for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
    if (!inMap(tx, ty) || city.terrain[idx(tx, ty)] !== T_FOREST) continue;
    for (let v = ty - 2; v <= ty + 2; v++) for (let u = tx - 2; u <= tx + 2; u++) { const b = buildingAt(u, v); if (b && b.type === 'house' && !b.ruin) lost.set(b, (lost.get(b) || 0) + 1); }
  }
  let n = 0;
  for (const [b, cut] of lost) { const have = treesNear[idx(b.x, b.y)]; if (have >= NATURE_TREES_MIN && have - cut < NATURE_TREES_MIN) n++; }
  return n;
}

// ---------- the trees the player plants ----------
function plantTree(i) {
  city.terrain[i] = T_YOUNG;
  city.planted = (city.planted || []).filter((p) => p[0] !== i);
  city.planted.push([i, city.month]);
}
// planted this month: taking it away again gives its price back
function plantedNow(i) { return (city.planted || []).some((p) => p[0] === i && p[1] === city.month); }
// at the end of a month: those that have grown up are forest from now on
function growTrees() {
  if (!city.planted) return;
  let grown = 0;
  city.planted = city.planted.filter(([i, month]) => {
    if (city.terrain[i] !== T_YOUNG) return false;             // dug up, or built over
    if (city.month - month < TREE_GROWS) return true;
    city.terrain[i] = T_FOREST;
    grown++;
    return false;
  });
  if (!city.planted.length) delete city.planted;
  if (grown) run.happyDirty = true;
}

// ---------- the beach ----------
// the sides of a tile the water is on, as bits in the order of DIRS: its picture has the water there
function waterSides(x, y) { return DIRS.reduce((n, [dx, dy], k) => n + (inMap(x + dx, y + dy) && city.terrain[idx(x + dx, y + dy)] === T_WATER ? 1 << k : 0), 0); }

// ---------- how happy a house would be ----------
// What the services give on every tile, not only where a house stands (sim/city.js fills its own maps in only there): made when
// the House tool asks, at most once for every change of the city. A new house has no residents, so it crowds nobody.
const lotMaps = {};
let lotRev = -1, lotCity = null;
function lotEffects() {
  updateEffects();
  if (lotRev === run.rev && lotCity === city) return lotMaps;
  lotRev = run.rev;
  lotCity = city;
  for (const t in effectMaps) if (!placesMaps[t]) lotMaps[t] = effectMaps[t]; else if (lotMaps[t] && lotMaps[t] !== effectMaps[t]) lotMaps[t].fill(0); else lotMaps[t] = new Int8Array(MAP_SIZE * MAP_SIZE);
  for (const s of services) { const map = lotMaps[s.b.type]; for (const i of s.tiles) if (s.gives > map[i]) map[i] = s.gives; }
  return lotMaps;
}
// the happiness a new house on (x, y) would have today, road or not: { value, parts } as houseHappiness gives them
function lotHappiness(x, y) {
  const parts = [];
  return { value: happinessOf({ x, y, level: 1 }, parts, city.tax, lotEffects()), parts };
}
// can a flood reach this tile as the shore is now? (a wall may keep it out)
let wetHad = null;
function floodMayReach(x, y) {
  if (!wetHad || wetHad.city !== city || wetHad.rev !== run.rev) wetHad = { city, rev: run.rev, dist: floodDist(FLOOD_REACH_MAX) };
  return wetHad.dist[idx(x, y)] >= 0;
}
// the buildings the highest flood would damage as the shore is now
function floodReached() { floodMayReach(0, 0); return city.buildings.filter((b) => floodable(b) && reachesBuilding(wetHad.dist, b)); }
// 0 … 3: happy enough for every size of a home, for the next size, for neither, and nobody moves in
function tintLevel(v) { return v >= TINT_GOOD ? 0 : v >= TINT_FAIR ? 1 : v >= MOVE_IN_HAPPINESS ? 2 : 3; }
// Every free lot beside a connected road: [x, y, tintLevel, happiness]; asked again only when the city changed
let lotsHad = null;
function homeLots() {
  if (lotsHad && lotsHad.city === city && lotsHad.rev === run.rev) return lotsHad.list;
  const at = lotEffects(), list = [], h = { x: 0, y: 0, level: 1 }, { terrain, road } = city, { occ, linked } = run, N = MAP_SIZE, last = N - 1;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    if (road[i] || occ[i] || terrain[i] === T_WATER) continue;
    if (!(x < last && linked[i + 1] || y < last && linked[i + N] || x && linked[i - 1] || y && linked[i - N])) continue;
    h.x = x; h.y = y;
    const v = happinessOf(h, null, city.tax, at);
    list.push([x, y, tintLevel(v), v]);
  }
  lotsHad = { city, rev: run.rev, list };
  return list;
}
// What the map is tinted with while a tool is in the hand: null, or the tiles [[x, y], …] of each colour of TINTS
// (render/render.js), the first of them the one that says "it does well here" for every tool; the same list until the city changes
let tintHad = {};
function tintOf(type) {
  if (type !== 'house') { const good = goodTiles(type); return good && (tintHad.good === good ? tintHad.tint : (tintHad = { good, tint: [good] }).tint); }
  const lots = homeLots();
  if (tintHad.lots === lots) return tintHad.tint;
  const tint = [[], [], [], []];
  for (const l of lots) tint[l[2]].push(l);
  return (tintHad = { lots, tint }).tint;
}
