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
// Session 12e (spec/chapter3.md › 10): chapter 3's capital is not lost before the end (`capitalSafeUntilEnd`), a pulse
// with `wilds` kills the wild stacks that cannot live on the tiles it changes, a Leader that cannot breathe where it
// stands moves off, the last pulse's air (CO₂) is played at the end, and the Master of the Era gives its blueprint.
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
// session 12e: `safe` — a capital that is not lost before the end (chapter 3's `capitalSafeUntilEnd`): only its stacks
// that cannot live there die, it stands with what is left (`survives` stays what the garrison alone would do)
function fatesAt(k) {
  return G.colonies.filter((c) => !c.dead).map((c) => {
    const f = colonyFate(c, k), safe = !!c.capital && capitalSafe(k);
    return { colony: c.id, x: c.x, y: c.y, capital: !!c.capital, biome: f.biome, cond: f.cond, live: deepCopy(f.live), die: deepCopy(f.die), n: f.n, survives: f.survives, safe };
  });
}
// session 12e: the nearest tile where a Leader's army breathes (a pulse dried the tile it stands on), ring by ring;
// the capital (a harbour in chapter 3) when nothing is nearer
function breathFree(l) {
  for (let r = 1; r < Math.max(G.map.w, G.map.h); r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const tx = l.x + dx, ty = l.y + dy;
      if (!passable(tx, ty) || deadAt(tx, ty) || neutralAt(tx, ty) || leaderAt(tx, ty) || colonyAt(tx, ty)) continue;
      if (!notBreathing(l.army, tx, ty).length) return { x: tx, y: ty };
    }
  }
  const cap = capital();
  return cap ? { x: cap.x, y: cap.y } : null;
}
// session 12e: a pulse with `wilds` (chapter 3's pulse 1): the wild groups on the tiles it changes live through it like
// the colonies — a stack that cannot live there now dies, a group with none left is gone → the groups gone
function wildsLive(k) {
  const gone = [];
  for (const n of G.neutrals) {
    if (threatStep(biomeAt(n.x, n.y), k) !== 'yellow') continue;
    const cond = condAt(n.x, n.y);
    n.army = n.army.filter((s) => canLive(s, cond));
    if (!n.army.some((s) => s.n > 0)) gone.push(n);
  }
  return gone;
}
// the fates applied: the stacks that cannot live there die, a settlement with fewer than SETTLE_MIN left is lost, a
// capital that does not live through it is dead; the neutrals of dead tiles are gone (session 11d: no hunter and no
// Master of the Era outlives its biome, even where a dead sea stays passable: sim/traits.js); a Leader on a tile that
// vanished moves to the nearest one that stays → the neutrals removed
// session 12e: `k` the pulse (undefined: the end): a pulse with `wilds` kills the wild stacks that cannot live on their
// changed tiles (wildsLive); a Leader whose army cannot breathe on its tile any more (the dried swamp) moves to the
// nearest tile where it can (breathFree), as one on a vanished tile does → the neutrals removed; `moved` the Leaders moved
function applyFates(list, k) {
  for (const e of list) {
    const c = colonyById(e.colony);
    if (!c) continue;
    c.garrison = c.garrison.filter((s) => canLive(s, e.cond));
    if (e.survives || e.safe) continue;
    if (c.capital) { c.dead = true; c.garrison = []; } else loseSettlement(c, 'catastrophe');
  }
  const p = k !== undefined ? catPulses()[k - 1] : null;
  const wild = p && p.wilds ? wildsLive(k) : [];
  const gone = G.neutrals.filter((n) => wild.includes(n) || !(passable(n.x, n.y) && !deadAt(n.x, n.y) && (typeof outlivesBiome !== 'function' || outlivesBiome(n))));
  G.neutrals = G.neutrals.filter((n) => !gone.includes(n));
  applyFates.moved = [];
  for (const l of G.leaders) {
    l.plan = null;
    if (!passable(l.x, l.y)) {
      const from = { x: l.x, y: l.y }, t = nearestFree(l.x, l.y);
      if (t) { l.x = t.x; l.y = t.y; }
      // session 16a: at a pulse (chapter 6's ice sheet, `deadPassable: false`) the Leader also lands where its army
      // breathes (a land army on Antarctica is not set down in the sea), and the window names the move
      if (k !== undefined && typeof notBreathing === 'function' && armyCount(l.army) && notBreathing(l.army, l.x, l.y).length) { const b = breathFree(l); if (b) { l.x = b.x; l.y = b.y; } }
      if (k !== undefined && (l.x !== from.x || l.y !== from.y)) applyFates.moved.push({ id: l.id, from, x: l.x, y: l.y });
      continue;
    }
    if (k !== undefined && typeof notBreathing === 'function' && armyCount(l.army) && notBreathing(l.army, l.x, l.y).length) {
      const t = breathFree(l);
      if (t) { applyFates.moved.push({ id: l.id, from: { x: l.x, y: l.y }, x: t.x, y: t.y }); l.x = t.x; l.y = t.y; }
    }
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
  // (the wild groups' first creature is taken before the pulse kills its stacks: the window names what died)
  const first = new Map(G.neutrals.map((n) => [n.id, n.army[0] && n.army[0].u]));
  const gone = applyFates(list, k);
  const rec = { k, day: G.day, name: p.name, list, gone: gone.map((n) => ({ id: n.id, x: n.x, y: n.y, hunter: !!n.hunter, boss: !!n.boss, u: first.get(n.id) })),
    boss: gone.some((n) => n.boss) };
  if (applyFates.moved.length) rec.moved = applyFates.moved;
  // session 13e: a pulse with `drowns` (chapter 4's Long Rain): a blueprint still lying on a tile it floods is lost
  if (p.drowns) {
    const lost = G.objects.filter((o) => o.t === 'blueprint' && drownedAt(o.x, o.y, k));
    if (lost.length) { G.objects = G.objects.filter((o) => !lost.includes(o)); rec.drowned = lost.map((o) => o.mol); }
  }
  // session 16a: a pulse with `dries` (chapter 6's sea falls) turns those biomes from water to land: its record keeps
  // them for the window (session 16e); the water stacks there died or moved off above, as on any changed tile
  if (p.dries) rec.dried = p.dries.slice();
  // session 12e: the capital stands (`capitalSafeUntilEnd`) — its stacks that died are in `list` like any colony's
  if (!G.pulses) G.pulses = [];
  G.pulses.push(rec);
  if (p.card && typeof atlasOpen === 'function') atlasOpen(p.card);
  // session 12c: the Peat Bogs become Coal Seams (pulse 1 of chapter 3), the CO₂ bar's show (sim/air.js)
  if (typeof pulseAir === 'function') { const a = pulseAir(p); if (a.seams.length) rec.seams = a.seams; }
  // session 14c: a pulse with `light` (chapter 5's asteroid) darkens the sky; with `starve` the dark week begins (sim/light.js)
  if (typeof pulseLight === 'function') { const lt = pulseLight(p); if (lt) rec.light = lt; }
  // session 14e: the impact leaves its crater on the map (chapter 5's asteroid, `show: 'impact'`)
  const cr = p.show === 'impact' ? placeCrater() : null;
  if (cr) rec.crater = { x: cr.x, y: cr.y };
  // balance 4-5: the guards this pulse brings (`from`: chapter 5's crocodiles of the flooded Lowland)
  const came = guardsCome(k);
  if (came.length) rec.came = came;
  GameEvents.emit('pulse', rec);
  return rec;
}

// balance 4-5 (spec/chapter5.md › 8.3): a guard of the map with `from: k` stands off the map (G.laterGuards, sim/state.js
// newGame) until pulse k puts it on its tile — chapter 5's Deinosuchus move into the Lowland when the High Sea floods it,
// so the site is not free after its land guard drowned. It does not come when its site was settled or its tile is taken
// → [{ id, x, y, u }] of the guards that came
function guardsCome(k) {
  const out = [];
  if (!G.laterGuards || !G.laterGuards.length) return out;
  G.laterGuards = G.laterGuards.filter((g) => {
    if (g.from !== k) return true;
    const site = g.guards ? objectById(g.guards) : null;
    if (site && colonyAt(site.x, site.y) || neutralAt(g.x, g.y) || leaderAt(g.x, g.y) || colonyAt(g.x, g.y) || !passable(g.x, g.y)) return false;
    const n = Object.assign({}, g); delete n.from;
    G.neutrals.push(n);
    out.push({ id: n.id, x: n.x, y: n.y, u: n.army[0] && n.army[0].u });
    return false;
  });
  return out;
}

// session 14e (spec/chapter5.md › 8.2, 10.1): the crater of the impact — the map's object of kind `crater` stays off the
// map (sim/state.js newGame) until the pulse with `show: 'impact'` puts it on its tile (a picture, walked over; its
// drawing and card are data/objects.js and art/objects.js, session 14d) → the object, or null when the map has none
function placeCrater() {
  const md = MAPS[chapterData().map], o = md && (md.objects || []).find((x) => x.t === 'crater');
  if (!o) return null;
  const was = G.objects.find((x) => x.t === 'crater');
  if (was) return was;
  const obj = { id: o.id || 'crater', t: 'crater', x: o.x, y: o.y };
  G.objects.push(obj);
  return obj;
}

// the catastrophe of the chapter (its last pulse) → the result (G.result); null when it has come already
function catastrophe() {
  if (G.after || G.result) return null;
  // (session 14c: the Master that starved in the dark week was not beaten, sim/light.js)
  const boss = !G.neutrals.some((n) => n.boss) && !(G.pulses || []).some((p) => p.boss) && !G.bossStarved;
  // what each colony lives through, before anything changes
  const list = fatesAt();
  G.after = true;
  G.pulse = catPulses().length;
  applyFates(list);
  // session 12e: the last pulse's air too (chapter 3's Great Dying: the CO₂ bar up to `co2`, sim/air.js pulseAir)
  const P = catPulses();
  if (P.length > 1 && typeof pulseAir === 'function') pulseAir(P[P.length - 1]);
  G.mutation = null;
  G.hunterAttack = null;
  // (session 12e: a chapter without its card yet opens none: chapter 3's greatDying is session 12f's)
  const card = chapterData().cat.card;
  if (card && typeof atlasOpen === 'function') atlasOpen(card);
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

// session 12e: the Master of the Era's reward — the blueprint of its chapter's `where: 'boss'` molecule (chapter 1 ATP,
// chapter 2 bone mineral, chapter 3 cysteine), known once it is beaten (sim/battle.js endBattle) → the molecule or null
function bossMolecule(ch) { return Object.keys(MOLECULES).find((id) => MOLECULES[id].where === 'boss' && (MOLECULES[id].chapter || 1) === (ch || G.chapter)) || null; }
function bossReward() {
  const mol = bossMolecule();
  if (!mol) return null;
  if (!G.bp.known.includes(mol)) G.bp.known.push(mol);
  GameEvents.emit('blueprint', { mol, leader: null, boss: true });
  return mol;
}

// session 15d (the owner's note 17: the lair still offered its reward after the win): what became of the Master of the
// Era → 'alive', 'beaten' (by the player: it is gone, and neither a pulse nor the dark took it), 'gone' (it died with its
// biome or starved in the dark week), or null in a chapter without one. Read by the lair's card and picture.
function bossState() {
  if (!G || !G.neutrals) return null;
  if (G.neutrals.some((n) => n.boss)) return 'alive';
  if ((G.pulses || []).some((p) => p.boss) || G.bossStarved) return 'gone';
  return G.objects.some((o) => o.t === 'lair') ? 'beaten' : null;
}

// session 14e: does the chapter's Master of the Era starve in a dark week (a pulse with `starve`: chapter 5)
function starveChapter(ch) { const c = CHAPTERS[ch || G.chapter]; return !!(c && c.cat.pulses && c.cat.pulses.some((p) => p.starve)); }
// the three stars of a result and what each asks for → [{ ok, text, params }]
function starsOf(res) {
  return [
    { ok: res.passed, text: res.needLand ? 'Life in {k} biomes, {l} of them on land: the chapter passed' : 'Life in {k} biomes: the chapter passed', params: { k: res.K, l: res.needLand } },
    { ok: res.passed && res.biomes.length >= res.K + 1, text: 'Life in {k} biomes or more', params: { k: res.K + 1 } },
    // session 10d: the fossil bed found, or the Master of the Era beaten (the row names the way it was won)
    // (session 14e: in a chapter whose Master starves in the dark week, chapter 5, it must be beaten before the dark)
    { ok: res.passed && (res.boss || res.bed), text: res.bed ? 'The fossil bed found' : res.boss ? 'The Master of the Era beaten'
      : starveChapter(res.chapter) ? 'The fossil bed found or the Master of the Era beaten before the dark' : 'The fossil bed found or the Master of the Era beaten', params: {} }
  ];
}
