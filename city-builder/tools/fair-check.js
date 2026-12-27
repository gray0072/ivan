#!/usr/bin/env node
'use strict';

// City Builder — the World Fair, the Old Town Square and the residents' money box (session G2; plain Node, run by run-order.sh). In
// cities played by the bot (rules: sim/fair.js, sim/titles.js, sim/build.js):
//   halls     every order of the six costs the same and brings the same; least and most; the best one first; each undone for its whole price
//   fair      closed, burnt and built up again, moved, sold and undone, with halls old and new: what it costs and what comes back
//   title     the Capital asks for three working halls, whichever they are
//   box       the residents collect only while their number is there and the project is not; for nothing else, never a debt, never more
//             than it costs; an undo gives its part back to it; the title empties it
//   place     no free lot: the one where the fewest people live, no tower and no road goes, nothing without the money; Undo puts all back
//   square    the houses round it stay below an apartment block while it works, and bring people, up to a limit
//   save      a save from before all this, and one with a fair, a box and a square, load and play on; no title is taken back
//
//   node city-builder/tools/fair-check.js                     (about 15 s)
//   node city-builder/tools/fair-check.js --list              every step
//   node city-builder/tools/fair-check.js --saves <folder>    also the saves (*.json) of that folder, made by an older game

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIST = process.argv.includes('--list');
let failed = 0, steps = 0;
const ok = (yes, text) => { steps++; if (!yes) { failed++; console.log('FAIL ' + text); } else if (LIST) console.log('  ok: ' + text); };

const saves = {};
const saveOf = (months) => saves[months] = saves[months] || saveAt('careful', 'medium', 3, months).save;
// a city without disasters and wishes; `change` may edit the saved city first
function open(save, change) {
  const ctx = load(), g = ctx.api, d = JSON.parse(save);
  ctx.seed(5);
  g.js = ctx.run;
  if (change) change(d);
  ctx.run('monthDisasters = () => {}; askWish = () => null;');
  ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(JSON.stringify(d)) + '); city = Storage.loadCity(); city.flood = null; delete city.floodNext; for (const b of city.buildings) { b.fire = 0; b.damaged = false; delete b.mends; } reindex(); refreshStats();');
  g.month = (n = 1) => { for (let i = 0; i < n; i++) ctx.run('monthStep(); refreshStats();'); };
  g.told = [];
  for (const k of ['box', 'milestone', 'cantBuild']) g.GameEvents.on(k, () => g.told.push(k));
  return g;
}
// a Metropolis with no fair and no square, the other project done, $1 000 000, whose title waits; its own months bring no title
const NO_FAIR = (d) => { d.buildings = d.buildings.filter((b) => b.type !== 'worldFair' && b.type !== 'oldTown'); d.milestone = 5; d.money = 1e6; delete d.goal; delete d.box; delete d.stalled; for (const b of d.buildings) { delete b.boxed; delete b.gone; if (b.type === 'hall') b.up = 2; } };
function metropolis(change) { return open(saveOf(230), (d) => { NO_FAIR(d); if (change) change(d); }); }
const build = (g, type) => { const at = g.hasLot(type) ? g.bestLot(type) : null; const b = at ? g.placeBuilding(type, at.x, at.y) : (() => { const c = g.clearingFor(type); return c && g.placeCleared(type, c.x, c.y); })(); g.refreshStats(); return b; };
const IDS = ['machines', 'ideas', 'guests', 'towers', 'shores', 'gardens'];
const BIG = '({ machines: 600, ideas: 12000, guests: 1500, towers: 400, shores: 12000, gardens: 50 })';

