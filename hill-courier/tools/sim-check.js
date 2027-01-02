#!/usr/bin/env node
'use strict';

// Hill Courier — checks of the sim (sim/, constants.js, data/): the same run twice, a calm rest, nothing falls through the
// road, energy does not grow, every engine and gear drives, every surface, bridge, roof, gadget and part works in the right
// direction, legal builds, the brake, the return to a mailbox, a broken load, and the time of a frame.
// Usage: node hill-courier/tools/sim-check.js [part of a check's name | -part to leave out]     Exit code 1 when a check fails.
// "time of a frame" is a measurement: it is right only when no other check runs beside it (run-order.sh runs it last, alone).
// When only it fails, look at what else the computer does and repeat it three times before you search in the code.

const { load, drive, randomBuild, name, upgradesFull } = require('./lib.js');
const G = load(), arg = process.argv[2], skip = arg && arg[0] === '-' ? arg.slice(1) : null, only = skip ? null : arg;
let bad = 0, count = 0;
const ok = (cond, text) => { count++; if (!cond) { bad++; console.log('FAIL: ' + text); } else console.log('  ok  ' + text); };
const section = (title, fn) => { if ((only && !title.includes(only)) || (skip && title.includes(skip))) return; console.log('== ' + title); fn(); };
const B = (o) => Object.assign(G.Build.default(), o);
const road = (pieces, o) => G.Track.compile(Object.assign({ id: 'test', region: 'valley', pieces, par: 60 }, o), 1);
const make = (tr, build, cargo, o) => G.Sim.create(Object.assign({ track: tr, build: B(build), cargo: cargo || [], quiet: true }, o));
const go = (r, input, s, f) => { for (let i = Math.round(s / G.Sim.DT); i > 0; i--) { G.Sim.step(r, typeof input === 'function' ? input(r) : input); if (f && f(r) === false) break; } return r; };
const GAS = { gas: 1, brake: 0 }, NONE = { gas: 0, brake: 0 }, n2 = (v) => v.toFixed(2);
// how far a machine gets on a surface with full gas (after 6 m of dirt), in s seconds
const reach = (mat, build, o = {}) => { const r = make(road([['on', 'dirt'], ['flat', o.run || 6], ['on', mat], ...(o.pieces || [['flat', 80]])]), build, o.cargo); go(r, GAS, o.s || 12, (q) => !q.over); return { x: r.car.body.x - (o.run || 6), r }; };

section('the same run twice', () => {
  const sum = (r) => { let h = 0; for (const b of r.world.bodies) h = (h * 31 + b.x * 1e6 + b.y * 1e5 + b.a * 1e4) % 1e12; return h + ' ' + r.t + ' ' + r.over + ' ' + r.energy; };
  for (const id of ['valley-2', 'valley-5', 'forest-10', 'canyon-15']) { const a = sum(drive(G, { id })), b = sum(drive(load(), { id })); ok(a === b, `${id}: equal to the last digit`); }
});

section('a calm rest', () => {
  for (const cargo of [['crate', 'crate', 'crate', 'crate', 'crate', 'crate'], ['melon', 'melon', 'melon', 'melon', 'melon'], ['anvil', 'crate', 'cake'], ['pipes'], ['aquarium', 'eggs'], ['bear'], ['balloons', 'lamp', 'fireworks']]) {
    for (const build of [{}, { length: 0, clearance: 4 }, { length: 4, clearance: 0, bed: 0 }]) {
      const r = make(road([['flat', 40]]), build, cargo); go(r, NONE, 3); const x = r.car.body.x; let v = 0, w = 0;
      go(r, NONE, 4, (q) => { for (const b of [q.car.body, ...q.cargo]) if (!b.lost && b.kind !== 'sheep') { v = Math.max(v, Math.hypot(b.vx, b.vy)); if (b.shape && b.shape[0] !== 'ball') w = Math.max(w, Math.abs(b.w)); } });
      if (v > 0.06 || w > 0.1 || Math.abs(r.car.body.x - x) > 0.05) ok(false, `${cargo.join('+')} on ${name(B(build))}: still moves (${n2(v)} m/s, ${n2(w)} rad/s)`);
    }
  }
  ok(true, 'stacks stand still (each line above is one that does not)');
});

section('nothing falls through', () => {
  const rnd = G.Utils.rng(5), all = Object.values(G.PARTS).flatMap((t) => Object.keys(t)); let deep = 0, runs = 0;
  const look = (r) => { for (const b of r.world.bodies) if (!b.frozen && b.kind !== 'plank' && b.kind !== 'cow' && !b.lost) { const d = G.Track.heightAt(r.track, b.x) - b.y; if (d > deep && r.track.things.every((t) => t.type !== 'parcel' || Math.abs(t.x - b.x) > 9) && !r.track.zones.some((z) => (z.type === 'pit' || z.type === 'lava') && b.x > z.x0 - 1 && b.x < z.x1 + 1)) deep = d; } };
  for (const d of G.Track.all()) for (let i = 0; i < 3; i++) { drive(G, { id: d.id, build: randomBuild(G, rnd, all), limit: 60, onStep: look }); runs++; }
  ok(deep < 0.12, `${runs} runs with random machines: the deepest centre is ${n2(deep)} m under the road`);
  for (const h of [10, 30]) {
    const r = make(road([['flat', 60]]), { wheelF: 0, wheelR: 0 }, ['anvil', 'melon']); for (const b of [r.car.body, ...r.car.wheels, ...r.cargo]) b.y += h;
    let low = 9; go(r, NONE, 5, (q) => { for (const b of [q.car.body, ...q.car.wheels, ...q.cargo]) low = Math.min(low, b.y); }); ok(low > -0.05, `dropped from ${h} m: lowest centre at ${n2(low)} m`);
  }
  { const r = make(road([['flat', 30], ['step', 3], ['flat', 30]]), { engine: 'turbo', gear: 'fast', wheelF: 4, wheelR: 4, length: 4 }); for (const b of [r.car.body, ...r.car.wheels]) b.vx = 35; go(r, GAS, 3); ok(r.car.body.x < 30, '35 m/s against a step of 3 m: stops in front of it'); }
});

section('energy does not grow', () => {
  const r = make(road([['dip', 60, 5], ['flat', 5]]), {}, ['crate', 'melon']); r.energy = 0;
  const E = () => r.world.bodies.reduce((s, b) => s + b.m * (9.81 * b.y + 0.5 * (b.vx * b.vx + b.vy * b.vy)) + 0.5 * b.I * b.w * b.w, 0);
  for (const b of [r.car.body, ...r.car.wheels, ...r.cargo]) b.vx = 4;
  const e0 = E(); let most = e0; go(r, NONE, 70, (q) => { most = Math.max(most, E()); q.over = null; q.empty = 0; });
  ok(most - e0 < r.geometry.mass * 9.81 * 0.05, `rolling through a dip: at most ${n2((most - e0) / (r.geometry.mass * 9.81))} m of height gained`);
  ok(Math.hypot(r.car.body.vx, r.car.body.vy) < 0.2, 'and it comes to rest');
  const s = make(road([['flat', 40]]), {}, ['melon', 'melon', 'melon', 'crate']); for (const b of s.cargo) b.y += 0.4; let v = 0; go(s, NONE, 6, (q) => { if (q.t > 4) for (const b of q.cargo) v = Math.max(v, Math.hypot(b.vx, b.vy)); }); ok(v < 0.12, `loose melons calm down (${n2(v)} m/s after 4 s)`);
});

section('every engine and gear drives', () => {
  for (const e in G.PARTS.engine) for (const g in G.PARTS.gear) {
    const r = make(road([['flat', 20], ['hill', 24, 2], ['on', 'dirt'], ['climb', 3, 14], ['flat', 10]]), { engine: e, energy: G.PARTS.engine[e].fuel ? 'tankS' : 'batLight', gear: g }, ['crate']); go(r, (q) => G.Bot.drive(q), 40, (q) => !q.over);
    if (r.over !== 'delivered') ok(false, `${e} + ${g}: ${r.cause} at ${n2(r.causeX)}`);
  }
  ok(true, `${Object.keys(G.PARTS.engine).length * Object.keys(G.PARTS.gear).length} pairs tried on two hills`);
  const hill = (b) => { const r = make(road([['flat', 6], ['climb', 40, 33], ['flat', 9]]), Object.assign({ length: 3 }, b), ['anvil']); go(r, GAS, 14, (q) => !q.over && q.car.body.y < 38); return r.car.body.y / r.t; };
  const p = hill({}), d = hill({ engine: 'diesel' }), t = hill({ engine: 'turbo' }); ok(d > p, `33 degrees with an anvil: diesel climbs ${n2(d)} m/s, petrol ${n2(p)}, turbo ${n2(t)}`);
  const flat = (b) => { const r = make(road([['flat', 400]]), b); go(r, GAS, 14); return r.car.speed; };
  const v = { plain: flat({}), fast: flat({ gear: 'fast' }), turbo: flat({ engine: 'turbo' }), diesel: flat({ engine: 'diesel' }), tracks: flat({ gear: 'tracks' }), big: flat({ wheelF: 4, wheelR: 4, length: 3 }), small: flat({ wheelF: 0, wheelR: 0 }) };
  ok(v.fast > v.plain && v.turbo > v.fast && v.diesel < v.plain && v.tracks < v.plain && v.big > v.plain && v.small < v.plain, 'top speeds: ' + Object.entries(v).map(([k, q]) => k + ' ' + n2(q)).join(', '));
});

section('soft ground', () => {
  for (const mat of ['mud', 'snow']) {
    const x = { tracks: reach(mat, { gear: 'tracks' }).x, plain: reach(mat, {}).x, fast: reach(mat, { gear: 'fast' }).x, big: reach(mat, { wheelF: 4, wheelR: 4, length: 3 }).x, small: reach(mat, { wheelF: 0, wheelR: 0 }).x, heavy: reach(mat, {}, { cargo: ['anvil', 'anvil'] }).x };
    ok(x.tracks > x.fast && x.big > x.plain && x.plain > x.small && x.plain > x.fast && x.heavy <= x.plain, `${mat}, metres in 12 s: ` + Object.entries(x).map(([k, q]) => k + ' ' + q.toFixed(0)).join(', '));
  }
  const slow = reach('sand', {}, { run: 0.5 }), fast = reach('sand', {}, { run: 40, s: 15 }), wide = reach('sand', { gear: 'tracks' }, { run: 0.5 });
  ok(fast.x / 9 > slow.x / 12 && wide.x > 15, `sand: from standing ${n2(slow.x)} m, with a run-up ${n2(fast.x)} m, tracks ${n2(wide.x)} m`);
  const deep = reach('mud', { wheelF: 0, wheelR: 0, gear: 'fast' }, { cargo: ['anvil'], s: 20 }); ok(deep.r.over === 'failed' && ['mud', 'belly'].includes(deep.r.cause), `small fast wheels with an anvil in the mud: ${deep.r.cause}`);
});

section('ice', () => {
  const up = [['flat', 10], ['climb', 5, 15], ['flat', 10]], a = reach('ice', {}, { pieces: up, run: 1 }), b = reach('ice', { gear: 'studs' }, { pieces: up, run: 1 });
  ok(a.r.over !== 'delivered' && b.r.over === 'delivered', `15 degrees of ice: plain ${a.r.cause || 'slides'}, studs ${b.r.over}`);
});

