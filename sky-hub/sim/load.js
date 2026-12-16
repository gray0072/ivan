'use strict';

// Sky Hub — how full each building is at the busiest hour (round 7 · М, the owner: "the last figure of the Queues mode is the load; give it its own
// mode and show a percentage on every building where it makes sense, so it is clear what to improve or build more of"). One home for the load:
// the Load map mode (ui/mapmodes.js), Development's bottleneck rows (Market.blocks) and the terminal's card (ui/terminalcard.js) read it here, so
// the three never disagree. Nothing new is measured: the numbers are the bottleneck line's (sim/market.js — the same flights, the same hours,
// the same capacities) and the car park's card (BuildInfo.carPark); the fuel farm's is the same closed form for its trucks. No DOM, no drawing.
//
//   Load.of(b)       → { pct (0–LOAD_PCT_MAX), part ('passport control', 'take-offs and landings', 'C stands' …: what is tightest), detail (a sentence with the
//                       figures), state 'ok' | 'mid' | 'bad' (amber from LOAD_MID, red above SHORT_SHARE — the terminal card's and the bottlenecks'
//                       scale), ratio } for a building with a load, else null
//   Load.all()       → [{ b, pct, part, detail, state, ratio }] the map's labels: every working terminal, runway and fuel farm, and one label for each
//                       figure of the whole airport — the stands of each code, the car parks, the baggage halls and systems, the towers
//   Load.terminal(b) → Market.terminalLoad(b), the rows of a terminal's card
//   Load.runway(), Load.stands(code) → the airport's runways and its stands of a code (Development's rows without a building)
//
// Buildings with no capacity in the simulation (the cargo terminal, the bus stop, the railway station, the hotel …) have no load and no label.

