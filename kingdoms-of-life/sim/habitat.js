'use strict';

// Kingdoms of Life — who can live where (spec/evolution.md › The main rule): a creature can live in a biome if it
// tolerates all the biome's conditions. What a stack tolerates is its species' `tol` plus the condition of its
// environment variant (data/adaptations.js). Used for travel (sim/path.js), settling (session 5), the catastrophe
// (survivesAfter, survivalCount) and the cards (who in the army can live here). No DOM.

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

// the conditions a biome will have after the chapter's catastrophe (null: it vanishes)
function condAfter(biome) {
  const ch = chapterData().cat.changes;
  return biome in ch ? ch[biome] : BIOMES[biome].cond;
}

// would the colony's garrison keep at least SETTLE_MIN creatures after the catastrophe
function survivesAfter(col) {
  const cond = condAfter(biomeAt(col.x, col.y));
  const n = col.garrison.filter((s) => canLive(s, cond)).reduce((a, s) => a + s.n, 0);
  return n >= SETTLE_MIN;
}

// the survival counter of the HUD: settlements whose garrisons would survive today, and K (spec/world.md)
function survivalCount() {
  const list = G.colonies.filter((c) => !c.capital).map((c) => ({ colony: c.id, biome: biomeAt(c.x, c.y), ok: survivesAfter(c) }));
  const biomes = new Set(list.filter((e) => e.ok).map((e) => e.biome));
  return { will: biomes.size, needed: chapterData().K[G.difficulty], list };
}
