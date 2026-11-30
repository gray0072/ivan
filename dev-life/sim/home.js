'use strict';

// Dev Life — sim/home.js: homes and moving (renting, buying with a down payment and a mortgage, selling), the commute,
// the chores, comfort and furniture, food and coffee, the helpers that money buys time with, lifestyle creep, the
// mortgage's monthly interest and paying back, and the home's "never lost" (a cheaper home when money is tight). Used
// by sim/routine.js (commuteHours, choresHours), sim/money.js (rent), sim/meters.js (mods: the household's daily
// effects and Focus — the home's, the furniture's, the helpers', the pet's, the body's ailments'), sim/clock.js (day,
// month), sim/people.js (the cards' home actions), the 🏠 Life tab (S4·D) and the bot. Owner: session 4 · track A
// (life sim). Contract: spec/contracts.md › The state › home, Money, mods.
//
//   Home.def(id?) → the HOMES entry (the current home without an id)
//   Home.available() → [home ids]     homes open now (by year and `needs`), the current one left out
//   Home.quote(id, keep?) → { id, kind: 'rent' | 'buy' | 'own', rent, price, down, fee, loan, rate, monthly, need, have,
//                                     ok, comfy, why, bank: { interest, back, years, income, load, max, ok } | null,
//                                     cash }
//                                     what a move costs now: `need` kr up front (down payment, the deed's fee, the van),
//                                     `have` the money there is (with what selling the own home brings, unless `keep`),
//                                     `monthly` the home's cost a month, `cash` the money is there, `ok` it is and (to
//                                     buy) the bank lends, `comfy` and BUY_BUFFER_MONTHS of costs stay; `why` an English
//                                     key. To buy, `bank`: the loan's month (interest + paying back), the years to pay it
//                                     back at that pace, the household's pay after tax, the homes' month after the move
//                                     (`load`: this one's and the loans kept) against MORTGAGE_INCOME_SHARE of the pay.
//                                     'own': a home the hero owns and does not live in (moving back costs the van only)
//   Home.move(id, again?, keep?, forced?) → bool   moves (pays, takes the mortgage); the own home left is sold (its part
//                                     of the loan paid off) unless `keep` — then it stays the hero's, with its bills,
//                                     until Home.sell; `forced` moves without the money for the van (the bank's sale);
//                                     emits `move` { home } and the 'move' hook
//   Home.repayQuote(kr) → { pay, owed, principal, monthly, left, left0, closes } | null · Home.repay(kr) → bool
//                                     the mortgage paid back early from the account (the 💰 tab), one way only: the
//                                     missed payments first, then the loan; the monthly paying back stays the same
//                                     (MORTGAGE_AMORT_YEAR of the loans taken), so the interest falls and it ends
//                                     sooner (`left` months instead of `left0`); the last part closes the mortgage
//   Home.missed(kr)                   a mortgage payment the money could not cover (sim/money.js › openMonth): the bank
//                                     waits BANK_GRACE_MONTHS with a letter a month (cards bank-warning, bank-last),
//                                     then sells the home lived in with FORCED_SALE_SHARE off (card bank-sale) and the
//                                     hero rents the cheapest home that fits — S.home.bank { owed, since, warned }
//   Home.owns(id) → bool · Home.kept() → [{ id, since, paid, loan }]   the homes owned and not lived in
//   Home.saleQuote(id) → { price, fee, debt, net } · Home.sell(id) → bool   selling a home owned and not lived in at
//                                     the year's market price (Home.value) less SELL_COST_SHARE and its part of the loan
//   Home.homesValue() → kr            every owned home's market value (Money.worth)
//   Home.monthlyNow() → kr            the current home's cost a month (the rent, or the fee and its part of the loan)
//   Home.commuteAt(id) → h            the weekday's commute (as the routine counts it) from that home, by the means
//                                     the hero would use there (the car if there is one), to the job and classes now
//   Home.commuteWeek(job) → h         a job's commute a week from the home now, by the means now (Offers.commuteWeek)
//   Home.comfortAt(id) → 0..100       the home's comfort with the furniture that would come along
//   Home.pick(purpose) → id | null    the home the sim would choose: 'cheaper' | 'bigger' | 'couple' | 'buy' | 'leave'
//                                     (a place of one's own) | 'again' (the same kind, the landlord sells)
//   Home.act(what)                    a card's home action (sim/people.js passes S.flags.doHome): a home id or a purpose
//   Home.income() → kr                the household's money a month for a home (the job, the partner, the student's)
//   Home.rent() → kr                  the rent a month now (0 when owned: the mortgage and the fee are their own lines)
//   Home.commuteHours(kind, classes, work, id?) → h   there and back a day (sim/routine.js rounds it); `id` another
//                                     home (the means the hero would use there)
//   Home.choresHours(kind) → h        chores & meals a day by the household, the food, the pet, the helpers
//   Home.mods() → { day: { meter: points }, focus, noise }   the household's effects (sim/meters.js sums them)
//   Home.size() → people living at home · Home.fits(id?) → bool
//   Home.buyHelper(id) / Home.dropHelper(id) → bool   HOME_HELPERS: dishwasher, robot-vacuum, cleaner, home-robot, car
//   Home.buyFurniture(id, paid?) → bool   HOME_FURNITURE (paid: false — a card took the money)
//   Home.setMeans(means) → bool       the way to work until the next move ('transit' after a stolen bike: fx commute)
//   Home.setFood({ fast, cook, canteen, delivery }) → bool · Home.setCoffee('none' | 'instant' | 'machine') → bool
//   Home.value(id?) → kr              what the own home (or the owned home `id`) would sell for now (0 when not owned)
//   Home.rate(year?) → the mortgage's interest a year by the history (MORTGAGE_RATE)
//   Home.flags()                      the cards' flags for the home: landlordSells, dishwasher, robotVacuum (sim/people.js)
//   Home.day() / Home.month()         the clock (sim/clock.js)
//
// New fields (// CONTRACT: added by Home.ensure(), for the integrator to move into State.newLife): S.home.bought
// { id: hour } (furniture and helpers bought: lifestyle creep), S.home.cut { id: hour } (helpers cut back),
// S.home.tightDays (days money was tight, net, for the cheaper-home card), S.home.mustMove { from, by }; S.money.mortgage gets
// { loan0, rate0, since, price } besides the contract's { principal, rate, monthly, left, home }.
// S.home.owned [{ id, since, paid, loan }]: every home the hero owns, the one lived in (when bought) and the ones kept —
// `paid` the price paid, `loan` the loan taken for it (kr at buying). The mortgage is still one loan for them all
// (S.money.mortgage: a second home bought while one is kept adds its loan to it, loan0 is the sum of the `loan`s);
// a home sold pays off its part, principal × loan / Σ loan. An old save gets the record of its own home at ensure().
// S.home.bank (CONTRACT: new field, null): the mortgage payments missed — `owed` kr, `since` the hour of the first,
// `warned` the letters sent; every sale of an owned home pays `owed` too, and the account pays it back each day above
// TIGHT_OFF_KR, so the bank's counter ends as soon as the money is there.

