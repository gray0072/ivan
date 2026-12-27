#!/usr/bin/env node
'use strict';

// City Builder — the Central Station and its two trains, one percent of tax, the list of what can be upgraded (session G3; plain Node, run
// by run-order.sh). In cities played by the bot (rules: sim/economy.js, sim/upgrades.js):
//   trains   what a button says is what the month brings: newcomers or dollars, by the jobs nobody has taken, up to a limit; only one of
//            the two; turned for nothing at any time; nobody comes without free jobs, or while it is closed, burnt or without a road
//   loops    turned back and forth, closed and opened, moved, sold, undone, built again, saved and loaded: nothing is won by it
//   tax      the figures of the budget card are what whatIf() finds and what the next month brings; asking changes nothing; a city that
//            asks too much tax is told so, and only while people and not money are missing
//   list     every row: its figures are what the month brings when the level is bought; the best bargain first; nothing that cannot be
//            bought; asking changes nothing
//   save     a save from before the station, and one with it, load and play on
//
//   node city-builder/tools/station-check.js                     (about 20 s)
//   node city-builder/tools/station-check.js --list              every step
//   node city-builder/tools/station-check.js --saves <folder>    also the saves (*.json) of that folder, made by an older game

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIST = process.argv.includes('--list');
let failed = 0, steps = 0;
const ok = (yes, text) => { steps++; if (!yes) { failed++; console.log('FAIL ' + text); } else if (LIST) console.log('  ok: ' + text); };

const saves = {};
const saveOf = (name, months) => saves[name + months] = saves[name + months] || saveAt(name, 'medium', 3, months).save;
// a city without disasters, wishes and titles; `change` may edit the saved city first
function open(save, change) {
  const ctx = load(), g = ctx.api, d = JSON.parse(save);
  ctx.seed(5);
  g.js = ctx.run;
  if (change) change(d);
  ctx.run('monthDisasters = () => {}; askWish = () => null; titleReached = () => false;');
  ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(JSON.stringify(d)) + '); city = Storage.loadCity(); city.flood = null; delete city.floodNext; for (const b of city.buildings) { b.fire = 0; b.damaged = false; delete b.mends; } reindex(); refreshStats();');
  g.month = (n = 1) => { for (let i = 0; i < n; i++) ctx.run('monthStep(); refreshStats();'); };
  g.save = () => { ctx.run('Storage.saveCity(city)'); return ctx.run('localStorage.getItem(SAVE_KEY)'); };
  g.dirty = () => { ctx.run('run.linksDirty = run.happyDirty = run.statsDirty = true'); g.refreshStats(); };
  return g;
}
const NO_STATION = (d) => { d.buildings = d.buildings.filter((b) => b.type !== 'station'); d.milestone = 5; d.money = 1e6; delete d.trains; delete d.festival; };
const metropolis = (name = 'offices') => open(saveOf(name, 260), NO_STATION);
function build(g) {
  const at = g.hasLot('station') ? g.bestLot('station') : null, c = at ? null : g.clearingFor('station');
  const b = at ? g.placeBuilding('station', at.x, at.y) : c && g.placeCleared('station', c.x, c.y);
  g.refreshStats();
  return b;
}
const line = (g) => (g.cityDraw().parts.find((p) => p.text === 'Central Station') || { delta: 0 }).delta;
const paid = (g) => g.moneyAt(g.city.tax).earnTrains;
const left = (g) => { const m = g.moneyAt(g.city.tax); return m.income - m.expense; };

