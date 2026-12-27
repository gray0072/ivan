'use strict';

// City Builder — the game's logic for the Node tools: constants.js, the data tables, the core files that need no DOM
// and every sim/ file, in the order index.html loads them, in one `vm` context with an in-memory localStorage and a
// seeded Math.random (so a run repeats). The list is read from index.html: a new data/ or sim/ file is picked up by
// itself. The top-level consts and lets (city, run, BUILDINGS …) are shared by every script of the context, as in the
// page; reach them with ctx.run('city.money') or through ctx.api (the functions and tables the tools use, `city` and
// `run` as getters).
//
//   const ctx = require('./sim-load')();
//   ctx.seed(7);                                   // Math.random of the game repeats from here
//   ctx.api.newCity('medium', 7);
//   ctx.api.applyLine('road', ctx.api.lineTiles(7, ctx.api.city.highwayY, 20, ctx.api.city.highwayY));
//   for (let i = 0; i < 40; i++) ctx.api.cityUpdate(0.25);   // one month
//
//   require('./sim-load')({ set: { TAX_PER_RESIDENT: 20 }, eval: 'BUILDINGS.park.upkeep = 15' })   // a what-if
//
// Used by tools/bot.js.

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');

// what the logic needs: no drawing, no DOM, no sound, no language tables
const WANTED = (f) => f === 'constants.js' || /^sim\//.test(f) || /^core\/(utils|events|storage)\.js$/.test(f) ||
  (/^data\//.test(f) && !/^data\/(lang-|icons)/.test(f));

function files() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const out = [];
  for (const m of html.matchAll(/<script src="([^"?]+)/g)) if (WANTED(m[1])) out.push(m[1]);
  return out;
}

// the names the tools reach through ctx.api (a name the game does not have is left out)
const API = ['MAP_SIZE', 'T_GRASS', 'T_WATER', 'T_FOREST', 'BUILDINGS', 'LEVELS', 'MILESTONES', 'DIFFICULTY', 'DIFFICULTY_ORDER',
  'HOUSE_CAPACITY', 'WORKER_SHARE', 'MONTH_SECONDS', 'TAX_DEFAULT', 'TAX_MAX', 'TAX_PER_RESIDENT', 'TAX_PER_WORKER', 'HAPPY_TAX',
  'HAPPY_BASE', 'DRAW_JOBS_PER', 'DRAW_JOBS_MAX', 'DRAW_HAPPY_PER', 'GROW_AT', 'GROW_AFTER', 'MOVE_IN_HAPPINESS', 'ROAD_PRICE', 'BRIDGE_PRICE', 'FOREST_CLEAR_PRICE', 'BULLDOZE_PRICE', 'HIGHWAY_LEN',
  'GameEvents', 'Storage', 'newCity', 'reindex', 'def', 'idx', 'inMap', 'isRoad', 'buildingAt', 'unlocked', 'nextLevelOf', 'levelOpen', 'crowdOf', 'crowdLoss', 'crowdSigns', 'visitorsAt', 'worstCause', 'HOUSE_TOP', 'HOUSE_EXPECTS',
  'placeCheck', 'placeBuilding', 'lineTiles', 'linePlan', 'applyLine', 'upgradeCheck', 'upgrade', 'repair', 'repairAll', 'repairAllCost',
  'damagedBuildings', 'demolish', 'demolishCost', 'removeBuilding', 'isFlooded', 'updateLinks', 'roadsAround', 'refreshStats', 'updateEffects', 'effectMaps', 'houseHappiness',
  'coveringStation', 'coveringStations', 'isWorking', 'jobsOf', 'cityDraw', 'averageHappiness', 'freeHomes', 'homesShort', 'UNHAPPY_CITY', 'monthStep', 'cityUpdate', 'cityDate', 'trafficUpdate',
  'startFire', 'startFlood', 'burnDown', 'troubles', 'wayOut', 'takeWay', 'whatIf', 'moneyAt', 'debtAllowed', 'waitMonths', 'homesInReach', 'highwayShare', 'recount', 'ruins', 'rebuild', 'rebuildCost', 'affordable',
  'closeBuilding', 'openBuilding', 'openCost', 'upkeepOf', 'canClose', 'moveCheck', 'moveBlocked', 'moveCost', 'moveBuilding', 'isNew', 'floodDist', 'happinessOf', 'RETURN_MONTHS', 'LOSS_MONTHS', 'REOPEN_MONTHS',
  'BLOCK_LEVEL', 'TOWER_LEVEL', 'TOWER_MONTHS', 'towerMap', 'towerQueue', 'blocksBefore', 'placeLetsGrow', 'wantsHappy', 'towersAt', 'towersOf', 'hospitalNear', 'landLeft', 'outOfRoom',
  'distToRect', 'seededRandom', 'nextTitle', 'needsOf', 'needMet', 'projectDone', 'titleReached', 'projects', 'projectState', 'savingFor', 'setGoal', 'bestLot', 'hasLot', 'taken', 'standing', 'monthBalance',
  'earners', 'earnings', 'earnsMore', 'earnsLess', 'earnsOf', 'savedBy', 'sightsOf', 'guestsOf', 'desksOf', 'desksAt', 'schoolFor', 'goodTiles', 'onShore', 'FOREST_SIGHT',     // E1
  'WISHES', 'wishMonth', 'askWish', 'wishMet', 'wishDraw', 'wishState', 'wishText', 'wishSpot',     // W1
  'T_YOUNG', 'MAP_KINDS', 'kindFor', 'generateMap', 'updateNature', 'byWater', 'treesNear', 'treesRound', 'treesLost', 'forestTiles', 'waterSides', 'lotHappiness', 'homeLots', 'tintLevel', 'inDanger', 'announceFlood', 'floodable', 'reachesBuilding',
  'NATURE_WATER', 'NATURE_TREES', 'NATURE_TREES_MIN', 'NATURE_WATER_REACH', 'TREE_PRICE', 'TREE_GROWS', 'nextToWater', 'countTroubles',     // S3
  'canBurn', 'touching', 'disastersUpdate', 'isProtected', 'unprotected', 'fireChance', 'fireStations', 'saveFromFire', 'mendSaved', 'FIRE_MEND_MONTHS',     // S5
  'FESTIVALS', 'FEST_MONTHS', 'FEST_REST', 'holdFestival', 'festivalStop', 'festivalNow', 'festivalPrice', 'festivalDraw', 'festivalAt', 'festivalNext', 'festivalReady',     // F1
  'STARS', 'STAR_TITLE', 'STAR_HAPPY', 'STAR_TREES', 'STAR_SAFE_MONTHS', 'STAR_RICH_TAX', 'STAR_TOLD_AGAIN', 'starsOpen', 'starStates', 'nextStar', 'starMonth',     // S6
  'FAIR_HALLS', 'FAIR_PRICES', 'HALL_LEAST', 'HALL_MOST', 'SQUARE_REACH', 'SQUARE_PER', 'SQUARE_MOST', 'BOX_EACH', 'hallDraw', 'hallOf', 'hallsOf', 'hallsLeft', 'hallCheck', 'hallPrice', 'openHall', 'undoHall', 'freshHall', 'fairDraw', 'squareHomes', 'squareDraw', 'heldLow', 'lowMap', 'nearBank', 'hasOtherBank',
  'boxEach', 'boxMost', 'boxShare', 'boxBack', 'boxMonth', 'clearingFor', 'clearCheck', 'placeCleared', 'stallNow', 'stallShown', 'emptyBox',     // G2
  'TRAIN_JOBS_PER', 'TRAIN_PEOPLE_MOST', 'TRAIN_PAYS', 'TRAIN_JOBS_MOST', 'trainsFor', 'trainPeople', 'trainPay', 'trainDraw', 'trainMoney', 'turnTrains', 'freeJobs', 'festivalPays', 'festivalHappy', 'festivalKind', 'taxStep', 'homesHeld', 'taxKeepsPeople', 'upgradeList', 'sortUpgrades', 'anyUpgrade', 'upgradeWait', 'uniMap'];     // G3

