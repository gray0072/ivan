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
  // session 16a: a condition that includes another (chapter 6's 🧊 Hard frost includes ❄ Cold: CONDITIONS[c].includes)
  for (const c of tol.slice()) for (const x of (CONDITIONS[c] && CONDITIONS[c].includes) || []) if (!tol.includes(x)) tol.push(x);
  return tol;
}

// ── session 16a: 🧊 Hard frost, who lives in it (spec/chapter6.md › 9.1, decision 9) ──
// A creature lives in the hard frost by its own way of life or its warm coat: `severeCold` in its `tol` with the reason
// in `iceWhy` (data/units.js; the card's chip and its words are session 16b / 16d's). → the reason's id, or null
function iceWhyOf(s) { const u = UNITS[typeof s === 'string' ? s : s.u]; return u && u.tol.includes('severeCold') ? u.iceWhy || null : null; }
// the creatures of an army (a garrison) that live in 🧊 (with Warm Fur or Feathers too)
function iceCount(army) { return army.reduce((a, s) => a + (tolOf(s).includes('severeCold') ? s.n : 0), 0); }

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
// session 14a: the chapter has 🌑 Dark somewhere (chapter 5's dark winter): only then a creature's 🌑 is shown
function darkChapter(ch) { const c = CHAPTERS[ch || (G && G.chapter) || 1]; return !!c && Object.values(c.cat.changes).some((x) => x && x.includes('dark')); }
// the conditions to show: a realm condition only in a chapter with both realms, 🌑 only in a chapter with it (so the
// bacterium's card in chapters 1–4 stays as it was)
function shownConds(list) { const dk = darkChapter(); return (list || []).filter((c) => (!CONDITIONS[c] || !CONDITIONS[c].realm || twoRealms()) && (c !== 'dark' || dk)); }

// ── session 14c: 🌑 Dark, who lives in it (spec/chapter5.md › decision 10) ──
// No adaptation gives 🌑: a creature lives in the dark by its way of life, `darkWhy` in data/units.js. The words of each
// reason, as the survival list, the threat card and the result say them ("Oryctodromeus (hides in a burrow)")
const DARK_WHY_WORDS = {
  deadEater: 'eats dead things', seed: 'seeds get it through', spore: 'spores get it through', egg: 'its eggs wait in the mud',
  cyst: 'sleeps as a cyst', burrow: 'hides in a burrow', nest: 'its nest is underground', waits: 'eats little and waits'
};
// why a stack (or a unit id) lives in the dark: its reason's id, or null when it does not
function darkWhyOf(s) { const u = UNITS[typeof s === 'string' ? s : s.u]; return u && u.tol.includes('dark') ? u.darkWhy || null : null; }
// the creatures of an army (a garrison) that live in the dark
function darkCount(army) { return army.reduce((a, s) => a + (tolOf(s).includes('dark') ? s.n : 0), 0); }
// the reasons of a list of stacks, once each, in English (a reason's words through tr() by the UI)
function darkReasons(list) { return [...new Set(list.map(darkWhyOf).filter(Boolean))].map((k) => DARK_WHY_WORDS[k]); }

// the conditions a biome will have after the chapter's catastrophe (null: it vanishes)
function condAfter(biome) {
  const ch = chapterData().cat.changes;
  return biome in ch ? ch[biome] : BIOMES[biome].cond;
}