section('sticky wheels', () => {
  const wall = road([['flat', 8], ['wall', 6], ['flat', 12]]), S = { gear: 'sticky', length: 1 };
  const a = go(make(wall, S), GAS, 14, (q) => !q.over), b = go(make(wall, { length: 1 }), GAS, 14, (q) => !q.over);
  ok(a.over === 'delivered', `a wall of 6 m: sticky ${a.over || 'not up'} (${a.cause || n2(a.t) + ' s'})`); ok(b.over !== 'delivered', `the same with plain wheels: ${b.cause || 'not up'}`);
  // a room to drive round: floor, wall, ceiling, wall
  const room = () => { const t = road([['flat', 30]]); t.chains = [{ kind: 'ground', pts: [], mat: ['rock'] }]; const p = t.chains[0].pts, q = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i * Math.PI / 16; p.push([cx + 2.4 * Math.cos(a), cy + 2.4 * Math.sin(a)]); } }; q(16, 2.4, -Math.PI / 2); q(16, 9, 0); q(-4, 9, Math.PI / 2); q(-4, 2.4, Math.PI); p.push(p[0].slice()); t.finishX = 1e9; return t; };
  const ceiling = (b, cargo) => { const r = make(room(), b, cargo); let top = 0, dx = 0, lx = 0; go(r, GAS, 24, (q) => { q.stuck.t = 0; q.kinds = []; if (q.car.body.y > 9 && q.car.body.c < -0.7) { dx += Math.abs(q.car.body.x - lx) < 1 ? Math.abs(q.car.body.x - lx) : 0; top = q.t; } lx = q.car.body.x; return !q.over; }); return dx; };
  const light = ceiling({ gear: 'sticky', length: 1, wheelF: 2, wheelR: 2 }), heavy = ceiling({ gear: 'sticky', length: 1, engine: 'diesel', energy: 'tankL', bed: 2 });
  ok(light > 12, `along a ceiling: a light machine drives ${n2(light)} m`); ok(heavy > 12 && heavy < light + 1, `a heavy one ${n2(heavy)} m, both at the pace of the ceiling (STICKY.overheadV)`);
  const loop = go(make(road([['flat', 30], ['loop', 3.2], ['flat', 30]]), { gear: 'sticky' }), GAS, 14, (q) => !q.over); ok(loop.over === 'delivered' && loop.turns >= 0, `a loop: ${loop.over || 'not through'} ${loop.cause || ''}`);
  const dirty = reach('sand', { gear: 'sticky' }, { pieces: [['flat', 12], ['on', 'rock'], ['flat', 10], ['puddle', 6], ['flat', 14]], s: 14 }); let most = 0;
  { const r = make(dirty.r.track, { gear: 'sticky' }); go(r, GAS, 14, (q) => { most = Math.max(most, q.car.wheels[0].clog); return !q.over; }); ok(most > 0.6 && r.car.wheels[0].clog < 0.3, `sand clogs the tread (${n2(most)}), a puddle washes it (${n2(r.car.wheels[0].clog)})`); }
});

section('shape against the road', () => {
  const sharp = road([['flat', 12], ['on', 'dirt'], ['crest', 2.6, 1.0], ['flat', 14]]), slowly = (r) => ({ gas: r.car.speed < 2 ? 1 : 0, brake: 0 });
  const low = go(make(sharp, { length: 4, clearance: 0 }), slowly, 16, (q) => !q.over), tall = go(make(sharp, { length: 2, clearance: 3 }), slowly, 16, (q) => !q.over);
  ok(low.cause === 'belly', `a sharp top: long and low -> ${low.cause || low.over}`); ok(tall.over === 'delivered', `the usual length, higher -> ${tall.cause || tall.over}`);
  const tunnel = road([['flat', 12], ['tunnel', 10, 1.45], ['flat', 12]]), t1 = go(make(tunnel, { clearance: 3 }), GAS, 14, (q) => !q.over), t2 = go(make(tunnel, { clearance: 0 }), GAS, 14, (q) => !q.over);
  ok(t1.cause === 'roof', `a tunnel of 1.45 m: tall -> ${t1.cause || t1.over}`); ok(t2.over === 'delivered', `low -> ${t2.cause || t2.over}`);
  const steep = road([['flat', 3], ['climb', 30, 32], ['flat', 10]]), s1 = go(make(steep, { length: 0, clearance: 4, engine: 'diesel', engineAt: 'rear' }), GAS, 14, (q) => !q.over), s2 = go(make(steep, { length: 3, clearance: 1, engine: 'diesel' }), GAS, 14, (q) => !q.over);
  { const r = make(road([['fall', 6, 22], ['flat', 40]]), { length: 0, clearance: 4, engineAt: 'rear' }, ['anvil', 'crate']); const b = r.car.body; b.w = 4; for (const q of [b, ...r.car.wheels]) q.y += 0.6; go(r, GAS, 9, (q) => !q.over); ok(r.cause === 'tipBack' && r.t < 5, `standing on its tail -> ${r.cause} after ${n2(r.t)} s`); }
  ok(s1.cause === 'tipBack', `32 degrees: short, tall, engine behind -> ${s1.cause || s1.over || 'on the way'}`); ok(s2.over !== 'failed', `long, low, engine in front -> ${s2.cause || s2.over || 'on the way'}`);
});

section('on its back', () => {
  const r = make(road([['flat', 200]]), {}); go(r, GAS, 4); const b = r.car.body, cx = b.x, cy = b.y + 0.6; for (const q of [b, ...r.car.wheels]) { q.x = 2 * cx - q.x; q.y = 2 * cy - q.y; q.a += Math.PI; q.vx = 9; q.vy = 0; q.w = 0; } r.car.turned = 0; const t = r.t; let at = 0; go(r, NONE, 8, (q) => { if (!at && q.car.touching) at = q.t; return !q.over; });
  ok(r.over === 'failed' && /tip/.test(r.cause) && r.t - at < 1.6, `sliding on its roof at 9 m/s it is over after ${n2(r.t - at)} s (${r.cause})`);
});

section('bridges', () => {
  const t = road([['flat', 12], ['bridge', 12, 'weak', { limit: 640, sag: 0.3 }], ['flat', 12]]), easy = (r) => ({ gas: r.car.speed < 5 ? 1 : 0, brake: 0 });
  const a = go(make(t, { length: 0, wheelF: 1, wheelR: 1, bed: 0 }), easy, 14, (q) => !q.over), b = go(make(t, { length: 4, engine: 'diesel', energy: 'tankL' }, ['anvil']), easy, 14, (q) => !q.over);
  ok(a.over === 'delivered', `weak bridge (640 kg): light -> ${a.cause || a.over}`); ok(b.cause === 'bridge', `heavy -> ${b.cause || b.over}`);
  const rope = go(make(road([['flat', 12], ['bridge', 16, 'rope', { sag: 0.6 }], ['flat', 12]]), { engine: 'diesel', energy: 'tankL' }, ['anvil']), easy, 16, (q) => !q.over); ok(rope.over === 'delivered', `a rope bridge carries the heavy one -> ${rope.cause || rope.over}`);
  const f = road([['flat', 12], ['bridge', 40, 'falling', { speed: 6 }], ['flat', 12]]), quick = go(make(f, {}), GAS, 16, (q) => !q.over), slow = go(make(f, {}), (r) => ({ gas: r.car.speed < 3 ? 1 : 0, brake: 0 }), 20, (q) => !q.over);
  ok(quick.over === 'delivered' && slow.cause === 'bridge', `the falling bridge: fast -> ${quick.cause || quick.over}, slow -> ${slow.cause || slow.over}`);
});

section('energy, heat, water', () => {
  const down = road([['flat', 5], ['fall', 20, 14], ['flat', 30]]), coast = (b) => { const r = make(down, b); r.energy = 0.5; go(r, NONE, 1); for (const q of [r.car.body, ...r.car.wheels]) q.vx = 6; go(r, NONE, 12, (q) => !q.over); return r.energy; };
  const q = coast({ engine: 'electric', energy: 'batQuick' }), h = coast({ engine: 'electric', energy: 'batHeavy' }), p = coast({}); ok(q > 0.52 && q > h && h >= 0.5 && p < 0.5, `rolling downhill from 0.50: quick battery ${n2(q)}, heavy ${n2(h)}, petrol ${n2(p)}`);
  const use = (b, o, z) => { const r = make(road([...(z ? [['zone', z, 400, 1]] : []), ['flat', 300]]), b, [], o); go(r, GAS, 15); return 1 - r.energy; };
  const el = { engine: 'electric', energy: 'batSolar' }; ok(use(el, {}, 'cold') > use(el, {}) * 1.2, 'cold weakens a battery'); ok(use(el, {}, 'dark') > use(el, {}), 'a solar battery gives less in the dark');
  ok(use({ energy: 'tankL' }) < use({}) * 0.6, 'the large tank goes farther'); ok(use({}, { difficulty: 'easy' }) < use({}), 'Easy has more energy');
  const t = make(road([['climb', 110, 24], ['flat', 5]]), { engine: 'turbo', energy: 'tankL', length: 3 }); let hot = false; go(t, GAS, 20, (r) => { hot = hot || r.overheated; return !r.over; }); ok(hot, 'a turbo overheats on a long climb'); const c = make(road([['flat', 300]]), {}); go(c, GAS, 15); ok(c.heat < 0.05, 'a petrol engine does not');
  const e = make(road([['flat', 300]]), {}); e.energy = 0.01; go(e, GAS, 30, (r) => !r.over); ok(e.cause === 'energy', `an empty tank -> ${e.cause}`);
  const pool = road([['flat', 8], ['pool', 24, 2.6, 0.3], ['flat', 12]]), w1 = go(make(pool, {}), GAS, 20, (r) => !r.over), w2 = go(make(pool, { gadget: 'floats', gear: 'plain' }), GAS, 30, (r) => !r.over);
  ok(w1.cause === 'drown', `deep water: petrol -> ${w1.cause || w1.over}`); ok(w2.over === 'delivered', `with floats -> ${w2.cause || w2.over || 'n2'}`);
});

section('gadgets and cargo', () => {
  const steep = road([['flat', 6], ['climb', 14, 42], ['flat', 14]]), w = (g) => { let k = 0; const r = go(make(steep, { gadget: g, wheelF: 3, wheelR: 3, length: 3 }), (q) => ({ gas: 1, brake: 0, gadget: k++ % 240 === 200 && !q.gadget.rope }), 45, (q) => !q.over); return r; };
  const a = w(null), b = w('winch'); ok(a.over !== 'delivered' && b.over === 'delivered', `44 degrees, big wheels: alone -> ${a.cause || 'not up'}, with the winch -> ${b.cause || b.over}`);
  const hop = make(road([['flat', 40]]), { gadget: 'spring' }, ['crate']); let top = 0; const y0 = hop.car.body.y; go(hop, { gas: 0, brake: 0, gadget: true }, 1.5, (q) => { top = Math.max(top, q.car.body.y - y0); }); ok(top > 0.8 && !hop.cargo[0].lost, `the jump spring lifts it by ${n2(top)} m, the crate stays in`);
  const far = (g) => { const r = make(road([['flat', 40], ['ramp', 8, 1.6, 1.6], ['flat', 60]]), { gadget: g }); let x0 = 0, x1 = 0; go(r, { gas: 1, brake: 0, gadget: true }, 9, (q) => { if (!q.car.grounded) { x0 = x0 || q.car.body.x; x1 = q.car.body.x; } return q.car.grounded ? x1 - x0 < 1 : true; }); return x1 - x0; }; const f0 = far(null), f1 = far('wing'); ok(f1 > f0 * 1.15, `the wing: a jump of ${n2(f1)} m instead of ${n2(f0)}, with the gas held`);
  const boost = (g) => { const r = make(road([['flat', 200]]), { gadget: g }); go(r, { gas: 1, brake: 0, gadget: true }, 2); return r.car.speed; }; ok(boost('booster') > boost(null) + 3, 'the booster pushes');
  const bump = (g, bed) => { const r = make(road([['flat', 20], ['on', 'dirt'], ['waves', 4, 8, 0.8], ['flat', 10]]), { gadget: g, bed }, ['crate', 'melon', 'crate']); go(r, GAS, 14, (q) => { q.kinds = []; return !q.over; }); return r.cargo.filter((c) => !c.lost).length + G.Cargo.state(r).hp; };
  const m0 = bump(null, 0), m1 = bump('magnet', 0), m2 = bump(null, 2); ok(m1 > m0 && m2 >= m0, `over bumps, pieces kept + condition: shallow bed ${n2(m0)}, with the magnet ${n2(m1)}, deep bed ${n2(m2)}`);
  const cow = go(make(road([['flat', 25], ['cow'], ['flat', 20]]), {}), (r) => ({ gas: 1, brake: 0, horn: r.car.body.x > 14 }), 12, (q) => !q.over); ok(cow.over === 'delivered', 'the horn sends the cow away'); const mute = go(make(road([['flat', 25], ['cow'], ['flat', 20]]), {}), GAS, 14, (q) => !q.over); ok(mute.over === 'delivered', 'without it the cow leaves after a push');
  const bear = make(road([['flat', 40]]), { bed: 0 }, ['bear']); go(bear, { gas: 0, brake: 0, horn: true }, 1); ok(bear.cargo[0].data.awake > 0, 'the horn wakes the bear');
  const loft = make(road([['flat', 40]]), {}, ['balloons']); go(loft, NONE, 3); ok(!loft.cargo[0].lost, 'balloons stay in the bed at rest');
});

