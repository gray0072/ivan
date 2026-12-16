'use strict';

// Sky Hub — a flight's life through the played day (game.day.flights), flight by flight: "choose a stand" before it
// lands (sim/tasks.js), the final approach along the runway's axis in the air, the touchdown and the roll to a
// turn-off, holding on the taxiway while it has no free stand, taxiing to the stand along the taxi network, the
// turnaround (sim/turnaround.js), the pushback, taxiing to the runway's holding point, waiting for a free and open
// runway, lining up and the take-off. Each moving part is a track (sim/runways.js Track: [t, u, v, z, hdg] points),
// so `pos` = { u, v, z, hdg } is worked out for any minute and the renderer reads it every frame (Flights.updatePos).
// An arrival with no free slot holds and diverts after HOLD_MAX; a departure that cannot leave within DEP_WAIT_MAX is
// cancelled. The fees are paid as it goes: landing at the touchdown, the passenger and cargo fees and the stand's
// parking at the pushback; a delay the airport caused costs a fine to its airline. Events: flightLanded,
// flightAtStand, pushback, flightDeparted, flightDiverted, flightCancelled.
//
// f.st: sched → inbound (the stand task is out) → approach (in the air and rolling) → hold (on a taxiway, no stand
//       yet) → taxiIn → turn (at the stand) → push (pushback and taxi out) → holdShort (at the runway) → takeoff →
//       gone; or diverted / cancelled.

