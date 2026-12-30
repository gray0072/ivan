#!/usr/bin/env node
'use strict';

// The way out of odd places: in every step of every mission, on every difficulty, a plane that stands on a runway nobody
// asked for takes off again; free flight started with the hands off the controls keeps flying. Exits 1 when one stays. A few seconds.
//   node flight-simulator/tools/stray-check.js
const { load } = require('./sim-load.js');
const { run } = load();
const bad = JSON.parse(run(`(() => {
  const bad = [], hands = (n) => { for (let i = 0; i < n * 30 && G.mode === 'play'; i++) { CTRL.turn = CTRL.climb = 0; CTRL.boost = CTRL.fire = CTRL.action = false; Sim.update(1 / 30); } };
  for (const d of DIFFICULTIES) {
    for (const m of MISSIONS) for (let i = 0; i < m.steps.length; i++) {
      Mission.start(m.id, d);
      for (let k = 0; k < i && G.mode === 'play'; k++) Mission.endStep();
      if (G.mode !== 'play') continue;
      // not the field a landing step wants: another one
      const f = Object.keys(AIRFIELDS).find((id) => id !== G.step.field), a = AIRFIELDS[f];
      Plane.reset({ x: a.x, z: a.z, y: a.elev + PLANE_CLEAR, heading: a.heading, speed: 0, state: 'ground', field: a });
      P.t = -0.01;
      hands(9);                       // longer than a big moment (G.show), in which the plane waits
      if (G.mode === 'play' && P.state === 'ground') bad.push(m.id + ' step ' + i + ' (' + G.step.type + ') on ' + d + ': stays on the runway');
    }
    for (const f of Object.keys(AIRFIELDS)) {
      Free.start(d, f);
      hands(18);
      if (P.state !== 'fly' || G.stats.landings) bad.push('free flight from ' + f + ' on ' + d + ': ' + P.state + ', landings ' + G.stats.landings);
    }
  }
  return JSON.stringify(bad);
})()`));
console.log(bad.join('\n') || 'stray: ok');
process.exit(bad.length ? 1 : 0);
