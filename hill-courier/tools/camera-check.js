'use strict';

// Hill Courier — does the camera show enough of the road? Drives roads in Node with render/camera.js at the size of the reference phone and checks:
//   1. after a jump of 0.6 s or more the landing place has been in the picture for the last part of the flight (0.45 s, or 60 % of the flight);
//   2. on the ground a machine that keeps its speed for a second sees at least 1.5 s of road ahead.
// Exits with 1 when one fails. Run: bash hill-courier/tools/cpu4.sh node hill-courier/tools/camera-check.js

const fs = require('fs'), path = require('path'), vm = require('vm'), L = require('./lib.js');
const G = L.load(), Camera = vm.runInThisContext(`(function (Utils, Track) { ${fs.readFileSync(path.join(L.ROOT, 'render/camera.js'), 'utf8')}\nreturn Camera; })`)(G.Utils, G.Track);
const VIEW = { w: 873, h: 393, top: 40, bottom: 0 }, SEE = 1.5, build = (o) => Object.assign(G.Build.default(), o);
const FAST = { gear: 'fast', engine: 'turbo', length: 3, clearance: 1 }, gas = () => ({ gas: 1, brake: 0 });
const road = (id, mat, pieces) => ({ track: G.Track.compile({ id, region: 'valley', mat, pieces, par: 60 }, 1), cargo: ['crate'] });
const RUNS = [
  ['long jump, fast machine', { ...road('jump', 'dirt', [['flat', 30], ['down', 40, 9], ['flat', 10], ['ramp', 12, 3, 9], ['flat', 60], ['hill', 24, 2], ['flat', 60]]), build: build(FAST), input: gas }],
  ['long jump, usual machine', { ...road('jump2', 'dirt', [['flat', 20], ['down', 40, 9], ['flat', 10], ['ramp', 12, 2.4, 6], ['flat', 60]]), build: build({}), input: gas }],
  ['high jump into a valley', { ...road('jump3', 'dirt', [['flat', 40], ['ramp', 10, 2, 14], ['flat', 80]]), build: build(FAST), input: gas }],
  ['flat out on the flat', { ...road('flat', 'rock', [['flat', 400]]), build: build(FAST), input: gas }],
  ['flat out over hills', { ...road('hills', 'dirt', [['waves', 14, 34, 1.4], ['flat', 40]]), build: build(FAST), input: gas }],
  ...G.Track.all().map((d) => [d.id + ', the bot', { id: d.id }]), ...G.Track.all().map((d) => [d.id + ', the bot in a fast machine', { id: d.id, build: build(FAST) }])
];
let bad = 0;
for (const [name, o] of RUNS) {
  Camera.reset(); const rows = []; let flights = 0, jump = 0, least = 9, fastest = 0, worstLand = 9, zoom = 1, n = 0, steady = 0, was = 0;
  const run = L.drive(G, { ...o, limit: 60, onStep(run) {
    if (++n % 2) return; const b = run.car.body, m = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, grounded: run.car.grounded, airTime: run.car.airTime };
    const c = Camera.update(m, run.track, VIEW, 1 / 60), W = VIEW.w / c.k / 2, H = VIEW.h / c.k / 2; zoom = Math.min(zoom, c.zoom);
    rows.push({ x0: c.x - W, x1: c.x + W, y0: c.y - H, y1: c.y + H }); if (run.over) return;
    if (m.airTime > 0) { jump = m.airTime; return; }
    if (jump > 0.6) {                                                   // it has landed: since when was this place in the picture?
      flights++; const x = b.x, y = G.Track.heightAt(run.track, x); let k = rows.length - 1; while (k >= 0 && rows[k].x1 > x + 1 && rows[k].y0 < y - 0.5) k--; worstLand = Math.min(worstLand, (rows.length - 1 - k) / 60 / Math.min(0.45, jump * 0.6));
    }
    jump = 0; steady = Math.abs(b.vx - was) < 0.05 ? steady + 1 / 60 : steady * 0.9; was = b.vx; fastest = Math.max(fastest, b.vx);
    if (steady > 0.5 && b.vx > 5) least = Math.min(least, (c.x + W - b.x - run.geometry.wheelbase / 2) / b.vx);
  } });
  const ok = (least >= SEE || least === 9) && worstLand >= 1; if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(40) + ' top ' + fastest.toFixed(1).padStart(4) + ' m/s, sees ahead ' + (least === 9 ? '  - ' : least.toFixed(2) + ' s') + ', jumps ' + flights + (flights ? ', landing seen ' + (worstLand > 5 ? 'all the time' : worstLand.toFixed(1) + ' x the need') : '') + ', widest view x' + (1 / zoom).toFixed(2));
}
console.log(bad ? bad + ' failed' : 'camera: all ' + RUNS.length + ' drives ok'); process.exit(bad ? 1 : 0);
