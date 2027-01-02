#!/usr/bin/env node
'use strict';

// Hill Courier — the special deliveries (sim/special.js): finds the recipes that the game may use, and checks them. A phone cannot drive a road a
// hundred times before it shows it, so this tool does it: only recipes that were driven here are in data/special-roads.js.
// A road is good when, with the parts and the upgrades of the time when it can come for the first time,
//   - a sensible machine with everything it needs arrives: the bot on Medium within two tries, a hand like a child's on Easy with a median of at most 4;
//   - the usual machine, the owner's long turbo, and for every question a machine that holds all but that one never do (all upgrades, stubborn, many tries);
//   - it is 200 to 325 m long and has a mailbox between the questions.
// Usage: node hill-courier/tools/special-check.js            the check: recipes spread over the whole list, all stages and levels, driven anew with other hands, more tries and more wrong machines; the calendar
//        --n 400                 how many of them (default 300; 0: only the calendar, 9999: every road)   --prune: a family with a road that fails is taken off the list
//        --quick                 with --n: the same trial as in the search, at the same time of the game (a few seconds a road): enough to prove the whole list after a change of the sim
//        --mend                  after --make: gives families with the same three questions another third one; --n 0 --mix looks for the best SPECIAL.mix
//        --make [--per 5]        drives new candidates until every customer and pair has enough, and writes data/special-roads.js (an hour or two)
//        --add [--ask salt]      with --make: keeps every row of the list and looks for --per more of each customer (only pairs with this question); --mend and --mix after it
//        --strict                with --make: every candidate takes the long trial of the check, so that what is found also stays; slower
//        --only canyon,berta     some regions or customers, the others keep their rows   --jobs 2   --list (every road a line)
// Exit code 1 when a goal is missed.

const { Worker, isMainThread, parentPort } = require('worker_threads');
const fs = require('fs'), os = require('os'), path = require('path');
const L = require('./lib.js'), G = L.load(), { Special, Track, Sim, Bot, Build, Utils, CARGO } = G;
const CUSTOMERS = new Function(fs.readFileSync(path.join(L.ROOT, 'data/special.js'), 'utf8') + '\nreturn SPECIAL;')().customers;
const REGIONS = ['valley', 'forest', 'canyon', 'snow', 'volcano', 'summit', 'moon'];

// ---------- machines ----------
const holds = (b, k, l) => { const g = () => Build.geometry(b); return k === 'any' ? l.some((n) => Object.keys(n).every((q) => holds(b, q, n[q]))) : k === 'maxMass' ? g().mass <= l : k === 'minMass' ? g().mass >= l : k === 'maxSize' ? g().size <= l : k === 'minSize' ? g().size >= l : k === 'wheels' ? l.includes(Math.max(b.wheelF, b.wheelR)) : l.includes(b[k]) || (k === 'gear' && l.includes(b.spare)); };
const all = (b, needs) => Object.keys(needs).every((k) => holds(b, k, needs[k]));
// every legal machine of a simple kind from the open parts that holds `needs`; the gadget, the wheels in the bed: only what the road asks for
function machines(needs, open, moon) {
  const of = (t) => Object.keys(G.PARTS[t]).filter((k) => open.includes(k)), alt = needs.any || [{}], out = [], sets = [];
  for (const a of alt) for (const gear of (a.gear || needs.gear || ['plain', 'fast'])) { const s = (a.spare || (a.gear && needs.gear && !needs.gear.includes(gear) ? needs.gear : [null])); for (const spare of s) for (const gadget of (a.gadget || needs.gadget || [null])) { const k = [gear, spare, gadget].join(); if (!sets.some((q) => q.k === k) && [gear, spare, gadget].every((p) => !p || open.includes(p))) sets.push({ k, gear, spare, gadget }); } }
  for (const { gear, spare, gadget } of sets) for (const engine of of('engine')) for (const energy of of('energy')) {
    if (G.PARTS.engine[engine].fuel !== G.PARTS.energy[energy].fuel || needs.engine && !needs.engine.includes(engine)) continue;
    for (let length = 0; length < 5; length++) for (let clearance = 0; clearance < 5; clearance++) { if (needs.clearance && !needs.clearance.includes(clearance)) continue;
      for (let w = 0; w < 5; w++) for (let bed = 0; bed < 3; bed++) for (const at of [['front', 'rear'], ['front', 'mid'], ['mid', 'rear']]) {
        const b = Object.assign(Build.default(), { length, clearance, wheelF: w, wheelR: w, bed, engine, energy, gear, spare, gadget, engineAt: at[0], energyAt: at[1] });
        if (all(b, needs) && !Build.check(b, open).length) out.push(b);
      } }
  }
  return out;
}
const width = (k) => { const s = CARGO[k].shape; return s[0] === 'box' ? s[1] : s[0] === 'ball' ? 2 * s[1] : Math.max(...s[1].map((p) => p[0])) - Math.min(...s[1].map((p) => p[0])); };
// how sensible a machine looks to somebody who knows the game: the middle of everything, room for the load, an engine that suits the region
function odd(b, cargo, region) {
  const g = Build.geometry(b), room = g.bed.x1 - g.bed.x0, want = cargo.reduce((a, k) => a + width(k) + 0.03, b.spare ? 0.5 : 0);
  return Math.abs(b.length - (b.clearance > 2 ? 3 : 2.5)) + Math.abs(b.clearance - 1.6) * 0.8 + Math.abs(b.wheelF - 2) * 0.7 + [0.9, 0, 0.3][b.bed] + Math.max(0, want - room) * 4 +
    ({ petrol: 0.5, electric: region === 'snow' ? 0.6 : 0.2, diesel: 0.8, turbo: 0.3 })[b.engine] + ({ tankS: 0.4, batLight: 0.4, batQuick: 0.2, tankL: 0.1, batHeavy: 0.5, batSolar: region === 'volcano' ? 2 : 0.3 })[b.energy] + (b.gear === 'fast' ? 0.3 : 0) + (b.engineAt === 'front' && b.energyAt === 'rear' ? 0 : 0.35);
}
// the n most sensible ones, not two of the same shape
function best(list, n, cargo, region) {
  const out = [], seen = new Set();
  for (const [, b] of list.map((b) => [odd(b, cargo, region), b]).sort((a, c) => a[0] - c[0])) { const k = [b.length, b.clearance, b.wheelF, b.gear].join(); if (seen.has(k)) continue; seen.add(k); out.push(b); if (out.length >= n) break; }
  return out;
}
const OWNER = [[1, 2, null], [2, 2, 'wing'], [2, 3, null]].map(([clearance, w, gadget]) => ({ length: 4, clearance, wheelF: w, wheelR: w, engine: 'turbo', energy: 'tankL', gadget }));
function usual(open) {
  const first = (l) => l.find((k) => open.includes(k));
  return [{}].concat(OWNER).map((o) => { const b = Object.assign(Build.default(), o); if (!open.includes(b.engine)) b.engine = 'petrol'; if (!open.includes(b.energy)) b.energy = first(['tankL', 'tankS']); if (!open.includes(b.gadget)) b.gadget = null; return b; }).filter((b) => !Build.check(b, open).length);
}

