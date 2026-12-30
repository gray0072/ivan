#!/usr/bin/env node
'use strict';

// Endless mail and free flight, played by the bot without a page. Endless: 5 seeds on each difficulty: how long a run lasts, the
// letters, the score, what hit the plane, for the good bot and for the careless one (a usual player is between them);
// a run must be MIN_S to MAX_S long.
// Free flight: the bot flies to each golden feather from 1500 m away: all must be found and saved, none may cost health.
//   node flight-simulator/tools/endless-check.js [--log]
// Exits 1 on a failure. One process for each difficulty and one for the feathers, under a minute.
const { load } = require('./sim-load.js');
const args = process.argv.slice(2), one = args[args.indexOf('--one') + 1];
const SEEDS = 5, MIN_S = 90, MAX_S = 840, DT = 1 / 30;

if (args.includes('--one')) {
  const { run } = load();
  run(require('./bot-pilot.js').BOT);
  if (one === 'free') {
    process.stdout.write(run(`(() => {
      const out = [], WAY = { 5: [[-1130, 110, -2130], [-760, 90, -2455], [-500, 72, -2736]], 6: [[-207, 66, -2776], [114, 80, -2755], [353, 72, -2911]] };   // into the canyon
      for (let i = 0; i < FEATHERS.length; i++) {
        Progress.data.feathers = [];
        Free.start('medium');
        const f = G.s.feathers.find((x) => x.index === i), h = Math.hypot(f.x, f.z) > 300 ? headingTo(f.x, f.z, 0, 0) : 1, x = f.x + Math.sin(h + 0.4) * 1500, z = f.z - Math.cos(h + 0.4) * 1500;
        Plane.reset({ x, z, y: Math.max(260, Terrain.ground(x, z) + 120), heading: headingTo(x, z, f.x, f.z) });
        const way = (WAY[i] || []).map(([x, y, z]) => ({ x, y, z })), p = way.shift();
        if (p) Plane.reset(Object.assign(p, { heading: headingTo(p.x, p.z, way[0].x, way[0].z) }));
        for (let t = 0; t < 120 && !Progress.data.feathers.includes(i); t += ${DT}) {
          CTRL.turn = CTRL.climb = 0; CTRL.fire = CTRL.boost = false;
          if (way.length && Math.hypot(way[0].x - P.x, way[0].z - P.z) < 60) way.shift();
          if (P.state === 'fly') botTo(way[0] || f, way[0] ? { near: true, low: true, floor: 12 } : { near: true, low: f.y < 60, floor: 16 });
          Sim.update(${DT});
        }
        out.push({ i, name: FEATHERS[i].name, found: Progress.data.feathers.includes(i), time: Math.round(G.time), damage: G.stats.damage, y: Math.round(f.y) });
      }
      return JSON.stringify(out);
    })()`));
  } else {
    process.stdout.write(run(`(() => {
      const out = [], by = {};
      let end = null, legs = [];
      GameEvents.on('endlessDone', (e) => { end = e; });
      GameEvents.on('endlessLeg', (e) => legs.push(Math.round(G.time) + ' ' + e.to + ' ' + e.grade + ' ' + e.letter.id + ' +' + e.points + ' clock ' + Math.round(G.s.clock)));
      GameEvents.on('damage', (e) => { by[e.by] = (by[e.by] || 0) + 1; });
      for (const careless of [false, true]) for (let k = 1; k <= ${SEEDS}; k++) {
        botCareless = careless; botLate = [];
        end = null; legs = [];
        for (const n in by) delete by[n];
        Endless.start('${one}', k * 101);
        while (!end && G.time < 1200) { botFly(); Sim.update(${DT}); }
        out.push({ careless, time: Math.round(G.time), score: end && end.score, legs: end && end.legs, record: end && end.record, by: JSON.stringify(by), log: legs });
      }
      return JSON.stringify(out);
    })()`));
  }
} else {
  const { execFile } = require('child_process');
  const ask = (what) => new Promise((done) => execFile(process.execPath, [__filename, '--one', what], { maxBuffer: 1 << 24, timeout: 110000 }, (err, out, serr) => {
    try { done(JSON.parse(out)); } catch (e) { done({ error: (serr || String(err)).split('\n').slice(0, 6).join('\n') }); }
  }));
  const all = ['easy', 'medium', 'hard', 'free'];
  Promise.all(all.map(ask)).then((res) => {
    let bad = 0;
    res.forEach((r, i) => {
      if (r.error) { bad++; console.log('FAIL ' + all[i] + ' ' + r.error); return; }
      if (all[i] === 'free') {
        for (const f of r) if (!f.found || f.damage) { bad++; console.log(`FAIL feather ${f.i} ${f.name}: found ${f.found}, damage ${f.damage}, at ${f.y} m`); }
        console.log(`feathers ${r.filter((f) => f.found).length} of ${r.length}, the longest search ${Math.max(...r.map((f) => f.time))} s`);
        return;
      }
      for (const careless of [false, true]) show(all[i], r.filter((x) => x.careless === careless), careless);
    });
    function show(name, r, careless) {
      const mean = (k) => Math.round(r.reduce((a, x) => a + (x[k] || 0), 0) / r.length);
      for (const x of r) if (!(x.time >= MIN_S && x.time <= MAX_S)) { bad++; console.log(`FAIL ${name}: a run of ${x.time} s`); }
      console.log(`${name.padEnd(7)} ${careless ? 'careless' : 'good    '} time ${r.map((x) => x.time).join(' ')} s (mean ${mean('time')})  letters ${r.map((x) => x.legs).join(' ')}  score ${r.map((x) => x.score).join(' ')} (mean ${mean('score')})  hits ${r.map((x) => x.by).join(' ')}`);
      if (args.includes('--log')) for (const x of r) console.log('   ' + x.log.join('\n   ') + '\n');
    }
    console.log(bad ? `FAIL: ${bad} problems` : 'endless: ok');
    process.exit(bad ? 1 : 0);
  });
}
