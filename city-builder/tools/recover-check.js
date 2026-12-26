#!/usr/bin/env node
'use strict';

// City Builder — no mistake is the end of a city (plain Node, run by run-order.sh). Each case makes one and lets it run
// until the player would act (the months given, or the second month in debt, whichever comes first). Then it is repaired as
// a player does it who only taps the first button: every month the first row of the way-out card of the first ⚠ chip
// (wayOut and takeWay of sim/wayout.js, the functions behind the button; a row that hands the player a tool is used once,
// where he would put it), on a building's own card its Move or Open again, and with no chip left what the People card asks
// for (advice). Counted are the months until the city is well again: as many residents as before the mistake (or 40 in a
// new city), a balance above 0 and money in hand. A case fails when that takes more than LIMIT months, when it needs more
// than a minute of taps (3 s each) in a month, or when the first rows did nothing for it. No fires and floods of chance
// here: only the mistake is measured. "doing nothing" cases show that the region's help keeps a city alive.
//
//   node city-builder/tools/recover-check.js            a line per case and level (about 5 s)
//   node city-builder/tools/recover-check.js --trace    … and the residents and the money every three months
//
// Add a case for every new rule a player can get wrong.

const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIMIT = 48;
const TRACE = process.argv.includes('--trace');

// ----- the helpers of the cases: s is { g (the game), y (the highway's row), town (a city that stands already) } -----
const of = (g, type) => g.city.buildings.filter((b) => b.type === type && !b.ruin);
const road = (s, x0, x1, dy = 0) => s.g.applyLine('road', s.g.lineTiles(x0, s.y + dy, x1, s.y + dy));
// builds up to n of a kind on free lots by a road, the nearest to (or the farthest from) the homes, or to a building `by`; as far as the money goes,
// down to the reserve a player keeps once he knows better
function put(s, type, n, far, by) {
  const g = s.g, N = g.MAP_SIZE, d = g.BUILDINGS[type], hs = of(g, 'house');
  const cx = by ? by.x : hs.length ? hs.reduce((a, h) => a + h.x, 0) / hs.length : 12, cy = by ? by.y : hs.length ? hs.reduce((a, h) => a + h.y, 0) / hs.length : s.y;
  let done = 0;
  for (; done < n; done++) {
    g.updateLinks();
    // (a home costs nothing a month: with a balance above 0 it needs no reserve)
    if (g.city.money < d.price + (type === 'house' && g.city.stats.income > g.city.stats.expense ? 0 : s.reserve)) break;
    let best = null, bestD = Infinity;
    for (let y = 0; y + d.h <= N; y++) for (let x = 0; x + d.w <= N; x++) {
      if (!g.placeCheck(type, x, y).ok || !g.roadsAround({ type, x, y }).some((i) => g.run.linked[i])) continue;
      const smoke = far && hs.some((h) => g.distToRect(h.x + 0.5, h.y + 0.5, x, y, d.w, d.h) <= g.BUILDINGS.factory.effect.radius);
      const at = Math.hypot(x - cx, y - cy) + (smoke ? 1000 : 0);
      if (at < bestD) { bestD = at; best = [x, y]; }
    }
    if (!best) break;
    s.made.push(g.placeBuilding(type, best[0], best[1]));
  }
  return done;
}
const away = (s, list) => { for (const b of list) if (s.g.city.buildings.includes(b)) s.g.demolish(b); };
const tax = (s, t) => { s.g.city.tax = t; s.g.run.happyDirty = true; };
const street = (s) => { road(s, 7, 24); };
const homes = (s, n) => { for (let i = 0; i < n; i++) s.made.push(s.g.placeBuilding('house', 8 + i, s.y - 1)); };

// the buildings of a list, the nearest to the biggest home first
function round(s, list) {
  const c = of(s.g, 'house').sort((a, b) => b.residents - a.residents)[0];
  return list.slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
}

