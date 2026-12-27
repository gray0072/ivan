#!/usr/bin/env node
'use strict';

// City Builder — no mistake is the end of a city (plain Node, run by run-order.sh). Each case makes one and lets it run
// until the player would act (the months given, or the second month in debt, whichever comes first). Then it is repaired as
// a player does it who only taps the first button: every month the first row of the way-out card of the first ⚠ chip
// (wayOut and takeWay of sim/wayout.js, the functions behind the button; a row that hands the player a tool is used once,
// where he would put it), on a building's own card its Move or Open again, and with no chip left what the People card asks
// for (advice). No fires and floods of chance here: only the mistake is measured. "doing nothing" cases show that the
// region's help keeps a city alive.
//
// THE TOWNS. One town is one lucky or unlucky seed, so every case is played in twelve: the bot's `careful` and `noWishes`
// (many small houses) with the seeds 1 to 6, 30 months old; the cases of a new city on six maps, those of a city with
// towers in six cities of `tall`. That is about 900 cities in 6 processes.
//
// WELL AGAIN is a town with money in hand, a balance above 0 and as many residents as before the mistake (40 in a new
// city); or with ENOUGH, 85 % of them, when it still grows: GROWING, 3 % of them, in the last half year. Why not always all: a
// town that everybody left fills by its newcomers, 10 to 16 a month, so an easy one of 640 people is back at 600 after four
// years and needs only time: that is a price, not a dead end. Why not 85 % alone: a dead end is a town that has
// stopped, wherever that is. The rule fails on all of the dead ends found in session R2 (spec/plan-2.md § 7.7: 2 to
// 84 % of the residents after four years, or everybody still there in a town that needs eight years to pay its debt).
// A case fails when that takes more than LIMIT months, when it needs more than a minute of taps (3 s each) in a month, or
// when the first rows did nothing for it.
//
//   node city-builder/tools/recover-check.js            a line for every failure, the slowest case and the sum (about a minute)
//   node city-builder/tools/recover-check.js --table    … and the months of each mistake, the median and the most
//   node city-builder/tools/recover-check.js --all      … and a line for every city
//   node city-builder/tools/recover-check.js --trace --case flooded --town "careful 3" --level hard     one city month by month
//   --seeds 7,8,9    other towns;   --jobs N    processes (default 6)
//
// Add a case for every new rule a player can get wrong.

const os = require('os');
const { fork } = require('child_process');
const load = require('./sim-load');
const { saveAt } = require('./bot');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const LIMIT = 48;                                                  // months from the first repair until the city must be well again
const ENOUGH = 0.85, GROWING_MONTHS = 6, GROWING = 0.03;
const TOWN_AGE = 30, TALL_AGE = { easy: 240, medium: 240, hard: 300 };   // months the bot plays before the mistake
const TRACE = flag('--trace');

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
  const t = g.troubles().filter((x) => !(x.kind === 'debt' && x.balance >= 0 && !x.slow))[0], w = t && g.wayOut(t)[0];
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
// homes close every way out, an empty one of them, or the smallest, makes room
function newStreet(s) {
  const g = s.g, N = g.MAP_SIZE, at = (x, y) => g.isRoad(x, y) && g.run.linked[g.idx(x, y)];
  g.updateLinks();
  for (const room of [false, true]) for (const len of [8, 5, 3]) for (let x = g.HIGHWAY_LEN; x < N; x++) for (let y = 0; y < N; y++) if (at(x, y)) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0]]) {
    const line = g.lineTiles(x + dx, y + dy, x + dx * len, y + dy * len);
    const h = room && g.buildingAt(line[0][0], line[0][1]), first = h && h.type === 'house' ? 1 : 0;
    if (line.every(([a, b], i) => i < first || g.placeCheck('house', a, b).ok && !g.isRoad(a, b) && !(g.isRoad(a + dy, b + dx) || g.isRoad(a - dy, b - dx)))) { if (first) away(s, [h]); return g.applyLine('road', line); }
  }
}

