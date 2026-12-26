'use strict';

// City Builder — repeatable cities for the performance and the cache checks: the same seed gives the same map, the same
// buildings and the same "random" numbers afterwards, in the browser and in Node. SOURCE is evaluated next to the game's
// logic (tools/perf-check.js in the page, tools/cache-check.js in a vm context) and defines perfCity(kind, seed):
//   'empty'       a new map with nothing on it
//   'town'        a few streets round the highway's end, ~60 buildings
//   'metropolis'  streets over the whole map but its edges, 500+ buildings of every kind, a third of them upgraded, 60 cars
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
  function build(kind, seed = 7) {
    seedRandom(seed * 31 + 5);
    newCity('medium', seed);
    city.name = 'Perf City';
    if (kind === 'empty') { refreshStats(); return city; }
    city.cheatUnlockAll = true;
    city.money = 1e8;
    const hy = city.highwayY;
    if (kind === 'town') {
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
      city.milestone = 4;
    }
    updateLinks();
    for (const b of city.buildings) {
      if (b.type === 'house') { b.level = kind === 'town' ? randInt(1, 2) : randInt(1, 3); b.residents = Math.floor(HOUSE_CAPACITY[b.level] * rand(0.6, 1)); }
      else if (BUILDINGS[b.type].levels && Math.random() < 0.33) b.up = b.id % 3 ? 1 : BUILDINGS[b.type].levels.length;
    }
    city.money = 50000;
    run.linksDirty = true;
    refreshStats();
    // the traffic at its full number
    for (let k = 0; k < 4000; k++) trafficUpdate(0.05);
    return city;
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
  build.seedRandom = seedRandom;
  build.disasters = false;
  return build;
})();
`;

module.exports = { SOURCE };