// ---------- hands ----------
// after gate-check.js: a person who tries again and again with another style, from the last mailbox
const STYLES = [{ every: 8 }, { every: 7, nerve: 1.25 }, 'gas', { every: 9, nerve: 0.85 }, { every: 6, nerve: 1.6 }, 'gas', { every: 7, nerve: 2.2 }];
function gadgets(run, inp, wait) { const t = run.build.gadget, x = run.car.body.x; if ((t === 'winch' || t === 'spring') && wait > 0.7 && !run.gadget.active) inp.gadget = run.t % 0.5 < 0.1; if (t === 'booster' && run.car.grounded && run.t > 3 && Track.slopeAt(run.track, x + 4) > 0.15) inp.gadget = true; return inp; }
function gasHand() {
  let wait = 0;
  return (run) => {
    const c = run.car, b = c.body, inp = { gas: 1, brake: 0, horn: run.t % 3 < 0.2, gadget: false };
    if (!c.grounded) { const e = Utils.angle(b.a - Bot.landing(run)) + b.w * 0.3; inp.gas = e < -0.1 ? 1 : 0; inp.brake = e > 0.1 ? 1 : 0; } else if (Utils.angle(b.a - Track.slopeAt(run.track, b.x, run.geometry.wheelbase / 2, b.y)) > 0.5) inp.gas = 0;
    wait = Math.abs(c.speed) < 0.6 ? wait + Sim.DT : 0;
    return gadgets(run, inp, wait);
  };
}
// after child-check.js: looks four or five times a second, reacts late, holds the gas, learns from its failures; it also presses the gadget when it stands, and changes the wheels where the other pair suits better
function childHand(k, rnd) {
  let next = 0, now = [0, 0], wait = 0; const q = [];
  return (r) => {
    const b = r.car.body;
    if (r.t >= next) {
      next = r.t + 0.18 + rnd() * 0.09;
      let gas = 1, brake = 0; const v = r.speed, air = r.car.air || 0, bend = Track.slopeAt(r.track, b.x + 3 + v * 0.5) - Track.slopeAt(r.track, b.x + 1);
      if (k.calm > 0 && air > 0.1) { gas = b.a < -0.35 ? 1 : 0; if (k.calm > 1 && b.a > 0.35) brake = 1; }
      else { const w = r.car.wheels, both = w[0].contact && w[w.length - 1].contact, lift = both ? 0 : b.a - Track.slopeAt(r.track, b.x, 1); if (lift > k.nose || (lift > k.nose * 0.6 && b.w > 0.6)) gas = 0; }
      if (v > k.top || (k.top < 13 && bend < -0.25 && v > k.top * 0.75)) gas = 0;
      if (v > k.top + 3) brake = 1;
      q.push([r.t + 0.2 + rnd() * 0.15, [gas, brake]]);
    }
    while (q.length && q[0][0] <= r.t) now = q.shift()[1];
    if (r.build.spare && r.bot) { const inp = { gas: 0, brake: 0, horn: false, gadget: false }; if (Bot.swap(r, r.bot, b.x, r.car.speed, inp)) return inp; }
    wait = Math.abs(r.car.speed) < 0.6 ? wait + Sim.DT : 0;
    return gadgets(r, { gas: now[0], brake: now[1], horn: r.t % 5 < 0.2 && r.t > 5, gadget: false }, wait);
  };
}
function learn(k, cause, rnd) {
  if (/^tip/.test(cause)) { k.calm = Math.min(2, k.calm + (rnd() < 0.6 ? 1 : 0)); if (rnd() < 0.5) k.nose = Math.max(0.35, k.nose - 0.12); if (k.calm > 1 && rnd() < 0.5) k.top = Math.max(7, Math.min(13, k.top) - 1); }
  else if (cause === 'cargo') k.top = Math.max(6.5, Math.min(13, k.top) - 1.5);
  else { k.top = Math.min(99, k.top + 4); k.nose = Math.min(0.9, k.nose + 0.1); }
}
// one machine and one person: { pass, tries, time, cause, x }. o: { track, build, cargo, difficulty, upgrades, tries, child: what it knows, seed }
function person(o) {
  const run = Sim.create({ track: o.track, build: o.build, cargo: o.cargo, difficulty: o.difficulty, upgrades: o.upgrades, seed: 1, quiet: true }), rnd = Utils.rng(o.seed || 1), at = {};
  let last = null;
  for (let n = 1; n <= o.tries; n++) {
    const s = o.child ? null : STYLES[(n - 1) % STYLES.length], hand = o.child ? childHand(o.child, rnd) : s === 'gas' ? gasHand() : Bot.drive, t0 = run.t;
    run.driver = s && s !== 'gas' ? s : null; run.bot = o.child && o.build.spare ? {} : null;
    let far = run.car.body.x, farT = run.t;
    while (!run.over && run.t - t0 < 110 && run.t - farT < (o.patience || 9)) {
      Sim.step(run, hand(run));
      if (run.wantSwap) { run.wantSwap = false; const b = run.bot; Sim.swapGear(run); if (b) run.bot = b; }
      if (run.car.body.x > far + 0.5) { far = run.car.body.x; farT = run.t; }
    }
    if (run.over === 'delivered') return { pass: true, tries: n, time: run.t - t0 };
    if (!run.over) { run.over = 'failed'; run.cause = 'slow'; run.causeX = run.car.body.x; }
    last = { cause: run.cause, x: Math.round(run.causeX) };
    if (o.child) learn(o.child, run.cause, rnd); else { const key = last.cause + Math.round(last.x / 12); if ((at[key] = (at[key] || 0) + 1) >= (o.patience ? 3 : 2)) break; }
    Sim.respawn(run);
  }
  return Object.assign({ pass: false, tries: o.tries }, last);
}

