'use strict';

// Starglass — the balance of the creatures at equal gold, both sides played by the AI. Prints three tables: every creature
// against the ones of its own tier and its neighbours (what is left of the better side, − = the other one), what an upgrade is worth,
// and how well Battle.estimate foresees. Fails when a creature is far off or an upgrade is not worth 15–50 % more.
//   node starglass/tools/t.js starglass/tools/checks/battle-balance.js            the tables
//   node starglass/tools/t.js starglass/tools/checks/battle-balance.js --tune     which health would make each creature fair
const L = require('../battle-lib');
const { Battle, UNITS, unitWorth } = L;
const ids = Object.keys(UNITS), base = (id) => !ids.some((x) => UNITS[x].up === id);

// a duel in several army sizes and seeds, each creature attacking and defending: −1…1 for a
function duel(a, b, gold = 6000, n = 3, more = 1) {
  let v = 0, k = 0;
  for (let i = 0; i < n; i++) for (const g of [gold, gold * 2]) for (const stacks of [2, 3]) {
    const A = L.one(a, g * more, stacks), B = L.one(b, g, stacks), seed = i * 97 + stacks;
    // the count is rounded to whole creatures: a seventh-tier army is not made of halves
    v += L.score({ att: { army: A, side: 'you' }, def: { army: B, side: 'regent' }, seed }) - L.score({ att: { army: B, side: 'you' }, def: { army: A, side: 'regent' }, seed });
    k += 2;
  }
  return v / k;
}
const partners = (id) => ids.filter((x) => x !== id && base(x) && base(id) && Math.abs(UNITS[x].tier - UNITS[id].tier) <= 1);

