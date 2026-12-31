#!/usr/bin/env node
'use strict';

// Starglass — the balance: the careful and the careless player (tools/botplayer.js) play whole missions on each difficulty.
//   node starglass/tools/t.js starglass/tools/bot.js [--quick] [--mission t1] [--style careful] [--difficulty hard]
//        [--satchel] [--wood keep|ignore|cut] [--sea judge|open|hold|leave] [--from 1] [--seeds 20] [--days 90] [--rows] [--probe] [--set "DIFFICULTY.hard.stock = 1"]
// Prints won %, the days of the wins (median and range), losses in gold, the level. Without --mission: m1 when it has things,
// else the test mission. --quick: 6 seeds, stops at 55 s and says so. --set: code run before the games, to try a number.
// --satchel: she comes with what a player typically brings from the mission before (tools/botplayer.js); without it fresh.
// --probe: also the ways of the wins, the tiles walked on ice and the spells cast (tools/bot-probe.js).
// The whole table on 4 CPUs: tools/bot-table.js. Goals: spec/rules.md › Balance goals.

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const has = (n) => process.argv.includes('--' + n);
const STYLES = ['careful', 'careless'], LEVELS = ['easy', 'medium', 'hard'];
const GOAL = { careful: { easy: '100', medium: '>= 80', hard: '30-60' }, careless: { easy: '>= 80', medium: '<= 40', hard: '<= 10' } };
const mid = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

function table(rows) {
  const out = ['player    level    runs  won %  goal     day won (range)   lost gold  fights  hero  no end'];
  for (const style of STYLES) for (const difficulty of LEVELS) {
    const a = rows.filter((r) => r.style === style && r.difficulty === difficulty), w = a.filter((r) => r.over === 'won');
    if (!a.length) continue;
    const d = w.map((r) => r.day);
    out.push([style.padEnd(9), difficulty.padEnd(8), String(a.length).padStart(4), String(Math.round(w.length / a.length * 100)).padStart(6), ' ' + GOAL[style][difficulty].padEnd(8),
      (d.length ? mid(d) + ' (' + Math.min(...d) + '-' + Math.max(...d) + ')' : '-').padEnd(17), String(mid(a.map((r) => r.lost))).padStart(9), String(mid(a.map((r) => r.fights))).padStart(7), String(mid(a.map((r) => r.level))).padStart(5), String(a.filter((r) => r.over === 'time').length).padStart(7)].join(' '));
  }
  const errors = rows.flatMap((r) => r.errors);
  if (rows.some((r) => r.probe)) out.push(...require('./bot-probe').text(rows.filter((r) => r.probe), STYLES, LEVELS));
  if (rows.some((r) => r.siege)) out.push(...require('./bot-siege').text(rows, STYLES, LEVELS));
  if (rows.some((r) => r.sea)) out.push(...require('./bot-sea').text(rows.filter((r) => r.sea), STYLES, LEVELS));
  if (errors.length) out.push('ERRORS: ' + [...new Set(errors)].join('; '));
  return { text: out.join('\n'), failed: errors.length > 0 };
}
module.exports = { table, STYLES, LEVELS, GOAL, mid };

if (require.main === module) {
  const ctx = require('./testworld')(), play = require('./botplayer'), probe = has('probe') ? require('./bot-probe')(ctx) : null;
  if (arg('set')) ctx.run(arg('set'));
  const quick = has('quick'), from = +arg('from', 1), seeds = +arg('seeds', quick ? 6 : 20), days = +arg('days', 90), t0 = Date.now();
  const mission = arg('mission', ctx.run('MISSIONS.m1 && MISSIONS.m1.things && MISSIONS.m1.start ? "m1" : "t1"'));
  const styles = arg('style') ? arg('style').split(',') : STYLES, levels = arg('difficulty') ? arg('difficulty').split(',') : LEVELS;
  const only = has('only-rows');
  if (!only) console.log('mission ' + mission + (has('satchel') ? ' with a satchel' : ' fresh') + (ctx.standins.length ? ' · stand-ins: ' + ctx.standins.join(', ') + ' (figures of the test world only)' : ''));
  const rows = [];
  let cut = false;
  for (let seed = from; seed < from + seeds && !cut; seed++) for (const style of styles) for (const difficulty of levels) {
    if (quick && Date.now() - t0 > 55000) { cut = true; break; }
    if (probe) probe.start();
    const r = play(ctx, { mission, difficulty, seed, style, days, wood: arg('wood'), sea: arg('sea'), satchel: has('satchel') });
    if (probe) r.probe = probe.end();
    rows.push(r);
    if (has('rows') || only) console.log(JSON.stringify(r));
  }
  if (!only) {
    const t = table(rows);
    console.log(t.text);
    if (t.failed) process.exitCode = 1;
    console.log(rows.length + ' games in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (cut ? ' (stopped by the time budget)' : ''));
  }
}
