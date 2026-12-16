'use strict';

// Sky Hub — the clock (SPEC.md › Time): every month one day is played from 05:00 to 23:30 flight by flight (Day:
// sim/flights.js, sim/passengers.js, sim/tasks.js), at the pace of sim/pace.js — a game hour is HOUR_SECONDS[pace]
// real seconds at 1× (busy with tasks in the tray, idle while flights run on their own, empty with none) — × the speed
// (SPEEDS). The sim always steps DAY_STEP game minutes at a time, so the day's result never depends on the pace or
// the frame rate; game.clock is the time of the last step and Month.now() the smooth time between steps for the
// drawing. Then the night counts the rest of the month at once: the played day's lines × the other days
// (DAYS_PER_MONTH − 1), the brands' rent, the loan's interest, the month's efficiency (the played day's score for
// DAY_WEIGHT, the services' level for the rest) moving the airlines' moods (they grow, cut, leave), the passengers of
// the year, the month's upkeep and wages, construction one night on, a brand for a free shop place, the next month —
// and lasts NIGHT_SECONDS for the eye before the dawn, which makes the next day's flights. Session 3: the dawn also
// brings the people's day (sim/people.js: absence, a flu wave, a strike, vetting, candidates) and the systems' troubles
// (sim/systems.js: a failed update, a power cut), every step the systems' breakdowns, and the night the people's month
// (morale, talks, strikes settled, chiefs) and the drill fading, before the books close (wages, IT, licences). Events: `night` { report },
// `dawn` { month, label }. Session 4: the day's weather (sim/weather.js) and its random event (sim/events.js) at dawn,
// both stepped through the day; the owner's asks checked every hour (sim/asks.js) and Safety's closures
// (sim/meters.js safetyCheck); the night moves Neighbours, Safety and Green (Meters.night), brings a new rank
// (sim/ranks.js), the debt's letter or the bankruptcy (sim/debt.js); the dawn makes a checkpoint (sim/checkpoints.js);
// game.over (bankrupt) stops the clock; game.stats.played counts the real seconds the clock ran.
// Called by game.js every frame (`Month.update(dt)`), by sim/cheats.js (Shift+N) and the tools.

