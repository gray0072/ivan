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
    parentPort.postMessage(jobs.map(({ k, id, build, difficulty }) => {
      const def = G.Track.find(id), track = tracks[id] || (tracks[id] = G.Track.compile(def, 1));
      const r = drive(G, { track, build, cargo: def.cargo, difficulty }), q = G.Sim.result(r);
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
async function runKnown(d, memo, builds) {
  const key = (b) => difficulty + ' ' + JSON.stringify(b), todo = builds.filter((b) => !memo[key(b)]);
  const res = await runAll(todo.map((build) => ({ id: d.id, build, difficulty })));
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

(async () => {
  let bad = 0; const rows = [], byShape = new Map(), winners = { engine: {}, energy: {}, gear: {} };
  const goal = (cond, text) => { if (!cond) bad++; console.log((cond ? '  ok  ' : 'FAIL: ') + text); };
  for (const d of list) {
    const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(1000 + d.n), memo = known(d), builds = [G.Build.default()];
    while (builds.length < N) builds.push(randomBuild(G, rnd, open));
    const res = await runKnown(d, memo, builds);
    const pass = builds.filter((b, i) => res[i].pass), kinds = {};
    builds.forEach((b, i) => { const q = kindOf(b), e = kinds[q] || (kinds[q] = [0, 0]); e[1]++; if (res[i].pass) e[0]++; for (const s of [formOf(b), wheelsOf(b)]) { const all = byShape.get(s) || [0, 0]; all[1]++; if (res[i].pass) all[0]++; byShape.set(s, all); } });
    // the best engine, energy and gear here, counting those with at least 5 machines
    for (const table in winners) { const l = Object.keys(G.PARTS[table]).map((k) => [k, res.filter((r, i) => builds[i][table] === k)]).filter(([, r]) => r.length >= 5).map(([k, r]) => [k, share(r)]).sort((a, b) => b[1] - a[1]); if (l.length > 1) for (const [k, v] of l) if (v >= l[0][1] - 0.02) (winners[table][k] || (winners[table][k] = [])).push(d.n); }
    const near = [];
    for (const b of pass.slice(0, TOL)) for (const [f, s] of STEPS) { const c = Object.assign({}, b, { [f]: b[f] + s }); if (!G.Build.check(c, open).length) near.push(c); }
    const tol = await runKnown(d, memo, near);
    const causes = {}; for (const r of res) if (!r.pass) causes[r.cause] = (causes[r.cause] || 0) + 1;
    const best = (table, f) => Object.keys(G.PARTS[table]).filter((k) => open.includes(k)).map((k) => { const l = res.filter((r, i) => builds[i][f] === k); return l.length ? `${k} ${Math.round(share(l) * 100)}` : ''; }).filter(Boolean).join(', ');
    const top = Object.entries(kinds).filter(([, v]) => v[0]).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][0] - a[1][0]);
    const times = res.filter((r) => r.pass).map((r) => r.time).sort((a, b) => a - b), row = { d, share: share(res), kinds: top.length, tol: near.length ? share(tol) : 1, usual: res[0].pass };
    rows.push(row);
    console.log(`${String(d.n).padStart(2)} ${d.name.padEnd(20)} pass ${pc(row.share)}  usual ${res[0].pass ? 'yes' : 'no (' + res[0].cause + ')'}  shapes ${row.kinds}  one step off ${pc(row.tol)}  of the passed: clean ${pc(share(res.filter((r) => r.pass), (r) => r.clean))} in time ${pc(share(res.filter((r) => r.pass), (r) => r.quick))}  time ${times.length ? times[0].toFixed(0) + '/' + times[times.length >> 1].toFixed(0) + '/' + times[times.length - 1].toFixed(0) : '-'} s`);
    console.log(`     fails: ${Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') || 'none'}`);
    console.log(`     best: ${top.slice(0, 4).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}   worst: ${Object.entries(kinds).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 3).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(', ')}`);
    console.log(`     ${best('engine', 'engine')} | ${best('energy', 'energy')} | ${best('gear', 'gear')}`);
    if (has('--builds')) builds.forEach((b, i) => console.log(`       ${res[i].pass ? 'yes' : 'no '} ${(res[i].cause || '').padEnd(9)} ${String(Math.round(res[i].x || 0)).padStart(4)} m ${res[i].time.toFixed(0).padStart(4)} s  ${name(b)}`));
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
      if (r.d.region === 'valley') { goal(r.usual, `delivery ${r.d.n}: the usual machine passes`); if (r.d.n > 1) goal(to(r.share, 0.4, 0.92), `delivery ${r.d.n}: ${pc(r.share)} pass (region 1: 40 to 92 %)`); }
      if (r.d.event && r.d.region !== 'valley') goal(r.share >= 0.35 - SLACK, `delivery ${r.d.n}: the event, ${pc(r.share)} pass (at least 35 %)`);
    }
    const regions = {}; for (const r of rows) (regions[r.d.region] || (regions[r.d.region] = [])).push(r.share);
    const mean = Object.entries(regions).map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / l.length]), MEAN = { forest: 0.65, canyon: 0.5 };
    if (!only || regions[only]) for (const [k, v] of mean) if (MEAN[k]) goal(to(v, MEAN[k] - 0.05, MEAN[k] + 0.05), `${k}: ${pc(v)} pass on average (about ${pc(MEAN[k]).trim()})${near}`);
    for (let i = 1; i < mean.length; i++) goal(mean[i][1] < mean[i - 1][1] + 0.02 + SLACK / 2, `${mean[i][0]} is harder than ${mean[i - 1][0]}: ${pc(mean[i][1])} after ${pc(mean[i - 1][1])}`);
    if (!only) {
      const later = rows.filter((r) => r.d.n >= 6 && r.d.n <= 15), lost = later.filter((r) => !r.usual);
      if (later.length === 10) goal(lost.length >= 3, `the usual machine fails ${lost.length} of the deliveries 6 to 15 (at least 3): ${lost.map((r) => r.d.n).join(', ')}`);
      const few = SLACK ? 25 : 40;
      for (const [k, v] of [...byShape].sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])) {
        const good = v[0] / v[1] <= 0.75 + SLACK / 2;
        if (v[1] >= few && (!good || /,|wheels/.test(k))) goal(good, `no shape is good everywhere (at most 75 %): ${k} ${pc(v[0] / v[1])} of ${v[1]}`);
      }
      const open = G.Track.partsAt(Math.max(...rows.map((r) => r.d.n)));
      if (!SLACK) for (const table in winners) for (const k of Object.keys(G.PARTS[table])) if (open.includes(k)) goal(winners[table][k], `${k} is the best ${table} somewhere: ${(winners[table][k] || ['nowhere']).join(', ')}`);
    }
  }
  console.log(bad ? `balance: ${bad} goals missed` : 'balance: OK');
  process.exit(bad ? 1 : 0);
})();
