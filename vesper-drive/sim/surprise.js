'use strict';

// Vesper Drive — small things that happen by themselves while the player drives about, one every few minutes; no menu, no button, nothing to lose.
//   light: somebody at a red light revs and races him to the next crossing · music: a street musician; who stops hears the tune to its end
//   convoy: five old cars drive home together at dawn; who keeps them company gets their thanks · bus: the last bus of the night rings its bell, the same way
//   photo: a photographer at a corner wants one good slide
// Used by sim/world.js (Surprise.step 60 times a second in free driving, Surprise.off when a race begins). ui/flair.js tells them, render/people.js draws who stands there.
//   world.wonder = { wait: s of driving until the next, now: null | { kind, t, x, y, z, a, id: car, ids, done: s of company, left }, last }
// Emits surprise {kind, state: 'on' | 'near' | 'won' | 'lost' | 'off', credits, x, z, street, who}. Cars in it are cars of the traffic with `rival` = 'guest', so the streets do not count them.

const Surprise = {
  RARE: ['light', 'convoy', 'bus'], ALWAYS: ['music', 'photo'],

  step(world, dt) {
    const S = SURPRISE, me = world.player.car, W = world.wonder || (world.wonder = { wait: S.first, now: null, last: '', rnd: Utils.rng((world.seed ^ 0x3a7f) >>> 0), n: 0 });
    if (W.now) { this[W.now.kind].step(world, W.now, dt); if (W.now && (W.now.t += dt) > S.give && !W.now.busy) this.end(world, 'off'); return; }
    if (world.tick % 30 || !world.flair.open || world.hail || Math.abs(me.speed) < 3) return;
    if ((W.wait -= 0.25) > 0) { return; }
    // the rare ones first: a car that waits at a red light, the convoy of the dawn, the last bus; after some seconds without a chance for them one who only stands there. Never the same twice running
    const list = W.wait > -SURPRISE.rare ? this.RARE : this.ALWAYS, k0 = Math.floor(W.rnd() * list.length);
    for (let i = 0; i < list.length; i++) { const kind = list[(k0 + i) % list.length]; if (kind !== W.last && this.start(world, kind)) return; }
  },
  // also for the checks: begins one kind if it is possible here
  start(world, kind) {
    const W = world.wonder, now = this[kind].start(world, W.rnd); if (!now) return false;
    W.now = Object.assign({ kind, t: 0, done: 0, busy: false, near: false, street: '' }, now); W.last = kind; W.n++; this.tell(world, 'on', 0); return true;
  },
  tell(world, state, credits) { const n = world.wonder.now; Events.emit('surprise', { kind: n.kind, state, credits, x: n.x, z: n.z, street: n.street, who: n.who || 0 }); },
  end(world, state, prize = 0) {
    const W = world.wonder, n = W.now; if (!n) return; let credits = 0; const E = SURPRISE.every; W.wait = state === 'off' && !n.near ? E[2] : E[0] + W.rnd() * (E[1] - E[0]);
    if (state === 'won') { const f = Flair.ready(world.save); if (f) { f.got[n.kind] = (f.got[n.kind] || 0) + 1; if (world.save.career) credits = Flair.pay(world, prize); } world.player.car.nitro = Math.min(1, world.player.car.nitro + 0.3); }
    for (const c of world.traffic) if (c.guest) { c.rival = c.guest = undefined; c.pace = 1; }      // they go on as cars like others
    this.tell(world, state, credits); W.now = null;
  },
  off(world) { if (world.wonder && world.wonder.now) this.end(world, 'off'); },

  // a car by its number; the traffic takes one away when the player turns his back, a guest comes back as long as it is near
  car(world, id) {
    const n = world.wonder.now, me = world.player.car; for (const c of world.traffic) if (c.id === id) { if (n) (n.keep || (n.keep = {}))[id] = c; return c; }
    const c = n && n.keep && n.keep[id]; if (!c || !c.guest || c.state !== 'drive' || Math.hypot(c.x - me.x, c.z - me.z) > TRAFFIC.ring.lost - 20) return null; c.held = -1; world.traffic.push(c); return c;
  },
  // a road ahead of the player, out of his sight, with a pavement or an edge to stand on
  ahead(world, rnd, from, to, ok) {
    const city = world.city, me = world.player.car, sin = Math.sin(me.a), cos = Math.cos(me.a); let best = null, top = -1; if (me.road >= 0 && city.roads[me.road].kind === 'motorway') return null;
    for (const r of city.roads) {
      if (!city.busy[r.i] || r.kind === 'motorway' || r.level !== 'ground' || r.length < 40) continue; const m = r.pts[r.pts.length >> 1], dx = m.x - me.x, dz = m.z - me.z, d = Math.hypot(dx, dz); if (d < from || d > to) continue;
      const f = (dx * sin + dz * cos) / d; if (f < 0.35) continue; const v = f + rnd() * 0.8 + (ok ? ok(r) : 0); if (v > top) { top = v; best = r; }
    }
    return best;
  },
  // somebody beside a road, looking at it: { x, y, z, a } or null
  beside(world, r, s, e) {
    const city = world.city, c = City.at(city, r.i, s), q = City.at(city, r.i, s, e * (r.width / 2 + 1.7)), g = City.ground(city, q.x, q.z, c.y + 1); if (Math.abs(g.y - c.y) > 1.2 || g.water > 0.05 || g.road >= 0 || City.hits(city, q.x, q.z, g.y + 0.5, 0.45, this._h)) return null;
    return { x: q.x, y: g.y, z: q.z, a: Math.atan2(c.x - q.x, c.z - q.z), street: r.name || '', road: r.i };
  },
  _h: [],
  stander(world, rnd, from, to, ok) {
    for (let k = 0; k < 6; k++) { const r = this.ahead(world, rnd, from, to, ok); if (!r) return null; for (const e of rnd() < 0.5 ? [1, -1] : [-1, 1]) for (const u of [0.5, 0.35, 0.65]) { const p = this.beside(world, r, r.length * u, e); if (p) { p.who = 1 + Math.floor(rnd() * 5); return p; } } } return null;
  },
  // a guest of the streets: like a car of the traffic, on the lane of a road
  guest(world, road, dir, u, more) {
    const T = world.streets, city = world.city, K = TRAFFIC.kinds[more.kind], side = Traffic.laneSide(city, road, dir, 0), p = Traffic.spot(city, road, dir, u, side);
    const c = Object.assign(Traffic.blank(), { id: T.next++, kind: 'town', colour: 0, x: p.x, y: p.y, z: p.z, a: p.a, px: p.x, py: p.y, pz: p.z, pa: p.a, pitch: 0, roll: 0, vx: 0, vz: 0, vy: 0, w: 0, speed: 0, mass: K.mass, hl: K.l / 2, hw: K.w / 2, h: K.h,
      pace: 1, brake: false, blink: 0, hazard: false, state: 'drive', road, dir, k: 0, u, side, turn: null, p: 0, plan: null, held: -1, way: null, stand: 0, hornT: 1, hitT: 0, rest: 0, skew: 0, simple: true, traffic: true, rival: 'guest', guest: true }, more);
    c.speed = Traffic.limit(city, c) * 0.8; Traffic.velocity(c); T.cars.push(c); return c;
  },
  // straight on where the road goes on, if it does
  plan(world, c, want) {
    if (c.plan || c.turn || c.state !== 'drive') return; let best = null; for (let k = 0; k < 8; k++) { Traffic.decide(world.streets, world, c); const p = c.plan; if (p.none) { best = p; break; } if (want !== undefined ? p.road === want : p.way === 0) { best = p; break; } best = best || p; } c.plan = best;
  },
  // company: seconds near something that moves; true when it was long enough
  company(world, n, c, S, dt) {
    const me = world.player.car, d = Math.hypot(c.x - me.x, c.z - me.z); n.x = c.x; n.z = c.z; n.y = c.y; if (d < S.near) { if (!n.near) { n.near = true; this.tell(world, 'near', 0); } n.done += dt; n.busy = true; } else if (d > 420) return -1; else if (d > 90) n.busy = false; return n.done >= S.time ? 1 : 0;
  },

  light: {
    // at the next signals on the player's road stands a car, before he can see it from near
    start(world) {
      const S = SURPRISE.light, me = world.player.car, city = world.city; let k = me.road; if (k < 0 || !city.busy[k] || city.roads[k].kind === 'motorway') return null; const q0 = City.nearestRoad(city, me.x, me.z, me.y); if (q0.road !== k) return null;
      let dir = Math.cos(me.a - City.at(city, k, q0.s).a) > 0 ? 1 : -1, way = dir > 0 ? city.roads[k].length - q0.s : q0.s;
      for (let i = 0; i < 6 && way < S.to; i++) {
        const r = city.roads[k], node = dir > 0 ? r.bi : r.ai, h = Utils.angle(Traffic.leaving(city, k, node) + Math.PI); let on = -1, od = 1, b = 0.86;
        for (const e of city.nodes[node].roads) { const o = city.roads[e]; if (e === k || !city.busy[e] || o.kind === 'motorway') continue; for (const g of [1, -1]) if ((g > 0 ? o.ai : o.bi) === node && !(o.oneway && g < 0)) { const c = Math.cos(Traffic.leaving(city, e, node) - h); if (c > b) { b = c; on = e; od = g; } } }
        if (on < 0) return null; const next = city.roads[on];
        if (city.nodes[node].signal && way > S.from && next.length > S.run && r.length > 40 && !(r.oneway && dir < 0)) {
          const u = Traffic.to(r, dir) - TRAFFIC.kinds.sedan.l / 2 - 1.3, lane = 0, p = Traffic.spot(city, k, dir, u, Traffic.laneSide(city, k, dir, lane)), d = Math.hypot(p.x - me.x, p.z - me.z);
          if ((d > S.from || !Traffic.inView(world, p.x, p.z, d, TRAFFIC.ring.turn)) && !world.traffic.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 14)) {
            const c = Surprise.guest(world, k, dir, u, { kind: 'sedan', colour: 6, pace: 0.001 }), end = city.nodes[od > 0 ? next.bi : next.ai]; c.speed = 0; Traffic.velocity(c); Surprise.plan(world, c, on); if (!c.plan || c.plan.road !== on) { c.rival = c.guest = undefined; c.pace = 1; return null; }
            return { id: c.id, x: c.x, y: c.y, z: c.z, street: next.name || '', to: on, gx: end.x, gz: end.z, ready: 0 };
          }
        }
        way += next.length; k = on; dir = od;
      }
      return null;
    },
    step(world, n, dt) {
      const S = SURPRISE.light, me = world.player.car, c = Surprise.car(world, n.id); if (!c || c.state !== 'drive') { Surprise.end(world, 'off'); return; } n.x = c.x; n.y = c.y; n.z = c.z;
      const goal = Math.hypot(n.gx - c.x, n.gz - c.z), mine = Math.hypot(n.gx - me.x, n.gz - me.z), d = Math.hypot(c.x - me.x, c.z - me.z);
      if (!n.busy) {      // at the light: he revs when the player comes, and goes when it is green, or when the player does
        n.ready += dt; if (d < S.near && !n.near) { n.near = true; Surprise.tell(world, 'near', 0); } if (d > S.to + 60 || n.ready > S.wait) { Surprise.end(world, 'off'); return; }
        const light = Traffic.signal(world.city, c.dir > 0 ? world.city.roads[c.road].bi : world.city.roads[c.road].ai, c.road, world.t), past = (me.x - c.x) * Math.sin(c.a) + (me.z - c.z) * Math.cos(c.a) > c.hl;
        if (n.near && ((light === 2 && d < 16) || light === -1 || past)) { n.busy = true; n.run = 0; c.pace = S.pace; } return;
      }
      n.run += dt; if (c.goal > 0 && c.speed < 34) c.speed += 3.4 * dt; if (c.goal !== undefined && c.road === n.to && goal > 30 && c.goal > -2) c.speed = Math.min(34, c.speed + 0.6 * dt);
      if (goal < 18 || (c.road !== n.to && !c.turn && n.run > 4)) Surprise.end(world, mine < goal ? 'won' : 'lost', S.prize); else if (mine < 18) Surprise.end(world, 'won', S.prize); else if (d > 170 || n.run > 40) Surprise.end(world, mine < goal ? 'won' : 'off', S.prize);
    },
  },

  music: {
    start(world, rnd) { if (world.weather.kind === 'rain') return null; const S = SURPRISE.music; return Surprise.stander(world, rnd, S.from, S.to, (r) => (r.district === 'old' || r.district === 'coast' ? 0.4 : 0) + (r.kind === 'street' ? 0.2 : 0)); },
    step(world, n, dt) {
      const S = SURPRISE.music, me = world.player.car, d = Math.hypot(n.x - me.x, n.z - me.z);
      if (d < S.near && Math.abs(me.speed) < S.stop) { n.busy = true; if (!n.near) { n.near = true; Surprise.tell(world, 'near', 0); } n.done += dt; if (n.done >= S.listen) Surprise.end(world, 'won', S.prize); }
      else { if (d > S.near * 1.5) n.busy = false; if (d > S.lost) Surprise.end(world, 'off'); }
    },
  },

  photo: {
    start(world, rnd) {
      const S = SURPRISE.photo; for (let k = 0; k < 4; k++) { const r = Surprise.ahead(world, rnd, S.from, S.to, (q) => (q.kind === 'street' ? 0.3 : 0)); if (!r) return null; const end = r.length - Math.min(r.b0 + 9, r.length * 0.45); for (const e of [1, -1]) { const p = Surprise.beside(world, r, end, e); if (p) { p.who = 6; return p; } } } return null;
    },
    step(world, n, dt) {
      const S = SURPRISE.photo, me = world.player.car, d = Math.hypot(n.x - me.x, n.z - me.z), q = me.drift; void dt;
      if (d < S.near + 30 && !n.near) { n.near = true; Surprise.tell(world, 'near', 0); } if (d > S.lost) { Surprise.end(world, 'off'); return; }
      if (d < S.near && q.on) { if (!n.busy) { n.busy = true; n.from = q.score; } if ((q.score - n.from) * FLAIR.drift.point >= S.points * 0.5) Surprise.end(world, 'won', S.prize); } else n.busy = false;
    },
  },

  convoy: {
    start(world, rnd) {
      const S = SURPRISE.convoy, h = world.clock.hour; if (h < S.hours[0] || h > S.hours[1]) return null; const city = world.city, r = Surprise.ahead(world, rnd, 150, 330, (q) => q.length > 60 + S.cars * S.gap ? 1 : -1); if (!r || r.length < 34 + S.cars * S.gap) return null;
      const me = world.player.car, m = r.pts[r.pts.length >> 1], dir = r.oneway || (m.tx * Math.sin(me.a) + m.tz * Math.cos(me.a) > 0 ? 1 : -1), u0 = Traffic.from(r, dir) + 4;
      for (let i = 0; i < S.cars; i++) { const p = Traffic.spot(city, r.i, dir, u0 + i * S.gap, 0), d = Math.hypot(p.x - me.x, p.z - me.z); if (d < TRAFFIC.ring.near || (d < 200 && Traffic.inView(world, p.x, p.z, d, TRAFFIC.ring.turn)) || world.traffic.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 12)) return null; }
      const ids = []; for (let i = S.cars - 1; i >= 0; i--) { const c = Surprise.guest(world, r.i, dir, u0 + i * S.gap, { kind: i % 2 ? 'estate' : 'town', colour: [3, 7, 1, 9, 5][i % 5], pace: i === S.cars - 1 ? S.pace : S.pace * 1.12, k: 0 }); c.build = Surprise.old(i); ids.push(c.id); }
      const lead = Surprise.car(world, ids[0]); return { id: ids[0], ids, way: new Map(), x: lead.x, y: lead.y, z: lead.z, street: r.name || '' };
    },
    step(world, n, dt) {
      const S = SURPRISE.convoy, me = world.player.car; let lead = null, close = null, d = 1e9;
      for (const id of n.ids) {
        const c = Surprise.car(world, id); if (!c || c.state !== 'drive') continue; if (!lead) { lead = c; Surprise.plan(world, c); if (c.plan && !c.plan.none) n.way.set(c.plan.node, c.plan.road); }
        else if (!c.plan && !c.turn) { const r = world.city.roads[c.road]; Surprise.plan(world, c, n.way.get(c.dir > 0 ? r.bi : r.ai)); }
        const e = Math.hypot(c.x - me.x, c.z - me.z); if (e < d) { d = e; close = c; }
      }
      if (!close) { Surprise.end(world, 'off'); return; } const k = Surprise.company(world, n, close, S, dt); if (k) Surprise.end(world, k > 0 ? 'won' : 'off', S.prize);
    },
  },
  // the five old cars: small ones in soft colours
  old(i) { const list = this._old || (this._old = [['pip', '#d8c49a', '#7a3b2e'], ['regent', '#2f5d50', '#e8e0cc'], ['pip', '#9fc0c8', '#f4efe2'], ['civet', '#b5523b', null], ['regent', '#4a4f63', '#d9c08a']].map(([car, a, b]) => { const q = Build.default(car); q.look = JSON.parse(JSON.stringify(q.look || {})); q.look.paint = { kind: 'gloss', a, b }; q.look.lamp = '#ffd9a0'; return q; })); return list[i % list.length]; },

  bus: {
    start(world, rnd) {
      const S = SURPRISE.bus, h = world.clock.hour; if (h < S.hours[0] || h > S.hours[1]) return null; const r = Surprise.ahead(world, rnd, 150, 320, (q) => (q.kind === 'avenue' ? 1 : q.kind === 'lane' ? -2 : 0)); if (!r || r.kind === 'lane') return null;
      const me = world.player.car, m = r.pts[r.pts.length >> 1], dir = r.oneway || (m.tx * Math.sin(me.a) + m.tz * Math.cos(me.a) > 0 ? 1 : -1), d = Math.hypot(m.x - me.x, m.z - me.z); if ((d < 200 && Traffic.inView(world, m.x, m.z, d, TRAFFIC.ring.turn)) || world.traffic.some((o) => Math.hypot(o.x - m.x, o.z - m.z) < 22)) return null;
      const c = Surprise.guest(world, r.i, dir, r.length / 2, { kind: 'bus', colour: 4, pace: 0.85 }); return { id: c.id, x: c.x, y: c.y, z: c.z, street: r.name || '' };
    },
    step(world, n, dt) { const S = SURPRISE.bus, c = Surprise.car(world, n.id); if (!c || c.state !== 'drive') { Surprise.end(world, 'off'); return; } const k = Surprise.company(world, n, c, S, dt); if (k) Surprise.end(world, k > 0 ? 'won' : 'off', S.prize); },
  },
};
