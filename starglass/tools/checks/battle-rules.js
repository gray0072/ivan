'use strict';

// Starglass — the rules of a battle: every ability and spell does what its text says, the same seed gives the same battle, a
// forecast holds the real damage, and 300 battles of random armies and random moves never reach an impossible state.
const assert = require('assert');
const L = require('../battle-lib');
const { Battle, BattleAI, Hex, UNITS, SPELLS, ABILITIES, SKILLS, BATTLE, deepCopy } = L;

const hero = (more) => Object.assign({ drill: 0, cover: 0, focus: 4, glow: 40, skills: {}, spells: Object.keys(SPELLS) }, more);
// a field with the stacks where the test wants them: [side, unit, n, q, r]; the first one is on turn
function scene(list, more = {}) {
  const army = (side) => { const a = new Array(6).fill(null); list.filter((x) => x[0] === side).forEach((x, i) => { a[i] = { u: x[1], n: x[2] }; }); return a; };
  const B = Battle.create({ att: { army: army('att'), side: 'you', hero: more.attHero }, def: { army: army('def'), side: 'regent', hero: more.defHero, castle: more.castle }, seed: more.seed || 1, phase: more.phase });
  B.obstacles = [];
  const n = { att: 0, def: 0 };
  const S = list.map((x) => { const s = Battle.byId(B, (x[0] === 'att' ? 'a' : 'd') + n[x[0]]++); s.h = Hex.i(x[3], x[4]); return s; });
  turn(B, S[0]);
  return { B, S };
}
function turn(B, s) { s.acted = false; B.active = s.id; B.lastSide = s.side; B.free = {}; }
const spell = (B, id, t) => { const ev = Battle.act(B, { t: 'spell', id, target: t.id }); assert(did(ev, 'cast'), id + ' ' + JSON.stringify(ev)); return ev; };
const did = (ev, e, what) => ev.find((x) => x.e === e && (!what || x.what === what));
const strike = (B, t, q, r) => Battle.act(B, Object.assign({ t: 'strike', target: t.id }, q === undefined ? {} : { from: { q, r } }));

