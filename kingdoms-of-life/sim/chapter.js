'use strict';

// Kingdoms of Life — the end of a chapter (spec/world.md › The catastrophe, › Result of the chapter): what the
// catastrophe will do to each biome (threatOf: red vanishes, yellow changes, green stays), the catastrophe itself and
// the chapter's result with its stars. endDay (sim/economy.js) calls catastrophe() on G.catDay:
//   1. every colony's garrison is checked against the conditions after (sim/habitat.js colonyFate) — taken before
//      anything changes, so the result can say who lived and who died and why;
//   2. G.after = true: the conditions of every tile come from the chapter's `changes`, a vanished biome is impassable;
//   3. the stacks that cannot live there die; a settlement with fewer than SETTLE_MIN creatures left is lost
//      (sim/settlement.js loseSettlement(col, 'catastrophe')); the capital is checked the same way, and in chapter 1 it
//      dies with the Warm Shallows (it stays on the map as dead, `dead: true` — the game warned about it from day 3:
//      the threat card, the survival list and the mentor); the Leaders and their armies do not count and do not die:
//      a Leader on a vanished tile moves to the nearest tile that stays; the neutrals of vanished tiles are gone;
//   4. the result (G.result, chapterResult): the different biomes where a settlement survived; passed when they are
//      at least K of the difficulty; stars: ★ passed, ★★ K + 1 biomes or more, ★★★ the fossil bed found (session 10d,
//      sim/fossils.js) or the Master of the Era beaten;
//      a loss carries its way out: the biomes that stay without life, each with the nearest creature of the kingdom
//      that could live there (wayToLive).
// The game is over once G.result is set: endDay refuses, the screen shows the result. No DOM: emits `catastrophe
// {result}` and `chapterEnd {result}` (sim/save.js records the stars in the progress). Used by sim/economy.js, the
// cheats (Shift+C), ui/results.js, ui/cards.js (the threat card), tools/bot.js.

// what the chapter's catastrophe does to a biome: 'red' it vanishes, 'yellow' its conditions change, 'green' it stays
function threatOf(biome) {
  const after = condAfter(biome);
  if (after === null) return 'red';
  return JSON.stringify(after) === JSON.stringify(BIOMES[biome].cond) ? 'green' : 'yellow';
}

// the nearest passable tile with nobody on it (a Leader standing where the sea dried out), ring by ring
function nearestFree(x, y) {
  for (let r = 1; r < Math.max(G.map.w, G.map.h); r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const tx = x + dx, ty = y + dy;
      if (passable(tx, ty) && !neutralAt(tx, ty) && !leaderAt(tx, ty) && !colonyAt(tx, ty)) return { x: tx, y: ty };
    }
  }
  return null;
}

// the catastrophe of the chapter → the result (G.result); null when it has come already
function catastrophe() {
  if (G.after || G.result) return null;
  const boss = !G.neutrals.some((n) => n.boss);
  // what each colony lives through, before anything changes
  const list = G.colonies.map((c) => {
    const f = colonyFate(c);
    return { colony: c.id, x: c.x, y: c.y, capital: !!c.capital, biome: f.biome, cond: f.cond, live: deepCopy(f.live), die: deepCopy(f.die), n: f.n, survives: f.survives };
  });
  G.after = true;
  for (const e of list) {
    const c = colonyById(e.colony);
    if (!c) continue;
    c.garrison = c.garrison.filter((s) => canLive(s, e.cond));
    if (e.survives) continue;
    if (c.capital) { c.dead = true; c.garrison = []; } else loseSettlement(c, 'catastrophe');
  }
  // session 11d: no hunter and no Master of the Era outlives its biome, even where a dead sea stays passable (sim/traits.js)
  G.neutrals = G.neutrals.filter((n) => passable(n.x, n.y) && (typeof outlivesBiome !== 'function' || outlivesBiome(n)));
  for (const l of G.leaders) {
    l.plan = null;
    if (passable(l.x, l.y)) continue;
    const t = nearestFree(l.x, l.y);
    if (t) { l.x = t.x; l.y = t.y; }
  }
  G.hunterAttack = null;
  G.mutation = null;
  if (typeof atlasOpen === 'function') atlasOpen('glaciation');
  G.result = chapterResult(list, boss, !!(G.bed && G.bed.dug));
  GameEvents.emit('catastrophe', { result: G.result });
  GameEvents.emit('chapterEnd', { result: G.result });
  return G.result;
}

// the result of the chapter from the colonies' fates (catastrophe) → { chapter, kingdom, difficulty, day, K, biomes,
// possible, passed, stars, boss, bed, list, missing, cheated }
function chapterResult(list, boss, bed) {
  const K = chapterData().K[G.difficulty];
  const biomes = [...new Set(list.filter((e) => !e.capital && e.survives).map((e) => e.biome))];
  const passed = biomes.length >= K;
  const stars = passed ? 1 + (biomes.length >= K + 1 ? 1 : 0) + (boss || bed ? 1 : 0) : 0;
  const missing = biomesAfter().filter((b) => !biomes.includes(b)).map((b) => ({ biome: b, cond: condAfter(b), way: wayToLive(condAfter(b)) }));
  return { chapter: G.chapter, kingdom: G.kingdom, difficulty: G.difficulty, day: G.day, K, biomes, possible: biomesAfter().length,
    passed, stars, boss, bed: !!bed, list, missing, cheated: !!G.cheated };
}

// the three stars of a result and what each asks for → [{ ok, text, params }]
function starsOf(res) {
  return [
    { ok: res.passed, text: 'Life in {k} biomes: the chapter passed', params: { k: res.K } },
    { ok: res.passed && res.biomes.length >= res.K + 1, text: 'Life in {k} biomes or more', params: { k: res.K + 1 } },
    // session 10d: the fossil bed found, or the Master of the Era beaten (the row names the way it was won)
    { ok: res.passed && (res.boss || res.bed), text: res.bed ? 'The fossil bed found' : res.boss ? 'The Master of the Era beaten' : 'The fossil bed found or the Master of the Era beaten', params: {} }
  ];
}
