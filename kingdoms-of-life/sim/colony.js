'use strict';

// Kingdoms of Life — a colony's buildings, Nests and hiring, the garrison, the Metabolism Exchange and the Leader
// Incubator (spec/adventure.md › Capital, › Settlements; spec/life.md › Metabolism Exchange; docs/game-ui.md rules
// 4 and 13). Rules:
//   - one building a day per colony (col.builtDay); a level costs Sugar + C (data/buildings.js); no building may be of
//     a higher level than the Colony Centre; a process building opens once its molecule is assembled from its
//     blueprint (G.bp.assembled: sim/blueprints.js assemble, the assembly screen); a Nest of
//     tier 3–5 opens with a Colony Centre level; a settlement builds only `settlement: true` buildings (a process that
//     fits its biome, Nests 1–2 with half the growth: sim/settlement.js founds it);
//   - a Nest raises its tier's base form until evolution opens a variant of the developed form (sim/evolution.js),
//     then only the developed form in its opened variants (nestUnits; hire picks one with `v`);
//   - a Nest holds creatures to hire (col.avail[tier]): its weekly growth arrives at the start of each week
//     (economy.js startWeek) and once when it is built; a creature costs Protein + Sugar (data/units.js cost); big
//     creatures need planet O₂ (UNITS[…].o2); hired creatures join the army of a Leader standing in the colony, or the
//     garrison when there is none or its army has no free slot (the town screen's Nest card may pick the garrison:
//     `to` = 'garrison');
//   - a Leader standing in the colony (the visiting Leader) moves creatures between its army and the garrison as in
//     HMM3 — a whole stack or part of it, into a free slot, onto a stack of the same kind (merge) or onto another kind
//     (swap): moveTroops, with sim/army.js troopsPlan; it keeps at least one creature; a settlement keeps at least
//     SETTLE_MIN creatures that can live in its biome; transfer() moves a whole stack (the tools, the bot);
//   - the Exchange gives goods worth TRADE_RATE times less than it takes (TRADE_VALUE);
//   - the Incubator hatches a second Leader (LEADERS_MAX) for LEADER_HIRE, the day it is built too, with no army, in the colony (next to it
//     when a Leader stands there); a chapter may open a building earlier (`CHAPTERS[n].opens`: chapter 2 opens the
//     Incubator at Colony Centre 1, spec/chapter2.md decision 14);
//   - session 11b, two realms (sim/realms.js): a hired creature joins a Leader's army only when it can breathe on its
//     tile and keeps the army of one realm (else it waits in the garrison); a settlement hires only creatures that can
//     breathe in its realm;
//   - session 11c, chemistry on land (spec/chapter2.md › 7.2–7.3): a land colony (its tile has the 🐾 condition: the
//     First Forest, the Dry Upland) has Water a day (colonyWater: its biome's, + WATER_NEAR near a water tile, + the
//     Roots), which caps its plants' Sugar (sim/processes.js); the Algae Garden grows only where there is water, the
//     Plant Meadow only where there is land (the capital on the Tidal Coast has both); Roots only in a land colony; a
//     level may open with its own molecule (the Meadow's level 3, the Archaeopteris Grove: the lignin link) and a
//     settlement raises a `freeLevels` building without a Colony Centre;
//   - session 12d, a second town (spec/chapter3.md › 9.4, decision 12): the Town Hall (chapter 3 on, the capital's
//     Colony Centre 2) makes one settlement (TOWNS_MAX) a town: it builds Nests 1–3 and the Protein Factory (`town: true`)
//     besides the settlement's buildings, its Nests grow as fast as the capital's, its buildings' levels follow the
//     capital's Colony Centre; Nests 4–5 and the Incubator stay the capital's. Each refusal has its way out (the
//     capital, the town there is, a settlement to raise).
// Every can… returns { ok: true, … } or a refusal { ok: false, why, params, missing, go } (spec/code.md › Ground
// rules); params hold ids, ui/text.js Txt.why renders them. No DOM: emits `built`, `hired`, `refused`.
// Used by ui/colony.js, sim/cheats.js and tools/economy-check.js.

function refuse(why, params, extra) { return Object.assign({ ok: false, why, params: params || {} }, extra || {}); }

// a cost against the stock: { C: 5 } of what is short, or null when it is all there
function shortOf(cost) {
  const m = {};
  for (const k in cost) { const need = Math.ceil(cost[k] - 1e-9); if (need > (G.stock[k] || 0)) m[k] = need - (G.stock[k] || 0); }
  return Object.keys(m).length ? m : null;
}
function pay(cost) { for (const k in cost) G.stock[k] -= Math.ceil(cost[k] - 1e-9); }

