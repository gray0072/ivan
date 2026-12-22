'use strict';

// Kingdoms of Life — who can live where (spec/evolution.md › The main rule): a creature can live in a biome if it
// tolerates all the biome's conditions. What a stack tolerates is its species' `tol` plus the condition of its
// environment variant (data/adaptations.js). Used for travel (sim/path.js: a stack that cannot live in a biome pays
// more to cross it and fights worse there, sim/combat.js), settling (sim/settlement.js: only creatures that can live
// in the biome stay), the catastrophe (colonyFate, survivingBiomes, survivalCount — the HUD's counter and the
// selection of session 5b) and the cards (who in the army can live here, the way to a creature that can). No DOM.

// the conditions a stack tolerates (a unit id with a variant works too)
function tolOf(stack, variant) {
  const id = typeof stack === 'string' ? stack : stack.u, v = typeof stack === 'string' ? variant : stack.v;
  const u = UNITS[id];
  const tol = u.tol.slice();
  if (v === 'env' && u.variants) { const a = ADAPTATIONS[u.variants.env]; if (a && a.tol && !tol.includes(a.tol)) tol.push(a.tol); }
  return tol;
}

// can it live with these conditions (cond: a list of condition ids; null — the biome vanished: nobody can).
// canLive(stack, cond) or canLive(unitId, variant, cond)
function canLive(s, a, b) {
  const unitForm = b !== undefined;
  const cond = unitForm ? b : a;
  if (cond === null) return false;
  const tol = unitForm ? tolOf(s, a) : tolOf(s);
  return (cond || []).every((c) => tol.includes(c));
}

// every stack of an army can live with these conditions
function armyCanLive(army, cond) { return army.every((s) => canLive(s, cond)); }

// the stacks of an army that can live with these conditions
function whoCanLive(army, cond) { return army.filter((s) => canLive(s, cond)); }

// session 11a: the chapter has both realms (💧 water and 🐾 land): only then a realm is shown on a card or a badge
function twoRealms(ch) { const c = CHAPTERS[ch || (G && G.chapter) || 1]; return !!(c && c.realms); }
// the conditions to show: a realm condition only in a chapter with both realms
function shownConds(list) { return (list || []).filter((c) => !CONDITIONS[c] || !CONDITIONS[c].realm || twoRealms()); }

// the conditions a biome will have after the chapter's catastrophe (null: it vanishes)
function condAfter(biome) {
  const ch = chapterData().cat.changes;
  return biome in ch ? ch[biome] : BIOMES[biome].cond;
}

// what the catastrophe does to a colony's garrison (spec/world.md › On the day of the catastrophe) → { biome, cond
// (after; null when the biome vanishes), live: [stack…], die: [stack…], n (creatures left), survives (n ≥ SETTLE_MIN) }.
// Session 5b's catastrophe applies it: the `die` stacks are removed, a colony that does not survive is lost.
function colonyFate(col) {
  const biome = biomeAt(col.x, col.y), cond = condAfter(biome);
  const live = col.garrison.filter((s) => canLive(s, cond)), die = col.garrison.filter((s) => !canLive(s, cond));
  const n = live.reduce((a, s) => a + s.n, 0);
  return { biome, cond, live, die, n, survives: n >= SETTLE_MIN };
}
// would the colony's garrison keep at least SETTLE_MIN creatures after the catastrophe
function survivesAfter(col) { return colonyFate(col).survives; }

// the biomes where life would remain if the catastrophe came today: those of the settlements (not the capital,
// whose biome vanishes in chapter 1 — it is checked like a settlement by colonyFate) that survive
function survivingBiomes() {
  return [...new Set(G.colonies.filter((c) => !c.capital && survivesAfter(c)).map((c) => biomeAt(c.x, c.y)))];
}

// the biomes that stay after the chapter's catastrophe (the places worth settling), in BIOMES order
function biomesAfter() { return Object.keys(chapterData().cat.changes).filter((b) => condAfter(b) !== null); }

// the survival counter of the HUD: settlements whose garrisons would survive today, and K (spec/world.md)
function survivalCount() {
  const list = G.colonies.filter((c) => !c.capital).map((c) => { const f = colonyFate(c); return { colony: c.id, biome: f.biome, ok: f.survives, cond: f.cond, n: f.n }; });
  return { will: survivingBiomes().length, needed: chapterData().K[G.difficulty], list };
}

// the settlers to hire next (session 8b: the town's advice line hires them first): the creature of a Nest built in the
// capital that can live, now and after the catastrophe, in a biome that stays and has no life yet → { tier, u, v,
// biome } (the lowest tier; the biomes in BIOMES order) or null
function settlerFor() {
  const cap = G.colonies.find((c) => c.capital);
  if (!cap || G.after) return null;
  const have = survivingBiomes();
  for (const b of biomesAfter()) {
    if (have.includes(b)) continue;
    for (let t = 1; t <= 5; t++) {
      if (!cap.b['nest' + t]) continue;
      const hit = nestUnits(t).find((x) => canLive(x.u, x.v, BIOMES[b].cond) && canLive(x.u, x.v, condAfter(b)));
      if (hit) return { tier: t, u: hit.u, v: hit.v, biome: b };
    }
  }
  return null;
}

// the nearest way to a creature of the player's kingdom that can live with these conditions → { tier, kind: 'hire' |
// 'evolve', u, v } or null: the lowest tier whose base form
// (while its Nest still raises it), its open variants, or a variant to open tolerates them all. Used by the refusals
// of settling and travel ("open the variant in the Level 1 Nest's Evolution") and the survival list.
function wayToLive(cond) {
  if (cond === null) return null;
  for (let t = 1; t <= 5; t++) {
    const base = baseUnitOf(G.kingdom, t);
    if (!base) continue;
    const open = nestUnits(t);
    const hit = open.find((x) => canLive(x.u, x.v, cond));
    if (hit) return { tier: t, kind: 'hire', u: hit.u, v: hit.v };
    const dev = devUnitOf(G.kingdom, t), later = UNITS[dev].later && UNITS[dev].later > G.chapter;
    if (!later) for (const k of ['env', 'combat']) if (!(G.evo[t] || {})[k] && canLive(dev, k, cond)) return { tier: t, kind: 'evolve', u: dev, v: k };
  }
  return null;
}
