'use strict';

// City Builder — repeatable cities for the performance and the cache checks: the same seed gives the same map, the same
// buildings and the same "random" numbers afterwards, in the browser and in Node. SOURCE is evaluated next to the game's
// logic (tools/perf-check.js in the page, tools/cache-check.js in a vm context) and defines perfCity(kind, seed):
//   'empty'       a new map with nothing on it
//   'town'        a few streets round the highway's end, ~60 buildings
//   'metropolis'  streets over the whole map but its edges, 500+ buildings of every kind, a third of them upgraded, 60 cars
//   'capital'     about 12 000 residents over both banks: every service at every level, crowded and not, towers, and all the
//                 looks of render/sprites-city.js. A look the game has no building for yet is there for the picture only:
//                 a stand-in in BUILDINGS (as in tools/look-sheet.js) with no price, upkeep, jobs, effect or road of its own,
//                 and the tower a house of level 4 that holds and expects what one of level 3 does. When a session gives
//                 the game the real thing, the stand-in steps aside and the capital has the real one
// It builds through the game's own functions (applyLine, placeBuilding), then fills and grows the houses at once.
// Disasters are off (monthDisasters does nothing) unless perfCity.disasters is set to true.

const SOURCE = `
var perfCity = (() => {
  // everything the game asks of chance comes from one seeded generator from now on
  function seedRandom(seed) { Math.random = seededRandom(seed); }
  const realDisasters = monthDisasters;
  monthDisasters = () => { if (perfCity.disasters) realDisasters(); };

  // streets every third row (two rows of lots between them) and an avenue every ninth column
  function streets(x0, y0, x1, y1) {
    const hy = city.highwayY;
    for (let y = hy % 3; y < MAP_SIZE; y += 3) if (y >= y0 && y <= y1) applyLine('road', lineTiles(x0, y, x1, y));
    for (let x = x0; x <= x1; x += 9) applyLine('road', lineTiles(x, y0, x, y1));
  }
  const free = (type, x, y) => placeCheck(type, x, y).ok;
  // puts n buildings of a kind at seeded places of the area, where they fit
  function scatter(type, n, x0, y0, x1, y1) {
    const list = [];
    for (let k = 0; k < 4000 && n > 0; k++) {
      const x = randInt(x0, x1), y = randInt(y0, y1);
      if (!free(type, x, y)) continue;
      const b = placeBuilding(type, x, y);
      if (b) { list.push(b); n--; }
    }
    return list;
  }
  // ---------- the capital ----------
  // the looks that wait for their session: type, size, how many levels more
  const STAND_INS = [['hall', 2, 2], ['clinic', 2, 1], ['office', 1, 2], ['harbour', 2, 1], ['hotel', 1, 1], ['amusement', 3, 0], ['zoo', 3, 0], ['tvTower', 1, 0], ['beach', 1, 0], ...(typeof T_YOUNG === 'undefined' ? [['sapling', 1, 0]] : [])];
  function standIns() {
    const nothing = (name) => ({ name, price: 0, upkeep: 0, unlock: 0, desc: '', standIn: true });
    for (const [type, size, more] of STAND_INS) if (!BUILDINGS[type]) {
      BUILDINGS[type] = Object.assign(nothing(type), { w: size, h: size });
      if (more) BUILDINGS[type].levels = [2, 3].slice(0, more).map((n) => nothing(type + n));
    }
    if (BUILDINGS.factory.levels.length < 2) BUILDINGS.factory.levels.push({ name: 'factory3', price: 0, unlock: 0, desc: '', smoke: '', standIn: true });
    if (!HOUSE_CAPACITY[4]) { build.towers = false; HOUSE_CAPACITY[4] = HOUSE_CAPACITY[3]; HOUSE_EXPECTS[4] = HOUSE_EXPECTS[3]; }
    makeLevels();
  }
  function capital() {
    standIns();
    const A = [1, 1, 46, 46], hy = city.highwayY;
    // the big lots before the streets are drawn round them; a building the city may have only once stands once, at its last level
    const field = (type, from, step) => { for (let x = from; x > 1 && x < 44; x += step) for (let y = 3; y < 38; y++) if (free(type, x, y)) return placeBuilding(type, x, y); return null; };
    const planes = [field('airport', 3, 1), field('airport', 43, -1)].filter(Boolean);
    planes.forEach((b, k) => { b.up = BUILDINGS.airport.one ? 1 : k; });
    // the Central Station (session G3); the World Fair with its six halls, and the square with small houses round it (session G2)
    // (the station stands between two streets, in the middle, where the cases look)
    if (BUILDINGS.station) for (let x = 20, done = false; x < 40 && !done; x++) for (let y = 18; y < 32 && !done; y++) if ((y - hy + 48) % 3 === 1 && free('station', x, y)) done = !!placeBuilding('station', x, y);
    const fair = typeof FAIR_HALLS === 'undefined' ? null : field('worldFair', 8, 1);
    if (fair) { fair.halls = FAIR_HALLS.map((h) => h.id); fair.up = 6; }
    const big = [...scatter('stadium', 4, ...A), ...scatter('amusement', 1, ...A), ...scatter('zoo', 1, ...A)];
    big.forEach((b, k) => { if (b.type === 'stadium') b.up = k % 2; });
    streets(...A);
    // each kind in all its levels, turn by turn
    const every = (type, n) => scatter(type, n, ...A).forEach((b, k) => { b.up = k % LEVELS[type].length; });
    every('school', 18); every('factory', 36); every('fireStation', 8); scatter('hall', 1, ...A).forEach((b) => { b.up = 2; }); every('clinic', 4); every('harbour', 4);
    every('shop', 42); every('park', 54); every('office', 18); every('hotel', 8); every('tvTower', 1);
    if (fair) scatter('oldTown', 1, ...A);
    // what stands by the water or grows by itself: next to a road, so that no sign hangs over it
    const byRoad = (type, n, fits) => {
      for (let y = 1; y < MAP_SIZE - 1; y++) for (let x = 1; x < MAP_SIZE - 1 && n > 0; x++)
        if (!((x * 7 + y * 5) % 3) && free(type, x, y) && fits(x, y) && DIRS.some(([dx, dy]) => isRoad(x + dx, y + dy))) { const b = placeBuilding(type, x, y); if (b) { b.variant = n; n--; } }
    };
    const water = (x, y) => inMap(x, y) && city.terrain[idx(x, y)] === T_WATER;
    byRoad('beach', 12, nextToWater);
    for (const b of city.buildings) if (b.type === 'beach') b.variant = DIRS.reduce((m, [dx, dy], k) => m + (water(b.x + dx, b.y + dy) ? 1 << k : 0), 0) + 16 * (b.id % 2);
    byRoad('embankment', 12, nextToWater);
    if (typeof T_YOUNG === 'undefined') byRoad('sapling', 9, () => true);
    else for (let y = 1, n = 9; y < MAP_SIZE - 1; y++) for (let x = 1; x < MAP_SIZE - 1 && n > 0; x++) if (!((x * 7 + y * 5) % 3) && city.terrain[idx(x, y)] === T_GRASS && DIRS.some(([dx, dy]) => isRoad(x + dx, y + dy)) && applyLine('trees', [[x, y]])) n--;
    scatter('house', 420, ...A);
    city.milestone = MILESTONES.length - 1;
  }

  function build(kind, seed = 7) {
    seedRandom(seed * 31 + 5);
    newCity('medium', seed);
    city.name = 'Perf City';
    if (kind === 'empty') { refreshStats(); return city; }
    city.cheatUnlockAll = true;
    city.money = 1e8;
    const hy = city.highwayY;
    if (kind === 'capital') capital();
    else if (kind === 'town') {
      streets(6, hy - 6, 20, hy + 6);
      const A = [6, hy - 6, 20, hy + 6];
      scatter('factory', 3, ...A); scatter('fireStation', 1, ...A); scatter('school', 1, ...A);
      scatter('park', 5, ...A); scatter('shop', 10, ...A); scatter('house', 40, ...A);
      city.milestone = 2;
    } else {
      const A = [2, 3, 44, 44];
      // the airport needs a field of its own: 4 x 8 before the streets are drawn round it
      for (let y = 4, done = false; y < 36 && !done; y++) for (let x = 3; x < 40 && !done; x++) if (free('airport', x, y)) { placeBuilding('airport', x, y); done = true; }
      scatter('stadium', 3, ...A);
      streets(...A);
      scatter('factory', 26, ...A); scatter('fireStation', 6, ...A); scatter('school', 9, ...A);
      scatter('park', 60, ...A); scatter('shop', 70, ...A); scatter('embankment', 15, ...A);
      scatter('house', 520, ...A);
      city.milestone = MILESTONES.findIndex((m) => m.id === 'metropolis');
    }
    updateLinks();
    for (const b of city.buildings) {
      if (kind === 'capital') { if (b.type === 'house') { b.level = b.id % 12 === 0 ? 1 : b.id % 6 === 1 ? 2 : b.id % 5 === 0 ? 4 : 3; b.residents = Math.floor(HOUSE_CAPACITY[b.level] * rand(0.85, 1)); } }
      else if (b.type === 'house') { b.level = kind === 'town' ? randInt(1, 2) : randInt(1, 3); b.residents = Math.floor(HOUSE_CAPACITY[b.level] * rand(0.6, 1)); }
      else if (BUILDINGS[b.type].levels && Math.random() < 0.33) b.up = b.id % 3 ? 1 : BUILDINGS[b.type].levels.length;
    }
    city.money = 50000;
    run.linksDirty = true;
    refreshStats();
    // its people settled: the unhappiest have left, and the figures of the last months are there
    if (kind === 'capital') { for (let k = 0; k < 5; k++) monthStep(); city.money = 50000; refreshStats(); }
    // the traffic at its full number
    for (let k = 0; k < 4000; k++) trafficUpdate(0.05);
    return city;
  }
  // the capital without the stand-ins, for a save that the game as it is can open: a building of the game in the place of each
  function plain() {
    for (const b of city.buildings) {
      if (b.type === 'house') { if (b.level === 4 && build.towers === false) b.level = 3; continue; }
      if (BUILDINGS[b.type].standIn) { b.up = b.id % 2; b.type = ['', 'shop', 'school', 'stadium'][BUILDINGS[b.type].w]; } else while (def(b).standIn) b.up--;
    }
    run.happyDirty = true;
    refreshStats();
  }
  // what the city's numbers are now: one line that must not change when only the speed of the code does
  function digest() {
    let h = 0;
    const mix = (v) => { h = Math.imul(h ^ (v | 0), 16777619) >>> 0; };
    for (const b of city.buildings) { mix(b.id); mix(b.level); mix(b.residents); mix(Math.round(b.happy * 100)); mix(b.workers); mix(b.damaged ? 1 : 0); mix(b.ruin ? 1 : 0); mix(b.connected ? 1 : 0); mix(b.up); }
    const st = city.stats;
    return { month: city.month, money: Math.round(city.money), population: st.population, jobs: st.jobs, employed: st.employed, income: st.income, expense: st.expense,
      buildings: city.buildings.length, title: city.milestone, happy: h.toString(16) };
  }
  build.digest = digest;
  build.plain = plain;
  build.seedRandom = seedRandom;
  build.disasters = false;
  return build;
})();
`;

module.exports = { SOURCE };
