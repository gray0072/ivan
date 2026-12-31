#!/usr/bin/env node
'use strict';

// Starglass — the whole balance table on up to 4 processes: runs tools/bot.js in parts (a style, a difficulty, a few seeds
// each) and joins their rows into one table.
//   node starglass/tools/t.js starglass/tools/bot-table.js [--seeds 20] [--from 1] [--style careful] [--difficulty hard]
//        [--mission m1] [--days 90] [--satchel] [--wood keep|ignore|cut] [--sea judge|open|hold|leave] [--set "code"] [--save rows.jsonl] [--rows] [--probe]
//   node starglass/tools/bot-table.js --join a.jsonl b.jsonl        only joins rows saved before

const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const { table, STYLES, LEVELS } = require('./bot');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const has = (n) => process.argv.includes('--' + n);
const PART = 4, JOBS = 4;

function show(rows, t0) {
  rows.sort((a, b) => a.style.localeCompare(b.style) || LEVELS.indexOf(a.difficulty) - LEVELS.indexOf(b.difficulty) || a.seed - b.seed);
  if (arg('save')) fs.writeFileSync(arg('save'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  if (has('rows')) for (const s of STYLES) for (const d of LEVELS) { const a = rows.filter((r) => r.style === s && r.difficulty === d); if (a.length) console.log((s + ' ' + d).padEnd(17) + a.map((r) => (r.over === 'won' ? 'w' : r.over === 'lost' ? 'L' : 't') + r.day).join(' ')); }
  const t = table(rows);
  console.log(t.text + '\n' + rows.length + ' games' + (t0 ? ' in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s' : ''));
  if (t.failed) process.exitCode = 1;
}

if (has('join')) show(process.argv.slice(process.argv.indexOf('--join') + 1).flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))));
else {
  const from = +arg('from', 1), seeds = +arg('seeds', 20), t0 = Date.now(), parts = [], rows = [];
  for (let s = from; s < from + seeds; s += PART) for (const style of arg('style') ? arg('style').split(',') : STYLES) for (const difficulty of arg('difficulty') ? arg('difficulty').split(',') : LEVELS)
    parts.push(['--style', style, '--difficulty', difficulty, '--from', s, '--seeds', Math.min(PART, from + seeds - s)]);
  const pass = ['mission', 'days', 'set', 'wood', 'sea'].flatMap((n) => (arg(n) ? ['--' + n, arg(n)] : [])).concat(['probe', 'satchel'].flatMap((n) => (has(n) ? ['--' + n] : [])));
  let next = 0;
  const work = () => new Promise((done) => {
    const p = parts[next++];
    if (!p) return done();
    const c = spawn(process.execPath, [path.join(__dirname, 'bot.js'), '--only-rows', ...p.map(String), ...pass]);
    let out = '', err = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => {
      if (code) { console.log('a part failed: ' + p.join(' ') + '\n' + err); process.exitCode = 1; }
      for (const l of out.split('\n')) if (l[0] === '{') rows.push(JSON.parse(l));
      work().then(done);
    });
  });
  Promise.all(Array.from({ length: JOBS }, work)).then(() => show(rows, t0));
}
