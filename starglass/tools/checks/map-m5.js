'use strict';

// Starglass — mission 5's map: footprints, the town closed by its moat but for three gates, the ring closed but for three barriers (each gate,
// each barrier alone), everything within reach once the ring is open, places for the captains and for those who come on the last morning,
// two plans to two castles that need nothing of each other, guards that grow with the distance, no large empty land.
const load = require('../sim-load');
module.exports = { name: 'map-m5', run() {
  const c = load(), O = c.run('OBJECTS'), M = c.run('MISSIONS.m5'), Z = M.siege, B = c.run("MapBuild.build('m5')"), L = B.layers[0], w = B.w, h = B.h, bad = [];
  const at = (x, y) => y * w + x, by = (id) => M.things.find((o) => o.id === id), of = (t) => M.things.filter((o) => o.t === t), walk = (o) => (c.run('OBJECT_RULES')[o.t] || {}).walk;
  const block = new Map(), entry = new Map(), cells = (o) => [...O[o.t].block, ...(o.block || [])].filter(([x, y], i) => !(i && !x && !y));
  for (const o of M.things) {
    if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
    if (by(o.id) !== o) bad.push('two things are called ' + o.id);
    if (entry.has(at(o.x, o.y))) bad.push(o.id + ' and ' + entry.get(at(o.x, o.y)) + ' share a tile'); entry.set(at(o.x, o.y), o.id);
    if (!walk(o) && !L.pass[at(o.x, o.y)]) bad.push(o.id + ' has its entry on blocked ground at ' + [o.x, o.y]);
    for (const [dx, dy] of cells(o)) {
      const x = o.x + dx, y = o.y + dy, i = at(x, y); if (x < 0 || y < 0 || x >= w || y >= h) { bad.push(o.id + ' stands outside the map'); continue; }
      if (block.has(i) && block.get(i) !== o.id) bad.push(o.id + ' stands on ' + block.get(i) + ' at ' + [x, y]); block.set(i, o.id);
      if (L.road[i] && !/^barrier/.test(o.t)) bad.push(o.id + ' stands on a road at ' + [x, y]);
    }
  }
  for (const [i, id] of entry) if (block.has(i) && block.get(i) !== id) bad.push('the entry of ' + id + ' is under ' + block.get(i));
  const bars = Object.values(Z.camps).map((k) => k.barrier), bar = new Set(bars.flatMap((id) => cells(by(id)).map(([x, y]) => at(by(id).x + x, by(id).y + y))));
  const near = (ids) => (x, y) => ids.some((id) => Math.abs(by(id).x - x) <= 1 && Math.abs(by(id).y - y) <= 1);
  // bars: the barriers that stand open; shut(x, y): closed for the question asked
  const flood = ({ open = [], shut = () => false, from = M.start } = {}) => {
    const gone = new Set(open.flatMap((id) => cells(by(id)).map(([x, y]) => at(by(id).x + x, by(id).y + y)))), seen = new Uint8Array(w * h), q = [[from.x, from.y]]; seen[at(from.x, from.y)] = 1;
    const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && L.pass[at(x, y)] && (!block.has(at(x, y)) || (bar.has(at(x, y)) && gone.has(at(x, y)))) && !shut(x, y);
    // like the walk of a hero: a corner between two closed tiles is no way for the check, so it is not one for him to find
    while (q.length) { const [x, y] = q.pop(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y) || seen[at(X, Y)]) continue; seen[at(X, Y)] = 1; q.push([X, Y]); } }
    return seen;
  };
  const got = (s, id) => !!s[at(by(id).x, by(id).y)], gates = Object.keys(Z.gates), doors = (list) => (x, y) => list.some((g) => { const r = Z.gates[g].road; return (x === r[0] && y === r[1]) || (x === by(g).x && y === by(g).y); });
  // the town: shut with all gates shut, each gate alone leads out to all the works
  const town = flood({ shut: doors(gates) }), out = ['yard', 'mill', 'well', 'lane', 'mast'];
  for (const id of out) if (got(town, id)) bad.push('the town is open without its gates: ' + id);
  for (const g of gates) { const s = flood({ shut: doors(gates.filter((k) => k !== g)) }); for (const id of [...out, 'camp1', 'camp2', 'camp3']) if (!got(s, id)) bad.push(id + ' cannot be reached through ' + g + ' alone'); }
  // the ring: shut, and each barrier alone opens it
  const ring = flood(), stray = M.things.filter((o) => got(ring, o.id) && (o.y < 16 || o.x > 56 || o.y > 68)); if (stray.length) bad.push('the ring is open: ' + stray.slice(0, 5).map((o) => o.id).join(', '));
  for (const b of bars) if (!got(flood({ open: [b] }), 'overtime')) bad.push(b + ' open does not lead to Overtime');
  const all = flood({ open: bars }), miss = M.things.filter((o) => !walk(o) && !got(all, o.id)).map((o) => o.id); if (miss.length) bad.push('out of reach: ' + miss.join(', '));
  // where people stand
  const free = (p, what) => { if (!p || !all[at(p[0], p[1])] || block.has(at(p[0], p[1])) || entry.has(at(p[0], p[1]))) bad.push(what + ' has no free place at ' + p); };
  for (const g of gates) { const G0 = Z.gates[g]; free(G0.road, g + ' road'); free(G0.front, g + ' front'); free(G0.inside, g + ' inside'); if (by(g).x - 1 !== G0.road[0] || by(g).y !== G0.road[1]) bad.push(g + ': its road is not beside its door'); if (!L.road[at(...G0.road)]) bad.push(g + ': no road in the gate'); }
  for (const k in Z.camps) { free(Z.camps[k].spot, k + ' captain'); if (Math.hypot(Z.camps[k].spot[0] - by(k).x, Z.camps[k].spot[1] - by(k).y) > 5) bad.push(k + ': its captain waits far away'); }
  for (const k in Z.works) free(Z.works[k].guest, k + ' guest');
  for (const k of Z.after.captains) if (!all[at(k.x, k.y)] || block.has(at(k.x, k.y))) bad.push('captain ' + k.who + ' stands apart');
  // the plans after the turn: each with the guards of the others shut
  const guards = of('guard').map((o) => o.id), only = (open, ids) => flood({ open, shut: near(guards.filter((g) => !ids.includes(g))) });
  for (const [name, open, ids, castle, want] of [['no guard beaten', bars, [], 'overtime', false], ['no guard beaten', bars, [], 'smallprint', false], ['the noon road', ['bar1'], ['gShelf'], 'overtime', true],
    ['the south road', ['bar3'], ['gSouth'], 'smallprint', true], ['the middle road north', ['bar2'], ['gFile'], 'overtime', true], ['the back stairs', ['bar2'], ['gStairs'], 'overtime', true], ['the middle road south', ['bar2'], ['gMargin'], 'smallprint', true]])
    if (got(only(open, ids), castle) !== want) bad.push(name + (want ? ' does not lead to ' : ': still a way to ') + castle);
  // land cut off, guards by distance, empty land
  let land = 0, lost = 0, far = 0, where = ''; const holes = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (!L.pass[i] || block.has(i)) continue; land++; if (!all[i]) { lost++; if (holes.length < 8) holes.push(x + ':' + y); continue; } let d = 99; for (const o of M.things) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > far) { far = d; where = x + ', ' + y; } }
  if (lost > land * 0.03) bad.push(lost + ' of ' + land + ' tiles of land cut off: ' + holes.join(' ')); if (far > 8.5) bad.push('empty land round ' + where + ': ' + far.toFixed(1) + ' tiles to the next thing');
  c.run('G = {}'); const power = c.run('(function (g) { return g.reduce(function (n, s) { return n + s.n * Army.unitPower(Turn.creature(s.u)); }, 0); })');
  const list = M.things.filter((o) => o.guard).map((o) => ({ d: Math.hypot(o.x - M.start.x, o.y - M.start.y), p: power(o.guard) })).sort((a, b) => a.d - b.d), k = Math.floor(list.length / 3), mean = (a) => a.reduce((n, o) => n + o.p, 0) / a.length;
  const a = mean(list.slice(0, k)), z = mean(list.slice(-k)); if (z < a * 1.15) bad.push('the guards far away (' + z.toFixed(0) + ') are no stronger than those near (' + a.toFixed(0) + ')');
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.length + ' things, the town shut but for ' + gates.length + ' gates, the ring but for ' + bars.length + ' barriers; five ways to two castles, each alone; guards ' + a.toFixed(0) + ' → ' + z.toFixed(0) + ', cut off ' + lost + ' of ' + land + ', to the next thing at most ' + far.toFixed(1);
} };