section('things for later regions', () => {
  const slowly = (v) => (r) => ({ gas: r.car.speed < v ? 1 : 0, brake: 0 }), rocks = [['flat', 20], ['boulder', 0.5], ['flat', 5], ['boulder', 0.45], ['flat', 16]];
  const big = go(make(road(rocks), { wheelF: 4, wheelR: 4, length: 3, clearance: 3, engine: 'diesel' }), slowly(5), 25, (q) => !q.over), small = go(make(road(rocks), { wheelF: 0, wheelR: 0, clearance: 0 }), slowly(5), 25, (q) => !q.over);
  ok(big.over === 'delivered' && small.over !== 'delivered', `boulders: big wheels ${big.cause || big.over} in ${n2(big.t)} s, small ones ${small.cause || small.over || 'still there'} after ${n2(small.t)} s`);
  const log = go(make(road([['flat', 20], ['log', 0.2], ['flat', 16]]), {}), slowly(6), 20, (q) => !q.over); ok(log.over === 'delivered', `a log on the road: ${log.cause || log.over}`);
  const wind = (z, b) => { const r = make(road([...(z ? [['zone', 'wind', 300, z]] : []), ['flat', 300]]), b); go(r, GAS, 10); return r.car.speed; }, w0 = wind(0, {}), w1 = wind(-1300, {}), hi = wind(-1300, { clearance: 4 }), lo = wind(-1300, { clearance: 0 });
  ok(w1 < w0 - 0.4 && hi < lo, `head wind: ${n2(w0)} -> ${n2(w1)} m/s, tall ${n2(hi)}, low ${n2(lo)}`);
  const chase = (o, input) => go(make(road([['flat', 200]], { event: Object.assign({ type: 'rockfall', from: 20, gap: 20, speed: 8 }, o) }), {}), input, 60, (q) => !q.over);
  const f = chase({}, GAS), s = chase({}, slowly(4)); ok(f.over === 'delivered' && f.event.state === 'won' && s.cause === 'event', `an event that chases at 8 m/s: fast -> ${f.over}, ${f.event.state}, slow -> ${s.cause}`);
  const race = chase({ type: 'race', speed: 14, gap: 0 }, GAS); ok(race.over === 'delivered' && race.event.state === 'lost', 'a race can be lost and the delivery still made');
  const gap = go(make(road([['flat', 20], ['gap', 14], ['flat', 10]]), {}), GAS, 20, (q) => !q.over), lava = go(make(road([['flat', 12], ['zone', 'lava', 20], ['flat', 30]]), {}), slowly(3), 20, (q) => !q.over);
  ok(gap.cause === 'fell' && lava.cause === 'burn', `a gap -> ${gap.cause}, lava -> ${lava.cause}`);
});

// two ways on one road: which one a machine takes is decided by its height, speed, weight and wheels, not by a switch
section('forks', () => {
  const G2 = G.Track, mid = (r) => { const w = r.track.ways[0]; let way = '-'; go(r, G.Bot.drive, 60, (q) => { if (Math.abs(q.car.body.x - (w.from + 6)) < 1) way = G2.wayAt(q.track, q.car.body.x, q.car.body.y) ? 'over' : 'under'; return !q.over; }); return way + ' ' + (r.cause || r.over); };
  const jump = road([['flat', 40], ['ramp', 7, 1, 0], ['fork', { clear: 1.42 }, [['flat', 16]], [['air', 6.4, -0.5], ['flat', 18]]], ['flat', 16]]);
  const a = mid(make(jump, { clearance: 0 })), b = mid(make(jump, {})), c = make(jump, { clearance: 4, gear: 'tracks' }), d = make(jump, { clearance: 4 });
  ok(a === 'under delivered' && b === 'over delivered', `low tunnel with an opening: a low machine ${a}, the usual one ${b}`);
  go(c, (r) => ({ gas: 1, brake: 0 }), 20, (q) => !q.over); ok(['jump', 'roof'].includes(c.cause), `too tall and too slow -> ${c.cause}`);
  go(d, (r) => ({ gas: r.car.speed < 4 ? 1 : 0, brake: 0 }), 25, (q) => !q.over); ok(d.cause === 'roof', `too tall and careful -> ${d.cause}`);
  const boards = road([['flat', 30], ['fork', { depth: 1.5, in: 18, out: 17 }, [['on', 'mud'], ['flat', 8], ['on', 'grass']], [['planks', 18, { limit: 560 }]]], ['flat', 16]]);
  const l = make(boards, { bed: 0 }), h = make(boards, { engine: 'diesel', energy: 'tankL', wheelF: 3, wheelR: 3 }), lw = mid(l), hw = mid(h);
  ok(lw === 'over delivered' && !l.bridges[0].broken && h.over === 'delivered' && h.bridges[0].broken, `boards for 560 kg: light ${lw}; under a heavy one they break and let it down, the way goes on: ${h.cause || h.over}`);
  const wall = road([['flat', 30], ['cow'], ['flat', 3], ['fork', { clear: 2.1, out: 30 }, [['flat', 16]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 6], ['flat', 16]]], ['flat', 16]]);
  const s = make(wall, { gear: 'sticky' }), p = make(wall, {}, [], { quiet: false }); let told = 0; const off = G.Events.on('wall', () => { told++; }); go(s, G.Bot.drive, 60, (q) => !q.over); const n0 = told; go(p, G.Bot.drive, 60, (q) => !q.over); off();
  ok(s.over === 'delivered' && !s.bridges[0].broken && !n0, `a wall of 6 m: sticky wheels climb it (${s.cause || s.over}, ${n2(s.t)} s)`);
  ok(p.over === 'delivered' && p.bridges[0].broken, `plain wheels go back, the old boards break, the mine leads on (${p.cause || p.over}, ${n2(p.t)} s)`);
  // two walls, each with an old mine as the long way round (No. 13 was built like this until round 5)
  const c13 = { id: 'mine', region: 'canyon', mat: 'dirt', cargo: ['crate', 'crate'], pieces: [['flat', 16], ['hill', 24, 2], ['flat', 9], ['on', 'rock'], ['flat', 15], ['cow'], ['flat', 3],
    ['fork', { clear: 1.88, out: 28 }, [['flat', 16]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 6], ['flat', 16]]], ['flat', 9], ['on', 'dirt'], ['flat', 5], ['can'], ['flat', 3], ['fall', 4, 20], ['flat', 9], ['on', 'sand'], ['flat', 7], ['on', 'rock'], ['flat', 5], ['puddle', 5], ['flat', 13], ['cow'], ['flat', 3],
    ['fork', { clear: 1.76, out: 33 }, [['flat', 8], ['on', 'sand'], ['flat', 9], ['on', 'rock'], ['flat', 5], ['crests', 3, 4, 0.95, 0], ['flat', 7], ['boulder', 0.32], ['flat', 10]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 7.5], ['flat', 24]]], ['flat', 9], ['on', 'dirt'], ['down', 26, 4], ['flat', 14]] }, off2 = G.Events.on('wall', () => { told++; }), only = [{}, { length: 4 }, { length: 3, clearance: 0 }, { gear: 'tracks' }].map((q) => { told = 0; const r = G.Sim.create({ track: G.Track.compile(c13, 1), build: Object.assign(G.Build.default(), q), cargo: c13.cargo, seed: 1, quiet: false }); go(r, (r) => ({ gas: 1, brake: 0, horn: r.t % 5 < 0.2 }), 90, (q) => !q.over); return [r.over === 'delivered' && r.bridges[0].broken && told === 2, r.cause || r.over, told]; }); off2();
  ok(only.every((q) => q[0]), `two walls with a mine, plain wheels and only the gas: at each wall it slips, rolls back into the mine and hears about it once (${only.map((q) => q[1] + ' ' + q[2]).join(', ')})`);
  // who has learned "off the gas in the air, the brake drops the nose" rolls back from the wall as well (before session 4d the brake turned the machine over its nose there)
  const back = [{}, { length: 0 }, { wheelF: 4, wheelR: 4 }, { clearance: 4, length: 3 }, { gear: 'tracks' }].map((q) => { let hit = false; const r = G.Sim.create({ track: G.Track.compile(c13, 1), build: Object.assign(G.Build.default(), q), cargo: c13.cargo, seed: 1, quiet: true }); go(r, (r) => { hit = hit || r.car.rolls > 0; const up = hit && r.car.air > 0.1; return { gas: up ? 0 : 1, brake: up && r.car.body.a > -0.35 ? 1 : 0, horn: r.t % 5 < 0.2 }; }, 60, (r) => !r.over && r.car.body.x < 110); return r; });
  ok(back.every((r) => !/^tip/.test(r.cause || '')), `the same with the brake while it falls off the wall: ${back.map((r) => r.cause || 'on its wheels').join(', ')}`);
  // the deck over the way out carries from above and lets through from below
  const w = jump.ways[0], up = make(jump, { clearance: 1 }); let low = 9; go(up, G.Bot.drive, 60, (q) => { if (q.car.body.x > w.x1 + 1) low = Math.min(low, q.car.body.y); return !q.over; }); ok(low > -0.4 && low < 9, 'out of the tunnel through the deck and on the road again');
  const deck = make(jump, {}); go(deck, G.Bot.drive, 60, (q) => q.car.body.x < w.end - 6); go(deck, (r) => ({ gas: 0, brake: r.car.speed > 0.7 ? 1 : 0 }), 2); ok(G2.wayAt(jump, deck.car.body.x, deck.car.body.y), 'who stops on the deck stays on it');
});

section('a wall without another way, a river that comes over the bed, a hook on ice', () => {
  const wall = road([['flat', 24], ['wall', 6], ['flat', 14]]); let only = 0; const off = G.Events.on('wall', (e) => { if (e.only) only++; });
  const s = make(wall, { gear: 'sticky' }, [], { quiet: false }), p = make(wall, {}, [], { quiet: false }); go(s, G.Bot.drive, 60, (q) => !q.over); go(p, GAS, 60, (q) => !q.over); off();
  ok(s.over === 'delivered' && p.over === 'failed' && p.cause === 'wall' && p.t < 20 && only === 1, `on the main road: sticky wheels climb 6 m (${s.cause || s.over}), plain ones do not (${p.cause} after ${n2(p.t)} s) and hear about it once`);
  const ford = road([['flat', 30], ['fall', 1.1, 20], ['pool', 18, 0.05, -0.78], ['climb', 1.1, 20], ['flat', 14]]), res = [0, 1, 2, 3, 4].map((clearance) => { const r = make(ford, { clearance, engine: 'electric', energy: 'batLight' }, ['aquarium']); go(r, G.Bot.drive, 40, (q) => !q.over); return r.cause || r.over; });
  ok(res.join() === 'soaked,soaked,soaked,delivered,delivered', `water 78 cm deep with a fish tank, from low to high: ${res.join(', ')}`);
  const ok2 = make(ford, {}, ['crate']); go(ok2, G.Bot.drive, 40, (q) => !q.over); ok(ok2.cause !== 'soaked', 'other loads may get wet');
  const hill = road([['flat', 9], ['gate', {}], ['on', 'ice'], ['flat', 1.5], ['climb', 12, 30], ['on', 'dirt'], ['flat', 14]]), w = make(hill, { gadget: 'winch' }); go(w, (q) => ({ gas: 1, brake: 0, gadget: q.t % 1 < 0.1 }), 30, (q) => !q.over); ok(w.over !== 'delivered', `the winch finds no hold on ice: ${w.cause || w.over}`);
});

