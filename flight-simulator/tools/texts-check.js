#!/usr/bin/env node
'use strict';

// Checks that every player text of the data and of sim/ is translated: an entry in data/lang-ru.js and data/lang-sv.js, the same
// {placeholders}, and no radio line (a riddle too) over RADIO_MAX letters. All tables of data/*.js are walked through, whatever they
// are called; what a text is, is told by its field (FIELDS), by a [who, 'text'] pair, or by looking like a sentence. In sim/ it is
// every string with a capital letter (progress(), hints, fail reasons). Texts of ui/: node tools/i18n-check.js flight-simulator.
// Prints FAIL lines and one last line; exits 1 on a FAIL. Under a second.
//   node flight-simulator/tools/texts-check.js
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const RADIO_MAX = 110, FIELDS = ['title', 'brief', 'text', 'hint', 'name', 'end', 'desc', 'label'];

const { files, run } = require('./sim-load.js').load();
const json = (code) => JSON.parse(run(`JSON.stringify(${code}) || 'null'`));
const tables = { ru: json('TEXT_RU'), sv: json('TEXT_SV') };
const bad = [], texts = new Map();   // text → { where, radio }

function add(text, where, radio) {
  if (!text) return;
  const t = texts.get(text) || { where, radio: false };
  t.radio = t.radio || radio;
  texts.set(text, t);
}
const isSentence = (s) => /^["'(]?[A-Z]\S*\s\S/.test(s);
const isPair = (a) => a.length === 2 && typeof a[0] === 'string' && typeof a[1] === 'string' && /^[a-z]\w*$/.test(a[0]) && /[A-Z ]/.test(a[1]);

function walk(o, where) {
  if (Array.isArray(o) && isPair(o)) return add(o[1], where, true);
  for (const k of Object.keys(o)) {
    const v = o[k], at = where + (o.id && k !== 'id' ? '(' + o.id + ')' : '') + '.' + k;
    if (typeof v === 'string') { if (FIELDS.includes(k) || isSentence(v)) add(v, at, k === 'riddle' || (k === 'text' && 'who' in o)); }
    else if (v && typeof v === 'object') walk(v, at);
  }
}

for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  if (/^data\/lang-/.test(f)) continue;
  if (/^data\//.test(f)) {
    for (const [, name] of src.matchAll(/^const (\w+)\s*=/gm)) { const v = json(name); if (v && typeof v === 'object') walk(v, name); }
  } else if (/^sim\//.test(f)) {
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}])\/\/.*$/gm, '$1');
    for (const m of code.matchAll(/'((?:\\.|[^'\\\n])*)'/g)) {
      const s = m[1].replace(/\\(.)/g, '$1').replace(/^fail:/, '');
      if (/^[A-Z][a-z]|^[A-Z] /.test(s)) add(s, f, /emit\('radio'[^\n]*$/.test(code.slice(0, m.index)));
    }
  }
}

const holes = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join(' ');
for (const [text, { where, radio }] of texts) {
  const all = { en: text };
  for (const l of Object.keys(tables)) {
    const t = Object.prototype.hasOwnProperty.call(tables[l], text) ? tables[l][text] : null;
    if (!t) { bad.push(`${l}: no entry: ${JSON.stringify(text)}  (${where})`); continue; }
    all[l] = t;
    if (holes(t) !== holes(text)) bad.push(`${l}: placeholders "${holes(t)}", not "${holes(text)}": ${t}`);
  }
  if (radio) for (const l of Object.keys(all)) if (all[l].length > RADIO_MAX) bad.push(`${l}: a radio line of ${all[l].length} letters: ${all[l]}  (${where})`);
}

for (const b of bad) console.log('FAIL ' + b);
console.log(bad.length ? `FAIL: ${bad.length} problems` : `texts: ok (${texts.size} texts, ${Object.keys(tables).join(' + ')})`);
process.exit(bad.length ? 1 : 0);
