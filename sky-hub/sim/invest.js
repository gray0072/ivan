'use strict';

// Sky Hub — what an investment pays (SPEC.md › Развитие: «окупаемость»): for a building to be built (a type, a
// terminal's kind and size, a runway's length), the income and the cost it brings a month, the profit, and the months it
// takes to pay back its price at today's traffic and at double; "never" (Infinity, shown in red) when the profit is
// not above zero or the payback is longer than PAYBACK_NEVER. Income is estimated from what the airport earns per
// flight now (the last closed month, or a typical flight before the first one) and the flights it would let come: the
// demand still unserved (sim/market.js), or the flights it serves at double. The buildings that earn nothing by
// themselves (the tower, the fire station, the services' depots) are `need: true`: they are needed, not paid back.
// Systems have their own payback (sim/systems.js Systems.payback). Used by the build cards, the Development screen and
// the bot (tools/policy.js).
//
//   Invest.of('hotel')                       → { type, name, price, income, cost, profit, now, double, need, why }
//   Invest.of('terminal', { kind, size })    now / double: { flights, income, cost, profit, months, pays }
//   Invest.of('runway', { len })

const INVEST_TURNS = 6;          // flights a day a stand or a gate turns at most
const INVEST_FLIGHT = 36000;     // a typical flight's income before the first one (× the price level)

const Invest = {
  // the airport's income per flight now (the day's lines of the last closed month)
  perFlight() {
    const h = game.finance.history[game.finance.history.length - 1], t = People.traffic();
    if (h && t.flights > 0) {
      let s = 0;
      for (const k of DAY_KINDS) if (h.in[k]) s += h.in[k];
      if (s > 0) return s / (t.flights * DAYS_PER_MONTH);
    }
    return INVEST_FLIGHT * countryDef().price;
  },
  // flights a day the unserved demand would fill (of the segments `segs`, all by default)
  unservedFlights(segs) {
    let pax = 0;
    for (const k of segs || ['dom', 'intl', 'lcc', 'charter']) pax += Market.unserved(k);
    return pax / (150 * LOAD_AIM);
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
    return price * ((BUILDINGS[type] && BUILDINGS[type].upkeep) || 0) / MONTHS_PER_YEAR + staff * wage;
  },
  // the income a month at a traffic (k = 1 today, 2 double)
  income(type, o, k) {
    const opt = o || {}, price = countryDef().price, t = People.traffic();
    const per = this.perFlight(), dep = t.pax * k * DAYS_PER_MONTH;
    const more = (cap, segs) => {
      const room = this.unservedFlights(segs) + (k > 1 ? t.flights * (k - 1) : 0);
      const flights = Math.max(0, Math.min(cap, room));
      return { flights, income: flights * per * DAYS_PER_MONTH };
    };
    switch (type) {
      case 'terminal': {
        const T = TERMINALS[opt.kind || 'dom'][opt.size || 0];
        return more(T.gates * INVEST_TURNS, opt.kind === 'intl' ? ['intl', 'charter'] : opt.kind === 'lcc' ? ['lcc'] : ['dom']);
      }
      case 'standC': case 'standE': case 'standF': return more(INVEST_TURNS);
      case 'runway': return more(Runways.list().length ? RUNWAY_MOVES_HOUR * 9 : 0);
      case 'parking': case 'parkingL': {
        const drivers = dep * 0.3 * (1 - Market.transitShare()) / DAYS_PER_MONTH;
        const cars = Math.min(PARKING_PLACES[type] / PARK_DAYS, Math.max(0, drivers - Market.places() / PARK_DAYS));
        return { flights: 0, income: cars * PARKING_FEE * price * DAYS_PER_MONTH };
      }
      case 'fuel':
        if (game.buildings.some((b) => b.type === 'fuel')) return { flights: 0, income: 0 };
        return { flights: 0, income: t.flights * k * 70 * FUEL_FEE_PER_T * price * DAYS_PER_MONTH };
      case 'hotel': return { flights: 0, income: (HOTEL_RENT + HOTEL_PER_PAX * dep / DAYS_PER_MONTH) * price };
      case 'offices': return { flights: 0, income: OFFICES_RENT * price };
      case 'cargo': return { flights: 0, income: CARGO_RENT * price };
      case 'busStop': case 'rail': return { flights: 0, income: dep * TRANSIT_SHARE[type] * TICKET_SHARE[type] * price };
      case 'solar': return { flights: 0, income: Math.min(SOLAR_SAVING * price, Finance.energyOf().net) };
    }
    return null;
  },
  // the whole card
  of(type, o) {
    const price = this.price(type, o), cost = this.cost(type, o, price);
    const at = (k) => {
      const inc = this.income(type, o, k);
      if (!inc) return null;
      const profit = inc.income - cost, months = profit > 0 ? price / profit : Infinity;
      return { flights: Math.round(inc.flights * 10) / 10, income: Math.round(inc.income), cost: Math.round(cost), profit: Math.round(profit),
        months, pays: months <= PAYBACK_NEVER };
    };
    const now = at(1), dbl = at(2);
    const name = type === 'terminal' ? TERMINALS[(o && o.kind) || 'dom'][(o && o.size) || 0].name : BUILDINGS[type] ? BUILDINGS[type].name : type;
    if (!now) return { type, name, price, income: 0, cost: Math.round(cost), profit: -Math.round(cost), now: null, double: null, need: true, why: tr('Needed, not paid back') };
    return { type, name, price, income: now.income, cost: now.cost, profit: now.profit, now, double: dbl, need: false,
      why: now.pays ? null : dbl.pays ? tr('Pays back only with more traffic') : tr('Never pays back') };
  },
  // "3 years 4 months" / "never"
  monthsText(m) {
    if (!isFinite(m) || m > PAYBACK_NEVER) return tr('never');
    const y = Math.floor(m / 12), r = Math.round(m % 12);
    return y ? (r ? tr('{y} y {m} mo', { y, m: r }) : tr('{y} y', { y })) : tr('{m} mo', { m: Math.max(1, r) });
  }
};
