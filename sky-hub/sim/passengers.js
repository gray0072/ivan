'use strict';

// Sky Hub — the passengers as flows through each terminal (game.day.terms[id].q): a departure's passengers come
// between PAX_ARRIVE[kind] minutes before it leaves; those with bags (CHECKIN_SHARE) queue at the check-in counters,
// the rest go straight to security; every passenger passes security (the security fee), an international one passport
// control; once through, the free time left before boarding is spent in the shops (× the terminal kind's spend × its
// brands) and the drivers pay the car park (as far as its places go). Arrivals leave the aircraft at the stand, pass
// passport control when they come from abroad and wait at the baggage claim for the carts (sim/turnaround.js). The
// bags checked in are sorted at the terminal's rate (its own baggage room, the baggage halls): a bag not sorted when
// its flight pushes back is lost. Queues are groups [flight id, passengers, minute joined, arriving 0/1], first come
// first served; a long queue makes a task for the player's hands (open a counter, a lane, a booth). Used by
// sim/month.js (Day.step), sim/turnaround.js, sim/terminal.js (the crowds) and sim/market.js. Events: queueLong { b, which,
// minutes, capacity } (a long queue, once an hour of game time per queue; capacity: every desk is open already). `longQueues` lists
// the queues that need the player (ui/hud.js).

