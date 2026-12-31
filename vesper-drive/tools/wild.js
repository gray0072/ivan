'use strict';

// Vesper Drive — bad drivers on every road: full gas, a hand that shakes, too late into every bend, down every slope. Counts what must not happen
// to a player and where: cars that get stuck, fall through the land, fly, sink where no water is seen, or are put back far from where they left the road.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/wild.js        the short check, 1.5 h of driving (under 15 s)
//   … --hours 6 [--seed 1]     longer, in 2 processes; prints the table and the ten worst places
//   … --list                   every finding with its place, speed and road
//   VD_ROOT=<folder>           drives the game in another folder (an older copy, to compare)
// A drive lasts DRIVE seconds and begins on a road chosen by length, so that every district gets its share. One driver follows the road like a child with
// too much gas, another holds the wheel anywhere for a second, a third goes straight at the bends. When the car stands the child stays on the gas, the others do what people do: reverse, turn, gas.
//   stuck   2.5 s inside of 3 m, never faster than 1.5 m/s, with a foot on a pedal · under   more than 1.5 m below the land outside of a tunnel
//   fly     more than 3 m above the ground (not within 60 m of a jump) · dry sea   deep water outside of the shores of data/city.js
//   far     put back more than FAR m from the last place on a road and from where the car was
const path = require('path'), { fork } = require('child_process');
const ROOT = process.env.VD_ROOT ? path.resolve(process.env.VD_ROOT) : path.resolve(__dirname, '..'), L = require(path.join(ROOT, 'tools/lib.js'));
const args = process.argv.slice(2), has = (a) => args.includes(a), val = (a, d) => (has(a) ? args[args.indexOf(a) + 1] : d);
const HOURS = +val('--hours', 1.5), SEED = +val('--seed', 1), DRIVE = 45, FAR = 60, CELL = 45;
const MOST = { stuck: 12, under: 0, fly: 12, sea: 0, far: 0 };        // an hour, for the check

