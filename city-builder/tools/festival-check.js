#!/usr/bin/env node
'use strict';

// City Builder — a festival brings what its button says, and is not an endless button (plain Node, run by run-order.sh). In cities
// played by the bot, on the three levels (rules: sim/festival.js, words: ui/festivals.js):
//   held      each kind at its place, for its price: the newcomers, the money and the happiness of the button for FEST_MONTHS, told at the
//             end, then the rest
//   refused   no hall, one that goes on, the rest, a flood, no place that works, no money: nothing is paid and nothing begins
//   loops     what a clever player would try: the place, the hall or both undone, sold, closed and opened, moved; the game saved and
//             loaded in the middle; the clock of the rest. None brings money or newcomers, none shortens the rest
//   worth     held all the time it costs more than the taxes of its newcomers bring in the same time: never a machine for money. The
//             Inventors' Show is the one for money: what is left of it, over the whole round with the rest, is less than a quarter of the taxes
//   wish      it is wished for once in a city, held for the wish it is one festival and one thanks
//   over 9 %  the part of a high tax that is not paid (paidTax, sim/city.js): more tax is always more money, all of it in a small town, more
//             residents always pay more, and a big city gets a little over half
//   texts     every kind has its words in the three languages; a save from before the festivals plays on
//
//   node city-builder/tools/festival-check.js            (about 15 s)
//   node city-builder/tools/festival-check.js --list     every step

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIST = process.argv.includes('--list');
let failed = 0, steps = 0;
const ok = (yes, text) => { steps++; if (!yes) { failed++; console.log('FAIL ' + text); } else if (LIST) console.log('  ok: ' + text); };

const saves = {};
const cityAt = (level, months) => saves[[level, months]] = saves[[level, months]] || saveAt('noFestival', level, 2, months).save;
// a city of its own, without disasters, titles and wishes: what comes in more than in its twin is the festival's
function open(save) {
  const ctx = load(), g = ctx.api;
  ctx.seed(9);
  g.js = ctx.run;
  for (const n of ['festivalKind', 'festivalStop', 'festivalNow', 'festivalNext', 'festivalDraw', 'festivalPrice', 'holdFestival', 'openBuilding', 'isWorking', 'festivalPays', 'festivalHappy', 'moneyAt', 'def']) if (!g[n]) g[n] = ctx.run(n);
  ctx.run('monthDisasters = () => {}; titleReached = () => false; askWish = () => null;');
  ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(save) + '); city = Storage.loadCity(); city.flood = null; for (const b of city.buildings) { b.fire = 0; b.damaged = false; } reindex(); refreshStats();');
  g.month = (n = 1) => { for (let i = 0; i < n; i++) ctx.run('monthStep(); refreshStats();'); };
  g.of = (type) => g.city.buildings.find((b) => b.type === type && !b.ruin);
  g.need = (type) => {           // the hall or a place, if this city has none
    if (g.of(type)) return g.of(type);
    g.city.cheatUnlockAll = true;
    const at = g.bestLot(type);
    const b = at && g.placeBuilding(type, at.x, at.y);
    g.refreshStats();
    return b || null;
  };
  g.city.money = 1e6;
  g.events = [];
  g.GameEvents.on('festival', (e) => g.events.push(['on', e]));
  g.GameEvents.on('festivalOver', (e) => g.events.push(['over', e]));
  return g;
}
const copy = (g) => { g.js('Storage.saveCity(city)'); return g.js('localStorage.getItem(SAVE_KEY)'); };
const one = open(cityAt('medium', 210));
const { FESTIVALS } = one, MONTHS = one.js('FEST_MONTHS'), REST = one.js('FEST_REST');
const stop = (g, id) => g.festivalStop(g.festivalKind(id));

// a building with the level a festival asks for, as if it were bought
function raised(g, b, up) { if (b && up && (b.up || 0) < up) { b.up = up; g.js('run.linksDirty = run.happyDirty = run.statsDirty = true'); g.refreshStats(); } return b; }
// every home of g is n points happier than in its twin, within 0..100
function happier(g, twin, n) {
  const at = new Map(twin.city.buildings.map((b) => [b.id, b])), homes = g.city.buildings.filter((b) => b.type === 'house' && !b.ruin);
  return homes.length > 0 && homes.every((h) => Math.abs(h.happy - Math.min(100, Math.max(0, at.get(h.id).happy + n))) <= (n && at.get(h.id).happy <= 0 ? 100 : 0.001));
}