section('trenches and loose rocks', () => {
  const t = road([['flat', 20], ['ditch', 2.4, 0.9], ['flat', 14]]), slow = (r) => ({ gas: r.car.speed < 1.5 ? 1 : 0, brake: 0 }), a = go(make(t, { length: 0, wheelF: 0, wheelR: 0, clearance: 1 }), slow, 25, (q) => !q.over), b = go(make(t, { length: 4, wheelF: 4, wheelR: 4 }), GAS, 25, (q) => !q.over);
  ok(a.over === 'failed' && ['trench', 'tipFront', 'belly'].includes(a.cause) && b.over === 'delivered', `a trench of 2.4 m: small and slow -> ${a.cause || a.over}, long with big wheels -> ${b.cause || b.over}`);
  const rock = road([['flat', 50], ['thing', 'rockdrop', 0, 0, { r: 0.36, lead: 28, high: 8 }], ['flat', 80]]), r = make(rock, {}, [], { quiet: false }); let fell = null, at = 0, crumbled = 0;
  const o1 = G.Events.on('rock', () => { fell = r.car.body.x; }), o2 = G.Events.on('crumble', () => { crumbled++; }); go(r, GAS, 25, (q) => { const s = q.things.find((z) => z.type === 'boulder'); if (s && !at && s.y < 0.6) at = q.car.body.x; return !q.over; }); o1(); o2();
  ok(fell && at && at < 45, `a rock falls ${n2(50 - fell)} m ahead and lies ${n2(50 - at)} m before the machine comes`); ok(crumbled === 1 && r.over === 'delivered', 'pushed along, it falls to pieces');
});

section('the race and the rockfall', () => {
  const hop = { gadget: 'spring' }, race = make(G.Track.compile(G.Track.find('forest-10'), 1), hop, ['crate', 'crate']); let picks = 0, was = '', high = 0; const e = race.event; go(race, G.Bot.drive, 90, (q) => { if (e.doing !== was) { if (e.doing === 'pick') picks++; was = e.doing; } high = Math.max(high, e.y - G.Track.heightAt(q.track, e.x)); return !q.over; });
  ok(race.over === 'delivered' && e.state === 'won' && picks >= 2 && high > 2, `SkyDrop flies ${n2(high)} m over the road, stops ${picks} times, the usual machine with the spring wins by ${n2(race.car.body.x - e.x)} m`);
  const lazy = make(race.track, hop, ['crate', 'crate']); go(lazy, (r) => { const i = G.Bot.drive(r); return r.car.speed > 5 ? Object.assign({}, i, { gas: 0 }) : i; }, 120, (q) => !q.over); ok(lazy.cause === 'event', `at 5 m/s he wins -> ${lazy.cause}`);
  const tr = G.Track.compile(G.Track.find('canyon-15'), 1), good = { energy: 'tankL' }, r = make(tr, good, ['anvil', 'crate', 'crate']), f = r.event; let live = 0, near = 99, warned = 0, hits = 0; go(r, G.Bot.drive, 90, (q) => { if (f.state === 'on') { if (f.warn > 0) warned += G.Sim.DT; else near = Math.min(near, q.car.body.x - f.x); } live = Math.max(live, q.rocks.filter((b) => b.live).length); return !q.over; });
  ok(r.over === 'delivered' && warned > 1 && live >= 5 && near > 5 && near < 30, `the rockfall: ${n2(warned)} s of warning, ${live} rocks at once, ${n2(near)} m behind at the closest`);
  const s = make(tr, good, ['anvil']); go(s, (q) => q.event.state === 'on' ? NONE : G.Bot.drive(q), 60, (q) => { for (const b of q.rocks) if (b.live && b.y < G.Track.heightAt(q.track, b.x) - 0.6) hits++; return !q.over; }); ok(s.cause === 'event' && s.event.t > 3 && !hits, `who stops has ${n2(s.event.t)} s, then -> ${s.cause}; no rock falls through the road`);
});

section('the snow pass', () => {
  const hill = road([['flat', 6], ['on', 'ice'], ['climb', 7, 18], ['flat', 6], ['on', 'dirt'], ['flat', 14]]), up = (gear) => go(make(hill, { gear }), G.Bot.drive, 60, (q) => !q.over), s = up('studs'), p = up('plain');
  ok(s.over === 'delivered' && p.cause === 'grip' && p.t < 45, `an icy hill without a run-up: studs ${s.cause || s.over}, plain wheels -> ${p.cause} after ${n2(p.t)} s`);
  const rush = go(make(road([['flat', 60], ['on', 'ice'], ['climb', 3, 14], ['flat', 6], ['on', 'dirt'], ['flat', 14]]), {}), GAS, 30, (q) => !q.over); ok(rush.over === 'delivered', 'with a run-up plain wheels get up too');
  const lake = road([['flat', 30], ['fork', { depth: 1.6, in: 20, out: 20 }, [['pool', 20, 0.3, -0.72]], [['planks', 32, { limit: 550, ice: true }]]], ['flat', 14]]), l = go(make(lake, { bed: 0, wheelF: 1, wheelR: 1 }), G.Bot.drive, 60, (q) => !q.over), h = go(make(lake, { engine: 'diesel', energy: 'tankL', wheelF: 3, wheelR: 3 }), G.Bot.drive, 60, (q) => !q.over);
  ok(l.over === 'delivered' && !l.bridges[0].broken && h.bridges[0].broken, `thin ice carries 550 kg: a light machine ${l.over}, a heavy one breaks in (${h.cause || h.over})`);
  const river = G.Track.compile(G.Track.find('snow-19'), 1), f = go(make(river, { gadget: 'floats' }, ['bear']), G.Bot.drive, 120, (q) => !q.over), n = go(make(river, {}, ['bear']), G.Bot.drive, 120, (q) => !q.over); ok(f.over === 'delivered' && n.cause === 'drown', `the cold river: with floats ${f.cause || f.over}, the usual machine without -> ${n.cause}`);
  const bear = make(road([['flat', 60]]), {}, ['bear'], { quiet: false }); let woke = 0; const off = G.Events.on('bearWakes', () => { woke++; }); go(bear, GAS, 3); go(bear, Object.assign({}, GAS, { horn: true }), 0.5); off(); ok(woke > 0, 'the horn wakes the bear');
  const tr = G.Track.compile(G.Track.find('snow-20'), 1), a = make(tr, { engine: 'turbo', gear: 'fast', gadget: 'booster' }, ['crate', 'crate']), e = a.event; let lumps = 0, near = 99; go(a, G.Bot.drive, 90, (q) => { lumps = Math.max(lumps, q.rocks.filter((b) => b.live).length); if (e.state === 'on' && !(e.warn > 0)) near = Math.min(near, q.car.body.x - e.x); return !q.over; });
  const w = go(make(tr, { gadget: 'booster' }, ['crate']), (q) => q.event.state === 'on' ? NONE : G.Bot.drive(q), 60, (q) => !q.over); ok(a.over === 'delivered' && lumps > 2 && w.cause === 'event', `the avalanche: fast ${a.over}, ${n2(near)} m before it at the closest, ${lumps} lumps of snow at once; who stops -> ${w.cause}`);
});

section('the volcano', () => {
  const T2 = (id) => G.Track.compile(G.Track.find(id), 1), way = (r, i) => { const w = r.track.ways[i]; let s = '-'; r.seen = r.seen || []; if (r.car.body.x > w.from + 8 && r.car.body.x < w.x1 - 6) s = G.Track.wayAt(r.track, r.car.body.x, r.car.body.y) ? 'over' : 'under'; if (s !== '-') r.seen[i] = s; };
  const run = (id, build, bot, s) => { const d = G.Track.find(id), r = make(T2(id), build, d.cargo); go(r, bot || G.Bot.drive, s || 150, (q) => { q.track.ways.forEach((w, i) => way(q, i)); return !q.over; }); return r; };
  const HUM = { engine: 'electric', energy: 'batQuick' }, cave = run('volcano-21', { ...HUM, clearance: 2, length: 1 }), tall = run('volcano-21', { ...HUM, clearance: 4, gear: 'tracks' }), cough = run('volcano-21', { clearance: 1, engine: 'turbo', energy: 'tankL' }); ok(cave.over === 'delivered' && tall.cause === 'tooTall' && cough.cause === 'noAir', `the cave with bad air: a short electric machine ${cave.cause || cave.over}, a tall one -> ${tall.cause}, a turbo -> ${cough.cause}`);
  const loop = G.Track.find('volcano-22').pieces.find((p) => p[0] === 'fork' && JSON.stringify(p).includes('"loop"')), at = (build) => { const r = make(road([['flat', 50], loop, ['flat', 20]], { region: 'volcano', mat: 'rock' }), build, ['sheep', 'sheep']); go(r, G.Bot.drive, 60, (q) => { way(q, 0); return !q.over; }); return r; };
  const fast = at({}), slow = at({ gear: 'sticky' }), both = run('volcano-22', { gear: 'sticky', gadget: 'magnet' }), wall = run('volcano-22', { gadget: 'magnet' });
  ok(wall.cause === 'burn', `the ceiling is the only way: plain wheels end in the lava of the old mine (${wall.cause})`);
  ok(fast.seen[0] === 'over' && slow.seen[0] === 'under', `a loop: with speed through it, sticky wheels without a magnet the way below (${fast.seen[0]}, ${slow.seen[0]})`);
  ok(both.over === 'delivered' && !both.cargo.some((c) => c.lost) && both.parcels[0] === 'volcano-22-ceiling', `along the ceiling: sticky wheels and a magnet keep the sheep (${both.cause || both.over}, ${n2(both.t)} s) and find the parcel on top`);
  const garden = (clearance, w) => { const r = make(T2('volcano-23'), { clearance, wheelF: w, wheelR: w, length: 3, energy: 'tankL' }, ['aquarium']); go(r, G.Bot.drive, 60, (q) => !q.over && q.mailbox < 1); return r.mailbox >= 1 ? 'the mailbox' : r.cause || 'time'; }, g1 = garden(1, 3), g2 = garden(3, 1), g3 = garden(3, 3); ok(g1 === 'tooLow' && g2 === 'smallWheels' && g3 === 'the mailbox', `the garden of the hotel: a low machine -> ${g1}, small wheels -> ${g2}, high on big wheels -> ${g3}`);
  const heat = (engine, energy) => { const r = make(road([['zone', 'hot', 300, 1], ['flat', 300]]), { engine, energy }, ['fireworks', 'fireworks']); go(r, G.Bot.drive, 14); return G.Cargo.state(r).hp; }, he = heat('electric', 'batQuick'), hp = heat('petrol', 'tankS'); ok(he > 0.85 && hp < 0.5, `14 s of heat: fireworks beside an electric engine ${n2(he)}, beside a petrol one ${n2(hp)}`);
  const oven = (b) => { const r = make(T2('volcano-23'), b, []); go(r, { gas: 0, brake: 1 }, 20, (q) => !q.parcels.length && !q.over); return r.parcels[0] || r.cause; }, o1 = oven({ engine: 'turbo' }), o2 = oven({}); ok(o1 === 'volcano-23-oven' && o2 === 'burn', `the hot slope behind the start: a turbo ${o1}, the usual one -> ${o2}`);
  const boil = run('volcano-25', { engine: 'turbo', length: 3 }), stop = make(T2('volcano-25'), {}, ['anvil', 'cake']); go(stop, (q) => q.event.state === 'on' ? NONE : G.Bot.drive(q), 60, (q) => !q.over); ok(boil.over === 'delivered' && stop.cause === 'event', `the lava rises: a turbo ${boil.cause || boil.over}, who stops -> ${stop.cause}`);
});