// ── the Sugar that must stay (session 8b, tools/mistakes-check.js) ──
// Sugar comes only from a Sugar process (the Algae Garden, the Vent Bacteria), a stromatolite in an army or the Exchange.
// Before there is one, the stock keeps the Algae Garden's price: a child who hires every creature on day 1 would else
// have no Sugar for the garden and none would ever come (a soft-lock). → the Sugar to keep, 0 when nothing is at risk
function sugarFloor() {
  if (!G || G.colonies.some((c) => c.b.garden || c.b.ventBacteria || c.b.exchange)) return 0;
  if (typeof armySugar === 'function' && armySugar() > 0) return 0;
  if (typeof nestSugar === 'function' && nestSugar() > 0) return 0;   // session 12b: Flora's Nests make Sugar
  return BUILDINGS.garden.levels[0].sugar;
}
// a spend of `sugar` that would break the floor → its refusal (the way out: the Algae Garden, or its glucose first), or null
function floorRefusal(sugar) {
  const keep = sugarFloor();
  if (!keep || !sugar || G.stock.sugar - sugar >= keep) return null;
  return refuse('Keep {n} Sugar for the Algae Garden: without it no new Sugar comes.', { n: keep }, { go: { kind: 'build', key: 'garden' }, floor: keep, missing: { sugar: keep - (G.stock.sugar - sugar) } });
}

function colonyById(id) { return G.colonies.find((c) => c.id === id) || null; }

// ── session 11c: Water on land ──
// a land colony: its tile has the 🐾 Land condition (chapter 2's First Forest and Dry Upland)
function isLandColony(col) { return (condAt(col.x, col.y) || []).includes('land'); }
// a water tile within WATER_NEAR_R of (x, y): a tile of the 💧 Water realm, or a ford; session 13c: the rift's lakes
// (`nearWater`), a waterhole, a wadi in a wet week — `week` (default this one) for the colony card's next week
function waterNear(x, y, week) {
  if (typeof waterholeNear === 'function' && waterholeNear(x, y)) return true;
  for (let dy = -WATER_NEAR_R; dy <= WATER_NEAR_R; dy++) for (let dx = -WATER_NEAR_R; dx <= WATER_NEAR_R; dx++) {
    const tx = x + dx, ty = y + dy;
    if (tx < 0 || ty < 0 || tx >= G.map.w || ty >= G.map.h) continue;
    const b = biomeAt(tx, ty);
    if (b === 'ford' || BIOMES[b].nearWater) return true;
    const wk = week && typeof weekCond === 'function' ? weekCond(b, week) : null;
    if ((wk || condAt(tx, ty) || []).includes('water')) return true;
  }
  return false;
}
// the Water a day of a colony → null where water is free (the sea, the coast: not a land colony), else
// { n, biome, near, roots } (its parts, for the cards). Session 13c: `week` (default this one) — the biome's rain of
// that week (sim/water.js biomeRain: the monsoon), the wadis of that week; `fungus` the root-web fungus in the
// garrison (`waterRoots`); `weather` the week's 'wet' | 'dry' (null without a monsoon)
function colonyWater(col, week) {
  if (!isLandColony(col)) return null;
  const wk = week || weekOf(G.day), b = biomeAt(col.x, col.y);
  const biome = typeof biomeRain === 'function' ? biomeRain(b, wk) : (BIOMES[b].water || 0);
  const near = waterNear(col.x, col.y, wk) ? WATER_NEAR : 0;
  const roots = col.b.roots ? ROOTS_WATER[col.b.roots - 1] : 0;
  const fungus = typeof waterRootsOf === 'function' ? waterRootsOf(col) : 0;
  return { n: biome + near + roots + fungus, biome, near, roots, fungus, weather: typeof weatherOf === 'function' ? weatherOf(wk) : null };
}
// a building's name at a level (the Meadow's level 3 is the Archaeopteris Grove) — an English key for tr()
function buildingName(key, lvl) { const B = BUILDINGS[key]; return (B.levelNames && B.levelNames[lvl]) || B.name; }
// what opens a level of a building beyond its first (the Grove: the lignin link) → the refusal like buildingOpen's, or ok
function levelOpen(col, key, lvl) {
  const o = BUILDINGS[key].levelOpens && BUILDINGS[key].levelOpens[lvl];
  if (!o) return { ok: true };
  if (o.mol && !G.bp.assembled.includes(o.mol)) {
    if (G.bp.known.includes(o.mol)) return refuse('Assemble the {mol} blueprint to open it.', { mol: o.mol }, { go: { kind: 'blueprint', id: o.mol }, lock: 'assemble' });
    const obj = G.objects.find((x) => x.t === 'blueprint' && x.mol === o.mol);
    if (obj && isSeen(obj.x, obj.y)) return refuse('Find the {mol} blueprint on the map to open it.', { mol: o.mol }, { go: { kind: 'tile', x: obj.x, y: obj.y, id: obj.id }, lock: 'find' });
    return refuse('Opens with the {mol} blueprint: explore the map to find it.', { mol: o.mol }, { go: null, lock: 'find' });
  }
  return { ok: true };
}
function capital() { return G.colonies.find((c) => c.capital) || G.colonies[0]; }
// session 12c: a building's top level in this chapter — a level that opens with a molecule of another chapter does not
// exist here (the Meadow's level 4, the Seed Meadow, is chapter 3's: chapter 2's Meadow still tops at the Grove)
function topLevel(key) {
  const B = BUILDINGS[key], book = B.levelOpens && typeof bookMolecules === 'function' ? bookMolecules() : null;
  for (let l = 2; l <= B.levels.length; l++) { const o = B.levelOpens && B.levelOpens[l]; if (o && o.mol && !book.includes(o.mol)) return l - 1; }
  return B.levels.length;
}
// session 12d: a town — a settlement with a Town Hall — and the towns there are
function isTown(col) { return !!col && !col.capital && !!(col.b && col.b.townHall); }
function towns() { return G.colonies.filter((c) => !c.dead && isTown(c)); }
// can a settlement (or a town) ever have the building: the settlement's buildings (Nests 1–2), a town's too (`town`)
function settlementBuilds(col, key) {
  const B = BUILDINGS[key];
  return (!!B.settlement && !(B.tier && B.tier > 2)) || (isTown(col) && !!B.town);
}
// the Town Hall's own refusals, in the order a child meets them → a refusal or null
function townHallBlock(col) {
  const B = BUILDINGS.townHall;
  if ((G.chapter || 1) < B.fromChapter) return refuse('A settlement becomes a town from chapter {n} on.', { n: B.fromChapter }, { later: true });
  if (col.capital) {
    const near = (list) => list.sort((a, b) => Math.hypot(a.x - col.x, a.y - col.y) - Math.hypot(b.x - col.x, b.y - col.y))[0];
    const set = near(G.colonies.filter((c) => !c.capital && !c.dead)), site = !set && near(G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y)));
    return refuse('The Town Hall stands in a settlement and makes it a town: found a settlement first.', {},
      { go: set ? { kind: 'colony', id: set.id, card: 'townHall' } : site ? { kind: 'tile', x: site.x, y: site.y } : null, town: true });
  }
  const other = towns().find((c) => c !== col);
  if (other) return refuse('You have a town already, in the {biome}: one town besides the capital.', { biome: biomeAt(other.x, other.y) }, { go: { kind: 'colony', id: other.id }, town: true });
  return null;
}

