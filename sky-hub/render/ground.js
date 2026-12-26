'use strict';

// Sky Hub — the land on the map (SPEC.md › Map, › Languages, app, graphics): grass, fields in patches with furrows, forest, water
// deeper off the shore with foam along it, sand, hills and mountains with their heights, towns by density, Iceland's
// lava rock, in the country's palette (render/palette.js), with the paved tile layers on it (render/airport.js: the
// highway and its bridges, roads, taxiways, aprons, fences). A 120 × 120 map is 14 400 tiles, so the ground is drawn
// into images of CHUNK_TILES × CHUNK_TILES tiles per zoom step, kept and redrawn only where the map changed
// (event mapChanged) — closer than CHUNK_MAX_SCALE it is drawn tile by tile, only what shows. Scenery (trees, houses,
// hills) within NEAR_LAND of the airport's land is left out of the images and drawn one by one with the buildings
// (render/map.js), so a tree in front of a terminal hides it the right way. Session 4: the snow on the ground
// (Weather.cover(), set by render/map.js through `setSnow`) in SNOW_COVER_STEPS steps: soft ground turns white and the
// pavements are dusted (Art.snowy), the scenery wears its snow; a new step redraws the chunks a few a frame, the old
// look shown until then (Iso.sprite's alias).
// Used by render/map.js (every frame) and game.js (reset on a new or loaded game).

