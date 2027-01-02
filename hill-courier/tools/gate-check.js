#!/usr/bin/env node
'use strict';

// Hill Courier — does a road really ask for its part or its shape? balance.js drives each machine once, with a careful driver and without
// upgrades; a real player has all upgrades, drives better and tries again from every mailbox. Here a stubborn driver does that: after a
// failure it goes on from the mailbox with another style (careful, quick, daring, all gas), up to --tries times.
// Two questions:
//   owner      the machine the owner of the game passed most roads with (the longest base, low or middle, turbo, plain wheels; no gadget,
//              a wing, a magnet): how many of the deliveries 4 to 30 does one and the same machine pass? And the best one of a wider set?
//   needs      a delivery may say what it cannot be passed without: `needs: { gear: ['tracks'], clearance: [0, 1] }` in data/tracks/
//              (every key must hold, one value of each list; also wheels: the larger wheel, minMass, maxMass: kg of the empty machine, maxSize: its whole length in m for
//              a lock, minSize: for the two buttons, any: [{…}, {…}] one of several answers, as "studs or the winch"). Machines that break one need must never pass, those that hold all pass often.
// Usage: node hill-courier/tools/gate-check.js [owner|needs|all] [--only canyon-12,snow] [--diff medium] [--tries 9] [--up full|at|none] [--n 24] [--jobs 2] [--fresh] [--list]
// The results are kept in the temp folder by a hash of the sim's code and of the delivery. Exit code 1 when a goal is missed.

const { Worker, isMainThread, parentPort } = require('worker_threads');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const L = require('./lib.js');

// the styles of one person, one after another: o.driver for sim/bot.js, or a hand that only holds the gas and levels the machine in the air
const STYLES = [{ every: 8 }, { every: 7, nerve: 1.25 }, 'gas', { every: 9, nerve: 0.85 }, { every: 6, nerve: 1.6 }, 'gasSoft', { every: 10, nerve: 1.1 }, { every: 7, nerve: 2.2 }];
function gasHand(G, soft) {
  let wait = 0;
  return (run) => {
    const c = run.car, b = c.body, inp = { gas: 1, brake: 0, horn: run.t % 3 < 0.2 && !run.kinds.includes('bear'), gadget: false };
    if (!c.grounded) { const e = G.Utils.angle(b.a - G.Bot.landing(run)) + b.w * 0.3; inp.gas = e < -0.1 ? 1 : 0; inp.brake = e > 0.1 ? 1 : 0; }
    else { const lift = G.Utils.angle(b.a - G.Track.slopeAt(run.track, b.x, run.geometry.wheelbase / 2, b.y)); if (lift > (soft ? 0.25 : 0.5)) inp.gas = 0; }
    wait = Math.abs(c.speed) < 0.6 ? wait + G.PHYS.dt : 0;
    const t = run.build.gadget;
    if ((t === 'winch' || t === 'spring') && wait > 0.7 && !run.gadget.active) { inp.gadget = run.t % 0.5 < 0.1; }
    if (t === 'booster' && c.grounded && run.t > 3) inp.gadget = soft ? G.Track.slopeAt(run.track, b.x + 4) > 0.15 : run.t % 6 < 1.5;
    return inp;
  };
}