// the first row of the way-out card of the first chip, taken as the card's button takes it; what it hands to the player
// (a tool, a ghost, a building to move) is placed where a player would place it. → the taps it took, 0: there was no chip
function firstRow(s) {
  const g = s.g;
  g.refreshStats();
  const t = g.troubles().filter((x) => !(x.kind === 'debt' && x.balance >= 0))[0], w = t && g.wayOut(t)[0];
  if (!w || w.short) return cardRow(s);
  s.rows.push(t.kind + ': ' + w.act + (w.type ? ' ' + w.type : '') + (w.what ? ' ' + w.what : ''));
  if (g.takeWay(w)) return 1;
  if (w.act === 'move') return moveAway(s, w.b) ? 3 : 0;
  if (w.act === 'place') return g.placeBuilding(w.type, w.x, w.y) ? 2 : 0;
  if (w.type === 'road') {
    // from the end of the road that comes in, along its row, to the nearest road that stands
    let from = 0;
    while (g.isRoad(from, s.y)) from++;
    let x = from;
    while (x < g.MAP_SIZE && !g.isRoad(x, s.y)) x++;
    return g.applyLine('road', g.lineTiles(from, s.y, x - 1, s.y)) ? 2 : 0;
  }
  return put(s, w.type, 1, w.type === 'factory', w.why === 'crowd' ? w.b : null) ? 2 : 0;
}
// no chip: the trouble line on a building's own card. A factory whose smoke reaches homes: Move; a closed building: Open again
function cardRow(s) {
  const g = s.g;
  g.updateEffects();
  const f = of(g, 'factory').filter((b) => !g.moveBlocked(b) && g.homesInReach(b).length > 2 && g.moveCost(b) <= g.city.money)
    .sort((a, b) => g.homesInReach(b).length - g.homesInReach(a).length)[0];
  if (f && moveAway(s, f)) { s.rows.push('card: move factory'); return 3; }
  const shut = g.city.buildings.filter((b) => b.closed && g.openCost(b) + 200 <= g.city.money && g.city.stats.income - g.city.stats.expense > g.upkeepOf(b))[0];
  if (shut) { g.openBuilding(shut); s.rows.push('card: open'); return 1; }
  return 0;
}
// the building's Move: to the nearest lot by a road where its smoke reaches nobody
function moveAway(s, b) {
  const g = s.g, N = g.MAP_SIZE, d = g.def(b), hs = of(g, 'house');
  g.updateLinks();
  let best = null, bestD = g.homesInReach(b).length * 100;
  for (let y = 0; y + d.h <= N; y++) for (let x = 0; x + d.w <= N; x++) {
    if (!g.moveCheck(b, x, y).ok || !g.roadsAround({ type: b.type, x, y }).some((i) => g.run.linked[i])) continue;
    const at = Math.hypot(x - b.x, y - b.y) + hs.filter((h) => g.distToRect(h.x + 0.5, h.y + 0.5, x, y, d.w, d.h) <= d.effect.radius).length * 100;
    if (at < bestD) { bestD = at; best = [x, y]; }
  }
  return !!best && g.moveBuilding(b, best[0], best[1]);
}

// no lot left: a side street of eight free tiles (or five, or three), the nearest to the highway; when
// homes close every way out, one of them makes room
function newStreet(s) {
  const g = s.g, N = g.MAP_SIZE, at = (x, y) => g.isRoad(x, y) && g.run.linked[g.idx(x, y)];
  g.updateLinks();
  for (const room of [false, true]) for (const len of [8, 5, 3]) for (let x = g.HIGHWAY_LEN; x < N; x++) for (let y = 0; y < N; y++) if (at(x, y)) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0]]) {
    const line = g.lineTiles(x + dx, y + dy, x + dx * len, y + dy * len);
    const h = room && g.buildingAt(line[0][0], line[0][1]), first = h && h.type === 'house' ? 1 : 0;
    if (line.every(([a, b], i) => i < first || g.placeCheck('house', a, b).ok && !g.isRoad(a, b) && !(g.isRoad(a + dy, b + dx) || g.isRoad(a - dy, b - dx)))) { if (first) away(s, [h]); return g.applyLine('road', line); }
  }
}

