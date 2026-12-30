#!/usr/bin/env node
'use strict';

// Hill Courier — the balance table: a fixed sample of varied machines, made of the parts open at each delivery, driven by the
// bot (sim/bot.js) on Medium. Prints per delivery: the pass share, how many clearly different shapes pass, the share of
// passing machines that still pass with one setting moved by one step (tolerance), the stars, the causes of failure, and
// which shape, engine, energy and gear does best where. Then checks the goals of SPEC.md "Difficulty curve".
// Usage: node hill-courier/tools/balance.js [--quick] [--n 80] [--only valley-3] [--diff easy|medium|hard] [--jobs 2, at most 4] [--builds] [--fresh]
//   --quick   30 machines, tolerance from 1 of them (about a minute), the goals with a slack of 12 points for the small sample;
//             without it 90 machines and 8: several minutes
//   --tol 0   without the runs one step off (while you tune a road)
//   --choice  what the choice of the running gear, the engine, the shape and the wheels is worth: the same machines with each of them in
//             turn (so chance does not hide it), the best one, its lead over the second and over the worst; --m 20 machines (half of them for each shape)
//   --builds  also lists every machine with its result
// The results are kept in the temp folder under a hash of the sim's code and of the delivery: a delivery whose road has not
// changed costs nothing the second time. --fresh ignores them.
// Exit code 1 when a goal is missed.

const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { load, drive, randomBuild, name, FILES, ROOT } = require('./lib.js');

if (!isMainThread) {
  const G = load(), tracks = {};
  parentPort.on('message', (jobs) => {
    parentPort.postMessage(jobs.map(({ k, id, build, difficulty, seed, driver }) => {
      const def = G.Track.find(id), track = tracks[id] || (tracks[id] = G.Track.compile(def, 1));
      const r = drive(G, { track, build, cargo: def.cargo, difficulty, seed, driver }), q = G.Sim.result(r);
      return { k, pass: q.delivered, stars: q.stars.filter(Boolean).length, clean: q.stars[1], quick: q.stars[2], cause: q.cause, x: q.causeX, time: q.time, energy: r.energy };
    }));
  });
  return;
}

const args = process.argv.slice(2), has = (f) => args.includes(f), opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const quick = has('--quick'), N = +opt('--n', quick ? 30 : 90), TOL = +opt('--tol', quick ? 1 : 8), SLACK = N < 60 ? 0.12 : 0, only = opt('--only', null), difficulty = opt('--diff', 'medium'), JOBS = Math.min(4, +opt('--jobs', workerData ? 1 : 2));
const G = load(), list = G.Track.all().filter((d) => !only || d.id === only || d.region === only);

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
const DIR = path.join(os.tmpdir(), 'hill-courier-balance'), hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 20);
const CODE = FILES.filter((f) => !f.includes('data/tracks/')).concat('tools/lib.js').map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
const fileOf = (d) => path.join(DIR, d.id + '-' + hash(CODE + JSON.stringify(d)) + '.json');
const known = (d) => { try { return has('--fresh') ? {} : JSON.parse(fs.readFileSync(fileOf(d), 'utf8')); } catch (e) { return {}; } };
async function runKnown(d, memo, builds, extra) {      // extra: another seed or driver for all of them
  const key = (b) => difficulty + ' ' + JSON.stringify(b) + (extra ? JSON.stringify(extra) : ''), seen = new Set(), todo = builds.filter((b) => { const q = key(b); if (memo[q] || seen.has(q)) return false; seen.add(q); return true; });
  const res = await runAll(todo.map((build) => Object.assign({ id: d.id, build, difficulty }, extra)));
  todo.forEach((b, i) => { delete res[i].k; memo[key(b)] = res[i]; });
  if (todo.length) { fs.mkdirSync(DIR, { recursive: true }); for (const f of fs.readdirSync(DIR)) if (f.startsWith(d.id + '-') && Date.now() - fs.statSync(path.join(DIR, f)).mtimeMs > 864e5) fs.unlinkSync(path.join(DIR, f)); fs.writeFileSync(fileOf(d), JSON.stringify(memo)); }
  return builds.map((b) => memo[key(b)]);
}

