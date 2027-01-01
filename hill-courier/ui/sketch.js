'use strict';

// Hill Courier — the way from the screens to the drawing. Machine.draw(...) puts a machine on any canvas with its wheels on a
// given line (the garage, the album, the result). Draw is what paints the driving: Render (render/render.js), or, while that file is
// missing, the very simple Sketch below, so that the game can be played and tested without the art.

const Machine = {
  // cx, roadY: pixels, the middle between the axles and the line of the road; S: pixels per metre; pose: see Render.car
  draw(ctx, build, cx, roadY, S, pose = {}) {
    if (Draw.car) { Draw.car(ctx, build, Object.assign({ x: cx, y: roadY, scale: S, still: true }, pose)); return; }
    const g = Build.geometry(build);
    ctx.save();
    ctx.translate(cx, roadY); ctx.scale(S, -S); ctx.translate(0, -g.road);
    Sketch.machine(ctx, build, g);
    ctx.restore();
  },
  // the machine in the middle of a box, as large as it fits
  fit(ctx, build, x, y, w, h, pose) {
    const g = Build.geometry(build), S = Math.min(w / (g.x1 - g.x0 + 0.7), h / (g.height + 0.25), 90);
    Machine.draw(ctx, build, x + w / 2, y + h - 6, S, pose);
  }
};

const Sketch = (() => {
  const INK = '#2b2740';
  const MAT = { grass: '#74c14b', dirt: '#c08a4e', rock: '#a49fb8', mud: '#7a5535', bog: '#4d6b3a', sand: '#ffd27a', dust: '#eadfc9', snow: '#fff', ice: '#9fe0ff', glaze: '#e6fbff', metal: '#c5c1d6', wood: '#b98550' };
  let cv = null, cam = null;
  function poly(ctx, pts, fill) { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
  function wheel(ctx, x, y, r, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#4a4560'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, 7); ctx.fillStyle = '#e9e4f5'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0); ctx.stroke(); ctx.restore();
  }
  function machine(ctx, b, g, wheels) {
    ctx.strokeStyle = INK; ctx.lineWidth = 0.05; ctx.lineJoin = 'round';
    for (const p of g.chassis) poly(ctx, p, (PAINT_SHOP.find((q) => q.id === b.paint) || PAINT_SHOP[0]).color);
    for (const [q, col] of [[g.engineBox, '#ffb52e'], [g.energyBox, '#6fcf6a']]) poly(ctx, [[q.x - q.w / 2, q.y - q.h / 2], [q.x + q.w / 2, q.y - q.h / 2], [q.x + q.w / 2, q.y + q.h / 2], [q.x - q.w / 2, q.y + q.h / 2]], col);
    ctx.beginPath(); ctx.arc(g.head.x, g.head.y, g.head.r, 0, 7); ctx.fillStyle = '#ffd2a6'; ctx.fill(); ctx.stroke();
    (wheels || g.wheels).forEach((w) => wheel(ctx, w.x, w.y, w.r, w.a || 0));
  }
  function init(canvas) { cv = canvas; cam = null; }
  function frame(run, alpha, view) {
    const { ctx, w, h } = fitCanvas(cv), c = run.car, x = c.body.x, y = c.body.y, t = run.track || (view && view.track);
    const S = Math.min(w / 15, h / 7), tx = x + 2.5, ty = y + 0.6;
    if (!cam || Math.abs(cam.x - tx) > 30) cam = { x: tx, y: ty };
    cam.x += (tx - cam.x) * 0.15; cam.y += (ty - cam.y) * 0.1;
    ctx.fillStyle = '#aee1f7'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w * 0.42, h * 0.56); ctx.scale(S, -S); ctx.translate(-cam.x, -cam.y);
    const lo = cam.x - 12, hi = cam.x + 14;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const ch of t.chains) {
      const p = ch.pts;
      for (let i = 0; i < p.length - 1; i++) {
        if (p[i + 1][0] < lo && p[i][0] < lo || p[i][0] > hi && p[i + 1][0] > hi) continue;
        ctx.strokeStyle = MAT[ch.mat[i]] || '#888'; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.moveTo(p[i][0], p[i][1] - 0.09); ctx.lineTo(p[i + 1][0], p[i + 1][1] - 0.09); ctx.stroke();
      }
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 0.05;
    for (const b of run.bridges || []) for (const p of b.planks) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = '#b98550'; ctx.fillRect(-0.28, -0.06, 0.56, 0.12); ctx.restore(); }
    for (const q of run.things || t.things) if (!q.taken && !q.gone && q.x > lo && q.x < hi) { ctx.beginPath(); ctx.arc(q.x, q.y + 0.2, 0.2, 0, 7); ctx.fillStyle = q.type === 'coin' ? '#ffcf3d' : '#e2503f'; ctx.fill(); ctx.stroke(); }
    const g = run.geometry;
    ctx.save(); ctx.translate(x, y); ctx.rotate(c.body.a); ctx.translate(-g.com.x, -g.com.y);
    machine(ctx, run.build || Build.default(), g, []); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 0.05;
    for (const q of c.wheels) wheel(ctx, q.x, q.y, q.r, q.a);
    for (const q of run.cargo) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a); if (q.shape[0] === 'ball') wheel(ctx, 0, 0, q.shape[1], 0); else if (q.shape[0] === 'box') { ctx.fillStyle = '#d99a52'; ctx.fillRect(-q.shape[1] / 2, -q.shape[2] / 2, q.shape[1], q.shape[2]); ctx.strokeRect(-q.shape[1] / 2, -q.shape[2] / 2, q.shape[1], q.shape[2]); } else poly(ctx, q.shape[1], '#6d6884'); ctx.restore(); }
    ctx.restore();
  }
  function profile(ctx, track, box, marks) { Strip.draw(ctx, box, track, marks); }
  return { init, frame, profile, machine };
})();

const Draw = typeof Render !== 'undefined' ? Render : Sketch;

// A part or a piece of cargo as a picture for the page, drawn by the same art as on the machine; the small drawing of
// ui/glyphs.js while the art is missing. Each is painted once and kept.
const Pic = (() => {
  const cache = {};
  function make(name, paint) {
    if (cache[name]) return cache[name];
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    try { paint(cv.getContext('2d')); cache[name] = cv.toDataURL(); } catch (e) { cache[name] = 'none'; }
    cv.width = cv.height = 0;
    return cache[name];
  }
  const img = (src, id, size) => (src === 'none' ? Glyph.svg(id, size) : '<img class="pc" src="' + src + '" width="' + size + '" height="' + size + '" alt="" draggable="false">');
  return {
    part: (id, size) => (id && Draw.part ? img(make('part.' + id, (c) => Draw.part(c, id, 64, 64, 120)), id, size) : Glyph.svg(id || 'none', size)),
    cargo: (kind, size) => (Draw.cargo && CARGO[kind] ? img(make('cargo.' + kind, (c) => Draw.cargo(c, kind, 64, 64, 116)), kind, size) : Glyph.svg(kind, size))
  };
})();
