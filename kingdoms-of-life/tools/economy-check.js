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
// the starting stock.
// Session 11c, chapter 2 (spec/chapter2.md › 7, › 14 "11c"): each kingdom on Medium, with a policy of the land:
//   - day 1 the Gene Vault (the DNA link is known from chapter 1), then the Nest that gives the first air-breathers
//     (the Sea Dwellers: the Tiktaalik Nest), its Evolution as soon as the DNA allows (the Microworld: the soil
//     bacterium; the Arthropods' millipedes wait in the garrison from day 1), hire them;
//   - the River Silt (P, N) is captured and the cellulose blueprint picked up on day 2 (both 3 tiles from the capital),
//     the Upwelling (N, P) on day 3 (a near guard); the blueprint is assembled when its C is there,
//     the Plant Meadow built in the capital;
//   - with SETTLE_MIN air-breathers that can live in the First Forest and SETTLE_SUGAR, a Leader walks them to the
//     nearest land site (the path's days on the map with every tile seen, +1 day for its guard) and founds the first land
//     colony: the mentor's water blueprint is assembled, the Meadow and Roots built there;
// and fails when the first air-breathers come after day AIR_BY (7) or the first land colony after day LAND_BY (14), or
// when a land Meadow never makes Sugar. It prints O₂ and the CO₂ bar by week, and the Water of the land colony.
// Run: node kingdoms-of-life/tools/economy-check.js [--lime] [--quiet] [--ch1 | --ch2]

const load = require('./sim-load');
const LIME = process.argv.includes('--lime'), QUIET = process.argv.includes('--quiet');
const ONLY1 = process.argv.includes('--ch1'), ONLY2 = process.argv.includes('--ch2');
const AIR_BY = 7, LAND_BY = 14, CH2_DAYS = 28;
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

