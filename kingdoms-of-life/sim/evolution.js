'use strict';

// Kingdoms of Life — evolution and the mutation of the week (spec/evolution.md › How evolution works, › Mutation of the
// week, › A creature's era). Rules:
//   - a tier's Nest opens a variant of the tier's developed form for DNA (G.evo[tier] = { env, combat }): the
//     environment variant (it tolerates one more condition) or the combat one; the first variant opened costs
//     EVO_COST[tier][0], the second EVO_COST[tier][1], whichever kind comes first; the Genetics skill (the best of the
//     Leaders) takes its share off, the mutation of the week halves it (MUTATION_DISCOUNT, rounded up);
//   - the Nest of the tier must stand in some colony (the Evolution button is on its card);
//   - a developed form outside the chapter's era (`later: N` in data/units.js) is never opened: its Nest shows a grey
//     line "Jaekelopterus lived later, 400 million years ago: it comes in chapter 2";
//   - after the first variant the tier's Nests raise only the developed form, in its opened variants (sim/colony.js
//     nestUnits); stacks already alive do not change (a population changes from generation to generation);
//   - the mutation of the week (from MUTATION_START_WEEK): at each week's start a random variant not yet opened, of a
//     tier whose Nest is built (else of any tier), costs half this week (G.mutation = { week, tier, kind }).
// Every can… returns { ok: true, … } or a refusal (spec/code.md › Ground rules). No DOM: emits `evolved`, `refused`.
// Used by sim/colony.js, sim/economy.js (startWeek → mutationOfWeek), ui/evolution.js, the tools.

const EVO_KINDS = ['env', 'combat'];

// the developed form of a tier of the player's kingdom
function devOf(tier) { return devUnitOf(G.kingdom, tier); }
// the variants of a tier opened so far, env first
function evoOpened(tier) { const e = G.evo[tier] || {}; return EVO_KINDS.filter((k) => e[k]); }
// the chapter a developed form appears in when it is after this one's era, else 0
function evoLater(tier) { const d = UNITS[devOf(tier)]; return d && d.later && d.later > G.chapter ? d.later : 0; }
// the share of DNA the Genetics skill takes off (the best of the Leaders)
function geneticsCut() {
  let best = 0;
  for (const l of G.leaders) best = Math.max(best, skillValue(l, 'genetics'));
  return best / 100;
}
// is the mutation of the week this tier's variant
function isMutation(tier, kind) {
  const m = G.mutation;
  return !!(m && m.tier === tier && m.kind === kind && m.week === weekOf(G.day));
}

// the DNA a variant costs now → { dna, full, mutation }: full is the price without the mutation of the week
function evoCost(tier, kind) {
  const other = evoOpened(tier).filter((k) => k !== kind).length;
  const base = EVO_COST[tier][other ? 1 : 0] * (1 - geneticsCut());
  const full = Math.max(1, Math.ceil(base - 1e-9));
  const mutation = isMutation(tier, kind);
  return { dna: mutation ? Math.max(1, Math.ceil(base * MUTATION_DISCOUNT - 1e-9)) : full, full, mutation };
}

// where more DNA comes from: the Gene Vault (built: wait for tomorrow; else build it, or its blueprint first)
function dnaWay() {
  const cap = capital();
  if (cap && cap.b.genes) return { kind: 'endDay' };
  return { kind: 'build', key: 'genes' };
}

// can the variant `kind` ('env' | 'combat') of a tier be opened now → { ok, tier, kind, u, cost, mutation } or a refusal
function canEvolve(tier, kind) {
  const dev = devOf(tier);
  if (!dev || !EVO_KINDS.includes(kind)) return refuse('Unknown variant.');
  const later = evoLater(tier);
  if (later) return refuse('{unit} lived later, {ma} million years ago: it comes in chapter {n}.', { unit: dev, ma: UNITS[dev].era[0], n: later }, { lock: 'era' });
  if ((G.evo[tier] || {})[kind]) return refuse('This variant is open already.', {}, { done: true });
  const key = 'nest' + tier;
  if (!G.colonies.some((c) => c.b[key])) return refuse('Build the {b} first.', { b: key }, { go: { kind: 'build', key }, lock: 'nest' });
  const c = evoCost(tier, kind), cost = { dna: c.dna };
  const missing = shortOf(cost);
  if (missing) return refuse('Needs {cost}: short of {missing}.', { cost, missing }, { missing, go: dnaWay(), cost, mutation: c.mutation });
  return { ok: true, tier, kind, u: dev, cost, mutation: c.mutation, full: c.full };
}

