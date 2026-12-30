#!/usr/bin/env node
'use strict';

// Starglass — the balance: the careful and the careless player (tools/botplayer.js) play whole missions on each difficulty.
//   node starglass/tools/t.js starglass/tools/bot.js [--quick] [--mission t1] [--seeds 20] [--days 90] [--rows]
// Prints won %, the days of the wins (median and range), losses in gold, the level. Without --mission: m1 when it has things,
// else the test mission. --quick: 6 seeds, stops at 55 s and says so. Goals: spec/rules.md › Balance goals.

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const has = (n) => process.argv.includes('--' + n);
const ctx = require('./testworld')(), play = require('./botplayer');
const quick = has('quick'), seeds = +arg('seeds', quick ? 6 : 20), days = +arg('days', 90), t0 = Date.now();
const mission = arg('mission', ctx.run('MISSIONS.m1 && MISSIONS.m1.things && MISSIONS.m1.start ? "m1" : "t1"'));
const GOAL = { careful: { easy: '100', medium: '>= 80', hard: '30-60' }, careless: { easy: '>= 80', medium: '<= 40', hard: '<= 10' } };
console.log('mission ' + mission + (ctx.standins.length ? ' · stand-ins: ' + ctx.standins.join(', ') + ' (figures of the test world only)' : ''));

const rows = [];
let cut = false;
for (let seed = 1; seed <= seeds && !cut; seed++) for (const style of ['careful', 'careless']) for (const difficulty of ['easy', 'medium', 'hard']) {
  if (quick && Date.now() - t0 > 55000) { cut = true; break; }
  const r = play(ctx, { mission, difficulty, seed, style, days });
  rows.push(r);
  if (has('rows')) console.log(JSON.stringify(r));
}
const mid = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log('player    level    runs  won %  goal     day won (range)   lost gold  fights  hero  no end');
for (const style of ['careful', 'careless']) for (const difficulty of ['easy', 'medium', 'hard']) {
  const a = rows.filter((r) => r.style === style && r.difficulty === difficulty), w = a.filter((r) => r.over === 'won');
  if (!a.length) continue;
  const d = w.map((r) => r.day);
  console.log([style.padEnd(9), difficulty.padEnd(8), String(a.length).padStart(4), String(Math.round(w.length / a.length * 100)).padStart(6), ' ' + GOAL[style][difficulty].padEnd(8),
    (d.length ? mid(d) + ' (' + Math.min(...d) + '-' + Math.max(...d) + ')' : '-').padEnd(17), String(mid(a.map((r) => r.lost))).padStart(9), String(mid(a.map((r) => r.fights))).padStart(7), String(mid(a.map((r) => r.level))).padStart(5), String(a.filter((r) => r.over === 'time').length).padStart(7)].join(' '));
}
const errors = rows.flatMap((r) => r.errors);
if (errors.length) { console.log('ERRORS: ' + [...new Set(errors)].join('; ')); process.exitCode = 1; }
console.log(rows.length + ' games in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (cut ? ' (stopped by the time budget)' : ''));
