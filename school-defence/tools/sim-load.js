'use strict';

// School Defence — the game's logic for the Node tools: constants.js, data/, the core files without a DOM and sim/, in
// the order index.html loads them, in one `vm` context. The top-level consts and lets (S, DAYS, POSTS …) are shared by
// the scripts of the context, as in the page; reach them with ctx.run('S.parts'). A new data/ or sim/ file goes here and
// to index.html in the same change.
//
//   const ctx = require('./sim-load')();
//   ctx.run("startDay(3, { difficulty: 'hard', seed: 1 }); startWaves(); simStep(SIM_DT); S.zombies.length");
//
// Used by tools/day-bot.js, tools/sim-check.js, tools/texts-check.js.

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');

const FILES = [
  'constants.js',
  'data/posts.js', 'data/zombies.js', 'data/teachers.js', 'data/upgrades.js', 'data/days.js', 'data/lang-ru.js', 'data/lang-sv.js',
  'core/events.js', 'core/rng.js',
  'sim/state.js', 'sim/weather.js', 'sim/school.js', 'sim/progress.js', 'sim/zombies.js', 'sim/bosses.js', 'sim/posts.js',
  'sim/hero.js', 'sim/teachers.js', 'sim/day.js'
];

// more: files to run in the same context after the game's (full paths), so that they reach its functions directly
function load(more) {
  const ctx = vm.createContext({ console });
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  for (const f of more || []) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
  ctx.run = (code) => vm.runInContext(code, ctx);
  return ctx;
}

module.exports = load;
module.exports.FILES = FILES;
module.exports.root = root;
