'use strict';

// Kingdoms of Life — the camera over the adventure map: a point of the world (CSS px at zoom 1, a tile is TILE_PX) at
// the screen's centre, and a zoom. Pans by finger, mouse or arrow keys, zooms by pinch or wheel around the pointer,
// stays over the map (a margin of CAM_MARGIN tiles), glides to a Leader. Screen coordinates are CSS px of the canvas.
// Used by render/adventure.js (drawing) and game.js (gestures, centring on the Leader).

const CAM_MARGIN = 1.5;      // tiles the camera may show past the map's edge (visual only)
const CAM_TOP_PX = 48;       // the HUD's height: the camera centres a Leader in the free part below it
const CAM_BOTTOM_PX = 64;    // the bottom panels' height: the map's bottom edge can scroll above them

const Camera = {
  x: 0, y: 0, zoom: 1, W: 1, H: 1, glide: null,

  tilePx() { return TILE_PX * this.zoom; },
  // the screen point of a tile coordinate (fractional: the centre of tile (x, y) is x + 0.5, y + 0.5)
  toScreen(tx, ty) {
    return { x: (tx * TILE_PX - this.x) * this.zoom + this.W / 2, y: (ty * TILE_PX - this.y) * this.zoom + this.H / 2 };
  },
  // the tile under a screen point
  toTile(sx, sy) {
    const wx = (sx - this.W / 2) / this.zoom + this.x, wy = (sy - this.H / 2) / this.zoom + this.y;
    return { x: Math.floor(wx / TILE_PX), y: Math.floor(wy / TILE_PX) };
  },
  setSize(w, h) { this.W = w; this.H = h; this.clamp(); },
  pan(dx, dy) { this.glide = null; this.x -= dx / this.zoom; this.y -= dy / this.zoom; this.clamp(); },
  zoomAt(f, sx, sy) {
    this.glide = null;
    const z = clamp(this.zoom * f, ZOOM_MIN, ZOOM_MAX);
    const wx = (sx - this.W / 2) / this.zoom + this.x, wy = (sy - this.H / 2) / this.zoom + this.y;
    this.zoom = z;
    this.x = wx - (sx - this.W / 2) / z;
    this.y = wy - (sy - this.H / 2) / z;
    this.clamp();
  },
  // keeps the view over the map: a map smaller than the screen stays centred
  clamp() {
    if (!G) return;
    const mw = G.map.w * TILE_PX, mh = G.map.h * TILE_PX, m = CAM_MARGIN * TILE_PX;
    const hw = this.W / 2 / this.zoom, hh = this.H / 2 / this.zoom, top = CAM_TOP_PX / this.zoom;
    this.x = mw + 2 * m <= hw * 2 ? mw / 2 : clamp(this.x, hw - m, mw - hw + m);
    const bot = CAM_BOTTOM_PX / this.zoom;
    this.y = mh + 2 * m <= hh * 2 - top - bot ? mh / 2 - top / 2 + bot / 2 : clamp(this.y, hh - m - top, mh - hh + m + bot);
  },
  // the world point that puts tile (tx, ty) in the free part of the screen
  targetFor(tx, ty) { return { x: (tx + 0.5) * TILE_PX, y: (ty + 0.5) * TILE_PX - CAM_TOP_PX / 2 / this.zoom }; },
  centerOn(tx, ty, glide) {
    const t = this.targetFor(tx, ty);
    if (!glide) { this.x = t.x; this.y = t.y; this.glide = null; this.clamp(); return; }
    this.glide = { fx: this.x, fy: this.y, tx: t.x, ty: t.y, t0: performance.now() };
  },
  // is the tile well inside the screen (not under the HUD or near an edge)
  inView(tx, ty, marginTiles = 1.5) {
    const p = this.toScreen(tx + 0.5, ty + 0.5), m = marginTiles * this.tilePx();
    return p.x > m && p.x < this.W - m && p.y > CAM_TOP_PX + m * 0.6 && p.y < this.H - m - CAM_BOTTOM_PX * 0.5;
  },
  // advances a glide; true while it is moving
  update(now) {
    if (!this.glide) return false;
    const g = this.glide, t = clamp((now - g.t0) / CAMERA_GLIDE_MS, 0, 1), e = smoothstep(t);
    this.x = lerp(g.fx, g.tx, e); this.y = lerp(g.fy, g.ty, e);
    this.clamp();
    if (t >= 1) this.glide = null;
    return !!this.glide;
  }
};
