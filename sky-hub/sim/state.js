'use strict';

// Sky Hub — the shared state of the logic, declared once (like city-builder's `city` / `run`). `game` is everything
// that is saved (core/storage.js packs its byte arrays); `run` is rebuilt from it on load (the tile → building index,
// the runways' zones, what is linked to a runway or the highway, the noise) plus what lives only while the page is open
// (the speed, the night's timer). Every sim/ file reads and changes these; render/ and ui/ only read them and call
// sim/actions.js to change anything. The full shape is in spec/code.md.
//
// game = {
//   v, country, site, seed, difficulty, name, code,
//   W, H,                                   // the map in tiles
//   terrain, elev, dens, owned, layer,      // Uint8Array W × H: T_* kind; height 0..3 (hills, mountains); town house
//                                           // density 0..100; 1 = the airport's land; L_* tile layer
//   towns: [{ x, y, r, main }], plot: { x, y, w, h, axis, frame, pw, ph }, wind: { rose: [8], main },
//   money, month (played months since the start, 0 = March of year 1), clock (minutes into the day), phase 'day' | 'night',
//   rank (1..6), paxYear, cheated,
//   buildings: [{ id, type, x, y, w, h, dir, variant, value, build, up, kind?, size?, axis?, len?,
//                 desks?: { counters, lanes, booths, size }, shops?: [brand id | null] }], nextId,
//   finance: { cur: { in: {}, out: {} }, history: [{ month, in, out, money }] },
//   — session 2 (migrateGame adds them to an older save) —
//   charges: { dom, intl, lcc: 'low' | 'normal' | 'high' }, airlines: { id: { flights, type, mood, since, low, disc ({ share, until, bonus }), owed (flights a deal promised that the demand has not yet taken), term,
//   fallback } }, offer, offerNext, offersMade, declined: { id: month }, loan, meters: { airlines, passengers, … },
//   stats: { firstFlight, paxMonths: [the last 12 months' passengers], shortHist: [the last 12 nights' bottlenecks [res, term]] }, domains: { domain: level },
//   day: the played day (sim/month.js Day.begin: flights, stands, terminals' queues, runway slots, tasks, its stats),
//   — session 3 —
//   people: the departments, chiefs and their candidates, the unions' talks, a strike (sim/people.js People.fresh),
//   systems: { domain: { since, drill, fails, downMin, how, last } } for the services at level 2–3 (sim/systems.js; round 7 · Л: `last` { m, t } the last stop, absent in an old save)
//   — session 4 —
//   uid (the checkpoints' game), snowCover 0..1 (the ground's snow), events (sim/events.js), asks (sim/asks.js), debt
//   { months, max } (sim/debt.js), safety { closed, risks, airprox } (sim/meters.js), over (bankrupt) | null,
//   stats.ranks { n: { month, played, cheat } }, stats.played (real seconds), stats.types { type: departures },
//   stats.finale; day.wx (the day's weather), day.ev (its event)
//   — round 7 · group B —
//   ui: { hintsSeen: { id: 1 } (the stage hints this game has shown, ui/hints.js; null in an older save: the device's list is taken once),
//         tucked: [ask id] (the owner's asks folded away to their chip, ui/asks.js),
//         whySeen: { tool id: 1 } (round 7 · Д+Е: the build tools whose "Why and when" the player has read, folded since; ui/buildinfo.js),
//         passed: { advice id: n } (round 7 · Д+Е: how many visits of Development an advice was shown and not taken; from ADVICE_PASS_MAX it is folded, ui/development.js),
//         servicesSeen: true once the 👷 Services screen was opened (round 7 · group В: its HUD button glows until then; absent = not yet, ui/services.js) }
//         — kept for the screens, the sim never reads it
// }
let game = null;