// one machine, one person, many tries. -> { pass, tries, cause, x, time }
function stubborn(G, { track, def, build, difficulty, upgrades, tries }) {
  const run = G.Sim.create({ track, build, cargo: def.cargo, difficulty, upgrades, seed: 1, quiet: true });
  let last = null; const at = {};
  for (let n = 1; n <= tries; n++) {
    const s = STYLES[(n - 1) % STYLES.length], hand = typeof s === 'string' ? gasHand(G, s === 'gasSoft') : G.Bot.drive, t0 = run.t;
    run.driver = typeof s === 'string' ? null : s; run.bot = null;
    let far = run.car.body.x, farT = run.t;
    while (!run.over && run.t - t0 < 150 && run.t - farT < 14) {
      G.Sim.step(run, hand(run));
      if (run.wantSwap) { run.wantSwap = false; const b = run.bot; G.Sim.swapGear(run); if (b && run.bot === null) run.swapped = true; if (b) run.bot = b; }
      if (run.car.body.x > far + 0.5) { far = run.car.body.x; farT = run.t; }
    }
    if (run.over === 'delivered') return { pass: true, tries: n, time: run.t, stars: run.stars.filter(Boolean).length };
    if (!run.over) { run.over = 'failed'; run.cause = 'slow'; run.causeX = run.car.body.x; }
    last = { cause: run.cause, x: Math.round(run.causeX) };
    const key = run.cause + '@' + Math.round(last.x / 12); at[key] = (at[key] || 0) + 1;
    if (at[key] >= 3) break;                                             // three times the same end at the same place: nobody goes on
    if (G.DIFF[difficulty].noMailbox) { run.mailbox = -1; run.saved = null; }
    G.Sim.respawn(run);
  }
  return Object.assign({ pass: false, tries }, last);
}

if (!isMainThread) {
  const G = L.load(), tracks = {};
  parentPort.on('message', (jobs) => parentPort.postMessage(jobs.map((j) => {
    const def = G.Track.find(j.id), track = tracks[j.id] || (tracks[j.id] = G.Track.compile(def, 1));
    return Object.assign({ k: j.k }, stubborn(G, Object.assign({ track, def }, j)));
  })));
  return;
}

const args = process.argv.slice(2), has = (f) => args.includes(f), opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const what = ['owner', 'needs', 'all'].includes(args[0]) ? args[0] : 'all', only = opt('--only', ''), difficulty = opt('--diff', 'medium'), TRIES = +opt('--tries', 9), N = +opt('--n', 24), JOBS = Math.min(3, +opt('--jobs', 2)), UP = opt('--up', 'full');
const G = L.load(), list = G.Track.all().filter((d) => d.n >= 4 && (!only || only.split(',').some((k) => d.id === k || d.region === k)));
const upgradesOf = (n) => (UP === 'none' ? {} : UP === 'at' && L.upgradesAt ? L.upgradesAt(n) : L.upgradesFull ? L.upgradesFull() : { engine: 3, grip: 3, suspension: 3, energy: 3 });

const DIR = path.join(os.tmpdir(), 'hill-courier-gates'), hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 20);
const CODE = L.FILES.filter((f) => !f.includes('data/tracks/')).map((f) => fs.readFileSync(path.join(L.ROOT, f), 'utf8')).join('\n') + JSON.stringify(STYLES) + gasHand + stubborn;
const fileOf = (d) => path.join(DIR, d.id + '-' + hash(CODE + JSON.stringify(Object.assign({}, d, { needs: 0 }))) + '.json');
const memos = {}, memoOf = (d) => { if (!memos[d.id]) { try { memos[d.id] = has('--fresh') ? {} : JSON.parse(fs.readFileSync(fileOf(d), 'utf8')); } catch (e) { memos[d.id] = {}; } } return memos[d.id]; };
const workers = Array.from({ length: JOBS }, () => new Worker(__filename));
// pairs [delivery, build] -> results, known ones from the temp folder
async function runAll(pairs) {
  const key = ([d, b]) => [difficulty, TRIES, JSON.stringify(upgradesOf(d.n)), JSON.stringify(b)].join(' '), todo = [], seen = new Set();
  for (const p of pairs) { const k = p[0].id + key(p); if (!memoOf(p[0])[key(p)] && !seen.has(k)) { seen.add(k); todo.push(p); } }
  const jobs = todo.map(([d, build], k) => ({ k, id: d.id, build, difficulty, tries: TRIES, upgrades: upgradesOf(d.n) })); let next = 0, left = jobs.length;
  if (left) await new Promise((done, fail) => { for (const w of workers) {
    w.removeAllListeners('message'); w.removeAllListeners('error'); w.on('error', fail);
    const give = () => { if (next < jobs.length) w.postMessage(jobs.slice(next, next += 2)); };
    w.on('message', (res) => { for (const r of res) { const p = todo[r.k]; delete r.k; memoOf(p[0])[key(p)] = r; left--; } if (!left) done(); else give(); }); give();
  } });
  if (todo.length) { fs.mkdirSync(DIR, { recursive: true }); for (const d of new Set(todo.map((p) => p[0]))) { for (const f of fs.readdirSync(DIR)) if (f.startsWith(d.id + '-') && Date.now() - fs.statSync(path.join(DIR, f)).mtimeMs > 864e5) fs.unlinkSync(path.join(DIR, f)); fs.writeFileSync(fileOf(d), JSON.stringify(memoOf(d))); } }
  return pairs.map((p) => memoOf(p[0])[key(p)]);
}