// one month of a player who reads the People card: homes when people drive on, work when there is too little, a park when
// the residents are not happy (or the crowded service it names); with no money for work, empty homes are pulled down for half their price
function advice(s) {
  const g = s.g, st = g.city.stats;
  g.refreshStats();
  // people want to come, there is no money for a home and most of the work stands empty: the factory that smokes on the most homes goes
  if (g.homesShort() && g.city.money < g.BUILDINGS.house.price * 2 && st.jobs > st.workforce * 3 + 60) away(s, of(g, 'factory').sort((a, b) => g.homesInReach(b).length - g.homesInReach(a).length).slice(0, 1));
  if (g.homesShort() && !put(s, 'house', 4) && g.city.money > g.BUILDINGS.house.price * 4 + s.reserve) { newStreet(s); put(s, 'house', 4); }
  if (st.jobs - st.workforce < 8 && !put(s, 'factory', 1, true) && !put(s, 'shop', 1)) {
    // no money for a shop: the empty homes give theirs back
    away(s, of(g, 'house').filter((h) => !h.residents).slice(-Math.ceil((g.BUILDINGS.shop.price + 100 - g.city.money) / 50)));
    put(s, 'shop', 1);
  }
  if (g.averageHappiness() < g.UNHAPPY_CITY) {
    // the card names the crowd when it is the strongest cause and shows the service: its card has both ways
    const w = g.worstCause();
    if (w && w.why === 'crowd') { s.rows.push('People card: crowd'); const c = g.upgradeCheck(w.b); if (c && c.ok && g.city.money >= c.cost + s.reserve) g.upgrade(w.b); else put(s, w.b.type, 1, false, w.b); } else put(s, 'park', 1);
  }
}

