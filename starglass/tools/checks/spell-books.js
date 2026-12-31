'use strict';

// Starglass — more never makes a caster weaker: the same even battles played by the AI with a small spell book and with the whole one,
// without the schools and with them at their last step, and with Tactics. The gain is what is left of the own army minus what is left
// of the enemy's, in %, over the same battles without a hero's magic. Fails when the bigger book, or the learned schools, gains less
// by more than the noise of so few battles. One spell by itself: tools/spell-table.js; what a cast is worth: tools/spell-truth.js.
//   node starglass/tools/t.js starglass/tools/checks/spell-books.js      the table
const L = require('../battle-lib'), { Battle, SPELLS, UNITS } = L;
const N = 40, NOISE = 6;             // battles a cell; the % a bigger book may seem to lose in them
const of = (p) => Object.keys(UNITS).filter((u) => UNITS[u].people === p && UNITS[u].tier <= 5), O = of('observatory'), R = of('regency');
const BOOKS = { small: ['kindle'], three: ['kindle', 'rime', 'loosenBolts'], whole: Object.keys(SPELLS).filter((s) => !SPELLS[s].map) };
const SCHOOLED = { lenscraft: 3, frostcraft: 3, gearcraft: 3, echocraft: 3 };

function gains(hero, gold = 0.9) {
  const r = L.rng(4711), out = [];
  for (let i = 0; i < N; i++) {
    const g = 5000 + r() * 9000, a = L.mixed(r, g * gold, O), d = L.mixed(r, g, R), mine = i & 1 ? 'att' : 'def', his = i & 1 ? 'def' : 'att';
    const me = { army: a, side: 'you', hero: { drill: 2, cover: 2, focus: 4, glow: 32, skills: {}, spells: [], ...hero } }, him = { army: d, side: 'regent', hero: { drill: 2, cover: 2, focus: 1, glow: 0, skills: {}, spells: [] } };
    const q = Battle.auto(Battle.create({ [mine]: me, [his]: him, seed: 900 + i }));
    out.push(L.value(q.left[mine]) / L.value(a) - L.value(q.left[his]) / L.value(d));
  }
  return 100 * out.reduce((v, x) => v + x, 0) / N;
}
function measure() {
  const zero = gains({}), T = { zero };
  for (const b in BOOKS) T[b] = [gains({ spells: BOOKS[b] }) - zero, gains({ spells: BOOKS[b], skills: SCHOOLED, focus: 6, glow: 48 }) - zero];
  T.tactics = gains({ skills: { tactics: 3 } }) - zero;
  return T;
}
module.exports = { name: 'spell-books', run() {
  const T = measure(), bad = [], n = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(0);
  for (const k of [0, 1]) for (const b of ['three', 'whole']) if (T[b][k] < T.small[k] - NOISE) bad.push('the ' + (b === 'whole' ? 'whole book' : 'book of three') + (k ? ' with the schools' : '') + ' gains ' + n(T[b][k]) + ', Kindle alone ' + n(T.small[k]));
  for (const b in BOOKS) if (T[b][1] < T[b][0] - NOISE) bad.push('the schools take from the ' + b + ' book: ' + n(T[b][0]) + ' → ' + n(T[b][1]));
  if (T.tactics < -NOISE / 2) bad.push('Tactics makes an army weaker: ' + n(T.tactics));
  if (T.small[0] < 5) bad.push('Kindle gains only ' + n(T.small[0]));
  if (bad.length) throw new Error(bad.join('; '));
  return 'Kindle ' + T.small.map(n).join('/') + ' %, three spells ' + T.three.map(n).join('/') + ', the whole book ' + T.whole.map(n).join('/') + ' (without/with the schools), Tactics ' + n(T.tactics);
} };
if (require.main === module) try { console.log(module.exports.run()); } catch (e) { console.log('FAIL ' + e.message); process.exitCode = 1; }