// the machine as it was at that time: the best part that is open
function atTime(b, n) {
  const open = G.Track.partsAt(n), c = Object.assign({}, b), first = (l) => l.find((k) => open.includes(k));
  if (!open.includes(c.engine)) c.engine = first(['turbo', 'petrol']);
  if (!open.includes(c.energy)) c.energy = first(['tankL', 'tankS']);
  if (!open.includes(c.gear)) c.gear = 'plain';
  if (c.gadget && !open.includes(c.gadget)) c.gadget = null;
  return G.Build.check(c, open).length ? null : c;
}
const base = (o) => Object.assign(G.Build.default(), o);
const OWNER = [];
for (const [clearance, w, gadget] of [[1, 2, null], [2, 2, null], [2, 3, null], [1, 3, 'wing'], [2, 2, 'wing'], [1, 2, 'magnet']]) OWNER.push(base({ length: 4, clearance, wheelF: w, wheelR: w, engine: 'turbo', energy: 'tankL', gear: 'plain', gadget }));
const pc = (v) => Math.round(v * 100) + ' %';
let bad = 0; const goal = (ok, text) => { if (!ok) bad++; console.log((ok ? '  ok  ' : 'FAIL: ') + text); };

async function owner() {
  // the wider set: other good all-round machines, each alone over the whole journey
  const wide = [];
  for (const length of [2, 3, 4]) for (const clearance of [1, 2, 3]) for (const [engine, energy] of [['turbo', 'tankL'], ['electric', 'batHeavy'], ['diesel', 'tankL']]) for (const [gear, w] of [['plain', 3], ['fast', 3], ['tracks', 2], ['sticky', 2]]) wide.push(base({ length, clearance, wheelF: w, wheelR: w, engine, energy, gear }));
  const roads = list.filter((d) => d.n <= 30), set = OWNER.concat(has('--wide') ? wide : []), pairs = [], map = [];
  set.forEach((b, i) => roads.forEach((d) => { const c = atTime(b, d.n); if (c) { map.push([i, d.n]); pairs.push([d, c]); } }));
  const res = await runAll(pairs), by = set.map(() => []), road = {};
  res.forEach((r, k) => { const [i, n] = map[k]; if (r.pass) by[i].push(n); if (i < OWNER.length) (road[n] || (road[n] = [])).push(r); });
  for (const d of roads) { const l = road[d.n], p = l.filter((r) => r.pass), why = {}; l.filter((r) => !r.pass).forEach((r) => { const k = r.cause + '@' + r.x; why[k] = (why[k] || 0) + 1; }); console.log(`${String(d.n).padStart(2)} ${d.name.padEnd(22)} owner's machines ${p.length}/${l.length}${p.length ? ', tries ' + p.map((r) => r.tries).sort((a, b) => a - b).join(' ') : ''}   ${Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + v).join(', ')}`); }
  const any = roads.filter((d) => road[d.n].some((r) => r.pass)).length, best = by.map((l, i) => [l.length, i]).sort((a, b) => b[0] - a[0]);
  for (const [v, i] of best.slice(0, 5)) console.log(`  one machine for all: ${L.name(set[i])}: ${v} of ${roads.length}, not ${roads.filter((d) => !by[i].includes(d.n)).map((d) => d.n).join(' ')}`);
  console.log(`  the owner's kind of machine (any gadget of none, wing, magnet; wheels, height one step): ${any} of ${roads.length} roads`);
  if (!only) { goal(best[0][0] / roads.length <= 0.3, `one machine passes at most 30 % of the deliveries 4 to 30: ${pc(best[0][0] / roads.length)}`); goal(any / roads.length <= 0.4, `the owner's kind of machine passes at most 40 %: ${pc(any / roads.length)}`); }
}