// ---------- trains ----------
{
  const g = metropolis(), was = g.city.money, draw0 = g.cityDraw().total;
  const s = build(g);
  ok(!!s && g.isWorking(s) && was - g.city.money >= g.BUILDINGS.station.price, 'the station stands and works');
  const { TRAIN_JOBS_PER: PER, TRAIN_PEOPLE_MOST: MOST, TRAIN_PAYS: PAYS, TRAIN_JOBS_MOST: FULL } = g;
  const free = Math.max(0, g.city.stats.jobs - g.city.stats.workforce);
  ok(g.freeJobs() === free && free > 0, free + ' jobs are free');
  ok(g.trainsFor() === 'live' && line(g) === Math.min(MOST, Math.floor(free / PER)) && line(g) === g.trainPeople() && paid(g) === 0, 'they move in: +' + line(g) + ' newcomers, no money');
  ok(g.cityDraw().total >= draw0 + line(g) - 1, 'the city draws them');
  const live = left(g), pays = g.trainPay(), money = g.city.money;
  ok(g.turnTrains('day') && !g.turnTrains('day') && g.city.money === money, 'the other train comes for nothing, once');
  g.refreshStats();
  ok(line(g) === 0 && paid(g) === pays && pays === Math.min(FULL, free) * PAYS && left(g) === live + pays, 'they come for the day: $' + pays + ' a month and no newcomers');
  g.turnTrains('live'); g.refreshStats();
  ok(!('trains' in g.city) && left(g) === live && line(g) === g.trainPeople(), 'and back');
  // by the jobs that are free, up to the limits
  ok([0, PER - 1].every((n) => g.trainPeople(n) === 0) && g.trainPeople(PER) === 1 && g.trainPeople(1e5) === MOST && g.trainPay(0) === 0 && g.trainPay(1e5) === FULL * PAYS, 'at most +' + MOST + ', or $' + FULL * PAYS);
  // a month of each: twins that differ in the train alone
  const a = open(g.save()), b = open(g.save());
  b.turnTrains('day'); b.refreshStats();
  const ma = a.city.money, mb = b.city.money, la = left(a), lb = left(b), da = a.cityDraw().total, db = b.cityDraw().total;
  ok(da - db === g.trainPeople() && lb - la === pays, 'the difference of the two is what the buttons say');
  a.month(); b.month();
  ok(a.city.money === ma + a.city.stats.income - a.city.stats.expense || Math.abs(a.city.money - ma - la) <= Math.abs(la) * 0.06, 'the month pays $' + (a.city.money - ma) + ' (the card said $' + la + ')');
  ok(Math.abs((b.city.money - mb) - (a.city.money - ma) - pays) <= pays * 0.05 + 60, 'the train of the day brought $' + ((b.city.money - mb) - (a.city.money - ma)) + ' more (the button said $' + pays + ')');

  // nobody comes: closed, burning, no road, a ruin
  for (const kind of ['live', 'day']) {
    g.turnTrains(kind);
    const zero = (text) => { g.dirty(); ok(line(g) === 0 && paid(g) === 0, kind + ', ' + text + ': nobody comes'); };
    g.closeBuilding(s); zero('closed'); s.closed = false;
    s.fire = 1; zero('it burns'); s.fire = 0;
    s.ruin = true; zero('burnt down'); delete s.ruin;
    g.dirty(); ok(line(g) + paid(g) > 0, kind + ': and then they come again');
  }
  // what closing something costs says the trains too
  g.turnTrains('day'); g.refreshStats();
  ok(g.js('savedBy(standing("station"))') === g.js('upkeepOf(standing("station"))') - paid(g), 'closing the station saves its upkeep and loses its money');
  // no free jobs
  g.js('freeJobs = () => 0'); ok(g.trainPeople() === 0 && g.trainPay() === 0, 'no free jobs: the trains are empty');
}
{
  // a station that is not there
  const g = metropolis();
  ok(line(g) === 0 && paid(g) === 0, 'no station, no trains');
  g.turnTrains('day'); g.refreshStats(); ok(paid(g) === 0, '… whatever is chosen');
}

