#!/usr/bin/env node
'use strict';

// Lift Logic — the ★★ cap after hint 3 must not depend on the language. Loads the sim, the language tables and
// core/i18n.js in Node and checks, for every mission with a solution, that the engineer's solution with its
// names in English, Russian or Swedish is never far enough from the solution (ownDiff) to count as an own program,
// whatever language the player has switched to since loading it. Prints the missions that fail; exits 1 then.
//
// Usage: node lift-logic/tools/hint3-check.js

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const ctx = { console, Math, JSON, Object, Array, Number, String, Set, Map, Error, isNaN, isFinite, parseInt, parseFloat };
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });

['constants.js', 'data/blocks.js', 'data/lifts.js', 'data/people.js', 'data/buildings.js', 'data/missions/missions.js'].forEach(load);
for (const id of vm.runInContext('BUILDINGS.map((b) => b.id)', ctx)) {
  if (fs.existsSync(path.join(root, 'data/missions', id + '.js'))) load('data/missions/' + id + '.js');
  if (fs.existsSync(path.join(root, 'data/solutions', id + '.js'))) load('data/solutions/' + id + '.js');
}
['core/utils.js', 'sim/program.js', 'data/lang-ru.js', 'data/lang-sv.js', 'core/i18n.js'].forEach(load);

const out = vm.runInContext(`(() => {
  const bad = [];
  let n = 0;
  for (const m of MISSIONS) {
    if (!SOLUTIONS[m.id]) continue;
    n++;
    for (const l of ['en', 'ru', 'sv']) {
      const loaded = localProgram(Prog.parse(SOLUTIONS[m.id]), l);
      for (const now of ['en', 'ru', 'sv']) {
        I18N.lang = now;
        const d = ownDiff(loaded, m.id);
        if (d >= OWN_PROGRAM_MIN_DIFF) bad.push(m.id + ': loaded in ' + l + ', played in ' + now + ' — diff ' + d);
      }
    }
  }
  I18N.lang = 'en';
  return { n, bad };
})()`, ctx);

if (out.bad.length) {
  console.log(out.bad.join('\n'));
  console.log('FAIL: ' + out.bad.length + ' cases where a loaded solution counts as an own program');
  process.exit(1);
}
console.log(out.n + ' solutions: the hint-3 cap holds in every language');
