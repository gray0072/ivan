'use strict';

// Sky Hub — what a building is for, said from the airport's own numbers (playtest round 6 · group 3: "I do not understand the purpose of the bus stops, the
// E stands and many other buildings: show when and why to build one and what it gives now; once it is built, whether I need more"). The static part — why
// and when to build it — is the field `why` of data/buildings.js (and of TERMINAL_KINDS); this file is the live part, read by the build bar's info panel and
// by the building's card (ui/buildinfo.js), and by tools/lacks-check.js. Everything here is what the simulation really does: a number in a line comes
// from the same constant or formula the game runs on (the rents of sim/finance.js, the rates of sim/passengers.js, the payback of sim/invest.js), and a
// building that does nothing says so. No DOM, no sound.
//
//   BuildInfo.of(type, { kind?, len? })  → { built (working ones), queued (being built), now: [line…], more: { need: true | false | null, text } | null,
//                                           cost (a month to run), pays: { months, text } | null }
//   BuildInfo.noMoreIsNeeded(type)       the types of which a second one adds nothing (one bus stop serves every passenger …)
//   BuildInfo.bridge()                   the jet bridge's real effect, in minutes, with the price and the running cost: { saved (a turnaround of a …), … }
//   BuildInfo.carPark(b)                 a car park's income and costs, for its card
//
// A line is a plain string already in the player's language (tr()), the first one the most important.