const Flights = {
  index: null,
  get(id) {
    const d = game.day;
    if (!d) return null;
    if (!this.index || this.index.day !== d || this.index.n !== d.flights.length) {
      this.index = { day: d, n: d.flights.length, map: new Map(d.flights.map((f) => [f.id, f])) };
    }
    return this.index.map.get(id) || null;
  },
  over(f) { return f.st === 'gone' || f.st === 'diverted' || f.st === 'cancelled'; },
  onGround(f) { return f.st === 'hold' || f.st === 'taxiIn' || f.st === 'turn' || f.st === 'push' || f.st === 'holdShort'; },
  // × every fee of a flight: its terminal kind's, the charge level set for it, its discount, the country's prices
  // (round 5 · group 2: `level` asks what it would be at another charge level: the terminal card's "if raised / lowered")
  // (round 9 · 2) the base fee is the airline's own kind's: a domestic or low-cost airline in an international terminal (its own is full or missing) paid the
  // international fees (× 1.6 against × 1 / × 0.5), so building only international terminals was the best plan; the charge level is the terminal's, which the player sets
  chargeK(f, level) {
    const b = f.term && run.byId.get(f.term), kind = b ? b.kind : 'dom';
    return TERMINAL_KINDS[this.feeKind(f)].fees * CHARGE_LEVELS[level || game.charges[kind]] * Airlines.feeK(f.al) * countryDef().price;
  },
  // the terminal kind whose base fee a flight pays: its airline's own (cargo and business aviation: the terminal's, or domestic)
  feeKind(f) {
    const own = f.al && AIRLINES[f.al] ? Airlines.termKind(f.al) : null;
    if (own) return own;
    const b = f.term && run.byId.get(f.term);
    return b ? b.kind : 'dom';
  },
  heavy(f) { return AIRCRAFT[f.type].mtow > 150; },
  rollMin(f) { return this.heavy(f) ? ROLL_MIN_TILES.heavy : AIRCRAFT[f.type].engines === 'prop' ? ROLL_MIN_TILES.prop : ROLL_MIN_TILES.jet; },
  rollLen(f) { return this.heavy(f) ? ROLL_TILES.heavy : AIRCRAFT[f.type].engines === 'prop' ? ROLL_TILES.prop : ROLL_TILES.jet; },

  step(t) {
    const d = game.day;
    for (const f of d.flights) {
      switch (f.st) {
        case 'sched':
          if (t >= f.eta - STAND_TASK_LEAD) { f.st = 'inbound'; if (!f.stand) Tasks.need('stand', f.id); }
          break;
        case 'inbound':
          if (t >= f.eta - APPROACH_MIN) this.tryLand(f, t);
          break;
        case 'approach':
          if (f.landed === null && t >= f.landAt) this.touchdown(f);
          if (t >= f.trackEnd) { f.st = 'hold'; f.holdFrom = t; this.toStand(f, t); }
          break;
        case 'hold': this.toStand(f, t); break;
        case 'taxiIn':
          if (t >= f.trackEnd) Turnaround.begin(f, t);
          break;
        case 'turn': Turnaround.step(f, t); break;
        case 'push':
          if (t >= f.trackEnd) { f.st = 'holdShort'; f.holdFrom = t; }
          break;
        case 'holdShort': this.tryTakeOff(f, t); break;
        case 'takeoff':
          if (f.airborne === null && t >= f.airborneAt) {
            f.airborne = f.airborneAt;
            game.day.st.dep++;
            GameEvents.emit('flightDeparted', { f });
          }
          if (t >= f.trackEnd) { f.st = 'gone'; f.pos = null; }
          break;
      }
    }
  },

  // ── arriving ──
  tryLand(f, t) {
    const A = AIRCRAFT[f.type];
    const st = f.stand ? Stands.get(f.stand) : null;
    const rw = Runways.pick(Math.max(t + APPROACH_MIN, f.eta), false, A.runway, st) || Runways.pick(t + APPROACH_MIN, false, 0, st);
    if (rw) {
      const plan = this.landPlan(f, rw);
      const start = Runways.firstFree(rw, Math.max(f.eta, t + APPROACH_MIN) - 0.5, plan.dur, 0);
      if (start !== null) { this.land(f, rw, plan, start + 0.5); return; }
    }
    if (f.holdFrom === null) f.holdFrom = t;
    if (t - f.eta > HOLD_MAX) {
      const whys = rw ? [] : Runways.list().map((b) => Runways.closedWhy(b, t));
      // (round 4b · I10) with several closed runways the loss is the airport's if any of them is closed for a reason of its own (snow, fog), the
      // sky's (LOST_SKY_K) only if all are: the first closed one used to name it, and snow on the second was written off as wind
      const why = rw ? 'runway' : (whys.find((w) => w && LOST_SKY_WHY.indexOf(w) < 0) || whys.find((w) => w) || 'runway');
      this.divert(f, why);
    }
  },
  // where it lands and turns off: { rw, dir, g, touch (along), exit (runway tile), off (the tile beside it), dur }
  landPlan(f, rw) {
    const g = Runways.geo(rw), dir = Runways.dir(rw), min = TOUCH_TILES + this.rollMin(f);
    const target = f.stand ? Stands.get(f.stand) : null;
    const field = target ? Taxi.field('stand:' + target.id, target.tiles) : null;
    let pick = null;
    const offs = Runways.turnoffs(rw).map((k) => ({ k, along: (dir ? g.n - 1 - k : k) + 0.5 })).sort((a, b) => a.along - b.along);
    for (const o of offs) {
      const off = this.offTile(g, o.k, field);
      if (off < 0) continue;
      if (o.along >= min && (!field || field[off] < Infinity)) { pick = { along: o.along, k: o.k, off }; break; }
      pick = { along: o.along, k: o.k, off };
    }
    if (!pick) pick = { along: g.n - 0.5, k: dir ? 0 : g.n - 1, off: -1 };
    const roll = Math.max(1, pick.along - TOUCH_TILES);
    const dur = 0.5 + roll / ROLL_SPEED + 1.5 / TAXI_SPEED;
    return { g, dir, exitAlong: pick.along, exitK: pick.k, off: pick.off, roll, dur };
  },
  // the network tile beside runway tile k (off the runway), the nearest to the target by the field
  offTile(g, k, field) {
    const i = Runways.tileAt(g, 0, k), x = i % game.W, y = (i - x) / game.W;
    let best = -1;
    for (const [dx, dy] of SIDE_STEP) {
      const nx = x + dx, ny = y + dy;
      if (!inMap(nx, ny)) continue;
      const j = idx(nx, ny);
      if (!Taxi.passable(j) || Taxi.isRunway(j) || Taxi.blocked(j)) continue;
      if (best < 0 || (field && field[j] < field[best])) best = j;
    }
    return best;
  },
  land(f, rw, p, tt) {
    const g = p.g, th = Runways.thr(g, p.dir), sg = th.sg;
    const pt = (along) => Runways.at(g, th.s + sg * along);
    const tr = [];
    const far = pt(TOUCH_TILES - APPROACH_TILES), touch = pt(TOUCH_TILES), exit = pt(p.exitAlong);
    Track.add(tr, tt - APPROACH_MIN, far[0], far[1], APPROACH_TILES * TILE_M * GLIDE_TAN * ALT_PX_PER_M);
    Track.add(tr, tt, touch[0], touch[1], 0);
    const mid = pt(TOUCH_TILES + p.roll * 0.65);
    Track.add(tr, tt + p.roll / ROLL_SPEED * 0.45, mid[0], mid[1], 0);
    let te = tt + p.roll / ROLL_SPEED;
    Track.add(tr, te, exit[0], exit[1], 0);
    let at = Runways.tileAt(g, 0, p.exitK);
    if (p.off >= 0) {
      const ou = p.off % game.W + 0.5, ov = Math.floor(p.off / game.W) + 0.5;
      te += Math.hypot(ou - exit[0], ov - exit[1]) / TAXI_SPEED;
      Track.add(tr, te, ou, ov, 0);
      at = p.off;
    }
    Runways.hold(rw, tt - 0.5, te - tt + 0.5);
    f.st = 'approach'; f.rw = rw.id; f.dir = p.dir; f.landAt = tt; f.track = tr; f.trackEnd = te; f.at = at;
    if (f.holdFrom !== null && tt - f.eta > 5) game.day.st.held++;
  },
  touchdown(f) {
    f.landed = f.landAt;
    const A = AIRCRAFT[f.type];
    const landing = A.mtow * LANDING_FEE_PER_T * this.chargeK(f);
    Finance.earn('landing', landing);
    f.fees = landing;   // (round 3 · BAL: what the flight pays the airport, for the cap of its delay fine)
    game.day.st.arr++;
    if (!game.stats.firstFlight) game.stats.firstFlight = { month: game.month, clock: f.landed, no: f.no };
    GameEvents.emit('flightLanded', { f });
  },
  // from the taxiway (or the turn-off) to its stand when it has one and the stand is free
  toStand(f, t) {
    if (!f.stand) return;
    const st = Stands.get(f.stand);
    if (!st) { f.stand = null; if (!Tasks.pending('stand', f.id)) Tasks.need('stand', f.id); return; }
    const s = Stands.state(st.id);
    if (s.occ && s.occ !== f.id) return;
    const field = Taxi.field('stand:' + st.id, st.tiles);
    let path = Taxi.path(f.at, field);
    if (!path) return;
    s.occ = f.id; s.res = null;
    const tr = [];
    const p0 = Track.at(f.track, t) || { u: f.at % game.W + 0.5, v: Math.floor(f.at / game.W) + 0.5, z: 0, hdg: 0 };
    Track.add(tr, t, p0.u, p0.v, 0);
    tr[0][4] = p0.hdg;
    let te = Track.line(tr, t, Taxi.points(path), TAXI_SPEED, 0);
    te = Track.line(tr, te, [[st.u, st.v]], TAXI_SPEED, 0);
    f.track = tr; f.trackEnd = te; f.st = 'taxiIn';
    if (f.extraTaxi) { f.trackEnd += f.extraTaxi; tr.push([f.trackEnd, st.u, st.v, 0, tr[tr.length - 1][4]]); f.extraTaxi = 0; }
  },

  // ── leaving ──
  // the turnaround is done and it is time (sim/turnaround.js): fees, delay, the pushback and the way to the runway
  pushback(f, t) {
    this.depart(f, t);
    this.planOut(f, t);
  },
  // the accounts of a departure: its delay and the airport's part of it, the fees, a fine, lost bags, the meters
  depart(f, t) {
    const d = game.day, A = AIRCRAFT[f.type];
    f.offBlock = t;
    f.delay = Math.max(0, t - f.std);
    f.adelay = Math.max(0, t - Math.max(f.std, f.earliest || f.std));
    const pax = Math.max(0, Math.round(f.checked));
    const fee = (kind, v) => { Finance.earn(kind, v); f.fees = (f.fees || 0) + v; };
    if (pax) fee('pax', pax * PAX_FEE * this.chargeK(f));
    if (f.freight) fee('cargo', f.freight * CARGO_FEE_PER_T * this.chargeK(f));
    if (f.inBlock !== null && t - f.inBlock > STAND_FREE_MIN) fee('stands', (t - f.inBlock - STAND_FREE_MIN) / 60 * STAND_FEE_HOUR * A.mtow / 80 * countryDef().price);
    // (round 3 · BAL: a flight's delay fine is at most DELAY_FINE_FEE_X × what the flight paid the airport — a jammed summer peak at Spain's capital fined 740 M a month against 300 M of income and bankrupted a sensible game)
    if (f.adelay > ONTIME_MIN) Finance.spend('fines', Math.min(Math.min(f.adelay - ONTIME_MIN, DELAY_FINE_CAP_MIN) * DELAY_FINE_MIN * A.mtow / 80 * Airlines.temper(f.al).punctual * countryDef().price, (f.fees || 0) * DELAY_FINE_FEE_X));
    // bags not sorted onto it are lost
    const lost = Math.max(0, Math.round((f.bagsOut || 0) - (f.bagsSorted || 0)));
    if (lost) { f.lostBags += lost; d.st.lostBags += lost; this.dropBags(f); }
    d.st.offBlock++;
    d.st.delaySum += f.delay; d.st.adelaySum += f.adelay;
    if (f.delay <= ONTIME_MIN) d.st.onTime++;
    d.st.paxBoarded += pax;
    const types = game.stats.types || (game.stats.types = {});
    types[f.type] = (types[f.type] || 0) + 1;
    Meters.departed(f);
    f.standWas = f.stand;
    Stands.release(f);
    Passengers.drop(f);
    Tasks.drop(f.id);
    GameEvents.emit('pushback', { f });
  },
  // the pushback and the way to the runway's holding point
  planOut(f, t) {
    const A = AIRCRAFT[f.type], st = Stands.get(f.standWas || f.stand);
    // the runway in use, its threshold into the wind
    const rw = Runways.pick(t + 5, true, A.runway, st) || Runways.pick(t + 5, true, 0, st) || Runways.list().find((b) => Runways.serves(b, st)) || Runways.list()[0];
    if (!rw) { this.cancel(f, 'runway'); return; }
    const g = Runways.geo(rw), dir = Runways.dir(rw), thr = Runways.tileAt(g, dir, 0);
    const field = Taxi.field('thr:' + rw.id + ':' + dir, [thr]);
    const from = st && st.entry >= 0 ? st.entry : Taxi.nearest(f.pos ? f.pos.u : 0, f.pos ? f.pos.v : 0, 3);
    let path = from >= 0 ? Taxi.path(from, field) : null;
    if (!path) path = [thr];
    // the part on its own runway holds it (session 4: crossing another runway on the way does not count as the line-up)
    let r = path.findIndex((i) => Taxi.isRunway(i) && run.occ[i] === rw.id);
    if (r < 0) r = path.length;
    const taxi = path.slice(0, Math.max(1, r)), onRw = path.slice(r);
    const tr = [];
    const sp = st ? [st.u, st.v] : [f.pos.u, f.pos.v];
    Track.add(tr, t, sp[0], sp[1], 0);
    tr[0][4] = st ? st.hdg : (f.pos ? f.pos.hdg : 0);
    const pts = Taxi.points(taxi);
    // the push: backwards to the first point of the way
    Track.add(tr, t + PUSH_MIN, pts[0][0], pts[0][1], 0, true);
    let te = t + PUSH_MIN + ENGINE_START_MIN;
    Track.add(tr, te, pts[0][0], pts[0][1], 0);
    te = Track.line(tr, te, pts.slice(1), TAXI_SPEED, 0);
    f.track = tr; f.trackEnd = te; f.st = 'push'; f.rw = rw.id; f.dir = dir; f.rwPath = onRw.length ? onRw : [thr];
  },
  dropBags(f) {
    const s = f.term && game.day.terms[f.term];
    if (s) s.bags = s.bags.filter((c) => c[0] !== f.id);
  },
  tryTakeOff(f, t) {
    const rw = run.byId.get(f.rw);
    if (!rw || !Runways.list().includes(rw)) { this.cancel(f, 'runway'); return; }
    const g = Runways.geo(rw), dir = f.dir, th = Runways.thr(g, dir), sg = th.sg;
    const back = Track.length(Taxi.points(f.rwPath));
    const L = this.rollLen(f), T = 2 * L / ROTATE_SPEED;
    const hold = Track.at(f.track, t);
    const lineup = Math.hypot(hold.u - Taxi.points([f.rwPath[0]])[0][0], hold.v - Taxi.points([f.rwPath[0]])[0][1]);
    const dur = (back + lineup) / TAXI_SPEED + LINEUP_MIN + T;
    if (Runways.closedWhy(rw, t) || !Runways.free(rw, t, t + Math.max(dur, Runways.sep(rw)))) {
      if (t - f.holdFrom > DEP_WAIT_MAX) this.cancel(f, Runways.closedWhy(rw, t) || 'runway');
      return;
    }
    Runways.hold(rw, t, dur);
    const tr = [];
    Track.add(tr, t, hold.u, hold.v, 0);
    tr[0][4] = hold.hdg;
    let te = Track.line(tr, t, Taxi.points(f.rwPath), TAXI_SPEED, 0);
    const p0 = Runways.at(g, th.s + sg * 0.5);
    te = Track.line(tr, te, [p0], TAXI_SPEED, 0);
    // lined up into the wind
    te += LINEUP_MIN;
    tr.push([te, p0[0], p0[1], 0, Runways.hdg(g, dir)]);
    const at = (k) => Runways.at(g, th.s + sg * (0.5 + L * k));
    for (const [tk, sk] of [[0.5, 0.25], [0.75, 0.5625], [1, 1]]) { const q = at(sk); Track.add(tr, te + T * tk, q[0], q[1], 0); }
    const air = te + T;
    const climb = CLIMB_MIN * ROTATE_SPEED * 1.3, q = Runways.at(g, th.s + sg * (0.5 + L + climb));
    Track.add(tr, air + CLIMB_MIN, q[0], q[1], climb * TILE_M * CLIMB_TAN * ALT_PX_PER_M);
    f.track = tr; f.trackEnd = air + CLIMB_MIN; f.airborneAt = air; f.st = 'takeoff';
  },

  // ── when it goes wrong ──
  divert(f, why) {
    f.st = 'diverted'; f.why = why; f.pos = null;
    Stands.release(f); Tasks.drop(f.id); Passengers.drop(f);
    game.day.st.diverted++;
    if (why === 'runway' || why === 'stand') Finance.spend('fines', DIVERT_FINE * countryDef().price);
    Meters.lost(f);
    GameEvents.emit('flightDiverted', { f, why });
  },
  cancel(f, why) {
    f.st = 'cancelled'; f.why = why; f.pos = null;
    Stands.release(f); Tasks.drop(f.id); Passengers.drop(f);
    game.day.st.cancelled++;
    Meters.lost(f);
    GameEvents.emit('flightCancelled', { f, why });
  },
  // the day is over: what is still on the ground leaves in the night (late), what has not landed lands after it
  close() {
    const t = DAY_END;
    for (const f of game.day.flights) {
      if (this.over(f)) continue;
      if (f.st === 'sched' || f.st === 'inbound') { f.st = 'gone'; f.night = true; continue; }
      if (f.st === 'approach' && f.landed === null) this.touchdown(f);
      if (f.offBlock === null) {
        if (!f.inBlock) { f.inBlock = t; f.earliest = Math.max(f.std, (f.eta || t) + TAXI_STD + Airlines.turn(f.al, f.type)); }
        this.depart(f, t);
      }
      if (f.airborne === null) { f.airborne = t; game.day.st.dep++; }
      f.st = 'gone'; f.night = true; f.pos = null;
    }
  },

  // ── where everything is now, for the renderer ──
  updatePos(t) {
    const d = game.day;
    if (!d) return;
    for (const f of d.flights) {
      if (f.st === 'sched' || f.st === 'inbound' || this.over(f)) { f.pos = null; continue; }
      if (f.st === 'turn') {
        const st = Stands.get(f.stand);
        if (st) { f.pos = f.pos || {}; f.pos.u = st.u; f.pos.v = st.v; f.pos.z = 0; f.pos.hdg = st.hdg; continue; }
      }
      f.pos = Track.at(f.track, t, f.pos || {});
    }
  }
};