// ----- the mistakes: what is done wrong, for how long, and what puts it right -----
const CASES = [
  { name: 'all the money into homes, no work', months: 4,
    wrong: (s) => { street(s); road(s, 7, 24, 3); s.g.applyLine('road', s.g.lineTiles(7, s.y, 7, s.y + 3)); put(s, 'house', 99); } },
  { name: 'all the money into roads and parks', months: 12,
    wrong: (s) => { street(s); for (const dy of [-6, -3, 3, 6]) { s.g.applyLine('road', s.g.lineTiles(7, s.y, 7, s.y + dy)); road(s, 7, 40, dy); } put(s, 'park', 99); } },
  { name: 'three factories across the street', months: 24,
    wrong: (s) => { street(s); homes(s, 6); for (const x of [8, 10, 12]) s.made.push(s.g.placeBuilding('factory', x, s.y + 1)); } },
  { name: 'a street with no work at all', months: 24,
    wrong: (s) => { street(s); homes(s, 12); } },
  { name: 'a town at a 20 % tax with no park or shop', town: true, months: 12,
    wrong: (s) => { tax(s, 20); away(s, [...of(s.g, 'park'), ...of(s.g, 'shop')]); } },
  { name: 'five factories in the middle of a town', town: true, months: 12,
    wrong: (s) => { const hs = of(s.g, 'house'), m = hs[Math.floor(hs.length / 3)]; s.g.city.money = 2500; away(s, s.g.city.buildings.filter((b) => ['house', 'park', 'shop'].includes(b.type) && Math.hypot(b.x - m.x, b.y - m.y) < 5)); s.mid = m; put(s, 'factory', 5); } },
  { name: 'a town\'s homes far ahead of its jobs', town: true, months: 12,
    wrong: (s) => { away(s, [...of(s.g, 'factory'), ...of(s.g, 'shop')]); put(s, 'house', 30); s.g.city.money = 0; } },
  { name: 'a town in debt: stations it cannot keep', town: true, months: 12,
    wrong: (s) => { s.g.city.money = 25000; put(s, 'fireStation', 20); s.g.city.money = 0; } },
  { name: 'everybody gone: no work, no services, 20 %', town: true, months: 36,
    wrong: (s) => { tax(s, 20); away(s, s.g.city.buildings.filter((b) => b.type !== 'house')); s.g.city.money = 300; } },
  { name: 'a quarter of a town burnt down', town: true, months: 2,
    wrong: (s) => { s.g.city.money = 1500; for (const h of round(s, of(s.g, 'house')).slice(0, 25)) s.g.burnDown(h); s.g.refreshStats(); } },
  { name: 'a quarter of a town flooded, seen three months later', town: true, months: 3,
    wrong: (s) => { s.g.city.money = 1500; for (const b of round(s, s.g.city.buildings).slice(0, 30)) b.damaged = b.wet = true; s.g.run.happyDirty = true; } },
  { name: 'the street cut off from the highway', town: true, months: 3,
    wrong: (s) => { s.g.applyLine('bulldoze', [[7, s.y], [8, s.y]]); } },
  { name: 'everything closed that can be closed, and the work gone', town: true, months: 10,
    wrong: (s) => { s.g.city.money = 2000; away(s, of(s.g, 'shop')); s.g.city.buildings.filter(s.g.canClose).forEach(s.g.closeBuilding); } },
  { name: 'one park and one shop for a whole town', town: true, months: 12,
    wrong: (s) => { away(s, [...of(s.g, 'park').slice(1), ...of(s.g, 'shop').slice(1)]); put(s, 'factory', 3, true); s.g.city.money = 600; } },
  { name: 'third levels a town cannot keep', town: true, months: 12,
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 1e6; for (const b of [...of(s.g, 'park'), ...of(s.g, 'shop')]) while (s.g.upgrade(b)); s.g.city.money = 0; } },
  // ----- session E1: what the city lives on -----
  { name: 'ten hotels that share the guests of a few sights', town: true, months: 12, built: 'hotel',
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 1e6; put(s, 'hotel', 10); s.g.city.money = 0; } },
  { name: 'all the work in offices, with no university', town: true, months: 12, built: 'office',
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 1e6; away(s, [...of(s.g, 'factory'), ...of(s.g, 'shop'), ...of(s.g, 'school')]); put(s, 'office', 3); s.g.city.money = 300; } },
  { name: 'a port, and no factory for it', town: true, months: 12, built: 'harbour',
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 1e6; const h = load.placeHarbour(s.g); if (h) s.g.upgrade(h); away(s, of(s.g, 'factory')); s.g.city.money = 300; } },
  { name: 'the port that carried the town closed', town: true, months: 12, built: 'harbour',
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 1e6; const h = load.placeHarbour(s.g); if (h) s.g.upgrade(h); put(s, 'fireStation', 6); s.g.refreshStats(); if (h) s.g.closeBuilding(h); s.g.city.money = 0; } },
  { name: 'skyscrapers and clean plants a town cannot keep', town: true, months: 12, built: 'office',
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 1e6; put(s, 'office', 3); for (const b of [...of(s.g, 'office'), ...of(s.g, 'factory')]) while (s.g.upgrade(b)); s.g.city.money = 0; } },
  // ----- session S3: the land -----
  { name: 'every tree of the map cut', town: true, months: 12,
    wrong: (s) => { const g = s.g, N = g.MAP_SIZE; g.city.money = 1e6; for (let y = 0; y < N; y++) g.applyLine('bulldoze', g.lineTiles(0, y, N - 1, y).filter(([x]) => g.city.terrain[g.idx(x, y)] === g.T_FOREST)); g.city.money = 300; } },
  { name: 'a street on the shore with no wall, and the flood', town: true, months: 4, built: 'house',
    wrong: (s) => { const g = s.g, N = g.MAP_SIZE, shore = []; g.city.money = 1e6; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g.nextToWater(x, y) && g.placeCheck('house', x, y).ok) shore.push([x, y]);
      for (const [x, y] of shore.slice(0, 25)) { const b = g.placeBuilding('house', x, y); if (b) b.damaged = b.wet = true; } g.city.money = 0; g.run.happyDirty = true; } },
  // H1: clinics and hospitals; a city of towers
  { name: 'four hospitals a town cannot keep', town: true, months: 12,
    wrong: (s) => { s.g.city.cheatUnlockAll = true; s.g.city.money = 2e5; put(s, 'clinic', 4); of(s.g, 'clinic').forEach((b) => s.g.upgrade(b)); s.g.city.money = 0; } },
  { name: 'towers burnt down, and their hospital', town: true, at: 300, months: 2,
    wrong: (s) => { const h = of(s.g, 'clinic').find((b) => b.up); s.g.city.money = 3000; for (const b of [...s.g.homesInReach(h).sort((a, b) => b.level - a.level).slice(0, 25), h]) s.g.burnDown(b); s.g.refreshStats(); } },
  { name: 'every hospital of a city of towers sold', town: true, at: 300, months: 12,
    wrong: (s) => { away(s, of(s.g, 'clinic')); s.g.city.money = 1000; } },
  // nobody does anything: the region has to help, and the city goes on
  { name: 'doing nothing: a town of stations nobody can pay', town: true, months: 30, wait: true,
    wrong: (s) => { s.g.city.money = 25000; put(s, 'fireStation', 20); s.g.city.money = 0; } }
];

