#!/usr/bin/env node
'use strict';

// City Builder — the way-out card keeps its word, and no way back from a mistake wins anything (plain Node, run by
// run-order.sh). In cities played by the bot, on the three levels, every trouble of spec/plan-2.md § 7.2 is made:
//   promise   what a way's button says it brings a month (money, newcomers, happiness, work) is what the city then has, and what the next
//             month brings against the same month without it
//   loops     what a clever player would try: build and undo, move to and fro, closed for the month's end only, stations
//             opened when it burns, living on the region's help, a ruin rebuilt and sold: none of them may pay
//   old save  a city saved before these rules (without their fields) loads, plays on and has its troubles and ways; one of
//             the five titles keeps its title's name, what it opened and its buildings under the seven
// That asking for the ways changes nothing is in cache-check.js; that they save a city in recover-check.js.
//
//   node city-builder/tools/wayout-check.js            (about 10 s)
//   node city-builder/tools/wayout-check.js --list     every way with its figures

const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIST = process.argv.includes('--list');
let failed = 0, ways = 0;
const fail = (text) => { failed++; console.log('FAIL ' + text); };
const ok = (yes, text) => { if (!yes) fail(text); else if (LIST) console.log('  ok: ' + text); };

const saves = {};
const cityAt = (level, months) => saves[level + months] = saves[level + months] || saveAt('careful', level, 2, months).save;
// a city of its own, with no fires and floods of chance; before: a line of JS run on the saved text's object first
// asLeft: what burns, is damaged or mended stays so
function open(save, titles, asLeft) {
  const ctx = load(), g = ctx.api;
  ctx.seed(9);
  // … and no title won in between: it brings newcomers that no button speaks of
  ctx.run('var realDisasters = monthDisasters; monthDisasters = () => {};');
  // … no wish that comes or is granted by itself (tools/wishes-check.js)
  ctx.run('wishMonth = () => {};');
  if (!titles) ctx.run('titleReached = () => false;');
  ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(save) + '); city = Storage.loadCity(); city.flood = null; if (!' + !!asLeft + ') for (const b of city.buildings) { b.fire = 0; b.damaged = b.ruin = false; delete b.mends; delete b.away; } reindex(); refreshStats();');
  g.month = (n = 1) => { for (let i = 0; i < n; i++) ctx.run('monthStep(); refreshStats();'); };
  g.balance = () => { g.refreshStats(); const m = g.moneyAt(g.city.tax); return m.income - m.expense; };
  // S3: the game's own fires and floods of a month's end, with the luck that brings both; the fire is put out
  g.disasters = () => ctx.run('{ const luck = Math.random; Math.random = () => 0; realDisasters(); Math.random = luck; for (const b of city.buildings) b.fire = 0; run.trucks = []; refreshStats(); }');
  // near: only where that school would reach it as a university
  g.put = (type, near) => {
    const d = g.BUILDINGS[type];
    g.updateLinks();
    for (let y = 0; y + d.h <= g.MAP_SIZE; y++) for (let x = 0; x + d.w <= g.MAP_SIZE; x++) {
      if (near && g.distToRect(x + 0.5, y + 0.5, near.x, near.y, 2, 2) > g.LEVELS.school[1].effect.radius) continue;
      if (g.placeCheck(type, x, y).ok && (type === 'airport' || g.roadsAround({ type, x, y }).some((i) => g.run.linked[i]))) return g.placeBuilding(type, x, y);
    }
    return null;
  };
  g.of = (type) => g.city.buildings.filter((b) => b.type === type && !b.ruin);
  g.store = () => ctx.run('Storage.saveCity(city); localStorage.getItem(SAVE_KEY)');
  g.city.cheatUnlockAll = true;
  g.run.statsDirty = true; g.refreshStats();     // (what the halls of the World Fair would show is counted from now on)
  return g;
}