const Passengers = {
  // minutes a passenger joining a queue now would wait (99 when it is closed and people stand in it)
  wait(b, which) {
    const s = game.day && game.day.terms[b.id];
    if (!s) return 0;
    const q = s.q[which].reduce((a, c) => a + c[1], 0);
    if (q < 0.5) return 0;
    const n = Terminal.open(b, which === 'checkin' ? 'counters' : which === 'security' ? 'lanes' : 'booths');
    const rate = (which === 'checkin' ? DESK_RATE : which === 'security' ? LANE_RATE : BOOTH_RATE) * this.deskK();
    return n > 0 ? q / (n * rate) : 99;
  },
  // bags a minute a terminal's bags are sorted: its own room, the baggage halls and sorting systems of the airport
  // shared by the terminals — session 4 · A2: by their flights (the airlines in each), so an empty terminal takes
  // nothing from the busy ones (equal shares while no airline flies yet)
  bagRate(b) {
    const halls = game.buildings.filter((o) => o.type === 'bagHall' && !o.build).length;
    const sys = game.buildings.filter((o) => o.type === 'bagSystem' && !o.build).length;
    // its own baggage room by its size (the old size's while it grows; TERMINALS bags, BAG_RATE_TERMINAL without)
    const T = TERMINALS[b.kind] && TERMINALS[b.kind][b.build && b.build.from !== undefined ? b.build.from : b.size];
    const own = T && T.bags ? T.bags : BAG_RATE_TERMINAL;
    return (own + (halls * BAG_RATE_HALL + sys * BAG_RATE_SYSTEM) * this.bagShare(b)) * Events.k('bags');
  },
  // a terminal's share of the airport's baggage halls and systems: its airlines' flights of all (a split airline half
  // in each of its two terminals)
  bagShare(b) {
    let mine = 0, all = 0;
    for (const id of Object.keys(game.airlines)) {
      const al = game.airlines[id];
      if (!al.term || !(al.flights > 0)) continue;
      all += al.flights;
      if (al.term2) { if (al.term === b.id || al.term2 === b.id) mine += al.flights / 2; }
      else if (al.term === b.id) mine += al.flights;
    }
    return all > 0 ? mine / all : 1 / Math.max(1, Terminal.list().length);
  },
  // session 4: × the desks' rates now — an event (flu, a power cut, a cyber attack) and the heat (tired people)
  deskK() { return Events.k('desks') * (1 - 0.12 * Weather.heat()); },
  join(q, id, n, t, arr) {
    if (!(n > 1e-6)) return;
    const last = q[q.length - 1];
    if (last && last[0] === id && last[3] === arr && t - last[2] < 1) last[1] += n;
    else q.push([id, n, t, arr]);
  },
  // a flight's passengers that are still in a queue
  queued(f) {
    const s = f.term && game.day.terms[f.term];
    if (!s) return 0;
    let n = 0;
    for (const k of ['checkin', 'security', 'passport']) for (const c of s.q[k]) if (c[0] === f.id && !c[3]) n += c[1];
    return n;
  },
  // a flight that will not leave (or leaves without them): its departing passengers leave the queues
  drop(f) {
    const s = f.term && game.day.terms[f.term];
    if (!s) return;
    for (const k of ['checkin', 'security', 'passport']) s.q[k] = s.q[k].filter((c) => c[0] !== f.id || c[3]);
  },
  // the arrivals of a flight leave the aircraft (sim/turnaround.js): passport control when from abroad, else the claim
  arrive(f, t) {
    if (!f.paxArr || !f.term) return;
    const b = run.byId.get(f.term);
    if (!b) return;
    const s = Terminal.state(b);
    if (f.intl) this.join(s.q.passport, f.id, f.paxArr, t, 1);
    else this.toClaim(b, f, f.paxArr, t);
  },
  toClaim(b, f, n, t) {
    const s = Terminal.state(b), share = Math.min(1, BAGS_PER_PAX[b.kind] * 1.2);
    this.join(s.q.claim, f.id, n * share, t, 1);
    game.day.st.paxArr += n;
  },

  step(t, dt) {
    const d = game.day;
    // new departing passengers at the doors
    for (const f of d.flights) {
      if (!f.booked || !f.term || f.st === 'diverted' || f.st === 'cancelled' || f.offBlock !== null || (f.tr && f.tr.ready !== null)) continue;
      const b = run.byId.get(f.term);
      if (!b) continue;
      const [first, last] = PAX_ARRIVE[b.kind], a = f.std - first, z = f.std - last;
      if (t + dt <= a || t >= z) continue;
      const n = f.booked * (Math.min(t + dt, z) - Math.max(t, a)) / (first - last);
      const s = Terminal.state(b), ci = CHECKIN_SHARE[b.kind];
      this.join(s.q.checkin, f.id, n * ci, t, 0);
      this.join(s.q.security, f.id, n * (1 - ci), t, 0);
    }
    for (const b of Terminal.list()) this.terminal(b, t, dt);
  },
  // one terminal's queues for a step
  terminal(b, t, dt) {
    const d = game.day, s = Terminal.state(b), st = d.st, kind = b.kind;
    const fl = (id) => this.flight(id);
    const serve = (q, cap, which, fn) => {
      while (cap > 1e-9 && q.length) {
        const c = q[0], x = Math.min(cap, c[1]), w = t - c[2];
        c[1] -= x; cap -= x;
        const f = fl(c[0]);
        if (f && !c[3]) { f.waitSum += x * w; }
        st.wait[which] += x * w; st.waited[which] += x;
        if (w > st.maxWait[which]) st.maxWait[which] = w;
        if (f) fn(f, x, c[3]);
        if (c[1] < 1e-6) q.shift();
      }
    };
    // check-in: the bags go to the baggage room
    const bagsPer = BAGS_PER_PAX[kind] / CHECKIN_SHARE[kind], dk = this.deskK();
    serve(s.q.checkin, Terminal.open(b, 'counters') * DESK_RATE * dk * dt, 'checkin', (f, x) => {
      this.join(s.q.security, f.id, x, t, 0);
      const bags = x * bagsPer;
      f.bagsOut += bags;
      const last = s.bags[s.bags.length - 1];
      if (last && last[0] === f.id) last[1] += bags; else s.bags.push([f.id, bags]);
    });
    // security: the security fee; passport control for international flights
    serve(s.q.security, Terminal.open(b, 'lanes') * LANE_RATE * dk * dt, 'security', (f, x) => {
      this.earn('security', x * SECURITY_FEE * Flights.chargeK(f));
      if (f.intl) this.join(s.q.passport, f.id, x, t, 0);
      else this.through(b, f, x, t);
    });
    // passport control: departing and arriving passengers share the booths
    serve(s.q.passport, Terminal.open(b, 'booths') * BOOTH_RATE * dk * dt, 'passport', (f, x, arr) => {
      if (arr) this.toClaim(b, f, x / Math.min(1, BAGS_PER_PAX[kind] * 1.2) , t);
      else this.through(b, f, x, t);
    });
    // the baggage claim: the passengers with bags wait for their flight's carts
    const keep = [];
    for (const c of s.q.claim) {
      const f = fl(c[0]);
      const at = f && f.tr ? f.tr.bagsAt : null;
      if (f && (at === null || at === undefined || t < at)) { keep.push(c); continue; }
      const w = t - c[2];
      st.wait.claim += c[1] * w; st.waited.claim += c[1];
      if (w > st.maxWait.claim) st.maxWait.claim = w;
      if (f) f.arrWait = (f.arrWait || 0) + c[1] * w;
    }
    s.q.claim = keep;
    // the bags sorted onto their flights
    let cap = this.bagRate(b) * dt;
    while (cap > 1e-9 && s.bags.length) {
      const c = s.bags[0], x = Math.min(cap, c[1]);
      c[1] -= x; cap -= x;
      const f = fl(c[0]);
      if (f) f.bagsSorted = (f.bagsSorted || 0) + x;
      if (c[1] < 1e-6) s.bags.shift();
    }
    // the people airside, waiting to board
    let air = 0;
    for (const f of d.flights) if (f.term === b.id && f.offBlock === null && !(f.tr && f.tr.board !== null)) air += f.checked;
    s.airside = air;
    // long queues: a task for the player's hands, and a word for the screen
    this.watch(b, 'checkin', 'counters', CHECKIN_TASK_WAIT, 'checkin', t);
    this.watch(b, 'security', 'lanes', SEC_TASK_WAIT, 'lane', t);
    if (Terminal.hasPassport(b)) this.watch(b, 'passport', 'booths', BOOTH_TASK_WAIT, 'booth', t);
    // the agents and screeners at work cost by the hour
    Finance.flow('desks', -(Terminal.open(b, 'counters') * DESK_COST_HOUR + Terminal.open(b, 'lanes') * LANE_COST_HOUR + Terminal.open(b, 'booths') * BOOTH_COST_HOUR) * countryDef().wage * dt / 60);
  },
  watch(b, which, what, waitAt, task, t) {
    const w = this.wait(b, which), s = Terminal.state(b);
    if (w >= waitAt && Terminal.open(b, what) < Terminal.usable(b, what)) Tasks.need(task, b.id);
    s.long = s.long || {};
    if (w >= QUEUE_LONG_WAIT && !(s.long[which] > t)) {
      s.long[which] = t + 60;
      GameEvents.emit('queueLong', { b, which, minutes: Math.round(w), capacity: Terminal.open(b, what) >= Terminal.usable(b, what) });
    }
  },
  // (round 6 · group 2) the queues that are long now AND cannot be cut by opening one more desk — every counter, lane or booth
  // the terminal has is open already, so it is the player's to decide (more desks, a bigger terminal): [{ b, which, what, minutes }].
  // A long queue with desks still to open is the tray's task or the team's or system's work: no sign for it (the HUD's badge, ui/hud.js)
  longQueues() {
    const out = [];
    if (!game.day) return out;
    for (const b of Terminal.list()) {
      for (const [which, what] of [['checkin', 'counters'], ['security', 'lanes'], ['passport', 'booths']]) {
        if (which === 'passport' && !Terminal.hasPassport(b)) continue;
        const w = this.wait(b, which);
        if (w >= QUEUE_LONG_WAIT && Terminal.open(b, what) >= Terminal.usable(b, what)) out.push({ b, which, what, minutes: Math.round(w) });
      }
    }
    return out;
  },
  // passengers through to the gates: the shops in the time left before boarding, the car park
  through(b, f, x, t) {
    f.checked += x;
    const free = clamp((f.std - BOARD_LEAD - t) / SHOP_MINUTES_FULL, 0, 1);
    this.earn('shops', x * SHOP_SPEND * Terminal.spendK(b, f) * free * countryDef().price);
    // (round 5 · group 2: the passengers' free time, for the estimates of what a brand adds — Terminal.freeAvg)
    const d = game.day, dst = d.st;
    dst.shopFree = (dst.shopFree || 0) + x * free; dst.shopPax = (dst.shopPax || 0) + x;
    const drivers = x * DRIVER_SHARE[b.kind] * (1 - Market.transitShare());
    const park = Math.min(drivers, Math.max(0, d.parkLeft));
    d.parkLeft -= park;
    this.earn('parking', park * PARKING_FEE * countryDef().price);
    d.st.paxDep += x;
  },
  earn(kind, n) { Finance.flow(kind, n); },
  flight(id) { return Flights.get(id); }
};