// ---------- held ----------
for (const [level, months] of [['easy', 60], ['easy', 160], ['medium', 60], ['medium', 210], ['hard', 230]]) {
  for (const k of FESTIVALS) {
    const at = level + ' ' + months + ', ' + k.id, g = open(cityAt(level, months));
    if (!g.need('hall') || !k.at.some((t) => g.need(t) && raised(g, g.of(t), k.up))) continue;
    g.city.money = 1e6;
    const twin = open(copy(g)), price = g.festivalPrice(k), money = g.city.money;
    twin.city.money = 1e6;
    ok(stop(g, k.id) === '', at + ' can be held: ' + stop(g, k.id));
    ok(price >= k.min && Math.abs(price - Math.max(k.min, k.each * g.city.stats.population)) <= price * 0.051, at + ' costs $' + price);
    ok(g.holdFestival(k.id) && g.city.money === money - price, at + ': the price of the button is paid');
    g.refreshStats();
    ok(g.festivalDraw() === k.draw && g.cityDraw().parts.some((p) => p.text === k.name && p.delta === k.draw) === !!k.draw && (k.happy ? g.cityDraw().total >= twin.cityDraw().total + k.draw : g.cityDraw().total === twin.cityDraw().total + k.draw), at + ': the newcomers of the button');
    const pays = Math.round(g.city.stats.population * (k.pays || 0));
    ok(g.festivalPays() === pays && g.moneyAt(g.city.tax).earnFestival === pays, at + ': $' + pays + ' a month');
    ok(happier(g, twin, k.happy || 0), at + ': every home ' + (k.happy || 0) + ' points happier');
    ok(FESTIVALS.every((q) => stop(g, q.id) === 'now' && !g.holdFestival(q.id)) && g.city.money === money - price, at + ': one at a time');
    g.month(MONTHS - 1);
    ok(g.events.length === 1 && g.festivalNow(), at + ': it goes on');
    g.month();
    const e = g.events[1] && g.events[1][1];
    ok(g.events.length === 2 && !g.festivalNow() && !e.gone && e.came >= 0 && e.came <= MONTHS * k.draw, at + ': over after ' + MONTHS + ' months, ' + (e && e.came) + ' came');
    twin.month(MONTHS);
    ok(g.festivalDraw() === 0 && g.festivalPays() === 0 && g.festivalHappy() === 0 && !g.city.stats.festHappy, at + ': and it brings nothing more');
    if (k.pays) { const left = (e.earned - price) / (MONTHS + REST), taxes = g.city.stats.taxRes + g.city.stats.taxBiz; ok(e.earned > price && left < taxes / 4, at + ': it cost $' + price + ' and brought $' + e.earned + ', $' + Math.round(left) + ' a month of the round beside $' + taxes + ' of taxes'); }
    for (let i = 0; i < REST; i++) { ok(stop(g, 'fair') === 'rest' && !g.holdFestival('fair'), at + ': the city rests'); g.month(); }
    ok(stop(g, 'fair') === '', at + ': another one after ' + REST + ' months');
    // worth: what its people pay in the time in which the next one could be held is less than it cost
    const taxes = k.draw * MONTHS * one.js('TAX_DEFAULT') / 100 * (one.js('TAX_PER_RESIDENT') + one.js('WORKER_SHARE * TAX_PER_WORKER')) * g.DIFFICULTY[level].taxMul * (MONTHS + REST);
    ok(taxes < price, at + ': its newcomers pay $' + Math.round(taxes) + ' before the next one, it cost $' + price);
  }
}

