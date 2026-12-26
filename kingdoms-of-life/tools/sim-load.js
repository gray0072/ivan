'use strict';

// Kingdoms of Life — the game's logic for the Node tools: constants.js, data/, the core files without a DOM and sim/,
// in the order index.html loads them (spec/code.md › Ground rules), in one `vm` context with an in-memory
// localStorage. The top-level consts and lets (G, UNITS, MAPS …) are shared by every script of the context, as in the
// page; reach them with ctx.run('G.day'). A new data/ or sim/ file is added here and to index.html in the same change.
//
//   const ctx = require('./sim-load')();
//   ctx.run("newGame({ kingdom: 'sea', difficulty: 'hard', seed: 1 }); endDay(); G.stock");
//
// Used by tools/data-check.js, tools/map-check.js, tools/economy-check.js, tools/blueprint-check.js, tools/battle-check.js,
// tools/evolution-check.js and tools/bot.js.

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');

const FILES = [
  'constants.js',
  'data/atoms.js', 'data/biomes.js', 'data/kingdoms.js', 'data/units.js', 'data/adaptations.js', 'data/skills.js',
  'data/processes.js', 'data/buildings.js', 'data/molecules.js', 'data/objects.js', 'data/maps/ch1.js', 'data/maps/ch2.js', 'data/maps/ch3.js', 'data/maps/ch4.js', 'data/maps/ch5.js', 'data/maps/ch6.js', 'data/chapters.js', 'data/atlas.js',
  'data/mentors.js', 'data/hints.js', 'data/quests.js', 'data/colonynames.js',
  'data/lang-ru.js', 'data/lang-sv.js',
  'core/utils.js', 'core/rng.js', 'core/events.js', 'core/i18n.js', 'core/storage.js',
  'sim/mapgen.js', 'sim/state.js', 'sim/map.js', 'sim/habitat.js', 'sim/army.js', 'sim/path.js', 'sim/realms.js', 'sim/leader.js', 'sim/economy.js',
  'sim/processes.js', 'sim/colony.js', 'sim/blueprints.js', 'sim/hex.js', 'sim/combat.js', 'sim/battleai.js', 'sim/instincts.js',
  'sim/battle.js', 'sim/traits.js', 'sim/air.js', 'sim/water.js', 'sim/light.js', 'sim/climate.js', 'sim/evolution.js', 'sim/settlement.js', 'sim/hunters.js', 'sim/objects.js', 'sim/fossils.js', 'sim/atlas.js', 'sim/chapter.js', 'sim/quests.js', 'sim/games.js', 'sim/save.js', 'sim/cloudsave.js', 'sim/cheats.js'
];

function load() {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext('var localStorage;', ctx);
  for (const f of FILES) {
    if (f === 'core/storage.js') {
      vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
      vm.runInContext('localStorage = Store.memory();', ctx);
      continue;
    }
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  }
  ctx.run = (code) => vm.runInContext(code, ctx);
  return ctx;
}

module.exports = load;
module.exports.FILES = FILES;
module.exports.root = root;
