'use strict';

// Dev Life — the game's logic for the Node tools (spec/contracts.md › Node): the files of constants.js, data/, core/
// and sim/ (no DOM, no drawing) in the order index.html loads them — one list for every checker (tools/life-bot.js,
// save-check.js, fixtures-check.js, terms-check.js, make-fixtures.js, parts-check.js, balance-report.js) — and a vm
// context with them loaded. The top-level consts and lets of the files (S, State, Clock, CHAPTERS …) are shared by
// every script of one context, as in the page; reach them with ctx.run('S.hour').
// Owner: the integrator in session 1, session 1 · track A after (a new sim/ file is added to index.html by the
// integrator and here in the same change).
//
//   const { load } = require('./sim-files');
//   const ctx = load({ texts: true, fixtures: true, storage: true });
//   ctx.run("S = FIXTURES['dorm-2010'](); S.hour");
//
// opts: texts     — also the language tables and core/i18n.js (tr, fmtDate …), for tools that print or check texts
//       fixtures  — also tools/fixtures/*.js (FIXTURES['dorm-2010'] …)
//       storage   — an in-memory localStorage (Store.use(Store.memory(quota))); a number sets its quota in chars
//       overrides — { NAME: 'source' }: the line `const NAME = …;` of whichever file declares it becomes
//                   `const NAME = source;` (a tuning trial without editing constants.js)

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');

const DATA = ['data/meters.js', 'data/eras.js', 'data/market.js', 'data/university.js', 'data/skills.js', 'data/jobs.js',
  'data/parts.js', 'data/desk.js', 'data/homes.js', 'data/cars.js', 'data/kids.js', 'data/neglect.js', 'data/events.js', 'data/questions.js', 'data/codex.js', 'data/glossary.js',
  'data/goals.js'];
const TEXTS = ['data/lang-ru.js', 'data/lang-sv.js'];
const CORE = ['core/bus.js', 'core/rng.js', 'core/calendar.js', 'core/storage.js'];
const SIM = ['sim/state.js', 'sim/clock.js', 'sim/routine.js', 'sim/meters.js', 'sim/body.js', 'sim/money.js', 'sim/skills.js',
  'sim/market.js', 'sim/university.js', 'sim/career.js', 'sim/offers.js', 'sim/people.js', 'sim/home.js', 'sim/garage.js', 'sim/kids.js', 'sim/neglect.js', 'sim/events.js',
  'sim/autopilot.js', 'sim/computer.js', 'sim/goals.js', 'sim/yearlog.js', 'sim/save.js', 'sim/gallery.js', 'sim/cloudsave.js', 'sim/cheats.js'];

function fixtureFiles() {
  const dir = path.join(root, 'tools/fixtures');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort().map((f) => 'tools/fixtures/' + f);
}

function files(opts) {
  const o = opts || {};
  return ['constants.js', ...DATA, ...(o.texts ? TEXTS : []), ...CORE, ...(o.texts ? ['core/i18n.js'] : []), ...SIM,
    ...(o.fixtures ? fixtureFiles() : [])];
}

function load(opts) {
  const o = opts || {};
  const ctx = { console, Math, JSON, Object, Array, Number, String, Boolean, Set, Map, Error, RegExp, isNaN, isFinite, parseInt, parseFloat };
  vm.createContext(ctx);
  const left = new Set(Object.keys(o.overrides || {}));
  for (const f of files(o)) {
    let src = fs.readFileSync(path.join(root, f), 'utf8');
    for (const k of left) {
      const re = new RegExp('^const ' + k + ' = [^;]*;', 'm');
      if (re.test(src)) { src = src.replace(re, () => 'const ' + k + ' = ' + o.overrides[k] + ';'); left.delete(k); }
    }
    vm.runInContext(src, ctx, { filename: f });
  }
  if (left.size) throw new Error('no such constant: ' + [...left].join(', '));
  ctx.run = (code) => vm.runInContext(code, ctx);
  if (o.storage) ctx.run('Store.use(Store.memory(' + (typeof o.storage === 'number' ? o.storage : 0) + '))');
  return ctx;
}

module.exports = { root, files, fixtureFiles, load };