section('the summit', () => {
  const run = (id, build, s, on) => { const d = G.Track.find(id); return drive(G, { track: G.Track.compile(d, 1), build: B(build), cargo: d.cargo, limit: s || 200, onStep: on }); };
  const light = run('summit-26', { gear: 'fast', bed: 0 }, 40), heavy = run('summit-26', { engine: 'diesel', gear: 'tracks', energy: 'tankL', bed: 2 }); ok(heavy.over === 'delivered' && light.over !== 'delivered' && light.mailbox < 0, `the storm: heavy on tracks ${heavy.cause || heavy.over}, a light machine stays at the scale (${light.distance.toFixed(0)} m, ${light.cause})`);
  const m27 = { length: 3, engine: 'petrol', energy: 'tankL' }, two = run('summit-27', { ...m27, gear: 'studs', spare: 'tracks' }, 220), ice = run('summit-27', { ...m27, gear: 'studs' }, 220), mud = run('summit-27', { ...m27, gear: 'tracks' }, 220);
  ok(two.over === 'delivered' && two.swapped && ice.over !== 'delivered' && mud.over !== 'delivered', `the two-gear road: studs with tracks as the spare gear ${two.cause || two.over} (changed: ${!!two.swapped}); the same machine with studs alone -> ${ice.cause}, with tracks alone -> ${mud.cause}`);
  const level = (gadget, again) => { const r = make(road([['flat', 60], ['ramp', 8, 1.7, 0], ['gap', 12, 9], ['flat', 40]]), { gadget }); let up = -9; go(r, (q) => ({ gas: again && q.car.air > 0.2 && q.car.air < 0.25 ? 0 : 1, brake: 0 }), 12, (q) => { if (!q.car.grounded && q.car.body.x > 68) up = Math.max(up, q.car.body.a); return !q.over; }); return up; }, n0 = level(null), n1 = level('wing'), n2w = level('wing', true); ok(n1 < n0 - 0.1 && n2w > n1 + 0.1, `who holds the gas in a jump: the nose ${n2(n0)} rad up, with a wing ${n2(n1)}; the gas pressed again turns it all the same: ${n2(n2w)}`);
  const wing = (gadget, gap) => { const r = make(road([['flat', 60], ['ramp', 8, 1.7, 0], ['gap', gap, 9], ['flat', 40]]), { gadget }); go(r, G.Bot.drive, 30, (q) => !q.over); return r.over === 'delivered'; }, far = (gadget) => { let g = 4; while (g < 20 && wing(gadget, g)) g += 0.5; return g - 0.5; }, w0 = far(null), w1 = far('wing'); ok(w1 >= w0 + 1, `the widest gap: ${n2(w0)} m, with a wing ${n2(w1)} m`);
  const sky = run('summit-29', { engine: 'diesel', energy: 'tankL', length: 4, gadget: 'spring' }), lamp = run('summit-30', { energy: 'batSolar', engine: 'electric', gear: 'studs', spare: 'tracks' }, 300); ok(sky.over === 'delivered' && lamp.distance > 300, `SkyDrop comes home (${sky.cause || sky.over}); the last climb with the sun in the battery: ${lamp.distance.toFixed(0)} m, ${lamp.cause || lamp.over}`);
});

section('the Moon', () => {
  const moon = (pieces, o) => road(pieces, Object.assign({ gravity: 0.3, airless: true, weather: 'space' }, o)), JUMP = [['flat', 30], ['ramp', 8, 1.2, 0], ['fall', 1.2, 20], ['flat', 60]];
  const fly = (tr) => { let most = 0; const r = go(make(tr, {}), G.Bot.drive, 40, (q) => { most = Math.max(most, q.car.air); return !q.over; }); return [most, r.over]; }, a = fly(road(JUMP)), b = fly(moon(JUMP)); ok(b[0] > a[0] * 1.8 && b[1] === 'delivered', `the same jump: ${n2(a[0])} s here, ${n2(b[0])} s there`);
  const flat = [['flat', 120]], start = go(make(moon(flat), {}), GAS, 8); ok(!start.over && start.distance > 25, `full gas from a stand: the nose stays down, ${n2(start.distance)} m in 8 s`);
  const eat = (tr, b) => { const r = go(make(tr, b), GAS, 6); return 1 - r.energy; }, fuel = eat(moon(flat), {}) / eat(moon(flat, { airless: false }), {}), bat = eat(moon(flat), { engine: 'electric', energy: 'batLight' }) / eat(moon(flat, { airless: false }), { engine: 'electric', energy: 'batLight' }); ok(fuel > 1.35 && bat < 1.05, `without air an engine that burns takes x${n2(fuel)}, an electric one x${n2(bat)}`);
  const wing = (gadget) => fly2(make(moon([['flat', 60], ['ramp', 8, 1.7, 0], ['gap', 12, 9], ['flat', 40]]), { gadget })), fly2 = (r) => { go(r, G.Bot.drive, 6); return r.distance; }; ok(Math.abs(wing('wing') - wing(null)) < 1.5, 'no air: a wing changes nothing');
  const dust = (b) => go(make(moon([['flat', 12], ['on', 'dust'], ['flat', 90]]), b), GAS, 14, (q) => !q.over).distance, thin = dust({ wheelF: 1, wheelR: 1, gear: 'fast' }), fat = dust({ wheelF: 3, wheelR: 3, gear: 'tracks' }); ok(fat > thin * 1.5, `dust: thin wheels ${n2(thin)} m, tracks on big ones ${n2(fat)} m`);
  const tr = G.Track.compile(G.Track.find('moon-33'), 1), load = ['crate', 'crate', 'crate'], q = make(tr, { length: 4, clearance: 3, wheelF: 3, wheelR: 3, gear: 'fast', energy: 'tankL' }, load); let boxes = 0; go(q, G.Bot.drive, 90, (r) => { boxes = Math.max(boxes, r.rocks.filter((k) => k.live && k.kind === 'box').length); return !r.over; });
  const w = go(make(tr, { clearance: 3 }, load), (r) => r.event.state === 'on' ? { gas: 0, brake: r.car.speed > 0.4 ? 1 : 0 } : G.Bot.drive(r), 60, (r) => !r.over); ok(q.over === 'delivered' && boxes > 2 && w.cause === 'event', `1204 parcels: fast ${q.over}, ${boxes} of them on the road at once; who stops -> ${w.cause}`);
  const gate31 = (build) => { const r = make(G.Track.compile(G.Track.find('moon-31'), 1), build, ['crate', 'crate']); go(r, G.Bot.drive, 90, (k) => !k.over && !(k.mailbox >= 1)); return r.cause || (r.mailbox >= 1 ? 'the mailbox' : 'time'); }, k1 = gate31({ length: 1, clearance: 1 }), k2 = gate31({ length: 4, clearance: 3, energy: 'tankL' }), k3 = gate31({ length: 4, clearance: 1, wheelF: 2, wheelR: 2 }); ok(k1 === 'tooShort' && k2 === 'tooTall' && k3 === 'the mailbox', `three short, one long: a short machine -> ${k1}, a long high one -> ${k2}, long and low -> ${k3}`);
  const plants = (gadget) => { const r = make(G.Track.compile(G.Track.find('moon-33'), 1), { clearance: 1, gadget }, load); go(r, G.Bot.drive, 30, (k) => !k.over && k.car.body.x < 75); return r.cause || (r.car.body.x >= 75 ? 'over' : 'time'); }, p0 = plants(null), p1 = plants('spring'); ok(p0 === 'tooLow' && p1 === 'over', `seven metres of moon plants: a low machine -> ${p0}, with the spring -> ${p1}`);
  const leap = [['flat', 30], ['ramp', 10, 2, 0], ['fall', 2, 26], ['flat', 120]], turn = (again) => { let off = 0, most = 0; go(make(moon(leap), {}), (k) => { if (k.car.body.x > 41 && k.car.air > 0.1) off++; most = Math.max(most, Math.abs(k.car.body.a)); return again && off > 0 && off < 12 ? NONE : GAS; }, 12, (k) => !k.over && !(k.car.body.x > 50 && k.car.grounded)); return most; }, held = turn(false), fresh = turn(true); ok(held < 0.8 && fresh > 2, `a long jump: the gas held since the ground leans it ${n2(held)} rad, pressed again in the air it turns it ${n2(fresh)} rad`);
  let over = ''; for (const id of ['moon-31', 'moon-32']) for (const b of [{ gadget: 'booster' }, { length: 1, clearance: 3, gadget: 'booster' }]) { const t = G.Track.compile(G.Track.find(id), 1); for (let x = 20; x < t.length - 20; x += 40) { let on = false; const r = go(make(t, b, G.Track.find(id).cargo), (k) => { on = on || k.car.body.x > x; return on ? { gas: 0, brake: k.car.speed > 0.4 ? 1 : 0 } : G.Bot.drive(k); }, 70, (k) => !k.over && !(on && Math.abs(k.car.speed) < 0.3 && k.car.grounded)); if (on && r.cause === 'tipFront') over += ` ${id} at ${x}`; } } ok(!over, 'the brake, wherever it is pressed, never throws the machine over its nose' + over);
  const crater = (b, nose, tr) => { const r = make(tr || G.Track.compile(G.Track.find('moon-32'), 1), Object.assign({ length: 3, wheelF: 3, wheelR: 3, engine: 'turbo', energy: 'tankL', gear: 'fast' }, b), ['drone'], { upgrades: Object.fromEntries(Object.keys(G.UPGRADES).map((k) => [k, 5])) });
    go(r, (k) => { const q = k.car.body, e = q.a - nose + q.w * 0.4; return !nose || q.x < 2 ? G.Bot.drive(k) : k.car.grounded ? { gas: 1, brake: 0, gadget: true } : { gas: e < -0.05 ? 1 : 0, brake: e > 0.05 ? 1 : 0, gadget: true }; }, 30, (k) => !k.over && !(k.mailbox >= 0 && k.car.grounded)); return r; }, c0 = crater({}), c1 = crater({ gadget: 'booster' }), c2 = crater({ gadget: 'booster' }, 0.8);
  ok(c0.cause === 'fell' && crater({ gadget: 'wing' }).cause === 'fell' && crater({ gadget: 'spring' }).cause === 'fell' && !c1.over && c1.mailbox >= 0, `the crater of 74 m: without a booster -> ${c0.cause}, with it -> mailbox ${c1.mailbox}`); ok(!c1.parcels.length && c2.parcels[0] === 'moon-32-high', 'the parcel over it: who lifts the nose gets it, who only flies over does not');
});

section('endless roads', () => {
  for (const region of Object.keys(G.TRACKS)) {
    let far = 0, back = 0; for (let seed = 1; seed <= 6; seed++) { const t = G.Track.endless(region, seed); for (let x = 200; x <= 3200; x += 120) G.Track.extend(t, x); for (let i = 1; i < t.road.length; i++) if (t.road[i][0] < t.road[i - 1][0] - 1e-6) back++; far += t.ways.length; }
    const run = drive(G, { track: G.Track.endless(region, 3), build: B({ energy: 'tankL', length: 3 }), cargo: [], limit: 120 }); ok(!back && run.distance > 250, `${region}: 6 roads of 3 km with ${far} forks; one drive: ${run.distance.toFixed(0)} m, ${run.cause}`);
  }
});

