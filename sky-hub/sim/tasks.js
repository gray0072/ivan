'use strict';

// Sky Hub — the player's hands: the task tray (SPEC.md › Hands, people, automation, level 0). Every job of a service
// still worked by hand becomes a task with a deadline ring (game.day.tasks): "SK 412 lands in 4 min — choose a stand",
// "Send the fuel truck and the baggage carts to SK 412" (the turnaround), "Check-in queue 14 min — open a counter",
// "Security queue 18 min — open a lane", "Passport queue 12 min — open a booth". One tap does the obvious thing
// (Actions.doTask: `obvious`), or the player picks (a stand: drag the plane to it, Actions.assignStand). A task not
// done by its deadline — or one that finds the tray full (TRAY_MAX) — goes to the duty officer, who does it
// DUTY_LATE minutes later and right only DUTY_RIGHT of the time (a far stand, lost bags). A service run by people or
// a system (session 3: game.domains, sim/systems.js `route`) does its tasks itself after its delay — except the share a
// team short of people or on strike, or a broken system's staff who forgot the manual way, leave to the tray
// (st.tasks.back counts those). `Q` takes the oldest task.
// Session 4 — the services that had no hands' task get one: send the snow ploughs (plough: a runway under snow,
// sim/weather.js), de-ice a departure (deice: sim/turnaround.js), chase the elk or the birds off a runway (animal),
// call the technicians to the stuck belts (fix), call a lost child's parents (child) — the last three from the day's
// event (sim/events.js). Session 4 · A2: call boarding (board, the information service): by hand the airport's one
// announcer calls one boarding at a time, so a flight leaving within BOARD_CALL_GAP minutes of another waits for the
// player's tap (sim/turnaround.js) — the work by hand grows faster than the flights. Session 4 playtest · A2: from rank
// GREET_MIN_RANK the guests of some flights (business jets, a charter group in the peak season, a delegation on a
// long-haul or national flight) ask for the director in person: greet (the information service's work only by hand —
// no team or system takes it); done, the airline is pleased (GREET_MOOD), left to the duty officer it is not.
// Used by sim/flights.js, sim/turnaround.js, sim/passengers.js, sim/pace.js, Actions and the tray.
// Events: taskNew { task }, taskDone { task, by: 'player' | 'duty' | 'team' | 'system', late }, taskExpired { task }.

const TASK_ICONS = { stand: '🛬', turn: '⛽', checkin: '🧳', lane: '🛂', booth: '🛃', plough: '❄️', deice: '🧊', animal: '🐦', fix: '🔧', child: '🧒', board: '📢', greet: '🎩', chain: '🤝' };
// the kinds whose target is a flight (a flight that left takes them with it)
const FLIGHT_TASKS = ['stand', 'turn', 'deice', 'board', 'greet'];

