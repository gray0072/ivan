'use strict';

// Vesper Drive — a bot proves that every dare of the city (data/dares.js) can be done. Used by tools/races-check.js (part "dares"), and by hand:
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/dares.js            what the bot reaches at each dare, and marks that would fit
//   … --search           places for new ones: long straights and bends of the city by district
// The bot drives a fitting car, one as good as the district's leader asks for: over the line, over the ramp, sideways through the bend.
const L = require('./lib.js');

function tools(G) {
  const { City, Build, World, Driver, PHYS, LEADERS, DISTRICTS, Utils } = G, city = G.city || (G.city = City.compile(G.CITY));
  // the road before and after a point, always straight on: legs for City.follow
  function way(road, s, dir, before, after) {
    const walk = (road, s, dir, left) => { const legs = []; let k = road, at = s, d = dir; while (left > 0) {
      const r = city.roads[k], end = d > 0 ? r.length : 0, len = Math.abs(end - at); if (len >= left) { legs.push([k, at, at + d * left]); break; } legs.push([k, at, end]); left -= len;
      const node = d > 0 ? r.bi : r.ai, h = Utils.angle(G.Traffic.leaving(city, k, node) + Math.PI); let best = null, b = -0.2;
      for (const q of city.nodes[node].roads) { const o = city.roads[q]; if (q === k || o.steps || o.closed) continue; for (const e of [1, -1]) if ((e > 0 ? o.ai : o.bi) === node && !(o.oneway && e < 0)) { const c = Math.cos(G.Traffic.leaving(city, q, node) - h); if (c > b) { b = c; best = [q, e]; } } }
      if (!best) break; k = best[0]; d = best[1]; at = d > 0 ? 0 : city.roads[k].length; } return legs; };
    const back = walk(road, s, -dir, before).reverse().map(([k, a, b]) => [k, b, a]), on = walk(road, s, dir, after);
    return City.follow(city, back.concat(on)).pts;
  }
  // a car as good as a district asks for (more: points of build rating on top)
  const cars = {}; function fit(district, more = 40, only) {
    const want = LEADERS[DISTRICTS[district].leader].build + more, key = want + (only || ''); if (cars[key]) return cars[key]; let best = null, d = 1e9;
    for (const id of only ? [only] : ['civet', 'regent', 'zest', 'ox', 'k2', 'gt']) for (let l = 0; l < 4; l++) { const b = Build.level(id, l), r = Math.abs(Build.stats(b).rating - want); if (r < d) { d = r; best = b; } } return (cars[key] = best);
  }
  // drives along the points; each(world) every second step; returns the world
  function drive(pts, build, { skill = 0.9, style, seed = 1, speed = 12, until = 60, own } = {}) {
    const a = pts[0], b = pts[1], w = World.create({ city, seed, save: { cars: [build], hour: 12, pos: { x: a.x, y: a.y, z: a.z, a: Math.atan2(b.x - a.x, b.z - a.z) }, day: 1 } }); w._plan = [{ from: 0, kind: 'clear' }]; w._planDay = 1; w.weather.kind = 'clear'; w.weather.wet = w.env.wet = 0; w.streets.limit = 0;
    G.Car.place(w.player.car, { x: a.x, y: a.y, z: a.z, a: Math.atan2(b.x - a.x, b.z - a.z), speed }); const d = Driver.create({ path: pts, loop: false, skill, style, seed }); d.dt = PHYS.dtSimple;
    w.auto = { input: (car, env) => { const o = Driver.input(d, car, env); return own ? own(o, car, w, d) : o; } };
    for (let i = 0; i < 120 * until && !d.done; i++) World.step(w, null, PHYS.dt); w.auto = null; return w;
  }
  // the best the bot makes of a dare
  function prove(d, tries = 3) {
    let best = 0, car = ''; const q = G.Dares.ready(city).find((o) => o.id === d.id) || d;
    for (let k = 0; k < tries; k++) {
      if (d.kind === 'jump') {
        const sin = Math.sin(q.a), cos = Math.cos(q.a), R = city.ramps[d.ramp], up = d.up || 110, pts = []; for (let s = -up; s <= 70; s += 6) pts.push({ x: q.x + sin * s, z: q.z + cos * s, y: City.ground(city, q.x + sin * s, q.z + cos * s, null).y, w: Math.min(R.w, 6), surface: 'concrete' });
        const b = fit(d.district, 40 + k * 30), w = drive(pts, b, { seed: k + 1, speed: d.run || 12, until: 14, own: (o) => { o.gas = 1; o.brake = 0; o.nitro = k !== 1; return o; } }); if (w.save.flair && (w.save.flair.best[d.id] || 0) > best) { best = w.save.flair.best[d.id]; car = b.car; }
      } else if (d.kind === 'speed') {
        const b = fit(d.district, 20 + k * 25), w = drive(way(q.road, City.nearestRoad(city, q.x, q.z, q.y).s, d.dir || 1, d.up || 650, 60), b, { seed: k + 1, skill: 0.95, speed: 20, own: (o, c, w, bot) => { if (o.gas > 0.8 && Math.abs(o.steer) < 0.3) o.nitro = bot.length - bot.s < 330; return o; } }); if (w.save.flair && (w.save.flair.best[d.id] || 0) > best) { best = w.save.flair.best[d.id]; car = b.car; }
      } else {
        const b = fit(d.district, 40, ['zest', 'ox', 'regent'][k % 3]), c = d.way, pts = c ? City.route(city, { x: c[0][0], z: c[0][1] }, { x: c[1][0], z: c[1][1] }).pts : way(q.road, City.nearestRoad(city, q.x, q.z, q.y).s, d.dir || 1, 230, 130);
        const w = drive(pts, b, { seed: k + 1, skill: 0.85, style: { drift: true, brave: 0.7 }, speed: 18, own: (o, me) => { if (Math.hypot(me.x - q.x, me.z - q.z) < q.r && me.drift.on) o.gas = 1; return o; } }); if (w.save.flair && (w.save.flair.best[d.id] || 0) > best) { best = w.save.flair.best[d.id]; car = b.car; }
      }
    }
    return { id: d.id, best, mark: G.Dares.mark(d, best), car };
  }
  return { city, way, fit, drive, prove };
}
module.exports = { tools };