const TESTS = {
  mark() {
    const { B, S: [a, d, b] } = scene([['att', 'lamplighter', 10, 1, 4], ['def', 'sealbearer', 30, 8, 4], ['att', 'clockworkRam', 5, 7, 4]]);
    const plain = Battle.range(B, b, d, 'strike').max;
    assert(did(Battle.act(B, { t: 'shoot', target: d.id }), 'marked'));
    turn(B, b);
    assert.strictEqual(Battle.range(B, b, d, 'strike').max, Math.round(plain * (1 + ABILITIES.mark.n)));
    strike(B, d); assert(!d.fx.mark, 'the mark is used up');
  },
  static() {
    const { B, S: [, d] } = scene([['att', 'stormKite', 5, 5, 4], ['def', 'sealbearer', 30, 7, 4]]), v = Battle.speed(B, d);
    strike(B, d, 6, 4); assert.strictEqual(Battle.speed(B, d), v - 2);
    const c = scene([['att', 'stormKite', 5, 5, 4], ['def', 'haltedColossus', 3, 7, 4]]);
    strike(c.B, c.S[1], 6, 4); assert.strictEqual(Battle.speed(c.B, c.S[1]), UNITS.haltedColossus.speed, 'halted');
  },
  runup() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 10, 2, 4], ['def', 'sealbearer', 30, 6, 4]]);
    assert(Battle.forecast(B, { t: 'strike', target: d.id, from: { q: 5, r: 4 } }).mods.some((m) => m[0] === 'Run-up' && m[1] === 18));
  },
  push() {
    const { B, S: [a, d] } = scene([['att', 'brassRam', 5, 5, 4], ['def', 'inkCrow', 60, 6, 4]]);
    const f = Battle.forecast(B, { t: 'strike', target: d.id }), ev = strike(B, d);
    assert(f.push && !f.answer && !did(ev, 'answered')); assert.deepStrictEqual(Hex.at(d.h), { q: 7, r: 4 });
    const w = scene([['att', 'brassRam', 5, 5, 4], ['def', 'inkCrow', 60, 6, 4], ['def', 'inkCrow', 60, 7, 4]]);
    assert(did(strike(w.B, w.S[1]), 'answered'), 'no room behind: it answers');
  },
  forecast() {
    const { B, S: [a, d, e] } = scene([['att', 'astronomer', 5, 1, 4], ['def', 'shadowFencer', 20, 11, 4], ['def', 'haltedColossus', 1, 11, 7]]);
    assert(did(Battle.act(B, { t: 'ability', id: 'forecast', target: d.id }), 'effect', 'forecast'));
    assert.strictEqual(B.active, a.id, 'does not take the turn');
    assert.deepStrictEqual(Battle.queue(B, 3).map((x) => x.id), [a.id, e.id, d.id]);
    assert(!Battle.check(B, { t: 'ability', id: 'forecast', target: e.id }).ok, 'once a battle');
  },
  glint() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 5, 5, 4], ['def', 'glassHeron', 20, 6, 4]]), x = Battle.range(B, a, d, 'strike');
    strike(B, d); assert(Math.abs(Battle.range(B, a, d, 'strike', 0, 5).max - 2 * x.max) <= 1);
  },
  prism() {
    const { B, S: [a, d, e] } = scene([['att', 'prismHeron', 5, 5, 4], ['def', 'inkCrow', 50, 6, 4], ['def', 'inkCrow', 50, 7, 4]]);
    assert.strictEqual(Battle.forecast(B, { t: 'strike', target: d.id }).also.id, e.id);
    strike(B, d); assert(e.n < 50);
  },
  swing() {
    const { B, S: [a, d] } = scene([['att', 'pendulumGuard', 5, 5, 4], ['def', 'sealbearer', 50, 6, 4]]);
    B.round = 1; const odd = Battle.range(B, a, d, 'strike').max, taken = Battle.range(B, d, a, 'strike').max;
    B.round = 2; assert(Math.abs(odd / Battle.range(B, a, d, 'strike').max - 1.4) < 0.02); assert(Math.abs(Battle.range(B, d, a, 'strike').max / taken - 0.6) < 0.02);
  },
  swingPick() {
    const { B, S: [a, d] } = scene([['att', 'greatPendulum', 5, 5, 4], ['def', 'sealbearer', 50, 6, 4]]);
    Battle.act(B, { t: 'ability', id: 'swingPick', mode: 'guard' }); assert.strictEqual(Battle.swing(B, a), 'guard'); assert.strictEqual(B.active, a.id);
    assert(!Battle.check(B, { t: 'ability', id: 'swingPick', mode: 'strike' }).ok);
  },
  song() {
    const { B, S: [w, a] } = scene([['att', 'skyWhale', 1, 4, 4], ['att', 'clockworkRam', 5, 5, 4], ['def', 'inkCrow', 5, 12, 0]]);
    assert.strictEqual(Battle.spirit(B, a), 1); a.h = Hex.i(9, 4); assert.strictEqual(Battle.spirit(B, a), 0);
  },
  auroraMend() {
    const { B, S: [w, a] } = scene([['att', 'auroraWhale', 2, 4, 4], ['att', 'clockworkRam', 20, 5, 6], ['def', 'inkCrow', 5, 12, 0]]);
    a.n = 10; Battle.act(B, { t: 'ability', id: 'auroraMend', target: a.id }); assert.strictEqual(a.n, 10 + Math.ceil(ABILITIES.auroraMend.n * 2 / UNITS.clockworkRam.hp));
  },
  blot() {
    const { B, S: [, d] } = scene([['att', 'inkCrow', 5, 5, 4], ['def', 'pendulumGuard', 20, 6, 4]]), v = Battle.attack(B, d);
    strike(B, d); assert.strictEqual(Battle.attack(B, d), v - 1);
  },
  seal() {
    const { B, S: [a, d, b] } = scene([['att', 'sealbearer', 5, 5, 4], ['def', 'inkCrow', 50, 6, 4], ['att', 'clockworkRam', 5, 7, 4]]);
    assert(!did(strike(B, d), 'answered')); turn(B, b); assert(!did(strike(B, d), 'answered'));
  },
  stepBack() {
    const { B, S: [a, d] } = scene([['att', 'shadowFencer', 9, 3, 4], ['def', 'inkCrow', 50, 7, 4]]), ev = strike(B, d, 6, 4);
    assert(did(ev, 'answered')); assert.strictEqual(a.h, Hex.i(3, 4));
    const c = scene([['att', 'shadowFencer', 9, 3, 4], ['def', 'stargazer', 50, 7, 4]]); strike(c.B, c.S[1], 6, 4); assert.strictEqual(c.S[0].h, Hex.i(6, 4), 'it stays beside a shooter');
  },
  tithe() {
    const { B, S: [a, d] } = scene([['att', 'greyAuditor', 9, 3, 4], ['def', 'inkCrow', 90, 9, 4]], { defHero: hero({ glow: 9 }) });
    Battle.act(B, { t: 'shoot', target: d.id }); assert.strictEqual(B.sides.def.glow, 9 - 2);
  },
  eclipse() {
    const dmg = (phase) => { const { B, S: [a, d] } = scene([['att', 'eclipseKnight', 9, 5, 4], ['def', 'pendulumGuard', 9, 6, 4]], { phase }); return Battle.range(B, a, d, 'strike').max; };
    assert(dmg('eclipse') > dmg('dusk') * 1.3);
  },
  halted() {
    const { B, S: [a, d] } = scene([['att', 'brassRam', 5, 5, 4], ['def', 'haltedColossus', 9, 6, 4]], { attHero: hero() });
    assert(!Battle.forecast(B, { t: 'strike', target: d.id }).push); assert(!Battle.check(B, { t: 'spell', id: 'rime', target: d.id }).ok);
  },
  thorns() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'hedgehog', 60, 6, 4]]), f = Battle.forecast(B, { t: 'strike', target: d.id }), ev = strike(B, d);
    const x = did(ev, 'struck'), z = did(ev, 'effect', 'thorns'); assert.strictEqual(z.dmg, Math.round(x.dmg * ABILITIES.thorns.n)); assert(z.dmg >= f.thorns.min && z.dmg <= f.thorns.max);
    const c = scene([['att', 'stargazer', 9, 2, 4], ['def', 'hedgehog', 60, 8, 4]]); assert(!did(Battle.act(c.B, { t: 'shoot', target: c.S[1].id }), 'effect', 'thorns'), 'a shot is not pricked');
  },
  burn() {
    const { B, S: [a, d] } = scene([['att', 'newt', 20, 5, 4], ['def', 'pendulumGuard', 9, 6, 4]]), x = did(strike(B, d), 'struck'), ticks = [];
    for (let k = 0; k < 14; k++) for (const e of Battle.act(B, { t: 'defend' })) if (e.what === 'burn') ticks.push(e.dmg);
    assert.deepStrictEqual(ticks, [1, 1].map(() => Math.round(x.dmg * ABILITIES.burn.n)), 'two rounds, no more');
  },
  hollow() {
    const { B, S: [a, m, d] } = scene([['att', 'stargazer', 9, 2, 4], ['def', 'moth', 60, 8, 4], ['def', 'paperKite', 60, 8, 6]], { castle: { walls: 1 } });
    const by = (t) => Battle.range(B, a, t, 'shoot').mods.some((x) => x[0] === 'Hollow' && x[1] === -30); assert(by(m) && !by(d)); assert(Battle.reach(B, m).d[Hex.i(11, 5)] > 0);
  },
  // the Rootfolk (session 3a)
  snag() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'briarHedgehog', 60, 6, 4]]), v = Battle.speed(B, a);
    strike(B, d); assert.strictEqual(Battle.speed(B, a), v - ABILITIES.snag.n);
    const c = scene([['att', 'haltedColossus', 2, 5, 4], ['def', 'briarHedgehog', 60, 6, 4]]); strike(c.B, c.S[1]); assert.strictEqual(Battle.speed(c.B, c.S[0]), UNITS.haltedColossus.speed, 'halted');
  },
  bound() {
    // a row of stacks from edge to edge: who walks stays before it, the runner jumps, a standing wall stops both
    const row = [['att', 'antlerRunner', 9, 3, 4], ...[0, 2, 4, 6, 8].map((r) => ['def', 'inkCrow', 9, 5, r])], { B, S: [a] } = scene(row);
    B.obstacles = [1, 3, 5, 7].map((r) => ({ h: Hex.i(5, r), k: 0 }));
    const R = Battle.reach(B, a); assert(R.d[Hex.i(8, 4)] === 5, 'over the row'); assert.strictEqual(R.d[Hex.i(5, 4)], -1, 'no landing on a stack'); assert.strictEqual(R.d[Hex.i(5, 3)], -1, 'nor on a stone');
    const p = Battle.pathTo(R, Hex.i(8, 4)); assert(p.length === 6 && p.every((h, i) => !i || Hex.dist(h, p[i - 1]) === 1), 'step by step');
    a.u = 'shadowFencer'; assert.strictEqual(Battle.reach(B, a, 9).d[Hex.i(8, 4)], -1, 'nobody walks through');
    const c = scene([['att', 'antlerRunner', 9, 7, 2], ['def', 'inkCrow', 9, 12, 4]], { castle: { walls: 1 } }); assert.strictEqual(Battle.reach(c.B, c.S[0], 9).d[Hex.i(11, 2)], -1, 'the wall stops it');
  },
  unasked() {
    const { B, S: [a, d] } = scene([['att', 'antlerHerald', 9, 5, 4], ['def', 'sealbearer', 90, 6, 4]]), hit = { t: 'strike', target: d.id };
    assert(!Battle.forecast(B, hit).answer); assert(!did(strike(B, d), 'answered')); turn(B, a); d.answered = false; assert(Battle.forecast(B, hit).answer); assert(did(strike(B, d), 'answered'), 'the second one is');
  },
  sap() {
    const { B, S: [a] } = scene([['att', 'oakback', 10, 3, 4], ['def', 'inkCrow', 9, 12, 0]]), r = B.round; a.n = 7; a.hp = 5; const v = Battle.totalHp(a); let ev = [];
    for (let k = 0; B.round === r && k < 9; k++) ev = Battle.act(B, { t: 'defend' });
    assert.strictEqual(Battle.totalHp(a), v + 7 * ABILITIES.sap.n); assert(did(ev, 'effect', 'mend')); a.n = 10; a.hp = Battle.maxHp(a); const s = B.round; for (let k = 0; B.round === s && k < 9; k++) Battle.act(B, { t: 'defend' }); assert.strictEqual(a.n, 10, 'never more than came');
  },
  shade() {
    const { B, S: [a, b, c] } = scene([['att', 'councilOakback', 4, 3, 4], ['att', 'clockworkRam', 10, 4, 4], ['att', 'clockworkRam', 10, 8, 8], ['def', 'inkCrow', 9, 12, 0]]), r = B.round; b.n = c.n = 6; b.hp = c.hp = 3;
    for (let k = 0; B.round === r && k < 9; k++) Battle.act(B, { t: 'defend' });
    assert.strictEqual(b.hp, Math.min(Battle.maxHp(b), 3 + 4 * ABILITIES.shade.n)); assert(b.n === 6 && c.hp === 3, 'nobody is woken, nobody far off is mended');
  },
  // the Cinderwrights (session 7a)
  embers() {
    const { B, S: [a, d] } = scene([['att', 'kilnNewt', 20, 5, 4], ['def', 'haltedColossus', 9, 6, 4]]), ev = strike(B, d), dmg = did(ev, 'struck').dmg; assert(d.fx.burn, 'it burns'); assert.strictEqual(d.fx.burn.n, Math.round(dmg * ABILITIES.embers.n)); assert(d.fx.burn.until === B.round + ABILITIES.embers.rounds && a.n);
  },
  gust() {
    const line = [['att', 'bellowsman', 20, 2, 4], ['def', 'sealbearer', 60, 7, 4], ['def', 'inkCrow', 60, 8, 4], ['def', 'inkCrow', 60, 10, 4]], { B, S: [a, d, e, far] } = scene(line), f = Battle.forecast(B, { t: 'shoot', target: d.id }), ev = Battle.act(B, { t: 'shoot', target: d.id }), y = ev.find((x) => x.through);
    assert(f.also && f.also.id === e.id, 'the forecast names who stands behind'); assert(y && y.target === e.id && y.dmg >= f.also.min && y.dmg <= f.also.max && e.n < 60, 'and it is so'); assert(far.n === 60 && a.shots === UNITS.bellowsman.shots - 1, 'one breath, one stack behind');
    const own = scene([['att', 'bellowsman', 20, 2, 4], ['def', 'sealbearer', 60, 7, 4], ['att', 'clockworkRam', 9, 8, 4]]); assert(!Battle.forecast(own.B, { t: 'shoot', target: own.S[1].id }).also, 'never a friend');
  },
  stoke() {
    const { B, S: [a, d] } = scene([['att', 'stoker', 9, 2, 4], ['def', 'sealbearer', 90, 8, 4]]), plain = Battle.range(B, a, d, 'shoot').max; d.fx.burn = { n: 1, until: 9 }; assert.strictEqual(Battle.range(B, a, d, 'shoot').max, Math.round(plain * (1 + ABILITIES.stoke.n)));
  },
  crust() {
    const { B, S: [a, d] } = scene([['att', 'sealbearer', 90, 5, 4], ['def', 'slagOx', 40, 6, 4]]), v = Battle.defence(B, d);
    for (let k = 1; k <= ABILITIES.crust.max + 2; k++) { strike(B, d); assert.strictEqual(Battle.defence(B, d) - v, Math.min(k, ABILITIES.crust.max), 'harder with each blow, up to a point'); a.n = 90; a.hp = Battle.maxHp(a); turn(B, a); d.answered = false; }
  },
  hotShell() {
    const { B, S: [a, d] } = scene([['att', 'sealbearer', 60, 5, 4], ['def', 'crucibleOx', 5, 6, 4]]); strike(B, d); assert(a.fx.burn && a.fx.burn.n > 0, 'whoever strikes it by hand burns');
    const c = scene([['att', 'lamplighter', 60, 2, 4], ['def', 'crucibleOx', 5, 8, 4]]); Battle.act(c.B, { t: 'shoot', target: c.S[1].id }); assert(!c.S[0].fx.burn, 'not who shoots');
  },
  // the Echofolk (session 4a)
  dust() {
    const { B, S: [a, d] } = scene([['att', 'choirMoth', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4]]), plain = Battle.range(B, d, a, 'strike').max;
    strike(B, d); assert(d.fx.dust); assert(Math.abs(Battle.range(B, d, a, 'strike').max / (plain * d.n / 60) - 1 + ABILITIES.dust.n) < 0.03, 'less with the next strike');
    const c = scene([['att', 'choirMoth', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4]]); strike(c.B, c.S[1]); c.S[0].answered = true; turn(c.B, c.S[1]); strike(c.B, c.S[0]); assert(!c.S[1].fx.dust, 'used up');
  },
  freeze() {
    const { B, S: [a, d] } = scene([['att', 'iceAngler', 9, 5, 4], ['def', 'sealbearer', 60, 6, 4]]); strike(B, d); assert(d.fx.frost);
    turn(B, d); const w = Battle.check(B, { t: 'move', to: { q: 8, r: 4 } }); assert(!w.ok && /Frozen/.test(w.why)); assert(Battle.check(B, { t: 'strike', target: a.id }).ok, 'it may still strike');
    const until = d.fx.frost.until; for (let k = 0; k < 20 && B.round <= until; k++) Battle.act(B, { t: 'defend' }); assert(!d.fx.frost, 'and thaws');
    const c = scene([['att', 'iceAngler', 9, 5, 4], ['def', 'haltedColossus', 4, 6, 4]]); strike(c.B, c.S[1]); assert(!c.S[1].fx.frost, 'halted');
  },
  brittle() {
    const { B, S: [a, d, b] } = scene([['att', 'deepAngler', 9, 5, 4], ['def', 'sealbearer', 90, 6, 4], ['att', 'clockworkRam', 9, 6, 5]]), plain = Battle.range(B, b, d, 'strike').max;
    strike(B, d); assert.strictEqual(Battle.range(B, b, d, 'strike').max, Math.round(plain * (1 + ABILITIES.brittle.n)));
  },
  reflect() {
    const { B, S: [a, d, e] } = scene([['att', 'mirrorStag', 9, 5, 4], ['def', 'sealbearer', 90, 6, 4], ['def', 'inkCrow', 90, 4, 4]]), f = Battle.forecast(B, { t: 'strike', target: d.id });
    assert(!f.answer, 'the seal is on its hoof already'); const ev = strike(B, d); assert(did(ev, 'effect', 'copy') && !did(ev, 'answered') && Battle.has(a, 'seal') && Battle.has(a, 'reflect'));
    turn(B, e); strike(B, a); assert(Battle.has(a, 'blot') && !Battle.has(a, 'seal'), 'struck by another it is another');
    const c = scene([['att', 'mirrorStag', 9, 5, 4], ['def', 'astronomer', 9, 6, 4]]); strike(c.B, c.S[1]); assert(!Battle.has(c.S[0], 'forecast'), 'nothing that is used by hand');
  },
  foreseen() {
    const { B, S: [a] } = scene([['att', 'secondStag', 9, 5, 4], ['def', 'sealbearer', 5, 8, 4], ['def', 'hedgehog', 200, 9, 4]]); assert(Battle.has(a, 'thorns') && !Battle.has(a, 'seal')); assert(B.stage === 'fight');
  },
  traits() {
    const of = (trait) => scene([['att', 'clockworkRam', 9, 5, 4], ['def', 'inkCrow', 60, 6, 4]], { attHero: hero({ trait, spirit: 1 }) });
    let x = of({ k: 'unitSpeed', tier: 3, n: 1 }); assert.strictEqual(Battle.speed(x.B, x.S[0]), UNITS.clockworkRam.speed + 1); assert.strictEqual(Battle.spirit(x.B, x.S[0]), 1);
    const plain = Battle.range(x.B, x.S[0], x.S[1], 'strike').max; x = of({ k: 'unitHit', tier: 3, pct: 15 }); assert(Math.abs(Battle.range(x.B, x.S[0], x.S[1], 'strike').max / plain - 1.15) < 0.02);
    const rime = Battle.spellPower(x.B, 'att', 'rime'); x = of({ k: 'school', school: 'frost', pct: 50 }); assert(Battle.spellPower(x.B, 'att', 'rime') > rime);
  },
  spells() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 20, 7, 4]], { attHero: hero() });
    const cast = (id, t) => { B.sides.att.cast = 0; const g = B.sides.att.glow, ev = Battle.act(B, { t: 'spell', id, target: t.id }); assert(did(ev, 'cast'), id + ' ' + JSON.stringify(ev)); assert.strictEqual(B.sides.att.glow, g - SPELLS[id].glow); assert.strictEqual(B.active, a.id); };
    let v = Battle.totalHp(d); cast('kindle', d); assert.strictEqual(Battle.totalHp(d), v - Battle.spellPower(B, 'att', 'kindle'));
    v = Battle.speed(B, d); cast('rime', d); assert.strictEqual(Battle.speed(B, d), v - 3);
    v = Battle.speed(B, a); cast('windUp', a); assert.strictEqual(Battle.speed(B, a), v + 3);
    v = Battle.spirit(B, d); cast('whisper', d); assert.strictEqual(Battle.spirit(B, d), v - 3);
    cast('lensWard', a); const w = Battle.totalHp(a); turn(B, d); d.fx = {}; strike(B, a, 6, 4); assert(Battle.totalHp(a) >= w - 60);
    turn(B, a); a.n = 5; cast('mend', a); assert(a.n > 5);
    assert(!Battle.check(B, { t: 'spell', id: 'kindle', target: d.id }).ok, 'one a round');
  },
  // the number in a skill's text is the number the battle reckons with, and a hero's page says the same one
  skillTexts() {
    for (const step of [1, 2, 3]) {
      const of = (k) => SKILLS[k].by[step - 1], near = (a, b, what) => assert(Math.abs(a - b) < 0.012, what + ' step ' + step + ': the text says ' + b.toFixed(2) + ', the battle does ' + a.toFixed(3));
      const pair = (skill, side) => { const m = scene([['att', 'stargazer', 900, 3, 4], ['def', 'sealbearer', 900, 8, 4]], { [side]: hero({ skills: skill ? { [skill]: step } : {} }) }); return { ...m, hit: Battle.range(m.B, m.S[0], m.S[1], 'shoot').max }; };
      near(pair('archery', 'attHero').hit / pair(null, 'attHero').hit - 1, of('archery') / 100, 'Archery');
      near(1 - pair('shieldwork', 'defHero').hit / pair(null, 'defHero').hit, of('shieldwork') / 100, 'Shieldwork');
      for (const k in SKILLS) if (SKILLS[k].school) {
        const id = Object.keys(SPELLS).find((s) => SPELLS[s].school === SKILLS[k].school && !SPELLS[s].map && SPELLS[s].base * 100 > 900 && !SPELLS[s].most), x = pair(k, 'attHero').B, y = pair(null, 'attHero').B;
        if (id) near(Battle.spellPower(x, 'att', id) / Battle.spellPower(y, 'att', id) - 1, of(k) / 100, k);
        const any = Object.keys(SPELLS).find((s) => SPELLS[s].school === SKILLS[k].school && !SPELLS[s].map);
        assert.strictEqual(Battle.glowCost(y, 'att', any) - Battle.glowCost(x, 'att', any), step, k + ': the glow a spell costs less');
      }
      const turret = (skills) => { let v = 0; for (let seed = 1; seed <= 30; seed++) { const B = scene([['att', 'skyWhale', 90, 2, 4], ['def', 'sealbearer', 90, 12, 4]], { castle: { walls: 3 }, attHero: hero({ skills }), seed }).B; for (let n = 0; n < 12 && B.round < 2; n++) for (const e of Battle.act(B, { t: 'defend' })) if (e.e === 'turret') v += e.dmg; } return v; };
      const less = 1 - turret({ sieges: step }) / turret({});
      assert(Math.abs(less - of('sieges') / 100) < 0.05, 'Sieges step ' + step + ': turrets hit ' + Math.round(less * 100) + ' % less, the text says ' + of('sieges'));
    }
  },
  // the spells of steps 1 and 2 (sim/spells/): each has a test of its own name
  icicle() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 9, 4]], { attHero: hero() }), p = Battle.spellPower(B, 'att', 'icicle');
    assert.strictEqual(Battle.forecast(B, { t: 'spell', id: 'icicle', target: d.id }).min, p); d.fx.rime = { n: 1, until: 9 };
    const v = Battle.totalHp(d); spell(B, 'icicle', d); assert.strictEqual(Battle.totalHp(d), v - Math.round(p * 1.5), 'a slowed stack takes half more');
  },
  glacierShield() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4]], { attHero: hero() }), was = Battle.range(B, d, a, 'strike').max, v = Battle.speed(B, a), p = Battle.spellPower(B, 'att', 'glacierShield');
    spell(B, 'glacierShield', a); assert.strictEqual(Battle.speed(B, a), v - 1); assert(Math.abs(Battle.range(B, d, a, 'strike').max / was - (1 - p / 100)) < 0.03);
    B.sides.att.focus = 99; assert.strictEqual(Battle.spellPower(B, 'att', 'glacierShield'), SPELLS.glacierShield.most, 'never above its most');
  },
  blackIce() {
    const { B, S: [a, d, e] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4], ['def', 'inkCrow', 9, 9, 4]], { attHero: hero({ focus: 9 }) }), f = Battle.forecast(B, { t: 'spell', id: 'blackIce', target: d.id });
    const ev = spell(B, 'blackIce', d); assert.strictEqual(d.h, Hex.i(8, 4), 'it stops at the next stack'); assert(f.n === 2 && did(ev, 'moved').pushed);
    B.sides.att.cast = 0; assert.strictEqual(Battle.check(B, { t: 'spell', id: 'blackIce', target: d.id }).why, 'There is no room behind it to slide.');
  },
  loosenBolts() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4]], { attHero: hero() }), v = Battle.defence(B, d);
    spell(B, 'loosenBolts', d); assert.strictEqual(Battle.defence(B, d), v - Battle.spellPower(B, 'att', 'loosenBolts'));
  },
  overwind() {
    const { B, S: [a] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4]], { attHero: hero() }), v = Battle.attack(B, a), w = Battle.defence(B, a), p = Battle.spellPower(B, 'att', 'overwind');
    spell(B, 'overwind', a); assert.strictEqual(Battle.attack(B, a), v + p); assert.strictEqual(Battle.defence(B, a), Math.max(0, w - Math.round(p / 2)));
  },
  grapple() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'stargazer', 60, 12, 4]], { attHero: hero() }), p = Battle.spellPower(B, 'att', 'grapple');
    spell(B, 'grapple', d); assert.strictEqual(d.h, Hex.i(12 - p, 4)); const c = scene([['att', 'clockworkRam', 5, 5, 4], ['def', 'haltedColossus', 9, 9, 4]], { attHero: hero() }); assert(!Battle.check(c.B, { t: 'spell', id: 'grapple', target: c.S[1].id }).ok, 'halted');
  },
  mirrorWound() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 6, 4]], { attHero: hero(), defHero: hero() }); spell(B, 'mirrorWound', a); turn(B, d);
    const f = Battle.forecast(B, { t: 'strike', target: a.id }), v = Battle.totalHp(a), ev = strike(B, a), x = did(ev, 'effect', 'mirrored'), k = Battle.spellPower(B, 'att', 'mirrorWound') / 100, y = did(ev, 'struck');
    assert.strictEqual(x.id, d.id); assert.strictEqual(x.dmg, Math.max(1, Math.round(Math.min(v, y.dmg) * k))); assert(x.dmg >= f.mirror.min && x.dmg <= f.mirror.max);
  },
  hush() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 20, 5, 4], ['def', 'sealbearer', 60, 9, 4]], { attHero: hero(), defHero: hero() }); B.round = 3; B.sides.att.cast = 0;
    spell(B, 'hush', d); turn(B, d); const no = () => !Battle.check(B, { t: 'spell', id: 'kindle', target: a.id }).ok; assert(no()); B.round = 4; assert(no()); B.round = 5; assert(!no(), 'two rounds, no more');
    const c = scene([['att', 'clockworkRam', 5, 5, 4], ['def', 'inkCrow', 9, 9, 4]], { attHero: hero() }); assert(!Battle.check(c.B, { t: 'spell', id: 'hush', target: c.S[1].id }).ok, 'no hero, nobody to hush');
  },
  sleep() {
    const set = () => scene([['att', 'clockworkRam', 5, 5, 4], ['def', 'sealbearer', 8, 6, 4], ['def', 'inkCrow', 99, 12, 0]], { attHero: hero() }), { B, S: [a, d, e] } = set();
    assert(!Battle.check(B, { t: 'spell', id: 'sleep', target: e.id }).ok, 'too big'); spell(B, 'sleep', d); assert(!did(strike(B, d), 'answered'), 'a sleeper does not answer'); assert(!d.n || !d.fx.sleep, 'a blow wakes it');
    const c = set(); spell(c.B, 'sleep', c.S[1]); let ev = []; for (let k = 0; k < 4 && !did(ev, 'effect', 'asleep'); k++) ev = Battle.act(c.B, { t: 'defend' }); assert.strictEqual(did(ev, 'effect', 'asleep').id, c.S[1].id); assert(!c.S[1].fx.sleep);
  },
  mapOnly() {
    const { B } = scene([['att', 'clockworkRam', 5, 5, 4], ['def', 'inkCrow', 9, 9, 4]], { attHero: hero() }); for (const id in SPELLS) assert.strictEqual(B.sides.att.spells.includes(id), !SPELLS[id].map, id);
  },
  shooting() {
    const { B, S: [a, d, e] } = scene([['att', 'stargazer', 10, 1, 4], ['def', 'sealbearer', 90, 12, 4], ['def', 'sealbearer', 90, 6, 4]]);
    const far = Battle.range(B, a, d, 'shoot').max, near = Battle.range(B, a, e, 'shoot').max; assert(Math.abs(near / far - 2) < 0.05);
    e.h = Hex.i(2, 4); assert(!Battle.check(B, { t: 'shoot', target: d.id }).ok, 'an enemy beside');
  },
  order() {
    const { B, S: [a, d, e] } = scene([['att', 'paperKite', 5, 1, 4], ['def', 'duskPage', 5, 11, 4], ['att', 'clockworkRam', 5, 1, 6]]);
    Battle.act(B, { t: 'wait' }); assert.strictEqual(B.active, d.id); assert.deepStrictEqual(Battle.queue(B, 3).map((x) => x.id), [d.id, e.id, a.id]);
  },
  siege() {
    const { B, S: [a, d] } = scene([['att', 'clockworkRam', 5, 8, 4], ['def', 'sealbearer', 9, 11, 6], ['att', 'paperKite', 5, 7, 2]], { castle: { walls: 1 } });
    assert.strictEqual(Battle.reach(B, a, 9).d[Hex.i(10, 5)], -1, 'the wall stops who walks'); assert(Battle.reach(B, B.stacks[1], 9).d[Hex.i(10, 5)] > 0, 'not who flies');
    assert(Battle.reach(B, d, 9).d[Hex.i(8, 3)] > 0, 'the gate opens for the defender');
    let k = 0; while (B.castle.gate > 0 && k++ < 200) Battle.act(B, { t: 'defend' });
    assert(B.castle.gate === 0 && !B.result); assert(Battle.reach(B, a, 9).d[Hex.i(10, 5)] > 0, 'the gate is broken');
  },
  deploy() {
    const B = Battle.create({ att: { army: L.one('clockworkRam', 3000, 2), side: 'you', hero: hero({ skills: { tactics: 2 } }) }, def: { army: L.one('duskPage', 3000, 2), side: 'regent' }, seed: 4 });
    assert.strictEqual(B.stage, 'deploy'); const a = Battle.actions(B).find((x) => x.t === 'deploy' && x.to.q === 3);
    assert(a); Battle.act(B, a); assert.strictEqual(Hex.at(Battle.byId(B, a.id).h).q, 3); Battle.act(B, { t: 'ready' }); assert(Battle.active(B));
  },
  retreat() {
    const { B } = scene([['att', 'clockworkRam', 5, 5, 4], ['def', 'sealbearer', 9, 10, 4]]);
    Battle.act(B, { t: 'retreat' }); assert(B.result.winner === 'def' && B.result.fled === 'att' && B.result.left.att.every((x) => !x));
  }
};

