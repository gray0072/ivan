#!/usr/bin/env node
'use strict';

// Hill Courier — how far, how steep, how long, how low: what every part can do at the most, in tables for those who build roads (spec/sim.md holds
// the last ones). Measured in the sim: a road that asks for a part must lie over the limit of all the others, also with every upgrade bought.
//   energy     metres on a hilly road without a can, every engine with every store, with no and with all upgrades (Medium; Easy × 1.3, Hard × 0.9)
//   pull       the steepest hill (7 m high) from a standing start behind a gate, 0, 300 and 600 kg of load, small and big wheels, every engine
//   shape      the natural pieces that let only low, high, short or long machines pass: who passes, of how many
// Usage: bash hill-courier/tools/cpu4.sh node hill-courier/tools/limits.js [energy|pull|shape] [--all: every combination in the lists]
const L = require('./lib.js'), G = L.load(), what = process.argv[2];
const ALL = L.upgradesFull ? L.upgradesFull() : { engine: 3.43, grip: 3, suspension: 3.75, energy: 3.17 };
const B = (o) => Object.assign(G.Build.default(), o), ok = (b) => !G.Build.check(b).length, road = (pieces, o) => G.Track.compile(Object.assign({ id: 'limit', region: 'valley', pieces, par: 60 }, o), 1);
const drive = (track, build, cargo, upgrades, o) => L.drive(G, Object.assign({ track, build, cargo, upgrades, limit: 90 }, o)), pad = (s, n) => String(s).padEnd(n);
const STORES = { petrol: ['tankS', 'tankL'], diesel: ['tankS', 'tankL'], turbo: ['tankS', 'tankL'], electric: ['batLight', 'batQuick', 'batSolar', 'batHeavy'] };

function energy() {
  const p = [['flat', 16]]; for (let i = 0; i < 46; i++) p.push(['hill', 26, 2.4], ['flat', 8], ['up', 16, 2.4], ['flat', 10], ['down', 18, 2.4], ['flat', 8]);
  const t = road(p, { par: 400 }); let up = 0; for (let x = t.startX; x < t.finishX; x += 1) up += Math.max(0, G.Track.heightAt(t, x + 1) - G.Track.heightAt(t, x));
  console.log(`energy: metres until nothing is left, a road of hills (${(up / (t.finishX - t.startX) * 100).toFixed(1)} m up on 100 m), usual machine with 3 crates | the long one with 300 kg`);
  const far = (b, cargo, up2) => { const r = drive(t, b, cargo, up2, { limit: 700 }); return (r.cause === 'energy' ? '' : r.over === 'delivered' ? '>' : r.cause + ' ') + Math.round((r.distance - t.startX) / 10) * 10; };
  for (const e in STORES) for (const s of STORES[e]) console.log('  ' + pad(e, 9) + pad(s, 9) + [[{}, ['crate', 'crate', 'crate']], [{ length: 4, wheelF: 3, wheelR: 3 }, ['anvil', 'anvil']]].map(([o, c]) => pad(far(B({ engine: e, energy: s, ...o }), c, {}), 11) + 'all upgrades ' + pad(far(B({ engine: e, energy: s, ...o }), c, ALL), 9)).join(' | '));
}

function pull() {
  const LOADS = { '0 kg': [], '300 kg': ['anvil', 'anvil'], '600 kg': ['bell', 'anvil', 'crate', 'crate'] }, angles = [15, 20, 25, 30, 35, 40, 45, 50, 55], tracks = {};
  for (const a of angles) tracks[a] = road([['flat', 12], ['gate', {}], ['on', 'dirt'], ['flat', 2], ['climb', 7, a], ['flat', 14]]);
  console.log('pull: the steepest hill of 7 m from a gate (degrees: no upgrades / all upgrades, and why not steeper: t it tips, p no pull, g it slips)');
  const WHY = { tipBack: 't', tipFront: 't', weak: 'p', grip: 'g', energy: 'e', belly: 'b', cargo: 'c' };
  for (const [name, kinds] of Object.entries(LOADS)) for (const length of [2, 4]) {
    const row = [];
    for (const e of ['petrol', 'turbo', 'electric', 'diesel']) for (const w of [1, 4]) {
      const b = B({ engine: e, energy: e === 'electric' ? 'batLight' : 'tankL', length, wheelF: w, wheelR: w, bed: 2, clearance: w > 2 ? 2 : 1 }); if (!ok(b)) { row.push(pad(e + ' W' + w + ' -', 24)); continue; }
      const top = (up) => { let best = 0, why = ''; for (const a of angles) { const r = [0.8, 1.5].map((nerve) => drive(tracks[a], b, kinds, up, { driver: { every: 8, nerve }, limit: 45 })).find((q) => q.over === 'delivered'); if (r) best = a; else { why = WHY[drive(tracks[a], b, kinds, up, { limit: 45 }).cause] || '?'; break; } } return best + why; };
      row.push(pad(`${e} W${w} ${top({})}/${top(ALL)}`, 24));
    }
    console.log(`  ${pad(name, 7)} length ${length}: ${row.join('')}`);
  }
}

if (!what || what === 'energy') energy();
if (!what || what === 'pull') pull();
