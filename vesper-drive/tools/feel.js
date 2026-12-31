'use strict';

// Vesper Drive — the check of the cars: does each drive as its numbers promise, and does the driving feel right?
// Prints a table of all cars at levels 0 and 3 (measured by driving, not on paper) and runs the tests; exits 1 on a failure.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/feel.js            all (about 10 s)
//   … feel.js --table | --tests | --bots       one part · --car pip   one car
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), repo = path.join(root, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
// a loader of its own: core/ comes from another session; until it is there the same helpers of Hill Courier serve
const core = f => fs.existsSync(path.join(root, 'core', f)) ? read('core/' + f) : fs.readFileSync(path.join(repo, 'hill-courier/core', f), 'utf8');
const src = [read('constants.js'), read('data/cars.js'), read('data/parts.js'), core('utils.js'), core('events.js'), 'let City = null;', read('sim/build.js'), read('sim/car.js'), read('sim/driver.js')].join('\n');
const G = new Function(src.replace(/'use strict';/g, '') + '\nreturn {PHYS,BOT,RATING,CARS,CAR_IDS,PARTS,LOOK,PAINTS,PATTERNS,Utils,Events,Build,Car,Cars,Driver,setCity:c=>{City=c;}};')();
const { PHYS, CARS, CAR_IDS, Utils, Events, Build, Car, Cars, Driver } = G;
const ground = require('./test-ground.js')(Utils);
G.setCity(ground.City);

const args = process.argv.slice(2), has = a => args.includes(a), only = has('--car') ? args[args.indexOf('--car') + 1] : null;
const all = !has('--table') && !has('--tests') && !has('--bots'), ids = only ? [only] : CAR_IDS;
let failed = 0;
const test = (name, ok, more) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? '  · ' + more : ''}`); };
const env = { city: ground.city, wet: 0, others: null };
const idle = () => ({ steer: 0, gas: 0, brake: 0, hand: false, nitro: false, shift: 0, manual: false });
const kmh = v => v * 3.6, dt = PHYS.dt;
const FULL = { turbo: 'big', gearbox: 'long', suspension: 'stiff', tyres: 'slick' };
const make = (id, level, opt, at, kind) => Car.create(Build.level(id, level, kind || FULL), Object.assign({ x: 1100, y: 0, z: -1450, a: 0 }, at), Object.assign({ help: 0.5 }, opt));
// the plane is 3 km long: a long run is put back to its start; nothing else changes
const wrap = car => { if (car.z > 1400) { car.z -= 2800; } if (car.x > 1250) car.x = 1100; };

function measure(id, level) {
  const out = {}, car = make(id, level, {}), inp = idle();
  inp.gas = 1;
  let t = 0, shifts = 0;
  const off = Events.on('shift', () => shifts++);
  while (t < 75) { Car.step(car, inp, dt, env); t += dt; if (!out.t100 && car.speed >= 27.7778) out.t100 = t; wrap(car); }
  out.top = kmh(car.speed); out.shifts = shifts; off();
  car.nitro = 1; inp.nitro = true;
  out.nitroTop = 0;
  for (t = 0; t < 5; t += dt) { Car.step(car, inp, dt, env); out.nitroTop = Math.max(out.nitroTop, kmh(car.speed)); wrap(car); }
  const b = make(id, level, {}, { speed: 27.7778 }), stop = idle();
  stop.brake = 1;
  const z0 = b.z;
  for (t = 0; t < 9 && b.speed > 0.3; t += dt) Car.step(b, stop, dt, env);
  out.brake = b.z - z0;
  // side grip: a circle at about 90 km/h with full steering
  const s = make(id, level, {}, { x: 1000, z: -800, speed: 25 }), si = idle();
  let sum = 0, n = 0;
  for (t = 0; t < 5; t += dt) { si.steer = 1; si.gas = s.speed < 25 ? 0.7 : 0; Car.step(s, si, dt, env); if (t > 2) { sum += Math.abs(s.w) * Math.hypot(s.vx, s.vz); n++; } }
  out.side = sum / n / PHYS.g;
  // answer: time until the car turns at 80 % of its steady rate, at 100 km/h
  const q = make(id, level, {}, { x: 1000, z: -800, speed: 27.8 }), qi = idle(), w = [];
  qi.steer = 1; qi.gas = 0.4;
  for (t = 0; t < 1.6; t += dt) { Car.step(q, qi, dt, env); w.push(-q.w); }
  const steady = w[w.length - 1];
  out.answer = (w.findIndex(v => v > steady * 0.8) + 1) * dt;
  return out;
}

// holds a drift like a child: gas down, the arrow into the bend, let go when the angle is big, tap back in when it is small
function driftRun(id, level, help, seconds, kind) {
  const car = make(id, level, { help }, { x: 0, z: 1000, speed: 22 }, kind), inp = idle();
  let held = 0, lost = 0, t = 0, vmin = 99, amax = 0;
  inp.gas = 1;
  for (; t < seconds + 1.5; t += dt) {
    inp.hand = t > 0.2 && t < 0.65;
    // the keys change at most six times a second
    if (car.tick % 20 === 0) inp.steer = t < 1 ? 1 : car.slip > 0.62 ? 0 : 1;
    Car.step(car, inp, dt, env);
    if (t > 0.8) { if (car.drift.on) held += dt; else lost += dt; vmin = Math.min(vmin, Math.hypot(car.vx, car.vz)); amax = Math.max(amax, car.slip); }
  }
  return { held, lost, vmin, amax, angle: car.slip, v: Math.hypot(car.vx, car.vz) };
}

function lap(id, level, skill, opt) {
  const o = Object.assign({ laps: 1, simple: true, step: PHYS.dtSimple }, opt), p = ground.loop, a = Math.atan2(p[3].x - p[1].x, p[3].z - p[1].z);
  const car = make(id, level, { simple: o.simple, help: 0.6 }, { x: p[1].x, y: p[1].y, z: p[1].z, a: o.turned ? a + Math.PI : a }, o.kind);
  const d = Driver.create({ path: p, skill, seed: o.seed || 3, style: o.style });
  let t = 0, hits = 0, out = 0, hard = 0;
  const off = Events.on('hit', e => { hits++; hard = Math.max(hard, e.force); });
  const e2 = { city: ground.city, wet: o.wet || 0, others: null };
  while (d.s < d.length * o.laps && t < 400 * o.laps) { Car.step(car, Driver.input(d, car, e2), o.step, e2); t += o.step; const q = d.points[d.i]; if (Math.abs((car.x - q.x) * -q.tz + (car.z - q.z) * q.tx) > q.w / 2) out += o.step; }
  off();
  return { t, ok: d.s >= d.length * o.laps, hits, hard, out, s: d.s, length: d.length };
}

const pad = (v, n) => String(v).padStart(n);
if (all || has('--table')) {
  console.log('car      lv  kW   kg  0-100   top +nitro 100-0  side  answer drift5s  rating percent shifts');
  for (const id of ids) for (const level of [0, 3]) {
    const st = Build.stats(Build.level(id, level, FULL)), m = measure(id, level), d = driftRun(id, level, 0.5, 5);
    console.log(`${id.padEnd(8)} ${level} ${pad(st.power.toFixed(0), 4)} ${pad(st.mass.toFixed(0), 4)} ${pad(m.t100.toFixed(2), 6)} ${pad(m.top.toFixed(0), 5)} ${pad(m.nitroTop.toFixed(0), 5)} ${pad(m.brake.toFixed(1), 6)} ${pad(m.side.toFixed(2), 6)} ${pad(m.answer.toFixed(2), 6)} ${pad(d.held.toFixed(1), 5)}@${pad((d.angle * 57.3).toFixed(0), 2)} ${pad(st.rating, 6)} ${pad(Build.percent(Build.level(id, level)), 6)} ${pad(m.shifts, 6)}`);
    const near = (a, b, k) => Math.abs(a - b) <= b * k;
    if (!near(m.t100, st.t100, 0.07) || !near(m.top, st.top, 0.03) || !near(m.brake, st.brake100, 0.06)) test(`${id} ${level}: the garage's figures are true`, false, `paper ${st.t100.toFixed(2)} s, ${st.top.toFixed(0)} km/h, ${st.brake100.toFixed(1)} m`);
    if (m.shifts !== st.gears - 1 && m.shifts > st.gears) test(`${id} ${level}: no hunting between gears`, false, `${m.shifts} changes with ${st.gears} gears`);
    if (d.held < 5) test(`${id} ${level}: a drift held 5 s`, false, `held ${d.held.toFixed(1)}, slowest ${kmh(d.vmin).toFixed(0)} km/h`);
    if (CARS[id].start && level === 0) test(`${id}: goals of a start car`, m.t100 >= 7 && m.t100 <= 9 && m.top >= 169 && m.top <= 191 && m.brake <= 43);
    if (id === 'gt' && level === 3) test('gt: goals of a full car', m.t100 < 3.35 && m.top > 312 && m.top < 330 && m.brake < 28 && m.brake > 21);
  }
  const pip = Build.stats(Build.default('pip')).rating, best = Math.max(...CAR_IDS.map(id => Build.stats(Build.level(id, 3, FULL)).rating));
  test('rating from about 150 to 1000', pip >= 140 && pip <= 165 && best === 1000, `${pip} … ${best}`);
}

