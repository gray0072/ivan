'use strict';

// Kingdoms of Life — chapter 3's air and carbon (session 12c; spec/chapter3.md › 7.2–7.3, decisions 7 and 8). No DOM.
//   - The Peat Bog (data/buildings.js peatBog, opened by the coal blueprint; only in a colony in the wet Coal Swamp)
//     buries PEAT_C C a day by its level from the stock, after the night's molecules (if there is less, what there is),
//     and adds O2_PER_BURIED % planet O₂ for each C (the oxygen the plants made stays in the air) and takes
//     CO2_PER_BURIED off the CO₂ bar. Its card pauses it (col.peatOff; the carbon stays in the stock). economy.js
//     endDay calls runBogs() after runProcesses.
//   - A pulse with `peatToCoal` (chapter 3's pulse 1: the swamp dries) turns every Peat Bog into a Coal Seam of its
//     colony (col.coalSeam = the bog's level: COAL_SEAM_C × that C a day, sim/economy.js dailyIncome); a pulse with
//     `co2` sets the CO₂ bar (the volcanoes' show). sim/chapter.js pulse calls pulseAir(p).
//   - Fire weeks (chapter `fire: true`, not on Explorer): a new week that starts with planet O₂ ≥ FIRE_RISK_O2 is a fire
//     week — a patch (tiles of swamp or forest within FIRE_RADIUS of a centre picked by the seed among the seen ones;
//     never the capital's tile) is announced (G.fire) and burns when the next week starts, seven days later, if the air
//     still has FIRE_RISK_O2 (the child's way out: pause the bogs; breathing takes oxygen too). A fire: the tiles are
//     Burnt Ground for FIRE_BURNT_DAYS (G.burnt; move 1, no plants), a colony inside makes no plant Sugar for
//     FIRE_NO_SUGAR_DAYS unless a Leader stands in it (it keeps a firebreak), every other Leader inside is moved out
//     (never hurt), CHARCOAL_PILES piles of Charcoal (CHARCOAL_C each, gathered like Humus) are left, and the fire
//     uses FIRE_O2_COST % O₂. A fire never kills a stack (spec/chapter3.md › 15). economy.js startWeek calls fireWeek().
//   - `rotWood` (the white-rot fungus) in a colony's garrison: Peat, litter, Humus and Charcoal within ROT_WOOD_RANGE
//     give ROT_WOOD_MULT × C (rotMult; sources in dailyIncome, piles in sim/leader.js).
//   - The molecules' bonuses of chapter 3 that are not a stat: uric acid's `landMove` (+ move points a day when the
//     Leader starts the day on land: landMoveOf, sim/state.js leaderMaxMp) and pinene's `resin` (enemy arthropods are
//     slower in battle: resinSlow, sim/battle.js makeBattle). Calcium carbonate's `tolerate: 'acid'` and cysteine's
//     Attack and Defence go through the old paths (leaderTolerates, leaderStat).
// Emits `fireWarn`, `fire`. Used by sim/economy.js, sim/processes.js, sim/path.js, sim/leader.js, sim/chapter.js,
// render/adventure.js, render/layers.js, ui/ and tools/economy-check.js.

// ── the Peat Bog ──

// the C a colony's Peat Bog buries tonight (0 when paused, none, or the swamp is dry)
function bogWant(col) {
  const lvl = col.b.peatBog || 0;
  if (!lvl || col.peatOff || col.dead) return 0;
  return PEAT_C[lvl - 1] || 0;
}
// the O₂ a week a bog of a level adds (for its card)
function bogO2Week(lvl) { return Math.round(PEAT_C[lvl - 1] * O2_PER_BURIED * DAYS_PER_WEEK * 100) / 100; }

// the night's burying → { buried, o2 } or null when no bog works
function runBogs() {
  let buried = 0;
  for (const c of G.colonies) {
    const want = bogWant(c);
    if (!want) continue;
    const n = Math.max(0, Math.min(want, Math.floor(G.stock.C || 0)));
    G.stock.C -= n;
    buried += n;
    c.buried = (c.buried || 0) + n;
  }
  if (!buried) return null;
  G.buried = (G.buried || 0) + buried;
  const before = G.o2;
  addO2(buried * O2_PER_BURIED, 'bog');
  if (typeof G.co2 === 'number') G.co2 = Math.max(co2Floor(), Math.round((G.co2 - buried * CO2_PER_BURIED) * 1000) / 1000);
  return { buried, o2: Math.round((G.o2 - before) * 1000) / 1000 };
}