const KEYS = { gear: 'gear', engine: 'engine', energy: 'energy', gadget: 'gadget' };
const holds = (b, k, l) => (k === 'any' ? l.some((n) => Object.keys(n).every((q) => holds(b, q, n[q]))) : k === 'maxSize' ? G.Build.geometry(b).size <= l : k === 'minSize' ? G.Build.geometry(b).size >= l : k === 'wheels' ? l.includes(Math.max(b.wheelF, b.wheelR)) : k === 'minMass' || k === 'maxMass' ? (k === 'minMass' ? G.Build.geometry(b).mass >= l : G.Build.geometry(b).mass <= l) : l.includes(b[k]) || (k === 'gear' && l.includes(b.spare)));
async function needs() {
  for (const d of list.filter((q) => q.needs)) {
    const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(7000 + d.n), keys = Object.keys(d.needs), all = (b, not) => keys.every((k) => (k === not) !== holds(b, k, d.needs[k]));
    // a random machine is given what the road asks for, most of the time; `all` sorts out the rest
    const give = (b, needs, not) => { for (const k of Object.keys(needs)) { if (k === not || !Array.isArray(needs[k]) || rnd() > 0.9) continue; const v = needs[k][Math.floor(rnd() * needs[k].length)]; if (k === 'any') give(b, v, null); else if (k === 'wheels') b.wheelF = b.wheelR = v; else if (KEYS[k] || k in b) b[KEYS[k] || k] = v; } };
    const fixed = (not) => {                     // N machines that hold every need but `not`; sensible ones: no tiny tank on a long road
      const out = []; let guard = 0;
      while (out.length < N && guard++ < 40000) { const b = L.randomBuild(G, rnd, open); give(b, d.needs, not); if (all(b, not) && !G.Build.check(b, open).length) out.push(b); }
      return out;
    };
    const good = fixed(null), r = await runAll(good.map((b) => [d, b])), p = r.filter((q) => q.pass);
    console.log(`${String(d.n).padStart(2)} ${d.name}: needs ${JSON.stringify(d.needs)}`);
    goal(p.length / r.length >= 0.4, `   with all of it ${pc(p.length / r.length)} of ${r.length} random machines arrive (at least 40 %), tries ${p.map((q) => q.tries).sort((a, b) => a - b)[p.length >> 1] || '-'}`);
    for (const k of keys) {
      const l = fixed(k).concat(OWNER.map((b) => atTime(b, d.n)).filter((b) => b && !holds(b, k, d.needs[k]))), q = await runAll(l.map((b) => [d, b])), pass = l.filter((b, i) => q[i].pass), why = {};
      q.filter((x) => !x.pass).forEach((x) => { why[x.cause + '@' + Math.round(x.x / 5) * 5] = (why[x.cause + '@' + Math.round(x.x / 5) * 5] || 0) + 1; });
      goal(!pass.length, `   without ${k} ${JSON.stringify(d.needs[k])}: ${pass.length} of ${l.length} arrive; they end ${Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a, b]) => a + ' ' + b).join(', ')}`);
      if (has('--list')) pass.forEach((b) => console.log('          ' + L.name(b)));
    }
  }
}

(async () => {
  if (what !== 'needs') await owner();
  if (what !== 'owner') await needs();
  for (const w of workers) w.terminate();
  console.log(bad ? `gate-check: ${bad} goals missed` : 'gate-check: OK');
  process.exit(bad ? 1 : 0);
})();
