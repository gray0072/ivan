'use strict';

// Kingdoms of Life — settlements (spec/adventure.md › Settlements, spec/evolution.md › The main rule). A Leader standing
// on a free settlement site (an object `site`, its guard beaten) founds a settlement by leaving creatures there —
// whole stacks or part of a stack (session 7a, as a split in HMM3): at least SETTLE_MIN creatures together, every one
// of which can live in the biome (sim/habitat.js), and SETTLE_SUGAR Sugar; the Leader keeps at least one creature. A settlement is a colony (G.colonies, capital: false, `site`: the site's
// id) with a garrison and no buildings: it gives SETTLE_C C a day (sim/economy.js) and builds `settlement: true`
// buildings (sim/colony.js: a process that fits its biome, Nests 1–2 with half the growth). It is lost when a hunter
// beats its garrison (sim/hunters.js) or, in session 5b, when fewer than SETTLE_MIN of its creatures survive the
// catastrophe (sim/habitat.js colonyFate); the site can be taken again.
// Every can… returns { ok: true, … } or a refusal (spec/code.md › Ground rules). No DOM: emits `settled`,
// `settlementLost`, `refused`. Used by ui/cards.js (the site's card), the hunters, the tools.

// the free settlement site on a tile, or null
function siteAt(x, y) { const o = G.objects.find((s) => s.t === 'site' && s.x === x && s.y === y); return o || null; }
// the settlements (colonies that are not the capital)
function settlements() { return G.colonies.filter((c) => !c.capital); }

// the stacks of a Leader's army that can live on its tile (`at`: on that place instead, from its door) → their indices
function settlerStacks(leader, at = leader) {
  const cond = condAt(at.x, at.y);
  return leader.army.map((s, i) => i).filter((i) => canLive(leader.army[i], cond));
}
// the stacks to leave by default: every one that can live here, but the Leader keeps one (the smallest goes back
// to it when the rest are still enough)
function defaultSettlers(leader, at) {
  const list = settlerStacks(leader, at);
  if (list.length && list.length === leader.army.length) {
    const small = list.slice().sort((a, b) => leader.army[a].n - leader.army[b].n)[0];
    const rest = list.filter((i) => i !== small);
    if (rest.reduce((a, i) => a + leader.army[i].n, 0) >= SETTLE_MIN) return rest;
  }
  return list;
}

// session 15b (owner's note 2): what the site's card picks first — the weakest creatures that can live here, just
// SETTLE_MIN of them (the weakest kind first, then the next weakest), the rest stays with the Leader → [{ i, n }];
// with fewer than SETTLE_MIN that can live here, all of them (the refusal then says how many are short). The bot and
// settle() without a list still use defaultSettlers.
// Session 16h (the chapter 6 playtest: on the eve of the Great Cooling the Savanna's card offered 8 Purgatorius, who
// die there the next day, and left the 14 lemmings ☀ the goal line had hired for it at 0): the creatures that live
// through the pulses still to come in this biome are offered first (`lastsAt`), the weakest of them first.
function lastsAt(s, biome) {
  const P = catPulses();
  for (let k = pulsesDone() + 1; k <= P.length; k++) { const c = condStage(biome, k); if (c && !canLive(s, c)) return false; }
  return true;
}
function minSettlers(leader, at = leader) {
  const A = leader.army, biome = biomeAt(at.x, at.y), last = (i) => (lastsAt(A[i], biome) ? 0 : 1);
  const list = settlerStacks(leader, at).sort((a, b) => last(a) - last(b) || unitPower(A[a].u) - unitPower(A[b].u) || A[b].n - A[a].n);
  const out = [];
  let left = SETTLE_MIN;
  for (const i of list) {
    if (left <= 0) break;
    const k = Math.min(left, A[i].n);
    out.push({ i, n: k });
    left -= k;
  }
  return out;
}

// the refusal when nobody in the army can live here, with the way to a creature that can (hire it or open its variant)
function noSettlers(biome, cond) {
  const w = wayToLive(cond);
  if (!w) return refuse('The {biome} needs {cond}. No creature of your kingdom can live there yet.', { biome, cond });
  if (w.kind === 'evolve') {
    return refuse('The {biome} needs {cond}. Nobody in the army can live there: open the variant in the {b}\'s Evolution.', { biome, cond, b: 'nest' + w.tier },
      { go: { kind: 'evolve', tier: w.tier }, way: w });
  }
  return refuse('The {biome} needs {cond}. Nobody in the army can live there: hire {unit} in the {b}.', { biome, cond, unit: w.u, b: 'nest' + w.tier },
    { go: { kind: 'build', key: 'nest' + w.tier }, way: w });
}

