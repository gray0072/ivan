#!/usr/bin/env node
'use strict';

// Sky Hub — round 7 · group G, "show a thing when it can matter" (docs/game-ui.md rule 3), the parts that live in sim/ (Node, a second):
//   1. Airlines, "Who comes if…" (Airlines.whoGroups): at ranks 1–5 the airlines listed one by one all wait only for what opens at this rank or the next;
//      every other kind that lacks something is one line of `later` with the rank it opens at (the nearest of its airlines), never both; nothing lost:
//      every kind of whoComes() that lacks something is in `next`, among the "and N more" of its rank window, or in `later`;
//   2. the first offer (Airlines.simpleOffer): the simple form only for the airport's first offer before rank LEVEL_RANK[1]; the second offer and rank
//      LEVEL_RANK[1] get the three terms; the simple card's figure (Invest.offer's accept total over a year) is there and positive; the answer still
//      takes 'accept' and the airline comes;
//   3. the numbers the screens read: OFFER_HORIZONS has a year (the simple card's "in a year"), DEV_NEXT_CHIPS, ANALYTICS_RANK, ANALYTICS_FLIGHT_MONTH.
// The build bar's hidden tools and chips, the Finance tabs, Development's chips and the clock at the start are UI: tools/shots-reveal.js looks at them
// in the browser (and asserts their counts). Prints each check; exits 1 on a failure.
//
//   node sky-hub/tools/reveal-check.js
// Run it after changing sim/airlines.js (whoGroups, offers), WHO_*, the unlock ranks of data/buildings.js or data/terminals.js, LEVEL_RANK.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });
const fails = [];
const check = (what, ok, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || detail === undefined ? '' : ' ' + JSON.stringify(detail))); };
const j = (src) => JSON.parse(ctx.run('JSON.stringify(' + src + ')'));

ctx.run('I18N.set("en", false); newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.money = 5000 * MIO;');

// ── 1. "Who comes if…" ──
for (let rank = 1; rank <= 5; rank++) {
  const r = j(`(() => {
    game.rank = ${rank};
    const g = Airlines.whoGroups(), all = Airlines.whoComes();
    const rk = (w) => w.needs.reduce((m, n) => Math.max(m, Airlines.unlockRank(n)), 0);
    const lacking = [...new Set(all.filter((w) => w.needs.length).map((w) => w.kind))];
    const near = [...new Set(all.filter((w) => w.needs.length && rk(w) <= game.rank + 1).map((w) => w.kind))];
    return { next: g.next.map((w) => ({ kind: w.kind, rank: rk(w) })), later: g.later, lacking, near,
      farMin: Object.fromEntries(lacking.map((k) => [k, Math.min(...all.filter((w) => w.kind === k && w.needs.length).map(rk))])) };
  })()`);
  const laterKinds = r.later.flatMap((L) => L.kinds);
  check(`rank ${rank}: every airline listed one by one waits only for this rank or the next`, r.next.every((w) => w.rank <= rank + 1), r.next);
  check(`rank ${rank}: a later line only for ranks two or more ahead`, r.later.every((L) => L.rank > rank + 1 && L.kinds.length), r.later);
  check(`rank ${rank}: a kind is listed one by one or in a later line, never both`, laterKinds.every((k) => r.near.indexOf(k) < 0) && new Set(laterKinds).size === laterKinds.length, { later: laterKinds, near: r.near });
  check(`rank ${rank}: every kind that lacks something is near or in a later line`, r.lacking.every((k) => r.near.indexOf(k) >= 0 || laterKinds.indexOf(k) >= 0), { lacking: r.lacking, near: r.near, later: laterKinds });
  check(`rank ${rank}: a later line names the nearest rank of its kind`, r.later.every((L) => L.kinds.every((k) => r.farMin[k] === L.rank)), { later: r.later, farMin: r.farMin });
  console.log(`     rank ${rank}: listed ${r.next.map((w) => w.kind + '@' + w.rank).join(', ') || '—'} · later ${r.later.map((L) => L.kinds.join('+') + '@' + L.rank).join(', ') || '—'}`);
}
check('rank 1: the long-haul carriers are a later line (they wait for rank 3 or more)', j(`(() => { game.rank = 1; return Airlines.whoGroups().later.some((L) => L.kinds.indexOf('longhaul') >= 0); })()`));
check('rank 5: nothing is a later line (rank 6 opens no new airline)', j(`(() => { game.rank = 5; return Airlines.whoGroups().later.length; })()`) === 0);

// ── 2. the first offer ──
ctx.run('game.rank = 1; game.airlines = {}; game.offersMade = 0; game.offer = null; game.offerNext = game.month; game.declined = {};');
const o1 = j(`(() => { const o = Airlines.makeOffer(); return o ? { simple: Airlines.simpleOffer(o), made: game.offersMade, year: Invest.offer(o).accept.total[MONTHS_PER_YEAR] } : null; })()`);
check('the first offer exists', !!o1, o1);
if (o1) {
  check('the first offer before rank 2 is the simple form', o1.simple === true, o1);
  check('… its card has a positive money figure for a year', o1.year > 0, o1);
  check('… its Accept still brings the airline', j(`(() => { const id = game.offer.airline, r = Actions.answerOffer('accept'); return r.ok && !!game.airlines[id]; })()`));
}
const o2 = j(`(() => { game.offer = null; game.offerNext = game.month; const o = Airlines.makeOffer(); return o ? { simple: Airlines.simpleOffer(o), made: game.offersMade } : null; })()`);
check('the second offer has the three terms', o2 && o2.simple === false, o2);
check('the first offer at rank LEVEL_RANK[1] has the three terms', j(`(() => { game.rank = LEVEL_RANK[1]; game.offersMade = 1; return Airlines.simpleOffer({ airline: 'x' }); })()`) === false);
check('the first offer at rank 1 has the simple form', j(`(() => { game.rank = 1; game.offersMade = 1; return Airlines.simpleOffer({ airline: 'x' }); })()`) === true);
check('no offer: no simple form', j('Airlines.simpleOffer(null)') === false);

// ── 3. the numbers the screens read ──
check('OFFER_HORIZONS has a year (the simple card says "in a year")', j('OFFER_HORIZONS.indexOf(MONTHS_PER_YEAR) >= 0'));
check('DEV_NEXT_CHIPS, ANALYTICS_RANK, ANALYTICS_FLIGHT_MONTH are set', j('DEV_NEXT_CHIPS >= 3 && ANALYTICS_RANK >= 1 && ANALYTICS_FLIGHT_MONTH >= 2'));

console.log(fails.length ? `\n${fails.length} FAILED` : '\nall ok');
process.exit(fails.length ? 1 : 0);
