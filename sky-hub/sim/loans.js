'use strict';

// Sky Hub — the loan (SPEC.md › Starting budget, › Expenses): one credit line, game.loan money borrowed. Its limit is
// LOAN_VALUE_SHARE of what is built (the buildings' value) plus LOAN_PROFIT_MONTHS of what the airport earns a month
// (session 4: the bank lends on the earnings too, so a growing airport can borrow for its next terminal), but at least
// LOAN_MIN — × the difficulty's loanMul and the country's price level — so even Hard can borrow what the minimal
// airport lacks at the start. Take and Repay
// move it by LOAN_STEP (or what is left); the interest (LOAN_RATE a year, more when the loan is many years of earnings: rate()) is paid every night. Used by Actions
// (takeLoan, repayLoan), sim/month.js (the night) and the Finance screen. Events: loan { loan, delta }.

const Loans = {
  // what is built: the value of every building (paving is not counted)
  built() { return game.buildings.reduce((s, b) => s + (b.value || 0), 0); },
  // what running the airport earns a month: the average of the last LOAN_PROFIT_SPAN closed months, without the loan,
  // its repayment, building, land, systems bought and refunds (≥ 0)
  earnings() {
    const h = ((game.finance && game.finance.history) || []).slice(-LOAN_PROFIT_SPAN);
    if (!h.length) return 0;
    return Math.max(0, h.reduce((s, e) => s + Finance.ops(e), 0) / h.length);
  },
  // what the airport takes in a month (the same months, without the loan and its refunds): the base of the leverage (rate): a year of it is what the loan is measured in
  income() {
    const h = ((game.finance && game.finance.history) || []).slice(-LOAN_PROFIT_SPAN);
    if (!h.length) return 0;
    const skipIn = { loan: 1, refund: 1, cheat: 1 };
    let s = 0;
    for (const e of h) for (const k in e.in) if (!skipIn[k]) s += e.in[k] || 0;
    return s / h.length;
  },
  // the share of what is built the bank lends on (round 4 · B29: less at the small ranks, where what is built is mostly what was borrowed)
  valueShare() { return game.rank <= LOAN_LOW_RANK ? LOAN_VALUE_SHARE_LOW : LOAN_VALUE_SHARE; },
  limit() {
    const k = diff().loanMul * countryDef().price, earn = this.earnings();
    // round 4 · B29: the value of what was built is not the whole story: the limit never passes loanYears years of the year's earnings, so a loan taken to the limit
    // again and again cannot outgrow the airport that has to pay it back
    const lend = Math.min((this.valueShare() * this.built() + LOAN_PROFIT_MONTHS * earn) * diff().loanMul, diff().loanYears * MONTHS_PER_YEAR * earn);
    // (round 3 · BAL: the floor grows with the rank — a poor start (Hard, Iceland, the islands) could not afford the cheapest terminal that opens the next kind of airline)
    const floor = LOAN_MIN * (1 + LOAN_MIN_RANK_STEP * Math.max(0, game.rank - 1));
    return Math.round(Math.max(floor * k, lend) / MIO) * MIO;
  },
  // the loan in years of what the airport earns a year (Infinity with no earnings): what "Take the most" would make it (extra: borrowed on top)
  years(extra) {
    const e = this.earnings() * MONTHS_PER_YEAR, l = (game.loan || 0) + (extra || 0);
    return l <= 0 ? 0 : e > 0 ? l / e : Infinity;
  },
  // round 4 · B28: the loan against the airport's income, in years, and what the rate is (and would be at rank LOAN_LEVERAGE_RANK for the loan now)
  leverage() {
    const inc = Math.max(MIO, MONTHS_PER_YEAR * this.income()), years = (game.loan || 0) / inc;
    const at = (y) => LOAN_RATE * Math.min(LOAN_RATE_MAX_X, 1 + LOAN_LEVERAGE_K * Math.max(0, y - LOAN_LEVERAGE_FREE));
    return { years, free: LOAN_LEVERAGE_FREE, rank: LOAN_LEVERAGE_RANK, active: game.rank >= LOAN_LEVERAGE_RANK, rate: this.rate(), rateAtRank: game.loan > 0 ? at(years) : LOAN_RATE };
  },
  // round 4 · B30: how far the limit fell from its best in the last year (the earnings of a quiet winter): the loan above the limit is not called in, only no more is lent
  fell() {
    const best = ((game.finance && game.finance.history) || []).slice(-MONTHS_PER_YEAR).reduce((m, e) => Math.max(m, e.limit || 0), 0);
    return Math.max(0, best - this.limit());
  },
  room() { return Math.max(0, this.limit() - (game.loan || 0)); },
  // the interest a year now (round 3 · BAL): LOAN_RATE up to rank LOAN_LEVERAGE_RANK; from it the rate rises with how many years of the
  // airport's income the loan is (above LOAN_LEVERAGE_FREE years: + LOAN_LEVERAGE_K of the rate for every further year, at most × LOAN_RATE_MAX_X) —
  // an airport that borrows far beyond what it earns pays for it, and one that borrows for growth (a few months of earnings) does not notice
  rate() {
    if (game.rank < LOAN_LEVERAGE_RANK || !(game.loan > 0)) return LOAN_RATE;
    const years = game.loan / Math.max(MIO, MONTHS_PER_YEAR * this.income());
    return LOAN_RATE * Math.min(LOAN_RATE_MAX_X, 1 + LOAN_LEVERAGE_K * Math.max(0, years - LOAN_LEVERAGE_FREE)) * this.zoneK();
  },
  // (round 4 · second pass, G6) × the rate for a loan that sits near the bank's limit: above LOAN_ZONE_FROM of the limit the rate rises to × (1 + LOAN_ZONE_K) at the limit —
  // a loan taken to the limit again and again (nothing repaid) pays much more, a loan for growth that leaves room does not notice
  zoneK() {
    const lim = this.limit();
    if (!(lim > 0)) return 1 + LOAN_ZONE_K;
    return 1 + LOAN_ZONE_K * clamp(((game.loan || 0) / lim - LOAN_ZONE_FROM) / (1 - LOAN_ZONE_FROM), 0, 1);
  },
  // interest a month now
  interest() { return Math.round((game.loan || 0) * this.rate() / MONTHS_PER_YEAR); },
  // the state for the Finance screen: { loan, limit, room, interest, rate }
  info() {
    return { loan: game.loan || 0, limit: this.limit(), room: this.room(), interest: this.interest(), rate: this.rate(), years: this.years(), yearsMax: this.years(this.room()),
      fell: this.fell(), over: Math.max(0, (game.loan || 0) - this.limit()), leverage: this.leverage() };
  },
  take(amount) {
    const a = Math.min(amount === undefined ? LOAN_STEP : Math.max(0, Math.round(amount)), this.room());
    if (a <= 0) return { ok: false, reason: tr('The loan is at its limit'), cost: 0 };
    game.loan = (game.loan || 0) + a;
    Finance.earn('loan', a);
    GameEvents.emit('loan', { loan: game.loan, delta: a });
    return { ok: true, reason: null, cost: 0, amount: a };
  },
  repay(amount) {
    const a = Math.min(amount === undefined ? LOAN_STEP : Math.max(0, Math.round(amount)), game.loan || 0, Math.max(0, game.money));
    if (a <= 0) return { ok: false, reason: game.loan ? tr('Not enough money') : tr('No loan to repay'), cost: 0 };
    game.loan -= a;
    Finance.spend('repay', a);
    GameEvents.emit('loan', { loan: game.loan, delta: -a });
    return { ok: true, reason: null, cost: a, amount: a };
  },
  // the night: the month's interest → paid
  night() {
    const i = this.interest();
    if (i > 0) Finance.spend('interest', i);
    return i;
  }
};