const Load = {
  span() { return [Math.floor(DAY_START / 60), Math.ceil(DAY_END / 60)]; },
  // the busiest hour of an hourly array within the played day: { peak, hour }
  peak(arr) {
    const [H0, H1] = this.span();
    let peak = 0, hour = -1;
    for (let h = H0; h < H1; h++) if (arr[h] > peak) { peak = arr[h]; hour = h; }
    return { peak, hour };
  },
  // need against capacity → the load (the scale of Market.terminalLoad: amber from LOAD_MID, red above SHORT_SHARE, never red for half a passenger)
  // (`hour` the busiest hour, −1 when no flight uses it: the detail says so instead of "0 at 00:00")
  make(need, cap, part, detail, hour) {
    const ratio = cap > 0 ? need / cap : (need > 0.5 ? LOAD_PCT_MAX / 100 : 0);
    return { pct: clamp(Math.round(ratio * 100), 0, LOAD_PCT_MAX), ratio, part, detail: hour < 0 ? tr('No flights yet: nothing to load it.') : detail, state: this.state(ratio, need) };
  },
  state(ratio, need) { return ratio > SHORT_SHARE && need > 0.5 ? 'bad' : ratio > LOAD_MID ? 'mid' : 'ok'; },
  hh(h) { return String(Math.max(0, h)).padStart(2, '0') + ':00'; },
  fl() { return Market.flights().filter((f) => f.st !== 'diverted' && f.st !== 'cancelled'); },

  terminal(b) { return Market.terminalLoad(b); },
  // a terminal: its tightest resource (check-in, security, passport control, the hall, the baggage)
  ofTerminal(b) {
    const L = this.terminal(b), w = L.worst;
    const pct = clamp(Math.round(L.ratio * 100), 0, LOAD_PCT_MAX);
    // (final pass) "0 %" alone read as "all is well": a terminal no airline flies from says so on its label (`empty`: the label shows its part even when green)
    if (!L.rows.some((r) => r.need > 0)) {
      const none = !!(game.stats && game.stats.firstFlight) && !Market.airlinesAt(b);   // (before the first flight every terminal has none: "No flights yet")
      return { pct: 0, ratio: 0, part: none ? tr('no airlines') : '', empty: none, detail: none ? tr('No airline flies from this terminal: new airlines of its kind come here first.') : tr('No flights use this terminal yet: nothing to load it.'), state: 'ok' };
    }
    return { pct, ratio: L.ratio, part: w.label.toLowerCase(), state: L.state,
      detail: w.label + ': ' + tr('{n} an hour at {h}:00, it takes {m}', { n: fmtNum(w.need), h: String(Math.max(0, w.hour)).padStart(2, '0'), m: fmtNum(w.cap) }) };
  },
  // every runway together (the flights take whichever is free): movements at the busiest hour against what the runways and the tower allow
  runway() {
    const p = this.peak(Market.moveHours()), cap = Runways.capacity();
    return this.make(p.peak, cap, tr('take-offs and landings'), tr('{n} take-offs and landings an hour at {h}, the runways take {m}', { n: Math.round(p.peak), h: this.hh(p.hour), m: Math.round(cap) }), p.hour);
  },
  ofRunway(b) {
    if (Runways.idle().indexOf(b) >= 0) return { pct: 0, ratio: 0, part: tr('no taxiway'), detail: tr('{name} has no taxiway to a stand', { name: Runways.label(b) }), state: 'bad' };
    return this.runway();
  },
  // the stands of a code (C, E, F): the aircraft on them at the busiest hour against the stands of that code or bigger
  stands(code, fl) {
    const p = this.peak(Market.standHours(fl || this.fl())[code]), cap = Market.standCap(code);
    return this.make(p.peak, cap, tr('{code} stands', { code }), tr('At {h}: {n} aircraft on {m} stands of code {code} or bigger', { n: Math.round(p.peak), h: this.hh(p.hour), m: cap, code }), p.hour);
  },
  // the car parks together: the cars a day that want a place against the cars a day the places hold (the car park's card, BuildInfo.carPark)
  parking(b) {
    const c = BuildInfo.carPark(b);
    return this.make(c.want, c.allCars, tr('cars'), tr('{n} cars a day want a place, the car parks hold {m}', { n: fmtCount(Math.round(c.want)), m: fmtCount(Math.round(c.allCars)) }));
  },
  // the fuel farm: the minutes of fuelling the aircraft on the stands need at the busiest hour (the fuelling of sim/turnaround.js and the drive both
  // ways, spread over the turnaround) against the minutes its trucks have; past it, the supplier's truck takes the fee
  fuel(fl) {
    const arr = new Array(24).fill(0);
    const add = (a, z, n) => { for (let t = a; t < z; t += 15) { const h = Math.floor(t / 60); if (h >= 0 && h < 24) arr[h] += n * 15 / 60; } };
    for (const f of fl || this.fl()) {
      if (f.eta === null || f.eta === undefined || !AIRCRAFT[f.type]) continue;
      const a = f.eta + TAXI_STD, z = Math.max(a + 15, f.std), mins = AIRCRAFT[f.type].mtow * FUEL_MIN_PER_T + LOAD_FUEL_DRIVE_MIN;
      add(a, z, mins * 60 / (z - a));
    }
    const p = this.peak(arr), n = Turnaround.trucks(), cap = n * 60;
    return this.make(p.peak, cap, tr('fuel trucks'), tr('At {h} the planes need {m} min of fuelling an hour', { h: this.hh(p.hour), m: Math.round(p.peak) }) + '; ' +
      tr('{n} fuel truck has {m} min|{n} fuel trucks have {m} min', { n, m: cap }), p.hour);
  },
  // the baggage halls and sorting systems: every terminal's bags an hour together against every terminal's baggage rate (its own room and its share of
  // the halls)
  bags(fl) {
    const arr = new Array(24).fill(0), list = fl || this.fl();
    let cap = 0;
    for (const t of Terminal.list()) {
      const h = Market.termHours(t, list).bags;
      for (let i = 0; i < 24; i++) arr[i] += h[i];
      cap += Passengers.bagRate(t) * 60;
    }
    const p = this.peak(arr);
    return this.make(p.peak, cap, tr('baggage'), tr('{n} bags an hour at {h}, the baggage takes {m}', { n: fmtCount(Math.round(p.peak)), h: this.hh(p.hour), m: fmtCount(Math.round(cap)) }), p.hour);
  },

  of(b) {
    if (!b || !Construction.working(b)) return null;
    try {
      if (b.type === 'terminal') return this.ofTerminal(b);
      if (b.type === 'runway') return this.ofRunway(b);
      if (STAND_TYPES[b.type]) return this.stands(STAND_TYPES[b.type]);
      if (PARKING_PLACES[b.type]) return this.parking(b);
      if (b.type === 'fuel') return this.fuel();
      if (b.type === 'bagHall' || b.type === 'bagSystem') return this.bags();
      if (b.type === 'towerS' || b.type === 'towerL') return this.runway();
    } catch (e) { return null; }
    return null;
  },
  // every building with a load. A figure of the whole airport is said once, not on each of its buildings (ten car parks at the same "300 %" hid the
  // map): the stands of each code, the car parks, the baggage halls and systems and the towers get one label, on the one nearest the middle of them;
  // each runway and each terminal its own (the runways share their figure, but there are few and each can be the one without a taxiway).
  all() {
    const out = [], fl = this.fl();
    const push = (b, L) => { if (L) out.push(Object.assign({ b }, L)); };
    const mid = (list) => {
      const u = list.reduce((s, x) => s + x.u, 0) / list.length, v = list.reduce((s, x) => s + x.v, 0) / list.length;
      return list.reduce((m, x) => (!m || Math.hypot(x.u - u, x.v - v) < Math.hypot(m.u - u, m.v - v) ? x : m), null);
    };
    const group = (test, fn) => {
      const list = game.buildings.filter((b) => test(b) && Construction.working(b)).map((b) => ({ b, u: b.x + b.w / 2, v: b.y + b.h / 2 }));
      if (!list.length) return;
      const m = mid(list).b;
      try { push(m, fn(m)); } catch (e) { /* no label */ }
    };
    let runway = null;
    for (const b of game.buildings) {
      if (!Construction.working(b)) continue;
      try {
        if (b.type === 'terminal') push(b, this.ofTerminal(b));
        else if (b.type === 'runway') push(b, Runways.idle().indexOf(b) >= 0 ? this.ofRunway(b) : runway || (runway = this.runway()));
        else if (b.type === 'fuel') push(b, this.fuel(fl));
      } catch (e) { /* a building the analysis cannot read yet: no label */ }
    }
    group((b) => b.type === 'towerS' || b.type === 'towerL', () => runway || this.runway());
    group((b) => !!PARKING_PLACES[b.type], (b) => this.parking(b));
    group((b) => b.type === 'bagHall' || b.type === 'bagSystem', () => this.bags(fl));
    const st = Stands.list();
    for (const code of STAND_CODES) {
      const mine = st.filter((s) => s.code === code);
      if (mine.length) try { push(mid(mine).b, this.stands(code, fl)); } catch (e) { /* no label */ }
    }
    return out;
  }
};
