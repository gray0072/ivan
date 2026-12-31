'use strict';

// Starglass — the Regent comes: a player who only ends his days loses a castle in missions 1 to 4, on Medium about day 18 to 32, on Hard
// about day 10 to 24, on Easy much later or never. The median of the seeds counts, and one seed may be kind to him. Before the first
// attack day of the mission nobody comes.
//   node starglass/tools/t.js starglass/tools/checks/idle.js [--mission m3]      the days, one row a mission
const DAYS = { medium: [18, 32], hard: [10, 24] }, SEEDS = [31, 32, 33];

// the day the player's first castle falls, or null
function lost(ctx, mission, difficulty, seed, until) {
  return ctx.run(`(() => {
    Turn.newGame({ mission: '${mission}', difficulty: '${difficulty}', seed: ${seed} });
    let day = null; const mine = G.castles.filter((c) => c.side === 'you');
    while (!G.over && G.day < ${until} && day === null) { Turn.endDay(); if (mine.some((c) => c.side !== 'you')) day = G.day; }
    return day || (G.over === 'lost' ? G.day : null);
  })()`);
}
function run(only) {
  const ctx = require('../testworld')(), bad = [], said = [];
  for (const mission of ['m1', 'm2', 'm3', 'm4']) {
    if (only && only !== mission) continue;
    const row = [];
    for (const difficulty in DAYS) {
      const [from, to] = DAYS[difficulty], days = SEEDS.map((s) => lost(ctx, mission, difficulty, s, to + 12)), sorted = days.map((d) => d || Infinity).sort((a, b) => a - b), mid = sorted[SEEDS.length >> 1];
      const war = ctx.run('Regent.warDay()');
      row.push(days.map((d) => d || '–').join(' '));
      if (mid < from || mid > to) bad.push(mission + ' ' + difficulty + ': the castle of an idle player falls on day ' + days.map((d) => d || 'never').join(', ') + ', not ' + from + '–' + to);
      if (sorted[0] < war) bad.push(mission + ' ' + difficulty + ': the castle fell on day ' + sorted[0] + ', before the first attack day ' + war);
    }
    said.push(mission + ' ' + row.join(' / '));
  }
  if (bad.length) throw new Error(bad.join('; '));
  return 'an idle player loses his castle on day (Medium / Hard) ' + said.join(', ');
}
module.exports = { name: 'idle', run: () => run() };
if (require.main === module) { const i = process.argv.indexOf('--mission'); try { console.log(run(i < 0 ? null : process.argv[i + 1])); } catch (e) { console.log('FAIL ' + e.message); process.exitCode = 1; } }