// ── session 15c (the owner's note 20): every colony has a name of its own, from its kingdom's list ──
// (data/colonynames.js). Given the first time it is asked for and kept in the save (col.name, an English key for tr());
// picked by a hash of the seed and the colony's place, never by G.rng, so the bot's games stay the same; a name already
// worn by another colony is skipped while the list has a free one.
function colonyName(col) {
  if (!col) return '';
  if (col.name) return col.name;
  const list = (typeof COLONY_NAMES !== 'undefined' && (COLONY_NAMES[G.kingdom] || COLONY_NAMES.sea)) || [];
  if (!list.length) return '';
  const used = new Set(G.colonies.map((c) => c.name).filter(Boolean));
  const start = Math.floor(hash2(col.x, col.y, (G.seed || 1) & 0xffff) * list.length);
  let pick = list[start];
  for (let i = 0; i < list.length; i++) { const n = list[(start + i) % list.length]; if (!used.has(n)) { pick = n; break; } }
  col.name = pick;
  return pick;
}

// the level a building would be built to next, and its price
function nextLevel(col, key) { return (col.b[key] || 0) + 1; }
// (session 11g2: a chapter's own price of a building, `prices` in data/chapters.js — chapter 2's Incubator)
function buildCost(col, key) { const P = (G && chapterData().prices) || {}, L = (P[key] || BUILDINGS[key].levels)[nextLevel(col, key) - 1]; return L ? { sugar: L.sugar, C: L.C } : null; }

