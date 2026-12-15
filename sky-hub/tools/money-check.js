#!/usr/bin/env node
'use strict';

// Sky Hub — the money rules of round 4 · track B, headless: the payback cards (sim/invest.js), the bank (sim/loans.js), the months in the red and
// the letter (sim/debt.js), the checkpoints (sim/checkpoints.js), the airline offer's worth (Invest.offer), the charges' mood.
// It grows an airport with the director bot of tools/bot.js (gr.island, Hard, seed 1: a start that needs the bank) and checks the rules on it:
//   · payback: a low-cost terminal that no airline would use (foreign low-cost need passport control, a new terminal has no booths) earns 0 flights;
//     a runway that is not short adds none; the cards are the same figure in the other month of the year (a year's average, not the season's);
//   · Invest.expand(b): its `more` is what the bigger size adds to Finance.monthly().total and the terminals' energy, its price the button's cost;
//   · the bank: the limit never passes loanYears years of a year's earnings (above the floor); a share of the value of 0.2 at rank 3 and under;
//   · the debt: a small overdraft is not counted; the first red night with room is the grace; with room 0 the letter says so; a plus resets the count;
//     the sell list puts the cheapest sufficient item first (and the biggest first when none is enough);
//   · the checkpoints: a dawn is healthy only with money for a month of costs; `Checkpoints.best` picks the newest healthy one;
//   · the offer's worth: a turboprop's offer is worth less than a jet's; the discount's extra flight counts only when there is room;
//   · charges: High lowers an airline's target mood more than Normal (CHARGE_MOOD).
// Round 4 · second pass (G1–G5): "short" for a card is the nights' lines of the year (not the month of the day), a terminal's profit is capped by a share of what the airport
// earns and its first year is below its steady profit, no "1 mo" at double traffic for a stand that is not short; the owner's and the state's grants are not earnings (Finance.ops);
// the grace month needs the bank's room to cover half of the hole; the sell list gives the flights a sale loses and puts such sales last; an offer at an airport short of
// what the airline uses is cut. (The cards' figures against games are in tools/payback-check.js.)
// Exits 1 when a rule is broken.
//
//   node sky-hub/tools/money-check.js            all (about a minute)
//   node sky-hub/tools/money-check.js --months 9 a longer start
// Run it after changing sim/invest.js, sim/loans.js, sim/debt.js, sim/checkpoints.js or their numbers in constants.js.

const { play } = require('./bot');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const MONTHS = +opt('--months', 8);

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what + (detail === undefined ? '' : ': ' + JSON.stringify(detail))); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined || ok ? '' : ' ' + JSON.stringify(detail))); };

