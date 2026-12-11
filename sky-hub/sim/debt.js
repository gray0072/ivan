'use strict';

// Sky Hub — debt and bankruptcy (SPEC.md › Кредиты и банкротство): every night that closes a month with the money
// below zero is a month in debt (game.debt.months; a month above zero starts the count again) and brings the
// owner's warning letter — what is missing, how many months are left before the owner acts, when the plus comes and what
// could be sold (the buildings' refunds and what they cost a month, the systems that could go back to teams);
// DIFFICULTY[d].debtMonths months in a row (6 / 4 / 3) and the owner fires the director: game.over = { why: 'bankrupt',
// month, money, loan } stops the clock (sim/month.js) until the player continues from a checkpoint (sim/checkpoints.js)
// or starts again. `screen()` is the bankruptcy screen's data. Used by sim/month.js (the night), the night report, the
// bankruptcy screen and the tools.
// Session 4 · A2: the letter says what the bank would still lend (room), and the first month in the red with room is a
// grace month (not counted). Round 4 · B25: a month is counted only when the money is below −DEBT_TOLERANCE of a month's
// upkeep and wages (a smaller overdraft is "small": the letter says so) and not while the season is about to bring the
// plus (last year's result of the next month, which at that pace closes the hole within DEBT_PAUSE_MONTHS: "season");
// B26: the letter lists what to sell by "enough to get out", the cheapest sufficient first; B27: `warning()` — the money
// that runs out before it is below zero; B17/B45: with the bank at its limit there is no grace (the letter says so) and the
// bankruptcy screen counts the grace month. Events: debtWarning { months, left, money, loan, sell, room, grace, kind,
// short, next, plus }, bankrupt { screen }.
// Round 4 · second pass: G2 — Finance.ops (the outlook of the money) leaves out the owner's one-off grants and counts the public-service grant while it is paid;
// G3 — the grace month needs the bank's room to cover DEBT_GRACE_ROOM of the hole; G4 — a sale of a terminal the airlines fly from carries `loses` (the flights a day).