// what a player would call another kind of machine: long or short, low or high, small or big wheels
const kindOf = (b) => (b.length <= 1 ? 'short' : b.length >= 3 ? 'long' : 'middle') + (b.clearance <= 1 ? ' low' : b.clearance >= 3 ? ' high' : '') + (b.wheelF + b.wheelR <= 2 ? ' small' : b.wheelF + b.wheelR >= 6 ? ' big' : '');
// the same, coarser: what the goal "no shape is good everywhere" counts
const formOf = (b) => (b.length <= 1 ? 'short' : b.length >= 3 ? 'long' : 'middle') + (b.clearance <= 1 ? ', low' : b.clearance >= 3 ? ', high' : ', middle');
const wheelsOf = (b) => (b.wheelF + b.wheelR <= 2 ? 'small' : b.wheelF + b.wheelR >= 6 ? 'big' : 'middle') + ' wheels';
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
  const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(5000 + d.n), memo = known(d), M = +opt('--m', 20), bodies = [], of = (t) => Object.keys(G.PARTS[t]).filter((k) => open.includes(k));
  while (bodies.length < M) bodies.push(randomBuild(G, rnd, open));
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
    for (const [k, make] of sets[set]) { const l = bodies.slice(0, set === 'shape' ? Math.ceil(M / 2) : M).map(make).map((b) => b && legal(b, open)).filter(Boolean), r = await runKnown(d, memo, l), t = r.filter((q) => q.pass).map((q) => q.time).sort((a, b) => a - b); res.push([k, share(r), t[t.length >> 1] || 0]); }
    res.sort((a, b) => b[1] - a[1]);
    out.push(`     ${set.padEnd(6)} lead ${String(Math.round((res[0][1] - res[1][1]) * 100)).padStart(3)}, best to worst ${String(Math.round((res[0][1] - res[res.length - 1][1]) * 100)).padStart(3)}: ${res.map(([k, v, t]) => `${k} ${Math.round(v * 100)}${set === 'shape' ? '' : ' (' + t.toFixed(0) + ' s)'}`).join(', ')}`);
  }
  console.log(`${String(d.n).padStart(2)} ${d.name}\n${out.join('\n')}`);
}

