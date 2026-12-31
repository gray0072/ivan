'use strict';

// Starglass — the river of mission 2 and what hangs on it (sim/phasepath.js, thaw.js, wayside.js, sim/spells/mapspells.js): the ground
// follows the sky, a way over days waits for the ice and never sleeps on a tile that melts, whoever is on it is carried ashore without
// losing a creature, the ice posts bring the river warden, villages and toll houses fill each week, the two spells of the map.
const assert = require('assert'), load = require('../sim-load');
module.exports = { name: 'river', run() {
  const c = load();
  const { World, Path, Heroes, Thaw, Turn, Sky, Fog, Wayside, MapSpells, SPELLS, UNITS } = c.run('({ World, Path, Heroes, Thaw, Turn, Sky, Fog, Wayside, MapSpells, SPELLS, UNITS })');
  c.run(`Turn.newGame({ mission: 'm2', difficulty: 'medium', seed: 5 })`);
  const G = () => c.run('G'), me = () => G().heroes.find((h) => h.side === 'you' && h.who === 'ilva');
  const count = (h) => h.army.reduce((n, s) => n + (s ? s.n : 0), 0);
  let done = 0; const ok = (v, what) => { assert(v, what); done++; };
  const allSeen = () => { for (let y = 2; y < 64; y += 6) for (let x = 2; x < 64; x += 6) Fog.reveal('you', x, y, 0, 9); Fog.touch('you'); };
  allSeen();
  // the ground of each day of a week
  const river = [36, 36]; let n = 0;
  for (let d = 1; d <= 7; d++) { const ice = Sky.phase(d) === 'eclipse'; assert.strictEqual(!!World.costOn(river[0], river[1], 0, d), ice, 'day ' + d); n += ice; }
  ok(n === 3, 'three days of ice a week'); ok(Thaw.until(G().day) === 5, 'the ice comes on day 5');
  // on Easy the first week has none (`skyFirst`), and then the weeks are the same
  G().difficulty = 'easy'; ok([1, 2, 3, 4, 5, 6, 7].every((d) => !Thaw.on(d)) && Thaw.until(1) === 12 && [12, 13, 14, 19].every((d) => Thaw.on(d)), 'on Easy the ice waits a week'); G().difficulty = 'medium';
  // to the islet: only with the ice, so the way waits
  const h = me(), way = Path.find(h, 36, 32); ok(way, 'a way to the islet');
  ok(way.steps.every((s, i) => World.costOn(s.x, s.y, 0, G().day + s.day) > 0), 'every step on ground of its day'); ok(way.days >= 4, 'not before the ice: ' + way.days);
  for (let i = 1; i < way.steps.length; i++) if (way.steps[i].day > way.steps[i - 1].day) { const s = way.steps[i - 1]; for (let d = s.day; d <= way.steps[i].day; d++) assert(World.costOn(s.x, s.y, 0, G().day + d) > 0, 'he sleeps where the ground melts'); }
  done++;
  // carried ashore
  while (!Thaw.on(G().day)) Turn.endDay(); while (Thaw.on(G().day + 1)) Turn.endDay();
  const k = me(), was = count(k); Heroes.place(k, river[0], river[1]); ok(Thaw.warn(k), 'the evening warns'); Turn.endDay();
  ok(World.cost(k.x, k.y, 0) > 0, 'on dry ground'); ok(k.oil === 0 && count(k) === was, 'the oil is gone, the army is not'); ok(G().news.some((x) => /ice broke/.test(x.text)), 'the news tells it');
  // the warden: two posts, then she joins
  const O = G().objects, visit = (id, choice) => Heroes.visit(k, O[id], choice);
  ok(visit('lodge').ok && !G().heroes.some((x) => x.who === 'yrsa'), 'the task first'); ok(visit('post1').ok, 'a post'); visit('post1'); ok(G().quests.lodge.n === 1, 'the same post counts once'); visit('post2');
  const r = visit('lodge'), y = G().heroes.find((x) => x.who === 'yrsa'); ok(r.ok && y && y.side === 'you' && count(y) > 0, 'Yrsa joins ' + JSON.stringify(r)); ok(y.spells.includes('icicle') && World.cost(y.x, y.y, 0) > 0, 'with her spells, on ground');
  // the week of the villages
  ok(visit('upperSock').ask, 'the village asks'); ok(visit('upperSock', 'gold').ok && !visit('upperSock').ok, 'once a week'); ok(visit('toll1').ok && !visit('toll1').ok, 'the box is empty');
  const week = Math.ceil(G().day / 7); while (Math.ceil(G().day / 7) === week) Turn.endDay(); ok(visit('toll1').ok, 'and full on Monday');
  // the spells of the map
  k.spells.push('guidingLamp', 'beacon'); k.glow = 40; Heroes.place(k, 30, 46); k.oil = 20;
  ok(!MapSpells.can(k, 'guidingLamp', { x: 1, y: 1 }).ok, 'too far'); const lit = MapSpells.cast(k, 'guidingLamp', { x: 34, y: 50 }); ok(lit.ok, 'the lamp');
  for (const x of G().heroes) if (x !== k && x.side === 'you') Heroes.place(x, 28, 46);
  ok(MapSpells.cast(k, 'beacon').ok && k.x === 7 && k.y === 30 && k.oil === 0, 'home by Beacon'); const no = MapSpells.can(k, 'beacon'); ok(!no.ok && no.why && no.go, 'a refusal says where to go');
  // a saved game is the same game
  const s = JSON.stringify(G()); assert.strictEqual(JSON.stringify(JSON.parse(s)), s); done++;
  while (!Thaw.on(G().day)) Turn.endDay();
  const saved = JSON.stringify(G()); c.run(`Turn.newGame({ mission: 'm1', seed: 1 })`); c.run('G = JSON.parse(' + JSON.stringify(saved) + '); World.load(G.mission); World.touch()');
  ok(World.cost(river[0], river[1], 0) > 0 && World.build.phase === 'eclipse', 'a game loaded in the eclipse has its ice');
  return done + ' rules, the way to the islet takes ' + way.days + ' days and waits for the ice';
} };