// is a building open in this game at all (its molecule assembled, its Colony Centre level) — the refusal when not
function buildingOpen(col, key) {
  const B = BUILDINGS[key], ch = (G && chapterData().opens) || {}, o = ch[key] ? Object.assign({}, B.opens, ch[key]) : B.opens;
  if (o.mol && !G.bp.assembled.includes(o.mol)) {
    if (G.bp.known.includes(o.mol)) return refuse('Assemble the {mol} blueprint to open it.', { mol: o.mol }, { go: { kind: 'blueprint', id: o.mol }, lock: 'assemble' });
    const obj = G.objects.find((x) => x.t === 'blueprint' && x.mol === o.mol);
    if (obj && isSeen(obj.x, obj.y)) return refuse('Find the {mol} blueprint on the map to open it.', { mol: o.mol }, { go: { kind: 'tile', x: obj.x, y: obj.y, id: obj.id }, lock: 'find' });
    return refuse('Opens with the {mol} blueprint: explore the map to find it.', { mol: o.mol }, { go: null, lock: 'find' });
  }
  // (session 12d: a town's Nest 3 follows the capital's Colony Centre)
  if (o.centre && ((isTown(col) ? capital() : col).b.centre || 0) < o.centre) return refuse('Needs the Colony Centre at level {n}.', { n: o.centre }, { go: { kind: 'build', key: 'centre' }, lock: 'centre' });
  // session 12d: the Town Hall needs the capital's Colony Centre (the way out opens the capital's Centre)
  if (o.capitalCentre && (capital().b.centre || 0) < o.capitalCentre) return refuse('Needs the capital\'s Colony Centre at level {n}.', { n: o.capitalCentre }, { go: { kind: 'build', key: 'centre' }, lock: 'centre' });
  // session 8a: an atom source of a kind owned (the Shell Wall: limestone); the way out is the nearest such rock (the
  // tutorial's first goal: a way towards it when it is not seen yet, sim/path.js pathToward)
  if (o.source && !G.objects.some((x) => x.t === 'source' && x.kind === o.source && x.owner === 'player')) {
    const all = G.objects.filter((x) => x.t === 'source' && x.kind === o.source);
    const near = all.sort((a, b) => Math.hypot(a.x - col.x, a.y - col.y) - Math.hypot(b.x - col.x, b.y - col.y))[0];
    return refuse('Opens when you own a {src}: stand a Leader on it.', { src: o.source }, { go: near ? { kind: 'tile', x: near.x, y: near.y, id: near.id } : null, lock: 'source' });
  }
  return { ok: true };
}

// can the colony build (or raise) this building now → { ok, level, cost } or a refusal
function canBuild(col, key) {
  const B = BUILDINGS[key];
  if (!B) return refuse('Unknown building.');
  const lvl = nextLevel(col, key);
  if (lvl > topLevel(key)) return refuse('The {b} is at its top level.', { b: key }, { top: true });
  if (key === 'townHall') { const t = townHallBlock(col); if (t) return t; }
  if (!col.capital && !settlementBuilds(col, key)) {
    // session 12d: a town says where the rest stands (Nests 4–5, the Incubator: the capital); a settlement that could
    // raise level 3 creatures as a town is led to its Town Hall
    if (isTown(col)) return refuse('A town builds Nests 1–3; the {b} stands only in the capital.', { b: key }, { go: { kind: 'colony', id: capital().id, card: key } });
    if (BUILDINGS[key].town && twoRealms() && (G.chapter || 1) >= BUILDINGS.townHall.fromChapter && !towns().length) return refuse('A settlement cannot build the {b}: build the Town Hall here to make it a town.', { b: key }, { go: { kind: 'colony', id: col.id, card: 'townHall' } });
    return refuse('A settlement cannot build the {b}.', { b: key });
  }
  // session 15c (the owner's note 4): a settlement has no Colony Centre to raise, so its buildings stop at level 1 (but
  // a `freeLevels` one): that is its top, said as the capital's "Top level" is — never "Raise the Colony Centre to
  // level 2", which a settlement cannot do (chapter 3 on, a Town Hall makes it a town: ui/colony.js shows the way)
  if (lvl > 1 && !col.capital && !isTown(col) && key !== 'centre' && !B.freeLevels) return refuse('Top level for a settlement.', { b: key }, { top: true, settlementTop: true });
  if (col.capital && B.onlySettlement) return B.process ? refuse('The {b} grows only in a settlement at the Black Smokers.', { b: key })
    : refuse('Only a settlement builds the {b}: hunters never attack the capital.', { b: key });
  const open = buildingOpen(col, key);
  if (!open.ok) return open;
  // session 11c: algae need water, the plants of a meadow need land (the capital on the coast has both); Roots grow only
  // in a land colony
  if (B.process && PROCESSES[B.process].realm && !processFits(B.process, col) && realmFits(B.process, col) === false) {
    return PROCESSES[B.process].realm === 'water' ? refuse('Algae need water: the {biome} is dry land. Build the Plant Meadow here.', { biome: biomeAt(col.x, col.y) }, { go: { kind: 'build', key: 'meadow' } })
      : refuse('Land plants need land: the {biome} is under water. Build the Algae Garden here.', { biome: biomeAt(col.x, col.y) }, { go: { kind: 'build', key: 'garden' } });
  }
  // session 12b: the way out is the nearest free site on land (chapter 3's capital stands in the swamp)
  if (B.land && !isLandColony(col)) {
    const site = G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y) && (condAt(o.x, o.y) || []).includes('land'))
      .sort((a, b) => Math.hypot(a.x - col.x, a.y - col.y) - Math.hypot(b.x - col.x, b.y - col.y))[0];
    return refuse('Roots grow only in a land colony: settle a site on land first.', {}, site ? { go: { kind: 'tile', x: site.x, y: site.y } } : {});
  }
  // session 12c: the Peat Bog only in the wet Coal Swamp (after pulse 1 the swamp is dry: its bogs are Coal Seams)
  if (B.biome && (biomeAt(col.x, col.y) !== B.biome || (condAt(col.x, col.y) || []).includes('drought'))) return refuse('A Peat Bog grows only in the wet Coal Swamp.', {});
  if (B.process && !processFits(B.process, col)) {
    const P = PROCESSES[B.process];
    return P.light ? refuse('Needs light: the {biome} is too dark.', { biome: biomeAt(col.x, col.y) })
      : refuse('Only in the {biome}.', { biome: P.biome });
  }
  // session 14c: no new garden or Meadow in the dark week (sim/light.js)
  const dark = typeof lightRefusal === 'function' ? lightRefusal(col, key) : null;
  if (dark) return dark;
  if (lvl > 1) { const lo = levelOpen(col, key, lvl); if (!lo.ok) return Object.assign(lo, { level: lvl }); }
  // (session 12c: a level above the Colony Centre's top — the Seed Meadow, level 4 — needs the Centre's top level;
  //  session 12d: a town's buildings follow the capital's Colony Centre)
  const needC = Math.min(lvl, BUILDINGS.centre.levels.length);
  if (key !== 'centre' && B.levels.length > 1 && needC > ((isTown(col) ? capital() : col).b.centre || 1) && !(B.freeLevels && !col.capital)) {
    // (session 15c: a town's levels follow the capital's Centre: said so, the way opens the capital's Centre)
    if (isTown(col)) return refuse('Raise the capital\'s Colony Centre to level {n} first.', { n: needC }, { go: { kind: 'build', key: 'centre' }, lock: 'centre' });
    return refuse('Raise the Colony Centre to level {n} first.', { n: needC }, { go: { kind: 'build', key: 'centre' }, lock: 'centre' });
  }
  const cost = buildCost(col, key);
  if (col.builtDay === G.day) return refuse('One building a day: you can build again tomorrow.', {}, { go: { kind: 'endDay' }, today: true, level: lvl, cost });
  const missing = shortOf(cost);
  if (missing) {
    const a = missing.C && !missing.sugar ? 'C' : 'sugar';
    let go = a === 'C' ? wayToAtom('C', col).go : sugarWay(col, key);
    // the Colony Centre short of C: its own C comes every day (never a way out that leads back to itself)
    if (go && go.kind === 'build' && go.key === key) go = { kind: 'endDay' };
    return refuse('Needs {cost}: short of {missing}.', { cost, missing }, { missing, go, level: lvl, cost });
  }
  if (key !== 'garden' && key !== 'ventBacteria') { const f = floorRefusal(cost.sugar); if (f) return Object.assign(f, { level: lvl, cost }); }
  return { ok: true, level: lvl, cost };
}

