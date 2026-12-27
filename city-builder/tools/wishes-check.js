#!/usr/bin/env node
'use strict';

// City Builder — the residents' wishes keep their word and cannot be farmed (plain Node, run by run-order.sh). In cities
// played by the bot, on the three levels:
//   asked     what is asked for can be done: the tool is open, the lot is free and by a road and reaches those who ask, the money is there or
//             soon; nothing is asked in a trouble, before the first title, or twice at a time
//   granted   doing it is the end of the wish: money and newcomers as the chip said, at the month's end; left alone it goes away and
//             costs nothing
//   loops     what a clever player would try: what the houses have, sold and built again; built and undone in the month; the same
//             factory in and out; a neighbour closed or sold for the crowd; the houses that asked taken away. None may pay
//   texts     every wish the table can make has a face, words and thanks, in the three languages
//   old save  a city saved without the fields of the wishes plays on, and is not asked for what its houses have
//
//   node city-builder/tools/wishes-check.js            (about 10 s)
//   node city-builder/tools/wishes-check.js --list     every step

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const { saveAt } = require('./bot');
const LIST = process.argv.includes('--list');
let failed = 0, steps = 0;
const ok = (yes, text) => { steps++; if (!yes) { failed++; console.log('FAIL ' + text); } else if (LIST) console.log('  ok: ' + text); };