function part(seed, hours) {
  const G = L.load(), { City, World, Build, Car, Utils, PHYS, CityRoads } = G, city = City.compile(G.CITY), T = city.terrain, found = [], rnd = Utils.rng(seed * 7919);
  const roads = city.roads.filter((r) => r.closed !== 'tide' && r.length > 30), sum = roads.reduce((s, r) => s + r.length, 0), out = [], cars = [Build.level('pip', 0), Build.level('zest', 2), Build.level('gt', 3)], drives = Math.round(hours * 3600 / DRIVE);
  const shore = (x, z) => T.water.some((w) => CityRoads.inside(w.poly, x, z) || CityRoads.edgeDist(w.poly, x, z) < 3);
  let km = 0, off = 0, time = 0;
  for (let n = 0; n < drives; n++) {
    let pick = rnd() * sum, r = roads[0]; for (const q of roads) { pick -= q.length; if (pick <= 0) { r = q; break; } }
    const w = World.create({ city, seed: n + 1, difficulty: ['easy', 'medium', 'hard'][n % 3], save: { cars: [cars[(n / 3 | 0) % 3]], hour: 12 } }), me = w.player.car, dir = r.oneway || rnd() < 0.5 ? 1 : -1, s = r.length * (0.1 + 0.8 * rnd()), p = City.at(city, r.i, s, City.lane(city, r.i, dir, 0));
    w.streets.limit = 0; w._plan = [{ from: 0, kind: n % 4 === 3 ? 'rain' : 'clear' }]; w._planDay = 1; w.tide.open = false; City.setTide(city, 1);
    Car.place(me, { x: p.x, y: p.y, z: p.z, a: dir > 0 ? p.a : p.a + Math.PI, speed: 14 });
    const mode = n % 3, put = { steer: 0, gas: 1, brake: 0, hand: false, nitro: false, shift: 0, manual: false }, tell = (what, more) => found.push({ what, x: me.x, y: me.y, z: me.z, v: Math.abs(me.speed), road: last.road, n, ...more });
    let held = 0, lean = 0, last = { x: p.x, z: p.z, road: r.i, t: 0 }, still = 0, from = { x: me.x, z: me.z, t: 0 }, back = 0, side = 1, t = 0, fly = 0, high = 0, start = null, under = 0, sea = 0, told = -9, jumped = null;
    const gone = G.Events.on('putBack', () => { jumped = true; });
    const N = DRIVE * 120, dt = PHYS.dt;
    for (let i = 0; i < N; i++) {
      t += dt; const x0 = me.x, z0 = me.z;
      // the hand on the wheel
      if ((held -= dt) <= 0) { held = 0.25 + rnd() * 1.1; lean = (rnd() * 2 - 1) * (mode === 1 ? 1 : 0.45); put.hand = rnd() < 0.06; put.brake = rnd() < 0.05 ? 1 : 0; put.nitro = rnd() < 0.3; }
      if (i % 12 === 0) {
        if (mode === 1) put.steer = lean; else {
          const q = City.nearestRoad(city, me.x + Math.sin(me.a) * 9, me.z + Math.cos(me.a) * 9, me.y), h = City.at(city, q.road, q.s, 0).a, d = Math.cos(h - me.a) < 0 ? Math.PI : 0, turn = Utils.angle(h + d - me.a), way = d ? -q.side : q.side;
          put.steer = Utils.clamp(-turn * (mode ? 0.8 : 1.6) - way * (mode ? 0.015 : 0.05) + lean, -1, 1); }
      }
      if (Math.abs(me.speed) < 3) put.hand = false; put.gas = put.brake ? 0 : 1;
      if (back > 0) { back -= dt; put.gas = 0; put.brake = 1; put.steer = side; put.hand = false; }
      else if (still > 0.8 && mode) { back = 1.4; still = 0; side = rnd() < 0.5 ? -1 : 1; }
      still = Math.abs(me.speed) < 0.8 ? still + dt : 0;
      World.step(w, put, dt); time += dt; km += Math.hypot(me.x - x0, me.z - z0) < 5 ? Math.abs(me.speed) * dt / 1000 : 0;
      if (jumped) { jumped = false; const d = Math.hypot(me.x - last.x, me.z - last.z); if (d > FAR && Math.hypot(me.x - x0, me.z - z0) > FAR) found.push({ what: 'far', x: last.x, z: last.z, v: d, road: last.road, n, to: [me.x | 0, me.z | 0] }); from = { x: me.x, z: me.z, t }; still = back = fly = under = 0; last = { x: me.x, z: me.z, road: me.road, t }; continue; }
      if (i % 6) continue;
      if (me.road >= 0 && me.water < 0.2 && city.roads[me.road].closed !== 'tide') { last.x = me.x; last.z = me.z; last.road = me.road; last.t = t; } else off += dt * 6;
      if (Math.abs(me.speed) > 1.5 || Math.hypot(me.x - from.x, me.z - from.z) > 3) from = { x: me.x, z: me.z, t }; else if (t - from.t > 2.5 && t - told > 5) { told = t; const k = City.hits(city, me.x, me.z, me.y, me.hl + 0.5, out); tell('stuck', { by: k ? out.slice(0, k).map((o) => (o.prop >= 0 ? city.props[o.prop].type : o.kind)).filter((o, q, l) => l.indexOf(o) === q).join('+') : 'nothing' }); from.t = t; }
      const g = City.ground(city, me.x, me.z, me.y + 1), h = me.y - g.y;
      if (h > 3 && me.air > 0.15 && !city.ramps.some((q) => Math.hypot(q.x - me.x, q.z - me.z) < 60)) { if (!fly) start = { x: last.x, z: last.z, road: last.road, gone: t - last.t, away: Math.hypot(me.x - last.x, me.z - last.z) }; fly = 1; high = Math.max(high, h); } else if (fly && me.air === 0) { tell('fly', { high, x: start.x, z: start.z, road: start.road, gone: start.gone, away: start.away }); fly = high = 0; }
      const land = City.terrain(city, me.x, me.z), level = g.road >= 0 ? city.roads[g.road].level : 'ground';
      if (me.y < land - 1.5 && level !== 'tunnel') { if ((under += dt * 6) > 0.25 && under < 0.31) tell('under'); } else under = 0;
      if (me.sunk && !shore(me.x, me.z)) { if (!sea) tell('sea'); sea = 1; } else if (!me.sunk) sea = 0;
    }
    gone();
  }
  return { found: found.map((f) => ({ ...f, name: f.road >= 0 ? city.roads[f.road].id + ' ' + city.roads[f.road].level : '-', district: City.districtAt(city, f.x, f.z) })), km, off, time, drives };
}