section('hidden parcels', () => {
  const find = (id, build, input, s) => { const d = G.Track.find(id), r = make(G.Track.compile(d, 1), build, []); go(r, input, s, (q) => !q.parcels.length && !q.over); return r; };
  const cliff = { gear: 'sticky', length: 1, clearance: 1 }, a = find('valley-1', cliff, { gas: 0, brake: 1 }, 20), b = find('valley-1', { length: 1 }, { gas: 0, brake: 1 }, 20);
  ok(a.parcels[0] === 'valley-1-cliff', `the cliff behind the start: a short sticky machine ${a.parcels[0] ? 'gets it' : 'does not: ' + a.cause}`); ok(!b.parcels.length, 'plain wheels do not');
  // drive past the drop, stop, go back into the cave
  const cave = (r) => { const lip = 30 + r.track.things.find((t) => t.type === 'parcel').x - 25.3; r.back = r.back || (r.car.body.x > lip + 4.5); return r.back ? { gas: 0, brake: r.car.speed > 1 ? 0.5 : 1 } : G.Bot.drive(r); };
  const c = find('valley-3', { clearance: 0, length: 1, wheelF: 2, wheelR: 2 }, cave, 60), e = find('valley-3', {}, cave, 60);
  ok(c.parcels[0] === 'valley-3-cave', `the low cave: a low machine ${c.parcels[0] ? 'gets it' : 'does not: ' + c.cause + ' at ' + n2(c.car.body.x)}`); ok(!e.parcels.length, 'the usual one is too tall');
  const hat = (gadget) => { const at = G.Track.compile(G.Track.find('forest-6'), 1).things.find((t) => t.type === 'parcel').x; return find('forest-6', { gadget, gear: 'tracks' }, (r) => Object.assign({}, G.Bot.drive(r), { gadget: r.car.body.x > at - 5 && r.car.body.x < at }), 40).parcels[0]; };
  ok(hat('spring') === 'forest-6-hat' && !hat(null), 'the hat in the tree: only with the jump spring');
  const top4 = (gear) => find('snow-17', { gear }, { gas: 0, brake: 1 }, 20).parcels[0]; ok(top4('studs') === 'snow-17-glacier' && !top4('plain') && !top4('tracks') && !top4('sticky'), 'the glacier behind the start: only studs');
  const den = find('forest-9', { clearance: 0, length: 1, wheelF: 1, wheelR: 1 }, cave, 60), top = find('canyon-11', cliff, { gas: 0, brake: 1 }, 25), no = find('canyon-11', {}, { gas: 0, brake: 1 }, 15);
  ok(den.parcels[0] === 'forest-9-den', `the den under the roots: a low machine that fits into the lock ${den.parcels[0] ? 'gets it' : 'does not: ' + den.cause + ' at ' + n2(den.car.body.x)}`); ok(top.parcels[0] === 'canyon-11-cliff' && !no.parcels.length, `the cliff in the canyon: sticky wheels ${top.parcels[0] ? 'get it' : 'do not: ' + top.cause}, plain ones do not`);
});

section('the brake', () => {
  // a pedal is on or off: held down it stops the machine and never throws it over its nose, whatever its shape
  let bad = '', n = 0;
  for (const length of [0, 1, 2, 4]) for (const clearance of [0, 2, 4]) for (const engineAt of ['front', 'rear']) for (const v of [6, 10]) {
    const build = { length, clearance, engineAt, energyAt: engineAt === 'front' ? 'rear' : 'front' }; if (G.Build.check(B(build), Object.values(G.PARTS).flatMap((t) => Object.keys(t))).length) continue;
    const r = make(road([['flat', 200]]), build, ['crate']); go(r, GAS, 14, (q) => q.car.speed < v); if (r.over) continue; const x = r.car.body.x; let nose = 0; go(r, { gas: 0, brake: 1 }, 5, (q) => { nose = Math.min(nose, q.car.body.a); return q.car.speed > 0.3; }); n++;
    if (r.over || nose < -0.45 || r.car.body.x - x > 16) bad += ` ${name(B(build))} from ${v}: ${n2(nose)} rad, ${n2(r.car.body.x - x)} m;`;
  }
  ok(n > 20 && !bad, `${n} machines and speeds on a flat road: they stop within 16 m and stay on their wheels${bad}`);
});

section('a broken load', () => {
  const at = (hp) => { const s = make(road([['flat', 20], ['mailbox'], ['flat', 30]]), {}, ['eggs', 'crate']); go(s, GAS, 6, (z) => z.car.body.x < 19); s.cargo.forEach((c) => { c.hp = hp; }); go(s, GAS, 3, (z) => z.mailbox < 0); return s; };
  const s = at(0.1); G.Sim.fail(s, 'tipBack'); G.Sim.respawn(s); ok(s.cargo.every((c) => c.hp === G.RULES.mailboxCargo), 'after a return to the mailbox a piece has at least half of its condition');
  const w = at(0.9); G.Sim.fail(w, 'tipBack'); G.Sim.respawn(w); ok(w.cargo.every((c) => c.hp > 0.7 && c.hp <= 0.9), 'and one in a good condition keeps it');
  const b = at(1); for (const c of b.cargo) for (let i = 0; i < 9; i++) G.Cargo.harm(b, c, 1); go(b, NONE, 0.1); ok(b.cause === 'cargo' && G.Sim.result(b).broke, 'a load that broke in the bed is told apart');
  const l = at(1); for (const c of l.cargo) G.Cargo.lose(l, c); go(l, NONE, 0.1); ok(l.cause === 'cargo' && !G.Sim.result(l).broke, 'from one that fell out');
});

section('mailbox and result', () => {
  const v = make(road([['flat', 20], ['mailbox'], ['flat', 30]]), {}, ['crate']); go(v, GAS, 6, (z) => z.car.body.x < 18); v.cargo.forEach((c) => G.Cargo.lose(v, c)); G.Sim._judge = ((f) => (run, i) => { if (run !== v) f(run, i); })(G.Sim._judge); go(v, GAS, 4, (z) => z.car.body.x < 24);
  ok(v.mailbox < 0 && v.car.body.x > 20, 'a machine that tumbles past a mailbox with the load already lost does not get its return there');
  const r = drive(G, { id: 'valley-1', input: () => GAS }); ok(r.over === 'delivered' && r.mailbox === 0, 'delivery 1 is won by holding the gas'); const q = G.Sim.result(r); ok(q.delivered && q.stars[0] && q.coins > 0 && q.time > 10, `result: ${JSON.stringify(q)}`);
  for (let i = 0; i < 240; i++) G.Sim.step(r, { gas: 0, brake: 0 }); ok(G.Sim.result(r).time === q.time, 'the time of the result does not run on after the finish');
  const s = make(road([['flat', 20], ['mailbox'], ['flat', 30]]), {}, ['crate']); go(s, GAS, 5, (z) => z.car.body.x < 40); G.Sim.fail(s, 'tipBack'); const t = s.t; G.Sim.respawn(s); ok(!s.over && Math.abs(s.car.body.x - 20) < 1 && s.t === t && !s.cargo[0].lost, 'back at the mailbox, the clock goes on'); go(s, GAS, 12, (z) => !z.over); ok(s.over === 'delivered', 'and on to the end');
  const w = make(road([['flat', 20], ['mailbox'], ['flat', 30]]), { spare: 'studs' }, ['crate']); go(w, (z) => ({ gas: z.car.speed < 2 ? 1 : 0, brake: z.car.speed > Math.max(1, (21 - z.car.body.x) * 2) ? 1 : 0 }), 12, (z) => z.car.body.x < 20.2); go(w, (z) => ({ gas: 0, brake: z.car.speed > 0.6 ? 1 : 0 }), 2); ok(G.Sim.swapGear(w) && w.gear === 'studs' && w.build.spare === 'plain', `the spare gear is changed at the mailbox (x ${n2(w.car.body.x)})`);
});

// what bars the road: the same questions as in the tables of spec/sim.md. All upgrades on board: nothing here may be bought off
const ALL = { engine: 3.43, grip: 3, suspension: 3.75, energy: 3.17 };
const pass = (pieces, build, o = {}) => { const r = make(road(pieces), build, o.cargo || ['crate'], { upgrades: ALL }); go(r, o.input || ((q) => G.Bot.drive(q)), o.s || 60, (q) => !q.over); return r; };
const FAST = { length: 4, wheelF: 3, wheelR: 3, engine: 'turbo', energy: 'tankL', gear: 'fast' };

section('the post barrier', () => {
  for (const [what, b, run] of [['the usual machine', {}, 8], ['the usual machine', {}, 90], ['a fast one', FAST, 40], ['a small one', { length: 1, wheelF: 1, wheelR: 1 }, 30]]) {
    let deep = -9, vmax = 0; const r = pass([['flat', run], ['gate', {}], ['flat', 3], ['climb', 3, 20], ['flat', 12]], b, { input: GAS, s: 40 }), q = r.bars[0];
    const r2 = make(road([['flat', run], ['gate', {}], ['flat', 12]]), b, ['eggs'], { upgrades: ALL }); go(r2, GAS, 30, (k) => { const g = k.bars[0]; if (g.up < 0.3 && g.state !== 'past') deep = Math.max(deep, G.Barriers.front(k) - g.x); vmax = Math.max(vmax, k.car.speed); return !k.over; });
    ok(r.over === 'delivered' && q.state === 'past' && deep < 1.6, `${what} after ${run} m (${n2(vmax)} m/s) with full gas: it stops (${n2(deep)} m into the arm), the arm opens, it drives on`);
  }
  { const s = make(road([['flat', 12], ['gate', {}], ['flat', 30]]), {}), x0 = s.bars[0].x; go(s, GAS, 20, (q) => q.car.body.x < x0 + 9); go(s, { gas: 0, brake: 1 }, 8); ok(s.bars[0].state === 'past' && G.Barriers.tail(s) > x0 - 1.2, `no way back for a run-up: backwards it stops at the arm (tail at ${n2(G.Barriers.tail(s) - x0)} m)`); }
  // rolling back down an icy hill against the arm: it stays at the post, and the arm lies on the other side of it
  { const wrong = []; let deep = 0, n = 0; for (const b of [{}, { engine: 'turbo' }, { wheelF: 0, wheelR: 0 }, { length: 4, clearance: 4, wheelF: 4, wheelR: 4, engine: 'turbo' }]) for (const back of [NONE, { gas: 0, brake: 1 }]) for (const far of [12, 22]) {
    const s = make(road([['flat', 10], ['gate', {}], ['flat', 3], ['on', 'ice'], ['climb', 12, 24], ['flat', 20]]), b, ['eggs', 'crate']), g = s.bars[0]; for (const o of s.cargo) o.hp = 1; go(s, GAS, 12, (q) => g.state !== 'past'); const dv = Math.sqrt(far * 7); for (const o of [s.car.body, ...s.car.wheels, ...s.cargo]) o.vx = dv;
    let low = 9, out = false; go(s, back, 14, (q) => { const t = G.Barriers.tail(q) - g.x; if (t > 2) out = true; if (out && t < low) low = t; return !q.over; }); n++; const end = G.Barriers.tail(s) - g.x; deep = Math.min(deep, low); if (!out || low > 1 || low < -0.85 || end < -0.5 || g.side !== -1 || s.cargo.some((c) => c.lost)) wrong.push(`${name(B(b))} v ${n2(dv)}: ${n2(low)}, ${n2(end)}`); }
    ok(!wrong.length && n === 16, `who rolls back down the ice against a closed arm stops at its post (at most ${n2(-deep)} m into it), the arm behind him${wrong.length ? ': ' + wrong.slice(0, 4).join('; ') : ''}`); }
  { const s = make(road([['flat', 12], ['gate', {}], ['flat', 30]]), {}), q = s.bars[0]; go(s, GAS, 20, () => q.state !== 'open'); const was = q.state, at = G.Barriers.front(s); go(s, { gas: 0, brake: 1 }, 6, () => G.Barriers.front(s) > at - 1.5); const then = q.state; go(s, GAS, 2, () => q.x - G.Barriers.front(s) > 0.3); ok(was === 'open' && then === 'shut' && q.state === 'shut', `no run-up through the open arm: who goes back from it finds it ${then}`); }
  { const s = make(road([['flat', 20], ['gate', {}], ['flat', 60]], { region: 'canyon' }), FAST); s.heat = 0.7; go(s, GAS, 12, (q) => q.bars[0].state !== 'open' && !q.over); ok(!s.overheated && s.heat < 0.55, `a turbo with the gas pressed at the arm rests: its heat falls to ${n2(s.heat)}`); }
  const end = (o, b, cargo) => { const r = pass([['flat', 12], ['gate', o], ['flat', 12]], b, { cargo, s: 30 }); return r.cause || r.over; }, kg = (b, n) => Math.round(G.Build.geometry(B(b)).mass) + n * G.CARGO.crate.mass, size = (b) => G.Build.geometry(B(b)).size;
  ok(end({ max: kg({}, 2) }, {}, ['crate', 'crate']) === 'delivered' && end({ max: kg({}, 2) - 1 }, {}, ['crate', 'crate']) === 'tooHeavy', `a scale: ${kg({}, 2)} kg pass a limit of ${kg({}, 2)}, not one of ${kg({}, 2) - 1}`);
  ok(end({ min: kg({}, 2) }, {}, ['crate', 'crate']) === 'delivered' && end({ min: kg({}, 2) + 1 }, {}, ['crate', 'crate']) === 'tooLight', 'and the same the other way round');
  const shapes = [0, 1, 2, 3, 4].flatMap((length) => [0, 2, 4].map((w) => ({ length, wheelF: w, wheelR: w }))).filter((b) => !G.Build.check(B(b)).length), wrong = shapes.filter((b) => (end({ len: 3.2 }, b) === 'delivered') !== size(b) <= 3.2);
  ok(!wrong.length, `a lock of 3.2 m: ${shapes.filter((b) => size(b) <= 3.2).length} of ${shapes.length} shapes fit, and only these pass ${JSON.stringify(wrong)}`);
});