const res = play({
  country: 'gr', site: 'island', difficulty: 'hard', profile: 'sensible', seed: 1, months: MONTHS, until: 7, limit: 300, json: true,
  onEnd(ctx) {
    const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
    console.log('airport at', r('Calendar.label(game.month)'), 'rank', r('game.rank'), 'money', Math.round(r('game.money') / 1e6), 'M, loan', Math.round(r('game.loan || 0') / 1e6), 'M');
    r('run.noCheckpoints = false');

    // ── payback cards ──
    const lcc = j("(() => { const v = Invest.of('terminal', { kind: 'lcc', size: 0 }); return { flights: v.now.flights, profit: v.profit }; })()");
    check(lcc.flights === 0, 'payback: a low-cost terminal brings no flights while no low-cost airline could come', lcc);
    const rw = j("(() => { const v = Invest.of('runway', { len: 3300 }); return { profit: v.profit, pays: v.now.pays, flights: v.now.flights }; })()");
    check(!rw.pays || rw.flights === 0 || r('Market.bottlenecks().some((s) => s.res === "runway")'), 'payback: a longer runway pays back only when the runway is short', rw);
    // the same card a half year later in the game's calendar: a year's average does not jump with the season
    const p0 = r("Invest.of('terminal', { kind: 'intl', size: 0 }).profit");
    r('game.month += 6; run.investShort = null');
    const p6 = r("Invest.of('terminal', { kind: 'intl', size: 0 }).profit");
    r('game.month -= 6; run.investShort = null');
    check(Math.abs(p6 - p0) <= Math.max(2e6, 0.5 * Math.abs(p0)), 'payback: the card does not swing with the season (6 months apart)', { now: Math.round(p0 / 1e6), later: Math.round(p6 / 1e6) });
    // a growth's wages and upkeep = what the monthly bill grows by
    const t = j("(() => { const b = Terminal.list().find((x) => x.size < 2); return b ? { id: b.id } : null; })()");
    if (t) {
      const e = j(`(() => { const b = run.byId.get(${JSON.stringify(t.id)}); const x = Invest.expand(b); return x ? { more: x.more, price: x.price } : null; })()`);
      const delta = r(`(() => { const b = run.byId.get(${JSON.stringify(t.id)}); const a = Finance.monthly().total + Finance.energyOf().gross, sz = b.size, v = b.value; b.size = sz + 1; b.value = v + (TERMINALS[b.kind][sz + 1].price - TERMINALS[b.kind][sz].price) * priceMul(); const c = Finance.monthly().total + Finance.energyOf().gross; b.size = sz; b.value = v; return c - a; })()`);
      check(e && Math.abs(e.more - delta) <= Math.max(1, 0.02 * Math.abs(delta)), 'payback: Invest.expand(b).more equals the growth of the monthly bill', { more: e && e.more, delta });
    }

    // ── the second pass of round 4 (G1, G2, G5) ──
    // G2: the owner's grants and the public-service grant are not what the airport earned (the bank's limit, the Result row), but the outlook of the money counts the recurring one
    const gi = j('[Finance.ops({ in: { landing: 10, grant: 5, pso: 3, loan: 7 }, out: { wages: 2, build: 9 } }), Finance.ops({ in: { landing: 10, grant: 5, pso: 3 }, out: { wages: 2 } }, true)]');
    check(gi[0] === 8 && gi[1] === 11, 'finance: Finance.ops leaves out the owner\'s grants and the public-service grant (counted back only for the outlook of the money)', gi);
    // (round 7 · A8) the night report's lines add up: the loan repaid is not a cost, the loan taken not income; income − costs = the result (Finance.ops), and the rest moves the money
    const op = j('Finance.opsParts({ in: { landing: 10, grant: 5, loan: 70, refund: 2 }, out: { wages: 2, build: 9, repay: 40, programmes: 3 } })');
    check(op.income === 10 && op.costs === 2 && op.ops === 8 && op.built === 12 && op.gifts === 7 && op.loanIn === 70 && op.loanOut === 40, 'night report: income, costs, result, what was built, grants and the loan\'s moves are told apart', op);
    check(op.income - op.costs + op.gifts - op.built + op.loanIn - op.loanOut === (10 + 5 + 70 + 2) - (2 + 9 + 40 + 3), 'night report: result + grants − built + loan taken − loan repaid = the change of the money', op);
    check(j('Finance.ops({ in: { landing: 10, loan: 70 }, out: { wages: 2, repay: 40 } })') === 8, 'night report: the Finance screen\'s Result row is the same number (a loan repaid is not a cost)');
    // G1: "short" for a card is the nights' bottleneck lines of the year, not today's: three nights of twelve make it, one does not, and today's line alone (with a year behind) does not
    const sy = (hist, now) => r(`(() => { game.stats.shortHist = ${JSON.stringify(hist)}; run.investShort = { key: game.month + ':' + game.phase + ':' + game.clock + ':' + game.buildings.length, list: ${JSON.stringify(now ? [{ res: 'runway', term: null }] : [])} }; return Invest.shortYear((s) => s.res === 'runway'); })()`);
    const nights = (n) => Array.from({ length: 12 }, (_, i) => (i >= 12 - n ? [['runway', 0]] : []));
    check(sy(nights(3), false) === true && sy(nights(1), false) === false && sy(nights(0), true) === false && sy(nights(2), true) === true,
      'payback: "short" counts the nights of the year (INVEST_SHORT_MONTHS of 12), not the month of the day', { three: sy(nights(3), false), one: sy(nights(1), false), nowOnly: sy(nights(0), true), twoAndNow: sy(nights(2), true) });
    // the card of a terminal does not jump when only today's line differs (the same year behind, the month's line on and off)
    const cardOf = (hist, now) => { r(`game.stats.shortHist = ${JSON.stringify(hist)}`); r('run.investShort = null'); if (now) r(`run.investShort = { key: game.month + ':' + game.phase + ':' + game.clock + ':' + game.buildings.length, list: [{ res: 'runway', term: null }, { res: 'terminal', term: Terminal.list()[0] ? Terminal.list()[0].id : null }] }`); return r("Invest.of('terminal', { kind: 'intl', size: 0 }).profit"); };
    const pa = cardOf(nights(0), false), pb = cardOf(nights(0), true);
    check(Math.abs(pa - pb) < 1, 'payback: the card does not change with only today\'s bottleneck line (a year with no short night behind)', { without: Math.round(pa / 1e6), with: Math.round(pb / 1e6) });
    r('game.stats.shortHist = []; run.investShort = null');
    // G1: the profit of a building that earns through flights is at most INVEST_EARN_SHARE of the airport's earnings (× the traffic at double) plus its cost; and no "1 mo" at double traffic for a stand that is not short
    const capc = j(`(() => { const cap = Math.max(Loans.earnings(), INVEST_EARN_FLOOR * countryDef().price) * INVEST_EARN_SHARE, out = [];
      for (const [t, o] of [['terminal', { kind: 'lcc', size: 0 }], ['terminal', { kind: 'intl', size: 0 }], ['terminal', { kind: 'dom', size: 0 }]]) { const v = Invest.of(t, o); out.push({ t: o.kind, profit: v.now.profit, dbl: v.double.profit, cap, first: v.now.first, income: v.now.income }); }
      return out; })()`);
    check(capc.every((x) => x.profit <= x.cap + 1 && x.dbl <= 2 * x.cap + 1 && (x.first === null || x.first <= x.profit)), 'payback: a terminal\'s profit is capped by a share of the airport\'s earnings and its first year is below its steady profit', capc.map((x) => ({ t: x.t, profit: Math.round(x.profit / 1e6), cap: Math.round(x.cap / 1e6), first: Math.round(x.first / 1e6) })));
    const sc = j("(() => { const v = Invest.of('standC'); return { short: Invest.shortYear((s) => /^stand/.test(s.res)), pays: v.double.pays, months: v.double.months, nowFl: v.now.flights }; })()");
    check(sc.short || !sc.pays || sc.months >= r('INVEST_MIN_MONTHS'), 'payback: a stand that is not short does not pay back in a month at double traffic', sc);
    // G5: an offer at an airport short of what the airline uses is cut and the discount's extra flight is not counted
    r("game.stats.shortHist = Array.from({ length: 12 }, () => [['runway', 0]]); run.investShort = null");
    const mk2 = (airline, type) => `{ airline: '${airline}', type: '${type}', flights: 3, discount: 0.15, months: 24, charges: 'normal', term: null, fallback: false, made: game.month, until: game.month + 2 }`;
    const ids2 = j("Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && AIRLINES[id].kind !== 'cargo' && AIRLINES[id].kind !== 'business').slice(0, 1)");
    if (ids2.length) {
      const tight = j(`Invest.offer(${mk2(ids2[0], 'a320')})`);
      r('game.stats.shortHist = []; run.investShort = { key: "x", list: [] }');
      const room2 = j(`Invest.offer(${mk2(ids2[0], 'a320')})`);
      r('run.investShort = null');
      check(tight.full === true && room2.full === false && tight.accept.now < room2.accept.now && tight.discount.flights === tight.accept.flights, 'offer: at an airport short of the runway the figures are cut and the discount adds no flight', { tight: tight.accept.now, room: room2.accept.now });
    }

    // ── the bank ──
    check(r('Loans.valueShare()') === (r('game.rank') <= r('LOAN_LOW_RANK') ? r('LOAN_VALUE_SHARE_LOW') : r('LOAN_VALUE_SHARE')), 'bank: the share of the value lent on is the low one up to rank LOAN_LOW_RANK');
    const lim = r('Loans.limit()'), earn = r('Loans.earnings()'), floor = r('LOAN_MIN * (1 + LOAN_MIN_RANK_STEP * Math.max(0, game.rank - 1)) * diff().loanMul * countryDef().price');
    const cap = r('diff().loanYears * MONTHS_PER_YEAR') * earn;
    check(lim <= Math.max(floor, cap) + 1e6, 'bank: the limit stays within loanYears years of a year\'s earnings (or the floor)', { limit: Math.round(lim / 1e6), cap: Math.round(cap / 1e6), floor: Math.round(floor / 1e6) });
    const inf = j('Loans.info()');
    check(inf.yearsMax !== undefined && inf.leverage && typeof inf.leverage.rate === 'number', 'bank: Loans.info() tells the years of profit and the rate with its leverage');

    // ── the months in the red and the letter ──
    const cost = r('Debt.costs()');
    const reset = () => r('game.money = 1e9; Debt.night(); Debt.state().months = 0; Debt.state().graced = false');
    reset();
    r(`game.money = -${Math.round(0.2 * cost)}`);
    let L = j('Debt.night()');
    check(L && L.kind === 'small' && j('Debt.state().months') === 0, 'debt: a small overdraft is not counted', L && L.kind);
    reset();
    const holeSize = Math.round(Math.min(3 * cost, 0.4 * r('Loans.limit()')));     // (a hole the bank's room covers: the first night is the grace one)
    r('game.loan = 0; game.money = -' + holeSize + ';');
    r('globalThis.NEXTOPS = Debt.outlook; Debt.outlook = function () { return [{ ops: -1e6, seasonal: false }, { ops: -1e6 }, { ops: -1e6 }]; }');
    const room = r('Loans.room()'), hole = -r('game.money');
    L = j('Debt.night()');
    // (round 4 · second pass, G3: the grace month only when the bank can cover DEBT_GRACE_ROOM of the hole)
    if (room > 0) check(room >= r('DEBT_GRACE_ROOM') * hole ? (L && L.kind === 'grace' && L.grace) : (L && L.kind === 'count'), 'debt: the first night in the red is the forgiven one only when the room covers half of the hole', L && { kind: L.kind, room: Math.round(room / 1e6), hole: Math.round(hole / 1e6) });
    // a hole far bigger than the room: no grace, the month counts at once
    reset();
    r('game.loan = Math.max(0, Loans.limit() - 1.5 * MIO); game.money = -30 * ' + Math.round(cost) + ';');
    const Lg = j('Debt.night()');
    check(Lg && Lg.kind === 'count' && !Lg.grace && Lg.room > 0, 'debt: a little room left for a big hole is no grace', Lg && { kind: Lg.kind, room: Math.round(Lg.room / 1e6), short: Math.round(Lg.short / 1e6) });
    reset();
    r('game.loan = 0; game.money = -' + holeSize + ';');
    L = j('Debt.night()');
    L = j('Debt.night()');
    check(L && (L.kind === 'count') && L.months === 1, 'debt: the next red night is counted', L && { kind: L.kind, months: L.months });
    // room 0: the letter says the bank will not lend
    r('Loans.take(Loans.room()); game.money = -3 * ' + Math.round(cost));
    const L0 = j('Debt.night()');
    check(L0 && L0.room === 0, 'debt: with the loan at its limit the letter has room 0', L0 && L0.room);
    r('game.money = 1e9');
    check(j('Debt.night()') === null && j('Debt.state().months') === 0, 'debt: a plus night resets the count');
    r('Debt.outlook = NEXTOPS; game.over = null');
    // the sell list: the cheapest sufficient item first; with none sufficient the most worth first
    const worth = (x) => x.refund + r('DEBT_SELL_MONTHS') * x.saving;
    r('game.money = 0');
    let sl = j('Debt.sellList()');
    // (round 4 · second pass, G4: a sale of a terminal the airlines fly from gives the flights it loses and is never put before a sale that loses none)
    check(sl.every((x, i) => !(x.loses > 0) || sl.slice(i + 1).every((y) => y.loses > 0)) && sl.every((x) => typeof x.loses === 'number'), 'debt: the sell list gives the flights a sale loses and puts those that lose some last', sl.map((x) => x.name + ':' + x.loses));
    sl = sl.filter((x) => !(x.loses > 0));
    if (sl.length >= 2) {
      const ws = sl.map(worth), need = Math.max(0, -r('game.money')) + Math.max(0, -(j('Debt.outlook(1)[0]') || { ops: 0 }).ops);
      const enough = ws.filter((w) => w >= need);
      check(!enough.length || ws[0] >= need && (enough.length < 2 || ws[0] <= ws[1] || ws[1] < need), 'debt: the sell list starts with the cheapest item that is enough', ws.map((w) => Math.round(w / 1e6)));
    }
    r('game.money = -1e13');
    sl = j('Debt.sellList()').filter((x) => !(x.loses > 0));
    if (sl.length >= 2) { const ws = sl.map(worth); check(ws.every((w, i) => i === 0 || ws[i - 1] >= w), 'debt: with nothing enough the sell list goes from the most worth', ws.map((w) => Math.round(w / 1e6))); }
    // (final playtest · 3) stands and car parks are never in the list; the same thing several times is one row with the sums
    const slAll = j('Debt.sellList().map((x) => x.type || x.kind)');
    check(!slAll.some((t) => /^(stand|parking)/.test(t)), 'debt: the sell list has no stands and no car parks', slAll);
    const gr = j("Debt.sellGroups([{ kind: 'building', name: 'Stand C', refund: 2, saving: 1, loses: 0 }, { kind: 'building', name: 'Taxiway', refund: 5, saving: 0, loses: 0 }, { kind: 'building', name: 'Stand C', refund: 3, saving: 1, loses: 0 }, { kind: 'building', name: 'Stand C', refund: 2, saving: 1, loses: 1 }])");
    check(gr.length === 2 && gr[0].name === 'Stand C' && gr[0].n === 3 && gr[0].refund === 7 && gr[0].saving === 3 && gr[0].loses === 1 && gr[1].n === 1, 'debt: Debt.sellGroups makes one row "Stand C ×3" with the refunds summed', gr);
    // (final playtest · 1) the bank at its limit and nothing to sell: the letter does not send the player to sell a building
    r('globalThis.SELL0 = Debt.sellList; Debt.sellList = () => []; Debt.state().months = 0; game.money = -3 * ' + Math.round(cost));
    const Ln = j('Debt.night()');
    r('game.over = null; Debt.state().months = 0');
    const tn = r('Debt.noLoanText(' + !!(Ln && Ln.sell && Ln.sell.length) + ')');
    check(Ln && Ln.room === 0 && !Ln.sell.length && !/selling/.test(tn) && /nothing is left to sell/.test(tn), 'debt: with nothing to sell the letter says only a month with a plus helps', tn);
    r('game.money = Math.round(0.5 * Debt.costs())');
    const wn = j('Debt.warning()');
    check(!wn || wn.canSell === false, 'debt: the money-runs-out warning knows there is nothing to sell', wn);
    r('Debt.sellList = SELL0');
    check(/only selling a building helps/.test(r('Debt.noLoanText(true)')), 'debt: with something to sell the letter still says selling helps');
    r('game.money = 1e9; Debt.state().months = 0; Debt.state().graced = false');

    // ── the checkpoints ──
    const cps = j("[{ kind: 'dawn', month: 5, money: 1e6, debt: 0, cost: 5e6 }, { kind: 'dawn', month: 4, money: 9e6, debt: 0, cost: 5e6, healthy: true }, { kind: 'dawn', month: 3, money: 50e6, debt: 1, cost: 5e6, healthy: false }]");
    r('globalThis.CP = ' + JSON.stringify(cps));
    check(r('Checkpoints.isHealthy(CP[0])') === false && r('Checkpoints.isHealthy(CP[1])') === true, 'checkpoints: a dawn is healthy only when the money covers a month of costs');
    check(r('Checkpoints.best(CP).month') === 4, 'checkpoints: the bankruptcy screen picks the newest healthy dawn', r('Checkpoints.best(CP).month'));

    // ── the offer's worth ──
    const mk = (airline, type) => `{ airline: '${airline}', type: '${type}', flights: 3, discount: 0.15, months: 24, charges: 'normal', term: null, fallback: false, made: game.month, until: game.month + 2 }`;
    const ids = j("Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && AIRLINES[id].kind !== 'cargo' && AIRLINES[id].kind !== 'business').slice(0, 1)");
    if (ids.length) {
      const jet = j(`Invest.offer(${mk(ids[0], 'a320')})`), prop = j(`Invest.offer(${mk(ids[0], 'dh8d')})`);
      check(prop.accept.now < jet.accept.now, 'offer: a turboprop\'s offer is worth less than a jet\'s', { jet: jet.accept.now, prop: prop.accept.now });
      check(jet.discount.flights === jet.accept.flights + (jet.full ? 0 : 1), 'offer: the discount\'s extra flight counts only when there is room', { full: jet.full });
    }

    // ── the charges' mood ──
    check(r('CHARGE_MOOD.high') <= -8 && r('CHARGE_MOOD.low') > 0, 'charges: High lowers the airlines\' mood much more than Low raises it', r('JSON.stringify(CHARGE_MOOD)'));
  }
});
if (res.end === 'bankrupt') fails.push('the start went bankrupt');

if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
console.log('\nall rules hold');
