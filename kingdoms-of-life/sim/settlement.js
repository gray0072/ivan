'use strict';

// Kingdoms of Life — settlements (spec/adventure.md › Settlements, spec/evolution.md › The main rule). A Leader standing
// on a free settlement site (an object `site`, its guard beaten) founds a settlement by leaving whole stacks there:
// at least SETTLE_MIN creatures together, every one of which can live in the biome (sim/habitat.js), and SETTLE_SUGAR
// Sugar; the Leader keeps at least one stack. A settlement is a colony (G.colonies, capital: false, `site`: the site's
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

// the stacks of a Leader's army that can live on its tile → their indices
function settlerStacks(leader) {
  const cond = condAt(leader.x, leader.y);
  return leader.army.map((s, i) => i).filter((i) => canLive(leader.army[i], cond));
}
// the stacks to leave by default: every one that can live here, but the Leader keeps one (the smallest goes back
// to it when the rest are still enough)
function defaultSettlers(leader) {
  const list = settlerStacks(leader);
  if (list.length && list.length === leader.army.length) {
    const small = list.slice().sort((a, b) => leader.army[a].n - leader.army[b].n)[0];
    const rest = list.filter((i) => i !== small);
    if (rest.reduce((a, i) => a + leader.army[i].n, 0) >= SETTLE_MIN) return rest;
  }
  return list;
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

// can the Leader found a settlement here leaving the stacks `idx` (indices of its army; default: defaultSettlers)
// → { ok, site, stacks, n, cost } or a refusal
function canSettle(leader, idx) {
  const site = siteAt(leader.x, leader.y);
  if (!site) return refuse('Stand on a settlement site to found a settlement.');
  if (colonyAt(site.x, site.y)) return refuse('There is a settlement here already.', {}, { done: true });
  const biome = biomeAt(site.x, site.y), cond = condAt(site.x, site.y);
  if (!settlerStacks(leader).length) return noSettlers(biome, cond);
  idx = idx === undefined ? defaultSettlers(leader) : idx.filter((i, k) => leader.army[i] && idx.indexOf(i) === k);
  for (const i of idx) {
    if (!canLive(leader.army[i], cond)) return refuse('{unit} cannot live in the {biome}: it needs {cond}.', { unit: leader.army[i].u, biome, cond });
  }
  const n = idx.reduce((a, i) => a + leader.army[i].n, 0);
  if (!idx.length || n < SETTLE_MIN) {
    const w = wayToLive(cond);
    return refuse('Leave at least {n} creatures that can live here: now {m}.', { n: SETTLE_MIN, m: n },
      { go: w ? (w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'build', key: 'nest' + w.tier }) : null, few: true });
  }
  if (idx.length >= leader.army.length) return refuse('A Leader keeps at least one stack.', {}, { keep: true });
  const cost = { sugar: SETTLE_SUGAR }, missing = shortOf(cost);
  if (missing) return refuse('Needs {cost}: short of {missing}.', { cost, missing }, { missing, go: sugarWay(capital()), cost });
  return { ok: true, site, stacks: idx, n, cost };
}

// founds the settlement: the stacks leave the army for its garrison, the Sugar is paid
function settle(leader, idx) {
  const r = canSettle(leader, idx);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  pay(r.cost);
  G.settledN = (G.settledN || 0) + 1;
  const col = { id: 'set' + G.settledN, x: r.site.x, y: r.site.y, capital: false, site: r.site.id, b: {}, avail: {}, garrison: [], builtDay: 0, day: G.day };
  for (const i of r.stacks.slice().sort((a, b) => b - a)) col.garrison.unshift(leader.army.splice(i, 1)[0]);
  G.colonies.push(col);
  G.stats.settled = (G.stats.settled || 0) + 1;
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
