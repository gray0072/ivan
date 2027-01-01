'use strict';

// Hill Courier — loads the sim into Node for the checks (no DOM): const G = require('./lib.js').load();
// G has the globals of the game's files: Build, Track, Sim, Bot, Events, PARTS, SHAPE, … Each load() is a fresh copy.
// Also: drive(G, {…}) runs one delivery with the bot or with a fixed input, and random builds for the samples.

const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

// the order of the <script> tags in index.html that the sim needs
const FILES = ['constants.js', 'data/parts.js', 'data/cargo.js', 'data/blueprints.js',
  ...fs.readdirSync(path.join(ROOT, 'data/tracks')).filter((f) => f.endsWith('.js')).sort().map((f) => 'data/tracks/' + f),
  'core/utils.js', 'core/events.js', 'sim/physics.js', 'sim/collide.js', 'sim/build.js', 'sim/track.js', 'sim/surfaces.js',
  'sim/vehicle.js', 'sim/cargo.js', 'sim/hazards.js', 'sim/barriers.js', 'sim/sim.js', 'sim/bot.js'];
const NAMES = ['SHAPE', 'MASS', 'PHYS', 'DRIVE', 'GROUND', 'MATS', 'STICKY', 'RULES', 'DIFF', 'UPGRADES', 'UPGRADE_LEVELS', 'UPGRADE_Q', 'UPGRADE_PRICES', 'upgradeValue', 'upgradeValues', 'PAY', 'OLD_UPGRADES', 'CATCHER', 'GADGET', 'BRIDGE', 'BARRIER', 'WATER', 'EVENT', 'PARTS', 'START_PARTS', 'CARGO', 'BLUEPRINTS',
  'TRACKS', 'Utils', 'Events', 'CAT', 'Body', 'World', 'Terrain', 'Collide', 'PinJoint', 'Build', 'Track', 'Surfaces', 'Vehicle', 'Cargo', 'Hazards', 'Barriers', 'Sim', 'Bot'];

function load() {
  // the same realm (no vm context): the numbers of the speed test are then those of a normal page
  const src = FILES.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^'use strict';/, '')).join('\n');
  return vm.runInThisContext(`(function () { 'use strict';\n${src.replaceAll('var TRACKS = typeof TRACKS === \'undefined\' ? {} : TRACKS;', '')}\nreturn { ${NAMES.join(', ')} }; })`.replace("'use strict';\n", "'use strict'; const TRACKS = {};\n"), { filename: 'hill-courier-sim.js' })();
}

// one delivery from start to end. o: { build, track | id, difficulty, driver: {every, nerve} (other hands for the bot), input: fn(run) (default: the bot), limit: s, seed, onStep }
function drive(G, o) {
  const def = o.id ? G.Track.find(o.id) : null, track = o.track || G.Track.compile(def, 1);
  const run = G.Sim.create({ track, build: o.build || G.Build.default(), cargo: o.cargo || (def ? def.cargo : []), difficulty: o.difficulty || 'medium', upgrades: o.upgrades, seed: o.seed || 1, quiet: !o.loud }); run.driver = o.driver;
  const input = o.input || G.Bot.drive, limit = o.limit || Math.max(90, (track.par || 60) * 3);
  let far = 0, farT = 0;                                                    // a driver who has not come any farther for 30 s gives up
  while (!run.over && run.t < limit && run.t - farT < 30) { G.Sim.step(run, input(run)); if (run.wantSwap) { run.wantSwap = false; const b = run.bot; G.Sim.swapGear(run); if (b && run.bot === null) run.swapped = true; if (b) run.bot = b; } if (run.distance > far + 0.5) { far = run.distance; farT = run.t; } if (o.onStep) o.onStep(run); }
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
function name(b) { return `L${b.length} H${b.clearance} F${b.wheelF} R${b.wheelR} bed${b.bed} ${b.engine}@${b.engineAt}${b.engineHigh ? '+' : ''} ${b.energy}@${b.energyAt}${b.energyHigh ? '+' : ''} ${b.gear}${b.gadget ? ' ' + b.gadget : ''}`; }

module.exports = { load, drive, randomBuild, name, upgradesAt, upgradesFull, FILES, ROOT };
