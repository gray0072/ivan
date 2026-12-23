'use strict';

// Kingdoms of Life — the traits of chapter 2's creatures that work outside a battle (session 11d; spec/chapter2.md › 6,
// spec/code.md). The battle traits (`crush`, `web`, a Prototaxites' soil bacteria) live in sim/combat.js and
// sim/battle.js; here are the small, data-driven hooks the economy calls (the economy itself is sim/colony.js,
// sim/economy.js and sim/processes.js):
//   - `fixNitrogen` (the soil bacterium): a colony with FIX_N_MIN or more of them in its garrison makes FIX_N_DAILY N a
//     day — sim/economy.js dailyIncome adds colonyFixN(col) to the colony's line;
//   - `humusDouble` (Prototaxites): Humus (the land's Marine Snow: a battle's remains on a land tile) within
//     HUMUS_DOUBLE_RANGE of a land colony that holds one in its garrison gives HUMUS_DOUBLE_MULT times the atoms —
//     sim/leader.js multiplies a gathered pile by humusMult(x, y). Humus as its own object comes with session 11c's land
//     chemistry: whatever gathers it calls humusMult with its tile;
//   - no hunter and no Master of the Era outlives its biome (spec/chapter2.md › 15): outlivesBiome(n) for the
//     catastrophe (sim/chapter.js) and its pulses.
// No DOM. Used by sim/economy.js, sim/leader.js, sim/chapter.js, ui/ and tools/battle-check.js.

// the creatures of a garrison that have a trait
function garrisonWith(col, trait) { return (col.garrison || []).reduce((a, s) => a + (s.n > 0 && UNITS[s.u].traits.includes(trait) ? s.n : 0), 0); }

// `fixNitrogen`: the N a colony's soil bacteria make a day (0 below FIX_N_MIN, or a dead colony)
function colonyFixN(col) { return !col.dead && garrisonWith(col, 'fixNitrogen') >= FIX_N_MIN ? FIX_N_DAILY : 0; }

// a colony on land: its tile has the land realm (the First Forest, the Dry Upland; the coast after the Dead Water)
function landColony(col) { return (condAt(col.x, col.y) || []).includes('land'); }

// `humusDouble`: × HUMUS_DOUBLE_MULT for a pile of Humus on a land tile (x, y) within HUMUS_DOUBLE_RANGE of a land
// colony whose garrison holds a creature with the trait, else × 1 (always 1 in a chapter with one realm)
function humusMult(x, y) {
  if (!twoRealms() || !(condAt(x, y) || []).includes('land')) return 1;
  const near = G.colonies.some((c) => !c.dead && landColony(c) && garrisonWith(c, 'humusDouble') > 0 &&
    Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= HUMUS_DOUBLE_RANGE);
  return near ? HUMUS_DOUBLE_MULT : 1;
}

// does a neutral live on after the catastrophe: a hunter or the Master of the Era dies with its biome (in chapter 2 a
// dead sea stays passable, so it would otherwise wait in dead water); a guard on a vanished tile is gone anyway
function outlivesBiome(n) { return !(n.boss || n.hunter) || condAt(n.x, n.y) !== null; }

// ── session 12b: Flora's kingdom trait (spec/chapter3.md › 6.5) ──
// Photosynthesis in the Nests: each Nest of every living colony makes KINGDOMS.flora.trait.nestSugar Sugar a day per
// level (sim/economy.js endDay adds it to the day's Sugar; sim/colony.js sugarFloor needs no floor then)
function nestSugar() {
  const t = G && KINGDOMS[G.kingdom] && KINGDOMS[G.kingdom].trait;
  if (!t || !t.nestSugar) return 0;
  let n = 0;
  for (const c of G.colonies) {
    if (c.dead) continue;
    for (const k in c.b) if (BUILDINGS[k] && BUILDINGS[k].tier && c.b[k]) n += t.nestSugar * c.b[k];
  }
  // session 14c: × the planet's Light (sim/light.js)
  return typeof lightOn === 'function' && lightOn() ? Math.round(n * lightMult()) : n;
}
// the Sugar of one colony's Nests (the colony window's line)
function colonyNestSugar(col) {
  const t = G && KINGDOMS[G.kingdom] && KINGDOMS[G.kingdom].trait;
  if (!t || !t.nestSugar || !col || col.dead) return 0;
  let n = 0;
  for (const k in col.b) if (BUILDINGS[k] && BUILDINGS[k].tier && col.b[k]) n += t.nestSugar * col.b[k];
  return typeof lightOn === 'function' && lightOn() ? Math.round(n * lightMult()) : n;
}

// Forest grows: at the start of each week every living colony of a kingdom with `trait.forest` turns one tile round it
// into forest (G.forest: tile indices), the nearest first (ring 1, then ring 2 up to FOREST_RING; by row, then column),
// only tiles where trees can stand: passable, not under water (no 💧), no colony, not the river nor a ford. Forest is
// drawn over the ground (render/adventure.js); a Flora army moves there for NATIVE_MOVE (sim/path.js stepCost)
function forestable(x, y) {
  if (!inMap(x, y) || !passable(x, y) || colonyAt(x, y)) return false;
  const b = biomeAt(x, y);
  if (b === 'river' || b === 'ford') return false;
  // session 13c: on the desert (no rain in a dry week) forest grows only in a wet week (sim/water.js)
  if (BIOMES[b].rain && !BIOMES[b].rain.dry && typeof weatherNow === 'function' && weatherNow() === 'dry') return false;
  const cond = condAt(x, y);
  return !!cond && !cond.includes('water');
}
function isForest(x, y) { return !!(G && G.forest && G.forest.includes(idx(x, y))); }
function growForest() {
  const t = G && KINGDOMS[G.kingdom] && KINGDOMS[G.kingdom].trait;
  if (!t || !t.forest) return [];
  if (!G.forest) G.forest = [];
  // session 14c: no forest grows while the Light is low (chapter 5's dark week, sim/light.js)
  if (typeof lightLow === 'function' && lightLow()) return [];
  const grown = [];
  for (const c of G.colonies) {
    if (c.dead) continue;
    let pick = null;
    for (let r = 1; r <= FOREST_RING && !pick; r++) {
      for (let y = c.y - r; y <= c.y + r && !pick; y++) for (let x = c.x - r; x <= c.x + r && !pick; x++) {
        if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) !== r) continue;
        if (forestable(x, y) && !G.forest.includes(idx(x, y))) pick = { x, y };
      }
    }
    if (pick) { G.forest.push(idx(pick.x, pick.y)); grown.push({ x: pick.x, y: pick.y, col: c.id }); }
  }
  return grown;
}
// native terrain: forest and swamp tiles cost a Flora army NATIVE_MOVE
function nativeTile(x, y) {
  const t = G && KINGDOMS[G.kingdom] && KINGDOMS[G.kingdom].trait;
  return !!(t && t.forest) && (isForest(x, y) || /swamp/i.test(biomeAt(x, y)));
}
