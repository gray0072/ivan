'use strict';

// Starglass — ui/sounds.js without a screen: every event of the game asks for the sound it should (and the Regent's own business for none),
// every creature has a blow, every shooter a shot, every id exists, and every effect is used by somebody.
const fs = require('fs'), path = require('path'), load = require('../sim-load');
module.exports = { name: 'sounds-events', async run() {
  const ctx = load(), must = (ok, text) => { if (!ok) throw new Error(text); }, src = (f) => fs.readFileSync(path.join(load.root, f), 'utf8'), asked = [];
  // timers run at once, in order: the check looks at what is asked for, not when
  const late = []; ctx.setTimeout = (fn) => late.push(fn); ctx.clearTimeout = () => {};
  ctx.sink = (id) => { asked.push(id); return true; };
  ctx.run('var AudioEngine = { play: (id) => sink(id), music() {} };');
  ctx.run(src('core/instruments.js') + src('core/effects.js') + src('ui/sounds.js') + src('data/sounds-m7.js'));
  const { EFFECTS, UNITS, UNIT_SOUND, RESOURCES, SPELLS, SCHOOLS, GameEvents } = ctx.run('({ EFFECTS, UNITS, UNIT_SOUND, RESOURCES, SPELLS, SCHOOLS, GameEvents })');
  ctx.run("Turn.newGame({ mission: 'm1', difficulty: 'medium', seed: 5 })");
  const me = ctx.run("G.heroes.find((h) => h.side === 'you')"), foe = ctx.run("G.heroes.find((h) => h.side === 'regent')"), castle = ctx.run("G.castles.find((c) => c.side === 'you').id");
  const used = new Set();
  const flush = () => { while (late.length) late.shift()(); asked.forEach((id) => { used.add(id); must(EFFECTS[id], 'no effect ' + id); }); return asked.splice(0); };
  flush();
  const expect = (want, ...events) => { for (const [t, d] of events) GameEvents.emit(t, d); const got = flush().join(' '); must(want instanceof RegExp ? want.test(got) : got === want, JSON.stringify(events[0]) + ' → "' + got + '", expected ' + want); };
  const at = { x: me.x, y: me.y, l: me.l };
  expect(/^step\w*$/, ['moved', { hero: me.id, ...at }]);
  if (foe) expect('', ['moved', { hero: foe.id, ...at }]);
  for (const r of RESOURCES) expect('take-' + r, ['picked', { id: 'p', t: 'pile', res: r }], ['visited', { id: 'p', t: 'pile', side: 'you' }]);
  expect('', ['picked', { id: 'p', t: 'pile', res: 'gold' }], ['visited', { id: 'p', t: 'pile', side: 'regent' }]);
  for (const t of ['shrine', 'well', 'sign', 'tower', 'keeper', 'workshop', 'dwelling', 'camp', 'mill', 'chest', 'artifact']) expect(/^\S+$/, ['visited', { id: 'q', t, side: 'you' }]);
  for (const [t, a, b] of [['castle', 'castleLit', 'castleLost'], ['mine', 'working', 'workingLost']]) {
    expect(a, ['captured', { t, side: 'you', from: 'regent' }]); expect(b, ['captured', { t, side: 'regent', from: 'you' }]); expect('', ['captured', { t, side: 'regent', from: null }]);
  }
  expect('build', ['built', { side: 'you' }]); expect('', ['built', { side: 'regent' }]);
  expect('hire', ['hired', { side: 'you', unit: 'lamplighter', n: 12 }]); expect('hero', ['hired', { side: 'you', hero: me.id }]); expect('', ['hired', { side: 'regent', n: 3 }]);
  expect('level', ['levelUp', { hero: me.id }]); expect('quest', ['quest', {}]); expect('iceBreak', ['linkDone', { kind: 'thaw' }]);
  expect('opens', ['linkDone', { id: 'dam' }]); expect('linkSeen', ['linkSeen', { id: 'dam' }]); expect('goDown', ['crossed', { side: 'you', l: 1 }]); expect('goUp', ['crossed', { side: 'you', l: 0 }]); expect('', ['crossed', { side: 'regent', l: 1 }]);
  expect('day', ['dayEnd', { day: 3 }]); expect('week', ['dayEnd', { day: 8 }], ['weekStart', { week: 2 }]);
  expect('paper', ['planNews', { kind: 'regent' }]); expect('hisTurn', ['hisTurn', {}]); expect('refuse', ['toast', { kind: 'no' }]); expect('', ['toast', { kind: 'good' }]);
  // the wood: one sound for a change of a grove, none for the lines of news about it; news alone rustles
  for (const [state, want] of [['notice', 'nailed'], ['felled', 'treeFalls'], ['young', 'planted'], ['stands', 'grown']]) expect(want, ['planNews', { kind: 'treaty' }], ['treaty', { id: 'g', state }], ['planNews', { kind: 'treaty' }]);
  { const real = Date.now; ctx.run('Date.now = () => ' + (real() + 5000)); expect('paper', ['planNews', { kind: 'treaty' }]); ctx.run('Date.now = () => ' + (real() + 10000)); }
  expect('lampOut', ['mapSpell', { hero: me.id, spell: 'guidingLamp' }]); expect('homeward', ['mapSpell', { hero: me.id, spell: 'beacon' }]); if (foe) expect('', ['mapSpell', { hero: foe.id, spell: 'beacon' }]);
  for (const t of ['post', 'village', 'toll', 'council', 'rootway', 'page', 'twin']) expect(/^\S+$/, ['visited', { id: 'q', t, side: 'you' }]);
  const fight = (d, won, want) => expect(want, ['fight', { kind: 'guards', target: 'x', ...d }], ['fightDone', { won, ...d }]);
  fight({ hero: me.id }, true, 'fightWon'); fight({ hero: me.id }, false, 'fightLost');
  if (foe) { fight({ hero: foe.id }, true, ''); fight({ hero: foe.id, kind: 'castle', target: castle }, false, 'threat fightWon'); fight({ hero: foe.id, kind: 'castle', target: castle }, true, 'threat fightLost'); }
  // a battle: every creature, every kind of event; the end of it is told once
  const kinds = Object.keys(UNITS);
  for (const u of kinds) {
    must(UNIT_SOUND[u], 'no sound for ' + u); must(!UNITS[u].shots || UNIT_SOUND[u].shot, u + ' shoots without a sound');
    ctx.run("BattleView = { state: { speed: 1, B: { stacks: [{ id: 'a0', side: 'att', u: '" + u + "', n: 3, hp: 1 }] } } }");
    expect(/^hit-\w+$/, ['battle', { e: 'struck', id: 'a0', target: 'd0' }]);
    if (UNITS[u].shots) expect(/^shot-\w+ hit-\w+$/, ['battle', { e: 'shot', id: 'a0', target: 'd0' }]);
    expect(UNITS[u].fly ? 'fly' : /^walk( walk)*$/, ['battle', { e: 'moved', id: 'a0', path: [{}, {}, {}], fly: !!UNITS[u].fly }]);
  }
  for (const id in SPELLS) expect('spell-' + SPELLS[id].school, ['battle', { e: 'cast', spell: id, target: 'a0' }]);
  for (const s in SCHOOLS) must(EFFECTS['spell-' + s], 'no sound of ' + s);
  for (const e of [{ e: 'fell', id: 'a0' }, { e: 'marked', id: 'a0' }, { e: 'turret', target: 'a0' }, { e: 'siege', left: 1 }, { e: 'siege', left: 0 }, { e: 'roundStart' }, { e: 'spirit', what: 'again' }, { e: 'spirit', what: 'hesitate' }]) expect(/^\S+( \S+)?$/, ['battle', e]);
  for (const what of ['burn', 'alight', 'thorns', 'defend', 'ward', 'mend', 'swing', 'forecast', 'static', 'blot', 'seal', 'tithe', 'glacierShield', 'blackIce', 'loosenBolts', 'overwind', 'grapple', 'mirrorWound', 'mirrored', 'hush', 'sleep', 'asleep']) expect(/^\S+$/, ['battle', { e: 'effect', id: 'a0', what }]);
  expect('fightWon', ['fight', { hero: me.id, kind: 'guards' }], ['battle', { e: 'done', winner: 'att' }], ['fightDone', { hero: me.id, won: true }]);
  const text = src('ui/sounds.js'), idle = Object.keys(EFFECTS).filter((id) => !used.has(id) && !text.includes("'" + id + "'"));
  must(!idle.length, 'nobody plays: ' + idle.join(', '));
  return Object.keys(EFFECTS).length + ' effects, ' + kinds.length + ' creatures';
} };