if (all || has('--tests')) {
  // random input, five minutes, with walls near: numbers stay numbers, the limits hold, the same input gives the same run
  const random = (seed, simple, minutes, id) => {
    const rng = Utils.rng(seed), car = make(id, 3, { simple, help: rng() }, { x: 1250, z: 0 }), inp = idle(), step = simple ? PHYS.dtSimple : dt;
    let bad = 0, fast = 0, sum = 0;
    for (let i = 0, n = minutes * 60 / step; i < n; i++) {
      if (i % 24 === 0) { inp.steer = [-1, 0, 1, rng() * 2 - 1][rng() * 4 | 0]; inp.gas = rng() < 0.75 ? 1 : 0; inp.brake = rng() < 0.15 ? 1 : 0; inp.hand = rng() < 0.1; inp.nitro = rng() < 0.3; inp.manual = rng() < 0.2; inp.shift = (rng() * 3 | 0) - 1; }
      Car.step(car, inp, step, { city: ground.city, wet: 0.5, others: null });
      const v = Math.hypot(car.vx, car.vz);
      if (![car.x, car.y, car.z, car.a, car.vx, car.vy, car.vz, car.w, car.pitch, car.roll, car.rpm].every(Number.isFinite)) { bad++; break; }
      if (v > car.stats.c.vMax * 1.03 || Math.abs(car.w) > 4.6) fast++;
      if (Math.abs(car.x) > 1490 || Math.abs(car.z) > 1490) Car.place(car, { x: 1200, y: 0, z: 0, a: rng() * 6 });
      sum = (sum * 31 + car.x * 1000 + car.z * 7) % 1e9;
    }
    return { bad, fast, sum };
  };
  const a = random(7, false, 5, 'gt'), b = random(7, false, 5, 'gt'), s = random(9, true, 5, 'civet');
  test('5 minutes of random input: no NaN', !a.bad && !s.bad);
  test('never over its limits', !a.fast && !s.fast, `${a.fast + s.fast} steps`);
  test('the same input gives the same run', a.sum === b.sum);

  // rewind: put back and driven again the run is the same
  {
    const car = make('civet', 2, {}, { speed: 20 }), inp = idle(); inp.gas = 1; inp.steer = 0.6;
    for (let i = 0; i < 300; i++) Car.step(car, inp, dt, env);
    const snap = Car.snapshot(car), go = () => { for (let i = 0; i < 300; i++) Car.step(car, inp, dt, env); return car.x + car.z * 3 + car.a; };
    const one = go(); Car.restore(car, snap); const two = go();
    test('rewind gives the same run again', one === two);
  }
  // drift: every car with help and without, slide tyres too
  let weak = 0;
  for (const id of ids) {
    const r = [[0, 1], [0, 0], [3, 0.5]].map(([l, h]) => driftRun(id, l, h, 5, l ? { tyres: 'slide', suspension: 'soft', gearbox: 'short', turbo: 'big' } : null));
    if (r.some(x => x.held < 5 || x.vmin < 7)) test(`${id}: drift held for 5 s with keys`, !++weak, r.map(x => `${x.held.toFixed(1)} s, slowest ${kmh(x.vmin).toFixed(0)}, now ${(x.angle * 57.3).toFixed(0)}°`).join(' | '));
  }
  test('every car holds a drift for 5 s with keys, with and without help', weak === 0);
  // every level of every part changes a figure that belongs to it, in the right direction, by 1 % or more
  {
    const dull = [], figure = {
      engine: s => s.power, turbo: s => s.power, gearbox: s => 1 / s.pull, suspension: s => s.c.quick, tyres: s => s.grip, brakes: s => 1 / s.brake100, weight: s => 1 / s.mass, nitro: s => s.nitro.push * s.nitro.time, lamps: s => s.lamps };
    for (const id of ids) for (const p of Object.keys(G.PARTS)) for (let l = 1; l <= 3; l++) {
      const a = Build.level(id, 0), b = Build.level(id, 0); a.parts[p] = l - 1; b.parts[p] = l;
      const sa = Build.stats(a), sb = Build.stats(b);
      if (!(figure[p](sb) / figure[p](sa) > 1.01) || sb.rating < sa.rating) dull.push(`${id} ${p} ${l}`);
    }
    test('every part level is felt', !dull.length, dull.slice(0, 12).join(', ') + (dull.length > 12 ? ` and ${dull.length - 12} more` : ''));
    // kinds are trade-offs: each of a pair is better at something
    const k = (part, kind) => Build.stats(Build.level('zest', 3, Object.assign({ turbo: 'small', gearbox: 'short', suspension: 'stiff', tyres: 'road' }, { [part]: kind })));
    const low = s => Build.torque(s.c, 0.3, 1), wet = s => Car.surfaceGrip(s.c, 'asphalt', 1) * s.c.side, dirt = s => Car.surfaceGrip(s.c, 'dirt', 0) * s.c.side, cob = s => Car.surfaceGrip(s.c, 'cobble', 0) * s.c.side;
    const S = {}; for (const [p, list] of [['turbo', ['small', 'big']], ['gearbox', ['short', 'long']], ['suspension', ['soft', 'stiff']], ['tyres', ['road', 'slick', 'slide', 'dirt']]]) for (const n of list) S[n] = k(p, n);
    test('kinds are trade-offs', low(S.small) > low(S.big) * 1.05 && S.big.power > S.small.power * 1.02 && S.long.top > S.short.top * 1.02 && S.short.pull < S.long.pull * 0.98 && cob(S.soft) > cob(S.stiff) && S.stiff.grip > S.soft.grip
      && S.slick.grip > S.road.grip && wet(S.road) > wet(S.slick) && dirt(S.dirt) > dirt(S.road) * 1.05 && S.slide.drift > S.road.drift, `top short ${S.short.top.toFixed(0)}, long ${S.long.top.toFixed(0)}; 80-160 short ${S.short.pull.toFixed(2)} s, long ${S.long.pull.toFixed(2)} s; torque low small ${low(S.small).toFixed(0)}, big ${low(S.big).toFixed(0)}`);
  }
  // the way out of a drift: steer to the other side, and the car runs straight again
  {
    const res = [0, 0.5, 1].map(help => {
      const car = make('civet', 0, { help }, { x: 0, z: 1000, speed: 22 }), inp = idle(); inp.gas = 1;
      let t = 0, end = 0;
      for (; t < 5; t += dt) { inp.hand = t > 0.2 && t < 0.6; inp.steer = t < 2.5 ? 1 : car.drift.on ? -1 : 0; Car.step(car, inp, dt, env); if (t > 2.5 && !car.drift.on && !end) end = t - 2.5; }
      return { end, slip: Math.abs(car.slip) };
    });
    test('a drift ends cleanly by counter-steering', res.every(r => r.end > 0 && r.end < 1.2 && r.slip < 0.05), res.map(r => r.end.toFixed(2) + ' s').join(', '));
  }
  // no drift without asking: full steering at any speed with help 1 and 0.5
  {
    let slides = 0;
    for (const id of ids) for (const help of [0.5, 1]) for (const v of [15, 25, 40, 60]) {
      const car = make(id, 0, { help }, { x: 0, z: 800, speed: Math.min(v, CARS[id].top / 3.6) }), inp = idle(); inp.gas = 1; inp.steer = 1;
      for (let t = 0; t < 3; t += dt) { Car.step(car, inp, dt, env); if (car.drift.on) { slides++; break; } }
    }
    test('full steering and gas never spins a helped car', slides === 0, `${slides} slides`);
  }
  // a wall at 20 degrees, and other angles
  {
    const hit = (deg, v, simple) => {
      const a = Math.PI / 2 - (90 - deg) * Math.PI / 180, car = make('regent', 0, { simple }, { x: 1294, z: -300, a, speed: v }), inp = idle(), step = simple ? PHYS.dtSimple : dt;
      const v0 = Math.hypot(car.vx, car.vz); let low = v0, t = 0;
      inp.gas = 0.5;
      for (; t < 1.6; t += step) { Car.step(car, inp, step, env); low = Math.min(low, Math.hypot(car.vx, car.vz)); }
      return { keep: low / v0, x: car.x, along: Math.cos(car.a), v: Math.hypot(car.vx, car.vz) };
    };
    const w = hit(20, 33, false), s = hit(20, 33, true), w45 = hit(45, 25, false), w70 = hit(70, 25, false);
    test('a wall at 20° keeps over 75 % of the speed', w.keep > 0.75 && s.keep > 0.75, `player ${(w.keep * 100).toFixed(0)} %, bot ${(s.keep * 100).toFixed(0)} %; 45°: ${(w45.keep * 100).toFixed(0)} %, 70°: ${(w70.keep * 100).toFixed(0)} %`);
    test('the nose comes along the wall', w.along > 0.97 && w45.along > 0.95 && w.x < 1300 && w45.x < 1300, `cos ${w.along.toFixed(2)}, ${w45.along.toFixed(2)}`);
    // head-on, then reverse: gets away
    const car = make('ox', 0, {}, { x: 1285, z: 0, a: Math.PI / 2, speed: 25 }), inp = idle(); inp.gas = 1;
    for (let t = 0; t < 2; t += dt) Car.step(car, inp, dt, env);
    const held = car.x; inp.gas = 0; inp.brake = 1;
    for (let t = 0; t < 2.5; t += dt) Car.step(car, inp, dt, env);
    test('head-on: stops, and reverses away', held < 1300 && held > 1290 && car.x < held - 5 && Math.abs(car.slip) < 0.05, `${(held - car.x).toFixed(1)} m back in 2.5 s, slip while backing ${car.slip.toFixed(2)}`);
  }
  // the ramp: flies, lands kindly
  {
    const jump = (id, v, simple) => {
      const r = ground.spots.ramp, car = make(id, 0, { simple }, { x: r.x, z: r.z - 60, speed: v }), inp = idle(), step = simple ? PHYS.dtSimple : dt; inp.gas = 1;
      let top = 0, tilt = 0, landed = 0, t = 0, v1 = 0, sink = 0;
      const off = Events.on('land', () => { if (!landed) { landed = t; v1 = car.speed; } });
      for (; t < 7; t += step) { Car.step(car, inp, step, env); top = Math.max(top, car.y); if (landed) tilt = Math.max(tilt, Math.abs(car.pitch)); if (t > 1) sink = Math.min(sink, car.y); if (landed && t > landed + 1.5) break; }
      off();
      return { air: car.lastAir, top, tilt, sink, keep: car.speed / v1, landed, still: Math.abs(car.vy) };
    };
    const j = [jump('pip', 22, false), jump('dray', 30, false), jump('gt', 45, false), jump('civet', 30, true)];
    test('jumps fly and land kindly', j.every(k => k.landed && k.air > 0.35 && k.air < 3 && k.tilt < 0.35 && k.sink > -0.35 && k.keep > 0.95 && k.still < 0.3), j.map(k => `${k.air.toFixed(2)} s, ${k.top.toFixed(1)} m, tilt ${(k.tilt * 57).toFixed(0)}°`).join(' | '));
  }
  // straight on: no pull, no shake; and at rest nothing moves
  {
    const car = make('gt', 3, {}), inp = idle(); inp.gas = 1;
    for (let t = 0; t < 8; t += dt) Car.step(car, inp, dt, env);
    const drift = Math.abs(car.x - 1100);
    const rest = make('pip', 0, {}); for (let t = 0; t < 5; t += dt) Car.step(rest, idle(), dt, env);
    const hill = make('ox', 0, {}, { x: -400, z: -620, y: 0 }); hill.y = ground.City.ground(ground.city, -400, -620).y;
    for (let t = 0; t < 5; t += dt) Car.step(hill, idle(), dt, env);
    test('runs straight; stands still, also on a slope', drift < 0.01 && Math.abs(rest.y) < 0.01 && Math.hypot(rest.x - 1100, rest.z + 1450) < 0.01 && Math.hypot(hill.x + 400, hill.z + 620) < 0.6, `rest y ${rest.y.toFixed(4)}, slope ${Math.hypot(hill.x + 400, hill.z + 620).toFixed(2)} m`);
  }
  // gears with a gas pedal that is pressed and let go: no hunting
  {
    let worst = 0;
    for (const id of ids) {
      const car = make(id, 0, {}), inp = idle(); let n = 0, back = 0, last = 0;
      const off = Events.on('shift', e => { n++; if (last && e.up !== last.up && last.t > car.dist / 1e9 && now - last.t < 1) back++; last = { up: e.up, t: now }; });
      let now = 0;
      for (; now < 60; now += dt) { const want = 22 + 12 * Math.sin(now * 0.25); inp.gas = car.speed < want ? 1 : 0; Car.step(car, inp, dt, env); wrap(car); }
      off(); worst = Math.max(worst, back);
    }
    test('no gear hunting at changing speed', worst <= 1, `${worst} quick changes there and back in 60 s`);
  }
  // surfaces: how much is lost on each, plain and dirt tyres
  {
    const row = kind => ground.spots.patches.map(([name, x]) => { const b = make('zest', 3, {}, { x, z: 260, speed: 27.8 }, Object.assign({}, FULL, { tyres: kind })), i = idle(); i.brake = 1; for (let t = 0; t < 9 && b.speed > 0.3; t += dt) Car.step(b, i, dt, env); return `${name} ${(b.z - 260).toFixed(0)}`; });
    console.log('     100-0 in m, road tyres: ' + row('road').join(', ')); console.log('     100-0 in m, dirt tyres: ' + row('dirt').join(', '));
  }
  // cars against cars
  {
    const p = make('pip', 0, {}, { x: 0, z: 1000, speed: 30 }), o = make('ox', 0, {}, { x: 0.6, z: 1012, speed: 10 }), list = [p, o], i1 = idle(), i2 = idle(); i1.gas = 1; i2.gas = 0.3;
    let deep = 0;
    for (let t = 0; t < 4; t += dt) { Car.step(p, i1, dt, env); Car.step(o, i2, dt, env); Cars.collide(list); const dx = p.x - o.x, dz = p.z - o.z; if (Math.abs(dx) < 1 && Math.abs(dz) < 2) deep++; }
    test('a car hits a car: both go on, none inside the other', deep === 0 && Number.isFinite(p.x + o.x) && p.speed > 3 && o.speed > 8, `${kmh(p.speed).toFixed(0)} and ${kmh(o.speed).toFixed(0)} km/h`);
  }
  // cost of a step
  {
    const time = (simple, bot) => {
      const p = ground.loop, step = simple ? PHYS.dtSimple : dt, car = make('k2', 2, { simple }, { x: p[1].x, z: p[1].z, a: Math.PI / 2 }), d = Driver.create({ path: p, skill: 0.8, seed: 1 }), n = 60000;
      const run = k => { let sim = 0; for (let i = 0; i < k; i += 50) { const inp = Driver.input(d, car, env); const t0 = process.hrtime.bigint(); for (let j = 0; j < 50; j++) { if (bot) Driver.input(d, car, env); Car.step(car, inp, step, env); if (!bot && j % 2) Driver.input(d, car, env); } sim += Number(process.hrtime.bigint() - t0); } return sim / k / 1000; };
      run(20000); let best = 1e9; for (let i = 0; i < 8 && (i < 3 || best > (simple ? 10 : 25)); i++) best = Math.min(best, run(n / 3)); return best;      // a busy machine: the quickest third counts
    };
    const full = time(false, true), simple = time(true, true);
    test('a step is cheap (with the bot)', full < 25 && simple < 10, `player ${full.toFixed(1)} µs, simple ${simple.toFixed(1)} µs`);
  }
}