// ---------- one road ----------
// rec: { who, asks, third, level, seed, from }; full: more children and more tries. -> { ok, why, par, tries, build }
function trial(rec, full) {
  const c = CUSTOMERS[rec.who], open = Track.partsAt(rec.from), up = L.upgradesAt(rec.from), top = L.upgradesFull();
  let d, track; const o = Object.assign({ region: c.region, cargo: c.cargo }, rec);
  try { d = Special.make(o); track = Track.compile(Object.assign({ id: 'special' }, d), 1); } catch (e) { return { ok: false, why: 'compile ' + e.message }; }
  const len = Math.round(track.length), coins = track.things.filter((q) => q.type === 'coin').length;
  const out = { ok: false, len, coins, profile: null };
  if (len < 200 || len > 325) return Object.assign(out, { why: 'length ' + len });
  const list = machines(d.needs, open), good = best(list, 6, c.cargo, c.region), kids = (b, n, tries) => Array.from({ length: n }, (_, i) => person({ track, build: b, cargo: c.cargo, difficulty: 'easy', upgrades: up, tries, child: { calm: i % 3 ? 1 : 0, top: i % 2 ? 99 : 13, nose: 0.75 }, seed: (full ? 211 : 11) + i }));
  if (!good.length) return Object.assign(out, { why: 'no machine' });
  const causes = {};
  for (const b of good) {
    const r = person({ track, build: b, cargo: c.cargo, difficulty: 'medium', upgrades: up, tries: 2 });
    if (!r.pass) { const k = r.cause + '@' + r.x; causes[k] = (causes[k] || 0) + 1; continue; }
    const k = kids(b, full ? 7 : 5, 6), t = k.map((q) => (q.pass ? q.tries : 7)).sort((x, y) => x - y)[k.length >> 1];
    if (t > (full ? 4 : 3)) { const w = k.find((q) => !q.pass) || {}; causes['child ' + w.cause + '@' + w.x] = 1; continue; }
    Object.assign(out, { build: b, bot: r.tries, child: t, par: Math.round(Math.max(r.tries === 1 ? r.time : 0, len / 9) * 1.3) }); break;
  }
  if (!out.build) return Object.assign(out, { why: 'hard: ' + Object.keys(causes).join(' ') });
  // who must not arrive: the usual ones, and for every question the most sensible machine that lacks only its answer
  // the search asks the usual one and the turbo with the wing, the check all of them, longer
  let idle = null; const tries = full ? 9 : 5, wrong = (full ? usual(open) : usual(open).filter((b, i) => !i || b.gadget || b.engine !== 'turbo').slice(0, 2)).map((b) => ['usual', b]);
  d.asks.forEach((a, i) => {
    const rest = Special.needs(d.asks.filter((_, k) => k !== i), c.cargo), own = Special.needs([a], c.cargo), l = machines(rest, open).filter((b) => !all(b, own));
    if (!l.length) idle = a;
    best(l, full ? 2 : 1, c.cargo, c.region).forEach((b) => wrong.push([a, b]));
  });
  if (idle) return Object.assign(out, { why: 'idle: ' + idle });            // who can do the other one can do this one too: that is no second question
  for (const [a, b] of wrong) {
    if (all(b, d.needs)) continue;
    const r = person({ track, build: b, cargo: c.cargo, difficulty: 'medium', upgrades: top, tries, patience: full ? 14 : 0 });
    if (r.pass) return Object.assign(out, { why: 'without ' + a + ': ' + L.name(b) });
  }
  out.ok = true;
  return out;
}
// ---------- the workers ----------
if (!isMainThread) { parentPort.on('message', ({ k, rec, full }) => { let r; try { r = trial(rec, full); } catch (e) { r = { ok: false, why: 'error ' + e.stack.split('\n').slice(0, 2).join(' ') }; } parentPort.postMessage(Object.assign(r, { k })); }); return; }

