'use strict';

// Starglass — mission 3's map: the footprints, every thing within reach, the northern land closed by its guards, each of the three ways
// (west, east, through the wood) leading to both castles without the other two, the Ruled Road open from castle to castle, root ways in
// pairs, tasks with their things, guards that grow with the distance, no large empty land.
const load = require('../sim-load');
module.exports = { name: 'map-m3', run() {
  const c = load(), { B, M, O } = c.run(`({ B: MapBuild.build('m3'), M: MISSIONS.m3, O: OBJECTS })`), L = B.layers[0], w = B.w, h = B.h, bad = [];
  const at = (x, y) => y * w + x, block = new Uint8Array(w * h), entry = new Map(), by = (id) => M.things.find((o) => o.id === id), of = (t) => M.things.filter((o) => o.t === t);
  for (const o of M.things) {
    if (by(o.id) !== o) bad.push('two things are called ' + o.id);
    if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
    if (!L.pass[at(o.x, o.y)]) bad.push(o.id + ' has its entry on blocked ground');
    if (entry.has(at(o.x, o.y))) bad.push(o.id + ' and ' + entry.get(at(o.x, o.y)) + ' share a tile'); entry.set(at(o.x, o.y), o.id);
    for (const [bx, by2] of O[o.t].block) { const x = o.x + bx, y = o.y + by2; if (x < 0 || y < 0 || x >= w || y >= h) bad.push(o.id + ' stands outside the map'); else { if (block[at(x, y)]) bad.push(o.id + ' stands on another thing'); if (L.road[at(x, y)]) bad.push(o.id + ' stands on a road at ' + x + ', ' + y); block[at(x, y)] = 1; } }
  }
  for (const [i, id] of entry) if (block[i]) bad.push('the entry of ' + id + ' is under another thing');
  // the walk of a hero; `shut`: tiles closed for the question asked. A diagonal step does not squeeze between two blocked tiles
  const flood = (shut, from = M.start) => {
    const seen = new Uint8Array(w * h), q = [at(from.x, from.y)]; seen[q[0]] = 1;
    const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && L.pass[at(x, y)] && !block[at(x, y)] && !shut(x, y);
    while (q.length) { const i = q.pop(), x = i % w, y = (i - x) / w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y) || seen[at(X, Y)] || (dx && dy && !free(x, Y) && !free(X, y))) continue; seen[at(X, Y)] = 1; q.push(at(X, Y)); } }
    return seen;
  };
  const near = (ids) => (x, y) => ids.some((id) => { const g = by(id); return Math.abs(g.x - x) <= 1 && Math.abs(g.y - y) <= 1; });
  const all = flood(() => false), W = by('straightedge'), E = by('ledgermain');
  for (const o of M.things) if (!all[at(o.x, o.y)]) bad.push(o.id + ' cannot be reached');
  for (const k of M.regent.captains) if (!all[at(k.x, k.y)] || block[at(k.x, k.y)]) bad.push('captain ' + k.who + ' stands apart');
  let land = 0, lost = 0; const holes = []; for (let i = 0; i < w * h; i++) if (L.pass[i] && !block[i]) { land++; if (!all[i]) { lost++; if (holes.length < 8) holes.push(i % w + ':' + Math.floor(i / w)); } }
  if (lost > land * 0.03) bad.push(lost + ' of ' + land + ' tiles of land are cut off: ' + holes.join(' '));
  // the northern land and its seven gates
  const west = ['gWest'], choir = ['gChoir'], wood = ['gBirch', 'gLantern', 'gLarch', 'gBrook'], east = ['gEast'], gates = [...west, ...choir, ...wood, ...east];
  const home = flood(near(gates)), stray = M.things.filter((o) => home[at(o.x, o.y)] && !gates.includes(o.id) && (o.y > 27 || o.x < 16 || o.x > 58));
  if (stray.length) bad.push('the northern land is open: ' + stray.map((o) => o.id).join(', ') + ' without a fight');
  for (const [name, shut] of [['west', [...choir, ...wood, ...east]], ['Old Choir', [...west, ...wood, ...east]], ['wood', [...west, ...choir, ...east]], ['east', [...west, ...choir, ...wood]]]) { const s = flood(near(shut)); for (const k of [W, E]) if (!s[at(k.x, k.y)]) bad.push('the way by the ' + name + ' alone does not lead to ' + k.name); }
  for (const g of gates) { const s = flood(near(gates.filter((q) => q !== g))); if (!s[at(W.x, W.y)]) bad.push('gate ' + g + ' opens nothing'); }
  // his own way: no guard, no thing between the castles
  if (!flood(near(of('guard').map((o) => o.id)), W)[at(E.x, E.y)]) bad.push('the Ruled Road is closed');
  if (!L.bridges.length) bad.push('no bridge over the Murmur');
  // the treaty and the tasks
  const groves = of('grove'); if (groves.length !== 7) bad.push(groves.length + ' groves');
  for (const o of of('rootway')) if (!by(o.to) || by(o.to).to !== o.id || !o.name) bad.push(o.id + ' has no other end');
  for (const id in M.quests) { const Q = M.quests[id]; if (!of('person').some((o) => o.quest === id)) bad.push('nobody gives the task ' + id); if (Q.aim.obj && !by(Q.aim.obj)) bad.push('the task ' + id + ' wants ' + Q.aim.obj); }
  for (const o of of('person')) if (!M.quests[o.quest]) bad.push(o.id + ' has no task');
  // guards by the days of the way: the far third stronger than the near third
  const power = c.run('(function (g) { return g.reduce(function (n, s) { return n + s.n * Army.unitPower(Turn.creature(s.u)); }, 0); })'); c.run("G = {}");
  const list = M.things.filter((o) => o.guard).map((o) => ({ id: o.id, d: Math.hypot(o.x - M.start.x, o.y - M.start.y), p: power(o.guard) })).sort((a, b) => a.d - b.d), k = Math.floor(list.length / 3), mean = (a) => a.reduce((n, o) => n + o.p, 0) / a.length;
  const a = mean(list.slice(0, k)), z = mean(list.slice(-k)); if (z < a * 1.15) bad.push('the guards far away (' + z.toFixed(0) + ') are no stronger than those near (' + a.toFixed(0) + ')');
  // empty land: how far a tile may be from the next thing
  let far = 0, where = ''; for (let i = 0; i < w * h; i++) if (all[i]) { const x = i % w, y = (i - x) / w; let d = 99; for (const o of M.things) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > far) { far = d; where = x + ', ' + y; } }
  if (far > 8.5) bad.push('empty land round ' + where + ': ' + far.toFixed(1) + ' tiles to the next thing');
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.length + ' things within reach, ' + M.things.filter((o) => home[at(o.x, o.y)] && !gates.includes(o.id)).length + ' in the northern land before the first guard, four ways to both castles, guards ' + a.toFixed(0) + ' → ' + z.toFixed(0) + ', land cut off ' + lost + ' of ' + land + ', never more than ' + far.toFixed(1) + ' tiles to the next thing';
} };
