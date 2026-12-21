'use strict';

// Kingdoms of Life — the geometry of the battle field (spec/battle.md › Field): BATTLE_W × BATTLE_H pointy-top hexes in
// rows, every odd row shifted half a hex to the right (as in HMM3). A hex is { c, r } (column, row) or its index
// r * BATTLE_W + c. Neighbours in six directions (0 E, 1 NE, 2 NW, 3 W, 4 SW, 5 SE; the opposite of d is (d + 3) % 6),
// the distance in steps, and the hex's centre in units of the hex radius for render/battle.js. No DOM, no state.
// Used by sim/battle.js, sim/battleai.js, sim/instincts.js, render/battle.js and ui/battle.js.

// [even rows, odd rows] → the six [dc, dr]
const HEX_DIRS = [
  [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]],
  [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]
];

function hexIdx(c, r) { return r * BATTLE_W + c; }
function hexOf(i) { const c = i % BATTLE_W; return { c, r: (i - c) / BATTLE_W }; }
function hexIn(c, r) { return c >= 0 && r >= 0 && c < BATTLE_W && r < BATTLE_H; }

// the hex next to (c, r) in direction d, or null at the edge
function hexStep(c, r, d) {
  const [dc, dr] = HEX_DIRS[r & 1][d];
  return hexIn(c + dc, r + dr) ? { c: c + dc, r: r + dr } : null;
}
// the hexes around (c, r) that are on the field
function hexAround(c, r) {
  const out = [];
  for (let d = 0; d < 6; d++) { const h = hexStep(c, r, d); if (h) out.push(h); }
  return out;
}
// steps between two hexes (cube coordinates)
function hexDist(a, b) {
  const ax = a.c - (a.r - (a.r & 1)) / 2, bx = b.c - (b.r - (b.r & 1)) / 2;
  const dx = ax - bx, dz = a.r - b.r, dy = -dx - dz;
  return Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
}
// the direction from a to a neighbouring b (−1 when they are not neighbours)
function hexDirTo(a, b) {
  for (let d = 0; d < 6; d++) { const h = hexStep(a.c, a.r, d); if (h && h.c === b.c && h.r === b.r) return d; }
  return -1;
}
// the centre of a hex in hex radii: x across, y down (the field's top-left hex has its centre at (√3/2, 1))
function hexCentre(c, r) { return { x: Math.sqrt(3) * (c + 0.5 + 0.5 * (r & 1)), y: 1 + 1.5 * r }; }
// the field's size in hex radii
function hexFieldSize() { return { w: Math.sqrt(3) * (BATTLE_W + 0.5), h: 2 + 1.5 * (BATTLE_H - 1) }; }
