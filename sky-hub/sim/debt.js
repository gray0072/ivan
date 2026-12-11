'use strict';

// Sky Hub — debt and bankruptcy (SPEC.md › Кредиты и банкротство): every night that closes a month with the money
// below zero counts a month in debt (game.debt.months; a month above zero starts the count again) and brings the
// owner's warning letter — how many months are left before the owner acts and what could be sold (the buildings'
// refunds and what they cost a month, the systems that could go back to teams); DIFFICULTY[d].debtMonths months in a
// row (6 / 4 / 3) and the owner fires the director: game.over = { why: 'bankrupt', month, money, loan } stops the clock
// (sim/month.js) until the player continues from a checkpoint (sim/checkpoints.js) or starts again. `screen()` is the
// bankruptcy screen's data. Used by sim/month.js (the night), the night report, the bankruptcy screen and the tools.
// Session 4 · A2: the letter says what the bank would still lend (room), and the first month in the red with room is a
// grace month (not counted). Events: debtWarning { months, left, money, loan, sell, room, grace }, bankrupt { screen }.

const Debt = {
  state() {
    if (!game.debt) game.debt = { months: 0, max: 0 };
    return game.debt;
  },
  months() { return this.state().months; },
  limit() { return diff().debtMonths; },
  // things that could be sold (demolished for DEMOLISH_REFUND, or a system taken back to a team), the most useful first:
  // [{ kind: 'building' | 'system', id, name, refund, saving (a month) }]
  sellList() {
    const out = [], wage = WAGE_MONTH * countryDef().wage;
    const runways = Runways.list().length, terms = Terminal.list().length;
    for (const b of game.buildings) {
      if (b.build && b.build.from === undefined && !b.build.fromLen) continue;
      if (b.type === 'runway' && runways <= 1) continue;
      if (b.type === 'terminal' && terms <= 1) continue;
      if ((b.type === 'towerS' || b.type === 'towerL') && game.buildings.filter((o) => o.type === 'towerS' || o.type === 'towerL').length <= 1) continue;
      if (b.type === 'fire' && game.buildings.filter((o) => o.type === 'fire').length <= 1) continue;
      const refund = Math.round((b.value || 0) * DEMOLISH_REFUND);
      const saving = Math.round(Finance.upkeep(b) + Finance.staff(b) * wage);
      if (refund + saving <= 0) continue;
      out.push({ kind: 'building', id: b.id, type: b.type, name: bName(b), refund, saving });
    }
    for (const k of Systems.list()) {
      const c = Systems.check(k, 1, 'retrain');
      const saving = Systems.monthlyAt(k, Systems.level(k)) - Systems.monthlyAt(k, 1);
      out.push({ kind: 'system', id: k, name: Systems.def(k).name, refund: c.refund, saving: Math.round(saving) });
    }
    out.sort((a, b) => (b.refund + 6 * b.saving) - (a.refund + 6 * a.saving));
    // session 4 · A2: stands and car parks alone are not a way out (the airport earns from them): no list then
    if (out.every((x) => x.kind === 'building' && /^(stand|parking)/.test(x.type))) return [];
    return out.slice(0, DEBT_SELL_SHOW);
  },
  // the night, after the books close → the letter (or null)
  night() {
    const s = this.state();
    if (game.money >= 0) { s.months = 0; s.graced = false; return null; }
    // session 4 · A2: the first month in the red with the bank still willing to lend is not counted (the letter says
    // so and points to the loan); the grace is used once, until the money is above zero again
    const room = Loans.room(), grace = room > 0 && !s.graced;
    if (grace) s.graced = true;
    else { s.months++; s.max = Math.max(s.max || 0, s.months); }
    const letter = { months: s.months, left: Math.max(0, this.limit() - s.months), money: game.money, loan: game.loan || 0, sell: this.sellList(), room, grace };
    GameEvents.emit('debtWarning', letter);
    if (s.months >= this.limit()) this.bankrupt();
    return letter;
  },
  bankrupt() {
    game.over = { why: 'bankrupt', month: game.month, money: game.money, loan: game.loan || 0 };
    game.stats.bankrupt = (game.stats.bankrupt || 0) + 1;
    GameEvents.emit('bankrupt', { screen: this.screen() });
  },
  // the bankruptcy screen: what happened, the checkpoints with their money and debt, the difficulty (the current one)
  screen() {
    const o = game.over || {};
    return { why: o.why || null, month: o.month !== undefined ? o.month : game.month, label: Calendar.label(o.month !== undefined ? o.month : game.month),
      money: game.money, loan: game.loan || 0, months: this.months(), debtMonths: this.limit(), difficulty: game.difficulty,
      checkpoints: Checkpoints.list() };
  }
};