section('what asks for a shape', () => {
  const shapes = []; for (const length of [0, 2, 4]) for (let clearance = 0; clearance < 5; clearance++) for (const w of [0, 1, 3, 4]) { const b = { length, clearance, wheelF: w, wheelR: w, engine: 'turbo', energy: 'tankL' }; if (!G.Build.check(B(b)).length) shapes.push(b); }
  // on a run-up of 30 m and from a gate: exactly those pass that the rule lets through (a tall short one may fall over, that is no wrong answer)
  const exact = (text, piece, type) => { for (const [how, before] of [['after 30 m', [['flat', 30]]], ['from a gate', [['flat', 8], ['gate', {}], ['flat', 5]]]]) {
    const wrong = [], cause = {}; let n = 0; for (const b of shapes) { const r = pass([...before, piece, ['flat', 12]], b, { s: 60 }), bad = G.Barriers.verdict(r.bars.find((q) => q.type === type && (type !== 'gate' || q.reach)), 0, r.geometry), got = r.over === 'delivered'; if (got) n++; else cause[r.cause] = (cause[r.cause] || 0) + 1; if (got && bad || !got && !bad && !/^tip/.test(r.cause) || bad && r.cause !== bad && !/^tip/.test(r.cause)) wrong.push(name(B(b)) + ' ' + r.cause); }
    ok(!wrong.length && n, `${text} ${how}: ${n} of ${shapes.length} shapes pass, the others end ${Object.entries(cause).map(([c, k]) => c + ' ' + k).join(', ')} ${wrong.join(', ')}`); } };
  exact('a beam of 1.4 m', ['beam', 1.4], 'beam'); exact('stumps of 0.4 m', ['stumps', 0.4, 8], 'stumps'); exact('a grid for wheels of 1 m', ['grid', 0.5], 'grid'); exact('two buttons 3 m apart', ['gate', { reach: 3 }], 'gate');
  const r = pass([['flat', 8], ['gate', {}], ['flat', 5], ['grid', 0.5], ['flat', 12]], { gear: 'tracks', wheelF: 1, wheelR: 1 }, { s: 45 }); ok(r.over === 'delivered', 'tracks roll over the grid on any wheels');
});

section('the bog', () => {
  const bog = (b, run, cargo) => { const r = pass([['flat', 20 + run], ['on', 'bog'], ['flat', 46], ['on', 'dirt'], ['flat', 20]], b, { cargo, input: (q) => ({ gas: q.car.body.x < 18 && !run ? (q.car.speed < 1.5 ? 0.5 : 0) : q.car.speed > 18 ? 0.3 : 1, brake: 0 }), s: 60 }); return { in: r.car.body.x - 20 - run, r }; };
  let far = 0, quick = 0, n = 0; const over = [];
  for (const gear of ['plain', 'fast', 'sticky', 'studs']) for (const w of [2, 3, 4]) for (const length of [1, 4]) { const b = { gear, wheelF: w, wheelR: w, length, engine: 'turbo', energy: 'tankL' }; if (G.Build.check(B(b)).length) continue; n++; const a = bog(b, 0), c = bog(b, 70); far = Math.max(far, a.in); quick = Math.max(quick, c.in); if (a.in > 10 || c.in > 15) over.push(name(B(b)) + ' ' + a.r.cause + ' ' + c.r.cause); }
  ok(!over.length, `${n} machines on wheels sink: ${n2(far)} m from a walk, ${n2(quick)} m at 18 m/s at the most ${over.join(', ')}`);
  for (const [b, cargo] of [[{ gear: 'tracks' }, ['crate', 'crate']], [{ gear: 'tracks', length: 4, engine: 'diesel', energy: 'tankL' }, ['anvil', 'crate']], [{ gear: 'tracks', engine: 'electric', energy: 'batLight' }, ['crate']]]) { const q = bog(b, 0, cargo); ok(q.in > 46, `${name(B(b))} with ${cargo.join('+')} crosses 46 m`); }
});

section('bad air', () => {
  const air = (b) => pass([['flat', 10], ['gate', {}], ['flat', 3], ['zone', 'gas', 25], ['flat', 45]], b);
  for (const b of [{}, { engine: 'diesel', energy: 'tankL' }, FAST, { ...FAST, gear: 'plain', gadget: 'booster' }]) { const r = air(b); ok(r.cause === 'noAir', `${name(B(b))}: ${r.cause || r.over} ${n2(r.car.body.x - r.track.zones.find((z) => z.type === 'gas').x0)} m inside`); }
  ok(air({ engine: 'electric', energy: 'batLight' }).over === 'delivered', 'an electric engine does not breathe');
});

section('the fence', () => {
  const at = (h, run) => [['flat', run], ['fence', h], ['flat', 14]];
  for (const h of [0.6, 1.2]) { const l = []; for (const length of [1, 2, 4]) for (const w of [1, 2, 4]) for (const clearance of [1, 3]) { const b = { length, wheelF: w, wheelR: w, clearance, gadget: 'spring' }; if (!G.Build.check(B(b)).length) l.push(pass(at(h, 20), b, { cargo: ['crate', 'crate'] }).over === 'delivered'); } ok(l.filter(Boolean).length / l.length >= 0.75, `${h} m: the spring carries ${l.filter(Boolean).length} of ${l.length} shapes over it (at least 75 %)`); }
  const over = []; let n = 0; for (const length of [0, 2, 4]) for (const w of [0, 4]) for (const gear of ['plain', 'sticky']) for (const gadget of ['booster', 'wing']) { const b = { length, wheelF: w, wheelR: w, gear, gadget, engine: 'turbo', energy: 'tankL', clearance: w ? 4 : 1 }; if (G.Build.check(B(b)).length) continue; n++; const r = pass(at(0.6, 60), b, { input: (q) => ({ gas: q.car.body.a > 0.3 ? 0 : 1, brake: 0, gadget: q.car.body.x > 45 }), s: 25 }); if (r.over === 'delivered' || r.car.body.x > 60) over.push(name(B(b))); }
  ok(!over.length, `0.6 m at full speed without the spring: nobody of ${n} gets over ${over.join(', ')}`);
});

section('slick slopes', () => {
  const hill = (mat, h, a) => [['flat', 10], ['gate', {}], ['on', mat], ['flat', 1.5], ['climb', h, a], ['on', 'dirt'], ['flat', 3.5], ['hook'], ['flat', 14]], who = (pieces, list) => list.map((b) => [b, pass(pieces, b, { s: 90 })]).filter(([, r]) => r.over === 'delivered').map(([b]) => name(B(b)));
  const all = (o) => [1, 2, 4].flatMap((length) => [[2, 'turbo', 'tankL'], [4, 'electric', 'batHeavy'], [1, 'diesel', 'tankL']].map(([w, engine, energy]) => ({ length, wheelF: w, wheelR: w, engine, energy, ...o }))).filter((b) => !G.Build.check(B(b)).length);
  { const l = ['plain', 'fast', 'tracks', 'sticky'].flatMap((gear) => all({ gear, gadget: null })), w = who(hill('ice', 9, 33), l), fire = all({ gear: 'plain', gadget: 'booster' }), f = who(hill('ice', 9, 33), fire), s = all({ gear: 'studs' }).map((b) => (b.energy === 'batHeavy' ? { ...b, wheelF: 3, wheelR: 3 } : b)), up = who(hill('ice', 9, 33), s); ok(!w.length && up.length === s.length && f.length > fire.length / 2, `ice, 9 m at 33° from a gate: ${up.length} of ${s.length} with studs get up, ${f.length} of ${fire.length} with a booster, of ${l.length} others nobody ${w.join(', ')}`); }
  { const l = ['plain', 'tracks', 'sticky', 'studs'].flatMap((gear) => all({ gear, gadget: null })), w = who(hill('glaze', 8, 48), l), s = all({ gear: 'plain', gadget: 'winch' }).concat(all({ gear: 'studs', gadget: 'winch' })), up = who(hill('glaze', 8, 48), s); ok(!w.length && up.length >= s.length * 0.9, `mirror ice, 8 m at 48° from a gate: ${up.length} of ${s.length} with a winch get up to the hook, of ${l.length} others nobody ${w.join(', ')}`); }
});

