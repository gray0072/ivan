#!/usr/bin/env node
'use strict';

// Starglass — how long the city of mission 5 stands: for each player of tools/siege-player.js and each level the gates and castles lost before day 14.
// With `then` the player of tools/botplayer.js takes over on the fourteenth morning and strikes back: who wins, and on what day.
//   node starglass/tools/t.js starglass/tools/siege-table.js [seeds=6] [styles] [levels] [rows|then]
const [seeds = 6, styles = 'nothing,wall,sally', levels = 'easy,medium,hard', what] = process.argv.slice(2), ctx = require('./testworld')(), play = require('./siege-player'), bot = require('./botplayer');
const mid = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const style of styles.split(',')) for (const difficulty of levels.split(',')) {
  const all = [];
  for (let seed = 1; seed <= +seeds; seed++) {
    if (what === 'then') bot(ctx, { mission: 'm5', style: 'careful', difficulty, seed, days: 0 });      // only so that it knows its own style
    const r = play(ctx, { style, difficulty, seed }); all.push(r);
    if (what === 'then') { while (!ctx.run('G.over') && ctx.run('G.day') < 90) ctx.run("SiegeBot.camps(); Bot.today(); if (!G.over) Turn.endDay();"); Object.assign(r, JSON.parse(ctx.run("JSON.stringify({ over: G.over || 'time', end: G.day, own: G.castles.filter((c) => c.side === 'you').map((c) => c.id) })"))); }
    if (what) console.log(style, difficulty, seed, JSON.stringify(r));
  }
  const lost = all.filter((r) => r.castle), gate = all.filter((r) => r.gates.length), won = all.filter((r) => r.over === 'won');
  console.log(style.padEnd(9) + difficulty.padEnd(8) + ' castle lost ' + lost.length + ' of ' + all.length + (lost.length ? ', day ' + mid(lost.map((r) => r.castle)) : '') + ' · gates lost ' + (all.reduce((n, r) => n + r.gates.length, 0) / all.length).toFixed(1) + (gate.length ? ', the first on day ' + mid(gate.map((r) => r.gates[0])) : '') + ' · held ' + (all.reduce((n, r) => n + r.held, 0) / all.length).toFixed(1) + ' · lamps on day 14 ' + (all.reduce((n, r) => n + r.helped.length, 0) / all.length).toFixed(1) + ' · power ' + mid(all.map((r) => r.power)) + (what === 'then' ? ' · won ' + won.length + (won.length ? ', day ' + mid(won.map((r) => r.end)) : '') : ''));
}
