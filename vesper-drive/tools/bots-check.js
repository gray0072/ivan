'use strict';

// Vesper Drive — how the bots drive: more skill is never slower, a car that was turned round is soon on its way, and rivals leave the player room.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/bots-check.js       all three parts in 2 processes, about 40 s
//   … --only skills|touch|turn     one part        … --rows      every race, not only the bad ones
//   … --race <id>                  only this race  … --seeds 2   more fields for the touches, more places for the turns
//   VD_ROOT=<folder>               the game in another folder (an older copy, to compare)
//   skills   every race alone, in a car of its middle and of its upper rating, with skill 0.3, 0.6 and 1: no step up may cost more than SLACK of the time (in a drift event: unless it brings points)
//   touch    races with a field and a player of skill 0.6 who looks at nobody and changes his lane every 3 to 7 s: touches of a rival with the player, and how many of them pushed him on a straight
//   turn     a bot put across the road, against its way or against a wall in traffic: s until it goes the right way again
const path = require('path'), { fork } = require('child_process');
const ROOT = process.env.VD_ROOT ? path.resolve(process.env.VD_ROOT) : path.resolve(__dirname, '..'), L = require(path.join(ROOT, 'tools/lib.js'));
const args = process.argv.slice(2), has = (a) => args.includes(a), val = (a, d) => (has(a) ? args[args.indexOf(a) + 1] : d);
const SKILLS = [0.3, 0.6, 1], SLACK = 0.004, TURN = 6, SEEDS = +val('--seeds', 1);

