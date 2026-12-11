#!/usr/bin/env node
'use strict';

// Sky Hub — the payback cards against the games (round 4 · second pass, G1): a bot grows an airport to a month, the save is branched — without the
// building and with a small terminal of each kind (lcc, intl, dom) bought at once, the airlines' offers always accepted — and the months of running
// the airport (income less costs without loans, building, land, systems, grants) are summed for 24 months. The card's figures (sim/invest.js) are held
// against what the branches measured: the first year's difference a month against the card's `first`, the second year's against its steady `profit`.
// The branches of one save differ by the offers the random picks bring, so a figure is "close" within ±TOL M a month (the noise of the measurement
// is 1–2 M), and the sign must be right where the measured difference is clearly (more than TOL/2) above or below zero.
// Exits 1 when a card is out of tolerance. The rules of the numbers (the 12-month window of "short", the cap by the earnings, the double traffic) are
// in tools/money-check.js; this one is the check of the figures themselves.
//
//   node sky-hub/tools/payback-check.js                         gr.island Hard seed 1 at month 28 and es.coast Hard at month 20 (about 6 minutes)
//   node sky-hub/tools/payback-check.js --country es --site coast --at 36 --tol 6
// Run it after changing sim/invest.js or the INVEST_* numbers (or what an airline brings: sim/airlines.js, data/airlines.js).

const { play } = require('./bot');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const TOL = +opt('--tol', 5), MONTHS = +opt('--months', 24);
const games = args.includes('--country')
  ? [{ country: opt('--country'), site: opt('--site', 'capital'), at: +opt('--at', 28) }]
  : [{ country: 'gr', site: 'island', at: 28 }, { country: 'es', site: 'coast', at: 20 }];

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what + ' ' + JSON.stringify(detail)); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };
const M = (v) => Math.round(v / 1e5) / 10;

for (const g of games) {
  console.log('== ' + g.country + '.' + g.site + ' Hard, month ' + g.at);
  play({
    country: g.country, site: g.site, difficulty: 'hard', profile: 'sensible', seed: 1, months: g.at, until: 7, limit: 600, json: true,
    onEnd(ctx) {
      const r = (c) => ctx.run(c);
      const snap = r('Store.packGame(game)');
      r('globalThis.LOG = []; GameEvents.on("night", (d) => { const e = d.report; LOG.push({ in: e.in, out: e.out }); });');
      // (the harness buys two passport booths for a new international or low-cost terminal, as a player would)
      r('Policy.afford = function () { return true; }; Policy.money = function () {}; globalThis.equip = function () { for (const b of Terminal.list()) { if (b.build || b.kind === "dom") continue; for (let k = 0; k < 2 && Terminal.installed(b, "booths") < 2; k++) { const x = Actions.buyDesk(b.id, "booths"); if (!x || !x.ok) break; } } };');
      const ops = (L) => L.map((e) => Object.keys(e.in).filter((k) => ['loan', 'refund', 'cheat', 'grant', 'pso'].indexOf(k) < 0).reduce((s, k) => s + e.in[k], 0)
        - Object.keys(e.out).filter((k) => ['build', 'land', 'systems', 'repay', 'programmes'].indexOf(k) < 0).reduce((s, k) => s + e.out[k], 0));
      const sum = (a, f, t) => a.slice(f, t).reduce((x, y) => x + y, 0);
      const branch = (act) => {
        r('localStorage.setItem(STORE_KEYS.game, ' + JSON.stringify(snap) + '); setGame(Store.loadGame()); Policy.dawn = function () {}; Policy.offer = function () { return "accept"; }; game.money += 3000e6; LOG.length = 0; run.investShort = null');
        const card = act ? JSON.parse(r('JSON.stringify((() => { const v = Invest.of("terminal", { kind: "' + act + '", size: 0 }); return { profit: v.profit, first: v.now && v.now.first }; })())')) : null;
        if (act) r('Policy.terminal("' + act + '")');
        for (let k = 0; k < MONTHS; k++) { r('equip()'); r('Bot.month()'); if (r('!!game.over')) break; }
        return { card, o: ops(JSON.parse(r('JSON.stringify(LOG)'))) };
      };
      console.log('airport at', r('Calendar.label(game.month)'), 'rank', r('game.rank'), 'earnings', M(r('Loans.earnings()')), 'M a month');
      const base = branch(null);
      for (const kind of ['lcc', 'intl', 'dom']) {
        if (r('TERMINALS.' + kind + '[0].unlock') > r('game.rank')) continue;
        const b = branch(kind);
        const y1 = (sum(b.o, 0, 12) - sum(base.o, 0, 12)) / 12, y2 = (sum(b.o, 12, 24) - sum(base.o, 12, 24)) / 12;
        const c = b.card, tol = TOL * 1e6;
        const d = { kind, card_first: M(c.first), measured_y1: M(y1), card_profit: M(c.profit), measured_y2: M(y2) };
        check(Math.abs(c.first - y1) <= tol, 'payback: the first year of a small ' + kind + ' terminal is within ' + TOL + ' M of the branches', d);
        check(Math.abs(c.profit - y2) <= tol, 'payback: the steady profit of a small ' + kind + ' terminal is within ' + TOL + ' M of the branches (2nd year)', d);
        if (Math.abs(y2) > tol / 2 && Math.abs(c.profit) > tol / 2) check((c.profit > 0) === (y2 > 0), 'payback: the sign of the small ' + kind + ' terminal\'s card is the measured one', d);
      }
    }
  });
}
if (fails.length) { console.log('\n' + fails.length + ' out of tolerance'); process.exit(1); }
console.log('\nall cards within tolerance');
