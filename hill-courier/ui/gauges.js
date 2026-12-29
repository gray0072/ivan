'use strict';

// Hill Courier — the garage's figures: the machine with the cargo of its delivery in the bed. Gauges.of(build, kinds, o) with
// o = { upgrades, difficulty, track } gives { mass, cargo, x, y (the centre of all the weight), balance (-1 back axle .. 1 front
// axle), climb (rad), why ('tip' | 'pull' | 'slip': what ends the climb), range (m on a road like this one), road (its length) }.
// No page in here: tools/gauges-check.js compares the figures with real drives in the sim.

const Gauges = {
  TIP_MIN: 0.09, SLIDE: 0.8,          // rad; the share of the grip that the wheels really give at full gas
  // the work of a real drive against the smooth one in the formula; a turbo is hardly ever off the gas
  WORK: { petrol: 1.15, diesel: 0.95, electric: 1.05, turbo: 1.6 },
  UP: 0.09,          // metres up on each metre of a road that is not known (the endless one)

  // how many metres a road goes up in all, and its length
  hills(track) {
    if (!track || !isFinite(track.finishX)) return null;
    let up = 0, last = null;
    for (const p of track.profile) { if (p[0] > track.finishX) break; if (last !== null && p[0] >= track.startX) up += Math.max(0, p[1] - last); last = p[1]; }
    const len = track.finishX - track.startX;
    return { len, up: up / len, v: len / track.par };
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
    const up = o.upgrades || {}, s = Build.stats(b, up), c = Gauges.loaded(b, kinds), g = c.g, half = g.wheelbase / 2, kg = c.mass * PHYS.g;
    const mu = MATS.grass.mu * PARTS.gear[b.gear].grip * (1 + UPGRADES.grip * (up.grip || 0));
    const pull = Math.asin(Math.min(0.99, s.pull / kg)), slip = Math.atan(mu);
    // it goes over backwards where the wheels push it so hard that the front lifts: at full gas well before the slope of rest
    const rest = Math.atan2(c.x + half, c.y - g.road), push = Math.min(s.pull / kg, mu * Gauges.SLIDE) / Math.tan(Math.max(0.05, rest));
    const tip = Math.max(Gauges.TIP_MIN, Math.min(rest, push >= 1 ? 0 : Math.acos(push)));
    const climb = Math.min(tip, pull, slip);
    // the work on one metre of this road: the hills, the wheels, the air, the running engine
    const h = Gauges.hills(o.track), e = PARTS.engine[b.engine], v = Math.min(s.topSpeed * 0.7, h ? h.v * 1.2 : 9);
    const work = kg * (h ? h.up : Gauges.UP) + kg * MATS.grass.roll + DRIVE.airDrag * g.height * v * v + (DRIVE.idlePower - (PARTS.energy[b.energy].solar || 0) * 0.5) / v;
    const store = PARTS.energy[b.energy].store * (1 + UPGRADES.energy * (up.energy || 0)) * DIFF[o.difficulty || 'medium'].energy * e.eff;
    return {
      mass: g.mass, cargo: c.cargo, x: c.x, y: c.y, balance: Math.max(-1, Math.min(1, c.x / half)),
      climb, why: climb === tip ? 'tip' : climb === pull ? 'pull' : 'slip',
      range: store / work / (Gauges.WORK[b.engine] || 1), road: h ? h.len : 0
    };
  }
};