// ---------- the troubles, made ----------
// E1: the city's harbour, or a new one; and a tax low enough for a loss when the map has no lot left for one more station
const harbour = (g) => g.of('harbour')[0] || load.placeHarbour(g);
const lose = (g) => { while (g.balance() > -420 && g.city.tax > 0) { g.city.tax--; g.run.happyDirty = true; } };
// n homes near the free shore, close together, with the shore itself left free: a wall fits there
function shoreHomes(g, n) {
  const N = g.MAP_SIZE, list = [], wet = g.floodDist(3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (wet[g.idx(x, y)] === 1 && g.placeCheck('house', x, y).ok) list.push([x, y]);
  const [cx, cy] = list[Math.floor(list.length / 2)];
  return list.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy)).slice(0, n).map(([x, y]) => g.placeBuilding('house', x, y));
}
// R2: nine full homes and a factory are hit, their people wait already, and there are $10
function broken(g, hit) { const list = [...g.of('house').sort((a, b) => b.residents - a.residents).slice(0, 9), ...g.of('factory').slice(0, 1)]; list.forEach(hit); g.run.happyDirty = g.run.linksDirty = true; g.month(); g.city.money = 10; }
const TROUBLES = {
  loss: (g) => { g.city.money = 1e6; for (const t of ['stadium', 'school', 'airport', 'amusement', 'zoo', 'tvTower']) if (g.balance() > -420 && !g.taken(t)) g.put(t); while (g.balance() > -420 && g.put('fireStation')); lose(g); g.city.money = 500; },
  debt: (g) => { TROUBLES.loss(g); g.city.money = -640; g.city.debtMonths = 1; },
  burned: (g) => { g.of('house').slice(0, 9).forEach(g.burnDown); g.city.money = 400; },
  damaged: (g) => { g.city.buildings.slice(0, 14).forEach((b) => { b.damaged = b.wet = true; }); g.run.happyDirty = true; g.city.money = 700; },
  // session R2: homes people wait for and no money to repair one; a debt that would take years
  credit: (g) => { broken(g, (b) => { b.damaged = b.wet = true; }); },
  creditBurnt: (g) => { broken(g, g.burnDown); },
  slow: (g) => { while (g.balance() > 60 && g.put('fireStation')); while (g.balance() > 0 && g.city.tax > 0) { g.city.tax--; g.run.happyDirty = true; } if (g.balance() <= 0) g.city.tax++; g.run.happyDirty = true; g.city.money = -(g.balance() * 14); },
  // session S3: homes on the shore and a flood that is announced
  rising: (g) => { g.city.money = 50000; shoreHomes(g, 8); g.city.floodNext = { month: g.city.month + 1, reach: 3 }; },
  leaving: (g) => { g.city.tax = 13; g.of('factory').filter((b, i) => i % 2).forEach((b) => { b.closed = true; }); g.run.happyDirty = true; g.refreshStats(); const n = g.city.stats.population; g.city.pops = [n + 160, n + 90, n + 50, n]; g.city.money = 5000; },
  // one park and one shop, with a level to come, for a whole town: the crowd is what drives the people away
  crowd: (g) => { for (const t of ['park', 'shop']) { g.of(t).slice(1).forEach(g.demolish); const b = g.of(t)[0]; if (!g.nextLevelOf(b)) b.up--; } g.city.money = 1e6; while (g.city.stats.jobs < g.city.stats.workforce && g.put('factory')) g.refreshStats(); g.run.happyDirty = true; g.refreshStats(); const n = g.city.stats.population; g.city.pops = [n + 160, n + 90, n + 50, n]; g.city.money = 5000; },
  empty: (g) => { g.city.money = 1e6; for (let k = 0; k < 14; k++) g.put('house'); g.of('park').slice(2).forEach(g.demolish); g.city.emptyMonths = 7; g.city.money = 2500; },
  // session E1: more grand hotels than guests, a port closed while its city needs the money, offices with no university
  hotels: (g) => { g.city.money = 1e7; let b; while (g.balance() > -420 && (b = g.put('hotel'))) while (g.upgrade(b)); lose(g); g.city.money = 500; },
  port: (g) => { g.city.money = 1e6; const h = harbour(g); g.upgrade(h); for (const f of g.of('factory')) g.upgrade(f); g.closeBuilding(h); while (g.balance() > -420 && g.put('fireStation')); lose(g); g.city.money = 4000; },
  desks: (g) => { g.city.money = 1e6; g.city.tax = 9; g.of('factory').forEach(g.demolish); for (const u of g.of('school').slice(1)) g.demolish(u); const s = g.of('school')[0]; if (s && s.up) s.up = 0; g.refreshStats(); while (g.city.stats.jobs < g.city.stats.workforce * 0.75 && g.put('office', s)) g.refreshStats(); g.run.happyDirty = true; g.refreshStats(); const n = g.city.stats.population; g.city.pops = [n + 160, n + 90, n + 50, n]; g.city.money = 9000; }
};
// the chip a made trouble comes up as
const chipOf = (kind) => ({ crowd: 'leaving', desks: 'leaving', hotels: 'loss', port: 'loss', credit: 'damaged', creditBurnt: 'burned', slow: 'debt' }[kind] || kind);
// the city as it stands, saved and opened again: the same month can be played with and without a way
const copy = (g) => JSON.stringify(g.city, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));

