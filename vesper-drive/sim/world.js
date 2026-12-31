'use strict';

// Vesper Drive — the living city round the player: his car, the rivals of a race, the traffic, the clock, the weather, the tide,
// the places at the road, the way back onto the road and the rewind. Used by game.js and by the checks in Node.
//   World.create({city, save, seed, difficulty}) → world · World.step(world, input, PHYS.dt) 120 times a second
//   World.startRace(world, def or id, {rivals, level}) · World.endRace(world) · World.reset(world) · World.rewind(world, seconds)
//   World.duel(world, rival) from where the player is · Cruise.hail(world) calls a rival beside him, also by input.horn (sim/cruise.js)
//   World.skip(world, hour) the garage · World.autopilot(world, skill) a bot at the wheel (title, checks) · World.alpha(world, car, alpha)
// The player's car moves 120 times a second, everything else 60 times. The city score, the dares and the small surprises: sim/flair.js, sim/dares.js, sim/surprise.js.
// Emits hour, tide, weather, dark, district, at, leave, putBack.

const World = {
  create({ city, save, seed, difficulty } = {}) {
    const S = save || {}, sd = (seed || 1) >>> 0, level = difficulty || S.difficulty || 'medium', build = (S.cars && S.cars[S.now || 0]) || Build.default('pip'), home = city.places.find((p) => p.id === city.garage);
    const at = S.pos && isFinite(S.pos.x) ? S.pos : { x: home.x, y: home.y, z: home.z, a: home.a };
    const world = {
      city, save: save || null, seed: sd, difficulty: level, t: 0, tick: 0, player: { car: Car.create(build, at, { help: RACE.level[level].help }) }, rivals: [], traffic: null, race: null, auto: null, view: null,
      clock: { day: S.day || WORLD.start.day, hour: S.hour === undefined ? WORLD.start.hour : S.hour }, weather: { kind: 'clear', wet: 0, fog: 0 }, tide: { level: 0, open: false, next: 0 }, dark: null,
      at: null, district: City.districtAt(city, at.x, at.z), stuck: 0, env: null, wetWay: false, cut: null, cruisers: [], hail: null, calls: false /* true: the horn beside a rival calls him to a duel */, _in: null, others: null, _horn: false, _dry: null,
      flair: Flair.create(), dares: null, wonder: null,
    };
    world.streets = Traffic.create(city, sd); world.traffic = world.streets.cars;
    world.env = { city, wet: 0, others: [] }; world.parked = [];      // cars that only stand somewhere (a leader at the gate): the player's car knocks against them, nothing moves them
    world._d = { id: world.district, t: 0 }; world._sunk = 0; world._back = []; world._backN = 0; world._backAt = 0;
    world.weather.kind = this.weatherAt(world, world.clock.day, world.clock.hour); world.weather.wet = world.env.wet = world.weather.kind === 'rain' ? 1 : 0; world.weather.fog = WORLD.weather.fogOf[world.weather.kind];
    this.tide(world, true); this.dark(world, true);
    return world;
  },

  // for drawing between two steps: the player's car uses alpha as it is, the others move only every second step
  alpha(world, car, alpha) { return car === world.player.car ? alpha : ((world.tick & 1) + alpha) / 2; },

  step(world, input, dt) {
    const me = world.player.car, env = world.env, race = world.race; world.t += dt; world.tick++;
    if (world.auto) { env.others = world.others || env.others; if (world.tick & 1 || !world._in) world._in = world.auto.input(me, env, race); input = world._in; }
    if (race) input = Race.hold(race, input);
    env.others = world.others || (world.others = []); Car.step(me, input, dt, env);
    this.watch(world, input, dt);
    if (world.tick & 1) return;
    if (world.player && world.player.car) world.player.car.flash = !!input.lights;      // drawn by render/scene.js
    const calling = !!(input.horn || input.lights); if (calling && !world._horn && world.calls && world.save && !race) Cruise.hail(world); world._horn = calling;      // the horn or a flash of the lamps

    const d2 = dt * 2, list = world.others; list.length = 0; list.push(me); for (const c of world.rivals) list.push(c); for (const c of world.traffic) list.push(c);
    if (race) for (const c of race.cars) if (c.rival) { const o = Race.steer(race, c, env); Car.step(c.car, o, PHYS.dtSimple, env); }
    Traffic.step(world.streets, world, d2);
    list.length = 0; list.push(me); for (const c of world.rivals) list.push(c); for (const c of world.traffic) list.push(c);
    if (!race) for (const c of world.parked) list.push(c);
    Cars.collide(list); Traffic.knocked(world.streets); for (const c of world.parked) this.stand(c);
    if (race) Race.step(race, world, d2);
    this.clock(world, d2); Cruise.step(world, d2);
    Flair.step(world, d2); if (!race) { Dares.step(world, d2); Surprise.step(world, d2); }
    if (world.tick % 12 === 0) this.places(world, 0.1);
    if (world.tick % Math.round(WORLD.rewind.every * 120) === 0) this.record(world);
  },

  // a car for world.parked at { x, y, z, a }
  park(build, at) { const c = Car.create(build, at, {}); c.home = { x: at.x, y: at.y, z: at.z, a: at.a }; return c; },
  stand(c) { const h = c.home; c.x = h.x; c.y = h.y; c.z = h.z; c.a = h.a; c.vx = c.vz = c.vy = c.w = c.speed = 0; },

  // ---------- time, weather, tide ----------
  clock(world, dt) {
    const c = world.clock, was = Math.floor(c.hour), r = world.race, H = r && r.def.hours;
    if (H) {      // the Last Lap: the night passes with the way, from dusk to dawn, and never goes back
      const k = Utils.clamp((r.me.dist - r.line) / Math.max(1, r.goal - r.line), 0, 1), at = H[0] + (H[1] - H[0]) * k, now = c.hour < H[0] - 12 ? c.hour + 24 : c.hour; if (at > now) { c.hour = Math.min(at, now + dt * WORLD.lapHours); if (c.hour >= 24) { if (now < 24) c.day++; c.hour -= 24; } }
    } else { c.hour += dt / WORLD.hourSeconds; if (c.hour >= 24) { c.hour -= 24; c.day++; } }
    const h = Math.floor(c.hour); if (h !== was) Events.emit('hour', { hour: h, day: c.day });
    const W = world.weather, P = WORLD.weather;
    if (world.tick % 60 === 0) { const k = (r && r.def.weather) || this.weatherAt(world, c.day, c.hour); if (k !== W.kind) { W.kind = k; Events.emit('weather', { kind: k }); } this.tide(world, false); this.dark(world, false); }
    W.wet = Utils.toward(W.wet, W.kind === 'rain' ? 1 : 0, dt * (W.kind === 'rain' ? P.wetUp : P.wetDown)); W.fog = Utils.toward(W.fog, P.fogOf[W.kind], dt * P.fog); world.env.wet = W.wet;
  },
  // a power cut: one district without light, by the plan of Career.cut. A race without light keeps its cut to the end, and none begins during a race
  dark(world, quiet) {
    const c = world.clock, s = world.save && world.save.board && world.save.career ? world.save : world._plain || (world._plain = { board: { seed: world.seed } }), key = c.day + '/' + (s.story ? s.story.leaders.length + '.' + s.story.finds.length + '.' + s.story.tapes.length : '');
    if (world._cutKey !== key) { const kept = world._cutDay === c.day - 1 ? world._cutNow : Career.cut(s, c.day - 1); if (world._cutDay !== c.day) { world._cutLast = kept; world._cutDay = c.day; world._cutNow = Career.cut(s, c.day); } else if (!world.dark && c.hour < CAREER.cut.from[0] - CAREER.cut.warn) world._cutNow = Career.cut(s, c.day); world._cutKey = key; }
    const last = world._cutLast, now = world._cutNow, on = last && c.hour + 24 >= last.from && c.hour + 24 < last.to ? last : now && c.hour >= now.from && c.hour < now.to ? now : null;
    world.cut = on || now; const was = world.dark, id = world.race ? was : on ? on.district : null;
    if (id !== was) { world.dark = id; if (!quiet) Events.emit('dark', { state: id ? 'on' : 'off', district: id || was, hours: id ? (on === last ? on.to - 24 : on.to) - c.hour : 0 }); }
    else if (!quiet && !id && now && world._cutWarn !== c.day && c.hour < now.from && now.from - c.hour <= CAREER.cut.warn) { world._cutWarn = c.day; Events.emit('dark', { state: 'warn', district: now.district, hours: now.from - c.hour }); }
    world.env.dark = world.dark; world.city.dark = world.dark;
  },
  // the plan of a day: spells of weather, the same for the same seed and day
  weatherPlan(seed, day) {
    const rnd = Utils.rng((seed * 7919 + day * 104729) >>> 0), P = WORLD.weather, out = []; let h = 0, last = null; for (let i = 0; i < 4; i++) rnd();
    while (h < 24) {
      let x = rnd(), kind = 'clear'; for (const k of Object.keys(P.kinds)) { x -= P.kinds[k]; if (x <= 0) { kind = k; break; } }
      if (kind === last || (day === 1 && h < 1)) kind = 'clear'; out.push({ from: h, kind }); last = kind; h += P.spell[0] + rnd() * (P.spell[1] - P.spell[0]);
    }
    return out;
  },
  weatherAt(world, day, hour) {
    if (world._plan === undefined || world._planDay !== day) { world._plan = this.weatherPlan(world.seed, day); world._planDay = day; }
    let k = 'clear'; for (const p of world._plan) if (p.from <= hour) k = p.kind; return k;
  },
  tideAt(day, hour) { const T = WORLD.tide; return 0.5 + 0.5 * Math.cos((((day - 1) * 24 + hour - T.first) / T.period) * Math.PI * 2); },
  // the sea waits for a race on the Low Road
  tide(world, quiet) {
    const T = WORLD.tide, c = world.clock, w = world.tide, wave = this.tideAt(c.day, c.hour), level = world.race && world.race.def.tide ? Math.min(wave, T.open * 0.5) : wave, open = level < T.open; w.level = level; City.setTide(world.city, level);
    // hours until the Low Road opens or closes: the wave crosses the level at two fixed points of its round
    const x = (((((c.day - 1) * 24 + c.hour - T.first) / T.period) % 1) + 1) % 1, e = Math.acos(2 * T.open - 1) / (Math.PI * 2); w.next = (open ? 1 - e - x : x < e ? e - x : 1 + e - x) * T.period;
    const warn = open && w.next < T.warn;
    if (!quiet) { if (open !== w.open) Events.emit('tide', { state: open ? 'open' : 'closed', hours: w.next }); else if (warn && !w.warn) Events.emit('tide', { state: 'warn', hours: w.next }); }
    w.open = open; w.warn = warn;
  },
  // the garage lets time pass
  skip(world, hour) { const c = world.clock; if (hour <= c.hour) c.day++; c.hour = hour; const W = world.weather; W.kind = this.weatherAt(world, c.day, hour); W.wet = world.env.wet = W.kind === 'rain' ? 1 : 0; W.fog = WORLD.weather.fogOf[W.kind]; this.tide(world, true); this.dark(world, false); Traffic.clear(world.streets, world); world._backN = 0; Events.emit('hour', { hour: Math.floor(hour), day: c.day }); },

  // ---------- places and districts ----------
  places(world, dt) {
    const c = world.player.car, P = WORLD.place;
    if (world.at) { const p = world.at; if (world.race || Math.hypot(c.x - p.x, c.z - p.z) > P.off) { world.at = null; Events.emit('leave', { id: p.id, type: p.type }); } }
    if (!world.at && !world.race) for (const p of world.city.places) if (Math.abs(c.x - p.x) < P.near && Math.abs(c.z - p.z) < P.near && Math.hypot(c.x - p.x, c.z - p.z) < P.near && Math.abs(c.y - p.y) < 4) { world.at = p; Events.emit('at', { id: p.id, type: p.type }); break; }
    const id = City.districtAt(world.city, c.x, c.z), d = world._d; if (id !== d.id) { d.id = id; d.t = 0; } else d.t += dt;
    if (d.id !== world.district && d.t >= WORLD.districtHold) { world.district = d.id; Events.emit('district', { id: d.id }); }
  },

  // ---------- back onto the road ----------
  watch(world, input, dt) {
    const c = world.player.car, R = WORLD.reset, S = world.city.size;
    if (!isFinite(c.x + c.y + c.z + c.vx + c.vz + c.a)) { const b = this.good(world); Car.place(c, b || { x: 0, y: 0, z: 0, a: 0 }); this.reset(world); return; }
    if (c.road >= 0 && !c.sunk && c.water < 0.1 && c.surface !== 'seabed' && (world.city.roads[c.road].closed !== 'tide' || world.tide.open)) { const q = world._dry || (world._dry = {}); q.x = c.x; q.y = c.y; q.z = c.z; q.a = c.a; }      // the last dry road
    if (c.sunk && c.water < PHYS.water.slow) c.sunk = false; world._sunk = c.sunk ? world._sunk + dt : 0;      // who is out on the other bank by his own speed drives on
    world.stuck = Math.abs(c.speed) < 0.7 && ((input.gas || 0) > 0.3 || (input.brake || 0) > 0.3) && !input.hand && !(world.race && world.race.state !== 'run') ? world.stuck + dt : 0;
    if (world._sunk > R.sunk || world.stuck > R.stuck || c.x < S.x0 + 5 || c.x > S.x1 - 5 || c.z < S.z0 + 5 || c.z > S.z1 - 5 || (world.tick % 30 === 0 && c.y < City.ground(world.city, c.x, c.z, c.y + 1).y - R.below)) this.reset(world);
  },
  good(world) { for (let k = 1; k <= world._backN; k++) { const e = world._back[(world._backAt - k + world._back.length * 2) % world._back.length]; if (e && isFinite(e.me[0])) return { x: e.me[0], y: e.me[1], z: e.me[2], a: e.me[3] }; } return null; },
  // stands the car where it left the road last, the way it was going, free of others; on the nearest road when that is far away; in a race on the line
  reset(world) {
    const c = world.player.car, city = world.city, race = world.race, D = world._dry; let dry = D && Math.hypot(D.x - c.x, D.z - c.z) < WORLD.reset.dry ? D : c; world.stuck = 0; world._sunk = 0; c.sunk = false;
    if (race && !race.street) { Race.putBack(race, race.me, world); return; }
    const ok = (r) => r.kind !== 'ramp' && !r.steps && (r.closed !== 'tide' || (world.tide.open && !world.tide.warn)); let n = City.nearestRoad(city, dry.x, dry.z, dry.y, ok); if ((n.road < 0 || n.dist > 35) && D && dry !== D) n = City.nearestRoad(city, D.x, D.z, D.y, ok, dry = D); if (n.road < 0) n = City.nearestRoad(city, 0, 0, null, ok);
    const r = city.roads[n.road], h = City.at(city, n.road, n.s, 0).a, dir = r.oneway || Math.cos(dry.a - h) >= 0 ? 1 : -1; let p = null;
    for (let k = 0; k < 16; k++) {
      const s = Utils.clamp(n.s + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6, Math.min(r.a0 + 2, r.length / 2), Math.max(r.length - r.b0 - 2, r.length / 2)); p = City.at(city, n.road, s, City.lane(city, n.road, dir, 0));
      if (![...world.rivals, ...world.traffic].some((o) => Math.hypot(o.x - p.x, o.z - p.z) < WORLD.reset.clear)) break;
    }
    const nitro = c.nitro; Car.place(c, { x: p.x, y: p.y, z: p.z, a: Utils.angle(p.a + (dir < 0 ? Math.PI : 0)) }); c.nitro = nitro; Events.emit('putBack', { car: c });
  },

  // ---------- rewind: a ring of pictures of all that moves ----------
  record(world) {
    const n = Math.round(WORLD.rewind.seconds / WORLD.rewind.every) + 1, e = world._back[world._backAt] || (world._back[world._backAt] = { me: [], rivals: [], traffic: {}, race: {} });
    e.t = world.t; e.race.on = world.race; e.state = world.race ? world.race.state : null; Car.snapshot(world.player.car, e.me); world.rivals.forEach((c, i) => { e.rivals[i] = Car.snapshot(c, e.rivals[i]); });
    Traffic.save(world.streets, e.traffic); if (world.race) Race.save(world.race, e.race);
    world._backAt = (world._backAt + 1) % n; world._backN = Math.min(n, world._backN + 1);
  },
  // goes back by up to `seconds` and drops what came after; returns the seconds it went back (0 = not possible). In a race it takes one of its rewinds
  rewind(world, seconds) {
    const race = world.race; if (race ? race.state !== 'run' || race.rewinds <= 0 : world.difficulty === 'hard') return 0;
    const n = Math.round(WORLD.rewind.seconds / WORLD.rewind.every) + 1; let found = null, at = 0;
    for (let k = 1; k <= world._backN; k++) { const i = (world._backAt - k + n) % n, e = world._back[i]; if (e.race.on !== race || (race && e.state !== 'run')) break; found = e; at = k; if (world.t - e.t >= Math.min(seconds, WORLD.rewind.seconds)) break; }
    if (!found) return 0;
    const back = world.t - found.t; Car.restore(world.player.car, found.me); world.rivals.forEach((c, i) => Car.restore(c, found.rivals[i])); Traffic.load(world.streets, found.traffic); Cruise.relink(world);
    if (race) { Race.load(race, found.race); race.rewinds--; }
    world._backAt = (world._backAt - at + 1 + n) % n; world._backN = world._backN - at + 1; world.t = found.t; world.stuck = 0; Flair.drop(world); Dares.drop(world); return back;
  },

  // ---------- races ----------
  startRace(world, def, opt) {
    if (typeof def === 'string') def = RACES.find((r) => r.id === def); if (world.race) this.endRace(world); Surprise.off(world); Flair.drop(world);
    const race = world.race = Race.create(world, def, opt), T = world.streets; City.setBarriers(world.city, race.barriers); Traffic.clear(T, world); world.hail = null; world._backN = 0; world.stuck = 0;
    if (def.hours) {      // the evening it belongs to: its own hour and weather, no power cut
      const c = world.clock; c.hour = def.hours[0]; const W = world.weather; W.kind = def.weather || 'clear'; W.wet = world.env.wet = 0; W.fog = WORLD.weather.fogOf[W.kind]; world.dark = world.env.dark = world.city.dark = null; Events.emit('hour', { hour: Math.floor(c.hour), day: c.day });
    } else if (def.night !== undefined && def.night !== null) { const h = world.clock.hour, dark = h >= 20.5 || h < 5; const cut = world.cut; if (def.night !== dark) { world.race = null; this.skip(world, def.night ? (cut && cut.district === def.district ? Math.max(22, Math.min(23.9, cut.from + 0.1)) : 22) : 11); world.race = race; } }
    race.dark = world.dark === def.district || (def.street && world.dark === world.district) ? world.dark : null;
    if (def.tide) this.tide(world, true);
    const n = def.traffic === undefined ? RACE.traffic[def.kind] || 0 : def.traffic; T.limit = n;
    if (n && !def.street) {
      // a few cars on the road of the race itself, ahead of the player and well after the start, none near the line at the end
      T.only = new Set(race.roads); T.ahead = (rnd) => { const s = race.me.dist + TRAFFIC.ring.seen + rnd() * 120; return s > race.goal - 160 || s < race.line + 260 ? null : Race.at(race, s, 0); };
    }
    if (world.auto) this.autopilot(world, world.auto.skill, world.auto.opt);
    return race;
  },
  endRace(world) { const T = world.streets, sea = world.race && world.race.def.tide; world.race = null; if (sea) this.tide(world, false); this.dark(world, false); world.rivals = []; world._backN = 0; City.setBarriers(world.city, null); T.limit = TRAFFIC.max; T.only = null; T.ahead = null; if (world.auto) this.autopilot(world, world.auto.skill, world.auto.opt); },
  // a duel from where the player is: a long way through crossings ahead of him, there and on
  duel(world, rival, opt = {}) { return this.startRace(world, this.duelDef(world, rival), Object.assign({ rivals: rival ? [rival] : undefined }, opt)); },
  duelDef(world, rival) {
    const c = world.player.car, city = world.city, rnd = Utils.rng((world.seed + world.tick) >>> 0), cross = city.nodes.filter((n) => n.kind === 'cross' && n.roads.some((k) => ['avenue', 'street'].includes(city.roads[k].kind))), gates = [[c.x, c.z]]; let x = c.x, z = c.z, a = c.a;
    for (let i = 0; i < 9; i++) {
      const list = cross.filter((n) => { const d = Math.hypot(n.x - x, n.z - z); return d > 450 && d < 1300 && Math.cos(Math.atan2(n.x - x, n.z - z) - a) > (i ? 0.1 : 0.5); }); const n = (list.length ? list : cross)[Math.floor(rnd() * (list.length || cross.length))];
      a = Math.atan2(n.x - x, n.z - z); x = n.x; z = n.z; gates.push(n.id);
    }
    return { id: rival && rival.id ? 'duel-' + rival.id : 'street-duel', name: 'Street duel', kind: 'duel', street: true, district: world.district, gates, laps: 0, night: null, rating: [0, 1000], prize: 1, rep: 1 };
  },

  _wait: { steer: 0, gas: 0, brake: 0.2, hand: false, nitro: false, shift: 0, manual: false },
  *roam(world, from, skill, pick) {
    const N = world.city.nodes; let R = null;
    for (let i = 0; i < 6 && !(R && R.length > 300); i++) { const n = N[Math.floor(pick() * N.length)]; R = City.route(world.city, from, n, { avoid: (r) => r.kind === 'dirt' || r.steps || !!r.closed }); yield; }
    yield* Driver.plan(R.pts, false, Driver.use(skill)); return R.pts;
  },
  // a bot at the wheel of the player's car: along the race, or wherever the road leads
  autopilot(world, skill, opt = {}) {
    if (skill === null || skill === undefined) { world.auto = null; world._in = null; return; }
    const auto = world.auto = { skill, opt, driver: null, input: null }; world._in = null; const pick = Utils.rng((world.seed ^ 0x77) >>> 0);
    const race = world.race; if (race) auto.driver = Driver.create({ path: race.path, loop: race.loop, skill, style: Object.assign({}, opt.style, race.kind === 'drift' ? { drift: true } : null), seed: world.seed });
    auto.input = (car, env, now) => {
      if (!now) {      // free: to the next far crossing. The way there is worked out in slices during the last part of this one
        const d = auto.driver, lost = d && d.lost > BOT.stuck.lost; if (lost) { World.reset(world); auto.driver = null; auto.work = null; }
        if (!auto.work && (!auto.driver || auto.driver.length - auto.driver.s < BOT.plan)) auto.work = this.roam(world, auto.driver ? auto.end : car, skill, pick);
        if (auto.work && !auto.way) { const r = auto.work.next(); if (r.done) auto.way = r.value; }
        if (auto.way && (!auto.driver || auto.driver.done)) { auto.driver = Driver.create({ path: auto.way, skill, seed: world.seed + world.tick, style: opt.style, loop: false }); auto.end = auto.way[auto.way.length - 1]; auto.way = auto.work = null; }
        if (!auto.driver) return this._wait;
      }
      const d = auto.driver; d.dt = PHYS.dtSimple; const o = Driver.input(d, car, env);      // it is asked every second step
      if (now && now.kind === 'drag') { const wait = now.state !== 'run', grade = Race.luckyStart(world, { slot: 7, skill }, now.heat.n); o.gas = wait ? [1, 0.9, 0.78][grade] : 1; o.nitro = !wait && car.speed > 20; o.manual = true; o.shift = !wait && car.shiftT <= 0 && car.rpm >= 0.95 - (1 - skill) * 0.08 && car.gear > 0 ? 1 : 0; }
      if (now && now.state !== 'run') { d.still = d.back = d.lost = d.turn = 0; }
      return o;
    };
  },
};
