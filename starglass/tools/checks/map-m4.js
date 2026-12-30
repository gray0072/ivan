'use strict';

// Starglass — mission 4's map, both layers: footprints, rings in pairs, everything within reach, the home valley closed by its guards; the island
// castle has no way from above until the dam is broken; each of the four plans (the Shut Door, the bell, the dam, the rings) leads to its castle
// alone; every link has both ends, its things stand on dry ground after it, and nothing is stranded by it; guards grow; no large empty land.
const load = require('../sim-load');
module.exports = { name: 'map-m4', run() {
  const c = load(), O = c.run('OBJECTS'), M = c.run('MISSIONS.m4'), bad = [];
  // the ground with these links done
  const ground = (ids) => { const B = c.run(`(() => { const b = MapBuild.build('m4'); for (const id of ${JSON.stringify(ids)}) MapBuild.change(b, MISSIONS.m4.links.find((k) => k.id === id).turn || [], id); return b; })()`); return B; };
  const B0 = ground([]), w = B0.w, h = B0.h, at = (x, y, l = 0) => (l * h + y) * w + x, by = (id) => M.things.find((o) => o.id === id), link = (id) => M.links.find((k) => k.id === id);
  const of = (t) => M.things.filter((o) => o.t === t), lay = (o) => o.l || 0;
  if (B0.layers.length !== 2) bad.push('not two layers');
  const block = new Uint8Array(w * h * 2), entry = new Map();
  const stand = (o, B) => {
    if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); return; }
    const L = B.layers[lay(o)], i = at(o.x, o.y, lay(o));
    if (!L.pass[at(o.x, o.y)]) bad.push(o.id + ' has its entry on blocked ground at ' + [o.x, o.y, lay(o)]);
    if (entry.has(i)) bad.push(o.id + ' and ' + entry.get(i) + ' share a tile'); entry.set(i, o.id);
    for (const [bx, dy] of O[o.t].block) { const x = o.x + bx, y = o.y + dy; if (x < 0 || y < 0 || x >= w || y >= h) { bad.push(o.id + ' stands outside the map'); continue; } if (block[at(x, y, lay(o))]) bad.push(o.id + ' stands on another thing at ' + [x, y, lay(o)]); if (L.road[at(x, y)]) bad.push(o.id + ' stands on a road at ' + [x, y, lay(o)]); block[at(x, y, lay(o))] = 1; }
  };
  for (const o of M.things) { if (by(o.id) !== o) bad.push('two things are called ' + o.id); stand(o, B0); }
  for (const k of M.links) for (const o of k.things || []) stand(o, ground([k.id]));
  for (const [i, id] of entry) if (block[i]) bad.push('the entry of ' + id + ' is under another thing');
  for (const o of of('portal')) { const q = of('portal').filter((p) => p.x === o.x && p.y === o.y && lay(p) !== lay(o)); if (q.length !== 1 || q[0].name !== o.name || q[0].phase !== o.phase) bad.push(o.id + ' has no other end'); }
  // the walk of a hero over both layers. shut(x, y, l): closed for the question asked; rings(id): may this end be used; a guard at either end shuts it
  const flood = (B, { shut = () => false, rings = () => true, from = M.start, l = 0 } = {}) => {
    const seen = new Uint8Array(w * h * 2), q = [[from.x, from.y, l]]; seen[at(from.x, from.y, l)] = 1;
    const free = (x, y, k) => x >= 0 && y >= 0 && x < w && y < h && B.layers[k].pass[at(x, y)] && !block[at(x, y, k)] && !shut(x, y, k);
    while (q.length) {
      const [x, y, k] = q.pop();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y, k) || seen[at(X, Y, k)] || (dx && dy && !free(x, Y, k) && !free(X, y, k))) continue; seen[at(X, Y, k)] = 1; q.push([X, Y, k]); }
      const r = of('portal').find((o) => o.x === x && o.y === y && lay(o) === k);
      if (r && rings(r) && !seen[at(x, y, 1 - k)] && !shut(x, y, 1 - k)) { seen[at(x, y, 1 - k)] = 1; q.push([x, y, 1 - k]); }
    }
    return seen;
  };
  const near = (ids) => (x, y, l) => ids.some((id) => { const g = by(id); return lay(g) === l && Math.abs(g.x - x) <= 1 && Math.abs(g.y - y) <= 1; });
  const got = (s, id) => !!s[at(by(id).x, by(id).y, lay(by(id)))], cold = (r) => !r.phase;
  // everything within reach: with no link done all but the store and the island above; then with each link alone nothing more is lost
  const all = flood(B0), after = ground(M.links.map((k) => k.id)), end = flood(after), miss = M.things.filter((o) => o.t !== 'shaft' && !got(all, o.id)).map((o) => o.id);
  const store = M.things.filter((o) => lay(o) === 1 && o.x < 12 && o.y > 28 && o.y < 36).map((o) => o.id);
  if (miss.some((id) => !store.includes(id))) bad.push('out of reach at the start: ' + miss.filter((id) => !store.includes(id)).join(', '));
  if (!store.every((id) => miss.includes(id))) bad.push('the Cold Store is open from the beginning');
  const wet = M.things.filter((o) => !after.layers[lay(o)].pass[at(o.x, o.y)]).map((o) => o.id), prize = ['castle', 'link', 'portal', 'artifact', 'dwelling', 'page'];
  if (wet.some((id) => prize.includes(by(id).t))) bad.push('a link drowns ' + wet.join(', '));
  for (const o of M.things.concat(...M.links.map((k) => k.things || []))) if (o.t !== 'shaft' && !wet.includes(o.id) && !end[at(o.x, o.y, lay(o))]) bad.push(o.id + ' cannot be reached when all links are done');
  for (const o of of('shaft')) if (!got(all, o.id)) bad.push(o.id + ' cannot be reached');
  for (const k of M.regent.captains) if (!all[at(k.x, k.y, k.l)] || block[at(k.x, k.y, k.l)]) bad.push('captain ' + k.who + ' stands apart');
  const cut = [0, 1].map((l) => { let land = 0, lost = 0; const holes = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (after.layers[l].pass[at(x, y)] && !block[at(x, y, l)]) { land++; if (!end[at(x, y, l)]) { lost++; if (holes.length < 8) holes.push(x + ':' + y); } } if (lost > land * 0.03) bad.push(lost + ' of ' + land + ' tiles of layer ' + l + ' are cut off: ' + holes.join(' ')); return lost + '/' + land; });
  // the home valley and what may be had in it without a fight
  const guards = of('guard').map((o) => o.id), gates = ['gComb', 'gSouth', 'ringHome'], home = flood(B0, { shut: near(gates), rings: cold });
  const stray = M.things.filter((o) => got(home, o.id) && !gates.includes(o.id) && (lay(o) === 1 || o.x > 24 || o.y < 44));
  if (stray.length) bad.push('the home valley is open: ' + stray.slice(0, 8).map((o) => o.id).join(', ') + ' without a fight');
  // the island: from above only over the drowned road
  const no = { rings: () => false };
  if (got(flood(B0, no), 'countersign')) bad.push('Countersign can be reached from above without the dam');
  if (!got(flood(ground(['dam']), no), 'countersign')) bad.push('the drained lake does not lead to Countersign');
  // each plan alone: the gates of the others stay shut
  const doors = { bell: ['gPaper'], wax: ['ringWaxB'], isle: ['ringIsleB'] }, off = (...k) => near(k.flatMap((id) => doors[id])), wax = 'sealwax', isle = 'countersign';
  for (const [name, ids, shut, castle, want] of [
    ['no plan', [], off('bell', 'wax', 'isle'), wax, false], ['no plan', [], off('bell', 'wax', 'isle'), isle, false],
    ['the Shut Door', ['door'], off('bell', 'wax', 'isle'), wax, true], ['the bell', [], off('wax', 'isle'), wax, true], ['the ring under Sealwax', [], off('bell', 'isle'), wax, true],
    ['the dam', ['dam'], off('bell', 'wax', 'isle'), isle, true], ['the island ring', [], off('bell', 'wax'), isle, true]]) if (got(flood(ground(ids), { shut, rings: cold }), castle) !== want) bad.push(name + (want ? ' alone does not lead to ' : ' and still a way to ') + castle);
  // the deeds themselves can be reached by one who has no pass: from the home ring, or from the street's
  for (const k of M.links) { const f = by(k.from); if (!f || f.t !== 'link') { bad.push('link ' + k.id + ' has no thing'); continue; } if (!got(flood(B0, { shut: off('bell', 'wax', 'isle'), rings: cold }), k.from)) bad.push('the deed of ' + k.id + ' lies behind what it opens'); for (const id of [...(k.leave || []), ...(k.wake || [])]) if (!by(id)) bad.push('link ' + k.id + ' knows no ' + id); }
  // his captains find each other's castle by themselves
  if (!got(flood(B0, { shut: near(guards.filter((id) => by(id).owner !== 'regent')), from: by(wax), rings: (r) => r.owner === 'regent' }), 'p5')) bad.push('no way for the captains of Sealwax to the west');
  if (!got(flood(B0, { shut: near(guards), from: by(isle), rings: (r) => r.owner === 'regent' || (cold(r) && !r.guard) }), 'mill1')) bad.push('no way for the captains of Countersign to the south');
  // guards by distance; below counts from the home ring
  const power = c.run('(function (g) { return g.reduce(function (n, s) { return n + s.n * Army.unitPower(Turn.creature(s.u)); }, 0); })'); c.run('G = {}');
  const list = M.things.filter((o) => o.guard).map((o) => ({ id: o.id, d: Math.hypot(o.x - M.start.x, o.y - M.start.y) + 6 * lay(o), p: power(o.guard) })).sort((a, b) => a.d - b.d), k = Math.floor(list.length / 3), mean = (a) => a.reduce((n, o) => n + o.p, 0) / a.length;
  const a = mean(list.slice(0, k)), z = mean(list.slice(-k)); if (z < a * 1.15) bad.push('the guards far away (' + z.toFixed(0) + ') are no stronger than those near (' + a.toFixed(0) + ')');
  const far = [0, 1].map((l) => { let far = 0, where = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (all[at(x, y, l)]) { let d = 99; for (const o of M.things) if (lay(o) === l) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > far) { far = d; where = x + ', ' + y; } } if (far > 8.5) bad.push('empty land on layer ' + l + ' round ' + where + ': ' + far.toFixed(1) + ' tiles to the next thing'); return far.toFixed(1); });
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.filter((o) => !lay(o)).length + ' things above, ' + M.things.filter(lay).length + ' below, all within reach; five ways to two castles, each alone; guards ' + a.toFixed(0) + ' → ' + z.toFixed(0) + ', cut off ' + cut.join(' and ') + ', to the next thing at most ' + far.join(' and ');
} };
