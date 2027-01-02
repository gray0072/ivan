#!/usr/bin/env node
'use strict';

// Hill Courier — the balance table: for every delivery a fixed sample of machines that a player could own then AND that hold what the road asks for
// (`needs` in data/tracks/), with the upgrades of that time (L.upgradesAt), each driven once by the careful bot (sim/bot.js) on Medium.
//
// What changed in round 5: before, the machines had any open parts and no upgrades, and the share that passed fell from 99 % to 14 % over the game. That share was
// the difficulty: few shapes were good. Now a road SAYS what it asks for and nobody gets through without it, so of any machines 2 to 15 % pass, and the figure only
// repeats how rare the part is. What counts now is what comes after the question is answered:
//   - with the right part or shape 40 to 95 % of the machines pass: the rest of the machine still matters, but the answer is an answer, not the first half of a riddle;
//   - at least three clearly different shapes are among the good ones (or as many as the needs allow): the road asks for one thing, the player's own idea gives the rest;
//   - a good machine with one setting moved by one step still passes in half of the cases: one may improve a machine step by step, no pixel hunting;
//   - the mean of the regions falls slowly: the roads get harder, without a cliff;
//   - the third column: the same kind of machines, each with one need broken: 0 pass. A quick look with the careful driver; gate-check.js needs is the proof.
// The roads without needs (1 to 3, 15, 25) keep the goals of before. How many tries a person needs: child-check.js. One machine for all roads: gate-check.js owner.
//
// Prints per delivery: the three figures, what the good ones do (clean, in time, seconds, energy left), why the others fail, the best and worst shapes and parts.
// Usage: node hill-courier/tools/balance.js [--n 16] [--only valley-3,snow] [--diff easy|medium|hard] [--jobs 2, at most 4] [--builds] [--fresh]
//   --n       machines a road (16; --full: 60, for the figures of the spec), with them so many steps aside and a quarter of it with a broken need
//   --par     the time for the third star: the drives of 24 sensible machines (L.sensible) without an accident, and the par that 60 % of them keep
//   --choice  what the choice of the running gear, the engine, the shape and the wheels is worth: the same machines with each of them in
//             turn (so chance does not hide it), the best one, its lead over the second and over the worst; --m 20 machines (half of them for each shape)
//   --builds  also lists every machine with its result
// The results are kept in the temp folder under a hash of the sim's code and of the delivery: a delivery whose road has not
// changed costs nothing the second time. --fresh ignores them. A region takes about two minutes with one worker, all roads five times as long the first time.
// Exit code 1 when a goal is missed.

const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const L = require('./lib.js'), { load, drive, name } = L;

if (!isMainThread) {
  const G = load(), tracks = {};
  parentPort.on('message', (jobs) => {
    parentPort.postMessage(jobs.map(({ k, id, build, difficulty, seed, driver }) => {
      const def = G.Track.find(id), track = tracks[id] || (tracks[id] = G.Track.compile(def, 1));
      const r = drive(G, { track, build, cargo: def.cargo, difficulty, seed, driver, upgrades: L.upgradesAt(def.n), patience: 14 }), q = G.Sim.result(r);
      return { k, pass: q.delivered, stars: q.stars.filter(Boolean).length, clean: q.stars[1], quick: q.stars[2], cause: q.cause, x: q.causeX, time: q.time, energy: r.energy };
    }));
  });
  return;
}

const args = process.argv.slice(2), has = (f) => args.includes(f), opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const N = +opt('--n', has('--full') ? 60 : 16), only = opt('--only', null), difficulty = opt('--diff', 'medium'), JOBS = Math.min(4, +opt('--jobs', workerData ? 1 : 2));
const G = load(), list = G.Track.all().filter((d) => !only || only.split(',').some((k) => d.id === k || d.region === k));