const args = process.argv.slice(2), has = (f) => args.includes(f), opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args[i + 1]; };
const only = (opt('--only', '') || '').split(',').filter(Boolean), JOBS = Math.min(3, +opt('--jobs', 1)), FILE = path.join(L.ROOT, 'data/special-roads.js');
const workers = Array.from({ length: JOBS }, () => new Worker(__filename));
// runs one job after another on every worker; next() -> { rec, full } or null, done(job, result)
// What was driven is remembered in the temp folder while the sim, the pieces and the rules of a trial stay the same, so that a search that was stopped goes on.
const TEXT = fs.readFileSync(__filename, 'utf8'), STORE = path.join(os.tmpdir(), 'hill-courier-special.json'), MARK = Utils.hashText(L.FILES.map((f) => fs.readFileSync(path.join(L.ROOT, f), 'utf8')).join('') + TEXT.slice(TEXT.indexOf('// ---------- machines'), TEXT.indexOf('// ---------- the workers')));
let memory = {}; try { const m = JSON.parse(fs.readFileSync(STORE, 'utf8')); if (m.mark === MARK) memory = m.roads; } catch (e) { /* the first time */ }
const keyOf = (q, full) => [q.who, q.asks.join('+'), q.level > 2 && q.third || '-', q.level, q.seed, q.from, full ? 'full' : ''].join(' ');
let put = 0; const remember = (q, full, r) => { memory[keyOf(q, full)] = { ok: r.ok, why: r.why, par: r.par, len: r.len, child: r.child, coins: r.coins, name: r.build ? L.name(r.build) : r.name }; if (++put % 5 === 0) keep(); };
const keep = () => fs.writeFileSync(STORE, JSON.stringify({ mark: MARK, roads: memory }));
const drive = (next, done) => Promise.all(workers.map((w) => new Promise((ok, fail) => {
  let job; w.removeAllListeners(); w.on('error', fail);
  const give = () => { for (job = next(); job && memory[keyOf(job.rec, job.full)]; job = next()) done(job, memory[keyOf(job.rec, job.full)]); if (job) w.postMessage({ rec: job.rec, full: job.full, k: 0 }); else ok(); };
  w.on('message', (r) => { remember(job.rec, job.full, r); done(job, Object.assign(r, { name: r.build && L.name(r.build) })); give(); }); give();
})));

// ---------- the limits of the scales: between the lightest and the usual weight of the machines that hold all the rest ----------
function limit(ask, others, c, open) {
  const rest = Special.needs(others, c.cargo); if (!rest) return null;
  const load = Special.weigh(c.cargo), m = machines(rest, open).filter((b) => odd(b, c.cargo, c.region) < (ask === 'heavy' ? 9 : 6.5)).map((b) => Build.geometry(b).mass).sort((a, b) => a - b); if (m.length < 6) return null;
  const q = (s) => m[Math.floor((m.length - 1) * s)], v = ask === 'heavy' ? Math.max(q(0.9), m[m.length - 1] - 90) : Math.min(q(0.12), m[0] + 75);
  return ask + Math.round((v + load) / 10) * 10;
}
// a question that everybody can do who can do the others is no question
const idle = (asks, c, open) => asks.some((a, i) => { const own = Special.needs([a], c.cargo); return machines(Special.needs(asks.filter((_, k) => k !== i), c.cargo), open).every((b) => all(b, own)); });
// the first delivery before which all its parts are open and its customer is known
function fromOf(asks, c) { let n = Math.max(11, c.met + 1); while (n < 34 && !asks.every((a) => Special.open(a, c.region, Track.partsAt(n)))) n++; return n > 33 ? 33 : n; }

