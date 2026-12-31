#!/usr/bin/env node
'use strict';

// Starglass — how well the rules know what a cast is worth. Random even battles are played by the AI to some turn; there each spell is
// put on the target its own rule (SpellRules[id].worth) likes best, and the battle is played on several times with the cast and without
// it, no other spell in either. says = the gold the rule names, truth = the gold it brought (own army minus the enemy's), × = truth
// over says. The factors in sim/spells/ are set so that the × of all spells is about that of Kindle: the AI compares them with each other.
//   node starglass/tools/t.js starglass/tools/spell-truth.js [--n 60] [--rolls 4] [--seed 1] [--only sleep,grapple]
const L = require('./battle-lib'), { Battle, BattleAI, SPELLS, UNITS, deepCopy } = L;
const word = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const N = +word('n', 60), ROLLS = +word('rolls', 4), SEED = +word('seed', 1), ONLY = word('only', '');
const of = (p) => Object.keys(UNITS).filter((u) => UNITS[u].people === p && UNITS[u].tier <= 6), PEOPLE = [['you', of('observatory')], ['regent', of('regency')]];
const ids = Object.keys(SPELLS).filter((s) => !SPELLS[s].map && s !== 'hush' && (!ONLY || ONLY.split(',').includes(s)));     // Hush needs an enemy who casts: tools/spell-table.js
const gain = (result, side) => L.value(result.left[side]) - L.value(result.left[side === 'att' ? 'def' : 'att']);

// what is left on average when the battle goes on from here, after the action a
function played(B, side, a) {
  let v = 0;
  for (let k = 0; k < ROLLS; k++) {
    const C = deepCopy(B);
    C.rng = (C.rng ^ (k * 7919 + 13)) >>> 0;
    if (a) Battle.act(C, a);
    C.sides.att.glow = C.sides.def.glow = 0;
    v += gain(Battle.auto(C), side) / ROLLS;
  }
  return v;
}
// a battle in its first rounds with a caster on turn, or null when it is over before
function moment(r, i) {
  const gold = 5000 + r() * 12000, k = r() < 0.5 ? 0 : 1, side = r() < 0.5 ? 'att' : 'def', from = 1 + Math.floor(r() * 4), focus = 1 + Math.floor(r() * 8);
  const hero = (more) => ({ drill: 2, cover: 2, skills: {}, focus, glow: 99, spells: ids, ...more });
  const me = { army: L.mixed(r, gold * (0.8 + 0.3 * r()), PEOPLE[k][1]), side: PEOPLE[k][0], hero: hero() }, him = { army: L.mixed(r, gold, PEOPLE[1 - k][1]), side: PEOPLE[1 - k][0], hero: hero({ glow: 0, spells: [] }) };
  const B = Battle.create(side === 'att' ? { att: me, def: him, seed: i + 9 } : { att: him, def: me, seed: i + 9 });
  B.sides[side].glow = 0;
  for (let n = 0, skip = Math.floor(r() * 3); !B.result && n < 4000; n++) {
    const s = Battle.active(B);
    if (s && s.side === side && B.round >= from && skip-- <= 0) { B.sides[side].glow = 99; return { B, side, s }; }
    Battle.act(B, BattleAI.choose(B));
  }
  return null;
}
const r = L.rng(SEED), rows = {};
for (const id of ids) rows[id] = { says: 0, truth: 0, sq: 0, n: 0 };
for (let i = 0; i < N; i++) {
  const m = moment(r, i);
  if (!m) continue;
  const base = played(m.B, m.side, null);
  for (const id of ids) {
    let v = 0, at = null;
    for (const t of Battle.alive(m.B)) if (Battle.canCast(m.B, m.side, id, t).ok) { const w = SpellRules[id].worth(m.B, m.side, t, Battle.spellPower(m.B, m.side, id), m.s); if (w > v) { v = w; at = t; } }
    if (!at) continue;
    const x = played(m.B, m.side, { t: 'spell', id, target: at.id }) - base, R = rows[id];
    R.n++; R.says += v; R.truth += x; R.sq += x * x;
  }
}
console.log('spell            n   says  truth        ×   for a glow');
for (const id of ids) {
  const R = rows[id], says = R.says / R.n, truth = R.truth / R.n, error = Math.sqrt(Math.max(0, R.sq / R.n - truth * truth) / R.n);
  if (R.n) console.log(id.padEnd(14) + String(R.n).padStart(4) + says.toFixed(0).padStart(7) + (truth.toFixed(0) + ' ± ' + error.toFixed(0)).padStart(12) + (truth / says).toFixed(2).padStart(6) + (truth / SPELLS[id].glow).toFixed(0).padStart(8));
}
