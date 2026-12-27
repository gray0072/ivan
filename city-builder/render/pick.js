'use strict';

// City Builder — what is under the finger or the mouse: the building whose picture is there, not the one whose tile lies
// under it (a tower covers the tiles behind it). From the front to the back:
//   1. a sign over a building (Renderer.signAt: what the last frame drew) belongs to its building
//   2. the painted pixels of a building or a tree (Renderer.paintedAt); a tree in front hides what is behind it
//   3. where no picture is, the tile, as the tools that build see it
// Nothing here changes the city or draws. Used by game.js: a tap with no tool, the Bulldozer, what a mouse marks.
// Checked with real taps by tools/tap-check.js.

const Pick = (() => {
  // what a tap at the point (CSS px) means: { b: the building or null, x, y: the tile, sign: 'wish', 'full', 'road' (a road that leads nowhere) … or '' }, or null beyond the map
  function at(sx, sy) {
    if (!city) return null;
    const s = Renderer.signAt(sx, sy);
    if (s && s.kind === 'road') return { b: null, x: s.b.x, y: s.b.y, sign: s.kind };
    if (s && run.byId.has(s.b.id)) return { b: s.b, x: s.b.x, y: s.b.y, sign: s.kind };
    const [X, Y] = Renderer.toWorld(sx, sy), list = Scene.list;
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      if (X < o.x0 || X > o.x1 || Y < o.y0 || Y > o.y1) continue;
      if (o.b && !run.byId.has(o.b.id)) continue;           // it went since the last frame
      if (Renderer.paintedAt(o, X, Y)) return { b: o.b, x: o.x, y: o.y, sign: '' };
    }
    const t = Renderer.tileAt(sx, sy);
    return t && { b: buildingAt(t.x, t.y), x: t.x, y: t.y, sign: '' };
  }

  // the same for a mouse that rests: asked again only when it, the map or the city has moved
  let key = '', had = null;
  function under(p) {
    const cam = Renderer.cam, k = [p.x, p.y, cam.x, cam.y, cam.zoom, run.rev, Renderer.width, Renderer.height].join();
    if (k !== key) { key = k; had = at(p.x, p.y); }
    return had;
  }
  return { at, under };
})();