for (const level of ['easy', 'medium', 'hard']) for (const kind in TROUBLES) {
  const g = open(cityAt(level, 70));
  TROUBLES[kind](g);
  g.refreshStats();
  const t = g.troubles().find((x) => x.kind === chipOf(kind));
  if (!t) { fail(level + ': ' + kind + ' did not come up'); continue; }
  const n = g.wayOut(t).length;
  if (!n) fail(level + ': no way out of ' + kind);
  if (kind === 'crowd') {
    const list = g.wayOut(t).filter((w) => w.why === 'crowd');
    ok(list.some((w) => w.act === 'upgrade'), level + ': the card names the crowd, with the next level as a way out (' + g.wayOut(t).map((w) => w.act + ' ' + (w.type || '') + ' ' + (w.why || '')).join(', ') + ')');
    for (const w of list) { const c = g.crowdOf(w.b); ok(c.crowded && c.visitors === w.n && c.serves === w.all, level + ': ' + w.act + ' says how many visitors ' + w.b.type + ' has: ' + w.n + ' / ' + w.all); }
  }
  if (/^credit/.test(kind)) ok(g.wayOut(t)[0].act === 'credit' && g.troubles()[0].kind === t.kind, level + ': ' + kind + ': the first chip and its first row put the homes right on credit (' + g.troubles().map((x) => x.kind) + '; ' + g.wayOut(t).map((w) => w.act) + ')');
  if (kind === 'slow') ok(t.slow && g.wayOut(t)[0].act === 'sell' && -g.wayOut(t)[0].cost >= -g.city.money, level + ': a debt of ' + t.back + ' months: the first way pays it at once ($' + -g.wayOut(t)[0].cost + ' for $' + -g.city.money + ')');
  // E1: the first row names what is wrong
  const acts = g.wayOut(t).map((w) => w.act + ' ' + (w.type || (w.b && w.b.type) || (w.list && w.list.length && w.list[0].type) || '') + ' ' + (w.why || '')).join(', ');
  if (kind === 'hotels') ok(g.wayOut(t).some((w) => w.act === 'close' && w.list.some((b) => b.type === 'hotel')), level + ': the way out of too many hotels closes some of them (' + acts + ')');
  if (kind === 'port') ok(/^open harbour/.test(acts), level + ': the first way opens the closed port again (' + acts + ')');
  if (kind === 'desks') ok(/upgrade school desks/.test(acts), level + ': offices with empty desks: a school becomes a university (' + acts + ')');
  for (let k = 0; k < n; k++) {
    // the same city twice: the second one takes the way
    const a = open(cityAt(level, 70)), b = open(cityAt(level, 70));
    for (const q of [a, b]) { TROUBLES[kind](q); q.refreshStats(); }
    const w = b.wayOut(b.troubles().find((x) => x.kind === chipOf(kind)))[k], name = level + ' ' + kind + ': ' + w.act + (w.what ? ' ' + w.what : '') + (w.type ? ' ' + w.type : '');
    ways++;
    const was = { month: b.balance(), draw: b.city.stats.draw, money: b.city.money, jobs: b.city.stats.employed };
    if (w.short || !b.takeWay(w)) { if (LIST) console.log('  ' + name + ', $' + w.cost + (w.short ? ' (too dear)' : ', the player\'s hand')); continue; }
    if (b.city.money !== was.money - w.cost) fail(name + ': it says $' + w.cost + ' and took $' + (was.money - b.city.money));
    if (!w.gain) { if (LIST) console.log('  ' + name + ', $' + w.cost); continue; }
    const now = { month: b.balance() - was.month, draw: b.city.stats.draw - was.draw, jobs: b.city.stats.employed - was.jobs };
    // (on credit: the people come home with the month's end)
    if (w.act !== 'credit') for (const f in now) if (Math.abs(now[f] - w.gain[f]) > 1) fail(name + ': ' + f + ' ' + now[f] + ', the button said ' + w.gain[f]);
    a.month(); b.month();
    // the money of the month that follows, against the same month without it: the people who came or left in it apart
    const net = (q) => q.city.stats.income - q.city.stats.expense, people = Math.abs(b.city.stats.population - a.city.stats.population);
    // … and who came in both and finds work only where the way made room for it
    const more = Math.max(0, b.city.stats.employed - a.city.stats.employed - (w.gain.jobs || 0)) * b.city.stats.taxBiz / Math.max(1, b.city.stats.employed);
    const brought = net(b) - net(a), slack = 2 + more + people * b.city.tax / 100 * 45 + Math.abs(w.gain.month) * 0.04;
    if (Math.abs(brought - w.gain.month) > slack) fail(name + ': the next month brought $' + brought + ', the button said $' + w.gain.month);
    if (LIST) console.log('  ' + name + ': says $' + w.gain.month + ' a month, brought $' + brought + ' (' + people + ' people differ); newcomers ' + w.gain.draw + ' / ' + now.draw);
  }
}

