'use strict';

// Kingdoms of Life — the map of a chapter: tiles, biomes and their conditions, the fog of war, and what stands where
// (spec/adventure.md › Map, spec/code.md › Module APIs). Tiles are indexed y * w + x. After the catastrophe
// (G.after) the conditions come from the chapter's `changes`, and a vanished biome is impassable. A neutral's zone is
// its own tile and the eight around it: a Leader's move ends on entering it. No DOM. Used by sim/path.js,
// sim/leader.js, render/, ui/ and the tools.

function idx(x, y) { return y * G.map.w + x; }
function inMap(x, y) { return x >= 0 && y >= 0 && x < G.map.w && y < G.map.h; }
function biomeAt(x, y) { return inMap(x, y) ? G.map.b[idx(x, y)] : 'rock'; }

// the conditions of a tile now: the biome's, after a pulse of the catastrophe the pulses' changes so far, after the
// catastrophe the chapter's changes (null: the biome is dead — session 11e, sim/habitat.js condStage)
// (session 13c: a biome that changes by the week — the wadi of chapter 4's monsoon — has the week's conditions,
// sim/water.js weekCond; no pulse changes it)
function condAt(x, y) {
  const b = biomeAt(x, y);
  if (BIOMES[b].byWeek && typeof weekCond === 'function') { const w = weekCond(b, weekOf(G.day)); if (w) return w; }
  if (!G.after && !G.pulse) return BIOMES[b].cond;
  return condStage(b, pulsesDone());
}
// a dead biome: nothing lives there; it vanishes (impassable) unless the chapter keeps dead biomes passable (chapter 2:
// a dead sea is still water, `cat.deadPassable`)
function deadAt(x, y) { return (G.after || !!G.pulse) && condAt(x, y) === null; }
function vanished(x, y) { return deadAt(x, y) && !chapterData().cat.deadPassable; }
function passable(x, y) { return inMap(x, y) && !BIOMES[biomeAt(x, y)].impassable && !vanished(x, y); }
function isSeen(x, y) { return inMap(x, y) && G.map.seen[idx(x, y)] === 1; }
// session 11a: the biomes of this game's map (BIOMES holds every chapter's), in BIOMES order
function mapBiomes() { const on = new Set(G.map.b); return Object.keys(BIOMES).filter((b) => on.has(b)); }

// opens the tiles within r of (x, y); returns the indices newly seen (emits `revealed` when there are any)
function reveal(x, y, r) {
  const out = [];
  const r2 = (r + 0.5) * (r + 0.5);
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy > r2) continue;
    const tx = x + dx, ty = y + dy;
    if (!inMap(tx, ty)) continue;
    const i = idx(tx, ty);
    if (!G.map.seen[i]) { G.map.seen[i] = 1; out.push(i); }
  }
  if (out.length) GameEvents.emit('revealed', { tiles: out });
  return out;
}

function objectAt(x, y) { return G.objects.find((o) => o.x === x && o.y === y) || null; }
function objectById(id) { return G.objects.find((o) => o.id === id) || null; }
function neutralAt(x, y) { return G.neutrals.find((n) => n.x === x && n.y === y) || null; }
function leaderAt(x, y) { return G.leaders.find((l) => l.x === x && l.y === y) || null; }
function colonyAt(x, y) { return G.colonies.find((c) => c.x === x && c.y === y) || null; }

// the neutral whose zone holds (x, y) (its own tile or one of the eight around it), or null
function zoneAt(x, y) {
  for (const n of G.neutrals) if (Math.abs(n.x - x) <= 1 && Math.abs(n.y - y) <= 1) return n;
  return null;
}
// session 13h: the wild group (not a hunter) whose zone covers an object's tile, when the object's own guard is gone —
// stepping on it starts that battle (a settlement site beside a dwelling's guard)
// (notes 2 · map: not for a pick-up object, which a Leader takes from another group's zone in peace — pickupObject)
function siteZone(o) {
  if (guardOf(o) || pickupObject(o)) return null;
  return G.neutrals.find((n) => !n.hunter && Math.abs(n.x - o.x) <= 1 && Math.abs(n.y - o.y) <= 1) || null;
}

// ── notes 2 · map (the owner's note: Marine Snow beside a wild group opened a battle card) ──
// A pick-up object — a one-tap thing the Leader takes, studies or uses by stepping on it — that lies in the zone of a
// wild group that is not its own guard is taken without a battle: the step onto it ends the walk (as every object does)
// but that group does not attack. Walking through a zone is unchanged (a path never goes on from a zone tile, so a
// path only ends on one), a guard's own object still needs the guard beaten (it is not walkable, sim/path.js), and a
// hunter's zone still fights (it hunts). Not pick-ups: a settlement site and a dwelling (their door, sim/leader.js
// doorStep), a current, whirlpool or drift raft (they carry the Leader away), the Lair, the crater, a fissure.
const PICKUP_OBJECTS = ['source', 'blueprint', 'snow', 'humus', 'charcoal', 'fossil', 'spring', 'carcass', 'tidepool', 'bed', 'waterhole', 'lookout'];
function pickupObject(o) { return !!o && PICKUP_OBJECTS.includes(o.t) && !guardOf(o) && !colonyAt(o.x, o.y); }
// the wild group a step onto (x, y) fights: the first whose zone covers it; calm (a pick-up object there): only a hunter
function stepZone(x, y, calm) {
  for (const n of G.neutrals) if (Math.abs(n.x - x) <= 1 && Math.abs(n.y - y) <= 1 && (!calm || n.hunter)) return n;
  return null;
}
// the wild group a Leader standing where it is fights (the map's arrive, the bot's walks): zoneAt, but none but a hunter
// on the tile where it just took a pick-up object (leader.calm, set by sim/leader.js moveStep: Marine Snow is gone
// from the tile once gathered, so the tile alone cannot say it)
function fightZone(l) { return stepZone(l.x, l.y, !!l.calm && l.calm.x === l.x && l.calm.y === l.y); }
// the wild group a step onto an object fights (the cards, the goal line, the bot): none on a pick-up object but a hunter
function objectZone(o) { return guardOf(o) || stepZone(o.x, o.y, pickupObject(o)); }
