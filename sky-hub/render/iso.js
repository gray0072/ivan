'use strict';

// Sky Hub — the isometric view (spec/contracts.md § 2): the canvas and its devicePixelRatio, the camera (pan, zoom,
// its limits: the whole map zoomed out, a stand up close), screen ↔ map point, the zoom steps, and the cache of drawn
// images ("sprites") per look and zoom step, with a time budget so a zoom change never redraws every look in one
// frame (a look not drawn yet at this step is shown from another step, scaled, until its turn comes). Session 4: a look
// may name the look it replaces (`alias`: the same building without its snow), shown while the new one waits its turn.
// Used by render/ground.js, render/airport.js, render/map.js, ui/ (the ghost's tip, the build bar's pictures) and game.js.

const Iso = (() => {
  // the main canvas and its context: replaced by a new element when the browser has taken the old one's context for good
  // (round 6 · group 4, see "the main canvas" below), so they are `let` and handed out through getters
  let cv = document.getElementById('map');
  let c = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1, low = false;
  const cam = { x: 0, y: 0, zoom: ZOOM_START };

  // the map point (u, v, z px up) → world px at zoom 1
  function P(u, v, z) { return [(u - v) * TILE_HW, (u + v) * TILE_HH - (z || 0)]; }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, low ? 1 : isCoarsePointer ? DPR_MAX_PHONE : DPR_MAX);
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
  // The farthest zoom: the whole map's diamond fits the screen (ZOOM_FIT, as before round 5 · group 4, restored in round 6 ·
  // group 1: the bounding-square rule of group 4 stopped the zoom-out far too early and locked the camera to the centre).
  // The camera's centre may go to every point of the map, so each corner shows at any zoom, and beyond the map's edge by as
  // much as keeps the whole screen inside the surroundings (SURROUND_TILES wide, render/surround.js; the screen's rectangle
  // reaches `reach1 / zoom` tiles from its centre along u and v); further out the haze the landscape fades into fills the
  // screen, so a zoom-out is never refused for where the camera is — the camera moves instead (clampCam after every zoom).
  const reach1 = () => (W / 2 / TILE_HW + H / 2 / TILE_HH) / 2;      // at zoom 1
  function zoomMin() {
    const ww = (mapW() + mapH()) * TILE_HW, wh = (mapW() + mapH()) * TILE_HH;
    return Math.min(ZOOM_MAX, Math.min(W / ww, H / wh) * ZOOM_FIT);
  }
  function clampCam() {
    cam.zoom = clamp(cam.zoom, zoomMin(), ZOOM_MAX);
    const m = screenToMap(W / 2, H / 2), r = reach1() / cam.zoom, M = SURROUND_TILES;
    const lim = (v, n) => clamp(v, Math.min(0, -M + r), Math.max(n, n + M - r));
    const u = lim(m.u, mapW()), v = lim(m.v, mapH());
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
  // (ox, oy): w × h tiles, `height` px above the ground. The newest entries stay; the oldest go past the cache's size.
  // (playtest round 5, group 1 — on a phone, after a long play, the buildings stopped being drawn when zoomed in:
  // every look dropped from here, from render/ground.js' chunks and from render/traffic.js was left to the garbage
  // collector, which gives a canvas's pixels back late; hundreds of big canvases made and dropped by zooming, the
  // seasons, the night and the construction stages came to more than the phone allows for canvases in all, and then a
  // new canvas had no context or lost it, or came out blank — and a blank look stayed in the cache. Now: a dropped
  // canvas is released at once (release), the caches are smaller on a phone (cacheBytes), a look used in this frame is
  // never dropped by this frame's own new looks, and a canvas without a context, a lost context, a hidden page for
  // CACHE_FLUSH_HIDDEN_S and the page coming back empty every cache (flushCaches) so everything is drawn again.)
  const sprites = new Map();          // key@step → { img, ox, oy, s, px, used, alias }
  const latest = new Map();           // key → the last entry made at any step (shown scaled while the right one waits)
  let pixels = 0, budgetEnd = 0, frameNo = 0, pressure = 0, nextProbe = 0, madeAt = -1;
  const stats = { made: 0, dropped: 0, flushed: 0, failed: 0, replaced: 0 };
  const flushers = [];                // the other caches (the ground's chunks, the traffic's looks): functions that empty them
  // a canvas's pixels are given back now, not at the next garbage collection (a released canvas must never be drawn)
  function release(cv) { if (cv) { try { cv.width = 0; cv.height = 0; } catch (e) { /* nothing to release */ } } }
  const usable = (img) => !!img && img.width > 0 && img.height > 0;
  // the megapixels a cache may keep: a phone's is smaller (the device limits all canvases together)
  // (a probe that failed — see probe() — halves it, again at the second failure)
  const cacheMpx = (desktop, phone) => (isCoarsePointer ? phone : desktop) * 1e6 / (1 + pressure);
  const maxScale = (base, phone) => { const b = isCoarsePointer && phone ? phone : base; return pressure ? b * 0.67 : b; };
  // a new canvas of w × h px with its 2D context, or null when the device refuses (it is released again)
  function newCanvas(w, h) {
    const img = document.createElement('canvas');
    img.width = Math.max(1, Math.ceil(w));
    img.height = Math.max(1, Math.ceil(h));
    const g = img.getContext('2d');
    if (!g || !usable(img)) { release(img); stats.failed++; return null; }
    img.addEventListener('contextlost', (e) => { e.preventDefault(); flushCaches('contextlost'); });
    img.addEventListener('contextrestored', () => flushCaches('contextrestored'));
    return { img, g };
  }
  // every cached drawing is dropped and released: the next frame draws what it needs again
  function flushCaches(why) {
    stats.flushed++;
    for (const e of sprites.values()) release(e.img);
    sprites.clear(); latest.clear(); pixels = 0;
    for (const fn of flushers) fn();
    if (why && typeof console !== 'undefined') console.info('Sky Hub: drawing caches emptied (' + why + ')');
  }
  function onFlush(fn) { flushers.push(fn); }
  function frameStart() {
    frameNo++;
    const now = performance.now();
    budgetEnd = now + BAKE_MS;
    if (mainLostAt && now - mainLostAt > CANVAS_DEAD_MS) { mainLostAt = 0; if (!mainAlive()) replaceMain('context lost and not restored'); }
    if (now > nextProbe) {
      nextProbe = now + CACHE_PROBE_S * 1000;
      if (c.isContextLost && c.isContextLost()) replaceMain('context lost');
      probe();
    }
  }
  // a canary: a big canvas (the size of the biggest look) is made, painted and read back; when the device cannot do that
  // the caches are emptied and kept smaller (the buildings are drawn again at once, a little coarser)
  function probe() {
    let ok = false;
    const t = newCanvas(1024, 1024);
    if (t) {
      try { t.g.fillStyle = '#f00'; t.g.fillRect(0, 0, 1024, 1024); ok = t.g.getImageData(1000, 1000, 1, 1).data[3] === 255; } catch (e) { ok = false; }
      release(t.img);
    }
    if (!ok) { pressure = Math.min(pressure + 1, 2); flushCaches('a big canvas fails'); }
  }
  function overBudget() { return performance.now() > budgetEnd; }
  function drop(k0, e0) {
    sprites.delete(k0);
    pixels -= e0.px;
    stats.dropped++;
    const base = e0.alias || k0.slice(0, k0.lastIndexOf('@'));
    if (latest.get(base) === e0) latest.delete(base);
    release(e0.img);
  }
  function make(key, s, w, h, height, draw, alias) {
    const pad = 6;
    const ox = h * TILE_HW + pad, oy = height + pad;
    const pw = (w + h) * TILE_HW + pad * 2, ph = (w + h) * TILE_HH + height + pad * 2;
    let cv = newCanvas(pw * s, ph * s);
    if (!cv) { flushCaches('no canvas'); cv = newCanvas(pw * s, ph * s); }
    if (!cv) return { img: null, ox, oy, s, px: 0, used: frameNo };       // the device has no room: nothing is drawn, nothing is kept
    const { img, g } = cv;
    g.setTransform(s, 0, 0, s, ox * s, oy * s);
    try { draw(g); } catch (e) { if (!make.warned) { make.warned = true; console.warn('Sky Hub: a drawing failed: ' + key + ' ' + (e && e.message)); } }
    const ent = { img, ox, oy, s, px: img.width * img.height, used: frameNo, alias: alias || null };
    const full = key + '@' + s;
    sprites.set(full, ent);
    latest.set(alias || key, ent);
    pixels += ent.px;
    stats.made++;
    // the oldest go first, but never a look drawn in this very frame (a frame that needs more than the cache holds
    // would otherwise make every look again, every frame): the cache is over its size until the frame is over
    const cap = cacheMpx(SPRITE_CACHE_MPX, SPRITE_CACHE_MPX_PHONE);
    while (pixels > cap && sprites.size > 1) {
      const [k0, e0] = sprites.entries().next().value;
      if (e0.used === frameNo) break;
      drop(k0, e0);
    }
    return ent;
  }
  // the look for this zoom: made now if there is time (or nothing else to show), else another step's (or the alias's)
  function sprite(key, w, h, height, draw, sOverride, alias) {
    const s = sOverride || Math.min(maxScale(SPRITE_MAX_SCALE, SPRITE_MAX_SCALE_PHONE), step(scale(), 4));
    const full = key + '@' + s;
    const e = sprites.get(full);
    if (e) { sprites.delete(full); e.used = frameNo; sprites.set(full, e); return e; }
    const old = latest.get(alias || key);
    // (round 9 · 53) at least one look a frame is made even when the chunks took the budget: after a zoom jump the buildings stayed blurry 2–4 s
    if (old && overBudget() && madeAt === frameNo) { old.used = frameNo; return old; }
    madeAt = frameNo;
    return make(key, s, w, h, height, draw, alias);
  }
  // draws a sprite with its footprint's top corner at the map point (u, v)
  function drawSprite(g, e, u, v, alpha) {
    if (!e || !usable(e.img)) return;
    const [x, y] = P(u, v);
    if (alpha !== undefined) g.globalAlpha = alpha;
    g.drawImage(e.img, x - e.ox, y - e.oy, e.img.width / e.s, e.img.height / e.s);
    if (alpha !== undefined) g.globalAlpha = 1;
  }
  function clearSprites() { for (const e of sprites.values()) release(e.img); sprites.clear(); latest.clear(); pixels = 0; }
  // ---------- the main canvas, the page hidden and shown (round 6 · group 4) ----------
  // The owner's phone: after four or five switches to another app and back the picture went grey with a sad face, the
  // menus and buttons (the DOM) still fine. The map's canvas had lost its context (the phone gives the GPU memory of a hidden page
  // back and, when memory is short, does not hand it out again), and a lost canvas stays grey for good unless the page makes
  // a new one. Headless Chrome cannot do that, so this is a hypothesis; what is done about it (SPEC.md › Playtest round 6 · group 4):
  //   · the page hidden (or frozen): on a phone every cache is released at once — the big canvases are what the phone takes
  //     back first, and a page that holds less is not the one it takes them from — the audio is paused (game.js);
  //   · the page shown: the main canvas gets its size again (a new backing store) and is tested — the context's own word
  //     (isContextLost) and a pixel painted and read back; a dead one is replaced by a new <canvas> in the same place
  //     (onCanvas: render/map.js takes the new context, core/input.js binds the new element), the caches fill again as the
  //     frames need them; the loop is started again (game.js);
  //   · a `contextlost` of the main canvas that is not restored within CANVAS_DEAD_MS replaces it as well, and every
  //     CACHE_PROBE_S the frame loop looks at it once more (a context lost without an event).
  const canvasListeners = [];
  let mainLostAt = 0;
  function bindMain() {
    cv.addEventListener('contextlost', (e) => { e.preventDefault(); mainLostAt = performance.now(); flushCaches('map canvas lost'); });
    cv.addEventListener('contextrestored', () => { mainLostAt = 0; resize(); flushCaches('map canvas restored'); });
  }
  // is the main canvas drawable? (the context's own word, then a pixel painted and read back)
  function mainAlive() {
    try {
      if (!cv.width || !cv.height) return false;
      if (c.isContextLost && c.isContextLost()) return false;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#010203'; c.fillRect(0, 0, 1, 1);
      const d = c.getImageData(0, 0, 1, 1).data;
      return d[0] === 1 && d[1] === 2 && d[2] === 3;
    } catch (e) { return false; }
  }
  // a new <canvas> in the old one's place (same id, class and style); everything that holds the element or its context is told
  function replaceMain(why) {
    const old = cv, n = document.createElement('canvas');
    n.id = old.id; n.className = old.className;
    if (old.parentNode) old.parentNode.replaceChild(n, old); else document.body.insertBefore(n, document.body.firstChild);
    try { old.width = 0; old.height = 0; } catch (e) { /* gone already */ }
    cv = n;
    c = n.getContext('2d', { alpha: false });
    mainLostAt = 0; stats.replaced++;
    bindMain();
    resize();
    for (const fn of canvasListeners) fn(cv);
    if (typeof console !== 'undefined') console.info('Sky Hub: the map canvas was replaced (' + why + ')');
  }
  function onCanvas(fn) { canvasListeners.push(fn); }
  let hiddenAt = 0;
  // the page is hidden or frozen (every event may come more than once)
  function pageHidden() {
    if (!hiddenAt) hiddenAt = performance.now();
    if (isCoarsePointer) flushCaches('page hidden');
  }
  // the page is shown or resumed: the canvas is made good again and every cache that may have lost its memory is emptied
  function pageShown() {
    const away = hiddenAt ? performance.now() - hiddenAt : 0;
    hiddenAt = 0;
    if (away > CACHE_FLUSH_HIDDEN_S * 1000 && !isCoarsePointer) flushCaches('page was hidden');
    resize();
    if (!mainAlive()) replaceMain('dead after the page was hidden');
  }
  bindMain();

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
    get cv() { return cv; }, get c() { return c; }, onCanvas, pageHidden, pageShown, mainAlive, replaceMain, cam, P, resize, setLow, toWorld, toScreen, screenToMap, tileAt, mapToScreen, zoomMin, clampCam, panBy, zoomAt,
    centerOn, scale, step, worldTransform, visibleRange, onScreen, frameStart, overBudget, sprite, drawSprite, clearSprites,
    release, usable, newCanvas, cacheMpx, maxScale, flushCaches, onFlush, stats,
    get frame() { return frameNo; }, get cachePixels() { return pixels; }, get cacheCount() { return sprites.size; },
    diamond, quad,
    get W() { return W; }, get H() { return H; }, get dpr() { return dpr; }, get low() { return low; }
  };
})();