const run = {
  W: 0, H: 0,
  speed: SPEED_DEFAULT,           // index into SPEEDS
  speedBack: null,                // (round 9) the speed a task in the tray slowed down from: it comes back once the tray is empty (Month.speedBackCheck; not saved)
  pace: 'empty',                  // 'busy' | 'idle' | 'empty' (HOUR_SECONDS), set by sim/pace.js every frame of the day
  paceWhy: 'empty',               // why (PACE_WHY of sim/pace.js)
  busyUntil: 0,                   // the game minute the busy pace lingers to after the tray empties
  dayAcc: 0,                      // game minutes of the day not yet stepped (sim/month.js steps DAY_STEP at a time)
  terrainV: 0,                    // bumped when the terrain changes (hills levelled, water filled, houses bought): the reach and movements caches follow (not saved)
  netVersion: 0,                  // bumped whenever the links are recomputed: the taxi paths and stands are worked out again
  frac: {},                       // the fractions of small money flows not yet booked (sim/finance.js flow)
  vehicles: [],                   // the apron vehicles out now (sim/turnaround.js Vehicles; not saved)
  vehicleId: 0,
  moveTonight: null,              // the id of a runway or terminal the player will move at the night (the card's "Move tonight"; not saved)
  hold: false,                    // the UI's tool, ghost or drag is in hand (ui/placing.js): the clock waits while the airport cannot work yet (Month.held; not saved)
  holdOff: false,                 // the player pressed a speed or Space: the clock goes on even with a tool in hand, until another tool is picked (Month.hand, toolPicked; not saved)
  startHold: false,               // a new game waits, paused, for its first tool (game.js holdStart): the pace chip says so (not saved)
  nightLeft: 0,                   // real seconds (at 1×) of the night still to show; 0 = day
  occ: null,                      // Int32Array: building id on each tile, 0 = none (a terminal covers its whole plot)
  byId: new Map(),
  strip: null,                    // Uint8Array: how many runways' safety strips cover the tile
  approach: null,                 // Uint8Array: how many runways' approach zones cover the tile
  taxiLinked: null,               // Uint8Array: taxiway / apron tiles linked to a runway
  roadLinked: null,               // Uint8Array: road tiles linked to the highway (and the highway itself)
  noise: null,                    // Float32Array 0..1: the runways' noise footprints
  zonesDirty: true,               // a runway changed: recompute strip / approach / noise
  linksDirty: true                // a layer or a building changed: recompute the links
};

function idx(x, y) { return y * game.W + x; }
function inMap(x, y) { return x >= 0 && y >= 0 && x < game.W && y < game.H; }

// the site as a country has it (SITE_VARIANTS of data/sites.js put over SITES)
function siteDef(country, site) {
  const base = SITES[site], v = SITE_VARIANTS[country + '.' + site];
  if (!v) return base;
  return Object.assign({}, base, v, { gen: Object.assign({}, base.gen, v.gen || {}) });
}
function countryDef() { return COUNTRIES[game.country]; }
function curSite() { return siteDef(game.country, game.site); }
function diff() { return DIFFICULTY[game.difficulty] || DIFFICULTY.medium; }

// × every building's price here: the country's price level and the site's (an island's) building cost
function priceMul() { return countryDef().price * curSite().buildMul; }
// what a tile of land costs to buy
function landPrice(x, y) {
  const p = curSite().landPrice * countryDef().price;
  return Math.round(game.terrain[idx(x, y)] === T_WATER ? p * LAND_WATER_SHARE : p);
}