// the environment variant the kingdom still needs to settle the biomes that stay (session 8b): the first variant
// wayToLive opens for a biome that stays after the catastrophe and has no life yet (its conditions now or after) →
// { tier, u, v: 'env', biomes: [biome…] } or null. The combat variant's card warns while it is needed, and the advice
// line does not offer a combat mutation before it (a child spends the first DNA on spines and cannot settle the cold).
function envNeeded() {
  if (G.after) return null;
  const have = survivingBiomes();
  let out = null;
  for (const b of biomesAfter()) {
    if (have.includes(b)) continue;
    for (const c of [condAfter(b), BIOMES[b].cond]) {
      const w = wayToLive(c);
      if (!w || w.kind !== 'evolve' || w.v !== 'env') continue;
      if (!out) out = { tier: w.tier, u: w.u, v: 'env', biomes: [] };
      if (w.tier === out.tier && !out.biomes.includes(b)) out.biomes.push(b);
    }
  }
  return out;
}

// notes 2 · evolution: a variant that takes a home away — after it the tier's Nests raise only the developed form, and
// this variant cannot live where the base form does and the child needs it now: the capital's tile (its conditions now),
// or the biome of the next settlers this Nest raises (sim/habitat.js settlerFor) → true. The town's advice does not
// push the mutation of the week for such a variant (ui/colony.js); the Evolution window still opens it, and its table
// and trade line say what is lost
function evoLosesHome(tier, kind) {
  const base = baseUnitOf(G.kingdom, tier), dev = devOf(tier), cap = capital();
  if (!base || !dev) return false;
  const lost = (cond) => cond !== null && canLive(base, null, cond) && !canLive(dev, kind, cond);
  if (cap && lost(condAt(cap.x, cap.y))) return true;
  const st = settlerFor();
  return !!(st && st.tier === tier && lost(BIOMES[st.biome].cond));
}

// opens the variant: pays the DNA; from now on the tier's Nests raise the developed form
function evolve(tier, kind) {
  const r = canEvolve(tier, kind);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  pay(r.cost);
  G.evo[tier] = Object.assign({}, G.evo[tier], { [kind]: true });
  if (r.mutation) G.mutation.used = true;
  G.stats.evolved = (G.stats.evolved || 0) + 1;
  GameEvents.emit('evolved', { tier, kind, unit: r.u, mutation: r.mutation });
  return r;
}

// the mutation of the week, at a week's start (sim/economy.js startWeek) → { week, tier, kind, u, base, adaptation, dna,
// full } or null (before MUTATION_START_WEEK, or every variant is open)
function mutationOfWeek() {
  const week = weekOf(G.day);
  G.mutation = null;
  if (week < MUTATION_START_WEEK) return null;
  const all = [];
  for (let t = 1; t <= 5; t++) {
    if (!devOf(t) || evoLater(t)) continue;
    for (const k of EVO_KINDS) if (!(G.evo[t] || {})[k]) all.push({ tier: t, kind: k });
  }
  const withNest = all.filter((m) => G.colonies.some((c) => c.b['nest' + m.tier]));
  const pool = withNest.length ? withNest : all;
  if (!pool.length) return null;
  const m = Rng.pick(pool);
  G.mutation = { week, tier: m.tier, kind: m.kind };
  if (typeof atlasOpen === 'function') atlasOpen('mutations');
  const c = evoCost(m.tier, m.kind), dev = devOf(m.tier);
  return { week, tier: m.tier, kind: m.kind, u: dev, base: baseUnitOf(G.kingdom, m.tier), adaptation: UNITS[dev].variants[m.kind], dna: c.dna, full: c.full };
}