// ---------- the loops ----------
{
  // build and undo: the money and the trees are as they were
  const g = open(cityAt('medium', 70));
  g.city.money = 50000;
  const before = copy(g).replace(/"nextId":\d+/, '');
  const N = g.MAP_SIZE;
  let tried = 0;
  for (const type of ['house', 'park', 'factory', 'school', 'stadium']) for (let i = 0; i < N * N && tried < 40; i += 37) if (g.placeCheck(type, i % N, (i / N) | 0).ok) { g.demolish(g.placeBuilding(type, i % N, (i / N) | 0)); tried++; }
  g.refreshStats();
  ok(copy(g).replace(/"nextId":\d+/, '') === before, 'build and undo leaves the city as it was (' + tried + ' times)');
  const b = g.put('park'), money = g.city.money;
  g.month();
  ok(g.demolishCost(b) === -Math.round(g.def(b).price / 2), 'a month later half the price comes back');
  const m = g.city.money; void money;
  g.demolish(b);
  ok(g.city.money === m + g.BUILDINGS.park.price / 2, 'and that is what is paid');
}
{
  // a new station that has sent its truck can't be undone
  const g = open(cityAt('medium', 70));
  g.city.money = 9000;
  g.of('fireStation').forEach(g.demolish);
  const s = g.put('fireStation');
  g.refreshStats();
  const h = g.homesInReach(s)[0] || g.city.buildings.find((q) => q.type !== 'fireStation' && Math.hypot(q.x - s.x, q.y - s.y) < g.def(s).cover - 1 && q.connected);
  g.startFire(h);
  for (let i = 0; i < 12; i++) g.cityUpdate(0.25);
  ok(g.run.trucks.length > 0 && !g.isNew(s) && g.demolishCost(s) > -g.def(s).price, 'a station that has helped is not undone for its whole price');
}
{
  // an attraction moved to and fro every month: never counted twice, and it costs more than nothing
  const g = open(cityAt('medium', 70));
  g.city.money = 1e6;
  const s = g.put('stadium');
  g.month();
  // (the thanks of a wish may end in this very month)
  g.run.statsDirty = true;
  g.refreshStats();
  const at = [s.x, s.y], draw = g.city.stats.draw;
  const spot = () => { for (let y = 0; y < 45; y++) for (let x = 0; x < 45; x++) if (g.moveCheck(s, x, y).ok && Math.hypot(x - s.x, y - s.y) > 8) return [x, y]; };
  const p = spot(), money = g.city.money;
  g.moveBuilding(s, p[0], p[1]);
  g.moveBuilding(s, at[0], at[1]);
  g.refreshStats();
  ok(g.city.stats.draw === draw && money - g.city.money >= 2 * g.moveCost(s), 'moving to and fro brings nothing and costs a fifth each time');
}
{
  // closed for the month's end, opened after it; and closed for good
  const run = (what) => { const g = open(cityAt('medium', 70)); g.city.money = 20000; const list = g.city.buildings.filter(g.canClose); const m0 = g.city.money; for (let k = 0; k < 12; k++) { if (what || !k) { if (what) list.forEach(g.closeBuilding); } g.month(); if (what === 'flip') list.forEach(g.openBuilding); } return { won: g.city.money - m0, pop: g.city.stats.population }; };
  const kept = run(''), flip = run('flip');
  ok(flip.won < kept.won, 'closing for the month\'s end and opening after it loses money ($' + Math.round(flip.won) + ' a year, $' + Math.round(kept.won) + ' with everything open)');
}
{
  // the stations closed until it burns
  const g = open(cityAt('medium', 70));
  g.city.money = 20000;
  const all = g.of('fireStation');
  all.forEach(g.closeBuilding);
  g.refreshStats();
  const h = g.city.buildings.find((b) => b.type === 'house' && b.connected && all.some((s) => Math.hypot(b.x - s.x, b.y - s.y) < g.def(s).cover - 1));
  g.startFire(h);
  all.forEach(g.openBuilding);
  for (let i = 0; i < 40; i++) g.cityUpdate(0.25);
  ok(!g.run.trucks.length && (h.fire > 0 || h.ruin), 'a station opened when it burns does not help at this fire');
}
for (const level of ['easy', 'medium', 'hard']) {
  // R2: a repair on credit is a loan, to the dollar: the same city that had the money for it has that much more in the end
  const paid = open(cityAt(level, 70)), owes = open(cityAt(level, 70));
  for (const q of [paid, owes]) { TROUBLES.credit(q); q.refreshStats(); }
  const w = owes.wayOut(owes.troubles().find((t) => t.kind === 'damaged'))[0], ids = w.list.map((b) => b.id);
  paid.city.money += 5000;
  ok(!paid.wayOut(paid.troubles().find((t) => t.kind === 'damaged')).some((q) => q.act === 'credit'), level + ': who can pay is lent nothing');
  owes.takeWay(w);
  for (const b of paid.city.buildings) if (ids.includes(b.id)) paid.repair(b);
  let back = 0;
  for (let k = 0; k < 24; k++) { if (owes.city.money < 0) back = k + 1; for (const q of [paid, owes]) q.month(); }
  ok(Math.round(paid.city.money - owes.city.money) === 5000 && paid.city.stats.population === owes.city.stats.population && !owes.city.rescues, level + ': two years later the city that borrowed $' + w.debt + ' is as large, and the money apart is what the other one was given');
  ok(back <= w.back + 1, level + ': the debt is paid after ' + back + ' months, the button said ' + w.back);
  // borrowing and leaving the debt to the region (no tax until it steps in): never better than paying it back
  const leaves = open(cityAt(level, 70));
  TROUBLES.credit(leaves);
  leaves.refreshStats();
  leaves.takeWay(leaves.wayOut(leaves.troubles().find((t) => t.kind === 'damaged'))[0]);
  const pays = open(copy(leaves), false, true);
  leaves.city.tax = 0;
  let months = 0;
  while (!leaves.city.rescues && months < 24) { leaves.month(); months++; }
  leaves.city.tax = 9;
  leaves.city.helped.closed.forEach((id) => pays.closeBuilding(pays.city.buildings.find((b) => b.id === id)));
  pays.month(36); leaves.month(36 - months);
  ok(leaves.city.rescues === 1 && leaves.city.money < pays.city.money, level + ': three years later the city that left its debt to the region has $' + leaves.city.money + ' and ' + leaves.city.stats.population + ' residents, the one that closed the same buildings and paid it back $' + pays.city.money + ' and ' + pays.city.stats.population);
}
for (const level of ['easy', 'medium', 'hard']) {
  // living on the region's help: every debt left to it and everything opened again, against a player who closes what he can't
  // pay, and leaves it so or opens it again once the city can carry it: the better of the two
  const run = (lives, opens) => {
    const g = open(cityAt(level, 70));
    TROUBLES.debt(g);
    let help = 0;
    for (let k = 0; k < 120; k++) {
      if (lives) g.city.buildings.filter((b) => b.closed).forEach((b) => { if (g.city.money > g.openCost(b)) g.openBuilding(b); });
      else if (g.city.money < 0 && g.balance() < 0) { const w = g.wayOut(g.troubles()[0])[0]; if (w) g.takeWay(w); }
      else if (opens) g.city.buildings.filter((b) => b.closed).forEach((b) => { if (g.city.money > g.openCost(b) && g.balance() > g.def(b).upkeep * g.DIFFICULTY[level].upkeepMul) g.openBuilding(b); });
      const r = g.city.rescues || 0;
      g.month();
      if ((g.city.rescues || 0) > r) help += g.city.helped.debt + g.city.helped.grant;
    }
    return { money: Math.round(g.city.money), pop: g.city.stats.population, rescues: g.city.rescues || 0, help: Math.round(help) };
  };
  const lives = run(true), pays = [run(false), run(false, true)].sort((a, b) => b.money - a.money)[0];
  ok(lives.money < pays.money, level + ': ten years on the region\'s help ($' + lives.money + ', ' + lives.pop + ' residents, helped ' + lives.rescues + ' x with $' + lives.help + ') are poorer than ten years of closing what is too dear ($' + pays.money + ', ' + pays.pop + ' residents, helped ' + pays.rescues + ' x)');
}
{
  // a ruin rebuilt and sold, a damaged building repaired and sold: no money made
  const g = open(cityAt('medium', 70));
  g.city.money = 50000;
  const m = g.city.money, list = [g.of('school')[0], g.of('factory')[0], g.of('house')[0], g.of('park')[0]].filter(Boolean);
  for (const b of list) { g.burnDown(b); g.rebuild([b]); g.demolish(b); }
  ok(g.city.money <= m, 'a ruin rebuilt and sold brings nothing');
}

