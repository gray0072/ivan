'use strict';

// Starglass — the game's logic for the Node tools: constants.js, data/, the core files without a DOM and sim/, in the
// order index.html lists them, in one vm context with an in-memory localStorage. Reach the globals with ctx.run('G.day').
//   const ctx = require('./sim-load')();

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const CORE = ['core/utils.js', 'core/rng.js', 'core/events.js', 'core/storage.js', 'core/i18n.js'];

function files() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  return [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1])
    .filter((f) => f === 'constants.js' || CORE.includes(f) || /^sim\//.test(f) || (/^data\//.test(f) && f !== 'data/icons.js'));
}

module.exports = function load() {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext('var localStorage;', ctx);
  ctx.run = (code) => vm.runInContext(code, ctx);
  for (const f of files()) {
    ctx.run(fs.readFileSync(path.join(root, f), 'utf8'));
    if (f === 'core/storage.js') ctx.run('localStorage = Store.memory();');
  }
  return ctx;
};
module.exports.files = files;
module.exports.root = root;
