'use strict';

// Vesper Drive — bots drive every race and the free city, and the clock, the tide, the weather and the rewind are tested.
//   bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/races-check.js        about a minute, in 2 processes
//   … --full              every race at skill 0.3, 0.6 and 0.9 with the full field (some minutes)
//   … --race <id> [--skill 0.6] [--level medium] [--log]    one race, with a line every 5 s and all events
//   … --par               times and points of the trials and drifts at the three skills, for data/races.js
//   … --only races|free|clock   one part
// Checked: every car finishes; nobody stands still longer than 5 s; the player's time lies in the wanted range; places change; no NaN;
// traffic cars do not overlap; the cost of a step; the tide road opens for a third of the day; rewind is exact; the same seed runs the same.
const path = require('path'), { fork } = require('child_process'), L = require('./lib.js');
const args = process.argv.slice(2), has = (a) => args.includes(a), val = (a, d) => (has(a) ? args[args.indexOf(a) + 1] : d);
const WANT = { circuit: [60, 255], sprint: [55, 255], drift: [55, 255], trial: [55, 255], chase: [55, 255], duel: [20, 305], drag: [18, 60] };   // s; a bot of skill 0.3 may take a tenth longer
const SKILLS = [0.3, 0.6, 0.9];

function sim() {
  const G = L.load(), city = G.City.compile(G.CITY); G.city = city; G.log = [];
  G.build = (def, skill) => { const want = def.rating[0] + (Math.min(def.rating[1], 850) - def.rating[0]) * 0.4; let best = null, d = 1e9; for (const id of ['civet', 'regent', 'zest', 'ox', 'k2', 'gt']) for (let l = 0; l < 4; l++) { const b = G.Build.level(id, l), r = Math.abs(G.Build.stats(b).rating - want); if (r < d) { d = r; best = b; } } return best; };
  return G;
}

// one race with a bot in the player's car
function run(G, def, skill, { level = 'medium', seed = 5, log = false } = {}) {
  const { World, PHYS, Events } = G, world = World.create({ city: G.city, seed, difficulty: level, save: { cars: [G.build(def)], hour: def.night ? 22 : 12 } });
  world.weather.kind = 'clear'; world.weather.wet = 0;
  if (def.tide) { world.clock.hour = 9; world._plan = [{ from: 0, kind: 'clear' }]; world._planDay = 1; World.tide(world, true); }
  const off = log ? Events.on('*', ({ name, data }) => { if (['shift', 'nitro', 'driftStart', 'driftEnd', 'land'].includes(name) || (name === 'hit' && data.force < 3)) return; const who = data.car ? (data.car === world.player.car ? 'me' : data.car.name || 'traffic') : ''; console.log(`   ${world.race ? world.race.t.toFixed(1) : ''} ${name} ${who} ${JSON.stringify(data, (k, v) => (k === 'car' || k === 'other' ? undefined : typeof v === 'number' ? +v.toFixed(2) : v))}`); }) : null;
  const race = World.startRace(world, def, {}); World.autopilot(world, skill);
  const seen = new Set(), still = new Map(), out = { id: def.id, kind: def.kind, skill, length: race.length * race.laps, stuck: 0, who: null, back: 0, nan: false, places: 0, hits: 0, finished: 0, cars: race.cars.length };
  let steps = 0, tail = 0, order = '';
  while (steps < 120 * 420) {
    World.step(world, null, PHYS.dt); steps++;
    if (steps % 60 === 0) {
      for (const c of race.cars) {
        if (!isFinite(c.car.x + c.car.z + c.car.y + c.dist)) out.nan = true;
        if (race.state !== 'run' || c.done || c.retired) { still.delete(c); continue; }
        const s = still.get(c); if (!s || Math.hypot(c.car.x - s.x, c.car.z - s.z) > 3) still.set(c, { x: c.car.x, z: c.car.z, t: race.t }); else if (race.t - s.t > out.stuck) { out.stuck = race.t - s.t; out.who = c.name; out.where = Math.round(c.dist); }
      }
      const o = race.order.map((c) => c.slot).join(''); if (race.state === 'run' && race.t > 4 && order && o !== order) out.places++; order = o;
      if (log && steps % 600 === 0) console.log(`${race.state} ${race.t.toFixed(0)} s  ` + race.order.map((c) => `${c.name === 'You' ? 'ME' : c.name.replace('Driver ', '#')} ${c.dist.toFixed(0)} m ${(c.car.speed * 3.6).toFixed(0)}${c.off > 0.5 ? ' off ' + c.off.toFixed(0) : ''}${c.done ? ' done' : ''}`).join(' | ') + (race.kind === 'drift' ? ` points ${race.me.score.toFixed(0)}+${race.me.chain.toFixed(0)}` : ''));
    }
    if (race.state === 'done') { tail++; if (race.cars.every((c) => c.done || c.retired) || tail > 120 * 40 || race.kind === 'chase' || race.kind === 'duel') break; for (const c of race.cars) if (!c.done && !c.retired) { G.Race.track(race, c); if (c.dist >= race.goal) { c.done = true; c.real = race.t + tail / 120; } else G.Race.care(race, c, world, 1 / 120); } }
  }
  const r = race.result || { time: race.t, place: 0, score: 0, cars: [] };
  Object.assign(out, { time: r.time, place: r.place, of: r.of, score: r.score, back: race.resets, hits: r.hits, over: race.state === 'done', finished: race.cars.filter((c) => c.done).length, last: Math.max(0, ...r.cars.map((c) => c.time || 0)), car: race.me.car.build.car, first: r.cars[0] && r.cars[0].time, good: r.good, best: r.best });
  if (off) off(); World.endRace(world); return out;
}