// ---------- halls ----------
{
  const g = metropolis(), f = build(g, 'worldFair'), sum = g.FAIR_PRICES.reduce((a, b) => a + b, 0);
  ok(!!f && f.up === 0 && g.fairDraw(f) === 0, 'the grounds stand and bring nobody yet');
  g.js('var FIG = ' + BIG + '; hallFigures = () => FIG; run.happyDirty = true; refreshStats()');
  const orders = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r])));
  let bad = '', n = 0;
  for (const order of orders(IDS)) {
    n++;
    g.city.money = 1e6;
    for (const id of order) if (!g.openHall(f, id)) bad = bad || order.join() + ': ' + id + ' does not open';
    if (g.city.money !== 1e6 - sum || g.fairDraw(f) !== 6 * g.HALL_MOST || f.up !== 6) bad = bad || order.join() + ': $' + g.city.money + ', +' + g.fairDraw(f);
    while (g.freshHall(f)) g.undoHall(f);
    if (g.city.money !== 1e6 || f.up !== 0 || g.hallsOf(f).length) bad = bad || order.join() + ': undone, $' + g.city.money;
  }
  ok(!bad && n === 720, 'all 720 orders cost $' + sum + ', bring +' + 6 * g.HALL_MOST + ' and are undone for the whole price' + (bad ? ' — ' + bad : ''));
  const set = (id, v) => { g.js('FIG = Object.assign(' + BIG + ', { ' + id + ': ' + v + ' }); run.happyDirty = true; refreshStats()'); };
  for (const h of g.FAIR_HALLS) {
    set(h.id, h.per * g.HALL_LEAST - h.per / 2);
    const few = g.hallCheck(f, h.id), was = g.city.money;
    ok(!few.ok && !g.openHall(f, h.id) && g.city.money === was && !g.hallsOf(f).length, h.id + ': not opened for ' + g.hallDraw(h) + ' newcomers');
    set(h.id, h.per * g.HALL_LEAST);
    ok(g.hallCheck(f, h.id).ok && g.hallDraw(h) === g.HALL_LEAST, h.id + ': opened for ' + g.HALL_LEAST);
    set(h.id, h.per * g.HALL_MOST * 9);
    ok(g.hallDraw(h) === g.HALL_MOST, h.id + ': ' + g.HALL_MOST + ' at most');
    set(h.id, h.per * (g.HALL_MOST - 3));
    ok(g.hallsLeft(f)[5].id === h.id && g.hallDraw(h) === g.HALL_MOST - 3, h.id + ': the weakest stands last');
  }
  // the number follows the city after it was opened
  set('machines', 60); g.openHall(f, 'machines'); g.refreshStats();
  ok(g.fairDraw(f) === 10 && g.cityDraw().parts.some((p) => p.text === 'World Fair' && p.delta === 10), 'an open hall is a line of the newcomers');
  set('machines', 6); ok(g.fairDraw(f) === 1, '… and follows the city, also under the least');
  g.city.money = 100; ok(!g.openHall(f, 'ideas') && g.city.money === 100 && g.told.includes('cantBuild'), 'no money, no hall');
}
{
  // the figures of the city itself
  const g = metropolis(), f = build(g, 'worldFair'), h = g.city.stats.halls, all = (t) => g.city.buildings.filter((b) => b.type === t);
  ok(h.towers === all('house').filter((b) => b.level === g.TOWER_LEVEL && !b.ruin).length && h.gardens === all('park').filter((b) => b.up > 1 && g.isWorking(b)).length, 'towers and gardens are counted');
  ok(h.ideas === all('office').reduce((s, b) => s + g.jobsOf(b), 0), 'the desks are those that have their people');
  const near = g.nearBank(), over = all('house').filter((b) => !near[g.idx(b.x, b.y)]);
  ok(h.shores === over.reduce((s, b) => s + b.residents, 0) && over.length > 0, h.shores + ' residents live over the water');
  ok(IDS.every((id) => Number.isFinite(h[id])), 'all six figures are numbers');
  const e = g.earners();
  ok(h.machines === e.goods, 'the goods are the harbour\'s');

  // ---------- fair ----------
  const open3 = g.hallsLeft(f).slice(0, 3).map((q) => q.id), P = g.FAIR_PRICES, W = g.BUILDINGS.worldFair.price;
  f.builtAt = g.city.month - 5;
  g.openHall(f, open3[0]); g.month(); g.city.money = 1e6;
  ok(!g.freshHall(f) && !g.undoHall(f), 'a month later its hall is not undone any more');
  ok(g.demolishCost(f) === -Math.round((W + P[0]) * 0.5), 'sold: half of the grounds and of the hall');
  g.openHall(f, open3[1]);
  ok(g.demolishCost(f) === -Math.round((W + P[0]) * 0.5) - P[1], '… and all of a hall opened this month');
  ok(g.moveCost(f) === Math.round((W + P[0]) * g.js('MOVE_SHARE')), 'moving asks no share of a new hall');
  const was = g.city.money;
  let to = null, cost = 0;
  for (let y = 0; y < g.MAP_SIZE && !to; y++) for (let x = 0; x < g.MAP_SIZE && !to; x++) if ((x !== f.x || y !== f.y) && g.moveCheck(f, x, y).ok) { to = [x, y]; cost = g.moveCheck(f, x, y).cost; }
  if (to) ok(cost >= g.moveCost(f) && g.moveBuilding(f, ...to) && f.x === to[0] && f.up === 2 && g.hallsOf(f).length === 2 && g.city.money === was - cost, 'moved with its halls for $' + cost);
  g.refreshStats();
  g.closeBuilding(f); g.refreshStats();
  ok(g.fairDraw(f) === 0 && !g.cityDraw().parts.some((p) => p.text === 'World Fair') && !g.hallCheck(f, open3[2]).ok, 'closed: nobody comes, no hall is opened');
  g.month(3); g.openBuilding(f); g.refreshStats();
  ok(g.fairDraw(f) > 0 && f.up === 2, 'open again with both halls');
  g.openHall(f, open3[2]); g.burnDown(f); g.refreshStats();
  ok(f.ruin && !g.freshHall(f) && g.fairDraw(f) === 0 && g.hallCheck(f, 'ideas') === null, 'burnt: nothing to undo, no hall');
  g.city.money = 1e6;
  const price = g.rebuildCost(f);
  g.rebuild([f]); g.refreshStats();
  ok(!f.ruin && f.up === 3 && g.hallsOf(f).join() === open3.join() && price === Math.round((W + P[0] + P[1] + P[2]) * 0.5), 'built up with its three halls for half their price');

  // ---------- title ----------
  const need = g.needsOf(g.nextTitle()).find((n) => n.type === 'worldFair');
  ok(need.up === 3 && g.needMet(need), 'three halls are what the Capital asks for');
  g.closeBuilding(f); ok(!g.needMet(need), 'not when the fair is closed'); g.openBuilding(f);
  f.halls.pop(); f.up = 2; ok(!g.needMet(need) && g.projectState(need).cost === P[2] && g.projectState(need).halls === 2, 'two are not enough: the card names the price of the third');
}
{
  // undone in its month with halls: everything comes back
  const g = metropolis(), was = g.city.money, f = build(g, 'worldFair'), trees = f.cut ? f.cut.length : 0;
  for (const h of g.hallsLeft(f).slice(0, 2)) g.openHall(f, h.id);
  g.demolish(f);
  ok(g.city.money === was && !g.standing('worldFair'), 'a new fair with two halls is undone for all of its price (' + trees + ' trees too)');
}

