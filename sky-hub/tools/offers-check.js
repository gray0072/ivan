#!/usr/bin/env node
'use strict';

// Sky Hub — the airlines' offers with three terms (round 6 · group 6, the owner's "is the discount always worth it? make it a choice: money now or in the future").
// The sim (sim/airlines.js termsFor / terms / answer / month, sim/invest.js offer) gives every offer three terms: full fees; a discount (the fees cut for 2 years, more flights a
// day when the deal ends); a partnership (a deeper cut for 3 years, still more flights at the end). This checks:
//   1. the terms: the cut is within OFFER_CUT_MAX, the deals are ordered (a deeper cut, a longer deal, more flights later), deterministic; an offer made before the round (an old save:
//      no `terms`) still has its two answers — full fees, or one more flight at once and the discount for two years;
//   2. the choice is real: on the bot's airport at several months, for every airline that could come and the smallest and the largest number of flights it asks, no term is the best
//      or tied for the best in everything the card shows (money in the first 12 months, in 36 and in 60 months, flights a day after the deal) — only an airport short of room (`full`: the
//      flights a deal adds do not count, the card says so) may leave full fees alone on top; and the best of the first year is full fees, of the 3 years a discount or a partnership;
//   3. the card against the games: the airport is branched (the bot grows it, then nothing is built, the other offers are declined) — without the airline, and with the same offer
//      answered with each term — and 40 months are played; what each term really added to the airport's results at 12 and 36 months is held against the card's `vs` (the airline's own money: tolerance
//      --tol, relative to the card's money and a floor, the branches differ by the days' luck; a deal's difference: within --share-tol (20 points) of the airline's full-fees money of the horizon), the sign must be the measured one where the measured difference is clear; the fees are
//      cut by the card's share during the deal and full after it; the flights the deal promised come when it ends (or stay owed when the demand is full).
// Exits 1 on a failure.
//
//   node sky-hub/tools/offers-check.js                  se.capital Medium, months 18 24 36 48 (a few minutes)
//   node sky-hub/tools/offers-check.js --quick          fewer months
//   node sky-hub/tools/offers-check.js --country gr --site capital --at 30 --tol 0.5
// Run it after changing OFFER_TERMS, sim/airlines.js (offers, the night's growth), Invest.offer or what an airline brings.

const { play } = require('./bot');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const QUICK = args.includes('--quick');
const COUNTRY = opt('--country', 'se'), SITE = opt('--site', 'capital'), AT = +opt('--at', QUICK ? 24 : 30);
const TOL = +opt('--tol', 0.5), FLOOR = 2e6, MONTHS = 40, SHARE_TOL = +opt('--share-tol', 0.2);
const SNAPS = QUICK ? [18, 30] : [18, 24, 36, 48];
const SET = {}; args.forEach((a, i) => { if (a === '--set' && args[i + 1]) { const k = args[i + 1].indexOf('='); SET[args[i + 1].slice(0, k)] = args[i + 1].slice(k + 1); } });   // a tuning trial (tools/sim-files.js overrides)
const BRANCH = (opt('--branch', QUICK ? '14,16' : '14,16,18')).split(',').map(Number);   // the months the card is held against played branches
// (round 8: the airlines now leave a short terminal whatever their mood, so the bot's terminals are full more often early on) … and, while none of those had room
// for an offer, these later ones
const BRANCH_MORE = [24, 30, 36, 42];

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };
const M = (v) => Math.round(v / 1e5) / 10;

