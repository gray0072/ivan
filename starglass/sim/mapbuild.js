'use strict';

// Starglass — the strokes of a mission → tiles for the logic and a fine ground with curves for the picture. Pure, seeded, no DOM.
// Every stroke is painted on a fine grid (FINE cells a tile) with an edge bent by noise; the tiles are a vote of their cells, so the
// picture (render/paint.js reads the fine ground, never the tiles) has no steps of a tile and still agrees with where one can walk.
//
// Strokes: { k:'blob', t, at:[x,y], r:[rx,ry], rough } · { k:'line', t, pts, w, rough } · { k:'river', t:'ice'|'water', pts, w } ·
//   { k:'road', pts, w } · { k:'tone', t:'grey', at, r }; `l: 1` paints the Underside; `under: true` only the soft ground under a
//   thicket, a mountain or water (what is left there when a road or a thing clears it). `is: 'river'` gives a stroke a name for `phases`.
// Ground that hangs on the sky: mission.phases = { eclipse: { of: 'river', from: 'water', to: 'ice', oil: 1 } }: on days of that phase the
//   cells of the strokes with that name change their kind (oil: what a step there costs then). One rule a phase.
// Result: { id, w, h, layers: [{ t, road, pass, h, fine: { w, h, mat, dist, tone }, roads, rivers, bridges }], strokes }
//   t terrain number of a tile · road, pass 0/1 (pass: the ground only, without the footprints of things) · h height (tiles)
//   fine.mat terrain number of a cell · fine.dist distance into a mountain (tiles) · fine.tone 0…255 soot
// Ground that a deed changes for good (mission.links, sim/links.js): change(build, turns, id) gives the strokes named by `is` another kind and lays
//   the roads that wait for it ({ k:'road', …, after: 'dam' }). A layer then holds new arrays (the old ones stay as they are), and
//   build.log has one more entry { [layer]: changed cells, of: the link, was: the layers before }, so the picture can pass from the old ground to the new one (render/ground.js).
//   phases { eclipse: { t, pass, mat, oil, turned: 1 for each tile that is another kind } } · roads, rivers [{ w, pts: [x, y, halfWidth, …] }] in tiles · bridges [{ x0, y0, x1, y1, w }]
const MapBuild = (() => {
  const FINE = 4, BLOCKS = TERRAIN_BLOCKS, imul = Math.imul, { floor, min, max, sqrt, ceil, hypot, abs } = Math;   // locals: globals are slow in a vm context
  const rnd = (x, y, s) => { let h = (imul(x, 374761393) + imul(y, 668265263) + imul(s, 2147483647)) | 0; h = imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  function vnoise(x, y, seed) {
    const ix = floor(x), iy = floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = rnd(ix, iy, seed), b = rnd(ix + 1, iy, seed), c = rnd(ix, iy + 1, seed), d = rnd(ix + 1, iy + 1, seed);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
  }
  const fbm = (x, y, seed) => vnoise(x, y, seed) * 0.62 + vnoise(x * 2.1 + 5.3, y * 2.1 - 1.7, seed + 1) * 0.42 + vnoise(x * 4.3, y * 4.3 + 9.1, seed + 2) * 0.24;

  // a smooth curve through the points (Catmull–Rom), bent a little by noise; samples of [x, y, half width] every ~0.15 tile
  function curve(pts, w, seed, bend, vary) {
    const out = [], P = pts.map((p) => [p[0] + 0.5, p[1] + 0.5]);
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]], p1 = P[i], p2 = P[i + 1];
      const p3 = P[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
      const n = max(2, ceil(hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.15));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
        const x = f(0), y = f(1), ends = min(1, (i + t) * 2, (P.length - 1 - i - t) * 2);
        out.push(x + vnoise(x * 0.45, y * 0.45, seed) * bend * ends, y + vnoise(x * 0.45, y * 0.45, seed + 7) * bend * ends,
          w / 2 * (1 + vnoise(x * 0.6, y * 0.6, seed + 13) * vary));
      }
    }
    return out;
  }

  // calls put(cell, distance to the curve / its half width) for the cells near a curve (reach.k: in half widths, reach.add: in tiles)
  let near = new Float32Array(0);
  function nearCurve(L, c, reach, put) {
    const W = L.fw, H = L.fh, hit = [];
    if (near.length < W * H) near = new Float32Array(W * H).fill(Infinity);
    let lx = -1e9, ly = 0;
    for (let i = 0; i < c.length; i += 3) {
      const hw = max(0.05, c[i + 2]);
      if (i < c.length - 3 && hypot(c[i] - lx, c[i + 1] - ly) < hw * 0.22) continue;      // a wide line needs fewer samples
      lx = c[i]; ly = c[i + 1];
      const x = c[i] * FINE - 0.5, y = c[i + 1] * FINE - 0.5, R = (hw * reach.k + reach.add) * FINE;
      const div = reach.k ? 1 / (FINE * hw) : 1 / FINE, x0 = max(0, ceil(x - R)), x1 = min(W - 1, floor(x + R)), y1 = min(H - 1, floor(y + R));
      for (let j = max(0, ceil(y - R)); j <= y1; j++) {
        const dy = (j - y) * (j - y);
        for (let k = x0, id = j * W + x0; k <= x1; k++, id++) {
          const v = sqrt((k - x) * (k - x) + dy) * div, o = near[id];
          if (v < o) { if (o === Infinity) hit.push(id); near[id] = v; }
        }
      }
    }
    for (const id of hit) { const v = near[id]; near[id] = Infinity; put(id, v); }
  }

  function set(L, id, t, under) {
    if (!under) L.tag[id] = L.mark;
    if (BLOCKS[t]) L.mat[id] = t;
    else { L.soft[id] = t; if (!under || !BLOCKS[L.mat[id]]) L.mat[id] = t; }
  }

  function paint(L, s, seed) {
    const t = TERRAIN_IDS.indexOf(s.t), W = L.fw, H = L.fh, rough = s.rough === undefined ? 0.4 : s.rough;
    if (s.k === 'blob' || s.k === 'tone') {
      const cx = s.at[0] + 0.5, cy = s.at[1] + 0.5, rx = s.r[0], ry = s.r[1], m = 1 + rough * 1.2;
      const x0 = max(0, floor((cx - rx * m) * FINE)), x1 = min(W - 1, ceil((cx + rx * m) * FINE));
      const y0 = max(0, floor((cy - ry * m) * FINE)), y1 = min(H - 1, ceil((cy + ry * m) * FINE));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const x = (i + 0.5) / FINE, y = (j + 0.5) / FINE, id = j * W + i;
        const d = hypot((x - cx) / rx, (y - cy) / ry);
        if (s.k === 'tone') { const v = 255 * smoothstep((1.12 - d + fbm(x * 0.3, y * 0.3, seed) * 0.2) / 0.5); if (v > L.tone[id]) L.tone[id] = v; }
        else if (d < m && (d < 1 - rough * 1.2 || d + rough * fbm(x * 0.42, y * 0.42, seed) < 1)) set(L, id, t, s.under);
      }
      return;
    }
    if (s.k === 'line') {
      nearCurve(L, curve(s.pts, s.w, seed, 0.8, 0.35), { k: 1 + rough * 1.2, add: 0 }, (id, v) => {
        const x = (id % W + 0.5) / FINE, y = (floor(id / W) + 0.5) / FINE;
        if (v < 1 - rough * 1.2 || v + rough * fbm(x * 0.5, y * 0.5, seed + 3) < 1) set(L, id, t, s.under);
      });
    } else if (s.k === 'river') {
      const c = curve(s.pts, s.w, seed, 1, 0.55);
      L.rivers.push({ t: s.t, w: s.w, pts: c });
      nearCurve(L, c, { k: 1.45, add: 0 }, (id, v) => {
        const x = (id % W + 0.5) / FINE, y = (floor(id / W) + 0.5) / FINE;
        if (v + 0.36 * fbm(x * 0.7, y * 0.7, seed + 3) < 1) set(L, id, t);
      });
    } else if (s.k === 'road') {
      const c = curve(s.pts, s.w, seed, 0.5, 0.5);
      if (s.after) L.later.push({ after: s.after, w: s.w, pts: c }); else L.roads.push({ w: s.w, pts: c });
    }
  }

  // the nearest walkable ground takes the place of rocks, trees (and water, for a thing) round a road or a thing
  function clear(L, id, water) { const m = L.mat[id]; if (BLOCKS[m] && (water || m !== T_WATER)) L.mat[id] = L.soft[id]; }

  function clearThing(L, x, y, block, pad) {
    const all = [[0, 0], ...block], R = pad + 0.5;
    for (const [bx, by] of all) {
      const cx = x + bx + 0.5, cy = y + by + 0.5;
      const i0 = max(0, floor((cx - R - 0.5) * FINE)), i1 = min(L.fw - 1, ceil((cx + R + 0.5) * FINE));
      const j0 = max(0, floor((cy - R - 0.5) * FINE)), j1 = min(L.fh - 1, ceil((cy + R + 0.5) * FINE));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = (i + 0.5) / FINE, py = (j + 0.5) / FINE, inside = abs(px - cx) <= 0.55 && abs(py - cy) <= 0.55;
        if (inside || hypot(px - cx, py - cy) + vnoise(px * 1.3, py * 1.3, 91) * 0.3 < R) clear(L, j * L.fw + i, true);
      }
    }
  }

  // distance into the mountains by two sweeps, in tiles; outside the map counts as mountain
  function distances(L) {
    const W = L.fw, H = L.fh, D = L.dist, a = 1 / FINE, b = Math.SQRT2 / FINE;
    for (let i = 0; i < D.length; i++) D[i] = L.mat[i] === T_MOUNTAIN ? 9 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; let d = D[i]; if (!d) continue;
      if (x) d = min(d, D[i - 1] + a);
      if (y) { d = min(d, D[i - W] + a); if (x) d = min(d, D[i - W - 1] + b); if (x < W - 1) d = min(d, D[i - W + 1] + b); }
      D[i] = d;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x; let d = D[i]; if (!d) continue;
      if (x < W - 1) d = min(d, D[i + 1] + a);
      if (y < H - 1) { d = min(d, D[i + W] + a); if (x < W - 1) d = min(d, D[i + W + 1] + b); if (x) d = min(d, D[i + W - 1] + b); }
      D[i] = d;
    }
  }

  function vote(L, w, h) {
    const n = new Uint8Array(TERRAIN_IDS.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      n.fill(0);
      let blocked = 0;
      for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) { const m = L.mat[(y * FINE + j) * L.fw + x * FINE + i]; n[m]++; blocked += BLOCKS[m]; }
      const wantBlock = blocked >= 9 ? 1 : 0;
      let best = -1;
      for (let m = 0; m < n.length; m++) if (BLOCKS[m] === wantBlock && n[m] && (best < 0 || n[m] > n[best])) best = m;
      L.t[y * w + x] = best; L.pass[y * w + x] = 1 - wantBlock;
    }
  }

  // the same ground on a day of a phase: the named cells in their other kind; everything else, the roads and the edges stay as they are
  function inPhase(L, w, h, rule, mark) {
    const from = TERRAIN_IDS.indexOf(rule.from), to = TERRAIN_IDS.indexOf(rule.to), V = { fw: L.fw, mat: L.mat.slice(), t: new Uint8Array(w * h), pass: new Uint8Array(w * h) }, turned = new Uint8Array(w * h);
    for (let i = 0; i < V.mat.length; i++) if (L.tag[i] === mark && V.mat[i] === from) V.mat[i] = to;
    vote(V, w, h);
    for (let i = 0; i < turned.length; i++) { if (L.road[i]) V.pass[i] = 1; turned[i] = V.t[i] !== L.t[i] ? 1 : 0; }
    return { t: V.t, pass: V.pass, mat: V.mat, oil: rule.oil || 0, turned };
  }

  // pockets of walkable ground nobody can reach become what surrounds them; the pockets with a thing in them stay (a check finds them)
  function closePockets(L, w, h, keep, names) {
    const comp = new Int32Array(w * h), sizes = [0], queue = new Int32Array(w * h);
    let n = 0;
    for (let s = 0; s < w * h; s++) {
      if (!L.pass[s] || comp[s]) continue;
      n++; let a = 0, b = 0; queue[b++] = s; comp[s] = n;
      while (a < b) {
        const i = queue[a++], x = i % w, y = (i - x) / w;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, j = Y * w + X;
          if (X < 0 || Y < 0 || X >= w || Y >= h || !L.pass[j] || comp[j]) continue;
          if (dx && dy && !L.pass[y * w + X] && !L.pass[Y * w + x]) continue;
          comp[j] = n; queue[b++] = j;
        }
      }
      sizes.push(b);
    }
    const stay = new Set(keep.map(([x, y]) => comp[y * w + x]));
    stay.add(sizes.indexOf(max(...sizes)));
    for (let s = 0; s < w * h; s++) {
      if (!comp[s] || stay.has(comp[s]) || sizes[comp[s]] > 24) continue;
      const x = s % w, y = (s - x) / w, count = {};
      for (let r = 1; r < 4 && !Object.keys(count).length; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const t = L.t[Y * w + X]; if (BLOCKS[t]) count[t] = (count[t] || 0) + 1;
      }
      const t = +(Object.keys(count).sort((a, b) => count[b] - count[a])[0] || T_MOUNTAIN);
      L.t[s] = t; L.pass[s] = 0;
      for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) { const id = (y * FINE + j) * L.fw + x * FINE + i; if (!BLOCKS[L.mat[id]]) { L.mat[id] = t; if (t === T_WATER && names.length) L.tag[id] = 1; } }
    }
  }

  function roadTiles(L, w, h, roads = L.roads) {
    for (const r of roads) {
      let from = null;
      for (let i = 0; i < r.pts.length; i += 3) {
        const x = floor(r.pts[i]), y = floor(r.pts[i + 1]);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const m = L.mat[floor(r.pts[i + 1] * FINE) * L.fw + floor(r.pts[i] * FINE)], wet = m === T_WATER || (L.thaws && m === T_ICE);
        L.road[y * w + x] = 1; L.pass[y * w + x] = 1;
        if (wet && !from) from = [r.pts[i], r.pts[i + 1]];
        if (!wet && from) { L.bridges.push({ x0: from[0], y0: from[1], x1: r.pts[i], y1: r.pts[i + 1], w: r.w }); from = null; }
      }
    }
  }

  function build(mission) {
    const m = typeof mission === 'string' ? MISSIONS[mission] : mission, w = m.w, h = m.h, layers = [], seed = m.seed || 1;
    const count = m.layers || 1 + max(0, ...m.strokes.map((s) => s.l || 0));
    const phases = Object.entries(m.phases || {}), names = [...new Set([...phases.map(([, r]) => r.of), ...(m.links || []).flatMap((k) => (k.turn || []).map((t) => t.of))])];
    const things = [...(m.things || []), ...(m.start ? [{ t: 'sign', x: m.start.x, y: m.start.y, l: m.start.l }] : [])];
    for (let l = 0; l < count; l++) {
      const fw = w * FINE, fh = h * FINE, n = fw * fh;
      const base = TERRAIN_IDS.indexOf((l ? m.baseBelow : m.base) || 'snow');
      const L = { fw, fh, thaws: !!m.light, later: [], mat: new Uint8Array(n).fill(base), soft: new Uint8Array(n).fill(BLOCKS[base] ? T_SNOW : base), dist: new Float32Array(n), tone: new Uint8Array(n), tag: new Uint8Array(n), mark: 0,
        t: new Uint8Array(w * h), road: new Uint8Array(w * h), pass: new Uint8Array(w * h), h: new Float32Array(w * h), roads: [], rivers: [], bridges: [] };
      m.strokes.forEach((s, i) => { if ((s.l || 0) === l) { L.mark = names.indexOf(s.is) + 1; paint(L, s, seed + i * 31); } });
      for (const r of L.roads) nearCurve(L, r.pts, { k: 0, add: 1.05 }, (id) => clear(L, id, false));
      for (const o of things) if ((o.l || 0) === l && !o.sea) clearThing(L, o.x, o.y, OBJECTS[o.t].block, OBJECTS[o.t].clear);
      vote(L, w, h);
      roadTiles(L, w, h);
      closePockets(L, w, h, things.filter((o) => (o.l || 0) === l).map((o) => [o.x, o.y]), names);
      distances(L);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) L.h[y * w + x] = L.dist[(y * FINE + 2) * fw + x * FINE + 2];
      layers.push({ t: L.t, road: L.road, pass: L.pass, h: L.h, fine: { w: fw, h: fh, mat: L.mat, dist: L.dist, tone: L.tone }, roads: L.roads, rivers: L.rivers, bridges: L.bridges,
        tag: names.length ? L.tag : null, later: L.later,
        ...(phases.length ? { phases: Object.fromEntries(phases.map(([p, r]) => [p, inPhase(L, w, h, r, names.indexOf(r.of) + 1)])) } : null) });
    }
    return { id: m.id, w, h, seed, layers, strokes: m.strokes, names, phase: null, log: [] };
  }

  // turns: [{ l, of: name of the strokes, to: kind, from?: only cells of this kind } or { l, mat: the whole fine ground as it is to be }]; id: the roads that wait for it. In place.
  function change(b, turns, id) {
    const { w, h } = b, log = Object.assign([], { of: id, was: b.layers.map((L) => ({ ...L })) });
    b.layers.forEach((y, l) => {
      const mine = turns.filter((t) => (t.l || 0) === l), roads = y.later.filter((r) => r.after === id);
      if (!mine.length && !roads.length) return;
      const L = { fw: y.fine.w, fh: y.fine.h, mat: y.fine.mat.slice(), dist: new Float32Array(y.fine.mat.length), t: y.t.slice(), road: y.road.slice(), pass: y.pass.slice(), roads: y.roads.concat(roads), bridges: y.bridges.slice() };
      const cells = [], tiles = new Set(), turned = (i, to) => { rock = rock || to === T_MOUNTAIN || L.mat[i] === T_MOUNTAIN; L.mat[i] = to; cells.push(i); const x = i % L.fw; tiles.add(floor((i - x) / L.fw / FINE) * w + floor(x / FINE)); };
      let rock = false;
      for (const t of mine) {
        if (t.mat) { for (let i = 0; i < L.mat.length; i++) if (L.mat[i] !== t.mat[i]) turned(i, t.mat[i]); continue; }
        const mark = b.names.indexOf(t.of) + 1, to = TERRAIN_IDS.indexOf(t.to), from = t.from ? TERRAIN_IDS.indexOf(t.from) : -1;
        for (let i = 0; i < L.mat.length; i++) if (y.tag[i] === mark && L.mat[i] !== to && (from < 0 || L.mat[i] === from)) turned(i, to);
      }
      for (const r of roads) nearCurve(L, r.pts, { k: 0, add: 1 }, (i) => cells.push(i));
      const V = { fw: L.fw, mat: L.mat, t: new Uint8Array(w * h), pass: new Uint8Array(w * h) };
      vote(V, w, h);
      for (const i of tiles) { L.t[i] = V.t[i]; L.pass[i] = L.road[i] ? 1 : V.pass[i]; }
      roadTiles(L, w, h, roads);
      if (rock || roads.length) distances(L); else L.dist = y.fine.dist;        // no mountain has moved: the slopes stay the same table
      const high = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) high[j * w + i] = L.dist[(j * FINE + 2) * L.fw + i * FINE + 2];
      log[l] = cells;
      Object.assign(y, { t: L.t, road: L.road, pass: L.pass, h: high, fine: { ...y.fine, mat: L.mat, dist: L.dist }, roads: L.roads, bridges: L.bridges, later: y.later.filter((r) => r.after !== id) });
    });
    b.log.push(log);
    return b;
  }
  // the fine ground of a layer as it is in a phase (render/ground.js, the checks)
  const fineIn = (L, phase) => (L.phases && L.phases[phase] ? { ...L.fine, mat: L.phases[phase].mat } : L.fine);

  return { build, change, fineIn, FINE, fbm, vnoise };
})();
