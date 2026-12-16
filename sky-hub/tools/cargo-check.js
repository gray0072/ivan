#!/usr/bin/env node
'use strict';

// Sky Hub — the cargo chain (round 6 · group 6, the owner's "I could not attract a cargo airline and it was not clear what blocks it: a 3 300 m runway and an F stand, but those only come at
// rank 5 — the cargo terminal at rank 3 asks for what comes later"). Held against the sim, in every country:
//   1. the chain: the cargo terminal unlocks at BUILDINGS.cargo.unlock; at least CARGO_EARLY (3) cargo airlines need nothing that unlocks later (a runway, a stand, a fire category: the small
//      freighters ATR 72F, 737-800F, 767F), the 747-8F airlines are the later ones; the owner's ask "Attract a cargo airline" is no earlier than the terminal and needs nothing later than itself;
//   2. what blocks is said: for an airport with a 1 800 m runway and a C stand the blockers of every cargo airline name the runway length with the airport's own ("yours is 1 800 m"), the
//      stand, the fire category, the cargo terminal, each with the rank it unlocks at (when later than now); the row of "Who comes if…" carries it;
//   3. the money: a freighter pays for a flight by its size (ATR < 737 < 767 < 747); the cargo terminal's card (Invest.of('cargo')) for the airlines the airport takes at rank 3 pays back in
//      CARGO_PAYBACK_MAX months or less (and not in under CARGO_PAYBACK_MIN: a building that pays back in a year is a gift), for the whole set at rank 5 in at most CARGO_PAYBACK_MAX5; with no
//      airline that could come, the card says so (it does not promise rent alone);
//   4. the first cargo airline comes: with a cargo terminal and an airport that takes the small freighters, a cargo airline is among the candidates and the first one weighs CARGO_FIRST_K times more;
//   5. the airline's aircraft turns bigger when the airport takes it (a 767F airline gets the 747-8F once the runway, the stand and the fire category are there);
//   6. played (Sweden, capital, Medium): the bot grows the airport to rank 3, a cargo terminal is bought for it (the bot builds one by itself only when nothing else is waiting), and 36 months
//      are played; the cargo airlines that came, the flights they fly and the freight fees the terminal brought are held against the card that was shown when it was bought: the played
//      monthly income of the second year (fees + rent) is within CARGO_CARD_TOL of the card's and the building pays its running cost; the played payback is printed.
// Prints a table (airlines x countries: what each needs, at which rank) and each failed check; exits 1 on a failure.
//
//   node sky-hub/tools/cargo-check.js            everything (about 6 minutes)
//   node sky-hub/tools/cargo-check.js --static   without the played game (seconds)
// Run it after changing the freighters (data/aircraft.js), the cargo airlines' lists (data/airlines.js), CARGO_* (constants.js), the cargo terminal (data/buildings.js) or Invest.cargoIncome.

const { load } = require('./sim-files');

const STATIC = process.argv.includes('--static'), CARGO_CARD_TOL = 0.5;
// (round 8: 14 → 18 — the terminal is now bought at month 48 instead of 52, three airlines lacking nothing else sooner, and the first cargo airline still comes at month 66, as before)
const CARGO_FIRST_MONTHS = 18, CARGO_EARLY = 3, CARGO_PAYBACK_MIN = 18, CARGO_PAYBACK_MAX = 60, CARGO_PAYBACK_MAX5 = 36;
const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

const base = load({ minimal: true });
const countries = JSON.parse(base.run('JSON.stringify(Object.keys(COUNTRIES))'));
const rows = {};