function bDef(b) { return BUILDINGS[b.type]; }
// "Runway 2 500 m" in the current language (a tr() of it again leaves it as it is)
function runwayName(len) { return tr('Runway {len} m', { len: fmtNum(len) }).replace(/ (\S+)$/, ' $1'); }   // the unit stays with its number on a narrow tile
function terminalDef(b) { return TERMINALS[b.kind][b.size]; }
// the building's English name (the UI passes it through tr()); a runway's comes translated already, its length a param
function bName(b) {
  if (b.type === 'terminal') return TERMINALS[b.kind][b.size].name;
  if (b.type === 'runway') return runwayName(b.len);
  return bDef(b).name;
}
// (round 7 · Д+Е, rule 6: "the terminal's number when there are more of one kind") a terminal's number among the working terminals of its kind and
// size, by the order they were built: '#2' when more than one of them stands, '' otherwise (and for every other building)
function bNumber(b) {
  if (!b || b.type !== 'terminal' || typeof Terminal === 'undefined') return '';
  const same = Terminal.list().filter((t) => t.kind === b.kind && t.size === b.size).sort((p, q) => p.id - q.id);
  const i = same.indexOf(b);
  return same.length > 1 && i >= 0 ? '#' + (i + 1) : '';
}
// the building's name as the player reads it, translated, with its number: "Small domestic terminal #2" — every mention of a terminal (its card,
// the advice, Development, the news, the asks, the load lines, the airlines) goes through it, so the numbers agree everywhere
function bTitle(b) {
  const n = bNumber(b);
  return tr(bName(b)) + (n ? ' ' + n : '');
}
function buildingAt(x, y) { return inMap(x, y) ? run.byId.get(run.occ[idx(x, y)]) || null : null; }
function nextId() { return game.nextId++; }

// a footprint's size in tiles: { w, h } — a runway by its length and axis, a terminal by its kind's plot, an oriented
// building with w and h swapped at dir 1 and 3 (contracts § 1)
function footprint(type, o) {
  o = o || {};
  if (type === 'runway') { const n = RUNWAY_TILES[o.len]; return o.axis === 'y' ? { w: 1, h: n } : { w: n, h: 1 }; }
  if (type === 'tunnel') { const n = (o.len || 1) + 2; return o.axis === 'y' ? { w: 1, h: n } : { w: n, h: 1 }; }
  const d = type === 'terminal' ? TERMINAL_KINDS[o.kind].plot : BUILDINGS[type];
  const swap = (o.dir === 1 || o.dir === 3) && (type === 'terminal' || BUILDINGS[type].oriented);
  return swap ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

// every tile of a building: fn(x, y, i) — a road tunnel's two ends only: the tiles between them are under the ground, free for anything
function eachTile(b, fn) {
  if (b.type === 'tunnel') { for (const e of tunnelEnds(b)) fn(e.x, e.y, idx(e.x, e.y)); return; }
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) fn(x, y, idx(x, y));
}
// a road tunnel's ends: [{ x, y, ox, oy, dx, dy }] — the end's tile, the tile just outside it along the axis (where its road comes
// in: the only side a road joins it) and the step (dx, dy) from the end inwards, under the ground. b: a tunnel or a footprint
// { x, y, axis, len }
function tunnelEnds(b) {
  const ax = b.axis === 'y' ? 0 : 1, ay = 1 - ax, n = (b.len || 1) + 1;
  return [
    { x: b.x, y: b.y, ox: b.x - ax, oy: b.y - ay, dx: ax, dy: ay },
    { x: b.x + n * ax, y: b.y + n * ay, ox: b.x + (n + 1) * ax, oy: b.y + (n + 1) * ay, dx: -ax, dy: -ay }
  ];
}
// the tiles under the ground between a tunnel's ends, as [x, y]
function tunnelUnder(b) {
  const ax = b.axis === 'y' ? 0 : 1, ay = 1 - ax, out = [];
  for (let k = 1; k <= (b.len || 1); k++) out.push([b.x + k * ax, b.y + k * ay]);
  return out;
}

