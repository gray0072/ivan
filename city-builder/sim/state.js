'use strict';

// City Builder — the shared state of the logic, declared once. `city` is everything that is saved
// (core/storage.js); `run` is what is rebuilt from it on load (the tile → building index, the
// connected roads) plus what lives only while the page is open (game speed, trucks, cars, planes).
// Every sim/ file reads and changes these; render/ and ui/ only read them.

const T_GRASS = 0, T_WATER = 1, T_FOREST = 2, T_YOUNG = 3;   // T_YOUNG: a tree the player planted, not grown yet

// city = {
//   name, seed, difficulty, mapKind (one of MAP_KINDS: what the land is like), money, tax, month (whole months since the start), tick (s into the month),
//   rules (RULES_VERSION it was started under; a city without it is older and sets no records),
//   terrain: Uint8Array (T_*), road: Uint8Array (1 = road / bridge), highwayY,
//   buildings: [{ id, type, x, y, level, residents, workers, happy, happyMonths, sadMonths,
//                 damaged, fire (s burning, 0 = none), ruin, connected, variant, up (how many levels it was given: 0, 1, 2 …),
//                 and only when they mean something (absent = no): closed (no upkeep, no work, no effect), openedAt (the
//                 month it was opened again), builtAt (the month it was built: until its end it can be undone), cut, dug (the
//                 forest tiles cut and the young trees dug up for it, for the undo), was (a burnt house's level), away and awayTill (its residents
//                 who wait for the repair, and the month they stop waiting), wet (damaged by a flood),
//                 mends (saved from a fire: the month in which the firefighters have mended it), calm (its fire is not told of),
//                 safe (a project of the title: it does not burn before this month), boxed ($ the residents' box paid of it while the title is
//                 not won), gone (what made room for it: [{ b, cost }], for the undo), halls (the World Fair: its open halls, up is their
//                 number) and fresh (those opened this month: sim/fair.js) }],
//   planted (the young trees: [[tile, the month it was planted]], or absent), floodNext (a flood that is announced: { month, reach }, or absent),
//   burnt (the months in which a building burned down, of the last twelve), firesTold (the month a fire in a station's cover was last told of),
//   safeFrom (the month of the last loss by fire or flood, 0: none), stars (those it holds, from the Metropolis on: sim/stars.js),
//   nextId, milestone (index into MILESTONES), titledAt (the month of each title it won), goal (the project the player saves
//   for: { type, up }, or absent: sim/titles.js), trains ('day': the station's people come for the day; absent: they move in), box ($ the residents have put by for it, or absent) and boxTold (the title in which that was
//   told), cheated, debtMonths (in debt with a month that loses money), stepsDone (the first steps are over),
//   rescues (how often the region helped), helpUntil (the month its news is forgotten), helped (what the last rescue
//   did, for its card), pops (the residents at the last month ends), emptyMonths, stalled (for how many month ends the city has stood still, or absent), told (trouble → { at: the month its card
//   opened by itself, on: it still goes on }),
//   stats: { population, jobs, workforce, employed, unemployment, draw (newcomers a month as things stand),
//            everyHouse (points of happiness for every house: the TV tower), festHappy (… by a festival), turnedAway (people who found no home last month), thin (only the highway's own share comes), income, expense, taxRes, taxBiz, earnHarbour, earnHotels, earnTrains (the station's people of the day), earnFestival,
//            upkeepRoads, upkeepBuildings, halls (what the halls of the World Fair show, or null), square (the newcomers of the Old Town Square) },
//   flood: null | { reach, level, phase: 'rise' | 'hold' | 'fall', t, dist: Int8Array }
// }
let city = null;

const run = {
  speed: 1,                                       // index into SPEEDS
  occ: new Int32Array(MAP_SIZE * MAP_SIZE),       // building id on each tile, 0 = none
  byId: new Map(),
  linked: new Uint8Array(MAP_SIZE * MAP_SIZE),    // road tiles connected to the highway
  // What makes the caches dirty (SPEC.md › Performance). A change of the city sets one of the first three;
  // refreshStats() (sim/city.js) is the one place that takes them back, and it counts `rev` up.
  linksDirty: true,                               // roads, buildings or trees were built or removed: `linked`, then all below
  happyDirty: true,                               // a building's state, a level or the tax changed: the houses' happiness, then the stats
  statsDirty: true,                               // only who works changed (a fire jumped): the stats
  rev: 0,                                         // goes up when the city looks different or has other numbers: the map and the HUD follow it
  trucks: [],                                     // fire trucks and helicopters on the way: { kind, station, target, state, t, … }
  cars: [],                                       // decorative traffic
  planes: [],                                     // decorative planes at the airports
  time: 0                                         // game seconds since the page opened (animations)
};

function idx(x, y) { return y * MAP_SIZE + x; }
function inMap(x, y) { return x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE; }
function buildingAt(x, y) { return inMap(x, y) ? run.byId.get(run.occ[idx(x, y)]) || null : null; }
function isRoad(x, y) { return inMap(x, y) && city.road[idx(x, y)] === 1; }
// a building's numbers by its level: LEVELS[type][0] is its first version, each next one the numbers before it with what
// that level changes put over them (the price is the whole price paid, so a repair costs half of it)
const LEVELS = {};
function makeLevels() {
  for (const t in BUILDINGS) {
    const list = LEVELS[t] = [BUILDINGS[t]];
    for (const l of BUILDINGS[t].levels || []) { const d = list[list.length - 1]; list.push(Object.assign({}, d, l, { price: d.price + l.price })); }
  }
}
makeLevels();
function def(b) { return LEVELS[b.type][b.up || 0]; }
// the level a building can be given next, as data/buildings.js has it (price: this step's), or null
function nextLevelOf(b) { return (BUILDINGS[b.type].levels || [])[b.up || 0] || null; }

// rebuilds the tile index from the building list (after a load or a new map)
function reindex() {
  run.occ.fill(0);
  run.byId.clear();
  for (const b of city.buildings) {
    run.byId.set(b.id, b);
    const d = def(b);
    for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) run.occ[idx(x, y)] = b.id;
  }
  run.linksDirty = true;
  run.happyDirty = true;
  run.trucks = [];
  run.cars = [];
  run.planes = [];
}

function unlocked(type) {
  const d = BUILDINGS[type] || TOOL_INFO[type];
  return !!d && (city.cheatUnlockAll || d.unlock <= city.milestone);
}
// may a level (nextLevelOf) be bought in a city of this title?
function levelOpen(l) { return !!l && (!!city.cheatUnlockAll || l.unlock <= city.milestone); }
