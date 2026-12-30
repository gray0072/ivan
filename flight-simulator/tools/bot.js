#!/usr/bin/env node
'use strict';

// A bot plays the missions without a page: it flies to the marker (Mission.nav), keeps clear of the ground, shoots what is
// locked. Prints one row per mission and difficulty: done or failed, the time, the damage, the crashes, the stars.
//   node flight-simulator/tools/bot.js [--mission id] [--difficulty easy|medium|hard] [--trace] [--careless]
// --careless: a pilot with slow reactions and a wandering hand: he must finish too (Hard may beat him), with fewer stars.
// Exits 1 when a mission cannot be finished. LIMIT is the game time allowed per mission, STALL without a step's end or an event, in seconds.
const { load } = require('./sim-load.js');
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const LIMIT = 600, DT = 1 / 30;

const { BOT } = require('./bot-pilot.js');
// a child runs one mission on one difficulty; the parent runs up to JOBS of them at the same time
const JOBS = Math.min(3, require('os').availableParallelism());   // the session may use 4 cores
if (opt('--one')) {
  const { run } = load();
  run(BOT);
  const [id, diff] = opt('--one').split(':');
  process.stdout.write(run(`botRun(${JSON.stringify(id)}, '${diff}', ${LIMIT}, ${DT}, ${args.includes('--careless')})`));
} else {
  const { execFile } = require('child_process');
  const { run } = load(), jobs = [];
  for (const id of JSON.parse(run('JSON.stringify(MISSIONS.map((m) => m.id))'))) for (const diff of ['easy', 'medium', 'hard']) {
    if ((opt('--mission') && opt('--mission') !== id) || (opt('--difficulty') && opt('--difficulty') !== diff)) continue;
    jobs.push({ id, diff });
  }
  let next = 0, bad = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      j.r = await new Promise((done) => execFile(process.execPath, [__filename, '--one', j.id + ':' + j.diff].concat(args.includes('--careless') ? ['--careless'] : []), { maxBuffer: 1 << 26, timeout: 110000 },
        (err, out, serr) => { try { done(JSON.parse(out)); } catch (e) { done({ error: (serr || String(err)).split('\n').slice(0, 6).join('\n') }); } }));
    }
  };
  const stars = {};
  Promise.all(Array.from({ length: JOBS }, worker)).then(() => {
    for (const { id, diff, r } of jobs) {
      if (r.error) { bad++; console.log(`${id.padEnd(18)} ${diff.padEnd(7)} ERROR ${r.error}`); continue; }
      if (!r.out || (!r.out.ok && !(args.includes('--careless') && diff === 'hard'))) bad++;
      console.log(`${id.padEnd(18)} ${diff.padEnd(7)} ${r.out ? (r.out.ok ? 'done ' + r.out.stars + '★' : 'FAIL ' + r.out.why) : 'STUCK at step ' + r.step}  ${r.time} s  damage ${r.damage}  crashes ${r.crashes}  landing ${r.landing}  goals ${r.goals.map((g) => (g ? '+' : '-')).join('')}  score ${r.score}`);
      (stars[diff] = stars[diff] || []).push(r.out && r.out.ok ? r.out.stars : 0);
      if (args.includes('--trace')) { console.log('   ' + JSON.stringify(r.stats)); console.log('   ' + r.log.join('\n   ')); console.log('   ' + r.pos.join('\n   ')); }
    }
    console.log('stars  ' + Object.keys(stars).map((d) => `${d} ${stars[d].reduce((a, b) => a + b, 0)} of ${stars[d].length * 3}`).join('   '));
    process.exit(bad ? 1 : 0);
  });
}
