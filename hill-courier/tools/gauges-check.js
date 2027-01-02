#!/usr/bin/env node
'use strict';

// Hill Courier — do the gauges of the garage tell the truth? Random machines drive in the sim: up hills of 10° … 55° with full gas
// (against "climbs up to N°") and along the deliveries with the bot (the energy used against "goes about N m").
// Both are checked: the measured figures (Gauges.probe, what the player reads after a moment) and the quick estimate (Gauges.of).
// The machines have no upgrades, every second one has all of them at the last level.
// Then the hardest hill of a road (Gauges.steepest): on the roads that ask for a part to get up there, a machine that gets past it must not be shown as too weak,
// and one that fails there must be. ROADS: those roads; at least nine of ten machines have to be judged right.
// Usage: node hill-courier/tools/gauges-check.js [machines, default 40]. Exit code 1 when the figures are off: the mean error of
// the climb over 5° or of the range over 15 % when measured; over 8° or a half when estimated.

const fs = require('fs'), path = require('path');
const { load, randomBuild, name, upgradesFull } = require('./lib.js');
const G = load(), { Sim, Track, Build, Bot, Utils, PARTS } = G;
const Gauges = new Function(...Object.keys(G), fs.readFileSync(path.join(__dirname, '../ui/gauges.js'), 'utf8') + '\nreturn Gauges;')(...Object.values(G));
const N = +process.argv[2] || 40, DEG = 180 / Math.PI, rnd = Utils.rng(7);
const open = [...Object.keys(PARTS.engine), ...Object.keys(PARTS.energy), 'plain', 'fast', 'tracks'];
const next = () => Object.assign(randomBuild(G, rnd, open), { gadget: null });

const roads = {};
const road = (d) => roads[d] || (roads[d] = Track.compile({ id: 'check', region: 'valley', par: 60, pieces: [['on', 'grass'], ['flat', 8], ['climb', 40 * Math.sin(d / DEG), d], ['flat', 20]] }, 1));
const ups = (i) => (i % 2 ? upgradesFull() : {});
function climbs(build, d, upgrades) {
  const r = Sim.create({ track: road(d), build, cargo: [], quiet: true, difficulty: 'medium', upgrades }), top = road(d).startX + 8 + 40 * Math.cos(d / DEG);
  for (let i = 0; i < 120 * 20 && !r.over; i++) { Sim.step(r, { gas: 1, brake: 0 }); if (r.car.body.x > top) return true; }
  return false;
}
const truth = (...a) => { const j = Gauges.probe(...a); while (!j.done) j.run(20); return j; };
let sum = 0, sumT = 0, msT = 0, jobs = 0;
for (let i = 0; i < N; i++) {
  const b = next(), upgrades = ups(i), f = Gauges.of(b, [], { upgrades }); let best = 5;
  for (let d = 10; d <= 55; d += 5) { if (climbs(b, d, upgrades)) best = d; else break; }
  const t0 = performance.now(), j = truth(b, [], { upgrades }); msT += performance.now() - t0; jobs++;
  const said = f.climb * DEG, off = Math.abs(said - best) < 2.5 ? 0 : Math.abs(said - best), offT = Math.max(0, Math.abs(j.climb * DEG - best));
  sum += off; sumT += best === 5 && j.climb < 0.1 ? 0 : offT;
  if (offT > 6 && best > 5) console.log(`  ${name(b)}: measured ${(j.climb * DEG).toFixed(0)}° (${j.why}), estimated ${said.toFixed(0)}° (${f.why}), it climbs ${best}°`);
}
const climb = sum / N;