if (process.send) { const [seed, hours] = JSON.parse(process.env.WILD); process.send(part(seed, hours), () => process.exit(0)); } else {
  const t0 = Date.now(), run = (k) => new Promise((done, no) => { const p = fork(__filename, args, { env: { ...process.env, WILD: JSON.stringify([SEED * 2 + k, HOURS / 2]) } }); let r = null; p.on('message', (m) => { r = m; }); p.on('exit', (c) => (r ? done(r) : no(new Error('a part ended with ' + c)))); });
  Promise.all([run(0), run(1)]).then((all) => {
    const F = all.flatMap((a) => a.found), add = (k) => all.reduce((s, a) => s + a[k], 0), h = add('time') / 3600, KINDS = [['stuck', 'stuck over 2.5 s'], ['under', 'under the land'], ['fly', 'flew over 3 m'], ['sea', 'sank without water'], ['far', `put back over ${FAR} m away`]], W = { stuck: 1, under: 5, fly: 2, sea: 5, far: 3 }; let bad = 0;
    console.log(`${add('drives')} drives, ${h.toFixed(1)} h, ${add('km').toFixed(0)} km, ${Math.round(add('off') / add('time') * 100)} % of the time beside the road`);
    for (const [k, name] of KINDS) { const n = F.filter((f) => f.what === k).length, by = {}; for (const f of F) if (f.what === k) by[f.district] = (by[f.district] || 0) + 1; const fail = n / h > MOST[k]; if (fail) bad++; console.log(`${fail ? 'FAIL' : 'ok  '} ${name.padEnd(24)} ${String(n).padStart(4)}  = ${(n / h).toFixed(1)} an hour (at most ${MOST[k]})  ${Object.entries(by).map(([a, b]) => a + ' ' + b).join(', ')}${k === 'fly' && n ? `  highest ${Math.max(...F.filter((f) => f.what === k).map((f) => f.high)).toFixed(1)} m` : ''}`); }
    const cells = new Map(); for (const f of F) { const k = Math.round(f.x / CELL) + ',' + Math.round(f.z / CELL), c = cells.get(k) || { x: 0, z: 0, n: 0, v: 0, by: {}, name: f.name }; c.x += f.x; c.z += f.z; c.n++; c.v += W[f.what]; c.by[f.what] = (c.by[f.what] || 0) + 1; cells.set(k, c); }
    const worst = [...cells.values()].sort((a, b) => b.v - a.v).slice(0, 10); if (worst.length) console.log('the worst places:'); for (const c of worst) console.log(`   (${(c.x / c.n).toFixed(0)}, ${(c.z / c.n).toFixed(0)}) ${c.name}: ${Object.entries(c.by).map(([a, b]) => a + ' ' + b).join(', ')}`);
    if (has('--list')) for (const f of F) console.log(`${f.what.padEnd(6)} (${f.x.toFixed(0)}, ${f.z.toFixed(0)}) ${f.y === undefined ? '' : 'y ' + f.y.toFixed(1)} v ${f.v.toFixed(0)} ${f.name} ${f.high ? f.high.toFixed(1) + ' m high' : ''}${f.away ? `, ${f.gone.toFixed(1)} s and ${f.away.toFixed(0)} m after the road ` : ''}${f.to ? 'to ' + f.to : ''}${f.by ? 'by ' + f.by : ''} drive ${f.n}`);
    console.log(`wild: ${bad ? bad + ' FAILED' : 'OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
  });
}
