#!/usr/bin/env node
'use strict';

// The workshop's prices against the coins a player earns: an average pilot (two stars the first time, three on the
// second try) flies the story and then his missions again, and buys the cheapest thing whenever he can. Prints when he
// buys; exits 1 when the first thing takes more than one mission, a wait is longer than MAX_WAIT missions while the story
// lasts, or everything is bought before MIN_ALL or after MAX_ALL missions.
//   node flight-simulator/tools/shop-check.js
const { load } = require('./sim-load.js');
const { run } = load();
const MIN_ALL = 17, MAX_ALL = 32, MAX_WAIT = 2, STORY = 12;
let bad = 0;
for (const diff of ['easy', 'medium', 'hard']) {
  const r = JSON.parse(run(`(() => {
    Progress.data = { stars: {}, coins: 0, upgrades: {}, paint: 'yellow', paints: ['yellow'], feathers: [], records: {} };
    G.difficulty = '${diff}'; G.D = DIFFICULTY['${diff}']; G.cheated = false;
    const buys = [], total = UPGRADES.reduce((n, u) => n + u.prices.reduce((a, b) => a + b, 0), 0) + PAINTS.reduce((n, p) => n + p.price, 0);
    let first = 0, n = 0, all = 0;
    while (!all && n < 200) {
      const id = 'm' + n % ${STORY}, round = Math.floor(n / ${STORY});
      G.stats = { pops: n % 2 ? 12 : 0, coins: 0 };
      const got = Progress.missionDone({ id }, round ? 3 : 2);
      if (!n) first = got;
      n++;
      for (;;) {
        const u = Progress.nextUpgrade(), p = PAINTS.find((x) => !Progress.hasPaint(x.id));
        if (!u && !p) { all = n; break; }
        const ok = u && (!p || Progress.price(u) <= p.price) ? Progress.buyUpgrade(u) : Progress.usePaint(p);
        if (!ok) break;
        buys.push(n);
      }
    }
    return JSON.stringify({ first, all, total, buys });
  })()`));
  const story = r.buys.filter((n) => n <= STORY);
  let wait = story[0];
  for (let i = 1; i < story.length; i++) wait = Math.max(wait, story[i] - story[i - 1]);
  const ok = story[0] === 1 && wait <= MAX_WAIT && r.all >= MIN_ALL && r.all <= MAX_ALL;
  if (!ok) bad++;
  console.log(`${diff.padEnd(7)} the first mission gives ${r.first}, all ${r.total} coins' worth bought after ${r.all} missions, longest wait in the story ${wait}${ok ? '' : '  FAIL'}`);
}
console.log(bad ? 'FAIL: the shop' : 'shop: ok');
process.exit(bad ? 1 : 0);
