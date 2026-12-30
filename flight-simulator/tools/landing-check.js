#!/usr/bin/env node
'use strict';

// Every airfield can be landed on from every side: a bot flies to it from eight directions, on Medium. Prints each field's
// landings, their grades and the longest time; exits 1 when one fails or touches a hill. About ten seconds.
//   node flight-simulator/tools/landing-check.js [--trace]
const { load } = require('./sim-load.js');
const { run } = load();
run(require('./bot-pilot.js').BOT);
run(`
function landFrom(field, k) {
  const f = AIRFIELDS[field], a = k * Math.PI / 4;
  MISSIONS.length = 0;
  MISSIONS.push({ id: 't', chapter: 1, title: '', start: { x: f.x + Math.sin(a) * 2200, z: f.z - Math.cos(a) * 2200, y: 320, heading: a + Math.PI + 0.5 }, steps: [{ type: 'land', field }], goals: [] });
  Mission.start('t', 'medium');
  while (G.mode === 'play' && G.time < 200) { botFly(); Sim.update(1 / 30); }
  return JSON.stringify({ ok: G.mode === 'over' && !!G.stats.landing, grade: G.stats.landing, time: Math.round(G.time), damage: G.stats.damage, at: [P.x, P.y, P.z].map(Math.round) });
}`);
let bad = 0;
for (const f of JSON.parse(run('JSON.stringify(Object.keys(AIRFIELDS))'))) {
  const r = Array.from({ length: 8 }, (_, k) => JSON.parse(run(`landFrom('${f}', ${k})`)));
  const n = r.filter((x) => x.ok && !x.damage).length;
  if (n < 8) bad++;
  console.log(`${f.padEnd(8)} ${n}/8 landed  ${r.map((x) => (x.grade || '-')[0]).join('')}  longest ${Math.max(...r.map((x) => x.time))} s  damage ${r.map((x) => x.damage).join('')}`);
  if (process.argv.includes('--trace')) console.log(r.map((x) => '   ' + JSON.stringify(x)).join('\n'));
}
console.log(bad ? 'FAIL: ' + bad + ' airfields' : 'landing: ok');
process.exit(bad ? 1 : 0);