// where more sugar comes from: the Exchange; the Algae Garden to build, or to raise when the Colony Centre allows it
// (never for the garden or the centre themselves: that way would lead back; session 11i: raised only when that can be
// built now); else the night, when the garden makes it.
// The same for Protein and the Protein Factory. A way out never leads in a circle (tools/newbie-check.js).
function sugarWay(col, forKey) { return moleculeWay(col, 'garden', forKey); }
function proteinWay(col, forKey) { return moleculeWay(col, 'protein', forKey); }
function moleculeWay(col, maker, forKey) {
  // (owner's notes 2: every way out opens the capital, so the capital's buildings decide — a Nest of a settlement named
  // "Build the Protein Factory" while the capital had the factory and the Exchange)
  col = capital() || col;
  // (session 12h, the playtest: "short of 1 💪 → To the Exchange" opened it on Sugar: the way names what to get;
  // owner's notes 2: `alt` — the building that makes it, for its button beside the Exchange's: ui/colony.js goBtns)
  if (col.b.exchange) {
    const w = makerWay(col, maker, forKey), out = { kind: 'exchange', get: maker === 'garden' ? 'sugar' : 'protein' };
    return w.kind === 'endDay' ? out : Object.assign(out, { alt: w });
  }
  return makerWay(col, maker, forKey);
}
// the way through the building that makes the molecule: build it, raise it when that can be done now, else the night
function makerWay(col, maker, forKey) {
  // session 14c: in the dark week no garden makes Sugar: the way is the Light card (what still makes it, what to keep it for)
  if (maker === 'garden' && typeof lightLow === 'function' && lightLow()) return { kind: 'light' };
  if (!col.b[maker]) return { kind: 'build', key: maker };
  const next = (col.b[maker] || 0) + 1;
  // (session 11i, the 11h playtest: "short of 5 Sugar → To the building" raised the Algae Garden, whose next level costs
  // Sugar too: the way leads to the next level only when it can be built now, else to the night)
  if (forKey !== maker && forKey !== 'centre' && next <= BUILDINGS[maker].levels.length && next <= (col.b.centre || 1) && canBuild(col, maker).ok) return { kind: 'build', key: maker };
  return { kind: 'endDay' };
}

