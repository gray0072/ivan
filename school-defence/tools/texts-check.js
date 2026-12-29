#!/usr/bin/env node
'use strict';

// School Defence — the texts that tools/i18n-check.js cannot see, as they reach tr() through a variable: the names and
// descriptions in data/ and the refusals of sim/. Every one needs a Russian and a Swedish entry with the same {params};
// no text may tell the hero's gender, say that a zombie is killed, or name a digit of the rules.
//   node school-defence/tools/texts-check.js [--list]     --list prints the missing keys as lines for the tables

const fs = require('fs'), path = require('path');
const load = require('./sim-load');
const ctx = load();
const T = ctx.run('({ POSTS, ZOMBIES, TEACHERS, UPGRADES, DAYS, OPENS, BLOCKED_WHY, RU: TEXT_RU, SV: TEXT_SV })');

const FIELDS = ['name', 'desc', 'stop', 'ability', 'gives', 'story'];
const texts = new Map(); // text → where it is
function add(text, where) { if (typeof text === 'string' && text && !texts.has(text)) texts.set(text, where); }
function walk(entry, where) {
  for (const f of FIELDS) add(entry[f], where + '.' + f);
  for (const sub of ['a', 'b', 'up1', 'up2']) if (entry[sub]) walk(entry[sub], where + '.' + sub);
}
for (const table of ['POSTS', 'ZOMBIES', 'TEACHERS', 'UPGRADES', 'DAYS', 'OPENS']) for (const id in T[table]) walk(T[table][id], table + '.' + id);
for (const id in T.BLOCKED_WHY) add(T.BLOCKED_WHY[id], 'BLOCKED_WHY.' + id);
const simDir = path.join(load.root, 'sim');
for (const f of fs.readdirSync(simDir)) {
  const src = fs.readFileSync(path.join(simDir, f), 'utf8'), re = /\brefuse\(\s*'((?:\\.|[^'])*)'/g;
  let m;
  while ((m = re.exec(src))) add(m[1].replace(/\\'/g, "'"), 'sim/' + f);
}

const params = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
let bad = 0;
const fail = (s) => { bad++; console.log('FAIL: ' + s); };
for (const [text, where] of texts) {
  for (const lang of ['RU', 'SV']) {
    const t = T[lang][text];
    if (!t) { if (process.argv.includes('--list')) console.log(`  ${JSON.stringify(text)}: "",`); else fail(`no ${lang} for ${where}: ${JSON.stringify(text)}`); if (process.argv.includes('--list')) bad++; continue; }
    if (params(t) !== params(text)) fail(`${lang} of ${where}: other {params}: ${t}`);
    if (lang === 'RU' && /уби(т|л|й|в)|смерт|мёртв|мертв/i.test(t)) fail(`RU of ${where} speaks of killing: ${t}`);
    if (lang === 'RU' && !/[а-яё]/i.test(t)) fail(`RU of ${where} is not Russian: ${t}`);
  }
  if (/\b(kill|dead|die)/i.test(text)) fail(`${where} speaks of killing: ${text}`);
  if (/\d/.test(text) && !/^Level \d$/.test(text)) fail(`${where} has a number in the text, numbers live in data: ${text}`);
}
console.log(`texts-check: ${texts.size} texts of data/ and sim/, ${bad ? bad + ' problems' : 'all in Russian and Swedish'}`);
process.exitCode = bad ? 1 : 0;
