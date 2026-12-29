#!/usr/bin/env node
'use strict';

// School Defence — counts the funny names of data/names.js: how many different ones of at most 16 letters each language
// has (at least 200), and stops on a ready name that is too long, a word used twice or a word that fits no pair.
// Usage: node school-defence/tools/names-check.js

const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'data', 'names.js'), 'utf8') + ';this.N = NAMES;', ctx);
const MAX = 16, len = (s) => Array.from(s).length;
let bad = 0;
const fail = (s) => { bad++; console.log('FAIL ' + s); };
for (const [lang, t] of Object.entries(ctx.N)) {
  const all = new Set();
  for (const k of ['first', 'last', 'whole']) if (new Set(t[k]).size !== t[k].length) fail(lang + ': a word twice in ' + k);
  for (const w of t.whole) { if (len(w) > MAX) fail(lang + ': too long: ' + w + ' (' + len(w) + ')'); else all.add(w); }
  for (const a of t.first) for (const b of t.last) if (len(a + ' ' + b) <= MAX) all.add(a + ' ' + b);
  for (const a of t.first) if (!t.last.some((b) => len(a + ' ' + b) <= MAX)) fail(lang + ': "' + a + '" fits no pair');
  for (const b of t.last) if (!t.first.some((a) => len(a + ' ' + b) <= MAX)) fail(lang + ': "' + b + '" fits no pair');
  if (all.size < 200) fail(lang + ': only ' + all.size + ' names');
  console.log(lang + ': ' + all.size + ' names');
}
console.log(bad ? bad + ' problems' : 'names: all right');
process.exit(bad ? 1 : 0);
