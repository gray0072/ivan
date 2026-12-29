'use strict';

// School Defence — the game's logic for the Node tools: constants.js, data/, the core files without a DOM and sim/, in
// the order index.html loads them, as scripts of this process, like in the page: the top-level consts and lets (S, DAYS,
// POSTS …) are shared by all of them; reach them with ctx.run('S.parts'). A new data/ or sim/ file goes here and to
// index.html in the same change. One game in a process (a `vm` context of its own is four times slower: every name of the
// rules is looked up through it); a second call returns the same one. ctx is the global object with run() added.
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
  'sim/state.js', 'sim/weather.js', 'sim/school.js', 'sim/progress.js', 'sim/zombies.js', 'sim/zombies-late.js', 'sim/bosses.js',
  'sim/bosses-late.js', 'sim/posts.js', 'sim/posts-late.js', 'sim/hero.js', 'sim/teachers.js', 'sim/day.js'
];

// to try a number without changing the file: SD_SET=SLAM_PUSH=3,WAVE_BONUS=40 node school-defence/tools/day-bot.js …
function setConstant(src, name, value) {
  const re = new RegExp(`(\\b${name} = )[^;,]+`);
  if (!re.test(src)) throw new Error('no such constant: ' + name);
  return src.replace(re, `$1${value}`);
}

let ctx = null;
function load() {
  if (ctx) return ctx;
  for (const f of FILES) {
    let src = fs.readFileSync(path.join(root, f), 'utf8');
    if (f === 'constants.js') for (const set of (process.env.SD_SET || '').split(',').filter(Boolean)) src = setConstant(src, ...set.split('='));
    vm.runInThisContext(src, { filename: f });
  }
  ctx = globalThis;
  ctx.run = (code) => vm.runInThisContext(code);
  return ctx;
}

module.exports = load;
module.exports.FILES = FILES;
module.exports.root = root;
