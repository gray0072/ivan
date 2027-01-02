'use strict';

// Hill Courier — the garage's figures: the machine with the cargo of its delivery in the bed. Gauges.of(build, kinds, o) with
// o = { upgrades, difficulty, track } gives { mass, cargo, x, y (the centre of all the weight), balance (-1 back axle .. 1 front
// axle), climb (rad), why ('tip' | 'pull' | 'slip', measured also 'belly' | 'load': what ends the climb), range (m on a road like this one), road (its length) }.
// Gauges.of is a quick estimate, good enough while a handle is pulled. Gauges.probe(build, kinds, o) then finds the truth: the
// machine drives in the sim, up straight hills with full gas and once along this road with the bot, a few milliseconds a frame.
// The hills are like the hardest place of this road (Gauges.steepest): its ground, its length, its run-up, its wall and its hook, so a machine
// that gets up there is not shown as one that does not. Where the drive along the road gets stuck it goes on behind that place: that is no lack of energy.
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
  // the hardest hill of a road: { deg, x, mat: its ground, len: m along it, run: m of run-up, hook: a post for the winch stands over it, wall: its height (then deg is 90) }.
  // A wall on the only way comes first, then ice on which nobody comes with a swing, then the steepest slope over 3 m (about a machine), so that a kerb does not count
  STEEP: 3, SIGN: 30,                                                 // m; degrees from which the scouting and the strip put a sign there
  SLICK: 12, SWING: 1.5, BEFORE: 25,                                  // degrees from which ice is a hill; m downhill within so many m before it that give a swing
  steepest(track) {
    if (track && !Gauges._steep.has(track)) Gauges._steep.set(track, Gauges._steepest(track));
    return track ? Gauges._steep.get(track) : Gauges._steepest(null);
  },
  _steep: new WeakMap(),
  _steepest(track) {
    const best = { deg: 0, x: 0, mat: 'grass', len: 0, run: 8 };
    if (!track || !isFinite(track.finishX)) return best;
    const S = Gauges.STEEP, H = (x) => Track.heightAt(track, x), deg = (x) => Math.atan2(H(x + S) - H(x), S) * 180 / Math.PI, walls = track.walls.concat(track.ways.filter((w) => w.main && w.wall));
    if (walls.length) { const w = walls[0], wall = Math.max(...walls.map((q) => q.wall)); return { deg: 90, x: w.foot0 === undefined ? w.x0 : w.foot0, mat: 'rock', len: wall, run: 8, wall }; }      // the sign stands at the first one, the highest counts
    let slick = false;
    for (let x = track.startX; x < track.finishX - S; x += 0.5) {
      const d = deg(x), ice = d > Gauges.SLICK && MATS[Track.matAt(track, x + S / 2)].mu < 0.2;
      if (ice ? slick && d <= best.deg : slick || d <= best.deg) continue;
      if (ice && !slick) { let top = -Infinity, foot = x; while (foot > x - 20 && deg(foot - S / 2) > d / 3) foot -= 0.5; for (let q = foot - Gauges.BEFORE; q < foot; q++) top = Math.max(top, H(Math.max(track.startX, q))); if (top - H(foot) > Gauges.SWING) continue; slick = true; }
      best.deg = d; best.x = x + S / 2;
    }
    let a = best.x - S / 2, b = best.x + S / 2; while (a > track.startX && deg(a - S) > best.deg / 2) a -= 0.5; while (b < track.finishX && deg(b) > best.deg / 2) b += 0.5;
    const stop = track.things.filter((q) => q.type === 'gate' && q.x < a + 1 && q.x > a - 12).pop();
    best.mat = Track.matAt(track, best.x); best.len = Gauges._rise(H, best.x) / Math.max(0.01, Math.sin(best.deg * Math.PI / 180)); best.run = stop ? Math.max(3, a - stop.x) : slick ? 5 : 8;
    best.hook = track.things.some((q) => q.type === 'hook' && q.x > a && q.x < b + 12);
    best.deg = Math.round(best.deg);
    return best;
  },
  // the whole height of the hill around x, with its soft foot and top
  _rise(H, x) { let a = x, b = x; while (H(a - 0.5) < H(a) - 0.02) a -= 0.5; while (H(b + 0.5) > H(b) + 0.02) b += 0.5; return H(b) - H(a); },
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
  // does a piece of the load stand on another one, with its foot above the walls of the bed? Packed as in Cargo.create
  stands(b, kinds) {
    const bed = Build.geometry(b).bed; let right = bed.x1 - 0.02, floor = bed.y + 0.01, top = floor, second = false;
    for (const k of kinds) {
      const [w, h] = Cargo.size(CARGO[k].shape), long = w > bed.x1 - bed.x0 - 0.04;
      if (right - w < bed.x0 + 0.01 && !long) { right = bed.x1 - 0.02; floor = top + 0.01; second = true; }
      if (long) floor = Math.max(floor, bed.y + bed.wall + 0.01);
      if (second && !long && floor > bed.y + bed.wall - 0.03) return true;
      right -= w + 0.015; top = Math.max(top, floor + h);
    }
    return false;
  },
  // the machine as it drives up the hill `h`: with the spare wheels when these hold better there
  shod(b, h) { const mu = (g) => Surfaces.grip(PARTS.gear[g], MATS[h.mat], h.mat, 2500, 0.06, 1); return b.spare && (h.wall ? PARTS.gear[b.spare].stick && !PARTS.gear[b.gear].stick : mu(b.spare) > mu(b.gear)) ? Object.assign({}, b, { gear: b.spare, spare: b.gear }) : b; },
  of(b, kinds, o = {}) {
    const up = upgradeValues(o.upgrades), s = Build.stats(b, o.upgrades), c = Gauges.loaded(b, kinds), g = c.g, half = g.wheelbase / 2, light = o.track && o.track.gravity || 1, air = !(o.track && o.track.airless), kg = c.mass * PHYS.g * light;
    const hill = Gauges.steepest(o.track), gear = PARTS.gear[Gauges.shod(b, hill).gear], mu = Surfaces.grip(gear, MATS[hill.mat], hill.mat, kg / 2, 0.06, 1 + up.grip), push_ = b.gadget === 'booster' ? GADGET.booster.force / kg : 0;
    const pull = Math.asin(Math.min(0.99, s.pull / kg + push_)), slip = Math.max(Math.atan(mu + push_), hill.hook && b.gadget === 'winch' ? 1 : 0);
    // it goes over backwards where the wheels push it so hard that the front lifts: at full gas well before the slope of rest
    const rest = Math.atan2(c.x + half, c.y - g.road), push = light < 1 ? 0.5 : Math.min(s.pull / kg, mu * Gauges.SLIDE) / Math.tan(Math.max(0.05, rest));      // where everything is light the pull eases off by itself (sim/vehicle.js)
    const tip = Math.max(Gauges.TIP_MIN, Math.min(rest, push >= 1 ? 0 : Math.acos(push)));
    const climb = hill.wall && gear.stick ? Math.PI / 2 : Math.min(tip, pull, slip);
    // the work on one metre of this road: the hills, the wheels, the air, the running engine
    const h = Gauges.hills(o.track, o.until), e = PARTS.engine[b.engine], v = Math.min(s.topSpeed * 0.7, h ? h.v * 1.2 : 9);
    let soft = 0;
    for (const k in h ? h.soft : {}) soft += h.soft[k] * MATS[k].soft.plow * Math.sqrt(MATS[k].soft.depth * Gauges.SINK / PARTS.gear[b.gear].width / (g.rF + g.rR));
    const work = kg * (h ? h.up : Gauges.UP) + kg * (MATS.grass.roll * PARTS.gear[b.gear].roll + soft) + DRIVE.airDrag * (air ? 1 : 0) * g.height * v * v + (DRIVE.idlePower - (PARTS.energy[b.energy].solar || 0) * 0.5) / v;
    const store = PARTS.energy[b.energy].store * (1 + up.energy) * DIFF[o.difficulty || 'medium'].energy * e.eff / (!air && e.fuel ? RULES.bottle : 1);
    return {
      mass: g.mass, cargo: c.cargo, x: c.x, y: c.y, balance: Math.max(-1, Math.min(1, c.x / half)),
      climb, why: climb === tip ? 'tip' : climb === pull ? 'pull' : 'slip',
      range: store / work / (Gauges.WORK[b.engine] || 1), road: h ? h.len : 0
    };
  },

  // ---------- the truth: short drives in the sim ----------
  ANGLES: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], HILL: 34,       // degrees; metres along the slope, when the road does not say
  WINCH_RUN: 12,                                                      // m of run-up before a hill with a post: one drives to the rope, one does not crawl
  SURE: 0.8,                                                          // a range below this share of the road is too short even after a drive that was helped on
  SKIPS: 5,                                                           // so many places where it gets stuck are passed over
  FAR: 5,                                                             // a range of so many roads is "enough" and is not said larger
  _roads: {}, _seen: new Map(),
  // d: degrees, 90: the wall of the road. moon: the road is there, where everything is light and there is no air. h: Gauges.steepest(track)
  hillRoad(d, moon, h) {
    const k = [d, moon ? 'm' : '', h.mat, h.len.toFixed(1), h.run.toFixed(1), h.hook ? 'h' : ''].join(), len = Gauges.along(h), run = ['flat', h.run], base = h.len ? 'dirt' : 'grass';
    const up = d === 90 ? [['wall', h.wall], ['flat', 20]] : [['on', h.mat], ['climb', len * Math.sin(d * Math.PI / 180), d], ['on', base], ...(h.hook ? [['flat', 3.5], ['hook']] : []), ['flat', 20]];
    return Gauges._roads[k] || (Gauges._roads[k] = Track.compile({ id: 'gauge', region: 'valley', par: 60, gravity: moon ? moon.gravity : 1, airless: !!moon, pieces: [['on', base], run, ...up] }, 1));
  },
  // a short hill of earth or rock is taken with a swing: the gauge tells what the machine climbs on and on, so it is made longer
  along: (h) => (!h.len ? Gauges.HILL : Math.min(Gauges.HILL, Math.max(MATS[h.mat].mu < 0.2 ? 6 : 16, h.len))),
  // a hill with full gas (the wall, the winch and a `careful` driver: with the bot): { step(): undefined | true (it is up) | 'tip' | 'pull' | 'slip' | 'belly' | 'load' }
  _hill(b, kinds, o, d, h, careful) {
    if (h.hook && b.gadget === 'winch') h = Object.assign({}, h, { run: Math.max(h.run, Gauges.WINCH_RUN) });
    const track = Gauges.hillRoad(d, o.track && o.track.airless ? o.track : null, h), bot = careful || d === 90 || h.hook && b.gadget === 'winch', r = Sim.create({ track, build: b, cargo: kinds, quiet: true, difficulty: o.difficulty, upgrades: o.upgrades, seed: 1 });
    const foot = track.startX + h.run, top = d === 90 ? track.finishX - 12 : foot + Gauges.along(h) * Math.cos(d * Math.PI / 180), gas = { gas: 1, brake: 0 };
    let still = 0, far = 0, farT = 0;
    return {
      step() {
        if (b.gadget === 'booster') gas.gadget = r.car.body.x > foot - 2 && r.t % 0.5 < 0.25;
        Sim.step(r, bot ? Bot.drive(r) : gas);
        let gone = 0; for (const c of r.cargo) if (c.lost) gone += CARGO[c.kind].mass; else c.hp = 1;      // broken eggs say nothing about the hill, but who has thrown off the bell has not carried it up
        if (gone > r.geometry.mass * 0.15) return 'load';
        if (r.car.body.x + r.car.body.y > far + 0.5) { far = r.car.body.x + r.car.body.y; farT = r.t; }
        if (r.car.body.x > top) return true;
        if (r.over === 'failed') return r.cause === 'tipBack' || r.cause === 'tipFront' ? 'tip' : r.cause === 'belly' ? 'belly' : r.cause === 'grip' ? 'slip' : r.cause === 'cargo' ? r.car.body.x > (foot + top) / 2 || 'tip' : 'pull';
        still = !bot && r.t > 1.5 && Math.abs(r.speed) < 0.25 ? still + PHYS.dt : 0;
        if (still > 0.8 || r.t - farT > (bot ? 5 : 2.5) || r.t > 40) { const up = r.car.body.c * Math.cos(d * Math.PI / 180) + r.car.body.s * Math.sin(d * Math.PI / 180), w = up < 0.75 ? 'tip' : Sim.why(r); return w === 'grip' ? 'slip' : w === 'belly' || w === 'tip' ? w : 'pull'; }
      }
    };
  },
  probe(b, kinds, o = {}) {
    const key = Build.key(b) + '|' + kinds + '|' + (o.id || '') + '|' + (o.difficulty || '') + '|' + JSON.stringify(o.upgrades || {});
    const old = Gauges._seen.get(key);
    if (old) return old;
    const hill = Gauges.steepest(o.track), A = [...new Set(Gauges.ANGLES.concat(hill.deg > 5 && hill.deg < 90 ? hill.deg : []))].sort((p, q) => p - q), said = Gauges.of(b, kinds, o), shod = Gauges.shod(b, hill), job = { key, done: false, climb: null, why: null, range: null, run };
    if (hill.wall) A.push(90);
    const near = (deg) => A.reduce((p, q, i) => (Math.abs(q - deg) < Math.abs(A[p] - deg) ? i : p), 0);
    // lo: the steepest hill it climbed, hi: the flattest it did not
    let lo = -1, hi = A.length, now = null, careful = false, at = hill.deg > 5 ? near(hill.deg) : near(said.climb * 180 / Math.PI), jump = 1, drive = null;      // first the question of this road: does it get up there?
    function hills() {
      if (!now) now = Gauges._hill(shod, kinds, o, A[at], hill, careful);
      const r = now.step();
      if (r === undefined) return;
      now = null;
      if (r === 'tip' && A[at] === hill.deg && !careful) { careful = true; return; }      // with full gas it goes over: does it get up there when the gas is let go in time?
      careful = false;
      if (r === true) lo = at; else { hi = at; job.why = r; }
      if (hi - lo <= 1) { job.climb = (lo < 0 ? 0 : A[lo]) * Math.PI / 180; if (!job.why) job.why = said.why; return; }
      // away from the estimate in growing steps, then the middle
      at = hi === A.length ? Math.min(A.length - 1, lo + jump) : lo === -1 ? Math.max(0, hi - jump) : (lo + hi) >> 1;
      jump *= 2;
    }
    function road() {
      if (!o.track || !isFinite(o.track.finishX)) { job.range = said.range; job.done = true; return; }
      if (!drive) { drive = Sim.create({ track: o.track, build: b, cargo: kinds, quiet: true, difficulty: o.difficulty, upgrades: o.upgrades, seed: 1 }); job.trip = { x0: drive.car.body.x, x: drive.car.body.x, e: drive.energy, m: 0, skips: 0, t: 0 }; }
      const r = drive, q = job.trip;
      Sim.step(r, Bot.drive(r)); q.t += PHYS.dt;
      if (r.wantSwap) { r.wantSwap = false; Sim.swapGear(r); }
      if (r.car.body.x > q.x + 0.5) { q.x = r.car.body.x; q.e = r.energy; }
      if (!r.over && q.t < 90) return;
      // it got stuck, fell or tipped over, and not for want of energy: the gauge of the range does not tell of it, the drive goes on at the next mailbox with the energy it had there
      const box = r.over === 'failed' && r.cause !== 'energy' && q.t < 90 && q.skips < Gauges.SKIPS && r.things.find((k) => k.type === 'mailbox' && k.x > Math.max(q.x, r.causeX) + 1);
      if (box) {
        q.m += q.x - q.x0; q.skips++; Sim.checkpoint(r, box); for (const c of r.saved.cargo) { c.lost = false; c.hp = 1; } r.saved.energy = q.e; Sim.respawn(r); r.energy = q.e; q.x0 = q.x = r.car.body.x;
        if (q.e > 0.03) return;
      }
      const dist = q.m + q.x - q.x0, used = 1 - q.e, cap = said.road * Gauges.FAR;
      if (dist < 60) job.range = Math.min(cap, said.range);
      else {
        const part = Gauges.of(b, kinds, Object.assign({}, o, { until: q.x }));
        job.range = Math.min(cap, used < 0.01 ? cap : dist / used * said.range / part.range);
      }
      job.skips = q.skips; job.done = true;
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
