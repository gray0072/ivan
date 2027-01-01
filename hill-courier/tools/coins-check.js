#!/usr/bin/env node
'use strict';

// Hill Courier — is there always something to buy in the workshop, and never everything? Three players go through the game on paper: the
// roads are the real ones (their coins are counted, the endless ones too), the pay and the prices are the game's own (core/progress.js).
//   child     an average child: 70 % of the coins, two stars, no parcels, one endless drive of 600 m a region
//   good      95 % of the coins, all stars and parcels, every road twice, two endless drives of 1500 m a region
//   patient   the good one plays on after No. 33: round after round an endless drive of 1500 m and two known roads
// All of them buy the cheapest next level as soon as they can; the gadgets wait for the first gadget. The coin catcher makes
// coins dearer and brings a part of those that were left lying: CAUGHT at its last level, measured with --catch.
// Usage: node hill-courier/tools/coins-check.js           exit code 1 when a goal is missed
//        --table   also prints what the child owns before each delivery: the table AT of upgradesAt() in tools/lib.js
//        --catch   the bot drives every delivery without and with the full coin catcher: which part of the coins does it bring? (slow)

const fs = require('fs'), path = require('path'), L = require('./lib.js'), G = L.load(), args = process.argv.slice(2);
const { PAY, UPGRADES, UPGRADE_LEVELS, UPGRADE_PRICES, upgradeValue } = G;
const read = (f) => fs.readFileSync(path.join(L.ROOT, f), 'utf8');
const CAUGHT = 0.4;
const REGIONS = new Function(read('data/regions.js') + '\nreturn REGIONS;')(), all = G.Track.all(), KEYS = Object.keys(UPGRADES);

if (args.includes('--catch')) {
  let left = 0, more = 0;
  for (const d of all) {
    const go = (upgrades) => L.drive(G, { id: d.id, build: Object.assign(G.Build.default(), { length: 3, energy: 'tankL', engine: d.n > 12 ? 'turbo' : 'petrol' }), difficulty: 'easy', upgrades });
    const a = go({}), b = go({ catcher: UPGRADE_LEVELS }), to = Math.min(a.distance, b.distance), at = (r) => r.things.filter((q) => q.type === 'coin' && (q.home ? q.home[0] : q.x) < to - 2), n = at(a).length, x = at(a).filter((q) => q.taken).length, y = at(b).filter((q) => q.taken).length;
    left += n - x; more += y - x; console.log(`  ${d.id.padEnd(11)} ${n} coins on the way, ${x} taken without, ${y} with the catcher`);
  }
  console.log(`the full catcher brings ${Math.round(more / left * 100)} % of the coins that were left lying (CAUGHT = ${CAUGHT})`);
}

// a fresh save of a player, with the game's own rules of pay and prices over it
function player() {
  const data = { coins: 0, upgrades: Object.fromEntries(KEYS.map((k) => [k, 0])), shop: {}, done: {}, parcels: [], parts: [...G.START_PARTS] };
  const Save = { data, write() {}, isDone: (id) => !!data.done[id] };
  const Progress = new Function('Save', 'Track', 'REGIONS', 'FLAGS', 'RULES', 'PAY', 'PARTS', 'UPGRADES', 'UPGRADE_LEVELS', 'UPGRADE_PRICES', 'upgradeValue', read('core/progress.js') + '\nreturn Progress;')(Save, G.Track, REGIONS, [], G.RULES, PAY, G.PARTS, UPGRADES, UPGRADE_LEVELS, UPGRADE_PRICES, upgradeValue);
  return { Save, Progress, data };
}
const things = (t, type, to = Infinity) => t.things.filter((q) => q.type === type && q.x < to);
const roads = new Map(all.map((d) => { const t = G.Track.compile(d, 1); return [d.id, { coins: things(t, 'coin').length, parcels: things(t, 'parcel').map((q) => q.id) }]; }));
const endless = {};
for (const r of REGIONS) { const t = G.Track.endless(r.id, r.seed); G.Track.extend(t, 1600); endless[r.id] = (m) => things(t, 'coin', m).length; }

