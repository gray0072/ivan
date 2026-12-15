'use strict';

// Sky Hub — the meters (SPEC.md › Meters), game.meters 0..100: Airlines — the moods of the airlines flying here,
// weighted by their flights; Passengers — 1–5 stars from each departure: its queues, the walk (a remote stand and the
// bus), lost bags, the delay, the wait at the baggage claim of its arrivals, the shops (the kids' favourites), as an
// average that moves a little with every flight (METER_EMA). Staff (session 3) is the departments' morale weighted by
// their jobs (sim/people.js updateMeter); people let go push Neighbours down (sim/people.js laidOff). A departure also
// moves its airline's mood (sim/airlines.js month() moves it again at the night by the month's efficiency).
// Session 4, at the night (METER_NIGHT_EMA of the way to a target): Neighbours — the noise over their homes (night
// flights count more), the cars on the roads, the jobs, a bus stop and the train; low, they complain (a letter), then
// the town limits night flights (CURFEW: sim/schedule.js), then the court blocks a new runway (sim/placement.js).
// Safety — the fire category against the biggest aircraft flying, birds, snow and ice, worn pavements, security misses
// (each by the level of its service); below SAFETY_WARN a warning, below SAFETY_MIN the worst risk closes a runway
// (fire, birds, snow, pavements) or the busiest terminal's security (security) until it is fixed — checked every hour
// (game.safety.closed); no crashes: under AIRPROX_BELOW an airprox may happen, an investigation that costs money and the
// airlines' moods. Green (from GREEN_RANK) — solar fields, the train and the buses, glycol recovery against the energy
// and the de-icing fluid. Used by sim/flights.js, sim/airlines.js, sim/market.js (attractiveness), sim/month.js, the
// HUD and the night report. Events: complaints { value }, curfew { on }, safetyWarning { value, worst, fix },
// safetyClosed { what, id, why, fix }, safetyReopened { what, id, why }, airprox { cost }.

const METERS_START = { airlines: 60, passengers: 60, neighbours: 70, staff: 70, safety: 80, green: null };

