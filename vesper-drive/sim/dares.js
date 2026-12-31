'use strict';

// Vesper Drive — the dares of the city (data/dares.js): somebody painted a number at the road, and the next one tries to beat it.
//   speed: how fast the car crosses the line · jump: metres from the lip to the landing · drift: points of one slide through the bend, as in a drift race
// Each has three marks and the player's own best (save.flair.best); on the map after it was seen (save.flair.seen). When every dare of a district
// has its first mark, its signs carry the colour of the player's car (render/signs.js): a thing to look at, never needed for anything.
// Used by sim/world.js (Dares.step 60 times a second in free driving), sim/flair.js (Dares.jumped), ui/map.js and ui/flair.js (Dares.state, Dares.set).
// Emits dare {id, kind, value, mark: 0…3, was: the mark before, best: true when it is the player's best, set: a district that is done now, or null}, dareSeen {id}.

const Dares = {
  KINDS: { speed: { name: 'Speed dare', unit: 'km/h' }, jump: { name: 'Jump dare', unit: 'm' }, drift: { name: 'Drift dare', unit: '' } },

  // places on their roads, worked out once for a city: { …the line of data, x, y, z, a, w: width of the road, r: reach }
  ready(city) {
    if (city.dares) return city.dares;
    return (city.dares = DARES.map((d) => {
      if (d.kind === 'jump') { const r = city.ramps[d.ramp], k = r.l / 2; return { ...d, x: r.x + Math.sin(r.a) * k, y: r.y + r.h, z: r.z + Math.cos(r.a) * k, a: r.a, w: r.w, r: DARE.jump }; }
      const n = City.nearestRoad(city, d.at[0], d.at[1], null), r = city.roads[n.road], p = City.at(city, n.road, n.s, 0);
      return { ...d, x: p.x, y: p.y, z: p.z, a: d.dir < 0 ? Utils.angle(p.a + Math.PI) : p.a, w: r.width, road: n.road, r: d.kind === 'drift' ? d.reach : r.width / 2 + 3 };
    }));
  },
  get(city, id) { return this.ready(city).find((d) => d.id === id) || null; },
  mark(d, value) { return value >= d.marks[2] ? 3 : value >= d.marks[1] ? 2 : value >= d.marks[0] ? 1 : 0; },
  // for the map and the signs
  state(save, d) { const f = Flair.ready(save), best = (f && f.best[d.id]) || 0; return { best, mark: this.mark(d, best), seen: !!(f && f.seen[d.id]) }; },
  // the dares of a district: how many, how many have a mark; done: all of them
  set(save, city, district) { let of = 0, n = 0, gold = 0; for (const d of this.ready(city)) if (d.district === district) { of++; const m = this.state(save, d).mark; if (m) n++; if (m > 2) gold++; } return { of, n, gold, done: of > 0 && n === of }; },

  result(world, d, value) {
    if (value <= 0) return; const f = Flair.ready(world.save), was = f ? f.best[d.id] || 0 : 0, before = this.mark(d, was), mark = this.mark(d, value), best = value > was;
    const done = f && best && mark && !before ? this.set(world.save, world.city, d.district).n + 1 === this.set(world.save, world.city, d.district).of : false;
    if (f) { f.seen[d.id] = 1; if (best) f.best[d.id] = value; }
    if (mark) Flair.trick(world, 'dare', DARE.pay[mark - 1] * (mark > before ? 2 : 1));
    if (mark || (best && value > d.marks[0] * 0.5)) Events.emit('dare', { id: d.id, kind: d.kind, value, mark, was: before, best, set: done ? d.district : null });
  },
  jumped(world, x, z, len) {
    if (world.race) return; for (const d of this.ready(world.city)) if (d.kind === 'jump' && Math.hypot(d.x - x, d.z - z) < d.r) { this.result(world, d, Math.round(len * 10) / 10); return; }
  },

  step(world, dt) {
    const me = world.player.car, S = world.dares || (world.dares = { near: [], d: null, from: 0, best: 0, side: new Map() });
    if (world.tick % 24 === 0) {
      S.near.length = 0; const f = Flair.ready(world.save);
      for (const d of this.ready(world.city)) { const e = Math.hypot(d.x - me.x, d.z - me.z); if (e < DARE.near) { S.near.push(d); if (f && e < DARE.seen && !f.seen[d.id] && Math.abs(me.y - d.y) < 8) { f.seen[d.id] = 1; Events.emit('dareSeen', { id: d.id }); } } else if (S.side.size) S.side.delete(d.id); }
    }
    let inside = null;
    for (const d of S.near) {
      const dx = me.x - d.x, dz = me.z - d.z, f = dx * Math.sin(d.a) + dz * Math.cos(d.a), s = dz * Math.sin(d.a) - dx * Math.cos(d.a);
      if (d.kind === 'speed') {      // over the line, either way
        const was = S.side.get(d.id); S.side.set(d.id, f); if (was !== undefined && (was < 0) !== (f < 0) && Math.abs(f - was) < 4 && Math.abs(s) < d.r && Math.abs(me.y - d.y) < 3) this.result(world, d, Math.round(Math.abs(me.speed) * 3.6));
      } else if (d.kind === 'drift' && dx * dx + dz * dz < d.r * d.r && Math.abs(me.y - d.y) < 5) inside = d;
    }
    // a slide counts from the edge of the bend, or from its beginning inside
    const q = me.drift; if (S.d && (S.d !== inside || !q.on || q.score < S.from)) { const d = S.d, value = Math.round(S.best * FLAIR.drift.point); S.d = null; this.result(world, d, value); }
    if (inside && q.on) { if (!S.d) { S.d = inside; S.from = q.score; S.best = 0; } S.best = q.score - S.from; }
    void dt;
  },
  // after a rewind the slide of before counts no more
  drop(world) { if (world.dares) { world.dares.d = null; world.dares.side.clear(); } },
};
