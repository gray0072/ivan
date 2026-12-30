'use strict';

// Starglass — the balance of mission 1 in small: a few seeds of the careful and the careless player on each difficulty,
// one part after the other (the other checks need the CPUs too). The limits are wide on purpose (few games): it catches a big slip, not a small drift. The real table is
// tools/bot-table.js with 20 seeds. Also: no captain at the gates before day 21 on Easy.
const { spawn } = require('child_process');
const path = require('path');
const SEEDS = 4, MANY = 8;     // MANY where the day of a win is judged too: the middle of three wins says nothing
const seedsOf = (style, difficulty) => (LIMITS[style][difficulty].length > 2 ? MANY : SEEDS);
// the share of wins allowed, and the median day of a win
const LIMITS = {
  careful: { easy: [1, 1], medium: [0.5, 1, 18, 42], hard: [0, 0.8] },
  careless: { easy: [0.6, 1], medium: [0, 0.6], hard: [0, 0.25] }
};
const PARTS = [['careful', 'medium'], ['careful', 'hard'], ['careless', 'medium'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];

function part([style, difficulty]) {
  return new Promise((done, fail) => {
    const p = spawn(process.execPath, [path.join(__dirname, '..', 'bot.js'), '--only-rows', '--mission', 'm1', '--style', style, '--difficulty', difficulty, '--seeds', String(seedsOf(style, difficulty)), '--days', '70']);
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => (code ? fail(new Error(style + ' ' + difficulty + ': ' + err)) : done({ style, difficulty, rows: out.split('\n').filter((l) => l[0] === '{').map((l) => JSON.parse(l)) })));
  });
}
async function run() {
  const all = [];
  for (const p of PARTS) all.push(await part(p));
  const bad = [], said = [];
  for (const [style, difficulty] of PARTS) {
    const { rows } = all.find((a) => a.style === style && a.difficulty === difficulty), name = style + ' ' + difficulty;
    if (rows.length !== seedsOf(style, difficulty)) bad.push(name + ': ' + rows.length + ' games instead of ' + seedsOf(style, difficulty));
    const won = rows.filter((r) => r.over === 'won'), share = won.length / rows.length, [lo, hi, from, to] = LIMITS[style][difficulty];
    const day = won.map((r) => r.day).sort((a, b) => a - b)[Math.floor(won.length / 2)];
    said.push(name + ' ' + won.length + '/' + rows.length + (day ? ' day ' + day : ''));
    if (share < lo || share > hi) bad.push(name + ' wins ' + won.length + ' of ' + rows.length);
    if (from && day && (day < from || day > to)) bad.push(name + ' wins on day ' + day + ', not ' + from + '–' + to);
    const early = difficulty === 'easy' && rows.find((r) => r.gates && r.gates < 21);
    if (early) bad.push(name + ' seed ' + early.seed + ': a captain at the gates on day ' + early.gates);
    for (const r of rows) for (const e of r.errors) bad.push(name + ': ' + e);
  }
  if (bad.length) throw new Error(bad.join('; ') + ' [' + said.join(', ') + ']');
  return said.join(', ');
}
module.exports = { name: 'balance-m1', run };