// pairs that no machine does well
const NEVER = ['lock,river', 'buttons,river', 'river,stumps', 'grid,hook', 'bog,hook', 'hook,sand', 'heavy,hook', 'heavy,river', 'hook,pull', 'hook,ice'], never = (a, b) => NEVER.includes([a, b].sort().join());      // a slow machine does not come near enough to the hook; a long or a high one does not climb out of the river
async function make() {
  const ask = opt('--ask', ''), had = new Set(before.map((s) => { const p = s.split(' '); return p[0] + ' ' + p[1].split('+').map((a) => Special.split(a)[0]).sort().join(); }));
  const per = +opt('--per', 5), TRIES = +opt('--tries', 5), rows = [], jobs = [], bad = {}, t0 = Date.now();
  for (const who of Object.keys(CUSTOMERS)) {
    const c = CUSTOMERS[who], ids = Object.keys(Special.ASKS).filter((a) => { const q = Special.ASKS[a]; const has = (k) => c.cargo.includes(k); return (q.where === null || q.where[c.region]) && !(q.load === 'bell' && !has('bell')) && !(q.load === 'wet' && !has('aquarium')) && !(has('bell') && ['light', 'thin', 'wall', 'mirror', 'canyon', 'slide', 'river'].includes(a)) && !(a === 'heavy' && c.region === 'moon'); });
    if (only.length && !only.includes(who) && !only.includes(c.region)) continue;
    const pairs = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (!never(ids[i], ids[j]) && (!ask || ids[i] === ask || ids[j] === ask) && !had.has(who + ' ' + [ids[i], ids[j]].sort().join())) pairs.push([ids[i], ids[j]]);
    // mixed, in an order that another pair more or less does not change
    // and for the later customers first the pairs that ask for a part: shapes alone are the beginning
    const plain = (a) => !Special.ASKS[a].parts.length;
    pairs.forEach((p) => { p.r = Utils.rng(Utils.hashText(who + p.join()))() + (c.met > 10 && plain(p[0]) && plain(p[1]) ? 0.6 : 0); }); pairs.sort((a, b) => a.r - b.r);
    jobs.push({ who, c, ids, pairs, got: 0 });
  }
  // a family: a customer and a pair; its three levels are found one after another
  // the first customers get more: who has just opened the special delivery has only them
  const want = (j) => (j.c.met < 11 && !has('--add') ? per + 2 : per);
  const fams = [];
  for (const j of jobs) for (const p of j.pairs) fams.push({ j, pair: p.slice(0, 2), level: 1, n: 0, seeds: [] });
  const state = { i: 0 }, triples = new Set(before.map((s) => { const p = s.split(' '); return p[1].split('+').concat(p[2] === '-' ? [] : p[2]).map((q) => Special.split(q)[0]).sort().join('+'); }));             // no three questions twice: they could come on two days in a row
  function setup(f) {
    const { c, ids } = f.j, scale = (a, o) => (['light', 'thin', 'heavy'].includes(a) ? 1 : 0), from0 = fromOf(f.pair, c), open = Track.partsAt(from0);
    let asks = f.pair.slice(); const s = asks.findIndex((a) => scale(a));
    if (asks.filter((a) => scale(a)).length > 1) return false;
    if (s >= 0) { const l = limit(asks[s], [asks[1 - s]], c, open); if (!l) return false; asks[s] = l; }
    const nd = Special.needs(asks, c.cargo); if (!nd || !machines(nd, open).length || idle(asks, c, open)) return false;
    // the third question: one that is open at the same time and goes with both
    const rnd = Utils.rng(Utils.hashText(f.j.who + f.pair.join())), third = ids.filter((a) => !f.pair.includes(a) && !f.pair.some((b) => never(a, b)) && !scale(a) && fromOf([a], c) <= from0 && !(a === 'slide' || a === 'canyon')).map((a) => [rnd(), a]).sort((a, b) => a[0] - b[0]).map((q) => q[1]).slice(0, 7).filter((a) => { const q = Special.needs(asks.concat([a]), c.cargo); return q && JSON.stringify(q) !== JSON.stringify(nd) && machines(q, open).length > 4 && !idle(asks.concat([a]), c, open); });
    Object.assign(f, { asks, from: from0, thirds: asks.includes('slide') ? [] : third, third: null });      // a slide and two more would be too long
    return true;
  }
  // round robin over the customers, so that everybody gets roads
  const order = []; for (let k = 0; fams.some((f) => !f.put); k++) for (const j of jobs) { const f = fams.find((q) => q.j === j && !q.put); if (f) { f.put = true; order.push(f); } }
  const live = [];
  // a pair that three customers have already comes last
  const often = {}, later = [];
  const fresh = () => { while (state.i < order.length || later.length) { const f = state.i < order.length ? order[state.i++] : later.shift(), p = f.pair.slice().sort().join(); if (f.j.got >= want(f.j)) continue; if (often[p] >= 3 && state.i < order.length) { later.push(f); continue; } if (setup(f)) { f.j.got++; often[p] = (often[p] || 0) + 1; return f; } } return null; };
  const next = () => { const f = live.shift() || fresh(); if (!f) return null; if (f.level === 3 && f.third === null) { const three = (a) => f.asks.concat(a).map((q) => Special.split(q)[0]).sort().join('+'); while (f.thirds.length && triples.has(three(f.thirds[0]))) f.thirds.shift(); f.third = f.thirds.shift() || ''; if (f.third) triples.add(three(f.third)); } return { f, rec: { who: f.j.who, asks: f.asks, third: f.third || null, level: f.level, seed: ++f.n, from: f.from }, full: has('--strict') }; };
  const done = ({ f, rec }, r) => {
    const name = `${f.j.who} ${f.asks.join('+')}${f.level === 3 && f.third ? '+' + f.third : ''} ${f.level}:${rec.seed}`;
    if (r.ok) { f.seeds[f.level - 1] = rec.seed + ':' + r.par; f.miss = 0; if (has('--list')) console.log(`ok ${name} ${r.len} m, par ${r.par}, child ${r.child}, ${r.name}`); f.level++; if (f.level > 3) { rows.push(f); if (rows.length % 10 === 0) { console.log(`${rows.length} families, ${Math.round((Date.now() - t0) / 1000)} s`); write(rows); } return; } live.unshift(f); return; }
    const k = (r.why || '').split(/[@:]/)[0]; f.asks.concat(f.level === 3 && f.third ? [f.third] : []).forEach((a) => { const q = bad[Special.split(a)[0]] || (bad[Special.split(a)[0]] = {}); q[k] = (q[k] || 0) + 1; });
    if (has('--list')) console.log(`-- ${name} ${r.why}`);
    f.miss = (f.miss || 0) + 1;
    if (f.level === 3 && f.third && f.miss >= 3) { f.third = null; f.miss = 0; live.unshift(f); return; }        // another third question
    if (f.miss < TRIES && !/^(no machine)/.test(r.why)) { live.unshift(f); return; }
    f.j.got--; often[f.pair.slice().sort().join()]--;                                          // this pair does not work here
  };
  await drive(next, done);
  write(rows);
  console.log(`${rows.length} families of ${order.length} pairs, ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const a in bad) console.log('  ' + a + ': ' + Object.entries(bad[a]).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, n]) => k + ' ' + n).join(', '));
}
function write(rows) {
  const keep = has('--add') ? before : only.length && fs.existsSync(FILE) ? read().filter((s) => { const w = s.split(' ')[0]; return !only.includes(w) && !only.includes(CUSTOMERS[w].region); }) : [];
  const lines = keep.concat(rows.map((f) => [f.j.who, f.asks.join('+'), f.third || '-', f.from, ...f.seeds].join(' ')));
  save(lines);
}
function save(lines) {
  const mix = lines.map((s) => [Utils.hashText(s), s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  fs.writeFileSync(FILE, `'use strict';

// Hill Courier — the recipes of the special deliveries, written by tools/special-check.js --make: do not edit by hand. Each of them was driven there and
// can be solved with the parts that are open before the delivery "from" (the rules are in the head of the tool). The order is mixed once and for all: it is the calendar.
// A line: customer, two questions (sim/special.js, a number is a limit in kg), the third question of level 3, from, then for the levels 1, 2, 3 the seed and the time for the star.

const SPECIAL_ROADS = [
${mix.map((s) => "  '" + s + "'").join(',\n')}
];
`);
}
const read = () => new Function(fs.readFileSync(FILE, 'utf8') + '\nreturn SPECIAL_ROADS;')();
const before = has('--add') ? read() : [];              // the rows that stay

// ---------- --mend: no three questions twice ----------
// two families with the same three questions could meet on two days in a row: the later one gets another third question, with a new road for level 3, or goes
async function mend() {
  const list = read(), used = new Set(), jobs = [], name = (l) => l.map((a) => Special.split(a)[0]).sort().join('+'), out = [];
  for (const line of list) {
    const [who, asks, third, from] = line.split(' '), c = CUSTOMERS[who], two = asks.split('+'), k = name(two.concat(third === '-' ? [] : third)), open = Track.partsAt(+from);
    if (third === '-' || !used.has(k)) { used.add(k); out.push(line); continue; }
    const own = two.map((a) => Special.split(a)[0]), free = Object.keys(Special.ASKS).filter((a) => !own.includes(a) && !own.some((b) => never(a, b)) && !['light', 'thin', 'heavy', 'slide', 'canyon', 'salt', 'pull'].includes(a) && Special.open(a, c.region, open) && (q => q && machines(q, open).length > 4)(Special.needs(two.concat(a), c.cargo)) && !idle(two.concat(a), c, open));
    jobs.push({ who, asks: two, from: +from, line, free, seed: 30 });
  }
  let job = null;
  await drive(() => {
    for (;;) {
      if (!job) { job = jobs.shift(); if (!job) return null; }
      while (job.free.length && used.has(name(job.asks.concat(job.free[0])))) job.free.shift();
      if (!job.free.length) { console.log('gone: ' + job.line); job = null; continue; }
      if (++job.seed > 33) { job.free.shift(); job.seed = 30; continue; }
      return { rec: { who: job.who, asks: job.asks, third: job.free[0], level: 3, seed: job.seed, from: job.from }, full: false };
    }
  }, ({ rec }, r) => {
    console.log((r.ok ? 'ok ' : '-- ') + rec.who + ' ' + rec.asks.join('+') + '+' + rec.third + ' ' + rec.seed + ' ' + (r.why || ''));
    if (!r.ok) return;
    used.add(name(rec.asks.concat(rec.third))); const p = job.line.split(' '); p[2] = rec.third; p[6] = rec.seed + ':' + r.par; out.push(p.join(' ')); job = null;
  });
  save(out); console.log(out.length + ' families, no three questions twice');
}

// ---------- the check ----------
// core/daily.js itself with a player made of two numbers: the next delivery, and how many special ones are done
function dailyOf(list) {
  const me = { n: 11, count: 0 }, Save = { data: { get parts() { return Track.partsAt(me.n); }, special: { get count() { return me.count; } } }, isDone: () => false }, Progress = { isOpen: (d) => d.n <= me.n };
  const src = ['data/special.js', 'core/daily.js'].map((f) => fs.readFileSync(path.join(L.ROOT, f), 'utf8')).join('\n');
  const D = new Function('SPECIAL_ROADS', 'Utils', 'Track', 'Special', 'Save', 'Progress', 'STORY', 'DIFFICULTIES', 'tr', src + '\nreturn Daily;')(list, Utils, Track, Special, Save, Progress, { clues: {}, people: {} }, ['easy', 'medium', 'hard'], (s) => s);
  return { D, me };
}
// how much two roads differ: the questions they share, which part of their ups and downs does not lie at the same place (0: the same road, 1: nothing in common), and which part of the ground
const shapes = {};
function shapeOf(D, id) {
  if (shapes[id]) return shapes[id];
  const d = D.road(id), t = Track.compile(d, Utils.hashText(id)), h = [], m = []; let i = 0; const p = t.profile, at = (x) => { while (i < p.length - 2 && p[i + 1][0] < x) i++; return p[i]; };
  for (let x = t.startX; x < t.finishX; x += 2) { h.push(Track.heightAt(t, x)); m.push(at(x)[2]); }
  return shapes[id] = { h, m, asks: d.asks.map((a) => Special.split(a)[0]) };
}
function apart(a, b) {
  const n = Math.min(a.h.length, b.h.length); let sum = 0, all = 0, mat = 0;
  for (let i = 1; i < n; i++) { const p = a.h[i] - a.h[i - 1], q = b.h[i] - b.h[i - 1]; sum += Math.abs(p - q); all += Math.abs(p) + Math.abs(q); mat += a.m[i] !== b.m[i] ? 1 : 0; }
  return { slope: sum / (all || 1), ground: mat / n, asks: a.asks.filter((q) => b.asks.includes(q)).length };
}
const PLAIN = 0.25, WEEKS = 21;                           // at least a quarter of the ups and downs are others than the day before (most roads are far over it: the median is printed); and how many days nothing comes twice
// --mix: which word of SPECIAL.mix makes the groups of the calendar most equal, for every state of the game (two roads that look alike may still be neighbours: --n 0 tells)
function mix(list) {
  const q = list.map((s) => { const p = s.split(' '); return { pair: p[1].replace(/\d+/g, '').split('+').sort().join('+'), from: +p[3] }; }), all = [];
  for (let i = 0; i < 5000; i++) { let worst = 1; for (const n of [11, 13, 16, 20, 25, 30, 33]) { const c = [0, 0, 0], l = q.filter((x) => x.from <= n); l.forEach((x) => c[Utils.hashText('m' + i + x.pair) % 3]++); worst = Math.min(worst, Math.min(...c) * 3 / l.length); } all.push(['m' + i, worst]); }
  all.sort((a, b) => b[1] - a[1]);
  console.log('the best words, and the shortest group in % of a third: ' + all.slice(0, 12).map(([w, v]) => `${w} ${Math.round(v * 100)}`).join(', ') + '. Take the first one with which --n 0 misses nothing.');
}
function calendar() {
  const list = read(), { D, me } = dailyOf(list), days = 400, first = 20800; let bad = 0;
  if (has('--mix')) { mix(list); return 0; }
  const miss = (t) => { bad++; console.log('  MISSED: ' + t); };
  console.log(list.length + ' families, three levels each; groups of ' + D.groups.map((g) => g.length).join(', '));
  console.log('next | families | days until a road comes again | the smallest difference from the day before: slope, ground');
  let least = [9, 9], sharing = 0, two = 0, slopes = [], all = 0, sameWho = 0;
  for (let n = 11; n <= 34; n++) {
    me.n = Math.min(n, 33); me.count = (n - 11) * 2;
    const own = list.filter((_, i) => D.can(D.list[i])).length, seen = {}; let prev = null, near = [9, 9], again = 999;
    for (let k = 0; k < days; k++) {
      const q = D.pick(first + k); if (!q) { miss('no road before No. ' + n + ' on day ' + k); break; }
      const key = q.who + ' ' + q.asks, id = D.idOf(q, D.level(), D.TODAY), s = shapeOf(D, id);
      if (!D.can(q)) miss('a part is not open: ' + key);
      if (key in seen) again = Math.min(again, k - seen[key]); seen[key] = k;
      if (prev) {
        const a = apart(prev.s, s); all++; if (a.asks) sharing++; if (a.asks > 1) two++; slopes.push(a.slope); if (prev.q.who === q.who) sameWho++;
        if (prev.q.pair === q.pair) miss('the same pair on two days: ' + prev.key + ' / ' + key);
        if (a.asks > 2) miss('the same three questions like the day before: ' + key);
        if (a.slope < PLAIN) miss('a road like the day before: ' + prev.key + ' / ' + key);
        near = [Math.min(near[0], a.slope), Math.min(near[1], a.ground)];
      }
      prev = { q, s, key };
    }
    least = least.map((v, i) => Math.min(v, near[i]));
    if (again < WEEKS) miss('before No. ' + n + ' a road comes again after ' + again + ' days');
    if (n < 14 || n % 5 === 0 || n === 34) console.log(String(n).padStart(4) + ' | ' + String(own).padStart(8) + ' | ' + String(again === 999 ? '> ' + days : again).padStart(8) + ' | ' + near.map((v) => v.toFixed(2)).join(', '));
  }
  console.log(`one question of the day before comes again on ${Math.round(sharing / all * 100)} % of the days, two on ${(two / all * 100).toFixed(1)} %; ups and downs that are others than the day before: at least ${Math.round(least[0] * 100)} %, in the median ${Math.round(slopes.sort((a, b) => a - b)[slopes.length >> 1] * 100)} %; the same customer on ${Math.round(sameWho / all * 100)} %`);
  return bad;
}
async function again() {
  const list = read(), N = Math.min(+opt('--n', 300), list.length * 3), recs = []; if (!N) return 0;
  // spread over the list; every second one with the parts and the upgrades of a later time than its first
  for (let i = 0; i < N; i++) { const k = Math.floor(i * list.length * 3 / N), [who, asks, third, from, ...s] = list[Math.floor(k / 3)].split(' '), level = k % 3 + 1; recs.push({ who, asks: asks.split('+'), third: third === '-' ? null : third, level, seed: +s[level - 1].split(':')[0], from: i % 2 && !has('--quick') ? Math.min(33, +from + 6 + i % 7) : +from, line: list[Math.floor(k / 3)] }); }
  let i = 0, ok = 0; const hard = [], easy = [], tries = [], t0 = Date.now(), lens = [], coins = [], off = new Set();
  await drive(() => (i < recs.length ? { rec: recs[i++], full: !has('--quick') } : null), ({ rec }, r) => {
    const name = `${rec.who} ${rec.asks.join('+')}${rec.level > 2 && rec.third ? '+' + rec.third : ''} level ${rec.level}, before No. ${rec.from}`;
    if (r.ok) { ok++; tries.push(r.child); lens.push(r.len); coins.push(r.coins); } else { (/^without/.test(r.why) ? easy : hard).push(name + ': ' + r.why); off.add(rec.line); }
    if (has('--list')) console.log((r.ok ? 'ok ' : '-- ') + name + (r.ok ? ` ${r.len} m, child ${r.child}` : ' ' + r.why));
    if ((ok + hard.length + easy.length) % 60 === 0) console.log(`  ${ok + hard.length + easy.length} of ${recs.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
  });
  const mid = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
  console.log(`${recs.length} roads driven: ${ok} good, ${hard.length} too hard, ${easy.length} without a question's answer; child: median of ${mid(tries)} tries, at most ${Math.max(...tries)}; length ${Math.min(...lens)} to ${Math.max(...lens)} m, coins ${Math.min(...coins)} to ${Math.max(...coins)}`);
  hard.concat(easy).forEach((t) => console.log('  ' + t));
  if (has('--prune')) { save(list.filter((l) => !off.has(l))); console.log(off.size + ' families taken off the list, ' + (list.length - off.size) + ' left'); return 0; }
  return hard.length + easy.length;
}

(async () => {
  if (has('--make') || has('--mend')) { await (has('--make') ? make() : mend()); keep(); workers.forEach((w) => w.terminate()); return; }
  const bad = calendar() + await again();
  keep();
  workers.forEach((w) => w.terminate());
  console.log('special-check: ' + (bad ? bad + ' goals missed' : 'OK'));
  process.exit(bad ? 1 : 0);
})();