// ── the played day: game.day ──
const Day = {
  // the day's flights from the airlines here, the wind, empty queues; `from`: a day picked up mid-way (an old save)
  begin(from) {
    const rnd = seededRandom(hashString('day:' + game.seed + ':' + game.month));
    const t0 = Math.max(DAY_START, from || DAY_START);
    game.day = {
      month: game.month, wind: Runways.makeWind(rnd), flights: [], nextId: 1,
      stands: {}, terms: {}, rw: {}, trucks: [], tasks: [], later: [], taskId: 0, hour: Math.floor(t0 / 60),
      away: {}, down: {}, downMin: {}, sched: [],     // session 3: the departments' absence, the systems' troubles
      parkLeft: Market.places() / PARK_DAYS,
      inc: { in: {}, out: {} },
      st: {
        scheduled: 0, arr: 0, dep: 0, offBlock: 0, onTime: 0, delaySum: 0, adelaySum: 0, held: 0, diverted: 0, cancelled: 0,
        paxDep: 0, paxArr: 0, paxBoarded: 0, missed: 0, lostBags: 0, vehicles: 0,
        wait: { checkin: 0, security: 0, passport: 0, claim: 0 }, waited: { checkin: 0, security: 0, passport: 0, claim: 0 },
        maxWait: { checkin: 0, security: 0, passport: 0, claim: 0 },
        tasks: { made: 0, player: 0, team: 0, duty: 0, expired: 0, overflow: 0, vanished: 0, back: 0 }, byDom: {}
      }
    };
    run.vehicles = [];
    run.busyUntil = 0;
    for (const b of Terminal.list()) Terminal.state(b);
    const d = game.day;
    d.wx = Weather.make();
    Weather.dawn();
    Events.dawn();
    d.flights = Schedule.make().filter((f) => f.eta >= t0 + 10);
    d.st.scheduled = d.flights.length;
    People.dawn();
    Systems.dawn();
    Events.afterSchedule();
    Meters.safetyCheck();
    Airlines.maybeOffer();
    Asks.check();
    return d;
  },
  // one step of DAY_STEP game minutes at minute t
  step(t) {
    const d = game.day;
    Weather.step(t);
    Events.step(t);
    Systems.step(t);
    Flights.step(t);
    Passengers.step(t, DAY_STEP);
    Tasks.step(t);
    // an airline offer may come any hour (the first one as soon as the airport works)
    const h = Math.floor(t / 60);
    if (h !== d.hour) { d.hour = h; Airlines.maybeOffer(); Meters.safetyCheck(); Asks.check(); }
  },
  // the tools and Shift+N: the day stepped on to minute `min` (no drawing, no pace)
  runTo(min) {
    if (!game.day) this.begin(game.clock);
    while (game.phase === 'day' && game.clock < Math.min(min, DAY_END)) { this.step(game.clock); game.clock += DAY_STEP; }
    run.dayAcc = 0;
    Flights.updatePos(game.clock);
    Vehicles.updatePos(game.clock);
  },
  // the day's score 0..1 and its parts: the tasks done in time, the departures on time, the queues, the bags
  score() {
    const st = game.day.st, k = st.tasks;
    const done = k.player + k.team + k.duty;
    const tasks = done ? (k.player + k.team + 0.4 * k.duty) / done : 1;
    const moves = st.offBlock + st.diverted + st.cancelled;
    const onTime = moves ? st.onTime / moves : 1;
    let w = 0, n = 0;
    for (const q of ['checkin', 'security', 'passport']) { w += st.wait[q]; n += st.waited[q]; }
    const avg = n ? w / n : 0;
    const queues = clamp(1 - Math.max(0, avg - QUEUE_OK_MIN) / 20, 0, 1);
    const bagsAll = st.paxBoarded * 0.5 + st.paxArr * 0.5;
    const bags = clamp(1 - (bagsAll ? st.lostBags / bagsAll * 10 : 0), 0, 1);
    const W = DAY_SCORE_W;
    const score = W.tasks * tasks + W.onTime * onTime + W.queues * queues + W.bags * bags;
    return { score, tasks, onTime, queues, bags, wait: avg };
  },
  // the efficiency of the services (level 0: the duty officer; a team with its absence and skill, a system with the
  // time it was down: sim/systems.js eff)
  baseEff() { return Systems.effAll(); },
  // the day is over: what is still out finishes in the night → its summary
  end() {
    const d = game.day;
    d.tasks = []; d.later = [];   // nothing left for the hands
    Flights.close();
    const sc = this.score(), st = d.st;
    return {
      score: sc, flights: st.scheduled, arr: st.arr, dep: st.dep, onTime: st.onTime, offBlock: st.offBlock,
      delay: st.offBlock ? st.delaySum / st.offBlock : 0, airportDelay: st.offBlock ? st.adelaySum / st.offBlock : 0,
      diverted: st.diverted, cancelled: st.cancelled, held: st.held,
      lost: d.flights.filter((f) => f.st === 'diverted' || f.st === 'cancelled').reduce((o, f) => { o[f.why] = (o[f.why] || 0) + 1; return o; }, {}),
      paxDep: Math.round(st.paxDep), paxArr: Math.round(st.paxArr), missed: st.missed, lostBags: st.lostBags,
      maxWait: Object.assign({}, st.maxWait), tasks: Object.assign({}, st.tasks), inc: d.inc, fuel: st.fuel ? Object.assign({}, st.fuel) : null,
      shop: { free: st.shopFree || 0, pax: st.shopPax || 0 }
    };
  }
};

