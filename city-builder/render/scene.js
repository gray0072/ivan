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
  let sky = [], marked = [], houses = [], full = [], loose = [];   // buildings with smoke or planes; with a 🚧, a 🔧 or a ☹️; the houses; the crowded services; a tile [x, y] of every piece of road that does not lead to the highway
  let station = null;                              // the Central Station, while its trains run
  let tallest = 0;                                 // the highest object, px (+ PAD)
  let seenRev = -1, seenFlood = -1, seenCity = null;
  let seenDist = null;                             // the reach of the flood it was looked at with (city.flood.dist)
  // the lots, roads, water and trees of the last time: where they are the same, only the looks of the buildings can differ
  const seenOcc = new Int32Array(N), seenRoad = new Uint8Array(N), seenTerrain = new Uint8Array(N);

  // the look of a building as it stands now: its type (+ 2, 3 … with a level, by b.up), or the ruins
  // (the World Fair is drawn by its six places: fairLook; the Central Station has two looks, one for each train)
  function lookOf(b) { return b.ruin ? 'ruins' : b.type === 'worldFair' ? b.type : b.type === 'station' ? stationLook(b) : b.up ? b.type + (b.up + 1) : b.type; }
  function stationLook(b) { return !b.ruin && trainsFor() === 'day' ? 'stationDay' : 'station'; }
  function heightOf(b) { return b.type === 'worldFair' && !b.ruin ? FAIR_MIDDLE : spriteHeight(lookOf(b), b.level); }
  const FAIR_MIDDLE = 46;                          // where its signs and flames stand: over most of its halls
  // a house with room that nobody moves into: it is not happy enough
  function unwanted(b) {
    return b.type === 'house' && b.happy < MOVE_IN_HAPPINESS && b.residents < HOUSE_CAPACITY[b.level] && isWorking(b);
  }

  // The fair stands as six objects of 1 x 2 tiles, one for each place, so that a hall that opens is painted again alone. The place k (the hall
  // FAIR_PLACES[k], render/sprites-fair.js) has its corner at (b.x + k, b.y). A ruin is one object again
  const partsOf = (b) => (b.type === 'worldFair' && !b.ruin ? FAIR_PLACES.length : 1);
  // the look of a place: its hall, or the lawn
  const fairLook = (b, k) => fairKey(FAIR_PLACES[k], hallsOf(b).includes(FAIR_PLACES[k]));

  // an object: x, y, w, h tiles; its picture's bounds in world px (x0 … y1); ord: its place in the drawing order;
  // b: the building (null: a forest tile, `variant`, `young`: a planted tree that has not grown yet) with the level, up and ruin it is drawn with, wet: the flooded tiles of its lot, heli: one waits on its pad,
  // place: the World Fair's place it is (0 … 5; -1: another building) and look: its hall or lawn, or which people wait at the station,
  // closed: it is grey and has a sign, patch: the dark patch of a damaged one, image, base: its pictures (render/render.js)
  function object(x, y, w, h, height, b) {
    return { x, y, w, h, b, level: 0, up: 0, ruin: false, height, ord: 0, mark: 0, variant: 0, wet: null, place: -1, look: '', heli: false, closed: false, patch: false, young: false, image: null, base: null,
      x0: (x - y - h) * TILE_HW - PAD, x1: (x + w - y) * TILE_HW + PAD, y0: (x + y) * TILE_HH - height - PAD, y1: (x + w + y + h) * TILE_HH + PAD };
  }
  function buildingObject(b, old, k = 0) {
    const d = def(b), place = partsOf(b) > 1 ? k : -1, bx = b.x + k, w = place < 0 ? d.w : 1, look = place >= 0 ? fairLook(b, k) : b.type === 'station' ? stationLook(b) : '';
    let wet = null;
    if (city.flood) for (let y = b.y; y < b.y + d.h; y++) for (let x = bx; x < bx + w; x++) if (isFlooded(x, y)) (wet = wet || []).push([x, y]);
    const patch = !!b.damaged && !b.fire;
    const closed = !!b.closed && !b.ruin;
    const heli = !!d.heli && !b.ruin && !closed && !run.trucks.some((t) => t.kind === 'heli' && t.station === b);
    // the same look in the same place (a moved building stands elsewhere)
    if (old && old.b === b && old.x === bx && old.y === b.y && old.place === place && old.look === look && old.level === b.level && (old.up === b.up || place >= 0) && old.ruin === b.ruin && old.patch === patch && old.heli === heli &&
      old.closed === closed && (old.wet === wet || (old.wet && wet && old.wet.join() === wet.join()))) return old;
    const o = object(bx, b.y, w, d.h, spriteHeight(look || lookOf(b), b.level), b);
    o.place = place; o.look = look;
    o.level = b.level; o.up = b.up; o.ruin = b.ruin;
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
    else if (!run.occ[i] && shore[i] && ter !== T_YOUNG) g = SAND;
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

  // the tiles whose lot, road, water or trees differ from the last time; null: more than FEW_TILES
  const FEW_TILES = 80;
  function changedTiles() {
    const occ = run.occ, road = city.road, ter = city.terrain, out = [];
    for (let i = 0; i < N; i++) if (occ[i] !== seenOcc[i] || road[i] !== seenRoad[i] || ter[i] !== seenTerrain[i]) { if (out.length === FEW_TILES) return null; out.push(i); }
    return out;
  }
  // the tiles that the flood has reached or left since the last time (its level counts whole tiles from the water)
  function tideTiles(flood) {
    const dist = city.flood && city.flood.dist, out = [];
    if (flood === seenFlood && dist === seenDist) return out;
    for (let i = 0; i < N; i++) if ((!!dist && dist[i] >= 0 && dist[i] < flood) !== (!!seenDist && seenDist[i] >= 0 && seenDist[i] < seenFlood)) out.push(i);
    return out;
  }
  const area = (o) => [o.x0, o.y0, o.x1, o.y1];
  function put(o, on) { for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) at[idx(x, y)] = on; }
  function newTree(x, y) {
    const young = city.terrain[idx(x, y)] === T_YOUNG, o = object(x, y, 1, 1, young ? SPRITE_HEIGHT.sapling : SPRITE_HEIGHT.forest, null);
    o.young = young;
    o.variant = Math.floor(hash2(x, y, 7) * 8);
    return o;
  }
  const isTree = (i) => city.terrain[i] >= T_FOREST && !run.occ[i] && !city.road[i];      // grown or young
  const sameTree = (o, i) => o.young === (city.terrain[i] === T_YOUNG);
  function newGround(x, y, i, dirty) {
    const g = groundCode(x, y, i);
    if (g === ground[i]) return;
    ground[i] = g;
    dirty.push([(x - y - 1) * TILE_HW - 2, (x + y) * TILE_HH - 9, (x - y + 1) * TILE_HW + 2, (x + y + 2) * TILE_HH + 2]);
  }
  // something was built or removed on a few tiles: those, the ground beside them, and the looks of the buildings
  function fewTiles(changed, tide, dirty) {
    for (const i of tide) newGround(i % MAP_SIZE, Math.floor(i / MAP_SIZE), i, dirty);
    for (const i of changed) {
      const o = at[i], x = i % MAP_SIZE, y = Math.floor(i / MAP_SIZE);
      seenOcc[i] = run.occ[i]; seenRoad[i] = city.road[i]; seenTerrain[i] = city.terrain[i];
      if (o && (o.b || !isTree(i) || !sameTree(o, i))) { dirty.push(area(o)); put(o, null); }
      if (!at[i] && isTree(i)) { at[i] = newTree(x, y); dirty.push(area(at[i])); }
      newGround(x, y, i, dirty);
      for (const [dx, dy] of DIRS) if (inMap(x + dx, y + dy)) newGround(x + dx, y + dy, idx(x + dx, y + dy), dirty);
    }
    let again = changed.length > 0;
    for (const b of city.buildings) {
      see(b);
      for (let k = 0; k < partsOf(b); k++) {
        const old = at[idx(b.x + k, b.y)], o = buildingObject(b, old, k);
        if (o === old) continue;
        if (old) {
          // another look on the same lot: it takes the old one's place in the order (unless the fair has burnt down or stands again)
          if (old.w !== o.w || old.x !== o.x) again = true;
          else { o.ord = old.ord; list[o.ord] = o; }
          dirty.push(area(old));
        }
        put(o, o);
        dirty.push(area(o));
      }
    }
    if (again) setOrder();
  }
  // a building that has something moving or a sign over it
  function see(b) {
    if ((def(b).smoke || b.type === 'airport') && isWorking(b)) sky.push(b);
    if (b.type === 'station' && isWorking(b)) station = b;
    if (b.type === 'house') houses.push(b);
    if (!b.ruin && b.type !== 'embankment' && (b.damaged || (!b.connected && needsRoad(b)) || unwanted(b))) marked.push(b);
  }
  // all of the map looked at again: every tile's ground and object; what differs goes into `dirty`
  function everyTile(dirty) {
    if (city.terrain !== terrain) readTerrain();
    seenOcc.set(run.occ); seenRoad.set(city.road); seenTerrain.set(city.terrain);
    const was = at;
    at = new Array(N).fill(null);
    for (const b of city.buildings) {
      for (let k = 0; k < partsOf(b); k++) { const o = buildingObject(b, was[idx(b.x + k, b.y)], k); put(o, o); }
      see(b);
    }
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
      const i = idx(x, y);
      if (isTree(i)) at[i] = was[i] && !was[i].b && sameTree(was[i], i) ? was[i] : newTree(x, y);
      newGround(x, y, i, dirty);
      const a = was[i], b = at[i];
      if (a !== b) {
        if (a && a.x === x && a.y === y) dirty.push(area(a));
        if (b && b.x === x && b.y === y) dirty.push(area(b));
      }
    }
  }

  // the pieces of road the highway does not reach (run.linked): of each the tile nearest to its middle, for its 🚧
  function loosePieces() {
    const road = city.road, linked = run.linked, seen = new Uint8Array(N), out = [];
    for (let i = 0; i < N; i++) {
      if (!road[i] || linked[i] || seen[i]) continue;
      const piece = [i];
      seen[i] = 1;
      let sx = 0, sy = 0;
      for (let q = 0; q < piece.length; q++) {
        const x = piece[q] % MAP_SIZE, y = Math.floor(piece[q] / MAP_SIZE);
        sx += x; sy += y;
        for (const [dx, dy] of DIRS) { const j = inMap(x + dx, y + dy) ? idx(x + dx, y + dy) : -1; if (j >= 0 && road[j] && !seen[j]) { seen[j] = 1; piece.push(j); } }
      }
      const far = (j) => Math.hypot(j % MAP_SIZE - sx / piece.length, Math.floor(j / MAP_SIZE) - sy / piece.length);
      const at = piece.reduce((a, j) => (far(j) < far(a) ? j : a));
      out.push([at % MAP_SIZE, Math.floor(at / MAP_SIZE)]);
    }
    return out;
  }

  // Brings the scene up to date. Returns null when nothing changed, else the out-of-date parts of the picture:
  // rectangles [x0, y0, x1, y1] in world px.
  function update() {
    const flood = city.flood ? Math.ceil(city.flood.level) : -1;
    if (run.rev === seenRev && flood === seenFlood && city === seenCity) return null;
    if (city !== seenCity) terrain = null;
    seenRev = run.rev; seenCity = city;
    // (the water of a flood came a tile further, went back, or is gone: the tiles between)
    const changed = city.terrain === terrain ? changedTiles() : null, dirty = [], tide = changed ? tideTiles(flood) : [];
    seenFlood = flood; seenDist = city.flood && city.flood.dist;
    sky = []; marked = []; houses = []; station = null;
    if (changed) fewTiles(changed, tide, dirty);
    else {
      everyTile(dirty);
      setOrder();
    }
    tallest = PAD + list.reduce((n, o) => Math.max(n, o.height), 0);
    full = crowdSigns();
    loose = loosePieces();
    return dirty.length ? dirty : null;
  }

  // does a rectangle of the picture touch the space an object can fill: its lot and the height over it (its image is a
  // box round that, with empty corners; a crane or a tree may lean out of it by OVER px)
  const OVER = 8;
  function touches(o, x0, y0, x1, y1) {
    if (o.x1 <= x0 || o.x0 >= x1 || o.y1 <= y0 || o.y0 >= y1) return false;
    const top = (o.x - o.y) * TILE_HW, low = (o.x + o.w - o.y - o.h) * TILE_HW;      // where the lot's far and near corner are
    return y0 < o.y1 - Math.abs(clamp(low, x0, x1) - low) / 2 && y1 > o.y0 + Math.abs(clamp(top, x0, x1) - top) / 2 - OVER;
  }
  // the objects in front of the tile (u, v) whose pictures touch a rectangle of the picture, back to front:
  // what must be drawn again over something that moves there
  const hits = [];
  let stamp = 0;
  function inFront(u, v, x0, y0, x1, y1) {
    hits.length = 0;
    stamp++;
    const dMin = Math.floor(x0 / TILE_HW - 1), dMax = Math.ceil(x1 / TILE_HW + 1);
    for (let s = u + v + 1; s * TILE_HH - tallest < y1; s++) for (let d = dMin; d <= dMax; d++) {
      if ((s + d) & 1) continue;
      const x = (s + d) / 2, y = (s - d) / 2;
      if (x < u || y < v || x >= MAP_SIZE || y >= MAP_SIZE) continue;
      const o = at[idx(x, y)];
      if (!o || o.mark === stamp) continue;
      o.mark = stamp;
      if (touches(o, x0, y0, x1, y1)) hits.push(o);
    }
    if (hits.length > 1) hits.sort((a, b) => a.ord - b.ord);
    return hits;
  }
  const objectOf = (b) => at[idx(b.x, b.y)];
  // … all of them: the World Fair's six
  const objectsOf = (b) => Array.from({ length: partsOf(b) }, (_, k) => at[idx(b.x + k, b.y)]);
  const MAX_HEIGHT = Math.max(...Object.values(SPRITE_HEIGHT).flat()) + PAD;

  return { COLOUR, BRIDGE, WET, LINK, PAD, MAX_HEIGHT, ground, lookOf, heightOf, unwanted, update, inFront, objectOf, objectsOf, partsOf,
    get list() { return list; }, get waves() { return waves; }, get sky() { return sky; }, get station() { return station; }, get marked() { return marked; }, get houses() { return houses; }, get full() { return full; }, get loose() { return loose; } };
})();
