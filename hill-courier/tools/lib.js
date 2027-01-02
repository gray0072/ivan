'use strict';

// Hill Courier — loads the sim into Node for the checks (no DOM): const G = require('./lib.js').load();
// G has the globals of the game's files: Build, Track, Sim, Bot, Events, PARTS, SHAPE, … Each load() is a fresh copy.
// Also: drive(G, {…}) runs one delivery with the bot or with a fixed input; random builds for the samples, and machines that hold what a road asks for
// (`needs` of a delivery: holds, meets, buildsFor, sensible); store() keeps the results of a check in the temp folder.

const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');

// the order of the <script> tags in index.html that the sim needs
const FILES = ['constants.js', 'data/parts.js', 'data/cargo.js', 'data/blueprints.js',
  ...fs.readdirSync(path.join(ROOT, 'data/tracks')).filter((f) => f.endsWith('.js')).sort().map((f) => 'data/tracks/' + f),
  'core/utils.js', 'core/events.js', 'sim/physics.js', 'sim/collide.js', 'sim/build.js', 'sim/track.js', 'sim/surfaces.js',
  'sim/vehicle.js', 'sim/cargo.js', 'sim/hazards.js', 'sim/barriers.js', 'sim/sim.js', 'sim/bot.js', 'sim/special.js'];
const NAMES = ['SHAPE', 'MASS', 'PHYS', 'DRIVE', 'GROUND', 'MATS', 'STICKY', 'RULES', 'DIFF', 'UPGRADES', 'UPGRADE_LEVELS', 'UPGRADE_Q', 'UPGRADE_PRICES', 'upgradeValue', 'upgradeValues', 'PAY', 'OLD_UPGRADES', 'CATCHER', 'GADGET', 'BRIDGE', 'BARRIER', 'WATER', 'EVENT', 'PARTS', 'START_PARTS', 'CARGO', 'BLUEPRINTS',
  'TRACKS', 'Utils', 'Events', 'CAT', 'Body', 'World', 'Terrain', 'Collide', 'PinJoint', 'Build', 'Track', 'Surfaces', 'Vehicle', 'Cargo', 'Hazards', 'Barriers', 'Sim', 'Bot', 'Special'];

function load() {
  // the same realm (no vm context): the numbers of the speed test are then those of a normal page
  const src = FILES.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^'use strict';/, '')).join('\n');
  return vm.runInThisContext(`(function () { 'use strict';\n${src.replaceAll('var TRACKS = typeof TRACKS === \'undefined\' ? {} : TRACKS;', '')}\nreturn { ${NAMES.join(', ')} }; })`.replace("'use strict';\n", "'use strict'; const TRACKS = {};\n"), { filename: 'hill-courier-sim.js' })();
}

// one delivery from start to end. o: { build, track | id, difficulty, driver: {every, nerve} (other hands for the bot), input: fn(run) (default: the bot), limit: s, patience: s without getting farther until it gives up (30), seed, onStep }
function drive(G, o) {
  const def = o.id ? G.Track.find(o.id) : null, track = o.track || G.Track.compile(def, 1);
  const run = G.Sim.create({ track, build: o.build || G.Build.default(), cargo: o.cargo || (def ? def.cargo : []), difficulty: o.difficulty || 'medium', upgrades: o.upgrades, seed: o.seed || 1, quiet: !o.loud }); run.driver = o.driver;
  const input = o.input || G.Bot.drive, limit = o.limit || Math.max(90, (track.par || 60) * 3), patience = o.patience || 30;
  let far = 0, farT = 0;                                                    // a driver who has not come any farther for so long gives up
  while (!run.over && run.t < limit && run.t - farT < patience) { G.Sim.step(run, input(run)); if (run.wantSwap) { run.wantSwap = false; const b = run.bot; G.Sim.swapGear(run); if (b && run.bot === null) run.swapped = true; if (b) run.bot = b; } if (run.distance > far + 0.5) { far = run.distance; farT = run.t; } if (o.onStep) o.onStep(run); }
  if (!run.over) { run.over = 'failed'; run.cause = 'slow'; run.causeX = run.car.body.x; }
  return run;
}