section('the special delivery', () => {
  const src = (f, name) => new Function(require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8') + '\nreturn ' + name + ';')(), list = src('data/special-roads.js', 'SPECIAL_ROADS'), people = src('data/special.js', 'SPECIAL'), other = load();
  const S = G.Special, recipe = (text, level) => { const [who, asks, third, from, ...s] = text.split(' '), c = people.customers[who], [seed, par] = s[level - 1].split(':').map(Number); return { region: c.region, cargo: c.cargo, who, asks: asks.split('+'), third: third === '-' ? null : third, level, seed, par, from: +from }; };
  const look = (g, o) => { const t = g.Track.compile(Object.assign({ id: 'special' }, g.Special.make(o)), 1); return JSON.stringify([t.profile, t.things.map((q) => [q.type, q.x, q.y]), t.zones, t.bridges]); };
  ok([0, 7, 19].every((i) => [1, 2, 3].every((l) => { const o = recipe(list[i % list.length], l); return look(G, o) === look(other, o); })), 'the same recipe makes the same road, to the last digit');
  // two questions in one machine
  const n = (...asks) => S.needs(asks, []), spare = n('bog', 'ice');
  ok(spare.any.length === 2 && spare.any[0].spare[0] === 'studs' && !spare.gear, 'a bog and an ice wall: two pairs of wheels, either of them in the bed');
  ok(!n('bog', 'ice', 'wall') && !n('hook', 'fence') && !n('gas', 'canyon') && !n('light500', 'heavy700') && !n('lock', 'buttons'), 'what no machine can have at once is no road: three pairs of wheels, two gadgets, two engines, light and heavy, short and long');
  ok(n('bog', 'grid').any.every((x) => !x.gear || x.gear[0] === 'tracks') && n('light500', 'light450').maxMass === 450, 'the stricter of two limits counts');
  // every road of the list
  let odd = [], short = 1e9, long = 0, coins = 1e9;
  for (const text of list) for (const level of [1, 2, 3]) {
    const o = recipe(text, level), d = S.make(o), t = G.Track.compile(Object.assign({ id: 'special' }, d), 1), len = t.length, kinds = d.pieces.map((p) => p[0]), open = G.Track.partsAt(o.from), c = people.customers[o.who];
    short = Math.min(short, len); long = Math.max(long, len); coins = Math.min(coins, t.things.filter((q) => q.type === 'coin').length);
    if (!c || !d.needs || kinds.filter((k) => k === 'mailbox').length < d.asks.length - 1 || !o.asks.concat(level > 2 && o.third || []).every((a) => S.open(a, o.region, open)) || o.from <= c.met || !(o.par > 20)) odd.push(text + ' ' + level);
  }
  ok(!odd.length, `${list.length} recipes, three levels each: what they ask for is open by then, the customer is known, a mailbox between the questions ${odd.slice(0, 3)}`);
  ok(short >= 200 && long <= 326 && coins >= 12, `${Math.round(short)} to ${Math.round(long)} m long, at least ${coins} coins`);
  const words = [...new Set(list.flatMap((t) => { const q = t.split(' '); return q[1].split('+').concat(q[2]).map((a) => a.replace(/\d+/, '')); }))].filter((a) => a !== '-');
  ok(words.every((a) => people.asks[a] && people.asks[a].say.length === 2) && Object.keys(S.ASKS).every((a) => words.includes(a)), 'every question has its words, and every one of them comes in the list: ' + Object.keys(S.ASKS).filter((a) => !words.includes(a)));
});

section('builds', () => {
  let legal = 0, wrong = 0, small = 9; const reasons = {};
  for (let l = 0; l < 5; l++) for (let c = 0; c < 5; c++) for (let f = 0; f < 5; f++) for (let r = 0; r < 5; r++) for (const p of ['front', 'mid', 'rear']) for (const eh of [false, true]) for (const q of ['front', 'mid', 'rear']) for (const nh of [false, true]) {
    const b = B({ length: l, clearance: c, wheelF: f, wheelR: r, engineAt: p, engineHigh: eh, energyAt: q, energyHigh: nh }), e = G.Build.check(b); if (!e.length) { legal++; small = Math.min(small, G.Build.geometry(b).bed.x1 - G.Build.geometry(b).bed.x0); } for (const z of e) reasons[z.reason] = (reasons[z.reason] || 0) + 1;
    if (G.Build.check(G.Build.fix(b)).length) wrong++;
  }
  ok(wrong === 0, `22500 settings: ${legal} legal, the rest is mended by fix() (${JSON.stringify(reasons)}), shortest bed ${n2(small)} m`);
  const junk = [{}, null, { length: 99, engine: 'x', energy: null, gear: 'constructor', bed: 'a' }, { engine: 'electric', energy: 'tankS' }, { engine: 'electric', energy: 'batLight', gear: 'tracks', spare: 'fast' }];
  ok(junk.every((b) => !G.Build.check(G.Build.fix(b, G.START_PARTS), G.START_PARTS).length), 'broken and locked builds become legal ones');
  ok(G.Build.check(B({ gear: 'tracks' }), G.START_PARTS)[0].reason === 'locked' && G.Build.check(B({ engine: 'electric' })).some((e) => e.reason === 'fuel'), 'check() names the reason');
});

section('upgrades', () => {
  const V = G.upgradeValue, keys = Object.keys(G.UPGRADES), all = upgradesFull(), up = (k) => ({ upgrades: { [k]: 10 } });
  ok(keys.length === 8 && keys.every((k) => all[k] === G.UPGRADE_LEVELS && V(k, 0) === 0 && Math.abs(V(k, 10) - G.UPGRADES[k]) < 1e-12 && V(k, 99) === V(k, 10)), 'level 0 gives nothing, level 10 what constants.js says, and not more');
  const steps = keys.map((k) => Array.from({ length: 10 }, (_, i) => V(k, i + 1) - V(k, i))), said = keys.every((k) => new Set(Array.from({ length: 11 }, (_, i) => Math.round(V(k, i) * 100))).size === 11);
  ok(steps.every((l) => l.every((v, i) => !i || v < l[i - 1])) && said, 'every level adds less than the one before, and still a whole per cent that can be read: grip ' + Array.from({ length: 10 }, (_, i) => Math.round(V('grip', i + 1) * 100)).join(' '));
  // in the air: how far a pedal turns it in half a second, and what is left of a spin after a second without one
  const sky = (o) => { const r = make(road([['flat', 60]]), {}, [], o); for (const b of [r.car.body, ...r.car.wheels]) b.y += 30; go(r, NONE, 0.2); return r; };
  const turn = (o, held) => { const r = sky(o); if (held) { r.car.grounded = true; G.Sim.step(r, GAS); } const a = r.car.body.a; go(r, held ? GAS : { gas: 0, brake: 1 }, 0.5); return Math.abs(r.car.body.a - a) * 57.3; }, calm = (o) => { const r = sky(o); for (const b of [r.car.body]) b.w = 2; go(r, NONE, 1); return Math.abs(r.car.body.w); };
  const t0 = turn(), t1 = turn(up('air')), c0 = calm(), c1 = calm(up('air')); ok(t1 > t0 * 1.15 && t1 < t0 * 1.6 && c1 < c0 * 0.8, `air: a pedal turns it by ${t1.toFixed(0)}° in half a second instead of ${t0.toFixed(0)}°, a spin of 2 rad/s is ${n2(c1)} after a second instead of ${n2(c0)}`);
  // straps: the same bumps
  const bumps = (o) => { let hp = 0; for (const c of ['melon', 'eggs', 'crate']) { const r = make(road([['flat', 20], ['on', 'dirt'], ['waves', 4, 8, 0.9], ['flat', 10]]), {}, [c, c], o); go(r, GAS, 14, (q) => { q.kinds = []; return !q.over; }); hp += G.Cargo.state(r).hp / 3; } return hp; }, s0 = bumps(), s1 = bumps(up('straps')); ok(s1 > s0, `straps: ${n2(s1)} of the load after the bumps instead of ${n2(s0)}`);
  { const r = make(road([['flat', 30]]), {}, ['fireworks'], up('straps')); G.Cargo.harm(r, r.cargo[0], 0.2); const heat = r.cargo[0].hp; G.Cargo.harm(r, r.cargo[0], 0.2, true); ok(Math.abs(heat - 0.8) < 1e-9 && r.cargo[0].hp > 0.6, 'straps help against knocks and not against heat'); }
  // the coin catcher
  const high = (o, type) => { const t = road([['flat', 60]]); t.things.push({ type, x: 30, y: 4.6, id: 'x' }); const r = make(t, {}, [], o); go(r, GAS, 7); return type === 'coin' ? r.coins : r.parcels.length; };
  ok(!high({}, 'coin') && high(up('catcher'), 'coin') === 1 && !high(up('catcher'), 'parcel'), 'a coin 4.6 m over the road jumps to the catcher, a parcel does not');
  { const t = G.Track.compile(G.Track.find('forest-7'), 1), low = (o) => { const r = make(t, { clearance: 0 }, [], o); go(r, G.Bot.drive, 90, (q) => !q.over); return r.coins; }, a = low({}), b = low(up('catcher')); ok(b > a, `and those of the other way of a fork: ${b} instead of ${a}`); }
  // the gadgets, each against itself
  const hop = (o) => { const r = make(road([['flat', 40]]), { gadget: 'spring' }, [], o), y = r.car.body.y; let top = 0; go(r, { gas: 0, brake: 0, gadget: true }, 1.5, (q) => { top = Math.max(top, q.car.body.y - y); }); return top; }, h0 = hop(), h1 = hop(up('gadgets'));
  const push = (o) => { const r = make(road([['flat', 400]]), { gadget: 'booster' }, [], o); go(r, { gas: 1, brake: 0, gadget: true }, 3.2); return r.car.body.x; }, p0 = push(), p1 = push(up('gadgets'));
  const gap = (gadget, o) => { let g = 4; const over = () => { const r = make(road([['flat', 60], ['ramp', 8, 1.7, 0], ['gap', g, 9], ['flat', 40]]), { gadget }, [], o); go(r, G.Bot.drive, 30, (q) => !q.over); return r.over === 'delivered'; }; while (g < 24 && over()) g += 0.5; return g - 0.5; }, w0 = gap('wing'), w1 = gap('wing', up('gadgets')), bare = gap(null, { upgrades: all });
  ok(h1 > h0 * 1.1 && h1 < h0 * 1.45 && p1 > p0 + 0.3 && w1 > w0, `gadgets: the spring jumps ${n2(h1)} m instead of ${n2(h0)}, the booster is ${n2(p1 - p0)} m ahead, the wing carries over ${w1} m instead of ${w0}`);
  ok(bare < w0, `no upgrade takes the place of a part: without a wing and with all of them ${bare} m, with a plain wing ${w0} m`);
  // what hangs high stays the reward of the spring
  const hat = (id, parcel) => { const t = G.Track.compile(G.Track.find(id), 1), r = make(t, { wheelF: 3, wheelR: 3, gear: id === 'forest-6' ? 'tracks' : 'plain' }, [], { upgrades: all, difficulty: 'easy' }); go(r, G.Bot.drive, 90, (q) => !q.over && q.car.body.x < t.things.find((p) => p.id === parcel).x + 30); return r.parcels.includes(parcel); };
  ok(!hat('forest-6', 'forest-6-hat') && !hat('summit-26', 'summit-26-kite'), 'the parcels that hang high over the road are not reached without a spring, with all upgrades');
});

section('time of a frame', () => {
  const res = [];
  for (const [id, b] of [['valley-2', {}], ['valley-5', {}], ['valley-5', { gear: 'tracks', length: 4 }], ['valley-3', { gear: 'tracks', length: 4 }]]) {
    drive(G, { id, build: B(b) });                                                      // warm up
    // the same run does the same work at step k: the shortest of five times of a step leaves out what other programs took
    let least = null, raw = 0;
    for (let i = 0; i < 5; i++) {
      const times = []; let k = 0, t = process.hrtime.bigint();
      drive(G, { id, build: B(b), onStep() { if (++k % 2 === 0) { const q = process.hrtime.bigint(); times.push(Number(q - t) / 1e6); t = q; } } });
      raw = Math.max(raw, times.slice().sort((x, y) => x - y)[Math.floor(times.length * 0.99)]);
      least = least ? least.map((v, j) => Math.min(v, times[j])) : times;
    }
    least.sort((x, y) => x - y);
    res.push([id + ' ' + (b.gear || 'plain'), least.reduce((x, y) => x + y, 0) / least.length, least[Math.floor(least.length * 0.99)], raw]);
  }
  ok(res.every((q) => q[1] < 1 && q[2] < 2), 'ms for 1/60 s, mean and 99 of 100: ' + res.map((q) => `${q[0]} ${n2(q[1])} ${n2(q[2])}`).join(', ') + ' (the worst single run, with all disturbance: ' + n2(Math.max(...res.map((q) => q[3]))) + ')');
});

console.log(bad ? `sim-check: ${bad} of ${count} FAILED` : `sim-check: OK (${count} checks)`);
process.exit(bad ? 1 : 0);