// ── 1 and 2: the terms and the choice, on the bot's airport at several months ──
let ran = 0, skipped = 0;
const seen = { offers: 0, full: 0, dominated: 0, bestFirst: {}, bestLong: {}, bestFar: {}, bestFlights: {} };
function terms(ctx) {
  const j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const t = j('OFFER_TERMS'), cutMax = ctx.run('OFFER_CUT_MAX');
  check(t.accept.cutK === 0 && t.accept.bonus === 0 && t.discount.cutK < t.partner.cutK && t.discount.months < t.partner.months && t.discount.bonus < t.partner.bonus, 'terms: a deeper cut, a longer deal and more flights at the end from discount to partnership', t);
  for (const kind of j('Object.keys(AIRLINE_KINDS)')) {
    for (const n of [1, 2, 3, 4, 8]) {
      const a = j('Airlines.termsFor("' + kind + '", ' + n + ')'), b = j('Airlines.termsFor("' + kind + '", ' + n + ')');
      const ok = JSON.stringify(a) === JSON.stringify(b) && a.accept.cut === 0 && a.accept.bonus === 0 && a.discount.cut > 0 && a.discount.cut <= cutMax && a.partner.cut >= a.discount.cut && a.partner.cut <= cutMax
        && a.discount.bonus >= 1 && a.partner.bonus >= a.discount.bonus && a.partner.months > a.discount.months && a.discount.flights === n && a.partner.flights === n;
      if (!ok) { check(false, 'terms: ' + kind + ' with ' + n + ' flights are deterministic, cut within the limit and ordered', a); return; }
    }
  }
  check(true, 'terms: every kind and number of flights: deterministic, the cut within ' + Math.round(cutMax * 100) + ' %, ordered');
}
function choice(ctx, label) {
  const j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const list = j(`(() => {
    const out = [];
    for (const c of Airlines.candidates()) {
      const k = Airlines.kind(c.id), type = Airlines.typeFor(c.id), t = Terminal.forAirline(c.id);
      for (const n of [k.offer[0], k.offer[1]]) {
        const o = { id: 'x', airline: c.id, flights: n, type, discount: OFFER_DISCOUNT[AIRLINES[c.id].kind], months: OFFER_DISCOUNT_MONTHS, charges: 'normal', term: t ? t.b.id : null, fallback: false, made: game.month, until: game.month + 2, terms: Airlines.termsFor(AIRLINES[c.id].kind, n) };
        const ev = Invest.offer(o);
        out.push({ id: c.id, kind: AIRLINES[c.id].kind, n, full: ev.full, ev: { accept: ev.accept, discount: ev.discount, partner: ev.partner } });
      }
    }
    return out;
  })()`);
  let bad = 0, n = 0;
  for (const x of list) {
    n++;
    seen.offers++;
    if (x.full) seen.full++;
    const keys = ['accept', 'discount', 'partner'], v = (k) => [x.ev[k].total[12], x.ev[k].total[36], x.ev[k].total[60], x.ev[k].after];
    // a term dominates when it is at least as good as every other in all four figures, and strictly better than one
    const dom = keys.filter((k) => keys.every((o) => o === k || v(k).every((a, i) => a >= v(o)[i])) && keys.some((o) => o !== k && v(k).some((a, i) => a > v(o)[i])));
    const top = (i) => keys.reduce((b, k) => (v(k)[i] > v(b)[i] ? k : b), 'accept');
    if (!x.full) {
      if (dom.length) { bad++; seen.dominated++; console.log('   dominated: ' + x.id + ' (' + x.kind + ', ' + x.n + ' flights): ' + dom[0] + ' is at least as good in everything'); }
      seen.bestFirst[top(0)] = (seen.bestFirst[top(0)] || 0) + 1;
      seen.bestLong[top(1)] = (seen.bestLong[top(1)] || 0) + 1;
      seen.bestFar[top(2)] = (seen.bestFar[top(2)] || 0) + 1;
      seen.bestFlights[top(3)] = (seen.bestFlights[top(3)] || 0) + 1;
    }
  }
  check(bad === 0, 'choice (' + label + '): no term dominates the others in ' + n + ' offers (' + list.filter((x) => x.full).length + ' at an airport short of room are not counted)', { dominated: bad });
}

