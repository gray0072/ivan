'use strict';

// Vesper Drive — the city as a plan, painted from its data: Plan.paint(ctx, city, …) under any transform in metres (the minimap's tile
// and the big map use it), Plan.fit(points, w, h, pad) the transform that shows them all, Plan.route(canvas, …) the drawing of a race on
// its card: the line in amber over quiet streets, with the start, the way round and the finish.

const Plan = (() => {
  const C = { land: '#16244a', lot: '#26365f', water: '#1f5a74', edge: '#0d1730' };
  const TINT = { glass: '#1a2f5e', old: '#2b2a4c', harbour: '#18344f', iron: '#32283f', hills: '#1c3a45', coast: '#33304a' };
  const COLOR = (r) => (r.kind === 'motorway' || r.kind === 'ramp' ? '#c9a46a' : r.kind === 'seabed' ? '#5fc7bb' : r.kind === 'dirt' ? '#8f7f6a' : r.level === 'tunnel' ? '#5a6890' : r.kind === 'avenue' ? '#b9c6e6' : '#8ea0c8');
  const ORDER = { tunnel: -1, ground: 0, bridge: 1 };
  const shape = (c, poly) => { c.beginPath(); poly.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  // o: { box: {x0, x1, z0, z1} only what lies here, min: least width of a road in m, quiet: streets only as a pale net, tint: districts coloured }
  function paint(c, city, o = {}) {
    const b = o.box, S = city.size, out = (p) => b && (p.x < b.x0 - 60 || p.x > b.x1 + 60 || p.z < b.z0 - 60 || p.z > b.z1 + 60);
    c.fillStyle = C.land;
    if (b) c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); else c.fillRect(S.x0, S.z0, S.x1 - S.x0, S.z1 - S.z0);
    if (o.tint) for (const d of city.districts) { shape(c, d.poly); c.fillStyle = TINT[d.id] || C.land; c.fill(); }
    c.fillStyle = C.water; for (const w of city.water) { shape(c, w.poly); c.fill(); }
    if (!o.quiet) { c.fillStyle = C.lot; for (const l of city.lots) if (l.poly) { shape(c, l.poly); c.fill(); } }
    c.lineCap = c.lineJoin = 'round';
    const roads = city.roads.filter((r) => !b || r.pts.some((p) => !out(p))).sort((x, y) => (ORDER[x.level] || 0) - (ORDER[y.level] || 0)), min = o.min || 9;
    for (const edge of o.quiet ? [false] : [true, false]) for (const r of roads) {
      const w = Math.max(r.width, r.kind === 'motorway' || r.kind === 'avenue' ? min * 1.4 : min);
      c.lineWidth = edge ? w + min * 0.75 : w; c.strokeStyle = edge ? C.edge : o.quiet ? 'rgba(142,160,200,.3)' : COLOR(r);
      c.beginPath(); r.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z))); c.stroke();
    }
  }
  function fit(pts, w, h, pad = 20) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const k = Math.min((w - pad * 2) / Math.max(120, x1 - x0), (h - pad * 2) / Math.max(120, z1 - z0));
    return { k, x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  }
  function line(c, pts, sx, sz, color, width) {
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(sx(p), sz(p)) : c.moveTo(sx(p), sz(p)))); c.stroke();
  }
  // small arrows along a line, every `gap` pixels
  function arrows(c, pts, sx, sz, gap, color) {
    let left = gap * 0.5; c.fillStyle = color;
    for (let i = 1; i < pts.length; i++) {
      const ax = sx(pts[i - 1]), ay = sz(pts[i - 1]), bx = sx(pts[i]), by = sz(pts[i]), l = Math.hypot(bx - ax, by - ay);
      if ((left -= l) > 0 || !l) continue;
      left = gap; const u = (bx - ax) / l, v = (by - ay) / l;
      c.beginPath(); c.moveTo(bx + u * 5, by + v * 5); c.lineTo(bx - u * 3 - v * 4.5, by - v * 3 + u * 4.5); c.lineTo(bx - u * 3 + v * 4.5, by - v * 3 - u * 4.5); c.fill();
    }
  }
  function dot(c, x, y, r, fill, glyph) {
    c.fillStyle = fill; c.strokeStyle = C.edge; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    if (glyph) Glyph.draw(c, glyph, x, y, r * 1.35, '#0d1730');
  }
  function route(cv, city, pts, loop) {
    const { ctx, w, h } = fitCanvas(cv), T = fit(pts, w, h, 24), sx = (p) => w / 2 + (p.x - T.x) * T.k, sz = (p) => h / 2 + (p.z - T.z) * T.k;
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(T.k, T.k); ctx.translate(-T.x, -T.z);
    paint(ctx, city, { quiet: true, tint: true, min: 3 / T.k, box: { x0: T.x - w / 2 / T.k, x1: T.x + w / 2 / T.k, z0: T.z - h / 2 / T.k, z1: T.z + h / 2 / T.k } }); ctx.restore();
    line(ctx, pts, sx, sz, '#0d1730', 9); line(ctx, pts, sx, sz, '#ffb648', 4.5); arrows(ctx, pts, sx, sz, 78, '#eaf0fb');
    const a = pts[0], b = pts[pts.length - 1];
    if (!loop) dot(ctx, sx(b), sz(b), 10, '#eaf0fb', 'flag');
    dot(ctx, sx(a), sz(a), 10, '#3fd0b4', loop ? 'flag' : 'play');
  }
  return { paint, fit, line, arrows, dot, route };
})();