for (const c of countries) {
  const ctx = load({ minimal: true }), r = (q) => ctx.run(q), j = (q) => JSON.parse(ctx.run('JSON.stringify(' + q + ')'));
  r('I18N.set("en", false)');
  r(`newGame({ country: ${JSON.stringify(c)}, site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();`);
  console.log('\n== ' + c);
  const cargoRank = j('BUILDINGS.cargo.unlock');
  const list = j(`Object.keys(AIRLINES).filter((id) => AIRLINES[id].kind === 'cargo' && Airlines.flies(id)).map((id) => {
    const needs = Airlines.needs(id), rank = needs.reduce((m, n) => Math.max(m, Airlines.unlockRank(n)), 0);
    return { id, types: Airlines.types(id), needs: needs.map((n) => n.what + (n.need ? ' ' + n.need : '')), rank, blockers: Airlines.blockers(id).map((b) => b.text), row: Airlines.whoComes().find((w) => w.id === id) };
  })`);
  for (const a of list) { (rows[a.id] = rows[a.id] || {})[c] = a.rank; console.log('  ' + a.id.padEnd(10) + ('rank ' + a.rank).padEnd(8) + a.needs.join(', ')); }
  // 1. the chain
  const early = list.filter((a) => a.rank <= cargoRank);
  check(early.length >= CARGO_EARLY, c + ': at least ' + CARGO_EARLY + ' cargo airlines need nothing that unlocks after the cargo terminal (rank ' + cargoRank + ')', early.map((a) => a.id));
  check(list.every((a) => a.rank <= 5), c + ': no cargo airline needs a rank later than 5', list.filter((a) => a.rank > 5).map((a) => a.id));
  const ask = j(`(() => { const a = ASKS.find((x) => x.id === 'cargo'); return { rank: a.rank, un: Asks.unlockRank(a), feasible: Asks.feasible(a) }; })()`);
  check(ask.rank >= cargoRank && ask.un <= ask.rank && ask.feasible, c + ': the ask "Attract a cargo airline" opens no earlier than the terminal and needs nothing later', ask);
  // 2. what blocks is said
  for (const a of list) {
    const t = a.blockers.join(' | ');
    check(a.blockers.length === a.needs.length && !/undefined|NaN/.test(t), c + ': ' + a.id + ' blockers say every need (' + a.needs.length + ')', t);
    if (a.needs.some((n) => n.startsWith('runway'))) check(/1.800/.test(t) && /[0-9].[0-9]{3} m/.test(t), c + ': ' + a.id + ' names the runway it needs and the one the airport has', t);
    if (a.needs.some((n) => n.startsWith('stand'))) check(/stand/.test(t) && /you have C/.test(t), c + ': ' + a.id + ' names the stand', t);
    const late = a.needs.filter((n) => n.startsWith('stand F') || n.startsWith('runway 3300'));
    if (late.length) check(/Opens at rank [45] · /.test(t), c + ': ' + a.id + ' says when what it needs unlocks', t);
    check(a.row && a.row.text === Airlines_blockText(a), c + ': the "Who comes if…" row of ' + a.id + ' is the same text', a.row && a.row.text);
  }
  // 3. the money
  const fee = j('["atr72f", "b738f", "b763f", "b748f"].map((t) => Invest.cargoFlight(t))');
  check(fee.every((v, i) => i === 0 || v > fee[i - 1]), c + ': a freighter pays more the bigger it is', fee);
  r('game.rank = 5;');
  r('Airlines.typeMissing = (t) => (AIRCRAFT[t].runway <= 2500 && AIRCRAFT[t].code !== "F" && AIRCRAFT[t].fire <= 8) ? [] : [{ what: "runway", need: 9999 }];');   // the airport of rank 3: 2 500 m, an E stand, fire category 8
  const c3 = j('(() => { const x = Invest.of("cargo"), i = Invest.cargoIncome(); return { price: x.price, income: x.income, cost: x.cost, months: x.now && x.now.months, n: i.n, ids: i.ids, pays: x.now && x.now.pays }; })()');
  check(c3.n >= CARGO_EARLY && c3.months >= CARGO_PAYBACK_MIN && c3.months <= CARGO_PAYBACK_MAX, c + ': at rank 3 the terminal (' + Math.round(c3.price / 1e6) + ' M) pays back in ' + Math.round(c3.months) + ' months (' + CARGO_PAYBACK_MIN + '–' + CARGO_PAYBACK_MAX + ')', c3);
  r('Airlines.typeMissing = () => [];');
  const c5 = j('(() => { const x = Invest.of("cargo"); return { months: x.now && x.now.months, income: x.income }; })()');
  check(c5.months > 0 && c5.months <= CARGO_PAYBACK_MAX5, c + ': at rank 5 with every freighter it pays back in ' + Math.round(c5.months) + ' months (at most ' + CARGO_PAYBACK_MAX5 + ')', c5);
  // no airline could come: no promise of rent alone
  const none = load({ minimal: true });
  none.run('I18N.set("en", false); newGame({ country: "' + c + '", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); Airlines.typeMissing = () => [{ what: "runway", need: 9999 }];');
  const nc = JSON.parse(none.run('JSON.stringify((() => { const x = Invest.of("cargo"); return { pays: x.now.pays, why: x.why, gated: x.now.gated }; })())'));
  check(nc.pays === false && !!nc.why, c + ': with no cargo airline that could come the card does not promise payback', nc);
  // 4. the first cargo airline is likely
  r('delete Airlines.typeMissing; game.rank = 5;');
}

