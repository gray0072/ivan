'use strict';

// Hill Courier — the garage's figures: the machine with the cargo of its delivery in the bed. Gauges.of(build, kinds, o) with
// o = { upgrades, difficulty, track } gives { mass, cargo, x, y (the centre of all the weight), balance (-1 back axle .. 1 front
// axle), climb (rad), why ('tip' | 'pull' | 'slip': what ends the climb), range (m on a road like this one), road (its length) }.
// Gauges.of is a quick estimate, good enough while a handle is pulled. Gauges.probe(build, kinds, o) then finds the truth: the
// machine drives in the sim, up straight hills with full gas and once along this road with the bot, a few milliseconds a frame:
//   const job = Gauges.probe(…); while (!job.done) job.run(4);  job.climb (rad), job.why, job.range (m) appear as they are known.
// No page in here: tools/gauges-check.js compares both with real drives in the sim.

const Gauges = {
  TIP_MIN: 0.09, SLIDE: 0.8,          // rad; the share of the grip that the wheels really give at full gas
  // the work of a real drive against the smooth one in the formula; a turbo is hardly ever off the gas
  WORK: { petrol: 1.4, diesel: 1, electric: 1.1, turbo: 1.55 },
  SINK: 0.5,         // how deep it goes into soft ground, as a share of the depth of the ground
  UP: 0.09,          // metres up on each metre of a road that is not known (the endless one)

  // how many metres a road goes up in all, and its length
  hills(track, until) {
    if (!track || !isFinite(track.finishX)) return null;
    let up = 0, last = null, at = 0; const soft = {};
    const end = Math.min(track.finishX, until || Infinity);
    for (const p of track.profile) { if (p[0] > end) break; if (last !== null && p[0] >= track.startX) { up += Math.max(0, p[1] - last); if (MATS[p[2]].soft) soft[p[2]] = (soft[p[2]] || 0) + p[0] - at; } last = p[1]; at = p[0]; }
    const len = end - track.startX;
    for (const k in soft) soft[k] /= len;
    return { len, up: up / len, soft /* the share of mud, sand, snow */, v: (track.finishX - track.startX) / track.par };
  },
  // the steepest place of a road: the slope over 3 m (about a machine), so that a kerb does not count: { deg, x }
  STEEP: 3, SIGN: 30,                                                 // m; degrees from which the scouting and the strip put a sign there
  steepest(track) {
    const best = { deg: 0, x: 0 };
    if (track && isFinite(track.finishX)) for (let x = track.startX; x < track.finishX - Gauges.STEEP; x += 0.5) {
      const d = Math.atan2(Track.heightAt(track, x + Gauges.STEEP) - Track.heightAt(track, x), Gauges.STEEP) * 180 / Math.PI;
      if (d > best.deg) { best.deg = d; best.x = x + Gauges.STEEP / 2; }
    }
    best.deg = Math.round(best.deg);
    return best;
  },
  // the cargo is packed as sim/cargo.js does it: rows from the cab to the back wall
  loaded(b, kinds) {
    const g = Build.geometry(b), bed = g.bed;
    let m = g.mass, mx = g.mass * g.balance.x, my = g.mass * g.balance.y, right = bed.x1, y = bed.y, top = y, cargo = 0;
    for (const k of kinds) {
      const [w, h] = Cargo.size(CARGO[k].shape), q = CARGO[k].mass;
      if (right - w < bed.x0 && right < bed.x1) { right = bed.x1; y = top; }
      m += q; cargo += q; mx += q * (right - w / 2); my += q * (y + h / 2);
      right -= w; top = Math.max(top, y + h);
    }
    return { g, mass: m, cargo, x: mx / m, y: my / m };
  },
  of(b, kinds, o = {}) {
    const up = o.upgrades || {}, s = Build.stats(b, up), c = Gauges.loaded(b, kinds), g = c.g, half = g.wheelbase / 2, light = o.track && o.track.gravity || 1, air = !(o.track && o.track.airless), kg = c.mass * PHYS.g * light;
    const mu = MATS.grass.mu * PARTS.gear[b.gear].grip * (1 + UPGRADES.grip * (up.grip || 0));
    const pull = Math.asin(Math.min(0.99, s.pull / kg)), slip = Math.atan(mu);
    // it goes over backwards where the wheels push it so hard that the front lifts: at full gas well before the slope of rest
    const rest = Math.atan2(c.x + half, c.y - g.road), push = light < 1 ? 0.5 : Math.min(s.pull / kg, mu * Gauges.SLIDE) / Math.tan(Math.max(0.05, rest));      // where everything is light the pull eases off by itself (sim/vehicle.js)
    const tip = Math.max(Gauges.TIP_MIN, Math.min(rest, push >= 1 ? 0 : Math.acos(push)));
    const climb = Math.min(tip, pull, slip);
    // the work on one metre of this road: the hills, the wheels, the air, the running engine
    const h = Gauges.hills(o.track, o.until), e = PARTS.engine[b.engine], v = Math.min(s.topSpeed * 0.7, h ? h.v * 1.2 : 9);
    let soft = 0;
    for (const k in h ? h.soft : {}) soft += h.soft[k] * MATS[k].soft.plow * Math.sqrt(MATS[k].soft.depth * Gauges.SINK / PARTS.gear[b.gear].width / (g.rF + g.rR));
    const work = kg * (h ? h.up : Gauges.UP) + kg * (MATS.grass.roll * PARTS.gear[b.gear].roll + soft) + DRIVE.airDrag * (air ? 1 : 0) * g.height * v * v + (DRIVE.idlePower - (PARTS.energy[b.energy].solar || 0) * 0.5) / v;
    const store = PARTS.energy[b.energy].store * (1 + UPGRADES.energy * (up.energy || 0)) * DIFF[o.difficulty || 'medium'].energy * e.eff / (!air && e.fuel ? RULES.bottle : 1);
    return {
      mass: g.mass, cargo: c.cargo, x: c.x, y: c.y, balance: Math.max(-1, Math.min(1, c.x / half)),
      climb, why: climb === tip ? 'tip' : climb === pull ? 'pull' : 'slip',
      range: store / work / (Gauges.WORK[b.engine] || 1), road: h ? h.len : 0
    };
  },

  // ---------- the truth: short drives in the sim ----------
  ANGLES: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], HILL: 34,       // degrees; metres along the slope
  FAR: 5,                                                             // a range of so many roads is "enough" and is not said larger
  _roads: {}, _seen: new Map(),
  hillRoad(d, moon) {      // moon: the road is there, where everything is light and there is no air
    const k = d + (moon ? 'm' : '');
    return Gauges._roads[k] || (Gauges._roads[k] = Track.compile({ id: 'gauge', region: 'valley', par: 60, gravity: moon ? moon.gravity : 1, airless: !!moon, pieces: [['on', 'grass'], ['flat', 8], ['climb', Gauges.HILL * Math.sin(d * Math.PI / 180), d], ['flat', 20]] }, 1));
  },
  // a hill with full gas: { step(): undefined | true (it is up) | 'tip' | 'pull' | 'slip' | 'belly' }
  _hill(b, kinds, o, d) {
    const track = Gauges.hillRoad(d, o.track && o.track.airless ? o.track : null), r = Sim.create({ track, build: b, cargo: kinds, quiet: true, difficulty: o.difficulty, upgrades: o.upgrades, seed: 1 });
    const top = track.startX + 8 + Gauges.HILL * Math.cos(d * Math.PI / 180), gas = { gas: 1, brake: 0 };
    let still = 0;
    return {
      step() {
        Sim.step(r, gas);
        if (r.car.body.x > top) return true;
        if (r.over === 'failed') return r.cause === 'tipBack' || r.cause === 'tipFront' ? 'tip' : r.cause === 'belly' ? 'belly' : r.cause === 'grip' ? 'slip' : r.cause === 'cargo' ? true : 'pull';
        still = r.t > 1.5 && r.speed < 0.25 ? still + PHYS.dt : 0;
        if (still > 0.8 || r.t > 14) { const up = r.car.body.c * Math.cos(d * Math.PI / 180) + r.car.body.s * Math.sin(d * Math.PI / 180), w = up < 0.75 ? 'tip' : Sim.why(r); return w === 'grip' ? 'slip' : w === 'belly' || w === 'tip' ? w : 'pull'; }
      }
    };
  },
  probe(b, kinds, o = {}) {
    const key = Build.key(b) + '|' + kinds + '|' + (o.id || '') + '|' + (o.difficulty || '') + '|' + JSON.stringify(o.upgrades || {});
    const old = Gauges._seen.get(key);
    if (old) return old;
    const A = Gauges.ANGLES, said = Gauges.of(b, kinds, o), job = { key, done: false, climb: null, why: null, range: null, run };
    // lo: the steepest hill it climbed, hi: the flattest it did not
    let lo = -1, hi = A.length, now = null, at = Math.max(0, Math.min(A.length - 1, Math.round(said.climb * 180 / Math.PI / 5) - 1)), jump = 1, drive = null;
    function hills() {
      if (!now) now = Gauges._hill(b, kinds, o, A[at]);
      const r = now.step();
      if (r === undefined) return;
      now = null;
      if (r === true) lo = at; else { hi = at; job.why = r; }
      if (hi - lo <= 1) { job.climb = (lo < 0 ? 0 : A[lo]) * Math.PI / 180; if (!job.why) job.why = said.why; return; }
      // away from the estimate in growing steps, then the middle
      at = hi === A.length ? Math.min(A.length - 1, lo + jump) : lo === -1 ? Math.max(0, hi - jump) : (lo + hi) >> 1;
      jump *= 2;
    }
    function road() {
      if (!o.track || !isFinite(o.track.finishX)) { job.range = said.range; job.done = true; return; }
      if (!drive) drive = Sim.create({ track: o.track, build: b, cargo: kinds, quiet: true, difficulty: o.difficulty, upgrades: o.upgrades, seed: 1 });
      const r = drive;
      Sim.step(r, Bot.drive(r));
      if (!r.over && r.t < 75) return;
      // it may tip over on the way (the gauge does not tell): the rest of the road is taken from the estimate
      const dist = r.distance - o.track.startX, used = 1 - r.energy, cap = said.road * Gauges.FAR;
      if (dist < 60) job.range = Math.min(cap, said.range);
      else {
        const part = Gauges.of(b, kinds, Object.assign({}, o, { until: r.distance }));
        job.range = Math.min(cap, used < 0.01 ? cap : dist / used * said.range / part.range);
      }
      job.done = true;
    }
    function run(ms) {
      const t0 = performance.now();
      while (!job.done) { for (let i = 0; i < 12 && !job.done; i++) if (job.climb === null) hills(); else road(); if (performance.now() - t0 >= ms) break; }
      if (job.done) { if (Gauges._seen.size > 300) Gauges._seen.clear(); Gauges._seen.set(key, job); }
      return job.done;
    }
    return job;
  }
};
