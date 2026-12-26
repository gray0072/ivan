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
// Session 12c, chapter 3 (spec/chapter3.md › 7.2–7.3, › 14 "12c"): each kingdom on Medium plays the capital in the Coal
// Swamp twice — a player of plants only (the Gene Vault, Colony Centre 2, the Plant Meadow 2, the Algae Garden 2, the
// Grove, Nests 3–4, Colony Centre 3) and the same player with a Peat Bog (built at Colony Centre 2 and raised to level 2
// with the Grove); the Peat is captured on day 2 with the coal blueprint, the Swamp Mud on day 4. It prints O₂ and the
// CO₂ bar by week, the day O₂ reaches 23, 25, 27 and 28 %, and the bog's choice in numbers (the C it buried, the O₂ it
// gave, the Coal Seam it left at pulse 1), and fails when O₂ reaches 23 % after day O2_23_BY (22: by week 3) in either
// run, 25 % after day O2_25_BY (29: by week 4) with the bog or after O2_25_LATE (35) without it, when the bog does not
// raise O₂ by pulse 1, or when either run could see a fire (a player who buries little never sees a fire): a week that
// starts with O₂ at FIRE_RISK_O2 or more early enough for its fire to burn before the end (session 12g: a fire is
// announced at a week's start and burns at the next one, so O₂ that reaches the risk after the last such week start —
// Flora with a bog kept all game, day 48 of 50 — brings no fire; it is printed as a line, not a failure).
// Session 13c, chapter 4 (spec/chapter4.md › 7.2–7.3, 9.1, › 14 "13c"): each kingdom on Medium plays the capital in the
// rift (Horsetail Reeds and Lake Mud on day 2, the wax blueprint on day 3, assembled when its C is there; the Gene Vault,
// Colony Centre 2, the Plant Meadow 2, the Algae Garden 2, the Grove, Colony Centre 3, the Seed Meadow, the Cycad
// Garden) and, on day 8, founds a settlement on the desert site by a waterhole (siteDes2, west of the rift, far from
// other water: a desert army set there; its Meadow is set by the day, the same in both runs: level 1, level 2 from
// day 15, the Cycad Garden from day 29) — twice, with the waterholes and with none on the map. It prints by
// week the weather, the settlement's Water a day, the Sugar a day its Meadow can make with that Water (and what it made:
// less when the shared atoms run short, as the check gathers none after day 2), O₂ and the CO₂ bar, and fails
// when O₂ 18 % comes after day O2_18_BY (14: week 2) or 19 % after day O2_19_BY (28: week 4), when a dry week does not
// cut the desert's Water, when the waterhole adds no Water, or when O₂ reaches the fire risk (spec › 7.3: no fire weeks).
// Session 14c, chapter 5 (spec/chapter5.md › 7.2–7.3, 9.1, › 14 "14c"): each kingdom on Medium plays the capital in the
// Delta (the Delta Mud and the Swamp Cypress Litter on day 2; the Gene Vault, Colony Centre 2, the Plant Meadow 2, the
// Algae Garden 2, Colony Centre 3, the Meadow up to the Cycad Garden; a few creatures a day into the garrison) to the end
// of the chapter twice: with the asteroid's Light (5 % from the impact, day 44) and with Light 100 all chapter. It prints
// by week O₂, the CO₂ bar, the Sugar the photosynthesis made and Light, and fails when O₂ 22 % comes after day O2_22_BY
// (14) or 23 % after day O2_23_5_BY (28) — the gates of levels 4 and 5 —, when the impact does not cut the Sugar of light
// to at most a tenth, or when O₂ does not fall in the dark week (photosynthesis stops, breathing goes on).
// Session 15c (docs/owner-notes-1.md notes 4 and 10), every run: the stock card's net a day (sim/economy.js dayFlows) is
// what endDay adds to each atom and molecule, day by day, in a game of each chapter 1–5; a settlement's building at level
// 1 says "Top level for a settlement." and none asks for "the Colony Centre to level N"; a town's asks for the capital's
// Centre; a settlement's Economy line (colonyFlows) is its SETTLE_C and it has a name of its own (colonyName).
// Session 16c (spec/chapter6.md › 6.8, 9.2), every run: chapter 6 with warm creatures — the stock card's net with their
// night food is what endDay changes (fed, and with the Sugar running out), each army and garrison pays its food over
// 14 nights, the stock card names them ("Warm blood"), with no Sugar they are hungry and nobody dies, fed again they are
// not, fat on the Leader (`warmFree`) feeds its army, chapters 1–5 have no warm creature.
// Run: node kingdoms-of-life/tools/economy-check.js [--lime] [--quiet] [--ch1 | --ch2 | --ch3 | --ch4 | --ch5]