// pause or start a bog again (its card's switch) → { ok, off }
function setBog(col, off) {
  if (!col || !col.b.peatBog) return refuse('Build the {b} first.', { b: 'peatBog' }, { go: { kind: 'build', key: 'peatBog' } });
  col.peatOff = !!off;
  GameEvents.emit('bog', { colony: col, off: col.peatOff });
  return { ok: true, off: col.peatOff };
}

// ── pulses: the bogs become Coal Seams, the CO₂ bar's show ──
function pulseAir(p) {
  const out = { seams: [] };
  if (p.peatToCoal) {
    for (const c of G.colonies) {
      if (!c.b.peatBog) continue;
      c.coalSeam = (c.coalSeam || 0) + c.b.peatBog;
      delete c.b.peatBog;
      delete c.peatOff;
      out.seams.push({ col: c.id, n: COAL_SEAM_C * c.coalSeam });
    }
  }
  if (typeof p.co2 === 'number' && typeof G.co2 === 'number') G.co2 = p.co2;
  return out;
}
// the C a day of a colony's Coal Seam
function coalSeamC(col) { return col.coalSeam && !col.dead ? COAL_SEAM_C * col.coalSeam : 0; }

// ── `rotWood`: the white-rot fungus gives the carbon back now ──
const ROT_SOURCES = ['peat', 'glossLitter', 'plantLitter'];
function rotMult(o) {
  if (!o || !(o.t === 'humus' || o.t === 'charcoal' || (o.t === 'source' && ROT_SOURCES.includes(o.kind)))) return 1;
  const near = G.colonies.some((c) => !c.dead && typeof garrisonWith === 'function' && garrisonWith(c, 'rotWood') > 0 &&
    Math.max(Math.abs(c.x - o.x), Math.abs(c.y - o.y)) <= ROT_WOOD_RANGE);
  return near ? ROT_WOOD_MULT : 1;
}

// ── molecules: uric acid's move on land, pinene's resin ──
function landMoveOf(l) {
  const n = leaderBonus(l, 'landMove');
  return n && (condAt(l.x, l.y) || []).includes('land') ? n : 0;
}
// an arthropod (the trilobites and the springtails too): pinene's resin slows it
const ARTHROPOD_SHAPES = ['trilobite', 'springtail', 'centipede', 'eurypterid', 'scorpion', 'millipede', 'roach', 'griffinfly', 'arthropleura', 'horseshoe', 'spider', 'dictyo'];
function isArthropod(u) { const U = UNITS[u]; return !!U && (U.kingdom === 'arthropods' || U.kin === 'arthropods' || ARTHROPOD_SHAPES.includes(U.shape)); }
function resinSlow(B) {
  const l = B.leader && G && G.leaders.find((x) => x.id === B.leader), n = l ? leaderBonus(l, 'resin') : 0;
  if (!n) return;
  for (const s of B.stacks) if (s.side === 'n' && s.speed > 1 && isArthropod(s.u)) { s.speed = Math.max(1, s.speed - n * RESIN_SLOW); s.resin = true; }
}

// ── rotting: the oxygen that dead plants take back (chapter `o2Rot`) ──
// Each week dead plants that are not buried rot and use oxygen: the share `o2Rot` of the O₂ above the chapter's start.
// So without a Peat Bog the air levels off (photosynthesis = rotting); buried carbon does not rot (spec/chapter3.md › 3.2).
function rotWeek() {
  const share = CHAPTERS[G.chapter] && CHAPTERS[G.chapter].o2Rot;
  if (!share || G.after) return 0;
  const d = Math.max(0, G.o2 - CHAPTERS[G.chapter].o2Start) * share;
  if (d > 0) addO2(-d, 'rot');
  return Math.round(d * 1000) / 1000;
}
// the O₂ rotting will take at the end of this week (the air card)
function rotOfWeek() { const share = CHAPTERS[G.chapter] && CHAPTERS[G.chapter].o2Rot; return share && !G.after ? Math.max(0, G.o2 - CHAPTERS[G.chapter].o2Start) * share : 0; }