const workers = Array.from({ length: JOBS }, () => new Worker(__filename));
function runAll(jobs) {
  return new Promise((done, fail) => {
    const out = new Array(jobs.length); let next = 0, left = jobs.length;
    jobs.forEach((j, k) => { j.k = k; });
    if (!left) return done(out);
    for (const w of workers) {
      w.removeAllListeners('message'); w.removeAllListeners('error'); w.on('error', fail);
      const give = () => { if (next < jobs.length) { w.postMessage(jobs.slice(next, next + 4)); next += 4; } };
      w.on('message', (res) => { for (const r of res) { out[r.k] = r; left--; } if (!left) done(out); else give(); });
      give();
    }
  });
}

// what earlier calls found out: one file per delivery and state of the code
const memos = L.store('balance', JSON.stringify(Array.from({ length: 33 }, (v, i) => L.upgradesAt(i + 1))) + drive + 14, has('--fresh'));
async function runKnown(d, builds, extra) {      // extra: another seed or driver for all of them
  const memo = memos.of(d), key = (b) => difficulty + ' ' + JSON.stringify(b) + (extra ? JSON.stringify(extra) : ''), seen = new Set(), todo = builds.filter((b) => { const q = key(b); if (memo[q] || seen.has(q)) return false; seen.add(q); return true; });
  const res = await runAll(todo.map((build) => Object.assign({ id: d.id, build, difficulty }, extra)));
  todo.forEach((b, i) => { delete res[i].k; memo[key(b)] = res[i]; });
  if (todo.length) memos.save(d);
  return builds.map((b) => memo[key(b)]);
}

// what a player would call another kind of machine: long or short, low or high, small or big wheels
const kindOf = (b) => (b.length <= 1 ? 'short' : b.length >= 3 ? 'long' : 'middle') + (b.clearance <= 1 ? ' low' : b.clearance >= 3 ? ' high' : '') + (b.wheelF + b.wheelR <= 2 ? ' small' : b.wheelF + b.wheelR >= 6 ? ' big' : '');
const share = (l, f = (r) => r.pass) => l.length ? l.filter(f).length / l.length : 0, pc = (v) => (Math.round(v * 100) + ' %').padStart(5);
const STEPS = [['length', 1], ['length', -1], ['clearance', 1], ['clearance', -1], ['wheelF', 1], ['wheelF', -1], ['wheelR', 1], ['wheelR', -1], ['bed', 1], ['bed', -1]];

// the drivers of the steadiness test: slower and quicker hands, more and less nerve
const DRIVERS = [{ every: 9 }, { every: 15 }, { every: 18, nerve: 0.95 }, { every: 12, nerve: 1.08 }, { every: 14, nerve: 0.92 }, { every: 11, nerve: 1.04 }];

