'use strict';

// Sky Hub — the loan (SPEC.md › Стартовый бюджет, › Расходы): one credit line, game.loan money borrowed. Its limit is
// LOAN_VALUE_SHARE of what is built (the buildings' value), but at least LOAN_MIN — both × the difficulty's loanMul
// and the country's price level — so even Hard can borrow what the minimal airport lacks at the start. Take and Repay
// move it by LOAN_STEP (or what is left); the interest (LOAN_RATE a year) is paid every night. Used by Actions
// (takeLoan, repayLoan), sim/month.js (the night) and the Finance screen. Events: loan { loan, delta }.

const Loans = {
  // what is built: the value of every building (paving is not counted)
  built() { return game.buildings.reduce((s, b) => s + (b.value || 0), 0); },
  limit() {
    const k = diff().loanMul * countryDef().price;
    return Math.round(Math.max(LOAN_MIN * k, LOAN_VALUE_SHARE * this.built() * diff().loanMul) / MIO) * MIO;
  },
  room() { return Math.max(0, this.limit() - (game.loan || 0)); },
  // interest a month now
  interest() { return Math.round((game.loan || 0) * LOAN_RATE / MONTHS_PER_YEAR); },
  // the state for the Finance screen: { loan, limit, room, interest, rate }
  info() { return { loan: game.loan || 0, limit: this.limit(), room: this.room(), interest: this.interest(), rate: LOAN_RATE }; },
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
