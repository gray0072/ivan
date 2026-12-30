'use strict';

// Starglass — two layers in the rules, on mission 4: rings and Ice Wells (sim/gates.js), ways through them (sim/layerpath.js), sight on each layer,
// the links between the layers (sim/links.js) with their saves, and the captain who follows the player below (sim/regent-below.js).
const assert = require('assert'), load = require('../sim-load');
module.exports = { name: 'links', run() {
  const c = load(), { World, Path, Heroes, Turn, Sky, Fog, Gates, Links, Regent, GATE_OIL } = c.run('({ World, Path, Heroes, Turn, Sky, Fog, Gates, Links, Regent, GATE_OIL })');
  const start = (difficulty = 'medium') => c.run(`Turn.newGame({ mission: 'm4', difficulty: '${difficulty}', seed: 5 })`), G = () => c.run('G');
  let done = 0; const ok = (v, what) => { assert(v, what); done++; };
  const O = (id) => G().objects[id], me = () => G().heroes.find((h) => h.side === 'you'), put = (h, x, y, l = 0) => { if (h.l !== l) h.l = l; Heroes.place(h, x, y); h.oil = 90; World.touch(); }, see = (side = 'you') => { for (const l of [0, 1]) for (let y = 3; y < 72; y += 6) for (let x = 3; x < 72; x += 6) Fog.reveal(side, x, y, l, 9); Fog.touch(side); };
  const seen = [], said = []; c.run('GameEvents').on('crossed', (e) => seen.push(e)); c.run('GameEvents').on('linkSeen', (e) => said.push(e)); const deeds = []; c.run('GameEvents').on('linkDone', (e) => deeds.push(e));
  start(); const h = me();
  ok(World.depth === 2 && !Fog.seen('you', h.x, h.y, 1), 'below is dark at first');
  // a ring under guard, then free
  put(h, 17, 56); ok(!Gates.open(O('ringHome'), h).ok && !Path.find(h, 13, 56, 1), 'a guarded ring is shut'); O('ringHome').guard = null; put(h, 18, 56);
  const ask = Heroes.visit(h, O('ringHome')); ok(ask.ok && ask.ask && ask.ask.options[0].ok, 'the ring asks');
  const oil = h.oil; Heroes.place(h, 18, 55); ok(Heroes.visit(h, O('ringHome'), 'in').ok && h.l === 1 && h.oil === oil - GATE_OIL, 'down for ' + GATE_OIL + ' oil'); ok(seen.length === 1 && seen[0].l === 1 && Fog.seen('you', 18, 55, 1) && G().below.day === G().day, 'told, seen, remembered');
  // a way through a ring
  see(); O('gCellar').guard = null; delete G().objects.gCellar; World.touch(); put(h, 18, 52, 1);
  const way = Path.find(h, 17, 52, 0); ok(way && way.gate && way.steps.filter((s, i) => s.l !== (i ? way.steps[i - 1].l : 1)).length === 1, 'the way above goes through the ring');
  const r = Heroes.move(h, way.steps); ok(h.l === 0 && h.x === 17 && h.y === 52 && r.end === 'free', 'and he walks it: ' + r.end);
  ok(Math.abs(way.cost + h.oil - 90) < 1e-6, 'for the oil the way has named'); const reach = Path.flood(h); ok(Math.abs(reach(18, 52, 1) - way.cost) < 0.8, 'the flood names the same: ' + reach(18, 52, 1) + ' and ' + way.cost);
  ok(Path.flood(h, 20)(36, 36, 1) === Infinity, 'a limit holds below too');
  // an end that is taken; no oil
  const two = c.run('Heroes').place && G().heroes.find((x) => x.side === 'regent'); put(h, 18, 55, 0); put(two, 18, 55, 1); ok(/other end/.test(Gates.cross(h).why), 'somebody stands there'); put(two, 59, 16, 0); h.oil = 1; ok(/oil/.test(Gates.cross(h).why) && h.l === 0, 'no oil, no walk');
  // his rings know his captains; the player has to beat what sits on the lid
  const isle = O('ringIsle'); ok(Gates.open(isle, two).ok && !Gates.open(isle, h).ok && !Gates.open(O('ringIsleB'), h).ok, 'the lid under Countersign');
  // cold rings
  const cold = O('coldHome'); for (let i = 0; i < 9 && Sky.phase() === 'eclipse'; i++) Turn.endDay(); ok(!Gates.open(cold, h).ok && cold.state === 'cold', 'cold by day'); c.run('Turn.endDay()'); let n = 0; while (Sky.phase() !== 'eclipse' && n++ < 8) Turn.endDay(); ok(Gates.open(O('coldHome'), me()).ok && !O('coldHome').state, 'open in an eclipse');
  // the Ice Well
  start(); see(); const a = me(), castle = World.castle('underlight'); put(a, 12, 57); ok(!Gates.open(castle, a).ok && O('shaft').state === 'cold', 'no well yet'); castle.built.well = true; Gates.morning(); ok(Gates.open(castle, a).ok && Gates.open(O('shaft'), a).ok && !Gates.open(O('shaftWax'), a).ok, 'the well of your own castle');
  const down = Path.find(a, 13, 58, 1); ok(down && down.gate, 'the way through the well'); Heroes.move(a, down.steps); ok(a.l === 1 && a.x === 13, 'and down he goes'); ok(Fog.inSight('you', 13, 58, 1) && Fog.seen('you', 13, 58, 1), 'sight below');
  // links: known from one end; the deed; the change; the save
  start(); const b = me(); ok(!Links.list().length, 'nothing is known'); put(b, 54, 30); Fog.step(b); ok(said.some((e) => e.id === 'door') && Links.list().length === 1 && Fog.seen('you', 57, 24, 1), 'both ends of the Shut Door are known');
  const sides = G().sides.you.stock || G().sides.you; ok(!World.cost(57, 23, 0), 'the door is shut');
  const q = () => Heroes.visit(b, O('doorRoot'), 'do'); put(b, 57, 25, 1); sides.frostsalt = 0; const poor = q(); ok(!poor.ok && poor.why && poor.go, 'salt first'); sides.frostsalt = 5; ok(Heroes.visit(b, O('doorRoot')).ask.options[0].ok, 'the question'); const was = JSON.stringify(World.build.layers[1].t.slice(0, 200));
  ok(q().ok && World.cost(57, 23, 0) > 0 && sides.frostsalt === 2 && deeds.length === 1 && deeds[0].l === 0, 'open above'); ok(World.build.layers[0].road[23 * 72 + 57] && World.build.log.length === 1 && World.build.log[0][0].length > 40 && JSON.stringify(World.build.layers[1].t.slice(0, 200)) === was, 'with its road, and what was before is kept for the picture'); ok(!q().ok && !World.build.log[0][1], 'once');
  see(); ok(Path.find(b, 60, 16, 0), 'a way over the pass');
  put(b, 35, 50, 1); ok(Heroes.visit(b, O('dam'), 'do').ok, 'the dam'); ok(World.cost(35, 45, 0) > 0 && !World.cost(33, 57, 1) && O('bed1') && !O('gGutter') && !O('b5'), 'the lake is gone, the gutter is a river'); ok(G().heroes.every((x) => World.cost(x.x, x.y, x.l)), 'nobody in the water');
  put(b, 46, 11, 1); ok(O('gPaper') && Heroes.visit(b, O('bell'), 'do').ok && !O('gPaper') && O('soup'), 'the watch goes home');
  O('lamp7').guard = null; put(b, 60, 18, 1); ok(Heroes.visit(b, O('lamp7'), 'do').ok && O('lamp7top').state === 'done' && Fog.inSight('you', 58, 14, 0), 'light below, sight above'); put(b, 32, 37, 1); Heroes.visit(b, O('lamp8'), 'do'); put(b, 11, 38, 0); const st = sides; st.timber = 9; ok(!World.cost(10, 37, 1) && Heroes.visit(b, O('boiler'), 'do').ok && World.cost(10, 37, 1) > 0, 'the Cold Store'); ok(Links.list().every((k) => k.done), 'six links');
  const ground = () => JSON.stringify([0, 1].map((l) => [Array.from(World.layer(l).cost), Array.from(World.build.layers[l].t), World.build.layers[l].roads.length])), g0 = ground(), saved = JSON.stringify(G());
  start(); ok(ground() !== g0, 'a new game has its ice again'); c.run('G = JSON.parse(' + JSON.stringify(saved) + '); World.load(G.mission); World.touch()'); ok(ground() === g0 && !World.build.log.length, 'a loaded game has the changed ground'); ok(JSON.stringify(G()) === saved, 'and is the same game');
  // steps under the ice are heard: a captain comes, with a day, through his own ring
  start(); G().heroes.forEach((x) => { if (x.side === 'regent') x.oil = 30; }); O('ringHome').guard = null; const d = me(); put(d, 18, 55, 0); ok(Gates.cross(d).ok, 'below'); let told = 0, there = 0;
  for (let i = 0; i < 12 && !there; i++) { put(d, 16, 60, 1); Turn.endDay(); if (!G().orders.steps) continue; told = told || G().day; if (G().heroes.some((x) => x.side === 'regent' && x.l === 1)) there = G().day; }
  ok(told && G().news.some((x) => /heard steps/.test(x.text)), 'announced'); ok(there > told, 'he is told of before he comes: day ' + told + ', below on day ' + there);
  return done + ' rules; a captain is told of on day ' + told + ' and is below on day ' + there;
} };