function overlap(p, q) {
  const lp = p.hl - p.hw, lq = q.hl - q.hw; let m = 1e9;
  for (let u = -1; u <= 1; u += 0.25) for (let v = -1; v <= 1; v += 0.25) m = Math.min(m, Math.hypot(p.x + Math.sin(p.a) * lp * u - q.x - Math.sin(q.a) * lq * v, p.z + Math.cos(p.a) * lp * u - q.z - Math.cos(q.a) * lq * v));
  return m < p.hw + q.hw - 0.12;
}
// free driving with traffic; `minutes` in each part, a bot at the wheel
function free(G, minutes, seed) {
  const { World, PHYS } = G, world = World.create({ city: G.city, seed, save: { cars: [G.Build.level('zest', 1)], hour: 15 } }); World.autopilot(world, 0.5);
  let nan = 0, over = 0, most = 0, sum = 0, pop = 0, spent = 0, worst = 0, knocks = 0, resets = 0, dist = 0, where = '';
  const off = [G.Events.on('putBack', () => resets++)], known = new Map(), N = minutes * 60 * 120;
  for (let i = 0; i < N; i++) {
    const t = performance.now(); World.step(world, null, PHYS.dt); const e = performance.now() - t; spent += e; if (e > worst) worst = e;
    if (i % 12) continue; const me = world.player.car, T = world.traffic; dist += Math.abs(me.speed) * 0.1; if (!isFinite(me.x + me.y + me.z + me.vx + me.w)) nan++;
    most = Math.max(most, T.length); sum += T.length; const now = new Set(T.map((c) => c.id));
    for (const c of T) { if (!isFinite(c.x + c.z + c.a + c.speed)) nan++; if (!known.has(c.id)) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < 90 || (d < 230 && G.Traffic.inView(world, c.x, c.z, d))) pop++; } else if (c.state === 'loose' && known.get(c.id).s !== 'loose') knocks++; known.set(c.id, { s: c.state, x: c.x, z: c.z }); }
    for (const [id, k] of known) if (!now.has(id)) { const d = Math.hypot(k.x - me.x, k.z - me.z); if (d < 90 || (d < 230 && G.Traffic.inView(world, k.x, k.z, d))) pop++; known.delete(id); }
    for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) { const p = T[a], q = T[b]; if (p.state !== 'drive' || q.state !== 'drive' || Math.abs(p.x - q.x) > 14 || Math.abs(p.z - q.z) > 14 || Math.abs(p.y - q.y) > 2.5) continue; if (overlap(p, q)) { over++; if (!where) where = `${G.city.roads[p.road].id} / ${G.city.roads[q.road].id} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`; } }
  }
  for (const f of off) f(); return { minutes, km: dist / 1000, nan, over, where, most, mean: sum / (N / 12), pop, step: spent / N, worst, knocks, resets };
}