// ── fire weeks ──
const FIRE_BIOMES = ['coalSwamp', 'southForest'];
function fireOn() { return !!(CHAPTERS[G.chapter] && CHAPTERS[G.chapter].fire) && G.difficulty !== 'easy' && !G.after && !G.result; }
// Burnt Ground on (x, y) now
function burntAt(x, y) { const u = G.burnt && G.burnt[idx(x, y)]; return !!u && G.day < u; }
// the tiles of a patch round (cx, cy): swamp or forest, not the capital's tile
function fireTiles(cx, cy) {
  const out = [], cap = capital();
  for (let dy = -FIRE_RADIUS; dy <= FIRE_RADIUS; dy++) for (let dx = -FIRE_RADIUS; dx <= FIRE_RADIUS; dx++) {
    if (dx * dx + dy * dy > FIRE_RADIUS * FIRE_RADIUS + 1) continue;
    const x = cx + dx, y = cy + dy;
    if (!inMap(x, y) || !FIRE_BIOMES.includes(biomeAt(x, y))) continue;
    if (cap && cap.x === x && cap.y === y) continue;
    out.push([x, y]);
  }
  return out;
}
// a number in [0, 1) from the game's seed and a key (the fire never moves the game's own randomness)
function fireRand(k) {
  let h = (G.seed ^ Math.imul(k + 1, 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// the patch of a new fire week: a seen swamp or forest tile with a full patch round it (else any), away from the capital
function pickFire(week) {
  const all = [], cap = capital();
  for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
    if (!FIRE_BIOMES.includes(biomeAt(x, y))) continue;
    // (the patch never wraps the capital: its centre stays out of the capital's ring)
    if (cap && Math.max(Math.abs(cap.x - x), Math.abs(cap.y - y)) <= FIRE_RADIUS + 1) continue;
    if (fireTiles(x, y).length < 9) continue;
    all.push([x, y]);
  }
  if (!all.length) return null;
  const seen = all.filter(([x, y]) => isSeen(x, y)), list = seen.length ? seen : all;
  const [x, y] = list[Math.floor(fireRand(week) * list.length)];
  return { x, y, tiles: fireTiles(x, y) };
}
// is (x, y) in the patch that is announced
function firePatchAt(x, y) { return !!G.fire && G.fire.tiles.some(([a, b]) => a === x && b === y); }

// the start of a week: last week's fire burns (if the air still has the oxygen), a new one may be announced
// → { burnt, warn, calm } or null
function fireWeek() {
  if (!G.burnt) G.burnt = {};
  rotWeek();
  for (const k in G.burnt) if (G.day >= G.burnt[k]) delete G.burnt[k];
  let burnt = null, calm = null;
  if (G.fire && G.day >= G.fire.day) {
    if (fireOn() && G.o2 >= FIRE_RISK_O2) burnt = burnFire(G.fire);
    else calm = { x: G.fire.x, y: G.fire.y };
    G.fire = null;
  }
  let warn = null;
  if (fireOn() && G.o2 >= FIRE_RISK_O2) {
    const p = pickFire(weekOf(G.day));
    if (p) {
      G.fire = { x: p.x, y: p.y, tiles: p.tiles, day: G.day + DAYS_PER_WEEK, warned: G.day };
      warn = fireWarnInfo();
      GameEvents.emit('fireWarn', warn);
    }
  }
  return burnt || warn || calm ? { burnt, warn, calm } : null;
}
// what the announced fire threatens → { x, y, day, n, colonies: [id], leaders: [id] }
function fireWarnInfo() {
  const f = G.fire;
  if (!f) return null;
  return { x: f.x, y: f.y, day: f.day, n: f.tiles.length, colonies: G.colonies.filter((c) => firePatchAt(c.x, c.y)).map((c) => c.id),
    leaders: G.leaders.filter((l) => firePatchAt(l.x, l.y)).map((l) => l.id) };
}

// the nearest tile outside the patch a Leader can stand on (its army breathes there, nothing stands on it)
function fireEscape(l, tiles) {
  const inPatch = (x, y) => tiles.some(([a, b]) => a === x && b === y);
  for (let r = 1; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = l.x + dx, y = l.y + dy;
    if (!inMap(x, y) || inPatch(x, y) || !passable(x, y) || leaderAt(x, y) || neutralAt(x, y) || objectAt(x, y) || colonyAt(x, y)) continue;
    if (typeof notBreathing === 'function' && notBreathing(l.army, x, y).length) continue;
    return { x, y };
  }
  return null;
}

// a fire burns its patch → the record { x, y, day, tiles, colonies: [{ id, saved }], moved: [{ id, x, y }], charcoal: [id], o2 }
function burnFire(f) {
  const rec = { x: f.x, y: f.y, day: G.day, tiles: f.tiles.length, colonies: [], moved: [], charcoal: [] };
  for (const [x, y] of f.tiles) G.burnt[idx(x, y)] = G.day + FIRE_BURNT_DAYS;
  for (const c of G.colonies) {
    if (c.dead || !f.tiles.some(([a, b]) => a === c.x && b === c.y)) continue;
    const saved = G.leaders.some((l) => l.x === c.x && l.y === c.y);
    if (!saved) c.fireUntil = G.day + FIRE_NO_SUGAR_DAYS;
    rec.colonies.push({ id: c.id, saved });
  }
  for (const l of G.leaders) {
    if (!f.tiles.some(([a, b]) => a === l.x && b === l.y) || colonyAt(l.x, l.y)) continue;
    const p = fireEscape(l, f.tiles);
    if (!p) continue;
    l.x = p.x; l.y = p.y; l.plan = null;
    rec.moved.push({ id: l.id, x: p.x, y: p.y });
  }
  // the Charcoal: on free tiles of the patch, the centre's side first
  const free = f.tiles.filter(([x, y]) => passable(x, y) && !objectAt(x, y) && !colonyAt(x, y) && !leaderAt(x, y) && !neutralAt(x, y))
    .sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.y) - Math.hypot(b[0] - f.x, b[1] - f.y));
  G.fires = (G.fires || 0) + 1;
  for (let i = 0; i < CHARCOAL_PILES && free.length; i++) {
    const [x, y] = free.splice(i === 0 ? 0 : Math.floor(free.length / 2), 1)[0];
    const id = 'char' + G.fires + '_' + i;
    G.objects.push({ id, t: 'charcoal', C: CHARCOAL_C, x, y });
    rec.charcoal.push(id);
  }
  const before = G.o2;
  addO2(-FIRE_O2_COST, 'fire');
  rec.o2 = Math.round((G.o2 - before) * 1000) / 1000;
  G.lastFire = rec;
  GameEvents.emit('fire', rec);
  return rec;
}