{
  // the levels: built, given every level and undone in its month costs nothing; a month later half of all that was paid
  // comes back; burnt, it is rebuilt with its levels for half of it, moved for a fifth, closed and opened with them
  const g = open(cityAt('medium', 70));
  g.city.money = 1e6;
  const port = harbour(g), lot = [port.x, port.y];
  g.demolish(port);
  const put = (type) => (type === 'harbour' ? g.placeBuilding(type, ...lot) : g.put(type));
  for (const type of ['park', 'shop', 'factory', 'school', 'clinic', 'office', 'hotel', 'harbour']) {
    const top = g.BUILDINGS[type].levels.length, paid = g.BUILDINGS[type].price + g.BUILDINGS[type].levels.reduce((n, l) => n + l.price, 0), m = g.city.money;
    const a = put(type);
    while (g.upgrade(a));
    ok(a.up === top && m - g.city.money - paid >= 0 && m - g.city.money - paid < 100, type + ': every level is bought, one after the other, for $' + paid);
    g.demolish(a);
    ok(g.city.money === m, type + ': undone with its levels in its month, all the money is back');
    const b = put(type);
    while (g.upgrade(b));
    g.month();
    g.burnDown(b);
    const cost = g.rebuildCost(b);
    g.rebuild([b]);
    ok(!b.ruin && b.up === top && cost === Math.round(paid / 2), type + ': rebuilt with its levels for $' + cost);
    if (g.closeBuilding(b)) { g.openBuilding(b); ok(b.up === top && !b.closed, type + ': closed and opened with its levels'); }
    ok(g.moveCost(b) === Math.round(paid / 5) && g.demolishCost(b) === -Math.round(paid / 2), type + ': moving costs $' + g.moveCost(b) + ', pulling it down brings $' + -g.demolishCost(b));
    g.demolish(b);
  }
}

// ---------- E1: what the city lives on ----------
for (const level of ['easy', 'medium', 'hard']) {
  // the figure of a ghost and of a card is what the budget then has, and what the month brings
  const g = open(cityAt(level, 70));
  g.city.money = 1e6;
  const earned = () => { g.refreshStats(); const m = g.moneyAt(g.city.tax); return m.earnHarbour + m.earnHotels; };
  const step = (what, says, make) => { const was = earned(); says = says(); make(); ok(earned() - was === says, level + ': ' + what + ' was to earn $' + says + ' more a month and earns $' + (earned() - was)); };
  let h = null;
  const spare = harbour(g), at = [spare.x, spare.y];
  g.demolish(spare);
  step('a harbour', () => g.earnsMore(g.BUILDINGS.harbour, 'harbour'), () => { h = g.placeBuilding('harbour', ...at); });
  for (let k = 0; k < 5; k++) step('hotel ' + (k + 1), () => g.earnsMore(g.BUILDINGS.hotel, 'hotel'), () => g.put('hotel'));
  step('a stadium for the hotels', () => (g.taken('stadium') ? 0 : g.earnsMore(g.BUILDINGS.stadium, 'stadium')), () => { if (!g.taken('stadium')) g.put('stadium'); });
  step('a factory for the harbour', () => g.earnsMore(g.BUILDINGS.factory, 'factory'), () => g.put('factory'));
  step('the port', () => g.earnsOf(g.LEVELS.harbour[1]) - g.earnsOf(g.LEVELS.harbour[0]), () => g.upgrade(h));
  const hotel = g.of('hotel')[0];
  step('a grand hotel', () => g.earnsOf(g.LEVELS.hotel[1]) - g.earnsOf(g.LEVELS.hotel[0]), () => g.upgrade(hotel));
  step('a hotel closed', () => -g.earnsLess(hotel), () => g.closeBuilding(hotel));
  g.openBuilding(hotel);
  const m = g.moneyAt(g.city.tax);
  ok(m.taxRes + m.taxBiz + m.earnHarbour + m.earnHotels === m.income, level + ': the rows of the budget add up to the income of $' + m.income);
  // a flood leaves the harbour as it is
  g.startFlood();
  for (let i = 0; i < 200 && g.city.flood; i++) g.cityUpdate(0.25);
  ok(!h.damaged && !h.ruin, level + ': a flood does the harbour no harm');
  // moved along the shore it keeps its level and works as before
  let to = null;
  for (let y = 0; y < g.MAP_SIZE && !to; y++) for (let x = 0; x < g.MAP_SIZE && !to; x++) if (g.moveCheck(h, x, y).ok && (Math.abs(x - h.x) > 2 || Math.abs(y - h.y) > 2)) to = [x, y];
  ok(to && g.onShore(g.def(h), ...to) && g.moveBuilding(h, ...to) && h.up === 1, level + ': a port moves along the shore with its level');
}

