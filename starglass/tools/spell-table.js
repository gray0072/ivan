#!/usr/bin/env node
'use strict';

// Starglass — what each battle spell is worth: the same battles are fought without spells, with this one spell alone and with the
// whole book, both sides led by the AI. A hero of a middle game (level about 5) casts for one side; the other side has none (for
// Hush: a hero with two spells). gain = by how many % of the army more is left (own minus the enemy's); cast = casts a battle;
// alone % = battles the spell turned from a loss into a win. In the whole book: the share of the casts.
//   node starglass/tools/t.js starglass/tools/spell-table.js [--n 60] [--focus 4] [--glow 32] [--even 1] [--only sleep,grapple]
//        [--set "SPELLS.sleep.base = 90"]
// --even 0.85 = the caster's army has 85 % of the enemy's gold. Used by hand after a change in data/spells.js or sim/spells/.

const L = require('./battle-lib'), { Battle, BattleAI, UNITS, SPELLS, unitWorth } = L;
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : +process.argv[i + 1]; };
const word = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; }, ONLY = word('only');
if (word('set')) require('vm').runInThisContext(word('set'));
const N = arg('n', 48), FOCUS = arg('focus', 4), GLOW = arg('glow', 32), EVEN = arg('even', 1);
const of = (p) => Object.values(UNITS).filter((u) => u.people === p && u.tier <= 5).map((u) => u.id);
const O = of('observatory'), R = of('regency');
const hero = (spells) => ({ drill: 2, cover: 2, focus: FOCUS, glow: GLOW, skills: {}, spells });

function specs() {
  const r = L.rng(5), out = [];
  for (let i = 0; i < N; i++) {
    const gold = 4000 + r() * 10000, mine = i & 1 ? O : R, his = i & 1 ? R : O;
    out.push({ a: L.mixed(r, gold * EVEN, mine), b: L.mixed(r, gold, his), att: !(i & 2), side: i & 1 ? 'you' : 'regent', seed: 700 + i });
  }
  return out;
}
function fight(s, spells, foe) {
  const me = { army: s.a, side: s.side, hero: hero(spells) }, him = { army: s.b, side: s.side === 'you' ? 'regent' : 'you', hero: { ...hero(foe || []) } };
  const B = Battle.create({ att: s.att ? me : him, def: s.att ? him : me, seed: s.seed }), mine = s.att ? 'att' : 'def', casts = {};
  let guard = 0;
  while (!B.result && guard++ < 4000) for (const e of Battle.act(B, BattleAI.choose(B)) || []) if (e.e === 'cast' && e.side === mine) casts[e.spell] = (casts[e.spell] || 0) + 1;
  const left = (k, a) => L.value(B.result.left[k]) / L.value(a), x = left(mine, s.a) - left(mine === 'att' ? 'def' : 'att', s.b);
  return { x, won: B.result.winner === mine, casts };
}
function measure() {
  const S = specs(), rows = [], ids = Object.keys(SPELLS).filter((id) => !SPELLS[id].map), few = ONLY ? ids.filter((id) => ONLY.split(',').includes(id)) : ids, sum = (a, f) => a.reduce((v, x) => v + f(x), 0) / a.length;
  const foe = ['kindle', 'whisper'], base = S.map((s) => fight(s, [])), against = S.map((s) => fight(s, [], foe));
  for (const id of few) {
    const was = id === 'hush' ? against : base, now = S.map((s) => fight(s, [id], id === 'hush' ? foe : null));
    rows.push({ id, gain: sum(now, (x) => x.x) - sum(was, (x) => x.x), cast: sum(now, (x) => x.casts[id] || 0), turned: sum(now.map((x, i) => (x.won && !was[i].won ? 1 : 0) - (!x.won && was[i].won ? 1 : 0)), (x) => x) });
  }
  const all = S.map((s) => fight(s, ids, foe)), total = all.reduce((v, x) => v + Object.values(x.casts).reduce((a, b) => a + b, 0), 0);
  for (const r of rows) r.share = all.reduce((v, x) => v + (x.casts[r.id] || 0), 0) / Math.max(1, total);
  return { rows, book: sum(all, (x) => x.x) - sum(against, (x) => x.x), turned: sum(all, (x) => (x.won ? 1 : 0)) - sum(against, (x) => (x.won ? 1 : 0)) };
}
module.exports = { measure };
if (require.main === module) {
  const { rows, book, turned } = measure(), p = (v) => (v >= 0 ? '+' : '−') + (Math.abs(v) * 100).toFixed(1).padStart(4);
  console.log(N + ' battles, focus ' + FOCUS + ', glow ' + GLOW + ', army ×' + EVEN + '\nspell          school  step glow   gain   cast  turned   share of the whole book');
  for (const r of rows.sort((a, b) => b.gain - a.gain)) console.log(r.id.padEnd(15) + SPELLS[r.id].school.padEnd(8) + SPELLS[r.id].level + String(SPELLS[r.id].glow).padStart(6) + p(r.gain).padStart(9) + r.cast.toFixed(1).padStart(6) + p(r.turned).padStart(9) + (r.share * 100).toFixed(0).padStart(9) + ' %');
  console.log('the whole book: gain ' + p(book) + ', turned ' + p(turned));
}