const saves = {};
const cityAt = (level, months, seed = 2) => saves[[level, months, seed]] = saves[[level, months, seed]] || saveAt('noWishes', level, seed, months).save;
// a city of its own, without disasters and titles: what comes in is the wishes'
function open(save, change = '') {
  const ctx = load(), g = ctx.api;
  ctx.seed(9);
  g.js = ctx.run;
  ctx.run('monthDisasters = () => {}; titleReached = () => false;');
  ctx.run('localStorage.setItem(SAVE_KEY, ' + JSON.stringify(save) + '); city = Storage.loadCity(); city.flood = null; for (const b of city.buildings) { b.fire = 0; b.damaged = b.ruin = false; delete b.mends; delete b.away; } ' + change + '; reindex(); refreshStats();');
  g.month = (n = 1) => { for (let i = 0; i < n; i++) ctx.run('monthStep(); refreshStats();'); };
  g.of = (type) => g.city.buildings.filter((b) => b.type === type && !b.ruin);
  // what a kind would ask for now, or nothing: { type, from, x, y, pay }; and that wish made the open one
  g.find = (id) => { g.refreshStats(); g.updateEffects(); return g.WISHES.find((k) => k.id === id).find(); };
  g.ask = (id) => {
    const w = g.find(id), s = g.wishState();
    if (!w) return null;
    s.last = g.WISHES[(g.WISHES.findIndex((k) => k.id === id) + g.WISHES.length - 1) % g.WISHES.length].id;
    s.now = null;
    return g.askWish();
  };
  g.wishState();
  g.city.money = Math.max(g.city.money, 1e5);
  g.events = [];
  g.GameEvents.on('wishDone', (e) => g.events.push(e));
  return g;
}
const copy = (g) => JSON.stringify(g.city, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
// no house has had anything: a district that has only just been built, without the service
const bare = (g, type) => { g.of(type).forEach(g.demolish); g.city.buildings.forEach((b) => { delete b.had; delete b.asked; }); g.refreshStats(); };

// a factory put where its smoke reaches the most houses; and houses that never had one
const smoky = (g) => {
  let best = null, most = 3;
  g.updateLinks();
  g.of('house').forEach((h) => { delete h.had; });
  for (let y = 0; y < g.MAP_SIZE - 1; y++) for (let x = 0; x < g.MAP_SIZE - 1; x++) {
    if (!g.placeCheck('factory', x, y).ok || !g.roadsAround({ type: 'factory', x, y }).some((i) => g.run.linked[i])) continue;
    const n = g.of('house').filter((h) => h.residents && h.connected && !g.js('smokeMap')[g.idx(h.x, h.y)] && g.distToRect(h.x + 0.5, h.y + 0.5, x, y, 2, 2) <= g.BUILDINGS.factory.effect.radius).length;
    if (n > most) { most = n; best = [x, y]; }
  }
  if (best) g.placeBuilding('factory', best[0], best[1]);
  g.refreshStats();
};

// ---------- what is asked for can be done ----------
let kinds = new Set();
for (const level of ['easy', 'medium', 'hard']) for (const months of [35, 80, 140]) {
  for (const type of ['', 'park', 'shop', 'school', 'clinic', 'fireStation', 'smoke', 'hall']) {
    const g = open(cityAt(level, months));
    if (type === 'smoke') smoky(g); else if (type === 'hall') { delete g.city.festival; if (!g.of('hall').length) { const at = g.bestLot('hall'); if (at) g.placeBuilding('hall', at.x, at.y); g.refreshStats(); } } else if (type) bare(g, type);
    for (const k of g.WISHES) {
      const w = g.find(k.id), at = level + ' ' + months + (type ? ' (' + type + ')' : '') + ': ' + k.id;
      if (!w) continue;
      kinds.add(k.id);
      ok(w.from.length >= 4 && w.from.every((b) => g.run.byId.has(b.id)), at + ' is asked by ' + w.from.length + ' that stand');
      ok(w.pay > 0 && w.pay <= 1000, at + ' pays $' + w.pay);
      if (w.b) ok(w.kind === 'smoke' || ['smoke', 'big', 'festival'].includes(k.id) || g.levelOpen(g.nextLevelOf(g.run.byId.get(w.b))), at + ': the level is open');
      else if (k.id !== 'big') ok(g.placeCheck(w.type, w.x, w.y).ok, at + ': the lot can be built on');
      else ok(g.unlocked(w.type) && g.hasLot(w.type), at + ': there is a lot');
    }
  }
}
ok(kinds.size === open(cityAt('easy', 35)).WISHES.length, 'every kind comes up: ' + [...kinds].join(', '));
{
  const g = open(cityAt('medium', 80));
  bare(g, 'park');
  g.city.money = -640; g.city.debtMonths = 1;
  ok(g.troubles().length > 0 && !g.askWish(), 'nothing is asked while the city has a trouble');
  g.city.money = 1e5; g.city.debtMonths = 0;
  g.city.milestone = 0;
  ok(!g.askWish(), 'nothing is asked of a hamlet');
}

// ---------- granted, or left alone ----------
// do what the wish asks for
function answer(g, w) {
  const b = w.b && g.run.byId.get(w.b);
  if (w.kind === 'smoke') { g.demolish(b); return true; }
  if (b) return g.upgrade(b);
  const at = w.kind === 'big' ? g.bestLot(w.type) : w;
  return g.placeBuilding(w.type, at.x, at.y);
}
for (const [id, months, type] of [['park', 80, 'park'], ['shop', 80, 'shop'], ['school', 80, 'school'], ['clinic', 80, 'clinic'], ['fire', 80, 'fireStation'], ['nicer', [40, 50, 60, 70], ''], ['big', 35, 'hall']]) {
  let g = null, w = null;
  for (const m of [].concat(months)) if (!w) { g = open(cityAt('medium', m)); if (type) bare(g, type); w = g.ask(id); }
  if (!w) { ok(false, id + ' does not come up'); continue; }
  ok(!g.wishMet(w), id + ': it is not granted yet');
  // half of the city's life goes on in the save
  const c = open(copy(g));
  answer(c, c.city.wishes.now);
  c.refreshStats();
  ok(c.wishMet(), id + ': what was asked for grants it, from a save too');
  const had = c.wishDraw();
  c.month();
  const e = c.events[0];
  ok(c.events.length === 1 && e.pay === w.pay && !c.city.wishes.now, id + ': the thanks come at the month\'s end, $' + w.pay);
  ok(c.wishDraw() === had + c.js('WISH_DRAW'), id + ': and the good news');
  ok(!c.ask(id) || id === 'nicer' || id === 'big' || c.city.wishes.now.from.every((h) => !w.from.includes(h)), id + ': the same houses do not ask again');
  // sold again: half of the price is gone, the thanks are a fifth
  if (w.kind !== 'smoke' && w.kind !== 'nicer') ok(w.pay < g.BUILDINGS[w.type].price / 2, id + ': the thanks are less than what a sale loses');
  c.city.wishes.now = null; c.city.wishes.next = 1e9;
  c.month(c.js('WISH_NEWS'));
  ok(c.wishDraw() === 0, id + ': a year later the news is old');
  // left alone
  g.month(c.js('WISH_MONTHS') - 1);
  ok(g.city.wishes.now && g.city.wishes.now.at === w.at || g.events.length, id + ': it waits');
  g.month(1);
  ok(!g.city.wishes.now || g.city.wishes.now.at !== w.at, id + ': and goes away');
  ok(g.events.length || (g.wishDraw() === 0 && !g.city.wishes.news.length), id + ': with no news, good or bad');
}

// ---------- the loops ----------
for (const [id, type] of [['park', 'park'], ['shop', 'shop'], ['school', 'school'], ['clinic', 'clinic'], ['fire', 'fireStation']]) {
  const g = open(cityAt('easy', 80));
  g.month();
  const all = g.of(type).map((b) => ({ x: b.x, y: b.y }));
  const bit = g.WISHES.find((k) => k.id === id).bit, knew = new Set(g.city.buildings.filter((b) => b.had & bit).map((b) => b.id));
  const missed = () => { const w = g.find(id); return !!w && w.from.some((b) => knew.has(b.id)); };
  g.of(type).forEach(g.demolish);
  ok(all.length && knew.size > 20 && !missed(), id + ': sold, ' + all.length + ' of them, those who had it do not miss it in a wish');
  g.month(3);
  ok(!missed(), id + ': nor three months later');
}
{
  const g = open(cityAt('medium', 80));
  bare(g, 'park');
  const w = g.ask('park'), money = g.city.money;
  const p = g.placeBuilding('park', w.x, w.y);
  ok(g.wishMet(), 'undo: the park grants it');
  g.demolish(p);
  ok(g.city.money === money && !g.wishMet(), 'undo: taken back in the month it grants nothing');
  // the houses that asked, taken away
  w.from.slice(0, Math.ceil(w.from.length * 0.6)).forEach((i) => g.demolish(g.run.byId.get(i)));
  ok(!g.wishMet(), 'the houses taken away grant nothing');
  g.month();
  ok(!g.events.length && !g.city.wishes.now, '… and the wish is over');
}
{
  // a level: the same building does not ask for it twice, though it is granted once
  // (a town in which somebody has one to ask for: the bot's towns are not the same after every change of a rule)
  let g = null, w = null;
  for (const months of [40, 50, 60, 70]) if (!w) { g = open(cityAt('medium', months)); w = g.ask('nicer'); }
  const b = g.run.byId.get(w.b);
  g.upgrade(b); g.month();
  ok(g.events.length === 1 && b.asked === w.up, 'a level is thanked for once');
  b.up = 0; g.run.happyDirty = true;
  const n = g.find('nicer');
  ok(!n || n.b !== b.id, '… and never asked for again');
}
{
  // smoke: a factory put next to the houses, moved away for the thanks and put back
  let g = null, w = null;
  for (const months of [35, 80, 140]) if (!w) { g = open(cityAt('medium', months)); smoky(g); w = g.ask('smoke'); }
  ok(w, 'smoke: there is a factory to complain of');
  if (w) {
    const f = g.run.byId.get(w.b), x = f.x, y = f.y;
    f.closed = true; g.run.happyDirty = true;
    ok(!g.wishMet(), 'smoke: a factory closed for the month\'s end grants nothing');
    f.closed = false;
    g.demolish(f); g.month();
    ok(g.events.length === 1, 'smoke: a factory gone does');
    g.placeBuilding('factory', x, y);
    g.month(2);
    const again = g.find('smoke');
    ok(!again || again.from.every((b) => !w.from.includes(b.id)), 'smoke: back again, the same houses do not ask twice');
  }
}
{
  // a crowd made by closing or selling a neighbour
  let g = null, w = null;
  for (const level of ['easy', 'medium', 'hard']) for (const months of [80, 140, 35]) if (!w) { g = open(cityAt(level, months)); w = g.ask('full'); }
  ok(w, 'full: a crowded service comes up');
  if (w) {
    ok(w.pay * 2 < g.BUILDINGS[w.type].price, 'full: a neighbour sold and built again loses more than the thanks bring ($' + w.pay + ')');
    g.city.wishes.now = null;
    const other = g.of(w.type).find((b) => b.id !== w.b);
    if (other) { other.closed = true; const q = g.find('full'); ok(!q || q.type !== w.type, 'full: nobody asks while one of its kind is closed'); }
  }
}
{
  // something big, sold and built again
  const g = open(cityAt('medium', 35));
  bare(g, 'hall');
  const w = g.ask('big'), h = answer(g, w);
  g.month();
  ok(g.events.length === 1, 'big: the hall is thanked for');
  g.demolish(h);
  const again = g.find('big');
  ok(!again || again.type !== 'hall' || again.up !== w.up, 'big: sold, it is not wished for again');
}

// ---------- the words ----------
{
  const g = open(cityAt('easy', 35)), root = path.resolve(__dirname, '..');
  const table = (l) => new Function(fs.readFileSync(path.join(root, 'data/lang-' + l + '.js'), 'utf8') + '; return TEXT_' + l.toUpperCase() + ';')();
  const ru = table('ru'), sv = table('sv');
  const next = (t) => (g.BUILDINGS[t].levels || []).map((l, k) => ({ type: t, up: k + 1 }));
  const all = {
    park: [{ type: 'park', up: 0 }], shop: [{ type: 'shop', up: 0 }], school: [{ type: 'school', up: 0 }], clinic: [{ type: 'clinic', up: 0 }], fire: [{ type: 'fireStation', up: 0 }], smoke: [{ type: 'factory', up: 0 }, { type: 'factory', up: 1 }],
    nicer: [...next('park'), ...next('shop')], festival: [{ type: 'hall', up: 0 }],
    full: Object.keys(g.BUILDINGS).filter((t) => g.BUILDINGS[t].serves).flatMap(next),
    big: [{ type: 'hall', up: 0 }, { type: 'hall', up: 1 }, ...g.MILESTONES.filter((t) => t.any && t.any.length > 1).flatMap((t) => t.any)]
  };
  for (const k of g.WISHES) {
    ok(all[k.id], k.id + ': this check knows what it can ask for');
    for (const w of all[k.id] || []) for (const what of ['face', 'say', 'thanks', 'fact']) {
      const text = g.wishText({ kind: k.id, type: w.type, up: w.up }, what);
      ok(text && (what === 'face' || (ru[text] && sv[text])), k.id + ' ' + w.type + w.up + ', ' + what + ': ' + (text || 'none'));
    }
    if (k.bit) ok(g.WISHES.filter((q) => q.bit === k.bit).length === 1 && (k.bit & (k.bit - 1)) === 0, k.id + ': a bit of its own');
  }
}

// ---------- a save from before the wishes ----------
{
  const g = open(cityAt('medium', 80), 'delete city.wishes; for (const b of city.buildings) { delete b.had; delete b.asked; }');
  delete g.city.wishes;
  g.month();
  ok(g.city.wishes && !g.city.wishes.now && g.city.wishes.next > g.city.month, 'an old save: no wish in its first month');
  g.of('park').forEach(g.demolish);
  ok(!g.find('park'), 'an old save: what its houses had is known after a month');
  g.month(24);
  ok(g.city.stats.population > 0, 'an old save plays on');
}

console.log(failed ? 'FAIL: ' + failed + ' of ' + steps : 'ok: ' + steps + ' steps, every wish can be met, none can be farmed, all have their words');
process.exit(failed ? 1 : 0);