// ── 3: the card against the played branches ──
function branches(ctx, label) {
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const snap = r('Store.packGame(game)');
  r('globalThis.LOG = []; GameEvents.on("night", (d) => { const e = d.report; LOG.push({ in: e.in, out: e.out }); });');
  const ops = (L) => L.map((e) => Object.keys(e.in).filter((k) => ['loan', 'refund', 'cheat', 'grant', 'pso'].indexOf(k) < 0).reduce((s, k) => s + e.in[k], 0)
    - Object.keys(e.out).filter((k) => ['build', 'land', 'systems', 'repay', 'programmes'].indexOf(k) < 0).reduce((s, k) => s + e.out[k], 0));
  const sum = (a, f, t) => a.slice(f, t).reduce((x, y) => x + y, 0);
  // the airline: the first that can come, of a kind with a few flights, offered with its usual number
  const load = () => r('localStorage.setItem(STORE_KEYS.game, ' + JSON.stringify(snap) + '); setGame(Store.loadGame()); Policy.dawn = function () {}; Policy.offer = function () { return "no"; }; game.money += 3000e6; LOG.length = 0; run.investShort = null; run.moneyMemo = null');
  load();
  // the first airline of a kind with a few flights whose offer the airport has room for (the card says `full` when it has not: the figures are cut then, and the flights of a deal not counted)
  const pick = j(`(() => {
    const prefer = ['national', 'regional', 'network', 'lcc', 'charter'];
    for (const c of Airlines.candidates().filter((x) => prefer.indexOf(AIRLINES[x.id].kind) >= 0).sort((a, b) => prefer.indexOf(AIRLINES[a.id].kind) - prefer.indexOf(AIRLINES[b.id].kind) || (a.id < b.id ? -1 : 1))) {
      const k = Airlines.kind(c.id), n = k.offer[0], t = Terminal.forAirline(c.id);
      const o = { id: 'x', airline: c.id, flights: n, type: Airlines.typeFor(c.id), discount: 0.15, months: 24, charges: 'normal', term: t ? t.b.id : null, fallback: false, made: game.month, until: game.month + 2, terms: Airlines.termsFor(AIRLINES[c.id].kind, n) };
      if (!Invest.offer(o).full) return c.id;
    }
    return null;
  })()`);
  if (!pick) { console.log('   (' + label + ': the airport has no room for any airline: the card is not held against the branches here)'); skipped++; return; }
  ran++;
  const make = `(() => { const id = "${pick}", k = Airlines.kind(id), n = k.offer[0], t = Terminal.forAirline(id);
    game.offer = { id: 'x', airline: id, flights: n, type: Airlines.typeFor(id), discount: OFFER_DISCOUNT[AIRLINES[id].kind], months: OFFER_DISCOUNT_MONTHS, charges: 'normal', term: t ? t.b.id : null, fallback: false, made: game.month, until: game.month + 2, terms: Airlines.termsFor(AIRLINES[id].kind, n) };
    return game.offer; })()`;
  load(); r(make);
  const card = j('Invest.offer(game.offer)'), o = j('game.offer');
  console.log('   offer at ' + label + ': ' + pick + ' (' + r('AIRLINES["' + pick + '"].kind') + '), ' + o.flights + ' flights a day, the airport ' + (card.full ? 'is short of room for it' : 'has room'));
  const play40 = (answer) => {
    load(); r(make);
    if (answer) check(r('Actions.answerOffer("' + answer + '").ok') === true, 'answer ' + answer + ' is accepted');
    else r('game.offer = null');
    const fee = [];
    for (let k = 0; k < MONTHS; k++) { r('Bot.month()'); if (r('!!game.over')) break; fee.push(answer ? r('Airlines.feeK("' + pick + '")') : 1); }
    return { o: ops(j('LOG')), fee, flights: r('game.airlines["' + pick + '"] ? game.airlines["' + pick + '"].flights : 0'), owed: r('(game.airlines["' + pick + '"] || {}).owed || 0'), at: j('LOG.length') };
  };
  const base = play40(null), acc = play40('accept');
  const m12acc = sum(acc.o, 0, 12) - sum(base.o, 0, 12), m36acc = sum(acc.o, 0, 36) - sum(base.o, 0, 36);
  for (const k of ['accept', 'discount', 'partner']) {
    const b = k === 'accept' ? acc : play40(k), c = card[k];
    const m12 = sum(b.o, 0, 12) - sum(base.o, 0, 12), m36 = sum(b.o, 0, 36) - sum(base.o, 0, 36);
    const a12 = sum(b.o, 0, 12) - sum(acc.o, 0, 12), a36 = sum(b.o, 0, 36) - sum(acc.o, 0, 36);   // against full fees: the airline is there in both
    const tol = (cardV) => Math.max(FLOOR, TOL * Math.abs(cardV));
    const d = { term: k, card12: M(c.total[12]), played12: M(m12), card36: M(c.total[36]), played36: M(m36), vs12: M(c.vs[12]), playedVs12: M(a12), vs36: M(c.vs[36]), playedVs36: M(a36) };
    if (k === 'accept') {
      // what the airline brings: the card's takings against the airport's results with and without it
      check(Math.abs(c.total[12] - m12) <= tol(c.total[12]), 'card: the money of the airline in 12 months is within ' + Math.round(TOL * 100) + ' % (or ' + FLOOR / 1e6 + ' M) of the branches', d);
      check(Math.abs(c.total[36] - m36) <= tol(c.total[36]), 'card: the money of the airline in 36 months is within ' + Math.round(TOL * 100) + ' % (or ' + FLOOR / 1e6 + ' M) of the branches', d);
    } else {
      // what a deal changes against full fees, in the same airport with the same airline: the part the card promises
      // (the card's takings of the airline are themselves within TOL of the branches: a deal's difference is judged as a part of the airline's money — what the deal gives up or adds, as a share
      // of the full-fees money of the same horizon — within SHARE_TOL of the played share, so the card's cautious growth does not count twice)
      const fr = (v, tot) => (tot > 0 ? v / tot : 0);
      check(Math.abs(fr(c.vs[12], card.accept.total[12]) - fr(a12, m12acc)) <= SHARE_TOL, 'card: ' + k + ' against full fees in 12 months is within ' + Math.round(SHARE_TOL * 100) + ' points of the airline\'s money of the branches', d);
      check(Math.abs(fr(c.vs[36], card.accept.total[36]) - fr(a36, m36acc)) <= SHARE_TOL, 'card: ' + k + ' against full fees in 36 months is within ' + Math.round(SHARE_TOL * 100) + ' points of the airline\'s money of the branches', d);
      if (Math.abs(c.vs[36]) > FLOOR && Math.abs(a36) > FLOOR) check((c.vs[36] > 0) === (a36 > 0), 'card: the sign of ' + k + ' against full fees in 36 months is the played one', d);
    }
    if (k !== 'accept') {
      const cut = card[k].cut, months = card[k].months;
      const during = b.fee.slice(0, Math.max(0, months - 1)), after = b.fee.slice(months + 1);
      check(during.length === 0 || during.every((x) => Math.abs(x - (1 - cut)) < 1e-9), 'fees: ' + k + ' cuts the fees by ' + Math.round(cut * 100) + ' % while the deal runs (' + months + ' months)', { fee: during.slice(0, 3) });
      check(after.length === 0 || after.every((x) => x === 1), 'fees: ' + k + ' is back to full fees after the deal', { after: after.slice(0, 3) });
      if (b.at > months + 1) check(b.flights >= card[k].flights + card[k].bonus - (card.full ? card[k].bonus : 0) || b.owed > 0, 'flights: ' + k + ' added ' + card[k].bonus + ' flights a day when it ended, or they stay owed for the demand', { flights: b.flights, owed: b.owed, offered: card[k].flights, bonus: card[k].bonus });
    }
  }
  // the relation the card claims: the discount's difference from full fees, as played
}

