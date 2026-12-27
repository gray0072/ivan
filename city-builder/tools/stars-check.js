#!/usr/bin/env node
'use strict';

// City Builder — the five stars say what they count, and a star is never taken for nothing (plain Node, run by run-order.sh). In cities
// played by the bot, on the three levels (rules: sim/stars.js, words: ui/title.js):
//   shown     nothing before the Metropolis, then five rows; an old save has them too and plays on
//   limits    each star is met at its figure and not one short of it; Rich only at a tax of 9 % or less; Fast by the level's months
//   safe      a fire that a station puts out takes nothing, a building that burns down and one that a flood damages do
//   helped    on Hard a city the region helped wins neither Fast nor Rich, on the other levels it does
//   told      a figure that swings round its limit: one loss in a year is told and one win after it, no more; both sides of a month
//   next      the line under the bar names the nearest star that can still be won, and none when all are held
//   records   by kind of map and level, the most at once; not for a cheated city, nor for one of older rules
//
//   node city-builder/tools/stars-check.js            (about 15 s)
//   node city-builder/tools/stars-check.js --list     every step

const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIST = process.argv.includes('--list');
let failed = 0, steps = 0;
const ok = (yes, text) => { steps++; if (!yes) { failed++; console.log('FAIL ' + text); } else if (LIST) console.log('  ok: ' + text); };

const saves = {};
const saveOf = (level, months) => saves[[level, months]] = saves[[level, months]] || saveAt('careful', level, 2, months).save;
// a city without disasters, titles and wishes; `change` may edit the saved city first
function open(level, months, change) {
  const ctx = load(), g = ctx.api, d = JSON.parse(saveOf(level, months));
  ctx.seed(5);
  g.js = ctx.run;
  if (change) change(d);
  ctx.run('monthDisasters = () => {}; titleReached = () => false; askWish = () => null; var RECS = () => JSON.parse(JSON.stringify(Storage.records()));');
  ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(JSON.stringify(d)) + '); city = Storage.loadCity(); city.flood = null; delete city.floodNext; for (const b of city.buildings) { b.fire = 0; b.damaged = false; delete b.mends; } reindex(); refreshStats();');
  g.month = (n = 1) => { for (let i = 0; i < n; i++) ctx.run('monthStep(); refreshStats();'); };
  g.of = (id) => g.starStates().find((s) => s.star.id === id);
  g.told = [];
  g.GameEvents.on('star', (e) => g.told.push('+' + e.star.id));
  g.GameEvents.on('starLost', (e) => g.told.push('-' + e.star.id));
  return g;
}
const METRO = { easy: 190, medium: 230, hard: 290 };

// ---------- shown ----------
{
  const g = open('medium', 120);
  g.month(3);
  ok(!g.starsOpen() && !g.city.stars && !g.told.length, 'a Big City has no stars yet');
}
for (const level of ['easy', 'medium', 'hard']) {
  // a save from before the stars
  const g = open(level, METRO[level], (d) => { delete d.stars; delete d.safeFrom; }), lim = g.DIFFICULTY[level].stars, m0 = g.city.month;
  ok(g.starsOpen() && g.starStates().length === 5 && g.starStates().every((s) => Number.isFinite(s.now) && Number.isFinite(s.need)), level + ': five stars with their figures');
  ok(g.of('safe').now === 0, level + ': an old save counts the safe months from today');
  g.month();
  ok(g.city.stars && !g.told.length, level + ': the first month tells nothing');
  g.month(11);
  ok(g.of('safe').now === 12 && g.city.month === m0 + 12, level + ': … and a year later there are twelve');

  // ---------- limits ----------
  const at = (id, js) => { g.js(js); g.js('run.happyDirty = true'); return g.of(id).met; };
  ok(at('fast', 'city.titledAt[STAR_TITLE] = ' + lim.fast) && !at('fast', 'city.titledAt[STAR_TITLE] = ' + (lim.fast + 1)), level + ': Fast by month ' + lim.fast);
  ok(!at('fast', 'delete city.titledAt[STAR_TITLE]'), level + ': no Fast for a city that does not know its month');
  g.js('var realHappy = averageHappiness, HAPPY = 0; averageHappiness = () => HAPPY;');
  ok(at('happy', 'HAPPY = STAR_HAPPY') && !at('happy', 'HAPPY = STAR_HAPPY - 0.1'), level + ': Happy at ' + g.STAR_HAPPY);
  g.js('averageHappiness = realHappy');
  g.js('var realTrees = forestTiles, TREES = 0; forestTiles = () => TREES;');
  ok(at('green', 'TREES = STAR_TREES') && !at('green', 'TREES = STAR_TREES - 1'), level + ': Green at ' + g.STAR_TREES);
  g.js('forestTiles = realTrees');
  ok(at('safe', 'city.safeFrom = city.month - STAR_SAFE_MONTHS') && !at('safe', 'city.safeFrom = city.month - STAR_SAFE_MONTHS + 1'), level + ': Safe after ' + g.STAR_SAFE_MONTHS + ' months');
  g.js('var realMoney = moneyAt, LEFT = 0; moneyAt = (t) => Object.assign(realMoney(t), { income: LEFT, expense: 0 });');
  ok(at('rich', 'city.tax = 9; LEFT = ' + lim.rich) && !at('rich', 'LEFT = ' + (lim.rich - 1)), level + ': Rich at $' + lim.rich);
  ok(!at('rich', 'LEFT = 1e6; city.tax = 10') && g.of('rich').stop === 'tax' && at('rich', 'city.tax = 9'), level + ': not at a tax over 9 %');

  // ---------- helped ----------
  g.js('city.rescues = 1; city.titledAt[STAR_TITLE] = 1');
  ok(g.of('fast').met === (level !== 'hard') && g.of('rich').met === (level !== 'hard'), level + ': the region\'s help ' + (level === 'hard' ? 'costs Fast and Rich' : 'costs no star'));
}