// ---------- box ----------
{
  const g = metropolis((d) => { d.money = 500; }), t = g.nextTitle();
  g.js('var POP = MILESTONES[6].pop; MILESTONES[6].pop = 1e6; balanceWas = moneyAt; moneyAt = (tax) => Object.assign(balanceWas(tax), { income: 0, expense: 0, taxRes: 0, taxBiz: 0 })');
  g.month(); ok(!g.city.box && g.boxEach() === 0, 'too few residents: nothing is collected');
  g.js('MILESTONES[6].pop = 5000');
  g.month();
  const each = g.boxEach();
  ok(g.city.box > 0 && Math.abs(g.city.box - g.city.stats.population * g.BOX_EACH) < 60 && g.told.filter((k) => k === 'box').length === 1, 'they put by $' + g.city.box + ' a month');
  g.month(2); ok(g.told.filter((k) => k === 'box').length === 1 && g.city.box > 2 * each, 'told once, and it grows');
  const had = g.city.box;
  g.city.money = 5000;
  const at = g.bestLot('house'); g.placeBuilding('house', at.x, at.y); g.refreshStats();
  ok(g.city.box === had && g.city.money < 5000, 'a house is not paid from it');
  g.city.money = -300; g.city.debtMonths = 0; const b0 = g.city.box; g.month();
  ok(g.city.money <= 0 && g.city.box >= b0, 'nor a debt');
  g.city.money = 0;
  g.month(200);
  const most = g.boxMost();
  ok(g.city.box === most, 'it stops at the price of what is missing: $' + g.city.box);
  g.month(5); ok(g.city.box === most, '… and does not grow over it');
  const f = build(g, 'worldFair');
  ok(!!f && g.city.money >= 0 && g.city.box >= most - g.BUILDINGS.worldFair.price - 12 * g.FOREST_CLEAR_PRICE - 1 && f.boxed > 0, 'the grounds are paid from it');
  const mid = g.city.box, hall = g.hallsLeft(f)[0].id;
  g.openHall(f, hall); ok(g.city.box === mid - g.FAIR_PRICES[0] && g.city.money === 0, 'a hall too');
  g.undoHall(f); ok(g.city.box === mid && g.city.money === 0, 'undone: back into the box, not into the hand');
  g.openHall(f, hall); g.city.box = 0; const own = f.boxed; f.builtAt = g.city.month - 9; delete f.fresh;
  const back = g.boxBack(f); g.demolish(f);
  ok(back === Math.round(own * 0.5) && g.city.box === back && g.city.money === 0, 'sold: half of it goes back into the box');
  // the title: nothing is left over, and no building keeps the residents' part
  g.city.money = 1e6; const f2 = build(g, 'worldFair');
  g.js('hallFigures = () => ' + BIG); g.js('run.happyDirty = true; refreshStats()');
  for (const id of ['machines', 'ideas', 'guests', 'towers']) g.openHall(f2, id);
  ok(g.city.box === undefined || g.city.box === 0 || g.boxShare('worldFair', f2, 1e5) === 0, 'the fourth hall is not theirs to pay');
  g.city.box = 77; g.month();
  ok(g.city.milestone === 6 && !g.city.box && !g.city.buildings.some((b) => b.boxed), 'the title is won and the box is empty');
  g.month(3); ok(!g.city.box, '… and stays empty');
  void t;
}
{
  // a city that can pay needs no box
  const g = metropolis(); g.js('MILESTONES[6].pop = 5000'); g.month(3);
  ok(!g.city.box, 'with the money in hand nobody collects');
  // no debt, even when the box pays a part
  g.city.box = 20000; g.city.money = 5000;
  const at = g.bestLot('worldFair') || g.clearingFor('worldFair'), c = g.hasLot('worldFair') ? g.placeCheck('worldFair', at.x, at.y) : g.clearCheck('worldFair', at.x, at.y);
  ok(!c.ok && c.short >= 5000 && !g.placeBuilding('worldFair', at.x, at.y) && g.city.money === 5000 && g.city.box === 20000, 'both together too little: nothing is paid');
}