function clock(G) {
  const { World, PHYS, City, Car, Traffic, Events, WORLD } = G, res = [], ok = (name, good, more = '') => res.push([!!good, name, more]);
  // the tide over 60 days
  let open = 0, n = 0, wrong = 0; for (let h = 0; h < 24 * 60; h += 0.1) { n++; if (World.tideAt(1, h) < WORLD.tide.open) open++; } ok('the Low Road is open a third of the time', Math.abs(open / n - 1 / 3) < 0.02, `${(open / n * 100).toFixed(1)} %`);
  const w = World.create({ city: G.city, seed: 3, save: { hour: 6 } }); let flips = 0; for (let h = 6; h < 23.9; h += 0.05) { w.clock.hour = h; const was = w.tide.open, next = w.tide.next; World.tide(w, true); if (w.tide.open !== was) { flips++; if (h > 6.1 && next > 0.06) wrong++; } } ok('the hours until the next change are right', flips >= 2 && !wrong, `${flips} changes`);
  // a minute is an hour; events
  const v = World.create({ city: G.city, seed: 3, save: { hour: 23.5, day: 4 } }), hours = [], tides = []; const a = Events.on('hour', (e) => hours.push(e.hour)), b = Events.on('tide', (e) => tides.push(e.state)); const input = { steer: 0, gas: 0, brake: 0 };
  for (let i = 0; i < 120 * 60 * 2; i++) World.step(v, input, PHYS.dt); a(); ok('a minute is an hour, midnight a new day', hours.join() === '0,1' && v.clock.day === 5, `hours ${hours}, day ${v.clock.day}`);
  v.clock.hour = 9; World.tide(v, true); tides.length = 0; for (let h = 0; h < 13; h += 0.02) { v.clock.hour = (v.clock.hour + 0.02); if (v.clock.hour >= 24) { v.clock.hour -= 24; v.clock.day++; } World.tide(v, false); } b(); ok('the tide warns before the road closes', tides.join().includes('warn,closed'), tides.join(' '));
  const kinds = {}; for (let d = 1; d < 400; d++) for (const p of World.weatherPlan(7, d)) kinds[p.kind] = (kinds[p.kind] || 0) + 1; ok('all kinds of weather come', Object.keys(kinds).length === 4, Object.entries(kinds).map(([k, x]) => `${k} ${x}`).join(', '));
  // rewind: exact, and the same way again
  const def = G.RACES.find((r) => r.kind === 'circuit'), x = World.create({ city: G.city, seed: 9, save: { cars: [G.build(def)] } }); World.startRace(x, def); World.autopilot(x, 0.6); const keep = new Map();
  for (let i = 0; i < 120 * 25; i++) { World.step(x, null, PHYS.dt); keep.set(Math.round(x.t * 120), [x.player.car, ...x.rivals].map((c) => [c.x, c.z, c.a, c.speed, c.nitro]).flat().join()); if (x.t < 0) break; }
  const t0 = x.t, left = x.race.rewinds, back = World.rewind(x, 4), is = [x.player.car, ...x.rivals].map((c) => [c.x, c.z, c.a, c.speed, c.nitro]).flat().join(); ok('rewind goes back and is exact', back >= 4 && back < 4.4 && keep.get(Math.round(x.t * 120)) === is && x.race.rewinds === left - 1, `${back.toFixed(2)} s of ${t0.toFixed(1)}`);
  for (let i = 0; i < 120 * 5; i++) World.step(x, null, PHYS.dt); ok('it drives on after the rewind', isFinite(x.player.car.x) && x.race.me.dist > 0); while (World.rewind(x, 2)); ok('rewinds run out', x.race.rewinds === 0); World.endRace(x);
  // reset: from the bay and from a roof
  const y = World.create({ city: G.city, seed: 9 }), c = y.player.car; World.skip(y, 3.1); Car.place(c, { x: -700, y: -2, z: 1500, a: 0 }); for (let i = 0; i < 120 * 4; i++) World.step(y, { steer: 0, gas: 1, brake: 0 }, PHYS.dt); ok('out of the deep water onto a road', c.road >= 0 && c.water < 0.3 && !G.city.roads[c.road].closed, `road ${c.road >= 0 ? G.city.roads[c.road].name : 'none'}`);
  // places
  const got = []; const e1 = Events.on('at', (e) => got.push(e.id)), e2 = Events.on('leave', (e) => got.push('-' + e.id)); const p = G.city.places.find((q) => q.type === 'shop'); Car.place(c, p); for (let i = 0; i < 60; i++) World.step(y, input, PHYS.dt); Car.place(c, { ...p, x: p.x + 20 }); for (let i = 0; i < 60; i++) World.step(y, input, PHYS.dt); e1(); e2(); ok('at and leave of a place', got.join() === `${p.id},-${p.id}`, got.join(' '));
  // the sea waits for a race on the Low Road
  const s = World.create({ city: G.city, seed: 4, save: { hour: WORLD.tide.first } }), shut = !s.tide.open; World.startRace(s, G.RACES.find((r) => r.tide)); for (let i = 0; i < 240; i++) World.step(s, input, PHYS.dt); const low = G.city.roads.filter((r) => r.closed === 'tide'), deep = () => Math.max(...low.flatMap((r) => r.pts.map((q) => City.ground(G.city, q.x, q.z, q.y).water))), kept = s.tide.open, dry = deep(); World.endRace(s); const wet = deep(); ok('the tide waits for a race on the Low Road', shut && kept && !s.tide.open && dry < 0.05 && wet > 1.5, `water ${dry.toFixed(1)} m in the race, ${wet.toFixed(1)} m after it`);
  // a duel from the street, and the signals are the same for all
  const z = World.create({ city: G.city, seed: 21, save: { cars: [G.Build.level('zest', 1)] } }); World.reset(z); World.duel(z, null); World.autopilot(z, 0.95); let k = 0; while (z.race.state !== 'done' && k++ < 120 * 320) World.step(z, null, PHYS.dt); ok('a duel in the free city ends', z.race.state === 'done' && z.race.result.time < 302, `${z.race.result ? z.race.result.time.toFixed(0) + ' s, place ' + z.race.result.place : ''}`); World.endRace(z);
  // the same seed, the same run
  const same = [0, 1].map(() => { const q = World.create({ city: G.city, seed: 77, save: { cars: [G.Build.level('civet', 1)] } }); World.autopilot(q, 0.7); for (let i = 0; i < 120 * 40; i++) World.step(q, null, PHYS.dt); return [q.player.car, ...q.traffic].map((o) => o.x.toFixed(9) + o.z.toFixed(9)).join(); }); ok('the same seed, the same run', same[0] === same[1]);
  return res;
}

