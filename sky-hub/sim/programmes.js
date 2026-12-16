'use strict';

// Sky Hub — the grand programmes (SPEC.md › Airport growth: grand programmes; the table in data/programmes.js, the numbers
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
    if (!this.open()) return { ok: false, reason: Lacks.locked(PROG_RANK) };
    const lv = this.level(id);
    if (id === 'sponsor') { /* at the top it renews */ } else if (lv >= this.max(id)) return { ok: false, reason: tr('Done: the top level') };
    if (id === 'gala' && this.galaWait() > 0) return { ok: false, reason: tr('The next gala in {n} month|The next gala in {n} months', { n: this.galaWait() }) };
    if (game.money < this.cost(id)) return { ok: false, reason: tr('Not enough money'), cost: this.cost(id) };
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
  // (playtest round 4 · D23) what the next level of a programme does for the airport as it is, in numbers, and whether it pays back:
  // { effect (a line), money: { kind: 'pays' | 'never' | 'score', months?, gain? } } — only the sponsorship earns money (more demand, at best
  // what the airport earns × the extra share, if it can serve the passengers); the others buy a score, and say which
  // Round 7 · group В: also `what` (the meter or the thing it moves), `from` and `to` (the figure now and after this level, or `from` null and `to` the gain),
  // for the Grand programmes screen's table
  info(id) {
    const lv = this.level(id), m = game.meters, r = Math.round, cost = this.cost(id);
    let effect = '', money = { kind: 'score' }, what = '', from = null, to = '';
    if (id === 'noise') {
      const n = Meters.neighboursTarget(), k0 = this.noiseK(), k1 = Math.max(0, 1 - (lv + 1) * PROG_NOISE_CUT), n1 = k0 > 0 ? n.noise * k1 / k0 : 0;
      const b = r(clamp(n.target + n.noise - n1, 0, 100));
      effect = tr('Neighbours: {now} now, settling at {a}; with this level at {b}', { now: r(m.neighbours), a: r(n.target), b });
      what = tr('Neighbours'); from = r(n.target); to = String(b);
      // (round 7 · Д+Е) no house under the noise: the level would change nothing, and the screen says so instead of "73 → 73"
      if (!(n.noise > 0.5)) { from = null; to = tr('No houses under the noise now: it would change nothing'); money = { kind: 'none' }; }
    } else if (id === 'green') {
      what = tr('Green');
      if (m.green !== null && m.green !== undefined) {
        const g = Meters.greenTarget(), b = r(clamp(g.target + PROG_GREEN_PTS, 0, 100));
        effect = tr('Green: {now} now, settling at {a}; with this level at {b}', { now: r(m.green), a: r(g.target), b });
        from = r(g.target); to = String(b);
      } else to = '+' + PROG_GREEN_PTS;
    } else if (id === 'academy') {
      effect = tr('Staff {now}: the morale of every team +{n}', { now: r(m.staff), n: PROG_ACADEMY_MORALE });
      what = tr('Morale'); to = '+' + PROG_ACADEMY_MORALE;
    } else if (id === 'sponsor') {
      const dem = Market.demand().total / this.demandK(), extra = dem * PROG_SPONSOR_DEMAND, gain = Finance.earned() * PROG_SPONSOR_DEMAND;
      effect = tr('About {n} more passengers a day want to fly, for {t}', { n: fmtNum(Math.round(extra / 10) * 10), t: fmtMonths(PROG_SPONSOR_MONTHS) });
      const months = gain > 0 ? cost / gain : Infinity;
      money = months <= PROG_SPONSOR_MONTHS ? { kind: 'pays', months, gain } : { kind: 'never', months, gain };
      what = tr('Passengers a day'); to = '+' + fmtNum(Math.round(extra / 10) * 10);
    } else if (id === 'gala') {
      effect = tr('At once: every airline\'s mood +{a}, Passengers +{b}', { a: PROG_GALA_MOOD, b: PROG_GALA_PAX });
      what = tr('Moods'); to = tr('airlines +{a} · passengers +{b}', { a: PROG_GALA_MOOD, b: PROG_GALA_PAX });
    }
    return { effect, money, what, from, to };
  },
  // the levels of the lasting programmes and the galas held (the owner's endless ask), and their top
  // (round 9 · 22) the sponsorship in force counts too: the endless ask says "levels in all"
  total() { const s = this.state(); return (s.levels.noise || 0) + (s.levels.green || 0) + (s.levels.academy || 0) + this.level('sponsor') + s.gala.n; },
  totalMax() { return PROG_LEVELS.noise + PROG_LEVELS.green + PROG_LEVELS.academy + PROG_LEVELS.sponsor + PROG_LEVELS.gala; },
  // prestige: the galas held; the title "Airport of the decade" at PROG_LEVELS.gala of them
  prestige() { const s = this.state(); return { galas: s.gala.n, need: PROG_LEVELS.gala, title: s.title }; }
};