// the upgrades a player has, for the checks that want them (Sim.create's `upgrades`). AT: what the average child of tools/coins-check.js owns
// before delivery n, one digit an upgrade in the order of UPGRADES; after a change of the prices or the pay measure it again with
// node hill-courier/tools/coins-check.js --table
const AT = {1: '00000000', 2: '10000000', 3: '11000000', 4: '11110000', 5: '11111000', 6: '11111110', 7: '11111111', 8: '21111111', 9: '22111111', 10: '22221111', 11: '22222111', 12: '22222221', 13: '22222222', 14: '32222222', 15: '33222222', 16: '33332222', 17: '33333222', 18: '33333322', 19: '33333333', 20: '33333333', 21: '44333333', 22: '44433333', 23: '44444333', 24: '44444433', 25: '44444443', 26: '44444444', 27: '54444444', 28: '55444444', 29: '55544444', 30: '55554444', 31: '55555544', 32: '55555555', 33: '55555555'};
const upgradeKeys = ['engine', 'grip', 'suspension', 'energy', 'air', 'straps', 'catcher', 'gadgets'];
const upgradesAt = (n) => Object.fromEntries(upgradeKeys.map((k, i) => [k, +AT[Math.min(33, Math.max(1, n))][i]]));
const upgradesFull = () => Object.fromEntries(upgradeKeys.map((k) => [k, 10]));

// a random legal build from the open parts
function randomBuild(G, rnd, open) {
  const pick = (l) => l[Math.floor(rnd() * l.length)], of = (t) => Object.keys(G.PARTS[t]).filter((k) => open.includes(k));
  for (;;) {
    const b = Object.assign(G.Build.default(), { length: Math.floor(rnd() * 5), clearance: Math.floor(rnd() * 5), wheelF: Math.floor(rnd() * 5), wheelR: Math.floor(rnd() * 5),
      engineAt: pick(['front', 'mid', 'rear']), engineHigh: rnd() < 0.3, energyAt: pick(['front', 'mid', 'rear']), energyHigh: rnd() < 0.3, bed: Math.floor(rnd() * 3),
      engine: pick(of('engine')), energy: pick(of('energy')), gear: pick(of('gear')), gadget: rnd() < 0.5 && of('gadget').length ? pick(of('gadget')) : null });
    if (!G.Build.check(b, open).length) return b;
  }
}

// ---- what a road asks for: the `needs` of a delivery, see tools/gate-check.js. The same rules as Needs.holds in data/hints.js ----
const holds = (G, b, k, l) => (k === 'any' ? l.some((n) => Object.keys(n).every((q) => holds(G, b, q, n[q]))) : k === 'maxSize' ? G.Build.geometry(b).size <= l : k === 'minSize' ? G.Build.geometry(b).size >= l
  : k === 'maxMass' ? G.Build.geometry(b).mass <= l : k === 'minMass' ? G.Build.geometry(b).mass >= l : k === 'wheels' ? l.includes(Math.max(b.wheelF, b.wheelR)) : l.includes(b[k]) || (k === 'gear' && l.includes(b.spare)));