if (!ONLY2) for (const d of ['easy', 'medium', 'hard']) {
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

// ── chapter 2: the first air-breathers and the first land colony (session 11c) ──
function playCh2(kingdom, difficulty) {
  const ctx = load();
  return ctx.run(`(() => {
    newGame({ kingdom: '${kingdom}', difficulty: '${difficulty}', chapter: 2, seed: 1 });
    const cap = G.colonies[0], L = G.leaders[0], weeks = [], firsts = {};
    let travel = null, landCol = null, week = { made: 0, dry: 0 };
    const air = () => G.leaders.concat(G.colonies).reduce((a, o) => a + (o.army || o.garrison).filter((st) => canLive(st, ['land'])).reduce((b, st) => b + st.n, 0), 0);
    const forestFit = (st) => canLive(st, condAt(22, 8));
    // the tier whose Nest (and evolution) gives air-breathers
    // (the lowest tier whose base form breathes air, or whose developed form does)
    const tier = [1, 2, 3, 4, 5].find((t) => canLive({ u: baseUnitOf(G.kingdom, t), v: null, n: 1 }, ['land']) || canLive({ u: devUnitOf(G.kingdom, t), v: null, n: 1 }, ['land']));
    const tierAir = canLive({ u: baseUnitOf(G.kingdom, tier), v: null, n: 1 }, ['land']) ? tier : 0, tierEvo = tierAir ? 0 : tier;
    // the capital's order (each waits for the one before, unless a blueprint locks it): the Meadow eats 24 C a night, so it
    // comes after the Colony Centre 2
    const plan = [['genes', 1], ['nest' + tier, 1], ['centre', 2], ['meadow', 1], ['garden', 2]];
    for (let day = 1; day <= ${CH2_DAYS}; day++) {
      // day 2: the River Silt (P, N; unguarded, the chapter's day 2 target) and the cellulose blueprint (3 tiles away)
      if (day === 2) { objectById('srcSilt').owner = 'player'; if (!G.bp.known.includes('cellulose')) G.bp.known.push('cellulose'); }
      // day 3: the Upwelling (N, P), behind a near guard weaker than the starting army (as chapter 1's on day 2)
      if (day === 3) objectById('srcUp').owner = 'player';
      for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
      for (const [k, lvl] of plan) {
        if ((cap.b[k] || 0) >= lvl) continue;
        const r = canBuild(cap, k);
        // (on the way to the land colony the capital keeps its Sugar)
        const keep = travel && !landCol && r.ok && G.stock.sugar - r.cost.sugar < SETTLE_SUGAR;
        if (r.ok && !keep) build(cap, k);
        if (r.ok || !r.lock) break;
      }
      if (!tierAir && tierEvo && !G.evo[tierEvo].env && !G.evo[tierEvo].combat) {
        for (const kind of ['env', 'combat']) if (canEvolve(tierEvo, kind).ok) { evolve(tierEvo, kind); break; }
      }
      // (no hiring on the way: the Sugar is for the settlement)
      if (!(travel && !landCol) && cap.b['nest' + tier] && (tierAir || evoOpened(tier).length)) { const n = maxHire(cap, tier); if (n > 0) hire(cap, tier, n, undefined, 'garrison'); }
      if (!firsts.air && air() > 0) firsts.air = day;
      // the walk to the land colony
      if (!landCol && !travel) {
        const fit = cap.garrison.filter(forestFit).reduce((a, st) => a + st.n, 0) + L.army.filter(forestFit).reduce((a, st) => a + st.n, 0);
        if (fit >= SETTLE_MIN + 1) {
          // the Leader takes every forest creature; the others stay home
          const all = L.army.concat(cap.garrison);
          L.army = all.filter(forestFit); cap.garrison = all.filter((st) => !forestFit(st));
          for (const i in G.map.seen) G.map.seen[i] = 1;
          const sites = G.objects.filter((o) => o.t === 'site' && (condAt(o.x, o.y) || []).includes('land') && canLive(L.army[0], condAt(o.x, o.y)));
          const guards = G.neutrals.splice(0);
          let best = null;
          for (const o of sites) { const p = findPath(L, o.x, o.y); if (p && (!best || p.days < best.p.days)) best = { o, p }; }
          G.neutrals.push(...guards);
          if (best) travel = { o: best.o, day: day + best.p.days + 1, from: day };
          if (best) firsts.walk = day + ' → ' + best.o.id + ' in ' + best.p.days + ' days';
        }
      }
      if (travel && !landCol && day >= travel.day) {
        G.neutrals = G.neutrals.filter((n) => n.guards !== travel.o.id);
        L.x = travel.o.x; L.y = travel.o.y;
        // (all but one creature stays: the Leader keeps one)
        const big = L.army.reduce((b, st, i) => (st.n > L.army[b].n ? i : b), 0);
        const r = settle(L, L.army.map((st, i) => ({ i, n: i === big ? st.n - 1 : st.n })));
        if (r.ok) { landCol = r.colony; firsts.land = day; firsts.landBiome = biomeAt(L.x, L.y); }
        else if (!r.missing) travel = null;   // (short of Sugar: it waits there for the night's Sugar)   // (short of Sugar: it waits there for the night's Sugar)
      }
      if (landCol) for (const [k, lvl] of [['meadow', 1], ['roots', 1], ['meadow', 2], ['roots', 2]]) {
        if ((landCol.b[k] || 0) >= lvl) continue;
        const r = canBuild(landCol, k);
        if (r.ok) build(landCol, k);
        if (r.ok || !r.lock) break;
      }
      const out = endDay();
      if (!out) break;
      week.made += out.made.made.sugar;
      if (out.made.dry) week.dry += out.made.dry.length;
      if (landCol && !firsts.landSugar && out.made.dry === undefined && planProcesses(G.stock).list.some((e) => e.col === landCol && e.key === 'meadow' && e.cap > 0)) firsts.landSugar = day;
      if ((G.day - 1) % DAYS_PER_WEEK === 0) {
        const w = landCol ? colonyWater(landCol) : null;
        weeks.push({ week: weekOf(G.day - 1), o2: G.o2, co2: G.co2, sugar: week.made, dry: week.dry, cap: Object.assign({}, cap.b), land: landCol ? Object.assign({}, landCol.b) : null, water: w ? w.n : null, air: air() });
        week = { made: 0, dry: 0 };
      }
    }
    const landMade = landCol ? planProcesses(G.stock).list.filter((e) => e.col === landCol).reduce((a, e) => a + e.cap, 0) : 0;
    return JSON.stringify({ weeks, firsts, landMade });
  })()`);
}
if (!ONLY1) for (const k of ['arthropods', 'sea', 'micro']) {
  const { weeks, firsts, landMade } = JSON.parse(playCh2(k, 'medium'));
  console.log('\n== chapter 2, ' + k + ', medium — first air-breathers day ' + (firsts.air || '-') + ', first land colony day ' + (firsts.land || '-') + (firsts.walk ? ' (walk from day ' + firsts.walk + ')' : '') + (firsts.landBiome ? ' (' + firsts.landBiome + ')' : '') + ', its plants make ' + landMade + ' Sugar a day');
  for (const w of weeks) {
    if (!QUIET) console.log('week ' + w.week + ': O2 ' + w.o2.toFixed(2) + '% · CO2 ×' + w.co2.toFixed(2) + ' · Sugar made ' + w.sugar + (w.dry ? ' (short of Water ' + w.dry + '×)' : '') + ' · air-breathers ' + w.air +
      ' · capital ' + Object.entries(w.cap).map(([b, n]) => b + n).join(',') + (w.land ? ' · land colony ' + (Object.entries(w.land).map(([b, n]) => b + n).join(',') || '-') + ', Water ' + w.water + ' a day' : ''));
    if (w.o2 < 5 || w.o2 > 35) { console.log('FAIL O2 out of range'); failed = true; }
  }
  if (!firsts.air || firsts.air > AIR_BY) { console.log('FAIL chapter 2 ' + k + ': the first air-breathers on day ' + (firsts.air || 'never') + ', wanted by day ' + AIR_BY); failed = true; }
  if (!firsts.land || firsts.land > LAND_BY) { console.log('FAIL chapter 2 ' + k + ': the first land colony on day ' + (firsts.land || 'never') + ', wanted by day ' + LAND_BY); failed = true; }
  if (firsts.land && !landMade) { console.log('FAIL chapter 2 ' + k + ': the land colony\'s plants make no Sugar'); failed = true; }
}
if (failed) process.exit(1);
console.log('\neconomy-check: ok');
