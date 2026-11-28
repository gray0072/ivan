'use strict';

// Dev Life — sim/yearlog.js: this year's log (S.log: hours by activity, money in and out, sick days, the cards
// answered, a sample of each month) and the past years compacted under their own key (devLife.life.v1.log), written
// once a year on the birthday. Used by sim/clock.js (hour, month, closeYear), the birthday report and the Memoir
// (past), sim/save.js (export). Owner: session 1 · track A (core sim); the year's closing (what a year keeps for the
// Memoir and the Gallery): session 5 · track A (goals and the Gallery). Contract: spec/contracts.md › Saves.
//
//   YearLog.hour(act, frac)       the clock, per activity of the hour
//   YearLog.month()               the clock on the 1st, after Money.closeMonth: a sample of the month that ended
//                                 { ym, m: { meter: 0..100 }, cash, worth, kg, in, out } into S.log.months
//   YearLog.closeYear() → year    the clock on the birthday: the compact year { from, to, turned, hours, money, sick,
//                                 cards, months } appended to devLife.life.v1.log (a year with the same `from` is
//                                 replaced, so a reload never doubles it), S.log starts again
//   YearLog.past() → [years]      read from Store (an unreadable log is an empty list)
//   YearLog.clear()               forgets the past years (a new life)

const YearLog = {
  hour(act, frac) {
    const h = S.log.hours;
    h[act] = (h[act] || 0) + frac;
  },

  month() {
    const hist = S.money.history;
    const last = hist[hist.length - 1];
    if (!last) return;
    const m = {};
    for (const id of METER_IDS) if (S.meters[id] !== null && S.meters[id] !== undefined) m[id] = Math.round(S.meters[id]);
    let tin = 0, tout = 0;
    for (const k of Object.keys(last.in)) tin += last.in[k];
    for (const k of Object.keys(last.out)) tout += last.out[k];
    S.log.months.push({ ym: last.ym, m, cash: last.cash, worth: last.worth, kg: Math.round(S.hero.weightKg * 10) / 10, in: tin, out: tout });
  },

  // the box under KEYS.log: { v: 1, sum, years }; sum = the hash of JSON.stringify(years)
  read() {
    const box = Store.json(KEYS.log, null);
    if (!box || !Array.isArray(box.years)) return null;
    if (box.sum !== Rng.hash(JSON.stringify(box.years)).toString(16).padStart(8, '0')) return null;
    return box;
  },

  past() { const box = this.read(); return box ? box.years : []; },

  closeYear() {
    const L = S.log;
    const hours = {};
    for (const k of Object.keys(L.hours)) hours[k] = Math.round(L.hours[k] * 2) / 2;
    const year = { from: L.from, to: S.hour, turned: Cal.age(S.hero.born, S.hour), hours, money: { in: L.money.in, out: L.money.out },
      sick: L.sick, cards: L.cards.length, months: L.months };
    const years = this.past().filter((y) => y.from !== year.from);
    years.push(year);
    years.sort((a, b) => a.from - b.from);
    while (years.length > YEARLOG_MAX_YEARS) years.shift();
    Store.setJson(KEYS.log, { v: 1, sum: Rng.hash(JSON.stringify(years)).toString(16).padStart(8, '0'), years });
    S.log = { from: S.hour, hours: {}, money: { in: 0, out: 0 }, sick: 0, cards: [], months: [] };
    return year;
  },

  clear() { Store.remove(KEYS.log); }
};