const load = require('./sim-load');
const LIME = process.argv.includes('--lime'), QUIET = process.argv.includes('--quiet');
const ONLY1 = process.argv.includes('--ch1'), ONLY2 = process.argv.includes('--ch2'), ONLY3 = process.argv.includes('--ch3'), ONLY4 = process.argv.includes('--ch4');
const ONLY5 = process.argv.includes('--ch5');
const O2_22_BY = 14, O2_23_5_BY = 28, CH5_DAYS = 50;
const O2_18_BY = 14, O2_19_BY = 28, CH4_DAYS = 49;
const O2_23_BY = 22, O2_25_BY = 29, O2_25_LATE = 35, CH3_DAYS = 49;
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
        const c = unitPrice(nestUnit(tier).u);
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

if (!ONLY2 && !ONLY3 && !ONLY4 && !ONLY5) for (const d of ['easy', 'medium', 'hard']) {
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
if (!ONLY1 && !ONLY3 && !ONLY4 && !ONLY5) for (const k of ['arthropods', 'sea', 'micro']) {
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
// ── chapter 3: the air, the Peat Bog and its choice (session 12c) ──
const CH3_PLAN = [['genes', 1], ['centre', 2], ['meadow', 2], ['garden', 2], ['meadow', 3], ['nest3', 1], ['centre', 3], ['garden', 3], ['nest4', 1]];
const CH3_PLAN_BOG = [['genes', 1], ['centre', 2], ['peatBog', 1], ['meadow', 2], ['garden', 2], ['meadow', 3], ['peatBog', 2], ['nest3', 1], ['centre', 3], ['garden', 3], ['nest4', 1]];
function playCh3(kingdom, bog) {
  const ctx = load();
  return JSON.parse(ctx.run(`(() => {
    newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 3, seed: 1 });
    const cap = G.colonies[0], weeks = [], at = {}, week = { bog: 0 };
    let o2Bog = 0, seam = 0, fires = 0, warnDay = 0;
    const plan = ${JSON.stringify(bog ? CH3_PLAN_BOG : CH3_PLAN)};
    GameEvents.on('fire', () => { fires++; });
    for (let day = 1; day <= ${CH3_DAYS}; day++) {
      // day 2: the Peat (unguarded, next to the capital) and the coal blueprint (its weak near guard); day 4: the Swamp Mud
      if (day === 2) { objectById('srcPeat').owner = 'player'; if (!G.bp.known.includes('coal')) G.bp.known.push('coal'); }
      if (day === 4) objectById('srcMud').owner = 'player';
      for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
      for (const [k, lvl] of plan) { if ((cap.b[k] || 0) >= lvl) continue; const r = canBuild(cap, k); if (r.ok) build(cap, k); if (r.ok || !r.lock) break; }
      for (const t of [1, 2, 3, 4]) if (cap.b['nest' + t]) { const n = maxHire(cap, t); if (n > 0) hire(cap, t, n, undefined, 'garrison'); }
      const out = endDay();
      if (!out) break;
      if (out.bog) { week.bog += out.bog.buried; o2Bog += out.bog.o2; }
      if (out.pulse && out.pulse.seams) seam = out.pulse.seams.reduce((a, x) => a + x.n, 0);
      for (const p of [23, 25, 27, 28, FIRE_RISK_O2]) if (!at[p] && G.o2 >= p) at[p] = G.day;
      // (a week start with the fire risk whose fire would still burn before the end: G.catDay)
      if (!warnDay && (G.day - 1) % DAYS_PER_WEEK === 0 && G.o2 >= FIRE_RISK_O2 && G.day + DAYS_PER_WEEK < G.catDay) warnDay = G.day;
      if ((G.day - 1) % DAYS_PER_WEEK === 0) { weeks.push({ week: weekOf(G.day - 1), o2: G.o2, co2: G.co2, bog: week.bog, b: Object.assign({}, cap.b) }); week.bog = 0; }
    }
    return JSON.stringify({ weeks, at, buried: G.buried || 0, o2Bog, seam, fires, warnDay, lastWarn: G.catDay - 1 - DAYS_PER_WEEK - ((G.catDay - 1 - DAYS_PER_WEEK - 1) % DAYS_PER_WEEK), pulseDay: pulseDay(0) });
  })()`));
}
FIRE_RISK_O2 = load().run('FIRE_RISK_O2');
if (!ONLY1 && !ONLY2 && !ONLY4 && !ONLY5) for (const k of CHAPTERS3_KINGDOMS()) {
  const plain = playCh3(k, false), bog = playCh3(k, true);
  console.log('\n== chapter 3, ' + k + ', medium — O₂ 23 % on day ' + (plain.at[23] || '-') + ' / ' + (bog.at[23] || '-') + ' (plants only / with a Peat Bog), 25 % on day ' +
    (plain.at[25] || '-') + ' / ' + (bog.at[25] || '-') + ', 27 % on day ' + (plain.at[27] || '-') + ' / ' + (bog.at[27] || '-') + ', 28 % on day ' + (plain.at[28] || '-') + ' / ' + (bog.at[28] || '-'));
  console.log('  the bog\'s choice: it buried ' + bog.buried + ' C before pulse 1 (day ' + bog.pulseDay + ') for +' + bog.o2Bog.toFixed(2) + ' % O₂ (' + (bog.o2Bog / Math.max(1, bog.buried / 6)).toFixed(2) + ' % for each 6 C that would have made a Sugar), then a Coal Seam of ' + bog.seam + ' C a day');
  if (!QUIET) for (const [name, r] of [['plants', plain], ['bog', bog]]) console.log('  ' + name + ': ' + r.weeks.map((w) => 'w' + w.week + ' O2 ' + w.o2.toFixed(2) + (w.bog ? ' (buried ' + w.bog + ')' : '') + ' CO2 ×' + w.co2.toFixed(2)).join(' · '));
  for (const [name, r] of [['plants only', plain], ['with a Peat Bog', bog]]) {
    if (!r.at[23] || r.at[23] > O2_23_BY) { console.log('FAIL chapter 3 ' + k + ' (' + name + '): O₂ 23 % on day ' + (r.at[23] || 'never') + ', wanted by day ' + O2_23_BY); failed = true; }
    // (session 12g: Flora's Nests make Sugar, so its plants push O₂ faster than the other kingdoms: with a bog kept all
    // game O₂ reaches the fire risk on day 48, after the last week start whose fire could burn before the end — no fire
    // comes. Only a fire week that can burn is a failure)
    if (r.warnDay || r.fires) {
      console.log('FAIL chapter 3 ' + k + ' (' + name + '): O₂ ' + FIRE_RISK_O2 + ' % at the start of the week of day ' + (r.warnDay || '-') + ': a fire week' + (r.fires ? ' (' + r.fires + ' fires)' : ''));
      failed = true;
    } else if (r.at[FIRE_RISK_O2]) {
      console.log('  ' + k + ' (' + name + '): O₂ reaches the fire risk ' + FIRE_RISK_O2 + ' % on day ' + r.at[FIRE_RISK_O2] + ', after the last week start whose fire could burn before the end (day ' + r.lastWarn + '): no fire');
    }
    for (const w of r.weeks) if (w.o2 < 5 || w.o2 > 35) { console.log('FAIL O2 out of range'); failed = true; }
  }
  if (!bog.at[25] || bog.at[25] > O2_25_BY) { console.log('FAIL chapter 3 ' + k + ': with a Peat Bog O₂ 25 % on day ' + (bog.at[25] || 'never') + ', wanted by day ' + O2_25_BY); failed = true; }
  if (!plain.at[25] || plain.at[25] > O2_25_LATE) { console.log('FAIL chapter 3 ' + k + ': with plants only O₂ 25 % on day ' + (plain.at[25] || 'never') + ', wanted by day ' + O2_25_LATE); failed = true; }
  if (!(bog.o2Bog > 0) || !bog.seam) { console.log('FAIL chapter 3 ' + k + ': the Peat Bog buried nothing or left no Coal Seam'); failed = true; }
}
// ── session 13c: chapter 4, the monsoon and the water ──
const FIRE_RISK_O2_4 = load().run('FIRE_RISK_O2');
const CH4_PLAN = [['genes', 1], ['centre', 2], ['meadow', 2], ['garden', 2], ['meadow', 3], ['centre', 3], ['garden', 3], ['meadow', 4], ['meadow', 5]];
function playCh4(kingdom, holes) {
  const ctx = load();
  return JSON.parse(ctx.run(`(() => {
    newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 4, seed: 1, fixedMap: true });
    if (!${holes}) G.objects = G.objects.filter((o) => o.t !== 'waterhole');
    const cap = G.colonies[0], weeks = [], at = {};
    let set = null, wk = { water: [], sugar: [], made: [] };
    // a desert army for the settlement (a wild creature of 🐾 ☀: the check measures water, not the kingdom's line)
    const desertUnit = Object.keys(UNITS).find((u) => UNITS[u].chapter === 4 && UNITS[u].kingdom === '${kingdom}' && canLive({ u, v: null, n: 1 }, ['land', 'drought'])) || 'proganochelys';
    for (let day = 1; day <= ${CH4_DAYS}; day++) {
      if (day === 2) { objectById('srcReeds').owner = 'player'; objectById('srcMud').owner = 'player'; }
      if (day === 3 && !G.bp.known.includes('wax')) G.bp.known.push('wax');
      if (day === 8 && !set) {
        const s = objectById('siteDes2'), g = guardOf(s);
        if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
        const l = selLeader(); l.army.push({ u: desertUnit, v: null, n: SETTLE_MIN, hurt: 0 }); l.x = s.x; l.y = s.y;
        G.stock.sugar += 30;
        const r = settle(l, [l.army.length - 1]);
        set = r.ok ? G.colonies.find((c) => !c.capital) : null;
        if (!set) return JSON.stringify({ fail: 'no settlement: ' + r.why });
      }
      for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
      // the settlement's Meadow is set by the day, the same in both runs (Water, not the build order, makes the difference)
      if (set) set.b.meadow = day < 15 ? 1 : day < 29 ? 2 : (G.bp.assembled.includes('wax') ? 5 : 2);
      for (const [k, lvl] of ${JSON.stringify(CH4_PLAN)}) { if ((cap.b[k] || 0) >= lvl) continue; const r = canBuild(cap, k); if (r.ok) build(cap, k); if (r.ok || !r.lock) break; }
      for (const t of [1, 2, 3, 4]) if (cap.b['nest' + t]) { const n = maxHire(cap, t); if (n > 0 && G.stock.sugar > 60) hire(cap, t, Math.min(n, 4), undefined, 'garrison'); }
      if (set) {
        const w = colonyWater(set), e = planProcesses(G.stock).list.find((x) => x.col === set && x.key === 'meadow');
        wk.water.push(w ? w.n : 0); wk.sugar.push(e ? e.cap : 0); wk.made.push(e ? e.made : 0); wk.lvl = set.b.meadow || 0; wk.full = e ? (e.full || e.cap) : 0;
      }
      const week = weekOf(G.day), weather = weatherNow();
      const out = endDay();
      if (!out) break;
      for (const p of [18, 19, 20]) if (!at[p] && G.o2 >= p) at[p] = G.day;
      if ((G.day - 1) % DAYS_PER_WEEK === 0) { weeks.push({ week, weather, o2: G.o2, co2: G.co2, water: wk.water, sugar: wk.sugar, made: wk.made, lvl: wk.lvl, full: wk.full, cap: Object.assign({}, cap.b) }); wk = { water: [], sugar: [], made: [] }; }
    }
    return JSON.stringify({ weeks, at, unit: desertUnit, cycad: !!G.bp.assembled.includes('wax') });
  })()`));
}
if (!ONLY1 && !ONLY2 && !ONLY3 && !ONLY5) for (const k of load().run('CHAPTERS[4].kingdoms.slice()')) {
  const wet = playCh4(k, true), none = playCh4(k, false);
  if (wet.fail || none.fail) { console.log('FAIL chapter 4 ' + k + ': ' + (wet.fail || none.fail)); failed = true; continue; }
  console.log('\n== chapter 4, ' + k + ', medium — O₂ 18 % on day ' + (wet.at[18] || '-') + ', 19 % on day ' + (wet.at[19] || '-') + ', 20 % on day ' + (wet.at[20] || '-') + ' (the desert settlement of ' + wet.unit + '; wax ' + (wet.cycad ? 'assembled' : 'not assembled') + ')');
  const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : 0);
  const row = (w) => 'w' + w.week + ' ' + (w.weather === 'wet' ? 'wet' : 'dry') + ' O2 ' + w.o2.toFixed(2) + ' CO2 ×' + w.co2.toFixed(2);
  const des = (w) => (w.water.length ? 'Water ' + Math.min(...w.water) + '–' + Math.max(...w.water) + ', Sugar ' + avg(w.sugar).toFixed(1) + '/' + w.full + ' a day by Water, made ' + avg(w.made).toFixed(1) + ' (Meadow ' + w.lvl + ')' : '—');
  if (!QUIET) for (let i = 0; i < wet.weeks.length; i++) console.log('  ' + row(wet.weeks[i]) + ' · with a waterhole: ' + des(wet.weeks[i]) + ' · without: ' + des(none.weeks[i]));
  if (!wet.at[18] || wet.at[18] > O2_18_BY) { console.log('FAIL chapter 4 ' + k + ': O₂ 18 % on day ' + (wet.at[18] || 'never') + ', wanted by day ' + O2_18_BY); failed = true; }
  if (!wet.at[19] || wet.at[19] > O2_19_BY) { console.log('FAIL chapter 4 ' + k + ': O₂ 19 % on day ' + (wet.at[19] || 'never') + ', wanted by day ' + O2_19_BY); failed = true; }
  if (wet.weeks.some((w) => w.o2 >= FIRE_RISK_O2_4)) { console.log('FAIL chapter 4 ' + k + ': O₂ reaches the fire risk ' + FIRE_RISK_O2_4 + ' %'); failed = true; }
  const wW = wet.weeks.filter((w) => w.water.length && w.weather === 'wet'), wD = wet.weeks.filter((w) => w.water.length && w.weather === 'dry');
  const nW = none.weeks.filter((w) => w.water.length && w.weather === 'wet'), nD = none.weeks.filter((w) => w.water.length && w.weather === 'dry');
  const first = (l) => (l.length ? l[0].water[0] : null);
  console.log('  the desert site: Water ' + first(nW) + ' / ' + first(nD) + ' (wet / dry) far from water, ' + first(wW) + ' / ' + first(wD) + ' with a waterhole');
  if (!(first(nW) > first(nD))) { console.log('FAIL chapter 4 ' + k + ': a dry week does not cut the desert\'s Water'); failed = true; }
  if (!(first(wW) > first(nW))) { console.log('FAIL chapter 4 ' + k + ': the waterhole adds no Water'); failed = true; }
}
// ── session 14c: chapter 5, Light and photosynthesis ──
const CH5_PLAN = [['genes', 1], ['centre', 2], ['meadow', 2], ['garden', 2], ['meadow', 3], ['centre', 3], ['garden', 3], ['meadow', 4], ['meadow', 5]];
function playCh5(kingdom, dark) {
  const ctx = load();
  return JSON.parse(ctx.run(`(() => {
    // Light 100 all chapter: the asteroid's pulse without its \`light\` (so no dark week either)
    if (!${dark}) { const p = CHAPTERS[5].cat.pulses.find((x) => x.light !== undefined); delete p.light; delete p.starve; }
    newGame({ kingdom: '${kingdom}', difficulty: 'medium', chapter: 5, seed: 1, fixedMap: true });
    const cap = G.colonies[0], weeks = [], at = {}, days = [];
    let wk = { photo: 0, light: [] }, impact = null;
    for (let day = 1; day <= ${CH5_DAYS}; day++) {
      if (day === 2) { objectById('srcMud').owner = 'player'; objectById('srcCypress').owner = 'player'; }
      for (const id of G.bp.known) { const m = MOLECULES[id]; if (m.kind === 'building' && !G.bp.assembled.includes(id) && !shortOf(m.cost)) assemble(id, asmSolve(id)); }
      for (const [k, lvl] of ${JSON.stringify(CH5_PLAN)}) { if ((cap.b[k] || 0) >= lvl) continue; const r = canBuild(cap, k); if (r.ok) build(cap, k); if (r.ok || !r.lock) break; }
      for (const t of [1, 2, 3]) if (cap.b['nest' + t]) { const n = maxHire(cap, t); if (n > 0 && G.stock.sugar > 60) hire(cap, t, Math.min(n, 3), undefined, 'garrison'); }
      const week = weekOf(G.day);
      const out = endDay();
      if (!out) break;
      const photo = (out.made.made.sugar || 0) + (out.sugar || 0);   // the Algae Garden, the Meadows, Flora's Nests (all × Light)
      days.push({ day: G.day, photo, light: lightNow(), o2: G.o2 });
      if (out.pulse && out.pulse.light) impact = { day: G.day, o2: G.o2, light: out.pulse.light };
      wk.photo += photo; wk.light.push(lightNow());
      for (const p of [22, 23]) if (!at[p] && G.o2 >= p) at[p] = G.day;
      if ((G.day - 1) % DAYS_PER_WEEK === 0) { weeks.push({ week, o2: G.o2, co2: G.co2, photo: wk.photo, light: Math.min(...wk.light), cap: Object.assign({}, cap.b) }); wk = { photo: 0, light: [] }; }
    }
    return JSON.stringify({ weeks, at, days, impact, end: { day: G.day, o2: G.o2 } });
  })()`));
}
if (!ONLY1 && !ONLY2 && !ONLY3 && !ONLY4) for (const k of load().run('CHAPTERS[5].kingdoms.slice()')) {
  const dark = playCh5(k, true), lit = playCh5(k, false);
  console.log('\n== chapter 5, ' + k + ', medium — O₂ 22 % on day ' + (dark.at[22] || '-') + ', 23 % on day ' + (dark.at[23] || '-') + (dark.impact ? '; the impact on day ' + dark.impact.day + ': Light ' + dark.impact.light.was + ' → ' + dark.impact.light.now + ' %' : ''));
  if (!QUIET) for (let i = 0; i < dark.weeks.length; i++) {
    const d = dark.weeks[i], l = lit.weeks[i] || d;
    console.log('  w' + d.week + ' Light ' + d.light + ' % · Sugar of light ' + d.photo + ' (Light 100: ' + l.photo + ') · O2 ' + d.o2.toFixed(2) + ' (' + l.o2.toFixed(2) + ') · CO2 ×' + d.co2.toFixed(2));
  }
  if (!dark.at[22] || dark.at[22] > O2_22_BY) { console.log('FAIL chapter 5 ' + k + ': O₂ 22 % on day ' + (dark.at[22] || 'never') + ', wanted by day ' + O2_22_BY); failed = true; }
  if (!dark.at[23] || dark.at[23] > O2_23_5_BY) { console.log('FAIL chapter 5 ' + k + ': O₂ 23 % on day ' + (dark.at[23] || 'never') + ', wanted by day ' + O2_23_5_BY); failed = true; }
  if (!dark.impact) { console.log('FAIL chapter 5 ' + k + ': no impact with Light'); failed = true; continue; }
  // the days after the impact: the Sugar of light with Light 5 against Light 100
  const after = (r) => r.days.filter((x) => x.day > dark.impact.day + 1), sum = (a) => a.reduce((s, x) => s + x.photo, 0);
  const sd = sum(after(dark)), sl = sum(after(lit));
  console.log('  after the impact: Sugar of light ' + sd + ' (Light 100: ' + sl + '), O₂ ' + dark.impact.o2.toFixed(2) + ' → ' + dark.end.o2.toFixed(2) + ' on day ' + dark.end.day + ' (Light 100: ' + lit.end.o2.toFixed(2) + ')');
  if (!(sl > 0) || sd > sl / 10) { console.log('FAIL chapter 5 ' + k + ': the impact cut the Sugar of light only to ' + sd + ' of ' + sl); failed = true; }
  if (!(dark.end.o2 < dark.impact.o2) || !(dark.end.o2 < lit.end.o2)) { console.log('FAIL chapter 5 ' + k + ': O₂ does not fall in the dark week'); failed = true; }
}
function CHAPTERS3_KINGDOMS() { return load().run('CHAPTERS[3].kingdoms.slice()'); }
var FIRE_RISK_O2;
// ── session 15c (the owner's notes 4 and 10) ──
// (a) the stock card's net a day (sim/economy.js dayFlows) is what endDay adds to the stock, every atom and molecule,
// every day — chapter 1 with the chain built and sources owned, chapter 2 with a land colony, chapter 3 with a Peat Bog,
// chapter 4 and 5 plain — and a colony's lines (colonyFlows) add up to the whole but the sources and the armies;
// (b) a settlement's building at level 1 says its top ("Top level for a settlement.", top: true), never "Raise the
// Colony Centre", and a town's says the capital's Centre.
{
  const ctx = load();
  const res = JSON.parse(ctx.run(`(() => {
    const bad = [], games = [];
    const play = (name, setup, days) => {
      setup();
      let n = 0;
      for (let d = 0; d < days && !G.result; d++) {
        const f = dayFlows(), before = Object.assign({}, G.stock);
        endDay();
        for (const k of ['C', 'N', 'P', 'sugar', 'protein', 'dna']) {
          const got = Math.round(((G.stock[k] || 0) - (before[k] || 0)) * 1000) / 1000, want = Math.round(f[k].net * 1000) / 1000;
          if (got !== want) bad.push(name + ' day ' + G.day + ' ' + k + ': the card says ' + want + ', the stock moved ' + got);
          else n++;
        }
      }
      games.push(name + ' ' + n);
    };
    play('ch1', () => { newGame({ kingdom: 'sea', difficulty: 'medium', seed: 5 }); G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown(); G.stock.sugar = 300; G.stock.C = 400;
      for (const id of ['srcUp', 'srcPhos']) { const o = objectById(id); if (o) o.owner = 'player'; }
      const col = capital(); build(col, 'garden'); endDay(); build(col, 'protein'); endDay(); build(col, 'genes'); endDay(); }, 10);
    play('ch2', () => { newGame({ kingdom: 'micro', difficulty: 'medium', chapter: 2, seed: 7 }); Cheats.allBlueprints(); Cheats.assembleKnown(); Cheats.resources(); Cheats.buildAll(); }, 8);
    play('ch3', () => { newGame({ kingdom: 'flora', difficulty: 'medium', chapter: 3, seed: 9 }); Cheats.allBlueprints(); Cheats.assembleKnown(); Cheats.resources(); Cheats.buildAll(); }, 8);
    play('ch4', () => { newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 4, seed: 11 }); Cheats.allBlueprints(); Cheats.assembleKnown(); Cheats.resources(); Cheats.buildAll(); }, 8);
    play('ch5', () => { newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 5, seed: 13 }); Cheats.allBlueprints(); Cheats.assembleKnown(); Cheats.resources(); Cheats.buildAll(); }, 8);
    // session 16c: chapter 6 with warm creatures in an army and a garrison (their night food is in the net), once fed and
    // once with the Sugar running out (the hungry eat nothing: the net says so too)
    const warm6 = () => { const l = selLeader(); l.army = [makeStack('lemming', 20), makeStack('northernBat', 8)]; capital().garrison.push(makeStack('mammoth', 8)); };
    play('ch6', () => { newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 6, seed: 15 }); warm6(); }, 10);
    play('ch6-hungry', () => { newGame({ kingdom: 'reptiles', difficulty: 'medium', chapter: 6, seed: 17 }); warm6(); G.stock.sugar = 6; for (const c of G.colonies) { delete c.b.garden; delete c.b.meadow; } }, 6);
    // (b) a settlement on chapter 1's cold site, its Algae Garden at level 1
    newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 3 }); Cheats.resources(); G.bp.known.push('glucose'); Cheats.assembleKnown();
    const site = objectById('siteCold1'), g = guardOf(site); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
    const l = selLeader(); l.army.push(makeStack('asaphus', 14, 'env')); l.x = site.x; l.y = site.y; settle(l, [l.army.length - 1]);
    const set = G.colonies[1];
    const tops = [];
    if (!set) bad.push('no settlement founded');
    else {
      // its line in the colonies list before it builds: the settlement's own C
      const cf = colonyFlows(set);
      if (cf.C !== SETTLE_C) bad.push('the settlement’s Economy line: C ' + cf.C + ', wanted ' + SETTLE_C);
      set.b.garden = 1;
      const r = canBuild(set, 'garden');
      if (r.ok || !r.top || !r.settlementTop || r.why !== 'Top level for a settlement.') bad.push('a settlement’s Algae Garden 1: ' + JSON.stringify({ ok: r.ok, why: r.why }));
      for (const k in BUILDINGS) { const x = canBuild(set, k); if (!x.ok && /Colony Centre to level/.test(x.why)) bad.push('a settlement’s ' + k + ': ' + x.why); tops.push(k + ':' + (x.ok ? 'ok' : x.top ? 'top' : 'no')); }
      if (!colonyName(set) || colonyName(set) === colonyName(capital())) bad.push('the settlement has no name of its own: ' + colonyName(set));
    }
    // a town (chapter 3): its levels follow the capital's Centre, said so
    newGame({ kingdom: 'sea', difficulty: 'medium', chapter: 3, seed: 3, fixedMap: true }); Cheats.resources(); Cheats.allBlueprints(); Cheats.assembleKnown();
    capital().b.centre = 2; const s3 = objectById('siteUp1');
    const t = { id: 'setT', x: s3.x, y: s3.y, capital: false, site: s3.id, b: { townHall: 1, protein: 2 }, avail: {}, garrison: [], builtDay: 0 };
    G.colonies.push(t);
    const r3 = canBuild(t, 'protein');
    if (r3.ok || !/capital's Colony Centre/.test(r3.why)) bad.push('a town’s Protein Factory 3: ' + JSON.stringify({ ok: r3.ok, why: r3.why }));
    return JSON.stringify({ bad, games, tops });
  })()`));
  console.log('\n== session 15c: the stock card\'s net a day = the stock\'s move (' + res.games.join(', ') + ' lines checked); a settlement\'s buildings: ' + res.tops.join(' '));
  for (const b of res.bad) { console.log('FAIL ' + b); failed = true; }
}

// ── the names of the colonies (data/colonynames.js): every kingdom has more of them than a map has places for a colony,
// none twice, in every language ──
{
  const res = JSON.parse(load().run(`(() => {
    const bad = [];
    let most = 0;
    for (const id in MAPS) most = Math.max(most, 1 + (MAPS[id].objects || []).filter((o) => o.t === 'site').length);
    for (const k in KINGDOMS) {
      if (!Object.values(CHAPTERS).some((c) => (c.kingdoms || []).includes(k))) continue;   // (not a player's kingdom)
      const L = COLONY_NAMES[k] || [];
      if (L.length < Math.max(20, most)) bad.push(k + ': ' + L.length + ' names, wanted ' + Math.max(20, most));
      for (const [lang, D] of [['en', null], ['ru', TEXT_RU], ['sv', TEXT_SV]]) {
        const w = L.map((n) => D ? D[n] : n);
        if (w.some((x) => !x) || new Set(w).size !== w.length) bad.push(k + ' ' + lang + ': a name is missing or comes twice: ' + w.filter((x, i) => !x || w.indexOf(x) !== i).join(', '));
      }
    }
    return JSON.stringify({ bad, most });
  })()`));
  console.log('\n== the names of the colonies: enough for ' + res.most + ' colonies in every kingdom, none twice');
  for (const b of res.bad) { console.log('FAIL ' + b); failed = true; }
}

// ── session 16c (spec/chapter6.md › 6.8, 9.2): warm blood eats Sugar every night ──
// Chapter 6 on Medium, a Leader with chapter 5's start army of Mammals (20 lemmings, 8 northern bats: 0.7 Sugar a night)
// and the capital's garrison of 8 mammoths (3.2): for 14 nights each army and garrison pays its food (round(food × 14)
// ± 1, the stock stays whole); the stock card's "Warm blood" lines name each of them; with no Sugar and no plants
// both are hungry, nobody dies, and once Sugar is back they eat and are hungry no more; a Leader with fat (the flag
// `warmFree`) eats nothing; chapters 1–5 have no warm creature, so no night food.
{
  const ctx = load();
  const res = JSON.parse(ctx.run(`(() => {
    const bad = [], info = [];
    newGame({ kingdom: 'arthropods', difficulty: 'medium', chapter: 6, seed: 21 });
    const l = selLeader(), cap = capital();
    l.army = [makeStack('lemming', 20), makeStack('northernBat', 8)];
    cap.garrison.push(makeStack('mammoth', 8));
    const paid = { army: 0, cap: 0 }, foodA = armyFood(l.army), foodC = armyFood(cap.garrison);
    const f0 = dayFlows(), lines = f0.sugar.use.filter((e) => e.warm).map((e) => (e.leader ? 'army' : 'garrison') + ' ' + e.n);
    if (!f0.sugar.use.some((e) => e.warm && e.col === cap.id) || !f0.sugar.use.some((e) => e.warm && e.leader === l.id)) bad.push('the stock card has no Warm blood line for both: ' + JSON.stringify(f0.sugar.use));
    for (let d = 0; d < 14; d++) {
      G.stock.sugar = 500;
      const r = endDay();
      for (const e of (r.warm && r.warm.ate) || []) { if (e.leader) paid.army += e.n; else paid.cap += e.n; }
      if (r.warm && r.warm.hungry.length) bad.push('day ' + G.day + ': hungry with 500 Sugar');
    }
    const want = { army: Math.round(foodA * 14), cap: Math.round(foodC * 14) };
    info.push('food a night: army ' + foodA + ', garrison ' + foodC + '; paid in 14 nights: army ' + paid.army + ' (food × 14 = ' + want.army + '), garrison ' + paid.cap + ' (' + want.cap + '); lines on the first night: ' + lines.join(', '));
    if (Math.abs(paid.army - want.army) > 1 || Math.abs(paid.cap - want.cap) > 1) bad.push('the paid food is not the food of › 6.8: ' + JSON.stringify({ paid, want }));
    if (Math.abs(foodA - 0.72) > 1e-9 || Math.abs(foodC - 3.2) > 1e-9) bad.push('the food a night: army ' + foodA + ' (want 0.72), garrison ' + foodC + ' (want 3.2)');
    // no Sugar and no plants: hungry, nobody dies
    G.stock.sugar = 0; G.stock.C = 0;
    for (const c of G.colonies) { delete c.b.garden; delete c.b.meadow; }
    for (const o of G.objects) if (o.t === 'source' && o.owner === 'player') o.owner = null;
    const n0 = l.army.map((s) => s.n).concat(cap.garrison.map((s) => s.n)).join(',');
    let hungryDays = 0;
    for (let d = 0; d < 3; d++) { const r = endDay(); if (r.warm && r.warm.hungry.length) hungryDays++; }
    const n1 = l.army.map((s) => s.n).concat(cap.garrison.map((s) => s.n)).join(',');
    if (!cap.garrison.some((s) => s.u === 'mammoth' && s.hungry)) bad.push('the mammoths are not hungry with no Sugar');
    if (n0 !== n1) bad.push('hunger took creatures: ' + n0 + ' → ' + n1);
    if (!hungryDays) bad.push('nobody was hungry in 3 nights with no Sugar');
    // Sugar back: they eat, nobody is hungry
    G.stock.sugar = 100; endDay();
    if (l.army.some((s) => s.hungry) || cap.garrison.some((s) => s.hungry)) bad.push('still hungry after a night with Sugar');
    info.push('no Sugar: hungry on ' + hungryDays + ' of 3 nights, creatures ' + n0 + ' → ' + n1 + '; fed again: hungry ' + (l.army.concat(cap.garrison).some((s) => s.hungry)));
    // fat on the Leader (the flag 16d's blueprint sets): its army eats nothing
    MOLECULES.__fatTest = { bonus: { warmFree: true } }; l.mol = (l.mol || []).concat('__fatTest');
    const wf = dayFlows().sugar.use.filter((e) => e.warm && e.leader);
    G.stock.sugar = 0; const rf = endDay();
    if (wf.length || l.army.some((s) => s.hungry) || !(rf.warm && rf.warm.free.length)) bad.push('fat: the army still eats ' + JSON.stringify(wf));
    l.mol = l.mol.filter((m) => m !== '__fatTest'); delete MOLECULES.__fatTest;
    // chapters 1–5: no warm creature in any line
    for (let ch = 1; ch <= 5; ch++) for (const k of CHAPTERS[ch].kingdoms) for (const u of (KINGDOMS[k].lines[ch] || []).flat()) if (UNITS[u] && UNITS[u].warm) bad.push('chapter ' + ch + ' has a warm creature: ' + u);
    return JSON.stringify({ bad, info });
  })()`));
  console.log('\n== session 16c: warm blood eats — ' + res.info.join('; '));
  for (const b of res.bad) { console.log('FAIL ' + b); failed = true; }
}

if (failed) process.exit(1);
console.log('\neconomy-check: ok');
