'use strict';

// Starglass — what an army is made of, and what stands before it: against the same mixed armies of the Regency, for the same gold, a
// sensible mixed army does at least as well as a mass of any one creature (in one stack or in three); and the first wall of a
// castle costs whoever storms it twice as strong clearly more of his army than no wall. The gain is what is left of the own army minus
// what is left of the enemy's, in %.
//   node starglass/tools/t.js starglass/tools/checks/battle-mix.js [battles a cell]      the table
const L = require('../battle-lib'), { Battle, UNITS, unitWorth } = L;
const GOLD = [6000, 20000], NOISE = 8, WALL = 4;       // a mass may seem better by NOISE % in so few battles; the points of loss the first wall adds at least
const FOE = ['duskPage', 'inkCrow', 'sealbearer', 'shadowFencer', 'greyAuditor', 'eclipseKnight'];
const MIX = ['lamplighter', 'paperKite', 'clockworkRam', 'stargazer'], MIXES = [MIX, ['lamplighter', 'clockworkRam'], ['stargazer', 'clockworkRam', 'pendulumGuard']], MASS = MIX.concat('glassHeron', 'pendulumGuard');
const hero = () => ({ drill: 3, cover: 3, focus: 0, glow: 0, skills: {}, spells: [] });
const parts = (gold, list) => list.map((u) => ({ u, n: Math.max(1, Math.round(gold / list.length / unitWorth(u))) })).concat(new Array(6 - list.length).fill(null));

function gain(gold, list, n) {
  const r = L.rng(63), me = parts(gold, list);
  let v = 0;
  for (let i = 0; i < n; i++) {
    const foe = L.mixed(r, gold, FOE), mine = i & 1 ? 'att' : 'def', his = i & 1 ? 'def' : 'att';
    const q = Battle.auto(Battle.create({ [mine]: { army: me, side: 'you', hero: hero() }, [his]: { army: foe, side: 'regent', hero: hero() }, seed: 500 + i }));
    v += L.value(q.left[mine]) / L.value(me) - L.value(q.left[his]) / L.value(foe);
  }
  return 100 * v / n;
}
// what a storm by twice the gold loses behind a wall of the level, in %
function storm(level, n) {
  const r = L.rng(64), side = { you: MIX.concat('glassHeron'), regent: FOE.slice(0, 5) };
  let v = 0;
  for (let i = 0; i < n; i++) {
    const gold = 4000 + r() * 10000, a = i & 1 ? 'you' : 'regent', d = i & 1 ? 'regent' : 'you', army = L.mixed(r, gold * 2, side[a]);
    const q = Battle.auto(Battle.create({ att: { army, side: a, hero: hero() }, def: { army: L.mixed(r, gold, side[d]), side: d, castle: level ? { walls: level } : null }, seed: 800 + i }));
    v += 1 - L.value(q.left.att) / L.value(army);
  }
  return 100 * v / n;
}
function run(n = 24) {
  const bad = [], said = [], f = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(0);
  for (const gold of GOLD) {
    const mixes = MIXES.map((m) => gain(gold, m, n)), mix = Math.max(...mixes), row = MASS.map((u) => [UNITS[u].name, gain(gold, [u], n)]).concat([['Lamplighter in three', gain(gold, ['lamplighter', 'lamplighter', 'lamplighter'], n)]]);
    const top = row.reduce((b, x) => (x[1] > b[1] ? x : b));
    for (const [name, v] of row) if (v > mix + NOISE) bad.push('for ' + gold + ' gold a mass of ' + name + ' gains ' + f(v) + ', the best mixed army ' + f(mix));
    if (module.exports.loud) console.log(gold + ' gold: mixed armies ' + mixes.map(f).join(', ') + '   ' + row.map((x) => x[0] + ' ' + f(x[1])).join(', '));
    said.push('for ' + gold + ' gold a mixed army gains ' + f(mix) + ', the best mass (' + top[0] + ') ' + f(top[1]));
  }
  const loss = [0, 1, 2, 3].map((k) => storm(k, n * 3));
  if (loss[1] < loss[0] + WALL) bad.push('the first wall is worth nothing: the storm loses ' + loss[1].toFixed(0) + ' % with it, ' + loss[0].toFixed(0) + ' % without');
  if (loss[2] < loss[1] || loss[3] < loss[2]) bad.push('a higher wall costs the storm less: ' + loss.map((v) => v.toFixed(0)).join(', '));
  if (bad.length) throw new Error(bad.join('; '));
  return said.join('; ') + '; a storm twice as strong loses ' + loss.map((v) => v.toFixed(0)).join(' / ') + ' % at walls 0–3';
}
module.exports = { name: 'battle-mix', run: () => run() };
if (require.main === module) { module.exports.loud = true; try { console.log(run(+process.argv[2] || 24)); } catch (e) { console.log('FAIL ' + e.message); process.exitCode = 1; } }