// ---------- loops ----------
{
  const g = metropolis(), was = g.city.money, s = build(g), cost = was - g.city.money;
  const n = g.city.money;
  for (let k = 0; k < 40; k++) { g.turnTrains(k % 2 ? 'live' : 'day'); g.refreshStats(); }
  ok(g.city.money === n && g.trainsFor() === 'live', 'turned forty times: nothing is paid and nothing is won');
  g.demolish(s); g.refreshStats();
  ok(g.city.money === was && line(g) === 0, 'undone in its month: all $' + cost + ' are back');
  const t = build(g);
  g.month();
  const m = g.city.money, back = -g.demolishCost(t);
  ok(back > 0 && back <= g.BUILDINGS.station.price / 2 + 1, 'a month later it is sold for half: $' + back);
  let to = null;
  for (let y = 0; y < g.MAP_SIZE && !to; y++) for (let x = 0; x < g.MAP_SIZE && !to; x++) if ((x !== t.x || y !== t.y) && g.moveCheck(t, x, y).ok) to = [x, y];
  if (to) { g.turnTrains('day'); g.moveBuilding(t, ...to); g.refreshStats(); ok(t.x === to[0] && g.trainsFor() === 'day' && g.city.money < m, 'moved: it costs something and keeps its train'); g.turnTrains('live'); }
  g.turnTrains('day');
  g.demolish(t); g.refreshStats(); ok(paid(g) === 0, 'sold: no more money');
  const h = open(g.save()); ok(h.trainsFor() === 'day', 'the choice is saved');
  build(h); ok(paid(h) === h.trainPay() && line(h) === 0, 'a new station runs the train that was chosen');
}

// ---------- one percent of tax ----------
const snap = (g) => JSON.stringify([g.city.money, g.city.tax, g.city.trains, g.city.stats, g.city.buildings], (k, v) => (ArrayBuffer.isView(v) ? Array.from(v).join() : v));
for (const [name, months] of [['careful', 20], ['careful', 120], ['careful', 230], ['highTax', 120], ['highTax', 220], ['trainsDay', 230]]) {
  const g = open(saveOf(name, months)), at = name + ' ' + months, before = snap(g);
  for (const by of [-1, 1]) {
    const r = g.taxStep(by), w = r && g.js('whatIf(setTax(city.tax + ' + by + '))');
    if (!r) { ok(g.city.tax + by < 0 || g.city.tax + by > g.js('TAX_MAX'), at + ': no such rate'); continue; }
    ok(r.month === w.month && r.draw === w.draw && r.tax === g.city.tax + by, at + ', ' + r.tax + ' %: $' + r.month + ', ' + r.draw + ' newcomers (whatIf: ' + w.month + ', ' + w.draw + ')');
    ok(by * r.month > 0 && by * r.draw <= 0, at + ', ' + r.tax + ' %: money one way, people the other');
    // bought for real
    const a = open(g.save()), money = left(a), draw = a.cityDraw().total;
    a.city.tax = r.tax; a.dirty();
    ok(left(a) - money === r.month && a.cityDraw().total - draw === r.draw, at + ', ' + r.tax + ' %: the city itself brings what the button said');
  }
  ok(snap(g) === before, at + ': asking changes nothing');
  const says = g.taxKeepsPeople(), held = g.homesHeld();
  if (g.city.tax <= g.js('TAX_DEFAULT')) ok(!says && !held, at + ': a normal tax keeps nobody away');
  else {
    ok(says === true, at + ', ' + g.city.tax + ' %: the city is told that people are missing and not money ($' + g.city.money + ' in hand)');
    ok(held >= 0 && Number.isFinite(held), at + ': ' + held + ' homes would grow at the normal tax');
    g.city.money = -5000; g.js('monthBalance = () => 1'); ok(!g.taxKeepsPeople(), at + ': not while the money is what is missing');
  }
}

