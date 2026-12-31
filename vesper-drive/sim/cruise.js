'use strict';

// Vesper Drive — rivals of the Board who are out at night: three to five of them drive through the open districts and can be called to a duel.
// Used by sim/world.js (Cruise.step 60 times a second, Cruise.hail) and by the map, which may show world.cruisers.
// They are light: far from the player one is only a place on a road that moves twice a second; near him it becomes a car of the
// traffic (world.traffic, with `rival` = its id and `build` = its car for the renderer) and goes back to a place when he has left it behind.
//   a cruiser: { id, name, car, district, raced, c: the traffic car (x, y, z, a …), near: it drives in world.traffic }
//   Cruise.hail(world) → {ok, id, name, say} or {ok: false, why: 'race' | 'none' | 'raced' | 'wait', id?, name?}: beside one of them, for example by the horn
// Emits hail {id, name, say, seconds}, hailOff {id}. After the answer the duel starts and duel {id, rival, def, race} is emitted: whoever counts the races
// (ui/trips.js) takes it from there. input.horn calls by itself only when world.calls is true, so no race starts that nobody counts.

const Cruise = {
  // who is out in the night that began on `day`: those near the player on the Board, each in an open district, first those with something to settle and those never raced
  tonight(save, day) {
    const B = save.board, C = CRUISE, rnd = Utils.rng((B.seed ^ Math.imul(day, 7349) ^ 0x2f1d) >>> 0), open = Career.open(save), mine = Career.rating(Career.car(save)), out = [], used = new Set();
    const n = C.count[0] + Math.floor(rnd() * (C.count[1] - C.count[0] + 1)), list = B.rows.filter((r) => r.id !== YOU && !Board.isLeader(r.id)).map((r) => ({ r, v: Math.abs(r.power - mine) + rnd() * C.luck - (r.mood.grudge >= BOARD.grudge.call ? C.foe : 0) - (open.includes(r.district) ? C.home : 0) + C.met * (((save.career && save.career.runs['duel-' + r.id]) || {}).n || 0) })).sort((a, b) => a.v - b.v);
    for (const { r } of list) {
      if (out.length >= n) break; const home = open.includes(r.district) && !used.has(r.district) ? r.district : open.find((d) => !used.has(d)) || open[Math.floor(rnd() * open.length)];
      used.add(home); out.push({ id: r.id, name: r.name, car: r.car, district: home, raced: false, near: false, c: null });
    }
    return out;
  },
  // ahead: on the way of the player, just out of his sight, coming towards him when the road lets it
  make(world, q, rnd, ahead = false) {
    const city = world.city, me = world.player.car, T = world.streets, M = CRUISE.meet, sin = Math.sin(me.a), cos = Math.cos(me.a), halo = me.road >= 0 && city.roads[me.road].kind === 'motorway'; let best = null, way = 0;
    if (ahead) {
      let top = -1; for (const r of city.roads) {
        if (!city.busy[r.i] || (r.kind === 'motorway') !== halo || r.length < 40) continue; const m = r.pts[r.pts.length >> 1], dx = m.x - me.x, dz = m.z - me.z, d = Math.hypot(dx, dz); if (d < M.from || d > M.to) continue;
        const f = (dx * sin + dz * cos) / d; if (f < 0.6 || world.traffic.some((o) => Math.abs(o.x - m.x) < TRAFFIC.gap && Math.abs(o.z - m.z) < TRAFFIC.gap)) continue;
        const along = m.tx * sin + m.tz * cos; if (halo && along < 0.3) continue; const v = f + Math.abs(along) + (['avenue', 'street'].includes(r.kind) ? 0.5 : 0) + rnd() * 0.5; if (v > top) { top = v; best = r; way = r.oneway || (along > 0 ? -1 : 1); }
      }
    } else {
      const roads = city.roads.filter((r) => r.district === q.district && city.busy[r.i] && r.kind !== 'motorway' && r.length > 40); if (!roads.length) return null;
      for (let k = 0; k < 12; k++) { const r = roads[Math.floor(rnd() * roads.length)], m = r.pts[r.pts.length >> 1]; if (Math.hypot(m.x - me.x, m.z - me.z) > CRUISE.far) { best = r; break; } best = best || r; }
    }
    if (!best) return null;
    const build = Board.build(Board.row(world.save.board, q.id)), S = Build.stats(build), dir = way || (best.oneway || rnd() < 0.5 ? 1 : -1), k = Traffic.lanesOf(best) - 1, u = best.length / 2, side = Traffic.laneSide(city, best.i, dir, k), p = Traffic.spot(city, best.i, dir, u, side), body = CARS[q.car].size;
    const c = Object.assign(Traffic.blank(), { id: T.next++, kind: 'rival', rival: q.id, build, colour: 0, x: p.x, y: p.y, z: p.z, a: p.a, px: p.x, py: p.y, pz: p.z, pa: p.a, pitch: 0, roll: 0, vx: 0, vz: 0, vy: 0, w: 0, speed: 0, mass: S.mass, hl: body.l / 2, hw: body.w / 2, h: body.h,
      pace: CRUISE.pace * (halo && ahead ? 0.65 : 1), brake: false, blink: 0, hazard: false, state: 'drive', road: best.i, dir, k, u, side, turn: null, p: 0, plan: null, held: -1, way: null, stand: 0, hornT: 1, hitT: 0, rest: 0, skew: 0, simple: true, traffic: true });
    c.speed = Traffic.limit(city, c) * 0.9; Traffic.velocity(c); return c;
  },

  step(world, dt) {
    const L = world.cruisers, save = world.save; void dt; if (world.hail) this.answer(world, dt);
    if (world.tick % 60 !== 20 || !save || !save.board || !save.career) return;            // twice a second
    if (world.race) { if (L.some((q) => q.near)) this.away(world); return; }
    const h = world.clock.hour, night = Career.isNight(h), day = h < 12 ? world.clock.day - 1 : world.clock.day;
    if (!night) { for (let i = L.length - 1; i >= 0; i--) if (!L[i].near) L.splice(i, 1); if (!L.length) world._cruiseDay = 0; return; }
    if (world._cruiseDay !== day) { world._cruiseDay = day; world._cruiseNew = this.tonight(save, day).filter((q) => !L.some((o) => o.id === q.id)); world._cruiseRnd = Utils.rng((world.seed ^ Math.imul(day, 911)) >>> 0); }
    if (world._cruiseNew && world._cruiseNew.length && L.length < CRUISE.count[1]) { const q = world._cruiseNew.pop(); q.c = this.make(world, q, world._cruiseRnd); if (q.c) L.push(q); return; }      // one at a time
    const me = world.player.car, R = TRAFFIC.ring, M = CRUISE.meet;
    // the city is large: somebody comes the player's way when nobody has been near for a while, first one who has not raced yet, then anybody for a greeting
    let close = false; for (const q of L) if (q.near && Math.hypot(q.c.x - me.x, q.c.z - me.z) < M.within) close = true;
    world._alone = close ? 0 : (world._alone || 0) + 0.5;
    if (world._alone > M.wait && Math.abs(me.speed) > 4 && !world.hail) {
      let q = null; for (const o of L) if (!o.near && o !== world._met && (!q || (q.raced && !o.raced))) q = o; if (!q) q = L.find((o) => !o.near) || null;
      if (q) { const home = q.district, c = this.make(world, q, world._cruiseRnd, true); if (c) { q.c = c; q.district = Career.open(save).includes(world.district) ? world.district : home; world._met = q; world._alone = 0; q.seek = true; this.join(world, q); } }
    }
    for (const q of L) if (q.seek && q.near) { if (Math.hypot(q.c.x - me.x, q.c.z - me.z) < M.met) q.seek = false; else this.seek(world, q.c); }
    for (const q of L) {
      if (q.near) continue; const c = q.c; this.roll(world, q, 0.5);
      const d = Math.hypot(c.x - me.x, c.z - me.z); if (d > R.far || d < R.near || (d < R.seen && Traffic.inView(world, c.x, c.z, d, R.turn))) continue;
      if (world.traffic.some((o) => Math.abs(o.x - c.x) < TRAFFIC.gap && Math.abs(o.z - c.z) < TRAFFIC.gap)) continue;
      this.join(world, q);
    }
  },
  // he takes the turnings that bring him to where the player will be in some seconds
  seek(world, c) {
    if (c.plan || c.turn || c.state !== 'drive') return; const T = world.streets, city = world.city, me = world.player.car, x = me.x + me.vx * CRUISE.meet.lead, z = me.z + me.vz * CRUISE.meet.lead; let best = null, d = 1e9;
    for (let k = 0; k < 5; k++) { Traffic.decide(T, world, c); const p = c.plan; if (p.none) { best = null; break; } const r = city.roads[p.road], n = city.nodes[p.dir > 0 ? r.bi : r.ai], e = Math.hypot(n.x - x, n.z - z); if (e < d) { d = e; best = p; } }
    c.plan = best;
  },
  // a place on a road becomes a car of the traffic
  join(world, q) { const c = q.c; q.near = true; c.state = 'drive'; c.goal = undefined; c.plan = null; c.turn = null; c.held = -1; c.px = c.x; c.py = c.y; c.pz = c.z; c.pa = c.a; c.speed = Traffic.limit(world.city, c) * 0.9; Traffic.velocity(c); world.traffic.push(c); },
  // far away: along the lane, and at its end into another street of its district
  roll(world, q, dt) {
    const T = world.streets, city = world.city, c = q.c; T.city = city; c.u += Traffic.limit(city, c) * dt;
    if (c.u >= Traffic.to(city.roads[c.road], c.dir)) {
      for (let k = 0; k < 5; k++) { Traffic.decide(T, world, c); if (!c.plan.none && city.roads[c.plan.road].district === q.district) break; }
      if (c.plan.none) { const r = city.roads[c.road]; c.plan = null; if (!r.oneway) c.dir = -c.dir; c.u = Traffic.from(r, c.dir); } else Traffic.enter(T, c, 0);
    }
    const p = Traffic.spot(city, c.road, c.dir, c.u, Traffic.laneSide(city, c.road, c.dir, c.k)); c.x = p.x; c.y = p.y; c.z = p.z; c.a = p.a;
  },
  // Traffic takes one out of the streets: it lives on far away
  left(world, c) { const q = world.cruisers.find((o) => o.id === c.rival); if (!q) return; q.near = false; q.c = c; if (c.state !== 'drive') { c.state = 'drive'; c.hazard = false; } c.turn = null; c.plan = null; c.skew = 0; c.held = -1; const r = world.city.roads[c.road]; c.u = Utils.clamp(c.u, 0, r.length); },
  away(world) { const T = world.streets; for (let i = T.cars.length - 1; i >= 0; i--) if (T.cars[i].rival) Traffic.remove(T, i, world); },
  // after a rewind the streets hold new objects
  relink(world) { for (const q of world.cruisers) { const c = world.traffic.find((o) => o.rival === q.id); q.near = !!c; if (c) q.c = c; } },

  // ---------- the call ----------
  beside(world) {
    const me = world.player.car; let best = null, d = CRUISE.call;
    for (const q of world.cruisers) if (q.near) { const e = Math.hypot(q.c.x - me.x, q.c.z - me.z); if (e < d && Math.abs(q.c.y - me.y) < 4) { d = e; best = q; } } return best;
  },
  hail(world) {
    if (world.race) return { ok: false, why: 'race' }; if (world.hail) return { ok: false, why: 'wait', id: world.hail.q.id, name: world.hail.q.name };
    const q = this.beside(world); if (!q) return { ok: false, why: 'none' }; if (q.raced) return { ok: false, why: 'raced', id: q.id, name: q.name };
    const say = Board.say(q.id, 'ask', world.clock.day), rival = Career.street(world.save, q.id), def = World.duelDef(world, rival);
    // the way is worked out in slices while the rival answers
    world.hail = { q, t: CRUISE.answer, rival, def, work: Race.prepare(world, def, [rival.skill, world.auto ? world.auto.skill : null]), ready: false }; q.c.hazard = true;
    Events.emit('hail', { id: q.id, name: q.name, say, seconds: CRUISE.answer }); return { ok: true, id: q.id, name: q.name, say };
  },
  answer(world, dt) {
    const H = world.hail, me = world.player.car, c = H.q.c; H.t -= dt;
    if (world.race || Math.hypot(c.x - me.x, c.z - me.z) > CRUISE.lost) { world.hail = null; c.hazard = false; Events.emit('hailOff', { id: H.q.id }); return; }
    if (!H.ready) { H.ready = !!H.work.next().done; return; }
    if (H.t > 0) return;
    world.hail = null; c.hazard = false; H.q.raced = true; 
    // the race begins where the player is by now on the line that was drawn for it
    const P = H.def.line.pts; let best = 1e9; for (const p of P) { if (p.s > 400) break; const e = Math.hypot(p.x - me.x, p.z - me.z); if (e < best) { best = e; H.def.start = p.s; } }
    const race = World.startRace(world, H.def, { rivals: [H.rival] }); Events.emit('duel', { id: H.q.id, rival: H.rival, def: H.def, race });
  },
};