const Month = {
  // how fast the day goes now: 'busy' | 'idle' | 'empty' (sim/pace.js sets run.pace every frame)
  pace() { return HOUR_SECONDS[run.pace] ? run.pace : 'empty'; },
  paceInfo() { if (!game) return null; const w = this.waitWhy(); return w ? Pace.res('hold', w, 0, 1) : Pace.mode(); },
  // the clock waits while a new airport cannot work yet (no flight has ever landed and Market.works says no) and the
  // player has a tool, a ghost or a drag in hand (game.js reports it through hand()): months of building cost 3–4 M each of
  // upkeep, and a newcomer needs half a minute for one action. A speed (or Space) pressed on purpose (run.holdOff)
  // lets it run — until the tool in hand changes: hand() and toolPicked() end that leave (round 5 · H1: it used to last for
  // the whole game, and the nights then ran at 20 s a month under every later tool).
  held() { return !!game && run.hold && !run.holdOff && !game.over && !game.stats.firstFlight && !Market.works().ok; },
  // why the clock stands now, for the HUD's pace chip (the only place that says it): null | 'start' (a new game, paused before
  // its first tool) | 'hold' | 'holdTouch' (a tool in hand; a touch screen has no Space)
  waitWhy() {
    if (!game) return null;
    if (this.held()) return typeof isCoarsePointer !== 'undefined' && isCoarsePointer ? 'holdTouch' : 'hold';
    return run.startHold && !run.speed ? 'start' : null;
  },
  // the UI reports every frame whether a tool, a ghost or a drag is in hand; a change of that ends a speed's leave to run
  hand(on) { on = !!on; if (on !== run.hold) run.holdOff = false; run.hold = on; },
  // a (new) tool was picked: the clock waits again, also from one tool straight to another
  toolPicked() { run.holdOff = false; },
  speed() { return SPEEDS[run.speed] || 0; },
  setSpeed(i) { run.speed = clamp(i | 0, 0, SPEEDS.length - 1); GameEvents.emit('speed', { speed: run.speed }); },
  // a task came to the tray while the clock runs faster than SPEED_ON_TASK (4×: its deadline is under 2 real seconds,
  // and an unanswered task goes to the duty officer): back to that speed; true when it slowed the game down (track C)
  // (round 9, the owner: "the speed keeps falling to 1× and does not come back after the task") the speed it had is kept in run.speedBack and comes back
  // with speedBackCheck once the tray is empty
  slowForTask() {
    if (!game || SPEEDS[run.speed] <= SPEEDS[SPEED_ON_TASK]) return false;
    if (run.speedBack === null || run.speedBack === undefined) run.speedBack = run.speed;
    this.setSpeed(SPEED_ON_TASK);
    return true;
  },
  // every frame: the tray is empty (or the day is over) and the clock still runs at SPEED_ON_TASK → the speed before the task comes back; a speed the player chose
  // meanwhile (anything but SPEED_ON_TASK and the pause) cancels it, and a pause (a screen open, ⏸) only waits
  speedBackCheck() {
    const back = run.speedBack;
    if (back === null || back === undefined || !game) return;
    if (run.speed !== SPEED_ON_TASK) { if (run.speed) run.speedBack = null; return; }
    if (game.phase === 'day' && game.day && game.day.tasks.length) return;
    run.speedBack = null;
    this.setSpeed(back);
    GameEvents.emit('speedBack', { speed: back });
  },
  // 0..1 through the played day
  dayFraction() { return clamp((this.now() - DAY_START) / (DAY_END - DAY_START), 0, 1); },
  // the smooth minute of the day for the drawing (game.clock is the last step's)
  now() { return game ? Math.min(DAY_END, game.clock + (game.phase === 'day' ? run.dayAcc : 0)) : DAY_START; },

  // dt real seconds since the last frame
  update(dt) {
    if (!game || game.over) return;
    this.speedBackCheck();
    const s = this.speed();
    if (game.phase === 'day' && !game.day) Day.begin(game.clock);
    if (!s || !(dt > 0)) { if (game.phase === 'day') Pace.update(); return; }
    if (this.held()) { if (game.phase === 'day') Pace.update(); return; }
    game.stats.played = (game.stats.played || 0) + dt;
    if (game.phase === 'night') {
      run.nightLeft -= dt * s;
      if (run.nightLeft <= 0) this.dawn();
      return;
    }
    let hs = Pace.update();
    run.dayAcc += dt * s * 60 / hs;
    while (run.dayAcc >= DAY_STEP && game.phase === 'day') {
      Day.step(game.clock);
      game.clock += DAY_STEP;
      run.dayAcc -= DAY_STEP;
      if (game.clock >= DAY_END) { game.clock = DAY_END; run.dayAcc = 0; this.night(); break; }
      // the pace changed with this step (a task appeared): the rest of the frame goes at the new pace
      const h2 = Pace.update();
      if (h2 !== hs) { run.dayAcc *= hs / h2; hs = h2; }
    }
    if (game.phase === 'day') {
      const t = this.now();
      Flights.updatePos(t);
      Vehicles.updatePos(t);
    }
  },

  // the day is over: the rest of the month in one go → the night report
  night() {
    const ended = game.month;
    if (game.phase === 'day' && game.day) Day.runTo(DAY_END);
    const day = game.day ? Day.end() : null;
    game.phase = 'night';
    game.clock = DAY_END;
    run.dayAcc = 0;
    // the other days of the month, like the played one
    const restDays = DAYS_PER_MONTH - 1, rest = { in: {}, out: {} };
    if (day) {
      for (const k of Object.keys(day.inc.in)) { const a = Math.round(day.inc.in[k] * restDays); Finance.earn(k, a); rest.in[k] = a; }
      let earned = 0;
      for (const k of Object.keys(rest.in)) earned += rest.in[k];
      for (const k of Object.keys(day.inc.out)) {
        let a = Math.round(day.inc.out[k] * restDays);
        if (k === 'fines') a = Math.min(a, Math.round(earned * FINES_MONTH_MAX)); // round 3 · BAL: one bad day does not become a month of fines
        Finance.spend(k, a); rest.out[k] = a;
      }
    }
    // round 5 · group 2: what the played day's fuelling stands for in a month — the refuellings by the airport's own trucks and by the supplier's, and the fee
    // the supplier's truck took (nothing is fined for it: it is money not earned) — and the passengers' free time in the shops (Terminal.freeAvg)
    if (day) {
      const f = day.fuel || { own: 0, lost: 0, noFarm: 0, missed: 0, missedNoFarm: 0 }, M = DAYS_PER_MONTH;
      const log = (game.stats.fuelLog || []).concat([{ month: ended, own: f.own * M, lost: f.lost * M, noFarm: f.noFarm * M, missed: Math.round(f.missed * M), missedNoFarm: Math.round(f.missedNoFarm * M) }]);
      game.stats.fuelLog = log.slice(-FUEL_LOG_MONTHS);
      if (day.shop.pax > 0) game.stats.shopFree = Math.round(day.shop.free / day.shop.pax * 1000) / 1000;
    }
    const rent = Math.round(Terminal.rent());
    if (rent) Finance.earn('rent', rent);
    const interest = Loans.night();
    Calendar.night();             // session 4 playtest · A2: the promotion's month
    // the month's efficiency: the played day for DAY_WEIGHT, the services' level for the rest
    const base = Day.baseEff();
    const eff = day && day.flights ? DAY_WEIGHT * day.score.score + (1 - DAY_WEIGHT) * base : base;
    game.stats.eff = Math.round(eff * 100) / 100;     // (playtest round 4 · D44: the Airlines screen and the meters' popup say it)
    if (game.day && game.day.st && game.day.st.jobs) game.stats.jobs = Object.assign({}, game.day.st.jobs);   // (D47: the last played day's jobs of each service)
    const before = Object.assign({}, game.meters);
    // session 3: the people's month (morale, talks, strikes, chiefs) and the systems' (the drill fades)
    const people = People.night();
    const systems = Systems.night();
    const airlines = Airlines.month(eff);
    // session 4: Neighbours, Safety, Green; the month's event's end
    const watch = Meters.night();
    const event = Events.night();
    const meters = Meters.month(before);
    // the passengers of the month and of the last 12
    const pax = day ? Math.round((day.paxDep + day.paxArr) * DAYS_PER_MONTH) : 0;
    // session 4 · A2: who did the played day's tasks, month by month (the last TASK_STATS_MONTHS): the player, the duty
    // officer (late, or the tray full), the teams, the systems
    if (day) {
      const k = day.tasks, sys = k.system || 0;
      game.stats.hands.push({ month: ended, made: k.made, player: k.player, duty: k.duty, team: Math.max(0, k.team - sys), system: sys, back: k.back || 0 });
      if (game.stats.hands.length > TASK_STATS_MONTHS) game.stats.hands.splice(0, game.stats.hands.length - TASK_STATS_MONTHS);
    }
    game.stats.paxMonths.push(pax);
    if (game.stats.paxMonths.length > MONTHS_PER_YEAR) game.stats.paxMonths.splice(0, game.stats.paxMonths.length - MONTHS_PER_YEAR);
    game.paxYear = game.stats.paxMonths.reduce((a, b) => a + b, 0);
    // round 4b · I7: the year's passengers at each month's end (Ranks.growth reads today's against three months ago: a winter dip does not read as "not growing")
    if (!game.stats.paxYearLog) game.stats.paxYearLog = [];
    game.stats.paxYearLog.push(game.paxYear);
    if (game.stats.paxYearLog.length > RANK_ETA_LOG) game.stats.paxYearLog.splice(0, game.stats.paxYearLog.length - RANK_ETA_LOG);
    const books = Finance.closeMonth();         // the month as it was played: what opens tonight is paid from the next
    // session 4: a new rank, the debt's letter (or the bankruptcy), the owner's asks
    const rank = Ranks.night();
    const debt = Debt.night();
    const notices = Debt.notices();       // round 4 · B27/B28/B31: warnings before the money runs out, the loan's rate rises, the state grant ends
    const asks = Asks.check(true);
    const finished = Construction.night();
    const brands = Terminal.fillPlaces(seededRandom(hashString('brands:' + game.seed + ':' + ended)));
    game.month++;
    game.day = null;
    run.vehicles = [];
    run.nightLeft = NIGHT_SECONDS;
    const report = {
      month: ended, label: Calendar.label(ended), next: Calendar.label(game.month),
      completed: finished.map((b) => ({ id: b.id, type: b.type, name: bName(b) })),
      building: Construction.list().map((b) => ({ id: b.id, type: b.type, name: bName(b), left: b.build.left })),
      upkeep: books.out.upkeep || 0, wages: books.out.wages || 0,
      spent: books.spent, income: books.income, out: books.out, in: books.in,
      money: game.money, change: books.income - books.spent,
      // session 2
      day, rest, rent, interest, loan: game.loan, eff, pax, paxYear: game.paxYear, meters,
      airlines, brands: brands.map((x) => ({ term: x.b.id, place: x.i, brand: x.brand })), offer: game.offer,
      // session 3
      people, systems, levels: Object.assign({}, game.domains),
      // session 4
      rank, debt, notices, asks, event, letters: watch.letters, risks: watch.risks, neighbours: watch.neighbours, green: watch.green,
      over: game.over || null
    };
    report.notOpen = Asks.notOpenText();        // track C: why the airport has no flights ('' when it works)
    GameEvents.emit('night', { report });
    return report;
  },
  // the next month's played day begins
  dawn() {
    if (game.over) return;
    game.phase = 'day';
    game.clock = DAY_START;
    run.nightLeft = 0;
    run.dayAcc = 0;
    game.day = null;
    Checkpoints.dawn();         // before the day begins: a checkpoint begins the same day again
    Day.begin();
    GameEvents.emit('dawn', { month: game.month, label: Calendar.label() });
  },
  // a whole month at once (Shift+N, the tools): the rest of the day, the night and the dawn → the night report
  skip() {
    let report = null;
    if (game.phase !== 'night') report = this.night();
    if (!game.over) this.dawn();
    return report;
  }
};
