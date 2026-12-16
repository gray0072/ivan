'use strict';

// Sky Hub — what an investment pays (SPEC.md › Screens: "Development", payback): for a building to be built (a type, a
// terminal's kind and size, a runway's length), the income and the cost it brings a month, the profit, and the months it
// takes to pay back its price at the traffic of a year on average and at double; "never" (Infinity, shown in red) when the
// profit is not above zero or the payback is longer than PAYBACK_NEVER. Income is counted from what an airport really
// gets from a building (round 4 · B2/B3; before, every flight the market wanted but nobody flew was counted as arriving
// at once, and the last month's season swung the answer from 0.7 to 114 months): flights come only through the airlines.
// So a terminal, a stand or a runway earns (1) from the airlines that would come because of it and lack nothing else (the
// "Who comes if…" list, at most INVEST_NEWCOMERS of them, with the flights their offers bring), and (2) from the flights the
// airport turns away — but only when the resource it adds is what the market's bottleneck line names now (Market.bottlenecks:
// a stand code, the runway, a terminal's desks); a stand or a runway that is not short earns nothing ("Not short now"). The
// flights still unserved, the airport's income per flight and its traffic are averages of the year (12 months ahead /
// behind), so the answer does not jump with the season. Round 4 · second pass (G1): "short" is the nights' bottleneck lines of the year
// (INVEST_SHORT_MONTHS of the last 12, game.stats.shortHist — not the month of the day), the flights a building brings are what can really come
// (the offers of the airlines it lets in + INVEST_BLOCKED of the flights its short resource holds back + the shops of its kind), never all the
// unserved demand; a building that earns through flights cannot promise more profit than INVEST_EARN_SHARE of what the airport earns a month
// (Loans.earnings, without grants); `first` is the first year's figure a month (INVEST_RAMP of the income, the cost from the first day); at double
// traffic the same ceilings are doubled, so a stand that is not short does not pay back in a month. A payback quicker than INVEST_MIN_MONTHS that rests on an airline
// coming is marked `cond` ("if an airline comes"). The buildings that earn nothing by themselves (the tower, the fire
// station, the services' depots) are `need: true`: they are needed, not paid back. Systems have their own payback
// (sim/systems.js Systems.payback). Used by the build cards, the Development screen, a terminal's Expand button and the
// bot (tools/policy.js).
//
//   Invest.of('hotel')                       → { type, name, price, income, cost, profit, now, double, need, why }
//   Invest.of('terminal', { kind, size })    now / double: { flights, income, cost, profit, months, pays, cond, gated }
//   Invest.of('runway', { len })
//   Invest.expand(b)                         the same for growing terminal b to its next size (the price difference, the wages and upkeep it adds)