// what to leave: a list of stack indices (whole stacks) or of { i, n } (n creatures of the stack i) → { i: n }
function settleCounts(leader, idx) {
  const out = {};
  for (const e of idx) {
    const i = typeof e === 'number' ? e : e.i, s = leader.army[i];
    if (!s || i in out) continue;
    const n = typeof e === 'number' ? s.n : Math.max(0, Math.min(s.n, Math.floor(e.n)));
    if (n > 0) out[i] = n;
  }
  return out;
}

// can the Leader found a settlement here leaving the stacks `idx` (indices of its army, or { i, n } for part of a
// stack; default: defaultSettlers) → { ok, site, stacks, counts, n, cost } or a refusal. `door`: the site the Leader stands
// beside (sim/leader.js doorStep): it founds from there and steps in as it does
function canSettle(leader, idx, door) {
  const site = door && doorStep(leader, door) ? door : siteAt(leader.x, leader.y);
  if (!site) return refuse('Stand on a settlement site to start a settlement.');
  if (colonyAt(site.x, site.y)) return refuse('There is a settlement here already.', {}, { done: true });
  const biome = biomeAt(site.x, site.y), cond = condAt(site.x, site.y);
  if (!settlerStacks(leader, site).length) return noSettlers(biome, cond);
  const counts = settleCounts(leader, idx === undefined ? defaultSettlers(leader, site) : idx);
  idx = Object.keys(counts).map(Number);
  for (const i of idx) {
    if (!canLive(leader.army[i], cond)) return refuse('{unit} cannot live in the {biome}: it needs {cond}.', { unit: leader.army[i].u, biome, cond });
  }
  const n = idx.reduce((a, i) => a + counts[i], 0);
  if (!idx.length || n < SETTLE_MIN) {
    const w = wayToLive(cond);
    return refuse('Leave at least {n} creatures that can live here: now {m}.', { n: SETTLE_MIN, m: n },
      { go: w ? (w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'build', key: 'nest' + w.tier }) : null, few: true });
  }
  if (n >= armyCount(leader.army)) return refuse('A Leader keeps at least one creature.', {}, { keep: true });
  const cost = { sugar: SETTLE_SUGAR }, missing = shortOf(cost);
  if (missing) return refuse('Needs {cost}: short of {missing}.', { cost, missing }, { missing, go: sugarWay(capital()), cost });
  const f = floorRefusal(SETTLE_SUGAR);
  if (f) return f;
  return { ok: true, site, stacks: idx, counts, n, cost };
}

// founds the settlement: the stacks leave the army for its garrison, the Sugar is paid
function settle(leader, idx, door) {
  const r = canSettle(leader, idx, door);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  if (door) stepIn(leader, door);
  pay(r.cost);
  G.settledN = (G.settledN || 0) + 1;
  const col = { id: 'set' + G.settledN, x: r.site.x, y: r.site.y, capital: false, site: r.site.id, b: {}, avail: {}, garrison: [], builtDay: 0, day: G.day };
  // whole stacks leave the army; of a stack split, its part goes and the rest stays with the Leader
  for (const i of r.stacks.slice().sort((a, b) => b - a)) {
    const st = leader.army[i], k = r.counts[i];
    if (k >= st.n) col.garrison.unshift(leader.army.splice(i, 1)[0]);
    else { st.n -= k; col.garrison.unshift(makeStack(st.u, k, st.v)); }
  }
  G.colonies.push(col);
  G.stats.settled = (G.stats.settled || 0) + 1;
  // session 11c (spec/chapter2.md › 7.2): the first land colony brings the water blueprint from the mentor — its plants
  // need water, and Roots (opened by it) bring more
  if (isLandColony(col) && MOLECULES.water && !G.bp.known.includes('water')) {
    G.bp.known.push('water');
    r.water = true;
    GameEvents.emit('blueprint', { mol: 'water', leader, mentor: true });
  }
  GameEvents.emit('settled', { colony: col, leader });
  return Object.assign(r, { colony: col });
}

// a settlement is lost (a hunter beat its garrison, or the catastrophe): the site is free again
function loseSettlement(col, why) {
  const i = G.colonies.indexOf(col);
  if (i < 0 || col.capital) return false;
  G.colonies.splice(i, 1);
  G.stats.lostSettlements = (G.stats.lostSettlements || 0) + 1;
  GameEvents.emit('settlementLost', { colony: col, why });
  return true;
}
