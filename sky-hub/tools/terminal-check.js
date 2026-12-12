#!/usr/bin/env node
'use strict';

// Sky Hub — what the terminal card says about money (round 5 · group 2): the charges (Low / Normal / High) and the shop brands, held against the
// games. A bot grows an airport (default: Sweden, the capital, Medium, seed 1, to month 30), then each claim of the card (sim/terminal.js chargeInfo,
// shopsMoney, brandMoney; ui/terminalcard.js) is checked against what the sim does with the same played day:
//   · the month's fees the card gives at the current level against the played day's landing + passenger + security + cargo income × 30;
//   · the demand and the fees after raising / lowering the charges (the card's step) against the same day played with the other level: the demand
//     is the same formula (exact), the fees move by the level ratio (within FEE_TOL, the loads follow the demand);
//   · the airlines' mood: the card's change of the mood they settle at is the change of the night's target (Airlines.chargeMood: exact), and after
//     the night the moods of the branches differ in the same direction;
//   · the shops: the takings a month the card gives for a terminal's brands (freeAvg measured in that same day) against the day's shop income × 30, and what
//     a brand adds against the same day played with and without it (the day is the same, only the spending differs), and the rent exactly;
//   · the facts the card states: a brand costs the airport nothing (no line in the books mentions a tenant but rent and the takings), the charges change
//     only the four fee lines (landing, pax, security, cargo) and no other income line.
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/terminal-check.js                   se.capital Medium, month 30 (about a minute)
//   node sky-hub/tools/terminal-check.js --country es --site coast --at 24
// Run it after changing the charges (CHARGE_*), the fees, the shops' numbers (SHOP_*, data/brands.js), sim/terminal.js, ui/terminalcard.js.

const { play } = require('./bot');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const AT = +opt('--at', 30), FEE_TOL = 0.12, SHOP_TOL = 0.2;

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };
const pct = (a, b) => (b ? Math.round((a / b - 1) * 1000) / 10 : null);