const Invest = {
  // the airport's traffic over the year (round 4 · B3): { flights (departures a day), pax (departing passengers a day) }
  traffic() {
    const t = People.traffic(), hist = game.finance.history.slice(-MONTHS_PER_YEAR).filter((h) => h.flights > 0);
    const fl = hist.length ? hist.reduce((s, h) => s + h.flights, 0) / hist.length : t.flights;
    const pm = (game.stats.paxMonths || []).filter((p) => p > 0);
    const pax = pm.length ? pm.reduce((s, p) => s + p, 0) / pm.length / 2 / DAYS_PER_MONTH : t.pax;
    return { flights: Math.max(fl, 0), pax: Math.max(pax, 0) };
  },
  // the airport's income per flight (round 4 · B3: over the last year, less what its flights cost — the desks' hours, the fines and INVEST_STAFF_SHARE of the
  // departments' wages, which follow the traffic; before the first month closes, a typical flight)
  perFlight() {
    let inc = 0, fl = 0;
    for (const h of game.finance.history.slice(-MONTHS_PER_YEAR)) {
      if (!(h.flights > 0)) continue;
      let s = 0;
      for (const k of DAY_KINDS) if (h.in[k]) s += h.in[k];
      const o = h.out || {};
      inc += s - (o.desks || 0) - (o.fines || 0) - INVEST_STAFF_SHARE * ((o.teams || 0) + (o.it || 0));
      fl += h.flights * DAYS_PER_MONTH;
    }
    if (fl > 0 && inc > 0) return inc / fl;
    return INVEST_FLIGHT * countryDef().price;
  },
  // the share of the day's income that is the landing, passenger, security and cargo fees (what an airline's discount takes a part of: Flights.chargeK cuts all four)
  feeShare() {
    let fee = 0, all = 0;
    for (const h of game.finance.history.slice(-MONTHS_PER_YEAR)) for (const k of DAY_KINDS) if (h.in[k]) { all += h.in[k]; if (k === 'landing' || k === 'pax' || k === 'security' || k === 'cargo') fee += h.in[k]; }
    return all > 0 ? fee / all : 0.6;
  },
  // … of a flight of a terminal kind: the fees differ (a low-cost flight pays half of a domestic one)
  perFlightKind(kind) {
    const fee = (k) => TERMINAL_KINDS[k].fees * CHARGE_LEVELS[game.charges[k] || 'normal'];
    let tot = 0, w = 0;
    for (const id of Airlines.flying()) { const k = Airlines.termKind(id); if (!k) continue; const f = game.airlines[id].flights; tot += f; w += f * fee(k); }
    return this.perFlight() * fee(kind) / (tot > 0 ? w / tot : fee(kind));
  },
  // flights a day the unserved demand of the segments would fill, a month's (the old name; the tools)
  unservedFlights(segs) {
    let pax = 0;
    for (const k of segs || ['dom', 'intl', 'lcc', 'charter']) pax += Market.unserved(k);
    return pax / (150 * LOAD_AIM);
  },
  // … averaged over the 12 months ahead (the season, the airlines' flights in each month): what a building can still fill in a year
  unservedYear(segs) {
    let pax = 0;
    for (let i = 0; i < MONTHS_PER_YEAR; i++) {
      const m = game.month + i, d = Market.demand(m).seg;
      for (const k of segs || ['dom', 'intl', 'lcc', 'charter']) pax += Math.max(0, d[k] - Market.seats(k, m) * LOAD_AIM);
    }
    return pax / MONTHS_PER_YEAR / (150 * LOAD_AIM);
  },
  // the bottleneck lines now (cached for the hour: a screen asks for every building)
  short() {
    const key = game.month + ':' + game.phase + ':' + game.clock + ':' + game.buildings.length;
    if (!run.investShort || run.investShort.key !== key) run.investShort = { key, list: Market.bottlenecks() };
    return run.investShort.list;
  },
  // (round 4 · second pass, G1) a resource is short for a card when the nights named it in INVEST_SHORT_MONTHS of the last 12 months (today counts as one more):
  // the bottleneck line of one day moves with the season — a terminal short in July and not in November made a card jump from 24 M to −1 M and back
  shortYear(pred) {
    const cur = this.short().some(pred) ? 1 : 0, h = ((game.stats && game.stats.shortHist) || []).slice(-(MONTHS_PER_YEAR - 1));
    const hit = (l) => l.some((e) => pred({ res: e[0], term: e[1] || null }));
    if (h.length < INVEST_SHORT_HISTORY) return cur > 0 || h.some(hit);
    return cur + h.filter(hit).length >= INVEST_SHORT_MONTHS;
  },
  // the flights a day of the airlines here that `pred(id, airline)` picks: what a short resource keeps from growing (an airline whose terminal, runway or stand is short adds no flights)
  blocked(pred) {
    let n = 0;
    for (const id of Object.keys(game.airlines)) { const a = game.airlines[id]; if (a.flights > 0 && pred(id, a)) n += a.flights; }
    return n;
  },
  // the airlines that would come only because of a building (`fit(id)`: it gives everything the airline lacks) and the flights a day
  // their offers would bring: the best INVEST_NEWCOMERS of them, grown over a year → { n, flights }
  newcomers(fit) {
    const list = [];
    for (const id of Object.keys(AIRLINES)) {
      if (game.airlines[id] || !Airlines.flies(id) || !fit(id)) continue;
      const k = Airlines.kind(id);
      list.push({ w: k.share * (Airlines.home(id) ? 2 : 1), f: (k.offer[0] + k.offer[1]) / 2 });
    }
    list.sort((a, b) => b.w - a.w);
    return { n: list.length, flights: list.slice(0, INVEST_NEWCOMERS).reduce((s, x) => s + x.f, 0) * INVEST_GROWTH };
  },
  price(type, o) {
    const opt = o || {};
    if (type === 'terminal') return Math.round(TERMINALS[opt.kind || 'dom'][opt.size || 0].price * priceMul());
    // (A2: the runway's price is by length — BUILDINGS.runway.price[len])
    if (type === 'runway') { const P = BUILDINGS.runway.price; return Math.round((typeof P === 'number' ? P * (opt.len || 1800) / 1800 : P[opt.len || 1800] || P[1800]) * priceMul()); }
    return Math.round((BUILDINGS[type] ? BUILDINGS[type].price : 0) * priceMul());
  },
  // the cost a month: the upkeep and the wages of its staff
  cost(type, o, price) {
    const opt = o || {}, wage = WAGE_MONTH * countryDef().wage;
    const staff = type === 'terminal' ? TERMINALS[opt.kind || 'dom'][opt.size || 0].staff : (BUILDINGS[type] && BUILDINGS[type].staff) || 0;
    return price * ((BUILDINGS[type] && BUILDINGS[type].upkeep) || 0) / MONTHS_PER_YEAR + staff * wage + (type === 'terminal' ? this.energy(opt.kind || 'dom', opt.size || 0) : 0);
  },
  // (round 4 · second pass, G1: the card forgot it) a terminal's energy a month by its size (Finance.energyOf: its passengers an hour, the temperature of the year's average month is the month's now)
  energy(kind, size) { return TERMINALS[kind][size].paxHour * ENERGY_PER_PAXHOUR * Finance.energyK() * countryDef().price; },
  // what a building that adds flights lets in (round 4 · B2): { cap (flights a day at most), segs, per (income a flight), newc, short (the
  // resource it adds is named by the bottleneck line now), none (why no airline can use it) } or null for a building with no flights of its own
  lets(type, o) {
    const opt = o || {};
    const only = (id, ok) => { const n = Airlines.needs(id); return n.length > 0 && n.every(ok); };
    switch (type) {
      case 'terminal': {
        const kind = opt.kind || 'dom', T = TERMINALS[kind][opt.size || 0];
        const segs = kind === 'intl' ? ['intl', 'charter'] : kind === 'lcc' ? ['lcc'] : ['dom'];
        const fit = (id) => {
          if (!Airlines.termKind(id) || Terminal.forAirline(id) || Terminal.kindsFor(id).indexOf(kind) < 0) return false;
          if (Airlines.intl(id) && kind !== 'intl') return false;       // (a low-cost terminal has no passport desks until some are bought)
          return Airlines.needs(id).every((n) => n.what === 'terminal' || n.what === 'passport');
        };
        const res = ['counters', 'lanes', 'booths', 'terminal', 'bags'];
        // short: a terminal of this kind lacks desks or space — or the airlines of this kind fly from another kind's terminal that does
        const own = (s) => {
          const t = s.term && run.byId.get(s.term);
          return !!t && res.indexOf(s.res) >= 0 && (t.kind === kind || Object.keys(game.airlines).some((id) => game.airlines[id].term === t.id && Airlines.termKind(id) === kind));
        };
        const newc = this.newcomers(fit), short = this.shortYear(own);
        // the airlines of this kind that sit in a terminal that is short cannot grow there (they move into the new one)
        const stuck = {};
        for (const b of Terminal.list()) if (this.shortYear((s) => s.term === b.id && res.indexOf(s.res) >= 0)) stuck[b.id] = 1;
        const blocked = short ? this.blocked((id, a) => Airlines.termKind(id) === kind && (stuck[a.term] || stuck[a.term2])) : 0;
        const shopFlights = this.blocked((id) => Airlines.termKind(id) === kind);
        return { cap: T.gates * INVEST_TURNS, segs, per: this.perFlightKind(kind), newc, short, blocked, shopFlights, kind,
          dead: !short && !newc.n && !Terminal.list().some((b) => b.kind === kind) };
      }
      case 'standC': case 'standE': case 'standF': {
        const code = type.slice(-1), at = STAND_CODES.indexOf(code);
        const fit = (id) => only(id, (n) => n.what === 'stand' && STAND_CODES.indexOf(n.need) <= at);
        const names = STAND_CODES.slice(0, at + 1).map((c) => 'stand' + c);
        const short = this.shortYear((s) => names.indexOf(s.res) >= 0);
        return { cap: INVEST_TURNS, segs: null, per: this.perFlight(), newc: this.newcomers(fit), short,
          blocked: short ? this.blocked((id, a) => !!AIRCRAFT[a.type] && STAND_CODES.indexOf(AIRCRAFT[a.type].code) >= at) : 0 };
      }
      case 'runway': {
        const len = opt.len || 1800;
        if (!Runways.list().length) return null;
        const fit = (id) => only(id, (n) => n.what === 'runway' && n.need <= len);
        const short = this.shortYear((s) => s.res === 'runway');
        return { cap: RUNWAY_MOVES_HOUR * 9 / 2, segs: null, per: this.perFlight(), newc: this.newcomers(fit), short, blocked: short ? this.blocked(() => true) : 0,
          surpassed: len <= Airlines.longestRunway() };
      }
    }
    return null;
  },
  // the income a month at a traffic (k = 1 the year's average, 2 double)
  income(type, o, k) {
    const opt = o || {}, price = countryDef().price, t = this.traffic();
    const per = this.perFlight(), dep = t.pax * k * DAYS_PER_MONTH;
    const L = this.lets(type, o);
    if (L) {
      const un = this.unservedYear(L.segs || undefined);
      // (round 4 · second pass, G1) the flights a year brings are what can really come: the airlines that come because of it (the offers) and the growth of the airlines a short
      // resource holds back (INVEST_GROWTH − 1 of their flights) — never all the unserved demand of the market at once; double traffic doubles both, and a resource that is not short
      // has no airlines held back, so more traffic alone does not make it pay in a month
      const reach = L.newc.flights + INVEST_BLOCKED * (L.blocked || 0);
      let fl;
      if (L.dead) fl = 0;           // a kind of terminal no airline could use: more traffic does not change it
      else if (k > 1) fl = Math.min(L.cap, un + t.flights * (k - 1), k * reach);
      else fl = Math.min(L.cap, un, reach);
      // the shops of a terminal kind sell more per passenger (TERMINAL_KINDS.shops: 2 for an international terminal, 1 for a domestic one): the airlines of the kind flying here
      // spend that in a new terminal's fresh shops too (the branches measured +2 … +8 M a month for a small international terminal where nothing was short), counted as flights
      if (!L.dead && L.shopFlights > 0) fl += Math.min(L.cap, L.shopFlights * INVEST_SHOPS_SHARE * (TERMINAL_KINDS[L.kind].shops - 1) * k);
      fl = Math.max(0, fl);
      const why = fl > 0 ? null : L.surpassed ? 'surpassed' : L.dead ? 'noAirline' : 'notShort';
      return { flights: fl, income: fl * L.per * DAYS_PER_MONTH, cond: k === 1 && fl > 0 && !L.short, gated: fl <= 0, why, lets: true, k };
    }
    switch (type) {
      case 'runway': return { flights: 0, income: 0 };
      case 'parking': case 'parkingL': {
        const drivers = dep * Market.driverShare() / DAYS_PER_MONTH;
        const cars = Math.min(PARKING_PLACES[type] / PARK_DAYS, Math.max(0, drivers - Market.places() / PARK_DAYS));
        return { flights: 0, income: cars * PARKING_FEE * price * DAYS_PER_MONTH };
      }
      case 'fuel':
        if (game.buildings.some((b) => b.type === 'fuel')) return { flights: 0, income: 0 };
        return { flights: 0, income: t.flights * k * 70 * FUEL_FEE_PER_T * price * DAYS_PER_MONTH };
      case 'hotel': return { flights: 0, income: (HOTEL_RENT + HOTEL_PER_PAX * dep / DAYS_PER_MONTH) * price };
      case 'offices': return { flights: 0, income: OFFICES_RENT * price };
      case 'cargo': return this.cargoIncome();
      case 'busStop': case 'rail': return { flights: 0, income: dep * TRANSIT_SHARE[type] * TICKET_SHARE[type] * price };
      case 'solar': return { flights: 0, income: Math.min(SOLAR_SAVING * price, Finance.energyOf().net) };
    }
    return null;
  },
  // (round 6 · group 6) what a freighter of an airline pays the airport for one flight: the landing (its weight) and the freight (its payload × CARGO_LOAD × CARGO_FEE_PER_T), at the
  // cargo airlines' terminal kind (none: the domestic fees) and the normal charges
  cargoFlight(type) {
    const A = AIRCRAFT[type];
    return A ? Math.round((A.mtow * LANDING_FEE_PER_T + (A.freight || 0) * CARGO_LOAD * CARGO_FEE_PER_T) * countryDef().price) : 0;
  },
  // the airlines a cargo terminal would let in now — those that lack nothing else — best INVEST_NEWCOMERS of them by their weight; the card's income: the forwarders' rent and their flights
  // (the offer's flights, grown over a year) at what a flight of their aircraft pays → { n, ids, flights, fees, income }
  cargoIncome() {
    const price = countryDef().price, list = [];
    for (const id of Object.keys(AIRLINES)) {
      if (AIRLINES[id].kind !== 'cargo' || game.airlines[id] || !Airlines.flies(id)) continue;
      const need = Airlines.needs(id);
      if (need.length !== 1 || need[0].what !== 'cargo') continue;
      const k = Airlines.kind(id), type = Airlines.typeFor(id);
      list.push({ id, w: k.share * (Airlines.home(id) ? 2 : 1), f: (k.offer[0] + k.offer[1]) / 2 * INVEST_GROWTH, fee: this.cargoFlight(type) });
    }
    list.sort((a, b) => b.w - a.w || (a.id < b.id ? -1 : 1));
    const top = list.slice(0, INVEST_NEWCOMERS), flights = top.reduce((s, x) => s + x.f, 0), fees = top.reduce((s, x) => s + x.f * x.fee, 0) * DAYS_PER_MONTH;
    return { flights, income: CARGO_RENT * price + fees, n: list.length, ids: top.map((x) => x.id), fees, cond: fees > 0, gated: !(fees > 0), why: fees > 0 ? null : 'noAirline' };
  },
  // the card of a payback: price, a month's cost, and the income at k × the traffic → { flights, income, cost, profit, months, pays, cond, gated, why }
  // (round 4 · second pass, G1) a building that earns through flights (`inc.lets`) cannot promise more profit than INVEST_EARN_SHARE of what the airport earns a month (× the traffic at double):
  // a small terminal's card said +23 M where the whole airport made 7; and its first year: the income comes by degrees (INVEST_RAMP), the staff and the upkeep from the first day
  at(inc, price, cost) {
    let income = inc.income, flights = inc.flights;
    if (inc.lets && income > 0) {
      const room = Math.max(Loans.earnings() * (inc.k || 1), INVEST_EARN_FLOOR * countryDef().price) * INVEST_EARN_SHARE + cost;
      if (income > room) { flights *= room / income; income = room; }
    }
    const profit = income - cost, months = profit > 0 ? price / profit : Infinity, pays = months <= PAYBACK_NEVER;
    return { flights: Math.round(flights * 10) / 10, income: Math.round(income), cost: Math.round(cost), profit: Math.round(profit),
      first: inc.lets ? Math.round(income * INVEST_RAMP - cost) : null,
      months, pays, cond: pays && flights > 0 && (!!inc.cond || months < INVEST_MIN_MONTHS), gated: !!inc.gated, whyNot: inc.why || null };
  },
  // why a card says it does not pay back
  whyText(now, dbl) {
    if (now.pays) return null;
    if (dbl && dbl.pays) return tr('Pays back only with more traffic');
    if (now.gated) {
      if (now.whyNot === 'surpassed') return tr('Not needed now: a longer runway stands and this one is not full');
      if (now.whyNot === 'noAirline') return tr('No new airline would come: see "Who comes if…" in Airlines');
      return tr('Not short now: it adds no flights until the airport fills up');
    }
    return tr('Never pays back');
  },
  // the whole card
  of(type, o) {
    const price = this.price(type, o), cost = this.cost(type, o, price);
    const at = (k) => { const inc = this.income(type, o, k); return inc ? this.at(inc, price, cost) : null; };
    const now = at(1), dbl = at(2);
    const name = type === 'terminal' ? TERMINALS[(o && o.kind) || 'dom'][(o && o.size) || 0].name : BUILDINGS[type] ? BUILDINGS[type].name : type;
    if (!now) return { type, name, price, income: 0, cost: Math.round(cost), profit: -Math.round(cost), now: null, double: null, need: true, why: tr('Needed, not paid back') };
    return { type, name, price, income: now.income, cost: now.cost, profit: now.profit, now, double: dbl, need: false, why: this.whyText(now, dbl) };
  },
  // what an airline's offer is worth a month (round 4 · B32): for Accept and for the discount (one more flight, fees cut for 2 years): the flights a day, and
  // the income less what the flights cost a month now (the airline's flights by this month's season) and in season (its best month of the year ahead).
  offer(o) {
    const id = o.airline, t = Terminal.forAirline(id), kind = t ? t.b.kind : (Airlines.termKind(id) || 'dom');
    // the fees follow the aircraft: the landing fee its weight, everything else (the passengers, the shops, the parking) its seats — a turboprop pays much less than an A320
    // (round 4 · second pass, G5: before, the weight in tonnes was added to the seats, which made the big national jets worth half of what they bring)
    let ls = 0, all = 0;
    for (const h of game.finance.history.slice(-MONTHS_PER_YEAR)) for (const k of DAY_KINDS) if (h.in[k]) { all += h.in[k]; if (k === 'landing') ls += h.in[k]; }
    ls = all > 0 ? ls / all : 0.2;
    let seats = 0, mtow = 0, nf = 0;
    for (const a of Object.values(game.airlines)) { if (!AIRCRAFT[a.type]) continue; seats += a.flights * AIRCRAFT[a.type].seats; mtow += a.flights * AIRCRAFT[a.type].mtow; nf += a.flights; }
    const typeK = nf > 0 && AIRCRAFT[o.type] ? ls * AIRCRAFT[o.type].mtow / (mtow / nf) + (1 - ls) * AIRCRAFT[o.type].seats / (seats / nf) : 1;
    const per = this.perFlightKind(kind) * typeK, share = this.feeShare();
    let peak = 0;
    for (let i = 0; i < MONTHS_PER_YEAR; i++) peak = Math.max(peak, Airlines.seasonK(id, game.month + i));
    // when the airport is short of what the airline uses (the runway, a stand of its code, its terminal; the nights of the last year, not only today's) its flights may have no
    // room: the figures are cut (INVEST_FULL_SHARE of the flights count) and the discount's extra flight is not counted; with room the airline's flights grow by INVEST_GROWTH over the year
    // (round 9 · 30) what is short is kept (`hits`: { res, term }), so the offer can name it
    let full = false;
    const hits = [];
    try {
      const code = AIRCRAFT[o.type].code;
      full = this.shortYear((s) => {
        const m = s.res === 'runway' || s.res === 'stand' + code || (!!s.term && !!t && s.term === t.b.id);
        if (m && !hits.some((x) => x.res === s.res && x.term === s.term)) hits.push({ res: s.res, term: s.term });
        return m;
      });
    } catch (e) { full = false; }
    const g = full ? INVEST_FULL_SHARE : INVEST_GROWTH;
    const val = (n, disc, k) => Math.max(1, Math.round(n * k * g)) * per * (1 - share * disc) * DAYS_PER_MONTH;
    // (round 6 · group 6) each of the offer's terms (Airlines.terms): the flights a day now and when the deal ends, the money a month now and in season, and the money in all over the first
    // OFFER_HORIZONS months — the airline's flights (with the year's growth) at the airport's income per flight, less the part of the fees the cut takes while the deal runs, plus the flights the deal adds
    // when it ends (none while the airport is short of room for them); `vs` is the difference from full fees at each horizon
    const T = Airlines.terms(o), season = Airlines.seasonK(id), out = {};
    const total = (t, H) => {
      const n = Math.max(1, Math.round(t.flights * g)), add = full ? 0 : t.bonus;
      let s = 0;
      for (let m = 1; m <= H; m++) s += (n * (m <= t.months ? 1 - share * t.cut : 1) + (m > t.months ? add : 0)) * per * DAYS_PER_MONTH;
      return Math.round(s);
    };
    for (const k of Object.keys(T)) {
      const t = T[k], x = { flights: t.flights, after: t.flights + (full ? 0 : t.bonus), cut: t.cut, months: t.months, bonus: full ? 0 : t.bonus,
        now: Math.round(val(t.flights, t.cut, season)), peak: Math.round(val(t.flights, t.cut, peak)), total: {} };
      for (const H of OFFER_HORIZONS) x.total[H] = total(t, H);
      out[k] = x;
    }
    // an offer of an old save (one more flight at once): the extra flight counts only when there is room
    if (T.discount && T.discount.old && full) { out.discount.flights = T.accept.flights; out.discount.now = Math.round(val(T.accept.flights, T.discount.cut, season)); out.discount.peak = Math.round(val(T.accept.flights, T.discount.cut, peak)); }
    for (const k of Object.keys(out)) { out[k].vs = {}; for (const H of OFFER_HORIZONS) out[k].vs[H] = out[k].total[H] - out.accept.total[H]; }
    out.seasonal = peak - season > 0.05; out.full = full; out.shortWhat = full ? hits : [];
    return out;
  },
  // growing terminal b to its next size (round 4 · B34): the price difference (+ EXPAND_EXTRA), the wages and the upkeep the bigger size adds, and
  // what it lets in — only when the terminal is what is short (a desk, a gate row or the space named by the bottleneck line)
  expand(b) {
    if (!b || b.type !== 'terminal' || b.size >= 2) return null;
    const cur = TERMINALS[b.kind][b.size], next = TERMINALS[b.kind][b.size + 1], wage = WAGE_MONTH * countryDef().wage;
    const price = Math.round((next.price - cur.price) * (1 + EXPAND_EXTRA) * priceMul());
    const more = (next.price - cur.price) * priceMul() * BUILDINGS.terminal.upkeep / MONTHS_PER_YEAR + (next.staff - cur.staff) * wage
      + this.energy(b.kind, b.size + 1) - this.energy(b.kind, b.size);
    const res = ['counters', 'lanes', 'booths', 'terminal', 'bags'];
    const here = (s) => s.term === b.id && res.indexOf(s.res) >= 0;
    const short = this.shortYear(here);
    // the airlines at this terminal are held back by it: the flights that a bigger one frees (as for a new building, INVEST_BLOCKED of them)
    const reach = INVEST_BLOCKED * (short ? this.blocked((id, a) => a.term === b.id || a.term2 === b.id) : 0);
    const segs = b.kind === 'intl' ? ['intl', 'charter'] : b.kind === 'lcc' ? ['lcc'] : ['dom'];
    const t = this.traffic();
    const at = (k) => {
      const un = this.unservedYear(segs), room = (next.gates - cur.gates) * INVEST_TURNS;
      const fl = Math.max(0, k > 1 ? Math.min(room, un + t.flights * (k - 1), k * reach) : Math.min(room, un, reach));
      return this.at({ flights: fl, income: fl * this.perFlightKind(b.kind) * DAYS_PER_MONTH, gated: fl <= 0, why: 'notShort', lets: true, k }, price, more);
    };
    const now = at(1), dbl = at(2);
    return { type: 'terminal', name: next.name, price, more: Math.round(more), income: now.income, cost: now.cost, profit: now.profit, now, double: dbl, need: false, why: this.whyText(now, dbl) };
  }
  // (round 7 · Ж) the "3 y 4 mo" / "never" of a payback is fmtMonths(m, true) in core/i18n.js
};
