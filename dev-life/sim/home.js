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
//   Home.quote(id) → { id, kind: 'rent' | 'buy', rent, price, down, fee, loan, rate, monthly, need, have, ok, comfy, why }
//                                     what a move costs now: `need` kr up front (down payment, the deed's fee, the van,
//                                     less what selling the own home brings), `monthly` the home's cost a month, `ok` the
//                                     money is there, `comfy` and BUY_BUFFER_MONTHS of costs stay; `why` an English key
//   Home.move(id) → bool              moves (pays, sells, takes the mortgage); emits `move` { home } and the 'move' hook
//   Home.pick(purpose) → id | null    the home the sim would choose: 'cheaper' | 'bigger' | 'couple' | 'buy' | 'leave'
//                                     (a place of one's own) | 'again' (the same kind, the landlord sells)
//   Home.act(what)                    a card's home action (sim/people.js passes S.flags.doHome): a home id or a purpose
//   Home.income() → kr                the household's money a month for a home (the job, the partner, the student's)
//   Home.rent() → kr                  the rent a month now (0 when owned: the mortgage and the fee are their own lines)
//   Home.commuteHours(kind, classes, work) → h   there and back a day (sim/routine.js rounds it)
//   Home.choresHours(kind) → h        chores & meals a day by the household, the food, the pet, the helpers
//   Home.mods() → { day: { meter: points }, focus, noise }   the household's effects (sim/meters.js sums them)
//   Home.size() → people living at home · Home.fits(id?) → bool
//   Home.buyHelper(id) / Home.dropHelper(id) → bool   HOME_HELPERS: dishwasher, robot-vacuum, cleaner, home-robot, car
//   Home.buyFurniture(id, paid?) → bool   HOME_FURNITURE (paid: false — a card took the money)
//   Home.setMeans(means) → bool       the way to work until the next move ('transit' after a stolen bike: fx commute)
//   Home.setFood({ fast, cook, canteen, delivery }) → bool · Home.setCoffee('none' | 'instant' | 'machine') → bool
//   Home.value() → kr                 what the own home would sell for now (0 when renting)
//   Home.rate(year?) → the mortgage's interest a year by the history (MORTGAGE_RATE)
//   Home.flags()                      the cards' flags for the home: landlordSells, dishwasher, robotVacuum (sim/people.js)
//   Home.day() / Home.month()         the clock (sim/clock.js)
//
// New fields (// CONTRACT: added by Home.ensure(), for the integrator to move into State.newLife): S.home.bought
// { id: hour } (furniture and helpers bought: lifestyle creep), S.home.cut { id: hour } (helpers cut back),
// S.home.tightDays (days money was tight, net, for the cheaper-home card), S.home.mustMove { from, by }; S.money.mortgage gets
// { loan0, rate0, since, price } besides the contract's { principal, rate, monthly, left, home }.

