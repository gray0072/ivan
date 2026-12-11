'use strict';

// Sky Hub — the grand programmes (SPEC.md › Рост аэропорта: «Большие программы»; the table in data/programmes.js, the numbers
// PROG_* in constants.js): the repeatable money sinks of a rich airport, from rank PROG_RANK. game.prog = { levels: { id: n },
// sponsor: { level, until }, gala: { last, n }, title: { month } | null } (made at the first look: old saves have none). A level
// costs PROG_COST_MONTHS months of what the airport earns lately × PROG_GROWTH ^ the levels already bought, so the price keeps up
// with the income. Their effects are read where they act: Meters.neighboursTarget (noise), Meters.greenTarget (green),
// People.night (the academy's morale), Calendar.seasonDemand (the sponsorship), and the gala acts at once (the airlines'
// moods, Passengers). Used by Actions.buyProgramme, the Finance screen (ui/programmes.js) and the bot (tools/policy.js).
// Events: programme { id, level, cost }, title { month, galas }.

const Programmes = {
  state() {
    if (!game.prog) game.prog = { levels: {}, sponsor: { level: 0, until: 0 }, gala: { last: null, n: 0 }, title: null };
    return game.prog;
  },
  list() { return PROGRAMMES; },
  def(id) { return PROGRAMMES.find((p) => p.id === id) || null; },
  open() { return game.rank >= PROG_RANK; },
  max(id) { return PROG_LEVELS[id] || 0; },
  // the level in force now (the sponsorship runs out)
  level(id) {
    const s = this.state();
    if (id === 'sponsor') return s.sponsor.until > game.month ? s.sponsor.level : 0;
    if (id === 'gala') return s.gala.n;
    return s.levels[id] || 0;
  },
  // the level the next purchase gives (the sponsorship at its top is renewed; a lapsed one starts again)
  next(id) { return Math.min(this.max(id), this.level(id) + 1); },
  cost(id) {
    const n = this.next(id) - 1;
    return Math.max(Math.round(PROG_MIN * countryDef().price), Math.round(Finance.earned() * PROG_COST_MONTHS * Math.pow(PROG_GROWTH[id], n)));
  },
  // months until the next gala may be held (0: now)
  galaWait() {
    const g = this.state().gala;
    return g.last === null ? 0 : Math.max(0, g.last + PROG_GALA_GAP - game.month);
  },
  // can it be bought: { ok, reason }
  check(id) {
    if (!this.def(id)) return { ok: false, reason: tr('No such programme') };
    if (!this.open()) return { ok: false, reason: tr('Locked: rank {n}', { n: PROG_RANK }) };
    const lv = this.level(id);
    if (id === 'sponsor') { /* at the top it renews */ } else if (lv >= this.max(id)) return { ok: false, reason: tr('Done: the top level') };
    if (id === 'gala' && this.galaWait() > 0) return { ok: false, reason: tr('The next gala in {n} months', { n: this.galaWait() }) };
    if (game.money < this.cost(id)) return { ok: false, reason: tr('Not enough money') };
    return { ok: true, reason: null };
  },
  buy(id) {
    const c = this.check(id);
    if (!c.ok) return c;
    const s = this.state(), cost = this.cost(id), lv = this.next(id);
    Finance.spend('programmes', cost);
    game.stats.progSpent = (game.stats.progSpent || 0) + cost;   // (for the bot's report)
    if (id === 'sponsor') { s.sponsor = { level: lv, until: game.month + PROG_SPONSOR_MONTHS }; }
    else if (id === 'gala') {
      s.gala = { last: game.month, n: lv };
      for (const a of Object.keys(game.airlines)) game.airlines[a].mood = clamp(game.airlines[a].mood + PROG_GALA_MOOD, 0, 100);
      game.meters.passengers = clamp(game.meters.passengers + PROG_GALA_PAX, 0, 100);
      if (lv >= PROG_LEVELS.gala && !s.title) { s.title = { month: game.month }; GameEvents.emit('title', { month: game.month, galas: lv }); }
    } else s.levels[id] = lv;
    GameEvents.emit('programme', { id, level: lv, cost });
    return { ok: true, reason: null, cost, level: lv };
  },

  // ── the effects ──
  noiseK() { return 1 - this.level('noise') * PROG_NOISE_CUT; },          // × the noise part of Neighbours
  greenPts() { return this.level('green') * PROG_GREEN_PTS; },             // + Green's target
  moralePts() { return this.level('academy') * PROG_ACADEMY_MORALE; },     // + the teams' morale target
  demandK(month) {                                                          // × the demand
    const s = game && game.prog ? game.prog.sponsor : null, mo = month === undefined ? game.month : month;
    return s && s.until > mo ? 1 + s.level * PROG_SPONSOR_DEMAND : 1;
  },
  // the size of one step, for the card's text
  step(id) {
    return { noise: Math.round(PROG_NOISE_CUT * 100), green: PROG_GREEN_PTS, academy: PROG_ACADEMY_MORALE, sponsor: Math.round(PROG_SPONSOR_DEMAND * 100) }[id] || 0;
  },
  // the levels of the lasting programmes and the galas held (the owner's endless ask), and their top
  total() { const s = this.state(); return (s.levels.noise || 0) + (s.levels.green || 0) + (s.levels.academy || 0) + s.gala.n; },
  totalMax() { return PROG_LEVELS.noise + PROG_LEVELS.green + PROG_LEVELS.academy + PROG_LEVELS.gala; },
  // prestige: the galas held; the title "Airport of the decade" at PROG_LEVELS.gala of them
  prestige() { const s = this.state(); return { galas: s.gala.n, need: PROG_LEVELS.gala, title: s.title }; }
};