// ── session 11e: the catastrophe in pulses (spec/chapter2.md › 10) ──
// The pulses of a chapter's catastrophe → [{ name, days, changes, … }]: chapter 2 has two (`cat.pulses`); a chapter
// without them has one, its `days` and `changes`. The last pulse is the end of the chapter (sim/chapter.js catastrophe).
function catPulses(n) { const c = (n ? CHAPTERS[n] : chapterData()).cat; return c.pulses || [{ name: c.name, days: c.days, changes: c.changes }]; }
// session 12e: the sign of pulse i (0-based): its own `icon` (chapter 3: 🌳 the forest breaks apart, 🌋 the Great
// Dying), else the catastrophe's
function pulseIcon(i) { const p = catPulses()[i]; return (p && p.icon) || chapterData().cat.icon; }
// how many pulses have come (G.pulse; all of them once the catastrophe came: G.after)
function pulsesDone() { return G.after ? catPulses().length : (G.pulse || 0); }
// the day pulse i (0-based) comes on in this game
function pulseDay(i) { const P = catPulses(); return i >= P.length - 1 ? G.catDay : 1 + P[i].days[G.difficulty]; }
// the next pulse → { i, day, left, name, last } or null once the catastrophe came
function nextPulse() {
  const P = catPulses(), i = pulsesDone();
  if (i >= P.length) return null;
  const day = pulseDay(i);
  return { i, day, left: Math.max(0, day - G.day), name: P[i].name, last: i === P.length - 1 };
}
// the conditions of a biome after k pulses (k = 0: as now; null: dead): each pulse changes the biomes it names; the
// last one gives the chapter's final state (`changes`, tools/chapter-check.js checks that both agree)
function condStage(biome, k) {
  const P = catPulses();
  if (k >= P.length) return condAfter(biome);
  let c = BIOMES[biome].cond;
  for (let i = 0; i < k; i++) if (biome in P[i].changes) c = P[i].changes[biome];
  return c;
}
// the pulse (0-based) that kills a biome, or -1 when it lives on (the boss's day of death, the threat card)
function deathPulse(biome) { const P = catPulses(); for (let k = 1; k <= P.length; k++) if (condStage(biome, k) === null) return k - 1; return -1; }
// what pulse k (1-based) does to a biome compared with the state before it, or, with `fromNow`, with the state now:
// 'red' it dies, 'yellow' its conditions change, 'green' it stays, 'dead' it is dead already
function threatStep(biome, k, fromNow) {
  const before = condStage(biome, fromNow ? Math.min(pulsesDone(), k - 1) : k - 1), after = condStage(biome, k);
  if (before === null) return 'dead';
  if (after === null) return 'red';
  return JSON.stringify(after) === JSON.stringify(before) ? 'green' : 'yellow';
}
// the Algae Gardens' share after the pulses so far (× `garden` of each pulse that came: the murky water of chapter 2)
// session 12e: a pulse's `garden` may be an object by biome (chapter 3's pulse 1: { coalSwamp: 0 }, the dried swamp's
// gardens stop): it counts only for a colony in that biome (`biome`; without it only the numbers count)
function gardenMult(biome) {
  const P = catPulses(), k = Math.min(pulsesDone(), P.length);
  let m = 1;
  for (let i = 0; i < k; i++) {
    const g = P[i].garden;
    if (typeof g === 'number') m *= g;
    else if (g && biome && biome in g) m *= g[biome];
  }
  return m;
}
// session 12e: a chapter whose capital is not lost before the end (chapter 3, `cat.capitalSafeUntilEnd`): at a pulse
// before the end only the capital's stacks that cannot live there die
function capitalSafe(k) { return !!chapterData().cat.capitalSafeUntilEnd && k !== undefined && k < catPulses().length; }
// what pulse k (1-based, before the end) takes from the colonies, if it came today → [{ colony, capital, biome, die:
// [stack…], lost }] (lost: a settlement with fewer than SETTLE_MIN left; a safe capital is never lost, only its stacks)
// — the threat card's and the survival list's "At pulse 1 you lose: …"
function pulseLoss(k) {
  return G.colonies.filter((c) => !c.dead && threatStep(biomeAt(c.x, c.y), k) !== 'green').map((c) => {
    const f = colonyFate(c, k);
    return { colony: c.id, capital: !!c.capital, biome: f.biome, die: f.die, lost: !f.survives && !(c.capital && capitalSafe(k)) };
  }).filter((e) => e.lost || e.die.length);
}
// session 13e: does pulse k (1-based) flood the tile — land before it, water after it (chapter 4's Long Rain fills the
// salt flat: the blueprints there are lost, `drowns`)
function drownedAt(x, y, k) {
  const b = biomeAt(x, y), before = condStage(b, k - 1), after = condStage(b, k);
  return !!before && !!after && !before.includes('water') && after.includes('water');
}
// session 13e: the words of a biome that dies at the end (chapter 4's `cat.dead`: the rift's lava, the sour Tethys) or null
function deadWords(biome) { const d = chapterData().cat.dead; return (d && d[biome]) || null; }
// a biome on land for the goal (its final conditions have the land realm: the Tidal Coast, the First Forest, the Dry Upland)
function landBiome(biome) { const c = condAfter(biome); return !!c && c.includes('land'); }
// does the capital count for its biome in the goal (chapter 2: the capital on the coast; chapter 1's dies anyway)
function capitalCounts() { return !!chapterData().cat.capitalCounts; }

// what the catastrophe does to a colony's garrison (spec/world.md › On the day of the catastrophe) → { biome, cond
// (after; null when the biome vanishes), live: [stack…], die: [stack…], n (creatures left), survives (n ≥ SETTLE_MIN) }.
// Session 5b's catastrophe applies it: the `die` stacks are removed, a colony that does not survive is lost.
// Session 11e: `k` — the fate at pulse k of the catastrophe (sim/chapter.js pulse) instead of at its end.
function colonyFate(col, k) {
  const biome = biomeAt(col.x, col.y), cond = k === undefined ? condAfter(biome) : condStage(biome, k);
  const live = col.garrison.filter((s) => canLive(s, cond)), die = col.garrison.filter((s) => !canLive(s, cond));
  const n = live.reduce((a, s) => a + s.n, 0);
  return { biome, cond, live, die, n, survives: n >= SETTLE_MIN };
}
// would the colony's garrison keep at least SETTLE_MIN creatures after the catastrophe
function survivesAfter(col) { return colonyFate(col).survives; }

// the biomes where life would remain if the catastrophe came today: those of the settlements (not the capital,
// whose biome vanishes in chapter 1 — it is checked like a settlement by colonyFate) that survive
function survivingBiomes() {
  return [...new Set(G.colonies.filter((c) => (!c.capital || capitalCounts() && !c.dead) && survivesAfter(c)).map((c) => biomeAt(c.x, c.y)))];
}

// the biomes that stay after the chapter's catastrophe (the places worth settling), in BIOMES order
function biomesAfter() { return Object.keys(chapterData().cat.changes).filter((b) => condAfter(b) !== null); }

// the survival counter of the HUD: settlements whose garrisons would survive today, and K (spec/world.md)
// session 11e: `land` the surviving biomes on land and `needLand` the chapter's land rule (0: none), `capital` the
// capital's line when it counts (chapter 2)
function survivalCount() {
  const list = G.colonies.filter((c) => !c.capital || capitalCounts() && !c.dead).map((c) => { const f = colonyFate(c); return { colony: c.id, biome: f.biome, ok: f.survives, cond: f.cond, n: f.n, capital: !!c.capital }; });
  const have = survivingBiomes();
  return { will: have.length, needed: chapterData().K[G.difficulty], list, land: have.filter(landBiome).length, needLand: chapterData().needLand || 0 };
}
// is the goal met with these biomes (K of them, and the land rule)
function goalMet(biomes) { const ch = chapterData(); return biomes.length >= ch.K[G.difficulty] && biomes.filter(landBiome).length >= (ch.needLand || 0); }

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
