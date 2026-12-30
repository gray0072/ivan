#!/usr/bin/env node
'use strict';

// Hill Courier — do the prices of the workshop fit what a child earns? The bot drives every delivery that exists; a child is taken
// to collect 70 % of the coins on the road, two new stars at the first delivery and half of the missing ones later, and to drive
// one endless road of 600 m a region. Deliveries that are not built yet count as the mean of the others. Everything is spent on
// the cheapest upgrade. Prints when each one is bought; the goal is a new one about every second delivery, the last in region 5 or 6.
// Usage: node hill-courier/tools/coins-check.js      Exit code 1 when the last upgrade comes before No. 20 or never.

const fs = require('fs'), path = require('path'), { load, drive } = require('./lib.js'), G = load(), { RULES } = G;
const { PAY, UPGRADE_PRICES, PAINT_SHOP } = new Function(fs.readFileSync(path.join(__dirname, '../data/part-texts.js'), 'utf8') + '\nreturn { PAY, UPGRADE_PRICES, PAINT_SHOP };')();
const all = G.Track.all(), LAST = 30;
const road = all.map((d) => { const r = drive(G, { id: d.id, build: Object.assign(G.Build.default(), { length: 3, energy: 'tankL' }) }), n = G.Track.compile(d, 1).things.filter((t) => t.type === 'coin').length; return { id: d.id, n, got: r.coins }; });
const mean = road.reduce((a, r) => a + r.n, 0) / road.length;
console.log('coins on the road: ' + road.map((r) => r.id + ' ' + r.n + ' (bot ' + r.got + ')').join(', '));
let purse = 0, total = 0, paid = 0; const lvl = [0, 0, 0, 0], when = [];
for (let n = 1; n <= LAST; n++) {
  let gain = (road[n - 1] ? road[n - 1].n : mean) * 0.7 * RULES.coinValue + 2.5 * RULES.starValue;
  if (n % 5 === 0) gain += 600 / 890 * 119 * 0.7 * PAY.again;          // 890 m of the endless road carry 119 coins
  purse += gain; total += gain;
  for (;;) { const i = lvl.indexOf(Math.min(...lvl)), p = UPGRADE_PRICES[lvl[i]]; if (p === undefined || p > purse) break; purse -= p; paid += p; lvl[i]++; when.push(n); }
}
const need = 4 * UPGRADE_PRICES.reduce((a, b) => a + b, 0), last = when.length === 12 ? when[11] : null;
console.log(`upgrades bought after No. ${when.join(', ')}; all twelve cost ${need}, the paints ${PAINT_SHOP.reduce((a, p) => a + p.price, 0)}; a child earns about ${Math.round(total)} in ${LAST} deliveries`);
const ok = last !== null && last >= 20;
console.log(`coins-check: ${ok ? 'OK' : 'FAILED'} (the last upgrade ${last ? 'after No. ' + last : 'never comes'})`);
process.exit(ok ? 0 : 1);