// a body changed until it can be built, or null
const legal = (b, open) => { const c = Object.assign({}, b); for (let i = 0; i < 8 && G.Build.check(c).some((e) => e.reason === 'wheels'); i++) if (c.wheelF > c.wheelR) c.wheelF--; else c.wheelR--; for (const f of ['engineHigh', 'energyHigh']) if (G.Build.check(c).some((e) => e.reason === 'bed')) c[f] = false; return G.Build.check(c, open).length ? null : c; };
// body i with one part changed, and with it what must fit to it
function withPart(b, table, part, open, i) {
  const c = Object.assign({}, b, { [table]: part }), P = G.PARTS, other = table === 'engine' ? 'energy' : table === 'energy' ? 'engine' : null;
  if (other && P.engine[c.engine].fuel !== P.energy[c.energy].fuel) { const l = Object.keys(P[other]).filter((k) => open.includes(k) && P[other][k].fuel === P[table][part].fuel); if (!l.length) return null; c[other] = l[i % l.length]; }
  if (c.spare === c.gear) c.spare = null;
  return legal(c, open);
}
// the same machines with every gear, engine, shape and wheel size in turn
async function choice(d) {
  const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(5000 + d.n), M = +opt('--m', 20), bodies = L.buildsFor(G, d, M, rnd), of = (t) => Object.keys(G.PARTS[t]).filter((k) => open.includes(k));
  const sets = {
    gear: of('gear').map((gear) => [gear, (b, i) => withPart(b, 'gear', gear, open, i)]),
    engine: of('engine').map((engine) => [engine, (b, i) => withPart(b, 'engine', engine, open, i)]),
    gadget: of('gadget').concat(d.n > 5 ? [null] : []).map((gadget) => [gadget || 'none', (b, i) => withPart(b, 'gadget', gadget, open, i)]),
    shape: ['short', 'middle', 'long'].flatMap((l, a) => ['low', 'middle', 'high'].map((h, c) => [l + ' ' + h, (b, i) => Object.assign({}, b, { length: a === 1 ? 2 : a * 2 - (a ? i % 2 : 0) + (a ? 0 : i % 2), clearance: c === 1 ? 2 : c * 2 - (c ? (i >> 1) % 2 : 0) + (c ? 0 : (i >> 1) % 2) })])),
    wheels: [['small', 0], ['middle', 2], ['big', 3]].map(([k, w]) => [k, (b, i) => Object.assign({}, b, { wheelF: w + (w !== 2 ? i % 2 : 0), wheelR: w + (w !== 2 ? (i >> 1) % 2 : 0) })]),
  };
  const out = [];
  for (const set in sets) {
    if (sets[set].length < 2) continue;
    const res = [];
    for (const [k, make] of sets[set]) { const l = bodies.slice(0, set === 'shape' ? Math.ceil(M / 2) : M).map(make).map((b) => b && legal(b, open)).filter(Boolean), r = await runKnown(d, l), t = r.filter((q) => q.pass).map((q) => q.time).sort((a, b) => a - b); res.push([k, share(r), t[t.length >> 1] || 0]); }
    res.sort((a, b) => b[1] - a[1]);
    out.push(`     ${set.padEnd(6)} lead ${String(Math.round((res[0][1] - res[1][1]) * 100)).padStart(3)}, best to worst ${String(Math.round((res[0][1] - res[res.length - 1][1]) * 100)).padStart(3)}: ${res.map(([k, v, t]) => `${k} ${Math.round(v * 100)}${set === 'shape' ? '' : ' (' + t.toFixed(0) + ' s)'}`).join(', ')}`);
  }
  console.log(`${String(d.n).padStart(2)} ${d.name}\n${out.join('\n')}`);
}

// the time for the third star: sensible machines, the bot, no accident on the way; 60 % of them are in time
async function par(d) {
  const l = L.sensible(G, d, 24), r = (await runKnown(d, l)).filter((q) => q.pass), t = r.map((q) => q.time).sort((a, b) => a - b), want = t.length ? Math.round(t[Math.min(t.length - 1, Math.floor(t.length * 0.6))]) : 0;
  console.log(`${String(d.n).padStart(2)} ${d.name.padEnd(22)} ${r.length} of ${l.length} sensible machines arrive, ${t.length ? t[0].toFixed(0) + ' / ' + t[t.length >> 1].toFixed(0) + ' / ' + t[t.length - 1].toFixed(0) : '-'} s; par ${d.par}: ${pc(share(r, (q) => q.time <= d.par))} in time; 60 % at ${want} s, clean ${pc(share(r, (q) => q.clean))}`);
  return { ok: share(r, (q) => q.time <= d.par), want };
}

