'use strict';

// Starglass — mission 2's map: the format, the footprints, every thing within reach (the islet only over the ice), the home bend closed
// by its guards while the river is water, two ways to Paywater on dry ground and a third over the ice, every bridge and narrow watched.
const load = require('../sim-load');
module.exports = { name: 'map-m2', run() {
  const c = load(), { B, M, O, T } = c.run(`({ B: MapBuild.build('m2'), M: MISSIONS.m2, O: OBJECTS, T: TERRAIN_BLOCKS })`), L = B.layers[0], w = B.w, h = B.h, bad = [];
  if (Buffer.compare(Buffer.from(c.run(`MapBuild.build('m2').layers[0].fine.mat`)), Buffer.from(L.fine.mat))) bad.push('two builds differ');
  const at = (x, y) => y * w + x, block = new Uint8Array(w * h), entry = new Map(), ids = new Set();
  for (const o of M.things) {
    if (ids.has(o.id)) bad.push('two things are called ' + o.id); ids.add(o.id);
    if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
    if (o.artifact && !c.run(`!!ARTIFACTS['${o.artifact}']`)) bad.push(o.id + ': no artifact ' + o.artifact);
    if (o.spell && !c.run(`!!SPELLS['${o.spell}']`)) bad.push(o.id + ': no spell ' + o.spell);
    for (const g of o.guard || []) if (!c.run(`!!UNITS['${g.u}']`)) bad.push(o.id + ': no creature ' + g.u);
    if (!L.pass[at(o.x, o.y)]) bad.push(o.id + ' has its entry on blocked ground at ' + o.x + ', ' + o.y);
    if (entry.has(at(o.x, o.y))) bad.push(o.id + ' and ' + entry.get(at(o.x, o.y)) + ' share a tile'); entry.set(at(o.x, o.y), o.id);
    for (const [bx, by] of O[o.t].block) { const x = o.x + bx, y = o.y + by; if (x < 0 || y < 0 || x >= w || y >= h) bad.push(o.id + ' stands outside the map'); else { if (block[at(x, y)]) bad.push(o.id + ' stands on another thing'); if (L.road[at(x, y)]) bad.push(o.id + ' stands on a road at ' + x + ', ' + y); block[at(x, y)] = 1; } }
  }
  for (const [i, id] of entry) if (block[i]) bad.push('the entry of ' + id + ' is under another thing');
  const flood = (pass, shut = () => false) => {
    const seen = new Uint8Array(w * h), q = [at(M.start.x, M.start.y)]; seen[q[0]] = 1;
    const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && pass[at(x, y)] && !block[at(x, y)] && !shut(x, y);
    while (q.length) { const i = q.pop(), x = i % w, y = (i - x) / w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y) || seen[at(X, Y)]) continue; seen[at(X, Y)] = 1; q.push(at(X, Y)); } }
    return seen;
  };
  const his = M.things.find((o) => o.id === 'paywater'), dry = flood(L.pass), ice = L.phases.eclipse.pass, cold = flood(ice), reach = (pass, shut) => flood(pass, shut)[at(his.x, his.y)];
  for (const o of M.things) { if (!cold[at(o.x, o.y)]) bad.push(o.id + ' cannot be reached even over the ice'); if ((o.id === 'skates') === !!dry[at(o.x, o.y)]) bad.push(o.id + (o.id === 'skates' ? ' can be reached on dry ground' : ' cannot be reached on dry ground')); }
  for (const k of M.regent.captains) if (!dry[at(k.x, k.y)]) bad.push('captain ' + k.who + ' stands apart');
  let land = 0, lost = 0; for (let i = 0; i < w * h; i++) if (L.pass[i] && !block[i]) { land++; if (!dry[i]) lost++; }
  if (lost > land * 0.02) bad.push(lost + ' of ' + land + ' tiles of land are cut off');
  // the ways, by who watches them: a guard stops a hero within one tile
  const g = (id) => { const o = M.things.find((t) => t.id === id); return (x, y) => Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1; }, any = (...ids) => { const f = ids.map(g); return (x, y) => f.some((k) => k(x, y)); };
  if (L.bridges.length !== 3) bad.push(L.bridges.length + ' bridges, not 3');
  if (!reach(L.pass, any('gNear', 'gMiddle', 'gUpper'))) bad.push('the trade road alone does not lead to Paywater');
  if (!reach(L.pass, any('gHigh', 'gMiddle'))) bad.push('the hills and the Upper Bridge do not lead to Paywater');
  if (reach(L.pass, any('gHigh', 'gUpper'))) bad.push('a way to Paywater passes neither the High Toll nor the Upper Bridge');
  if (!reach(ice, any('gLow', 'gHigh', 'gNear', 'gMiddle', 'gUpper'))) bad.push('the ice is no way round the guards');
  const watch = any(...M.things.filter((o) => o.t === 'guard').map((o) => o.id)), safe = flood(L.pass, watch), home = M.things.filter((o) => safe[at(o.x, o.y)]);
  const leak = home.filter((o) => o.x > 19 || (o.y < 22)); if (leak.length) bad.push('the home bend is open: ' + leak.map((o) => o.id).join(', ') + ' without a fight');
  if (home.length < 9) bad.push('only ' + home.length + ' things at home');
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.length + ' things, ' + home.length + ' at home before the first guard, land cut off ' + lost + ' of ' + land + ', two dry ways and one over the ice, the islet only over the ice';
} };