// the Exchange as a second way out of any shortage (owner's notes 2): { kind: 'exchange', get } for the first missing
// good it trades, null while it is not built or when nothing missing is traded (DNA)
function tradeWay(missing) {
  const cap = capital();
  if (!missing || !cap || !cap.b.exchange) return null;
  const get = Object.keys(missing).find((k) => TRADE_GOODS.includes(k));
  return get ? { kind: 'exchange', get } : null;
}

function build(col, key) {
  const r = canBuild(col, key);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  pay(r.cost);
  col.b[key] = r.level;
  col.builtDay = G.day;
  const t = BUILDINGS[key].tier;
  if (t && r.level === 1) col.avail[t] = (col.avail[t] || 0) + nestGrowth(col, t);
  GameEvents.emit('built', { colony: col, key, level: r.level });
  return r;
}

// ── Nests and hiring ──

// the creatures a Nest of the tier raises now: the base form until evolution (sim/evolution.js) opens a variant of the
// developed form, then the developed form in each opened variant (env first) → [{ u, v }]
function nestUnits(tier) {
  const base = baseUnitOf(G.kingdom, tier), e = G.evo[tier] || {};
  const out = ['env', 'combat'].filter((k) => e[k]).map((k) => ({ u: devUnitOf(G.kingdom, tier), v: k }));
  return out.length ? out : [{ u: base, v: null }];
}
// one of them: the variant v when the Nest raises it, else the first
function nestUnit(tier, v) {
  const list = nestUnits(tier);
  return list.find((x) => x.v === v) || list[0];
}
function nestGrowth(col, tier) {
  const g = UNITS[nestUnit(tier).u].growth;
  return col.capital || isTown(col) ? g : Math.ceil(g / 2);
}
function unitCost(u, n) { const c = unitPrice(u); return { protein: Math.ceil(c.protein * n - 1e-9), sugar: Math.ceil(c.sugar * n - 1e-9) }; }

// how many of a Nest's creatures the stock can pay for now (≤ what the Nest holds)
function maxHire(col, tier, v) {
  const { u } = nestUnit(tier, v), c = unitPrice(u), have = col.avail[tier] || 0;
  return Math.max(0, Math.min(have, Math.floor((G.stock.protein + 1e-9) / c.protein), Math.floor((G.stock.sugar - sugarFloor() + 1e-9) / c.sugar)));
}

// can the colony hire n creatures of a tier → { ok, u, v, n, cost, to } or a refusal; `to`: 'garrison' sends them there
function canHire(col, tier, n, variant, to) {
  const key = 'nest' + tier, { u, v } = nestUnit(tier, variant), U = UNITS[u];
  if (!col.b[key]) {
    const o = canBuild(col, key);
    return refuse('Build the {b} first.', { b: key }, { go: o.ok || !o.lock ? { kind: 'build', key } : o.go, lock: 'nest' });
  }
  if (U.o2 && G.o2 < U.o2) {
    // (session 12c: in chapter 3 the Peat Bog is the way to more oxygen, sim/air.js o2Way)
    const w = typeof o2Way === 'function' ? o2Way(col) : null;
    if (w) return refuse(w.why, { need: U.o2, now: Math.floor(G.o2 * 10) / 10 }, { go: w.go, o2: true });
    return refuse('Needs O₂ {need} %, now {now} %. Photosynthesis raises oxygen: grow the Algae Garden.', { need: U.o2, now: Math.floor(G.o2 * 10) / 10 }, { go: { kind: 'build', key: 'garden' }, o2: true });
  }
  // session 11b: a settlement raises only creatures that can breathe in its realm (the capital is where both meet)
  if (!col.capital && !breathes({ u, v, n: 1 }, col.x, col.y)) {
    return refuse('{unit} cannot live in the {biome}: hire it in the capital.', { unit: u, biome: biomeAt(col.x, col.y) }, { go: { kind: 'colony', id: capital().id }, realm: true });
  }
  const have = col.avail[tier] || 0;
  // (session 13h: with the day — the playtest waited three days at an empty Nest with no date)
  if (!have) return refuse('No {unit} left in the Nest: new ones hatch on day {d}, at the start of the week.', { unit: u, d: weekOf(G.day) * DAYS_PER_WEEK + 1 }, { go: { kind: 'endDay' }, empty: true });
  n = n === undefined ? have : Math.min(n, have);
  const cost = unitCost(u, n), missing = shortOf(cost);
  if (missing) {
    const one = unitCost(u, 1), m1 = shortOf(one);
    return refuse('One {unit} costs {cost}: short of {missing}.', { unit: u, cost: one, missing: m1 || missing }, { missing: m1 || missing, go: missing.protein ? proteinWay(col) : sugarWay(col) });
  }
  const f = floorRefusal(cost.sugar);
  if (f) return f;
  const dest = to === 'garrison' ? (hasRoom(col.garrison, u, v) ? { garrison: true } : null) : hireTarget(col, u, v);
  if (!dest) return refuse('No free slot for {unit}: merge two stacks of the same kind first.', { unit: u }, { full: true });
  return { ok: true, u, v, n, cost, to: dest };
}