const Home = (() => {
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const byId = {};
  for (const h of HOMES) byId[h.id] = h;
  const LIVING = ['living', 'engaged', 'married'];
  const FOOD_KINDS = ['fast', 'cook', 'canteen', 'delivery'];
  const year = () => Cal.at(S.hour).y;
  let lastSold = 0;                       // what the last sale in a move brought to the account (the bank's sale card)

  function ensure() {
    const H = S.home;
    if (!H.bought || typeof H.bought !== 'object') H.bought = {};          // CONTRACT: new field (lifestyle creep)
    if (!H.cut || typeof H.cut !== 'object') H.cut = {};                   // CONTRACT: new field (cut-backs)
    if (typeof H.tightDays !== 'number') H.tightDays = 0;                  // CONTRACT: new field (never lost)
    if (!Array.isArray(H.helpers)) H.helpers = [];
    if (!Array.isArray(H.furniture)) H.furniture = [];
    if (H.mustMove === undefined) H.mustMove = null;                        // CONTRACT: new field { from, by } (a home to leave)
    if (!Array.isArray(H.owned)) H.owned = [];                              // CONTRACT: new field (the homes owned)
    if (H.bank === undefined) H.bank = null;                                // CONTRACT: new field { owed, since, warned }
    // the home lived in is owned when it is a home to buy (an old save: its record made here)
    const h = def();
    if (owned(h) && !rec(H.id)) {
      const M = S.money.mortgage;
      H.owned.push({ id: H.id, since: H.since || S.hour, paid: M && M.price ? M.price : priceOf(h), loan: M ? Math.round(M.loan0 || M.principal || 0) : 0 });
    }
    for (const r of H.owned) if (r.let === undefined) r.let = null;          // CONTRACT: new field (rented out)
    if (has(Garage, 'ensure')) Garage.ensure();                             // the cars (S.home.cars)
  }

  function def(id) { return byId[id || S.home.id] || null; }
  const owned = (h) => !!(h && h.buy);
  // the record of an owned home (S.home.owned), the ones kept (owned, not lived in)
  function rec(id) { const O = S.home.owned; return Array.isArray(O) ? O.find((r) => r.id === id) || null : null; }
  function owns(id) { if (!S.home.owned) ensure(); return !!rec(id); }
  function kept() { if (!S.home.owned) ensure(); return S.home.owned.filter((r) => r.id !== S.home.id && byId[r.id]); }
  // an owned home's part of the one mortgage: principal × its loan / the loans of every owned home
  function loansTaken() { let sum = 0; for (const x of S.home.owned) sum += x.loan > 0 ? x.loan : 0; return sum; }
  function loanShare(r) {
    const M = S.money.mortgage;
    if (!M || !r || !(r.loan > 0)) return 0;
    const sum = loansTaken();
    return sum > 0 ? r.loan / sum : 0;
  }

  // a value between keyframes [[year, v], …] (the last one held)
  function curve(list, y) {
    if (y <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
      if (y <= list[i][0]) {
        const a = list[i - 1], b = list[i];
        return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
      }
    }
    return list[list.length - 1][1];
  }
  function rate(y) { return Math.round(curve(MORTGAGE_RATE, y === undefined ? Cal.yearF(S.hour) : y) * 10000) / 10000; }
  function priceOf(h) { return h && h.buy ? Math.round(h.buy * S.money.priceIndex * curve(HOUSING_X, Cal.yearF(S.hour)) / 1000) * 1000 : 0; }

  // ── the household ──

  function kidsHome() { return S.people.kids.filter((k) => Cal.age(k.born, S.hour) < KID_LEAVES_AGE); }
  function partnerHome() { const p = S.people.partner; return !!p && LIVING.indexOf(p.stage) >= 0; }
  function size() { return 1 + (partnerHome() ? 1 : 0) + kidsHome().length; }
  function fits(id) { const h = def(id); return !!h && (h.fits || 1) >= size(); }

  // ── what the core asks ──

  function rent() { const h = def(); return !h || owned(h) ? 0 : Money.price(h.rent || 0); }

  function hasHelper(id) { return S.home.helpers.indexOf(id) >= 0; }

  // a car in the garage (sim/garage.js): the way to work is by car
  const hasCar = () => has(Garage, 'has') && Garage.has();
  // the means to work from a home: the one in use now in the current home, else the car if there is one, else the
  // district's usual way (what a move picks); and its factor on the way
  function meansAt(id) {
    if (!id || id === S.home.id) return S.home.commute.means;
    const h = def(id);
    return hasCar() ? 'car' : COMMUTE_MEANS_BY_DIST[h ? h.dist : 'inner'] || 'transit';
  }
  function meansX(means) {
    let x = COMMUTE_MEANS_X[means] || 1;
    if (hasCar()) x = Math.min(x, COMMUTE_MEANS_X.car);
    return x;
  }
  // an office day's way there and back from a district to a job's place, before the means
  function jobWay(dist, job) {
    return (HOME_JOB_H[dist] === undefined ? 0.6 : HOME_JOB_H[dist]) + (JOB_PLACE_H[job.dist] === undefined ? 0.4 : JOB_PLACE_H[job.dist]);
  }

  // the way there and back a day before the means (walking or the bus: × 1)
  function commuteBase(kind, classes, work, id) {
    const h = def(id);
    const dist = h ? h.dist : S.home.commute.dist;
    let c = 0;
    if (classes > 0) c = HOME_CAMPUS_H[dist] === undefined ? 0.5 : HOME_CAMPUS_H[dist];
    if (S.job && kind === 'weekday' && work > 0 && S.job.where !== 'remote') {
      const days = S.job.where === 'hybrid' ? (S.job.officeDays || 3) / 5 : 1;
      c = Math.max(c, jobWay(dist, S.job) * days);
    }
    return c;
  }
  function commuteHours(kind, classes, work, id) {
    return commuteBase(kind, classes, work, id) * meansX(meansAt(id || S.home.id));
  }

  const step = (x) => Math.round(x / ROUTINE_STEP_H) * ROUTINE_STEP_H;
  // the weekday's commute from another home, rounded as the routine rounds it (the plan's classes and work hours now)
  function commuteAt(id) {
    const p = S.routine.plans.weekday;
    return step(commuteHours('weekday', p.classes || 0, p.work || 0, id));
  }
  // a job's commute a week from the home now by the means now, as the routine counts it (a day rounded, × 5)
  function commuteWeek(job) {
    if (!job || job.where === 'remote') return 0;
    const h = def();
    const frac = job.where === 'hybrid' ? (job.officeDays || 3) / 5 : 1;
    return step(jobWay(h ? h.dist : S.home.commute.dist, job) * frac * meansX(S.home.commute.means)) * 5;
  }

  // the comfort a home would have with the furniture that comes along (the garden's swing only to a garden, a
  // renovation stays behind)
  function comfortAt(id) {
    const h = def(id);
    if (!h) return 0;
    if (id === S.home.id) return S.home.comfort;
    let c = h.comfort || 40;
    for (const f of S.home.furniture) {
      const F = HOME_FURNITURE[f];
      if (!F || f === 'renovation' || (F.garden && h.rooms.indexOf('garden') < 0)) continue;
      c += F.comfort || 0;
    }
    return Math.max(0, Math.min(100, Math.round(c)));
  }

  function choresHours(kind) {
    const kids = kidsHome();
    const baby = kids.some((k) => Cal.age(k.born, S.hour) < 1);
    let h = baby ? LIFE_CHORES_H.baby : partnerHome() ? LIFE_CHORES_H.partner : LIFE_CHORES_H.alone;
    if (kind === 'weekend') h += LIFE_CHORES_WEEKEND_H;
    for (const k of kids) {
      const a = Cal.age(k.born, S.hour);
      if (a >= 1 && a < KID_TEEN_AGE) h += LIFE_CHORES_KID_H;
      else if (a >= KID_TEEN_AGE) h += LIFE_CHORES_TEEN_H;
    }
    if (S.people.pet) h += LIFE_CHORES_PET_H;
    // the food chosen (not the cheapest one "Money is tight" switches in for a while: the plan stays as it was)
    const food = S.home.food;
    let meals = 0;
    for (const k of FOOD_KINDS) meals += (food[k] || 0) * (LIFE_CHORES_FOOD_H[k] || 0);
    h += meals - LIFE_CHORES_FOOD_BASE_H;
    const hd = def();
    if (hd && hd.mods && hd.mods.choresH) h += hd.mods.choresH;
    for (const id of S.home.helpers) if (HOME_HELPERS[id] && HOME_HELPERS[id].choresH) h += HOME_HELPERS[id].choresH;
    if (has(Kids, 'choresH')) h += Kids.choresH(kind);   // a nanny gives the parents hours back (sim/kids.js)
    return Math.max(LIFE_CHORES_MIN_H, h);
  }

  // the household's daily effects and Focus (sim/meters.js sums them with the desk's and the computer's)
  function mods() {
    if (!S.home.bought) ensure();
    const out = { day: {}, focus: 0, noise: 0 };
    const add = (id, x) => { if (x) out.day[id] = (out.day[id] || 0) + x; };
    const h = def();
    if (h && h.mods) {
      for (const id of Object.keys(h.mods.day || {})) add(id, h.mods.day[id]);
      if (h.mods.focus) out.focus += h.mods.focus;
      if (h.mods.noise && !S.flags.earplugs) out.noise += h.mods.noise;
    }
    if (out.noise) add('rest', out.noise * HOME_NOISE_REST);
    const comfort = S.home.comfort - 50;
    add('calm', comfort * HOME_COMFORT_CALM);
    add('mood', comfort * HOME_COMFORT_MOOD);
    for (const id of S.home.furniture) {
      const f = HOME_FURNITURE[id];
      if (f && f.day) for (const m of Object.keys(f.day)) add(m, f.day[m]);
    }
    for (const id of S.home.helpers) {
      const x = HOME_HELPERS[id];
      if (x && x.day) for (const m of Object.keys(x.day)) add(m, x.day[m]);
    }
    if (S.home.coffee === 'machine') add('mood', COFFEE_MACHINE_MOOD);
    // lifestyle creep: a new comfort's Mood fades to a quarter; a cut-back costs Mood for a while
    let creep = 0;
    const month = 24 * 30.44;
    for (const id of Object.keys(S.home.bought)) creep += S.hour - S.home.bought[id] < CREEP_MONTHS * month ? CREEP_MOOD : CREEP_MOOD * CREEP_KEEP;
    for (const id of Object.keys(S.home.cut)) if (S.hour - S.home.cut[id] < CUTBACK_MONTHS * month) creep += CUTBACK_MOOD;
    add('mood', Math.max(-2 * CREEP_MOOD, Math.min(2 * CREEP_MOOD, creep)));
    // the partner: time together (sim/people.js › the stages)
    const pt = S.people.partner;
    // (not while they stay with their parents for a time apart: sim/neglect.js)
    if (pt && PARTNER_LOVE_DAY[pt.stage] && !(has(Neglect, 'away') && Neglect.away())) add('love', PARTNER_LOVE_DAY[pt.stage]);
    // the pet (sim/people.js): the household's
    if (S.people.pet) for (const m of Object.keys(PET_DAY)) add(m, PET_DAY[m]);
    // walking or cycling to work and classes
    const means = S.home.commute.means;
    if ((means === 'walk' || means === 'bike') && !hasCar()) {
      const c = S.routine.plans.weekday.commute || 0;
      add('fitness', c * 5 / 7 * COMMUTE_ACTIVE_FITNESS);
    }
    // the cars (sim/garage.js): a nicer car's Calm and Mood, the family car's trips, Fitness lost by driving
    if (has(Garage, 'day')) { const g = Garage.day(); for (const m of Object.keys(g)) add(m, g[m]); }
    // the kids' choices (sim/kids.js): a nanny's calmer days
    if (has(Kids, 'mods')) { const k = Kids.mods(); for (const m of Object.keys(k)) add(m, k[m]); }
    // a baby at home without a door to a study: working or learning at home is hard
    const atHome = S.job ? (S.job.where === 'remote' ? 1 : S.job.where === 'hybrid' ? 0.4 : 0) : 0.3;
    if (atHome > 0 && !(h && h.door) && kidsHome().some((k) => Cal.age(k.born, S.hour) < 3)) out.focus += HOME_BABY_FOCUS * atHome;
    // the body's ailments (sim/body.js › illness and burnout)
    if (has(Body, 'lifeMods')) {
      const b = Body.lifeMods();
      out.focus += b.focus || 0;
      for (const m of Object.keys(b.day || {})) add(m, b.day[m]);
    }
    // a warning's daily habit, a course of exercises, healing after an operation (sim/neglect.js)
    if (has(Neglect, 'mods')) {
      const n = Neglect.mods();
      out.focus += n.focus || 0;
      for (const m of Object.keys(n.day || {})) add(m, n.day[m]);
    }
    return out;
  }

  // ── buying and moving ──

  function liquid() { return S.money.cash + S.money.savings + S.money.fund; }

  // what an owned home would sell for now (the market price of the year); the current one without an id
  function value(id) {
    if (!S.home.owned) ensure();
    const h = def(id);
    return owned(h) && (!id || id === S.home.id || rec(id)) ? priceOf(h) : 0;
  }
  function homesValue() {
    if (!S.home.owned) ensure();
    let v = 0;
    for (const r of S.home.owned) if (byId[r.id]) v += priceOf(byId[r.id]);
    return v;
  }
  // selling an owned home: the price, the agent's fee, its part of the loan, what is left
  function saleQuote(id) {
    if (!S.home.owned) ensure();
    const r = rec(id || S.home.id), h = def(id);
    if (!r || !owned(h)) return null;
    const price = priceOf(h), fee = Math.round(price * SELL_COST_SHARE);
    const M = S.money.mortgage;
    const debt = M ? Math.round(M.principal * loanShare(r)) : 0;
    return { price, fee, debt, net: price - fee - debt };
  }
  // what the own home would bring when sold now, after the selling cost and its part of the loan
  function saleNet() { const sq = saleQuote(S.home.id); return sq ? sq.net : 0; }
  // the current home's cost a month: the rent, or the building's fee and its part of the mortgage
  function monthlyNow() {
    const h = def();
    if (!owned(h)) return rent();
    const M = S.money.mortgage;
    return Math.round(Money.price(h.fee || 0) + (M ? M.monthly * loanShare(rec(S.home.id)) : 0));
  }

  function homeCosts(h, price) {
    if (!owned(h)) return Money.price(h.rent || 0);
    const loan = price - Math.round(price * DOWN_SHARE);
    return Math.round(loan * rate() / 12 + loan * MORTGAGE_AMORT_YEAR / 12 + Money.price(h.fee || 0));
  }

  function quote(id, keep) {
    ensure();
    const h = def(id);
    if (!h) return null;
    const move = id === 'parents' ? 0 : Money.price(HOME_MOVE_KR);
    const have = liquid() + (keep ? 0 : Math.max(0, saleNet()));
    const q = { id, kind: owned(h) ? 'buy' : 'rent', rent: 0, price: 0, down: 0, fee: 0, loan: 0, rate: 0, monthly: 0, need: move, have, ok: true, comfy: true, why: null };
    if (owned(h) && rec(id) && id !== S.home.id) {
      // a home of one's own, kept: moving back costs the van; its bills and its part of the loan go on as they are
      const M = S.money.mortgage;
      q.kind = 'own';
      q.price = priceOf(h);
      q.monthly = Math.round(Money.price(h.fee || 0) + (M ? M.monthly * loanShare(rec(id)) : 0));
      q.ok = q.cash = have >= q.need;
      q.bank = null;
      q.let = rec(id).let || null;
      // rented out: the tenant lives there until they leave (asked to, a month's notice)
      if (q.let) { q.ok = false; q.why = q.let.until ? 'Your tenant is moving out: you can move back in after that' : 'Rented out: ask your tenant to leave first'; }
      q.comfy = q.ok;
      if (q.let) return q;
      if (!q.ok) q.why = 'Not enough for the move';
      else if (!fits(id)) q.why = 'Too small for the family';
      return q;
    }
    if (owned(h)) {
      q.price = priceOf(h);
      q.down = Math.round(q.price * DOWN_SHARE);
      q.fee = Math.round(q.price * BUY_FEE_SHARE);
      q.loan = q.price - q.down;
      q.rate = rate();
      q.need = q.down + q.fee + move;
    } else q.rent = Money.price(h.rent || 0);
    q.monthly = homeCosts(h, q.price);
    q.cash = have >= q.need;
    q.bank = null;
    if (owned(h)) {
      // the bank's check: an income, and the homes' month after the move (this one's and the loans of the homes kept) at
      // most MORTGAGE_INCOME_SHARE of it — for a single hero as for a couple (the partner's pay counts when shared)
      const M = S.money.mortgage;
      const interest = Math.round(q.loan * q.rate / 12), back = Math.round(q.loan * MORTGAGE_AMORT_YEAR / 12);
      const stays = M ? M.monthly * (keep ? 1 : 1 - loanShare(rec(S.home.id))) : 0;
      const pay = income(), load = Math.round(q.monthly + stays), max = Math.round(pay * MORTGAGE_INCOME_SHARE);
      q.bank = { interest, back, years: back > 0 ? Math.ceil(q.loan / back / 12) : 0, income: pay, load, max, ok: pay > 0 && load <= max };
    }
    q.ok = q.cash && (!q.bank || q.bank.ok);
    q.comfy = q.ok && have >= q.need + BUY_BUFFER_MONTHS * q.monthly;
    if (!q.cash) q.why = owned(h) ? 'Not enough for the down payment' : 'Not enough for the move';
    else if (q.bank && !q.bank.ok) q.why = q.bank.income > 0 ? 'The bank says no: the homes would cost over half of your income a month' : 'The bank lends only when money comes in every month (a job)';
    else if (!fits(id)) q.why = 'Too small for the family';
    return q;
  }

  function open(h) {
    const y = year();
    if (+h.from > y || (h.to && +h.to < y)) return false;
    return Events.test(h.needs || []);
  }
  function available() { ensure(); return HOMES.filter((h) => h.id !== S.home.id && open(h)).map((h) => h.id); }

  function upsertLine(line) {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === line.id);
    if (i >= 0) f[i] = line; else f.push(line);
  }
  function dropLine(id) {
    const f = S.money.fixed;
    const i = f.findIndex((x) => x.id === id);
    if (i >= 0) f.splice(i, 1);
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

  // the fixed lines of the homes owned: the mortgage, the bills of the home lived in, a line of bills per home kept
  function setMortgageLines() {
    const M = S.money.mortgage, h = def();
    if (M) upsertLine({ id: 'mortgage', kind: 'mortgage', amount: M.monthly, ref: M.home });
    else dropLine('mortgage');
    if (owned(h)) upsertLine({ id: 'utilities', kind: 'home', amount: Money.price(h.fee || 0), ref: h.id });
    else dropLine('utilities');
    const keep = {};
    for (const r of kept()) { keep['own:' + r.id] = true; upsertLine({ id: 'own:' + r.id, kind: 'home', amount: Money.price(byId[r.id].fee || 0), ref: r.id }); }
    for (const f of S.money.fixed.slice()) if (f.id.indexOf('own:') === 0 && !keep[f.id]) dropLine(f.id);
  }

  // the mortgage's month from what is left: the interest and the paying back (MORTGAGE_AMORT_YEAR of the loans taken)
  function remonth(M) {
    const amort = Math.min(M.principal, Math.round((M.loan0 || M.principal) * MORTGAGE_AMORT_YEAR / 12));
    M.monthly = Math.round(M.principal * M.rate / 12) + amort;
    M.left = amort > 0 ? Math.ceil(M.principal / amort) : 0;
  }

  // an owned home sold: the price less the agent's fee in, its part of the loan and the missed payments (S.home.bank)
  // paid off, its record gone. `fine`: the bank's forced sale — taken from the price, never more than what is left
  // after the loan (what the sale cannot cover, the bank lets go: never lost). Returns what came to the account.
  function sellRec(r, fine) {
    const sq = saleQuote(r.id);
    if (!sq) return 0;
    const B = S.home.bank;
    const owed = B ? Math.round(B.owed || 0) : 0;
    const gross = sq.price - sq.fee;
    const debt = sq.debt + owed;
    fine = Math.max(0, Math.min(Math.round(fine || 0), gross - debt));
    Money.add('sale', gross - fine);
    const M = S.money.mortgage;
    let paid = 0;
    if (debt > 0 && (fine > 0 || B)) {
      // the bank's sale, or a sale while payments are missed: the loan and the missed payments from the sale's money
      paid = Math.min(debt, gross - fine);
      if (paid > 0) Money.spend('mortgage', paid);
    } else if (debt > 0) { gather(debt); paid = Money.bill('mortgage', debt); }
    if (M && sq.debt > 0) M.principal = Math.max(0, M.principal - sq.debt);
    if (B) S.home.bank = null;
    S.home.owned = S.home.owned.filter((x) => x !== r);
    if (M) M.loan0 = loansTaken();
    if (M && (M.principal <= 0 || !S.home.owned.some((x) => x.loan > 0))) S.money.mortgage = null;
    else if (M) {
      remonth(M);
      if (M.home === r.id) { const o = S.home.owned.find((x) => x.loan > 0); M.home = o ? o.id : M.home; }
    }
    Events.feed('life', 'Sold the home for {n}', { n: gross - fine });
    return Math.max(0, gross - fine - paid);
  }

  // selling a home owned and not lived in (the 🏠 tab, a card)
  function sell(id) {
    ensure();
    const r = rec(id);
    if (!r || id === S.home.id) return false;
    sellRec(r);
    setMortgageLines();
    return true;
  }

  // ── a home kept and rented out (spec/life.md › Home › Renting your home out) ──

  // the tenant's rent a month now: what the home costs a new owner a month (the loan at today's interest, paying it
  // back, its fee) × LET_RENT_X, to the hundred; `keep` what comes to the account after the tax and the upkeep,
  // `costs` its own bills and its part of the loan a month, `left` what stays after them
  function letQuote(id) {
    ensure();
    const r = rec(id), h = def(id);
    if (!r || !owned(h)) return null;
    const rent = r.let && r.let.rent ? r.let.rent : Math.round(homeCosts(h, priceOf(h)) * LET_RENT_X / 100) * 100;
    const keep = Math.round(rent * (1 - LET_COST_SHARE));
    const M = S.money.mortgage;
    const costs = Math.round(Money.price(h.fee || 0) + (M ? M.monthly * loanShare(r) : 0));
    return { id, rent, cost: rent - keep, keep, costs, left: keep - costs, let: r.let || null };
  }
  function marketRent(id) { const h = def(id); return h ? Math.round(homeCosts(h, priceOf(h)) * LET_RENT_X / 100) * 100 : 0; }
  // the homes kept with a tenant living there now
  function tenants() { if (!S.home.owned) ensure(); return S.home.owned.filter((r) => r.id !== S.home.id && r.let && r.let.in); }
  // the rent kept a month from every tenant (the bank's check counts LET_BANK_SHARE of it)
  function rentIn() { let kr = 0; for (const r of tenants()) kr += Math.round((r.let.rent || 0) * (1 - LET_COST_SHARE)); return kr; }
  // rent a home kept out: a tenant comes in LET_FIND_DAYS, the rent paid on every 1st after
  function letOut(id) {
    ensure();
    const r = rec(id);
    if (!r || id === S.home.id || r.let || !owned(def(id))) return false;
    r.let = { rent: marketRent(id), from: S.hour + LET_FIND_DAYS * 24, until: null, in: false };
    Events.feed('life', 'Looking for a tenant for your {home}', { home: id });
    return true;
  }
  // stop renting: still looking — at once; a tenant there — they move out after LET_NOTICE_DAYS
  function stopLet(id) {
    ensure();
    const r = rec(id);
    if (!r || !r.let) return false;
    if (!r.let.in) { r.let = null; return true; }
    if (r.let.until) return false;
    r.let.until = S.hour + LET_NOTICE_DAYS * 24;
    Events.feed('life', 'You asked your tenant to leave: they move out within a month', {});
    return true;
  }
  // each day: a tenant found moves in, one asked to leave moves out
  function letDay() {
    for (const r of S.home.owned) {
      const L = r.let;
      if (!L) continue;
      if (r.id === S.home.id) { r.let = null; continue; }
      if (!L.in && S.hour >= L.from) { L.in = true; L.rent = marketRent(r.id); Events.feed('life', 'A tenant moved into your {home}', { home: r.id }); }
      if (L.until && S.hour >= L.until) { r.let = null; Events.feed('life', 'Your tenant moved out of your {home}', { home: r.id }); }
    }
  }
  // each 1st: the rent of the month comes in (every January it follows the market)
  function letMonth() {
    const jan = Cal.at(S.hour).m === 1;
    for (const r of tenants()) {
      if (jan) r.let.rent = marketRent(r.id);
      Money.add('rental', Math.round(r.let.rent * (1 - LET_COST_SHARE)));
    }
  }

  // ── the mortgage paid back early, the bank's letters ──

  function payOff() {
    S.money.mortgage = null;
    S.home.bank = null;
    for (const r of S.home.owned) r.loan = 0;
    Events.feed('life', 'The mortgage is paid off!', {});
  }

  // what paying `kr` early would do: the missed payments first, then the loan; the same paying back a month (of the
  // loans taken), less interest, fewer months
  function repayQuote(kr) {
    ensure();
    const M = S.money.mortgage;
    if (!M) return null;
    const owedNow = S.home.bank ? Math.round(S.home.bank.owed || 0) : 0;
    kr = Math.max(0, Math.round(kr || 0));
    const owed = Math.min(kr, owedNow);
    const pay = Math.min(kr - owed, M.principal);
    const principal = M.principal - pay;
    const amort = Math.min(principal, Math.round((M.loan0 || M.principal) * MORTGAGE_AMORT_YEAR / 12));
    return { pay: owed + pay, owed, principal, monthly: principal > 0 ? Math.round(principal * M.rate / 12) + amort : 0,
      left: amort > 0 ? Math.ceil(principal / amort) : 0, left0: M.left, closes: principal <= 0 };
  }

  // paying the mortgage back early from the account (one way: the money does not come back)
  function repay(kr) {
    const q = repayQuote(kr);
    if (!q || !(q.pay > 0) || !Money.spend('repay', q.pay)) return false;
    const M = S.money.mortgage, B = S.home.bank;
    if (B && q.owed > 0) { B.owed -= q.owed; if (B.owed <= 0) { S.home.bank = null; Events.feed('money', 'The missed mortgage payments are paid: the bank is happy again', {}); } }
    M.principal = q.principal;
    if (M.principal <= 0) payOff();
    else { remonth(M); Events.feed('money', 'Paid {n} of the mortgage early', { n: q.pay - q.owed }); }
    setMortgageLines();
    return true;
  }

  // a mortgage payment the money could not cover (sim/money.js after the 1st's bills): the bank starts counting
  function missed(kr) {
    ensure();
    kr = Math.round(kr || 0);
    if (!S.money.mortgage || !(kr > 0)) return;
    const B = S.home.bank;
    if (B) B.owed += kr;
    else {
      S.home.bank = { owed: kr, since: S.hour, warned: 0 };
      Events.feed('money', 'A mortgage payment was missed: {n}', { n: kr });
    }
  }

  // the rented home the bank's sale moves to: the cheapest that fits the family (the roomiest one when none does);
  // one person with no rent in reach goes to the parents'
  function cheapestRent() {
    const list = available().map(def).filter((x) => !owned(x) && x.id !== 'parents' && x.id !== 'dorm');
    const q = list.map((x) => ({ id: x.id, fits: x.fits || 1, monthly: Money.price(x.rent || 0) })).sort((a, b) => a.monthly - b.monthly);
    const fit = q.filter((x) => x.fits >= size());
    if (fit.length) return fit[0].id;
    if (size() === 1 || !q.length) return 'parents';
    return q.slice().sort((a, b) => b.fits - a.fits || a.monthly - b.monthly)[0].id;
  }

  // the bank's sale of the home lived in: the fine off the price, the loan and the missed payments from it, the rest
  // to the account, a rented home (never lost: no debt is left after it)
  function forcedSale() {
    const r = rec(S.home.id);
    const B = S.home.bank;
    if (!r) { S.home.bank = null; return false; }
    const sq = saleQuote(S.home.id);
    const owed = B ? Math.round(B.owed || 0) : 0;
    const want = Math.round(sq.price * FORCED_SALE_SHARE);
    const fine = Math.max(0, Math.min(want, sq.price - sq.fee - sq.debt - owed));
    const debt = Math.min(sq.debt + owed, sq.price - sq.fee - fine);
    let to = cheapestRent();
    // the move sells the home (with the fine): a record taken away before it would come back at ensure()
    lastSold = 0;
    if (!move(to, false, false, { fine: want })) { to = 'parents'; move(to, false, false, { fine: want }); }
    const net = lastSold;
    setMortgageLines();
    Events.offer('bank-sale', { price: sq.price, fine, debt, net, home: to }, 'fx');
    Events.feed('money', 'The bank sold the home: {n} came to your account', { n: net });
    return true;
  }

  // each day: the missed payments taken back from the account above a small cushion
  function bankDay() {
    const B = S.home.bank;
    if (!B) return;
    if (!S.money.mortgage) { S.home.bank = null; return; }
    const pay = Math.min(Math.round(B.owed), S.money.cash - Money.price(TIGHT_OFF_KR));
    if (pay > 0 && Money.spend('mortgage', pay)) B.owed -= pay;
    if (B.owed <= 0) { S.home.bank = null; Events.feed('money', 'The missed mortgage payments are paid: the bank is happy again', {}); }
  }

  // each month: a home kept is sold first, the savings and the fund pay what they can, then a letter with the months
  // left — or, after BANK_GRACE_MONTHS, the bank's sale
  function bankMonth() {
    const B = S.home.bank;
    if (!B) return;
    if (!S.money.mortgage) { S.home.bank = null; return; }
    const spare = kept();
    if (spare.length) { sell(spare[0].id); if (!S.home.bank) return; }
    gather(B.owed);
    const pay = Math.min(Math.round(B.owed), S.money.cash);
    if (pay > 0 && Money.spend('mortgage', pay)) B.owed -= pay;
    if (B.owed <= 0) { S.home.bank = null; Events.feed('money', 'The missed mortgage payments are paid: the bank is happy again', {}); return; }
    const left = BANK_GRACE_MONTHS - (Cal.monthIndex(S.hour) - Cal.monthIndex(B.since));
    if (left <= 0) { forcedSale(); return; }
    const sq = saleQuote(S.home.id);
    B.warned++;
    Events.offer(left === 1 ? 'bank-last' : 'bank-warning', { n: left, owed: Math.round(B.owed), fine: sq ? Math.round(sq.price * FORCED_SALE_SHARE) : 0 }, 'fx');
  }

  // again: a home of the same kind (another flat like this one, when the landlord sells); keep: the own home left
  // stays the hero's (not sold); forced: a rented home moved to without the money for the van (after the bank's sale)
  function move(id, again, keep, forced) {
    ensure();
    const h = def(id);
    if (!h || (id === S.home.id && !again)) return false;
    if (id !== 'parents' && !open(h)) return false;
    const old = def();
    keep = !!keep && owned(old);
    const q = quote(id, keep);
    if (!q.ok && id !== 'parents' && !(forced && q.kind === 'rent')) return false;
    // selling the own home first: what it brings, its part of the loan paid off (the bank's sale: with its fine)
    if (owned(old) && !keep) { const r = rec(S.home.id); if (r) lastSold = sellRec(r, forced && forced.fine); }
    if (q.kind === 'buy') {
      if (!gather(q.down + q.fee)) return false;
      Money.spend('downpayment', q.down + q.fee);
      const M = S.money.mortgage;
      if (M) {
        // a home kept carries a loan: the new one is added to it (one mortgage, at today's rate)
        M.principal += q.loan; M.rate = q.rate; M.rate0 = q.rate; M.price = (M.price || 0) + q.price; M.home = id;
        S.home.owned.push({ id, since: S.hour, paid: q.price, loan: q.loan });
        M.loan0 = loansTaken();
        remonth(M);
      } else {
        for (const r of S.home.owned) r.loan = 0;            // no loan left on the homes kept
        const amort = Math.round(q.loan * MORTGAGE_AMORT_YEAR / 12);
        const monthly = Math.round(q.loan * q.rate / 12) + amort;
        S.money.mortgage = { principal: q.loan, rate: q.rate, monthly, left: Math.ceil(q.loan / Math.max(1, amort)), home: id,
          loan0: q.loan, rate0: q.rate, since: S.hour, price: q.price };
        S.home.owned.push({ id, since: S.hour, paid: q.price, loan: q.loan });
      }
    }
    const move = id === 'parents' ? 0 : Money.price(HOME_MOVE_KR);
    if (move > 0 && !Money.spend('moving', move)) Money.bill('moving', move);
    // the furniture comes along (the garden's swing only to a garden)
    const H = S.home;
    H.furniture = H.furniture.filter((f) => !(HOME_FURNITURE[f] && HOME_FURNITURE[f].garden) || h.rooms.indexOf('garden') >= 0);
    H.furniture = H.furniture.filter((f) => f !== 'renovation');
    H.id = id;
    H.since = S.hour;
    H.tightDays = 0;
    H.commute = { dist: h.dist, means: hasCar() ? 'car' : COMMUTE_MEANS_BY_DIST[h.dist] || 'transit' };
    comfort();
    setMortgageLines();
    Events.apply(HOME_MOVE_FX, { text: 'Moving home' });
    Events.feed('life', q.kind === 'buy' ? 'Bought a home: {home}' : 'Moved: {home}', { home: id });
    Bus.emit('move', { home: id });
    if (has(People, 'onMove')) People.onMove(id);
    Routine.fix();
    if (has(Clock, 'now')) Clock.now();
    Events.hook('move');
    return true;
  }

  function comfort() {
    const h = def();
    let c = h ? h.comfort || 40 : 40;
    for (const f of S.home.furniture) if (HOME_FURNITURE[f]) c += HOME_FURNITURE[f].comfort || 0;
    S.home.comfort = Math.max(0, Math.min(100, Math.round(c)));
  }

  // the money a month the household has for a home: the job's net pay, the partner's part, the student's money
  function income() {
    let kr = 0;
    if (S.job && S.job.salary > 0) kr += Money.net(S.job.salary);
    if (has(People, 'partnerMonthly')) kr += People.partnerMonthly(true);
    if (S.uni.status === 'studying') kr += Money.price(S.uni.parentsHelp || 0) + Money.price(STIPEND_KR.base);
    kr += Math.round(rentIn() * LET_BANK_SHARE);            // a tenant's rent, part of it (the bank's check)
    return kr;
  }

  // the home the sim would choose for a purpose (a card's action, the bot)
  function pick(purpose) {
    const cur = def();
    let need = size();
    if (purpose === 'couple') need = Math.max(2, need);
    if (purpose === 'bigger') need = Math.max(need, (cur ? cur.fits || 1 : 1) + 1);
    const list = available().concat(purpose === 'again' && open(cur) ? [cur.id] : []).map(def).filter((h) => (h.fits || 1) >= need && h.id !== 'dorm');
    const budget = income() * HOME_RENT_SHARE_MAX;
    if (purpose === 'buy') {
      const buys = list.filter((h) => owned(h)).map((h) => quote(h.id)).filter((q) => q.comfy && q.monthly <= Math.max(budget, rent()));
      buys.sort((a, b) => b.price - a.price);
      return buys.length ? buys[0].id : null;
    }
    const rents = list.filter((h) => !owned(h) && h.id !== 'parents').map((h) => quote(h.id)).filter((q) => q.ok);
    rents.sort((a, b) => a.monthly - b.monthly);
    if (purpose === 'cheaper') {
      const now = owned(def()) ? homeCosts(def(), priceOf(def())) : rent();
      const cheaper = rents.filter((q) => q.monthly < now * 0.8);
      if (size() === 1 && (!cheaper.length || cheaper[0].monthly > budget)) return 'parents';
      return cheaper.length ? cheaper[0].id : (size() === 1 ? 'parents' : null);
    }
    const fitting = rents.filter((q) => q.monthly <= budget);
    if (fitting.length) {
      // a couple or a family takes the roomiest it can afford; one person the cheapest
      return need > 1 ? fitting[fitting.length - 1].id : fitting[0].id;
    }
    if (rents.length) return rents[0].id;
    return size() === 1 ? 'parents' : null;
  }

  // a card's home action (S.flags.doHome, consumed by sim/people.js)
  function act(what) {
    ensure();
    if (!what) return false;
    // the bank's letter: the own home sold by the hero (no fine) and the cheapest rented home that fits
    if (what === 'sell-rent') return owned(def()) && move(cheapestRent(), false, false, true);
    if (what === 'cheaper' || what === 'bigger' || what === 'buy' || what === 'couple' || what === 'leave') {
      const id = pick(what);
      if (id && move(id)) return true;
      if (what === 'buy') { const r = pick('bigger'); return !!r && move(r); }
      if (what === 'leave' || what === 'cheaper') return S.home.id !== 'parents' && size() === 1 && move('parents');
      return false;
    }
    if (move(what)) return true;
    // the home asked for is out of reach: the nearest that is not
    if (S.home.id === 'dorm' && S.uni.status !== 'studying' && S.uni.status !== 'leave') {
      const id = pick('leave');
      return move(id || 'parents');
    }
    return false;
  }

  // ── helpers, furniture, food ──

  // paid: false when a card already took the money (the dishwasher and robot-vacuum cards set a flag); 'car' (the
  // helper it was before the garage) buys the garage's first car
  function buyHelper(id, paid) {
    ensure();
    if (id === 'car') return has(Garage, 'buy') && !Garage.has() && Garage.buy(Garage.first());
    const x = HOME_HELPERS[id];
    if (!x || hasHelper(id) || year() < x.from) return false;
    const kr = paid === false ? 0 : Money.price(x.kr || 0);
    if (kr > 0) { if (!gather(kr)) return false; if (!Money.spend('purchase', kr)) return false; }
    S.home.helpers.push(id);
    S.home.bought[id] = S.hour;
    delete S.home.cut[id];
    if (x.line) upsertLine({ id: x.line, kind: 'sub', amount: Money.price(x.monthly || 0), ref: id });
    const NEW = { dishwasher: 'New at home: a dishwasher', 'robot-vacuum': 'New at home: a robot vacuum', cleaner: 'A cleaner comes every two weeks now',
      'home-robot': 'New at home: a home robot' };
    Events.feed('life', NEW[id] || NEW.dishwasher, {});
    Routine.fix();
    if (has(Clock, 'now')) Clock.now();
    return true;
  }

  function dropHelper(id) {
    ensure();
    if (id === 'car') return has(Garage, 'sell') && Garage.has() && Garage.sell(0);
    const i = S.home.helpers.indexOf(id);
    if (i < 0) return false;
    S.home.helpers.splice(i, 1);
    delete S.home.bought[id];
    S.home.cut[id] = S.hour;
    const x = HOME_HELPERS[id];
    if (x && x.line) dropLine(x.line);
    Routine.fix();
    if (has(Clock, 'now')) Clock.now();
    return true;
  }

  // paid: false when a card already took the money (the sofa in the window, fx gets)
  function buyFurniture(id, paid) {
    ensure();
    const f = HOME_FURNITURE[id];
    const h = def();
    if (!f || S.home.furniture.indexOf(id) >= 0) return false;
    if (f.own && !owned(h)) return false;
    if (f.garden && !(h && h.rooms.indexOf('garden') >= 0)) return false;
    if (f.kids && !S.people.kids.length) return false;
    if (f.partner && !partnerHome()) return false;
    const kr = paid === false ? 0 : Money.price(f.kr);
    if (kr > 0 && (!gather(kr) || !Money.spend('purchase', kr))) return false;
    S.home.furniture.push(id);
    S.home.bought[id] = S.hour;
    comfort();
    return true;
  }

  // the way to work and to classes changes (the bike is stolen and none is bought: the bus) until the next move; a car
  // stays the car
  function setMeans(means) {
    if (!COMMUTE_MEANS_X[means] || hasCar() || S.home.commute.means === means) return false;
    S.home.commute.means = means;
    Routine.fix();
    if (has(Clock, 'now')) Clock.now();
    return true;
  }

  function setFood(shares) {
    if (!shares || typeof shares !== 'object') return false;
    let sum = 0;
    const o = {};
    for (const k of FOOD_KINDS) { const v = Math.max(0, +shares[k] || 0); o[k] = v; sum += v; }
    if (!(sum > 0)) return false;
    for (const k of FOOD_KINDS) o[k] = Math.round(o[k] / sum * 100) / 100;
    S.home.food = o;
    Routine.fix();
    if (has(Clock, 'now')) Clock.now();
    return true;
  }

  function setCoffee(kind) {
    if (['none', 'instant', 'machine'].indexOf(kind) < 0) return false;
    if (kind === 'machine' && S.home.coffee !== 'machine') {
      const kr = Money.price(COFFEE_MACHINE_KR);
      if (!gather(kr) || !Money.spend('purchase', kr)) return false;
    }
    S.home.coffee = kind;
    return true;
  }

  // ── the clock ──

  function cards() {
    const E = S.events;
    const h = def();
    const recent = (id, days) => E.last[id] !== undefined && S.hour - E.last[id] < days * 24;
    const offer = (id, params) => { if (Events.card(id) && !Events.pending(id)) Events.offer(id, params || {}, 'fx'); };
    const status = S.uni.status;
    // a home that must be left (the dorm after studying, a landlord who sells): the player has HOME_MUST_MOVE_DAYS
    // to choose (the card, the 🏠 tab), then the sim moves
    const must = S.home.mustMove;
    if (must && must.from !== S.home.id) S.home.mustMove = null;
    else if (must && S.hour >= must.by) {
      S.home.mustMove = null;
      if (S.home.id === 'dorm') { if (!act('leave')) move('parents'); }
      else { const id = pick('again'); if (!(id && move(id, id === S.home.id))) move('parents'); }
      return;
    }
    if (S.home.id === 'dorm' && status !== 'studying' && status !== 'leave') {
      if (!S.home.mustMove) S.home.mustMove = { from: 'dorm', by: S.hour + HOME_MUST_MOVE_DAYS * 24 };
      if (!recent('leave-dorm', 60)) offer('leave-dorm');
      return;
    }
    // the 3rd year: a room in a flat with friends
    if (S.home.id === 'dorm' && status === 'studying' && S.uni.year >= 3 && !S.events.seen['flat-with-friends'] && Cal.at(S.hour).m === 9) offer('flat-with-friends');
    // money tight for long with a home kept and not lived in: it is sold first (never lost: its bills stop)
    const spare = kept();
    if (spare.length && S.home.tightDays >= HOME_TIGHT_DAYS) { sell(spare[0].id); S.home.tightDays = 0; return; }
    // money tight for long: a cheaper home
    const costs = owned(h) ? (S.money.mortgage ? S.money.mortgage.monthly : 0) + Money.price(h.fee || 0) : rent();
    if (status !== 'studying' && S.home.tightDays >= HOME_TIGHT_DAYS && costs > 0 && S.hour - S.home.since > HOME_TIGHT_WINDOW * 24 && !recent('cheaper-home', HOME_CHEAPER_COOLDOWN)) { offer('cheaper-home'); return; }
    // the family has outgrown the home
    if (h && size() > (h.fits || 1) && !recent('bigger-home', 180) && S.home.id !== 'dorm') { offer('bigger-home'); return; }
    // grown up at the parents' with a salary: a place of one's own
    if (S.home.id === 'parents' && status !== 'studying' && S.job && S.home.tightDays === 0 && S.money.cash >= 2 * Money.price(HOME_MOVE_KR) && !recent('own-place', 180)) {
      const id = pick('leave');
      if (id && id !== 'parents') { offer('own-place'); return; }
    }
    // enough saved for the down payment of a home the bank would lend for (one person as a couple): a card once a
    // year at most, on the 1st, while renting with a job
    if (status !== 'studying' && S.job && h && !owned(h) && !S.money.mortgage && S.home.id !== 'dorm' && !S.home.mustMove && S.home.tightDays === 0
      && Cal.at(S.hour).d === 1 && !recent('buy-home', BUY_CARD_COOLDOWN)) {
      // the cheapest home to buy that fits, with the money there and the bank's yes (and BUY_BUFFER_MONTHS left)
      const q = available().map(def).filter((x) => owned(x) && fits(x.id)).map((x) => quote(x.id)).filter((x) => x.comfy && x.bank)
        .sort((a, b) => a.price - b.price)[0];
      if (q) { offer('buy-home', { home: q.id, have: q.have, need: q.need, loan: q.loan, bank: q.bank.interest + q.bank.back }); return; }
    }
    // the interest went up since buying
    const M = S.money.mortgage;
    if (M && M.rate0 !== undefined && M.rate >= M.rate0 + RATE_CARD_RISE && !recent('rates-rise', 730)) offer('rates-rise');
  }

  // the flags the cards of data/events.js set for the home (sim/people.js calls this each hour): the landlord sells
  // (a move within HOME_MUST_MOVE_DAYS), a dishwasher or a robot vacuum bought on a card
  function flags() {
    const F = S.flags;
    if (F.landlordSells) {
      delete F.landlordSells;
      if (!def().buy && S.home.id !== 'parents') S.home.mustMove = { from: S.home.id, by: S.hour + HOME_MUST_MOVE_DAYS * 24 };
    }
    if (F.dishwasher) { delete F.dishwasher; buyHelper('dishwasher', false); }
    if (F.robotVacuum) { delete F.robotVacuum; buyHelper('robot-vacuum', false); }
  }

  function day() {
    ensure();
    S.home.tightDays = S.money.tight ? Math.min(HOME_TIGHT_WINDOW, S.home.tightDays + 1) : Math.max(0, S.home.tightDays - 1);
    bankDay();
    letDay();
    cards();
  }

  function month() {
    ensure();
    const M = S.money.mortgage;
    if (M) {
      // the month just paid: its interest and its paying back
      const interest = Math.round(M.principal * M.rate / 12);
      const back = Math.max(0, Math.min(M.principal, M.monthly - interest));
      M.principal -= back;
      M.rate = rate();
      const amort = Math.min(M.principal, Math.round((M.loan0 || M.principal) * MORTGAGE_AMORT_YEAR / 12));
      M.monthly = Math.round(M.principal * M.rate / 12) + amort;
      M.left = amort > 0 ? Math.ceil(M.principal / amort) : 0;
    }
    letMonth();
    bankMonth();
    if (S.money.mortgage && S.money.mortgage.principal <= 0 && !S.home.bank) payOff();
    setMortgageLines();
    for (const id of S.home.helpers) {
      const x = HOME_HELPERS[id];
      if (x && x.line) upsertLine({ id: x.line, kind: 'sub', amount: Money.price(x.monthly || 0), ref: id });
    }
    if (has(Garage, 'month')) Garage.month();
    for (const id of Object.keys(S.home.cut)) if (S.hour - S.home.cut[id] > CUTBACK_MONTHS * 24 * 31) delete S.home.cut[id];
    comfort();
  }

  return { def, available, quote, move, pick, act, rent, commuteHours, choresHours, mods, size, fits, buyHelper, dropHelper,
    buyFurniture, setMeans, setFood, setCoffee, value, rate, day, month, ensure, income, saleNet, flags,
    owns, kept, saleQuote, sell, homesValue, monthlyNow, commuteAt, commuteWeek, comfortAt, repayQuote, repay, missed,
    commuteBase, letQuote, letOut, stopLet, tenants, rentIn };
})();
