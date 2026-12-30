'use strict';

// Vesper Drive — every script of index.html exists and parses, and no two declare the same global: in a page the second
// `const` of a name stops its whole file. Usage: node vesper-drive/tools/globals-check.js   (exit code 1 when something is wrong)

const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const list = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]).filter((f) => !f.startsWith('lib/'));
const seen = new Map();
let bad = 0;
const fail = (text) => { bad++; console.log('FAIL ' + text); };
for (const f of list) {
  const file = path.join(ROOT, f);
  if (!fs.existsSync(file)) { fail('missing ' + f); continue; }
  const src = fs.readFileSync(file, 'utf8');
  try { new vm.Script(src, { filename: f }); } catch (e) { fail('syntax ' + f + ': ' + e.message); }
  for (const m of src.matchAll(/^(?:const|let|var|class|function)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (seen.has(m[1])) fail(m[1] + ' is declared in ' + seen.get(m[1]) + ' and in ' + f); else seen.set(m[1], f);
  }
}
for (const dir of ['data', 'core', 'sim', 'render', 'ui']) for (const f of fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)) : []) if (f.endsWith('.js') && !list.includes(dir + '/' + f)) fail(dir + '/' + f + ' is not in index.html');
console.log('globals-check: ' + (bad ? bad + ' FAILED' : 'OK') + ', ' + list.length + ' files, ' + seen.size + ' names');
process.exit(bad ? 1 : 0);