const Ground = (() => {
  const N = CHUNK_TILES;
  const chunks = new Map();     // 'cx,cy' → { cx, cy, img, s, X0, Y0, dirty, px }
  let chunkPx = 0;
  let near = null;              // Uint8Array: 1 = a scenery tile drawn with the objects
  let pal = null;
  let snowQ = 0;                // the snow on the ground now, in steps of 1 / SNOW_COVER_STEPS

  const FALLBACK_PAL = {
    grass: '#6f9a4e', grass2: '#638e45', field: ['#b3b45c', '#c8bb6a', '#8c9b4b'], forestFloor: '#41603a', water: '#3e6e8e',
    waterDeep: '#2f5a78', shore: '#c4b78e', rock: '#8a8f94', hill: '#6a8c4a', mountain: '#7d8388', snowCap: '#f4f7fa',
    town: '#9aa68a', roadEdge: '#a8a28c', concrete: '#bdb9b0', asphalt: '#46494e', apron: '#c3bfb5', taxiLine: '#f2c230',
    marking: '#f4f4f0', lawn: '#79a653', trees: ['pine']
  };
  function palette() {
    const p = game && typeof PALETTES !== 'undefined' ? PALETTES[game.country] : null;
    return p || FALLBACK_PAL;
  }

  // ---------- what stands on a tile ----------
  // the scenery of tile i: null or { kind, variant, height, density }
  function scenery(x, y) {
    const i = idx(x, y), t = game.terrain[i];
    if (game.layer[i] !== L_NONE || run.occ[i]) return null;
    const variant = Math.floor(hash2(x, y, 7) * 8);
    if (t === T_FOREST) return { kind: 'forest', variant };
    if (t === T_TOWN) return { kind: 'town', variant, density: Math.round(game.dens[i] / 10) / 10 };
    if (t === T_HILL) return { kind: 'hill', variant };
    if (t === T_MOUNTAIN) return { kind: 'mountain', variant, height: clamp(game.elev[i] || 1, 1, 3) };
    return null;
  }
  function sceneryHeight(sc) {
    if (typeof SceneryArt === 'undefined') return sc.kind === 'mountain' ? 60 : 30;
    return SceneryArt.tileHeight(sc.kind, sc.variant, sc.height);
  }
  // the tile's scenery drawing at zoom step s (null = the current step), night or day
  function scenerySprite(sc, s, night) {
    const base = 'sc:' + game.country + ':' + sc.kind + ':' + sc.variant + ':' + (sc.density || 0) + ':' + (sc.height || 0) + (night ? ':n' : '');
    const sn = snowQ, so = { snow: sn };
    return Iso.sprite(sn ? base + ':s' + sn : base, 1, 1, sceneryHeight(sc), (g) => {
      const was = typeof Art !== 'undefined' ? Art.setNight(night) : false;
      try {
        if (typeof SceneryArt === 'undefined') fallbackScenery(g, sc);
        else if (sc.kind === 'forest') SceneryArt.forestTile(g, pal, sc.variant, so);
        else if (sc.kind === 'town') SceneryArt.townTile(g, pal, sc.variant, sc.density, so);
        else if (sc.kind === 'hill') SceneryArt.hillTile(g, pal, sc.variant, so);
        else SceneryArt.mountainTile(g, pal, sc.variant, sc.height, so);
      } finally { if (typeof Art !== 'undefined') Art.setNight(was); }
    }, s, base);
  }
  function fallbackScenery(g, sc) {
    const P = Iso.P, [x, y] = P(0.5, 0.5);
    const col = { forest: '#2e4a30', town: '#b0533c', hill: '#6a8c4a', mountain: '#7d8388' }[sc.kind];
    g.fillStyle = col;
    g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x, y - sceneryHeight(sc)); g.lineTo(x + 20, y); g.closePath(); g.fill();
  }

  // the scenery near the airport's land (drawn as objects): every scenery tile within NEAR_LAND of an owned tile
  function computeNear() {
    const W = game.W, H = game.H;
    near = new Uint8Array(W * H);
    // a horizontal pass then a vertical one: the Chebyshev distance ≤ NEAR_LAND
    const tmp = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      let last = -1e9;
      for (let x = 0; x < W; x++) { if (game.owned[y * W + x]) last = x; if (x - last <= NEAR_LAND) tmp[y * W + x] = 1; }
      last = 1e9;
      for (let x = W - 1; x >= 0; x--) { if (game.owned[y * W + x]) last = x; if (last - x <= NEAR_LAND) tmp[y * W + x] = 1; }
    }
    for (let x = 0; x < W; x++) {
      let last = -1e9;
      for (let y = 0; y < H; y++) { if (tmp[y * W + x]) last = y; if (y - last <= NEAR_LAND) near[y * W + x] = 1; }
      last = 1e9;
      for (let y = H - 1; y >= 0; y--) { if (tmp[y * W + x]) last = y; if (last - y <= NEAR_LAND) near[y * W + x] = 1; }
    }
  }

  // ---------- the flat ground of a tile range into g (world px) ----------
  function isWater(x, y) { return inMap(x, y) && game.terrain[idx(x, y)] === T_WATER; }
  function deepWater(x, y) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (inMap(nx, ny) && game.terrain[idx(nx, ny)] !== T_WATER) return false;
    }
    return true;
  }
  // a ground colour under the snow now (water stays open)
  const snowCache = {};
  function snowy(fill) {
    if (!snowQ || typeof Art === 'undefined') return fill;
    const k = fill + snowQ;
    return snowCache[k] || (snowCache[k] = Art.snowy(fill, snowQ, pal.snowGround || '#eef2f6'));
  }
  function flatColour(x, y) {
    const t = game.terrain[idx(x, y)], col = bareColour(x, y);
    return t === T_WATER ? col : snowy(col);
  }
  function bareColour(x, y) {
    const i = idx(x, y), t = game.terrain[i], h = hash2(x, y, 3);
    switch (t) {
      case T_FIELD: { const f = pal.field; return f[Math.floor(hash2(x >> 2, y >> 2, 5) * f.length) % f.length]; }
      case T_FOREST: return pal.forestFloor;
      case T_WATER: return deepWater(x, y) ? pal.waterDeep : pal.water;
      case T_SHORE: return pal.shore;
      case T_HILL: return pal.hill;
      case T_MOUNTAIN: return pal.mountain;
      case T_TOWN: return pal.town;
      // (round 9 · 53) the lava field speckled with lighter rock and moss: flat black read as missing tiles
      case T_ROCK: return !pal.lava ? pal.rock : h < 0.62 ? pal.lava : h < 0.86 ? Art_mix(pal.lava, '#6a6258', 0.45) : Art_mix(pal.lava, pal.lawn || pal.grass, 0.4);
      default: return h < 0.5 ? pal.grass : h < 0.85 ? pal.grass2 : Art_mix(pal.grass, pal.grass2, 0.5);
    }
  }
  const mixCache = {};
  function Art_mix(a, b, t) {
    const k = a + b + t;
    if (mixCache[k]) return mixCache[k];
    const pa = [1, 3, 5].map((o) => parseInt(a.slice(o, o + 2), 16)), pb = [1, 3, 5].map((o) => parseInt(b.slice(o, o + 2), 16));
    return (mixCache[k] = '#' + pa.map((v, j) => Math.round(v + (pb[j] - v) * t).toString(16).padStart(2, '0')).join(''));
  }

  // (`far`: the scenery near the airport's land too — zoomed out past FAR_SCENERY_ZOOM)
  // the ground, the layers and (when `withScenery`) the far scenery of tiles [x0..x1] × [y0..y1] into g, at step s
  function drawRange(g, x0, y0, x1, y1, s, withScenery, far) {
    pal = palette();
    const P = Iso.P, groups = new Map();
    const furrows = new Path2D(), foam = new Path2D(), specks = new Path2D();
    const add = (fill, x, y) => { let p = groups.get(fill); if (!p) groups.set(fill, p = new Path2D()); Iso.diamond(p, x, y, 0, 0.012); };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = idx(x, y), t = game.terrain[i];
      add(flatColour(x, y), x, y);
      if (t === T_FIELD && game.layer[i] === L_NONE && !run.occ[i]) {
        const along = hash2(x >> 2, y >> 2, 9) < 0.5;
        for (let k = 1; k <= 3; k++) {
          const f = k / 4;
          const a = along ? P(x, y + f) : P(x + f, y), b = along ? P(x + 1, y + f) : P(x + f, y + 1);
          furrows.moveTo(a[0], a[1]); furrows.lineTo(b[0], b[1]);
        }
      } else if (t === T_WATER) {
        const edges = [[0, -1, [x, y], [x + 1, y]], [1, 0, [x + 1, y], [x + 1, y + 1]], [0, 1, [x, y + 1], [x + 1, y + 1]], [-1, 0, [x, y], [x, y + 1]]];
        for (const [dx, dy, p, q] of edges) {
          if (!inMap(x + dx, y + dy) || isWater(x + dx, y + dy)) continue;
          const a = P(p[0], p[1]), b = P(q[0], q[1]);
          foam.moveTo(a[0], a[1]); foam.lineTo(b[0], b[1]);
        }
        if (hash2(x, y, 11) < 0.18) { const [cx, cy] = P(x + 0.3 + hash2(x, y, 12) * 0.4, y + 0.5); foam.moveTo(cx - 5, cy); foam.lineTo(cx + 5, cy); }
      } else if (t === T_ROCK) {
        for (let k = 0; k < 3; k++) { const [cx, cy] = P(x + hash2(x, y, 20 + k), y + hash2(x, y, 30 + k)); specks.moveTo(cx + 2.5, cy); specks.ellipse(cx, cy, 2.5, 1.3, 0, 0, Math.PI * 2); }
      }
    }
    for (const [fill, p] of groups) { g.fillStyle = fill; g.fill(p); }
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(40,30,10,0.13)'; g.lineWidth = 1.2; g.stroke(furrows);
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.4; g.stroke(foam);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill(specks);
    Airport.drawLayers(g, x0, y0, x1, y1, pal);
    if (!withScenery) return;
    for (let k = x0 + y0; k <= x1 + y1; k++) {
      for (let x = Math.max(x0, k - y1); x <= Math.min(x1, k - y0); x++) {
        const y = k - x, i = idx(x, y);
        if (near[i] && !far) continue;
        const sc = scenery(x, y);
        if (sc) Iso.drawSprite(g, scenerySprite(sc, s, false), x, y);
      }
    }
  }

  // ---------- the chunks ----------
  function chunkBounds(cx, cy, far) {
    const x0 = cx * N, y0 = cy * N, x1 = Math.min(game.W, x0 + N) - 1, y1 = Math.min(game.H, y0 + N) - 1;
    let top = 10;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (near[idx(x, y)] && !far) continue;
      const sc = scenery(x, y);
      if (sc) top = Math.max(top, sceneryHeight(sc) + 8);
    }
    const pad = 4;
    return { x0, y0, x1, y1, X0: (x0 - y1 - 1) * TILE_HW - pad, X1: (x1 + 1 - y0) * TILE_HW + pad, Y0: (x0 + y0) * TILE_HH - top - pad, Y1: (x1 + y1 + 2) * TILE_HH + pad };
  }
  function bake(ch, s, far) {
    const B = chunkBounds(ch.cx, ch.cy, far);
    const w = Math.ceil((B.X1 - B.X0) * s), h = Math.ceil((B.Y1 - B.Y0) * s);
    let img = ch.img, g = null;
    if (img && Iso.usable(img) && img.width === w && img.height === h) g = img.getContext('2d');
    else {
      // (round 5) a canvas of another size is released, not left to the garbage collector; the device may refuse a new one
      Iso.release(img);
      chunkPx -= ch.px || 0; ch.img = null; ch.px = 0;
      let cv = Iso.newCanvas(w, h);
      if (!cv) { Iso.flushCaches('no canvas'); cv = Iso.newCanvas(w, h); }
      if (!cv) return;
      img = cv.img; g = cv.g;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.setTransform(s, 0, 0, s, -B.X0 * s, -B.Y0 * s);
    drawRange(g, B.x0, B.y0, B.x1, B.y1, s, true, far);
    chunkPx += w * h - (ch.px || 0);
    Object.assign(ch, { img, s, far, X0: B.X0, Y0: B.Y0, X1: B.X1, Y1: B.Y1, dirty: false, px: w * h });
  }
  function dropOld(keep) {
    const cap = Iso.cacheMpx(CHUNK_CACHE_MPX, CHUNK_CACHE_MPX_PHONE);
    if (chunkPx <= cap) return;
    const list = [...chunks.values()].filter((c) => c.img && !keep.has(c)).sort((a, b) => a.used - b.used);
    for (const ch of list) {
      if (chunkPx <= cap * 0.8) break;
      Iso.release(ch.img);
      chunkPx -= ch.px; ch.img = null; ch.px = 0; ch.s = 0;
    }
  }

  let frameNo = 0;
  // draws the ground on the main canvas (its world transform set)
  function draw(c) {
    if (!game) return;
    frameNo++;
    const s0 = Iso.scale();
    if (s0 > CHUNK_MAX_SCALE) {
      const R = Iso.visibleRange(2);
      drawRange(c, R.x0, R.y0, R.x1, R.y1, null, true);
      return;
    }
    const s = Math.min(CHUNK_MAX_SCALE, Iso.step(s0, 2)), far = Iso.cam.zoom < FAR_SCENERY_ZOOM;
    const cw = Math.ceil(game.W / N), chh = Math.ceil(game.H / N);
    const [wx0, wy0] = Iso.toWorld(0, 0), [wx1, wy1] = Iso.toWorld(Iso.W, Iso.H);
    const vis = [];
    for (let cy = 0; cy < chh; cy++) for (let cx = 0; cx < cw; cx++) {
      // the chunk's world rectangle (without its scenery's overhang) against the screen, with room for tall things
      const x0 = cx * N, y0 = cy * N, x1 = Math.min(game.W, x0 + N), y1 = Math.min(game.H, y0 + N);
      const X0 = (x0 - y1) * TILE_HW, X1 = (x1 - y0) * TILE_HW, Y0 = (x0 + y0) * TILE_HH - 140, Y1 = (x1 + y1) * TILE_HH;
      if (X1 < wx0 || X0 > wx1 || Y1 < wy0 || Y0 > wy1) continue;
      const key = cx + ',' + cy;
      let ch = chunks.get(key);
      if (!ch) chunks.set(key, ch = { cx, cy, img: null, s: 0, dirty: true, px: 0, used: 0 });
      vis.push(ch);
    }
    vis.sort((a, b) => (a.cx + a.cy) - (b.cx + b.cy));
    for (const ch of vis) {
      ch.used = frameNo;
      if (!ch.img || ((ch.dirty || ch.s !== s || ch.far !== far) && !Iso.overBudget())) bake(ch, s, far);
      if (ch.img && Iso.usable(ch.img)) c.drawImage(ch.img, ch.X0, ch.Y0, ch.img.width / ch.s, ch.img.height / ch.s);
    }
    dropOld(new Set(vis));
  }

  // the scenery near the airport's land in a tile range, as objects for render/map.js: [{ x, y, sc }]
  // (perf, 2026-12-26) not the tiles whose chunk on the screen holds them already (baked `far`): each is drawn once, also while the chunks change over
  function nearScenery(R, out) {
    const direct = Iso.scale() > CHUNK_MAX_SCALE;
    let baked = false;
    for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) {
      if (!direct && (x === R.x0 || x % N === 0)) { const ch = chunks.get(Math.floor(x / N) + ',' + Math.floor(y / N)); baked = !!(ch && ch.img && ch.far); }
      if (baked || !near[idx(x, y)]) continue;
      const sc = scenery(x, y);
      if (sc) out.push({ x, y, sc });
    }
    return out;
  }
  function drawNearTile(c, o, night) { Iso.drawSprite(c, scenerySprite(o.sc, null, night), o.x, o.y); }

  // the map changed in a rectangle: its chunks (and the neighbours whose looks depend on it) are drawn again
  function invalidate(x0, y0, x1, y1) {
    if (!game) return;
    if (game.owned && near) computeNear();
    const m = NEAR_LAND + 1;
    for (let cy = Math.floor(Math.max(0, y0 - m) / N); cy <= Math.floor(Math.min(game.H - 1, y1 + m) / N); cy++) {
      for (let cx = Math.floor(Math.max(0, x0 - m) / N); cx <= Math.floor(Math.min(game.W - 1, x1 + m) / N); cx++) {
        const ch = chunks.get(cx + ',' + cy);
        if (ch) ch.dirty = true;
      }
    }
  }
  // the snow on the ground (0..1) → its step; a new step redraws the chunks (a few a frame, render/iso.js' budget)
  function setSnow(cover) {
    const q = Math.round(clamp(cover || 0, 0, 1) * SNOW_COVER_STEPS) / SNOW_COVER_STEPS;
    if (q === snowQ) return false;
    snowQ = q;
    for (const ch of chunks.values()) ch.dirty = true;
    return true;
  }
  function reset() {
    for (const ch of chunks.values()) { Iso.release(ch.img); ch.img = null; }
    chunks.clear();
    chunkPx = 0;
    if (game) { pal = palette(); computeNear(); }
  }
  GameEvents.on('mapChanged', (e) => invalidate(e.x0, e.y0, e.x1, e.y1));
  Iso.onFlush(() => { for (const ch of chunks.values()) { Iso.release(ch.img); ch.img = null; ch.px = 0; ch.s = 0; } chunkPx = 0; });

  // a tile's flat colour now (snow on it), for render/surround.js
  function tileColour(x, y) { pal = palette(); return flatColour(x, y); }

  return { reset, draw, drawRange, invalidate, nearScenery, drawNearTile, palette, scenery, setSnow, snowy, tileColour,
    get near() { return near; }, get snow() { return snowQ; } };
})();
