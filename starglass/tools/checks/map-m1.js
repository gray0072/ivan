'use strict';

// Starglass — mission 1's map: the format, the footprints, every thing within reach, both ways through the ridge open and each of them
// needed, the home valley closed by its guards, no land that matters cut off, and the time of a build of the largest map.
const load = require('../sim-load'), { painter } = require('../ground-png');
module.exports = { name: 'map-m1', run() {
  const c = load(), { B, M, O, T } = c.run(`({ B: MapBuild.build('m1'), M: MISSIONS.m1, O: OBJECTS, T: TERRAIN_BLOCKS })`), L = B.layers[0], w = B.w, h = B.h, bad = [];
  if (L.t.length !== w * h || L.road.length !== w * h || L.pass.length !== w * h || L.h.length !== w * h) bad.push('a layer has the wrong size');
  const again = c.run(`MapBuild.build('m1').layers[0]`); if (Buffer.compare(Buffer.from(again.fine.mat), Buffer.from(L.fine.mat))) bad.push('two builds differ');
  const at = (x, y) => y * w + x, block = new Uint8Array(w * h), entry = new Map(), ids = new Set();
  for (const o of M.things) {
    if (ids.has(o.id)) bad.push('two things are called ' + o.id); ids.add(o.id);
    if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
    if (!L.pass[at(o.x, o.y)]) bad.push(o.id + ' has its entry on blocked ground');
    if (entry.has(at(o.x, o.y))) bad.push(o.id + ' and ' + entry.get(at(o.x, o.y)) + ' share a tile'); entry.set(at(o.x, o.y), o.id);
    for (const [bx, by] of O[o.t].block) { const x = o.x + bx, y = o.y + by; if (x < 0 || y < 0 || x >= w || y >= h) bad.push(o.id + ' stands outside the map'); else { if (block[at(x, y)]) bad.push(o.id + ' stands on another thing'); if (L.road[at(x, y)]) bad.push(o.id + ' stands on a road at ' + x + ', ' + y); block[at(x, y)] = 1; } }
  }
  for (const [i, id] of entry) if (block[i]) bad.push('the entry of ' + id + ' is under another thing');
  // the walk of a hero; `shut`: tiles closed for the question asked. A diagonal step does not squeeze between two blocked tiles.
  const flood = (shut) => {
    const seen = new Uint8Array(w * h), q = [at(M.start.x, M.start.y)]; seen[q[0]] = 1;
    const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && L.pass[at(x, y)] && !block[at(x, y)] && !shut(x, y);
    while (q.length) { const i = q.pop(), x = i % w, y = (i - x) / w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y) || seen[at(X, Y)] || (dx && dy && !free(x, Y) && !free(X, y))) continue; seen[at(X, Y)] = 1; q.push(at(X, Y)); } }
    return seen;
  };
  const all = flood(() => false), his = M.things.find((o) => o.t === 'castle' && o.owner === 'regent');
  for (const o of M.things) if (!all[at(o.x, o.y)]) bad.push(o.id + ' cannot be reached');
  for (const k of M.regent.captains) if (!all[at(k.x, k.y)]) bad.push('captain ' + k.who + ' stands apart');
  let land = 0, lost = 0; for (let i = 0; i < w * h; i++) if (L.pass[i] && !block[i]) { land++; if (!all[i]) lost++; }
  if (lost > land * 0.02) bad.push(lost + ' of ' + land + ' tiles of land are cut off');
  const pass = (x, y) => x >= 26 && x <= 34 && y >= 17 && y <= 20, gorge = (x, y) => x >= 20 && x <= 23 && y >= 4 && y <= 12;
  const reach = (shut) => flood(shut)[at(his.x, his.y)];
  if (!reach(gorge)) bad.push('the mill road alone does not lead to ' + his.name);
  if (!reach(pass)) bad.push('the river alone does not lead to ' + his.name);
  if (reach((x, y) => pass(x, y) || gorge(x, y))) bad.push('there is a third way through the ridge');
  // a guard stops a hero within one tile
  const guards = M.things.filter((o) => o.t === 'guard'), safe = flood((x, y) => guards.some((g) => Math.abs(g.x - x) <= 1 && Math.abs(g.y - y) <= 1));
  const home = M.things.filter((o) => safe[at(o.x, o.y)]); if (safe[at(his.x, his.y)]) bad.push('a way to his castle passes no guard: ' + ['gBridge', 'gFord', 'gNorth', 'gGorge', 'gPass'].map((id) => { const g = M.things.find((o) => o.id === id); return id + ' free tiles near ' + [...Array(9)].map((_, i) => [g.x + (i % 3 - 1) * 2, g.y + (Math.floor(i / 3) - 1) * 2]).filter(([x, y]) => safe[at(x, y)]).join(' '); }).join('; '));
  const leak = home.filter((o) => o.x > 25 || o.y < 28); if (leak.length) bad.push('the home valley is open: ' + leak.map((o) => o.id).join(', ') + ' without a fight');
  if (!L.bridges.length) bad.push('no bridge on the mill road');
  // the largest map: mission 1's strokes over 128 × 128 × 2
  // (timed in Node's own context: in the vm of sim-load every global is slow and the figure says nothing)
  const ms = painter().run(`(() => { const k = 128 / 48, m = JSON.parse(JSON.stringify(MISSIONS.m1)), big = { ...m, w: 128, h: 128, layers: 2, things: [], strokes: [] };
    for (const l of [0, 1]) for (const s of m.strokes) big.strokes.push({ ...s, l, at: s.at && s.at.map((v) => v * k), r: s.r && s.r.map((v) => v * k), pts: s.pts && s.pts.map((p) => p.map((v) => v * k)), w: s.w && s.w * (s.k === 'road' ? 1 : k) });
    const t = Date.now(); MapBuild.build(big); return Date.now() - t; })()`);
  if (ms > 1500) bad.push('128 × 128 × 2 took ' + ms + ' ms (limit 1500)');
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.length + ' things within reach, ' + home.length + ' in the home valley before the first guard, land cut off ' + lost + ' of ' + land + ', both ways open; 128×128×2 built in ' + ms + ' ms';
} };