// ── the old offer ──
function oldOffer(ctx) {
  const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
  const pick = r('(() => { const c = Airlines.candidates()[0]; return c ? c.id : ""; })()');
  if (!pick) { console.log('   (no candidate: the old-offer check is skipped)'); return; }
  r(`game.offer = { id: 'old', airline: "${pick}", flights: 2, type: Airlines.typeFor("${pick}"), discount: 0.15, months: 24, charges: 'normal', term: null, fallback: false, made: game.month, until: game.month + 2 }`);
  const t = j('Airlines.terms(game.offer)'), ev = j('Invest.offer(game.offer)');
  check(Object.keys(t).join() === 'accept,discount' && t.discount.flights === 3 && t.discount.cut === 0.15 && t.discount.bonus === 0 && !ev.partner, 'old save: an offer made before the round keeps its two answers (full fees, or +1 flight and 15 % off for 2 years)', t);
  check(r('Actions.answerOffer("partner").ok') === false && r('!!game.offer'), 'old save: "partner" is not an answer of an old offer');
  check(r('Actions.answerOffer("discount").ok') === true && r('game.airlines["' + pick + '"].flights') === 3 && r('game.airlines["' + pick + '"].disc.share') === 0.15 && r('!game.airlines["' + pick + '"].disc.bonus'), 'old save: the discount gives one more flight at once and no flights at its end');
  // a deal running in an old save: { share, until } with no bonus ends with nothing owed
  r('game.airlines["' + pick + '"].disc = { share: 0.15, until: game.month + 1 }; game.airlines["' + pick + '"].mood = 90; Airlines.month(0.9)');
  check(r('!game.airlines["' + pick + '"].disc && !game.airlines["' + pick + '"].owed'), 'old save: a deal with no bonus ends and owes nothing');
}