// ---------- refused ----------
{
  // a place that has not the level yet: the show asks for a university, the Games for an arena
  for (const [id, type] of [['show', 'school'], ['games', 'stadium']]) {
    const g = open(cityAt('medium', 210)), b = g.need('hall') && g.need(type);
    for (const o of g.city.buildings) if (o.type === type) o.up = 0;
    g.refreshStats();
    ok(b && stop(g, id) === 'place' && !g.holdFestival(id), 'refused: ' + id + ' without the level');
    raised(g, b, 1);
    ok(stop(g, id) === '' && g.festivalAt(g.festivalKind(id)) === b, id + ': held when the level is bought');
    // its place closed: nothing comes in and nobody is happier; open again: it goes on
    g.holdFestival(id); g.refreshStats();
    const had = [g.festivalPays(), g.festivalHappy()];
    g.closeBuilding(b); g.refreshStats();
    ok(g.festivalPays() === 0 && g.festivalHappy() === 0 && !g.city.stats.festHappy, id + ': its place closed, it brings nothing');
    b.closed = false; g.city.buildings.forEach((o) => { o.fire = 0; }); g.js('run.linksDirty = run.happyDirty = true'); g.refreshStats();
    ok(g.festivalPays() === had[0] && g.festivalHappy() === had[1], id + ': opened again, it goes on');
  }
}
{
  const g = open(cityAt('medium', 210)), money = () => g.city.money;
  g.need('hall'); g.need('stadium');
  const no = (why, id, text) => { const had = money(); ok(stop(g, id) === why && !g.holdFestival(id) && money() === had && !g.festivalNow(), 'refused: ' + text + ' (' + stop(g, id) + ')'); };
  const hall = g.of('hall');
  hall.closed = true; no('hall', 'fair', 'the hall is closed'); hall.closed = false;
  g.city.flood = { water: true }; no('flood', 'concert', 'a flood'); g.city.flood = null;
  const arena = g.of('stadium');
  arena.closed = true; no('place', 'concert', 'the stadium is closed'); arena.closed = false;
  arena.fire = 1; no('place', 'concert', 'the stadium burns'); arena.fire = 0;
  g.city.money = g.festivalPrice(g.festivalKind('concert')) - 1; no('money', 'concert', 'a dollar short');
  g.city.money = 1e6;
  g.demolish(hall); no('hall', 'fair', 'no hall');
  ok(!g.holdFestival('nothing'), 'refused: no such festival');
}

// ---------- the loops ----------
const held = (id, change) => {
  const g = open(cityAt('medium', 210));
  g.need('hall'); for (const t of g.festivalKind(id).at) g.need(t);
  g.city.money = 1e6;
  if (change) change(g);
  g.holdFestival(id);
  g.refreshStats();
  return g;
};
{
  // the place built, the festival held, the place taken back in the same month: the price of the place comes back, not the festival's
  const g = open(cityAt('medium', 210)), s = g.of('stadium');
  if (s) { g.demolish(s); }
  g.month();
  g.city.money = 1e6; g.city.cheatUnlockAll = true;
  const at = g.bestLot('stadium'), b = g.placeBuilding('stadium', at.x, at.y);
  g.refreshStats();
  const price = g.festivalPrice(g.festivalKind('concert'));
  ok(g.holdFestival('concert'), 'undo: a concert in the new stadium');
  g.demolish(b);
  ok(g.city.money === 1e6 - price, 'undo: the stadium is paid back, the concert is not');
  g.refreshStats();
  ok(g.festivalDraw() === 0, 'undo: it brings nobody');
  const from = g.city.festival.from;
  g.month();
  ok(g.events[1] && g.events[1][1].gone && !g.festivalNow(), 'undo: the concert is over at the month\'s end');
  while (g.city.month < from + MONTHS + REST) { ok(stop(g, 'fair') === 'rest', 'undo: the rest is counted from the day it would have ended'); g.month(); }
  ok(stop(g, 'fair') === '', 'undo: then another one');
}
{
  // the hall closed, opened, moved, sold and built again while the fair goes on
  const g = held('fair'), hall = g.of('hall'), draw = g.festivalKind('fair').draw, paid = g.city.money;
  g.closeBuilding(hall); g.refreshStats();
  ok(g.festivalDraw() === 0 && g.city.money <= paid, 'closed: no newcomers, no money back');
  g.openBuilding(hall); g.refreshStats();
  ok(g.festivalDraw() === draw || !g.isWorking(hall), 'opened again: it goes on');
  g.demolish(hall);
  g.city.cheatUnlockAll = true;
  const at = g.bestLot('hall');
  g.placeBuilding('hall', at.x, at.y); g.refreshStats();
  ok(g.festivalDraw() === 0 && !g.holdFestival('fair'), 'sold and built again: the fair is not');
  g.month();
  ok(stop(g, 'fair') === 'rest', '… and the new hall rests as the old one would');
}
{
  // the hall sold while the festival is somewhere else: it needs only its place
  const g = held('concert'), draw = g.festivalKind('concert').draw;
  g.demolish(g.of('hall')); g.refreshStats();
  ok(g.festivalDraw() === draw, 'the hall sold: the concert goes on, it is paid for');
  g.month(MONTHS);
  ok(!g.festivalNow() && stop(g, 'fair') === 'hall', '… and is the last');
}
{
  // saved and loaded in the middle and in the rest: the twin that was never closed has the same city
  const g = held('concert');
  g.month(1);
  const h = open(copy(g));
  h.city.money = g.city.money;
  ok(h.festivalNow() && h.festivalDraw() === g.festivalDraw() && h.city.festival.came === g.city.festival.came, 'loaded: it goes on');
  ok(!h.holdFestival('concert'), 'loaded: and cannot be held twice');
  h.month(MONTHS - 1); g.month(MONTHS - 1);
  ok(!h.festivalNow() && h.city.festival.over && stop(h, 'fair') === 'rest', 'loaded: over on the same day, and the same rest');
  const r = open(copy(h));
  ok(stop(r, 'fair') === 'rest' && r.festivalNext() === h.festivalNext(), 'loaded in the rest: the rest is as long');
}
{
  // full houses: who finds no home is not counted as come
  const g = held('concert', (q) => { q.city.buildings.filter((b) => b.type === 'house' && !b.residents).forEach(q.demolish); });
  g.month(MONTHS);
  const e = g.events.find((q) => q[0] === 'over');
  ok(e && e[1].came >= 0 && e[1].came <= MONTHS * e[1].kind.draw, 'full houses: ' + (e && e[1].came) + ' came');
  // of several places the next in turn
  const t = held('cityDay'), first = t.city.festival.b;
  t.month(MONTHS + REST);
  t.city.money = 1e6;
  const places = t.festivalKind('cityDay').at.filter((k) => t.of(k)).length;
  ok(t.holdFestival('cityDay') && (places === 1 || t.city.festival.b !== first), 'City Day goes to the next of ' + places + ' places');
}

