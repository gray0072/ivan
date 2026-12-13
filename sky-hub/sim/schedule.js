'use strict';

// Sky Hub — the played day's flights, made at dawn from the airlines flying here (game.airlines: so many flights a
// day each, a charter airline's by the season). Each flight is a rotation: it arrives, turns round at a stand and
// leaves. The departures follow its kind's waves (WAVES: domestic morning and evening peaks, long-haul waves, low-cost
// all day, cargo at night), spread by the quantiles of the wave so a few flights land in the peaks; without runway
// lights they all fit between sunrise and sunset. Arrivals come early or late by a little (ARR_JITTER); the passengers
// booked follow the demand for the segment's seats (sim/market.js load). Deterministic from the seed and the month.
// Used by sim/month.js (Day.begin), sim/airlines.js (an airline joining today: addToday) and sim/market.js (the
// bottlenecks of the schedule this month would have: make(true), which changes nothing). Session 4: a curfew (the
// neighbours: sim/meters.js) keeps the flights inside CURFEW; jets on a short runway in the heat carry fewer passengers
// (sim/weather.js payload).

const Schedule = {
  // the window of the day flights may use: [first arrival, last departure] in minutes
  window(from) {
    let lo = Math.max(DAY_START + FIRST_ARR_MIN, from || 0), hi = DAY_END - LAST_DEP_MIN;
    const rws = Runways.list();
    if (rws.length && !rws.some((b) => Runways.lit(b))) {
      const [a, z] = Runways.daylight();
      lo = Math.max(lo, a + DARK_MARGIN); hi = Math.min(hi, z - DARK_MARGIN);
    }
    const cf = typeof Meters !== 'undefined' ? Meters.curfew() : null;
    if (cf) { lo = Math.max(lo, cf[0]); hi = Math.min(hi, cf[1]); }
    return [lo, hi];
  },
  // the minute of the day at share q (0..1) of a kind's departures between lo and hi
  quantile(kind, q, lo, hi) {
    const w0 = WAVES[kind] || WAVES.network, H0 = Math.floor(DAY_START / 60);
    // (round 2 · T1: every wave is blended with a flat day by WAVE_FLAT, so a rank-4 airport does not get 16 arrivals in a quarter of an hour)
    const live = w0.filter((x) => x > 0), avg = live.length ? live.reduce((p, x) => p + x, 0) / live.length : 0;
    const w = w0.map((x) => (x ? x * (1 - WAVE_FLAT) + avg * WAVE_FLAT : 0));
    const seg = [];
    let total = 0;
    for (let k = 0; k < w.length; k++) {
      const a = Math.max(lo, (H0 + k) * 60), z = Math.min(hi, (H0 + k + 1) * 60);
      if (z <= a || !w[k]) continue;
      const m = w[k] * (z - a) / 60;
      seg.push([a, z, m]); total += m;
    }
    if (!total) return lo + (hi - lo) * q;
    let r = q * total;
    for (const [a, z, m] of seg) { if (r <= m) return a + (z - a) * r / m; r -= m; }
    return hi;
  },
  // the flights of the day (dry: for a look ahead, nothing changes)
  make(dry) {
    const out = [], [lo, hi] = this.window();
    for (const id of Airlines.flying().sort()) {
      const n = Airlines.flightsToday(id);
      if (n > 0) this.airline(out, id, n, lo, hi, dry, 'day');
    }
    out.sort((a, b) => a.eta - b.eta || (a.no < b.no ? -1 : 1));
    return out;
  },
  // n flights of an airline between lo and hi into `out`
  airline(out, id, n, lo, hi, dry, salt, taken) {
    const al = game.airlines[id], A = AIRLINES[id];
    let type = al.type;
    if (!type || Airlines.typeMissing(type).length) type = Airlines.typeFor(id);
    if (!type) return;
    const t = Terminal.forAirline(id);
    if (Airlines.termKind(id) && !t) return;
    // session 4: a big airline split over two terminals flies every other flight from its second one (al.term2)
    const b2 = al.term2 ? run.byId.get(al.term2) : null, t2 = b2 && b2.type === 'terminal' ? { b: b2, fallback: b2.kind !== Airlines.termKind(id) } : null;
    const rnd = seededRandom(hashString(salt + ':' + game.seed + ':' + game.month + ':' + id));
    const base = 100 + Math.floor(rnd() * 80) * 10;
    const turn0 = Airlines.turn(id, type);
    for (let i = 0; i < n; i++) {
      const turn = turn0 + TURN_SLACK[0] + rnd() * (TURN_SLACK[1] - TURN_SLACK[0]);
      if (hi - lo < turn + 10) break;
      const q = n === 1 ? 0.2 + 0.6 * rnd() : (i + 0.25 + 0.5 * rnd()) / n;
      let std = Math.round(this.quantile(A.kind, q, lo + turn, hi) / 5) * 5;
      std = clamp(std, lo + turn, hi);
      const sta = std - turn;
      // (a home airline's second arm shares its prefix — SK, AY, FI, IB: never the same flight number twice in a day)
      let num = base + 2 * i;
      while (out.some((f) => f.al !== id && f.no === A.code + ' ' + num) || (taken && taken.some((f) => f.no === A.code + ' ' + num))) num += 2;
      out.push(this.flight(id, type, t2 && i % 2 ? t2 : t, num, Math.round(sta), Math.round(std), rnd, dry));
    }
  },
  flight(id, type, t, num, sta, std, rnd, dry) {
    const A = AIRCRAFT[type], a = AIRLINES[id], seg = Airlines.seg(id);
    const load = (a.kind === 'business' ? 0.5 : seg ? Market.load(seg) : 0) * Weather.payload(type);
    const booked = A.cargo ? 0 : Math.min(A.seats, Math.round(A.seats * load * (0.9 + 0.15 * rnd())));
    const paxArr = A.cargo ? 0 : Math.min(A.seats, Math.round(A.seats * load * (0.88 + 0.15 * rnd())));
    const jit = ARR_JITTER[0] + (rnd() + rnd()) / 2 * (ARR_JITTER[1] - ARR_JITTER[0]);
    const d = game.day;
    return {
      id: dry ? 'x' + num : 'f' + (d.nextId++), al: id, no: a.code + ' ' + num, type, term: t ? t.b.id : null, fallback: t ? t.fallback : false,
      intl: Airlines.intl(id), cargo: !!A.cargo, biz: a.kind === 'business',
      sta, std, eta: Math.max(DAY_START + 5, Math.round((sta + jit) * 4) / 4), booked, paxArr, freight: A.cargo ? Math.round((A.freight || 0) * CARGO_LOAD) : 0,
      st: 'sched', stand: null, rw: null, dir: 0, landed: null, inBlock: null, offBlock: null, airborne: null, holdFrom: null,
      tr: null, checked: 0, missed: 0, waitSum: 0, waitN: 0, delay: 0, adelay: 0, earliest: null, lostBags: 0, bagsIn: 0, bagsOut: 0,
      track: null, trackEnd: 0, pos: null, why: null
    };
  },
  // an airline joining during the day: its flights from TODAY_LEAD minutes on, when there is time left
  addToday(id) {
    const d = game.day;
    if (!d) return 0;
    const n = Airlines.flightsToday(id);
    const [lo, hi] = this.window(game.clock + TODAY_LEAD);
    const list = [];
    this.airline(list, id, n, lo, hi, false, 'today', d.flights);
    for (const f of list) d.flights.push(f);
    d.flights.sort((a, b) => a.eta - b.eta);
    d.st.scheduled += list.length;
    return list.length;
  }
};