play({
  country: COUNTRY, site: SITE, seed: 1, difficulty: 'medium', profile: 'sensible', overrides: SET, months: Math.max(AT, ...SNAPS, ...BRANCH, ...BRANCH_MORE), until: 7, limit: 900, json: true,
  onMonth(ctx, line, n) {
    if (SNAPS.indexOf(n) >= 0) { if (n === SNAPS[0]) terms(ctx); choice(ctx, 'month ' + n); }
    if (BRANCH.indexOf(n) >= 0 || (BRANCH_MORE.indexOf(n) >= 0 && !ran)) { console.log('the card against the branches, ' + COUNTRY + '.' + SITE + ' at ' + ctx.run('Calendar.label(game.month)') + ' (rank ' + ctx.run('game.rank') + ')'); branches(ctx, ctx.run('Calendar.label(game.month)')); }
  },
  onEnd(ctx) {
    oldOffer(ctx);
  }
});

// the choice as a whole: what is best in each figure across the offers the airport could get
const tot = (o) => Object.keys(o).map((k) => k + ' ' + o[k]).join(', ');
console.log('\nover ' + (seen.offers - seen.full) + ' offers with room (' + seen.full + ' short of room not counted): best in the first year: ' + tot(seen.bestFirst) + ' · best in 3 years: ' + tot(seen.bestLong) + ' · best in 5 years: ' + tot(seen.bestFar) + ' · most flights later: ' + tot(seen.bestFlights));
check((seen.bestFirst.accept || 0) >= 0.7 * (seen.offers - seen.full), 'choice: full fees are the best for the first year in most offers (the cut is paid first)', seen.bestFirst);
check((seen.bestLong.discount || 0) >= 0.5 * (seen.offers - seen.full), 'choice: the discount is the best over 3 years in most offers', seen.bestLong);
check((seen.bestFar.partner || 0) >= 0.5 * (seen.offers - seen.full), 'choice: the partnership is the best over 5 years in most offers', seen.bestFar);
check((seen.bestFlights.partner || 0) >= 0.7 * (seen.offers - seen.full), 'choice: the partnership brings the most flights in the end', seen.bestFlights);
check(ran > 0, 'card: at least one airport had room for an offer, so the card was held against played branches (' + ran + ' branched, ' + skipped + ' without room)');
if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
console.log('\noffers ok');
