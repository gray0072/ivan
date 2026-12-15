#!/usr/bin/env node
'use strict';

// Sky Hub — the texts that live in data/ tables and reach the screen through a variable, tr(b.why), tr(r.opens), which
// tools/i18n-check.js cannot see (round 7 · A3: the cargo terminal's `why` was reworded in English, its key in the RU and SV
// tables stayed the old one, and the player read English in a Russian game).
//
//   node sky-hub/tools/data-texts-check.js            (a second; exit 1 when something fails)
//   node sky-hub/tools/data-texts-check.js --unused   + a list of table keys that no JS file mentions any more (to drop by hand)
//
// Checks, for every `const NAME = …` table of data/*.js (except the proper names: aircraft, airlines, brands, airport names):
//   1. every text field (name, why, gives, text, pros, cons, climate, special, demandText, opens, news, end, like, tag, …) holds
//      a string that is a key of both TEXT_RU and TEXT_SV (a short list of names that stay as they are: ILS …);
//   2. a translation is not the English itself when the text is a sentence (4+ words);
//   3. a translation carries the same {placeholders} as its key (a reworded English text with a new {param} and the old
//      translation without it is the usual stale pair) — for every key of the tables, not only the data's;
//   4. a data text with a number typed into it ("a 2 500 m runway", "from rank 2"): rule 7 of docs/game-ui.md, the number comes
//      from the data (a {param}: BuildInfo.whyParams, Ranks.opensText). A warning until round 7 · Ж moved the last ones; a failure now.

const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, root } = require('./sim-files');

const args = process.argv.slice(2);
const ctx = load({});
const tables = {};
for (const l of ['ru', 'sv']) {
  const c = {};
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(root, 'data/lang-' + l + '.js'), 'utf8') + ';this.t = TEXT_' + l.toUpperCase(), c);
  tables[l] = c.t;
}

const DATA_FILES = ['countries', 'sites', 'buildings', 'terminals', 'ranks', 'domains', 'people', 'weather', 'events', 'asks', 'programmes', 'service'];
// fields that hold a sentence or a name the player reads, in some table of the data
const TEXT_FIELDS = new Set(['name', 'why', 'gives', 'text', 'pros', 'cons', 'climate', 'special', 'demandText', 'opens', 'news', 'end', 'like', 'tag', 'dept', 'union', 'hint', 'title', 'label', 'desc', 'button', 'note', 'effect', 'how', 'short']);   // round 7 · group B: the asks' how lines, the technical service's ladder names
const STAY = new Set(['ILS', 'IT']);   // acronyms of the same spelling in every language

let fails = 0, warns = 0;
const fail = (s) => { fails++; console.log('FAIL ' + s); };

const seen = new Set(), where = new Map();
function walk(v, path_, field) {
  if (typeof v === 'string') {
    if (!TEXT_FIELDS.has(field) || !/[A-Za-z]{2}/.test(v) || STAY.has(v) || seen.has(v)) return;
    seen.add(v); where.set(v, path_);
    return;
  }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, path_ + '[' + i + ']', field)); return; }
  if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], path_ + '.' + k, k);
}
let tablesRead = 0;
for (const f of DATA_FILES) {
  const src = fs.readFileSync(path.join(root, 'data/' + f + '.js'), 'utf8');
  for (const m of src.matchAll(/^const ([A-Z][A-Z_0-9]*)\s*=/gm)) {
    let v;
    try { v = ctx.run(m[1]); } catch (e) { continue; }
    tablesRead++;
    walk(v, m[1], '');
  }
}
console.log(tablesRead + ' data tables, ' + seen.size + ' texts');

// 1, 2: every text has its key in both tables
for (const t of seen) {
  const missing = ['ru', 'sv'].filter((l) => !Object.prototype.hasOwnProperty.call(tables[l], t));
  if (missing.length) { fail('no key in ' + missing.join(', ') + ' for ' + where.get(t) + ': ' + JSON.stringify(t.slice(0, 90))); continue; }
  for (const l of ['ru', 'sv']) if (tables[l][t] === t && t.split(/\s+/).length >= 4) fail(l + ' translation is the English itself for ' + where.get(t) + ': ' + JSON.stringify(t.slice(0, 60)));
}

// 3: the placeholders of a key and of its translation are the same
const ph = (s) => [...new Set(s.match(/\{[A-Za-z0-9_]+\}/g) || [])].sort().join(' ');
for (const l of ['ru', 'sv']) for (const [k, v] of Object.entries(tables[l])) {
  if (ph(k) !== ph(v)) fail(l + ' placeholders differ: ' + JSON.stringify(k.slice(0, 70)) + ' → ' + JSON.stringify(String(v).slice(0, 70)));
}

// 4: a number typed into a data text (round 7 · Ж: a failure; it was a warning until the last ones were moved to the data)
for (const t of seen) {
  if (/\d[\d\s ]*\s?(m|km|%)\b|\b(rank|level) \d/i.test(t)) fail('number typed into ' + where.get(t) + ': ' + JSON.stringify(t.slice(0, 80)));
}

// the table keys no JS file mentions any more (informational)
if (args.includes('--unused')) {
  const files = [];
  (function walkDir(dir) {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) { if (f !== 'lib' && f !== 'node_modules' && f !== 'tools' && f !== 'docs') walkDir(p); }
      else if (p.endsWith('.js') && !/^lang-\w+\.js$/.test(f)) files.push(p);
    }
  })(root);
  const all = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n') + fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const unused = Object.keys(tables.ru).filter((k) => !all.includes(k.replace(/\\/g, '\\\\').replace(/'/g, "\\'")) && !all.includes(k) && !all.includes(k.slice(0, 24)));
  console.log(unused.length + ' keys of the tables that no file mentions:');
  for (const k of unused) console.log('  ' + JSON.stringify(k.slice(0, 100)));
}

console.log((fails ? fails + ' FAILED' : 'ok') + (warns ? ', ' + warns + ' warnings' : ''));
process.exit(fails ? 1 : 0);
