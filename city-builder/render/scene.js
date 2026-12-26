'use strict';

// City Builder — what stands still on the map, ready for drawing: the look of every ground tile, the buildings and
// forest tiles with their bounds in the picture, and the order they are drawn in, back to front. It is worked out
// again only when the city's look changes (run.rev, or a step of a flood), and update() then says which parts of the
// picture are out of date, so render/render.js repaints only those. No canvas here: tools/cache-check.js runs it in Node.

const Scene = (() => {
  const N = MAP_SIZE * MAP_SIZE;
  // a ground tile's code: its colour (0..7), the bridge deck over it, a flood on it, and the road links to its
  // four neighbours (LINK << the index in DIRS)
  const GRASS = 0, FOREST_FLOOR = 3, SAND = 4, WATER = 5, ROAD = 7;   // GRASS 0..2 and WATER 5..6: by the tile's hash
  const COLOUR = 7, BRIDGE = 8, WET = 16, LINK = 32;
  const PAD = 6;                                   // px round a drawing (as in the sprites' images)

  const ground = new Int32Array(N).fill(-1);
  let at = new Array(N).fill(null);                // the object on each tile (a building: on all of its tiles)
  let list = [];                                   // the objects, back to front
  let waves = [];                                  // the water tiles with a ripple: [x, y, hash]
  let shore = null, terrain = null;                // the land tiles next to water (the water never changes in a city)
  let sky = [], marked = [], houses = [], full = [];   // buildings with smoke or planes; with a 🚧, a 🔧 or a ☹️; the houses; the crowded services
  let seenRev = -1, seenFlood = -1, seenCity = null;

  // the look of a building as it stands now: its type (+ 2, 3 … with a level, by b.up), or the ruins
  function lookOf(b) { return b.ruin ? 'ruins' : b.up ? b.type + (b.up + 1) : b.type; }
  function heightOf(b) { return spriteHeight(lookOf(b), b.level); }
  // a house with room that nobody moves into: it is not happy enough
  function unwanted(b) {
    return b.type === 'house' && b.happy < MOVE_IN_HAPPINESS && b.residents < HOUSE_CAPACITY[b.level] && isWorking(b);
  }

  // an object: x, y, w, h tiles; its picture's bounds in world px (x0 … y1); ord: its place in the drawing order;
  // b: the building (null: a forest tile, `variant`), wet: the flooded tiles of its lot, heli: one waits on its pad,
  // closed: it is grey and has a sign, patch: the dark patch of a damaged one, image: its picture (render/render.js)
  function object(x, y, w, h, height, b, sig) {
    return { x, y, w, h, b, sig, height, ord: 0, mark: 0, variant: 0, wet: null, heli: false, closed: false, patch: false, image: null,
      x0: (x - y - h) * TILE_HW - PAD, x1: (x + w - y) * TILE_HW + PAD, y0: (x + y) * TILE_HH - height - PAD, y1: (x + w + y + h) * TILE_HH + PAD };
  }
  function buildingObject(b, old) {
    const d = def(b), look = lookOf(b);
    let wet = null;
    if (city.flood) for (let y = b.y; y < b.y + d.h; y++) for (let x = b.x; x < b.x + d.w; x++) if (isFlooded(x, y)) (wet = wet || []).push([x, y]);
    const patch = b.damaged && !b.fire;
    const closed = !!b.closed && !b.ruin;
    const heli = !!d.heli && !b.ruin && !closed && !run.trucks.some((t) => t.kind === 'heli' && t.station === b);
    const sig = look + b.level + (patch ? 'd' : '') + (heli ? 'h' : '') + (closed ? 'c' : '') + (wet ? wet.join() : '');
    if (old && old.b === b && old.x === b.x && old.y === b.y && old.sig === sig) return old;   // a moved building stands elsewhere
    const o = object(b.x, b.y, d.w, d.h, spriteHeight(look, b.level), b, sig);
    o.wet = wet; o.patch = patch; o.heli = heli; o.closed = closed;
    return o;
  }

  function readTerrain() {
    terrain = city.terrain;
    shore = new Uint8Array(N);
    waves = [];
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
      const i = idx(x, y);
      if (terrain[i] !== T_WATER) { shore[i] = nextToWater(x, y) ? 1 : 0; continue; }
      const h = hash2(x, y);
      if (h < 0.3) waves.push([x, y, h]);
    }
  }
  function groundCode(x, y, i) {
    const ter = city.terrain[i], road = city.road[i];
    let g;
    if (ter === T_WATER) g = WATER + (hash2(x, y) < 0.5 ? 0 : 1) + (road ? BRIDGE : 0);
    else if (road) g = ROAD;
    else if (ter === T_FOREST) g = FOREST_FLOOR;
    else if (!run.occ[i] && shore[i]) g = SAND;
    else g = GRASS + Math.floor(hash2(x, y) * 3);
    if (road) for (let k = 0; k < 4; k++) if (isRoad(x + DIRS[k][0], y + DIRS[k][1]) || (k === 2 && x === 0 && isHighway(x, y))) g += LINK << k;
    if (city.flood && !run.occ[i] && isFlooded(x, y)) g += WET;
    return g;
  }

  // The drawing order: an object comes after everything on the far side of it along x or along y. Every tile
  // comes after its two far neighbours, which gives that for the whole map, whatever the sizes of the buildings
  // (sorting them by a comparison of pairs does not: for two side by side either may be first, and then
  // a before b before c before a happens in a full city).
  function setOrder() {
    list = [];
    const seen = new Uint8Array(N);
    const visit = (x, y) => {
      if (x < 0 || y < 0 || seen[idx(x, y)]) return;
      const o = at[idx(x, y)];
      if (!o) {
        seen[idx(x, y)] = 1;
        visit(x - 1, y); visit(x, y - 1);
        return;
      }
      for (let v = o.y; v < o.y + o.h; v++) for (let u = o.x; u < o.x + o.w; u++) seen[idx(u, v)] = 1;
      for (let v = o.y; v < o.y + o.h; v++) visit(o.x - 1, v);
      for (let u = o.x; u < o.x + o.w; u++) visit(u, o.y - 1);
      o.ord = list.length;
      list.push(o);
    };
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) visit(x, y);
  }

  // Brings the scene up to date. Returns null when nothing changed, else the out-of-date parts of the picture:
  // rectangles [x0, y0, x1, y1] in world px.
  function update() {
    const flood = city.flood ? Math.ceil(city.flood.level) : -1;
    if (run.rev === seenRev && flood === seenFlood && city === seenCity) return null;
    seenRev = run.rev; seenFlood = flood; seenCity = city;
    if (city.terrain !== terrain) readTerrain();
    const dirty = [], was = at;
    at = new Array(N).fill(null);
    sky = []; marked = []; houses = [];
    for (const b of city.buildings) {
      const o = buildingObject(b, was[idx(b.x, b.y)]);
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) at[idx(x, y)] = o;
      if ((def(b).smoke || b.type === 'airport') && isWorking(b)) sky.push(b);
      if (b.type === 'house') houses.push(b);
      if (!b.ruin && b.type !== 'embankment' && (b.damaged || (!b.connected && b.type !== 'park') || unwanted(b))) marked.push(b);
    }
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
      const i = idx(x, y);
      if (city.terrain[i] === T_FOREST && !at[i] && !city.road[i]) {
        const old = was[i];
        if (old && !old.b) at[i] = old;
        else { at[i] = object(x, y, 1, 1, SPRITE_HEIGHT.forest, null, 'forest'); at[i].variant = Math.floor(hash2(x, y, 7) * 8); }
      }
      const g = groundCode(x, y, i);
      if (g !== ground[i]) {
        ground[i] = g;
        dirty.push([(x - y - 1) * TILE_HW - 2, (x + y) * TILE_HH - 9, (x - y + 1) * TILE_HW + 2, (x + y + 2) * TILE_HH + 2]);
      }
      const a = was[i], b = at[i];
      if (a !== b) {
        if (a && a.x === x && a.y === y) dirty.push([a.x0, a.y0, a.x1, a.y1]);
        if (b && b.x === x && b.y === y) dirty.push([b.x0, b.y0, b.x1, b.y1]);
      }
    }
    full = crowdSigns();
    setOrder();
    return dirty.length ? dirty : null;
  }

  // the objects in front of the tile (u, v) whose pictures touch a rectangle of the picture, back to front:
  // what must be drawn again over something that moves there
  const hits = [];
  let stamp = 0;
  function inFront(u, v, x0, y0, x1, y1) {
    hits.length = 0;
    stamp++;
    const dMin = Math.floor(x0 / TILE_HW - 1), dMax = Math.ceil(x1 / TILE_HW + 1);
    for (let s = u + v + 1; s * TILE_HH - MAX_HEIGHT < y1; s++) for (let d = dMin; d <= dMax; d++) {
      if ((s + d) & 1) continue;
      const x = (s + d) / 2, y = (s - d) / 2;
      if (x < u || y < v || x >= MAP_SIZE || y >= MAP_SIZE) continue;
      const o = at[idx(x, y)];
      if (!o || o.mark === stamp) continue;
      o.mark = stamp;
      if (o.x1 > x0 && o.x0 < x1 && o.y1 > y0 && o.y0 < y1) hits.push(o);
    }
    if (hits.length > 1) hits.sort((a, b) => a.ord - b.ord);
    return hits;
  }
  const MAX_HEIGHT = Math.max(...Object.values(SPRITE_HEIGHT).flat()) + PAD;

  return { COLOUR, BRIDGE, WET, LINK, PAD, ground, lookOf, heightOf, unwanted, update, inFront,
    get list() { return list; }, get waves() { return waves; }, get sky() { return sky; }, get marked() { return marked; }, get houses() { return houses; }, get full() { return full; } };
})();