// ── the way to more oxygen (a Nest's refusal: a creature needs more O₂) → { why, params, go } or null (chapters 1–2) ──
function o2Way(col) {
  if (!CHAPTERS[G.chapter] || !CHAPTERS[G.chapter].fire) return null;
  const home = G.colonies.find((c) => !c.dead && biomeAt(c.x, c.y) === BUILDINGS.peatBog.biome && !(condAt(c.x, c.y) || []).includes('drought')) || null;
  if (home && !home.b.peatBog) {
    const r = canBuild(home, 'peatBog');
    if (r.ok || r.missing || r.today) return { why: 'Needs O₂ {need} %, now {now} %. Bury carbon in a Peat Bog: the oxygen of the plants stays in the air.', params: {}, go: { kind: home.capital ? 'build' : 'colony', key: 'peatBog', id: home.id } };
    if (r.lock && r.go) return { why: 'Needs O₂ {need} %, now {now} %. A Peat Bog raises oxygen: it opens with the coal blueprint.', params: {}, go: r.go };
  }
  if (home && home.b.peatBog && home.peatOff) return { why: 'Needs O₂ {need} %, now {now} %. Your Peat Bog is paused: start it again.', params: {}, go: { kind: home.capital ? 'build' : 'colony', key: 'peatBog', id: home.id } };
  return null;
}
