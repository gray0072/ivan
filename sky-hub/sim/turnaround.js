'use strict';

// Sky Hub — the turnaround at the stand and the apron vehicles that do it. At the stand: the passengers off (by a jet
// bridge, the stairs, or the stairs and an apron bus at a remote stand), cleaning and catering (the airline's own),
// the bags and the fuel — one task for the player's hands as it reaches the stand: the baggage carts go at once, the
// fuel truck once the passengers are off (a free truck of the fuel farm, which earns the fuel fee; with none free, or no farm, the supplier's own truck
// comes at once — the flight never waits, the airport only misses the fee: `st.fuel`); boarding (from BOARD_LEAD
// before departure once everything is done; it waits for passengers still in the queues up to BOARD_WAIT_MAX past
// departure, then leaves without them), then the pushback at the departure time (sim/flights.js). The vehicles —
// fuel truck, baggage tug and carts, catering, stairs, apron bus, push tug, cargo loader — are live objects in
// run.vehicles with a track each (sim/runways.js Track): they drive the apron and the taxiways from their base (the
// fuel farm, the baggage hall, the terminal) to their place beside the aircraft, stay, and drive back. They are not
// saved: a game loaded mid-day goes on without the ones that were out. Used by sim/flights.js, sim/tasks.js and the
// renderer (Vehicles.list, each { id, type, flight, pos: { u, v, z, hdg }, load }). Session 4: in frost (Weather.icing
// at its departure) a departure needs de-icing before the pushback — a task as boarding starts (tr.deice 'asked' →
// 'going' → 'done'; DEICE_STAND_MIN at the stand, DEICE_PAD_MIN with a de-icing pad); lightning stops the ramp work
// (the fuel, the bags and the pushback wait); the events slow the fuel and the bags (Events.k 'turn', 'fuel').

