'use strict';

// Starglass — the battle AI has sense: with equal gold it beats a player who acts at random (≥ 95 %) and one who always
// takes the biggest hit in reach (≥ 60 %); it plays both sides in turn. Also prints how long a battle takes to compute.
const L = require('../battle-lib');
const { Battle, BattleAI, UNITS, SPELLS } = L;

const ofPeople = (p) => Object.values(UNITS).filter((u) => u.people === p).map((u) => u.id);
const hero = () => ({ drill: 2, cover: 2, focus: 3, glow: 24, skills: {}, spells: Object.keys(SPELLS) });

function randomPlayer(r) { return (B) => { const a = Battle.actions(B); return a[Math.floor(r() * a.length)]; }; }
function greedy(B) {
  let best = null, most = -1;
  const all = Battle.actions(B);
  for (const a of all) if (a.t === 'shoot' || a.t === 'strike') {
    const f = Battle.forecast(B, a), v = f.min + f.max;
    if (v > most) { most = v; best = a; }
  }
  if (best) return best;
  // nobody in reach: the step that brings it nearest to an enemy
  const s = Battle.active(B), foes = Battle.alive(B, Battle.other(s.side));
  let near = 99;
  for (const a of all) if (a.t === 'move') { const h = L.Hex.i(a.to.q, a.to.r), d = Math.min(...foes.map((e) => Battle.gap(s, e, h))); if (d < near) { near = d; best = a; } }
  return best || { t: 'defend' };
}
function play(spec, side, player) {
  const B = Battle.create(spec);
  let guard = 0;
  while (!B.result && guard++ < 4000) { const s = Battle.active(B); Battle.act(B, !s || s.side === side ? BattleAI.choose(B) : player(B)); }
  if (!B.result) throw new Error('a battle without an end, seed ' + spec.seed);
  return B.result.winner === side;
}
function series(n, seed, player, withHero) {
  const r = L.rng(seed), P = [ofPeople('observatory'), ofPeople('regency')];
  let won = 0;
  for (let i = 0; i < n; i++) {
    const gold = 2500 + r() * 15000, x = i & 1, side = i & 2 ? 'att' : 'def';
    won += play({ att: { army: L.mixed(r, gold, P[x]), side: 'you', hero: withHero ? hero() : null }, def: { army: L.mixed(r, gold, P[1 - x]), side: 'regent', hero: withHero ? hero() : null }, seed: seed * 1000 + i }, side, player);
  }
  return won / n;
}
module.exports = { name: 'battle-ai', run() {
  const a = series(120, 1, randomPlayer(L.rng(77)), true), b = series(160, 2, greedy, false);
  const r = L.rng(3), t0 = Date.now();
  for (let i = 0; i < 40; i++) Battle.auto(Battle.create({ att: { army: L.mixed(r, 9000, ofPeople('observatory')), side: 'you' }, def: { army: L.mixed(r, 9000, ofPeople('regency')), side: 'regent' }, seed: i }));
  const line = 'beats random ' + Math.round(a * 100) + ' %, the biggest-hit player ' + Math.round(b * 100) + ' %, ' + Math.round((Date.now() - t0) / 40) + ' ms a battle';
  if (a < 0.95) throw new Error('too weak against random: ' + line);
  if (b < 0.6) throw new Error('too weak against the biggest hit: ' + line);
  return line;
} };