// o: { share of the coins, stars, parcels, twice, endless: [m, …] at the end of each region }
function journey(o) {
  const p = player(), { Progress, data } = p, out = { bought: [], owned: [], earned: 0, before: [], p };
  const share = () => o.share + (1 - o.share) * CAUGHT * upgradeValue('catcher', data.upgrades.catcher) / UPGRADES.catcher;
  const earn = (c) => { data.coins += c; out.earned += c; };
  const spend = () => { let n = 0; for (;;) { const k = KEYS.filter((q) => Progress.canBuy(q)).sort((a, b) => Progress.price(a) - Progress.price(b))[0]; if (!k) return n; Progress.buy(k); n++; } };
  const levels = () => KEYS.reduce((a, k) => a + data.upgrades[k], 0);
  const again = (d) => earn(Progress.pay(d, { coins: Math.round(roads.get(d.id).coins * share()), parcels: [] }, Progress.coinValue('delivery', d.id, d.region), { newStars: [] }));
  const ride = (r, m) => earn(Progress.purse('endless', Math.round(endless[r](m) * share()), Progress.coinValue('endless', null, r)));
  for (const d of all) {
    out.before[d.n] = Object.assign({}, data.upgrades);
    const q = roads.get(d.id), last = all.filter((e) => e.region === d.region).pop().id === d.id;
    earn(Progress.pay(d, { coins: Math.round(q.coins * share()), parcels: o.parcels ? q.parcels : [] }, Progress.coinValue('delivery', d.id, d.region), { newStars: [0, 1, 2].map((i) => i < o.stars) }));
    data.done[d.id] = true; (d.opens || []).forEach((x) => data.parts.push(x));
    if (o.twice) again(d);
    if (last) for (const m of o.endless) ride(d.region, m);
    out.bought[d.n] = spend(); out.owned[d.n] = levels();
  }
  Object.assign(out, { again, ride, spend, levels, rest: () => data.coins });
  return out;
}

const TOTAL = KEYS.length * UPGRADE_LEVELS, pc = (n) => Math.round(n / TOTAL * 100) + ' %';
let bad = 0; const goal = (ok, text) => { if (!ok) bad++; console.log((ok ? '  ok  ' : 'FAIL: ') + text); };
const dry = (l, to) => { let most = 0, now = 0; for (let n = 1; n <= to; n++) { now = l[n] ? 0 : now + 1; most = Math.max(most, now); } return most; };
const count = (l, from, to, f) => { let c = 0; for (let n = from; n <= to; n++) if (f(l[n])) c++; return c; };

