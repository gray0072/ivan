'use strict';

// Sky Hub — the isometric view (spec/contracts.md § 2): the canvas and its devicePixelRatio, the camera (pan, zoom,
// its limits: the whole map zoomed out, a stand up close), screen ↔ map point, the zoom steps, and the cache of drawn
// images ("sprites") per look and zoom step, with a time budget so a zoom change never redraws every look in one
// frame (a look not drawn yet at this step is shown from another step, scaled, until its turn comes). Session 4: a look
// may name the look it replaces (`alias`: the same building without its snow), shown while the new one waits its turn.
// Used by render/ground.js, render/airport.js, render/map.js, ui/ (the ghost's tip, the build bar's pictures) and game.js.

const Iso = (() => {
  const cv = document.getElementById('map');
  const c = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1, low = false;
  const cam = { x: 0, y: 0, zoom: ZOOM_START };

  // the map point (u, v, z px up) → world px at zoom 1
  function P(u, v, z) { return [(u - v) * TILE_HW, (u + v) * TILE_HH - (z || 0)]; }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, low ? 1 : 2.5);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    clampCam();
  }
  // a weak device: fewer pixels
  function setLow(on) { if (low !== on) { low = on; resize(); } }

  // ---------- the camera ----------
  function toWorld(sx, sy) { return [(sx - W / 2) / cam.zoom + cam.x, (sy - H / 2) / cam.zoom + cam.y]; }
  function toScreen(X, Y) { return [(X - cam.x) * cam.zoom + W / 2, (Y - cam.y) * cam.zoom + H / 2]; }
  function screenToMap(sx, sy) {
    const [X, Y] = toWorld(sx, sy);
    return { u: (X / TILE_HW + Y / TILE_HH) / 2, v: (Y / TILE_HH - X / TILE_HW) / 2 };
  }
  function tileAt(sx, sy) {
    if (!game) return null;
    const m = screenToMap(sx, sy);
    const x = Math.floor(m.u), y = Math.floor(m.v);
    return inMap(x, y) ? { x, y } : null;
  }
  function mapToScreen(u, v, z) { const [X, Y] = P(u, v, z); return toScreen(X, Y); }
  function mapW() { return game ? game.W : 120; }
  function mapH() { return game ? game.H : 120; }
  // the farthest zoom: the whole map's diamond fits the screen
  function zoomMin() {
    const ww = (mapW() + mapH()) * TILE_HW, wh = (mapW() + mapH()) * TILE_HH;
    return Math.min(ZOOM_MAX, Math.min(W / ww, H / wh) * ZOOM_FIT);
  }
  function clampCam() {
    cam.zoom = clamp(cam.zoom, zoomMin(), ZOOM_MAX);
    // the screen's centre stays over the map's diamond (a little beyond its corners)
    const m = screenToMap(W / 2, H / 2);
    const u = clamp(m.u, -2, mapW() + 2), v = clamp(m.v, -2, mapH() + 2);
    if (u !== m.u || v !== m.v) [cam.x, cam.y] = P(u, v);
  }
  function panBy(dx, dy) { cam.x -= dx / cam.zoom; cam.y -= dy / cam.zoom; clampCam(); }
  function zoomAt(f, sx, sy) {
    const [X, Y] = toWorld(sx, sy);
    cam.zoom = clamp(cam.zoom * f, zoomMin(), ZOOM_MAX);
    cam.x = X - (sx - W / 2) / cam.zoom;
    cam.y = Y - (sy - H / 2) / cam.zoom;
    clampCam();
  }
  function centerOn(u, v, zoom) {
    [cam.x, cam.y] = P(u, v);
    if (zoom) cam.zoom = zoom;
    clampCam();
  }
  // device px per world px now, and its step: 2^(k / steps)
  function scale() { return cam.zoom * dpr; }
  function step(s, steps) { return Math.pow(2, Math.round(Math.log2(s) * steps) / steps); }
  // sets the world transform on a context (the main canvas)
  function worldTransform(g) {
    const k = dpr * cam.zoom;
    g.setTransform(k, 0, 0, k, (W / 2 - cam.x * cam.zoom) * dpr, (H / 2 - cam.y * cam.zoom) * dpr);
  }
  // the tile range that can show on the screen, with `below` tiles more towards the bottom (tall things)
  function visibleRange(below) {
    const pts = [screenToMap(0, 0), screenToMap(W, 0), screenToMap(0, H), screenToMap(W, H)];
    const us = pts.map((p) => p.u), vs = pts.map((p) => p.v), b = below || 0;
    return {
      x0: clamp(Math.floor(Math.min(...us)) - 1, 0, mapW() - 1), x1: clamp(Math.ceil(Math.max(...us)) + b, 0, mapW() - 1),
      y0: clamp(Math.floor(Math.min(...vs)) - 1, 0, mapH() - 1), y1: clamp(Math.ceil(Math.max(...vs)) + b, 0, mapH() - 1)
    };
  }
  // is a world rectangle on the screen?
  function onScreen(X0, Y0, X1, Y1) {
    const [a, b] = toWorld(0, 0), [cx, d] = toWorld(W, H);
    return X1 >= a && X0 <= cx && Y1 >= b && Y0 <= d;
  }

  // ---------- the sprite cache ----------
  // A look is drawn once per zoom step (quarter octaves) into its own canvas with the footprint's top corner at
  // (ox, oy): w × h tiles, `height` px above the ground. The newest entries stay; the oldest go past SPRITE_CACHE_MPX.
  const sprites = new Map();          // key@step → { img, ox, oy, s, px }
  const latest = new Map();           // key → the last entry made at any step (shown scaled while the right one waits)
  let pixels = 0, budgetEnd = 0;
  function frameStart() { budgetEnd = performance.now() + BAKE_MS; }
  function overBudget() { return performance.now() > budgetEnd; }
  function make(key, s, w, h, height, draw, alias) {
    const pad = 6;
    const ox = h * TILE_HW + pad, oy = height + pad;
    const pw = (w + h) * TILE_HW + pad * 2, ph = (w + h) * TILE_HH + height + pad * 2;
    const img = document.createElement('canvas');
    img.width = Math.max(1, Math.ceil(pw * s));
    img.height = Math.max(1, Math.ceil(ph * s));
    const g = img.getContext('2d');
    g.setTransform(s, 0, 0, s, ox * s, oy * s);
    try { draw(g); } catch (e) { if (!make.warned) { make.warned = true; console.warn('Sky Hub: a drawing failed: ' + key + ' ' + (e && e.message)); } }
    const ent = { img, ox, oy, s, px: img.width * img.height };
    const full = key + '@' + s;
    sprites.set(full, ent);
    latest.set(alias || key, ent);
    pixels += ent.px;
    while (pixels > SPRITE_CACHE_MPX * 1e6 && sprites.size > 1) {
      const [k0, e0] = sprites.entries().next().value;
      sprites.delete(k0);
      pixels -= e0.px;
      const base = k0.slice(0, k0.lastIndexOf('@'));
      if (latest.get(base) === e0) latest.delete(base);
    }
    return ent;
  }
  // the look for this zoom: made now if there is time (or nothing else to show), else another step's (or the alias's)
  function sprite(key, w, h, height, draw, sOverride, alias) {
    const s = sOverride || Math.min(SPRITE_MAX_SCALE, step(scale(), 4));
    const full = key + '@' + s;
    const e = sprites.get(full);
    if (e) { sprites.delete(full); sprites.set(full, e); return e; }
    const old = latest.get(alias || key);
    if (old && overBudget()) return old;
    return make(key, s, w, h, height, draw, alias);
  }
  // draws a sprite with its footprint's top corner at the map point (u, v)
  function drawSprite(g, e, u, v, alpha) {
    const [x, y] = P(u, v);
    if (alpha !== undefined) g.globalAlpha = alpha;
    g.drawImage(e.img, x - e.ox, y - e.oy, e.img.width / e.s, e.img.height / e.s);
    if (alpha !== undefined) g.globalAlpha = 1;
  }
  function clearSprites() { sprites.clear(); latest.clear(); pixels = 0; }

  // a tile's diamond into a path (grown by `e` tiles on each side so neighbours overlap and no seam shows)
  function diamond(path, x, y, z, e) {
    z = z || 0; e = e || 0;
    const a = P(x - e, y - e, z), b = P(x + 1 + e, y - e, z), d = P(x + 1 + e, y + 1 + e, z), f = P(x - e, y + 1 + e, z);
    path.moveTo(a[0], a[1]); path.lineTo(b[0], b[1]); path.lineTo(d[0], d[1]); path.lineTo(f[0], f[1]); path.closePath();
  }
  // a quad of map points into a path
  function quad(path, pts, z) {
    pts.forEach((p, i) => { const q = P(p[0], p[1], z || 0); if (i) path.lineTo(q[0], q[1]); else path.moveTo(q[0], q[1]); });
    path.closePath();
  }

  window.addEventListener('resize', resize);
  resize();

  return {
    cv, c, cam, P, resize, setLow, toWorld, toScreen, screenToMap, tileAt, mapToScreen, zoomMin, clampCam, panBy, zoomAt,
    centerOn, scale, step, worldTransform, visibleRange, onScreen, frameStart, overBudget, sprite, drawSprite, clearSprites,
    diamond, quad,
    get W() { return W; }, get H() { return H; }, get dpr() { return dpr; }, get low() { return low; }
  };
})();