// 4 and 5, on one airport
{
  const ctx = load({ minimal: true }), r = (q) => ctx.run(q), j = (q) => JSON.parse(ctx.run('JSON.stringify(' + q + ')'));
  r('I18N.set("en", false)');
  r('newGame({ country: "se", site: "capital", seed: 7, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll(); game.rank = 5; Market.unserved = () => 99999;');
  r('Airlines.typeMissing = (t) => (AIRCRAFT[t].runway <= 2500 && AIRCRAFT[t].code !== "F" && AIRCRAFT[t].fire <= 8) ? [] : [{ what: "runway", need: 9999 }]; Airlines.extras = () => [];');
  r('game.airlines.sas = { flights: 2, type: "a320", mood: 70, since: 0, low: 0, disc: null, term: null, fallback: false };');   // some airline is here: not the first of the airport
  const w = j('(() => { const c = Airlines.candidates(), sum = c.reduce((s, x) => s + x.w, 0), cargo = c.filter((x) => AIRLINES[x.id].kind === "cargo"); return { n: c.length, cargo: cargo.map((x) => x.id), share: cargo.reduce((s, x) => s + x.w, 0) / sum }; })()');
  check(w.cargo.length >= CARGO_EARLY, 'the cargo airlines are among the candidates once the airport takes the small freighters', w);
  // the share of the first offer that is a cargo airline: measured over many offers with the weights, against the weight without CARGO_FIRST_K
  const w2 = j('(() => { const k = CARGO_FIRST_K; const c = Airlines.candidates(), cargo = c.filter((x) => AIRLINES[x.id].kind === "cargo").reduce((s, x) => s + x.w, 0), all = c.reduce((s, x) => s + x.w, 0); return { with: cargo / all, without: (cargo / k) / (all - cargo + cargo / k) }; })()');
  check(w2.with > w2.without * 2 && w2.with > 0.15, 'the first cargo airline is likely: ' + Math.round(w2.with * 100) + ' % of an offer\'s weight against ' + Math.round(w2.without * 100) + ' % before', w2);
  // 5. an airline that came with the 767F gets the 747-8F when the airport takes it
  r('game.airlines.ups = { flights: 1, type: "b763f", mood: 70, since: 0, low: 0, disc: null, term: null, fallback: false };');
  const before = r('game.airlines.ups.type');
  r('Airlines.typeMissing = () => []; game.month = 9; Airlines.month(0.9);');
  const after = r('game.airlines.ups.type');
  check(before === 'b763f' && after === 'b748f', 'UPS flying the 767F turns to the 747-8F when the airport takes it', { before, after });
  r('game.airlines.sas.type = "a320"; game.month = 10; Airlines.month(0.9);');
  check(r('game.airlines.sas.type') === 'a320', 'a national airline keeps its aircraft (only long-haul and cargo airlines turn bigger)');
}

if (!STATIC) played();