(async () => {
  if (has('--choice')) { for (const d of list) await choice(d); for (const w of workers) w.terminate(); return; }
  let bad = 0; const secret = (d) => d.region === 'moon', rows = [], byShape = new Map(), winners = { engine: {}, energy: {}, gear: {}, gadget: {} }, close = {};
  const goal = (cond, text) => { if (!cond) bad++; console.log((cond ? '  ok  ' : 'FAIL: ') + text); };
  for (const d of list) {
    const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(1000 + d.n), memo = known(d), builds = [G.Build.default()];
    // from the snow on some carry a spare gear and change it at the mailboxes
    while (builds.length < N) { const b = randomBuild(G, rnd, open), l = Object.keys(G.PARTS.gear).filter((k) => open.includes(k) && k !== b.gear); if (d.n >= 16 && rnd() < 0.3) b.spare = l[Math.floor(rnd() * l.length)]; builds.push(b); }
    const res = await runKnown(d, memo, builds);
    const pass = builds.filter((b, i) => res[i].pass), kinds = {};
    builds.forEach((b, i) => { const q = kindOf(b), e = kinds[q] || (kinds[q] = [0, 0]); e[1]++; if (res[i].pass) e[0]++; if (!secret(d)) for (const s of [formOf(b), wheelsOf(b)]) { const all = byShape.get(s) || [0, 0]; all[1]++; if (res[i].pass) all[0]++; byShape.set(s, all); } });
    // the best engine, energy and gear here, counting those with at least 5 machines; the goals over the whole journey leave the secret Moon out: it is a reward with laws of its own
    if (!secret(d)) for (const table in winners) { const l = Object.keys(G.PARTS[table]).concat(table === 'gadget' ? 'null' : []).map((k) => [k, res.filter((r, i) => String(builds[i][table]) === k)]).filter(([, r]) => r.length >= 5).map(([k, r]) => [k, share(r)]).sort((a, b) => b[1] - a[1]); if (l.length > 1) for (const [k, v] of l) { if (v >= l[0][1] - 0.02) (winners[table][k] || (winners[table][k] = [])).push(d.n); else if (v >= l[0][1] - 0.2) (close[table + ' ' + k] || (close[table + ' ' + k] = [])).push(d); } }
    const near = [];
    for (const b of pass.slice(0, TOL)) for (const [f, s] of STEPS) { const c = Object.assign({}, b, { [f]: b[f] + s }); if (!G.Build.check(c, open).length) near.push(c); }
    const tol = await runKnown(d, memo, near);
    // a hard road must be hard because of the machine, not because of luck: the best machines with other hands and another chance
    let steady = null;
    if (TOL && share(res) < 0.5) { const l = builds.map((b, i) => [b, res[i]]).filter(([, r]) => r.pass).sort((a, b) => b[1].stars - a[1].stars || a[1].time - b[1].time).slice(0, 5).map(([b]) => b), all = []; for (let i = 0; i < DRIVERS.length; i++) all.push(...await runKnown(d, memo, l, { seed: 2 + i, driver: DRIVERS[i] })); steady = share(all); }
    const causes = {}; for (const r of res) if (!r.pass) causes[r.cause] = (causes[r.cause] || 0) + 1;
    const best = (table, f) => Object.keys(G.PARTS[table]).filter((k) => open.includes(k)).map((k) => { const l = res.filter((r, i) => builds[i][f] === k); return l.length ? `${k} ${Math.round(share(l) * 100)}` : ''; }).filter(Boolean).join(', ');
    const top = Object.entries(kinds).filter(([, v]) => v[0]).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][0] - a[1][0]);
    const times = res.filter((r) => r.pass).map((r) => r.time).sort((a, b) => a - b), row = { d, share: share(res), kinds: top.length, tol: near.length ? share(tol) : 1, usual: res[0].pass, steady };
    rows.push(row);
    console.log(`${String(d.n).padStart(2)} ${d.name.padEnd(20)} pass ${pc(row.share)}  usual ${res[0].pass ? 'yes' : 'no (' + res[0].cause + ')'}  shapes ${row.kinds}  one step off ${pc(row.tol)}${steady === null ? '' : '  other hands ' + pc(steady)}  of the passed: clean ${pc(share(res.filter((r) => r.pass), (r) => r.clean))} in time ${pc(share(res.filter((r) => r.pass), (r) => r.quick))}  time ${times.length ? times[0].toFixed(0) + '/' + times[times.length >> 1].toFixed(0) + '/' + times[times.length - 1].toFixed(0) : '-'} s`);
    console.log(`     fails: ${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') || 'none'}`);
    console.log(`     best: ${top.slice(0, 4).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}   worst: ${Object.entries(kinds).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 3).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}`);
    console.log(`     ${best('engine', 'engine')} | ${best('energy', 'energy')} | ${best('gear', 'gear')}${open.some((k) => G.PARTS.gadget[k]) ? ' | ' + best('gadget', 'gadget') + `, none ${Math.round(share(res.filter((r, i) => !builds[i].gadget)) * 100)}` : ''}${builds.some((b) => b.spare) ? ` | spare ${Math.round(share(res.filter((r, i) => builds[i].spare)) * 100)}` : ''}`);
    if (has('--builds')) builds.forEach((b, i) => console.log(`       ${res[i].pass ? 'yes' : 'no '} ${(res[i].cause || '').padEnd(9)} ${String(Math.round(res[i].x || 0)).padStart(4)} m ${res[i].time.toFixed(0).padStart(4)} s  ${name(b)}`));
  }
  // a part that is the best nowhere in the sample, where it came close: 24 machines with it and with each of the others, so chance does not hide it
  if (!only && !SLACK) for (const table in winners) for (const part of Object.keys(G.PARTS[table])) if (!winners[table][part]) for (const d of close[table + ' ' + part] || []) {
    const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(5000 + d.n), memo = known(d), bodies = [], res = [];
    while (bodies.length < 24) bodies.push(randomBuild(G, rnd, open));
    for (const k of Object.keys(G.PARTS[table]).filter((q) => open.includes(q)).concat(table === 'gadget' ? [null] : [])) res.push([k, share(await runKnown(d, memo, bodies.map((b, i) => withPart(b, table, k, open, i)).filter(Boolean)))]);
    res.sort((a, b) => b[1] - a[1]);
    if (res[0][0] === part) { winners[table][part] = [`${d.n} (like for like ${pc(res[0][1]).trim()}, then ${res[1][0] || 'none'} ${pc(res[1][1]).trim()})`]; break; }
  }
  for (const w of workers) w.terminate();

  console.log('\nGoals (SPEC.md "Difficulty curve")');
  if (difficulty === 'medium') {
    const near = SLACK ? ` (small sample, slack ${pc(SLACK).trim()})` : '', to = (v, lo, hi) => v >= lo - SLACK && v <= hi + SLACK;
    const first = rows.find((r) => r.d.n === 1);
    if (first) goal(first.share >= 0.9 - SLACK, `delivery 1: ${pc(first.share)} pass (at least 90 %)`);
    for (const r of rows) {
      goal(r.kinds >= 2, `delivery ${r.d.n}: ${r.kinds} clearly different shapes pass (at least 2)`);
      if (TOL) goal(r.tol >= 0.55 - SLACK, `delivery ${r.d.n}: ${pc(r.tol)} still pass one step off (at least 55 %)`);
      if (r.steady !== null) goal(r.steady >= 0.8 - SLACK, `delivery ${r.d.n}: the 5 best machines with other hands: ${pc(r.steady)} pass (at least 80 %)`);
      if (r.d.n <= 2) goal(r.usual, `delivery ${r.d.n}: the usual machine passes`);
      // from delivery 3 on a shape is asked for, kindly: many pass, not all (what a beginner needs with the usual one: child-check.js)
      if (r.d.region === 'valley' && r.d.n > 1) goal(to(r.share, r.d.n === 2 ? 0.85 : 0.65, r.d.n === 2 ? 1 : 0.9), `delivery ${r.d.n}: ${pc(r.share)} pass (region 1: ${r.d.n === 2 ? '85 to 100' : '65 to 90'} %)`);
      goal(r.share >= 0.1 - SLACK / 2, `delivery ${r.d.n}: ${pc(r.share)} pass (never under 10 %)`);
      if (secret(r.d)) goal(to(r.share, 0.25, 0.45), `delivery ${r.d.n}: ${pc(r.share)} pass (the Moon is a reward: each road 25 to 45 %)`);
      if (r.d.n === 30) goal(to(r.share, 0.1, 0.15), `the last delivery: ${pc(r.share)} pass (10 to 15 %)`);
      if (r.d.event && (r.d.region === 'forest' || r.d.region === 'canyon')) goal(r.share >= 0.35 - SLACK, `delivery ${r.d.n}: the event, ${pc(r.share)} pass (at least 35 %)`);
    }
    const regions = {}; for (const r of rows) (regions[r.d.region] || (regions[r.d.region] = [])).push(r.share);
    const mean = Object.entries(regions).map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / l.length]), MEAN = { forest: 0.65, canyon: 0.5, snow: 0.4, volcano: 0.3, summit: 0.2 };
    if (!only || regions[only]) for (const [k, v] of mean) if (MEAN[k]) goal(to(v, MEAN[k] - 0.05, MEAN[k] + 0.05), `${k}: ${pc(v)} pass on average (about ${pc(MEAN[k]).trim()})${near}`);
    for (let i = 1; i < mean.length; i++) if (mean[i][0] !== 'moon') goal(mean[i][1] < mean[i - 1][1] + 0.02 + SLACK / 2, `${mean[i][0]} is harder than ${mean[i - 1][0]}: ${pc(mean[i][1])} after ${pc(mean[i - 1][1])}`);
    for (let i = 1; i < rows.length; i++) if (rows[i].d.region !== rows[i - 1].d.region) goal(rows[i].share > rows[i - 1].share - SLACK / 2, `${rows[i].d.region} begins easier than ${rows[i - 1].d.region} ended: ${pc(rows[i].share)} after ${pc(rows[i - 1].share)}`);
    if (!only) {
      const later = rows.filter((r) => r.d.n >= 6 && r.d.n <= 15), lost = later.filter((r) => !r.usual);
      if (later.length === 10) goal(lost.length >= 3, `the usual machine fails ${lost.length} of the deliveries 6 to 15 (at least 3): ${lost.map((r) => r.d.n).join(', ')}`);
      const few = SLACK ? 25 : 40;
      for (const [k, v] of [...byShape].sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])) {
        const good = v[0] / v[1] <= 0.7 + SLACK / 2;
        if (v[1] >= few && (!good || /,|wheels/.test(k))) goal(good, `no shape is good everywhere (at most 70 %): ${k} ${pc(v[0] / v[1])} of ${v[1]}`);
      }
      const open = G.Track.partsAt(Math.max(...rows.map((r) => r.d.n)));
      if (!SLACK) for (const table in winners) for (const k of Object.keys(G.PARTS[table])) if (open.includes(k)) goal(winners[table][k], `${k} is the best ${table} somewhere: ${(winners[table][k] || ['nowhere']).join(', ')}`);
    }
  }
  console.log(bad ? `balance: ${bad} goals missed` : 'balance: OK');
  process.exit(bad ? 1 : 0);
})();