// ---------- the list ----------
for (const [name, months] of [['careful', 60], ['careful', 140], ['careful', 200], ['tall', 200], ['offices', 230], ['trainsDay', 230]]) {
  const g = open(saveOf(name, months), (d) => { d.money = 1e6; }), at = name + ' ' + months, before = snap(g);
  const list = g.upgradeList();
  ok(snap(g) === before && !g.js('run.happyDirty || run.statsDirty'), at + ': making the list changes nothing');
  ok((list.length > 0) <= g.anyUpgrade(), at + ': ' + list.length + ' rows, the button is there');
  ok(list.every((r, i) => !i || list[i - 1].pay <= r.pay) && new Set(list.map((r) => r.b.type + r.b.up)).size === list.length, at + ': the best bargain first, each kind once');
  const save = g.save();
  for (const r of list) {
    const text = at + ', ' + r.up.name + ': $' + r.price + ', ' + r.draw + ' newcomers, $' + r.month + ', ' + r.work + ' jobs, ' + r.glad + ' homes happier';
    const a = open(save), b = open(save), of = (q) => q.city.buildings.find((o) => o.id === r.b.id);
    const m = left(a), d = a.city.stats.draw, w = a.city.stats.jobs, happy = new Map(a.city.buildings.map((o) => [o.id, o.happy]));
    ok(!!a.upgradeCheck(of(a)) && a.upgrade(of(a)) && b.city.money - a.city.money === r.price, text);
    a.refreshStats();
    ok(left(a) - m === r.month && a.city.stats.draw - d === r.draw && a.city.stats.jobs - w === r.work, text + ' — bought: ' + (a.city.stats.draw - d) + ', $' + (left(a) - m) + ', ' + (a.city.stats.jobs - w));
    ok(a.city.buildings.filter((o) => o.type === 'house' && !o.ruin && o.happy > happy.get(o.id)).length === r.glad, text + ' — as many homes');
    // the next month: the city with the level against the same city without it
    a.js('Math.random = seededRandom(77)'); b.js('Math.random = seededRandom(77)');
    const ma = a.city.money, mb = b.city.money;
    a.month(); b.month();
    const real = (a.city.money - ma) - (b.city.money - mb);
    ok(Math.abs(real - r.month) <= 40 + Math.abs(r.month) * 0.1 + Math.max(0, r.draw) * 12, text + ' — the month brought $' + real);
  }
}

// ---------- save ----------
const sane = (g) => Number.isFinite(g.city.money) && Number.isFinite(g.city.stats.draw) && g.city.stats.population >= 0 && Number.isFinite(paid(g)) && g.city.buildings.every((b) => Number.isFinite(b.up));
{
  const g = metropolis(); build(g); g.turnTrains('day'); g.month();
  const h = open(g.save());
  ok(h.trainsFor() === 'day' && paid(h) === paid(g) && paid(h) > 0 && h.city.buildings.some((b) => b.type === 'station'), 'a station and its train are saved and loaded');
  h.month(12); ok(sane(h), '… and the city plays on');
  const u = open(saveOf('careful', 230), (d) => { d.trains = 'nonsense'; }); ok(u.trainsFor() === 'live', 'a train this version does not know: they move in');
}
const old = [['a save without a station', JSON.stringify(((d) => { NO_STATION(d); d.rules = 9; d.money = 40000; return d; })(JSON.parse(saveOf('careful', 230))))]];
const at = process.argv.indexOf('--saves');
if (at > 0) for (const f of fs.readdirSync(process.argv[at + 1]).filter((n) => n.endsWith('.json'))) old.push([f, fs.readFileSync(path.join(process.argv[at + 1], f), 'utf8')]);
for (const [name, save] of old) {
  const g = open(save), was = g.city.milestone, pop = g.city.stats.population, from = g.city.month, money = g.city.money, stars = g.city.stars && g.city.stars.held.length;
  ok(sane(g) && line(g) === 0 && paid(g) === 0, name + ': loads, title ' + was + ', ' + pop + ' residents, $' + money + ', +' + g.city.stats.draw + ' a month');
  g.month(6);
  const s = g.city.money > 32000 ? build(g) : null;
  if (s) ok(line(g) === g.trainPeople(), name + ': a station is built: +' + line(g));
  g.month(18);
  ok(sane(g) && g.city.milestone >= was && g.city.month === from + 24, name + ': two years on: ' + g.city.stats.population + ' residents, $' + g.city.money + (stars === undefined ? '' : ', stars ' + stars + ' → ' + g.city.stars.held.length));
}

console.log(failed ? failed + ' of ' + steps + ' steps FAIL' : 'ok: ' + steps + ' steps, the trains, the tax buttons and the list of upgrades bring what they say');
process.exit(failed ? 1 : 0);
