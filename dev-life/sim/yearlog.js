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
//   YearLog.closeYear() → year    the clock on the birthday: the compact year appended to devLife.life.v1.log (a year
//                                 with the same `from` is replaced, so a reload never doubles it), S.log starts again
//   YearLog.past() → [years]      read from Store (an unreadable log is an empty list) · YearLog.last() → the last year
//   YearLog.fact(k, p)            a fact of this year (sim/goals.js: a new job, a move, a dream come true …) into
//                                 S.log.facts as { h, k, p }: the highlights, the photo and the Memoir are made of them
//   YearLog.clear()               forgets the past years (a new life)
//
// A compact year (the closing: session 5 · track A): { from, to, turned (the age reached), hours: { act: h } (0.5
// steps), money: { in, out, kids (what the kids' lines took: KID_LINES, session 8) }, sick, cards (answered), months: [{ ym, m, cash, worth, kg, in, out }], and from
// Goals.yearClose(): facts: [[hour, kind, params?]] (≤ YEAR_FACTS_MAX; Goals.factText turns one into an English key
// and params), hl: [3 facts] (the birthday report's highlights), n: { worth, worth10 (2010 money), cash, title,
// company, kind, salary, uni, home, kg, fit, sick, love, kids: [bonds], friends, best (skill id), burnouts, pc (the
// main machine) }, skills: { id: lvl > 0 }, wheel: [8 in WHEEL order], bal (the Life Balance), photo (the year's
// album entry: render/photo.js draws it), dreams: [[id, p, 1 done | -1 missed | 0]], goals: { n, ids, res } }.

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

  last() { const y = this.past(); return y.length ? y[y.length - 1] : null; },

  // ── the year's closing · owner: session 5 · track A (goals and the Gallery) ──

  fact(k, p) {
    if (!Array.isArray(S.log.facts)) S.log.facts = [];   // CONTRACT: new field S.log.facts (this year's facts)
    S.log.facts.push({ h: S.hour, k, p: p || {} });
  },

  closeYear() {
    // the goals' summary first: it reads this year's log (the facts, the hours, the cards) and adds the year's photo
    const sum = typeof Goals !== 'undefined' && typeof Goals.yearClose === 'function' ? Goals.yearClose() : {};
    const L = S.log;
    const hours = {};
    for (const k of Object.keys(L.hours)) hours[k] = Math.round(L.hours[k] * 2) / 2;
    const year = Object.assign({ from: L.from, to: S.hour, turned: Cal.age(S.hero.born, S.hour), hours, money: { in: L.money.in, out: L.money.out, kids: L.money.kids || 0 },
      sick: L.sick, cards: L.cards.length, months: L.months }, sum);
    const years = this.past().filter((y) => y.from !== year.from);
    years.push(year);
    years.sort((a, b) => a.from - b.from);
    while (years.length > YEARLOG_MAX_YEARS) years.shift();
    Store.setJson(KEYS.log, { v: 1, sum: Rng.hash(JSON.stringify(years)).toString(16).padStart(8, '0'), years });
    S.log = { from: S.hour, hours: {}, money: { in: 0, out: 0 }, sick: 0, cards: [], months: [], facts: [] };
    return year;
  },

  clear() { Store.remove(KEYS.log); }
};
