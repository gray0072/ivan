'use strict';

// Starglass — the longest search on the largest map stays quick. A file named *-speed.js runs alone, after the other checks
// (tools/check.js). Other agents' tests share the 4 CPUs, so the figure is the quickest of 40 single searches: what the code
// costs, not what the neighbours take. The middle one is printed beside it.
const LIMIT = 25;   // ms; the flood with a heap took 37–57
const ctx = require('../testworld')();
module.exports = { name: 'path-speed', run() {
  ctx.run(`Turn.newGame({ mission: 'big', seed: 5 }); Fog.lift('you');`);
  const ms = [];
  for (let i = 0; i < 40; i++) { const t = process.hrtime.bigint(); ctx.run('Path.flood(G.heroes[0])'); ms.push(Number(process.hrtime.bigint() - t) / 1e6); }
  ms.sort((a, b) => a - b);
  if (!(ms[0] < LIMIT)) throw new Error('a flood of 128 × 128 takes ' + ms[0].toFixed(1) + ' ms (limit ' + LIMIT + ')');
  // sea and land in one search, with a ship (sim/seapath.js): no guard and no coast ends it, so it goes over the whole map
  ctx.run(`Turn.newGame({ mission: 'm6', seed: 5 }); Fog.lift('you'); G.heroes[0].ship = true;`);
  const at = [];
  for (let i = 0; i < 40; i++) { const t = process.hrtime.bigint(); ctx.run('Path.flood(G.heroes[0])'); at.push(Number(process.hrtime.bigint() - t) / 1e6); }
  at.sort((a, b) => a - b);
  if (!(at[0] < LIMIT)) throw new Error('a flood over the sea of 96 × 96 takes ' + at[0].toFixed(1) + ' ms (limit ' + LIMIT + ')');
  return 'a flood of 128 × 128: quickest ' + ms[0].toFixed(1) + ' ms, middle ' + ms[20].toFixed(1) + ' ms; over sea and land of 96 × 96: ' + at[0].toFixed(1) + ' ms, middle ' + at[20].toFixed(1) + ' ms (limit ' + LIMIT + ')';
} };
