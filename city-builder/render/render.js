'use strict';

// City Builder — the map on the canvas: the isometric camera (pan, zoom, screen ↔ tile), the ground
// (grass, sand, water, roads, bridges, the flood), the buildings, trees and vehicles back to front,
// and on top the fires, smoke, planes, icons and the ghost of what is being placed.
// What stands still (render/scene.js) is painted once into two pictures a little bigger than the screen,
// the ground and the objects, and only the parts that changed are painted again, a few ms of it a frame; a frame
// copies them and draws what moves. Buildings and trees are images of their own (render/sprites.js) per look and
// zoom step, in a cache of a fixed size.
// Used by game.js (draw every frame, the camera) and ui/toolbar.js (the tool icons). How the caches work:
// SPEC.md › Performance.

const Renderer = (() => {
  const cv = document.getElementById('game');
  const c = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: MAP_SIZE * TILE_HH, zoom: ZOOM_START };
  let layers = null;         // the two painted pictures: see "the painted layers"
  let over = null;           // the whole map small, in two more: see "the overview"

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = canvasScale(W, H);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    layers = null;
  }
  // everything is painted again at the next frame (a new size, or the browser dropped the canvases' pictures)
  function invalidate() {
    layers = over = null;
    for (const e of [...cache.values()]) drop(e);
    for (const o of Scene.list) o.image = o.base = null;
  }

  // ---------- the camera ----------
  function toWorld(sx, sy) { return [(sx - W / 2) / cam.zoom + cam.x, (sy - H / 2) / cam.zoom + cam.y]; }
  function toScreen(X, Y) { return [(X - cam.x) * cam.zoom + W / 2, (Y - cam.y) * cam.zoom + H / 2]; }
  // the map point (u, v in tiles, fractional) under a screen point
  function screenToMap(sx, sy) {
    const [X, Y] = toWorld(sx, sy);
    return { u: (X / TILE_HW + Y / TILE_HH) / 2, v: (Y / TILE_HH - X / TILE_HW) / 2 };
  }
  function tileAt(sx, sy) {
    const m = screenToMap(sx, sy);
    const x = Math.floor(m.u), y = Math.floor(m.v);
    return inMap(x, y) ? { x, y } : null;
  }
  function clampCam() {
    cam.x = clamp(cam.x, -MAP_SIZE * TILE_HW, MAP_SIZE * TILE_HW);
    cam.y = clamp(cam.y, 0, MAP_SIZE * TILE_HH * 2);
  }
  function panBy(dx, dy) { cam.x -= dx / cam.zoom; cam.y -= dy / cam.zoom; clampCam(); }
  function zoomAt(f, sx, sy) {
    const [X, Y] = toWorld(sx, sy);
    cam.zoom = clamp(cam.zoom * f, ZOOM_MIN, ZOOM_MAX);
    cam.x = X - (sx - W / 2) / cam.zoom;
    cam.y = Y - (sy - H / 2) / cam.zoom;
    clampCam();
  }
  function centerOn(u, v, zoom) {
    [cam.x, cam.y] = P(u, v);
    if (zoom) cam.zoom = zoom;
    clampCam();
  }

  // ---------- the image cache ----------
  // One image per look and zoom step (2^(1/4) apart), so a sprite stays sharp at every zoom. The step follows
  // spriteK (device px per world px), which stays behind the camera while the zoom is changing: see syncLayers.
  // The biggest and longest unused images go when all together take more than cacheLimit bytes, but none
  // used since `hold` (the draw's number): what one draw, or one part of the layers, needs is never made twice for it.
  const CANVAS_BYTES = 104 * 1048576;                  // for the screen, the layers and the images together (a phone kills a tab that takes too much)
  const IMAGE_BYTES_MIN = 24 * 1048576;                // … of which the images always get this
  const BASE_STEP = 0.5;                               // the step of the overview; these images are small, and stay
  const cache = new Map();                             // key → { key, img, ox, oy, s, bytes, used, keep, gone }
  let cacheBytes = 0, cacheLimit = IMAGE_BYTES_MIN, clock = 0, hold = 0;
  let spriteK = 1, spriteStep = 1;
  function setSpriteK(k) { spriteK = k; spriteStep = Math.pow(2, Math.round(Math.log2(k) * 4) / 4); }
  function keepImage(key, img, e) {
    Object.assign(e, { key, img, bytes: img.width * img.height * 4, used: clock, gone: false });
    cache.set(key, e);
    cacheBytes += e.bytes;
    if (cacheBytes > cacheLimit) forgetImages();
    return e;
  }
  // its memory goes back at once, not when the browser next looks for what nobody holds
  function drop(e) {
    cache.delete(e.key);
    cacheBytes -= e.bytes;
    e.gone = true;
    e.img.width = e.img.height = 0;
  }
  // (giving one back takes the browser up to a ms, so few big ones go before many small ones)
  function forgetImages() {
    const cost = (e) => e.bytes * (hold - e.used);
    const old = [...cache.values()].filter((e) => !e.keep && e.used < hold).sort((a, b) => cost(b) - cost(a));
    for (const e of old) { if (cacheBytes <= cacheLimit) break; drop(e); }
  }
  function sprite(key, w, h, height, draw, s = spriteStep) {
    const full = key + '@' + s;
    const had = cache.get(full);
    if (had) { had.used = clock; return had; }
    const pad = 6;
    const ox = h * TILE_HW + pad, oy = height + pad;
    const pw = (w + h) * TILE_HW + pad * 2, ph = (w + h) * TILE_HH + height + pad * 2;
    const img = document.createElement('canvas');
    img.width = Math.ceil(pw * s);
    img.height = Math.ceil(ph * s);
    const g = img.getContext('2d');
    g.setTransform(s, 0, 0, s, ox * s, oy * s);
    draw(g);
    return keepImage(full, img, { ox, oy, s, keep: s === BASE_STEP, mask: s === BASE_STEP ? maskOf(img.width, img.height, ox, oy, draw) : null });
  }
  // Where a look has something and where nothing shows through it, in cells of CELL world px: what a car behind it asks
  // (drawMovers). Drawn once more for that, on a canvas of its own that is only read.
  const CELL = 4, SOME = 1, FULL = 2;
  let reader = null;
  function maskOf(pw, ph, ox, oy, draw) {
    if (!reader) reader = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const s = BASE_STEP, n = CELL * s;
    reader.canvas.width = pw; reader.canvas.height = ph;
    reader.setTransform(s, 0, 0, s, ox * s, oy * s);
    draw(reader);
    const d = reader.getImageData(0, 0, pw, ph).data, w = Math.ceil(pw / n), h = Math.ceil(ph / n), cells = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // with the pixel round the cell: at another zoom an edge lies a little elsewhere
      let some = 0, full = FULL;
      for (let v = y * n - 1; v <= y * n + n; v++) for (let u = x * n - 1; u <= x * n + n; u++) {
        const a = u < 0 || v < 0 || u >= pw || v >= ph ? 0 : d[(v * pw + u) * 4 + 3];
        if (a > 8) some = SOME;
        if (a < 250) full = 0;
      }
      cells[y * w + x] = some && (full || some);
    }
    // … and pixel by pixel what is painted, without the soft shadows: what a finger points at (render/pick.js)
    const solid = new Uint8Array(pw * ph);
    for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 140 ? 1 : 0;
    return { cells, w, h, solid, pw, ph };
  }
  // is the object's picture painted at this point of the map's picture (world px)?
  function paintedAt(o, X, Y) {
    const e = baseSprite(o), { solid, pw, ph } = e.mask;
    const x = Math.floor((X - (o.x - o.y) * TILE_HW + e.ox) * e.s), y = Math.floor((Y - (o.x + o.y) * TILE_HH + e.oy) * e.s);
    return x >= 0 && y >= 0 && x < pw && y < ph && solid[y * pw + x] === 1;
  }
  function drawSprite(g, e, u, v) {
    g.drawImage(e.img, (u - v) * TILE_HW - e.ox, (u + v) * TILE_HH - e.oy, e.img.width / e.s, e.img.height / e.s);
  }
  // heli: the station's helicopter waits on its pad
  function buildingSprite(type, level, variant, ruin, up, closed, heli, s) {
    const d = BUILDINGS[type];
    const look = ruin ? 'ruins' : up ? type + (up + 1) : type;
    const n = SPRITE_VARIANTS[look] || 1;
    const lv = look === 'house' ? level : 0;
    return sprite(look + ':' + lv + ':' + (variant % n) + ':' + d.w + 'x' + d.h + (closed ? ':closed' : heli ? ':heli' : ''), d.w, d.h, spriteHeight(look, lv),
      (g) => { drawBuildingSprite(g, look, lv, variant % n, d.w, d.h); if (closed) drawClosed(g, d.w, d.h); if (heli) drawHeli(g, HELI_PAD.u, HELI_PAD.v, HELI_PAD.z, 1, -0.6, 0, false); }, s);
  }
  // One place of the World Fair (render/scene.js) with its part of the grounds. The grounds are one picture of 6 x 2 tiles: every place
  // draws the strip under it, the first one with the gate beside it, the fourth one with all of the fountain. key: its hall or its lawn
  const FAIR_LOW = 24;                                 // px: what stands on the grounds is no higher
  function fairSprite(k, key, closed, s) {
    return sprite('fair' + k + ':' + key + (closed ? ':closed' : ''), 1, 2, Math.max(FAIR_LOW, spriteHeight(key)), (g) => {
      g.save();
      const strip = new Path2D(), edge = 0.02;
      const line = (points) => points.forEach((p, i) => (i ? strip.lineTo(...P(...p)) : strip.moveTo(...P(...p))));
      line(k ? [[-edge, 0], [1 + edge, 0], [1 + edge, 2], [-edge, 2]] : [[-1, -1], [1 + edge, -1], [1 + edge, 2], [-1, 4]]);
      strip.closePath();
      const [x, y] = P(FAIR_FOUNTAIN.u - k, FAIR_FOUNTAIN.v);
      if (k === 3) strip.rect(x - 15, y - 13, 30, 22);
      g.clip(strip);
      g.translate(...P(-k, 0));
      drawFairGrounds(g);
      g.restore();
      drawFairSprite(g, key);
      if (closed) drawClosed(g, 1, 2, k === FAIR_PLACES.length - 1);
    }, s);
  }
  // The Central Station without its train, and the train (its lot: the rails), which is drawn live
  function stationSprite(look, closed, s) {
    return sprite(look + ':empty' + (closed ? ':closed' : ''), 4, 2, spriteHeight(look), (g) => { drawStation(g, look === 'stationDay' ? 'day' : 'live', false); if (closed) drawClosed(g, 4, 2); }, s);
  }
  const TRAIN_HIGH = 34;                               // px: its chimney
  function trainSprite(kind) { return sprite('train:' + kind, 3.4, 0.5, TRAIN_HIGH, (g) => { g.translate(...P(0, -STATION.v0 + 0.1)); drawTrain(g, kind, 0, 0); }); }
  const tunnelSprite = () => sprite('tunnel', 0.3, 0.6, 28, (g) => { g.translate(...P(-STATION.u1, -1.4)); tunnel(g, STATION.u1, 3.95); });
  // it stands, goes into the right tunnel and comes back out of the left one (trainWay); the right tunnel is drawn over it
  function drawTrainLive(b) {
    const way = trainWay(run.time);
    if (way <= -3.7) return;
    c.save();
    c.translate(...P(b.x, b.y));
    if (way) trainClip(c, way);
    drawSprite(c, trainSprite(trainsFor()), way, STATION.v0 - 0.1);
    c.restore();
    drawSprite(c, tunnelSprite(), b.x + STATION.u1, b.y + 1.4);
  }
  // one of the two trains for its button on the station's card, w × h px
  function trainPicture(kind, w, h) {
    const img = document.createElement('canvas'), r = Math.min(window.devicePixelRatio || 1, 3);
    img.width = Math.round(w * r); img.height = Math.round(h * r);
    const g = img.getContext('2d'), [x0] = P(0.3, 1.86), [x1] = P(3.45, 1.5), y0 = P(0.3, 1.5, 34)[1], y1 = P(3.45, 1.86)[1], s = Math.min(img.width / (x1 - x0), img.height / (y1 - y0));
    g.setTransform(s, 0, 0, s, (img.width - (x1 - x0) * s) / 2 - x0 * s, (img.height - (y1 - y0) * s) / 2 - y0 * s);
    drawTrain(g, kind, 0, 0);
    return img;
  }
  // the whole fair in one picture: its ghost
  function fairWhole(halls) { return sprite('worldFair:' + halls.join(), 6, 2, SPRITE_HEIGHT.worldFairFull, (g) => drawWorldFair(g, halls)); }
  const ghostStation = () => { const look = trainsFor() === 'day' ? 'stationDay' : 'station'; return sprite(look, 4, 2, spriteHeight(look), (g) => drawFairSprite(g, look)); };
  // a hall for its button on the fair's card
  function hallPicture(id, size) {
    const img = document.createElement('canvas'), r = Math.min(window.devicePixelRatio || 1, 3), key = fairKey(id, true), high = spriteHeight(key);
    img.width = img.height = Math.round(size * r);
    const g = img.getContext('2d'), bw = 3 * TILE_HW, bh = 3 * TILE_HH + high, s = img.width / Math.max(bw, bh);
    g.setTransform(s, 0, 0, s, (img.width - bw * s) / 2 + 2 * TILE_HW * s, img.height - bh * s + high * s);
    drawFairSprite(g, key);
    return img;
  }
  // over a building that is closed: grey, and a no-entry board in front of it
  function drawClosed(g, w, h, board = true) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(128,134,142,0.62)';
    g.fillRect(-4000, -4000, 8000, 8000);
    g.globalCompositeOperation = 'source-over';
    if (!board) return;
    const [x, y] = P(w - 0.22, h - 0.22), s = 1 + (Math.min(w, h) - 1) * 0.35;
    g.fillStyle = '#5b6168';
    g.fillRect(x - 1.2 * s, y - 14 * s, 2.4 * s, 14 * s);
    g.fillStyle = '#eceff1'; g.strokeStyle = '#5b6168'; g.lineWidth = 1.2 * s;
    g.beginPath(); g.rect(x - 10 * s, y - 31 * s, 20 * s, 18 * s); g.fill(); g.stroke();
    g.fillStyle = '#e53935';
    g.beginPath(); g.arc(x, y - 22 * s, 7 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.fillRect(x - 4.6 * s, y - 23.4 * s, 9.2 * s, 2.8 * s);
  }

  // ---------- the ground ----------
  const SKY = '#2b3f4f';                                            // beyond the map
  const ROAD = '#62666b';
  const BRIDGE = '#8a7560';
  // by the ground's code (render/scene.js): three greens, the forest floor, sand, two blues, the road
  const COLOURS = ['#86bf4f', '#82ba4b', '#8ac454', '#6fa53f', '#dccb92', '#3d8fd4', '#3a8ad0', ROAD];

  // a tile's shape for a fill, which closes it by itself (closePath takes most of the time in a path of a whole map)
  function diamond(path, x, y, z = 0) {
    const X = (x - y) * TILE_HW, Y = (x + y) * TILE_HH - z;
    path.moveTo(X, Y); path.lineTo(X + TILE_HW, Y + TILE_HH); path.lineTo(X, Y + 2 * TILE_HH); path.lineTo(X - TILE_HW, Y + TILE_HH);
  }
  function fillTiles(tiles, fill) {
    if (!tiles.length) return;
    const p = new Path2D();
    for (const [x, y] of tiles) diamond(p, x, y);
    c.fillStyle = fill;
    c.fill(p);
  }

  function drawBoard(g) {
    const N = MAP_SIZE, d = 18;
    poly(g, [P(0, N), P(N, N), P(N, N, -d), P(0, N, -d)], '#7a5c3e');
    poly(g, [P(N, 0), P(N, N), P(N, N, -d), P(N, 0, -d)], '#5e4630');
    // the highway coming in from beyond the map
    const hy = city.highwayY;
    for (let k = 1; k <= 5; k++) {
      g.globalAlpha = 1 - k / 6;
      const p = new Path2D(); diamond(p, -k, hy - 1); diamond(p, -k, hy + 1);
      g.fillStyle = COLOURS[0]; g.fill(p);
      const r = new Path2D(); diamond(r, -k, hy);
      g.fillStyle = ROAD; g.fill(r);
    }
    g.globalAlpha = 1;
  }

  // the ground inside a rectangle of the picture (world px), with the flood over it and, while a tool is in
  // hand, a light grid
  function drawGround(g, x0, y0, x1, y1, grid, lineScale) {
    g.fillStyle = SKY;
    g.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
    // the map's edge, where a corner of the rectangle lies beyond it
    const inside = (X, Y) => Math.abs(X) / TILE_HW + Math.abs(Y / TILE_HH - MAP_SIZE) < MAP_SIZE - 0.5;
    if (!(inside(x0, y0) && inside(x1, y0) && inside(x0, y1) && inside(x1, y1))) drawBoard(g);
    const groups = new Array(COLOURS.length).fill(null);
    let bridges = null, marks = null, rails = null, wet = null;
    const lines = grid ? new Path2D() : null;
    const sMax = Math.min(2 * MAP_SIZE - 2, Math.ceil(y1 / TILE_HH) + 1), dMin = Math.floor(x0 / TILE_HW) - 1, dMax = Math.ceil(x1 / TILE_HW) + 1;
    for (let s = Math.max(0, Math.floor(y0 / TILE_HH) - 2); s <= sMax; s++) for (let d = dMin; d <= dMax; d++) {
      if ((s + d) & 1) continue;
      const x = (s + d) / 2, y = (s - d) / 2;
      if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) continue;
      const code = Scene.ground[idx(x, y)], colour = code & Scene.COLOUR;
      diamond(groups[colour] || (groups[colour] = new Path2D()), x, y);
      const bridge = code & Scene.BRIDGE;
      if (bridge || colour === 7) {
        const z = bridge ? 3 : 0, cx = d * TILE_HW, cy = (s + 1) * TILE_HH;
        if (bridge) diamond(bridges || (bridges = new Path2D()), x, y, 3);
        for (let k = 0; k < 4; k++) {
          const [dx, dy] = DIRS[k];
          if (code & (Scene.LINK << k)) {
            marks = marks || new Path2D();
            marks.moveTo(cx, cy - z); marks.lineTo(cx + (dx - dy) * TILE_HW / 2, cy + (dx + dy) * TILE_HH / 2 - z);
          } else if (bridge) {
            // a rail along the deck's open side
            const u = dx === 1 ? 1 : 0, v = dy === 1 ? 1 : 0;
            const a = P(x + u, y + v, 6), b = dx ? P(x + u, y + 1, 6) : P(x + 1, y + v, 6);
            rails = rails || new Path2D();
            rails.moveTo(a[0], a[1]); rails.lineTo(b[0], b[1]);
          }
        }
      }
      if (code & Scene.WET) diamond(wet || (wet = new Path2D()), x, y, 1);
      if (lines) { diamond(lines, x, y); lines.lineTo(d * TILE_HW, s * TILE_HH); }
    }
    groups.forEach((p, i) => { if (p) { g.fillStyle = COLOURS[i]; g.fill(p); } });
    if (bridges) { g.fillStyle = BRIDGE; g.fill(bridges); }
    g.lineCap = 'round';
    if (rails) { g.strokeStyle = '#d7ccc8'; g.lineWidth = 1.5; g.stroke(rails); }
    if (marks) {
      g.setLineDash([3, 4]);
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1; g.stroke(marks);
      g.setLineDash([]);
    }
    // the flood over the open ground (over the buildings' lots it is drawn with each building)
    if (wet) { g.fillStyle = 'rgba(70,140,205,0.82)'; g.fill(wet); }
    if (lines) { g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = lineScale; g.stroke(lines); }
  }
  // the ripples on the water, drawn live
  function drawWaves() {
    const p = new Path2D(), t = run.time;
    for (const [x, y, h] of Scene.waves) {
      const o = Math.sin(t * 1.5 + h * 40) * 0.12;
      const X = (x - y - 0.2 + o) * TILE_HW, Y = (x + y + 0.7 + o) * TILE_HH;
      if (Scene.ground[idx(x, y)] & Scene.BRIDGE) continue;
      if (X < view0.x0 - 40 || X > view0.x1 + 40 || Y < view0.y0 - 20 || Y > view0.y1 + 20) continue;
      p.moveTo(X, Y); p.lineTo(X + 0.35 * TILE_HW, Y + 0.35 * TILE_HH);
    }
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.2; c.stroke(p);
  }

  // tiles within the reach of an effect (a park's, a fire station's…), tinted while placing or selected;
  // d: the building's numbers (def(b) for one standing, so an upgraded one shows its own reach)
  function drawReach(d, x, y) {
    const r = d.cover || (d.effect && d.effect.radius);
    if (!r) return;
    const good = d.cover || d.effect.happy > 0;
    const tiles = [];
    for (let ty = Math.max(0, Math.floor(y - r)); ty <= Math.min(MAP_SIZE - 1, y + d.h + r); ty++)
      for (let tx = Math.max(0, Math.floor(x - r)); tx <= Math.min(MAP_SIZE - 1, x + d.w + r); tx++)
        if (distToRect(tx + 0.5, ty + 0.5, x, y, d.w, d.h) <= r) tiles.push([tx, ty]);
    fillTiles(tiles, good ? 'rgba(255,255,255,0.18)' : 'rgba(255,90,60,0.2)');
    // a clinic: round it, in yellow, how far its hospital would let towers grow
    const up = !d.towers && d.levels && d.levels.find((l) => l.towers), far = [];
    if (!up) return;
    eachInReach({ x, y }, d, up.effect.radius, (i) => { const tx = i % MAP_SIZE, ty = (i / MAP_SIZE) | 0; if (distToRect(tx + 0.5, ty + 0.5, x, y, d.w, d.h) > r) far.push([tx, ty]); });
    fillTiles(far, 'rgba(255,224,130,0.2)');
  }

  function outline(x, y, w, h, color, width) {
    c.beginPath();
    c.moveTo(...P(x, y)); c.lineTo(...P(x + w, y)); c.lineTo(...P(x + w, y + h)); c.lineTo(...P(x, y + h)); c.closePath();
    c.strokeStyle = color; c.lineWidth = width / cam.zoom; c.stroke();
  }

  // ---------- the objects ----------
  function flames(cx, cy, z, size) {
    const t = run.time;
    const [x, y] = P(cx, cy, z);
    c.fillStyle = 'rgba(255,140,0,0.25)';
    c.beginPath(); c.ellipse(x, y + z * 0.5, 26 * size, 13 * size, 0, 0, Math.PI * 2); c.fill();
    for (let k = 0; k < 5; k++) {
      const dx = (k - 2) * 7 * size, fl = Math.sin(t * 13 + k * 2.1) * 0.5 + 0.5;
      const hgt = (18 + fl * 12 + (k % 2) * 6) * size;
      for (const [col, sc] of [['#ff6d00', 1], ['#ffd600', 0.55]]) {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x + dx - 6 * size * sc, y);
        c.quadraticCurveTo(x + dx - 4 * size * sc, y - hgt * 0.6 * sc, x + dx + Math.sin(t * 7 + k) * 3, y - hgt * sc);
        c.quadraticCurveTo(x + dx + 4 * size * sc, y - hgt * 0.6 * sc, x + dx + 6 * size * sc, y);
        c.closePath(); c.fill();
      }
    }
  }

  // the image of an object that stands still, at a step
  function lookImage(o, s) {
    const b = o.b, k = o.variant;
    if (o.place >= 0) return fairSprite(o.place, o.look, o.closed, s);
    if (b && b.type === 'station' && !b.ruin) return stationSprite(o.look, o.closed, s);
    return b ? buildingSprite(b.type, b.level, b.variant, b.ruin, b.up, o.closed, o.heli, s) : o.young ? sprite('sapling:' + k % 3, 1, 1, SPRITE_HEIGHT.sapling, (q) => drawSapling(q, k % 3), s) : sprite('forest:' + k, 1, 1, SPRITE_HEIGHT.forest, (q) => drawForest(q, k), s);
  }
  // … at the step of now, kept with it (a new look makes a new object, render/scene.js)
  const hasImage = (o) => !!o.image && !o.image.gone && o.image.s === spriteStep;
  function objectSprite(o) {
    if (!hasImage(o)) o.image = lookImage(o, spriteStep);
    o.image.used = clock;
    return o.image;
  }
  // … small, for the overview
  function baseSprite(o) { return o.base || (o.base = lookImage(o, BASE_STEP)); }
  // … the one there is, a little soft, when the sharp one is still to be made
  function anySprite(o) {
    const e = o.image && !o.image.gone ? o.image : baseSprite(o);
    e.used = clock;
    return e;
  }
  // a forest tile, or a building with what lies on it
  function drawObject(g, o, image) {
    const b = o.b;
    drawSprite(g, image, o.x, o.y);
    if (!b) return;
    if (o.wet) {
      const p = new Path2D();
      for (const [x, y] of o.wet) diamond(p, x, y, 3);
      g.fillStyle = 'rgba(70,140,205,0.6)'; g.fill(p);
    }
    if (o.patch) {
      g.fillStyle = 'rgba(40,30,20,0.35)';
      const [x, y] = P(b.x + o.w / 2, b.y + o.h / 2, o.height * 0.35);
      g.beginPath(); g.ellipse(x, y, 10 * o.w, 7 * o.w, 0, 0, Math.PI * 2); g.fill();
    }
  }

  // The building that is meant (under the mouse, in the Bulldozer's way, or whose card is open): its picture is lit, as far as it
  // can be seen. The lit picture is a canvas of its own, made again when the building, the zoom or what stands in front of it changes
  const LIT = { hand: 'rgba(255,255,255,0.42)', open: 'rgba(255,235,59,0.4)', bulldoze: 'rgba(255,87,34,0.62)' };
  const litNow = {};                                    // how (and the place of the fair) → { img, rev, o, front: the objects before it, ox, oy, s }
  function drawLit(b, how) { Scene.objectsOf(b).forEach((o, k) => drawLitObject(o, how, k ? how + k : how)); }
  function drawLitObject(o, how, key) {
    if (!o || !inView(o.x0, o.y0, o.x1, o.y1)) return;
    const e = standing(o);
    let lit = litNow[key];
    const same = !!lit && lit.o === o && lit.s === e.s;
    // (a new look makes a new object, render/scene.js)
    const front = same && lit.rev === run.rev ? lit.front : Scene.inFront(o.x, o.y, o.x0, o.y0, o.x1, o.y1).filter((q) => q !== o);
    if (same && front.length === lit.front.length && front.every((q, i) => q === lit.front[i])) lit.rev = run.rev;
    else {
      const img = lit ? lit.img : document.createElement('canvas'), g = img.getContext('2d');
      img.width = e.img.width; img.height = e.img.height;
      g.drawImage(e.img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = LIT[how];
      g.fillRect(0, 0, img.width, img.height);
      // what stands in front stays in front
      g.globalCompositeOperation = 'destination-out';
      g.setTransform(e.s, 0, 0, e.s, (e.ox - (o.x - o.y) * TILE_HW) * e.s, (e.oy - (o.x + o.y) * TILE_HH) * e.s);
      for (const q of front) drawSprite(g, standing(q), q.x, q.y);
      lit = litNow[key] = { img, rev: run.rev, o, front, ox: e.ox, oy: e.oy, s: e.s };
    }
    drawSprite(c, lit, o.x, o.y);
  }

  // ---------- the painted layers ----------
  // Two canvases with a margin of LAYER_MARGIN px round the screen: `ground` (no gaps) and `objects` (clear between
  // them), so that what is drawn on the ground (a reach, an outline, the ripples) comes between them. k: the scale
  // they were painted at (device px per world px), ox, oy: where the world's origin is in them (whole px, so a
  // copy moved by whole px stays exact).
  // What is out of date in them waits in `todo` as parts of the picture (world px), and every frame paints some of them, for
  // PAINT_MS: on the screen before beside it, a wrong picture before a soft one, the middle first. A part is always
  // whole: until its turn comes it shows what was there, stretched to the new zoom, or the overview.
  const LAYER_MARGIN = 96;       // CSS px: how far the map moves before the layers are moved after it
  const ZOOM_SETTLE = 140;       // ms after the last change of the zoom until the layers are painted at the new one
  const FRAME_MS = 11;           // what a frame of the map may take in all while there is something to paint …
  const PAINT_MS = [4, 9];       // … of which the painting gets at least and at most this,
  const HURRY_MS = 26;           // or this after a jump to another place, where all of the screen is still the overview
  const PART = 288;              // device px: the side of a part
  const MANY = 60;               // this many changes at once are painted by whole parts
  const WRONG = 0, SOFT = 1;     // why a part waits
  function newLayer(w, h, alpha) {
    const img = document.createElement('canvas');
    img.width = w; img.height = h;
    const g = img.getContext('2d', { alpha });
    if (!alpha) { g.fillStyle = SKY; g.fillRect(0, 0, w, h); }
    return { img, g };
  }
  function newLayers(w, h, k, ox, oy, grid) {
    return { w, h, k, ox, oy, grid, ground: newLayer(w, h, false), objects: newLayer(w, h, true), todo: [], hurry: false, lastK: k, zoomAt: 0, soft: false };
  }
  // paints a rectangle of the layers L (layer px) again; which: 'both' or 'ground'; imageOf: an object → its image
  function paint(L, x0, y0, x1, y1, which = 'both', imageOf = objectSprite) {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(L.w, x1); y1 = Math.min(L.h, y1);
    if (x1 <= x0 || y1 <= y0) return;
    const X0 = (x0 - L.ox) / L.k, Y0 = (y0 - L.oy) / L.k, X1 = (x1 - L.ox) / L.k, Y1 = (y1 - L.oy) / L.k;
    for (const layer of which === 'both' ? [L.ground, L.objects] : [L.ground]) {
      const g = layer.g;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
      if (layer === L.objects) g.clearRect(x0, y0, x1 - x0, y1 - y0);
      g.setTransform(L.k, 0, 0, L.k, L.ox, L.oy);
      if (layer === L.ground) drawGround(g, X0, Y0, X1, Y1, L.grid, dpr / L.k);
      else for (const o of Scene.list) if (o.x1 > X0 && o.x0 < X1 && o.y1 > Y0 && o.y0 < Y1) drawObject(g, o, imageOf(o));
      g.restore();
    }
  }

  // ---------- what waits to be painted ----------
  // a rectangle of the layers (layer px) cut into parts that wait
  function later(L, x0, y0, x1, y1, why, which = 'both') {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(L.w, x1); y1 = Math.min(L.h, y1);
    if (x1 <= x0 || y1 <= y0) return;
    const nx = Math.ceil((x1 - x0) / PART), ny = Math.ceil((y1 - y0) / PART), at = (a, b, i, n) => Math.round(a + (b - a) * i / n);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
      L.todo.push({ x0: (at(x0, x1, i, nx) - L.ox) / L.k, y0: (at(y0, y1, j, ny) - L.oy) / L.k, x1: (at(x0, x1, i + 1, nx) - L.ox) / L.k, y1: (at(y0, y1, j + 1, ny) - L.oy) / L.k, why, which, since: 0 });
  }
  function allLater(L, why, which) { L.todo = L.todo.filter((p) => p.why < why); later(L, 0, 0, L.w, L.h, why, which); }
  // the parts of the picture the scene says look different (world px): joined where they overlap for the most, and the whole when they are many
  function wrongParts(L, dirty) {
    const size = (a) => (a.x1 - a.x0) * (a.y1 - a.y0), rects = L.todo.filter((p) => p.why === WRONG && p.which === 'both');
    const X0 = -L.ox / L.k, Y0 = -L.oy / L.k, X1 = (L.w - L.ox) / L.k, Y1 = (L.h - L.oy) / L.k;
    let area = 0;
    if (dirty.length > MANY) {
      // a flood along all of the shores: whole parts of the layers in place of hundreds of small ones
      const nx = Math.ceil(L.w / PART), ny = Math.ceil(L.h / PART), hit = new Uint8Array(nx * ny);
      for (const d of dirty) {
        const a = Math.max(0, Math.floor((d[0] * L.k + L.ox - 1) / PART)), b = Math.min(nx - 1, Math.floor((d[2] * L.k + L.ox + 1) / PART));
        const e = Math.max(0, Math.floor((d[1] * L.k + L.oy - 1) / PART)), f = Math.min(ny - 1, Math.floor((d[3] * L.k + L.oy + 1) / PART));
        for (let y = e; y <= f; y++) for (let x = a; x <= b; x++) hit[y * nx + x] = 1;
      }
      hit.forEach((v, i) => { const x = i % nx * PART, y = Math.floor(i / nx) * PART; if (v) later(L, x, y, x + PART, y + PART, WRONG); });
      return;
    }
    for (const d of dirty) {
      const q = { x0: d[0] - 1 / L.k, y0: d[1] - 1 / L.k, x1: d[2] + 1 / L.k, y1: d[3] + 1 / L.k, why: WRONG, which: 'both', since: 0 };
      if (q.x1 <= X0 || q.y1 <= Y0 || q.x0 >= X1 || q.y0 >= Y1) continue;
      const near = rects.find((a) => (Math.max(a.x1, q.x1) - Math.min(a.x0, q.x0)) * (Math.max(a.y1, q.y1) - Math.min(a.y0, q.y0)) < (size(a) + size(q)) * 1.1);
      if (near) {
        area -= size(near);
        near.x0 = Math.min(near.x0, q.x0); near.y0 = Math.min(near.y0, q.y0);
        near.x1 = Math.max(near.x1, q.x1); near.y1 = Math.max(near.y1, q.y1);
        area += size(near);
      } else { rects.push(q); L.todo.push(q); area += size(q); }
    }
    if (area > (X1 - X0) * (Y1 - Y0) * 0.5) { L.todo.length = 0; later(L, 0, 0, L.w, L.h, WRONG); }
  }
  // which part comes next: its place in the list, or -1; wrongOnly: a soft one can wait
  function nextPart(L, wrongOnly) {
    const mx = (view0.x0 + view0.x1) / 2, my = (view0.y0 + view0.y1) / 2;
    let best = -1, most = Infinity;
    for (let i = 0; i < L.todo.length; i++) {
      if (wrongOnly && L.todo[i].why !== WRONG) continue;
      const p = L.todo[i], seen = L === over || inView(p.x0, p.y0, p.x1, p.y1);
      const v = (seen ? 0 : 2e6) + p.why * 1e6 + (p.since ? 0 : 1) * 1e4 + Math.hypot((p.x0 + p.x1) / 2 - mx, (p.y0 + p.y1) / 2 - my);
      if (v < most) { most = v; best = i; }
    }
    return best;
  }
  // paints what waits until the clock says `until` (at least one image or one part); sharp: with the images of this zoom, else with
  // those there are. The images that are missing are made one by one first, over several frames if need be
  function paintSome(L, until, sharp, wrongOnly) {
    const imageOf = L === over ? baseSprite : sharp ? objectSprite : anySprite;
    for (let i; (i = nextPart(L, wrongOnly)) >= 0;) {
      const p = L.todo[i];
      const x0 = Math.round(p.x0 * L.k + L.ox), y0 = Math.round(p.y0 * L.k + L.oy), x1 = Math.round(p.x1 * L.k + L.ox), y1 = Math.round(p.y1 * L.k + L.oy);
      if (x1 <= 0 || y1 <= 0 || x0 >= L.w || y0 >= L.h) { L.todo.splice(i, 1); continue; }
      if (p.which === 'both') {
        if (!p.since) p.since = clock;
        hold = Math.min(clock, p.since);
        for (const o of Scene.list) {
          if (o.x1 <= p.x0 || o.x0 >= p.x1 || o.y1 <= p.y0 || o.y0 >= p.y1) continue;
          const had = L === over ? !!o.base : sharp ? hasImage(o) : !!o.base || !!o.image && !o.image.gone;
          imageOf(o);
          if (!had && performance.now() > until) return;
        }
      }
      const t = performance.now();
      paint(L, x0, y0, x1, y1, p.which, imageOf);
      L.todo.splice(i, 1);
      hold = clock;
      // no other one is begun that would not be done in time
      const now = performance.now();
      partMs += (now - t - partMs) * 0.2;
      if (now + partMs * 0.7 > until) return;
    }
  }

  // ---------- the overview ----------
  // The whole map in two small layers of its own (BASE_STEP px per world px), made a little every frame after the first picture:
  // what comes into the layers from outside shows it, enlarged, until it is painted.
  function newOverview() {
    const N = MAP_SIZE * TILE_HW, X0 = -N - 200, Y0 = -Scene.MAX_HEIGHT - 8, X1 = N + 16, Y1 = N + 32, k = BASE_STEP;
    over = newLayers(Math.ceil((X1 - X0) * k), Math.ceil((Y1 - Y0) * k), k, Math.round(-X0 * k), Math.round(-Y0 * k), false);
    over.ready = false;
    later(over, 0, 0, over.w, over.h, WRONG);
  }
  // a rectangle of the layers (layer px) filled from it
  function fromOverview(L, x0, y0, x1, y1) {
    const r = L.k / over.k, x = L.ox - over.ox * r, y = L.oy - over.oy * r;
    for (const part of ['ground', 'objects']) {
      const g = L[part].g;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
      if (part === 'objects') g.clearRect(x0, y0, x1 - x0, y1 - y0); else { g.fillStyle = SKY; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
      g.drawImage(over[part].img, x, y, over.w * r, over.h * r);
      g.restore();
    }
  }
  // what the rectangle [x0, y0, x1, y1] leaves of the layers, as up to four rectangles
  function bands(L, x0, y0, x1, y1) {
    x0 = clamp(x0, 0, L.w); x1 = clamp(x1, 0, L.w); y0 = clamp(y0, 0, L.h); y1 = clamp(y1, 0, L.h);
    if (x1 <= x0 || y1 <= y0) return [[0, 0, L.w, L.h]];
    return [[0, 0, L.w, y0], [0, y1, L.w, L.h], [0, y0, x0, y1], [x1, y0, L.w, y1]].filter((b) => b[2] > b[0] && b[3] > b[1]);
  }

  // ---------- the layers follow the camera ----------
  // The layers at another scale and place: what they show is stretched to it, what comes in is filled from the overview (or
  // painted at once while there is none) and waits to be painted.
  function moveLayers(k, ox, oy) {
    const L = layers, r = k / L.k, dx = ox - L.ox * r, dy = oy - L.oy * r;
    for (const { g, img } of [L.ground, L.objects]) {
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'copy';
      if (r === 1) g.drawImage(img, dx, dy); else g.drawImage(img, dx, dy, L.w * r, L.h * r);
      g.restore();
    }
    L.k = k; L.ox = ox; L.oy = oy;
    const X0 = -ox / k, Y0 = -oy / k, X1 = (L.w - ox) / k, Y1 = (L.h - oy) / k;
    L.todo = L.todo.filter((p) => p.x1 > X0 && p.x0 < X1 && p.y1 > Y0 && p.y0 < Y1);
    // (the edge of a stretched picture is blurred: a pixel of it is not taken)
    const e = r === 1 ? 0 : 1, fresh = bands(L, Math.ceil(dx) + e, Math.ceil(dy) + e, Math.floor(dx + L.w * r) - e, Math.floor(dy + L.h * r) - e);
    if (fresh.length === 1 && fresh[0][2] - fresh[0][0] === L.w && fresh[0][3] - fresh[0][1] === L.h) { L.todo.length = 0; L.hurry = true; }
    for (const b of fresh) {
      if (over && over.ready) { fromOverview(L, ...b); later(L, ...b, SOFT); } else paint(L, ...b, 'both', L.soft ? anySprite : objectSprite);
    }
  }
  // The layers brought up to date for the camera (k, and tx, ty: the world's origin on the screen, device px).
  // While the zoom is changing they are stretched, and made again from what they show only when they no longer cover the
  // screen; ZOOM_SETTLE after it they are painted sharp, part by part. True: the next frame has something to do here.
  function syncLayers(k, tx, ty, grid, sceneToo) {
    const now = performance.now();
    const m = Math.round(LAYER_MARGIN * dpr);
    const dirty = sceneToo ? Scene.update() : null;
    if (dirty && over) wrongParts(over, dirty);
    if (!layers) {
      const w = cv.width + 2 * m, h = cv.height + 2 * m;
      layers = newLayers(w, h, k, tx + m, ty + m, grid);
      const held = cv.width * cv.height + 2 * w * h + 2 * (MAP_SIZE * TILE_HW * 2 + 216) * (MAP_SIZE * TILE_HW + 260) * BASE_STEP * BASE_STEP;
      cacheLimit = Math.max(IMAGE_BYTES_MIN, CANVAS_BYTES - held * 4);
      setSpriteK(k);
      if (over && over.ready && !dirty) { fromOverview(layers, 0, 0, w, h); later(layers, 0, 0, w, h, SOFT); layers.hurry = true; } else {
        // the first picture: the screen at once, what is round it after it
        paint(layers, m, m, w - m, h - m);
        for (const b of bands(layers, m, m, w - m, h - m)) later(layers, ...b, WRONG);
        return true;
      }
    }
    const L = layers;
    if (L.lastK !== k) { L.lastK = k; L.zoomAt = now; }
    if (dirty) wrongParts(L, dirty);
    const r = k / L.k, zooming = now - L.zoomAt < ZOOM_SETTLE;
    const left = tx - L.ox * r, top = ty - L.oy * r, right = left + L.w * r - cv.width, bottom = top + L.h * r - cv.height;   // how far they reach over the screen's edges
    const covered = left <= 0 && top <= 0 && right >= 0 && bottom >= 0;
    if (r !== 1 && !(zooming && covered && r > 0.6 && r < 1.7) || L.soft && !zooming) {
      L.soft = zooming;
      if (!zooming) setSpriteK(k);
      if (r !== 1) moveLayers(k, tx + m, ty + m);
      if (!zooming) allLater(L, SOFT);
    } else if (r === 1 && Math.min(-left, -top, right, bottom) < m * 0.35) moveLayers(k, tx + m, ty + m);
    if (L.grid !== grid) { L.grid = grid; later(L, 0, 0, L.w, L.h, WRONG, 'ground'); }
    return zooming || L.soft;
  }
  // some of what waits; ms: what the rest of a frame takes. True: there is more
  let restMs = 6, partMs = 0, held = false;
  function paintLayers(start) {
    const L = layers;
    if (L.todo.length) {
      const t0 = performance.now();
      // a frame that is late already leaves it to the next one
      if (!L.hurry && !held && t0 - start > FRAME_MS) return held = true;
      held = false;
      if (L.hurry) L.hurry = L.todo.some((p) => inView(p.x0, p.y0, p.x1, p.y1));
      // While the zoom is changing no images are made for it: what is wrong is painted, and what came in when the layers
      // were moved to another scale (L.soft), with the images there are; all of it is painted again after the zoom
      paintSome(L, t0 + (L.hurry ? HURRY_MS : clamp(FRAME_MS - restMs, ...PAINT_MS)), !L.soft, !L.soft && L.k !== screen.k);
      // (the overview is seen after a zoom or a jump: once it is whole, its changes can wait a little)
    } else if (!over || !over.ready || clock % 3 === 0) paintOverview();
    return L.todo.length > 0;
  }
  // a little of the overview, in a frame with nothing else to paint; true: there is more
  function paintOverview() {
    if (!over) newOverview();
    if (over.todo.length) paintSome(over, performance.now() + 3, false);
    if (!over.todo.length) over.ready = true;
    return over.todo.length > 0;
  }
  function copyLayer(img, k, tx, ty) {
    const L = layers, r = k / L.k;
    if (r === 1) c.drawImage(img, L.ox - tx, L.oy - ty, cv.width, cv.height, 0, 0, cv.width, cv.height);
    else c.drawImage(img, tx - L.ox * r, ty - L.oy * r, L.w * r, L.h * r);
  }

  // ---------- what moves among the objects: cars, fire trucks, flames ----------
  // draws again what stands in front of the tile (u, v), over a rectangle of the picture (world px) where something
  // has just been drawn; own: the object it belongs to (a burning building), left as it is
  const standing = (o) => (layers.todo.length || layers.soft ? (hasImage(o) ? objectSprite(o) : anySprite(o)) : objectSprite(o));
  function drawInFront(u, v, x0, y0, x1, y1, own) { drawAgain(Scene.inFront(u, v, x0, y0, x1, y1), x0, y0, x1, y1, own); }
  // of the objects in front only those that have something in the rectangle, or null when together they hide all of it
  const STEP = CELL;                                     // world px between the points looked at, at most: one in every cell
  const hidden = new Uint8Array(400);
  function showing(list, x0, y0, x1, y1) {
    if (!list.length) return list;
    const nx = Math.ceil((x1 - x0) / STEP) + 1, ny = Math.ceil((y1 - y0) / STEP) + 1, dx = (x1 - x0) / (nx - 1), dy = (y1 - y0) / (ny - 1);
    let open = nx * ny, kept = 0;
    hidden.fill(0, 0, open);
    for (const o of list) {
      const e = baseSprite(o), { cells, w, h } = e.mask;
      const X = (x0 - (o.x - o.y) * TILE_HW + e.ox) / CELL, Y = (y0 - (o.x + o.y) * TILE_HH + e.oy) / CELL;
      let any = false;
      for (let j = 0, i = 0; j < ny; j++) {
        const cy = Math.floor(Y + j * dy / CELL);
        if (cy < 0 || cy >= h) { i += nx; continue; }
        for (let k = 0; k < nx; k++, i++) {
          const cx = Math.floor(X + k * dx / CELL), v = cx < 0 || cx >= w ? 0 : cells[cy * w + cx];
          if (!v) continue;
          any = true;
          if (v === FULL && !hidden[i]) { hidden[i] = 1; open--; }
        }
      }
      if (any) list[kept++] = o;
    }
    list.length = kept;
    return open ? list : null;
  }
  function drawAgain(list, x0, y0, x1, y1, own) {
    for (const o of list) {
      if (o.b && o.b === own) continue;
      const a0 = Math.max(x0, o.x0), b0 = Math.max(y0, o.y0), a1 = Math.min(x1, o.x1), b1 = Math.min(y1, o.y1);
      if (o.wet || o.patch) {
        c.save(); c.beginPath(); c.rect(a0, b0, a1 - a0, b1 - b0); c.clip();
        drawObject(c, o, standing(o));
        c.restore();
        continue;
      }
      const e = standing(o);
      const X = (o.x - o.y) * TILE_HW - e.ox, Y = (o.x + o.y) * TILE_HH - e.oy;
      c.drawImage(e.img, (a0 - X) * e.s, (b0 - Y) * e.s, (a1 - a0) * e.s, (b1 - b0) * e.s, a0, b0, a1 - a0, b1 - b0);
    }
  }
  function inView(x0, y0, x1, y1) { return x1 > view0.x0 && x0 < view0.x1 && y1 > view0.y0 && y0 < view0.y1; }

  // a car's image, one per colour and heading ('truck': the fire truck). After a zoom one a frame is made sharp, the others wait with the old one
  const carImages = new Map();                         // colour → its images by heading
  let newCar = false;
  function carSprite(color, dx, dy) {
    let list = carImages.get(color);
    if (!list) carImages.set(color, list = []);
    const i = dx + 1 + (dy + 1) * 3, had = list[i];
    if (had && !had.gone && (had.s === spriteStep || newCar)) {
      if (had.s !== spriteStep) waiting = true;        // its turn comes, also when the time stands still
      had.used = clock;
      return had;
    }
    newCar = true;
    return list[i] = sprite('car:' + color + dx + dy, 0.5, 0.5, 14, (g) => (color === 'truck' ? drawTruck(g, 0.25, 0.25, dx, dy) : drawCar(g, 0.25, 0.25, dx, dy, color)));
  }
  const movers = [];
  // what draws a festival's look: render/festival.js, or render/sprites-fair.js for its two
  const festivalArt = (look) => (FairFestival.looks.includes(look) ? FairFestival : FestivalLook);
  // the festival that goes on where it is held, or null: { b, d, look, box }
  function festivalShown() {
    const f = festivalNow(), b = f && festivalPlace(f);
    if (!b || !isWorking(b)) return null;
    const d = def(b), m = clamp(1.1 / cam.zoom, 1, 2.6);
    return { b, d, m, look: festivalKind(f.kind).look, box: FestivalLook.boxOf(b, d, Scene.heightOf(b), m) };
  }
  function drawMovers() {
    movers.length = 0;
    newCar = false;
    const edge = 1.5 / screen.k;                       // a pixel and a half round a car: its image's soft edge
    for (const car of run.cars) {
      const p = vehiclePos(car.from, car.to, car.t, 0.14);
      const x = (p.u - p.v) * TILE_HW, y = (p.u + p.v) * TILE_HH;
      if (inView(x - 12, y - 16, x + 12, y + 8)) movers.push({ s: p.u + p.v, p, x, y, car });
    }
    for (const tr of run.trucks) {
      if (tr.kind === 'heli') continue;
      const i = Math.min(Math.floor(tr.pos), tr.path.length - 1), j = Math.min(i + 1, tr.path.length - 1);
      const p = vehiclePos(tr.path[i], tr.path[j], tr.pos - i, 0.14);
      if (i === j) { const q = vehiclePos(tr.path[Math.max(0, i - 1)], tr.path[i], 1, 0.14); p.dx = q.dx; p.dy = q.dy; }
      movers.push({ s: p.u + p.v, p, x: (p.u - p.v) * TILE_HW, y: (p.u + p.v) * TILE_HH, tr });
    }
    for (const b of city.buildings) if (b.fire) { const d = def(b); movers.push({ s: b.x + b.y + (d.w + d.h) / 2, b, d }); }
    // the festival's people and stalls, at the near edges of its lot (render/festival.js)
    const fest = festivalShown();
    if (fest && inView(...fest.box.ground)) movers.push({ s: fest.b.x + fest.b.y + fest.d.w + fest.d.h, fest });
    // the train of the Central Station, on its rails near the front edge of its lot
    const st = Scene.station, so = st && Scene.objectOf(st);
    if (so && inView(so.x0, so.y0, so.x1, so.y1)) movers.push({ s: st.x + st.y + 5, station: st, o: so });
    movers.sort((a, b) => a.s - b.s);
    for (const m of movers) {
      if (m.car) {
        // it stands on the farthest tile it touches
        const { p, x, y } = m, x0 = x - 7.5 - edge, y0 = y - 12.5 - edge, x1 = x + 7.5 + edge, y1 = y + 4 + edge;
        const front = showing(Scene.inFront(Math.floor(p.u - 0.15), Math.floor(p.v - 0.15), x0, y0, x1, y1), x0, y0, x1, y1);
        if (!front) continue;                            // nothing of it can be seen
        drawSprite(c, carSprite(m.car.color, p.dx, p.dy), p.u - 0.25, p.v - 0.25);
        drawAgain(front, x0, y0, x1, y1);
      } else if (m.tr) {
        const { p, x, y, tr } = m;
        drawSprite(c, carSprite('truck', p.dx, p.dy), p.u - 0.25, p.v - 0.25);
        drawTruckLight(c, p.u, p.v, run.time);
        let r = [x - 16, y - 18, x + 16, y + 10];
        if (tr.state === 'work') r = spray(p, tr.target, r);
        drawInFront(Math.floor(p.u - 0.2), Math.floor(p.v - 0.2), ...r);
      } else if (m.station) {
        drawTrainLive(m.station);
        drawInFront(m.station.x, m.station.y, m.o.x0, m.o.y0, m.o.x1, m.o.y1, m.station);
      } else if (m.fest) {
        const { b, d, look, box } = m.fest;
        festivalArt(look).ground(c, b, d, look, run.time, cam.zoom < 0.4);
        drawInFront(b.x, b.y, ...box.ground, b);
      } else {
        const { b, d } = m, size = Math.min(1.6, 0.7 + d.w * 0.3), z = Scene.heightOf(b) * 0.55;
        const [x, y] = P(b.x + d.w / 2, b.y + d.h / 2, z);
        if (!inView(x - 30 * size, y - 40 * size, x + 30 * size, y + z * 0.5 + 14 * size)) continue;
        flames(b.x + d.w / 2, b.y + d.h / 2, z, size);
        drawInFront(b.x, b.y, x - 30 * size, y - 40 * size, x + 30 * size, y + z * 0.5 + 14 * size, b);
      }
    }
  }

  // the truck's water on a fire; returns the rectangle r with it in
  function spray(p, b, r) {
    const d = def(b);
    const [x0, y0] = P(p.u, p.v, 12);
    const [x1, y1] = P(b.x + d.w / 2, b.y + d.h / 2, Scene.heightOf(b) * 0.6);
    c.strokeStyle = 'rgba(160,220,255,0.85)'; c.lineWidth = 2;
    c.setLineDash([3, 3]); c.lineDashOffset = -run.time * 40;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 30, x1, y1); c.stroke();
    c.setLineDash([]);
    return [Math.min(r[0], x0 - 2, x1 - 2), Math.min(r[1], Math.min(y0, y1) - 32), Math.max(r[2], x0 + 2, x1 + 2), Math.max(r[3], y0 + 2, y1 + 2)];
  }

  // ---------- on top: smoke, planes, icons ----------
  function puff(u, v, z, r, alpha, color) {
    const X = (u - v) * TILE_HW, Y = (u + v) * TILE_HH - z;
    if (!inView(X - r, Y - r, X + r, Y + r)) return;
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.fill();
  }
  function drawSky() {
    const t = run.time;
    for (const b of Scene.sky) {
      const smoke = def(b).smoke;
      if (smoke && isWorking(b)) {
        // a modern factory's filter lets out only a little white steam
        const steam = smoke === 'steam', n = steam ? 3 : 6;
        for (let k = 0; k < n; k++) {
          const ph = (t * 0.3 + k / n + b.id * 0.13) % 1;
          if (steam) puff(b.x + 1.75 + ph * 0.6, b.y + 0.5 - ph * 0.3, 74 + ph * 30, 3 + ph * 6, 0.35 * (1 - ph), '#fafafa');
          else puff(b.x + 1.75 + ph * 0.9, b.y + 0.5 - ph * 0.5, 74 + ph * 50, 4 + ph * 11, 0.4 * (1 - ph), '#c8c8c8');
        }
      }
      if (b.type === 'airport' && isWorking(b)) {
        // an international airport sends a plane twice as often (and a big one), so two may be out at once
        const every = b.up ? PLANE_EVERY_BIG : PLANE_EVERY;
        for (let n = 0; n < 2; n++) {
          const ph = (t + b.id * 3.7) % every + n * every;
          if (ph >= 12) continue;
          const roll = ph < 5 ? 5.2 * Math.pow(ph / 5, 2) : 5.2 + (ph - 5) * 2.1;
          const z = ph < 5 ? 0 : (ph - 5) * 16;
          c.globalAlpha = clamp((12 - ph) / 2, 0, 1);
          drawPlane(c, b.x + 3.15, b.y + 7.2 - roll, z, 0, -1, b.up ? 1.45 : 1.1, '#ffffff');
          c.globalAlpha = 1;
        }
      }
    }
    for (const b of city.buildings) {
      if (!b.fire) continue;
      const d = def(b), z = Scene.heightOf(b) * 0.6 + 20;
      for (let k = 0; k < 7; k++) {
        const ph = (t * 0.45 + k / 7) % 1;
        puff(b.x + d.w / 2 + ph * 1.2, b.y + d.h / 2 - ph * 0.6, z + ph * 70, 6 + ph * 16, 0.55 * (1 - ph), '#3c3732');
      }
    }
    const fest = festivalShown();
    if (fest && inView(...fest.box.sky)) festivalArt(fest.look).sky(c, fest.b, fest.d, fest.look, run.time, Scene.heightOf(fest.b), fest.m);
    c.globalAlpha = 1;
    // the fire helicopters in the air, and the water they pour on a fire
    for (const h of run.trucks) {
      if (h.kind !== 'heli') continue;
      const p = heliPos(h);
      if (h.state === 'work') {
        const b = h.target, d = def(b);
        const [x0, y0] = P(p.u, p.v, p.z - 2), [x1, y1] = P(b.x + d.w / 2, b.y + d.h / 2, Scene.heightOf(b) * 0.7);
        c.strokeStyle = 'rgba(160,220,255,0.85)'; c.lineWidth = 3;
        c.setLineDash([4, 4]); c.lineDashOffset = -run.time * 60;
        for (const o of [-3, 0, 3]) { c.beginPath(); c.moveTo(x0 + o, y0); c.lineTo(x1 + o * 2.5, y1); c.stroke(); }
        c.setLineDash([]);
      }
      drawHeli(c, p.u, p.v, p.z, p.du, p.dv, run.time, true);
    }
  }

  // a sign in its white circle, an image per sign, ring and size, set on whole device pixels. While the zoom is changing
  // the last size is stretched
  const iconImages = new Map();
  let sign = { text: '', ring: '', s: 0, at: 0, e: null };     // the last one of this frame: often a hundred alike follow
  // where the signs of this picture are, in the order they were drawn: a tap on one means its building
  const signs = [];
  let signCount = 0;
  function noteSign(b, kind, x, y, r) {
    const n = signs[signCount] || (signs[signCount] = { b: null, kind: '', x: 0, y: 0, r: 0 });
    signCount++;
    n.b = b; n.kind = kind; n.x = x; n.y = y; n.r = r;
  }
  function signAt(sx, sy) {
    const x = sx * dpr, y = sy * dpr;
    for (let i = signCount - 1; i >= 0; i--) { const n = signs[i]; if (Math.hypot(n.x - x, n.y - y) <= n.r) return n; }
    return null;
  }
  function icon(b, text, ring, about = 'mark') {
    const d = def(b);
    iconAt((b.x - b.y + (d.w - d.h) / 2) * TILE_HW, (b.x + b.y + (d.w + d.h) / 2) * TILE_HH - Scene.heightOf(b) - 14, b, text, ring, about);
  }
  function iconAt(x, y, b, text, ring, about) {
    const s = Math.round(clamp(16 / cam.zoom, 10, 40) * cam.zoom * dpr), r = Math.ceil(s * 0.85) + 1;
    if (!inView(x - r / screen.k, y - r / screen.k, x + r / screen.k, y + r / screen.k)) return;
    noteSign(b, about, x * screen.k + screen.tx, y * screen.k + screen.ty, s * 0.82);
    const same = sign.at === clock && sign.text === text && sign.ring === ring && sign.s === s;
    const kind = same ? '' : 'icon:' + text + ring, key = kind + s;
    let e = same ? sign.e : cache.get(key);
    if (!e && (layers.soft || layers.k !== screen.k)) { e = iconImages.get(kind); if (e && e.gone) e = null; }
    if (!e) {
      const im = Icons.image(text), ready = im.complete && im.naturalWidth;
      const img = document.createElement('canvas');
      img.width = img.height = r * 2;
      const g = img.getContext('2d');
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.beginPath(); g.arc(r, r, s * 0.75, 0, Math.PI * 2); g.fill();
      g.strokeStyle = ring; g.lineWidth = s * 0.14; g.stroke();
      Icons.draw(g, text, r, r, s * 1.1);
      e = { img };
      if (ready) iconImages.set(kind, keepImage(key, img, e)); else waiting = true;   // the sign's drawing is still loading: again next frame
    }
    e.used = clock;
    if (!same) sign = { text, ring, s, at: clock, e };
    c.drawImage(e.img, Math.round(x * screen.k + screen.tx) - r, Math.round(y * screen.k + screen.ty) - r, r * 2, r * 2);
  }
  // the houses that the factory in the hand would smoke on
  function drawSmoked(list) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of list) icon(b, '🏭', '#fb8c00');
    c.setTransform(screen.k, 0, 0, screen.k, screen.tx, screen.ty);
  }
  // the houses the Old Town Square in the hand would keep small; what would have to go for a project
  function drawAbout(list, text, ring) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of list) icon(b, text, ring);
    c.setTransform(screen.k, 0, 0, screen.k, screen.tx, screen.ty);
  }
  // the buildings no fire station would come to, while one is in the hand
  function drawBare(list) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of list) if (!b.fire && !b.damaged) icon(b, '🔥', '#ff7043');
    c.setTransform(screen.k, 0, 0, screen.k, screen.tx, screen.ty);
  }
  function drawIcons(view) {
    if (!Scene.marked.length && !Scene.full.length && !Scene.loose.length && !view.overlay && !view.asks) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const [x, y] of Scene.loose) iconAt((x - y) * TILE_HW, (x + y + 1) * TILE_HH - 8, { x, y }, '🚧', '#fb8c00', 'road');
    for (const b of Scene.marked) {
      if (b.fire) continue;
      if (!b.connected && needsRoad(b)) icon(b, '🚧', '#e53935');
      else if (b.mends) icon(b, '🚒', '#1e88e5');          // the firefighters see to it: nothing to do
      else if (b.damaged) icon(b, '🔧', '#fb8c00');
      else if (!view.overlay) icon(b, '☹️', '#e53935');      // nobody moves in: the same face as the overlay's
    }
    if (view.overlay) for (const b of Scene.houses) {
      if (b.ruin || b.fire || b.damaged || !b.connected) continue;
      const h = b.happy;
      icon(b, h >= 70 ? '😀' : h >= 50 ? '🙂' : h >= MOVE_IN_HAPPINESS ? '😐' : '☹️', h >= 70 ? '#43a047' : h >= 50 ? '#9ccc65' : h >= MOVE_IN_HAPPINESS ? '#fdd835' : '#e53935');
    }
    // the residents who wish for something (ui/wishes.js)
    if (view.asks && !view.overlay) for (const [b, face] of view.asks.list) if (!b.fire && !b.damaged && !b.ruin) icon(b, face, '#ec407a', 'wish');
    // a service with far more visitors than places: also with the faces, it is why they are sad
    for (const b of Scene.full) if (!b.fire && !b.damaged && !b.ruin) icon(b, '👥', '#fb8c00', 'full');
    c.setTransform(screen.k, 0, 0, screen.k, screen.tx, screen.ty);
  }

  // a granted wish: hearts rise from the houses that asked, a few seconds and by the clock, not the city's time
  const CHEER_MS = 3000, CHEER_MAX = 24, HEART = new Path2D('M0 3.4C-5-.6-3.6-4.6-1.5-4.6-.6-4.6 0-3.9 0-3.2 0-3.9.6-4.6 1.5-4.6 3.6-4.6 5-.6 0 3.4Z');
  let cheers = null;                                    // { list, from: when the first frame showed them }
  function cheer(list) { cheers = { list: list.slice(0, CHEER_MAX), from: 0 }; waiting = true; }
  function drawCheers(now) {
    cheers.from = cheers.from || now;
    const t = (now - cheers.from) / CHEER_MS;
    if (t >= 1) { cheers = null; return; }
    waiting = true;
    const s = clamp(1.6 / cam.zoom, 1, 4);
    c.fillStyle = '#ff4081'; c.strokeStyle = '#fff'; c.lineWidth = 0.9;
    for (const b of cheers.list) {
      const d = def(b), [X, Y] = P(b.x + d.w / 2, b.y + d.h / 2, Scene.heightOf(b) + 6);
      if (!inView(X - 60, Y - 110, X + 60, Y + 20)) continue;
      for (let n = 0; n < 3; n++) {
        const ph = t * 1.5 - n * 0.2 - (b.id % 5) * 0.02;
        if (ph <= 0 || ph >= 1) continue;
        const q = s * Math.min(1, ph * 6);
        c.save();
        c.globalAlpha = Math.min(1, (1 - ph) * 2.5);
        c.translate(X + (n - 1) * 9 * s + Math.sin(ph * 7 + n + b.id) * 3 * s, Y - ph * 34 * s);
        c.scale(q, q);
        c.stroke(HEART); c.fill(HEART);
        c.restore();
      }
    }
  }

  // ---------- a frame ----------
  const screen = { k: 1, tx: 0, ty: 0 };                // world px → device px of the screen
  const view0 = { x0: 0, y0: 0, x1: 0, y1: 0 };         // the part of the world on the screen, world px
  const LATE_MS = 9;                                    // ms since the frame began
  const CALM_FRAME = 45;                                // ms between frames when only the water's ripples move
  let drawnKey = '', drawnTime = -1, drawnAt = 0;       // what the canvas shows now
  let waiting = false;                                  // the next frame must be drawn whatever else (an icon loading, a zoom going on, parts to paint)
  let drawnCity = null, drawnMonth = -1, drawnRev = -1, wasLate = false;

  // the tiles where the tool in the hand does well (tintOf, sim/nature.js), a path for each colour: the first says "it does well
  // here" for every tool; the House tool has a paler one for a good lot, yellow where a home will not grow, red where nobody moves in
  const TINTS = ['rgba(90,230,255,0.46)', 'rgba(215,250,255,0.36)', 'rgba(255,205,40,0.42)', 'rgba(255,50,45,0.6)'];
  let tintNow = null, tintPaths = [];
  // everything the picture depends on but the time: equal keys give equal pictures
  function viewKey(v) {
    const g = v.ghost, l = v.line, h = v.hover;
    return [cam.x, cam.y, cam.zoom, cv.width, cv.height, run.rev, v.tool, v.overlay, v.mark ? v.mark.id : '', v.selected ? v.selected.id : '', h ? h.x + ',' + h.y : '',
      g ? (g.b ? g.b.id : '') + g.type + ',' + g.x + ',' + g.y + ',' + g.ok + g.noRoad : '', l ? l.tool + ',' + l.tiles[0] + ',' + l.tiles[l.tiles.length - 1] + ',' + l.tiles.length + ',' + l.steps.length : '', v.asks ? v.asks.key : ''].join();
  }
  // view: { tool, hover {x,y}, mark: the building under the mouse or in the Bulldozer's way, ghost {type, x, y, ok, b: the building being moved}, line {tool, tiles, steps}, smoked: the houses in the smoke of a factory's ghost, bare { list: the buildings no fire station would come to }, selected, overlay, asks {key, list of [building, face]} }
  // Draws the map when it would look different from what is on the canvas; returns false when there was nothing to do.
  function draw(view) {
    const now = performance.now();
    const key = city ? viewKey(view) : 'none';
    if (layers && !waiting && key === drawnKey) {
      if (run.time === drawnTime) { if (city && (!over || over.todo.length)) paintOverview(); return false; }
      if (now - drawnAt < CALM_FRAME && !run.cars.length && !run.trucks.length && !Scene.sky.length && !city.flood && !city.buildings.some((b) => b.fire)) return false;
    }
    // The frame in which a month ended has had enough to do: the map follows in the next one. When it is late already, all
    // of the picture does (one more frame of the last one is seen by nobody). The same where the city has changed and
    // working that out took long (a flood that damages a street), but not twice in a row
    const start = document.timeline.currentTime, busy = now - start > LATE_MS;
    const late = !!layers && city === drawnCity && (city.month !== drawnMonth || run.rev !== drawnRev && busy && !wasLate);
    if (city) drawnMonth = city.month;
    drawnRev = run.rev; wasLate = late;
    if (late && busy) { waiting = true; return false; }
    drawnKey = key; drawnTime = run.time; drawnAt = now;
    signCount = 0;
    waiting = false;
    hold = ++clock;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!city) { c.fillStyle = SKY; c.fillRect(0, 0, cv.width, cv.height); return true; }
    const k = dpr * cam.zoom, tx = Math.round((W / 2 - cam.x * cam.zoom) * dpr), ty = Math.round((H / 2 - cam.y * cam.zoom) * dpr);
    screen.k = k; screen.tx = tx; screen.ty = ty;
    view0.x0 = -tx / k; view0.y0 = -ty / k; view0.x1 = (cv.width - tx) / k; view0.y1 = (cv.height - ty) / k;
    if (city !== drawnCity) { layers = over = null; drawnCity = city; }      // another city: nothing of the last one may show
    if (syncLayers(k, tx, ty, !!view.tool, !late) || late) waiting = true;
    const t0 = performance.now();
    if (!late && paintLayers(start)) waiting = true;
    const painted = performance.now() - t0;
    copyLayer(layers.ground.img, k, tx, ty);
    c.setTransform(k, 0, 0, k, tx, ty);
    drawWaves();

    if (view.selected) {
      const d = def(view.selected);
      drawReach(d, view.selected.x, view.selected.y);
      outline(view.selected.x, view.selected.y, d.w, d.h, '#ffeb3b', 2.5);
    }
    // where the tool in the hand does well: the shore for a harbour, a university's reach for an office, how happy a house would be
    const tint = tintOf(view.ghost ? view.ghost.type : view.tool);
    if (tint !== tintNow) { tintNow = tint; tintPaths = (tint || []).map((tiles) => { const p = new Path2D(); for (const [x, y] of tiles) diamond(p, x, y); return p; }); }
    tintPaths.forEach((p, k) => { c.fillStyle = TINTS[k]; c.fill(p); });
    if (view.ghost) {
      const from = view.ghost.b, d = from ? def(from) : BUILDINGS[view.ghost.type];
      if (from) outline(from.x, from.y, d.w, d.h, '#ffeb3b', 2.5);
      drawReach(d, view.ghost.x, view.ghost.y);
      const tiles = [];
      for (let y = view.ghost.y; y < view.ghost.y + d.h; y++) for (let x = view.ghost.x; x < view.ghost.x + d.w; x++) tiles.push([x, y]);
      fillTiles(tiles, view.ghost.noRoad ? 'rgba(255,150,0,0.6)' : view.ghost.ok ? 'rgba(80,220,100,0.45)' : 'rgba(240,70,60,0.5)');
    }
    if (view.line) {
      const okSet = new Set(view.line.steps.map((s) => s.x + ',' + s.y));
      fillTiles(view.line.tiles.filter(([x, y]) => okSet.has(x + ',' + y)), view.line.tool === 'bulldoze' ? 'rgba(255,120,60,0.55)' : 'rgba(80,220,100,0.5)');
      fillTiles(view.line.tiles.filter(([x, y]) => !okSet.has(x + ',' + y)), 'rgba(0,0,0,0.15)');
    }
    if (view.hover && !view.ghost && !view.line) outline(view.hover.x, view.hover.y, 1, 1, view.tool === 'bulldoze' ? '#ff7043' : 'rgba(255,255,255,0.8)', 1.5);

    c.setTransform(1, 0, 0, 1, 0, 0);
    copyLayer(layers.objects.img, k, tx, ty);
    c.setTransform(k, 0, 0, k, tx, ty);
    if (view.selected) drawLit(view.selected, 'open');
    if (view.mark && view.mark !== view.selected) drawLit(view.mark, view.tool === 'bulldoze' ? 'bulldoze' : 'hand');
    drawMovers();
    drawSky();
    if (view.bare) drawBare(view.bare.list);
    drawIcons(view);
    if (view.smoked) drawSmoked(view.smoked);
    if (view.held) drawAbout(view.held, '🏡', '#8bc34a');
    if (cheers) drawCheers(now);
    if (view.ghost) {
      const g = view.ghost;
      c.globalAlpha = g.ok ? 0.9 : 0.5;
      drawSprite(c, g.type === 'worldFair' ? fairWhole(g.b ? hallsOf(g.b) : FAIR_PLACES) : g.type === 'station' ? ghostStation() : g.b ? buildingSprite(g.type, g.b.level, g.b.variant, false, g.b.up, g.b.closed) : buildingSprite(g.type, 1, g.type === 'beach' ? beachLook(g.x, g.y) : 0, false), g.x, g.y);
      c.globalAlpha = 1;
      // its lot, over everything: seen also between towers
      const d = g.b ? def(g.b) : BUILDINGS[g.type];
      outline(g.x, g.y, d.w, d.h, g.noRoad ? '#ffa726' : g.ok ? '#69f07f' : '#ff5a4a', 2.5);
      if (view.gone) drawAbout(view.gone, '🚜', '#e53935');
    }
    restMs += (performance.now() - now - painted - restMs) * 0.1;
    return true;
  }

  // ---------- the toolbar's pictures ----------
  function toolIcon(tool, size) {
    const img = document.createElement('canvas');
    const r = Math.min(window.devicePixelRatio || 1, 3);
    img.width = img.height = Math.round(size * r);
    const g = img.getContext('2d');
    if (tool === 'bulldoze') {
      const s = img.width * 0.8;
      Icons.image('🚜', null, (im) => g.drawImage(im, (img.width - s) / 2, (img.height - s) / 2, s, s));
      return img;
    }
    let w = 1, h = 1, height = 14;
    if (tool === 'trees') height = SPRITE_HEIGHT.sapling;
    else if (tool !== 'road') { const d = BUILDINGS[tool]; w = d.w; h = d.h; height = spriteHeight(tool === 'worldFair' ? 'worldFairFull' : tool, tool === 'house' ? 2 : 0); }
    const bw = (w + h) * TILE_HW, bh = (w + h) * TILE_HH + height;
    const s = img.width * 0.92 / Math.max(bw, bh);
    g.setTransform(s, 0, 0, s, (img.width - bw * s) / 2 + h * TILE_HW * s, (img.height - bh * s) / 2 + height * s);
    if (tool === 'road') {
      const p = new Path2D(); diamond(p, 0, 0);
      g.fillStyle = ROAD; g.fill(p);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(...P(0, 0.5)); g.lineTo(...P(1, 0.5)); g.stroke();
    } else if (tool === 'trees') drawSapling(g, 0);
    else {
      drawBuildingSprite(g, tool === 'worldFair' ? 'worldFairFull' : tool, tool === 'house' ? 2 : 0, 0, w, h);
    }
    return img;
  }

  window.addEventListener('resize', resize);
  // the browser may drop the pictures of a page left in the background for long
  cv.addEventListener('contextrestored', invalidate);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) invalidate(); });
  resize();
  // the screen point of a map point (for the price tip next to a ghost)
  function mapToScreen(u, v, z = 0) { const [X, Y] = P(u, v, z); return toScreen(X, Y); }

  return { cam, resize, draw, cheer, tileAt, toWorld, paintedAt, signAt, screenToMap, mapToScreen, panBy, zoomAt, centerOn, toolIcon, hallPicture, trainPicture, get width() { return W; }, get height() { return H; } };
})();