const Tasks = {
  pending(kind, target) {
    const d = game.day;
    return d.tasks.some((k) => k.kind === kind && k.target === target) || d.later.some((k) => k.kind === kind && k.target === target);
  },
  // do the guests of this flight (it has just arrived at its stand) ask for the director?
  greets(f) {
    if (game.rank < GREET_MIN_RANK || !AIRLINES[f.al]) return false;
    const d = game.day, k = AIRLINES[f.al].kind;
    // (round 3 · BAL: at most GREET_DAY_MAX a day — on the islands the business jets and the charter groups made 8–15 a day, 97 % of the tray)
    if (!d || (d.greeted || 0) >= GREET_DAY_MAX) return false;
    const yes = k === 'business' ? true
      : k === 'charter' ? Calendar.seasonDemand() >= GREET_PEAK && hash2(f.id, hashString(f.no || ''), game.month) < GREET_CHARTER
        : k === 'longhaul' || k === 'national' ? hash2(f.id, hashString(f.no || ''), game.month) < GREET_DELEGATION : false;
    if (yes) d.greeted = (d.greeted || 0) + 1;
    return yes;
  },
  // a job for the hands: in the tray (or with the team, the system, the duty officer)
  need(kind, target) {
    const d = game.day;
    if (!d || this.pending(kind, target)) return;
    const t = game.clock, dom = TASK_DOMAIN[kind];
    const jobs = d.st.jobs || (d.st.jobs = {});    // (playtest round 4 · D47: the day's jobs of each service, by hand or not: the Ops centre shows the load)
    jobs[dom] = (jobs[dom] || 0) + 1;
    // a team or a system does it (sim/systems.js route: the team as far as its absence and strikes let it, a broken
    // system's staff as far as their drill lets them); the rest comes to the tray
    const r = kind === 'greet' || kind === 'chain' ? null : Systems.route(dom, kind, target);
    if (r) {
      d.later.push({ kind, target, at: t + r.delay, by: r.by, right: r.right, dom });
      return;
    }
    if ((game.domains[dom] || 0) > 0) d.st.tasks.back = (d.st.tasks.back || 0) + 1;
    const task = { id: ++d.taskId, kind, target, t0: t, due: t + TASK_DEADLINE[kind] * diff().taskTime };
    d.st.tasks.made++;
    if (d.tasks.length >= TRAY_MAX) { d.st.tasks.overflow++; this.toDuty(task); return; }
    // round 3 · BAL: the tray takes at most TRAY_RATE_MAX tasks an hour of game time (a bank of arrivals is not a bank of taps)
    const admitted = d.admitted || (d.admitted = []);
    while (admitted.length && admitted[0] <= t - TRAY_RATE_WINDOW) admitted.shift();
    if (admitted.length >= TRAY_RATE_MAX) { d.st.tasks.overflow++; this.toDuty(task); return; }
    admitted.push(t);
    d.tasks.push(task);
    GameEvents.emit('taskNew', { task });
  },
  toDuty(task) {
    game.day.later.push({ kind: task.kind, target: task.target, at: Math.max(game.clock, task.due) + DUTY_LATE[task.kind], by: 'duty', right: DUTY_RIGHT, id: task.id });
  },
  // a flight that left: its tasks go
  drop(flightId) {
    const d = game.day;
    const keep = (k) => k.target !== flightId || FLIGHT_TASKS.indexOf(k.kind) < 0;
    d.tasks = d.tasks.filter(keep);
    d.later = d.later.filter(keep);
  },
  valid(kind, target) {
    if (kind === 'stand') { const f = Flights.get(target); return !!f && !Flights.over(f) && f.inBlock === null && (!f.stand || f.st === 'hold'); }
    if (kind === 'turn') { const f = Flights.get(target); return !!f && !!f.tr && (f.tr.fuel === 'asked' || f.tr.bags === 'asked'); }
    if (kind === 'deice') { const f = Flights.get(target); return !!f && !!f.tr && f.tr.deice === 'asked'; }
    if (kind === 'board') { const f = Flights.get(target); return !!f && !!f.tr && f.tr.call === 'asked'; }
    if (kind === 'greet') { const f = Flights.get(target); return !!f && !!f.tr && f.inBlock !== null && f.offBlock === null; }
    if (kind === 'plough') { const rw = run.byId.get(target); return !!rw && rw.type === 'runway' && Weather.snowOn(target) >= SNOW_TASK_MM && !Weather.ploughing(target); }
    if (kind === 'animal' || kind === 'fix' || kind === 'child' || kind === 'chain') return Events.taskValid(kind, target);
    const b = run.byId.get(target);
    if (!b || b.type !== 'terminal') return false;
    if (kind === 'checkin') return Terminal.open(b, 'counters') < Terminal.usable(b, 'counters');
    if (kind === 'lane') return Terminal.open(b, 'lanes') < Terminal.usable(b, 'lanes');
    if (kind === 'booth') return Terminal.open(b, 'booths') < Terminal.usable(b, 'booths');
    return false;
  },
  // what one tap does: the best stand; open enough counters to bring the queue down (one or two)
  obvious(kind, target) {
    if (kind === 'stand') { const f = Flights.get(target), st = f && Stands.best(f); return st ? st.id : null; }
    return null;
  },
  // does the job → true when done (false: cannot yet — no free stand)
  execute(kind, target, choice, by) {
    if (!this.valid(kind, target)) return true;
    const t = game.clock;
    switch (kind) {
      case 'stand': {
        const f = Flights.get(target), st = Stands.get(choice);
        if (!st || !Stands.assign(f, st)) return false;
        return true;
      }
      case 'turn': {
        // the baggage carts now, the fuel truck once the passengers are off (sim/turnaround.js)
        const f = Flights.get(target);
        if (f.tr.bags === 'asked') Turnaround.startBags(f, t, choice === 'lost');
        if (f.tr.fuel === 'asked') f.tr.fuel = 'queued';
        return true;
      }
      case 'deice': return Turnaround.startDeice(Flights.get(target), t);
      case 'board': { const f = Flights.get(target); f.tr.call = 'done'; return true; }
      case 'greet': {
        const f = Flights.get(target), al = game.airlines[f.al];
        if (al) al.mood = clamp(al.mood + (by === 'player' ? GREET_MOOD.done : GREET_MOOD.missed), 0, 100);
        return true;
      }
      case 'plough': return Weather.plough(target, t);
      case 'animal': case 'fix': case 'child': case 'chain': return Events.taskDo(kind, target, by, true, t);
      case 'checkin': case 'lane': case 'booth': {
        const b = run.byId.get(target), what = { checkin: 'counters', lane: 'lanes', booth: 'booths' }[kind];
        const which = { checkin: 'checkin', lane: 'security', booth: 'passport' }[kind];
        const rate = { counters: DESK_RATE, lanes: LANE_RATE, booths: BOOTH_RATE }[what];
        const s = Terminal.state(b), q = s.q[which].reduce((a, c) => a + c[1], 0);
        const want = Math.ceil(q / (QUEUE_OK_MIN * rate));
        const n = Terminal.open(b, what), add = clamp(want - n, 1, 2);
        Terminal.setOpen(b, what, n + add);
        return true;
      }
    }
    return false;
  },
  // every step: missed deadlines go to the duty officer; the duty officer's (and the teams') jobs fall due
  step(t) {
    const d = game.day, st = d.st;
    const keep = [];
    for (const k of d.tasks) {
      if (!this.valid(k.kind, k.target)) { st.tasks.vanished++; continue; }
      if (t >= k.due) { st.tasks.expired++; this.toDuty(k); GameEvents.emit('taskExpired', { task: k }); }
      else keep.push(k);
    }
    d.tasks = keep;
    const later = [];
    for (const k of d.later) {
      if (t < k.at) { later.push(k); continue; }
      if (!this.valid(k.kind, k.target)) continue;
      const right = k.right >= 1 || hash2(Math.round(t * 4), hashString(String(k.target)), game.month) < k.right;
      let choice = this.obvious(k.kind, k.target);
      if (k.kind === 'stand' && !right) {
        const f = Flights.get(k.target), poor = Stands.poor(f);
        if (poor) choice = poor.id;
        if (f) { f.extraTaxi = (f.extraTaxi || 0) + 4; Finance.spend('fines', DUTY_FINE * countryDef().price); }
      }
      if (k.kind === 'turn' && !right) choice = 'lost';
      if (!this.execute(k.kind, k.target, choice, k.by)) { k.at = t + TASK_TICK_MIN; later.push(k); continue; }
      if (k.by === 'duty') st.tasks.duty++;
      else { st.tasks.team++; if (k.by === 'system') st.tasks.system = (st.tasks.system || 0) + 1; if (k.dom) { const b = st.byDom || (st.byDom = {}); b[k.dom] = (b[k.dom] || 0) + 1; } }
      GameEvents.emit('taskDone', { task: k, by: k.by, late: true });
    }
    d.later = later;
  },
  // the player does a task: one tap (the obvious choice) or the one picked (a stand id) → true when done
  doTask(id, choice) {
    const d = game.day;
    if (!d) return false;
    const k = d.tasks.find((x) => x.id === id);
    if (!k) return false;
    if (!this.valid(k.kind, k.target)) { d.tasks = d.tasks.filter((x) => x !== k); return false; }
    const c = choice !== undefined && choice !== null ? choice : this.obvious(k.kind, k.target);
    if (!this.execute(k.kind, k.target, c, 'player')) return false;
    d.tasks = d.tasks.filter((x) => x !== k);
    d.st.tasks.player++;
    GameEvents.emit('taskDone', { task: k, by: 'player', late: false });
    return true;
  },
  oldest() { const d = game.day; return d && d.tasks.length ? d.tasks.reduce((a, b) => (b.t0 < a.t0 ? b : a)) : null; },
  // the tray's line of a task: { icon, text, short, left (minutes to the deadline), share (0..1 of the ring left), flight, b } — round 7 · Д+Е: `short` is what the
  // tray card shows ("Fuel SK 526", "Stand for SK 526", "Check-in 12 min"), `text` the whole sentence of its tooltip
  label(k) {
    const t = game.clock, left = Math.max(0, k.due - t), share = clamp(left / Math.max(0.1, k.due - k.t0), 0, 1);
    let text = '', short = '', f = null, b = null;
    if (k.kind === 'stand' || k.kind === 'turn') {
      f = Flights.get(k.target);
      const no = f ? f.no : '';
      if (k.kind === 'stand') {
        const m = f ? Math.max(0, Math.round((f.landAt || f.eta) - t)) : 0;
        text = f && f.landed !== null ? tr('{no} is waiting on the taxiway — choose a stand', { no })
          : tr('{no} lands in {m} min — choose a stand', { no, m });
        short = tr('Stand for {no}', { no });
      } else {
        // (round 5 · group 2: with no fuel farm the supplier's own truck comes — the task says so, and the airport earns no fuel fee)
        const own = Turnaround.trucks() > 0, carts = !!(f && f.tr && f.tr.bags === 'asked');
        text = carts ? (own ? tr('Send the fuel truck and the baggage carts to {no}', { no }) : tr("Send the supplier's fuel truck and the baggage carts to {no}", { no }))
          : (own ? tr('Send the fuel truck to {no}', { no }) : tr("Send the supplier's fuel truck to {no}", { no }));
        short = carts ? tr('Fuel and bags {no}', { no }) : tr('Fuel {no}', { no });
      }
    } else if (k.kind === 'deice') {
      f = Flights.get(k.target);
      text = tr('Frost — de-ice {no} before it leaves', { no: f ? f.no : '' });
      short = tr('De-ice {no}', { no: f ? f.no : '' });
    } else if (k.kind === 'board') {
      f = Flights.get(k.target);
      text = tr('Another flight is boarding — call boarding for {no}', { no: f ? f.no : '' });
      short = tr('Boarding {no}', { no: f ? f.no : '' });
    } else if (k.kind === 'greet') {
      f = Flights.get(k.target);
      text = tr('The guests of {no} are at the stand — go and meet them', { no: f ? f.no : '' });
      short = tr('Guests of {no}', { no: f ? f.no : '' });
    } else if (k.kind === 'plough') {
      const rw = run.byId.get(k.target);
      // (round 5 · group 2: with no snow plough depot a contractor's ploughs come, for a fee — the task says so)
      const depot = game.buildings.some((x) => x.type === 'snowDepot' && !x.build), mm = Math.round(Weather.snowOn(k.target));
      text = depot ? tr('Snow on the runway: {mm} mm — send the ploughs', { mm }) : tr("Snow on the runway: {mm} mm — send a contractor's ploughs", { mm });
      short = tr('Ploughs: {mm} mm', { mm });
      b = rw || null;
    } else if (k.kind === 'chain') {
      text = Events.taskText('chain', k.target);
    } else if (k.kind === 'animal' || k.kind === 'fix' || k.kind === 'child') {
      text = Events.taskText(k.kind, k.target);
      b = run.byId.get(k.target) || null;
    } else {
      b = run.byId.get(k.target);
      const which = { checkin: 'checkin', lane: 'security', booth: 'passport' }[k.kind];
      const m = b ? Math.round(Passengers.wait(b, which)) : 0;
      text = k.kind === 'checkin' ? tr('Check-in queue {m} min — open a counter', { m })
        : k.kind === 'lane' ? tr('Security queue {m} min — open a lane', { m }) : tr('Passport queue {m} min — open a booth', { m });
      short = k.kind === 'checkin' ? tr('Check-in {m} min', { m }) : k.kind === 'lane' ? tr('Security {m} min', { m }) : tr('Passport {m} min', { m });
    }
    return { icon: TASK_ICONS[k.kind], text, short: short || text, left, share, flight: f, b };
  }
};