function table() {
  const out = {};
  for (const id of ids) if (base(id)) { const row = partners(id).map((x) => [x, duel(id, x, Math.max(6000, 4 * unitWorth(id)), 2)]); out[id] = { row, mean: row.reduce((v, r) => v + r[1], 0) / row.length }; }
  return out;
}
// the share more of the base creature's gold that stands against its upgrade
function upgrades() {
  const out = {};
  for (const id of ids) if (UNITS[id].up) {
    const up = UNITS[id].up, n = Math.max(12, Math.round(12000 / unitWorth(id)));
    let lo = 0.8, hi = 2.2;
    for (let i = 0; i < 6; i++) {
      const m = (lo + hi) / 2, A = [up, n], B = [id, Math.round(n * m)];
      let v = 0;
      for (let s = 0; s < 4; s++) for (const k of [2, 3]) {
        const arm = ([u, c]) => { const a = new Array(6).fill(null); for (let j = 0; j < k; j++) a[j] = { u, n: Math.max(1, Math.floor(c / k) + (j < c % k ? 1 : 0)) }; return a; };
        v += L.score({ att: { army: arm(A), side: 'you' }, def: { army: arm(B), side: 'regent' }, seed: s }) - L.score({ att: { army: arm(B), side: 'you' }, def: { army: arm(A), side: 'regent' }, seed: s });
      }
      if (v > 0) lo = m; else hi = m;
    }
    out[id] = { up, worth: (lo + hi) / 2, price: unitWorth(up) / unitWorth(id) };
  }
  return out;
}
// the words of Battle.estimate against real battles
function foresight() {
  const r = L.rng(11), O = ids.filter((u) => UNITS[u].people === 'observatory'), R = ids.filter((u) => UNITS[u].people === 'regency'), w = {};
  for (let i = 0; i < 240; i++) {
    const gold = 3000 + r() * 12000, A = L.mixed(r, gold, O), D = L.mixed(r, gold * (0.2 + r() * 1.4), R), e = Battle.estimate(A, D);
    const x = Battle.auto(Battle.create({ att: { army: A, side: 'you' }, def: { army: D, side: 'regent' }, seed: i })), o = w[e.word] = w[e.word] || { n: 0, won: 0, lost: 0, said: 0 };
    o.n++; o.won += x.winner === 'att'; o.lost += 1 - L.value(x.left.att) / L.value(A); o.said += e.lossShare;
  }
  return w;
}
const pct = (v) => (v >= 0 ? '+' : '−') + String(Math.abs(Math.round(v * 100))).padStart(2);
function print(t, u, f) {
  for (const id in t) console.log(id.padEnd(15) + pct(t[id].mean) + '   ' + t[id].row.map((r) => r[0] + ' ' + pct(r[1])).join(', '));
  if (u) for (const id in u) console.log((id + ' → ' + u[id].up).padEnd(34) + 'worth ×' + u[id].worth.toFixed(2) + ', price ×' + u[id].price.toFixed(2));
  if (f) for (const w of ['easy', 'fair', 'hard', 'hopeless']) if (f[w]) console.log(w.padEnd(9) + f[w].n + ' battles, won ' + Math.round(100 * f[w].won / f[w].n) + ' %, lost ' + Math.round(100 * f[w].lost / f[w].n) + ' % of the army, foreseen ' + Math.round(100 * f[w].said / f[w].n) + ' %');
}
function run() {
  const t = table(), u = upgrades(), f = foresight(), bad = [];
  if (module.exports.loud) print(t, u, f);
  for (const id in t) { if (Math.abs(t[id].mean) > 0.25) bad.push(id + ' ' + pct(t[id].mean)); for (const [x, v] of t[id].row) if (Math.abs(v) > 0.8) bad.push(id + ' against ' + x + ' ' + pct(v)); }
  for (const id in u) if (u[id].worth < 1.2 || u[id].worth > 1.5) bad.push(u[id].up + ' is worth ×' + u[id].worth.toFixed(2));
  for (const id in u) if (!(Math.abs(u[id].worth * 10 - L.UP_WORTH[id]) <= 1.2)) bad.push('UP_WORTH.' + id + ' says ' + L.UP_WORTH[id] + ', measured ' + (u[id].worth * 10).toFixed(1));
  const wonShare = (w) => (f[w] ? f[w].won / f[w].n : w === 'easy' ? 1 : 0);
  if (wonShare('easy') < 0.97) bad.push('an "easy" fight is lost'); if (wonShare('hopeless') > 0.25) bad.push('a "hopeless" fight is won');
  if (bad.length) throw new Error(bad.join('; '));
  return 'means within ' + Math.round(100 * Math.max(...Object.values(t).map((x) => Math.abs(x.mean)))) + ' %, upgrades worth ×' + Math.min(...Object.values(u).map((x) => x.worth)).toFixed(2) + '–' + Math.max(...Object.values(u).map((x) => x.worth)).toFixed(2) +
    ', easy won ' + Math.round(100 * wonShare('easy')) + ' %, fair ' + Math.round(100 * wonShare('fair')) + ' %, hard ' + Math.round(100 * wonShare('hard')) + ' %, hopeless ' + Math.round(100 * wonShare('hopeless')) + ' %';
}
module.exports = { name: 'battle-balance', run };
if (require.main === module) {
  if (process.argv.includes('--tune')) {
    // moves each health a little towards even fights, again and again; prices, damage and abilities stay as they are
    const start = {}; for (const id of ids) start[id] = UNITS[id].hp;
    for (let i = 0; i < 9; i++) { const t = table(); for (const id in t) UNITS[id].hp = Math.max(4, Math.round(UNITS[id].hp * (1 - (i < 4 ? 0.3 : 0.15) * t[id].mean))); }
    const t = table();
    for (const id of ids) if (base(id)) console.log(id.padEnd(15) + 'health ' + start[id] + ' → ' + UNITS[id].hp + '   mean then ' + pct(t[id].mean));
  } else { module.exports.loud = true; try { console.log(run()); } catch (e) { console.log('FAIL ' + e.message); process.exitCode = 1; } }
}