// One month of a player who reads the People card and does what its first line says: homes when people drive on (and a side
// street of a few tiles when no lot is left), work when there is too little, else what weighs the most on residents who are
// not happy. A service only when the month can carry its upkeep. With no money for work, empty homes are pulled down for half their price.
function advice(s) {
  const g = s.g, st = g.city.stats, balance = () => { const m = g.moneyAt(g.city.tax); return m.income - m.expense; };
  g.refreshStats();
  // people want to come, there is no money for a home and most of the work stands empty: the factory that smokes on the most homes goes
  if (g.homesShort() && g.city.money < g.BUILDINGS.house.price * 2 && st.jobs > st.workforce * 3 + 60) away(s, of(g, 'factory').sort((a, b) => g.homesInReach(b).length - g.homesInReach(a).length).slice(0, 1));
  if (g.homesShort() && !put(s, 'house', 4) && g.city.money > g.BUILDINGS.house.price + 8 * g.ROAD_PRICE && newStreet(s)) put(s, 'house', 4);
  const work = () => put(s, 'factory', 1, true) || put(s, 'shop', 1);
  // (no lot is left for work: the line of a stall says so and gives the road, sim/stall.js)
  if (st.jobs - st.workforce < 8 && !work() && !(st.jobs < st.workforce && g.city.money > g.BUILDINGS.shop.price + s.reserve + 8 * g.ROAD_PRICE && newStreet(s) && work())) {
    // no money for a shop: the empty homes give theirs back (not while a repair would bring the work back, nor while
    // everybody has work: a small town sold its homes for spare jobs and needed four years to build them again)
    if (st.jobs <= st.workforce && !g.damagedBuildings().some((b) => g.def(b).jobs)) away(s, of(g, 'house').filter((h) => !h.residents && !h.away && !h.damaged).slice(-Math.ceil((g.BUILDINGS.shop.price + 100 - g.city.money) / 50)));
    put(s, 'shop', 1);
  }
  if (g.averageHappiness() >= g.UNHAPPY_CITY) return;
  const w = g.worstCause();
  if (!w) return;
  const carry = (up) => balance() >= up * g.DIFFICULTY[g.city.difficulty].upkeepMul;
  if (w.act === 'tax') {
    // the budget card says what each tax brings: the lowest the month can carry
    let t = g.city.tax;
    while (t > w.tax && g.moneyAt(t - 1).income >= g.moneyAt(t - 1).expense) t--;
    if (t < g.city.tax) { s.rows.push('People card: tax'); tax(s, t); }
  } else if (w.act === 'move') { if (!w.short && moveAway(s, w.b)) s.rows.push('People card: move'); }
  else if (w.act === 'upgrade') { const c = g.upgradeCheck(w.b); if (c && c.ok && g.city.money >= c.cost + s.reserve && carry(g.nextLevelOf(w.b).upkeep - g.def(w.b).upkeep)) { g.upgrade(w.b); s.rows.push('People card: upgrade'); } else if (carry(g.BUILDINGS[w.b.type].upkeep) && put(s, w.b.type, 1, false, w.b)) s.rows.push('People card: one more ' + w.b.type); }
  else if (w.act === 'open') { if (!w.short && g.takeWay(w)) s.rows.push('People card: open'); }
  else if (w.type && w.type !== 'road' && w.why !== 'work' && carry(g.BUILDINGS[w.type].upkeep) && put(s, w.type, 1, false, w.at)) s.rows.push('People card: ' + w.type);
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
  { name: 'ten buildings in a row burnt, no fire station and no money', town: true, months: 1,     // S5: more than any fire of chance took in a town
    wrong: (s) => { away(s, of(s.g, 'fireStation')); s.g.city.money = 0; const l = [of(s.g, 'house').sort((a, b) => b.residents - a.residents)[0]];
      for (let k = 0; k < l.length && l.length < 10; k++) for (const b of s.g.touching(l[k])) if (l.length < 10 && s.g.canBurn(b) && !l.includes(b)) l.push(b);
      for (const b of l) s.g.burnDown(b); s.g.refreshStats(); } },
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
  { name: 'towers burnt down, and their hospital', town: true, late: true, months: 2,
    wrong: (s) => { const h = of(s.g, 'clinic').find((b) => b.up); s.g.city.money = 3000; for (const b of [...s.g.homesInReach(h).sort((a, b) => b.level - a.level).slice(0, 25), h]) s.g.burnDown(b); s.g.refreshStats(); } },
  { name: 'every hospital of a city of towers sold', town: true, late: true, months: 12,
    wrong: (s) => { away(s, of(s.g, 'clinic')); s.g.city.money = 1000; } },
  // R2: with nothing in hand the people who wait for their homes are what brings the money
  { name: 'a quarter flooded, and not a dollar in hand', town: true, months: 1,
    wrong: (s) => { for (const b of round(s, s.g.city.buildings).slice(0, 30)) b.damaged = b.wet = true; s.g.city.money = 0; s.g.run.happyDirty = true; } },
  { name: 'a quarter burnt down, and in debt', town: true, months: 1,
    wrong: (s) => { for (const h of round(s, of(s.g, 'house')).slice(0, 25)) s.g.burnDown(h); s.g.city.money = -400; s.g.refreshStats(); } },
  // nobody does anything: the region has to help, and the city goes on
  { name: 'doing nothing: a town of stations nobody can pay', town: true, months: 30, wait: true,
    wrong: (s) => { s.g.city.money = 25000; put(s, 'fireStation', 20); s.g.city.money = 0; } }
];