let far = 0, farT = 0, runs = 0; const sides = {};
for (const d of Track.all()) {
  const track = Track.compile(d, 1);
  for (let i = 0; i < N / 4; i++) {
    const build = next(), upgrades = ups(i), r = Sim.create({ track, build, cargo: d.cargo, quiet: true, difficulty: 'medium', upgrades });
    while (!r.over && r.t < 200) Sim.step(r, Bot.drive(r));
    if (r.over !== 'delivered' || r.energy <= 0.02 || PARTS.energy[build.energy].solar) continue;      // the sun gives as long as one drives
    const said = Gauges.of(build, d.cargo, { track, upgrades }).range, real = r.distance / (1 - r.energy), off = Math.abs(Math.log(said / real));
    far += off; runs++;
    const t0 = performance.now(), j = truth(build, d.cargo, { track, id: d.id, upgrades }); msT += performance.now() - t0; jobs++;
    farT += Math.abs(Math.log(j.range / Math.min(real, Gauges.of(build, d.cargo, { track, upgrades }).road * Gauges.FAR)));
    for (const k of [build.engine, build.gear, build.energy, d.id]) (sides[k] = sides[k] || []).push(Math.log(said / real));
  }
}
console.log('  the estimate of the range by part and road, 1 is right: ' + Object.keys(sides).map((k) => k + ' ' + Math.exp(sides[k].reduce((a, q) => a + q, 0) / sides[k].length).toFixed(2)).join(', '));
const ROADS = [4, 8, 13, 16, 20, 27, 30]; let right = 0, judged = 0; const wrong = {};
const every = Object.values(PARTS).flatMap((p) => Object.keys(p)).filter((p) => PARTS.engine[p] || PARTS.energy[p] || PARTS.gear[p] || PARTS.gadget[p]);
for (const d of Track.all().filter((q) => ROADS.includes(q.n))) {
  const track = Track.compile(d, 1), hill = Gauges.steepest(track), from = hill.x - hill.len / 2 - 8, past = hill.x + hill.len / 2 + 3;
  for (let i = 0, got = { true: 0, false: 0 }; i < 60 && Math.min(got.true, got.false) < N / 8; i++) {
    const needs = d.needs || {}; let build = randomBuild(G, rnd, every);
    for (const k of Object.keys(needs)) if (rnd() < 0.7 && Array.isArray(needs[k])) { if (k !== 'any') build[k] = needs[k][0]; else if (needs[k][0].spare) { build.gear = needs[k][0].gear[0]; build.spare = needs[k][0].spare[0]; } }
    if (Build.check(build, every).length) continue;
    build = Gauges.shod(build, hill);                                                                                                     // the gauge tells of the better pair of wheels; when to change them is another question
    const r = Sim.create({ track, build, cargo: d.cargo, quiet: true, difficulty: 'medium', upgrades: {} });
    while (!r.over && r.t < 150) { Sim.step(r, Bot.drive(r)); r.wantSwap = false; }
    const up = r.over === 'delivered' || r.causeX > past;
    if (!up && (r.causeX < from || !/^(weak|grip|wall|tipBack)$/.test(r.cause)) || got[up] >= N / 8) continue;      // it failed before, or for another reason
    got[up]++; judged++;
    const j = truth(build, d.cargo, { track, id: d.id, upgrades: {} }), says = Math.round(j.climb * DEG) >= hill.deg;
    if (says === up) right++; else { wrong[d.n] = (wrong[d.n] || 0) + 1; if (process.argv[3]) console.log(`  ${d.n} ${name(build)}: the gauge says ${Math.round(j.climb * DEG)}° (${j.why}) of ${hill.deg}°, on the road ${up ? 'it gets up' : r.cause + '@' + r.causeX.toFixed(0)}`); }
  }
}
const fair = right / Math.max(1, judged);
console.log(`  the hardest hill of ${ROADS.join(', ')}: ${right} of ${judged} machines are judged as the road judges them; wrong ones by road: ${JSON.stringify(wrong)}`);
const pct = (f) => Math.exp(f / Math.max(1, runs)) - 1, climbT = sumT / N, ok = climbT < 5 && pct(farT) < 0.15 && climb < 8 && pct(far) < 0.5 && runs > 0 && fair >= 0.9;
console.log(`gauges-check: ${ok ? 'OK' : 'FAILED'} (measured: climb off by ${climbT.toFixed(1)}° on ${N} machines, range by ${(pct(farT) * 100).toFixed(0)} % on ${runs} drives, ${(msT / jobs).toFixed(0)} ms each; estimated: ${climb.toFixed(1)}°, ${(pct(far) * 100).toFixed(0)} %)`);
process.exit(ok ? 0 : 1);
