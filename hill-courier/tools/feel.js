#!/usr/bin/env node
'use strict';

// Hill Courier — the feel of the driving in numbers: speeding up, speed on hills, braking, jumps, how the springs settle,
// the tilt in the air, how often a machine tips over. Run it before and after a change of constants.js and compare.
// Usage: node hill-courier/tools/feel.js [--all]     (--all: also every engine and gear). Exit code 1 when a figure leaves the
// range that felt right (the ranges stand beside each figure; spec/sim.md "The feel" explains them).

const { load, drive } = require('./lib.js');
const G = load();
let bad = 0;
const line = (what, v, unit, lo, hi) => { const ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? '  ' : '! '}${what.padEnd(58)} ${v.toFixed(2).padStart(7)} ${unit.padEnd(6)} (${lo} to ${hi})`); };
const track = (pieces, o) => G.Track.compile(Object.assign({ id: 'test', region: 'valley', pieces, par: 60 }, o), 1);
const B = (o) => Object.assign(G.Build.default(), o);
const run = (tr, build, cargo) => G.Sim.create({ track: tr, build: B(build), cargo: cargo || ['crate', 'crate'], quiet: true });
const step = (r, input, s, f) => { for (let i = Math.round(s / G.Sim.DT); i > 0; i--) { G.Sim.step(r, input); if (f && f(r) === false) return; } };
const GAS = { gas: 1, brake: 0 }, BRAKE = { gas: 0, brake: 1 }, NONE = { gas: 0, brake: 0 };

function speedUp(build) {
  const r = run(track([['flat', 400]]), build); let t5 = 0, t8 = 0;
  step(r, GAS, 14, (q) => { if (!t5 && q.car.speed > 5) t5 = q.t; if (!t8 && q.car.speed > 8) t8 = q.t; });
  return { t5, t8, top: r.car.speed };
}
function hill(build, deg, cargo) {
  const r = run(track([['flat', 8], ['climb', 60, deg], ['flat', 5]]), build, cargo); let v = 0;
  step(r, GAS, 16, (q) => { v = q.car.speed; return !q.over && q.car.body.y < 50; });
  return r.over ? -1 : v;
}
function drop(build, h) {
  const r = run(track([['flat', 60]]), build), b = r.car.body, y0 = b.y;
  for (const q of [b, ...r.car.wheels, ...r.cargo]) q.y += h;
  let low = 0, up = 0, calm = 0, t = 0, landed = 0;
  step(r, NONE, 4, (q) => {
    t += G.Sim.DT; const d = b.y - y0;
    if (!landed && q.car.grounded && t > 0.1) landed = t;
    if (landed) { low = Math.min(low, d); if (t > landed + 0.15) up = Math.max(up, d); if (Math.abs(d) > 0.02 || Math.abs(b.vy) > 0.12) calm = t - landed; }
  });
  return { low, up, calm, hp: r.cargo.reduce((s, q) => s + q.hp, 0) / r.cargo.length, bounce: up };
}
function tilt(build, input) {
  const r = run(track([['flat', 60]]), build, []), b = r.car.body;
  for (const q of [b, ...r.car.wheels]) q.y += 40;
  const a = b.a; let t = 0; step(r, input, 3, () => { t += G.Sim.DT; return Math.abs(b.a - a) < Math.PI / 4; });
  return t;
}

console.log('The usual machine, two crates');
const s = speedUp({});
line('0 to 5 m/s', s.t5, 's', 0.7, 1.4); line('0 to 8 m/s', s.t8, 's', 1.3, 2.4); line('top speed on the flat', s.top, 'm/s', 10.5, 14);
line('speed on a long slope of 12 degrees', hill({}, 12), 'm/s', 8, 12.5); line('speed on a long slope of 20 degrees', hill({}, 20), 'm/s', 5, 10.5);
{
  const r = run(track([['flat', 200]]), {}); step(r, GAS, 6); const x = r.car.body.x; let most = 0;
  step(r, BRAKE, 5, (q) => { most = Math.max(most, Math.abs(q.car.body.a)); return q.car.speed > 0.3; }); line('way to stop from full speed', r.car.body.x - x, 'm', 5, 14); line('dive of the nose while braking', most * 57.3, 'deg', 2, 12);
}
for (const h of [0.5, 1.5]) {
  const d = drop({}, h);
  line(`dropped from ${h} m: springs in by`, -d.low, 'm', h < 1 ? 0.08 : 0.14, 0.4); line(`dropped from ${h} m: bounces back by`, d.up, 'm', 0.005, h * 0.35); line(`dropped from ${h} m: calm again after`, d.calm, 's', 0.35, 1.7);
}
line('a quarter of a half turn in the air, gas (45 degrees)', tilt({}, GAS), 's', 0.3, 0.65); line('the same with the brake', tilt({}, BRAKE), 's', 0.3, 0.65);
{
  const r = run(track([['flat', 60], ['ramp', 8, 1.4, 1.4], ['flat', 60]]), {}); let air = 0, x0 = 0, x1 = 0;
  step(r, GAS, 9, (q) => { if (q.car.air > air) { air = q.car.air; x1 = q.car.body.x; if (air < 0.03) x0 = x1; } });
  line('time in the air over a ramp of 1.4 m at full speed', air, 's', 0.6, 1.5);
}
console.log('Tipping: a slope climbed from standing with full gas');
for (const [n, b, lo, hi] of [['short and tall', { length: 0, clearance: 4, wheelF: 2, wheelR: 2, energyHigh: true }, 8, 30], ['the usual (60: slides before it tips)', {}, 30, 60], ['long and low', { length: 4, clearance: 0 }, 38, 80]]) {
  let deg = 8; for (; deg < 60; deg += 2) {
    const r = run(track([['flat', 1], ['climb', 40, deg], ['flat', 5]]), Object.assign({ engine: 'diesel' }, b));
    step(r, GAS, 6); if (r.cause === 'tipBack' || Math.abs(r.car.body.a) > 1.75) break;
  }
  line(`${n}: tips over backwards at`, deg, 'deg', lo, hi);
}
if (process.argv.includes('--all')) {
  console.log('engine   gear    0-5 s  0-8 s  top m/s  20 deg m/s  30 deg m/s');
  for (const e of Object.keys(G.PARTS.engine)) for (const g of Object.keys(G.PARTS.gear)) {
    const b = { engine: e, energy: G.PARTS.engine[e].fuel ? 'tankS' : 'batQuick', gear: g }, q = speedUp(b);
    console.log(e.padEnd(8), g.padEnd(7), q.t5.toFixed(2).padStart(5), q.t8.toFixed(2).padStart(6), q.top.toFixed(1).padStart(7), hill(b, 20).toFixed(1).padStart(10), hill(b, 30).toFixed(1).padStart(10));
  }
}
{
  console.log('Holding the gas on the endless road (8 roads): how far until it tips over; and the restart');
  for (const [n, b, lo, hi] of [['the usual', {}, 120, 700], ['long and low', { length: 4, clearance: 0 }, 250, 1500]]) {
    let d = 0; for (let s = 1; s <= 8; s++) d += drive(G, { track: G.Track.endless('valley', s), cargo: [], build: B(b), seed: s, limit: 200, input: () => GAS }).distance / 8;
    line(`${n}: metres on average`, d, 'm', lo, hi);
  }
  // the shortest of 20: the same work each time, the rest is what other programs took
  let ms = Infinity;
  for (let i = 0; i < 20; i++) {
    const t = process.hrtime.bigint(); G.Sim.create({ track: G.Track.compile(G.Track.find('valley-5'), 1), build: B({}), cargo: ['cake'], quiet: true });
    ms = Math.min(ms, Number(process.hrtime.bigint() - t) / 1e6);
  }
  line('a new run is ready after', ms, 'ms', 0, 40);
}
console.log(bad ? `feel: ${bad} figures out of range` : 'feel: OK');
process.exit(bad ? 1 : 0);
