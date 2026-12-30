'use strict';

// Vesper Drive — loads the sim into Node for the checks (no DOM): const G = require('./lib.js').load();
// G has the globals of constants.js, data/, core/utils.js, core/events.js and sim/ (City, CITY, Car, …). A missing file is skipped,
// so a session can work before the others are merged. Each load() is a fresh copy. The list of globals is read from the files.

const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

function files() {
  const dir = (d, first = []) => { const p = path.join(ROOT, d), all = fs.existsSync(p) ? fs.readdirSync(p).filter((f) => f.endsWith('.js')).sort() : []; return [...first.filter((f) => all.includes(f)), ...all.filter((f) => !first.includes(f))].map((f) => d + '/' + f); };
  return ['constants.js', ...dir('data'), 'core/utils.js', 'core/events.js', ...dir('sim', ['city-roads.js', 'city-fill.js', 'city.js', 'build.js', 'car.js', 'driver.js'])].filter((f) => fs.existsSync(path.join(ROOT, f)));
}

function load() {
  const names = new Set(), parts = [];
  for (const f of files()) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/^(?:const|let|var|class|function)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
    parts.push(src.replace(/^'use strict';/, ''));
  }
  // the same realm and one scope: the numbers of a speed test are those of a normal page
  return vm.runInThisContext(`(function () { 'use strict';\n${parts.join('\n')}\nreturn { ${[...names].join(', ')} }; })`, { filename: 'vesper-drive-sim.js' })();
}

module.exports = { load, files, ROOT };