// ---------- the wish ----------
{
  let g = null, w = null;
  for (const [level, months] of [['easy', 60], ['medium', 60], ['easy', 160], ['medium', 210]]) if (!w) {
    g = open(cityAt(level, months));
    if (!g.need('hall')) continue;
    g.city.money = 1e5;
    g.updateEffects();
    w = g.WISHES.find((k) => k.id === 'festival').find();
  }
  ok(w, 'the wish comes up in a city that has never had one');
  if (w) {
    ok(w.pay > 0 && w.pay < g.festivalPrice(FESTIVALS[0]), 'the thanks of $' + w.pay + ' do not pay for the festival');
    g.holdFestival('fair');
    ok(!g.WISHES.find((k) => k.id === 'festival').find(), 'held once, it is never wished for again');
  }
}

// ---------- a tax over 9 % ----------
{
  const g = one, at = (t) => g.js('moneyAt(' + t + ')'), sum = (t) => { const m = at(t); return m.taxRes + m.taxBiz; };
  const nine = g.js('TAX_DEFAULT'), max = g.js('TAX_MAX');
  for (let t = 1; t <= max; t++) ok(sum(t) > sum(t - 1), t + ' % brings more than ' + (t - 1) + ' %');
  const was = g.city.stats.population, part = (n) => { g.city.stats.population = n; const p = (g.js('paidTax(' + max + ')') - nine) / (max - nine); g.city.stats.population = was; return p; };
  ok(part(0) === 1 && part(200) === 1 && part(1500) === 1, 'a small town gets the whole tax');
  ok(part(15000) > 0.5 && part(15000) < 0.6, 'a Capital gets ' + part(15000).toFixed(2) + ' of what is over ' + nine + ' %');
  let last = 0;
  for (let n = 1000; n <= 16000; n += 500) { const all = n * (nine + (max - nine) * part(n)); ok(all > last, n + ' residents pay more than fewer'); last = all; }
}

// ---------- the words, an old save ----------
{
  const root = path.resolve(__dirname, '..');
  const table = (l) => new Function(fs.readFileSync(path.join(root, 'data/lang-' + l + '.js'), 'utf8') + '; return TEXT_' + l.toUpperCase() + ';')();
  ok(FESTIVALS.length === 5 && new Set(FESTIVALS.map((k) => k.look)).size === 5, 'five kinds, each with its look');
  for (const l of ['ru', 'sv']) { const t = table(l); for (const k of FESTIVALS) for (const w of [k.name, k.needs, k.begins, k.over]) ok(!w || t[w], l + ': ' + w); }
  const g = open(cityAt('medium', 60));
  g.need('hall');
  delete g.city.festival;
  g.month(3);
  ok(!g.festivalNow() && g.festivalNext() === 0 && stop(g, 'fair') === '', 'an old save: a fair can be held at once');
  // a kind that is no longer in the table
  g.city.festival = { kind: 'gone', b: 1, from: g.city.month, came: 0 };
  g.month(3);
  ok(!g.festivalNow() && Number.isFinite(g.city.stats.draw), 'a festival that this version does not know is no festival');
}

console.log(failed ? 'FAIL: ' + failed + ' of ' + steps : 'ok: ' + steps + ' steps, festivals bring what they say, no loop pays, all have their words');
process.exit(failed ? 1 : 0);