function make() {
  const G = L.load(), { Build, City, World, Car, Cars, PHYS, Race, Utils } = G, city = City.compile(G.CITY), all = [];
  for (const id of ['pip', 'civet', 'regent', 'zest', 'ox', 'k2', 'gt']) for (let l = 0; l < 4; l++) { const b = Build.level(id, l); all.push({ b, r: Build.stats(b).rating }); }
  const near = (r) => all.reduce((a, b) => (Math.abs(b.r - r) < Math.abs(a.r - r) ? b : a)).b, rate = (d, k) => d.rating[0] + (Math.min(d.rating[1], 880) - d.rating[0]) * k;
  const open = (def, b, seed, difficulty) => { const w = World.create({ city, seed, difficulty, save: { cars: [b], hour: def.night === false ? 12 : 22 } }); w._plan = [{ from: 0, kind: 'clear' }]; w._planDay = w.clock.day; w.weather.kind = 'clear'; w.weather.wet = w.env.wet = 0; return w; };
  // the race alone against the clock
  const alone = (def, k, skill) => {
    const d = Object.assign({}, def, { kind: def.kind === 'drift' ? 'drift' : 'trial', par: [1, 2, 3], laps: def.laps === 0 ? 0 : Math.max(1, def.laps || 1), hours: undefined, night: null }); if (def.kind === 'duel' && Race.loops(def)) d.laps = 1;
    const w = open(def, near(rate(def, k)), 3, 'hard'), race = World.startRace(w, d, { rivals: [] }); World.autopilot(w, skill); let i = 0, hard = 0; const off = G.Events.on('hit', (e) => { if (e.force > 4) hard++; });
    while (race.state !== 'done' && i++ < 120 * 500) World.step(w, null, PHYS.dt); off(); const r = { time: race.result ? race.result.time : 500, back: race.resets, hits: hard, score: race.result ? race.result.score : 0, over: race.state === 'done' }; World.endRace(w); return r;
  };
  const touch = (def, seed, level) => {
    const w = open(def, near(rate(def, 0.5)), 20 + seed, level), out = { n: 0, side: 0, push: 0, rivals: 0, hard: 0, place: 0, time: 0 }; let run = true, mark = new Map(), t = 0;
    const race = World.startRace(w, def, {}), me = w.player.car; World.autopilot(w, 0.6);
    const drive = w.auto.input, env = { others: [] }, rnd = Utils.rng(seed * 77 + Utils.hashText(def.id)); let next = 6; w.auto.input = (car, e, r) => { env.city = e.city; env.wet = e.wet; env.dark = e.dark; const d = w.auto.driver; if (race.t > next) { next = race.t + 3 + rnd() * 4; d.offWant = (rnd() * 2 - 1) * 3.2; } return drive(car, env, r); };      // he looks at nobody and changes his lane when he likes
    const pair = Cars.pair; Cars.pair = function (p, q, dx, dz) {
      const mine = p === me || q === me, a = p.vx, b = p.vz, c = q.vx, d = q.vz, ax = me.vx, az = me.vz, k = pair.call(this, p, q, dx, dz); if (!k || !run || (!w.rivals.includes(p) && p !== me) || (!w.rivals.includes(q) && q !== me)) return k;
      const key = p.id === undefined ? w.rivals.indexOf(p) * 9 + w.rivals.indexOf(q) : 0, last = mark.get(key) || -9; mark.set(key, t); const f = Math.hypot(p.vx - a, p.vz - b) + Math.hypot(q.vx - c, q.vz - d);
      if (mine) { out.v = Math.hypot(me.vx - ax, me.vz - az); const rx = -Math.cos(me.a), rz = Math.sin(me.a), side = Math.abs((me.vx - ax) * rx + (me.vz - az) * rz); out.jolt = (out.jolt || 0) + side; }
      if (t - last > 1) { if (mine) { out.n++; const o = p === me ? q : p, f1 = (o.x - me.x) * Math.sin(me.a) + (o.z - me.z) * Math.cos(me.a); if (f1 < -me.hl) out.behind = (out.behind || 0) + 1; if (Math.abs(f1) < me.hl) { out.side++; if (Math.abs(me.w) < 0.12) out.push++; } } else out.rivals++; if (f > 5) out.hard++; } return k;
    };
    while (race.state !== 'done' && t < 420) { World.step(w, null, PHYS.dt); t += PHYS.dt; run = race.state === 'run'; } Cars.pair = pair; out.place = race.result ? race.result.place : 0; out.time = race.result ? race.result.time : 420; World.endRace(w); return out;
  };
  // put wrong way round at many places of a race
  const turn = (def, seed) => {
    const w = open(def, near(rate(def, 0.5)), seed, 'medium'), d = Object.assign({}, def, { kind: 'trial', par: [1, 2, 3], hours: undefined, night: null }), race = World.startRace(w, d, { rivals: [] }), me = w.player.car, out = [], rnd = Utils.rng(seed * 31 + 7); World.autopilot(w, 0.3 + 0.7 * rnd()); while (race.state !== 'run') World.step(w, null, PHYS.dt);
    for (let k = 0; k < 6; k++) {
      const s = race.line + 60 + rnd() * (race.length - 240), p = Race.at(race, s, (rnd() - 0.5) * 6), how = k % 3, a = p.a + [Math.PI, Math.PI / 2, -Math.PI / 2][how] + (rnd() - 0.5); const c = race.me;
      Car.place(me, { x: p.x, y: p.y, z: p.z, a, speed: [0, 12, 6][k % 3] }); if (how === 2) { me.vx = me.vz = 0; } c.i = p.i; c.dist = c.best = s; c.along = s % race.length; c.gate = race.gates.findIndex((g) => g.s > s); if (c.gate < 0) c.gate = race.gates.length - 1; w.auto.driver.i = -1; w.auto.driver.back = w.auto.driver.still = 0; w.auto.driver.far = -1e9; w.auto.driver.lost = 0; const back = race.resets;
      let t = 0, good = 0; while (t < 14 && good < 0.6) { World.step(w, null, PHYS.dt); t += PHYS.dt; good = c.way > 3 && c.look > 0.7 ? good + PHYS.dt : 0; if (race.state !== 'run') break; }
      if (race.state !== 'run') break; out.push({ s: Math.round(s), how: ['against', 'across, rolling', 'across'][how], t: t - 0.6, reset: race.resets > back });
    }
    World.endRace(w); return out;
  };
  return { G, alone, touch, turn };
}