// ---------- place ----------
{
  const g = metropolis();
  // no lot is left: a park on every fourth free tile by hand, wherever a lot of 6 x 2 would fit
  g.js(`for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x += 4) { const i = idx(x, y); if (!run.occ[i] && !city.road[i] && city.terrain[i] !== T_WATER) { city.terrain[i] = T_GRASS; const b = placeBuilding('house', x, y); if (b) { b.builtAt = 0; b.residents = 3; } } } run.rev++; refreshStats()`);
  g.city.money = 1e6;
  ok(!g.hasLot('worldFair'), 'the bank is full');
  const at = g.clearingFor('worldFair');
  ok(!!at && at.list.length > 0 && at.homes === at.list.filter((b) => b.type === 'house').length, 'a place is found: ' + (at && at.homes) + ' homes with ' + (at && at.people) + ' people would go');
  ok(at.list.every((b) => ['house', 'park', 'shop'].includes(b.type) && !(b.type === 'house' && b.level >= g.TOWER_LEVEL) && !b.fire), 'no tower and nothing big');
  const snap = () => JSON.stringify([g.city.money, g.city.buildings.map((b) => [b.id, b.type, b.x, b.y, b.level, b.residents, b.up]).sort((a, b) => a[0] - b[0]), Array.from(g.city.road).join('')]);
  g.city.money = 100; const poor = snap();
  ok(!g.placeCleared('worldFair', at.x, at.y) && snap() === poor, 'without the money nothing is pulled down');
  g.city.money = 1e6; const was = snap(), n = g.city.buildings.length, c = g.clearCheck('worldFair', at.x, at.y);
  const f = g.placeCleared('worldFair', at.x, at.y); g.refreshStats();
  ok(!!f && g.city.buildings.length === n - at.list.length + 1 && g.city.money === 1e6 - c.cost && g.isWorking(f), 'built there, for $' + c.cost);
  g.demolish(f); g.refreshStats();
  ok(snap() === was, 'Undo: every home stands again with its people');
  const f2 = g.placeCleared('worldFair', at.x, at.y); g.month();
  ok(!f2.gone && g.city.buildings.length === n - at.list.length + 1, 'a month later the homes do not come back');
}

