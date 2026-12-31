'use strict';

// Vesper Drive — the cars of other people. Up to TRAFFIC.max of them live in a ring round the player and drive on the lanes of the
// city: they keep right, follow each other, stop at signals, turn at crossings, brake for the player and use the horn.
// Used by sim/world.js (Traffic.create, Traffic.step 60 times a second). They are not full cars: on its lane a car is a
// distance along a road (cheap); only after a knock it slides freely for a while and then finds its lane again.
//   Traffic.signal(city, node, road, t) → 2 green, 1 amber, 0 red, −1 out (a power cut): the renderer shows the same light
// A car: { id, kind, colour, x, y, z, a, pitch, roll, vx, vz, w, speed, mass, hl, hw, h, px, py, pz, pa,
//          brake, blink −1 left | 0 | 1 right, hazard, state: 'drive' | 'loose' | 'rest', road, dir }

const Traffic = {
  create(city, seed) {
    if (!city.busy) this.prepare(city);
    return { cars: [], rng: Utils.rng((seed ^ 0x51ed) >>> 0), next: 1, tick: 0, claims: new Map(), limit: TRAFFIC.max, only: null, ahead: null, want: 0, spare: [] };
  },
  // a car with all its fields: one shape for all, or a step makes kilobytes of garbage
  blank() {
    return { id: 0, kind: '', colour: 0, x: 0, y: 0, z: 0, a: 0, px: 0, py: 0, pz: 0, pa: 0, pitch: 0, roll: 0, vx: 0, vz: 0, vy: 0, w: 0, speed: 0, mass: 0, hl: 0, hw: 0, h: 0, pace: 1, brake: false, blink: 0, hazard: false, state: 'drive', road: -1, dir: 1, k: 0,
      u: 0, side: 0, turn: null, p: 0, plan: null, held: -1, way: null, stand: 0, hornT: 0, hitT: 0, rest: 0, skew: 0, simple: true, traffic: true, goal: undefined, sx: 0, sz: 0,
      rival: undefined, guest: undefined, build: null };      // a rival of the Board (sim/cruise.js) or a guest of the streets (sim/surprise.js), with a car of his own to draw
  },
  // roads a car may use, and the two groups of every crossing with signals
  prepare(city) {
    city.busy = city.roads.map((r) => !r.closed && ['motorway', 'avenue', 'street', 'lane'].includes(r.kind) && r.line !== 'oval' && r.line !== 'infield' && r.line !== 'pier' && !r.steps && r.surface !== 'gravel' && r.length > 8);
    city.nodes.forEach((n, i) => {
      if (!n.signal) return;
      n.phase = Utils.hash(i, 9) * 30; n.group = {};
      let first = null;
      for (const k of n.roads) { const h = this.leaving(city, k, i); if (first === null) first = h; const d = Math.abs(Math.cos(h - first)); n.group[k] = d > 0.7 ? 0 : 1; }
    });
  },
  // -1: the lights are out in a power cut, everybody goes when the crossing is free
  // the heading of a road where it leaves a node
  leaving(city, road, node) {
    const r = city.roads[road], p = r.pts, start = r.ai === node, a = start ? p[0] : p[p.length - 1], b = start ? p[Math.min(2, p.length - 1)] : p[Math.max(0, p.length - 3)];
    return Math.atan2(b.x - a.x, b.z - a.z);
  },
  signal(city, node, road, t) {
    const n = city.nodes[node]; if (!n.signal || !n.group) return 2;
    if (city.dark) { if (n.district === undefined) n.district = City.districtAt(city, n.x, n.z); if (n.district === city.dark) return -1; }
    const S = TRAFFIC.signal, half = S.green + S.amber + S.clear, x = (t + n.phase) % (half * 2) - (n.group[road] ? half : 0);
    return x < 0 || x >= S.green + S.amber ? 0 : x < S.green ? 2 : 1;
  },

  // how many cars the streets have now
  wanted(T, world) {
    const h = world.clock.hour, road = world.player.car.road, halo = road >= 0 && world.city.roads[road].kind === 'motorway';
    const share = Utils.curve(TRAFFIC.hours, h) * (halo ? TRAFFIC.halo : TRAFFIC.district[world.district] || 0.6);
    return Math.round(Math.min(T.limit, TRAFFIC.max) * (T.only ? 1 : share));
  },

  // where along a road the lane begins and ends: between the plates of its crossings
  from(r, dir) { return Math.min(dir > 0 ? r.a0 : r.b0, r.length * 0.4); },
  to(r, dir) { return r.length - Math.min(dir > 0 ? r.b0 : r.a0, r.length * 0.4); },
  // the point u metres along a road in the direction dir, `side` metres to the right of the driver
  spot(city, road, dir, u, side) {
    const r = city.roads[road], p = City.at(city, road, dir > 0 ? u : r.length - u, side * dir);
    if (dir < 0) p.a = Utils.angle(p.a + Math.PI);
    return p;
  },
  laneSide(city, road, dir, k) { return City.lane(city, road, dir, k) * dir; },
  lanesOf(r) { return r.oneway ? r.lanes : Math.max(1, Math.floor(r.lanes / 2)); },
  open(T, city, road) { return city.busy[road] && (!T.only || T.only.has(road)); },

  // ---------- appearing ----------
  view(world) { return world.view || world.player.car; },
  // more: radians beyond the edge of the picture that count too, for a player who turns the next moment
  inView(world, x, z, dist, more = 0) {
    const v = this.view(world), dx = x - v.x, dz = z - v.z; if (dist < 1) return true;
    return (dx * Math.sin(v.a) + dz * Math.cos(v.a)) / dist > Math.cos(TRAFFIC.ring.cone + more);
  },
  spawn(T, world) {
    const city = world.city, R = TRAFFIC.ring, me = world.player.car, rnd = T.rng;
    let x, z;
    if (T.ahead) { const q = T.ahead(rnd); if (!q) return false; x = q.x; z = q.z; } else {
      // more in front of the player than behind: he drives there
      const back = rnd() < 0.35, a = me.a + (back ? Math.PI : 0) + (rnd() * 2 - 1) * Math.PI / 2, d = (back ? R.near : R.seen) + rnd() * (back ? 60 : R.far - R.seen);
      x = me.x + Math.sin(a) * d; z = me.z + Math.cos(a) * d;
    }
    const n = City.nearestRoad(city, x, z, me.y, (r) => this.open(T, city, r.i)); if (n.road < 0 || n.dist > 70) return false;
    const r = city.roads[n.road], dir = r.oneway || rnd() < 0.5 ? 1 : -1, k = Math.floor(rnd() * this.lanesOf(r)), u0 = this.from(r, dir), u1 = this.to(r, dir) - 14; if (u1 - u0 < 6) return false;
    const u = Utils.clamp(dir > 0 ? n.s : r.length - n.s, u0 + 5, u1), side = this.laneSide(city, n.road, dir, k), p = this.spot(city, n.road, dir, u, side), dist = Math.hypot(p.x - me.x, p.z - me.z);
    if (dist < R.near || dist > R.far + 60 || (dist < R.seen && this.inView(world, p.x, p.z, dist, R.turn))) return false;
    for (const o of T.cars) if (Math.abs(o.x - p.x) < TRAFFIC.gap && Math.abs(o.z - p.z) < TRAFFIC.gap && Math.abs(o.y - p.y) < 4) return false;
    for (const o of world.rivals) if (Math.abs(o.x - p.x) < 60 && Math.abs(o.z - p.z) < 60) return false;
    let pick = rnd(), kind = 'sedan'; for (const id of Object.keys(TRAFFIC.kinds)) { pick -= TRAFFIC.kinds[id].share; if (pick <= 0) { kind = id; break; } }
    if (r.kind === 'lane' && (kind === 'lorry' || kind === 'bus')) kind = 'town';
    const K = TRAFFIC.kinds[kind], c = T.spare.pop() || this.blank();
    Object.assign(c, { id: T.next++, kind, colour: Math.floor(rnd() * TRAFFIC.colours), x: p.x, y: p.y, z: p.z, a: p.a, px: p.x, py: p.y, pz: p.z, pa: p.a, pitch: 0, roll: 0, vx: 0, vz: 0, vy: 0, w: 0, speed: 0, mass: K.mass, hl: K.l / 2, hw: K.w / 2, h: K.h,
      pace: K.pace * (0.9 + rnd() * 0.2), brake: false, blink: 0, hazard: false, state: 'drive', road: n.road, dir, k, u, side, turn: null, p: 0, plan: null, held: -1, way: null, stand: 0, hornT: rnd() * 3, hitT: 0, rest: 0, skew: 0, simple: true, traffic: true, goal: undefined, rival: undefined, guest: undefined, build: null });
    c.speed = this.limit(city, c) * 0.9; this.velocity(c);
    T.cars.push(c); return true;
  },
  remove(T, i, world) { const c = T.cars[i]; this.release(T, c); T.cars[i] = T.cars[T.cars.length - 1]; T.cars.pop(); if (c.rival) { if (world) Cruise.left(world, c); } else if (T.spare.length < 40) T.spare.push(c); },
  // its own speed is no push: knocked() compares with sx, sz
  velocity(c) { c.sx = c.vx = Math.sin(c.a) * c.speed; c.sz = c.vz = Math.cos(c.a) * c.speed; },

  // ---------- the way over a crossing ----------
  limit(city, c) {
    const r = city.roads[c.road], v = TRAFFIC.speed[r.kind] * c.pace;
    const s = c.dir > 0 ? c.u : r.length - c.u, p = r.pts; let i = Math.min(p.length - 2, Math.floor(s / r.length * (p.length - 1))); while (i > 0 && p[i].s > s) i--; while (i < p.length - 2 && p[i + 1].s < s) i++;
    let k = 0; for (let j = 0; j < 4; j++) { const q = p[Utils.clamp(i + j * c.dir, 0, p.length - 1)]; k = Math.max(k, Math.abs(q.k)); }
    return k > 0.002 ? Math.min(v, Math.sqrt(TRAFFIC.bend / k)) : v;
  },
  // chooses the next road and draws the curve to its lane
  decide(T, world, c) {
    const city = world.city, r = city.roads[c.road], node = c.dir > 0 ? r.bi : r.ai, n = city.nodes[node], top = this.lanesOf(r) - 1;
    const p0 = this.spot(city, c.road, c.dir, this.to(r, c.dir), this.laneSide(city, c.road, c.dir, c.k));
    let sum = 0; const list = [];
    for (const k of n.roads) {
      const q = city.roads[k]; if (k === c.road || !this.open(T, city, k)) continue;
      if (q.kind === 'motorway' !== (r.kind === 'motorway')) continue;
      for (const dir of [1, -1]) {
        if ((dir > 0 ? q.ai : q.bi) !== node || (q.oneway && dir < 0)) continue;
        const h = this.leaving(city, k, node), t = -Utils.angle(h - p0.a);        // + = to the right
        if (Math.abs(t) > 2.5) continue;
        const way = t > 0.6 ? 1 : t < -0.6 ? -1 : 0;
        if (top > 0 && n.roads.length > 2 && ((way > 0 && c.k > 0) || (way < 0 && c.k < top))) continue;     // right only from the lane at the kerb, left only from the middle
        let w = way ? 1 : 2.4; if (q.kind === 'lane') w *= r.kind === 'lane' ? 1 : 0.35;
        const last = this.lanesOf(q) - 1; list.push({ road: k, dir, way, k: way > 0 ? 0 : way < 0 ? last : Math.min(c.k, last), w }); sum += w;
      }
    }
    if (!list.length) { c.plan = { none: true, node }; return; }
    let x = T.rng() * sum, e = list[0]; for (const q of list) { x -= q.w; if (x <= 0) { e = q; break; } }
    const b = city.roads[e.road], u = this.from(b, e.dir), p1 = this.spot(city, e.road, e.dir, u, this.laneSide(city, e.road, e.dir, e.k)), d = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    const plan = { road: e.road, dir: e.dir, k: e.k, way: e.way, node, u, curve: null, claim: n.roads.length > 2 && r.kind !== 'motorway' };
    if (d > 0.8) {
      // a bend from lane to lane: its corner is where the two headings meet
      const s0 = Math.sin(p0.a), c0 = Math.cos(p0.a), s1 = Math.sin(p1.a), c1 = Math.cos(p1.a), den = s0 * c1 - c0 * s1; let cx = (p0.x + p1.x) / 2, cz = (p0.z + p1.z) / 2;
      if (Math.abs(den) > 0.2) { const g = ((p1.x - p0.x) * c1 - (p1.z - p0.z) * s1) / den; if (g > 0 && g < d * 1.6) { cx = p0.x + s0 * g; cz = p0.z + c0 * g; } }
      const q = plan.curve = { x0: p0.x, y0: p0.y, z0: p0.z, x1: cx, z1: cz, x2: p1.x, y2: p1.y, z2: p1.z, a0: p0.a, a1: p1.a, len: 0 };
      let px = p0.x, pz = p0.z; for (let i = 1; i <= 6; i++) { const o = this.bend(q, i / 6); q.len += Math.hypot(o.x - px, o.z - pz); px = o.x; pz = o.z; }
    }
    c.plan = plan;
  },
  _b: { x: 0, z: 0, tx: 0, tz: 0 },
  bend(q, t) {
    const o = this._b, m = 1 - t; o.x = q.x0 * m * m + 2 * q.x1 * m * t + q.x2 * t * t; o.z = q.z0 * m * m + 2 * q.z1 * m * t + q.z2 * t * t;
    o.tx = 2 * m * (q.x1 - q.x0) + 2 * t * (q.x2 - q.x1); o.tz = 2 * m * (q.z1 - q.z0) + 2 * t * (q.z2 - q.z1); return o;
  },
  // may two cars be on the crossing together? Their curves have to stay apart
  meet(a, b) {
    const w = b.way; if (a.road === w.road && a.dir === w.dir && a.k === w.k) return false;               // one behind the other
    const p = a.plan.curve, q = w.curve, need = a.hw + b.hw + TRAFFIC.cross; if (!p || !q) return true;
    for (let i = 0; i <= 6; i++) { const o = this.bend(p, i / 6), x = o.x, z = o.z; for (let j = 0; j <= 6; j++) { const e = this.bend(q, j / 6), dx = e.x - x, dz = e.z - z; if (dx * dx + dz * dz < need * need) return true; } }
    return false;
  },
  claim(T, world, c) {
    const plan = c.plan, node = plan.node; if (c.held === node) return true;
    const city = world.city, light = this.signal(city, node, c.road, world.t); if (light === 0 || (light === 1 && c.speed < 9)) return false;
    let l = T.claims.get(node); if (l) for (const o of l) if (o !== c && this.meet(c, o)) return false;
    // room behind the crossing, or it would stand on it
    for (const o of T.cars) if (o !== c && o.state !== 'drive' ? Math.hypot(o.x - (plan.curve || o).x2, o.z - (plan.curve || o).z2) < c.hl + o.hl + 3 : o !== c && !o.turn && o.road === plan.road && o.dir === plan.dir && o.k === plan.k && o.u - plan.u < c.hl * 2 + o.hl + 3 && o.speed < 5) return false;
    if (!l) T.claims.set(node, l = []); l.push(c); c.held = node; c.way = { road: c.road, dir: c.dir, k: c.k, curve: plan.curve }; return true;
  },
  release(T, c) { if (c.held < 0) return; const l = T.claims.get(c.held); if (l) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); if (!l.length) T.claims.delete(c.held); } c.held = -1; },

  // ---------- driving ----------
  // the free way in front of a car and the speed of what is there
  _a: { gap: 0, v: 0, who: null },
  ahead(T, world, c, stop) {
    const out = this._a, look = 8 + c.speed * 2.6 + c.speed * c.speed / 9; let gap = look + 20, v = c.speed, who = null;
    const plan = c.plan, rest = stop - c.u, len = c.turn ? c.turn.len : plan && plan.curve ? plan.curve.len : 0, sin = Math.sin(c.a), cos = Math.cos(c.a);
    for (let i = 0; i < T.cars.length; i++) {
      const o = T.cars[i]; if (o === c) continue;
      const dx = o.x - c.x, dz = o.z - c.z; if (dx > look || dx < -look || dz > look || dz < -look) continue;
      let g = 1e9;
      if (o.state === 'drive') {
        // on the same way: exactly, along the road
        if (c.turn) { if (o.turn && o.plan.road === plan.road && o.plan.dir === plan.dir && o.plan.k === plan.k && o.road === c.road && o.k === c.k) { if (o.p > c.p) g = o.p - c.p; } else if (!o.turn && o.road === plan.road && o.dir === plan.dir && o.k === plan.k) g = len - c.p + o.u - plan.u; }
        else if (o.road === c.road && o.dir === c.dir && o.k === c.k) { if (o.turn) g = rest + o.p; else if (o.u > c.u) g = o.u - c.u; }
        else if (plan && !plan.none && !o.turn && o.road === plan.road && o.dir === plan.dir && o.k === plan.k) g = rest + len + o.u - plan.u;
        else if (plan && !plan.none && o.turn && o.plan.road === plan.road && o.plan.dir === plan.dir && o.plan.k === plan.k) g = Math.max(0.5, rest + len - (o.turn.len - o.p));
      }
      if (g > 1e8) { g = this.inWay(c, o, dx, dz, sin, cos); if (o.state === 'drive' && o.speed * (Math.sin(o.a) * sin + Math.cos(o.a) * cos) > 2 && g < 1e8 && Math.abs(dx * cos - dz * sin) > 1.7) g = 1e9; }
      g -= c.hl + o.hl; if (g < gap) { gap = g; v = o.state === 'drive' ? o.speed : 0; who = o; }
    }
    const near = (o) => {
      const dx = o.x - c.x, dz = o.z - c.z; if (dx > look || dx < -look || dz > look || dz < -look || Math.abs(o.y - c.y) > 3) return;
      const g = this.inWay(c, o, dx, dz, sin, cos) - c.hl - o.hl; if (g < gap) { gap = g; v = Math.max(0, o.vx * sin + o.vz * cos); who = o; }
    };
    near(world.player.car); for (let i = 0; i < world.rivals.length; i++) near(world.rivals[i]);
    out.gap = gap; out.v = v; out.who = who; return out;
  },
  // metres to something in the strip in front; where it will be in a moment counts too
  inWay(c, o, dx, dz, sin, cos) {
    const f = dx * sin + dz * cos; if (f < 0.5) return 1e9;
    const l = -dx * cos + dz * sin, need = c.hw + o.hw + 0.45; if (Math.abs(l) < need) return f;
    const t = Math.min(1.2, f / Math.max(4, c.speed)), side = -o.vx * cos + o.vz * sin; return Math.abs(l + side * t) < need || (l > 0) !== (l + side * t > 0) ? Math.max(f, c.hl + o.hl + 0.5) : 1e9;
  },

  drive(T, world, c, dt) {
    const city = world.city, r = city.roads[c.road], end = this.to(r, c.dir), look = (T.tick + c.id) % 3 === 0;
    if (!c.turn && !c.plan && end - c.u < Math.max(TRAFFIC.look, c.speed * 3)) this.decide(T, world, c);
    const plan = c.plan;
    if (look || c.goal === undefined) {
      let v = this.limit(city, c); const stop = end - c.hl - 1.2;
      if (c.turn) v = plan.way ? TRAFFIC.turnSpeed : Math.min(v, 11);
      let gap = 1e9, vo = 0, who = null;
      const a = this.ahead(T, world, c, end); if (a.gap < 1e8) { gap = a.gap; vo = a.v; who = a.who; }
      if (!c.turn && plan) {
        const left = stop - c.u, slow = plan.none ? 0 : plan.way ? TRAFFIC.turnSpeed : 99; v = Math.min(v, Math.sqrt(slow * slow + 2 * 2.2 * Math.max(0, end - c.u)));
        if (plan.none || (plan.claim && c.held !== plan.node && !(left < Math.max(TRAFFIC.claim, c.speed * 1.9) && this.claim(T, world, c)))) { if (left < gap && left > -1.5) { gap = Math.max(0, left) + TRAFFIC.room; vo = 0; who = null; } else if (left <= -1.5 && plan.none) v = 0; }
      }
      // the usual formula of a driver who follows: free road and the car in front pull against each other
      const A = TRAFFIC.accel, B = TRAFFIC.brake, x = c.speed / Math.max(v, 0.1); let acc = A * (1 - x * x * x * x); if (acc < -B) acc = -B;
      const want = TRAFFIC.room + Math.max(0, c.speed * TRAFFIC.headway + c.speed * (c.speed - vo) / (2 * Math.sqrt(A * B)));
      if (gap < 1e8) { const q = want / Math.max(0.3, gap); acc = Math.min(acc, A * (1 - q * q)); }
      c.goal = Utils.clamp(acc, -TRAFFIC.hard, A); if (gap < 0.6) c.goal = -TRAFFIC.hard;
      // the horn: somebody else's car stands in the way, or cut in
      const his = who && !who.traffic; c.stand = c.speed < 0.6 && his && gap < 7 ? c.stand + dt * 3 : 0;
      if (c.hornT <= 0 && his && (c.stand > TRAFFIC.horn.wait || c.goal < -TRAFFIC.horn.cut)) { c.hornT = TRAFFIC.horn.pause * (0.8 + T.rng()); Events.emit('horn', { car: c, x: c.x, z: c.z }); }
    }
    if (c.hornT > 0) c.hornT -= dt;
    c.speed = Math.max(0, c.speed + c.goal * dt); c.brake = c.goal < -0.8 || c.speed < 0.2; c.blink = plan && plan.way ? plan.way : 0;
    const go = c.speed * dt; let x, y, z, a;
    if (c.turn) {
      c.p += go; const q = c.turn, t = Math.min(1, c.p / q.len), o = this.bend(q, t); x = o.x; z = o.z; y = q.y0 + (q.y2 - q.y0) * t; a = Math.atan2(o.tx, o.tz);
      if (c.p >= q.len) this.enter(T, c, c.p - q.len);
    } else {
      c.u += go;
      const to = this.laneSide(city, c.road, c.dir, c.k), was = c.side; c.side = Utils.toward(c.side, to, Math.min(TRAFFIC.swing, c.speed * 0.25) * dt);
      if (c.skew) { c.skew *= Math.max(0, 1 - go / TRAFFIC.loose.back); if (Math.abs(c.skew) < 0.01) c.skew = 0; }
      const p = this.spot(city, c.road, c.dir, Math.min(c.u, r.length), c.side); x = p.x; y = p.y; z = p.z; a = p.a - (go > 1e-4 ? Math.atan2(c.side - was, go) : 0) + c.skew;
      if (c.held >= 0 && c.u > this.from(r, c.dir) + c.hl + 1 && (!plan || plan.node !== c.held)) this.release(T, c);
      if (c.u >= end && plan && !plan.none) { if (plan.curve) { c.turn = plan.curve; c.p = c.u - end; } else this.enter(T, c, c.u - end); }
    }
    const f = c.speed > 0.1 ? (y - c.y) / Math.max(go, 0.01) : 0; c.pitch += (Utils.clamp(f, -0.2, 0.2) - c.pitch) * Math.min(1, dt * 6);
    c.w = Utils.angle(a - c.a) / dt; c.x = x; c.y = y; c.z = z; c.a = Utils.angle(a); this.velocity(c);
  },
  enter(T, c, over) {
    const p = c.plan; c.road = p.road; c.dir = p.dir; c.k = p.k; c.u = p.u + over; c.turn = null; c.p = 0; c.plan = null;
    c.side = this.laneSide(T.city, c.road, c.dir, c.k);
  },

  // knocked out of its lane: slides, turns, comes to rest, and drives on when it can
  _h: [],
  slide(T, world, c, dt) {
    const L = TRAFFIC.loose, city = world.city, sin = Math.sin(c.a), cos = Math.cos(c.a); let u = c.vx * sin + c.vz * cos, v = -c.vx * cos + c.vz * sin;
    u = Utils.toward(u, 0, L.roll * dt); v = Utils.toward(v, 0, L.slide * dt); c.w *= Math.max(0, 1 - L.turn * dt); c.w = Utils.clamp(c.w, -5, 5);
    c.vx = u * sin - v * cos; c.vz = u * cos + v * sin; c.x += c.vx * dt; c.z += c.vz * dt; c.a = Utils.angle(c.a + c.w * dt); c.speed = u; c.brake = true; c.hazard = true; c.blink = 0;
    for (const s of [-1, 1]) {
      const k = s * (c.hl - c.hw), n = City.hits(city, c.x + sin * k, c.z + cos * k, c.y, c.hw, this._h);
      for (let i = 0; i < n; i++) { const h = this._h[i]; if (h.depth <= 0) continue; c.x += h.nx * Math.min(0.5, h.depth); c.z += h.nz * Math.min(0.5, h.depth); const q = c.vx * h.nx + c.vz * h.nz; if (q < 0) { c.vx -= h.nx * q * 1.2; c.vz -= h.nz * q * 1.2; c.w *= 0.8; } }
    }
    const g = City.ground(city, c.x, c.z, c.y + 0.8); c.y = Math.max(g.y, c.y - 9 * dt); if (g.water > 0.5) c.speed = c.vx = c.vz = 0;
    c.rest = Math.abs(u) + Math.abs(v) < 0.4 ? c.rest + dt : 0; if (c.rest > L.rest) { c.state = 'rest'; c.vx = c.vz = c.w = c.speed = 0; c.rest = 0; }
  },
  // back into the lane when it lies about right and nobody comes. One that has stood for long blocks the street: it turns on the spot of any
  // angle, and those who wait behind it do not hold it
  wake(T, world, c) {
    const city = world.city, n = City.nearestRoad(city, c.x, c.z, c.y, (r) => this.open(T, city, r.i)); if (n.road < 0 || n.dist > 9) return;
    const r = city.roads[n.road], q = City.at(city, n.road, n.s, 0); let skew = Utils.angle(c.a - q.a), dir = 1; if (Math.abs(skew) > Math.PI / 2) { if (r.oneway) return; dir = -1; skew = Utils.angle(skew + Math.PI); }
    c.rest += 0.5; const long = c.rest > TRAFFIC.loose.long; if (Math.abs(skew) > 0.9 && !long) return;
    const u = dir > 0 ? n.s : r.length - n.s; if (u < this.from(r, dir) || u > this.to(r, dir) - 8) return;
    for (const o of T.cars) if (o !== c && !(long && Math.abs(o.speed) < 0.5) && Math.hypot(o.x - c.x, o.z - c.z) < 16) return;
    const me = world.player.car; if (Math.hypot(me.x - c.x, me.z - c.z) < 7) return;
    c.rest = 0; Object.assign(c, { state: 'drive', hazard: false, road: n.road, dir, k: 0, u, side: n.side * dir, skew, turn: null, p: 0, plan: null, goal: undefined });
  },

  // 60 times a second: all cars, then appearing and going
  step(T, world, dt) {
    const R = TRAFFIC.ring, me = world.player.car, cars = T.cars; T.city = world.city; T.tick++;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]; c.px = c.x; c.py = c.y; c.pz = c.z; c.pa = c.a; if (c.hitT > 0) c.hitT -= dt;
      if (c.state === 'drive') this.drive(T, world, c, dt); else if (c.state === 'loose') this.slide(T, world, c, dt); else if ((T.tick + c.id) % 30 === 0) this.wake(T, world, c);
      c.sx = c.vx; c.sz = c.vz;
    }
    if (T.tick % 4) return;
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i], d = Math.hypot(c.x - me.x, c.z - me.z);
      if (d > R.lost || (d > R.gone && !this.inView(world, c.x, c.z, d, R.turn)) || (d > R.near && c.plan && c.plan.none && !this.inView(world, c.x, c.z, d, R.turn))) this.remove(T, i, world);
    }
    T.want = this.wanted(T, world); let rivals = 0; for (const c of cars) if (c.rival) rivals++; T.want += rivals;
    for (let i = 0; i < TRAFFIC.tries && cars.length < T.want; i++) this.spawn(T, world);
    if (cars.length > T.want) for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i], d = Math.hypot(c.x - me.x, c.z - me.z); if (!c.rival && d > R.near && !this.inView(world, c.x, c.z, d, R.turn)) { this.remove(T, i, world); break; } }
  },
  // after Cars.collide: who was pushed hard enough leaves its lane
  knocked(T) {
    for (const c of T.cars) { const dx = c.vx - c.sx, dz = c.vz - c.sz; if (dx * dx + dz * dz > TRAFFIC.loose.from * TRAFFIC.loose.from) { if (c.state !== 'loose') { this.release(T, c); c.state = 'loose'; c.turn = null; c.plan = null; } c.rest = 0; } }
  },
  clear(T, world, keep) { for (let i = T.cars.length - 1; i >= 0; i--) if (!keep || !keep(T.cars[i])) this.remove(T, i, world); },

  // ---------- rewind ----------
  save(T, out) {
    out.n = T.cars.length; const l = out.cars || (out.cars = []);
    for (let i = 0; i < T.cars.length; i++) l[i] = Object.assign(l[i] || this.blank(), T.cars[i]);
    return out;
  },
  load(T, from) {
    T.claims.clear(); T.cars.length = 0;
    for (let i = 0; i < from.n; i++) {
      const c = Object.assign(this.blank(), from.cars[i]); T.cars.push(c); c.px = c.x; c.py = c.y; c.pz = c.z; c.pa = c.a;
      if (c.held >= 0) { let l = T.claims.get(c.held); if (!l) T.claims.set(c.held, l = []); l.push(c); }
    }
  },
};