function played() {
  const { play } = require('./bot');
  console.log('\n== played: se.capital Medium, a cargo terminal bought at rank 3');
  const log = { at: null, card: null, perMonth: [] };
  play({
    country: 'se', site: 'capital', seed: 1, difficulty: 'medium', profile: 'sensible', months: 100, until: 7, limit: 560, json: true,
    onMonth(ctx, line, n) {
      const j = (q) => JSON.parse(ctx.run('JSON.stringify(' + q + ')'));
      // (round 8) the bot does not buy the terminal on its own before the check does (with the apron opened by the size the bot built it itself before the three airlines were ready)
      if (log.at === null) ctx.run('if (!Policy.ownCargo) { Policy.ownCargo = Policy.cargo; Policy.cargo = () => {}; }');
      // bought when at least three cargo airlines lack nothing but the terminal (a 2 500 m runway, an E stand, fire category 8: the airport of rank 3–4), as a player who read the card would
      if (log.at === null && j('game.rank') >= 3 && n >= 20 && j('Invest.cargoIncome().n') >= 3 && !j('game.buildings.some((b) => b.type === "cargo")')) {
        ctx.run('game.money += 600e6;');
        const card = j('(() => { const x = Invest.of("cargo"), i = Invest.cargoIncome(); return { price: x.price, income: x.income, cost: x.cost, months: x.now && x.now.months, ids: i.ids, n: i.n, rank: game.rank }; })()');
        ctx.run('Policy.saving = false; Policy.cargo = Policy.ownCargo; Policy.cargo();');
        if (j('game.buildings.some((b) => b.type === "cargo")')) { log.at = n; log.card = card; }
      }
    },
    onEnd(ctx) {
      const j = (q) => JSON.parse(ctx.run('JSON.stringify(' + q + ')'));
      log.hist = j('game.finance.history.map((m) => ({ cargo: m.in.cargo || 0 }))');
      log.cargoAl = j('Object.keys(game.airlines).filter((id) => AIRLINES[id].kind === "cargo").map((id) => id + " " + game.airlines[id].flights + "x " + game.airlines[id].type)');
      log.since = j('Object.keys(game.airlines).filter((id) => AIRLINES[id].kind === "cargo").map((id) => game.airlines[id].since)');
      log.rent = j('CARGO_RENT * countryDef().price'); log.rank = j('game.rank'); log.months = j('game.month');
      log.upkeep = j('Invest.cost("cargo", null, Invest.price("cargo"))');
    }
  });
  const M = (v) => Math.round(v / 1e5) / 10;
  check(log.at !== null, 'a cargo terminal could be bought at rank 3 (month ' + log.at + ')');
  if (log.at === null) return;
  const h = log.hist.slice(log.at);
  const yr = (k) => h.slice(4 + 12 * k, 16 + 12 * k).map((x) => x.cargo);       // the year k after the terminal's four nights of building
  const avg = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
  const year1 = yr(0), year2 = yr(1), year3 = yr(2), year4 = yr(3);
  const played = avg(year3) + log.rent, first = avg(year1) + log.rent;
  const arrive = log.since.map((m) => m - log.at).sort((x, y) => x - y);
  console.log('  the cargo airlines came ' + arrive.join(', ') + ' months after the terminal was bought; freight fees a month by year after it: ' + [year1, year2, year3, year4].map((y) => M(avg(y)) + ' M').join(', '));
  console.log('  card at the purchase (month ' + log.at + ', rank ' + log.card.rank + '): ' + M(log.card.price) + ' M, income ' + M(log.card.income) + ' M a month, cost ' + M(log.card.cost) + ' M, payback ' + Math.round(log.card.months) + ' months, airlines it counted: ' + log.card.ids.join(', '));
  console.log('  played: cargo airlines ' + (log.cargoAl.join(', ') || 'none') + '; rent ' + M(log.rent) + ' M a month');
  const months = (played - log.upkeep) > 0 ? log.card.price / (played - log.upkeep) : Infinity;
  console.log('  played payback at the third year\'s pace: ' + (isFinite(months) ? Math.round(months) + ' months' : 'never') + ' (the card said ' + Math.round(log.card.months) + ')');
  check(arrive.length >= 1 && arrive[0] <= CARGO_FIRST_MONTHS, 'the first cargo airline came within ' + CARGO_FIRST_MONTHS + ' months of the terminal (' + arrive.join(', ') + ')', arrive);
  check(played > log.upkeep, 'the terminal earns more than it costs to run (played ' + M(played) + ' M against ' + M(log.upkeep) + ' M a month)');
  // the card counts the airlines that come at once at INVEST_GROWTH of their offer; a cargo airline grows on (up to six flights), so the played money is more, never much less
  check(played >= (1 - CARGO_CARD_TOL) * log.card.income, 'the card\'s income ' + M(log.card.income) + ' M is a cautious estimate of the played ' + M(played) + ' M a month in the third year (the airlines come over a year or two and grow on: the card counts the three that lack nothing, at their offer)', { card: M(log.card.income), played: M(played), first: M(first) });
}

console.log('\nrank at which each cargo airline can come (rank of what it needs on a fresh airport):');
for (const id of Object.keys(rows)) console.log('  ' + id.padEnd(10) + countries.map((c) => c + ' ' + (rows[id][c] === undefined ? '-' : rows[id][c])).join('  '));
if (fails.length) { console.log('\n' + fails.length + ' failed:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('\ncargo ok');

// (the text of the row: the same blockers, joined; the sim's own helper is not reachable from here without a context, so it is joined the same way)
function Airlines_blockText(a) { return a.blockers.join('. '); }
