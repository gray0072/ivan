'use strict';

// Starglass — the largest map (mission 1's strokes over 128 × 128 × 2) is built quickly. Runs alone, the quickest of 6 builds:
// see path-speed.js. Timed in Node's own context: in the vm of sim-load every global is slow and the figure says nothing.
const { painter } = require('../ground-png');
module.exports = { name: 'map-speed', run() {
  const ms = painter().run(`(() => { const k = 128 / 48, m = JSON.parse(JSON.stringify(MISSIONS.m1)), big = { ...m, w: 128, h: 128, layers: 2, things: [], strokes: [] };
    for (const l of [0, 1]) for (const s of m.strokes) big.strokes.push({ ...s, l, at: s.at && s.at.map((v) => v * k), r: s.r && s.r.map((v) => v * k), pts: s.pts && s.pts.map((p) => p.map((v) => v * k)), w: s.w && s.w * (s.k === 'road' ? 1 : k) });
    return [...Array(6)].map(() => { const t = Date.now(); MapBuild.build(big); return Date.now() - t; }).sort((a, b) => a - b); })()`);
  if (!(ms[0] <= 1500)) throw new Error('128 × 128 × 2 took ' + ms[0] + ' ms (limit 1500)');
  return '128 × 128 × 2 built: quickest ' + ms[0] + ' ms, middle ' + ms[3] + ' ms (limit 1500)';
} };