if (require.main === module) {
  const G = L.load(), T = tools(G), { city } = T, { City, Utils } = G;
  if (process.argv.includes('--search')) {
    const out = [];
    for (const r of city.roads) {
      if (r.closed || r.steps || ['ramp', 'dirt'].includes(r.kind) || r.level === 'tunnel') continue; const mid = (s) => City.at(city, r.i, s);
      // bends: how much the road turns within 70 m
      if (r.kind !== 'motorway' && r.length > 70) for (let s = 35; s < r.length - 35; s += 10) { const a = mid(s - 34), b = mid(s + 34), t = Math.abs(Utils.angle(b.a - a.a)), p = mid(s); if (t > 0.75) out.push({ kind: 'drift', v: t, x: p.x, z: p.z, r, s }); }
    }
    const list = []; for (const c of out.sort((a, b) => b.v - a.v)) if (!list.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 260)) list.push(c);
    for (const c of list) console.log(c.kind, City.districtAt(city, c.x, c.z).padEnd(8), c.v.toFixed(2), `[${c.x.toFixed(0)}, ${c.z.toFixed(0)}]`.padEnd(15), c.r.kind, 'w' + c.r.width, c.r.name || c.r.id, c.r.surface);
    // straights: the longest way that turns little
    const st = []; for (const r of city.roads) { if (r.closed || r.steps || !['avenue', 'street', 'motorway'].includes(r.kind) || r.level === 'tunnel' || r.length < 40) continue; for (const dir of r.oneway ? [1] : [1, -1]) { const s = r.length / 2, p = City.at(city, r.i, s), w = T.way(r.i, s, dir, 700, 60); let turn = 0, len = 0; for (let i = w.length - 2; i > 0; i--) { const a = w[i - 1], b = w[i], c = w[i + 1]; turn += Math.abs(Utils.angle(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z))); if (turn > 0.7) break; len = w[w.length - 1].s - a.s; } st.push({ x: p.x, z: p.z, len, r, dir }); } }
    const sl = []; for (const c of st.sort((a, b) => b.len - a.len)) if (!sl.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 420)) sl.push(c);
    for (const c of sl) if (c.len > 180) console.log('speed', City.districtAt(city, c.x, c.z).padEnd(8), c.len.toFixed(0).padStart(4), `[${c.x.toFixed(0)}, ${c.z.toFixed(0)}]`.padEnd(15), 'dir ' + c.dir, c.r.kind, c.r.name || c.r.id);
  } else for (const d of G.DARES) { const p = T.prove(d); const g = d.kind === 'speed' ? [0.75, 0.86, 0.95].map((k) => Math.round(p.best * k / 5) * 5) : d.kind === 'jump' ? [0.55, 0.75, 0.93].map((k) => Math.round(p.best * k)) : [0.45, 0.7, 0.93].map((k) => Math.round(p.best * k / 10) * 10); console.log(`${p.id.padEnd(22)} ${d.kind.padEnd(6)} best ${p.best} with ${p.car}  marks ${JSON.stringify(d.marks)} → ${p.mark}   fits ${JSON.stringify(g)}`); }
}