// rebuilds the run's indexes from the game (a new game, a load)
function reindex() {
  const n = game.W * game.H;
  run.W = game.W; run.H = game.H;
  run.occ = new Int32Array(n);
  run.strip = new Uint8Array(n);
  run.approach = new Uint8Array(n);
  run.taxiLinked = new Uint8Array(n);
  run.roadLinked = new Uint8Array(n);
  run.noise = new Float32Array(n);
  run.byId.clear();
  for (const b of game.buildings) {
    run.byId.set(b.id, b);
    eachTile(b, (x, y, i) => { run.occ[i] = b.id; });
  }
  run.nightLeft = game.phase === 'night' ? NIGHT_SECONDS : 0;
  run.zonesDirty = true;
  run.linksDirty = true;
  run.dayAcc = 0;
  run.busyUntil = 0;
  run.moveTonight = null; run.hold = false; run.holdOff = false; run.startHold = false;
  run.frac = {};
  run.vehicles = [];
}

// playtest round 5: the invented airlines (AIRLINES_RETIRED) are gone; a save that still has one hands its place to the real
// airline of the same kind and home — its entry in game.airlines moves there (dropped when that one flies here already),
// its offer and its declined mark are cleared, the flights of its played day are flown under the real name
function retireAirlines(g) {
  const to = (id) => (AIRLINES[id] ? id : (AIRLINES_RETIRED[id] && AIRLINES[AIRLINES_RETIRED[id]] ? AIRLINES_RETIRED[id] : null));
  for (const id of Object.keys(g.airlines)) {
    if (AIRLINES[id]) continue;
    const al = g.airlines[id], t = to(id);
    delete g.airlines[id];
    if (t && !g.airlines[t]) g.airlines[t] = al;
  }
  for (const id of Object.keys(g.declined)) if (!AIRLINES[id]) delete g.declined[id];
  if (g.offer && !AIRLINES[g.offer.airline]) g.offer = null;
  if (g.day && g.day.flights) {
    g.day.flights = g.day.flights.filter((f) => to(f.al));
    for (const f of g.day.flights) f.al = to(f.al);
  }
}

// the fields of sessions 2 and 3 on a game that lacks them (a new game, a session 1 or 2 save)
function migrateGame(g) {
  if (!g.charges) g.charges = { dom: 'normal', intl: 'normal', lcc: 'normal' };
  if (!g.airlines) g.airlines = {};
  if (g.offer === undefined) g.offer = null;
  if (g.offerNext === undefined) g.offerNext = 0;
  if (g.offersMade === undefined) g.offersMade = 0;
  if (!g.declined) g.declined = {};
  if (g.loan === undefined) g.loan = 0;
  if (!g.meters) g.meters = Object.assign({}, METERS_START);
  if (!g.stats) g.stats = { firstFlight: null, paxMonths: [] };
  if (!g.domains) g.domains = {};
  for (const k of Object.keys(DOMAINS)) if (!(g.domains[k] >= 0)) g.domains[k] = 0;
  if (g.day === undefined) g.day = null;
  // session 3
  if (!g.people) g.people = People.fresh();
  if (!g.systems) g.systems = {};
  if (!g.service) g.service = TechService.fresh();   // round 6 · group 8: the technical service
  if (!g.service.backup) g.service.backup = 0;        // round 7 · Л: the backup servers, none in an old save
  if (g.day) {
    for (const k of ['away', 'down', 'downMin']) if (!g.day[k]) g.day[k] = {};
    if (!g.day.sched) g.day.sched = [];
    if (!g.day.st.byDom) g.day.st.byDom = {};
  }
  for (const b of g.buildings) if (b.type === 'terminal' && !b.desks) Terminal.ensure(b);
  // session 4
  if (g.snowCover === undefined) g.snowCover = 0;
  if (!g.events) g.events = { next: 0, peak: null, log: [] };
  if (!g.asks) g.asks = { open: [], done: {} };
  if (!g.debt) g.debt = { months: 0, max: 0 };
  if (!g.safety) g.safety = { closed: null, risks: {}, airprox: 0 };
  if (g.over === undefined) g.over = null;
  if (!g.stats.paxMonths) g.stats.paxMonths = [];
  if (!g.stats.ranks) g.stats.ranks = {};
  if (!(g.stats.played >= 0)) g.stats.played = 0;
  if (!g.stats.types) g.stats.types = {};
  if (!(g.stats.dutyAvg >= 0)) g.stats.dutyAvg = g.stats.duty || 0;   // session 4 · A2: the duty officer's share, averaged
  if (!g.stats.hands) g.stats.hands = [];         // session 4 · A2: the tasks by who did them, a month each (sim/month.js)
  if (g.meters.safety === undefined) g.meters.safety = METERS_START.safety;
  if (g.meters.neighbours === undefined) g.meters.neighbours = METERS_START.neighbours;
  if (g.meters.green === undefined) g.meters.green = (g.rank || 1) >= GREEN_RANK ? GREEN_BASE : null;
  for (const b of g.buildings) if (b.type === 'runway' && b.since === undefined) b.since = 0;
  // round 8: a terminal's size opens only the middle of its airside edge to contact stands (Stands.edge); the stands an older save already has on
  // the rest stay open (b.edgeOld), so a game in progress loses none
  if (!g.edgeRule) {
    g.edgeRule = 1;
    const terms = g.buildings.filter((t) => t.type === 'terminal');
    for (const b of g.buildings) {
      if (!STAND_TYPES[b.type]) continue;
      for (const t of terms) {
        const on = [];
        for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { const p = Terminal.edgePos(t, x, y); if (p >= 0) on.push(p); }
        if (on.length && !on.every((p) => Terminal.edgeOpenAt(t, p, t.size))) b.edgeOld = true;
      }
    }
  }
  retireAirlines(g);                 // round 5
  Facing.migrate(g);                 // round 5 · group 3: the fuel farm gained a front
  return g;
}