// where hired creatures go: the army of a Leader standing in the colony (the selected one first) if it has room
function leadersIn(col) {
  const here = G.leaders.filter((l) => l.x === col.x && l.y === col.y);
  const sel = selLeader();
  return here.includes(sel) ? [sel, ...here.filter((l) => l !== sel)] : here;
}
// (session 15b, owner's note 18: a variant given as undefined is the stack's null — a full army of the same kind merges)
function hasRoom(army, u, v) { return army.some((s) => s.u === u && (s.v || null) === (v || null)) || army.length < ARMY_SLOTS; }
// session 11b: a stack that cannot breathe on the Leader's tile, or that would mix the army's realms, waits in the garrison
function realmJoins(army, u, v, col) {
  if (!realmsHard() || !armyCount(army)) return true;
  const s = { u, v, n: 1 };
  return breathes(s, col.x, col.y) && armyRealms(army.concat([s])).length > 0;
}
function hireTarget(col, u, v) {
  for (const l of leadersIn(col)) if (hasRoom(l.army, u, v) && realmJoins(l.army, u, v, col)) return { leader: l.id };
  return hasRoom(col.garrison, u, v) ? { garrison: true } : null;
}

function hire(col, tier, n, v, to) {
  const r = canHire(col, tier, n, v, to);
  if (!r.ok) { GameEvents.emit('refused', r); return r; }
  pay(r.cost);
  col.avail[tier] -= r.n;
  const stack = makeStack(r.u, r.n, r.v);
  const l = r.to.leader && G.leaders.find((x) => x.id === r.to.leader);
  if (!l || !addStack(l.army, stack)) { addStack(col.garrison, stack); r.to = { garrison: true }; }
  GameEvents.emit('hired', { colony: col, unit: r.u, n: r.n, to: r.to });
  return r;
}

// ── the garrison ──

// the visiting Leader and the garrison exchange creatures: from = { side: 'army' | 'garrison', i }, to = { side, j }
// (j: a stack, or null for a free slot), n creatures (default: the whole stack) → { ok, moved, swap } or a refusal
function canMoveTroops(col, leader, from, to, n) {
  if (!leader || leader.x !== col.x || leader.y !== col.y) return refuse('A Leader must stand in the colony.', {}, { go: { kind: 'tile', x: col.x, y: col.y } });
  const arr = (side) => (side === 'army' ? leader.army : col.garrison);
  const A = arr(from.side), B = arr(to.side);
  const r = troopsPlan(A, from.i, B, to.j, n);
  if (!r.ok) return r;
  const army = from.side === 'army' ? r.a : to.side === 'army' ? r.b : leader.army;
  const garr = from.side === 'garrison' ? r.a : to.side === 'garrison' ? r.b : col.garrison;
  if (!army.length) return refuse('A Leader keeps at least one creature.', {}, { keep: true });
  if (!col.capital && garr !== col.garrison) {
    const cond = condAt(col.x, col.y), live = (g) => g.filter((x) => canLive(x, cond)).reduce((a, x) => a + x.n, 0);
    if (live(garr) < SETTLE_MIN && live(garr) < live(col.garrison)) return refuse('A settlement keeps at least {n} creatures that can live here.', { n: SETTLE_MIN });
  }
  return Object.assign(r, { army, garr });
}
function moveTroops(col, leader, from, to, n) {
  const r = canMoveTroops(col, leader, from, to, n);
  if (!r.ok) return r;
  leader.army.splice(0, leader.army.length, ...r.army);
  col.garrison.splice(0, col.garrison.length, ...r.garr);
  GameEvents.emit('transferred', { colony: col, leader, dir: from.side === to.side ? 'arrange' : to.side === 'garrison' ? 'toGarrison' : 'toArmy', n: r.moved });
  return r;
}

// moves the whole stack i of a Leader's army to the garrison (dir 'toGarrison') or of the garrison to the army
function canTransfer(col, leader, dir, i) {
  if (!leader || leader.x !== col.x || leader.y !== col.y) return refuse('A Leader must stand in the colony.', {}, { go: { kind: 'tile', x: col.x, y: col.y } });
  const from = dir === 'toGarrison' ? leader.army : col.garrison, to = dir === 'toGarrison' ? col.garrison : leader.army;
  const s = from[i];
  if (!s) return refuse('Nothing to move.');
  if (dir === 'toGarrison' && leader.army.length <= 1) return refuse('A Leader keeps at least one stack.');
  if (dir === 'toArmy' && !col.capital) {
    const cond = condAt(col.x, col.y), left = col.garrison.filter((x, k) => k !== i && canLive(x, cond)).reduce((a, x) => a + x.n, 0);
    if (left < SETTLE_MIN) return refuse('A settlement keeps at least {n} creatures that can live here.', { n: SETTLE_MIN });
  }
  if (!to.some((x) => x.u === s.u && x.v === s.v) && to.length >= ARMY_SLOTS) {
    return refuse(dir === 'toGarrison' ? 'The garrison has {n} stacks: no free place.' : 'The army has {n} stacks: no free place.', { n: ARMY_SLOTS });
  }
  return { ok: true, stack: s };
}
function transfer(col, leader, dir, i) {
  const r = canTransfer(col, leader, dir, i);
  if (!r.ok) return r;
  const from = dir === 'toGarrison' ? leader.army : col.garrison, to = dir === 'toGarrison' ? col.garrison : leader.army;
  from.splice(i, 1);
  addStack(to, r.stack);
  GameEvents.emit('transferred', { colony: col, leader, dir, stack: r.stack });
  return r;
}