// does it hold all of them (and, when `not` is given, all but that one, which it breaks)?
const meets = (G, b, needs, not) => Object.keys(needs || {}).every((k) => (k === not) !== holds(G, b, k, needs[k]));
// the answers a player can use when he first meets the road: without the last `late` ones of `any`, which work only with (nearly) all upgrades
const early = (d) => (d.late && d.needs && d.needs.any ? Object.assign({}, d.needs, { any: d.needs.any.slice(0, -d.late) }) : d.needs || {});
// n random machines from the parts a player has before the delivery, which hold its needs; not: they break just this one
function buildsFor(G, d, n, rnd, not) {
  const open = G.Track.partsAt(d.n), needs = not ? d.needs || {} : early(d), out = [];
  // a random machine is given what the road asks for, most of the time; meets() sorts out the rest
  const give = (b, l, leave) => { for (const k of Object.keys(l)) { if (k === leave || !Array.isArray(l[k]) || rnd() > 0.9) continue; const v = l[k][Math.floor(rnd() * l[k].length)]; if (k === 'any') give(b, v, null); else if (k === 'wheels') b.wheelF = b.wheelR = v; else if (k in b) b[k] = v; } };
  for (let guard = 0; out.length < n && guard < 40000; guard++) { const b = randomBuild(G, rnd, open); if (d.needs) give(b, needs, not); if (meets(G, b, needs, not) && !G.Build.check(b, open).length) out.push(b); }
  return out;
}
// n well-built machines (even wheels, a low frame, the heavy things low) that break just the need `not`: what a good player brings who does not believe the sign. Random
// ones are mostly crooked and hide a leak: a light petrol engine on fast wheels flew over the canyon that was meant for the turbo, and no sample had shown it
function rivals(G, d, n, rnd, not) {
  const open = G.Track.partsAt(d.n), of = (t) => Object.keys(G.PARTS[t]).filter((k) => open.includes(k)), pick = (l) => l[Math.floor(rnd() * l.length)], out = [], seen = new Set();
  for (let guard = 0; out.length < n && guard < 20000; guard++) {
    const w = pick([1, 2, 3, 3, 4]), b = Object.assign(G.Build.default(), { length: pick([1, 2, 3, 4, 4]), clearance: pick([0, 1, 1, 2, 3]), wheelF: w, wheelR: w, bed: pick([0, 1, 2]), engineAt: pick(['front', 'front', 'mid']), energyAt: pick(['mid', 'rear']), engine: pick(of('engine')), energy: pick(of('energy')), gear: pick(of('gear')), gadget: pick([null, ...of('gadget')]) });
    if (d.needs) for (const k of Object.keys(d.needs)) { const v = d.needs[k]; if (k === not) continue; if (k === 'any') Object.entries(pick(v)).forEach(([q, l]) => { if (q === 'wheels') b.wheelF = b.wheelR = pick(l); else if (Array.isArray(l)) b[q] = pick(l); }); else if (k === 'wheels') b.wheelF = b.wheelR = pick(v); else if (Array.isArray(v)) b[k] = pick(v); }
    if (meets(G, b, d.needs, not) && !G.Build.check(b, open).length && !seen.has(name(b))) { seen.add(name(b)); out.push(b); }
  }
  return out;
}
// Machines a player with some sense would take to this road: n of them. The first three are always of the same kind: the usual one; a long low one with the best
// engine (the owner's); a quick one on big wheels. The others are drawn from the sensible half of the garage. Each then gets what the road asks for, with as little
// change as possible: a person keeps his machine and changes what the sign says.
function sensible(G, d, n) {
  const open = G.Track.partsAt(d.n), rnd = G.Utils.rng(300 + d.n), has = (...l) => l.find((k) => open.includes(k)), needs = early(d), out = [], seen = new Set();
  const draw = (...l) => l[Math.floor(rnd() * l.length)], usual = G.Build.default();
  const kinds = [{}, { length: 4, clearance: 1, engine: has('turbo', 'petrol'), energy: has('tankL', 'tankS') }, { length: 3, wheelF: 3, wheelR: 3, engine: has('turbo', 'petrol'), energy: has('tankL', 'tankS'), gear: has('fast', 'plain') }];
  for (let i = 0; out.length < n && i < n * 60; i++) {
    const w = draw(1, 2, 2, 3), b = Object.assign({}, usual, kinds[i] || { length: draw(1, 2, 3, 3, 4), clearance: draw(1, 2, 2, 3), wheelF: w, wheelR: Math.min(4, w + draw(0, 0, 1)), bed: draw(1, 1, 2), engineAt: draw('front', 'front', 'mid'), energyAt: draw('mid', 'rear'), engine: has(draw('petrol', 'diesel', 'electric', 'turbo'), 'petrol'), energy: has(draw('tankS', 'tankL'), 'tankS'), gear: has(draw('plain', 'plain', 'fast', 'tracks'), 'plain') });
    const c = fit(G, b, needs, open, i); if (!c || seen.has(name(c))) continue;
    seen.add(name(c)); out.push(c);
  }
  return out;
}
// the machine with the least change that holds the needs, or null. nth: which of several answers (any) it takes
function fit(G, build, needs, open, nth) {
  const b = Object.assign({}, build), asked = new Set(), near = (l, v) => l.slice().sort((x, y) => Math.abs(x - v) - Math.abs(y - v))[0], geo = () => G.Build.geometry(b), E = G.PARTS;
  const put = (l) => { for (const k in l) { const v = l[k]; if (k === 'any') { if (!v.some((o) => meets(G, b, o))) { const can = v.filter((o) => Object.values(o).every((q) => !Array.isArray(q) || typeof q[0] === 'number' || open.includes(q[0]))); put(can[nth % can.length]); } } else if (!Array.isArray(v) || holds(G, b, k, v)) { asked.add(k); continue; } else if (k === 'wheels') b.wheelF = b.wheelR = near(v, b.wheelR); else b[k] = typeof v[0] === 'number' ? near(v, b[k]) : v.find((p) => open.includes(p)); asked.add(k); } };
  put(needs);
  const fuel = () => { if (E.engine[b.engine].fuel === E.energy[b.energy].fuel) return; const t = asked.has('energy') ? 'engine' : 'energy', o = t === 'engine' ? 'energy' : 'engine'; b[t] = (t === 'engine' ? ['turbo', 'petrol', 'electric'] : ['tankL', 'tankS', 'batHeavy', 'batQuick', 'batLight']).find((k) => open.includes(k) && E[t][k].fuel === E[o][b[o]].fuel); };
  fuel();
  // kilograms and metres: one thing after another, the dearest first, until it fits
  const step = (list, done) => { for (const f of list) { if (done()) return; f(); } }, down = (k, to) => () => { if (!asked.has(k) && b[k] > to) b[k]--; }, up = (k, to) => () => { if (!asked.has(k) && b[k] < to) b[k]++; }, part = (k, v) => () => { if (!asked.has(k) && (v === null || open.includes(v))) { b[k] = v; fuel(); } };
  const legal = () => !G.Build.check(b, open).length, small = () => { if (!asked.has('wheelF') && !asked.has('wheels')) { b.wheelF = Math.max(0, b.wheelF - 1); b.wheelR = Math.max(0, b.wheelR - 1); } };
  if (needs.maxMass) step([part('engine', 'petrol'), part('energy', 'tankS'), part('gear', 'plain'), part('gadget', null), part('engine', 'electric'), part('energy', 'batLight'), down('length', 1), small, down('length', 1), down('bed', 0), small], () => geo().mass <= needs.maxMass && legal());
  if (needs.minMass) step([part('energy', 'tankL'), part('engine', 'diesel'), up('bed', 2), up('length', 4), part('gear', 'tracks'), part('gadget', 'magnet'), up('bed', 2), up('length', 4)], () => geo().mass >= needs.minMass);
  if (needs.maxSize) step([down('length', 1), down('length', 1), down('length', 1), small, small, down('length', 0), small], () => geo().size <= needs.maxSize && legal());
  if (needs.minSize) step([up('length', 4), up('length', 4), up('length', 4)], () => geo().size >= needs.minSize);
  const c = legal() ? b : G.Build.fix(b, open);
  return meets(G, c, needs) && !G.Build.check(c, open).length ? c : null;
}