// ---------- trees: planted ones count when they are grown ----------
{
  const g = open('medium', METRO.medium), free = [];
  for (let i = 0; i < g.city.terrain.length && free.length < 20; i++) { const x = i % g.MAP_SIZE, y = (i / g.MAP_SIZE) | 0; if (g.city.terrain[i] === 0 && !g.city.road[i] && !g.buildingAt(x, y)) free.push([x, y]); }
  g.city.money = 1e6;
  const before = g.of('green').now;
  for (const t of free) g.applyLine('trees', [t]);
  g.refreshStats();
  ok(g.of('green').now === before, free.length + ' young trees do not count yet');
  g.month(g.TREE_GROWS + 1);
  ok(g.of('green').now === before + free.length, '… and do when they are grown');
}

// ---------- safe ----------
{
  const g = open('medium', METRO.medium), old = () => { g.js('city.safeFrom = city.month - 99'); };
  g.js('stepped = (s) => { for (let k = 0; k < s * 4; k++) disastersUpdate(0.25); }');
  g.js('var safeHome = city.buildings.find((b) => b.type === "house" && isProtected(b))');
  old();
  g.js('startFire(safeHome); for (let k = 0; k < 400 && safeHome.fire; k++) fireUpdate(0.25)');
  ok(g.js('!safeHome.ruin') && g.of('safe').met, 'a fire that a station puts out takes nothing');
  g.month(2);
  ok(g.of('safe').met, '… nor does its mending');
  g.js('burnDown(city.buildings.find((b) => b.type === "house" && !b.ruin && !b.fire))');
  ok(!g.of('safe').met && g.of('safe').now === 0, 'a building that burns down does');
  old();
  // a home at the very water, and the flood over it
  g.js('city.cheatUnlockAll = true; for (const b of city.buildings.slice()) if (b.type === "embankment") removeBuilding(b); refreshStats()');
  g.js('var d0 = floodDist(3); var wetB = city.buildings.find((b) => floodable(b) && !b.ruin && reachesBuilding(d0, b)); if (!wetB) { for (let y = 0; y < MAP_SIZE && !wetB; y++) for (let x = 0; x < MAP_SIZE && !wetB; x++) if (d0[idx(x, y)] >= 0 && placeCheck("park", x, y).ok) { city.money = 1e5; wetB = placeBuilding("park", x, y); wetB = buildingAt(x, y); } } refreshStats()');
  ok(g.js('!!wetB') && g.of('safe').met, 'before the flood it is held');
  g.js('startFlood(3); stepped(30)');
  ok(g.js('wetB.damaged') && !g.of('safe').met, 'a flood that damages a building takes it');
}

