'use strict';

// Loads the game's simulation into Node (no page, no drawing, no sound): constants.js, data/ (without the
// translations), core/utils, events, i18n and sim/, in the order of index.html. Used by tools/bot.js and the checks.
//   const { ctx, run } = require('./sim-load.js').load();   run('Mission.start("first-mail", "easy")')
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');

exports.load = (extra) => {
  const store = {};
  const ctx = vm.createContext(Object.assign({ console, Math, performance,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } }, extra));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1])
    .filter((f) => f === 'constants.js' || /^sim\//.test(f) || (/^data\//.test(f) && f !== 'data/icons.js') || /^core\/(utils|events|i18n)\.js$/.test(f));
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  return { ctx, files, run: (code) => vm.runInContext(code, ctx) };
};
