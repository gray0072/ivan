'use strict';

// Sky Hub — the game's logic for the Node tools: the files of constants.js, data/, core/ and sim/ (no DOM, no drawing,
// no sound) in the order index.html loads them (spec/contracts.md § 4) — one list for every checker
// (tools/mapgen-check.js, tools/placement-check.js, the bot of session 4) — and a `vm` context with them loaded, with an
// in-memory localStorage. The top-level consts and lets of the files (game, run, Actions, COUNTRIES …) are shared by
// every script of one context, as in the page; reach them with ctx.run('game.money').
// Owner: session 1 · track A; a new sim/ file is added here and to index.html in the same change.
//
//   const { load } = require('./sim-files');
//   const ctx = load({ minimal: true });
//   ctx.run("newGame({ country: 'se', site: 'capital', seed: 1 }); MinimalAirport.build().cost");
//
// opts: minimal   — also tools/minimal-airport.js (MinimalAirport.plan / build)
//       quota     — the in-memory localStorage's quota in characters (0 = none)
//       overrides — { NAME: 'source' }: the line `const NAME = …;` of whichever file declares it becomes
//                   `const NAME = source;` (a tuning trial without editing constants.js)

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');

const DATA = ['data/countries.js', 'data/sites.js', 'data/names.js', 'data/buildings.js', 'data/terminals.js', 'data/ranks.js',
  'data/aircraft.js', 'data/airlines.js', 'data/brands.js', 'data/domains.js', 'data/people.js', 'data/weather.js',
  'data/events.js', 'data/asks.js', 'data/programmes.js', 'data/service.js'];
const CORE = ['core/utils.js', 'core/events.js', 'core/i18n.js', 'core/storage.js', 'core/settings.js'];
const SIM = ['sim/state.js', 'sim/mapgen.js', 'sim/placement.js', 'sim/lacks.js', 'sim/facing.js', 'sim/construction.js', 'sim/finance.js', 'sim/calendar.js',
  'sim/loans.js', 'sim/meters.js', 'sim/market.js', 'sim/airlines.js', 'sim/schedule.js', 'sim/runways.js', 'sim/stands.js',
  'sim/terminal.js', 'sim/reserve.js', 'sim/passengers.js', 'sim/turnaround.js', 'sim/tasks.js', 'sim/flights.js', 'sim/pace.js',
  'sim/people.js', 'sim/systems.js', 'sim/service.js', 'sim/weather.js', 'sim/events.js', 'sim/ranks.js', 'sim/asks.js', 'sim/debt.js',
  'sim/checkpoints.js', 'sim/invest.js', 'sim/buildinfo.js', 'sim/load.js', 'sim/advice.js', 'sim/programmes.js', 'sim/month.js', 'sim/actions.js', 'sim/cheats.js'];

function files(opts) {
  const o = opts || {};
  return ['constants.js', ...DATA, ...CORE, ...SIM, ...(o.minimal ? ['tools/minimal-airport.js'] : [])];
}

function load(opts) {
  const o = opts || {};
  const ctx = { console };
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
  ctx.run('var localStorage = Store.memory(' + (o.quota | 0) + ');');
  return ctx;
}

module.exports = { root, files, load };
