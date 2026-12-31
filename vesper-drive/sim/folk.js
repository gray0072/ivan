'use strict';

// Vesper Drive — the people in the streets, without any drawing: who stands, walks or sits where, and how he gets out of the way. render/people.js draws them.
//   Folk.create(city, most) → F · Folk.step(F, world, dt, eye {x, z, dx, dz: where it looks}, far) every frame; then F.n people in the lists F.x, y, z, a (heading),
//   F.show 0…1 (0: gone behind a door), F.sit, F.walk (0…1 the step, −1 stands), F.arm (0…1 raised), F.tall, F.umb (umbrella), F.seed, F.kind
// They live on the pavements, on squares and beaches, at café tables and on benches, at the gates of the leaders, along the start and the end of a race, and
// where something happens (world.wonder). Nobody ever stands on a road. When a car comes they turn and wave; nearer they step back to the house front, and
// before it could touch them they are through the next door: a person can never be hit. Everything is a pure function of the place, the hour and the time,
// so the same street has the same people. A step makes no new objects; a new street is looked at in small pieces.

const Folk = {
  STAND: 0, WALK: 1, SIT: 2, CROWD: 3, MUSIC: 4, PHOTO: 5,
  // as in render/city-ground.js: how wide the pavement of a road is, and which roads have one
  PAVE: { lane: 1.9, street: 3.4, avenue: 4.4 },
  pave(r) {
    const big = r.kind === 'street' || r.kind === 'avenue', town = r.build > 0.3 || (r.district === 'glass' && big) || String(r.line).startsWith('harbour');
    return ['asphalt', 'cobble', 'concrete'].includes(r.surface) && r.level === 'ground' && (r.build > 0.3 || (town && r.line !== 'oval')) && r.line !== 'infield' ? this.PAVE[r.kind] || 0 : 0;
  },
  // the chairs of a café table stand as in render/city-props.js
  chair(s, k) { let h = Math.imul(s + 1, 374761393) ^ Math.imul(k + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },

  create(city, most) {
    const f = (n = most) => new Float32Array(n), F = { city, most, n: 0, x: f(), y: f(), z: f(), a: f(), show: f(), sit: f(), walk: f(), arm: f(), tall: f(), umb: f(), seed: new Uint32Array(most), kind: new Uint8Array(most),
      // the same people, what does not change: their place, the way out (ox, oz) and how much room it has, a walk along places lo … hi of a road
      bx: f(), by: f(), bz: f(), ba: f(), ox: f(), oz: f(), room: f(), back: f(), gone: f(), src: new Array(most).fill(null), at: new Int32Array(most), lo: new Int16Array(most), hi: new Int16Array(most), old: new Uint8Array(most),
      wait: 0, share: 1, first: true, race: null, wonder: null, ex: 1e9, ez: 1e9, cars: [], near: [], todo: [], t: 0, dt: 0, me: null, rain: false, run: false };
    F.roads = city.roads.map((r) => { if (!this.pave(r) || r.length < 24) return null; const m = r.pts[r.pts.length >> 1]; return { r, x: m.x, z: m.z, reach: r.length / 2 + 12, list: null }; }).filter(Boolean);
    F.spots = this.spots(city); F.crowd = null; F.guest = this.list(1); return F;
  },
  // a list of places: 8 numbers each: x, y, z, heading, way out x, z, its room, kind; at[k]: who of the pool stands there, −1 nobody
  list(n) { return { n: 0, d: new Float32Array(n * 8), at: new Int16Array(n).fill(-1), id: 0 }; },
  put(L, x, y, z, a, ox, oz, room, kind) { const o = L.n * 8, d = L.d; if (o >= d.length) return; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = a; d[o + 4] = ox; d[o + 5] = oz; d[o + 6] = room; d[o + 7] = kind; L.n++; },
  _h: [],
  // may somebody stand here? the height of the ground, or null
  free(city, x, z, y, r = 0.3) { const g = City.ground(city, x, z, y + 1); if (g.road >= 0 || g.water > 0.02 || Math.abs(g.y - y) > 1.3 || City.hits(city, x, z, g.y + 0.5, r, this._h)) return null; return g.y; },

  // both pavements of a road: one place every FOLK.step metres; a place that is not free, or not looked at yet, has kind −1
  street(q) {
    const r = q.r, w = this.pave(r), m = Math.max(0, Math.floor((r.length - r.b0 - r.a0 - 10) / FOLK.step)), L = this.list(m * 2); L.id = r.i + 1; L.side = m; L.road = r; L.near = w < 2.5 ? 0.95 : 1.5; L.deep = Math.max(0.3, w - L.near - 0.4); L.left = L.n = m * 2;
    for (let k = 0; k < L.n; k++) L.d[k * 8 + 7] = -1; return L;
  },
  // looks at the next places of a street; true when there is nothing left to do
  lay(L, city, many) {
    const d = L.d, r = L.road; for (; many > 0 && L.left > 0; many--) {
      const k = --L.left, e = k < L.side ? 1 : -1, p = City.at(city, r.i, r.a0 + 5 + (k % L.side + 0.5) * FOLK.step, e * (r.width / 2 + L.near)), ox = -Math.cos(p.a) * e, oz = Math.sin(p.a) * e, y = this.free(city, p.x, p.z, p.y), o = k * 8;
      d[o] = p.x; d[o + 1] = y === null ? p.y : y + 0.07; d[o + 2] = p.z; d[o + 3] = Math.atan2(-ox, -oz); d[o + 4] = ox; d[o + 5] = oz; d[o + 6] = y !== null && this.free(city, p.x + ox * L.deep, p.z + oz * L.deep, y, 0.25) !== null ? L.deep : 0.2; d[o + 7] = y === null ? -1 : 0;
    }
    return !L.left;
  },
  // squares, tables, benches and gates of the whole city: some hundred places
  spots(city) {
    const L = this.list(1400), rnd = Utils.rng(8675); L.id = 5000; const N = Math.PI;
    city.props.forEach((p, i) => {
      if (p.type === 'cafe') for (let k = 0; k < 3; k++) { const a = this.chair(i, k) + k * 2.1, lx = Math.cos(a) * 0.98, lz = Math.sin(a) * 0.98, c = Math.cos(p.a), s = Math.sin(p.a), x = p.x + c * lx + s * lz, z = p.z - s * lx + c * lz, dx = p.x - x, dz = p.z - z; this.put(L, x, p.y, z, Math.atan2(dx, dz), -dx, -dz, 0.4, this.SIT); }
      else if (p.type === 'bench') { const c = Math.cos(p.a), s = Math.sin(p.a), g = City.ground(city, p.x + s * 0.3, p.z + c * 0.3, p.y + 1); if (g.road < 0) for (const e of [-0.45, 0.45]) this.put(L, p.x + c * e, p.y, p.z - s * e, p.a, -s, -c, 0.5, this.SIT); }
    });
    const some = { square: 60, plaza: 36, park: 30, funfair: 26, beach: 90, island: 8 };
    for (const l of city.lots) { const n = some[l.kind]; if (!n) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of l.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let k = 0, i = 0; i < n && k < n * 8; k++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!CityRoads.inside(l.poly, x, z)) continue; const y = this.free(city, x, z, City.ground(city, x, z, null).y, 0.9); if (y === null) continue; const a = rnd() * N * 2; this.put(L, x, y, z, a, 0, 0, 1.6, this.STAND); i++; if (rnd() < 0.6) { const X = x + Math.sin(a) * 1.05, Z = z + Math.cos(a) * 1.05, Y = this.free(city, X, Z, y, 0.4); if (Y !== null) { this.put(L, X, Y, Z, a + N, 0, 0, 1.6, this.STAND); i++; } } }
    }
    for (const p of city.places) if (p.type === 'race') for (let k = 0; k < 16; k++) { const e = k % 2 ? 1 : -1, s = e * (8.2 + (k % 4 > 1 ? 1.3 : 0)), d = -8 + (k >> 2) * 4.4 + rnd() * 1.5, x = p.x + Math.cos(p.a) * s + Math.sin(p.a) * d, z = p.z - Math.sin(p.a) * s + Math.cos(p.a) * d, y = this.free(city, x, z, p.y); if (y !== null) this.put(L, x, y, z, Math.atan2(p.x - x, p.z - z), 0, 0, 1.4, this.CROWD); }
    return L;
  },
  // along the start of a race, and its end when that is another place
  watchers(world, race) {
    const L = this.list(FOLK.crowd * 2), city = world.city; L.id = 9000 + Utils.hashText(race.id || '') % 900;
    for (const at of race.loop ? [race.line] : [race.line, race.goal]) for (let i = 0; i < FOLK.crowd; i++) {
      let s = at - (at === race.line ? 42 : 24) + (i >> 1) * 4.2 + this.chair(i, 3) * 2; const e = i % 2 ? 1 : -1; if (race.loop) s = (s + race.length) % race.length; else if (s < 1 || s > race.length - 1) continue;
      const c = Race.at(race, s, 0); for (const off of [1.6 + (i % 3) * 0.55, 1.25, 0.85]) {      // a lane has a narrow pavement
        const q = Race.at(race, s, e * (c.w / 0.9 / 2 + off)), y = this.free(city, q.x, q.z, c.y); if (y === null) continue;
        const dx = q.x - c.x, dz = q.z - c.z, l = Math.hypot(dx, dz) || 1; this.put(L, q.x, y + 0.05, q.z, Math.atan2(-dx, -dz), dx / l, dz / l, 0.8, this.CROWD); break;
      }
    }
    return L;
  },

  busy(world) { const h = world.clock.hour; return Utils.curve(FOLK.hours, h) * (FOLK.district[world.district] || 0.2) * (world.weather.wet > 0.5 && world.weather.kind === 'rain' ? FOLK.rain : 1); },
  // is the place taken? Everybody has a number; the fuller the street, the higher the number that is still out
  taken(L, k, share) { const kind = L.d[k * 8 + 7]; return kind >= 0 && Utils.hash(L.id * 977 + k, 5) < share * (kind === this.CROWD ? 3 : kind === this.SIT ? 1.5 : 1); },
  leave(F, i) { const L = F.src[i]; if (L) L.at[F.at[i]] = -1; const j = --F.n; if (i !== j) { for (const k of this.COPY) F[k][i] = F[k][j]; F.src[i] = F.src[j]; if (F.src[i]) F.src[i].at[F.at[i]] = i; } F.src[j] = null; },
  COPY: ['x', 'y', 'z', 'a', 'show', 'sit', 'walk', 'arm', 'tall', 'umb', 'seed', 'kind', 'bx', 'by', 'bz', 'ba', 'ox', 'oz', 'room', 'back', 'gone', 'at', 'lo', 'hi', 'old'],
  enter(F, L, k, world) {
    if (F.n >= F.most) return; const i = F.n++, o = k * 8, d = L.d, seed = Math.floor(Utils.hash(L.id * 977 + k, 11) * 4294967295), u = Utils.hash(seed, 1), late = world.clock.hour >= FOLK.lateChild || world.clock.hour < 6; F.src[i] = L; F.at[i] = k; L.at[k] = i; F.seed[i] = seed;
    F.bx[i] = d[o]; F.by[i] = d[o + 1]; F.bz[i] = d[o + 2]; F.ba[i] = d[o + 3]; F.ox[i] = d[o + 4]; F.oz[i] = d[o + 5]; F.room[i] = d[o + 6]; F.kind[i] = d[o + 7]; F.back[i] = 0; F.gone[i] = 0; F.show[i] = F.first ? 1 : 0; F.sit[i] = d[o + 7] === this.SIT ? 1 : 0; F.arm[i] = 0; F.walk[i] = -1;
    F.tall[i] = !late && u < FOLK.child && F.kind[i] < 4 ? 0.62 + 0.16 * Utils.hash(seed, 2) : 0.92 + 0.15 * Utils.hash(seed, 2); F.lo[i] = F.hi[i] = k;
    // half of those on a pavement walk, as far as the free places beside them go
    if (L.side && Utils.hash(seed, 3) < 0.55) { const side = Math.floor(k / L.side), a = side * L.side, b = a + L.side - 1; let lo = k, hi = k; while (lo > a && k - lo < 4 && d[(lo - 1) * 8 + 7] >= 0) lo--; while (hi < b && hi - k < 4 && d[(hi + 1) * 8 + 7] >= 0) hi++; if (hi - lo > 1) { F.lo[i] = lo; F.hi[i] = hi; F.kind[i] = this.WALK; } }
  },
  look(F, L, world, share, eye, far) {
    for (let k = 0; k < L.n; k++) {
      if (L.at[k] >= 0) { const i = L.at[k]; F.old[i] = 0; continue; } const o = k * 8, dx = L.d[o] - eye.x, dz = L.d[o + 2] - eye.z, d2 = dx * dx + dz * dz; if (d2 > far * far || (F.full && d2 > 3000 && dx * eye.dx + dz * eye.dz < -0.3 * Math.sqrt(d2))) continue;
      if (!this.taken(L, k, share)) continue; if (!F.first && d2 < far * far * 0.36 && (dx * eye.dx + dz * eye.dz) > 0.3 * Math.sqrt(d2) && L !== F.guest && L !== F.crowd) continue;      // nobody appears before the eye
      this.enter(F, L, k, world);
    }
  },
  // the streets near the eye; a new one gets its places during the next frames (F.todo), after a jump at once
  around(F, eye, far, all) {
    const out = F.near; out.length = 0;
    for (const q of F.roads) { const dx = q.x - eye.x, dz = q.z - eye.z, e = q.reach + far; if (dx * dx + dz * dz > e * e) continue; if (!q.list) { q.list = this.street(q); F.todo.push(q.list); } if (all) this.lay(q.list, F.city, 1e6); out.push(q); }
    return out;
  },
  // most people are where they can be seen: in the street of the player; round the corner are fewer
  seen(q, F, world) { const k = world.player.car.road, r = k >= 0 ? F.city.roads[k] : null; return !r || q.r === r || (q.r.name && q.r.name === r.name) ? 1 : 0.4; },
  wanted(L, share, eye, far) { let n = 0; const d = L.d; for (let k = 0; k < L.n; k++) { const dx = d[k * 8] - eye.x, dz = d[k * 8 + 2] - eye.z; if (dx * dx + dz * dz < far * far && L.at[k] < 0 && this.taken(L, k, share)) n++; } return n; },
  // four times a second: who is near enough
  gather(F, world, eye, far) {
    if (Math.hypot(eye.x - F.ex, eye.z - F.ez) > 60) F.first = true; F.ex = eye.x; F.ez = eye.z; const full = F.full = F.n > F.most * 0.85;      // then nobody far behind is needed
    for (let i = F.n - 1; i >= 0; i--) { const dx = F.bx[i] - eye.x, dz = F.bz[i] - eye.z, d2 = dx * dx + dz * dz; if (d2 > (far + 25) * (far + 25) || (full && d2 > 3600 && F.src[i] !== F.crowd && dx * eye.dx + dz * eye.dz < -0.4 * Math.sqrt(d2))) this.leave(F, i); }
    if (world.race !== F.race) { F.race = world.race; if (F.crowd) for (let i = F.n - 1; i >= 0; i--) if (F.src[i] === F.crowd) this.leave(F, i); F.crowd = F.race && !F.race.street && F.race.line !== undefined ? this.watchers(world, F.race) : null; }
    const n = world.wonder && world.wonder.now, who = n && (n.kind === 'music' || n.kind === 'photo') ? n : null; if (who !== F.wonder) { F.wonder = who; if (F.guest.at[0] >= 0) this.leave(F, F.guest.at[0]); F.guest.n = 0; if (who) { F.guest.id = 7000 + who.who * 13; this.put(F.guest, who.x, who.y + 0.05, who.z, who.a, -Math.sin(who.a), -Math.cos(who.a), 0.5, who.kind === 'music' ? this.MUSIC : this.PHOTO); } }
    let share = this.busy(world); if (F.crowd) this.look(F, F.crowd, world, 1, eye, far); if (F.guest.n) this.look(F, F.guest, world, 9, eye, far * 1.6);
    // when more would come than the pool holds, the streets are a little emptier; at first, and after a jump, that is counted, later it is felt
    if (F.first) { F.share = 1; for (let k = 0; k < 14; k++) { let n = F.n; for (const q of this.around(F, eye, far, true)) n += this.wanted(q.list, share * F.share * this.seen(q, F, world), eye, far); n += this.wanted(F.spots, share * F.share, eye, far); if (n < F.most * 0.92) break; F.share *= Math.max(0.6, Math.min(0.9, F.most * 0.9 / n)); } }
    else if (F.n >= F.most - 2) F.share = Math.max(0.1, F.share * 0.95); else if (F.n < F.most * 0.85) F.share = Math.min(1, F.share * 1.02);
    share *= F.share; this.look(F, F.spots, world, share, eye, far); for (const q of this.around(F, eye, far, F.first)) this.look(F, q.list, world, share * this.seen(q, F, world), eye, far);
    F.first = false;
  },

  // metres from a point to the body of a car
  gap(c, x, z) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.a), k = Math.cos(c.a), f = Math.abs(dx * s + dz * k) - c.hl, r = Math.abs(dx * k - dz * s) - c.hw; return f > 0 ? (r > 0 ? Math.sqrt(f * f + r * r) : f) : r; },
  step(F, world, dt, eye, far) {
    if ((F.wait -= dt) <= 0) { F.wait = 0.25; this.gather(F, world, eye, far); }
    if (F.todo.length && this.lay(F.todo[0], F.city, 10)) F.todo.shift();
    const me = world.player.car, t = world.t, rain = world.weather.kind === 'rain' && world.weather.wet > 0.25, run = world.race && world.race.state !== 'run', cars = F.cars; cars.length = 0; for (const c of world.rivals) cars.push(c); for (const c of world.traffic) if (c.state === 'loose') cars.push(c);
    F.t = t; F.dt = dt; F.me = me; F.rain = rain; F.run = !!run; for (let i = 0; i < F.n; i++) this.move(F, i);
  },
  // one of them, a function of its own: called often, so it is soon compiled well and leaves no garbage
  move(F, i) {
    const me = F.me, cars = F.cars, t = F.t, dt = F.dt;
    let x = F.bx[i], y = F.by[i], z = F.bz[i], a = F.ba[i], step = -1; const seed = F.seed[i], kind = F.kind[i], own = (seed & 1023) / 1023;
    if (kind === this.WALK) {      // to and fro along the pavement
      const L = F.src[i], len = F.hi[i] - F.lo[i], v = (FOLK.walk[0] + (FOLK.walk[1] - FOLK.walk[0]) * own) / FOLK.step, u = (t * v + own * 97) % (len * 2), p = F.lo[i] + (u < len ? u : len * 2 - u), k = Math.min(F.hi[i] - 1, Math.floor(p)), q = p - k, d = L.d, A = k * 8, B = A + 8, ax = d[B] - d[A], az = d[B + 2] - d[A + 2];
      x = d[A] + ax * q; y = d[A + 1] + (d[B + 1] - d[A + 1]) * q; z = d[A + 2] + az * q; a = u < len ? Math.atan2(ax, az) : Math.atan2(-ax, -az); step = (t * v * FOLK.step * 0.72 + own) % 1; F.ox[i] = d[A + 4]; F.oz[i] = d[A + 5]; F.room[i] = Math.min(d[A + 6], d[B + 6]);
    }
    let ox = F.ox[i], oz = F.oz[i], near = 99, who = me; const mx = x - me.x, mz = z - me.z, d2 = mx * mx + mz * mz; F.old[i] = 0;
    // the player's car, those of a race and those that slide out of their lane
    if (d2 < 900 && Math.abs(y - me.y) < 5) near = this.gap(me, x + ox * F.back[i], z + oz * F.back[i]); for (let k = 0; k < cars.length; k++) { const c = cars[k], dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < 400) { const g = this.gap(c, x + ox * F.back[i], z + oz * F.back[i]); if (g < near) { near = g; who = c; } } }
    const V = near < 30 ? Math.abs(who.speed) : 0, fear = near < FOLK.fear + V * 0.12 && V > 0.8, flee = near < FOLK.flee + V * 0.09;
    if (!ox && !oz && near < 30) { const l = Math.sqrt((x - who.x) ** 2 + (z - who.z) ** 2) || 1; ox = (x - who.x) / l; oz = (z - who.z) / l; if (F.back[i] > 0.05 || fear) { F.ox[i] = ox; F.oz[i] = oz; } } else if (F.back[i] <= 0 && !F.src[i].side && F.kind[i] !== this.SIT && F.src[i] === F.spots) F.ox[i] = F.oz[i] = 0;
    F.back[i] = Utils.toward(F.back[i], fear && kind !== this.SIT ? F.room[i] : 0, dt * (fear ? FOLK.jump : 0.9)); F.gone[i] = flee ? 1.2 : Math.max(0, F.gone[i] - dt);
    F.show[i] = Utils.toward(F.show[i], F.gone[i] > 0 ? 0 : 1, dt * (F.gone[i] > 0 ? 9 : 2.2)); if (near < 0.5 + V * 0.045) F.show[i] = 0;
    F.x[i] = x + ox * F.back[i]; F.y[i] = y; F.z[i] = z + oz * F.back[i];
    // he looks at the car, waves with one arm when it goes by; before a start all arms are up
    const wave = d2 < FOLK.wave * FOLK.wave && kind !== this.SIT && own < 0.45, cheer = kind === this.CROWD && d2 < 3600; if (d2 < FOLK.wave * FOLK.wave && (kind !== this.WALK || fear || (wave && own < 0.2)) && kind !== this.SIT) { a = Math.atan2(-mx, -mz); if (fear) step = -1; }
    F.a[i] = a; F.walk[i] = step; F.arm[i] = Utils.toward(F.arm[i], fear ? 0.9 : cheer && (F.run || own < 0.6) ? 0.75 + 0.25 * Math.sin(t * 9 + own * 40) : wave ? 0.7 + 0.3 * Math.sin(t * 8 + own * 30) : 0, dt * 5);
    F.umb[i] = Utils.toward(F.umb[i], F.rain && Utils.hash(seed, 4) < FOLK.umbrella && kind !== this.CROWD ? 1 : 0, dt * 1.5);
  },
};
