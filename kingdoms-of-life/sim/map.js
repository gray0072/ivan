'use strict';

// Kingdoms of Life — the map of a chapter: tiles, biomes and their conditions, the fog of war, and what stands where
// (spec/adventure.md › Map, spec/code.md › Module APIs). Tiles are indexed y * w + x. After the catastrophe
// (G.after) the conditions come from the chapter's `changes`, and a vanished biome is impassable. A neutral's zone is
// its own tile and the eight around it: a Leader's move ends on entering it. No DOM. Used by sim/path.js,
// sim/leader.js, render/, ui/ and the tools.

function idx(x, y) { return y * G.map.w + x; }
function inMap(x, y) { return x >= 0 && y >= 0 && x < G.map.w && y < G.map.h; }
function biomeAt(x, y) { return inMap(x, y) ? G.map.b[idx(x, y)] : 'rock'; }

// the conditions of a tile now: the biome's, or after the catastrophe the chapter's changes (null: it vanished)
function condAt(x, y) {
  const b = biomeAt(x, y);
  if (!G.after) return BIOMES[b].cond;
  const ch = chapterData().cat.changes;
  return b in ch ? ch[b] : BIOMES[b].cond;
}
function vanished(x, y) { return G.after && condAt(x, y) === null; }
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