const BuildInfo = {
  // buildings of a type: working and under construction
  count(type, o) {
    const o2 = o || {};
    const same = (b) => b.type === type && (type !== 'runway' || !o2.len || b.len === o2.len) && (type !== 'terminal' || !o2.kind || b.kind === o2.kind);
    const all = game.buildings.filter(same);
    return { built: all.filter((b) => !b.build).length, queued: all.filter((b) => !!b.build).length };
  },
  // the types of which a second one adds nothing (every one of them is counted once: sim/market.js, sim/finance.js propertyOf, sim/systems.js …)
  ONE_IS_ENOUGH: ['busStop', 'rail', 'cargo', 'deice', 'power', 'towerS'],
  // (round 7 · A5) the params of a building's static `why` (data/buildings.js): the runway lengths and the fire category in it come from
  // data/aircraft.js, never typed into the text (a 777 needs the 3 300 m runway, not 2 500). `{len}` in the text is "2 500 m", unbreakable
  whyParams(type) {
    const len = (id) => tr('{n} m', { n: fmtNum(AIRCRAFT[id].runway) }).replace(/\s/g, '\u00A0');
    if (type === 'standE') return { rwSmall: len('b789'), rwBig: len('b77w'), fire: AIRCRAFT.b789.fire };
    if (type === 'cargo') return { rwC: len('atr72f'), rwE: len('b763f'), rwF: len('b748f') };
    if (type === 'busStop') return { p: Math.round((TRANSIT_ATTRACT.busStop - 1) * 100) };      // (round 7 · Ж, rule 7: the demand it adds, from constants.js)
    // (round 9 · group 2, rule 7) the fire categories a long-haul airline needs, the train's share, a car park's places
    if (type === 'fire') return BuildInfo.wideFire();
    if (type === 'rail') return { p: Math.round(TRANSIT_SHARE.rail * 100) };
    if (PARKING_PLACES[type]) return { n: fmtNum(PARKING_PLACES[type]) };
    return undefined;
  },
  // the fire categories of the widebodies (every long-haul type is one): { a: the lowest, b: the highest }
  wideFire() {
    const f = Object.values(AIRCRAFT).filter((a) => a.code !== 'C' && a.seats > 0).map((a) => a.fire);
    return { a: Math.min(...f), b: Math.max(...f) };
  },
  // a tool's "gives" line in the current language, with its numbers (a car park's places)
  gives(type, text) { return tr(text, PARKING_PLACES[type] ? { n: fmtNum(PARKING_PLACES[type]) } : undefined); },
  // a short list of aircraft names: "A320neo, 737-800, ATR 72-600 and 3 more"
  names(ids, max) {
    const list = ids.map((id) => AIRCRAFT[id].name.replace(/^(Airbus|Boeing|Embraer|Bombardier|De Havilland) /, ''));
    return list.length > max ? list.slice(0, max).join(', ') + ' ' + tr('and {n} more', { n: list.length - max }) : list.join(', ');
  },
  // the aircraft types that need a stand of this code / a runway of this length
  typesByCode(code) { return Object.keys(AIRCRAFT).filter((id) => AIRCRAFT[id].code === code); },
  // the flights a day of the airlines here that fly aircraft for which `pred(aircraft)` holds
  flightsOf(pred) {
    let n = 0;
    for (const id of Airlines.flying()) { const a = AIRCRAFT[game.airlines[id].type]; if (a && pred(a)) n += game.airlines[id].flights; }
    return n;
  },
  // the hours a resource is named short by the bottleneck line now ('' when it is not): "07–09"
  shortHours(pred) {
    try {
      for (const s of Invest.short()) if (pred(s)) return Market.hoursText(s.hours);
    } catch (e) { /* no day yet */ }
    return '';
  },
  money(n) { return fmtMoney(Math.round(n)); },
  // the airport's own take of a month's books of a kind (the last closed month), 0 with none
  lastIn(kind) {
    const h = game.finance.history;
    return h.length && h[h.length - 1].in[kind] ? h[h.length - 1].in[kind] : 0;
  },
  // departing passengers a day: the year's average
  depPax() { return Invest.traffic().pax; },

  // ── the car parks ──
  // { places (this one's), total (all the airport's), cars (a day this one holds: its places ÷ the days a car stays), want (cars a day that want to park),
  //   income (the month: this one's share of what parking brought last month, else the estimate), full (more cars want a place than the parks hold),
  //   upkeep, wages, net }
  carPark(b) {
    const type = b.type, places = PARKING_PLACES[type], total = Market.places(), price = countryDef().price;
    const cars = places / PARK_DAYS, allCars = total / PARK_DAYS;
    const drivers = this.depPax() * Market.driverShare();      // as Invest.income counts it
    const lastAll = this.lastIn('parking');
    const share = total > 0 ? places / total : 1;
    // the estimate when nothing was booked yet: the cars that fit, by the fee
    const est = Math.min(allCars, drivers) * PARKING_FEE * price * DAYS_PER_MONTH * share;
    const income = lastAll > 0 ? lastAll * share : est;
    const upkeep = Finance.upkeep(b) || b.value * BUILDINGS[type].upkeep / MONTHS_PER_YEAR, wages = (BUILDINGS[type].staff || 0) * WAGE_MONTH * countryDef().wage;
    return { places, total, cars, allCars, want: drivers, income, fromBooks: lastAll > 0, full: drivers > allCars, upkeep, wages, net: income - upkeep - wages,
      fee: PARKING_FEE * price };
  },

  // ── the jet bridge ──
  // what a jet bridge really does (sim/turnaround.js: BRIDGE_X on the passengers' times, no stairs, sim/airlines.js: the long-haul carriers' "bridges"
  // need), with numbers: the minutes it saves a turnaround of an A320 and of a 787 with their cabins, its price and what it costs a month
  bridge() {
    const one = (id) => {
      const a = AIRCRAFT[id], load = LOAD_AIM, pax = Math.round(a.seats * load);
      const off = pax * DEBOARD_PER_PAX, board = pax * BOARD_PER_PAX;
      return { name: a.name, pax, saved: (off + board) * (1 - BRIDGE_X), off: off * (1 - BRIDGE_X), board: board * (1 - BRIDGE_X), turn: a.turn };
    };
    const up = BUILDINGS.standC.upgrades.bridge, wage = WAGE_MONTH * countryDef().wage, price = Math.round(up.price * priceMul());
    const cost = price * BUILDINGS.standC.upkeep / MONTHS_PER_YEAR + up.staff * wage;     // (a bought upgrade raises the stand's value, so its upkeep share rises; the bridge's staff are paid on top)
    return { a320: one('a320'), b789: one('b789'), price, month: Math.round(cost), staff: up.staff, wage: Math.round(up.staff * wage), x: BRIDGE_X,
      longhaul: Object.keys(AIRLINES).filter((id) => Airlines.kind(id).bridges).length,
      built: Stands.list().filter((s) => s.bridge).length, contact: Stands.list().filter((s) => s.contact).length };
  },

  // ── the live part, building by building ──
  of(type, o) {
    const opt = o || {}, c = this.count(type, opt), out = { type, built: c.built, queued: c.queued, now: [], more: null, cost: 0, pays: null };
    const L = out.now, M = (n) => this.money(n);
    const price = Invest.price(type, opt);
    out.cost = Math.round(Invest.cost(type, opt, price));
    const yes = (text) => { out.more = { need: true, text }; };
    const no = (text) => { out.more = { need: false, text }; };
    const maybe = (text) => { out.more = { need: null, text }; };
    const built = c.built > 0;
    switch (type) {
      case 'runway': {
        const len = opt.len || 1800, rws = Runways.list();
        const rank = Math.max(0, ...Object.keys(AIRCRAFT).filter((id) => AIRCRAFT[id].runway <= len).map((id) => AIRCRAFT[id].runway));
        const newTypes = Object.keys(AIRCRAFT).filter((id) => AIRCRAFT[id].runway <= len && AIRCRAFT[id].runway > (Airlines.longestRunway() || 0) && !AIRCRAFT[id].cargo);
        L.push(tr('{len} m: aircraft up to {names} can land', { len: fmtNum(len), names: this.names(Object.keys(AIRCRAFT).filter((id) => AIRCRAFT[id].runway === rank && !AIRCRAFT[id].cargo), 4) }));
        if (rws.length) L.push(tr('Your runways carry {n} take-offs and landings an hour together; the longest is {len} m', { n: Math.round(Runways.capacity()), len: fmtNum(Airlines.longestRunway()) }));
        if (rws.length && newTypes.length) L.push(tr('A new kind of aircraft it lets in: {names}', { names: this.names(newTypes, 4) }));
        const h = this.shortHours((s) => s.res === 'runway');
        if (rws.length) { if (h) yes(tr('Yes: the runway is full at {at}: a second runway adds as many take-offs and landings', { at: h })); else no(tr('No: the runway has room at the busy hours')); }
        break;
      }
      case 'taxiway': {
        const stands = game.buildings.filter((b) => STAND_TYPES[b.type] && !b.build), joined = Stands.list().length;
        let tiles = 0;
        for (let i = 0; i < game.layer.length; i++) if (game.layer[i] === L_TAXIWAY) tiles++;
        L.push(tr('{n} taxiway tiles, {k} of {m} stands are joined to a runway', { n: tiles, k: joined, m: stands.length }));
        L.push(tr('A taxiway does not add take-offs and landings: the runway does. It only has to join every stand to a runway, and a plane waits at the runway when it is full'));
        if (stands.length > joined) yes(tr('Yes: {n} stands have no taxiway to a runway: no flight can use them', { n: stands.length - joined }));
        else if (stands.length) no(tr('No: every stand is joined to a runway'));
        break;
      }
      case 'apron': {
        let tiles = 0, free = 0;
        for (let i = 0; i < game.layer.length; i++) if (game.layer[i] === L_APRON) { tiles++; if (!run.occ[i]) free++; }
        const stands = game.buildings.filter((b) => STAND_TYPES[b.type]).length;
        L.push(tr('{n} apron tiles: {k} stands stand on them, {f} tiles are free for more', { n: tiles, k: stands, f: free }));
        if (tiles) { if (free < 2) yes(tr('Yes: almost no free apron is left, a new stand needs apron under it')); else no(tr('No: there is free apron for {n} more tiles of stands', { n: free })); }
        break;
      }
      case 'road': {
        let tiles = 0;
        for (let i = 0; i < game.layer.length; i++) if (game.layer[i] === L_ROAD) tiles++;
        const lacking = game.buildings.filter((b) => !b.build && b.type !== 'runway' && needsWarnings(b.type, b, b.dir, b).some((w) => w === tr('No road') || w === tr('The road does not reach the highway'))).length;
        L.push(tr('{n} road tiles', { n: tiles }));
        if (tiles) { if (lacking) yes(tr('Yes: {n} buildings are not linked to the highway by a road', { n: lacking })); else no(tr('No: every building that needs a road has one')); }
        break;
      }
      case 'fence':
        L.push(tr('A fence has no effect on flights, safety or the passengers in the game yet: it draws the airside border and costs upkeep'));
        break;
      case 'tunnel':
        // (one tile under the ground is its price; each further tile costs TUNNEL_TILE_PRICE more, up to TUNNEL_LEN_MAX)
        L.push(tr('{price} for one tile under the ground, {more} for each further tile, up to {n} tiles', { price: M(tunnelPrice(1)), more: M(TUNNEL_TILE_PRICE * priceMul()), n: TUNNEL_LEN_MAX }));
        L.push(tr('A road joins it only at its ends. The tiles between the ends stay free: a taxiway, an apron or a runway can go over them'));
        if (built) L.push(tr('Your road tunnels: {n}', { n: c.built }));
        break;
      case 'standC': case 'standE': case 'standF': {
        const code = type.slice(-1), at = STAND_CODES.indexOf(code), sc = Stands.counts();
        const types = this.typesByCode(code).filter((id) => !AIRCRAFT[id].cargo);
        L.push(tr('A stand of code {code} parks: {names}', { code, names: this.names(types, 5) + (at < 2 ? ' ' + tr('(and the smaller ones)') : '') }));
        L.push(at >= 1 ? tr('A jet bridge on it (an upgrade of its card, {price}) boards and unloads faster; the long-haul airlines need one on an E or F stand', { price: M(BUILDINGS.standC.upgrades.bridge.price * priceMul()) }) : tr('A jet bridge on it (an upgrade of its card, {price}) boards and unloads faster', { price: M(BUILDINGS.standC.upgrades.bridge.price * priceMul()) }));
        const fl = this.flightsOf((a) => a.code === code);
        // (round 9 · 27) the stands built, as the panel's "built" count; how many work when fewer do (no taxiway to a runway yet)
        const bc = { C: 0, E: 0, F: 0 };
        for (const b of game.buildings) if (STAND_TYPES[b.type] && Construction.working(b)) bc[b.type.slice(-1)]++;
        L.push(tr('Your stands: {c} C · {e} E · {f} F. Flights a day of aircraft of code {code} here: {n}', { c: bc.C, e: bc.E, f: bc.F, code, n: fl }));
        const work = sc.C + sc.E + sc.F, all = bc.C + bc.E + bc.F;
        if (work < all) L.push(tr('Working now: {n} of {m} (a stand works once a taxiway joins it to a runway)', { n: work, m: all }));
        const names = STAND_CODES.slice(0, at + 1).map((x) => 'stand' + x);
        const h = this.shortHours((s) => names.indexOf(s.res) >= 0);
        if (h) yes(tr('Yes: stands are short at {at}', { at: h }));
        else if (built) no(tr('No: the stands are enough at the busy hours'));
        else {
          const L2 = Invest.lets(type);
          maybe(L2 && L2.newc && L2.newc.n ? tr('{n} more airlines could come with a stand like this (Airlines, "Who comes if…")', { n: L2.newc.n }) : tr('Build it when an airline with such aircraft asks for it, or when the stands are short'));
        }
        break;
      }
      case 'towerS': case 'towerL': {
        const rws = Runways.list().length, base = RUNWAY_MOVES_HOUR;
        if (type === 'towerS') {
          L.push(tr('No flights without a tower: it clears {n} take-offs and landings an hour on each runway', { n: base }));
          if (built || c.queued) no(tr('No: one tower serves the whole airport; a large one adds take-offs and landings')); else yes(tr('Yes: nothing flies without it'));
        } else {
          const have = Runways.capacity(), after = have * (game.buildings.some((b) => b.type === 'towerL' && !b.build) ? 1 : TOWER_L_X);
          L.push(tr('Take-offs and landings an hour on each runway × {x}: from {a} to {b}', { x: TOWER_L_X, a: base, b: Math.round(base * TOWER_L_X) }));
          if (rws && !built) L.push(tr('With your {n} runways: from {a} to {b} take-offs and landings an hour', { n: rws, a: Math.round(have), b: Math.round(after) }));
          const h = this.shortHours((s) => s.res === 'runway');
          if (built) no(tr('No: one large tower works for every runway'));
          else if (h) yes(tr('Yes: the runway is full at {at}; a large tower adds half as much again before you need a second runway', { at: h }));
          else maybe(tr('Not now: the runway has room. Build it when the runway is full at the busy hours'));
        }
        break;
      }
      case 'fire': {
        const cat = fireCategory(), need = Meters.fireNeed(), max = FIRE_CATEGORY_BASE + BUILDINGS.fire.upgrades.trucks.max;
        if (need > 0) L.push(tr('Fire category {n} now (a station gives {b}, each truck +1, up to {m}); your biggest aircraft needs {k}', { n: cat, b: FIRE_CATEGORY_BASE, m: max, k: need }));
        else L.push(tr('Fire category {n} now (a station gives {b}, each truck +1, up to {m})', { n: cat, b: FIRE_CATEGORY_BASE, m: max }));
        // (round 9 · 26) a station still built counts: no "nothing flies without" and no trucks counted from category 0
        if (!built && c.queued) no(tr('No: one is being built; it gives category {n}', { n: FIRE_CATEGORY_BASE }));
        else if (cat >= need) no(tr('No: the category is enough for the aircraft that fly here; a long-haul airline needs {a} or {b}', BuildInfo.wideFire()));
        else yes(tr('Yes: {n} more trucks would reach category {k}', { n: need - cat, k: need }));
        if (!built && !c.queued) out.more = { need: true, text: tr('Yes: nothing flies without a fire station') };
        break;
      }
      case 'fuel': {
        const i = Turnaround.fuelInfo();
        if (i.farm) {
          L.push(tr('{n} fuel trucks: every refuelling by them pays you {fee} per {type}', { n: i.trucks, fee: M(AIRCRAFT.a320.mtow * FUEL_FEE_PER_T * countryDef().price), type: AIRCRAFT.a320.name }));
          if (i.last) L.push(tr('Last month the supplier\'s truck took {n} refuellings a day: the fee you missed is {money} a month', { n: fmtNum(Math.round(i.lostPerDay)), money: M(i.earn) }));
          if (i.canBuy && i.earn > 0) yes(tr('Yes: another truck costs {price} and earns up to {earn} a month', { price: M(i.price), earn: M(i.earn) })); else no(tr('No: your trucks do all the refuelling'));
        } else {
          L.push(tr('Without a farm the supplier\'s own truck refuels every plane, and the airport earns no fuel fee'));
          if (i.earn > 0) L.push(tr('The fee you miss now: about {money} a month', { money: M(i.earn) }));
        }
        break;
      }
      case 'snowDepot': {
        const d = game.buildings.find((b) => b.type === 'snowDepot' && !b.build), pl = d ? (d.up && d.up.ploughs) || 0 : 0;
        L.push(tr('Clears a {len} runway in {a} min for {p} a time; a contractor does it in {b} min for {q}', { len: tr('{n} m', { n: fmtNum(RUNWAY_LENGTHS[0]) }), a: Math.round(PLOUGH_MIN / (1 + PLOUGH_PER * pl)), p: M(PLOUGH_COST * countryDef().price), b: PLOUGH_HIRED_MIN, q: M(PLOUGH_HIRED_COST * countryDef().price) }));
        if (built) { if (pl < 2) maybe(tr('A second plough makes the snow risk count as fixed and clears faster')); else no(tr('No: the ploughs are enough')); }
        break;
      }
      case 'deice': {
        L.push(tr('De-icing takes {a} min a plane at the pad on the way out instead of {b} min at the stand', { a: DEICE_PAD_MIN, b: DEICE_STAND_MIN }));
        if (built) no(tr('No: one pad serves every departure'));
        break;
      }
      case 'bagHall': case 'bagSystem': {
        const rate = type === 'bagHall' ? BAG_RATE_HALL : BAG_RATE_SYSTEM;
        L.push(tr('Sorts {n} bags a minute for the terminals (a terminal sorts {m} itself)', { n: rate, m: BAG_RATE_TERMINAL }));
        if (type === 'bagSystem') L.push(tr('That is {n} baggage halls in one; it has no other effect (no fewer handlers, no fewer lost bags)', { n: Math.round(BAG_RATE_SYSTEM / BAG_RATE_HALL) }));
        const h = this.shortHours((s) => s.res === 'bags');
        if (h) yes(tr('Yes: baggage is short at {at}', { at: h })); else if (Terminal.list().length) no(tr('No: baggage is sorted in time at the busy hours'));
        break;
      }
      case 'power':
        L.push(tr('A power cut (about {p} % chance a month) takes every system down for {m} min and halves the counters and lanes; with this station nothing happens', { p: Math.round(POWER_CUT_CHANCE * 100), m: POWER_CUT_MIN }));
        if (built) no(tr('No: one station covers the whole airport'));
        break;
      case 'solar': {
        const e = Finance.energyOf(), fields = this.count('solar').built, save = SOLAR_SAVING * countryDef().price;
        L.push(tr('Saves {a} a month of the terminals\' energy bill (it is {b} a month now); Green +{g} points, three fields count at most', { a: M(save), b: M(e.gross), g: GREEN_SOLAR }));
        if (built) { if (fields < 3 && e.net > 0) maybe(tr('A little: {n} more would still cut the bill ({m} left to pay)', { n: Math.min(3 - fields, Math.ceil(e.net / save)), m: M(e.net) })); else no(tr('No: the bill is covered or three fields count already')); }
        break;
      }
      case 'parking': case 'parkingL': {
        const cp = this.carPark({ type, value: price, build: null }), tot = Market.places();
        L.push(tr('{n} places: up to {cars} cars a day (a car stays {d} days), {fee} a car', { n: fmtNum(cp.places), cars: Math.round(cp.cars), d: PARK_DAYS, fee: M(cp.fee) }));
        L.push(tr('Cars that want to park: about {n} a day; all your car parks together hold {m}', { n: Math.round(cp.want), m: Math.round(tot / PARK_DAYS) }));
        if (!Terminal.list().length) { maybe(tr('Build it with the first terminal: the passengers who drive need somewhere to leave the car')); break; }
        if (built || tot) { if (cp.full) yes(tr('Yes: more cars want a place than the car parks hold; another would earn up to {money} a month', { money: M(Math.min(cp.cars, cp.want - tot / PARK_DAYS) * cp.fee * DAYS_PER_MONTH) })); else no(tr('No: the places are enough, about {p} % are used', { p: Math.round(cp.want / Math.max(1, tot / PARK_DAYS) * 100) })); }
        break;
      }
      case 'busStop': case 'rail': {
        const share = TRANSIT_SHARE[type], pax = this.depPax() * share, income = this.depPax() * DAYS_PER_MONTH * share * TICKET_SHARE[type] * countryDef().price;
        L.push(tr('{p} % of the departing passengers come by {how}: about {n} a day, and {t} of each ticket is yours: {money} a month', { p: Math.round(share * 100), how: type === 'busStop' ? tr('bus') : tr('train'), n: Math.round(pax), t: M(TICKET_SHARE[type] * countryDef().price), money: M(income) }));
        L.push(tr('Fewer cars: Neighbours +{n}, Green +{g}, demand × {x}', { n: NEIGH_TRANSIT[type], g: GREEN_TRANSIT[type], x: TRANSIT_ATTRACT[type] }));
        if (built) no(tr('No: one is enough for the whole airport; a second adds nothing')); else if (!Terminal.list().length) maybe(tr('Build it once passengers fly: it earns from their tickets'));
        break;
      }
      case 'cargo': {
        const cargoAl = Object.keys(game.airlines).filter((id) => AIRLINES[id].kind === 'cargo'), flying = cargoAl.filter((id) => game.airlines[id].flights > 0);
        L.push(tr('Rent from the forwarders: {money} a month. Cargo airlines can come only with it: they pay {fee} a tonne of freight', { money: M(CARGO_RENT * countryDef().price), fee: M(CARGO_FEE_PER_T * countryDef().price) }));
        // (round 6 · group 6) what a freighter pays for one flight, by size, and which cargo airlines could come once it stands, or what stops each of them
        const fr = ['atr72f', 'b738f', 'b763f', 'b748f'].filter((t) => AIRCRAFT[t]).map((t) => AIRCRAFT[t].name.replace(/^Boeing /, '') + ' ' + M(Invest.cargoFlight(t)));
        L.push(tr('A freighter pays for one flight: {list}', { list: fr.join(', ') }));
        const ci = Invest.cargoIncome();
        if (!built) L.push(ci.n ? tr('Cargo airlines that could come at once: {n}, {names}', { n: ci.n, names: ci.ids.map((id) => Airlines.label(id)).join(', ') }) : tr('No cargo airline could come yet; each one says what it lacks in Airlines, "Who comes if…"'));
        // the cargo airlines that wait for something else as well: what it is (the bigger freighters come as the runway, the stand and the fire category grow)
        if (!built && ci.n) {
          const rest = Object.keys(AIRLINES).filter((id) => AIRLINES[id].kind === 'cargo' && !game.airlines[id] && Airlines.flies(id) && ci.ids.indexOf(id) < 0 && Airlines.needs(id).some((x) => x.what !== 'cargo'))
            .map((id) => ({ id, b: Airlines.blockers(id).filter((x) => x.what !== 'cargo') })).sort((a, b) => a.b.length - b.b.length).slice(0, 2);
          if (rest.length) L.push(tr('Others come later: {list}', { list: rest.map((x) => Airlines.label(x.id) + ' (' + x.b.map((y) => y.text.replace(/^Needs /, '')).join(', ') + ')').join('; ') }));
        }
        if (!built && !ci.n) {
          const first = Object.keys(AIRLINES).filter((id) => AIRLINES[id].kind === 'cargo' && !game.airlines[id] && Airlines.flies(id)).map((id) => ({ id, b: Airlines.blockers(id).filter((x) => x.what !== 'cargo') })).sort((a, b) => a.b.length - b.b.length)[0];
          if (first && first.b.length) L.push(Airlines.label(first.id) + ': ' + first.b.map((x) => x.text).join('. '));
        }
        if (built) L.push(flying.length ? tr('{n} cargo airlines fly here now; last month\'s freight fees: {money}', { n: flying.length, money: M(this.lastIn('cargo')) }) : tr('No cargo airline flies here yet: accept one when it offers (Airlines)'));
        if (built) no(tr('No: one terminal serves every cargo airline; a second only adds rent, less than its running cost')); else maybe(tr('Build it for the cargo airlines; its rent alone does not cover what it costs to run'));
        break;
      }
      case 'hotel': {
        const dep = this.depPax(), per = HOTEL_PER_PAX * dep * countryDef().price;
        L.push(tr('Rent {a} a month, and {b} a day for every departing passenger: about {c} a month now', { a: M(HOTEL_RENT * countryDef().price), b: M(HOTEL_PER_PAX * countryDef().price), c: M(HOTEL_RENT * countryDef().price + per) }));
        if (built) no(tr('A second hotel adds only its rent {a} a month, not the passengers\' part', { a: M(HOTEL_RENT * countryDef().price) }));
        break;
      }
      case 'offices':
        L.push(tr('Rent {a} a month, nothing else: it brings no passengers and no flights', { a: M(OFFICES_RENT * countryDef().price) }));
        if (built) maybe(tr('Another block adds the same rent and nothing else: only worth it with spare money'));
        break;
      case 'terminal': {
        const kind = opt.kind || 'dom', un = Market.unservedByKind()[kind] || 0, have = Terminal.list().filter((b) => b.kind === kind);
        // (round 7 · Д+Е: "10 700 want to fly" beside "Needed? No") the passengers no seat is flown for wait for flights when the halls are not full: a new terminal
        // would not take them, so the line says which it is
        const unN = fmtNum(Math.round(un / 100) * 100);
        if (have.length) {
          const worst = have.reduce((w, b) => { const l = Market.terminalLoad(b); return !w || l.ratio > w.l.ratio ? { b, l } : w; }, null);
          L.push(tr('You have {n} of this kind; the fullest is at {p} % of its capacity at the busy hour', { n: have.length, p: Math.round(worst.l.ratio * 100) }));
          // (final pass: "Yes: it is too small: expand it or build another" while one of the kind stood empty) the verdict names the terminal and its real way out,
          // the card's (Market.terminalBest): another of the kind with room → not now; its own expansion or refit → that first; else yes
          const room = Market.terminalRoom(kind, worst.b), best = worst.l.state === 'bad' ? Market.terminalBest(worst.b, worst.l) : null;
          if (worst.l.state === 'bad' && room) no(tr('Not now: {room}', { room: Market.roomText(room) }));
          else if (worst.l.state === 'bad') {
            if (un >= SEG_UNSERVED_MIN) L.push(tr('Passengers a day who want to fly from a terminal of this kind and cannot now: {n}', { n: unN }));
            const p = Math.round(worst.l.ratio * 100), name = bTitle(worst.b);
            const way = !best ? '' : best.kind === 'expand' ? tr('expand it to {size} ({price})', { size: trIn('size', TERMINAL_SIZE_NAMES[worst.b.size + 1]).toLowerCase(), price: M(best.cost) })
              : best.kind === 'refit' ? tr('refit it for +{p} % capacity ({price})', { p: Math.round(REFIT_K * 100), price: M(best.cost) })
                : best.kind === 'desks' ? { counters: tr('more counters'), lanes: tr('more lanes'), booths: tr('more booths') }[best.res] : '';
            if (way) maybe(tr('Maybe: {name} is full ({p} % at the busy hour), but its card has a cheaper way: {way}', { name, p, way }));
            else yes(tr('Yes: {name} is full ({p} % at the busy hour) and cannot grow more now', { name, p }));
          } else if (un >= SEG_UNSERVED_MIN) no(tr('No: the halls are not full: {n} a day wait for flights, not for room', { n: unN }));
          else no(tr('Not yet: the one you have is not full'));
        } else L.push(tr('Passengers a day who want to fly from a terminal of this kind and cannot now: {n}', { n: unN }));
        break;
      }
      case 'buyLand':
        L.push(tr('A tile costs {money} here; you own {n} tiles', { money: M(curSite().landPrice * countryDef().price), n: fmtNum(game.owned.reduce((s, v) => s + (v ? 1 : 0), 0)) }));
        break;
      case 'buyHouses': {
        // (round 7 · К) any house can be bought; what it gives: the land, and Neighbours only for the houses under the noise
        const nb = Meters.neighboursTarget(), lo = curSite().landPrice * countryDef().price * HOUSE_BUY_MUL;
        L.push(tr('Gives: the land becomes yours and the people move away; Neighbours rises only for houses under the noise'));
        L.push(tr('A house tile costs {a} to {b}, by how built up it is', { a: M(lo * 0.5), b: M(lo * 1.5) }));
        if (nb.noise >= METER_PART_MIN) L.push(tr('About {n} houses are under the noise of your runways now', { n: fmtNum(nb.houses * 10) }));
        if (nb.noise >= HOUSES_YES_PTS) {
          yes(tr('Yes: the noise over houses takes {n} Neighbours point: buy the red ones on the map|Yes: the noise over houses takes {n} Neighbours points: buy the red ones on the map', { n: Math.round(nb.noise) }));
        } else if (nb.noise >= METER_PART_MIN) maybe(tr('Not much now: the noise over houses takes only {n} Neighbours point|Not much now: the noise over houses takes only {n} Neighbours points', { n: Math.round(nb.noise) }));
        else maybe(tr('Only when the town stands where you want to build: no noise over houses costs you points now'));
        break;
      }
      case 'reclaim':
        L.push(tr('A tile of new ground costs {money}, and the water next to your land is the only place it can go', { money: M(RECLAIM_PRICE * priceMul()) }));
        break;
      case 'levelHills': {
        // (round 6 · group 7) the hills on the map, what a tile costs, and what the hills under the runways' approaches take now
        let all = 0, mine = 0;
        for (let i = 0; i < game.terrain.length; i++) if (game.terrain[i] === T_HILL) { all++; if (game.owned[i]) mine++; }
        L.push(tr('Hills on the map: {n} tiles, {m} of them on your land; a mountain is never levelled', { n: fmtNum(all), m: fmtNum(mine) }));
        L.push(tr('A hill tile costs {a} to {b} (more in the middle of a ridge), and the land under it if it is not yours', { a: M(HILLS_PRICE * priceMul()), b: M(HILLS_PRICE * priceMul() * (1 + HILLS_DEEP_K)) }));
        let worst = null;
        for (const b of Runways.list()) {
          const z = runwayZones(b.axis, b.x, b.y, RUNWAY_TILES[b.len]);
          let hill = 0, mount = 0;
          for (const [x, y] of z.approach) { if (!inMap(x, y)) continue; const t = game.terrain[idx(x, y)]; if (t === T_HILL) hill++; else if (t === T_MOUNTAIN) mount++; }
          if (!hill) continue;
          const now = Runways.movesHour(b), after = now * runwayHillsK(mount) / runwayHillsK(hill + mount);
          if (!worst || after - now > worst.after - worst.now) worst = { b, hill, now, after };
        }
        if (worst) {
          L.push(tr('{name}: {n} hill tiles under its approaches slow it to {now} take-offs and landings an hour; levelled, {after}', { name: Runways.label(worst.b), n: worst.hill, now: Math.round(worst.now), after: Math.round(worst.after) }));
          yes(tr('Yes, hills are under your approaches: drag the tool over them (the tiles are lit while you do)'));
        } else if (all) maybe(tr('Only when a hill is in your way: a runway or a terminal that does not fit, or a longer runway that stops at a ridge'));
        else no(tr('No: there are no hills on this map'));
        break;
      }
      default: break;
    }
    // what it pays back (a building with an income)
    try {
      if (['parking', 'parkingL', 'busStop', 'rail', 'cargo', 'hotel', 'offices', 'solar', 'fuel', 'standC', 'standE', 'standF', 'terminal', 'runway'].indexOf(type) >= 0) {
        const iv = Invest.of(type, opt);
        if (iv && iv.now) {
          // a payback longer than PAYBACK_NEVER months is "never" on the Development screen; here the real figure is said when the building does earn more than it costs
          const slow = !iv.now.pays && iv.profit > 0 && isFinite(iv.now.months);
          out.pays = { months: iv.now.months, pays: iv.now.pays, text: iv.now.pays ? tr('Pays back in {t}', { t: fmtMonths(iv.now.months, true) }) : slow ? tr('Leaves {money} a month after its running costs: the price comes back only in about {n} years', { money: M(iv.profit), n: Math.round(iv.now.months / 12) }) : (iv.why || tr('Never pays back')), income: iv.income, profit: iv.profit };
        }
      }
    } catch (e) { out.pays = null; }
    // (round 9 · 25) a part of the first airport (the "Open the airport" ask: CONST first ask's tools) pays nothing by itself
    // before the airport works: it is needed, not an investment
    if (FIRST_PARTS.indexOf(type) >= 0 && game.rank <= 1 && !game.buildings.some((b) => b.type === type && Construction.working(b)) && !Market.works().ok) {
      out.pays = { months: Infinity, pays: true, need: true, text: tr('Needed to open the airport') };
    }
    return out;
  }
};
