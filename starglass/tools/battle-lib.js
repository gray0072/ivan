'use strict';

// Starglass — shared by the battle checks: loads the rules, builds armies of equal gold, plays them.
//   const lib = require('../battle-lib'); const { Battle, one, score } = lib;
const fs = require('fs'), path = require('path'), vm = require('vm'), load = require('./sim-load');
// into this very process, not into a sandbox as sim-load does: a sandbox looks every global up the slow way (3× the time)
const run = (code) => vm.runInThisContext(code);
run('var localStorage;');
for (const f of load.files()) { run(fs.readFileSync(path.join(load.root, f), 'utf8')); if (f === 'core/storage.js') run('localStorage = Store.memory();'); }
const pick = run('({ Battle, BattleAI, Hex, UNITS, UP_WORTH, ABILITIES, SPELLS, SKILLS, BATTLE, unitWorth, deepCopy, FIELD_W, FIELD_H, ARMY_SLOTS, FORESEE })');
const { Battle, UNITS, unitWorth } = pick;

// a plain seeded generator for the tests' own choices
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// `gold` spent on one creature in k even stacks
function one(u, gold, k = 1) { const n = Math.max(1, Math.round(gold / unitWorth(u) / k)), a = new Array(6).fill(null); for (let i = 0; i < k; i++) a[i] = { u, n }; return a; }
// a mixed army of one people for the gold, `r` a generator
function mixed(r, gold, list) {
  const a = new Array(6).fill(null), k = 2 + Math.floor(r() * 5), left = list.slice();
  for (let i = 0; i < k && left.length; i++) { const u = left.splice(Math.floor(r() * left.length), 1)[0]; a[i] = { u, n: Math.max(1, Math.round(gold / k / unitWorth(u))) }; }
  return a;
}
const value = (army) => army.reduce((v, s) => v + (s ? s.n * unitWorth(s.u) : 0), 0);
// −1…1: what is left of the attacker's gold minus what is left of the defender's
function score(spec) { const r = Battle.auto(Battle.create(spec)); return value(r.left.att) / value(spec.att.army) - value(r.left.def) / value(spec.def.army); }
module.exports = Object.assign({ rng, one, mixed, value, score }, pick);
