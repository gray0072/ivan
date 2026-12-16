'use strict';

// Sky Hub — the money: every payment and income goes through here by kind (the lines of the books), the monthly
// upkeep of what is built (data/buildings.js `upkeep`, a share of its value a year; paved tiles LAYER_UPKEEP) and the
// staff's wages (WAGE_MONTH × the country's wage level), charged at the night, and the history of months. Session 2
// adds the played day's income and costs (fees, shops, parking, the desks' hours, fines), counted also as the day's
// lines (game.day.inc) so the night can count the rest of the month from them (sim/month.js), small flows booked
// without losing the fractions (flow), the brands' rent and the loan's interest at the night. Session 3 adds the
// people and the systems (sim/people.js, sim/systems.js): the departments' wages and chiefs (teams), IT's wages (it) and
// the systems' licences (licences) at the night, and the one-off lines of the ladder. Session 4 adds the energy of the
// terminals (energy(): by their size and the month's temperature, less the solar fields) at the night, winter (ploughs,
// de-icing fluid), incidents (cyber attacks, bird strikes, airprox investigations), and the income of property (the
// hotel, the offices, the cargo terminal's forwarders), transit (the airport's share of bus and train tickets), special
// flights (VIP, medical) and the owner's grants (sim/asks.js); session 4 · A2: the state's public-service grant to a
// remote site's small airport (pso(): COUNTRIES pso, PSO_GRANT while it flies and is at most PSO_RANK_MAX).
// Used by sim/actions.js, sim/month.js, sim/cheats.js, the session 2 sim, ui/ (the HUD, Finance) and the tools.
//
// Kinds — out: build (buildings, paving, embankment, clearing, bulldozer, desks), land (land, houses), upkeep, wages,
//              desks (agents and screeners by the hour), fines (to airlines: delays, diversions), interest (the loan),
//              repay (the loan paid back); session 3: teams (the departments' wages and chiefs), it (IT's wages),
//              licences (the systems'), systems (bought), hiring (recruiting a team), retraining, severance, drills,
//              training; session 4: energy, winter, incidents; round 2 · T2: promo, campaign (the marketing campaign);
//         in:  refund (demolishing), cheat, landing, pax, security, shops, parking, cargo, fuel, stands (parking at
//              the stand), rent (the brands, a month), loan (money borrowed); session 4: property, transit, special, grant, pso.
// The day's kinds (DAY_KINDS) are what the played day stands for: the night counts the rest of the month from them.

const DAY_KINDS = ['landing', 'pax', 'security', 'shops', 'parking', 'cargo', 'fuel', 'stands', 'desks', 'fines'];
// the lines of income and of costs a month that come from running the airport (for the Finance screen's order)
const FINANCE_IN = ['landing', 'pax', 'security', 'shops', 'parking', 'cargo', 'fuel', 'stands', 'rent', 'property', 'transit',
  'special', 'grant', 'pso', 'refund', 'loan', 'cheat'];
const FINANCE_OUT = ['wages', 'teams', 'it', 'licences', 'service', 'backup', 'repairs', 'upkeep', 'energy', 'desks', 'winter', 'fines', 'incidents', 'interest',
  'repay', 'build', 'land', 'systems', 'hiring', 'retraining', 'severance', 'drills', 'training', 'promo', 'campaign', 'programmes'];
// the lines' English names (pass them through tr())
const FINANCE_NAMES = {
  landing: 'Landing fees', pax: 'Passenger fees', security: 'Security fees', shops: 'Shops and cafés', parking: 'Parking',
  cargo: 'Cargo', fuel: 'Fuel', stands: 'Stand parking', rent: 'Rent from brands', refund: 'Refunds', loan: 'Loan taken',
  cheat: 'Cheats', wages: 'Wages (buildings)', teams: 'Wages (departments)', it: 'IT staff', licences: 'System licences', service: 'Technical service', backup: 'Backup servers', repairs: 'Express repairs',
  upkeep: 'Upkeep', desks: 'Desks open (agents, screeners)', fines: 'Fines to airlines', interest: 'Loan interest',
  repay: 'Loan repaid', build: 'Building', land: 'Land and houses', systems: 'Systems bought', hiring: 'Recruiting',
  retraining: 'Retraining', severance: 'Severance pay', drills: 'Drills', training: 'Training',
  property: 'Hotel, offices, forwarders', transit: 'Bus and train tickets', special: 'VIP and medical flights', grant: "Owner's grants", pso: 'Public service grant',
  energy: 'Energy', winter: 'Ploughs and de-icing', incidents: 'Incidents', promo: 'Promotion', campaign: 'Marketing campaign', programmes: 'Grand programmes'
};