// opts.set: { NAME: value } replaces top-level numbers of constants.js before it runs ("what if DRAW_BASE were 4");
// opts.eval: a line of JS run in the context after loading, for the tables ("BUILDINGS.park.upkeep = 15;
// DIFFICULTY.hard.startMoney = 5000"). Nothing is written to the game's files.
function load(opts = {}) {
  const store = {};
  const ctx = {
    console,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    }
  };
  vm.createContext(ctx);
  const list = files();
  for (const f of list) {
    let text = fs.readFileSync(path.join(root, f), 'utf8');
    if (f === 'constants.js') for (const name in opts.set || {}) {
      const re = new RegExp('^(const ' + name + ' = )[^;]+;', 'm');
      if (!re.test(text)) throw new Error('constants.js has no "const ' + name + ' = …;"');
      text = text.replace(re, '$1' + opts.set[name] + ';');
    }
    vm.runInContext(text, ctx, { filename: f });
  }
  ctx.run = (code) => vm.runInContext(code, ctx);
  if (opts.eval) {
    ctx.run(opts.eval);
    ctx.run('makeLevels()');      // the levels' numbers are made from BUILDINGS when sim/state.js loads: make them again
  }
  ctx.files = list;
  // Math.random of the context becomes a seeded generator; the game's own maps are seeded by newCity's seed
  ctx.seed = (s) => { ctx.run('Math.random = seededRandom(' + ((s >>> 0) * 2654435761 % 4294967296) + ')'); };
  ctx.seed(1);
  const have = API.filter((n) => ctx.run('typeof ' + n) !== 'undefined');
  ctx.api = ctx.run('({ get city() { return city; }, get run() { return run; }, ' + have.join(', ') + ' })');
  return ctx;
}

// E1, for the checks: a harbour on the shore lot nearest to a linked road, with the new road it needs; null: there is no way to one
function placeHarbour(g) {
  const N = g.MAP_SIZE, d = g.BUILDINGS.harbour, from = new Map(), queue = [];
  g.updateLinks();
  const free = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !g.isRoad(x, y) && g.placeCheck('house', x, y).ok;
  for (let i = 0; i < N * N; i++) if (g.run.linked[i]) { from.set(i, -1); queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % N, y = (i / N) | 0, path = [];
    for (let k = i; from.get(k) !== -1; k = from.get(k)) path.unshift([k % N, (k / N) | 0]);
    for (const [lx, ly] of [[x + 1, y], [x + 1, y - 1], [x - 2, y], [x - 2, y - 1], [x, y + 1], [x - 1, y + 1], [x, y - 2], [x - 1, y - 2]]) {
      if (!g.placeCheck('harbour', lx, ly).ok || path.some(([px, py]) => px >= lx && px < lx + d.w && py >= ly && py < ly + d.h)) continue;
      if (path.length) g.applyLine('road', path);
      const b = g.placeBuilding('harbour', lx, ly);
      g.updateLinks();
      return b;
    }
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (free(nx, ny) && !from.has(ny * N + nx)) { from.set(ny * N + nx, i); queue.push(ny * N + nx); }
  }
  return null;
}

module.exports = load;
module.exports.placeHarbour = placeHarbour;
module.exports.root = root;
module.exports.files = files;