const Debt = {
  state() {
    if (!game.debt) game.debt = { months: 0, max: 0 };
    return game.debt;
  },
  months() { return this.state().months; },
  limit() { return diff().debtMonths; },
  // the red months the owner has put up with: the counted ones and, when the bank was still lending, the first that was forgiven
  tolerated() { const s = this.state(); return s.months + (s.graced ? 1 : 0); },
  // a month's upkeep and wages now (what an overdraft is measured against)
  costs() { return Finance.monthly().total; },
  // what the coming months bring by the season (round 4 · B25/B27): the result of running the airport a year ago in the same month (the average of the
  // last three months where there is no year behind): [{ month, ops, seasonal }] for the next `n` months (game.month, at the night, is the one that ended)
  outlook(n) {
    const hist = game.finance.history, by = {};
    // (round 4 · second pass, G2: the owner's one-off grants are not expected again; the public-service grant is, while it is paid: Finance.pso())
    const pso = Finance.pso() > 0;
    for (const e of hist) by[e.month] = Finance.ops(e, pso);
    const last = hist.slice(-3), avg = last.length ? last.reduce((s, e) => s + Finance.ops(e, pso), 0) / last.length : 0, out = [];
    for (let i = 1; i <= (n || MONTHS_PER_YEAR); i++) {
      const m = game.month + i, ago = by[m - MONTHS_PER_YEAR];
      out.push({ month: m, ops: ago !== undefined ? ago : avg, seasonal: ago !== undefined });
    }
    return out;
  },
  // the first of the next months with a plus (the label of the month), or null
  plusFrom(out) { const x = (out || this.outlook()).find((o) => o.ops > 0); return x ? x.month : null; },
  // round 4 · B27: the money runs out before it goes below zero: { month (index), label, seasonal, low (the lowest the money gets within DEBT_WARN_AHEAD months),
  // room (what the bank still lends) } or null (the money is above DEBT_WARN_MONTHS of upkeep and wages, or it holds)
  warning() {
    if (game.money < 0) return null;
    const cost = this.costs();
    if (game.money >= DEBT_WARN_MONTHS * cost) return null;
    let m = game.money, low = m, hit = null;
    for (const o of this.outlook(DEBT_WARN_AHEAD)) {
      m += o.ops;
      low = Math.min(low, m);
      if (!hit && m < 0) hit = o;
    }
    return hit ? { month: hit.month, label: Calendar.label(hit.month), seasonal: hit.seasonal, low, room: Loans.room(), canSell: this.sellList().length > 0 } : null;
  },
  // (final playtest · 1) what the letter and the warnings say when the bank lends no more: sell a building, or — with nothing left to sell — wait for a month with a plus
  noLoanText(canSell) {
    return canSell ? tr('The bank will not lend more: only selling a building helps.') : tr('The bank will not lend more and nothing is left to sell: only a month with a plus helps.');
  },
  // (final playtest · 3) the sell list with the same thing several times as one row: [{ kind, name, n, refund (all of them), saving, loses }]
  sellGroups(list) {
    const out = [];
    for (const x of list || []) {
      const g = out.find((y) => y.kind === x.kind && y.name === x.name);
      if (g) { g.n++; g.refund += x.refund; g.saving += x.saving || 0; g.loses += x.loses || 0; }
      else out.push({ kind: x.kind, name: x.name, n: 1, refund: x.refund, saving: x.saving || 0, loses: x.loses || 0 });
    }
    return out;
  },
  // things that could be sold (demolished for DEMOLISH_REFUND, or a system taken back to a team): [{ kind: 'building' | 'system', id, name, refund, saving (a month) }].
  // Round 4 · B26: by what is enough to get out of the red (what is missing, and the coming month's loss): the cheapest sale that is enough first, then the biggest
  // that are not (several together); before, the most valuable building led for a hole of 6 M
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
      // (round 4 · second pass, G4: a terminal the airlines fly from takes their flights with it — the list says so and does not lead with it)
      let loses = 0;
      if (b.type === 'terminal') for (const id of Object.keys(game.airlines)) { const a = game.airlines[id]; if (a.term === b.id) loses += a.term2 ? a.flights / 2 : a.flights; else if (a.term2 === b.id) loses += a.flights / 2; }
      out.push({ kind: 'building', id: b.id, type: b.type, name: bName(b), refund, saving, loses: Math.round(loses) });
    }
    for (const k of Systems.list()) {
      const c = Systems.check(k, 1, 'retrain');
      const saving = Systems.monthlyAt(k, Systems.level(k)) - Systems.monthlyAt(k, 1);
      out.push({ kind: 'system', id: k, name: Systems.def(k).name, refund: c.refund, saving: Math.round(saving) });
    }
    // session 4 · A2: stands and car parks are not a way out (the airport earns from them): never listed (final playtest · 3: before, a system
    // in the list let four rows of "Stand C" in), and with nothing else no list
    for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === 'building' && /^(stand|parking)/.test(out[i].type)) out.splice(i, 1);
    if (!out.length) return [];
    const next = this.outlook(1)[0], need = Math.max(0, -game.money) + Math.max(0, -(next ? next.ops : 0));
    const worth = (x) => x.refund + DEBT_SELL_MONTHS * x.saving;
    // (what flies through goes last: the cheapest sale that costs no flights first)
    const enough = out.filter((x) => worth(x) >= need).sort((a, b) => (a.loses > 0) - (b.loses > 0) || worth(a) - worth(b));
    const part = out.filter((x) => worth(x) < need).sort((a, b) => (a.loses > 0) - (b.loses > 0) || worth(b) - worth(a));
    return enough.slice(0, 2).concat(part).slice(0, DEBT_SELL_SHOW);
  },
  // the night, after the books close → the letter (or null)
  night() {
    const s = this.state();
    if (game.money >= 0) { s.months = 0; s.graced = false; return null; }
    const room = Loans.room(), cost = this.costs(), short = -game.money, out = this.outlook(), next = out[0];
    // a small overdraft (round 4 · B25) and a month the season is about to turn (the next month made money a year ago and at that pace it closes the hole) are not counted
    let kind = 'count';
    if (short <= DEBT_TOLERANCE * cost) kind = 'small';
    else if (next && next.ops > 0 && next.ops * DEBT_PAUSE_MONTHS >= short) kind = 'season';
    else if (room >= DEBT_GRACE_ROOM * short && room > 0 && !s.graced) kind = 'grace';   // (round 4 · second pass, G3: a forgiven month "because the bank will lend" only when the bank can cover a good part of the hole: 1 M of room for an 8 M hole is no way out)
    if (kind === 'grace') s.graced = true;
    else if (kind === 'count') { s.months++; s.max = Math.max(s.max || 0, s.months); }
    const plus = this.plusFrom(out);
    const letter = { months: s.months, left: Math.max(0, this.limit() - s.months), money: game.money, loan: game.loan || 0, sell: this.sellList(), room, grace: kind === 'grace', kind,
      short, next: next ? Math.round(next.ops) : 0, nextSeasonal: !!(next && next.seasonal), plus, plusLabel: plus !== null ? Calendar.label(plus) : null };
    GameEvents.emit('debtWarning', letter);
    if (s.months >= this.limit()) this.bankrupt();
    return letter;
  },
  // round 4 · B27/B28/B31: what the night report warns about before it happens → [{ kind: 'runout', month, label, seasonal, low, room } (the money runs out),
  // { kind: 'rate', from, to, monthly } (the loan's rate before rank LOAN_LEVERAGE_RANK), { kind: 'grant', money, rank } (the state grant before it ends)]
  notices() {
    const out = [], w = this.warning();
    if (w) out.push(Object.assign({ kind: 'runout' }, w));
    const p = Ranks.progress();
    if (p.next && p.share >= WARN_RANK_SHARE) {
      if (p.next === LOAN_LEVERAGE_RANK && game.loan > 0) {
        const to = Loans.leverage().rateAtRank;
        if (to > LOAN_RATE * 1.05) out.push({ kind: 'rate', from: LOAN_RATE, to, monthly: Math.round(game.loan * (to - LOAN_RATE) / MONTHS_PER_YEAR), rank: p.next });
      }
      if (p.next === PSO_RANK_MAX + 1 && Finance.pso() > 0) out.push({ kind: 'grant', money: Finance.pso(), rank: p.next });
    }
    return out;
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
      money: game.money, loan: game.loan || 0, months: this.months(), tolerated: this.tolerated(), debtMonths: this.limit(), difficulty: game.difficulty,
      checkpoints: Checkpoints.list() };
  }
};