// ---------- S3: the announced flood, the beach, the trees ----------
for (const level of ['easy', 'medium', 'hard']) {
  const g = open(cityAt(level, 70));
  g.city.money = 1e6;
  g.city.cheatUnlockAll = true;
  const homes = shoreHomes(g, 8), at = homes[0], N = g.MAP_SIZE;
  let beach = null;
  for (let y = 0; y < N && !beach; y++) for (let x = 0; x < N && !beach; x++) if (Math.hypot(x - at.x, y - at.y) < 12 && g.placeCheck('beach', x, y).ok) beach = g.placeBuilding('beach', x, y);
  g.city.month = 73; g.city.buildings.forEach((b) => { b.builtAt = 0; });          // February: the next month may bring a flood
  g.disasters();
  ok(g.city.floodNext && !g.city.flood && g.city.floodNext.month === 74, level + ': a flood is announced a month before it comes');
  const said = g.troubles().find((t) => t.kind === 'rising'), list = g.inDanger().map((b) => b.id);
  ok(said && said.n === list.length && homes.every((h) => list.includes(h.id) || g.floodDist(3)[g.idx(h.x, h.y)] > 1), level + ': the card counts the buildings in its reach: ' + (said && said.n));
  const twin = open(copy(g), false, true);
  const flood = (q) => { q.city.month = 74; q.disasters(); ok(q.city.flood && !q.city.floodNext, level + ': and it comes'); q.city.buildings.forEach((b) => { b.fire = 0; }); for (let i = 0; i < 30; i++) q.cityUpdate(0.25); return q.city.buildings.filter((b) => b.wet).map((b) => b.id); };
  const hit = flood(g);
  ok(hit.sort().join() === list.sort().join(), level + ': it damages just those it said: ' + hit.length + ' of ' + list.length);
  ok(!g.city.buildings.find((b) => b.id === beach.id).damaged, level + ': and not the beach');
  const w = twin.wayOut(twin.troubles().find((t) => t.kind === 'rising')).find((q) => q.act === 'wall');
  ok(w && twin.takeWay(w), level + ': the card builds the wall');
  if (w) { const left = flood(twin); ok(left.length === w.n, level + ': behind it ' + left.length + ' buildings are damaged, the button said ' + w.n); }
}
{
  // the beach stops no water: the tiles behind it are reached as before
  const g = open(cityAt('medium', 70));
  g.city.money = 1e6; g.city.cheatUnlockAll = true;
  const before = g.floodDist(3).join();
  for (const [x, y] of g.goodTiles('beach').filter((_, k) => k % 3 === 0)) g.placeBuilding('beach', x, y);
  ok(g.of('beach').length > 5 && g.floodDist(3).join() === before, 'a flood goes over ' + g.of('beach').length + ' beaches as over bare sand');
}
{
  // trees: planted and taken away in their month costs nothing, later nothing comes back; the bonus needs a year and the land under them
  const g = open(cityAt('medium', 70)), N = g.MAP_SIZE;
  g.city.money = 50000;
  let h = null, spot = null;
  for (const b of g.of('house')) {
    if (h || g.treesNear[g.idx(b.x, b.y)] > 0) continue;
    const free = [];
    for (let y = b.y - 2; y <= b.y + 2; y++) for (let x = b.x - 2; x <= b.x + 2; x++) if (g.inMap(x, y) && g.city.terrain[g.idx(x, y)] === g.T_GRASS && g.placeCheck('house', x, y).ok) free.push([x, y]);
    if (free.length >= 4) { h = b; spot = free.slice(0, 4); }
  }
  if (!h) fail('no house with four free tiles round it'); else {
    const nature = () => { const p = g.houseHappiness(h).parts.find((q) => q.text === 'Trees nearby'); return p ? p.delta : 0; };
    const clean = copy(g), m = g.city.money;
    g.applyLine('trees', spot);
    ok(g.city.money === m - 4 * g.TREE_PRICE && nature() === 0, 'four trees cost $' + (m - g.city.money) + ' and bring nothing while they are young');
    // a house built over a young tree and undone puts it back
    const over = g.placeBuilding('house', ...spot[0]);
    g.demolish(over);
    ok(g.city.terrain[g.idx(...spot[0])] === g.T_YOUNG, 'an undo gives the young tree back');
    g.applyLine('bulldoze', spot);
    ok(g.city.money === m, 'taken away in their month: all the money is back');
    g.month();
    ok(!g.city.planted && clean.length > 0, 'and nothing of them is left');
    g.applyLine('trees', spot);
    g.month();
    const m1 = g.city.money;
    g.applyLine('bulldoze', [spot[3]]);
    ok(g.city.money === m1, 'a month later nothing comes back');
    g.applyLine('trees', [spot[3]]);
    g.month(11);
    g.refreshStats();
    ok(nature() === 0, 'three trees of four are grown: no bonus yet');
    g.month(1);
    g.refreshStats();
    ok(nature() === g.NATURE_TREES, 'all four are grown: the house has its ' + g.NATURE_TREES + ' points');
    const m2 = g.city.money;
    g.applyLine('bulldoze', [spot[0]]);
    g.refreshStats();
    ok(nature() === 0 && g.city.money === m2 - g.FOREST_CLEAR_PRICE, 'one is cut: the points are gone, and it cost $' + g.FOREST_CLEAR_PRICE);
  }
}
// ---------- towers (session H1) ----------
{
  const g = open(cityAt('medium', 130));
  g.city.money = 1e6;
  g.repairAll();
  const towers = () => g.of('house').filter((h) => h.level === g.TOWER_LEVEL), hospitals = () => g.of('clinic').filter((b) => g.def(b).towers);
  if (!hospitals().length) g.upgrade(g.of('clinic')[0] || g.put('clinic'));
  const one = hospitals()[0], at = g.towersAt(one.x, one.y, one).homes, had = towers().length;
  g.month(24);
  const grew = towers().length - had;
  ok(grew > 0 && grew <= 24 / g.TOWER_MONTHS * hospitals().length, 'two years with ' + hospitals().length + ' hospital(s) bring ' + grew + ' towers, one every ' + g.TOWER_MONTHS + ' months each (' + at + ' blocks near the first)');
  // a burnt tower: rebuilt as a block, a tower again while its people wait
  const t = towers().filter((h) => h.residents > 80)[0], people = t.residents;
  g.burnDown(t);
  g.month();
  g.rebuild([t]);
  ok(t.level === g.BLOCK_LEVEL && t.away === people, 'a burnt tower is rebuilt as an apartment block, ' + t.away + ' residents wait');
  let months = 1;
  while (t.level < g.TOWER_LEVEL && months < 12) { g.month(); months++; }
  g.month();
  ok(months <= 6 && t.residents >= people, '… and is a tower with its ' + people + ' residents again after ' + months + ' months');
  // without a hospital: a tower stays one, nothing new grows, and the blocks' card shows the one that does not work
  const list = towers(), n = list.length;
  hospitals().forEach(g.closeBuilding);
  g.month(12);
  ok(towers().length === n && list.every((h) => h.level === g.TOWER_LEVEL), 'with the hospitals closed the ' + n + ' towers stay towers and no other grows');
  const block = g.homesInReach(one).find((h) => h.level === g.BLOCK_LEVEL);
  if (block) ok(!g.placeLetsGrow(block) && g.hospitalNear(block).stop === 'broken', '… and a block nearby knows which hospital to open');
  g.city.buildings.filter((b) => b.type === 'clinic').forEach(g.openBuilding);
  // moved away and sold: the towers stay as well
  hospitals().forEach((b) => { for (let y = 0, moved = false; y < 44 && !moved; y++) for (let x = 0; x < 44 && !moved; x++) if (Math.hypot(x - b.x, y - b.y) > 6 && g.moveCheck(b, x, y).ok) moved = g.moveBuilding(b, x, y); });
  g.of('clinic').forEach(g.demolish);
  g.month(3);
  ok(towers().length === n, '… moved or sold: the towers stay too');
}

