'use strict';

// Starglass — mission 7's map, both layers, before any word is given, with the road of either forge and with both: footprints, rings in pairs, everything
// within reach; the home valley closed by its guards; both forges to be had without the Regent's leave and about equally far; the way to each of the
// three castles that belongs to it, and what each road opens; guards that grow with the distance; no large empty land above or below.
const load = require('../sim-load');
module.exports = { name: 'map-m7', run() {
  const c = load(), O = c.run('OBJECTS'), M = c.run('MISSIONS.m7'), bad = [], P = M.forges.peoples;
  const ground = (ids) => c.run(`(() => { const b = MapBuild.build('m7'); for (const id of ${JSON.stringify(ids)}) MapBuild.change(b, MISSIONS.m7.links.find((k) => k.id === id).turn || [], id); return b; })()`);
  const B0 = ground([]), w = B0.w, h = B0.h, at = (x, y, l = 0) => (l * h + y) * w + x, by = (id) => M.things.find((o) => o.id === id), lay = (o) => o.l || 0, of = (t) => M.things.filter((o) => o.t === t);
  const states = { none: B0, flue: ground(['flue']), longwater: ground(['longwater']), both: ground(['flue', 'longwater']) };
  if (B0.layers.length !== 2 || w !== 96 || h !== 96) bad.push('not two layers of 96 by 96');
  const block = new Uint8Array(w * h * 2), entry = new Map();
  const late = M.links.flatMap((k) => (k.things || []).map((o) => ({ ...o, late: k.id })));
  for (const o of late) if (by(o.id) || !states[o.late].layers[lay(o)].pass[at(o.x, o.y)]) bad.push(o.id + ' does not stand on its ground');
  for (const o of M.things) {
    if (by(o.id) !== o) bad.push('two things are called ' + o.id); if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
    const i = at(o.x, o.y, lay(o)); if (entry.has(i)) bad.push(o.id + ' and ' + entry.get(i) + ' share a tile'); entry.set(i, o.id);
    for (const s in states) { const L = states[s].layers[lay(o)]; if (!L.pass[at(o.x, o.y)]) bad.push(s + ': ' + o.id + ' has its entry on blocked ground'); for (const [a, b] of O[o.t].block) { const x = o.x + a, y = o.y + b; if (x >= 0 && y >= 0 && x < w && y < h && L.road[at(x, y)] && !['coaster'].includes(o.id)) bad.push(s + ': ' + o.id + ' stands on a road at ' + [x, y]); } }
    for (const [a, b] of O[o.t].block) { const x = o.x + a, y = o.y + b; if (x < 0 || y < 0 || x >= w || y >= h) { bad.push(o.id + ' stands outside the map'); continue; } if (block[at(x, y, lay(o))]) bad.push(o.id + ' stands on another thing at ' + [x, y]); block[at(x, y, lay(o))] = 1; }
  }
  for (const [i, id] of entry) if (block[i]) bad.push('the entry of ' + id + ' is under another thing');
  for (const o of of('portal')) { const q = of('portal').filter((p) => p.x === o.x && p.y === o.y && lay(p) !== lay(o)); if (q.length !== 1 || q[0].name !== o.name || q[0].phase !== o.phase) bad.push(o.id + ' has no other end'); }
  // steps of a hero over both layers. shut: guards still on their feet; cold: may the cold rings be used
  const posts = Object.values(P).map((p) => ({ ...p.post, t: 'guard' }));
  const steps = (B, { shut = [], cold = true, rings = true, from = M.start, l = 0 } = {}) => {
    const seen = new Int32Array(w * h * 2).fill(-1), q = [[from.x, from.y, l]], z = new Set(shut.map((id) => by(id) || posts.find((g) => g.id === id)).flatMap((g) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => at(g.x + a, g.y + b, lay(g)))))); seen[at(from.x, from.y, l)] = 0;
    const free = (x, y, k) => x >= 0 && y >= 0 && x < w && y < h && B.layers[k].pass[at(x, y)] && !block[at(x, y, k)] && !z.has(at(x, y, k));
    for (let n = 0; n < q.length; n++) {
      const [x, y, k] = q[n], d = seen[at(x, y, k)];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y, k) || seen[at(X, Y, k)] >= 0 || (dx && dy && !free(x, Y, k) && !free(X, y, k))) continue; seen[at(X, Y, k)] = d + 1; q.push([X, Y, k]); }
      const r = rings && of('portal').find((o) => o.x === x && o.y === y && lay(o) === k); if (r && (cold || !r.phase) && free(x, y, 1 - k) && seen[at(x, y, 1 - k)] < 0) { seen[at(x, y, 1 - k)] = d + 1; q.push([x, y, 1 - k]); }
    }
    return seen;
  };
  const got = (s, id) => s[at(by(id).x, by(id).y, lay(by(id)))] >= 0, need = (ok, text) => { if (!ok) bad.push(text); }, guards = [...of('guard'), ...of('portal').filter((o) => o.guard)].map((o) => o.id); for (const g of posts) if (!guards.includes(g.id)) guards.push(g.id);
  // everything within reach: the island in the lake only once it is ice
  const all = steps(B0), end = steps(states.both), miss = M.things.filter((o) => o.t !== 'shaft' && !got(all, o.id)).map((o) => o.id);
  need(miss.join() === 'coaster', 'out of reach at the start: ' + miss.join(', ')); for (const o of M.things) if (!got(end, o.id)) bad.push(o.id + ' cannot be reached with both roads');
  for (const k of M.regent.captains) if (all[at(k.x, k.y, k.l || 0)] < 0) bad.push('captain ' + k.who + ' stands apart');
  // the home valley: shut by the Fender and by the stair of the ring
  const home = steps(B0, { shut: guards }), out = M.things.filter((o) => got(home, o.id) && lay(o) === 0 && (o.y < 70 || o.x < 27)); if (out.length) bad.push('the home valley is open: ' + out.slice(0, 8).map((o) => o.id));
  // the forges: past one guard each, no fight with the Regent, about equally far
  const calm = (id) => steps(B0, { shut: guards.filter((g) => !['gFender', 'gStair', 'gWarm', 'gCold', 'gHall'].includes(g)), cold: false })[at(by(id).x, by(id).y, lay(by(id)))], d1 = calm('longnoon'), d2 = calm('smallhours');
  need(d1 > 0 && d2 > 0 && Math.max(d1, d2) < 1.4 * Math.min(d1, d2), 'the way to the forges: ' + d1 + ' and ' + d2 + ' steps');
  // each castle: shut while all his watches stand, and every way opens it alone (no cold rings here)
  const open = (state, ids, cold = false) => steps(states[state], { shut: guards.filter((g) => !['gFender', 'gStair', ...ids].includes(g)), cold }), castles = ['carboncopy', 'redtape', 'pending'];
  for (const id of castles) for (const s in states) if (got(open(s, []), id)) bad.push(id + ' has a door without a watch, roads: ' + s);
  need(got(open('none', ['gHole']), 'redtape'), 'the Buttonhole does not lead to Red Tape'); need(!got(open('none', ['gHole']), 'carboncopy') && !got(open('none', ['gHole']), 'pending'), 'the Buttonhole alone leads to more than Red Tape');
  need(got(open('flue', ['gDamper']), 'carboncopy'), 'the Flue does not lead to Carbon Copy'); need(got(open('longwater', ['gNeck']), 'pending'), 'the Long Water does not lead to Pending');
  need(!got(open('none', ['gDamper', 'gNeck']), 'carboncopy') && !got(open('none', ['gDamper', 'gNeck']), 'pending'), 'the Flue or the lake is open before anybody has given his word');
  need(got(open('none', ['gWaiting', 'ringTapeB']), 'redtape'), 'the ring under Red Tape leads nowhere');
  need(got(open('none', ['gWaiting', 'gCopyB'], true), 'carboncopy') && got(open('none', ['gWaiting', 'gPendB'], true), 'pending'), 'a cold ring leads nowhere');
  // the guard who comes with a road stands in its way
  for (const id in P) { const g = P[id].post, B = states[P[id].road]; need(B.layers[g.l || 0].pass[at(g.x, g.y)] && !block[at(g.x, g.y, g.l || 0)], g.name + ' stands on nothing'); for (const [x, y] of P[id].chart) need(x >= 0 && x < w && y >= 0 && y < h, 'a chart outside the map'); }
  // both roads are about as long
  const long = (s, id) => steps(states[s], { rings: false })[at(by(id).x, by(id).y)], r1 = long('flue', 'carboncopy'), r2 = long('longwater', 'pending'); need(Math.max(r1, r2) < 1.3 * Math.min(r1, r2), 'the two roads: ' + r1 + ' and ' + r2 + ' steps');
  // no empty land; no stranded ground
  const land = [0, 0], lost = [0, 0]; let far = 0, where = '';
  for (let l = 0; l < 2; l++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!states.both.layers[l].pass[at(x, y)] || block[at(x, y, l)]) continue; land[l]++; if (end[at(x, y, l)] < 0) { lost[l]++; continue; } let d = 99; for (const o of M.things.concat(late)) if (lay(o) === l) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > far) { far = d; where = [x, y, l].join(', '); } }
  need(far <= 9.5, 'empty round ' + where + ': ' + far.toFixed(1) + ' tiles to the next thing'); need(lost[0] < land[0] * 0.03 && lost[1] < land[1] * 0.03, lost + ' of ' + land + ' tiles out of reach');
  // guards by distance
  c.run('G = {}'); const power = c.run('(function (g) { return g.reduce(function (n, s) { return n + s.n * Army.unitPower(Turn.creature(s.u)); }, 0); })');
  const list = M.things.filter((o) => o.guard).map((o) => ({ d: end[at(o.x, o.y, lay(o))], p: power(o.guard) })).sort((a, b) => a.d - b.d), k = Math.floor(list.length / 3), mean = (a) => a.reduce((n, o) => n + o.p, 0) / a.length, a = mean(list.slice(0, k)), z = mean(list.slice(-k)); need(z > a * 1.3, 'the guards far away (' + z.toFixed(0) + ') are no stronger than those near (' + a.toFixed(0) + ')');
  if (process.env.SHOW) console.log({ d1, d2, r1, r2, land, lost, far, where, a, z });
  if (bad.length) throw new Error(bad.join('\n      '));
  return M.things.length + ' things; to the forges ' + d1 + ' and ' + d2 + ' steps; the Flue ' + r1 + ', the Long Water ' + r2 + '; land ' + land + ', out of reach ' + lost + '; guards ' + a.toFixed(0) + ' → ' + z.toFixed(0) + ', at most ' + far.toFixed(1) + ' tiles to the next thing (' + where + ')';
} };
