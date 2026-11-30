'use strict';

// Dev Life — sim/garage.js: the 🚗 Garage (spec/life.md › The garage): the cars the hero owns (at most CARS_MAX — the
// second one for a partner living at home who works), buying, selling and swapping them, their upkeep a month (one
// fixed line `car`, its parts by data/cars.js), their value that falls with the years (net worth, the sale), their
// daily effects (a nicer car's Calm and Mood with lifestyle creep, the family car's trips with the kids, the partner's
// calmer mornings, Fitness lost by not walking or cycling) and the way to work by car. Called by sim/home.js (ensure,
// month, mods, the means to work), sim/money.js (worth), the 🏠 tab's Garage view (ui/garage.js), the bot and the
// cheats' typical life (through Home.buyHelper('car') too). Owner: session 8 (group 4: homes and the garage).
// Contract: spec/contracts.md › The state › home (cars).
//
//   Garage.ensure()                   S.home.cars (CONTRACT: new field, []); an old save's helper `car` becomes the
//                                     used small car (its fixed line too)
//   Garage.def(id) → the CARS entry · Garage.cars() → S.home.cars ([{ id, since, paid }]: [0] the hero's, [1] the
//                                     partner's) · Garage.has() → bool (a car: the way to work is by car)
//   Garage.available() → [ids]       the cars of this year (`from`)
//   Garage.price(id) → kr now         its price (2010 money × the price index)
//   Garage.upkeep(id) → { insurance, fuel, service, parking, total }   a month now
//   Garage.value(i) → kr              car i's value now (falls by `fall` a year from the price paid, ≥ CAR_VALUE_MIN)
//   Garage.worth() → kr               every car's value (Money.worth)
//   Garage.showroom() → bool          the whole choice of cars is open (a car owned, or the money for a new small car);
//                                     before it the view shows the way now and one first step (Garage.first())
//   Garage.first() → id               the sensible first car ('used-small')
//   Garage.second() → null | why      a second car can be bought (null) or the English key why not
//   Garage.quote(id, swap?) → { id, price, back, need, have, upkeep, ok, why, seats, fits }   buying car `id` now:
//                                     `back` what the car `swap` (an index) brings when swapped, `need` = price − back
//   Garage.buy(id) → bool · Garage.sell(i) → bool · Garage.swap(i, id) → bool
//   Garage.commute() → { now, car, without, means, other }   the weekday's way to work and classes now (hours, as the
//                                     routine rounds them), by car, and without a car (`other`: walk, bike or transit)
//   Garage.day() → { meter: points }  the cars' daily effects (sim/home.js › mods adds them)
//   Garage.month()                    the upkeep's fixed line, up to the month's prices

