'use strict';

// Starglass — a captain of the Regent who marches on a castle he has not seen does not stop at the nearest bank or shut pass and go home:
// he looks for the way round. Counted: sieges given up because there was no way on, in missions 4 and 8 against the careful player.
// (Before session A1 every captain walked to the same dead end, week after week, and games had no end.)
//   SG=<folder of another version> node starglass/tools/t.js starglass/tools/checks/dead-end.js
const TOOLS = process.env.SG ? process.env.SG + '/tools/' : '../';

function run() {
  const ctx = require(TOOLS + 'testworld')(), bad = [], said = [];
  require(TOOLS + 'botplayer')(ctx, { mission: 'm1', difficulty: 'easy', seed: 1, style: 'careful', days: 1 });
  ctx.run(`globalThis.ENDS = []; { const skip = Regent.skip; Regent.skip = function (h, p) {
    if (p.kind === 'besiege' && !Path.find(h, p.target.x, p.target.y)) ENDS.push('day ' + G.day + ' ' + h.id + ' at ' + h.x + ',' + h.y);
    return skip.call(this, h, p); }; }`);
  for (const mission of ['m4', 'm8']) {
    const got = JSON.parse(ctx.run(`(() => { ENDS.length = 0; let sieges = 0, had = {};
      Bot.start({ mission: '${mission}', difficulty: 'hard', seed: 1, style: 'careful', satchel: true });
      for (let i = 0; i < 40 && !G.over; i++) { Bot.today(); if (!G.over) Turn.endDay(); for (const p of G.plans) if (p.kind === 'besiege' && !had[p.id]) { had[p.id] = 1; sieges++; } }
      return JSON.stringify({ sieges, ends: ENDS }); })()`));
    said.push(mission + ' ' + got.ends.length + ' of ' + got.sieges);
    if (got.ends.length > 1) bad.push(mission + ': sieges given up at a dead end: ' + got.ends.join('; '));
  }
  if (bad.length) throw new Error(bad.join(' · '));
  return 'sieges given up at a dead end in 40 days: ' + said.join(', ');
}
module.exports = { name: 'dead-end', run };
if (require.main === module) { try { console.log(run()); } catch (e) { console.log('FAIL ' + e.message); process.exitCode = 1; } }