(async () => {
  let bad = 0; const goal = (cond, text) => { if (!cond) bad++; console.log((cond ? '  ok  ' : 'FAIL: ') + text); };
  if (has('--choice')) { for (const d of list) await choice(d); for (const w of workers) w.terminate(); return; }
  if (has('--par')) {
    for (const d of list) { const p = await par(d); if (p.ok < 0.45 || p.ok > 0.75) goal(false, `delivery ${d.n}: ${pc(p.ok)} in time (45 to 75 %)`); }
    for (const w of workers) w.terminate();
    console.log(bad ? `balance --par: ${bad} goals missed` : 'balance --par: OK'); process.exit(bad ? 1 : 0);
  }
  const rows = [];
  for (const d of list) {
    const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(1000 + d.n), keys = Object.keys(d.needs || {});
    const builds = L.buildsFor(G, d, N, rnd), res = await runKnown(d, builds), pass = builds.filter((b, i) => res[i].pass), kinds = {};
    // from the snow on some carry a spare gear and change it at the mailboxes
    builds.forEach((b, i) => { const q = kindOf(b), e = kinds[q] || (kinds[q] = [0, 0]); e[1]++; if (res[i].pass) e[0]++; });
    // one step aside from good machines, each time another setting; a step that breaks a need does not count
    const near = []; for (let i = 0, left = pass.length * 4; near.length < N * 0.75 && left > 0 && pass.length; i++, left--) { const [f, s] = STEPS[Math.floor(rnd() * STEPS.length)], b = pass[i % pass.length], c = Object.assign({}, b, { [f]: b[f] + s }); if (!G.Build.check(c, open).length && L.meets(G, c, d.needs)) near.push(c); }
    const tol = await runKnown(d, near);
    // one need broken, the others held
    const broken = keys.flatMap((k) => L.buildsFor(G, d, Math.max(2, Math.ceil(N / 4 / keys.length)), G.Utils.rng(2000 + d.n), k)), without = broken.filter((b, i, l) => l.length), out = await runKnown(d, without);
    // a hard road must be hard because of the machine, not because of luck: the best machines with other hands and another chance
    let steady = null;
    if (share(res) < 0.5) { const l = builds.map((b, i) => [b, res[i]]).filter(([, r]) => r.pass).sort((a, b) => b[1].stars - a[1].stars || a[1].time - b[1].time).slice(0, 3).map(([b]) => b), all = []; for (let i = 0; i < 4; i++) all.push(...await runKnown(d, l, { seed: 2 + i, driver: DRIVERS[i] })); steady = share(all); }
    const causes = {}; res.forEach((r) => { if (!r.pass) { const k = r.cause + '@' + Math.round(r.x / 10) * 10; causes[k] = (causes[k] || 0) + 1; } });
    const best = (table) => Object.keys(G.PARTS[table]).filter((k) => open.includes(k)).map((k) => { const l = res.filter((r, i) => builds[i][table] === k); return l.length ? `${k} ${l.filter((r) => r.pass).length}/${l.length}` : ''; }).filter(Boolean).join(', ');
    const good = Object.entries(kinds).filter(([, v]) => v[0]).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][0] - a[1][0]), ok = res.filter((r) => r.pass), times = ok.map((r) => r.time).sort((a, b) => a - b);
    const row = { d, share: share(res), kinds: good.length, could: Object.keys(kinds).length, tol: near.length ? share(tol) : null, steady, without: d.needs ? [out.filter((r) => r.pass).length, out.length] : null, n: builds.length };
    rows.push(row);
    console.log(`${String(d.n).padStart(2)} ${d.name.padEnd(20)} pass ${pc(row.share)}  one step off ${row.tol === null ? '  -  ' : pc(row.tol)}  without ${row.without ? row.without.join(' of ') : 'no needs'}  shapes ${row.kinds} of ${row.could}${steady === null ? '' : '  other hands ' + pc(steady)}  of the passed: clean ${pc(share(ok, (r) => r.clean))} in time ${pc(share(ok, (r) => r.quick))}  time ${times.length ? times[0].toFixed(0) + '/' + times[times.length >> 1].toFixed(0) + '/' + times[times.length - 1].toFixed(0) : '-'} s  energy left ${ok.length ? pc(Math.min(...ok.map((r) => r.energy))) + ' to ' + pc(Math.max(...ok.map((r) => r.energy))) : '-'}`);
    console.log(`     fails: ${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') || 'none'}`);
    console.log(`     best: ${good.slice(0, 4).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}   worst: ${Object.entries(kinds).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 3).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}`);
    console.log(`     ${best('engine')} | ${best('energy')} | ${best('gear')} | ${best('gadget')}`);
    if (has('--builds')) { const say = (l, r) => l.forEach((b, i) => console.log(`       ${r[i].pass ? 'yes' : 'no '} ${(r[i].cause || '').padEnd(9)} ${String(Math.round(r[i].x || 0)).padStart(4)} m ${r[i].time.toFixed(0).padStart(4)} s  ${name(b)}`)); say(builds, res); console.log('       one step off:'); say(near, tol); console.log('       without:'); say(without, out); }
  }
  for (const w of workers) w.terminate();

  console.log('\nGoals (what they mean: the head of this file)');
  if (difficulty === 'medium') {
    // the sample is small: a goal is missed when chance does not explain it (one standard error)
    const err = (v, n) => Math.sqrt(Math.max(0.05, v * (1 - v)) / n), least = (r, v, lo, n) => v >= lo - err(lo, n || r.n), within = (r, v, lo, hi) => least(r, v, lo) && v <= hi + err(hi, r.n) - 1e-9;
    for (const r of rows) {
      const n = r.d.n, old = !r.d.needs, band = !old ? [0.4, 0.95] : n === 1 ? [0.9, 1] : n === 2 ? [0.85, 1] : n === 3 ? [0.65, 0.95] : r.d.event ? [0.35, 1] : [0.1, 1];
      goal(r.d.needs || n <= 2 || r.d.event ? least(r, r.share, band[0]) && (band[1] === 1 || within(r, r.share, ...band)) : within(r, r.share, ...band), `delivery ${n}: ${pc(r.share)} pass (${band.map((v) => Math.round(v * 100)).join(' to ')} %)`);
      goal(r.kinds >= Math.min(old ? 2 : 3, r.could), `delivery ${n}: ${r.kinds} clearly different shapes pass (at least ${Math.min(old ? 2 : 3, r.could)})`);
      if (r.tol !== null) goal(least(r, r.tol, 0.5, N * 0.75), `delivery ${n}: ${pc(r.tol)} still pass one step off (at least 50 %)`);
      if (r.steady !== null) goal(r.steady >= 0.75, `delivery ${n}: the best machines with other hands: ${pc(r.steady)} pass (at least 75 %)`);
      if (r.without) goal(!r.without[0], `delivery ${n}: ${r.without[0]} of ${r.without[1]} pass with a broken need (0)`);
    }
    const regions = {}; for (const r of rows) (regions[r.d.region] || (regions[r.d.region] = [])).push(r.share);
    const mean = Object.entries(regions).filter(([k]) => k !== 'moon').map(([k, l]) => { const m = l.reduce((a, b) => a + b, 0) / l.length; return [k, m, m * (1 - m) / (l.length * N)]; });      // the Moon is a reward, easier than the summit
    const chance = (i) => Math.sqrt(mean[i][2] + mean[i - 1][2]);      // one standard error of the difference: 8 points with 16 machines a road, 4 with 60
    for (let i = 1; i < mean.length; i++) goal(mean[i][1] < mean[i - 1][1] + 0.07 + chance(i) && mean[i][1] > mean[i - 1][1] - 0.2 - chance(i), `${mean[i][0]}: ${pc(mean[i][1])} on average after ${pc(mean[i - 1][1])} in the ${mean[i - 1][0]} (falls slowly)`);
    if (!only) { const asked = new Set(JSON.stringify(G.Track.all().map((d) => d.needs || 0)).match(/[a-zA-Z]+/g)); console.log('  parts that no road asks for: ' + (Object.values(G.PARTS).flatMap((t) => Object.keys(t)).filter((k) => !asked.has(k)).join(', ') || 'none')); }
  }
  console.log(bad ? `balance: ${bad} goals missed` : 'balance: OK');
  process.exit(bad ? 1 : 0);
})();