const Turnaround = {
  bridge(f) { const st = Stands.get(f.stand); return !!(st && st.bridge); },
  // another passenger departure of the airport within BOARD_CALL_GAP minutes of its own: two boardings at once
  boardingNow(f) {
    return game.day.flights.some((o) => o !== f && Math.abs(o.std - f.std) < BOARD_CALL_GAP && o.st !== 'cancelled' && o.st !== 'diverted' && !o.cargo && !o.biz);
  },
  remote(f) { const st = Stands.get(f.stand); return !!(st && !st.contact); },
  pax(f) { return !f.cargo && !f.biz; },
  // the airport's own fuel trucks: the fuel farm's one and the bought ones (round 5 · group 2: none without a farm — the supplier's truck
  // then does all the fuelling and the airport earns no fuel fee)
  trucks() {
    const farm = game.buildings.find((b) => b.type === 'fuel' && !b.build);
    return farm ? 1 + ((farm.up && farm.up.trucks) || 0) : 0;
  },
  // the fee a refuelling of this aircraft would pay the airport (only its own truck earns it)
  fuelFee(f) { return AIRCRAFT[f.type].mtow * FUEL_FEE_PER_T * countryDef().price; },
  // round 5 · group 2: the fuelling as the farm's card, the night report and the hint tell it. The airport's own trucks, last month's refuellings by them and by the
  // supplier's truck, the fee that went to the supplier (`lost`: every truck of the airport was busy; `noFarm`: it has no farm), what the next truck (or the farm,
  // with none) costs a month and earns at most — all the missed fee, the peaks being short — and the months it takes to pay back. Nothing here is a penalty.
  fuelInfo() {
    const farm = game.buildings.find((b) => b.type === 'fuel' && !b.build), M = DAYS_PER_MONTH, wage = WAGE_MONTH * countryDef().wage;
    const log = game.stats.fuelLog || [], last = log.length ? log[log.length - 1] : null, today = game.day && game.day.st ? game.day.st.fuel || null : null;
    const up = BUILDINGS.fuel.upgrades.trucks, bought = farm ? (farm.up && farm.up.trucks) || 0 : 0;
    const src = last || (today ? { own: today.own * M, lost: today.lost * M, noFarm: today.noFarm * M, missed: today.missed * M, missedNoFarm: today.missedNoFarm * M } : null);
    const price = farm ? upgradeCheck(farm, 'trucks').cost : Invest.price('fuel');
    const costMonth = price * BUILDINGS.fuel.upkeep / MONTHS_PER_YEAR + (farm ? up.staff : BUILDINGS.fuel.staff) * wage;
    const earn = src ? Math.round(farm ? src.missed : src.missedNoFarm) : 0, net = earn - costMonth;
    return { farm, trucks: this.trucks(), bought, canBuy: !farm || bought < up.max, last: src, price, costMonth: Math.round(costMonth), earn, net: Math.round(net),
      months: net > 0 && price / net <= PAYBACK_NEVER ? price / net : null, lostPerDay: src ? (farm ? src.lost : src.noFarm) / M : 0 };
  },
  begin(f, t) {
    const st = Stands.get(f.stand);
    const s = Stands.state(f.stand);
    s.occ = f.id; s.res = null;
    f.inBlock = t; f.st = 'turn';
    const bridge = this.bridge(f), remote = this.remote(f), k = bridge ? BRIDGE_X : 1;
    const turn = Airlines.turn(f.al, f.type);
    const off = t + 1 + f.paxArr * DEBOARD_PER_PAX * k + (remote && f.paxArr ? BUS_MIN : 0);
    const bags = this.pax(f) && (f.paxArr > 0 || f.booked > 0) ? 'asked' : f.cargo ? 'going' : 'none';
    f.tr = { off, svc: t + turn * SVC_SHARE, fuel: 'asked', fuelAt: null, fuelEnd: null, bags, bagsEnd: f.cargo ? t + turn * 0.6 : null,
      bagsAt: bags === 'none' ? t : null, board: null, boardEnd: null, ready: null, arrived: false };
    f.earliest = Math.max(f.std, f.eta + TAXI_STD + turn);
    Tasks.need('turn', f.id);
    if (Tasks.greets(f)) Tasks.need('greet', f.id);
    // the vehicles that come by themselves
    if (st) {
      const A = AIRCRAFT[f.type];
      if (this.pax(f) && !bridge) Vehicles.visit('stairs', f, t, f.std - 2);
      if (this.pax(f) && !f.biz) Vehicles.visit('catering', f, t + 3, Math.max(t + 6, f.tr.svc));
      if (remote && f.paxArr && this.pax(f)) Vehicles.buses(f, t + 1, off, f.paxArr);
      if (f.cargo) Vehicles.visit('loader', f, t + 2, f.tr.bagsEnd);
      if (A.length > 50) Vehicles.visit('gpu', f, t + 1, f.std - 3);
    }
    GameEvents.emit('flightAtStand', { f, stand: f.stand });
  },
  step(f, t) {
    const tr = f.tr, d = game.day;
    if (!tr) return;
    // lightning: nobody works on the ramp, what is under way waits
    if (Weather.lightning(t)) {
      if (tr.fuel === 'going') tr.fuelEnd += DAY_STEP;
      if (tr.bags === 'going' && tr.bagsEnd !== null) tr.bagsEnd += DAY_STEP;
      if (tr.deice === 'going') tr.deiceEnd += DAY_STEP;
      tr.storm = true;
      if (!tr.arrived && t >= tr.off) { tr.arrived = true; Passengers.arrive(f, t); }
      return;
    }
    if (!tr.arrived && t >= tr.off) { tr.arrived = true; Passengers.arrive(f, t); }
    if (tr.bags === 'going' && t >= tr.bagsEnd) { tr.bags = 'done'; if (tr.bagsAt === null) tr.bagsAt = t + BAG_CLAIM_MIN; }
    // the fuel truck sent: it starts once the passengers are off and a truck is free
    if (tr.fuel === 'queued' && t >= tr.off) this.startFuel(f, t);
    if (tr.fuel === 'going' && t >= tr.fuelEnd) tr.fuel = 'done';
    // boarding
    const ready = t >= tr.off && t >= tr.svc && tr.fuel === 'done' && (tr.bags === 'done' || tr.bags === 'none');
    // session 4 · A2: by hand the airport's one announcer calls one boarding at a time — a flight leaving within
    // BOARD_CALL_GAP minutes of another waits for a boarding call (the task 'board': the player's tap, or the information team)
    if (tr.board === null && ready && t >= f.std - BOARD_LEAD && tr.call === undefined) {
      tr.call = this.pax(f) && this.boardingNow(f) ? 'asked' : 'none';
      if (tr.call === 'asked') Tasks.need('board', f.id);
    }
    if (tr.board === null && ready && t >= f.std - BOARD_LEAD && tr.call !== 'asked') {
      tr.board = t;
      GameEvents.emit('boardingStart', { f, stand: f.stand, term: f.term });
      if (tr.deice === undefined) {
        tr.deice = Weather.icing(f.std) ? 'asked' : 'none';
        if (tr.deice === 'asked') Tasks.need('deice', f.id);
      }
      const k = this.bridge(f) ? BRIDGE_X : 1, remote = this.remote(f) && f.booked > 0;
      tr.boardEnd = t + f.booked * BOARD_PER_PAX * k + (remote ? BUS_MIN : 0);
      if (remote && this.pax(f)) Vehicles.buses(f, t, tr.boardEnd, f.booked);
    }
    if (tr.board !== null && tr.ready === null && t >= tr.boardEnd) {
      const left = Passengers.queued(f);
      if (left < 0.5 && f.checked >= f.booked - 0.5 - left) tr.ready = t;
      else if (t >= f.std + BOARD_WAIT_MAX) {
        f.missed = Math.max(0, Math.round(f.booked - f.checked));
        d.st.missed += f.missed;
        Passengers.drop(f);
        tr.ready = t;
      }
    }
    if (tr.deice === 'going' && t >= tr.deiceEnd) tr.deice = 'done';
    if (tr.ready !== null && t >= f.std && (!tr.deice || tr.deice === 'none' || tr.deice === 'done')) {
      Vehicles.push(f, t);
      Flights.pushback(f, t);
    }
  },
  // the fuel truck sent: a free truck of the airport's drives over, fuels, drives back and the airport earns the fuel fee. Round 5 · group 2: with
  // none free (all busy, or no fuel farm at all) the supplier's own truck comes at once instead — the flight never waits and nothing is fined; what
  // the airport loses is the fee it would have earned, counted in game.day.st.fuel (`lost`: all its trucks were busy, `noFarm`: it has none)
  startFuel(f, t) {
    const d = game.day, tr = f.tr, n = this.trucks(), A = AIRCRAFT[f.type];
    while (d.trucks.length < n) d.trucks.push(0);
    const i = n > 0 ? d.trucks.slice(0, n).findIndex((busy) => busy <= t) : -1;
    const own = i >= 0, fee = this.fuelFee(f);
    const plan = Vehicles.plan('fuelTruck', f, 0, !own);
    const drive = plan ? Track.length(plan.pts) / VEHICLE_SPEED : 3;
    tr.fuelAt = t + drive;
    tr.fuelEnd = tr.fuelAt + A.mtow * FUEL_MIN_PER_T * Events.k('fuel', t) * Events.k('turn', t);
    tr.fuel = 'going';
    const fu = d.st.fuel || (d.st.fuel = { own: 0, lost: 0, noFarm: 0, missed: 0, missedNoFarm: 0 });
    if (own) {
      d.trucks[i] = tr.fuelEnd + drive;
      Finance.earn('fuel', fee);
      fu.own++;
    } else if (n > 0) { fu.lost++; fu.missed += fee; }
    else { fu.noFarm++; fu.missedNoFarm += fee; }
    tr.fuelBy = own ? 'own' : 'supplier';
    if (plan) Vehicles.add('fuelTruck', f, plan, tr.fuelAt, tr.fuelEnd, { load: 1, variant: own ? 0 : 2 });
  },
  // the de-icing truck sent (or the aircraft to the pad): its minutes and the fluid (sim/weather.js deice)
  startDeice(f, t) {
    const tr = f.tr;
    if (!tr || tr.deice !== 'asked') return false;
    tr.deice = 'going';
    tr.deiceEnd = t + Weather.deice(f, t);
    return true;
  },
  // the baggage carts sent: the tug and two carts drive over, unload and load, drive back (lost: some bags go astray)
  startBags(f, t, lost) {
    const tr = f.tr;
    if (!tr || tr.bags !== 'asked') return false;
    tr.bags = 'going';
    const plan = Vehicles.plan('bagTug', f);
    const drive = plan ? Track.length(plan.pts) / VEHICLE_SPEED : 3;
    tr.bagsEnd = t + drive + BAG_CART_MIN * Events.k('turn', t);
    tr.bagsAt = tr.bagsEnd + BAG_CLAIM_MIN;
    if (plan) {
      Vehicles.add('bagTug', f, plan, t + drive, tr.bagsEnd, {});
      for (let k = 1; k <= 2; k++) { const p = Vehicles.plan('bagCart', f, k); if (p) Vehicles.add('bagCart', f, p, t + drive + 0.1 * k, tr.bagsEnd, { load: 1 }); }
    }
    if (lost) { const n = Math.max(1, Math.round(f.paxArr * BAGS_PER_PAX.dom * LOST_BAG_SHARE)); f.lostBags += n; game.day.st.lostBags += n; }
    return true;
  }
};

