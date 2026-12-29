#!/usr/bin/env node
'use strict';

// Hill Courier — do the gauges of the garage tell the truth? Random machines drive in the sim: up hills of 10° … 55° with full gas
// (against "climbs up to N°") and along the deliveries with the bot (the energy used against "goes about N m").
// Usage: node hill-courier/tools/gauges-check.js [machines, default 40]. Exit code 1 when the figures are off:
// the mean error of the climb over 8° or of the range over a third.

const fs = require('fs'), path = require('path');
const { load, randomBuild, name } = require('./lib.js');
const G = load(), { Sim, Track, Build, Bot, Utils, PARTS } = G;
const Gauges = new Function(...Object.keys(G), fs.readFileSync(path.join(__dirname, '../ui/gauges.js'), 'utf8') + '\nreturn Gauges;')(...Object.values(G));
const N = +process.argv[2] || 40, DEG = 180 / Math.PI, rnd = Utils.rng(7);
const open = [...Object.keys(PARTS.engine), ...Object.keys(PARTS.energy), 'plain', 'fast', 'tracks'];
const next = () => Object.assign(randomBuild(G, rnd, open), { gadget: null });

const roads = {};
const road = (d) => roads[d] || (roads[d] = Track.compile({ id: 'check', region: 'valley', par: 60, pieces: [['on', 'grass'], ['flat', 8], ['climb', 40 * Math.sin(d / DEG), d], ['flat', 20]] }, 1));
function climbs(build, d) {
  const r = Sim.create({ track: road(d), build, cargo: [], quiet: true, difficulty: 'medium' }), top = road(d).startX + 8 + 40 * Math.cos(d / DEG);
  for (let i = 0; i < 120 * 20 && !r.over; i++) { Sim.step(r, { gas: 1, brake: 0 }); if (r.car.body.x > top) return true; }
  return false;
}
let sum = 0;
for (let i = 0; i < N; i++) {
  const b = next(), f = Gauges.of(b, []); let best = 5;
  for (let d = 10; d <= 55; d += 5) { if (climbs(b, d)) best = d; else break; }
  const said = f.climb * DEG, off = Math.abs(said - best) < 2.5 ? 0 : Math.abs(said - best);
  sum += off;
  if (off > 12) console.log(`  ${name(b)}: the gauge says ${said.toFixed(0)}° (${f.why}), it climbs ${best}°`);
}
const climb = sum / N;

let far = 0, runs = 0; const sides = {};
for (const d of Track.all()) {
  const track = Track.compile(d, 1);
  for (let i = 0; i < N / 4; i++) {
    const build = next(), r = Sim.create({ track, build, cargo: d.cargo, quiet: true, difficulty: 'medium' });
    while (!r.over && r.t < 200) Sim.step(r, Bot.drive(r));
    if (r.over !== 'delivered' || r.energy <= 0.02 || PARTS.energy[build.energy].solar) continue;      // the sun gives as long as one drives
    const said = Gauges.of(build, d.cargo, { track }).range, real = r.distance / (1 - r.energy), off = Math.abs(Math.log(said / real));
    far += off; runs++;
    for (const k of [build.engine, build.gear, build.energy, d.id]) (sides[k] = sides[k] || []).push(Math.log(said / real));
    if (off > 0.6) console.log(`  ${d.id}, ${name(build)}: the gauge says ${said.toFixed(0)} m, it goes ${real.toFixed(0)} m`);
  }
}
console.log('  the range by part and road, 1 is right: ' + Object.keys(sides).map((k) => k + ' ' + Math.exp(sides[k].reduce((a, q) => a + q, 0) / sides[k].length).toFixed(2)).join(', '));
const range = Math.exp(far / Math.max(1, runs)) - 1, ok = climb < 8 && range < 0.34 && runs > 0;
console.log(`gauges-check: ${ok ? 'OK' : 'FAILED'} (climb off by ${climb.toFixed(1)}° on ${N} machines, range by ${(range * 100).toFixed(0)} % on ${runs} drives)`);
process.exit(ok ? 0 : 1);