// ── the Metabolism Exchange ──

// how much of `get` one trade step gives for how much of `give`: the smallest whole lot (give as little as possible
// for 1 of get, or 1 of give for many of get) → { give, get } amounts
function tradeLot(give, get) {
  const vg = TRADE_VALUE[give], vt = TRADE_VALUE[get] * TRADE_RATE;
  if (vt >= vg) return { give: Math.ceil(vt / vg), get: 1 };
  return { give: 1, get: Math.floor(vg / vt) };
}
// a trade that loses much (session 8b): Sugar or Protein given for carbon, which the Colony Centre gives every day →
// the warning line of the Exchange card ({ why, params }); carbon given → a grey reminder ({ soft: true }); else null
function tradeWarn(give, get) {
  if (give === 'sugar' && get === 'C') return { why: 'Carbon comes every day for free: Sugar traded for it loses half of what it cost.', params: {} };
  if (give === 'protein' && get === 'C') return { why: 'Carbon comes every day for free: Protein traded for it loses half of what it cost.', params: {} };
  // (carbon given: a grey line, not a warning — trading carbon is what the Exchange is for, but a child gives it all)
  if (give === 'C') return { why: 'Carbon is what every building is made of: trade only what you do not need today.', params: {}, soft: true };
  return null;
}
// how many lots the stock allows
function maxLots(give, get) { return Math.floor((G.stock[give] || 0) / tradeLot(give, get).give); }

function canTrade(col, give, get, lots = 1) {
  if (!col.b.exchange) return refuse('Build the {b} first.', { b: 'exchange' }, { go: { kind: 'build', key: 'exchange' } });
  if (give === get || !TRADE_GOODS.includes(give) || !TRADE_GOODS.includes(get)) return refuse('Pick two different goods.');
  const lot = tradeLot(give, get), need = lot.give * lots;
  if ((G.stock[give] || 0) < need) return refuse('Needs {cost}: short of {missing}.', { cost: { [give]: need }, missing: { [give]: need - (G.stock[give] || 0) } }, { missing: { [give]: need - (G.stock[give] || 0) } });
  return { ok: true, give: need, get: lot.get * lots, warn: tradeWarn(give, get) };
}
function trade(col, give, get, lots = 1) {
  const r = canTrade(col, give, get, lots);
  if (!r.ok) return r;
  G.stock[give] -= r.give;
  G.stock[get] = (G.stock[get] || 0) + r.get;
  GameEvents.emit('traded', { colony: col, give, get, n: r.get });
  return r;
}

// ── the Leader Incubator ──

// the free tile next to a colony for a new Leader (passable, no Leader, neutral or object), nearest first
function freeTileNear(col) {
  for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = col.x + dx, y = col.y + dy;
    if (passable(x, y) && !leaderAt(x, y) && !neutralAt(x, y) && !objectAt(x, y) && !zoneAt(x, y)) return { x, y };
  }
  return { x: col.x, y: col.y };
}
function canHireLeader(col) {
  if (!col.b.incubator) return refuse('Build the {b} first.', { b: 'incubator' }, { go: { kind: 'build', key: 'incubator' } });
  if (G.leaders.length >= LEADERS_MAX) return refuse('You already have {n} Leaders: that is the most in a chapter.', { n: LEADERS_MAX });
  const missing = shortOf(LEADER_HIRE);
  if (missing) return refuse('Needs {cost}: short of {missing}.', { cost: LEADER_HIRE, missing }, { missing, go: missing.protein ? proteinWay(col) : sugarWay(col) });
  return floorRefusal(LEADER_HIRE.sugar) || { ok: true, cost: LEADER_HIRE };
}
function hireLeader(col) {
  const r = canHireLeader(col);
  if (!r.ok) return r;
  pay(r.cost);
  const p = leaderAt(col.x, col.y) ? freeTileNear(col) : { x: col.x, y: col.y };
  const l = newLeader(p.x, p.y, []);
  G.leaders.push(l);
  reveal(l.x, l.y, leaderSight(l));
  GameEvents.emit('leaderHired', { colony: col, leader: l });
  return Object.assign(r, { leader: l });
}