if (all || has('--bots')) {
  const times = [];
  for (const id of ids) {
    const r = [0, 0.5, 1].map(s => lap(id, 0, s)), f = lap(id, 3, 1, { kind: FULL }), spread = r[0].t / r[2].t - 1;
    times.push(spread);
    console.log(`     ${id.padEnd(8)} lap of ${(r[0].length / 1000).toFixed(1)} km: skill 0 ${r[0].t.toFixed(1)} s, 0.5 ${r[1].t.toFixed(1)} s, 1 ${r[2].t.toFixed(1)} s (+${(spread * 100).toFixed(0)} %) · level 3 ${f.t.toFixed(1)} s · hits ${[...r, f].map(x => x.hits).join('/')} · off the road ${[...r, f].map(x => x.out.toFixed(1)).join('/')} s`);
    if (![...r, f].every(x => x.ok)) test(`${id}: finishes the loop`, false, [...r, f].map(x => `${x.s.toFixed(0)} m`).join(', '));
    if ([...r, f].some(x => x.hard > 6 || x.hits > 3)) test(`${id}: keeps off the walls`, false, [...r, f].map(x => `${x.hits} hits, hardest ${x.hard.toFixed(1)}`).join(' | '));
  }
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  test('skill 0 to 1 changes lap times by 15–20 %', mean > 0.14 && mean < 0.21, `mean ${(mean * 100).toFixed(1)} %`);
  const rain = lap('gt', 1, 0.7, { wet: 1 }), full = lap('civet', 1, 0.8, { simple: false, step: dt }), turned = lap('regent', 0, 0.5, { turned: true });
  test('bots finish in the rain, with the full step and when turned round', rain.ok && full.ok && turned.ok, `${rain.t.toFixed(0)} s, ${full.t.toFixed(0)} s, ${turned.t.toFixed(0)} s`);
  // a field of eight on one road, two slow ones in front, one parked across the way
  {
    const p = ground.loop, cars = [], bots = [], n = 8;
    for (let i = 0; i < n; i++) {
      const q = p[3 + (n - i) * 2], w = p[4 + (n - i) * 2], a = Math.atan2(w.x - q.x, w.z - q.z), side = i % 2 ? 2.6 : -2.6;
      cars.push(make(ids[i % ids.length], i < 2 ? 0 : 1, { simple: true }, { x: q.x - Math.cos(a) * side, y: q.y, z: q.z + Math.sin(a) * side, a }));
      bots.push(Driver.create({ path: p, skill: i < 2 ? 0 : 0.6 + i * 0.05, seed: i + 1, style: { brave: i / 8, clean: 1 - i / 8, dirty: i / 8 } }));
    }
    const park = make('dray', 0, { simple: true }, { x: p[60].x, y: p[60].y, z: p[60].z, a: 0.4 }); cars.push(park);
    const e2 = { city: ground.city, wet: 0, others: cars }, st = PHYS.dtSimple; let t = 0, hits = 0, passes = 0, stop = idle(); stop.hand = true;
    const off = Events.on('hit', e => { if (e.kind === 'car') hits++; }), order = () => bots.map((d, i) => i).sort((x, y) => bots[y].s - bots[x].s).join('');
    let was = order();
    const done = bots.map(() => 0);
    while (t < 420 && done.some(x => !x)) { for (let i = 0; i < n; i++) { Car.step(cars[i], Driver.input(bots[i], cars[i], e2), st, e2); if (!done[i] && bots[i].s > bots[i].length * 2) done[i] = t; } Car.step(park, stop, st, e2); Cars.collide(cars); t += st; const o = order(); if (o !== was) { passes++; was = o; } }
    off();
    test('a field of 8 finishes two laps, passes and gets round a parked car', done.every(x => x > 0), `${done.map(x => x.toFixed(0)).join(' ')} s, ${passes} changes of order, ${hits} touches`);
  }
}
console.log(failed ? `feel: ${failed} FAILED` : 'feel: all passed');
process.exit(failed ? 1 : 0);
