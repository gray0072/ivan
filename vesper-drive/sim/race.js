'use strict';

// Vesper Drive — the races. A race is a line through the city made from the gates of its definition (data/races.js), a field of
// cars with drivers, and the rules of its kind. Used by sim/world.js: World.startRace calls Race.create, World.step calls Race.hold
// (the input before "go") and Race.step 60 times a second. Emits count, go, gate, lap, place, chain, launch, shiftGrade, wrongWay,
// putBack and raceEnd.
//   circuit, sprint  the first over the line · drift  points for angle × speed × time · trial  against the clock · drag  the best of three heats with
//   manual gears, a good start and good shifts push (state 'heat' between two of them, race.heat) · chase  stay near the leader · duel  300 m ahead, or 120 s in front altogether
// c.dist: metres driven along the line since its start (negative on the grid of a round); places follow from it.

const Race = {
  // ---------- the line ----------
  node(city, id) {
    if (Array.isArray(id)) {                 // a point; with a name it is put exactly on that line
      if (!id[2]) return { x: id[0], z: id[1] };
      const n = City.nearestRoad(city, id[0], id[1], null, (r) => r.line === id[2] && r.level !== 'tunnel'), p = City.at(city, n.road, n.s, 0); return { x: p.x, y: p.y, z: p.z };
    }
    if (!city.nodeById) { city.nodeById = new Map(); for (const n of city.nodes) city.nodeById.set(n.id, n); }
    const n = city.nodeById.get(id); if (!n) throw new Error(`race: no crossing ${id}`); return n;
  },
  loops(def) { return def.laps > 0; },
  // the way from gate to gate as legs [road, from s, to s]; no road twice, so that every crossing is driven one way only
  legs(city, def) { const w = this.legWork(city, def); let r; do r = w.next(); while (!r.done); return r.value; },
  *legWork(city, def) {
    const G = def.gates.map((g) => this.node(city, g)), loop = this.loops(def), used = new Set(), legs = [], n = loop ? G.length : G.length - 1;
    const big = (r) => (r.kind === 'motorway' || r.kind === 'ramp') && !def.halo, shut = (r) => big(r) || (r.closed === 'tide' && !def.tide);
    for (let i = 0; i < n; i++) {
      const A = G[i], B = G[(i + 1) % G.length], l = legs[legs.length - 1], last = l ? l[0] : -1;
      if (l && l[2] > 1 && l[2] < city.roads[last].length - 1) used.delete(last);          // the gate lies in the middle of a road: it goes on along it
      const f = legs[0]; if (loop && i === n - 1 && f && f[1] > 1 && f[1] < city.roads[f[0]].length - 1) used.delete(f[0]);      // the round began in the middle of a road: it ends there too
      let R = City.route(city, A, B, { avoid: (r) => used.has(r.i) || shut(r), strict: true, tide: !!def.tide });
      if (!R.legs || !R.length) R = City.route(city, A, B, { avoid: (r) => r.i === last || shut(r), tide: !!def.tide });
      if (!R.legs || !R.length) throw new Error(`race ${def.id}: no way from gate ${i} to the next`);
      for (const l of R.legs) if (Math.abs(l[2] - l[1]) > 1) { legs.push(l); used.add(l[0]); }
      yield;
    }
    return legs;
  },
  // the line of a race of data/races.js is worked out once; a duel brings its own as def.line
  // a race drawn while the player drives (a call in the street): the line and the driving lines of these skills in slices of one step; then create() is quick
  *prepare(world, def, skills) {
    def.line = City.follow(world.city, yield* this.legWork(world.city, def)); yield;
    for (const k of skills) if (k !== null && k !== undefined) yield* Driver.plan(def.line.pts, false, Driver.use(k));
  },
  build(city, def) {
    if (def.line) return def.line; const kept = city.lines || (city.lines = new Map()), key = RACES.includes(def) ? def.id : null;
    if (key && kept.has(key)) return kept.get(key); const F = this.trace(city, def); if (key) kept.set(key, F); return F;
  },
  trace(city, def) {
    let legs = this.legs(city, def), F = City.follow(city, legs);
    if (this.loops(def)) {
      // the line of a round lies on its longest straight
      const P = F.pts; let best = 0, from = 0, i0 = 0;
      for (let i = 1; i < P.length - 1; i++) {
        const a = P[i - 1], b = P[i], c = P[i + 1], t = Math.abs(Utils.angle(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z)));
        if (t > 0.06 || b.turn) i0 = i; else if (b.s - P[i0].s > best) { best = b.s - P[i0].s; from = P[i0].s; }
      }
      const at = from + MIN(best * 0.6, 70 + best * 0.2); let q = P[0]; for (const p of P) if (p.s <= at) q = p;
      const s = City.nearestRoad(city, q.x, q.z, q.y, (r) => r.i === q.road).s, k = legs.findIndex((l) => l[0] === q.road && (s - l[1]) * (s - l[2]) <= 0);
      if (k >= 0) { const l = legs[k]; legs = [[l[0], s, l[2]], ...legs.slice(k + 1), ...legs.slice(0, k), [l[0], l[1], s]]; F = City.follow(city, legs); }
    }
    return F;
  },
  // a place on the line: s metres from its start, side metres to the right
  at(race, s, side = 0) {
    const P = race.path; if (race.loop) s = ((s % race.length) + race.length) % race.length; else s = Utils.clamp(s, 0, race.length);
    let a = 0, b = P.length - 2; while (a < b) { const c = (a + b + 1) >> 1; if (P[c].s <= s) a = c; else b = c - 1; }
    const p = P[a], q = P[a + 1], t = Utils.clamp((s - p.s) / (q.s - p.s || 1), 0, 1), l = Math.hypot(q.x - p.x, q.z - p.z) || 1, tx = (q.x - p.x) / l, tz = (q.z - p.z) / l;
    return { x: p.x + (q.x - p.x) * t - tz * side, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t + tx * side, a: Math.atan2(tx, tz), w: p.w, i: a, road: p.road };
  },
  // every road that leaves the line gets a barrier, as near to the crossing as it leaves the line free
  barriers(city, race) {
    const on = new Set(race.roads), out = [], seen = new Set(), P = race.path;
    const away = (x, z, y) => { let d = 1e9; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (Math.abs(a.x - x) > 60 || Math.abs(a.z - z) > 60 || Math.abs(a.y - y) > 5) continue; const dx = b.x - a.x, dz = b.z - a.z; let t = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; d = MIN(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - a.w / 2); } return d; };
    const ends = new Set(); if (!race.loop) { const near = (p) => { let b = 0, d = 1e9; city.nodes.forEach((n, i) => { const e = Math.hypot(n.x - p.x, n.z - p.z); if (e < d) { d = e; b = i; } }); return b; }; ends.add(near(P[0])); ends.add(near(P[P.length - 1])); }
    for (const k of on) for (const i of [city.roads[k].ai, city.roads[k].bi]) {
      if (seen.has(i) || ends.has(i)) continue; seen.add(i);
      for (const j of city.nodes[i].roads) {
        if (on.has(j)) continue; const r = city.roads[j], start = r.ai === i, half = r.width / 2 + 0.7;
        for (let u = (start ? r.a0 : r.b0) + 1.5; u < MIN(60, r.length * 0.6); u += 2) {
          const s = start ? u : r.length - u, a = City.at(city, j, s, -half), b = City.at(city, j, s, half), m = City.at(city, j, s, 0);
          if (Math.min(away(a.x, a.z, a.y), away(b.x, b.z, b.y), away(m.x, m.z, m.y)) < RACE.barrier.clear) continue;
          out.push({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, y: m.y, a: m.a, w: half * 2, h: RACE.barrier.h, road: j }); break;
        }
      }
    }
    return out;
  },

  // ---------- the field ----------
  // rivals when the Board sends none: cars near the wanted rating, the strongest last
  field(world, def, n, level) {
    const L = RACE.level[level], rnd = Utils.rng((world.seed * 31 + Utils.hashText(def.id)) >>> 0), mine = world.player.car.stats.rating, all = [];
    for (const id of CAR_IDS) for (let l = 0; l < 4; l++) all.push({ id, l, r: Build.stats(Build.level(id, l)).rating });
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 1, want = mine * L.rating * (0.95 + 0.09 * t), list = all.slice().sort((a, b) => Math.abs(a.r - want) - Math.abs(b.r - want)), e = list[Math.floor(rnd() * 3)];
      out.push({ id: null, name: `Driver ${i + 1}`, build: Build.level(e.id, e.l), skill: L.skill[0] + (L.skill[1] - L.skill[0]) * t, style: { brave: rnd(), clean: 0.3 + 0.7 * rnd(), dirty: rnd() * 0.4 } });
    }
    return out;
  },

  create(world, def, opt = {}) {
    const city = world.city, level = opt.level || world.difficulty, L = RACE.level[level], F = this.build(city, def), loop = this.loops(def);
    const race = { def, id: def.id, kind: def.kind, level, state: 'grid', t: 0, wait: RACE.grid, loop, laps: loop ? def.laps : 1, path: F.pts, length: F.length, roads: F.roads, cars: [], result: null, wrong: false, rewinds: L.rewinds, resets: 0, over: 0, street: !!def.street /* a duel in the open city: no barriers, nobody is put back */, dark: null, par: null, heat: null, line: 0, goal: 0, far: undefined, gates: null, barriers: null, me: null, lead: null, n: 0, left: undefined, gap: undefined, lag: 0, trail: null };
    if (def.par) race.par = Career.targets(def, world.player.car.stats.rating, world.save && world.save.career ? world.save : { difficulty: level });      // the marks for this car, as on the race card …
    if (race.par) race.def = Object.assign({}, def, { par: race.par });                  // … and for everybody who reads race.def.par
    if (def.kind === 'drag') race.heat = { n: 1, of: RACE.drag.heats, won: 0, lost: 0, times: [] };
    race.line = loop ? 0 : (def.start || 0) + 6 + RACE.first + (def.kind === 'drag' ? 0 : RACE.slot * (RACE.field[def.kind] - 1));      // where the time starts
    race.goal = def.kind === 'duel' ? 1e9 : loop ? F.length * race.laps : F.length - MIN(90, F.length * 0.1);     // and where it ends
    if (def.kind === 'duel') race.far = def.gap || (def.halo ? RACE.duel.halo : RACE.duel.gap);      // m ahead that win it
    const n = MAX(2, Math.ceil(F.length / RACE.gate)); race.gates = [];
    for (let i = 0; i < n; i++) { const s = loop ? (i + 1) * F.length / n : race.line + (race.goal - race.line) * (i + 1) / n, p = this.at(race, loop && i === n - 1 ? 0 : s); race.gates.push({ s, x: p.x, y: p.y, z: p.z, a: p.a, w: p.w }); }
    race.barriers = race.street ? [] : this.barriers(city, race);
    const count = def.count || RACE.field[def.kind], list = (opt.rivals || this.field(world, def, count - 1, level)).slice(0, count - 1);
    // the grid: the strongest rival in front, the player last
    const add = (car, who, slot) => {
      const drag = def.kind === 'drag', chase = def.kind === 'chase', w = this.at(race, race.line).w, side = count === 1 ? 0 : drag ? (slot - (count - 1) / 2) * MIN(4.2, (w - 2) / count) : w * 0.2 * (slot % 2 ? 1 : -1);
      const dist = race.line - RACE.first - (drag ? 0 : chase ? (who.rival ? -RACE.chase.start : 0) : def.kind === 'duel' ? 0 : slot * RACE.slot), p = this.at(race, dist, side); Car.place(car, p); car.nitro = 1; car.power = 1;
      const c = { car, name: who.name, id: who.id || null, rival: !!who.rival, driver: null, slot, lap: 0, s: 0, i: p.i, dist, best: dist, along: ((dist % F.length) + F.length) % F.length, gate: 0, place: slot + 1, done: false, time: 0, laps: [], score: 0, chain: 0, chainT: 0, mult: 1, hits: 0, hitT: 0, offT: 0, off: 0, missed: false, still: 0, last: dist, lostT: 0, front: 0, gear: 1, rpm: 0, launch: 0, shifts: 0, good: 0, retired: false, w: 0, side: 0, way: 0, look: 1, guess: false, wrongT: 0, skill: 0, aim: 0, pace: 1, push: 1, start: undefined };
      if (who.rival) {
        c.skill = who.skill; c.driver = Driver.create({ path: F.pts, loop, skill: who.skill, style: who.style, pace: who.pace, human: level === 'easy', seed: (world.seed + slot * 77 + Utils.hashText(def.id)) >>> 0 });
        c.aim = RACE.drag.shift[0] + 0.02 + (Utils.hash(slot, world.seed) - 0.5) * 0.2 * (1 - who.skill); c.pace = c.driver.pace; c.push = 1;
        // on a straight Driver.pace does nothing: in a drag race the engine carries the difference
        if (drag) { c.push = 1 + (c.pace - 1) / CAREER.pacePerPoint * RACE.drag.power; c.pace = c.driver.pace = 1; car.power = c.push; } c.start = this.luckyStart(world, c, 1);
      }
      race.cars.push(c); return c;
    };
    world.rivals = list.map((r, i) => { const car = Car.create(r.build, null, { simple: true, help: 0.6 }); car.name = r.name; add(car, { ...r, rival: true }, list.length - 1 - i); return car; });
    race.me = add(world.player.car, { name: opt.name || 'You' }, def.kind === 'drag' ? MIN(1, count - 1) : count - 1);
    if (def.kind === 'drag' && count > 1) { const o = race.cars.find((c) => c !== race.me && c.slot === race.me.slot); if (o) { o.slot = count - 1; const p = this.at(race, o.dist, (o.slot - (count - 1) / 2) * MIN(4.2, (this.at(race, race.line).w - 2) / count)); Car.place(o.car, p); } }
    race.lead = def.kind === 'chase' || def.kind === 'duel' ? race.cars.find((c) => c.rival) : null;
    this.places(race, true);
    return race;
  },

  // how well a rival leaves the line of a drag race: 2 perfect, 1 good, 0
  luckyStart(world, c, heat) { return Utils.hash(c.slot + heat * 9, world.seed) < 0.25 + c.skill * 0.6 ? (Utils.hash(c.slot + heat * 9, world.seed + 1) < c.skill ? 2 : 1) : 0; },

  // before "go" the handbrake holds everybody; the gas turns the engine. A drag race has manual gears
  _in: { steer: 0, gas: 0, brake: 0, hand: true, nitro: false, shift: 0, manual: false },
  hold(race, input) {
    const o = this._in, wait = race.state === 'grid' || race.state === 'count';
    o.steer = wait ? 0 : input.steer; o.gas = input.gas; o.brake = wait ? 0 : input.brake; o.hand = wait || !!input.hand; o.nitro = !wait && !!input.nitro; o.shift = input.shift || 0; o.manual = race.kind === 'drag' || !!input.manual;
    if (race.state === 'heat') { o.gas = 0; o.nitro = false; o.shift = 0; }
    if (race.me.done && race.kind !== 'duel') { o.gas = 0; o.nitro = false; o.hand = false; o.brake = race.me.car.speed > 1 ? 0.6 : 0; }
    return o;
  },
  // the input of a rival
  steer(race, c, env) {
    const car = c.car, wait = race.state === 'grid' || race.state === 'count', o = Driver.input(c.driver, car, env);
    if (race.kind === 'drag') c.driver.pace = 1;                                         // the engine carries it there (c.push)
    if (wait) { o.steer = 0; o.brake = 0; o.hand = true; o.nitro = false; o.gas = race.kind === 'drag' ? 0.78 : 0.5; c.driver.still = 0; c.driver.back = 0; c.driver.lost = 0; c.driver.turn = 0; return o; }
    if (race.kind === 'drag' && car.stats.c.n > 1 && !c.done) { o.manual = true; o.shift = car.shiftT <= 0 && car.rpm >= c.aim && car.gear > 0 ? 1 : 0; }
    // over the line of an open road: roll out and stop one behind the other
    if (c.done && !race.loop) { const stop = race.length - 8 - (race.cars.length - c.place) * 1.5 - c.place * 8, left = stop - c.dist, v = car.speed; o.nitro = false; if (left < v * v / 9 + 4) { o.gas = 0; o.brake = v > 0.5 ? 0.7 : 0; o.hand = v < 1; } else o.gas = MIN(o.gas, v > 14 ? 0 : 0.5); }
    return o;
  },

  // ---------- one step (1/60 s) ----------
  // where a car is along the line
  track(race, c) {
    const P = race.path, n = P.length - 1, car = c.car; let bi = c.i, bd = 1e12, bt = 0;
    for (let k = -7; k <= 16; k++) {
      let i = c.i + k; if (race.loop) i = ((i % n) + n) % n; else if (i < 0 || i >= n) continue;
      const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z; let t = ((car.x - a.x) * dx + (car.z - a.z) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = car.x - a.x - dx * t, ez = car.z - a.z - dz * t, d = ex * ex + ez * ez + (car.y - a.y) * (car.y - a.y) * 2; if (d < bd) { bd = d; bi = i; bt = t; }
    }
    const a = P[bi], b = P[bi + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, along = a.s + (b.s - a.s) * bt;
    let d = along - c.along; if (race.loop) { if (d > race.length / 2) d -= race.length; else if (d < -race.length / 2) d += race.length; }
    c.i = bi; c.along = along; c.dist += d; c.w = a.w; c.side = -(car.x - a.x) * tz + (car.z - a.z) * tx; c.off = MAX(0, Math.sqrt(bd) - a.w / 2);
    c.way = (car.vx * tx + car.vz * tz); c.look = Math.sin(car.a) * tx + Math.cos(car.a) * tz;
  },
  gateAt(race, i) { const n = race.gates.length; return race.gates[i % n].s + (race.loop ? Math.floor(i / n) * race.length : 0); },
  gates(race, c, world) {
    if (race.kind === 'duel') { c.last = c.dist; c.lap = MAX(0, Math.floor(c.dist / race.length)); return; }
    const n = race.gates.length, total = race.loop ? n * race.laps : n;
    while (!c.done && c.gate < total && c.dist >= this.gateAt(race, c.gate)) {
      if (!c.rival && c.off > RACE.gateReach) { c.missed = c.dist > this.gateAt(race, c.gate) + 10; break; }
      const g = c.gate++; c.missed = false; c.last = this.gateAt(race, g);
      if (!c.rival) Events.emit('gate', { i: g, left: total - c.gate });
      if (race.loop && (g + 1) % n === 0) { const time = race.t - c.laps.reduce((a, b) => a + b, 0); c.laps.push(time); c.lap = c.laps.length; if (!c.rival && c.lap < race.laps) Events.emit('lap', { n: c.lap, time }); }
      if (c.gate === total) this.finish(race, c, world);
    }
    c.s = race.loop ? c.along : c.dist;
  },
  finish(race, c) {
    c.done = true; const v = MAX(4, Math.abs(c.car.speed)); c.time = MAX(0, race.t - Utils.clamp((c.dist - race.goal) / v, 0, 1 / 60)); if (c.chain > 0) this.bank(c, false);
    if (c.driver && race.loop) c.driver.pace = 0.9;
  },
  ahead(a, b) { return a.done && b.done ? a.time < b.time : a.done || b.done ? a.done : a.retired !== b.retired ? b.retired : (a.missed ? a.last : a.dist) > (b.missed ? b.last : b.dist); },
  places(race, quiet) {
    const l = race.order || (race.order = race.cars.slice());
    for (let i = 1; i < l.length; i++) { const c = l[i]; let k = i - 1; while (k >= 0 && this.ahead(c, l[k])) { l[k + 1] = l[k]; k--; } l[k + 1] = c; }      // it is nearly always in order already, and sort() makes garbage
    for (let i = 0; i < l.length; i++) { const c = l[i], was = c.place; c.place = i + 1; if (!c.rival && was !== c.place && !quiet && race.state === 'run') Events.emit('place', { n: c.place, was }); }
  },

  step(race, world, dt) {
    if (race.state === 'grid' || race.state === 'count') {
      race.wait -= dt;
      if (race.state === 'grid' && race.wait <= 0) { race.state = 'count'; race.n = RACE.count; race.wait = 1; Events.emit('count', { n: race.n }); }
      else if (race.state === 'count' && race.wait <= 0) { race.n--; race.wait = 1; if (race.n > 0) Events.emit('count', { n: race.n }); else { race.state = 'run'; Events.emit('go', {}); if (race.kind === 'drag') for (const c of race.cars) this.launch(race, c); } }
      return;
    }
    if (race.state === 'done') return;
    if (race.state === 'heat') { race.wait -= dt; if (race.wait <= 0) this.heat(race, world); return; }
    race.t += dt; const me = race.me;
    for (const c of race.cars) { if (c.retired) continue; this.track(race, c); this.gates(race, c, world); if (race.kind === 'drag') this.shifts(race, c); this.care(race, c, world, dt); }
    if (race.kind === 'drift') this.drift(race, me, dt);
    this.places(race);
    if (race.kind === 'circuit' || race.kind === 'sprint' || race.kind === 'duel') this.catchUp(race);
    this.end(race, world, dt);
  },

  // off the line, stuck, in the water, the wrong way
  care(race, c, world, dt) {
    const car = c.car;
    if (car.hitT > c.hitT + 0.05) { c.hits++; if (race.kind === 'drift' && c.chain > 0) this.bank(c, true); } c.hitT = car.hitT;
    if (c.dist > c.best + 1) { c.best = c.dist; c.still = 0; } else c.still += dt;
    c.offT = c.off > (race.street && !c.rival ? 1e9 : RACE.off.m) || c.missed ? c.offT + dt : 0;
    if (c.rival) {
      if (!c.done && (c.still > RACE.stuck || c.offT > 1.5 || car.sunk || (c.off > 6 && c.still > 2))) this.putBack(race, c, world);
      return;
    }
    if (c.done) return;
    const bad = c.way < -4 && c.look < 0; c.wrongT = bad ? (c.wrongT || 0) + dt : 0;
    const was = race.wrong; race.wrong = c.wrongT > RACE.wrong; if (race.wrong !== was) Events.emit('wrongWay', { on: race.wrong });
    if (c.offT > RACE.off.s || car.sunk) this.putBack(race, c, world);
  },
  putBack(race, c, world) {
    const from = c.missed ? c.last : c.rival ? c.dist : MIN(c.dist, c.best), car = c.car, drag = race.kind === 'drag', all = [world.player.car, ...world.rivals, ...world.traffic]; let p = null;
    search: for (let k = 0; k < 12; k++) for (const side of drag ? [c.side || 0] : [0, -0.25, 0.25]) {
      p = this.at(race, from + (c.rival ? 4 : 0) - k * 7, drag ? side : side * (c.w || 8));
      if (!all.some((o) => o !== car && Math.hypot(o.x - p.x, o.z - p.z) < WORLD.reset.clear)) break search;
    }
    const nitro = car.nitro; Car.place(car, { ...p, speed: RACE.back }); car.nitro = nitro;
    if (c.driver) { c.driver.i = -1; c.driver.back = 0; c.driver.still = 0; c.driver.lost = 0; c.driver.off = 0; c.driver.turn = 0; }
    c.i = p.i; c.dist = from; c.missed = false; const L = race.length; c.along = race.loop ? ((from % L) + L) % L : Utils.clamp(from, 0, L); this.track(race, c); c.best = c.dist; c.still = 0; c.offT = 0; c.chain = 0; race.resets++;
    Events.emit('putBack', { car });
  },

  // mild and honest: at most 6 % of the engine, by the metres to the player, never on Hard
  catchUp(race) {
    const C = RACE.catchUp; if (race.level === 'hard') return;
    for (const c of race.cars) if (c.rival) { const d = race.me.dist - c.dist, k = Utils.clamp((Math.abs(d) - C.from) / (C.full - C.from), 0, 1); c.car.power = race.me.done ? 1 : 1 + Math.sign(d) * k * C.power; }
  },

  // ---------- drift ----------
  drift(race, c, dt) {
    const D = RACE.drift, car = c.car, on = car.drift.on && Math.abs(car.slip) > D.min && Math.abs(car.speed) > 5 && c.off < 2 && !c.done && c.look > 0;
    if (on) { c.mult = MIN(D.max, 1 + Math.floor(c.chain / D.step)); c.chain += D.point * MIN(1, Math.abs(car.slip)) * Math.hypot(car.vx, car.vz) * dt * c.mult; c.chainT = D.chain; } else if (c.chain > 0) { c.chainT -= dt; if (c.chainT <= 0) this.bank(c, false); }
  },
  bank(c, lost) { const score = Math.round(c.chain); if (!lost) c.score += score; Events.emit('chain', { car: c.car, score, mult: c.mult, lost }); c.chain = 0; c.chainT = 0; c.mult = 1; },

  // ---------- drag ----------
  launch(race, c) {
    const D = RACE.drag, L = D.launch, r = c.car.rpm, grade = c.rival ? c.start : r >= L[0] && r <= L[1] ? 2 : r >= L[2] && r <= L[3] ? 1 : 0;
    c.launch = grade; c.car.kick = grade === 2 ? D.kick[0] : grade === 1 ? D.kick[1] : r > L[3] ? -2 : 0; c.car.kickT = grade ? D.kickTime : D.lost; c.car.gear = 1;
    if (!c.rival) Events.emit('launch', { car: c.car, grade });
  },
  shifts(race, c) {
    const D = RACE.drag, car = c.car;
    if (car.gear > c.gear && c.gear > 0) { const r = c.rpm, grade = r >= D.shift[0] && r <= D.shift[1] ? 2 : r >= D.shift[2] ? 1 : 0; c.shifts++; if (grade === 2) c.good++; if (grade) { car.kick = D.push[2 - grade]; car.kickT = D.pushTime; } if (!c.rival) Events.emit('shiftGrade', { car, grade }); }
    c.gear = car.gear; c.rpm = car.rpm;
  },

  // ---------- the end ----------
  // seconds since the leader of a chase was where the player is now; 0 beside it or in front. race.trail: [t, metres, t, metres …], ten a second
  lag(race) {
    const T = race.trail || (race.trail = []), lead = race.lead.dist, me = race.me.dist; while (T.length && T[T.length - 2] > race.t) T.length -= 2;      // after a rewind
    const n = T.length; if (!n || (race.t - T[n - 2] >= 0.1 && lead > T[n - 1])) T.push(race.t, lead);
    if (me >= lead) return 0; if (me < T[1]) return race.t;
    let a = 0, b = T.length / 2 - 1; while (a < b) { const c = (a + b + 1) >> 1; if (T[c * 2 + 1] <= me) a = c; else b = c - 1; }
    const last = a * 2 + 2 >= T.length, t1 = last ? race.t : T[a * 2 + 2], d1 = last ? lead : T[a * 2 + 3], t0 = T[a * 2], d0 = T[a * 2 + 1]; return race.t - t0 - (t1 - t0) * Math.min(1, (me - d0) / Math.max(0.01, d1 - d0));
  },
  end(race, world, dt) {
    const me = race.me, lead = race.lead;
    if (race.kind === 'chase') {
      const C = RACE.chase, max = race.def.lag || C.lag, lag = race.lag = this.lag(race); race.gap = lead.dist - me.dist; if (lag < max * C.near) me.score += dt;
      me.lostT = lag > max ? me.lostT + dt : MAX(0, me.lostT - dt * 0.5); race.left = C.lost - me.lostT;
      if (me.lostT > C.lost) { me.retired = true; return this.close(race, world, false); }
      if (lead.done) { me.done = true; me.time = race.t; return this.close(race, world, true); }
      return;
    }
    if (race.kind === 'duel') {
      const D = RACE.duel, far = race.far, gap = race.gap = me.dist - lead.dist; if (gap > 0) me.front += dt; else lead.front += dt;
      const free = race.t > D.least, win = (free && gap > far) || me.front > D.time, lose = (free && -gap > far) || lead.front > D.time;
      if (win || lose || race.t > D.end) { me.done = lead.done = true; me.time = lead.time = race.t; return this.close(race, world, win || (!lose && gap > 0)); }
      return;
    }
    if (race.kind === 'drag') {
      const D = RACE.drag, H = race.heat, o = race.cars.filter((c) => c !== me), ready = race.cars.filter((c) => c.done).length; if (!ready) return; race.over += dt; if (ready < race.cars.length && race.over < D.wait) return;
      const won = me.done && o.every((c) => !c.done || c.time > me.time), other = Math.min(...o.map((c) => (c.done ? c.time : 1e9)));
      H.times.push([me.done ? me.time : null, other < 1e9 ? other : null]); if (won) H.won++; else H.lost++; if (me.done && (!H.best || me.time < H.best)) H.best = me.time;
      if (H.won >= D.need || H.lost >= D.need || H.n >= H.of) { if (H.best) me.time = H.best; return this.close(race, world, H.won > H.lost); }
      race.state = 'heat'; race.wait = D.pause; Events.emit('heat', { n: H.n, of: H.of, win: won, won: H.won, lost: H.lost, time: me.done ? me.time : null, rival: other < 1e9 ? other : null }); return;
    }
    if (me.done) { race.over += dt; return this.close(race, world, null); }
    const ready = race.cars.filter((c) => c.done).length; if (ready >= MIN(3, race.cars.length - 1) && ready > 0) { race.over += dt; race.left = RACE.after - race.over; if (race.over > RACE.after) { me.retired = true; this.close(race, world, false); } }
  },
  // both cars back on the line for the next heat
  heat(race, world) {
    race.heat.n++; race.state = 'grid'; race.wait = RACE.grid; race.t = 0; race.over = 0; race.left = undefined; world._backN = 0;
    for (const c of race.cars) {
      const p = this.at(race, race.line - RACE.first, (c.slot - (race.cars.length - 1) / 2) * MIN(4.2, (this.at(race, race.line).w - 2) / race.cars.length)), d = race.line - RACE.first;
      Car.place(c.car, p); c.car.nitro = 1; c.car.power = c.push || 1; c.car.kick = c.car.kickT = 0;
      Object.assign(c, { i: p.i, dist: d, best: d, last: d, along: d, gate: 0, done: false, time: 0, offT: 0, off: 0, missed: false, still: 0, gear: 1, rpm: 0, hitT: 0 });
      if (c.driver) { Object.assign(c.driver, { i: -1, far: -1e9, done: false, lost: 0, still: 0, back: 0, off: 0, pace: c.pace }); c.start = this.luckyStart(world, c, race.heat.n); }
    }
    if (world.auto) World.autopilot(world, world.auto.skill, world.auto.opt);
    this.places(race, true);
  },
  close(race, world, won) {
    // the others are still on the way: their time by the pace they had
    for (const c of race.cars) if (!c.done && !c.retired) { const left = race.goal - c.dist, v = MAX(8, (c.dist - race.line) / MAX(5, race.t)); c.time = race.t + left / v; c.guess = true; }
    const me = race.me, list = race.cars.slice().sort((a, b) => a.retired - b.retired || a.time - b.time), def = race.def; let place = list.indexOf(me) + 1, medal = 0;
    if (race.kind === 'trial') { medal = me.retired ? 0 : (race.par || []).findIndex((t) => me.time <= t) + 1; place = medal || 4; }
    if (race.kind === 'drift') { medal = (race.par || []).findIndex((t) => me.score >= t) + 1; place = medal || 4; }
    if (won !== null) place = won ? 1 : race.kind === 'chase' || race.kind === 'duel' ? 2 : list.length;
    // a duel, a chase and a drag are won by the lead or the heats and not by the time: the list of the cars follows the place
    if (won !== null) list.splice(place - 1, 0, list.splice(list.indexOf(me), 1)[0]);
    race.result = { id: race.id, kind: race.kind, place, of: race.kind === 'trial' || race.kind === 'drift' ? 4 : list.length, won: place === 1, medal, time: me.time || race.t, best: me.laps.length ? Math.min(...me.laps) : null, score: Math.round(me.score), hits: me.hits, launch: me.launch, good: me.good, shifts: me.shifts, out: me.retired, dark: !!race.dark, par: race.par, heats: race.heat ? race.heat.times : null,
      cars: list.map((c, i) => ({ id: c.id, name: c.name, car: c.car.build.car, me: c === me, time: c.retired ? null : c.time, guess: !!c.guess, score: Math.round(c.score), place: i + 1 })) };
    race.state = 'done'; for (const c of race.cars) c.car.power = 1;
    Events.emit('raceEnd', { result: race.result });
  },

  // ---------- rewind ----------
  KEYS: ['lap', 's', 'i', 'dist', 'best', 'along', 'gate', 'place', 'done', 'time', 'score', 'chain', 'chainT', 'mult', 'hits', 'hitT', 'offT', 'off', 'missed', 'still', 'last', 'lostT', 'front', 'gear', 'rpm', 'shifts', 'good', 'retired', 'wrongT'],
  DRIVER: ['i', 's', 'lap', 'done', 'off', 'offWant', 'limit', 'lo', 'hi', 'still', 'back', 'backSteer', 'lost', 't', 'nitroOk', 'wasStraight', 'tick', 'pace', 'slide', 'tries', 'turn', 'turnT', 'turnTo', 'halt', 'err', 'errT'],
  save(race, out) {
    out.t = race.t; out.over = race.over; const l = out.cars || (out.cars = []);
    race.cars.forEach((c, j) => { const e = l[j] || (l[j] = { c: {}, d: {}, laps: [] }); for (const k of this.KEYS) e.c[k] = c[k]; e.laps = c.laps.slice(); if (c.driver) for (const k of this.DRIVER) e.d[k] = c.driver[k]; });
    return out;
  },
  load(race, from) { race.t = from.t; race.over = from.over; race.cars.forEach((c, j) => { const e = from.cars[j]; Object.assign(c, e.c); c.laps = e.laps.slice(); if (c.driver) Object.assign(c.driver, e.d); }); },
};