// ── the apron vehicles: run.vehicles ──
const Vehicles = {
  // where a vehicle of a type comes from: a map point (`outside`: a contractor's vehicle, not the airport's own — it starts from the terminal side)
  base(type, f, outside) {
    const find = (t) => game.buildings.find((b) => b.type === t && !b.build);
    const centre = (b) => [b.x + b.w / 2, b.y + b.h / 2];
    if (type === 'fuelTruck' && !outside) { const b = find('fuel'); if (b) return centre(b); }
    if (type === 'bagTug' || type === 'bagCart') { const b = find('bagHall') || find('bagSystem'); if (b) return centre(b); }
    if (type === 'loader') { const b = find('cargo'); if (b) return centre(b); }
    const t = f.term && run.byId.get(f.term);
    if (t) { const r = terminalBuildingRect(t), s = SIDE_STEP[t.dir]; return [t.x + r.x + r.w / 2 + s[0] * 0.5, t.y + r.y + r.h / 2 + s[1] * 0.5]; }
    const st = Stands.get(f.stand);
    return st ? [st.u + 3, st.v + 3] : [f.pos.u + 3, f.pos.v + 3];
  },
  // its place beside the aircraft at the stand (metres along the nose, across to the right)
  spot(type, f, k) {
    const A = AIRCRAFT[f.type], st = Stands.get(f.stand), L = A.length, S = A.span;
    const off = {
      fuelTruck: [-2, S * 0.3], bagTug: [-L * 0.28, -5], bagCart: [-L * 0.28 - 4 * (k || 1), -5], catering: [L * 0.3, 5],
      stairs: [L * 0.36, -4], paxBus: [L * 0.1, -14], pushTug: [L / 2 + 3, 0], loader: [L * 0.2, -6], gpu: [L * 0.38, 3]
    }[type] || [0, 6];
    const h = st ? st.hdg : f.pos.hdg, u = st ? st.u : f.pos.u, v = st ? st.v : f.pos.v;
    // (round 5 · group 4: always on its own stand: a long aircraft's nose reaches past the stand's edge, and the push tug at it stood on the terminal)
    const lim = st ? st.b.w * TILE_M / 2 - 1 : 1e9;
    const a = clamp(off[0], -lim, lim) / TILE_M, c = clamp(off[1], -lim, lim) / TILE_M;
    return [u + Math.cos(h) * a - Math.sin(h) * c, v + Math.sin(h) * a + Math.cos(h) * c];
  },
  // ── the route of a vehicle (round 5 · group 4: it used to be a straight leg from the middle of its base to the nearest taxiway tile and a
  // straight leg from the stand's entry to its place, across whatever lay between — a terminal, a building, the grass, another stand) ──
  // the building it sets out from (as base() chooses it), or null
  baseBuilding(type, f, outside) {
    const find = (t) => game.buildings.find((b) => b.type === t && !b.build);
    if (type === 'fuelTruck' && !outside) { const b = find('fuel'); if (b) return b; }
    if (type === 'bagTug' || type === 'bagCart') { const b = find('bagHall') || find('bagSystem'); if (b) return b; }
    if (type === 'loader') { const b = find('cargo'); if (b) return b; }
    return f.term ? run.byId.get(f.term) || null : null;
  },
  // a tile a vehicle may drive on: a taxiway, an apron or a road with nothing built on it (a stand, a runway and every building are closed;
  // the stand it goes to is the field's target)
  roadable(j) {
    const l = game.layer[j];
    return (l === L_TAXIWAY || l === L_APRON || l === L_ROAD) && !run.occ[j];
  },
  // the distance field to a stand over the tiles vehicles may drive on (a road costs a little more than the apron), cached with the network
  field(st) {
    return Taxi.field('vr:' + st.id, st.tiles, { pass: (j) => this.roadable(j), cost: (j) => (game.layer[j] === L_ROAD ? 1.4 : 1) });
  },
  // where a base building lets vehicles out: the tiles beside it (a terminal only on its airside; a building with a front prefers it), each with the side
  // of the base it touches, and a penalty for the sides that are not the front
  exits(b) {
    const out = [], front = b.type === 'terminal' ? b.dir : BUILDINGS[b.type] && BUILDINGS[b.type].oriented ? (b.dir || 0) : -1;
    for (let d = 0; d < 4; d++) {
      if (b.type === 'terminal' && d !== b.dir) continue;
      for (const [x, y] of sideTiles(b, d)) out.push({ i: idx(x, y), x, y, d, pen: front >= 0 && d !== front ? 4 : 0 });
    }
    return out;
  },
  // the last leg inside the stand, from the point E where the route enters it to the vehicle's place: round the aircraft's body (a strip
  // along its nose line) when the straight line would cross it — by the nose or by the tail, the shorter way that is clear
  approach(st, f, E, to) {
    const A = AIRCRAFT[f.type], h = st.hdg, c = Math.cos(h), s = Math.sin(h), M = TILE_M;
    const loc = (p) => [((p[0] - st.u) * c + (p[1] - st.v) * s) * M, (-(p[0] - st.u) * s + (p[1] - st.v) * c) * M];
    const wor = (a, q) => [st.u + (a * c - q * s) / M, st.v + (a * s + q * c) / M];
    const L = A.length / 2, HW = VEHICLE_KEEP_OFF;
    const hit = (p, q) => {          // does the segment p → q (local metres) cross the body's box?
      let t0 = 0, t1 = 1;
      const d = [q[0] - p[0], q[1] - p[1]], lo = [-L - 1, -HW], hi = [L + 1, HW];
      for (let k = 0; k < 2; k++) {
        if (Math.abs(d[k]) < 1e-9) { if (p[k] < lo[k] || p[k] > hi[k]) return false; continue; }
        let a = (lo[k] - p[k]) / d[k], b = (hi[k] - p[k]) / d[k];
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        if (t0 >= t1) return false;
      }
      return true;
    };
    const e = loc(E), t = loc(to);
    if (!hit(e, t)) return [E, to];
    const half = st.b.w * M / 2 - 1.5, along = Math.min(L + 3, half), cross = HW + 2;
    // round the body: one corner, or two (one at each end, either side) — the shortest that never touches the box
    let best = null;
    const corners = [];
    for (const end of [1, -1]) for (const side of [1, -1]) corners.push([end * along, side * cross]);
    const vias = corners.map((a) => [a]);
    for (const a of corners) for (const b of corners) if (a !== b) vias.push([a, b]);
    for (const via of vias) {
      const pts = [e].concat(via, [t]);
      let ok = true, len = 0;
      for (let k = 1; k < pts.length; k++) { if (hit(pts[k - 1], pts[k])) ok = false; len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); }
      if (ok && (!best || len < best.len)) best = { pts, len };
    }
    return best ? best.pts.map((p, k) => (k === 0 ? E : k === best.pts.length - 1 ? to : wor(p[0], p[1]))) : [E, to];
  },
  // the way from its base to its place: { pts: [[u, v]…] } — out of the base's door onto the pavement, along taxiways, aprons and roads to the stand, then
  // inside the stand round the aircraft. A base with no pavement route to the stand (nothing joins them) sends the vehicle from the stand's own edge
  // nearest to it: it is just there, and it never crosses what lies between.
  plan(type, f, k, outside) {
    if (!f.stand) return null;
    const st = Stands.get(f.stand);
    if (!st) return null;
    const to = this.spot(type, f, k), base = this.baseBuilding(type, f, outside);
    const field = this.field(st);
    let best = null;
    if (base) for (const x of this.exits(base)) {
      const d = field[x.i];
      if (d < Infinity && (!best || d + x.pen < best.score)) best = Object.assign({ score: d + x.pen }, x);
    }
    if (!best) {
      // no base, or no way: start from the stand's entry (or its own edge); the aircraft's way in is the nearest thing to a service road
      const entry = st.entry >= 0 && field[st.entry] < Infinity ? st.entry : -1;
      if (entry < 0) { const p = [st.u, st.v]; return { pts: [p, to], from: p, to, nobase: true }; }
      best = { i: entry, x: entry % game.W, y: Math.floor(entry / game.W), d: -1, pen: 0 };
    }
    const path = Taxi.path(best.i, field);
    if (!path) { const p = [st.u, st.v]; return { pts: [p, to], from: p, to, nobase: true }; }
    // the stand tile where the path ends and the pavement tile before it
    const W = game.W, ctr = (i) => [i % W + 0.5, Math.floor(i / W) + 0.5];
    const lastP = path.length > 1 ? path[path.length - 2] : null;
    const pts = [];
    if (base && best.d >= 0) {
      const [dx, dy] = SIDE_STEP[best.d], c0 = ctr(best.i);
      pts.push([c0[0] - dx * 0.52, c0[1] - dy * 0.52]);       // (SIDE_STEP[d] runs from the base to the tile: the edge they share, a hair inside the base)
    }
    const paved = lastP === null ? [] : path.slice(0, path.length - 1);
    for (const p of Taxi.points(paved)) pts.push(p);
    // where it enters the stand: the middle of the shared edge of the last pavement tile and the stand tile (the exit tile itself when it is in the stand)
    let E;
    if (lastP === null) E = pts.length ? pts[0] : ctr(best.i);        // (the door is on the stand's edge itself)
    else { const a = ctr(lastP), b = ctr(path[path.length - 1]); E = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    for (const p of this.approach(st, f, E, to)) pts.push(p);
    return { pts: pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-6), from: pts[0], to };
  },
  // a vehicle that drives `plan` to arrive at tArrive, stays to tLeave, then drives back
  add(type, f, plan, tArrive, tLeave, o) {
    const d = game.day, len = Track.length(plan.pts), drive = len / VEHICLE_SPEED;
    const tr = [];
    Track.line(tr, tArrive - drive, plan.pts, VEHICLE_SPEED, 0);
    const back = plan.pts.slice().reverse();
    if (tLeave > tArrive) tr.push([tLeave, plan.to[0], plan.to[1], 0, tr[tr.length - 1][4]]);
    Track.line(tr, Math.max(tLeave, tArrive), back.slice(1), VEHICLE_SPEED, 0);
    const v = { id: 'v' + (++run.vehicleId), type, flight: f.id, track: tr, end: Track.end(tr), pos: null, load: (o && o.load) || 0, variant: o && o.variant !== undefined ? o.variant : run.vehicleId % 8 };
    run.vehicles.push(v);
    if (d) d.st.vehicles++;
    return v;
  },
  // a vehicle that comes by itself to stay from tArrive to tLeave
  visit(type, f, tArrive, tLeave) {
    const p = this.plan(type, f);
    if (p) this.add(type, f, p, tArrive, Math.max(tArrive, tLeave), {});
  },
  // (2026-12-20, the owner: "the buses to the stands must be seen") the apron buses of a remote stand: one for each BUS_SEATS passengers (at most BUS_MAX),
  // one after another — each comes, takes its share at the door and drives back to the terminal while the next one comes
  buses(f, t0, t1, pax) {
    const n = clamp(Math.ceil((pax || 0) / BUS_SEATS), 1, BUS_MAX), step = Math.max(1, (t1 - t0) / n);
    for (let k = 0; k < n; k++) this.visit('paxBus', f, t0 + k * step, Math.min(t1, t0 + (k + 1) * step));
  },
  // the push tug at the pushback: it pushes with the aircraft, then drives back
  push(f, t) {
    const st = Stands.get(f.stand);
    if (!st) return;
    const plan = this.plan('pushTug', f), nose = this.spot('pushTug', f), pts = plan ? plan.pts : [this.base('pushTug', f), nose];
    const tr = [];
    Track.line(tr, t - Math.max(2, Track.length(pts) / (VEHICLE_SPEED * 2)), pts, VEHICLE_SPEED * 2, 0);
    const v = { id: 'v' + (++run.vehicleId), type: 'pushTug', flight: f.id, track: tr, end: t + PUSH_MIN + 3, pos: null, load: 0, variant: 0, follow: true };
    run.vehicles.push(v);
  },
  list() { return run.vehicles; },
  // every frame: positions; those whose way is over go
  updatePos(t) {
    const out = [];
    for (const v of run.vehicles) {
      if (t > v.end) continue;
      if (v.follow) {
        // the push tug at the aircraft's nose while it is pushed, then off to the side
        const f = Flights.get(v.flight);
        const fp = f && f.pos;
        if (fp && t <= (f.offBlock || 0) + PUSH_MIN) {
          const L = AIRCRAFT[f.type].length / 2 / TILE_M + 0.06;
          v.pos = { u: fp.u + Math.cos(fp.hdg) * L, v: fp.v + Math.sin(fp.hdg) * L, z: 0, hdg: fp.hdg + Math.PI };
        } else v.pos = Track.at(v.track, t, v.pos || {});
        if (fp && t > (f.offBlock || 0) + PUSH_MIN) v.pos = null;
      } else v.pos = Track.at(v.track, t, v.pos || {});
      if (t < v.track[0][0]) v.pos = null;
      out.push(v);
    }
    run.vehicles = out;
  }
};