const child = journey({ share: 0.7, stars: 2, parcels: false, twice: false, endless: [600] });
console.log(`prices ${UPGRADE_PRICES.join(' ')}: one upgrade ${UPGRADE_PRICES.reduce((a, b) => a + b, 0)}, all ${KEYS.length * UPGRADE_PRICES.reduce((a, b) => a + b, 0)}`);
const show = (name, j) => console.log(`${name}: levels bought after No. 1 … 33: ${j.bought.slice(1).join(' ')}; owns after No. 5 10 15 20 25 30 33: ${[5, 10, 15, 20, 25, 30, 33].map((n) => pc(j.owned[n])).join(' ')}; earned ${j.earned}, ${j.rest()} left`);
show('the average child', child);
goal(child.owned[30] >= TOTAL * 0.35 && child.owned[30] <= TOTAL * 0.5, `the child owns 35 to 50 % after No. 30: ${pc(child.owned[30])}`);
goal(count(child.bought, 1, 30, (n) => n >= 1 && n <= 2) >= 24, `it buys one or two levels after almost every delivery (24 of 30): ${count(child.bought, 1, 30, (n) => n >= 1 && n <= 2)}, none after ${count(child.bought, 1, 30, (n) => !n)}, more than two after ${count(child.bought, 1, 30, (n) => n > 2)}`);
goal(dry(child.bought, 33) < 4, `never four deliveries without a new level: at most ${dry(child.bought, 33)}`);
const good = journey({ share: 0.95, stars: 3, parcels: true, twice: true, endless: [1500, 1500] });
show('the good player', good);
goal(good.owned[15] <= TOTAL * 0.45, `the good player owns at most 45 % after No. 15: ${pc(good.owned[15])}`);
goal(good.owned[33] <= TOTAL * 0.75, `and at most 75 % after No. 33: ${pc(good.owned[33])}`);
goal(dry(good.bought, 33) < 4, `never four deliveries without a new level: at most ${dry(good.bought, 33)}`);
const top = Math.max(...Object.values(good.p.data.upgrades));
goal(top <= 8, `levels 9 and 10 are left for after the end: its best upgrade is at ${top}`);
// after the end
const last = REGIONS[REGIONS.length - 1].id, far = all.filter((d) => d.region === last || d.region === 'summit'); let rounds = 0, gap = 0, worst = 0;
while (good.levels() < TOTAL && rounds < 400) { good.ride(last, 1500); good.again(far[rounds % far.length]); good.again(far[(rounds + 3) % far.length]); rounds++; gap = good.spend() ? 0 : gap + 1; worst = Math.max(worst, gap); }
console.log(`the patient one: everything after ${rounds} more rounds of three drives, at most ${worst} rounds without a new level`);
goal(rounds >= 12 && rounds <= 60, 'playing on after the end has a goal that can be reached: 12 to 60 rounds');
// does the coin catcher pay itself back? What it costs at every level against the coins it brings to a child, road after road
{
  const mean = all.slice(10, 30).reduce((a, d) => a + roads.get(d.id).coins * G.RULES.coinValue * PAY.region[REGIONS.findIndex((r) => r.id === d.region)], 0) / 20;
  const back = [1, 3, 5].map((n) => Math.round(UPGRADE_PRICES.slice(0, n).reduce((a, b) => a + b, 0) / (mean * (0.7 + 0.3 * CAUGHT * upgradeValue('catcher', n) / UPGRADES.catcher) * (1 + upgradeValue('catcher', n)) - mean * 0.7)));
  console.log(`the coin catcher has paid itself back after ${back.join(', ')} new deliveries of the regions 3 to 6 at level 1, 3, 5`);
}
// a save from before the ten levels: its levels become new ones that give about as much, once; the coins stay; a broken one does no harm
{
  const box = {}, store = { getItem: (k) => box[k] || null, setItem: (k, v) => { box[k] = v; } };
  const Save = new Function('localStorage', 'START_PARTS', 'UPGRADES', 'UPGRADE_LEVELS', 'OLD_UPGRADES', 'upgradeValue', read('core/save.js') + '\nreturn Save;')(store, G.START_PARTS, UPGRADES, UPGRADE_LEVELS, G.OLD_UPGRADES, upgradeValue);
  const load = (o) => { box['hillCourier.v1'] = typeof o === 'string' ? o : JSON.stringify(o); return Save.load(); }, old = { v: 1, coins: 2345, upgrades: { engine: 3, grip: 2, suspension: 1, energy: 3 }, done: { 'valley-1': { easy: { stars: [true, true, false], time: 40 } } }, paints: ['red', 'gold'] };
  const s = load(old), u = Object.assign({}, s.upgrades), same = Object.keys(G.OLD_UPGRADES.each).every((k) => upgradeValue(k, u[k]) >= G.OLD_UPGRADES.each[k] * old.upgrades[k] * 0.95), full = load(Object.assign({}, old, { upgrades: { engine: 3, grip: 3, suspension: 3, energy: 3 } })).upgrades;
  goal(s.coins === 2345 && same && !u.air && s.paints.includes('gold') && Save.isDone('valley-1'), `an old save keeps its coins and its machine: ${JSON.stringify(old.upgrades)} -> ${JSON.stringify(u)}; three everywhere -> ${Object.values(full).slice(0, 4).join(' ')}`);
  load(old); Save.write(); const again = Save.load(); Save.write(); goal(KEYS.every((k) => again.upgrades[k] === u[k] && Save.load().upgrades[k] === u[k]), 'and it is changed only once');
  goal([{ upgrades: [9] }, { upgrades: { engine: 99, grip: -3, air: 'x' } }, { upgrades: { engine: 99, air: null }, tenLevels: true, shop: 7 }, '{'].every((o) => Object.values(load(o).upgrades).every((l) => Number.isInteger(l) && l >= 0 && l <= UPGRADE_LEVELS) && Object.keys(Save.data.upgrades).length === KEYS.length), 'broken levels become legal ones');
}
if (args.includes('--table')) console.log('const AT = {' + Array.from({ length: 33 }, (_, i) => `${i + 1}: '${KEYS.map((k) => child.before[i + 1][k]).join('')}'`).join(', ') + '};');
console.log(`coins-check: ${bad ? 'FAILED' : 'OK'} (${bad} goals missed)`);
process.exit(bad ? 1 : 0);