// ---------- square ----------
{
  const g = open(saveOf(150), (d) => { d.money = 2e5; d.milestone = 5; d.buildings = d.buildings.filter((b) => b.type !== 'oldTown'); });
  g.js('titleReached = () => false');
  let best = null, n = -1;
  for (let y = 1; y < g.MAP_SIZE - 1; y++) for (let x = 1; x < g.MAP_SIZE - 1; x++) if (g.placeCheck('oldTown', x, y).ok && g.roadsAround({ type: 'oldTown', x, y }).some((i) => g.run.linked[i])) { const q = g.squareHomes(x, y).homes.length; if (q > n) { n = q; best = [x, y]; } }
  const s = g.placeBuilding('oldTown', ...best); g.refreshStats();
  const homes = g.squareHomes(...best).homes.slice(), lived = g.squareHomes(...best).lived;
  ok(n > 5 && g.cityDraw().parts.some((p) => p.text === 'Old Town Square' && p.delta === g.squareDraw(lived)), n + ' small houses round it, +' + g.squareDraw(lived));
  ok(g.squareDraw(1e4) === g.SQUARE_MOST && g.squareDraw(g.SQUARE_PER - 1) === 0, 'at most +' + g.SQUARE_MOST);
  const big = g.city.buildings.filter((b) => b.type === 'house' && b.level >= g.BLOCK_LEVEL).length;
  g.js('happinessOf = () => 100'); g.month(12);
  ok(homes.every((h) => h.level < g.BLOCK_LEVEL) && homes.some((h) => h.level === g.BLOCK_LEVEL - 1), 'a happy year later none of them is a block');
  ok(g.city.buildings.filter((b) => b.type === 'house' && b.level >= g.BLOCK_LEVEL).length >= big, 'the blocks round it stay');
  g.closeBuilding(s); g.month(14);
  ok(homes.some((h) => h.level >= g.BLOCK_LEVEL) && !g.cityDraw().parts.some((p) => p.text === 'Old Town Square'), 'closed: they grow again, and nobody comes');
}

// ---------- save ----------
const sane = (g) => Number.isFinite(g.city.money) && Number.isFinite(g.city.stats.draw) && g.city.stats.population >= 0 && !(g.city.box < 0) && g.city.buildings.every((b) => Number.isFinite(b.up) && (b.type !== 'worldFair' || b.up === (b.halls || []).length));
{
  const g = metropolis(), f = build(g, 'worldFair');
  g.openHall(f, g.hallsLeft(f)[0].id); g.month(); g.city.box = 1234; build(g, 'oldTown');
  g.js('Storage.saveCity(city)');
  const a = JSON.parse(g.js('localStorage.getItem(SAVE_KEY)'));
  const h = open(JSON.stringify(a)), f2 = h.city.buildings.find((b) => b.type === 'worldFair');
  ok(h.city.box === 1234 && f2.halls.join() === f.halls.join() && f2.up === 1 && h.fairDraw(f2) === g.fairDraw(f) && h.city.stats.square === g.city.stats.square, 'a fair, a box and a square are saved and loaded');
  h.month(12); ok(sane(h), '… and the city plays on');
}
const old = [['an old Capital', JSON.stringify(((d) => { NO_FAIR(d); d.milestone = 6; d.titledAt[6] = d.month - 5; d.rules = 8; return d; })(JSON.parse(saveOf(230))))], ['an old Metropolis', JSON.stringify(((d) => { NO_FAIR(d); d.rules = 8; d.money = 3000; return d; })(JSON.parse(saveOf(230))))]];
const at = process.argv.indexOf('--saves');
if (at > 0) for (const f of fs.readdirSync(process.argv[at + 1]).filter((n) => n.endsWith('.json'))) old.push([f, fs.readFileSync(path.join(process.argv[at + 1], f), 'utf8')]);
for (const [name, save] of old) {
  const g = open(save), was = g.city.milestone, held = g.city.stars && g.city.stars.held.length, pop = g.city.stats.population, from = g.city.month;
  ok(sane(g) && !g.city.box, name + ': loads, title ' + was + ', ' + pop + ' residents');
  let low = was;
  for (let i = 0; i < 24; i++) { g.month(); low = Math.min(low, g.city.milestone); }
  ok(sane(g) && low >= was && g.city.month === from + 24, name + ': two years on: title ' + g.city.milestone + ', ' + g.city.stats.population + ' residents, box $' + (g.city.box || 0) + (held === undefined ? '' : ', stars ' + held + ' → ' + g.city.stars.held.length));
  if (was === 6) ok(!g.nextTitle() && !g.city.box && (!g.starsOpen() || g.starStates().length === 5), name + ': a Capital stays a Capital, with its stars and no box');
}

console.log(failed ? failed + ' of ' + steps + ' steps FAIL' : 'ok: ' + steps + ' steps, the fair, the square and the money box do what their cards say');
process.exit(failed ? 1 : 0);