// ---------- a city saved before these rules ----------
{
  const c = JSON.parse(cityAt('medium', 70)), old = c.city || c;
  for (const k of ['mapKind', 'planted', 'floodNext', 'rescues', 'helpUntil', 'helped', 'pops', 'emptyMonths', 'told']) delete old[k];
  // the second level was a yes or no
  for (const b of old.buildings) if (b.type !== 'house' && b.type !== 'embankment') b.up = b.id % 2 === 0; else b.up = false;
  for (const b of old.buildings) for (const k of ['closed', 'openedAt', 'builtAt', 'cut', 'was', 'away', 'awayTill', 'wet']) delete b[k];
  if (old.stats) delete old.stats.thin;
  old.money = -300; old.debtMonths = 2;
  const g = open(JSON.stringify(c));
  g.city.cheatUnlockAll = false;
  for (let k = 0; k < 24; k++) { for (const t of g.troubles()) g.wayOut(t); g.month(); }
  ok(g.city.buildings.every((b) => Number.isInteger(b.up) && g.def(b)) && g.city.buildings.some((b) => b.up === 1), 'an old save\'s upgraded buildings are of the second level');
  const bad = [g.city.money, g.city.stats.population, g.city.stats.draw, g.balance()].some((v) => !Number.isFinite(v)) || g.city.buildings.some((b) => !Number.isFinite(b.happy) || !Number.isFinite(b.residents));
  ok(!bad && g.city.stats.population > 0, 'an old save plays on for two years: ' + g.city.stats.population + ' residents, $' + Math.round(g.city.money));
}

