'use strict';

// Starglass — mission 6's map, before the sea falls and after: footprints on dry ground and in the water, nothing within reach without a ship but
// the player's island, everything with one; harbours between land and water; his castles shut by their guards, each cove alone enough; after the fall
// two castles joined to the player's island on foot and the third still in the sea; what the dam brings up stands on dry ground; guards that grow with
// the distance, no empty water: from any tile at sea it is not far to something to look at.
const load = require('../sim-load');
module.exports = { name: 'map-m6', run() {
  const c = load(), O = c.run('OBJECTS'), R = c.run('OBJECT_RULES'), M = c.run('MISSIONS.m6'), dam = M.links[0], bad = [], w = M.w, h = M.h, at = (x, y) => y * w + x;
  c.run("var B6 = MapBuild.build('m6')");
  // one state of the map: the ground, the things of that time
  function look(things, when) {
    const L = c.run('B6.layers[0]'), by = (id) => things.find((o) => o.id === id), block = new Map(), entry = new Map(), walk = (o) => (R[o.t] || {}).walk;
    const wet = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !L.pass[at(x, y)] && (L.t[at(x, y)] === 6 || L.t[at(x, y)] === 9), cells = (o) => [...O[o.t].block, ...(o.block || [])].filter(([x, y]) => x || y);
    for (const o of things) {
      if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
      const i = at(o.x, o.y); if (by(o.id) !== o) bad.push('two things are called ' + o.id);
      if (entry.has(i)) bad.push(when + ': ' + o.id + ' and ' + entry.get(i) + ' share a tile'); entry.set(i, o.id);
      if (o.sea && when === 'before' ? !wet(o.x, o.y) : !walk(o) && !L.pass[i] && !(o.sea && wet(o.x, o.y))) bad.push(when + ': ' + o.id + ' does not stand on its ground at ' + [o.x, o.y]);
      for (const [dx, dy] of cells(o)) {
        const x = o.x + dx, y = o.y + dy, j = at(x, y); if (x < 0 || y < 0 || x >= w || y >= h) { bad.push(o.id + ' stands outside the map'); continue; }
        if (block.has(j) && block.get(j) !== o.id) bad.push(when + ': ' + o.id + ' stands on ' + block.get(j) + ' at ' + [x, y]); block.set(j, o.id);
        if (L.road[j]) bad.push(when + ': ' + o.id + ' stands on a road at ' + [x, y]);
      }
    }
    for (const [i, id] of entry) if (block.has(i) && block.get(i) !== id) bad.push(when + ': the entry of ' + id + ' is under ' + block.get(i));
    const zone = (ids) => new Set(things.filter((o) => ids.includes(o.id)).flatMap((o) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => at(o.x + a, o.y + b)))));
    // tiles within reach: a ship or not, these guards still on their feet (their ground ends a way: 2)
    const flood = (ship, guards = [], from = M.start) => {
      const seen = new Uint8Array(w * h), q = [[from.x, from.y]], z = zone(guards); seen[at(from.x, from.y)] = 1;
      while (q.length) { const [x, y] = q.pop(), i = at(x, y); if (z.has(i)) { seen[i] = 2; continue; } for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = at(X, Y); if (X < 0 || Y < 0 || X >= w || Y >= h || seen[j] || block.has(j) || !(L.pass[j] || (ship && wet(X, Y)))) continue; seen[j] = 1; q.push([X, Y]); } }
      return seen;
    };
    return { L, by, wet, block, flood, things, got: (s, id) => s[at(by(id).x, by(id).y)] === 1, walk };
  }
  // before
  const A = look(M.things, 'before'), ship = A.flood(true), foot = A.flood(false), castles = M.things.filter((o) => o.t === 'castle' && o.owner === 'regent').map((o) => o.id);
  const miss = M.things.filter((o) => !A.walk(o) && !A.got(ship, o.id)).map((o) => o.id); if (miss.length) bad.push('out of reach even by ship: ' + miss.join(', '));
  const home = M.things.filter((o) => A.got(foot, o.id)); if (home.some((o) => o.x > 31 || o.y < 66)) bad.push('one walks off the island: ' + home.filter((o) => o.x > 31 || o.y < 66).map((o) => o.id));
  if (!A.got(foot, 'quay1')) bad.push('the harbour cannot be reached');
  for (const o of M.things.filter((q) => q.t === 'harbour')) { let sea = 0, dry = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { if (A.wet(o.x + a, o.y + b) && !A.block.has(at(o.x + a, o.y + b))) sea++; else if (A.L.pass[at(o.x + a, o.y + b)] && !A.block.has(at(o.x + a, o.y + b))) dry++; } if (!sea || !dry) bad.push(o.id + ' is no quay: sea ' + sea + ', land ' + dry); }
  const guards = M.things.filter((o) => o.t === 'guard').map((o) => o.id), only = (S, sail, ids) => S.flood(sail, guards.filter((g) => !ids.includes(g) && S.by(g)));
  for (const id of castles) if (A.got(only(A, true, []), id)) bad.push(id + ' has a door without a guard');
  for (const [g, id] of [['gDry', 'drydock'], ['gCove', 'drydock'], ['gFinal', 'finalnotice'], ['gBack', 'finalnotice'], ['gPaper', 'paperweight'], ['gDam', 'stopgap']]) if (!A.got(only(A, true, [g]), id)) bad.push(g + ' beaten does not lead to ' + id);
  if (A.got(only(A, true, []), 'stopgap')) bad.push('the dam has no guard');
  // everything within a few days of something; guards by distance
  let far = 0, where = '', sea = 0, land = 0, lost = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (!(A.L.pass[i] || A.wet(x, y)) || A.block.has(i)) continue; if (A.L.pass[i]) land++; else sea++; if (!ship[i]) { if (A.L.pass[i]) lost++; continue; } let d = 99; for (const o of M.things) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > far) { far = d; where = x + ', ' + y; } }
  if (far > 8.5) bad.push('empty round ' + where + ': ' + far.toFixed(1) + ' tiles to the next thing'); if (lost > land * 0.03) bad.push(lost + ' of ' + land + ' tiles of land out of reach');
  c.run('G = {}'); const power = c.run('(function (g) { return g.reduce(function (n, s) { return n + s.n * Army.unitPower(Turn.creature(s.u)); }, 0); })');
  const list = M.things.filter((o) => o.guard).map((o) => ({ d: Math.hypot(o.x - M.start.x, o.y - M.start.y), p: power(o.guard) })).sort((a, b) => a.d - b.d), k = Math.floor(list.length / 3), mean = (a) => a.reduce((n, o) => n + o.p, 0) / a.length;
  const a = mean(list.slice(0, k)), z = mean(list.slice(-k)); if (z < a * 1.3) bad.push('the guards far away (' + z.toFixed(0) + ') are no stronger than those near (' + a.toFixed(0) + ')');
  for (const id of dam.leave) if (!A.by(id)) bad.push('the dam takes away what is not there: ' + id);
  // after
  c.run("MapBuild.change(B6, MISSIONS.m6.links[0].turn, 'dam')");
  const D = look(M.things.filter((o) => !dam.leave.includes(o.id)).concat(dam.things), 'after'), walk = D.flood(false);
  for (const id of ['drydock', 'finalnotice', 'smoke', 'cat', 'towerT', 'towerS', 'stopgap', ...dam.things.filter((o) => o.t !== 'house').map((o) => o.id)]) if (!D.got(walk, id)) bad.push('after the fall one cannot walk to ' + id);
  for (const id of ['paperweight', 'pot', 'gold4', 'ferry']) if (D.got(walk, id)) bad.push('after the fall one walks to ' + id);
  for (const id of ['drydock', 'finalnotice']) if (D.got(only(D, false, []), id)) bad.push('after the fall ' + id + ' has a door without a guard');
  const all = D.flood(true), late = D.things.filter((o) => !D.walk(o) && !D.got(all, o.id)).map((o) => o.id); if (late.length) bad.push('after the fall out of reach: ' + late.join(', '));
  let dry = 0; for (let i = 0; i < w * h; i++) if (D.L.pass[i]) dry++;
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.length + ' things, ' + home.length + ' of them on the first island; three castles behind five coves, each cove alone; land ' + land + ', ' + dry + ' after the fall, sea ' + sea + '; two castles on foot then, Paperweight by ship; guards ' + a.toFixed(0) + ' → ' + z.toFixed(0) + ', to the next thing at most ' + far.toFixed(1);
} };
