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
// Session 11e (spec/chapter2.md › 10): a catastrophe may come in pulses (`cat.pulses`, chapter 2's "The reef dies" and
// "Dead Water"): every pulse before the last is played on its day by pulse() — its biomes change (G.pulse, sim/map.js
// condAt), the colonies and the neutrals live through it the same way (fatesAt, applyFates), and the game goes on
// (emits `pulse {k, day, name, list, gone, boss}`); the last pulse is the catastrophe above. In chapter 2 a dead biome
// stays passable (`cat.deadPassable`) but nothing lives there, the capital counts for its biome (`cat.capitalCounts`),
// and at least `needLand` of the biomes with life must be on land (the land rule: passed needs both).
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

// what each colony lives through at pulse k (undefined: the end), taken before anything changes
function fatesAt(k) {
  return G.colonies.filter((c) => !c.dead).map((c) => {
    const f = colonyFate(c, k);
    return { colony: c.id, x: c.x, y: c.y, capital: !!c.capital, biome: f.biome, cond: f.cond, live: deepCopy(f.live), die: deepCopy(f.die), n: f.n, survives: f.survives };
  });
}
// the fates applied: the stacks that cannot live there die, a settlement with fewer than SETTLE_MIN left is lost, a
// capital that does not live through it is dead; the neutrals of dead tiles are gone (session 11d: no hunter and no
// Master of the Era outlives its biome, even where a dead sea stays passable: sim/traits.js); a Leader on a tile that
// vanished moves to the nearest one that stays → the neutrals removed
function applyFates(list) {
  for (const e of list) {
    const c = colonyById(e.colony);
    if (!c) continue;
    c.garrison = c.garrison.filter((s) => canLive(s, e.cond));
    if (e.survives) continue;
    if (c.capital) { c.dead = true; c.garrison = []; } else loseSettlement(c, 'catastrophe');
  }
  const gone = G.neutrals.filter((n) => !(passable(n.x, n.y) && !deadAt(n.x, n.y) && (typeof outlivesBiome !== 'function' || outlivesBiome(n))));
  G.neutrals = G.neutrals.filter((n) => !gone.includes(n));
  for (const l of G.leaders) {
    l.plan = null;
    if (passable(l.x, l.y)) continue;
    const t = nearestFree(l.x, l.y);
    if (t) { l.x = t.x; l.y = t.y; }
  }
  if (G.hunterAttack && gone.some((n) => n.id === (G.hunterAttack.n && G.hunterAttack.n.id || G.hunterAttack.n))) G.hunterAttack = null;
  return gone;
}

// session 11e: the pulses of the catastrophe before its end (chapter 2: "The reef dies", spec/chapter2.md › 10.1) — on
// its day (sim/economy.js endDay) each pulse changes the biomes it names (G.pulse; sim/map.js condAt), the colonies
// live through it like through the end, the Algae Gardens make its `garden` share, and the game goes on. → the last
// pulse that came today ({ k, day, name, list, gone, boss }) or null. Kept in G.pulses for the end's windows.
function pulseCome() {
  const P = catPulses();
  let out = null;
  while (!G.after && !G.result && (G.pulse || 0) < P.length - 1 && G.day >= pulseDay(G.pulse || 0)) out = pulse((G.pulse || 0) + 1);
  return out;
}
function pulse(k) {
  const p = catPulses()[k - 1];
  const list = fatesAt(k).filter((e) => threatStep(e.biome, k) !== 'green');
  G.pulse = k;
  const gone = applyFates(list);
  const rec = { k, day: G.day, name: p.name, list, gone: gone.map((n) => ({ id: n.id, x: n.x, y: n.y, hunter: !!n.hunter, boss: !!n.boss, u: n.army[0] && n.army[0].u })),
    boss: gone.some((n) => n.boss) };
  if (!G.pulses) G.pulses = [];
  G.pulses.push(rec);
  if (p.card && typeof atlasOpen === 'function') atlasOpen(p.card);
  // session 12c: the Peat Bogs become Coal Seams (pulse 1 of chapter 3), the CO₂ bar's show (sim/air.js)
  if (typeof pulseAir === 'function') { const a = pulseAir(p); if (a.seams.length) rec.seams = a.seams; }
  GameEvents.emit('pulse', rec);
  return rec;
}

// the catastrophe of the chapter (its last pulse) → the result (G.result); null when it has come already
function catastrophe() {
  if (G.after || G.result) return null;
  const boss = !G.neutrals.some((n) => n.boss) && !(G.pulses || []).some((p) => p.boss);
  // what each colony lives through, before anything changes
  const list = fatesAt();
  G.after = true;
  G.pulse = catPulses().length;
  applyFates(list);
  G.mutation = null;
  G.hunterAttack = null;
  const card = chapterData().cat.card || 'glaciation';
  if (typeof atlasOpen === 'function') atlasOpen(card);
  G.result = chapterResult(list, boss, !!(G.bed && G.bed.dug));
  GameEvents.emit('catastrophe', { result: G.result });
  GameEvents.emit('chapterEnd', { result: G.result });
  return G.result;
}

// the result of the chapter from the colonies' fates (catastrophe) → { chapter, kingdom, difficulty, day, K, biomes,
// possible, passed, stars, boss, bed, list, missing, cheated }
// session 11e: the capital counts for its biome where the chapter says so (chapter 2), and the land rule: `land` the
// biomes on land among them, `needLand` how many must be (0: no rule), `landShort` true when only the land rule failed;
// `missing` puts the land biomes first when the land rule is not met; `pulses` the pulses before the end
function chapterResult(list, boss, bed) {
  const ch = chapterData(), K = ch.K[G.difficulty], needLand = ch.needLand || 0;
  const biomes = [...new Set(list.filter((e) => (!e.capital || capitalCounts()) && e.survives).map((e) => e.biome))];
  const land = biomes.filter(landBiome).length;
  const passed = biomes.length >= K && land >= needLand;
  const stars = passed ? 1 + (biomes.length >= K + 1 ? 1 : 0) + (boss || bed ? 1 : 0) : 0;
  let missing = biomesAfter().filter((b) => !biomes.includes(b)).map((b) => ({ biome: b, cond: condAfter(b), way: wayToLive(condAfter(b)), land: landBiome(b) }));
  if (land < needLand) missing = missing.filter((m) => m.land).concat(missing.filter((m) => !m.land));
  return { chapter: G.chapter, kingdom: G.kingdom, difficulty: G.difficulty, day: G.day, K, biomes, possible: biomesAfter().length,
    passed, stars, boss, bed: !!bed, list, missing, cheated: !!G.cheated, land, needLand, landShort: biomes.length >= K && land < needLand,
    pulses: deepCopy(G.pulses || []) };
}

// the three stars of a result and what each asks for → [{ ok, text, params }]
function starsOf(res) {
  return [
    { ok: res.passed, text: res.needLand ? 'Life in {k} biomes, {l} of them on land: the chapter passed' : 'Life in {k} biomes: the chapter passed', params: { k: res.K, l: res.needLand } },
    { ok: res.passed && res.biomes.length >= res.K + 1, text: 'Life in {k} biomes or more', params: { k: res.K + 1 } },
    // session 10d: the fossil bed found, or the Master of the Era beaten (the row names the way it was won)
    { ok: res.passed && (res.boss || res.bed), text: res.bed ? 'The fossil bed found' : res.boss ? 'The Master of the Era beaten' : 'The fossil bed found or the Master of the Era beaten', params: {} }
  ];
}