// Results that stay in the temp folder until the code or the road changes: store('kids', code).of(def) is a plain object of this delivery, save(def) writes it
function store(name, code, fresh) {
  const DIR = path.join(os.tmpdir(), 'hill-courier-' + name), hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 20), all = {};
  const base = hash(FILES.filter((f) => !f.includes('data/tracks/')).map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + code);
  const file = (d) => path.join(DIR, d.id + '-' + hash(base + JSON.stringify(d)) + '.json');
  return {
    of(d) { if (!all[d.id]) { try { all[d.id] = fresh ? {} : JSON.parse(fs.readFileSync(file(d), 'utf8')); } catch (e) { all[d.id] = {}; } } return all[d.id]; },
    save(d) { fs.mkdirSync(DIR, { recursive: true }); for (const f of fs.readdirSync(DIR)) if (f.startsWith(d.id + '-') && Date.now() - fs.statSync(path.join(DIR, f)).mtimeMs > 864e5) fs.unlinkSync(path.join(DIR, f)); fs.writeFileSync(file(d), JSON.stringify(all[d.id])); },
  };
}

function name(b) { return `L${b.length} H${b.clearance} F${b.wheelF} R${b.wheelR} bed${b.bed} ${b.engine}@${b.engineAt}${b.engineHigh ? '+' : ''} ${b.energy}@${b.energyAt}${b.energyHigh ? '+' : ''} ${b.gear}${b.spare ? '+' + b.spare : ''}${b.gadget ? ' ' + b.gadget : ''}`; }

module.exports = { load, drive, randomBuild, holds, meets, buildsFor, rivals, sensible, store, name, upgradesAt, upgradesFull, FILES, ROOT };