// ---------- fires that grow (S5) ----------
for (const level of ['easy', 'medium', 'hard']) {
  const run = (g, seconds) => { for (let i = 0; i < seconds * 4; i++) g.cityUpdate(0.25); };
  // no station: the fire goes only to what touches it, and never to what is green
  const g = open(cityAt(level, 70));
  g.of('fireStation').forEach(g.demolish);
  g.refreshStats();
  ok(g.unprotected().length === g.city.buildings.filter((b) => g.BUILDINGS[b.type].burns && !b.ruin).length, level + ': with no station every building that can burn has the sign');
  const lit = [], told = [];
  g.city.burnt = [];
  g.GameEvents.on('fireSpread', (e) => { lit.push(e.b); if (!g.touching(e.b).some((q) => q.fire || q.ruin)) fail(level + ': a fire jumped to a building that touches none that burns'); });
  g.GameEvents.on('burnedDown', (e) => told.push(e.year));
  for (const h of g.of('house').slice(0, 20)) if (!h.fire && !h.ruin) g.startFire(h);
  run(g, 90);
  ok(lit.length > 0 && !g.city.buildings.some((b) => b.fire), level + ': twenty fires jumped ' + lit.length + ' times and went out');
  ok(told.length > 20 && told[told.length - 1] === told.length, level + ': the banner counts the ' + told.length + ' burnt');
  ok(!g.of('park').some((b) => b.damaged) && !g.city.buildings.some((b) => b.ruin && !g.BUILDINGS[b.type].burns), level + ': nothing green burned');

  // in the cover of a station: more fires than it has firefighters, and none burns down, jumps or costs anything
  const c = open(cityAt(level, 110)), money = c.city.money, saw = [];
  delete c.city.firesTold;
  c.refreshStats();
  const near = c.of('house').filter((b) => c.isProtected(b)).slice(0, 8);
  c.GameEvents.on('extinguished', (e) => saw.push(e.calm));
  let jumps = 0;
  c.GameEvents.on('fireSpread', () => jumps++);
  c.GameEvents.on('burnedDown', () => jumps++);
  near.forEach((b) => c.startFire(b));
  while (c.city.buildings.some((b) => b.fire)) c.disastersUpdate(0.25);
  ok(near.length > 4 && saw.length === near.length && !jumps && near.every((b) => b.mends && b.damaged), level + ': ' + near.length + ' fires at once in a cover are all put out');
  ok(saw.filter((v) => !v).length === 1, level + ': and told once');
  ok(!c.damagedBuildings().length && !c.repair(near[0]) && c.city.money === money && !c.upgradeCheck(c.of('shop')[0] || {}) === !c.of('shop')[0], level + ': nothing to repair, nothing paid');
  c.month();
  ok(near.every((b) => !b.mends && !b.damaged), level + ': and mended when the month ends');
  // a save in the middle of it all
  c.startFire(near[0]); c.startFire(near[1]);
  for (let i = 0; i < 4 * 18; i++) c.disastersUpdate(0.25);
  const twin = open(c.store(), false, true), left = twin.city.buildings.filter((b) => b.mends).length;
  twin.month();
  ok(left > 0 && !twin.city.buildings.some((b) => b.mends), level + ': a city saved while they mend goes on');
}

// ---------- a city of the five titles under the seven ----------
{
  const old = (months, milestone, change) => {
    const c = JSON.parse(cityAt('medium', months));
    c.rules = 3; c.milestone = milestone;
    delete c.titledAt; delete c.goal;
    if (change) change(c);
    return open(JSON.stringify(c), true);
  };
  const name = (g) => g.MILESTONES[g.city.milestone].name;
  // Metropolis was the title of 3 000 residents: far fewer than it asks for today
  const m = old(150, 4), pop = m.city.stats.population;
  ok(name(m) === 'Metropolis' && pop < m.MILESTONES[m.city.milestone].pop, 'an old Metropolis of ' + pop + ' residents is a Metropolis still');
  ok(['airport', 'stadium', 'zoo'].every((t) => m.unlocked(t)) && m.levelOpen(m.BUILDINGS.shop.levels[1]) && m.levelOpen(m.BUILDINGS.stadium.levels[0]), '… and nothing it had is locked');
  m.month(36);
  ok(name(m) === 'Metropolis' && m.city.stats.population > 0.9 * pop, '… three years later too, with ' + m.city.stats.population + ' residents');
  const c = old(100, 3);
  ok(name(c) === 'City', 'an old City is a City');
  c.month(24);
  ok(c.city.milestone >= 3, '… and never less');
  const n = open(cityAt('medium', 170), true);
  ok(name(n) === 'Big City' && n.city.titledAt[4] > 0, 'a new Big City is loaded as one');
}

console.log(failed ? 'FAIL: ' + failed + ' promises broken or loops open' : 'ok: ' + ways + ' ways keep what they promise, no loop pays, an old save plays on and keeps its title');
process.exit(failed ? 1 : 0);