// a new game: the map from the country, the site and the seed (sim/mapgen.js), the start budget of the difficulty
// (× the country's price level). opts = { country, site, seed, difficulty, name, code }
function newGame(opts) {
  const o = Object.assign({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' }, opts || {});
  const map = generateMap(o.country, o.site, o.seed);
  const name = o.name || suggestName(o.country, o.site, o.seed);
  game = Object.assign({
    v: SAVE_VERSION, country: o.country, site: o.site, seed: o.seed >>> 0, difficulty: DIFFICULTY[o.difficulty] ? o.difficulty : 'medium',
    name, code: o.code || suggestCode(name, o.country)
  }, map, {
    money: Math.round(DIFFICULTY[DIFFICULTY[o.difficulty] ? o.difficulty : 'medium'].budget * COUNTRIES[o.country].price * (siteDef(o.country, o.site).startMul || 1)),
    month: 0, clock: DAY_START, phase: 'day',
    rank: 1, paxYear: 0, cheated: false,
    buildings: [], nextId: 1,
    finance: { cur: { in: {}, out: {} }, history: [] },
    ui: { hintsSeen: {}, tucked: [] }       // round 7 · group B: a new game shows every stage hint again
  });
  migrateGame(game);
  reindex();
  Checkpoints.clear();
  Day.begin();
  GameEvents.emit('newGame', { game });
  return game;
}

// takes a loaded game (core/storage.js Store.loadGame) as the current one
function setGame(g) {
  game = migrateGame(g);
  reindex();
  // a save of the day without its played day (session 1): the day begins again from its clock
  if (game.phase === 'day' && (!game.day || game.day.month !== game.month)) Day.begin(game.clock);
  // a session 2–3 save's day: its weather and no event
  if (game.day && !game.day.wx) { game.day.wx = Weather.make(); Weather.dawn(); }
  if (game.day && game.day.ev === undefined) game.day.ev = null;
  GameEvents.emit('loaded', { game });
  return game;
}

// the map changed in a rectangle (terrain, layer, ownership): the renderer redraws it
function mapChanged(x0, y0, x1, y1) {
  run.linksDirty = true;
  GameEvents.emit('mapChanged', { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) });
}
