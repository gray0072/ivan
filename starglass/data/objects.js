'use strict';

// Starglass — the things on the map: name, footprint, size of the picture. What they do is in data/objectrules.js (session 1c), how
// they look in art/. (x, y) of a thing is its entry: the tile where a hero stands to use it.
//   block  tiles nobody walks on, relative to the entry      size  [width, height] of the picture in tiles, above the entry's foot
//   pick   the thing disappears when it is taken              clear how far round it (tiles) MapBuild keeps rocks, trees and water away
//   sight  tiles it sees for its owner
const OBJ_ROW = (x0, x1, y) => { const r = []; for (let x = x0; x <= x1; x++) if (x || y) r.push([x, y]); return r; };
const OBJECTS = {
  castle:   { name: 'Castle',      size: [6.4, 6],   clear: 1.4, sight: 8, block: [...OBJ_ROW(-2, 2, 0), ...OBJ_ROW(-2, 2, -1), ...OBJ_ROW(-2, 2, -2), ...OBJ_ROW(-2, 2, -3)] },
  working:  { name: 'Working',     size: [3.4, 3],   clear: 0.8, sight: 3, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  dwelling: { name: 'Dwelling',    size: [3.2, 3.2], clear: 0.8, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  tower:    { name: 'Watchtower',  size: [2, 4],     clear: 0.6, sight: 12, block: [[0, -1]] },
  mill:     { name: 'Old mill',    size: [3.4, 3.8], clear: 0.8, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  workshop: { name: 'Workshop',    size: [2.6, 2.4], clear: 0.6, block: [[-1, -1], [0, -1], [1, -1]] },
  shrine:   { name: 'Shrine',      size: [2, 2.6],   clear: 0.6, block: [[0, -1]] },
  portal:   { name: 'Portal',      size: [2.6, 2.6], clear: 0.7, block: [[-1, 0], [1, 0]] },
  camp:     { name: 'Camp',        size: [2.2, 1.7], clear: 0.5, block: [[0, -1]] },
  well:     { name: 'Glow well',   size: [1.7, 1.6], clear: 0.5, block: [] },
  sign:     { name: 'Signpost',    size: [1.1, 1.4], clear: 0.4, block: [] },
  chest:    { name: 'Chest',       size: [1.2, 1],   clear: 0.4, block: [], pick: true },
  pile:     { name: 'Supplies',    size: [1.3, 1],   clear: 0.4, block: [], pick: true },
  artifact: { name: 'Artifact',    size: [1.1, 1.2], clear: 0.4, block: [], pick: true },
  guard:    { name: 'Guard',       size: [1.7, 1.8], clear: 0.4, block: [], pick: true }
};
// places of the villages and the river (session 2a; rules in sim/wayside.js, art in art/wayside.js)
Object.assign(OBJECTS, {
  post:     { name: 'Ice post',    size: [1.6, 2.6], clear: 0.5, block: [] },
  lodge:    { name: 'House of the river warden', size: [3.2, 3], clear: 0.8, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  village:  { name: 'Village',     size: [4.4, 3.2], clear: 0.9, block: [...OBJ_ROW(-2, 2, -1), [-2, 0], [-1, 0], [1, 0], [2, 0]] },
  toll:     { name: 'Toll house',  size: [3, 2.8],   clear: 0.7, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] }
});
OBJECTS.keeper = { name: 'Keeper', size: [1.7, 1.8], clear: 0.4, block: [], pick: true };
OBJECTS.mine = OBJECTS.working; OBJECTS.guards = OBJECTS.guard;      // the names the running game uses (OBJECT_ALIAS in data/objectrules.js)
// ── the wood of mission 3 (session 3a; drawn in art/forest.js, the rules in sim/treaty.js and sim/quests.js) ──
OBJECTS.grove   = { name: 'Grove',            size: [5, 5.2],   clear: 0.9, sight: 5, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] };
OBJECTS.council = { name: 'The Moot',         size: [7, 5.6],   clear: 1.2, block: [...OBJ_ROW(-2, 2, -1), ...OBJ_ROW(-2, 2, -2), [-2, 0], [-1, 0], [1, 0], [2, 0]] };
OBJECTS.rootway = { name: 'Root way',         size: [2.8, 2.4], clear: 0.6, block: [[-1, 0], [1, 0], [0, -1]] };
OBJECTS.person  = { name: 'Somebody',         size: [2.2, 2.4], clear: 0.5, block: [[0, -1]] };
OBJECTS.captive = { name: 'Lock-up',          size: [2.6, 2.6], clear: 0.6, block: [[-1, -1], [0, -1], [1, -1]] };
OBJECTS.find    = { name: 'Something lost',   size: [1.3, 1.1], clear: 0.4, block: [], pick: true };
const HERO_SIZE = [1.9, 2.1];      // the picture of a hero, tiles