const Finance = {
  spend(kind, amount) {
    amount = Math.round(amount);
    if (!amount) return;
    game.money -= amount;
    const o = game.finance.cur.out;
    o[kind] = (o[kind] || 0) + amount;
    this.dayLine('out', kind, amount);
    GameEvents.emit('money', { money: game.money, delta: -amount, kind });
  },
  earn(kind, amount) {
    amount = Math.round(amount);
    if (!amount) return;
    game.money += amount;
    const o = game.finance.cur.in;
    o[kind] = (o[kind] || 0) + amount;
    this.dayLine('in', kind, amount);
    GameEvents.emit('money', { money: game.money, delta: amount, kind });
  },
  // the played day's own lines (what the night counts the rest of the month from)
  dayLine(side, kind, amount) {
    const d = game.day;
    if (!d || game.phase !== 'day' || DAY_KINDS.indexOf(kind) < 0) return;
    d.inc[side][kind] = (d.inc[side][kind] || 0) + amount;
  },
  // a small flow booked step by step (a shop's takings, the desks' hours): the fractions are kept until a whole unit
  // (in: amount > 0, out: amount < 0); no event
  flow(kind, amount) {
    if (!amount) return;
    const k = (amount > 0 ? 'in:' : 'out:') + kind;
    run.frac[k] = (run.frac[k] || 0) + Math.abs(amount);
    const whole = Math.floor(run.frac[k]);
    if (whole < 1) return;
    run.frac[k] -= whole;
    const side = amount > 0 ? 'in' : 'out', o = game.finance.cur[side];
    game.money += amount > 0 ? whole : -whole;
    o[kind] = (o[kind] || 0) + whole;
    this.dayLine(side, kind, whole);
  },

  // staff of one building now (none while it is first being built; a growing terminal keeps its old size's)
  staff(b) {
    if (!Construction.working(b)) return 0;
    let n = b.type === 'terminal' ? TERMINALS[b.kind][b.build && b.build.from !== undefined ? b.build.from : b.size].staff : (BUILDINGS[b.type].staff || 0);
    const ups = BUILDINGS[b.type].upgrades || {};
    for (const k in b.up || {}) if (ups[k]) n += (ups[k].staff || 0) * b.up[k];
    return n;
  },
  // upkeep of one building a month (none before it first opens)
  upkeep(b) {
    if (!Construction.working(b)) return 0;
    return b.value * (BUILDINGS[b.type].upkeep || 0) / MONTHS_PER_YEAR;
  },
  // what the airport costs a month now: { upkeep, wages, staff, total, lines: { type: { count, upkeep, wages } } } +
  // session 3: teams, it (the departments' and IT's wages with their chiefs), licences, jobs (theirs), people
  // (People.wages(): by department)
  monthly() {
    const lines = {}, wage = WAGE_MONTH * countryDef().wage;
    let upkeep = 0, wages = 0, staff = 0;
    const line = (k) => (lines[k] = lines[k] || { count: 0, upkeep: 0, wages: 0 });
    for (const b of game.buildings) {
      const u = this.upkeep(b), s = this.staff(b), l = line(b.type);
      l.count++; l.upkeep += u; l.wages += s * wage;
      upkeep += u; wages += s * wage; staff += s;
    }
    const tiles = {};
    for (let i = 0; i < game.layer.length; i++) { const v = game.layer[i]; if (v !== L_NONE && v !== L_HIGHWAY) tiles[v] = (tiles[v] || 0) + 1; }
    for (const v in tiles) {
      const type = LAYER_NAMES[v], u = tiles[v] * BUILDINGS[type].price * priceMul() * LAYER_UPKEEP / MONTHS_PER_YEAR, l = line(type);
      l.count += tiles[v]; l.upkeep += u; upkeep += u;
    }
    for (const k in lines) { lines[k].upkeep = Math.round(lines[k].upkeep); lines[k].wages = Math.round(lines[k].wages); }
    const people = People.wages(), licences = Systems.licences(), service = TechService.monthly();   // (round 6 · group 8: the technical service's crew and parts)
    const backup = Redundancy.monthly();   // (round 7 · Л: the backup servers)
    return { upkeep: Math.round(upkeep), wages: Math.round(wages), staff, total: Math.round(upkeep + wages + people.total + licences + service + backup), lines,
      teams: people.teams, it: people.it, licences, service, backup, jobs: people.jobs, people };
  },
  // the terminals' energy a month now (heating below 15 °C, cooling above 20 °C), less the solar fields' (at most the
  // bill): { gross, solar, net }
  // × the energy of a terminal by the month's temperature
  energyK() {
    const temp = Calendar.climate().temp + (WEATHER_SITES[game.site] ? WEATHER_SITES[game.site].temp : 0);
    return 1 + ENERGY_HEAT_K * Math.max(0, 15 - temp) + ENERGY_COOL_K * Math.max(0, temp - 20);
  },
  energyOf() {
    const k = this.energyK();
    let gross = 0;
    for (const b of game.buildings) {
      if (b.type !== 'terminal' || !Construction.working(b)) continue;
      gross += TERMINALS[b.kind][b.build && b.build.from !== undefined ? b.build.from : b.size].paxHour * ENERGY_PER_PAXHOUR;
    }
    gross *= k * countryDef().price;
    const fields = game.buildings.filter((b) => b.type === 'solar' && !b.build).length;
    const solar = Math.min(gross, fields * SOLAR_SAVING * countryDef().price);
    return { gross: Math.round(gross), solar: Math.round(solar), net: Math.round(gross - solar) };
  },
  energy() { return this.energyOf().net; },
  // the public-service grant a month now (0 where the site has none, before the first airline flies, above PSO_RANK_MAX)
  pso() {
    const c = countryDef();
    if (!c.pso || c.pso.indexOf(game.site) < 0 || game.rank > PSO_RANK_MAX || !Airlines.flying().length) return 0;
    return Math.round(PSO_GRANT * c.price);
  },
  // the property's and the transit's income a month (from the month's departing passengers): { hotel, offices, cargo,
  // transit, total }
  propertyOf() {
    const price = countryDef().price, built = (t) => game.buildings.filter((b) => b.type === t && !b.build).length;
    const pm = game.stats.paxMonths || [], dep = (pm.length ? pm[pm.length - 1] : 0) / 2;
    const hotel = built('hotel') ? (built('hotel') * HOTEL_RENT + HOTEL_PER_PAX * dep / DAYS_PER_MONTH) * price : 0;
    const offices = built('offices') * OFFICES_RENT * price;
    const cargo = built('cargo') * CARGO_RENT * price;
    let transit = 0;
    for (const k of Object.keys(TRANSIT_SHARE)) if (built(k)) transit += dep * TRANSIT_SHARE[k] * TICKET_SHARE[k] * price;
    return { hotel: Math.round(hotel), offices: Math.round(offices), cargo: Math.round(cargo), transit: Math.round(transit),
      total: Math.round(hotel + offices + cargo + transit) };
  },
  // the result of running the airport in a month's books `e` ({ in, out }): income less costs without the loan's moves, refunds and cheats and
  // without what was built or bought (round 4 · B34: the Finance screen's "Result of running the airport", the owner's letters, the money's outlook)
  // (round 4 · second pass, G2: without the owner's grants and the state's public-service grant — gifts that end, not what the airport earned: the bank's limit and the Result row
  // counted them, and a loan taken on a grant lost its limit when the grant ended; Debt.outlook counts the recurring public-service grant back in, the money does come)
  ops(e, withPso) { return this.opsParts(e, withPso).ops; },
  // (round 7 · A8) the same result in its parts, for the screens that show them: { income, costs, ops (= income − costs), built (what was built or bought: not in the result),
  // gifts (the owner's and the state's grants, refunds, cheats: not in it), loanIn, loanOut (the loan's moves: neither income nor cost) }. Income − costs = ops by construction,
  // so the night report's lines add up and the Finance screen's "Result of running the airport" is the same number
  opsParts(e, withPso) {
    const skipIn = { loan: 1, refund: 1, cheat: 1, grant: 1, pso: !withPso }, skipOut = { repay: 1, build: 1, land: 1, systems: 1, programmes: 1 };
    const p = { income: 0, costs: 0, ops: 0, built: 0, gifts: 0, loanIn: 0, loanOut: 0 };
    for (const k in e.in || {}) { const v = e.in[k] || 0; if (!skipIn[k]) p.income += v; else if (k === 'loan') p.loanIn += v; else p.gifts += v; }
    for (const k in e.out || {}) { const v = e.out[k] || 0; if (!skipOut[k]) p.costs += v; else if (k === 'repay') p.loanOut += v; else p.built += v; }
    p.ops = p.income - p.costs;
    return p;
  },
  // what the airport earned a month lately: the mean of the last three closed months' income without the money borrowed, refunds,
  // cheats and the owner's grants (the marketing campaign's price)
  earned() {
    const h = game.finance.history.slice(-3);
    if (!h.length) return 0;
    const skip = ['loan', 'refund', 'cheat', 'grant'];
    return h.reduce((s, e) => s + Object.keys(e.in).reduce((t, k) => t + (skip.indexOf(k) < 0 ? e.in[k] : 0), 0), 0) / h.length;
  },
  // the night: the month's upkeep and wages are paid, its books go into the history → the closed month
  closeMonth() {
    const m = this.monthly();
    const p = this.propertyOf();
    this.earn('property', p.hotel + p.offices + p.cargo);
    this.earn('transit', p.transit);
    this.earn('pso', this.pso());
    this.spend('energy', this.energy());
    this.spend('upkeep', m.upkeep);
    this.spend('wages', m.wages);
    this.spend('teams', m.teams);
    this.spend('it', m.it);
    this.spend('licences', m.licences);
    this.spend('service', m.service);
    this.spend('backup', m.backup);
    const cur = game.finance.cur;
    const sum = (o) => Object.values(o).reduce((s, v) => s + v, 0);
    // (round 4 · B3: `flights` — the departures of the month's played day, for the income per flight over a year, sim/invest.js)
    const entry = { month: game.month, in: cur.in, out: cur.out, income: sum(cur.in), spent: sum(cur.out), money: game.money,
      flights: game.people && game.people.traffic ? game.people.traffic.flights : 0, limit: Loans.limit() };
    game.finance.history.push(entry);
    if (game.finance.history.length > FINANCE_HISTORY) game.finance.history.splice(0, game.finance.history.length - FINANCE_HISTORY);
    game.finance.cur = { in: {}, out: {} };
    return entry;
  }
};