// ---------- told ----------
{
  const g = open('medium', METRO.medium);
  g.js('var CUT = 0; averageHappiness = () => CUT; city.safeFrom = city.month; city.titledAt[STAR_TITLE] = 999;');
  g.js('forestTiles = () => 0; city.stars = { held: [], told: { happy: { on: true } } }');      // a city that has held it before
  g.month();                                              // the first month end, silent
  g.told.length = 0;
  for (let k = 0; k < 24; k++) { g.js('CUT = ' + (k % 2 ? 0 : 99)); g.month(); }
  const n = (t) => g.told.filter((x) => x === t).length;
  ok(n('-happy') === 2 && n('+happy') === 2, 'two years up and down: two wins and two losses are told, not 24 (' + g.told.join(' ') + ')');
  g.js('CUT = 99'); g.month(13); g.told.length = 0;
  g.month(12);
  ok(!g.told.includes('+happy') && !g.told.includes('-happy'), 'a star that is held is not told again');
  g.js('CUT = 0'); g.month(1);
  ok(n('-happy') === 1 && !g.city.stars.held.includes('happy'), 'its loss is told once');
  g.month(20);
  ok(n('-happy') === 1, '… and only once');
}

// ---------- next ----------
{
  const g = open('medium', METRO.medium), st = (id, now, need, met, stop) => ({ star: { id }, now, need, met: !!met, stop: stop || '' });
  ok(g.nextStar([st('fast', 300, 225, 0, 'late'), st('happy', 80, 85), st('green', 10, 400), st('safe', 60, 60, 1), st('rich', -5, 24000)]).star.id === 'happy', 'the nearest star is the next one');
  ok(g.nextStar([st('fast', 300, 225, 0, 'late'), st('happy', 86, 85, 1)]) === null, 'one that cannot be won is not');
  ok(g.nextStar([st('rich', 30000, 24000, 0, 'tax')]).star.id === 'rich', 'one that waits for a lower tax is');
}

// ---------- records ----------
{
  const g = open('hard', METRO.hard, (d) => { d.mapKind = 'lakes'; delete d.rescues; }), recs = () => g.js('RECS()');
  const kind = 'lakes';
  g.js('Storage.clearRecords(); averageHappiness = () => 99; city.titledAt[STAR_TITLE] = 1; city.safeFrom = city.month - 99; forestTiles = () => 0; Object.assign(city.stats, {}); var realM = moneyAt; moneyAt = (t) => Object.assign(realM(t), { income: 0, expense: 0 });');
  g.month();
  ok(recs()[kind] && recs()[kind].hard.stars === 3 && Object.keys(recs()).join() === kind && Object.keys(recs()[kind]).join() === 'hard', 'three stars on the lakes on Hard: ' + JSON.stringify(recs()));
  g.js('city.safeFrom = city.month'); g.month();
  ok(recs()[kind].hard.stars === 3 && g.city.stars.held.length === 2, 'the most at once is kept when one goes');
  g.js('city.rescues = 1; forestTiles = () => 999; averageHappiness = () => 99; city.safeFrom = city.month - 99; DIFFICULTY.hard.stars.rich = 0; Storage.clearRecords()');
  g.month();
  ok(recs()[kind].hard.stars === 3 && recs()[kind].hard.helped.stars === 1, 'a record with the region\'s help says so, and has at most three stars on Hard');
  g.js('Storage.clearRecords(); city.cheated = true'); g.month();
  ok(!Object.keys(recs()).length && g.city.stars.held.length === 3, 'a cheated city has its stars, but no record');
  g.js('city.cheated = false; city.rules = RULES_VERSION - 1'); g.month();
  ok(!Object.keys(recs()).length, 'nor has one that was started under older rules');
  g.js('city.rules = RULES_VERSION; Storage.recordMilestone("river", "easy", "town", 20, 0); Storage.recordMilestone("plain", "easy", "town", 30, 0)');
  ok(g.js('Storage.recordMilestone("plain", "easy", "town", 25, 0)').isNew && recs().river.easy.town === 20 && recs().plain.easy.town === 25, 'the months to a title are kept for every kind of map');
}

console.log(failed ? 'FAIL: ' + failed + ' of ' + steps : 'ok: ' + steps + ' steps, the stars count what they say, a loss is told once a year, records by map and level');
process.exit(failed ? 1 : 0);
