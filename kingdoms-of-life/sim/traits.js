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
