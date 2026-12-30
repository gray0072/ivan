'use strict';

// Starglass — the balance of one mission in small, for tools/checks/balance-m*.js: a few seeds of the careful and the careless player on
// each difficulty, one part after the other (the other checks need the CPUs too). The limits are wide on purpose (few games): it
// catches a big slip, not a small drift. The real table is tools/bot-table.js with 20 seeds.
//   run({ mission, limits, seeds, many, days, gates, satchel }) → the line of the check, or an error with everything that is off
//     limits[style][difficulty] = [least, most share of wins, first, last median day of a win]; a row with days plays `many` seeds
//     satchel = she comes with what a player typically brings (tools/botplayer.js)
//     gates = on Easy no captain at the player's own gates before this day
const { spawn } = require('child_process');
const path = require('path');

function part({ mission, days, satchel }, style, difficulty, seeds) {
  return new Promise((done, fail) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'bot.js'), '--only-rows', '--mission', mission, '--style', style, '--difficulty', difficulty, '--seeds', String(seeds), '--days', String(days), ...(satchel ? ['--satchel'] : [])]);
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => (code ? fail(new Error(style + ' ' + difficulty + ': ' + err)) : done(out.split('\n').filter((l) => l[0] === '{').map((l) => JSON.parse(l)))));
  });
}
async function run(o) {
  const bad = [], said = [];
  for (const [style, difficulty] of o.order) {
    const [lo, hi, from, to] = o.limits[style][difficulty], seeds = from ? o.many : o.seeds, name = style + ' ' + difficulty, rows = await part(o, style, difficulty, seeds);
    if (rows.length !== seeds) bad.push(name + ': ' + rows.length + ' games instead of ' + seeds);
    const won = rows.filter((r) => r.over === 'won'), share = won.length / rows.length;
    const day = won.map((r) => r.day).sort((a, b) => a - b)[Math.floor(won.length / 2)];
    said.push(name + ' ' + won.length + '/' + rows.length + (day ? ' day ' + day : ''));
    if (share < lo || share > hi) bad.push(name + ' wins ' + won.length + ' of ' + rows.length);
    if (from && day && (day < from || day > to)) bad.push(name + ' wins on day ' + day + ', not ' + from + '–' + to);
    const early = o.gates && difficulty === 'easy' && rows.find((r) => r.gates && r.gates < o.gates);
    if (early) bad.push(name + ' seed ' + early.seed + ': a captain at the gates on day ' + early.gates);
    for (const r of rows) for (const e of r.errors) bad.push(name + ': ' + e);
  }
  if (bad.length) throw new Error(bad.join('; ') + ' [' + said.join(', ') + ']');
  return said.join(', ');
}
module.exports = { run };