const saves = {};
function play(c, level) {
  const ctx = load(), g = ctx.api;
  ctx.seed(5);
  ctx.run('monthDisasters = () => {};');
  if (c.town) {
    // the town of a player who leaves the wishes alone: many small houses, so that the 25 of a case are a quarter of it
    const save = saves[level + c.at] = saves[level + c.at] || saveAt(c.at ? 'tall' : 'noWishes', level, 2, c.at || 30).save;
    ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(save) + '); city = Storage.loadCity(); city.flood = null; for (const b of city.buildings) b.fire = 0; reindex(); refreshStats();');
    g.repairAll();
  } else g.newCity(level, 3);
  const s = { g, y: g.city.highwayY, town: c.town, made: [], reserve: 0, rows: [] };
  const st = () => g.city.stats, log = [];
  const month = () => { for (let i = 0; i < 40; i++) g.cityUpdate(0.25); if (TRACE && g.city.month % 3 === 0) log.push(st().population + '/$' + Math.round(g.city.money)); };
  const before = c.town ? st().population : 40;
  c.wrong(s);
  if (c.built && !of(g, c.built).length) throw new Error(c.name + ', ' + level + ': there is no ' + c.built);
  let ran = 0;
  if (TRACE) log.push('start $' + Math.round(g.city.money));
  while (ran < c.months && (c.wait || g.city.debtMonths < 2)) { month(); ran++; }
  const low = st().population, owed = g.city.money, rescues = g.city.rescues || 0;
  if (TRACE) log.push('REPAIR $' + Math.round(owed));
  s.reserve = 100;
  let took = null, taps = 0;
  for (let m = 1; m <= LIMIT && took === null; m++) {
    const n = firstRow(s);
    taps = Math.max(taps, n);
    if (!n || s.rows.length > 3) advice(s);
    month();
    if (st().population >= before && st().income > st().expense && g.city.money > 0) took = m;
  }
  return { before, low, owed, ran, took, taps, rescues, rows: [...new Set(s.rows)], end: st().population, log, state: JSON.stringify([st(), g.averageHappiness(), g.troubles(), s.rows.slice(-6), g.freeHomes()]) };
}

const t0 = Date.now();
let failed = 0;
console.log('the mistake'.padEnd(56) + 'level    residents before -> after it   money then   months wrong   months to recover   the first rows');
for (const c of CASES) for (const level of ['easy', 'medium', 'hard']) {
  const r = play(c, level), bad = [];
  if (r.took === null) bad.push('only ' + r.end + ' residents after ' + LIMIT + ' months');
  if (r.taps * 3 > 60) bad.push(r.taps + ' taps in a month');
  if (!r.rows.length && !c.wait && r.low < r.before * 0.9) bad.push('no chip and no card for it');
  if (c.wait && level !== 'easy' && !r.rescues) bad.push('the region did not help');
  if (bad.length) failed++;
  console.log(c.name.padEnd(56) + level.padEnd(9) + (r.before + ' -> ' + r.low).padStart(26) + ('$' + Math.round(r.owed)).padStart(13) + String(r.ran).padStart(15) + '   ' +
    (bad.length ? 'FAIL: ' + bad.join(', ') : String(r.took).padStart(17)) + '   ' + r.rows.slice(0, 5).join(' > ') + (r.rescues ? ' (helped ' + r.rescues + ' x)' : ''));
  if (TRACE) console.log('    ' + r.log.join(' ') + (r.took === null ? '\n    ' + r.state : ''));
}
console.log((failed ? 'FAIL: ' + failed + ' mistakes a city cannot get over' : 'ok: the card\'s first row gets every city over every mistake') + ' (' + CASES.length + ' mistakes x 3 levels, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(failed ? 1 : 0);
