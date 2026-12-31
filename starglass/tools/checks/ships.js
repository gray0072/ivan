'use strict';

// Starglass — ships and the sea in the rules, on mission 6 (sim/sea.js, sim/seapath.js): buying one, the oil of going out, of the way and of landing,
// lamps that halve it and captains who put them out, ways over sea and land against a slow search of its own, what one meets on the water, battles on
// deck and at a landing, the day the sea falls (his, or the player's, or never), heroes who are afloat then, saves; and no sea on any other map.
const assert = require('assert'), load = require('../sim-load');
module.exports = { name: 'ships', run() {
  const c = load(), { World, Path, Heroes, Turn, Fog, Links, Sea, Fights, SEA } = c.run('({ World, Path, Heroes, Turn, Fog, Links, Sea, Fights, SEA })');
  const start = (difficulty = 'medium', mission = 'm6') => c.run(`Turn.newGame({ mission: '${mission}', difficulty: '${difficulty}', seed: 6 })`), G = () => c.run('G'), WIDE = c.run('DIAGONAL');
  let done = 0; const ok = (v, what) => { assert(v, what); done++; }, same = (a, b, what) => ok(Math.abs(a - b) < 1e-6, what + ': ' + a + ' and ' + b);
  const O = (id) => G().objects[id], me = () => G().heroes.find((h) => h.side === 'you'), his = () => G().heroes.find((h) => h.side === 'regent'), put = (h, x, y, oil = 90) => { Heroes.place(h, x, y); h.oil = oil; World.touch(); }, purse = () => G().sides.you.stock || G().sides.you;
  const heard = []; for (const e of ['ship', 'tide', 'captured', 'linkDone']) c.run('GameEvents').on(e, (p) => heard.push([e, p]));

  // ── a ship ──
  start(); let h = me(); Fog.lift('you');
  ok(Sea.on() && Sea.at(33, 71) && !Sea.at(h.x, h.y) && !Sea.has(h) && Sea.has(his()), 'the sea is there; only the ministry has ships');
  ok(!Path.find(h, 34, 72) && Path.find(h, 29, 73), 'without a ship no way onto the water, but one to the harbour');
  put(h, 29, 73); const ask = Heroes.visit(h, O('quay1')); ok(ask.ok && ask.ask.options[0].ok && ask.ask.options[0].params.gold === SEA.price.gold, 'the harbour asks');
  const gold = purse().gold; purse().gold = 10; const poor = Heroes.visit(h, O('quay1'), 'fold'); ok(!poor.ok && poor.why && poor.go && !h.ship && !Heroes.visit(h, O('quay1')).ask.options[0].ok, 'no gold: said why, and where to go'); purse().gold = gold;
  ok(Heroes.visit(h, O('quay1'), 'fold').ok && h.ship && purse().gold === gold - SEA.price.gold && heard.some(([e]) => e === 'ship'), 'folded and paid'); ok(!Heroes.visit(h, O('quay1')).ask, 'one ship is enough');

  // ── the oil: from the quay nothing for unfolding, from a beach SEA.fold; dark water, lit water ──
  const wet = (x, y) => Sea.at(x, y), free = (x, y) => World.passable(x, y, 0, h) && !World.objectAt(x, y, 0) && !World.guardNear(x, y, 0) && !World.heroAt(x, y, 0);
  const pair = (from, to, test = () => true) => { for (let y = 1; y < World.h - 1; y++) for (let x = 1; x < World.w - 1; x++) if (free(x, y) && from(x, y)) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (free(x + dx, y + dy) && to(x + dx, y + dy) && test(x, y)) return [x, y, x + dx, y + dy]; return null; };
  const near = [[1, 0], [1, 1], [1, -1], [0, 1], [0, -1], [-1, 1], [-1, -1], [-1, 0]].map(([x, y]) => [29 + x, 73 + y]).find(([x, y]) => wet(x, y) && free(x, y)); ok(near, 'the quay lies at the water');
  same(Sea.step(h, ...near), SEA.dark * (near[0] !== 29 && near[1] !== 73 ? WIDE : 1), 'from the quay');
  const [ax, ay, bx, by] = pair((x, y) => !wet(x, y) && !Sea.quay(x, y), wet, (x, y) => World.cost(x, y, 0) === 1); put(h, ax, ay); same(Sea.step(h, bx, by), SEA.dark + SEA.fold, 'from a beach'); const r0 = Heroes.move(h, [{ x: bx, y: by }]); ok(r0.moved === 1 && Sea.afloat(h), 'afloat: ' + r0.end); same(h.oil, 90 - SEA.dark - SEA.fold, 'paid'); same(Sea.step(h, ax, ay), Heroes.ground(h)(World.cost(ax, ay, 0)) + SEA.fold, 'and back onto it');
  h.oil = 1; const x0 = h.x; Heroes.move(h, [{ x: ax, y: ay }]); ok(h.x === x0 && h.oil === 1, 'no oil, no landing');

  // ── lamps ──
  put(h, 33, 71, 2); const L1 = O('lamp1'); ok(L1.owner !== 'you', 'dark at first'); const dark = Heroes.visit(h, L1); ok(!dark.ok && dark.why && dark.go, 'a lamp takes oil'); h.oil = 20; ok(Heroes.visit(h, L1).ok && L1.owner === 'you' && h.oil === 20 - SEA.light, 'lit out of one\'s own');
  const lit = pair((x, y) => wet(x, y) && Math.hypot(x - 33, y - 71) < 4, wet); put(h, lit[0], lit[1]); same(Sea.step(h, lit[2], lit[3]), SEA.lit, 'half the oil in its light'); same(Sea.costs(his())[lit[3] * World.w + lit[2]], SEA.dark, 'not for him');
  ok(Fog.inSight('you', 33, 66, 0), 'and one sees by it'); const r = his(); put(r, 34, 71); Heroes.visit(r, L1); ok(L1.owner === 'regent' && G().news.some((n) => /put out a sea lamp/.test(n.text)), 'his captain puts it out and it is told'); put(h, lit[0], lit[1]); same(Sea.step(h, lit[2], lit[3]), SEA.dark, 'dark again');
  put(r, 19, 17); L1.owner = 'you'; O('lamp3').owner = 'you'; Fog.touch();

  // ── ways: what the search says is what the walk costs, and as cheap as a slow search over every tile finds it ──
  const slow = (from) => { const W = World.w, d = new Float64Array(W * World.h).fill(Infinity); d[from.y * W + from.x] = 0; let q = [[from.x, from.y]], n = 0; const was = { x: from.x, y: from.y }; while (q.length && n++ < 2000) { const next = new Map(); for (const [x, y] of q) { const o = World.objectAt(x, y, 0), first = x === was.x && y === was.y; if (!first && (o || World.guardNear(x, y, 0) || (World.heroAt(x, y, 0) && World.heroAt(x, y, 0) !== from && Fog.inSight('you', x, y, 0)))) continue; from.x = x; from.y = y; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((!dx && !dy) || !World.inside(X, Y, 0) || !(World.cost(X, Y, 0) || Sea.sails(from, X, Y)) || World.layer(0).occ[Y * W + X] < 0) continue; const s = Sea.step(from, X, Y) || Heroes.ground(from)(World.cost(X, Y, 0)) * (dx && dy ? WIDE : 1), v = d[y * W + x] + s; if (v + 1e-9 < d[Y * W + X]) { d[Y * W + X] = v; next.set(Y * W + X, [X, Y]); } } } q = [...next.values()]; } from.x = was.x; from.y = was.y; return d; };
  put(h, 26, 73); const d = slow(h), flood = Path.flood(h); let tiles = 0; for (let y = 0; y < World.h; y++) for (let x = 0; x < World.w; x++) { const a = d[y * World.w + x], b = flood(x, y); assert((a === Infinity) === (b === Infinity) && (a === Infinity || Math.abs(a - b) < 1e-6), 'the flood at ' + [x, y] + ': ' + b + ' instead of ' + a); if (b < Infinity) tiles++; } ok(tiles > 5000, 'one flood over sea and land: ' + tiles);
  let ways = 0; for (const [x, y] of [[33, 53], [43, 38], [20, 30], [57, 68], [35, 17], [78, 52], [68, 50]]) { put(h, 26, 73, 400); const way = Path.find(h, x, y); if (!way || way.stop) continue; same(way.cost, d[y * World.w + x], 'a way to ' + [x, y]); assert(way.steps.some((s) => s.sea) && way.steps.some((s) => s.fold), 'it says where the ship opens'); ways++; Heroes.move(h, way.steps.slice(0, -1)); same(400 - h.oil, way.cost - way.steps[way.steps.length - 1].cost, 'he pays what it said'); } ok(ways >= 5, 'ways found: ' + ways);

  // ── what one meets ──
  put(h, 33, 72); const crate = Object.values(G().objects).find((o) => o.t === 'crate'), n0 = purse()[crate.res]; put(h, crate.x, crate.y); ok(Heroes.visit(h, crate).ok && purse()[crate.res] > n0 && !O(crate.id), 'something adrift'); const bottle = O('bottle1'); ok(Heroes.visit(h, bottle).say === bottle.text && !O('bottle1'), 'a message');
  const F = (a, b, t) => { put(h, ...a); const x = Fights.setup(h, O('gShallow')); return x.terrain === t; }; ok(F([48, 41], 0, wet(48, 41) ? 'deck' : 'sally'), 'a battle with those who watch the shallows'); put(h, ax, ay); ok(Sea.field(h, bx, by) === 'sally', 'out from the shore'); put(h, bx, by); ok(Sea.field(h, ax, ay) === 'landing', 'a landing'); ok(Sea.field({ x: ax, y: ay, l: 0 }, ax, ay) === null, 'dry ground as before');

  // ── his captains sail, and a hero without a ship is safe from drowning in any case ──
  start(); Fog.lift('you'); let afloat = 0; for (let i = 0; i < 26; i++) { Turn.endDay(); if (G().battle || G().over) break; if (G().heroes.some((x) => x.side === 'regent' && Sea.afloat(x))) afloat++; } ok(afloat > 0, 'nobody of his has been at sea');
  ok(G().heroes.every((x) => World.cost(x.x, x.y, x.l) || Sea.sails(x, x.x, x.y, x.l)), 'everybody stands where he may');

  // ── saves ──
  start(); for (let i = 0; i < 5; i++) Turn.endDay(); Fog.lift('you'); h = me(); h.ship = true; put(h, bx, by); O('lamp1').owner = 'you'; Fog.touch(); const saved = JSON.stringify(G()), way = JSON.stringify(Path.find(h, 33, 53)); start(); c.run('G = JSON.parse(' + JSON.stringify(saved) + '); World.load(G.mission); Fog.load(); World.touch()'); ok(JSON.stringify(G()) === saved, 'a loaded game is the same game'); ok(Sea.afloat(me()), 'with its ship'); Fog.lift('you'); ok(way !== 'null' && JSON.stringify(Path.find(me(), 33, 53)) === way, 'its lamp and the same way');

  // ── the tide: told, then done by him ──
  const day = (n) => { let i = 0; while (G().day < n && i++ < 80) { G().heroes.filter((x) => x.side === 'regent').forEach((x) => put(x, x.x, x.y, 0)); Turn.endDay(); if (G().battle) G().battle = null; } };
  const tell = c.run('MISSIONS.m6.sea.tide'); const look = Sea.preview(); ok(look.tiles > 1000 && look.lost.length && look.joins.length > 3, 'what it will change can be asked before');
  start('hard'); day(tell.tell.hard - 1); ok(!Sea.tide(), 'nothing yet'); day(tell.tell.hard); ok(Sea.tide() && Sea.tide().days === tell.days && G().news.some((x) => x.text === tell.text) && heard.some(([e]) => e === 'tide') && Fog.seen('you', O('stopgap').x, O('stopgap').y, 0), 'announced a week before, the dam is shown');
  h = me(); h.ship = true; const bed = pair(wet, wet, (x, y) => World.build.layers[0].t[y * World.w + x] === c.run('T_SHALLOW')), out = pair(wet, wet, (x, y) => World.build.layers[0].t[y * World.w + x] === c.run('T_WATER') && y > 86); put(h, bed[0], bed[1]); ok(Sea.afloat(h), 'afloat over a street');
  const lost = ['raftS', 'gShallow', 'mast1'].every(O); day(tell.tell.hard + tell.days); ok(lost && Links.done('dam') && G().sea.by === 'regent' && !Sea.tide() && !O('raftS') && !O('gShallow') && !O('mast1') && O('tidebell' in G().objects ? 'tidebell' : 'stopgap').x, 'he opens it on the day');
  ok(!Sea.afloat(h) && World.cost(h.x, h.y, 0) > 0, 'the ship lies dry, its people are dry too'); ok(Sea.at(out[0], out[1]), 'the deep sea stays'); ok(Sea.preview() === null, 'nothing more to show');
  put(h, 26, 73); h.ship = false; Fog.lift('you'); ok(['gDry', 'gFinal'].some((id) => { const g = O(id); if (!g) return false; const p = Path.find(h, g.x, g.y); return p && !p.steps.some((s) => s.sea); }) || Path.find(h, 48, 34), 'on foot over the bottom of the sea');
  const ground = JSON.stringify([Array.from(World.build.layers[0].t), World.build.layers[0].roads.length]), after = JSON.stringify(G()); start(); ok(JSON.stringify([Array.from(World.build.layers[0].t), World.build.layers[0].roads.length]) !== ground, 'a new game has its water'); c.run('G = JSON.parse(' + JSON.stringify(after) + '); World.load(G.mission); Fog.load(); World.touch()'); ok(JSON.stringify([Array.from(World.build.layers[0].t), World.build.layers[0].roads.length]) === ground && JSON.stringify(G()) === after, 'a loaded one has the streets');

  // ── … or by the player, or never ──
  start(); h = me(); h.ship = true; const stop = O('stopgap'); put(h, stop.x, stop.y); delete G().objects.gDam; World.touch(); const q = Heroes.visit(h, stop); ok(q.ok && q.ask && q.ask.options[0].ok, 'the dam asks'); ok(!Links.done('dam'), 'and asking changes nothing'); h.oil = 1; ok(!Heroes.visit(h, stop, 'do').ok, 'it takes oil'); h.oil = 40; ok(Heroes.visit(h, stop, 'do').ok && Links.done('dam') && !G().sea.by && heard.filter(([e]) => e === 'linkDone').length === 2, 'the player opens it');
  start('hard'); day(tell.tell.hard); delete G().objects.gDam; World.touch(); Turn.endDay(); ok(!Sea.tide() && G().news.some((x) => x.text === tell.late), 'who holds the dam decides'); day(tell.tell.hard + tell.days + 3); ok(!Links.done('dam') && Sea.at(bed[0], bed[1]), 'and the sea stays');

  // ── no sea anywhere else ──
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5']) { start('medium', id); const x = me(); x.ship = true; assert(!Sea.on() && !Sea.has(x) && !Sea.afloat(x) && Sea.step(x, x.x + 1, x.y) === 0 && !Sea.tide() && !G().sea, id + ' has no sea'); } done++;
  return done + ' rules; ' + tiles + ' tiles in one search over sea and land, ' + ways + ' ways walked for what they said; captains at sea on ' + afloat + ' of 26 days';
} };