const Meters = {
  // a meter 0..100 → stars 1..5 in halves
  stars(v) { return clamp(Math.round((1 + 4 * clamp(v, 0, 100) / 100) * 2) / 2, 1, 5); },
  // the Airlines meter: their moods weighted by their flights (unchanged with no airline)
  updateAirlines() {
    const ids = Object.keys(game.airlines);
    let w = 0, s = 0;
    for (const id of ids) { const al = game.airlines[id]; w += Math.max(1, al.flights); s += al.mood * Math.max(1, al.flights); }
    if (w) game.meters.airlines = Math.round(s / w * 10) / 10;
  },
  // what a departure's passengers think of it, 0..100
  // (playtest round 4 · D44: the points a flight's passengers took off for each cause, and what the shops gave — flightScore is 85 less
  // the causes plus the shops; Meters.departed tallies them for the meters' popup)
  flightParts(f) {
    const wait = f.checked > 0 ? f.waitSum / f.checked : 0, st = Stands.get(f.standWas || f.stand), b = f.term && run.byId.get(f.term);
    return {
      queue: Math.max(0, wait - QUEUE_OK_MIN) * 1.5,
      walk: st && !st.contact ? REMOTE_WALK : 0,
      bags: f.lostBags ? LOST_BAG_PAX * Math.min(3, f.lostBags / 5 + 1) : 0,
      delay: Math.max(0, f.delay - ONTIME_MIN) * 0.4,
      claim: f.arrWait && f.paxArr ? Math.max(0, f.arrWait / f.paxArr - 15) * 0.8 : 0,
      missed: f.missed ? Math.min(20, f.missed) : 0,
      shops: b ? Math.min(6, Terminal.kidsBonus(b) * 1.5) + Math.min(6, (Terminal.spendK(b, f) / TERMINAL_KINDS[b.kind].shops - 1) * 2) : 0
    };
  },
  flightScore(f) {
    const q = this.flightParts(f);
    return clamp(85 - q.queue - q.walk - q.bags - q.delay - q.claim - q.missed + q.shops, 0, 100);
  },
  // a flight left: the Passengers meter and its airline's mood
  departed(f) {
    const m = game.meters;
    if (!f.cargo && !f.biz && f.checked > 0) {
      const s = this.flightScore(f);
      m.passengers = clamp(m.passengers + (s - m.passengers) * METER_EMA.passengers, 0, 100);
      if (game.day) {      // the played day's tally of what the passengers took points off for (shown in the meters' popup after the night)
        const t = game.day.pw || (game.day.pw = { n: 0 }), q = this.flightParts(f);
        t.n++;
        for (const k of Object.keys(q)) t[k] = (t[k] || 0) + q[k];
      }
    }
    const al = game.airlines[f.al];
    if (!al) return;
    let target = 85 - Math.max(0, f.adelay - ONTIME_MIN) * 0.8;
    const tp = Airlines.temper(f.al);
    if (al.fallback) target -= MOOD_FALLBACK;
    const st = Stands.get(f.standWas || f.stand);
    if (tp.contact && st && !st.contact) target -= MOOD_CONTACT;
    if (f.lostBags) target -= 5;
    al.mood = clamp(al.mood + (target - al.mood) * METER_EMA.airlines / Math.max(0.5, tp.patience), 0, 100);
  },
  // a flight lost (diverted, cancelled): its airline is unhappy, its passengers too
  lost(f) {
    const al = game.airlines[f.al];
    const k = LOST_SKY_WHY.indexOf(f.why) >= 0 ? LOST_SKY_K : 1;     // (playtest A36: the sky's fault, not the airport's)
    if (al && f.why !== 'night') al.mood = clamp(al.mood - 6 * k / Math.max(0.5, Airlines.temper(f.al).patience), 0, 100);
    // (round 3 · LATE: a day of 200 lost flights took Passengers from 90 to 0: all the lost flights of a day take METER_LOST_DAY points at most, by their share of the day's flights)
    if (!f.cargo && !f.biz) {
      const n = game.day && game.day.st ? Math.max(1, game.day.st.scheduled) : 1;
      game.meters.passengers = clamp(game.meters.passengers - k * Math.min(METER_LOST_FLIGHT, METER_LOST_DAY / n), 0, 100);
    }
  },
  // the night: the Airlines meter from the moods; → the change of each meter this month (for the night report)
  month(before) {
    this.updateAirlines();
    const out = {};
    for (const k of Object.keys(game.meters)) {
      const v = game.meters[k];
      if (v === null) continue;
      out[k] = { value: Math.round(v), change: Math.round(v - (before && before[k] !== undefined && before[k] !== null ? before[k] : v)), stars: this.stars(v) };
    }
    return out;
  },

  // ── session 4: Neighbours, Safety, Green at the night ──
  safety() {
    if (!game.safety) game.safety = { closed: null, risks: {}, airprox: 0 };
    return game.safety;
  },
  // the month's traffic from the played day (or the airlines' when there was none): { flights, night, paxDep }
  traffic(day) {
    const d = game.day;
    if (d && d.flights.length) {
      let night = 0;
      for (const f of d.flights) { if (f.eta < 7 * 60 || f.eta >= 22 * 60) night++; if (f.std < 7 * 60 || f.std >= 22 * 60) night++; }
      return { flights: d.flights.length, night: night / Math.max(1, 2 * d.flights.length), paxDep: d.st.paxDep || 0 };
    }
    const t = People.traffic();
    return { flights: t.flights, night: 0.05, paxDep: t.pax };
  },
  // Neighbours' target and its parts: { target, noise, cars, jobs, transit }
  // the points the noise over `houses` (house units, as noiseHouses counts) takes off Neighbours at `flights` a day with
  // `night` of them at night (the ghost of a runway quotes it before it is built)
  noisePoints(houses, flights, night) { return Math.min(NEIGH_NOISE_MAX, houses * flights * NEIGH_NOISE_K * (1 + NEIGH_NIGHT_X * night)); },
  neighboursTarget(tr0) {
    const t = tr0 || this.traffic();
    const houses = noiseHouses().houses;
    const noise = this.noisePoints(houses, t.flights, t.night) * Programmes.noiseK();   // (round 3 · LATE: the noise insulation programme)
    const cars = Math.min(NEIGH_CARS_MAX, t.paxDep * 0.25 * (1 - Market.transitShare()) * NEIGH_CARS_K * 10);
    const staff = Finance.monthly().staff + People.wages().jobs;
    const jobs = Math.min(NEIGH_JOBS_MAX, staff * NEIGH_JOBS_K);
    let transit = 0;
    for (const k of Object.keys(NEIGH_TRANSIT)) if (game.buildings.some((b) => b.type === k && !b.build)) transit += NEIGH_TRANSIT[k];
    return { target: clamp(NEIGH_BASE - noise - cars + jobs + transit, 0, 100), noise, cars, jobs, transit, houses };
  },
  // (playtest round 4 · D24) Neighbours' parts as a line: "Noise −12, cars −5, jobs +3, bus stop +3" (n: neighboursTarget(); zeros left out)
  // (round 7 · Д+Е) each part with its icon, joined by " · ": "🔊 noise −40 · 🚗 cars −15 · 💼 jobs +15 · 🚌 bus or train +3"
  neighboursParts(n) {
    const out = [], r = Math.round;
    if (r(n.noise) > 0) out.push('🔊 ' + tr('noise −{n}', { n: r(n.noise) }));
    if (r(n.cars) > 0) out.push('🚗 ' + tr('cars −{n}', { n: r(n.cars) }));
    if (r(n.jobs) > 0) out.push('💼 ' + tr('jobs +{n}', { n: r(n.jobs) }));
    if (r(n.transit) > 0) out.push('🚌 ' + tr('bus or train +{n}', { n: r(n.transit) }));
    return out.join(' · ');
  },
  // what would raise Neighbours: [text] — buying the houses under the noise (rank 3), a bus stop +3, the railway +8, the noise programme (rank 5);
  // what the rank has not opened yet says its rank
  neighboursRaise(n) {
    const out = [], built = (t) => game.buildings.some((b) => b.type === t), rk = (u) => (game.rank >= u ? '' : ' ' + tr('(rank {n})', { n: u }));
    n = n || this.neighboursTarget();
    if (n.houses > 0) out.push(tr('buy the houses under the noise', {}) + rk(TOOL_BY_ID.buyHouses.unlock));
    if (!built('busStop')) out.push(tr('a bus stop +{n}', { n: NEIGH_TRANSIT.busStop }) + rk(BUILDINGS.busStop.unlock));
    if (!built('rail')) out.push(tr('the railway +{n}', { n: NEIGH_TRANSIT.rail }) + rk(BUILDINGS.rail.unlock));
    if (Programmes.level('noise') < Programmes.max('noise')) out.push(tr('noise insulation') + rk(PROG_RANK));
    return out;
  },
  // (playtest round 4 · D44) what a meter of the HUD is for, the causes of its last month and how to raise it:
  // { gives, parts (a line or ''), raise (a line or '') } — shown in the meters' popup
  why(key) {
    const m = game.meters, r = Math.round, list = (a) => a.join(', ');
    if (key === 'airlines') {
      const ids = Object.keys(game.airlines).sort((a, b) => game.airlines[a].mood - game.airlines[b].mood), low = ids[0];
      return { gives: tr('Airlines ask to fly here and grow while they are happy'),
        parts: low ? tr('the unhappiest: {name} {v}', { name: Airlines.label(low), v: r(game.airlines[low].mood) }) + (Airlines.moodWhy(low) ? ' (' + Airlines.moodWhy(low) + ')' : '') : '',
        raise: tr('Fewer delays, a terminal of their kind, stands at the terminal, fair fees') };
    }
    if (key === 'passengers') {
      const w = game.stats.pwhy || (game.day && game.day.pw && game.day.pw.n >= 5 ? game.day.pw : null), parts = [];
      if (w && w.n) {
        const names = { delay: tr('delays'), queue: tr('queues'), bags: tr('lost bags'), walk: tr('remote stands'), claim: tr('the baggage claim'), missed: tr('missed flights') };
        for (const k of Object.keys(names).sort((a, b) => (w[b] || 0) - (w[a] || 0))) if ((w[k] || 0) / w.n >= 0.5 && parts.length < 3) parts.push(names[k] + ' −' + r(w[k] / w.n));
      }
      return { gives: tr('The more the passengers like it here, the more of them want to fly'),
        parts: parts.length ? tr('last month: {list}', { list: list(parts) }) : '',
        raise: tr('Open desks before the queues, keep flights on time, use stands at the terminal, sort the bags') };
    }
    if (key === 'staff') {
      let low = null;
      for (const id of People.list()) { const d = People.dept(id); if (d && (!low || d.morale < low.d.morale)) low = { id, d }; }
      return { gives: tr('Morale of the teams: absences, strikes and how fast they work'),
        parts: low ? tr('the lowest morale: {dept} {v}', { dept: tr(People.name(low.id)), v: r(low.d.morale) }) : '',
        raise: tr('Fair pay in the talks, no layoffs, a chief for every team') + (Programmes.level('academy') < Programmes.max('academy') ? ', ' + tr('a staff academy') + (game.rank >= PROG_RANK ? '' : ' ' + tr('(rank {n})', { n: PROG_RANK })) : '') };
    }
    if (key === 'neighbours') {
      const n = this.neighboursTarget(), raise = this.neighboursRaise(n);
      return { gives: tr('Below {a} the town complains, below {b} it limits night flights, below {c} the court forbids a new runway', { a: NEIGH_COMPLAIN, b: NEIGH_CURFEW, c: NEIGH_COURT }),
        parts: tr('now: {list}', { list: this.neighboursParts(n) }), raise: raise.length ? list(raise) : '' };
    }
    if (key === 'safety') {
      const s = this.safety(), rk = s.risks || {}, names = { fire: tr('fire cover'), birds: tr('birds'), snow: tr('snow'), pavement: tr('worn runways'), security: tr('security') };
      const parts = Object.keys(names).filter((k) => (rk[k] || 0) >= 1).sort((a, b) => rk[b] - rk[a]).slice(0, 3).map((k) => names[k] + ' −' + r(rk[k]));
      const worst = Object.keys(rk).sort((a, b) => rk[b] - rk[a])[0];
      return { gives: tr('Below {a} a warning, below {b} a runway or a security check is closed', { a: SAFETY_WARN, b: SAFETY_MIN }),
        parts: parts.length ? tr('last month: {list}', { list: list(parts) }) : '', raise: worst && rk[worst] >= 1 ? this.fixText(worst) : '' };
    }
    if (key === 'green') {
      const g = this.greenTarget(), parts = [];
      if (g.solar) parts.push(tr('solar +{n}', { n: r(g.solar) }));
      if (g.transit) parts.push(tr('bus or train +{n}', { n: r(g.transit) }));
      if (g.prog) parts.push(tr('programme +{n}', { n: r(g.prog) }));
      if (g.energy >= 1) parts.push(tr('energy −{n}', { n: r(g.energy) }));
      return { gives: tr('A greener airport: the owner asks for it'), parts: parts.length ? tr('now: {list}', { list: list(parts) }) : '',
        raise: tr('Solar fields, a bus stop or the train, the green programme') + (game.rank >= PROG_RANK ? '' : ' ' + tr('(rank {n})', { n: PROG_RANK })) };
    }
    return { gives: '', parts: '', raise: '' };
  },
  // the biggest fire category the aircraft flying here need
  fireNeed() {
    let n = 0;
    for (const id of Airlines.flying()) { const ty = game.airlines[id].type; if (ty && AIRCRAFT[ty]) n = Math.max(n, AIRCRAFT[ty].fire); }
    return n;
  },
  // Safety's risks (points off SAFETY_BASE): { fire, birds, snow, pavement, security }
  risks(tr0) {
    const t = tr0 || this.traffic(), K = (dom) => SAFETY_LEVEL_K[Systems.level(dom)] || 1;
    const m = Calendar.of().m, c = Calendar.climate();
    const busy = clamp(t.flights / 30, 0, 1);
    const fire = Math.max(0, this.fireNeed() - fireCategory()) * SAFETY_FIRE_PT;
    const migr = [2, 3, 4, 8, 9, 10].indexOf(m) >= 0 ? 1 : 0.5;
    const birds = SAFETY_PTS.birds * migr * K('birds') * busy;
    let snow = 0;
    if (countryDef().snow && c.temp <= 3) {
      const depot = game.buildings.find((b) => b.type === 'snowDepot' && !b.build);
      const ploughs = depot ? 1 + ((depot.up && depot.up.ploughs) || 0) : 0;
      snow = SAFETY_PTS.snow * clamp(c.snow * Weather.site().snow / 12, 0, 1) * K('snow') * (depot ? 1 / (1 + 0.3 * ploughs) : 1.2) * busy;
    }
    const rws = game.buildings.filter((b) => b.type === 'runway' && !b.build);
    // the pavements wear from the month the oldest runway was built or last resurfaced (Actions.resurface)
    const age = rws.length ? game.month - Math.min.apply(null, rws.map((b) => b.since || 0)) : 0;
    const pavement = SAFETY_PTS.pavement * clamp(age / SAFETY_WEAR_MONTHS, 0, 1) * K('maintenance');
    const security = SAFETY_PTS.security * clamp(t.paxDep / SAFETY_SEC_PAX, 0, 1) * K('security');
    const out = { fire, birds, snow, pavement, security };
    for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 10) / 10;
    return out;
  },
  // how a risk is fixed: the condition that reopens what it closed, and its line
  fixed(why) {
    switch (why) {
      case 'fire': return fireCategory() >= this.fireNeed();
      case 'birds': return Systems.level('birds') >= 1;
      case 'snow': return Systems.level('snow') >= 1 || game.buildings.some((b) => b.type === 'snowDepot' && !b.build && ((b.up && b.up.ploughs) || 0) >= 2);
      case 'pavement': return Systems.level('maintenance') >= 1 || this.risks().pavement < SAFETY_PTS.pavement / 4;
      case 'security': return Systems.level('security') >= 1;
    }
    return true;
  },
  fixText(why) {
    return {
      fire: tr('Buy fire trucks up to the category the aircraft need'),
      birds: tr('Hire a wildlife team'),
      snow: tr('Hire a snow team, or a depot with two ploughs'),
      pavement: tr('Hire a maintenance crew, or resurface the runways'),
      security: tr('Hire security supervisors')
    }[why] || '';
  },
  // what the closure shuts: the longest runway, or the busiest terminal's security
  closureFor(why) {
    if (why === 'security') {
      const terms = Terminal.list();
      if (!terms.length) return null;
      const load = (b) => Object.keys(game.airlines).filter((id) => game.airlines[id].term === b.id).reduce((s, id) => s + game.airlines[id].flights, 0);
      const b = terms.slice().sort((a, c) => load(c) - load(a) || a.id - c.id)[0];
      return { what: 'terminal', id: b.id, why };
    }
    const rws = Runways.list();
    if (!rws.length) return null;
    const b = rws.slice().sort((a, c) => c.len - a.len || a.id - c.id)[0];
    return { what: 'runway', id: b.id, why };
  },
  // runway b closed by a safety closure now: 'safety' or null (sim/runways.js closedWhy)
  closedRunway(b) { const c = game.safety && game.safety.closed; return c && c.what === 'runway' && c.id === b.id ? 'safety' : null; },
  // terminal b's security closed by a safety closure (sim/terminal.js usable)
  closedTerm(id) { const c = game.safety && game.safety.closed; return !!(c && c.what === 'terminal' && c.id === id); },
  // every hour and at dawn: a closure lifts once its risk is fixed
  safetyCheck() {
    const s = this.safety(), c = s.closed;
    if (!c || !this.fixed(c.why)) return false;
    s.closed = null;
    game.meters.safety = Math.max(game.meters.safety, SAFETY_MIN + 10);
    GameEvents.emit('safetyReopened', { what: c.what, id: c.id, why: c.why });
    return true;
  },
  // the curfew on night flights (sim/schedule.js): [from, to] minutes or null
  curfew() { return game.meters.neighbours !== null && game.meters.neighbours < NEIGH_CURFEW ? CURFEW : null; },
  // the court blocks a new runway (sim/placement.js)
  court() { return game.meters.neighbours !== null && game.meters.neighbours < NEIGH_COURT; },
  // Green's target: { target, solar, transit, deice, energy }
  greenTarget() {
    const solar = Math.min(3, game.buildings.filter((b) => b.type === 'solar' && !b.build).length) * GREEN_SOLAR;
    let transit = 0;
    for (const k of Object.keys(GREEN_TRANSIT)) if (game.buildings.some((b) => b.type === k && !b.build)) transit += GREEN_TRANSIT[k];
    const deice = Systems.level('deice') >= 3 ? 5 : 0;
    const energy = Math.min(GREEN_ENERGY_MAX, Finance.energy() / MIO * GREEN_ENERGY_K / countryDef().price);
    const prog = Programmes.greenPts();   // (round 3 · LATE: the green programme)
    return { target: clamp(GREEN_BASE + solar + transit + deice + prog - energy, 0, 100), solar, transit, deice, energy, prog };
  },
  // the night (sim/month.js, before the report): Neighbours, Safety, Green move; their letters, closures, an airprox
  night() {
    const m = game.meters, t = this.traffic(), ema = METER_NIGHT_EMA, out = { letters: [] };
    if (game.day && game.day.pw && game.day.pw.n) game.stats.pwhy = Object.assign({}, game.day.pw);   // the played day's causes for the Passengers popup
    const n = this.neighboursTarget(t);
    const wasCurfew = !!this.curfew();
    m.neighbours = Math.round(clamp(m.neighbours + (n.target - m.neighbours) * ema, 0, 100) * 10) / 10;
    if (m.neighbours < NEIGH_COMPLAIN) { out.letters.push('complaints'); GameEvents.emit('complaints', { value: m.neighbours, noise: n.noise, cars: n.cars }); }
    if (!!this.curfew() !== wasCurfew) GameEvents.emit('curfew', { on: !!this.curfew() });
    out.neighbours = n;
    // safety
    const s = this.safety(), r = this.risks(t);
    s.risks = r;
    const sum = r.fire + r.birds + r.snow + r.pavement + r.security;
    m.safety = Math.round(clamp(m.safety + (SAFETY_BASE - sum - m.safety) * ema, 0, 100) * 10) / 10;
    const worst = Object.keys(r).sort((a, b) => r[b] - r[a])[0];
    if (m.safety < SAFETY_WARN) GameEvents.emit('safetyWarning', { value: m.safety, worst, fix: this.fixText(worst) });
    if (m.safety < SAFETY_MIN && !s.closed && r[worst] > 0 && !this.fixed(worst)) {
      const c = this.closureFor(worst);
      if (c) { s.closed = Object.assign(c, { since: game.month }); GameEvents.emit('safetyClosed', Object.assign({ fix: this.fixText(worst) }, c)); }
    }
    if (m.safety < AIRPROX_BELOW && Airlines.flying().length) {
      const p = AIRPROX_CHANCE * (AIRPROX_BELOW - m.safety) / AIRPROX_BELOW;
      if (seededRandom(hashString('airprox:' + game.seed + ':' + game.month))() < p) {
        const cost = Math.round(AIRPROX_COST * countryDef().price);
        Finance.spend('incidents', cost);
        for (const id of Object.keys(game.airlines)) game.airlines[id].mood = clamp(game.airlines[id].mood - AIRPROX_MOOD, 0, 100);
        s.airprox = (s.airprox || 0) + 1;
        GameEvents.emit('airprox', { cost });
      }
    }
    out.risks = r;
    // green, from its rank
    if (game.rank >= GREEN_RANK) {
      const g = this.greenTarget();
      if (m.green === null || m.green === undefined) m.green = GREEN_BASE;
      m.green = Math.round(clamp(m.green + (g.target - m.green) * ema, 0, 100) * 10) / 10;
      out.green = g;
    }
    // (session 5 · A1: the town and the airlines turn away — a line in the report, so a decline after the final is seen)
    if (game.rank >= METER_FALL_RANK) {
      if (m.passengers < METER_FALL_WARN) out.letters.push('passengersFall');
      if (m.airlines < METER_FALL_WARN) out.letters.push('airlinesFall');
    }
    return out;
  }
};
