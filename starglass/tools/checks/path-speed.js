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
  if (process.env.SHOW) console.log(ms[0], ms[20]); if (!(ms[0] < LIMIT)) throw new Error('a flood of 128 × 128 takes ' + ms[0].toFixed(1) + ' ms (limit ' + LIMIT + ')');
  // sea and land in one search, with a ship (sim/seapath.js): no guard and no coast ends it, so it goes over the whole map
  ctx.run(`Turn.newGame({ mission: 'm6', seed: 5 }); Fog.lift('you'); G.heroes[0].ship = true;`);
  const at = [];
  for (let i = 0; i < 40; i++) { const t = process.hrtime.bigint(); ctx.run('Path.flood(G.heroes[0])'); at.push(Number(process.hrtime.bigint() - t) / 1e6); }
  at.sort((a, b) => a - b);
  if (!(at[0] < LIMIT)) throw new Error('a flood over the sea of 96 × 96 takes ' + at[0].toFixed(1) + ' ms (limit ' + LIMIT + ')');
  // two layers of 96 × 96 at their largest (sim/layerpath.js): both roads of mission 7 open, an hour in which no watch and no cold ring stops anybody
  ctx.run(`Turn.newGame({ mission: 'm7', seed: 5 }); Fog.lift('you'); Links.apply('flue'); Links.apply('longwater'); Forges.choose('echo', G.heroes[0]); Forges.open(G.heroes[0]); for (const o of Object.values(G.objects)) if (o.t === 'portal') o.guard = null;`);
  const two = [];
  for (let i = 0; i < 40; i++) { const t = process.hrtime.bigint(); ctx.run('Path.flood(G.heroes[0])'); two.push(Number(process.hrtime.bigint() - t) / 1e6); }
  two.sort((a, b) => a - b); const all = ctx.run('(() => { const r = Path.flood(G.heroes[0]); let n = 0; for (let l = 0; l < 2; l++) for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) if (r(x, y, l) < Infinity) n++; return n; })()');
  if (!(two[0] < LIMIT)) throw new Error('a flood over two layers of 96 × 96 takes ' + two[0].toFixed(1) + ' ms (limit ' + LIMIT + ')');
  if (all < 8000) throw new Error('the flood over two layers ends early: ' + all + ' tiles');
  // the long eclipse with every lamp and glass at work (sim/light.js): the ground is read from the same tables, so nothing may be dearer
  ctx.run(`Turn.newGame({ mission: 'm8', seed: 5 }); Fog.lift('you'); Object.assign(G.light.aim, { earlybird: 'shaving', shaving: 'eyebrow', broadday: 'monocle', monocle: 'dnd', lateriser: 'lightsout' }); for (const id in G.light.aim) G.objects[id].owner = 'you'; Light.ground();`);
  const eye = [];
  for (let i = 0; i < 40; i++) { const t = process.hrtime.bigint(); ctx.run('Path.flood(G.heroes[0])'); eye.push(Number(process.hrtime.bigint() - t) / 1e6); }
  eye.sort((a, b) => a - b); if (!(eye[0] < LIMIT)) throw new Error('a flood over the lit map of mission 8 takes ' + eye[0].toFixed(1) + ' ms (limit ' + LIMIT + ')');
  return 'the long eclipse, all lamps lit: ' + eye[0].toFixed(1) + ' ms, middle ' + eye[20].toFixed(1) + ' ms; a flood of 128 × 128: quickest ' + ms[0].toFixed(1) + ' ms, middle ' + ms[20].toFixed(1) + ' ms; over sea and land of 96 × 96: ' + at[0].toFixed(1) + ' ms, middle ' + at[20].toFixed(1) + ' ms; over two layers of 96 × 96 (' + all + ' tiles): ' + two[0].toFixed(1) + ' ms, middle ' + two[20].toFixed(1) + ' ms (limit ' + LIMIT + ')';
} };