const Garage = (() => {
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const byId = {};
  for (const c of CARS) byId[c.id] = c;
  const LIVING = ['living', 'engaged', 'married'];
  const MONTH_H = 24 * 30.44, YEAR_H = 24 * 365.25;
  const year = () => Cal.at(S.hour).y;

  function ensure() {
    const H = S.home;
    if (!Array.isArray(H.cars)) H.cars = [];                                // CONTRACT: new field (the cars owned)
    // an old save: the one car was a helper — it becomes the used small car, bought when the helper was
    const i = Array.isArray(H.helpers) ? H.helpers.indexOf('car') : -1;
    if (i >= 0) {
      H.helpers.splice(i, 1);
      if (!H.cars.length) {
        const since = H.bought && typeof H.bought.car === 'number' ? H.bought.car : S.hour;
        H.cars.push({ id: 'used-small', since, paid: Math.round(byId['used-small'].kr * S.money.priceIndex) });
      }
      H.commute.means = 'car';
      setLine();
    }
  }

  function def(id) { return byId[id] || null; }
  function cars() { if (!S.home.cars) ensure(); return S.home.cars; }
  function hasCar() { return cars().length > 0; }
  function available() { return CARS.filter((c) => year() >= c.from).map((c) => c.id); }
  function price(id) { const c = def(id); return c ? Money.price(c.kr) : 0; }
  function upkeep(id) {
    const c = def(id);
    const u = { insurance: 0, fuel: 0, service: 0, parking: 0, total: 0 };
    if (!c) return u;
    for (const k of ['insurance', 'fuel', 'service', 'parking']) { u[k] = Money.price(c.upkeep[k] || 0); u.total += u[k]; }
    return u;
  }
  function value(i) {
    const r = cars()[i], c = r && def(r.id);
    if (!c) return 0;
    const years = Math.max(0, (S.hour - r.since) / YEAR_H);
    return Math.round(r.paid * Math.max(CAR_VALUE_MIN, Math.pow(1 - c.fall, years)) / 100) * 100;
  }
  function worth() { let v = 0; for (let i = 0; i < cars().length; i++) v += value(i); return v; }
  function liquid() { return S.money.cash + S.money.savings + S.money.fund; }
  function first() { return 'used-small'; }
  function showroom() { return hasCar() || liquid() >= price('new-small'); }

  function partnerDrives() {
    const p = S.people.partner;
    return !!p && LIVING.indexOf(p.stage) >= 0 && !!p.job;
  }
  function second() {
    if (!hasCar()) return 'No car yet';
    if (cars().length >= CARS_MAX) return 'Two cars already';
    if (!partnerDrives()) return 'A second car is for a partner who lives with you and drives to work';
    return null;
  }
  // the people who ride along: the hero, a partner at home, the kids at home
  function riders() { return has(Home, 'size') ? Home.size() : 1; }

  function quote(id, swap) {
    const c = def(id);
    if (!c) return null;
    const p = price(id), back = swap !== undefined && swap !== null && cars()[swap] ? value(swap) : 0;
    const need = Math.max(0, p - back);
    const q = { id, price: p, back, need, have: liquid(), upkeep: upkeep(id), ok: true, why: null, seats: c.seats, fits: c.seats >= riders() };
    if (year() < c.from) { q.ok = false; q.why = 'Not on sale yet'; }
    else if (swap !== undefined && swap !== null && cars()[swap] && cars()[swap].id === id) { q.ok = false; q.why = 'You have this car'; }
    else if ((swap === undefined || swap === null) && hasCar() && second()) { q.ok = false; q.why = second(); }
    else if (q.have < need) { q.ok = false; q.why = 'Not enough money'; }
    return q;
  }

  // cash on the account for a payment: the savings, then the fund move over first
  function gather(kr) {
    for (const acc of ['savings', 'fund']) {
      const short = kr - S.money.cash;
      if (short <= 0) break;
      const t = Math.min(short, S.money[acc]);
      if (t > 0) Money.move(acc, 'cash', t);
    }
    return S.money.cash >= kr;
  }

  // the upkeep of every car as one fixed line (the 💰 tab: "Car: upkeep", its parts under it)
  function setLine() {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === 'car');
    const list = S.home.cars || [];
    if (!list.length) { if (i >= 0) f.splice(i, 1); return; }
    let kr = 0;
    for (const r of list) kr += upkeep(r.id).total;
    const line = { id: 'car', kind: 'car', amount: kr, ref: list.map((r) => r.id).join(',') };
    if (i >= 0) f[i] = line; else f.push(line);
  }
  // the way to work changes: by car, or the district's way when no car is left
  function setMeans() {
    const H = S.home;
    if (hasCar()) H.commute.means = 'car';
    else { const h = has(Home, 'def') ? Home.def() : null; H.commute.means = COMMUTE_MEANS_BY_DIST[h ? h.dist : H.commute.dist] || 'transit'; }
    if (has(Routine, 'fix')) Routine.fix();
    if (has(Clock, 'now')) Clock.now();
  }

  function add(id) {
    const H = S.home;
    H.cars.push({ id, since: S.hour, paid: price(id) });
    if (H.bought) H.bought.car = S.hour;                // a new comfort: lifestyle creep (sim/home.js › mods)
    if (H.cut) delete H.cut.car;
  }

  function buy(id) {
    ensure();
    const q = quote(id);
    if (!q || !q.ok) return false;
    if (!gather(q.price) || !Money.spend('purchase', q.price)) return false;
    add(id);
    setLine();
    setMeans();
    Events.feed('life', 'You bought a car', {});
    return true;
  }

  // a car sold at its value now (the last one: back to walking, the bike or the bus — a cut-back costs Mood a while)
  function sell(i) {
    ensure();
    const H = S.home, r = H.cars[i];
    if (!r) return false;
    const kr = value(i);
    H.cars.splice(i, 1);
    if (kr > 0) Money.add('sale', kr);
    if (!H.cars.length) { if (H.bought) delete H.bought.car; if (H.cut) H.cut.car = S.hour; }
    setLine();
    setMeans();
    Events.feed('life', 'Sold the car for {n}', { n: kr });
    return true;
  }

  // car i sold and car `id` bought in its place: the difference paid
  function swap(i, id) {
    ensure();
    const q = quote(id, i);
    if (!q || !q.ok) return false;
    if (q.need > 0 && !gather(q.need)) return false;
    const H = S.home;
    // (the account holds the difference now, so with the old car's value it holds the price)
    if (q.back > 0) Money.add('sale', q.back);
    if (!Money.spend('purchase', q.price)) return false;
    H.cars.splice(i, 1, { id, since: S.hour, paid: q.price });
    if (H.bought) H.bought.car = S.hour;
    setLine();
    setMeans();
    Events.feed('life', 'Swapped the car: {n} paid on top', { n: q.need });
    return true;
  }

  // the weekday's way to work and classes from the home now: as it is, and by car
  function commute() {
    const p = S.routine.plans.weekday, step = (x) => Math.round(x / ROUTINE_STEP_H) * ROUTINE_STEP_H;
    const base = has(Home, 'commuteBase') ? Home.commuteBase('weekday', p.classes || 0, p.work || 0) : 0;
    const means = S.home.commute.means;
    const h = has(Home, 'def') ? Home.def() : null;
    const other = means === 'car' ? COMMUTE_MEANS_BY_DIST[h ? h.dist : S.home.commute.dist] || 'transit' : means;
    return { now: p.commute || 0, car: step(base * (COMMUTE_MEANS_X.car || 1)), without: step(base * (COMMUTE_MEANS_X[other] || 1)), means, other };
  }

  // the cars' daily effects: each car's own (its Mood fades with lifestyle creep), the second car's calmer mornings
  // for the couple, Fitness lost by driving instead of walking or cycling
  function day() {
    const out = {};
    const put = (m, x) => { if (x) out[m] = (out[m] || 0) + x; };
    const list = cars();
    list.forEach((r, i) => {
      const c = def(r.id);
      if (!c) return;
      const fresh = S.hour - r.since < CREEP_MONTHS * MONTH_H;
      for (const m of Object.keys(c.day || {})) put(m, m === 'mood' && !fresh ? c.day[m] * CREEP_KEEP : c.day[m]);
      if (i === 1) for (const m of Object.keys(CAR_SECOND_DAY)) put(m, CAR_SECOND_DAY[m]);
    });
    if (list.length) put('fitness', CAR_FITNESS_DAY);
    if (!S.people.kids.length) delete out.kids;
    return out;
  }

  function month() { ensure(); setLine(); }

  return { ensure, def, cars, has: hasCar, available, price, upkeep, value, worth, showroom, first, second, quote, buy, sell, swap,
    commute, day, month };
})();