play({
  country: opt('--country', 'se'), site: opt('--site', 'capital'), difficulty: 'medium', profile: 'sensible', seed: 1, months: AT, until: 7, limit: 600, json: true,
  onEnd(ctx) {
    const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
    r('I18N.set("en", false)');
    const snap = r('Store.packGame(game)');
    const reload = () => r('localStorage.setItem(STORE_KEYS.game, ' + JSON.stringify(snap) + '); setGame(Store.loadGame()); Policy.dawn = function () {}; Policy.offer = function () { return "accept"; }; run.moneyMemo = null');
    console.log('airport at', r('Calendar.label(game.month)'), 'rank', r('game.rank'), '· terminals', r('Terminal.list().map((b) => b.kind + b.size).join(" ")'));

    // the played day, to its end but not through the night: the books of the day and what the card said at dawn
    const day = (before) => {
      reload();
      if (before) r(before);
      const dawn = j('(() => ({ ci: { dom: Terminal.chargeInfo("dom"), intl: Terminal.chargeInfo("intl"), lcc: Terminal.chargeInfo("lcc") }, demand: Market.demand().total, att: Market.attract(),' +
        ' shops: Terminal.list().map((b) => ({ id: b.id, kind: b.kind, m: Terminal.shopsMoney(b), places: b.shops.slice() })) }))()');
      r('Day.runTo(DAY_END)');
      const d = j('(() => { const st = game.day.st; return { inc: game.day.inc.in, fines: game.day.inc.out.fines || 0, free: st.shopFree, pax: st.shopPax }; })()');
      return { dawn, d };
    };

    // ── the charges ──
    const feeOf = (inc) => (inc.landing || 0) + (inc.pax || 0) + (inc.security || 0) + (inc.cargo || 0);
    const normalAll = r('Object.keys(game.charges).every((k) => game.charges[k] === "normal")');
    if (!normalAll) r('for (const k of Object.keys(game.charges)) game.charges[k] = "normal"');
    const A = day();
    const kinds = ['dom', 'intl', 'lcc'].filter((k) => A.dawn.ci[k].flights > 0);
    const predicted = kinds.reduce((s, k) => s + A.dawn.ci[k].fees[A.dawn.ci[k].level], 0), actual = feeOf(A.d.inc) * 30;
    check(Math.abs(predicted / actual - 1) <= FEE_TOL, 'the fees a month the card gives at the current level are the played day\'s × 30 (±' + FEE_TOL * 100 + ' %)', { predicted: Math.round(predicted), actual: Math.round(actual), off: pct(predicted, actual) + ' %' });
    check(kinds.length > 0, 'the airport has flights through at least one kind of terminal', kinds);
    // every income line the charges leave alone is the same in the day played at another level: the lines of the other things
    const K = kinds[0];
    const up = A.dawn.ci[K].steps.find((s) => s.level === 'high'), down = A.dawn.ci[K].steps.find((s) => s.level === 'low');
    check(!!up && !!down, 'at Normal the card offers both a step down and a step up', A.dawn.ci[K].steps.map((s) => s.level));
    for (const [step, name] of [[up, 'High'], [down, 'Low']]) {
      if (!step) continue;
      const B = day('Actions.setCharges("' + K + '", "' + step.level + '")');
      // the demand the card promises: the same formula (exact)
      const dem = B.dawn.demand - A.dawn.demand;
      check(Math.abs(dem - step.demandPax) <= Math.max(2, Math.abs(step.demandPax) * 0.02) && Math.abs(B.dawn.att / A.dawn.att - 1 - step.demandPct / 100) <= 0.006, name + ': the demand the card promises is the demand of the sim', { card: step.demandPax + ' (' + step.demandPct + ' %)', sim: Math.round(dem) });
      // the fees: the same day at the other level — by the level ratio, the loads following the demand
      const fa = feeOf(A.d.inc) * 30, fb = feeOf(B.d.inc) * 30;
      const ratioCard = 1 + step.fees / Math.max(1, predicted), ratioSim = fb / fa;
      check(Math.abs(ratioSim / ratioCard - 1) <= FEE_TOL && (ratioSim > 1) === (ratioCard > 1), name + ': the fees move as the card says (' + step.feesPct + ' % on the kind\'s fees)', { cardRatio: Math.round(ratioCard * 1000) / 1000, simRatio: Math.round(ratioSim * 1000) / 1000 });
      // the lines the charges do not touch
      const same = ['shops', 'parking', 'stands', 'fuel'].every((k) => !(A.d.inc[k] > 0) || Math.abs((B.d.inc[k] || 0) / A.d.inc[k] - 1) <= 0.12);
      check(same, name + ': shops, parking, stand fees and fuel do not follow the charges', { shops: [A.d.inc.shops, B.d.inc.shops].map(Math.round), parking: [A.d.inc.parking, B.d.inc.parking].map(Math.round) });
    }
    // the mood: the target the night aims at changes by the card's number (exact); the moods after one night go the same way
    {
      const mood = (lv) => j('(() => { const ids = Airlines.flying().filter((id) => { const t = Terminal.forAirline(id); return t && t.b.kind === "' + K + '"; }); const w = ids.reduce((s, id) => s + game.airlines[id].flights, 0) || 1;' +
        ' return { cur: ids.reduce((s, id) => s + Airlines.chargeMood(id, game.charges["' + K + '"]) * game.airlines[id].flights, 0) / w, to: ids.reduce((s, id) => s + Airlines.chargeMood(id, "' + lv + '") * game.airlines[id].flights, 0) / w }; })()');
      reload();
      const mh = mood('high'), ml = mood('low');
      check(up && Math.abs((mh.to - mh.cur) - up.mood) <= 1, 'High: the card\'s change of the airlines\' mood is the night\'s (Airlines.chargeMood)', { card: up && up.mood, sim: Math.round(mh.to - mh.cur) });
      check(down && Math.abs((ml.to - ml.cur) - down.mood) <= 1, 'Low: the card\'s change of the airlines\' mood is the night\'s', { card: down && down.mood, sim: Math.round(ml.to - ml.cur) });
      const after = (lv) => { reload(); r('Actions.setCharges("' + K + '", "' + lv + '")'); r('Month.night()'); return r('Meters.updateAirlines && Math.round(Object.keys(game.airlines).reduce((s, id) => s + game.airlines[id].mood, 0) / Math.max(1, Object.keys(game.airlines).length) * 10) / 10'); };
      const mN = after('normal'), mHigh = after('high'), mLow = after('low');
      check(mHigh < mN && mLow >= mN - 0.01, 'after a night the airlines are less happy at High than at Normal, and no less happy at Low', { low: mLow, normal: mN, high: mHigh });
    }

    // ── the shops ──
    const T = A.dawn.shops.filter((x) => x.m.filled > 0).sort((a, b) => b.m.pax - a.m.pax)[0];
    check(!!T, 'a terminal with brands in it', A.dawn.shops.map((x) => [x.kind, x.m.filled]));
    if (T) {
      // the takings of the terminals' shops against the played day (the free time the day itself measured)
      reload();
      r('Day.runTo(DAY_END)');
      const m = j('(() => { const st = game.day.st; game.stats.shopFree = st.shopFree / st.shopPax; run.moneyMemo = null; return { sum: Terminal.list().reduce((s, b) => s + Terminal.spendMonth(b), 0), actual: game.day.inc.in.shops * 30, free: game.stats.shopFree }; })()');
      check(Math.abs(m.sum / m.actual - 1) <= SHOP_TOL, 'the takings from the shops a month (the free time measured) are the played day\'s × 30 (±' + SHOP_TOL * 100 + ' %)', { predicted: Math.round(m.sum), actual: Math.round(m.actual), free: Math.round(m.free * 100) / 100 });
      check(m.free > 0.2 && m.free < 0.95, 'the passengers\' free time is a share of the shopping time the sim measures', m.free);
      // a brand against the same day without it: the rent exactly, the spending within the tolerance
      // (a place of the busiest terminal is emptied first, in every branch, so the brands go into the same free place)
      const slot = { id: T.id, i: T.places.lastIndexOf(T.places.filter((x) => x).pop()) };
      const empty = 'Actions.setShop(' + slot.id + ', ' + slot.i + ', null)';
      {
        reload(); r(empty);
        const pick = j('(() => { const b = run.byId.get(' + slot.id + '); const list = Terminal.brandsFor(b, ' + slot.i + '); return { list, b: b.id }; })()');
        const ids = [pick.list[0], pick.list[Math.floor(pick.list.length / 2)], pick.list[pick.list.length - 1]].filter((x, i, a) => x && a.indexOf(x) === i);
        const base = day(empty);
        const baseShops = base.d.inc.shops * 30;
        for (const id of ids) {
          reload(); r(empty);
          const card = j('(() => { const b = run.byId.get(' + slot.id + '); return Terminal.brandMoney(b, ' + slot.i + ', "' + id + '"); })()');
          const rent0 = r('Terminal.rent()');
          r('Actions.setShop(' + slot.id + ', ' + slot.i + ', "' + id + '")');
          const rentDelta = r('Terminal.rent()') - rent0;
          r('Day.runTo(DAY_END)');
          const withB = r('game.day.inc.in.shops') * 30;
          const real = withB - baseShops;
          check(Math.abs(rentDelta - card.rent) <= 1, id + ': the rent the card gives is the rent the books will show', { card: card.rent, books: Math.round(rentDelta) });
          check(Math.abs(real - card.spend) <= Math.max(SHOP_TOL * Math.abs(real), 0.02 * baseShops, 20000), id + ': what its customers add a month is the played day\'s difference (±' + SHOP_TOL * 100 + ' %)', { card: card.spend, sim: Math.round(real) });
          check(card.total === card.rent + card.spend && card.total >= card.rent, id + ': the card\'s total to you is the rent plus the spending, never a loss', card);
        }
      }
      // closing a place or changing a brand: the airport pays nothing for either (no outgoing line appears)
      reload();
      const out0 = JSON.stringify(Object.keys(j('game.finance.cur.out')).sort());
      r('Actions.setShop(' + T.id + ', 0, null); Actions.setShop(' + T.id + ', 0, ' + JSON.stringify(T.places.find((x) => x) || null) + ')');
      check(JSON.stringify(Object.keys(j('game.finance.cur.out')).sort()) === out0, 'setting a brand or closing a place costs the airport nothing', out0);
    }
  }
});

if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
console.log('\nall claims of the terminal card hold');