const Home = (() => {
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const byId = {};
  for (const h of HOMES) byId[h.id] = h;
  const LIVING = ['living', 'engaged', 'married'];
  const FOOD_KINDS = ['fast', 'cook', 'canteen', 'delivery'];
  const year = () => Cal.at(S.hour).y;

  function ensure() {
    const H = S.home;
    if (!H.bought || typeof H.bought !== 'object') H.bought = {};          // CONTRACT: new field (lifestyle creep)
    if (!H.cut || typeof H.cut !== 'object') H.cut = {};                   // CONTRACT: new field (cut-backs)
    if (typeof H.tightDays !== 'number') H.tightDays = 0;                  // CONTRACT: new field (never lost)
    if (!Array.isArray(H.helpers)) H.helpers = [];
    if (!Array.isArray(H.furniture)) H.furniture = [];
    if (H.mustMove === undefined) H.mustMove = null;                        // CONTRACT: new field { from, by } (a home to leave)
  }

  function def(id) { return byId[id || S.home.id] || null; }
  const owned = (h) => !!(h && h.buy);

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

  function commuteHours(kind, classes, work) {
    const h = def();
    const dist = h ? h.dist : S.home.commute.dist;
    let x = COMMUTE_MEANS_X[S.home.commute.means] || 1;
    if (hasHelper('car')) x = Math.min(x, HOME_HELPERS.car.commuteX);
    let c = 0;
    if (classes > 0) c = HOME_CAMPUS_H[dist] === undefined ? 0.5 : HOME_CAMPUS_H[dist];
    if (S.job && kind === 'weekday' && work > 0 && S.job.where !== 'remote') {
      const days = S.job.where === 'hybrid' ? (S.job.officeDays || 3) / 5 : 1;
      const way = (HOME_JOB_H[dist] === undefined ? 0.6 : HOME_JOB_H[dist]) + (JOB_PLACE_H[S.job.dist] === undefined ? 0.4 : JOB_PLACE_H[S.job.dist]);
      c = Math.max(c, way * days);
    }
    return c * x;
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
    if (pt && PARTNER_LOVE_DAY[pt.stage]) add('love', PARTNER_LOVE_DAY[pt.stage]);
    // the pet (sim/people.js): the household's
    if (S.people.pet) for (const m of Object.keys(PET_DAY)) add(m, PET_DAY[m]);
    // walking or cycling to work and classes
    const means = S.home.commute.means;
    if ((means === 'walk' || means === 'bike') && !hasHelper('car')) {
      const c = S.routine.plans.weekday.commute || 0;
      add('fitness', c * 5 / 7 * COMMUTE_ACTIVE_FITNESS);
    }
    // a baby at home without a door to a study: working or learning at home is hard
    const atHome = S.job ? (S.job.where === 'remote' ? 1 : S.job.where === 'hybrid' ? 0.4 : 0) : 0.3;
    if (atHome > 0 && !(h && h.door) && kidsHome().some((k) => Cal.age(k.born, S.hour) < 3)) out.focus += HOME_BABY_FOCUS * atHome;
    // the body's ailments (sim/body.js › illness and burnout)
    if (has(Body, 'lifeMods')) {
      const b = Body.lifeMods();
      out.focus += b.focus || 0;
      for (const m of Object.keys(b.day || {})) add(m, b.day[m]);
    }
    return out;
  }

  // ── buying and moving ──

  function liquid() { return S.money.cash + S.money.savings + S.money.fund; }

  // what the own home would bring when sold now, after the selling cost and the loan
  function value() { const h = def(); return owned(h) ? priceOf(h) : 0; }
  function saleNet() {
    const h = def();
    if (!owned(h)) return 0;
    const v = priceOf(h);
    return Math.round(v - v * SELL_COST_SHARE - (S.money.mortgage ? S.money.mortgage.principal : 0));
  }

  function homeCosts(h, price) {
    if (!owned(h)) return Money.price(h.rent || 0);
    const loan = price - Math.round(price * DOWN_SHARE);
    return Math.round(loan * rate() / 12 + loan * MORTGAGE_AMORT_YEAR / 12 + Money.price(h.fee || 0));
  }

  function quote(id) {
    const h = def(id);
    if (!h) return null;
    const move = id === 'parents' ? 0 : Money.price(HOME_MOVE_KR);
    const have = liquid() + Math.max(0, saleNet());
    const q = { id, kind: owned(h) ? 'buy' : 'rent', rent: 0, price: 0, down: 0, fee: 0, loan: 0, rate: 0, monthly: 0, need: move, have, ok: true, comfy: true, why: null };
    if (owned(h)) {
      q.price = priceOf(h);
      q.down = Math.round(q.price * DOWN_SHARE);
      q.fee = Math.round(q.price * BUY_FEE_SHARE);
      q.loan = q.price - q.down;
      q.rate = rate();
      q.need = q.down + q.fee + move;
    } else q.rent = Money.price(h.rent || 0);
    q.monthly = homeCosts(h, q.price);
    q.ok = have >= q.need;
    q.comfy = have >= q.need + BUY_BUFFER_MONTHS * q.monthly;
    if (!q.ok) q.why = owned(h) ? 'Not enough for the down payment' : 'Not enough for the move';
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

  function setMortgageLines() {
    const M = S.money.mortgage, h = def();
    if (M) upsertLine({ id: 'mortgage', kind: 'mortgage', amount: M.monthly, ref: M.home });
    else dropLine('mortgage');
    if (owned(h)) upsertLine({ id: 'utilities', kind: 'home', amount: Money.price(h.fee || 0), ref: h.id });
    else dropLine('utilities');
  }

  // again: a home of the same kind (another flat like this one, when the landlord sells)
  function move(id, again) {
    ensure();
    const h = def(id);
    if (!h || (id === S.home.id && !again)) return false;
    if (id !== 'parents' && !open(h)) return false;
    const q = quote(id);
    if (!q.ok && id !== 'parents') return false;
    // selling the own home first: what it brings, the loan paid off
    const old = def();
    if (owned(old)) {
      const v = priceOf(old);
      const net = Math.round(v - v * SELL_COST_SHARE);
      Money.add('sale', net);
      const debt = S.money.mortgage ? S.money.mortgage.principal : 0;
      if (debt > 0) { gather(debt); Money.bill('mortgage', debt); }
      S.money.mortgage = null;
      Events.feed('life', 'Sold the home for {n}', { n: net });
    }
    if (q.kind === 'buy') {
      if (!gather(q.down + q.fee)) return false;
      Money.spend('downpayment', q.down + q.fee);
      const amort = Math.round(q.loan * MORTGAGE_AMORT_YEAR / 12);
      const monthly = Math.round(q.loan * q.rate / 12) + amort;
      S.money.mortgage = { principal: q.loan, rate: q.rate, monthly, left: Math.ceil(q.loan / Math.max(1, amort)), home: id,
        loan0: q.loan, rate0: q.rate, since: S.hour, price: q.price };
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
    H.commute = { dist: h.dist, means: hasHelper('car') ? 'car' : COMMUTE_MEANS_BY_DIST[h.dist] || 'transit' };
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

  // paid: false when a card already took the money (the dishwasher and robot-vacuum cards set a flag)
  function buyHelper(id, paid) {
    ensure();
    const x = HOME_HELPERS[id];
    if (!x || hasHelper(id) || year() < x.from) return false;
    const kr = paid === false ? 0 : Money.price(x.kr || 0);
    if (kr > 0) { if (!gather(kr)) return false; if (!Money.spend('purchase', kr)) return false; }
    S.home.helpers.push(id);
    S.home.bought[id] = S.hour;
    delete S.home.cut[id];
    if (x.line) upsertLine({ id: x.line, kind: id === 'car' ? 'transport' : 'sub', amount: Money.price(x.monthly || 0), ref: id });
    if (id === 'car') S.home.commute.means = 'car';
    const NEW = { dishwasher: 'New at home: a dishwasher', 'robot-vacuum': 'New at home: a robot vacuum', cleaner: 'A cleaner comes every two weeks now',
      'home-robot': 'New at home: a home robot', car: 'You bought a car' };
    Events.feed('life', NEW[id] || NEW.dishwasher, {});
    Routine.fix();
    if (has(Clock, 'now')) Clock.now();
    return true;
  }

  function dropHelper(id) {
    ensure();
    const i = S.home.helpers.indexOf(id);
    if (i < 0) return false;
    S.home.helpers.splice(i, 1);
    delete S.home.bought[id];
    S.home.cut[id] = S.hour;
    const x = HOME_HELPERS[id];
    if (x && x.line) dropLine(x.line);
    if (id === 'car') { const h = def(); S.home.commute.means = COMMUTE_MEANS_BY_DIST[h ? h.dist : 'inner'] || 'transit'; }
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
    if (!COMMUTE_MEANS_X[means] || hasHelper('car') || S.home.commute.means === means) return false;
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
      if (M.principal <= 0) { S.money.mortgage = null; Events.feed('life', 'The mortgage is paid off!', {}); }
    }
    setMortgageLines();
    for (const id of S.home.helpers) {
      const x = HOME_HELPERS[id];
      if (x && x.line) upsertLine({ id: x.line, kind: id === 'car' ? 'transport' : 'sub', amount: Money.price(x.monthly || 0), ref: id });
    }
    for (const id of Object.keys(S.home.cut)) if (S.hour - S.home.cut[id] > CUTBACK_MONTHS * 24 * 31) delete S.home.cut[id];
    comfort();
  }

  return { def, available, quote, move, pick, act, rent, commuteHours, choresHours, mods, size, fits, buyHelper, dropHelper,
    buyFurniture, setMeans, setFood, setCoffee, value, rate, day, month, ensure, income, saleNet, flags };
})();
