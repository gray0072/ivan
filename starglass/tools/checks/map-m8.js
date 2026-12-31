'use strict';

// Starglass — mission 8's map in the dark and in every light one can send over it (all aims of the three lamps, straight and through the glasses, alone and
// together): footprints, everything within reach; the home valley shut by its guards; each ridge with a hole for the ice, a pass for the noon and a hard
// road, each of them leading where it should and only when it should; Nightlight never cut off from a castle whatever the lamps do; what a gate is said
// to be is what the ground is; no thing drowns; guards that grow with the distance; no large empty land.
module.exports = { name: 'map-m8', run() {
  const c = require('../sim-load')(), bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  c.run("Save.auto = false; Turn.newGame({ mission: 'm8', seed: 8 })");
  const O = c.run('OBJECTS'), M = c.run('MISSIONS.m8'), w = 96, h = 96, at = (x, y) => y * w + x, by = (id) => M.things.find((o) => o.id === id), of = (t) => M.things.filter((o) => o.t === t), D = M.light;
  need(M.w === w && M.h === h && (M.layers || 1) === 1, 'not one layer of 96 by 96');
  // the ground in a state { lamp or glass: its aim }: whoever is named belongs to the player
  const ground = (own) => { c.run(`for (const id of ${JSON.stringify([...Object.keys(D.lamps), ...Object.keys(D.glasses)])}) G.objects[id].owner = null; G.light.aim = ${JSON.stringify(own)}; for (const id in G.light.aim) G.objects[id].owner = 'you'; Light.ground();`); const L = c.run('World.build.layers[0]'); return { pass: L.pass, road: L.road, t: L.t, noon: Uint8Array.from(c.run('Light.tiles')) }; };
  const states = { dark: {} };
  for (const l in D.lamps) for (const a of D.lamps[l].aims) { states[l + ' → ' + a] = { [l]: a }; if (D.glasses[a]) for (const b of D.glasses[a].aims) { states[l + ' → ' + a + ' → ' + b] = { [l]: a, [a]: b }; if (D.glasses[b]) for (const z of D.glasses[b].aims) states[l + ' → ' + a + ' → ' + b + ' → ' + z] = { [l]: a, [a]: b, [b]: z }; } }
  // … and all three at once, in every way
  const L3 = Object.keys(D.lamps); for (const a of D.lamps[L3[0]].aims) for (const b of D.lamps[L3[1]].aims) for (const z of D.lamps[L3[2]].aims) states[[a, b, z].join(' + ')] = { [L3[0]]: a, [L3[1]]: b, [L3[2]]: z, shaving: 'tear', monocle: 'dnd' };
  const block = new Uint8Array(w * h), entry = new Map(), S = {}; for (const s in states) S[s] = ground(states[s]);
  for (const o of M.things) {
    need(by(o.id) === o, 'two things are called ' + o.id); if (!O[o.t]) { bad.push(o.id + ': no type ' + o.t); continue; }
    const i = at(o.x, o.y); need(!entry.has(i), o.id + ' and ' + entry.get(i) + ' share a tile'); entry.set(i, o.id);
    need(S.dark.pass[i], o.id + ' has its entry on blocked ground');
    if (o.t !== 'guard') for (const s in S) need(S[s].pass[i], s + ': ' + o.id + ' drowns');
    for (const [a, b] of O[o.t].block) { const x = o.x + a, y = o.y + b; if (x < 0 || y < 0 || x >= w || y >= h) { bad.push(o.id + ' stands outside the map'); continue; } need(!S.dark.road[at(x, y)], o.id + ' stands on a road at ' + [x, y]); need(!block[at(x, y)], o.id + ' stands on another thing at ' + [x, y]); block[at(x, y)] = 1; }
  }
  for (const [i, id] of entry) need(!block[i], 'the entry of ' + id + ' is under another thing');
  const guards = of('guard').map((o) => o.id);
  const steps = (s, open = guards, from = M.start) => {
    const seen = new Int32Array(w * h).fill(-1), q = [[from.x, from.y]], z = new Set(guards.filter((g) => !open.includes(g)).map(by).flatMap((g) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => at(g.x + a, g.y + b))))); seen[at(from.x, from.y)] = 0;
    const free = (x, y) => x >= 0 && y >= 0 && x < w && y < h && S[s].pass[at(x, y)] && !block[at(x, y)] && !z.has(at(x, y));
    for (let n = 0; n < q.length; n++) { const [x, y] = q[n]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!free(X, Y) || seen[at(X, Y)] >= 0 || (dx && dy && !free(x, Y) && !free(X, y))) continue; seen[at(X, Y)] = seen[at(x, y)] + 1; q.push([X, Y]); } }
    return seen;
  };
  const got = (d, id) => d[at(by(id).x, by(id).y)] >= 0, castles = ['curfew', 'lightsout', 'dnd'];
  // in the dark everything but the guards in the drifts is within reach; whatever the lamps do, no castle is cut off (the hard roads)
  const all = steps('dark'), shut = M.things.filter((o) => !got(all, o.id)).map((o) => o.id); need(shut.sort().join() === 'gEyebrow,gStitch,gThoughts,gYawn', 'out of reach in the dark: ' + shut.join(', '));
  for (const s in S) { const d = steps(s); for (const o of M.things) if (o.t !== 'guard' && !got(d, o.id)) bad.push(s + ': ' + o.id + ' is cut off'); }
  for (const k of M.regent.captains) need(all[at(k.x, k.y)] >= 0, 'captain ' + k.who + ' stands apart');
  // a gate is what it is said to be: past its guard alone, from one side of the ridge to the other
  const lone = (s, open) => { const d = steps(s, open); return (x, y) => d[at(x, y)] >= 0; }, over = { tear: [48, 57], stitch: [24, 60], yawn: [68, 83], night: [54, 61] };
  const home = steps('dark', []), out = M.things.filter((o) => got(home, o.id) && (o.y < 65 || o.x > 62)); need(!out.length, 'the home valley is open: ' + out.map((o) => o.id));
  for (const [g, gate, s] of [['gTear', 'tear', 'dark'], ['gStitch', 'stitch', 'earlybird → stitch'], ['gYawn', 'yawn', 'earlybird → yawn']]) { need(lone(s, [g])(...over[gate]), gate + ' does not lead out of the valley in: ' + s); const other = gate === 'tear' ? 'earlybird → tear' : 'dark'; need(!lone(other, [g])(...over[gate]), gate + ' is open in: ' + other); }
  need(lone('dark', ['gNight'])(...over.night), 'the Night Gate is shut');
  // each castle: shut while his watches stand; one by one
  const calm = guards.filter((g) => !by(g).owner && !['gEyebrow', 'gThoughts', 'gYawn'].includes(g)), way = (s, ids, id) => got(steps(s, calm.concat(ids)), id);
  for (const id of castles) for (const s in S) if (way(s, [], id)) bad.push(id + ' has a door without a watch: ' + s);
  for (const [s, ids, yes, noo] of [['dark', ['gCorner'], ['curfew'], ['dnd']], ['dark', ['gOuter'], ['lightsout'], ['dnd']], ['dark', ['gLashes'], ['dnd'], ['curfew', 'lightsout']], ['dark', ['gGlance'], ['dnd'], ['curfew']], ['dark', ['gBlink'], ['curfew', 'lightsout'], ['dnd']],
    ['broadday → eyebrow', ['gEyebrow'], ['curfew'], ['dnd']], ['broadday → thoughts', ['gThoughts'], ['lightsout'], ['dnd']], ['earlybird → yawn', ['gYawn'], ['dnd'], ['curfew', 'lightsout']]]) {
    for (const id of yes) need(way(s, ids, id), s + ': ' + ids + ' does not lead to ' + id); for (const id of noo) need(!way(s, ids, id), s + ': ' + ids + ' alone leads to ' + id);
  }
  need(!way('lateriser → blink', ['gBlink'], 'curfew'), 'the Long Blink bears at noon'); need(!way('broadday → monocle → window → glance', ['gGlance'], 'dnd'), 'the Sideways Glance bears at noon');
  // the light says of a gate what the ground does there
  for (const s in S) for (const g of D.gates) { const lit = S[s].noon[at(g.x, g.y)], pass = S[s].pass[at(g.x, g.y)] && S[s].t[at(g.x, g.y)] !== c.run('T_ICE'); if (g.kind === 'river' ? (S[s].t[at(g.x, g.y)] === c.run('T_WATER')) !== !!lit : !by('g' + g.id[0].toUpperCase() + g.id.slice(1)) && !!pass !== !!lit) bad.push(s + ': ' + g.name + ' is not what it is said to be'); }
  // every aim of a glass or a lamp stands somewhere, and does something
  for (const [id, N] of [...Object.entries(D.lamps), ...Object.entries(D.glasses)]) { need(by(id) && N.aims.length >= 2, id + ' has no choice'); for (const a of N.aims) need(D.aims[a] || by(a), id + ' looks at nothing: ' + a); }
  // no empty land, no stranded ground
  let land = 0, lost = 0, far = 0, where = ''; const holes = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!S.dark.pass[at(x, y)] || block[at(x, y)]) continue; land++; if (all[at(x, y)] < 0) { lost++; continue; } let d = 99; for (const o of M.things) d = Math.min(d, Math.hypot(o.x - x, o.y - y)); if (d > far) { far = d; where = x + ', ' + y; } if (d > 8.6) holes.push([x, y]); }
  need(far <= 9.5, 'empty round ' + where + ': ' + far.toFixed(1) + ' tiles to the next thing'); need(lost < land * 0.03, lost + ' of ' + land + ' tiles out of reach');
  const power = c.run('(function (g) { return g.reduce(function (n, s) { return n + s.n * Army.unitPower(Turn.creature(s.u)); }, 0); })');
  // what the light is good for: the pass it opens is watched by half of what stands on the ice, or less
  const half = [['gEyebrow', 'gBlink'], ['gThoughts', 'gBlink'], ['gYawn', 'gGlance'], ['gStitch', 'gTear']].map(([l, d]) => { const v = power(by(l).guard) / power(by(d).guard); need(v < 0.5, l + ' is no easier than ' + d + ': ' + v.toFixed(2)); return v; });
  const list = M.things.filter((o) => o.guard && got(all, o.id)).map((o) => ({ d: all[at(o.x, o.y)], p: power(o.guard) })).sort((a, b) => a.d - b.d), k = Math.floor(list.length / 3), mean = (a) => a.reduce((n, o) => n + o.p, 0) / a.length, a = mean(list.slice(0, k)), z = mean(list.slice(-k)); need(z > a * 1.3, 'the guards far away (' + z.toFixed(0) + ') are no stronger than those near (' + a.toFixed(0) + ')');
  if (process.env.SHOW) console.log({ land, lost, far, where, a, z, holes: holes.filter((p, i) => i % 12 === 0).join(' | ') });
  if (bad.length) throw new Error([...new Set(bad)].slice(0, 40).join('\n      '));
  return M.things.length + ' things in ' + Object.keys(S).length + ' lights; from Nightlight to Curfew ' + all[at(17, 18)] + ', Lights Out ' + all[at(79, 16)] + ', Do Not Disturb ' + all[at(82, 77)] + ' steps by ice; land ' + land + ', out of reach ' + lost + '; guards ' + a.toFixed(0) + ' → ' + z.toFixed(0) + ', at most ' + far.toFixed(1) + ' tiles to the next thing (' + where + '); a pass at noon costs ' + Math.round(half.reduce((n, v) => n + v, 0) / half.length * 100) + ' % of the fight on the ice';
} };