// ---------- the parts, for one process or two ----------
if (process.send) {
  const G = sim(); process.on('message', (job) => { if (!job) process.exit(0); let r; try { r = job.free ? free(G, job.free, job.seed) : job.clock ? clock(G) : run(G, G.RACES.find((d) => d.id === job.id), job.skill, job); } catch (e) { r = { error: e.stack }; } process.send({ job, r }); }); process.send({ ready: true });
} else if (has('--race')) {
  const G = sim(), def = G.RACES.find((d) => d.id === val('--race')); if (!def) throw new Error('no such race');
  for (const s of has('--skill') ? [+val('--skill')] : SKILLS) console.log(line(run(G, def, s, { level: val('--level', 'medium'), log: has('--log'), seed: +val('--seed', 5) })));
} else main();

function line(r) { return `${r.id.padEnd(21)} ${r.kind.padEnd(7)} skill ${r.skill}  ${(r.length / 1000).toFixed(2)} km  ${r.time.toFixed(1).padStart(5)} s  place ${r.place}/${r.of}  last ${r.last.toFixed(0)} s  swaps ${r.places}  hits ${r.hits}  back ${r.back}  still ${r.stuck.toFixed(1)}${r.score ? '  points ' + r.score : ''}  ${r.car}`; }
function main() {
  const G = L.load(), t0 = Date.now(), jobs = [], only = val('--only', null), full = has('--full') || has('--par'), results = [];
  if (!only || only === 'free') jobs.push({ free: 5, seed: 11 }, { free: 5, seed: 12 }); if (!only || only === 'clock') jobs.push({ clock: true });
  // quick: each race once with the player at 0.6 among rivals from weak to strong, and the two others in turn; full: all three
  if (!only || only === 'races') G.RACES.forEach((d, i) => { if (has('--par') && !d.par) return; (full ? SKILLS : [SKILLS[i % 3]]).forEach((skill) => jobs.push({ id: d.id, skill, level: skill < 0.5 ? 'easy' : skill < 0.8 ? 'medium' : 'hard', w: 1 })); });
  let busy = 0; const kids = [0, 1].map(() => { const k = fork(__filename, ['--child'], { stdio: 'inherit' }); k.on('message', (m) => { if (m.job) { results.push(m); busy--; } if (jobs.length) { busy++; k.send(jobs.shift()); } else { k.send(0); if (!busy && !k.over) finish(); k.over = true; } }); return k; }); void kids; let told = false;
  function finish() {
    if (told) return; told = true; let failed = 0; const say = (good, text) => { if (!good) failed++; console.log(`${good ? 'ok  ' : 'FAIL'} ${text}`); }, order = new Map(G.RACES.map((d, i) => [d.id, i])), races = results.filter((m) => m.job.id).sort((a, b) => order.get(a.job.id) - order.get(b.job.id) || a.job.skill - b.job.skill);
    let swaps = 0, group = 0;
    for (const { job, r } of races) {
      if (r.error) { say(false, `${job.id}: ${r.error}`); continue; } const want = [WANT[r.kind][0], WANT[r.kind][1] * (r.skill < 0.5 ? 1.1 : 1)], bad = [];
      if (!r.over) bad.push('did not end'); if (r.nan) bad.push('NaN'); if (r.stuck > 5) bad.push(`${r.who} stood ${r.stuck.toFixed(0)} s at ${r.where} m`); if (r.time < want[0] || r.time > want[1]) bad.push(`time not in ${want.join('–')} s`);
      if (r.kind !== 'chase' && r.kind !== 'duel' && r.finished < r.cars) bad.push(`only ${r.finished} of ${r.cars} finished`); if (r.back > r.cars * 2) bad.push(`${r.back} put back`); if (r.kind === 'circuit' || r.kind === 'sprint') { group++; if (r.places) swaps++; }
      say(!bad.length, line(r) + (bad.length ? '  — ' + bad.join('; ') : ''));
    }
    if (group) say(swaps >= group * 0.8, `places change in ${swaps} of ${group} races with a field`);
    for (const { job, r } of results) {
      if (job.free) { if (r.error) { say(false, r.error); continue; } say(!r.nan && !r.over && !r.pop && r.step < 1.2, `free driving ${r.minutes} min, ${r.km.toFixed(1)} km: traffic ${r.mean.toFixed(0)} (most ${r.most}), overlaps ${r.over}${r.where ? ' (' + r.where + ')' : ''}, seen to appear or go ${r.pop}, knocked ${r.knocks}, put back ${r.resets}, ${r.step.toFixed(3)} ms a step (worst ${r.worst.toFixed(1)})`); }
      if (job.clock) { if (r.error) say(false, r.error); else for (const [good, name, more] of r) say(good, name + (more ? ': ' + more : '')); }
    }
    console.log(`${failed ? `races-check: ${failed} FAILED` : 'races-check: OK'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(failed ? 1 : 0);
  }
}