// well again by the rule of the file's head; pops: the residents at the month ends since the repair began
function wellAgain(before, pops) {
  const now = pops[pops.length - 1], was = pops[pops.length - 1 - GROWING_MONTHS];
  return now >= before || (now >= before * ENOUGH && was !== undefined && now - was >= Math.max(3, before * GROWING));
}
// a town is { from: a profile of the bot, or 'new', seed }; its save for a level is made once
const saves = {};
function saved(town, level, late) {
  const key = [town.from, town.seed, level].join();
  if (!saves[key] && !late) saves[key] = saveAt(town.from, level, town.seed, TOWN_AGE).save;
  // a city of towers: old enough to have a hospital (null: the bot never builds one there, its city stands still)
  for (let at = TALL_AGE[level]; !saves[key] && saves[key] !== null; at += 60) {
    if (at > TALL_AGE[level] + 240) { saves[key] = null; break; }
    const save = saveAt(town.from, level, town.seed, at).save;
    if (JSON.parse(save).buildings.some((b) => b.type === 'clinic' && b.up)) saves[key] = save;
  }
  return saves[key];
}
function play(c, level, town) {
  const ctx = load(), g = ctx.api;
  ctx.seed(5);
  ctx.run('monthDisasters = () => {};');
  if (c.town) {
    ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(saved(town, level, c.late)) + '); city = Storage.loadCity(); city.flood = null; for (const b of city.buildings) b.fire = 0; reindex(); refreshStats();');
    g.repairAll();
  } else g.newCity(level, town.seed);
  const s = { g, y: g.city.highwayY, town: c.town, made: [], reserve: 0, rows: [] };
  const st = () => g.city.stats, log = [];
  // the city before the month, for --trace
  const note = () => {
    g.refreshStats();
    const hs = of(g, 'house'), z = st(), sum = (list, v) => list.reduce((a, b) => a + (v(b) || 0), 0);
    return 'homes ' + hs.length + ' for ' + sum(hs, (b) => g.HOUSE_CAPACITY[b.level]) + ', waiting ' + sum(g.city.buildings, (b) => b.away) + ', happy ' + Math.round(g.averageHappiness()) + ', jobs ' + z.jobs + '/' + z.workforce + ', newcomers ' + z.draw +
      ', balance ' + (z.income - z.expense) + ', closed ' + g.city.buildings.filter((b) => b.closed).length + ', tax ' + g.city.tax + ', chips: ' + g.troubles().map((t) => t.kind).join(' ') + ' =';
  };
  const month = () => { for (let i = 0; i < 40; i++) g.cityUpdate(0.25); if (TRACE) log.push(st().population + '/$' + Math.round(g.city.money)); };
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
  const pops = [low];
  for (let m = 1; m <= LIMIT && took === null; m++) {
    const had = s.rows.length, n = firstRow(s);
    taps = Math.max(taps, n);
    if (!n || s.rows.length > 3) advice(s);
    if (TRACE) log.push('\n     ' + String(m).padStart(2) + ' [' + s.rows.slice(had).join(' + ') + '] ' + note());
    month();
    pops.push(st().population);
    if (wellAgain(before, pops) && st().income > st().expense && g.city.money > 0) took = m;
  }
  return { before, low, owed, ran, took, taps, rescues, rows: [...new Set(s.rows)], end: st().population, log };
}