if (process.send) {
  const K = make(); process.on('message', (j) => { if (!j) process.exit(0); const def = K.G.RACES.find((r) => r.id === j.id); let r; try { r = j.what === 'skills' ? K.alone(def, j.k, j.skill) : j.what === 'touch' ? K.touch(def, j.seed, j.level) : K.turn(def, j.seed); } catch (e) { r = { error: e.stack }; } process.send({ j, r }); }); process.send({});
} else {
  const RACES = L.load().RACES, t0 = Date.now(), jobs = [], res = [], only = val('--only', null), one = val('--race', null), rows = has('--rows'), use = RACES.filter((r) => !one || r.id === one);
  if (!only || only === 'skills') for (const d of use) for (const k of [0.5, 1]) for (const skill of SKILLS) jobs.push({ what: 'skills', id: d.id, k, skill });
  if (!only || only === 'touch') use.filter((d) => ['circuit', 'sprint', 'duel'].includes(d.kind)).forEach((d, i) => { for (let seed = 0; seed < SEEDS; seed++) for (const level of only || SEEDS > 1 ? ['easy', 'medium', 'hard'] : [['easy', 'medium', 'hard'][i % 3]]) jobs.push({ what: 'touch', id: d.id, seed, level }); });
  if (!only || only === 'turn') use.filter((d) => d.kind !== 'drag').forEach((d) => { for (let k = 0; k < SEEDS; k++) jobs.push({ what: 'turn', id: d.id, seed: RACES.indexOf(d) + 1 + k * 100 }); });
  let left = jobs.length; const kids = [0, 1].map(() => { const k = fork(__filename, args, { env: process.env }); k.on('message', (m) => { if (m.j) { res.push(m); left--; } if (jobs.length) k.send(jobs.shift()); else { k.send(0); if (!left) { left = -1; done(); } } }); return k; }); void kids;
  function done() {
    let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); }, of = (w) => res.filter((m) => m.j.what === w), err = res.filter((m) => m.r.error); for (const m of err) say(false, m.j.id + ': ' + m.r.error);
    if (!only || only === 'skills') { let n = 0, slow = 0, back = 0; for (const d of use) for (const k of [0.5, 1]) { const l = SKILLS.map((s) => (of('skills').find((m) => m.j.id === d.id && m.j.k === k && m.j.skill === s) || {}).r); if (l.some((r) => !r || r.error)) continue; n++; back += l.reduce((a, r) => a + r.back, 0); const wrong = l.some((r, i) => i && r.time > l[i - 1].time * (1 + SLACK) && !(d.kind === 'drift' && r.score > l[i - 1].score)) || l.some((r) => !r.over || r.back); if (wrong) slow++; if (wrong || rows) console.log(`     ${wrong ? 'slower ' : '       '}${d.id.padEnd(22)} ${k === 1 ? 'upper ' : 'middle'} car: ${l.map((r, i) => `${SKILLS[i]}: ${r.time.toFixed(1)} s${r.back ? ', put back ' + r.back : ''}${r.hits ? ', walls ' + r.hits : ''}${d.kind === 'drift' ? ', points ' + r.score : ''}`).join('   ')}`); } say(!slow, `more skill is never slower: ${n - slow} of ${n} pairs of race and car, put back ${back}`); }
    if (!only || only === 'touch') for (const level of ['easy', 'medium', 'hard']) { const l = of('touch').filter((m) => m.j.level === level && !m.r.error); if (!l.length) continue; const sum = (k) => l.reduce((a, m) => a + (m.r[k] || 0), 0) / l.length; if (rows) for (const m of l) console.log(`     ${m.j.id.padEnd(22)} ${level} touches ${m.r.n}, beside ${m.r.side}, on a straight ${m.r.push}, place ${m.r.place}`); say(sum('push') <= 0.5 && sum('behind') <= 1, `${level.padEnd(6)} ${l.length} races: ${sum('n').toFixed(1)} touches with the player a race, ${sum('behind').toFixed(1)} from behind, ${sum('side').toFixed(1)} side by side, ${sum('push').toFixed(1)} on a straight; ${sum('rivals').toFixed(1)} between rivals; pushed sideways ${sum('jolt').toFixed(1)} m/s in all; hard ${sum('hard').toFixed(1)}; mean place ${sum('place').toFixed(1)}`); }
    if (!only || only === 'turn') { const l = of('turn').flatMap((m) => (m.r.error ? [] : m.r.map((r) => ({ ...r, id: m.j.id })))), late = l.filter((r) => r.t > TURN || r.reset), t = l.map((r) => r.t).sort((a, b) => a - b); if (l.length) { for (const r of late.slice(0, rows ? 99 : 12)) console.log(`     ${r.id} at ${r.s} m, ${r.how}: ${r.t.toFixed(1)} s${r.reset ? ', put back' : ''}`); say(!late.length, `turned round: ${l.length} times, half of them within ${t[t.length >> 1].toFixed(1)} s, the slowest ${t[t.length - 1].toFixed(1)} s; ${late.length} over ${TURN} s or put back`); } }
    console.log(`bots-check: ${bad ? bad + ' FAILED' : 'OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
  }
}