function sound(B, where) {
  const used = new Set();
  for (const s of B.stacks) {
    assert(Number.isInteger(s.n) && s.n >= 0 && s.n <= s.n0 && s.shots >= 0, where + ' count ' + JSON.stringify(s));
    if (!s.n) continue;
    assert(s.hp > 0 && s.hp <= Battle.maxHp(s), where + ' health ' + JSON.stringify(s));
    for (const c of Battle.cells(s)) { assert(c >= 0 && c < Hex.N && !used.has(c), where + ' place ' + JSON.stringify(s)); used.add(c); }
  }
  for (const o of B.obstacles) assert(!used.has(o.h), where + ' stands in an obstacle');
  for (const p of ['att', 'def']) assert(B.sides[p].glow >= 0, where + ' glow');
  JSON.parse(JSON.stringify(B));
}
function random(n) {
  const r = L.rng(2024), ids = Object.keys(UNITS), phases = ['dusk', 'dawn', 'noon', 'eclipse'];
  let steps = 0;
  for (let i = 0; i < n; i++) {
    const gold = 1000 + r() * 15000, h = () => hero({ glow: 30, drill: Math.floor(r() * 5), skills: { tactics: Math.floor(r() * 3), sieges: Math.floor(r() * 3), archery: 1 } });
    const spec = { att: { army: L.mixed(r, gold, ids), side: 'you', hero: h(), siege: { rammer: i & 1, cannon: i & 2 } }, def: { army: L.mixed(r, gold, ids), side: 'regent', hero: h(), castle: i % 3 ? null : { walls: 1 + i % 3 } }, seed: i + 1, phase: phases[i % 4] };
    const B = Battle.create(spec), history = [];
    for (let k = 0; !B.result && k < 3000; k++) {
      const list = Battle.actions(B), hits = list.filter((x) => x.t === 'strike' || x.t === 'shoot');
      const a = hits.length && r() < 0.5 ? hits[Math.floor(r() * hits.length)] : list[Math.floor(r() * list.length)], f = a.t === 'strike' || a.t === 'shoot' ? Battle.forecast(B, a) : null;
      const ev = Battle.act(B, a); history.push(a); steps++;
      assert(!did(ev, 'refused'), 'refused ' + JSON.stringify(a));
      if (f) {
        const x = ev.find((y) => y.e === 'struck' || y.e === 'shot'), z = did(ev, 'answered');
        assert(x.dmg >= f.min && x.dmg <= f.max && x.fell >= f.fallMin && x.fell <= f.fallMax, 'the forecast ' + JSON.stringify([f, x]));
        assert(!z || (f.answer && z.dmg >= f.answer.min && z.dmg <= f.answer.max), 'the answer ' + JSON.stringify([f.answer, z]));
      }
      sound(B, 'battle ' + i + ' step ' + k + ' ' + JSON.stringify(a));
    }
    assert(B.result, 'battle ' + i + ' has no end');
    if (i % 10 === 0) { const C = Battle.create(spec); for (const a of history) Battle.act(C, a); assert.deepStrictEqual(C, B, 'the same seed, another battle'); }
  }
  return steps;
}
module.exports = { name: 'battle-rules', run() {
  for (const k in TESTS) try { TESTS[k](); } catch (e) { e.message = k + ': ' + e.message; throw e; }
  for (const id of Object.keys(ABILITIES)) if (!TESTS[id] && id !== 'brightMark') throw new Error('no test of ' + id);
  for (const id in SPELLS) if (!SPELLS[id].map && !TESTS[id] && !['kindle', 'mend', 'lensWard', 'rime', 'windUp', 'whisper'].includes(id)) throw new Error('no test of the spell ' + id);
  const spec = () => ({ att: { army: L.one('stargazer', 5000, 3), side: 'you', hero: hero() }, def: { army: L.one('eclipseKnight', 5000, 3), side: 'regent', hero: hero() }, seed: 9 });
  assert.deepStrictEqual(Battle.auto(Battle.create(spec())), Battle.auto(Battle.create(spec())));
  const steps = random(300);
  return Object.keys(TESTS).length + ' rules, 300 random battles, ' + steps + ' actions';
} };
