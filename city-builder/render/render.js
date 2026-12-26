'use strict';

// City Builder — the map on the canvas: the isometric camera (pan, zoom, screen ↔ tile), the ground
// (grass, sand, water, roads, bridges, the flood), the buildings, trees and vehicles back to front,
// and on top the fires, smoke, planes, icons and the ghost of what is being placed.
// What stands still (render/scene.js) is painted once into two pictures a little bigger than the screen,
// the ground and the objects, and only the parts that changed are painted again; a frame copies them and
// draws what moves. Buildings and trees are images of their own (render/sprites.js) per look and zoom step.
// Used by game.js (draw every frame, the camera) and ui/toolbar.js (the tool icons). How the caches work:
// SPEC.md › Performance.

const Renderer = (() => {
  const cv = document.getElementById('game');
  const c = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1;
  const cam = { x: 0, y: MAP_SIZE * TILE_HH, zoom: ZOOM_START };
  const cache = new Map();   // the images of render/sprites.js: buildings, trees, cars, icons
  let layers = null;         // the two painted pictures: see "the painted layers"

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
  function invalidate() { layers = null; cache.clear(); for (const o of Scene.list) o.image = null; }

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
  // one image per look and zoom step (2^(1/4) apart), so a sprite stays sharp at every zoom. The step follows
  // spriteK (device px per world px), which stays behind the camera while the zoom is changing: see syncLayers
  let spriteK = 1, spriteStep = 1;
  function setSpriteK(k) { spriteK = k; spriteStep = Math.pow(2, Math.round(Math.log2(k) * 4) / 4); }
  function sprite(key, w, h, height, draw) {
    const s = spriteStep;
    const full = key + '@' + s;
    let e = cache.get(full);
    if (!e) {
      if (cache.size > 700) cache.clear();
      const pad = 6;
      const ox = h * TILE_HW + pad, oy = height + pad;
      const pw = (w + h) * TILE_HW + pad * 2, ph = (w + h) * TILE_HH + height + pad * 2;
      const img = document.createElement('canvas');
      img.width = Math.ceil(pw * s);
      img.height = Math.ceil(ph * s);
      const g = img.getContext('2d');
      g.setTransform(s, 0, 0, s, ox * s, oy * s);
      draw(g);
      e = { img, ox, oy, s };
      cache.set(full, e);
    }
    return e;
  }
  function drawSprite(g, e, u, v) {
    g.drawImage(e.img, (u - v) * TILE_HW - e.ox, (u + v) * TILE_HH - e.oy, e.img.width / e.s, e.img.height / e.s);
  }
  function buildingSprite(type, level, variant, ruin, up, closed) {
    const d = BUILDINGS[type];
    const look = ruin ? 'ruins' : up ? type + (up + 1) : type;
    const n = SPRITE_VARIANTS[look] || 1;
    const lv = look === 'house' ? level : 0;
    return sprite(look + ':' + lv + ':' + (variant % n) + ':' + d.w + 'x' + d.h + (closed ? ':closed' : ''), d.w, d.h, spriteHeight(look, lv),
      (g) => { drawBuildingSprite(g, look, lv, variant % n, d.w, d.h); if (closed) drawClosed(g, d.w, d.h); });
  }
  // over a building that is closed: grey, and a no-entry board in front of it
  function drawClosed(g, w, h) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(128,134,142,0.62)';
    g.fillRect(-4000, -4000, 8000, 8000);
    g.globalCompositeOperation = 'source-over';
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
    drawBoard(g);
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

  // the image of an object that stands still, kept with it (a new look makes a new object, render/scene.js)
  function objectSprite(o) {
    if (o.image && o.image.s === spriteStep) return o.image;
    const b = o.b, k = o.variant;
    return o.image = b ? buildingSprite(b.type, b.level, b.variant, b.ruin, b.up, o.closed) : sprite('forest:' + k, 1, 1, SPRITE_HEIGHT.forest, (q) => drawForest(q, k));
  }
  // a forest tile, or a building with what lies on it
  function drawObject(g, o) {
    const b = o.b;
    drawSprite(g, objectSprite(o), o.x, o.y);
    if (!b) return;
    // the helicopter waits on its pad while it is not out at a fire
    if (o.heli) drawHeli(g, b.x + HELI_PAD.u, b.y + HELI_PAD.v, HELI_PAD.z, 1, -0.6, 0, false);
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

  // ---------- the painted layers ----------
  // Two canvases with a margin of LAYER_MARGIN px round the screen: `ground` (no gaps) and `objects` (clear between
  // them), so that what is drawn on the ground (a reach, an outline, the ripples) comes between them. k: the scale
  // they were painted at (device px per world px), ox, oy: where the world's origin is in them (whole px, so a
  // copy moved by whole px stays exact).
  const LAYER_MARGIN = 96;       // CSS px: how far the map moves before the layers are moved after it
  const ZOOM_SETTLE = 140;       // ms after the last change of the zoom until the layers are painted at the new one
  function newLayer(w, h, alpha) {
    const img = document.createElement('canvas');
    img.width = w; img.height = h;
    return { img, g: img.getContext('2d', { alpha }) };
  }
  // paints a rectangle of the layers (layer px) again; which: 'both' or 'ground'
  function paint(x0, y0, x1, y1, which = 'both') {
    const L = layers;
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
      else for (const o of Scene.list) if (o.x1 > X0 && o.x0 < X1 && o.y1 > Y0 && o.y0 < Y1) drawObject(g, o);
      g.restore();
    }
  }
  // moves the layers so that the screen is in their middle, and paints the strips that come in
  function moveLayers(ox, oy) {
    const L = layers, dx = ox - L.ox, dy = oy - L.oy;
    L.ox = ox; L.oy = oy;
    if (Math.abs(dx) >= L.w || Math.abs(dy) >= L.h) { paint(0, 0, L.w, L.h); return; }
    for (const { g, img } of [L.ground, L.objects]) {
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'copy';
      g.drawImage(img, dx, dy);
      g.restore();
    }
    if (dx) paint(dx > 0 ? 0 : L.w + dx, 0, dx > 0 ? dx : L.w, L.h);
    if (dy) paint(dx > 0 ? dx : 0, dy > 0 ? 0 : L.h + dy, dx < 0 ? L.w + dx : L.w, dy > 0 ? dy : L.h);
  }
  // The layers brought up to date for the camera (k, and tx, ty: the world's origin on the screen, device px).
  // While the zoom is changing they are stretched, and painted again (with the images there are, a little soft)
  // only when they no longer cover the screen; true then: a sharp paint is still to come.
  function syncLayers(k, tx, ty, grid) {
    const now = performance.now();
    const m = Math.round(LAYER_MARGIN * dpr);
    let whole = false;
    if (!layers) {
      const w = cv.width + 2 * m, h = cv.height + 2 * m;
      layers = { w, h, k, ox: 0, oy: 0, grid, ground: newLayer(w, h, false), objects: newLayer(w, h, true), lastK: k, zoomAt: 0, soft: false };
      whole = true;
    }
    const L = layers;
    if (L.lastK !== k) { L.lastK = k; L.zoomAt = now; }
    const dirty = Scene.update();
    const r = k / L.k;
    const covered = tx - L.ox * r <= 0 && ty - L.oy * r <= 0 && tx + (L.w - L.ox) * r >= cv.width && ty + (L.h - L.oy) * r >= cv.height;
    const zooming = !whole && now - L.zoomAt < ZOOM_SETTLE;
    const stretched = r !== 1 && zooming && covered && r > 0.6 && r < 1.7;
    if (whole || (r !== 1 && !stretched) || (L.soft && !zooming)) {
      L.soft = zooming && k / spriteK > 0.4 && k / spriteK < 1.8;
      if (!L.soft) setSpriteK(k);
      L.k = k; L.ox = tx + m; L.oy = ty + m; L.grid = grid;
      paint(0, 0, L.w, L.h);
      return L.soft;
    }
    if (dirty) {
      const rects = [];
      let area = 0;
      for (const d of dirty) {
        const q = [Math.floor(d[0] * L.k + L.ox) - 1, Math.floor(d[1] * L.k + L.oy) - 1, Math.ceil(d[2] * L.k + L.ox) + 1, Math.ceil(d[3] * L.k + L.oy) + 1];
        if (q[2] <= 0 || q[3] <= 0 || q[0] >= L.w || q[1] >= L.h) continue;
        // joined to another part when the two overlap for the most
        const size = (a) => (a[2] - a[0]) * (a[3] - a[1]);
        const near = rects.find((a) => { const u = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])]; return size(u) < (size(a) + size(q)) * 1.1; });
        if (near) { area -= size(near); near[0] = Math.min(near[0], q[0]); near[1] = Math.min(near[1], q[1]); near[2] = Math.max(near[2], q[2]); near[3] = Math.max(near[3], q[3]); area += size(near); }
        else { rects.push(q); area += size(q); }
      }
      if (area > L.w * L.h * 0.5) paint(0, 0, L.w, L.h);
      else for (const q of rects) paint(...q);
    }
    if (L.grid !== grid) { L.grid = grid; paint(0, 0, L.w, L.h, 'ground'); }
    if (!stretched && !covered) moveLayers(tx + m, ty + m);
    return stretched || L.soft;
  }
  function copyLayer(img, k, tx, ty) {
    const L = layers, r = k / L.k;
    if (r === 1) c.drawImage(img, L.ox - tx, L.oy - ty, cv.width, cv.height, 0, 0, cv.width, cv.height);
    else c.drawImage(img, tx - L.ox * r, ty - L.oy * r, L.w * r, L.h * r);
  }

  // ---------- what moves among the objects: cars, fire trucks, flames ----------
  // draws again what stands in front of the tile (u, v), over a rectangle of the picture (world px) where something
  // has just been drawn; own: the object it belongs to (a burning building), left as it is
  function drawInFront(u, v, x0, y0, x1, y1, own) {
    for (const o of Scene.inFront(u, v, x0, y0, x1, y1)) {
      if (o.b && o.b === own) continue;
      const a0 = Math.max(x0, o.x0), b0 = Math.max(y0, o.y0), a1 = Math.min(x1, o.x1), b1 = Math.min(y1, o.y1);
      if (o.heli || o.wet || o.patch) {
        c.save(); c.beginPath(); c.rect(a0, b0, a1 - a0, b1 - b0); c.clip();
        drawObject(c, o);
        c.restore();
        continue;
      }
      const e = objectSprite(o);
      const X = (o.x - o.y) * TILE_HW - e.ox, Y = (o.x + o.y) * TILE_HH - e.oy;
      c.drawImage(e.img, (a0 - X) * e.s, (b0 - Y) * e.s, (a1 - a0) * e.s, (b1 - b0) * e.s, a0, b0, a1 - a0, b1 - b0);
    }
  }
  function inView(x0, y0, x1, y1) { return x1 > view0.x0 && x0 < view0.x1 && y1 > view0.y0 && y0 < view0.y1; }

  const movers = [];
  function drawMovers() {
    movers.length = 0;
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
    movers.sort((a, b) => a.s - b.s);
    for (const m of movers) {
      if (m.car) {
        // an image per colour and heading; it stands on the farthest tile it touches
        const { p, x, y } = m;
        drawSprite(c, sprite('car:' + m.car.color + p.dx + p.dy, 0.5, 0.5, 14, (g) => drawCar(g, 0.25, 0.25, p.dx, p.dy, m.car.color)), p.u - 0.25, p.v - 0.25);
        drawInFront(Math.floor(p.u - 0.15), Math.floor(p.v - 0.15), x - 12, y - 16, x + 12, y + 8);
      } else if (m.tr) {
        const { p, x, y, tr } = m;
        drawTruck(c, p.u, p.v, p.dx, p.dy, run.time);
        let r = [x - 16, y - 18, x + 16, y + 10];
        if (tr.state === 'work') r = spray(p, tr.target, r);
        drawInFront(Math.floor(p.u - 0.2), Math.floor(p.v - 0.2), ...r);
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

  // a sign in its white circle, an image per sign, ring and size, set on whole device pixels
  function icon(b, text, ring) {
    const d = def(b);
    const x = (b.x - b.y + (d.w - d.h) / 2) * TILE_HW, y = (b.x + b.y + (d.w + d.h) / 2) * TILE_HH - Scene.heightOf(b) - 14;
    const s = Math.round(clamp(16 / cam.zoom, 10, 40) * cam.zoom * dpr), r = Math.ceil(s * 0.85) + 1;
    if (!inView(x - r / screen.k, y - r / screen.k, x + r / screen.k, y + r / screen.k)) return;
    const key = 'icon:' + text + ring + s;
    let e = cache.get(key);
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
      if (ready) cache.set(key, e); else waiting = true;   // the sign's drawing is still loading: again next frame
    }
    c.drawImage(e.img, Math.round(x * screen.k + screen.tx) - r, Math.round(y * screen.k + screen.ty) - r);
  }
  function drawIcons(view) {
    if (!Scene.marked.length && !Scene.full.length && !view.overlay) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of Scene.marked) {
      if (b.fire) continue;
      if (!b.connected && b.type !== 'park') icon(b, '🚧', '#e53935');
      else if (b.damaged) icon(b, '🔧', '#fb8c00');
      else if (!view.overlay) icon(b, '☹️', '#e53935');      // nobody moves in: the same face as the overlay's
    }
    if (view.overlay) for (const b of Scene.houses) {
      if (b.ruin || b.fire || b.damaged || !b.connected) continue;
      const h = b.happy;
      icon(b, h >= 70 ? '😀' : h >= 50 ? '🙂' : h >= MOVE_IN_HAPPINESS ? '😐' : '☹️', h >= 70 ? '#43a047' : h >= 50 ? '#9ccc65' : h >= MOVE_IN_HAPPINESS ? '#fdd835' : '#e53935');
    }
    // a service with far more visitors than places: also with the faces, it is why they are sad
    for (const b of Scene.full) if (!b.fire && !b.damaged && !b.ruin) icon(b, '👥', '#fb8c00');
    c.setTransform(screen.k, 0, 0, screen.k, screen.tx, screen.ty);
  }

  // ---------- a frame ----------
  const screen = { k: 1, tx: 0, ty: 0 };                // world px → device px of the screen
  const view0 = { x0: 0, y0: 0, x1: 0, y1: 0 };         // the part of the world on the screen, world px
  const CALM_FRAME = 45;                                // ms between frames when only the water's ripples move
  let drawnKey = '', drawnTime = -1, drawnAt = 0;       // what the canvas shows now
  let waiting = false;                                  // the next frame must be drawn whatever else (an icon loading, a zoom going on)

  // everything the picture depends on but the time: equal keys give equal pictures
  function viewKey(v) {
    const g = v.ghost, l = v.line, h = v.hover;
    return [cam.x, cam.y, cam.zoom, cv.width, cv.height, run.rev, v.tool, v.overlay, v.selected ? v.selected.id : '', h ? h.x + ',' + h.y : '',
      g ? (g.b ? g.b.id : '') + g.type + ',' + g.x + ',' + g.y + ',' + g.ok : '', l ? l.tool + ',' + l.tiles[0] + ',' + l.tiles[l.tiles.length - 1] + ',' + l.tiles.length + ',' + l.steps.length : ''].join();
  }
  // view: { tool, hover {x,y}, ghost {type, x, y, ok, b: the building being moved}, line {tool, tiles, steps}, selected, overlay }
  // Draws the map when it would look different from what is on the canvas; returns false when there was nothing to do.
  function draw(view) {
    const now = performance.now();
    const key = city ? viewKey(view) : 'none';
    if (layers && !waiting && key === drawnKey) {
      if (run.time === drawnTime) return false;
      if (now - drawnAt < CALM_FRAME && !run.cars.length && !run.trucks.length && !Scene.sky.length && !city.flood && !city.buildings.some((b) => b.fire)) return false;
    }
    drawnKey = key; drawnTime = run.time; drawnAt = now;
    waiting = false;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!city) { c.fillStyle = SKY; c.fillRect(0, 0, cv.width, cv.height); return true; }
    const k = dpr * cam.zoom, tx = Math.round((W / 2 - cam.x * cam.zoom) * dpr), ty = Math.round((H / 2 - cam.y * cam.zoom) * dpr);
    screen.k = k; screen.tx = tx; screen.ty = ty;
    view0.x0 = -tx / k; view0.y0 = -ty / k; view0.x1 = (cv.width - tx) / k; view0.y1 = (cv.height - ty) / k;
    if (syncLayers(k, tx, ty, !!view.tool)) waiting = true;
    copyLayer(layers.ground.img, k, tx, ty);
    c.setTransform(k, 0, 0, k, tx, ty);
    drawWaves();

    if (view.selected) {
      const d = def(view.selected);
      drawReach(d, view.selected.x, view.selected.y);
      outline(view.selected.x, view.selected.y, d.w, d.h, '#ffeb3b', 2.5);
    }
    if (view.ghost) {
      const from = view.ghost.b, d = from ? def(from) : BUILDINGS[view.ghost.type];
      if (from) outline(from.x, from.y, d.w, d.h, '#ffeb3b', 2.5);
      drawReach(d, view.ghost.x, view.ghost.y);
      const tiles = [];
      for (let y = view.ghost.y; y < view.ghost.y + d.h; y++) for (let x = view.ghost.x; x < view.ghost.x + d.w; x++) tiles.push([x, y]);
      fillTiles(tiles, view.ghost.ok ? 'rgba(80,220,100,0.45)' : 'rgba(240,70,60,0.5)');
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
    drawMovers();
    drawSky();
    drawIcons(view);
    if (view.ghost) {
      const g = view.ghost;
      c.globalAlpha = g.ok ? 0.75 : 0.45;
      drawSprite(c, g.b ? buildingSprite(g.type, g.b.level, g.b.variant, false, g.b.up, g.b.closed) : buildingSprite(g.type, 1, 0, false), g.x, g.y);
      c.globalAlpha = 1;
    }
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
    if (tool !== 'road') { const d = BUILDINGS[tool]; w = d.w; h = d.h; height = spriteHeight(tool, tool === 'house' ? 2 : 0); }
    const bw = (w + h) * TILE_HW, bh = (w + h) * TILE_HH + height;
    const s = img.width * 0.92 / Math.max(bw, bh);
    g.setTransform(s, 0, 0, s, (img.width - bw * s) / 2 + h * TILE_HW * s, (img.height - bh * s) / 2 + height * s);
    if (tool === 'road') {
      const p = new Path2D(); diamond(p, 0, 0);
      g.fillStyle = ROAD; g.fill(p);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(...P(0, 0.5)); g.lineTo(...P(1, 0.5)); g.stroke();
    } else {
      drawBuildingSprite(g, tool, tool === 'house' ? 2 : 0, 0, w, h);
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

  return { cam, resize, draw, tileAt, screenToMap, mapToScreen, panBy, zoomAt, centerOn, toolIcon, get width() { return W; }, get height() { return H; } };
})();
