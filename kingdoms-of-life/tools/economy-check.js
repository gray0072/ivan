#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks the colony economy of chapter 1 (spec/life.md, spec/adventure.md › Capital): plays the
// capital for 42 days (or to the catastrophe) on each difficulty with a simple policy and prints, per week, the stock, planet O₂, what the
// processes made, what was short and why, the buildings and the army. The policy:
//   - the map: the glycine blueprint is picked up on day 1 (it lies 2 tiles from the capital), the Upwelling (N, P) is
//     captured on day 2, the DNA link blueprint on day 3 (`--lime` also captures the Limestone Rock on day 2);
//   - a known building blueprint is assembled as soon as its atoms are in the stock, through the assembly screen's own
//     code (sim/blueprints.js assemble with the finished placement: the formula's atoms are paid);
//   - build the Algae Garden, the Protein Factory and the Gene Vault as soon as possible, in that order; then the
//     next affordable of BUILD_ORDER, one a day;
//   - hire everything the Nests hold (until the Gene Vault stands, keeping the Sugar the next building needs).
// It fails (exit 1) when on Medium the chain does not reach DNA by day DNA_BY (the first DNA made), when a molecule
// of the chain is never made, or when O₂ leaves its range. Run it after changing a price, a capacity, the income or
// the starting stock: node kingdoms-of-life/tools/economy-check.js [--lime] [--quiet]

const load = require('./sim-load');
const LIME = process.argv.includes('--lime'), QUIET = process.argv.includes('--quiet');
const DAYS = 42, DNA_BY = 8;
const CORE = ['garden', 'protein', 'genes'];
const BUILD_ORDER = ['centre', 'nest3', 'garden', 'protein', 'genes', 'exchange', 'nest4', 'centre', 'garden', 'protein', 'genes', 'nest5', 'incubator'];
let failed = false;

function play(difficulty) {
  const ctx = load();
  ctx.LIME = LIME;
  return ctx.run(`(() => {
    newGame({ kingdom: 'arthropods', difficulty: '${difficulty}', seed: 1 });
    const col = G.colonies[0], weeks = [], firsts = {};
    let week = null, plan = ${JSON.stringify(BUILD_ORDER)}.slice();
    const fresh = () => ({ made: { sugar: 0, protein: 0, dna: 0 }, short: {}, built: [], hired: 0 });
    week = fresh();
    function nextTarget() {
      for (const k of ${JSON.stringify(CORE)}) if (!col.b[k]) return k;
      while (plan.length) {
        const k = plan[0], r = canBuild(col, k);
        if (r.top || (!r.ok && r.lock === 'find')) { plan.shift(); continue; }
        return k;
      }
      return null;
    }
    for (let day = 1; day <= ${DAYS}; day++) {
      if (day === 1) G.bp.known.push('glycine');
      if (day === 2) { objectById('srcUp').owner = 'player'; if (LIME) objectById('srcLime').owner = 'player'; }
      if (day === 3) G.bp.known.push('nucleotide');
      for (const id of G.bp.known) {
        const m = MOLECULES[id];
        if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id));
      }
      const t = nextTarget();
      if (t) {
        const r = build(col, t);
        if (r.ok) { week.built.push(t + r.level); if (!${JSON.stringify(CORE)}.includes(t) || col.b[t] > 1) plan.shift(); if (!firsts[t]) firsts[t] = day; }
      }
      const coreDone = ${JSON.stringify(CORE)}.every((k) => col.b[k]);
      const after = nextTarget(), reserve = !coreDone && after ? (buildCost(col, after) || { sugar: 0 }).sugar : 0;
      for (let tier = 5; tier >= 1; tier--) {
        if (!col.b['nest' + tier]) continue;
        const c = UNITS[nestUnit(tier).u].cost;
        const can = Math.min(maxHire(col, tier), Math.floor(Math.max(0, G.stock.sugar - reserve) / c.sugar));
        if (can > 0) { const r = hire(col, tier, can); if (r.ok) week.hired += r.n; }
      }
      const out = endDay();
      if (!out) break;   // the catastrophe ended the chapter (sim/chapter.js: Hard on day 35, Medium on day 42)
      for (const k in out.made.made) week.made[k] += out.made.made[k];
      for (const s of out.made.short) { const key = s.key + ':' + s.atoms.join(''); week.short[key] = (week.short[key] || 0) + 1; }
      for (const k of ['sugar', 'protein', 'dna']) if (!firsts['first_' + k] && out.made.made[k] > 0) firsts['first_' + k] = day;
      if ((G.day - 1) % DAYS_PER_WEEK === 0) {
        weeks.push({ week: weekOf(G.day - 1), day: G.day, stock: Object.assign({}, G.stock), o2: G.o2, last: G.o2Last,
          made: week.made, short: week.short, built: week.built, hired: week.hired,
          b: Object.assign({}, col.b), army: armyCount(G.leaders[0].army) + armyCount(col.garrison) });
        week = fresh();
      }
    }
    return JSON.stringify({ weeks, firsts });
  })()`);
}

for (const d of ['easy', 'medium', 'hard']) {
  const { weeks, firsts } = JSON.parse(play(d));
  console.log('\n== ' + d + (LIME ? ' (Limestone captured on day 2)' : '') + ' — first sugar day ' + (firsts.first_sugar || '-') + ', protein day ' + (firsts.first_protein || '-') + ', DNA day ' + (firsts.first_dna || '-') +
    ' · built: garden day ' + (firsts.garden || '-') + ', protein day ' + (firsts.protein || '-') + ', genes day ' + (firsts.genes || '-'));
  for (const w of weeks) {
    const s = w.stock, sh = Object.entries(w.short).map(([k, n]) => k + '×' + n).join(' ') || '-';
    const o2 = w.last ? ' (photo +' + w.last.photo.toFixed(2) + ', breath ' + w.last.breath.toFixed(2) + ')' : '';
    if (!QUIET) console.log('week ' + w.week + ': C ' + s.C + ' N ' + s.N + ' P ' + s.P + ' | sugar ' + s.sugar + ' protein ' + s.protein + ' DNA ' + s.dna +
      ' | O2 ' + w.o2.toFixed(2) + '%' + o2 + ' | made ' + w.made.sugar + '/' + w.made.protein + '/' + w.made.dna +
      ' | short ' + sh + ' | built ' + (w.built.join(',') || '-') + ' | hired ' + w.hired + ' | army ' + w.army);
    if (w.o2 < 5 || w.o2 > 35) { console.log('FAIL O2 out of range'); failed = true; }
  }
  if (d === 'medium') {
    if (!firsts.first_dna || firsts.first_dna > DNA_BY) { console.log('FAIL medium: the first DNA on day ' + (firsts.first_dna || 'never') + ', wanted by day ' + DNA_BY); failed = true; }
    for (const k of ['sugar', 'protein', 'dna']) if (!firsts['first_' + k]) { console.log('FAIL medium: ' + k + ' is never made'); failed = true; }
  }
}
if (failed) process.exit(1);
console.log('\neconomy-check: ok');