const LEVELS = ['easy', 'medium', 'hard'];
// ----- a job is one town on one level with every case that starts from it: { town, level, cases (their numbers) } -----
function work(job) {
  if (job.cases.some((k) => CASES[k].late) && !saved(job.town, job.level, true)) return [];
  return job.cases.map((k) => {
    const c = CASES[k], r = play(c, job.level, job.town), bad = [];
    if (r.took === null) bad.push('only ' + r.end + ' residents after ' + LIMIT + ' months');
    if (r.taps * 3 > 60) bad.push(r.taps + ' taps in a month');
    if (!r.rows.length && !c.wait && r.low < r.before * 0.9) bad.push('no chip and no card for it');
    // (a town with no lots left for the stations carries the few it got: nothing to help with)
    if (c.wait && r.owed < 0 && !r.rescues) bad.push('the region did not help');
    return Object.assign(r, { k, bad, level: job.level, town: job.town });
  });
}
function jobList() {
  const only = opt('--case'), pick = opt('--town'), levels = opt('--level', LEVELS.join()).split(','), jobs = [];
  const seeds = opt('--seeds', '1,2,3,4,5,6').split(',').map(Number), add = (from, test) => {
    const cases = CASES.map((c, k) => k).filter((k) => test(CASES[k]) && (!only || CASES[k].name.includes(only)));
    for (const seed of seeds) for (const level of levels) if (cases.length && (!pick || pick === from + ' ' + seed)) jobs.push({ town: { from, seed }, level, cases });
  };
  add('tall', (c) => c.late);
  add('careful', (c) => c.town && !c.late);
  add('noWishes', (c) => c.town && !c.late);
  add('new', (c) => !c.town);
  return jobs;
}
function runAll(jobs, workers) {
  if (workers < 2 || jobs.length < 2) return Promise.resolve(jobs.flatMap(work));
  return new Promise((resolve, reject) => {
    const out = [];
    let next = 0, done = 0;
    for (let w = 0; w < Math.min(workers, jobs.length); w++) {
      const child = fork(__filename, ['--part', ...args]);
      const give = () => { if (next < jobs.length) { const i = next++; child.send({ i, job: jobs[i] }); } else child.kill(); };
      child.on('message', (m) => { out[m.i] = m.list; if (++done === jobs.length) resolve(out.flat()); give(); });
      child.on('exit', (code) => { if (code) reject(new Error('a worker stopped with code ' + code)); });
      child.on('error', reject);
      give();
    }
  });
}

async function main() {
  const t0 = Date.now(), jobs = jobList(), all = await runAll(jobs, +opt('--jobs', Math.min(6, os.availableParallelism()))), failed = all.filter((r) => r.bad.length);
  for (const r of TRACE || flag('--all') ? all : failed) {
    console.log((r.bad.length ? 'FAIL ' : 'ok   ') + CASES[r.k].name.padEnd(56) + r.level.padEnd(7) + (r.town.from + ' ' + r.town.seed).padEnd(11) + (r.before + ' -> ' + r.low).padStart(14) + ('$' + Math.round(r.owed)).padStart(9) + String(r.ran).padStart(4) + '   ' +
      (r.bad.join(', ') || 'well after ' + r.took) + '   ' + r.rows.slice(0, 5).join(' > ') + (r.rescues ? ' (helped ' + r.rescues + ' x)' : ''));
    if (TRACE) console.log('    ' + r.log.join(' '));
  }
  if (flag('--table')) {
    console.log('months until the city is well again, the median / the most'.padEnd(64) + LEVELS.map((d) => d.padEnd(10)).join(''));
    CASES.forEach((c, k) => {
      const cell = (d) => { const m = all.filter((r) => r.k === k && r.level === d).map((r) => (r.took === null ? Infinity : r.took)).sort((a, b) => a - b); return m.length ? m[m.length >> 1] + ' / ' + m[m.length - 1] : '-'; };
      if (all.some((r) => r.k === k)) console.log('  ' + c.name.padEnd(62) + LEVELS.map((d) => cell(d).padEnd(10)).join(''));
    });
  }
  const slow = all.filter((r) => r.took !== null).sort((a, b) => b.took - a.took)[0];
  if (slow) console.log('the slowest way back: ' + slow.took + ' months (' + CASES[slow.k].name + ', ' + slow.level + ', ' + slow.town.from + ' ' + slow.town.seed + ')');
  const left = jobs.reduce((n, j) => n + j.cases.length, 0) - all.length;
  if (left) console.log('not played: ' + left + ' cases, their town never has a hospital');
  const sum = CASES.length + ' mistakes, ' + new Set(all.map((r) => r.town.from + r.town.seed)).size + ' towns, ' + all.length + ' cities, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s';
  console.log((failed.length ? 'FAIL: ' + failed.length + ' cities do not get over their mistake' : 'ok: the card\'s first row gets every city over every mistake') + ' (' + sum + ')');
  process.exit(failed.length ? 1 : 0);
}
if (flag('--part')) process.on('message', (m) => process.send({ i: m.i, list: work(m.job) }));
else main();
