'use strict';

// Sky Hub — the map from a country, a site and a seed (deterministic: the same three always give the same map), and
// the airport name the New game screen suggests. The generator draws the site's shape (land, a coast, an island, a
// peninsula, a valley between mountains), hills and mountains, lakes, forest (none in Iceland), lava rock (Iceland),
// fields, the towns with their house density, then looks for the start plot — owned, flat and buildable, as large as
// the site's `plot`, with room beyond its ends for a 2 500 m runway (not on an island or in a valley) — lays the
// highway along its landside from a map edge to the main town, and turns the country's wind rose into the map's wind.
// Used by sim/state.js `newGame`, ui/newgame.js (the previews, "Another map") and tools/mapgen-check.js.
//
// The start plot's frame (game.plot.frame): local tile (a, b) → map tile (ox + a·ax + b·bx, oy + a·ay + b·by); a runs
// along the plot (0..pw−1), b across it: b = 0 is the runway's side, b = ph − 1 the landside, b = ph the highway.

// smooth noise 0..1 on a W × H map: random values on a coarse grid, blended between the grid points
function valueNoise(rng, W, H, cell) {
  const nx = Math.ceil(W / cell) + 2, ny = Math.ceil(H / cell) + 2;
  const grid = new Float32Array(nx * ny);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const ox = rng() * cell, oy = rng() * cell;
  return (x, y) => {
    const fx = (x + ox) / cell, fy = (y + oy) / cell;
    const gx = Math.floor(fx), gy = Math.floor(fy);
    const tx = smoothstep(fx - gx), ty = smoothstep(fy - gy);
    const a = lerp(grid[gy * nx + gx], grid[gy * nx + gx + 1], tx);
    const b = lerp(grid[(gy + 1) * nx + gx], grid[(gy + 1) * nx + gx + 1], tx);
    return lerp(a, b, ty);
  };
}
// a few octaves of value noise, as a Float32Array W × H in 0..1 (the same as summing valueNoise octaves, unrolled:
// the generator calls it a dozen times a map)
function noiseField(rng, W, H, cell, octaves) {
  const out = new Float32Array(W * H);
  const tx = new Float32Array(W), gxs = new Int32Array(W);
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const c = Math.max(1.5, cell / Math.pow(2, o)), amp = Math.pow(0.5, o);
    norm += amp;
    const nx = Math.ceil(W / c) + 2, ny = Math.ceil(H / c) + 2;
    const grid = new Float32Array(nx * ny);
    for (let i = 0; i < grid.length; i++) grid[i] = rng();
    const ox = rng() * c, oy = rng() * c;
    for (let x = 0; x < W; x++) {
      const fx = (x + ox) / c, gx = Math.floor(fx), t = fx - gx;
      gxs[x] = gx; tx[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0; y < H; y++) {
      const fy = (y + oy) / c, gy = Math.floor(fy);
      let ty = fy - gy;
      ty = ty * ty * (3 - 2 * ty);
      const r0 = gy * nx, r1 = r0 + nx;
      for (let x = 0; x < W; x++) {
        const gx = gxs[x], t = tx[x];
        const a = grid[r0 + gx] + (grid[r0 + gx + 1] - grid[r0 + gx]) * t;
        const b = grid[r1 + gx] + (grid[r1 + gx + 1] - grid[r1 + gx]) * t;
        out[y * W + x] += (a + (b - a) * ty) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}
// the value of `field` above which a share `share` of the tiles `where(i)` lie (Infinity: none)
function quantileAbove(field, where, share) {
  if (share <= 0) return Infinity;
  const vals = [];
  for (let i = 0; i < field.length; i++) if (where(i)) vals.push(field[i]);
  if (!vals.length) return Infinity;
  vals.sort((a, b) => a - b);
  return vals[clamp(Math.floor(vals.length * (1 - share)), 0, vals.length - 1)];
}
// Chebyshev distance of every tile to the nearest tile with mask[i] (two-pass chamfer), capped at 255
function distanceField(mask, W, H) {
  const d = new Uint8Array(W * H);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 1);
    if (y > 0) {
      v = Math.min(v, d[i - W] + 1);
      if (x > 0) v = Math.min(v, d[i - W - 1] + 1);
      if (x < W - 1) v = Math.min(v, d[i - W + 1] + 1);
    }
    d[i] = v;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x;
    let v = d[i];
    if (x < W - 1) v = Math.min(v, d[i + 1] + 1);
    if (y < H - 1) {
      v = Math.min(v, d[i + W] + 1);
      if (x < W - 1) v = Math.min(v, d[i + W + 1] + 1);
      if (x > 0) v = Math.min(v, d[i + W - 1] + 1);
    }
    d[i] = v;
  }
  return d;
}
// a summed-area table of a cost map: sum over a rectangle in O(1)
function summedArea(cost, W, H) {
  const s = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      row += cost[y * W + x];
      s[(y + 1) * (W + 1) + x + 1] = s[y * (W + 1) + x + 1] + row;
    }
  }
  // inclusive rectangle x0..x1, y0..y1 (clipped to the map)
  return (x0, y0, x1, y1) => {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(H - 1, y1);
    if (x1 < x0 || y1 < y0) return 0;
    return s[(y1 + 1) * (W + 1) + x1 + 1] - s[y0 * (W + 1) + x1 + 1] - s[(y1 + 1) * (W + 1) + x0] + s[y0 * (W + 1) + x0];
  };
}

// the map rectangle (inclusive) of a frame's local rectangle a0..a1 × b0..b1
function frameRect(f, a0, a1, b0, b1) {
  const x0 = f.ox + a0 * f.ax + b0 * f.bx, x1 = f.ox + a1 * f.ax + b1 * f.bx;
  const y0 = f.oy + a0 * f.ay + b0 * f.by, y1 = f.oy + a1 * f.ay + b1 * f.by;
  return { x0: x0 < x1 ? x0 : x1, x1: x0 < x1 ? x1 : x0, y0: y0 < y1 ? y0 : y1, y1: y0 < y1 ? y1 : y0 };
}
function frameTile(f, a, b) { return [f.ox + a * f.ax + b * f.bx, f.oy + a * f.ay + b * f.by]; }
// a map point in the frame's local (a, b)
function frameLocal(f, x, y) { return [(x - f.ox) * f.ax + (y - f.oy) * f.ay, (x - f.ox) * f.bx + (y - f.oy) * f.by]; }

// ── the path finder for the highway: fewest cost with a price on turns (states = tile × heading) ──
const DIR4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function findPath(W, H, tileCost, starts, isTarget) {
  const n = W * H * 4;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
  const heap = [];   // [cost, state] binary heap
  const push = (c, s) => {
    heap.push([c, s]);
    let i = heap.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (const [x, y, d] of starts) { const s = (y * W + x) * 4 + d; dist[s] = 0; push(0, s); }
  while (heap.length) {
    const [c, s] = pop();
    if (c > dist[s]) continue;
    const i = s >> 2, d = s & 3, x = i % W, y = (i - x) / W;
    if (isTarget(x, y, i)) {
      const path = [];
      for (let t = s; t >= 0; t = prev[t]) path.push(t >> 2);
      return path.reverse();
    }
    for (let nd = 0; nd < 4; nd++) {
      if (nd === (d + 2) % 4) continue;
      const nx = x + DIR4[nd][0], ny = y + DIR4[nd][1];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const tc = tileCost(nx, ny, ny * W + nx);
      if (!(tc < Infinity)) continue;
      const ns = (ny * W + nx) * 4 + nd, nc = c + tc + (nd !== d ? HIGHWAY_TURN_COST : 0);
      if (nc < dist[ns]) { dist[ns] = nc; prev[ns] = s; push(nc, ns); }
    }
  }
  return null;
}

// the map: { W, H, terrain, elev, dens, owned, layer, towns, plot, wind }
function generateMap(country, site, seed) {
  const C = COUNTRIES[country], S = siteDef(country, site), G = S.gen;
  const W = S.W, H = S.H, N = W * H;
  const rng = seededRandom(hashString(country + '.' + site + '.' + (seed >>> 0)));
  const terrain = new Uint8Array(N), elev = new Uint8Array(N), dens = new Uint8Array(N);
  const owned = new Uint8Array(N), layer = new Uint8Array(N);
  const sea = new Uint8Array(N);
  const at = (x, y) => y * W + x;
  const edgeDist = (x, y) => Math.min(x, y, W - 1 - x, H - 1 - y);

  // ── 1. the shape: the sea ──
  const coastN = noiseField(rng, W, H, 18, 3);
  let shore = null;     // coast: distance inland from the shoreline's edge (for hills)
  let valley = null;    // valley: { cy(x), hw(x) }
  if (G.shape === 'coast') {
    const side = Math.floor(rng() * 4);
    shore = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = [y, W - 1 - x, H - 1 - y, x][side], len = side % 2 ? W : H;
      const line = 0.27 * len + (coastN[at(x, y)] - 0.5) * 26;
      shore[at(x, y)] = t - line;
      if (t < line) sea[at(x, y)] = 1;
    }
  } else if (G.shape === 'island') {
    const cx = W / 2 + (rng() - 0.5) * 8, cy = H / 2 + (rng() - 0.5) * 8, R = G.radius * Math.min(W, H);
    shore = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = Math.hypot((x - cx) / 1.08, y - cy) / R + (coastN[at(x, y)] - 0.5) * 0.55;
      shore[at(x, y)] = (1 - r) * R;
      if (r >= 1 || edgeDist(x, y) < 4) sea[at(x, y)] = 1;
    }
  } else if (G.shape === 'peninsula') {
    const root = Math.floor(rng() * 4);
    shore = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = [y, W - 1 - x, H - 1 - y, x][(root + 2) % 4];     // distance from the tip's edge
      const s = root % 2 ? y : x, across = root % 2 ? H : W, len = root % 2 ? W : H;
      const half = 0.34 * across + (coastN[at(x, y)] - 0.5) * 18 - Math.max(0, 0.3 * len - t) * 0.9;
      const off = Math.abs(s - across / 2);
      shore[at(x, y)] = Math.min(half - off, t - 6);
      if (off > half || t < 6 + coastN[at(x, y)] * 6) sea[at(x, y)] = 1;
    }
  } else if (G.shape === 'valley') {
    const ph = rng() * Math.PI * 2, wob = valueNoise(rng, W, 1, 20), side = rng() < 0.5 ? -1 : 1;
    // the narrows: spurs of the mountains where the floor pinches to a few tiles (a runway cannot pass them)
    const narrows = [];
    for (let k = 0; k < G.narrows; k++) {
      for (let tries = 0; tries < 50; tries++) {
        const p = Math.round(W * (0.12 + rng() * 0.76));
        if (narrows.every((q) => Math.abs(q - p) > 52)) { narrows.push(p); break; }
      }
    }
    const pinch = (x) => narrows.reduce((m, p) => Math.max(m, 1 - Math.abs(x - p) / 9), 0);
    const cy = (x) => H / 2 + Math.sin(x / W * Math.PI * 1.6 + ph) * 4;
    const hw = (x) => lerp(G.floorHalf + (wob(x, 0) - 0.5) * 6, 1.5, pinch(x));
    valley = { cy, hw, narrows, river: (x) => cy(x) + side * (hw(x) * 0.62 + (wob(x * 1.7, 0) - 0.5) * 4 * (1 - pinch(x))) };
  }
  const land = (i) => !sea[i];

  // ── 2. hills and mountains ──
  const e = noiseField(rng, W, H, 24, 3);
  if (valley) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = at(x, y), d = Math.abs(y - valley.cy(x)) - valley.hw(x) + (e[i] - 0.5) * 6;
      if (d >= 0 && d < 4) { terrain[i] = T_HILL; elev[i] = 1; }
      else if (d >= 4) { terrain[i] = T_MOUNTAIN; elev[i] = clamp(1 + Math.floor((d - 4) / 6), 1, 3); }
      if (G.river && Math.abs(y - valley.river(x)) < 0.9 + e[i] * 0.8) { terrain[i] = T_WATER; elev[i] = 0; }
    }
  } else {
    const shape = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let v = e[i];
      if (G.shape === 'island') v = v * 0.55 + clamp(shore[i] / 40, 0, 1) * 0.6;
      else if (shore) v = v * 0.7 + clamp(shore[i] / 70, 0, 1) * 0.45;
      shape[i] = v;
    }
    const hillMul = C.land.hills / 0.3;
    const mShare = clamp(G.mountains * hillMul, 0, 0.2), hShare = clamp(G.hills * hillMul, 0, 0.4);
    const tM = quantileAbove(shape, land, mShare), tH = quantileAbove(shape, land, mShare + hShare);
    let top = 0;
    for (let i = 0; i < N; i++) if (land(i)) top = Math.max(top, shape[i]);
    for (let i = 0; i < N; i++) {
      if (!land(i)) { terrain[i] = T_WATER; continue; }
      if (shape[i] >= tM) { terrain[i] = T_MOUNTAIN; elev[i] = clamp(1 + Math.floor((shape[i] - tM) / Math.max(1e-6, top - tM) * 3), 1, 3); }
      else if (shape[i] >= tH) { terrain[i] = T_HILL; elev[i] = 1; }
    }
  }
  const flat = (i) => terrain[i] === T_GRASS;

  // ── 3. lakes, forest, lava rock ──
  const lakeShare = clamp(G.lakes * C.land.lakes * 2.5, 0, 0.3);
  if (lakeShare > 0) {
    const lakeN = noiseField(rng, W, H, 10, 2);
    const t = quantileAbove(lakeN, flat, lakeShare);
    for (let i = 0; i < N; i++) if (flat(i) && lakeN[i] >= t) terrain[i] = T_WATER;
  }
  const forestMul = { capital: 1, coast: 0.75, island: 0.5, valley: 1.3, north: 1.35 }[site] || 1;
  const forestShare = clamp(C.land.forest * forestMul, 0, 0.75);
  if (forestShare > 0) {
    const fN = noiseField(rng, W, H, 11, 3);
    const t = quantileAbove(fN, flat, forestShare);
    for (let i = 0; i < N; i++) if (flat(i) && fN[i] >= t) terrain[i] = T_FOREST;
  }
  if (C.land.rock > 0) {
    const rN = noiseField(rng, W, H, 9, 3);
    const t = quantileAbove(rN, flat, C.land.rock);
    for (let i = 0; i < N; i++) if (flat(i) && rN[i] >= t) terrain[i] = T_ROCK;
  }
  // the shore: sand along the sea
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y);
    if (sea[i] || terrain[i] === T_WATER || terrain[i] === T_HILL || terrain[i] === T_MOUNTAIN) continue;
    if (DIR4.some(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H && sea[at(x + dx, y + dy)])) terrain[i] = T_SHORE;
  }

  // ── 4. the towns ──
  const towns = [];
  const townAt = (cx, cy, r, main) => {
    const tN = valueNoise(rng, W, H, 4);
    let n = 0;
    for (let y = Math.floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = at(x, y), d = Math.hypot(x - cx, y - cy) / (r * (0.8 + tN(x, y) * 0.45));
      if (d >= 1 || terrain[i] === T_WATER || terrain[i] === T_MOUNTAIN) continue;
      terrain[i] = T_TOWN; elev[i] = 0;
      dens[i] = clamp(Math.round(100 * Math.pow(1 - d, 0.6) * (0.75 + 0.25 * hash2(x, y, seed))), 8, 100);
      n++;
    }
    if (n) towns.push({ x: Math.round(cx), y: Math.round(cy), r, main: !!main });
  };
  const goodCentre = (x, y) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2 && !sea[at(x, y)] && terrain[at(x, y)] !== T_MOUNTAIN && terrain[at(x, y)] !== T_WATER;
  for (const t of G.towns) {
    let best = null;
    for (let tries = 0; tries < 400 && !best; tries++) {
      let x, y;
      if (t.edge) {
        const side = Math.floor(rng() * 4), along = 0.25 + rng() * 0.5, inset = t.r * 0.55 + 3;
        x = Math.round([along * W, W - 1 - inset, along * W, inset][side]);
        y = Math.round([inset, along * H, H - 1 - inset, along * H][side]);
      } else if (t.shore) {
        x = Math.floor(rng() * W); y = Math.floor(rng() * H);
        if (terrain[at(x, y)] !== T_SHORE) continue;
      } else if (t.end) {
        x = Math.round(rng() < 0.5 ? 12 + rng() * 6 : W - 13 - rng() * 6);
        y = Math.round(valley.cy(x) + (valley.cy(x) < valley.river(x) ? -4 : 4));
      } else {
        x = Math.round(W * (0.15 + rng() * 0.7)); y = Math.round(H * (0.15 + rng() * 0.7));
      }
      if (!goodCentre(x, y)) continue;
      if (towns.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + t.r + 16)) continue;
      best = [x, y];
    }
    if (best) townAt(best[0], best[1], t.r, t.main);
  }
  const main = towns.find((t) => t.main) || towns[0];

  // ── 5. fields: blocky patches of farmland, more of them near the towns ──
  const townMask = new Uint8Array(N);
  for (let i = 0; i < N; i++) townMask[i] = terrain[i] === T_TOWN ? 1 : 0;
  const dTown = distanceField(townMask, W, H);
  const fieldMul = { capital: 1.2, coast: 0.9, island: 0.8, valley: 0.8, north: 0.3 }[site] || 1;
  const fieldShare = clamp(C.land.fields * fieldMul, 0, 0.7);
  const bw = 5 + Math.floor(rng() * 3), bh = 3 + Math.floor(rng() * 3), salt = (seed * 7919 + 13) | 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y);
    if (terrain[i] !== T_GRASS) continue;
    const near = dTown[i] < 14 ? 1.6 : 0.8;
    if (hash2(Math.floor(x / bw), Math.floor(y / bh), salt) < fieldShare * near) terrain[i] = T_FIELD;
  }

  // ── 6. the start plot: the cheapest place of the plot's size, with room at its ends, near the main town ──
  const PW = S.plot.w, PH = S.plot.h, EXT = PLOT_EXT;
  const cPlot = new Float32Array(N), cExt = new Float32Array(N), cRow = new Float32Array(N), near = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = terrain[i];
    near[i] = dTown[i] < PLOT_TOWN_GAP ? 1 : 0;
    cPlot[i] = t === T_WATER ? 8 : t === T_MOUNTAIN ? 60 : t === T_HILL ? 10 : t === T_FOREST ? 0.6 : t === T_ROCK ? 0.4 : 0;
    cExt[i] = t === T_TOWN ? 1000 : t === T_WATER ? 5 : t === T_MOUNTAIN ? 40 : t === T_HILL ? 6 : dTown[i] < PLOT_TOWN_GAP ? 2 : t === T_FOREST ? 0.3 : 0;
    cRow[i] = t === T_WATER ? 3 : t === T_MOUNTAIN ? 15 : t === T_HILL ? 3 : t === T_TOWN ? 4 : 0;
  }
  const sPlot = summedArea(cPlot, W, H), sExt = summedArea(cExt, W, H), sRow = summedArea(cRow, W, H), sNear = summedArea(near, W, H);
  const extW = S.tight ? 0 : 1;          // where a long runway is meant to be hard, the search does not look for room for it
  const [dMin, dMax] = G.townDist;
  const axes = S.runwayAxis ? [S.runwayAxis] : ['x', 'y'];
  let best = null;
  const inside = (r, m) => r.x0 >= m && r.y0 >= m && r.x1 <= W - 1 - m && r.y1 <= H - 1 - m;
  for (const axis of axes) for (const sign of [1, -1]) {
    const sw = axis === 'x' ? PW : PH, sh = axis === 'x' ? PH : PW;
    for (let py = 0; py + sh <= H; py += 2) for (let px = 0; px + sw <= W; px += 2) {
      const f = axis === 'x'
        ? { ox: px, oy: sign > 0 ? py : py + PH - 1, ax: 1, ay: 0, bx: 0, by: sign }
        : { ox: sign > 0 ? px : px + PH - 1, oy: py, ax: 0, ay: 1, bx: sign, by: 0 };
      const plot = frameRect(f, 0, PW - 1, 0, PH - 1);
      const row = frameRect(f, -EXT, PW - 1 + EXT, PH, PH);
      const e1 = frameRect(f, -EXT, -1, 0, 4), e2 = frameRect(f, PW, PW - 1 + EXT, 0, 4);
      if (!inside(plot, MAP_MARGIN) || !inside(row, 1) || !inside(e1, 1) || !inside(e2, 1)) continue;
      // houses on the plot or right next to it: only if there is no other place at all
      let score = sPlot(plot.x0, plot.y0, plot.x1, plot.y1) + sNear(plot.x0, plot.y0, plot.x1, plot.y1) * 1e4;
      score += (sExt(e1.x0, e1.y0, e1.x1, e1.y1) + sExt(e2.x0, e2.y0, e2.x1, e2.y1)) * extW;
      score += sRow(row.x0, row.y0, row.x1, row.y1) * 0.5;
      if (main) {
        const d = distToRect(main.x, main.y, plot.x0, plot.y0, plot.x1 - plot.x0 + 1, plot.y1 - plot.y0 + 1) - main.r;
        score += d < dMin ? (dMin - d) * 6 : d > dMax ? (d - dMax) * 2 : 0;
        const [, tb] = frameLocal(f, main.x, main.y);
        if (tb < PH / 2) score += 40;     // the town on the runway's side: the highway would have to go round
      }
      score += hash2(px, py, seed + (axis === 'x' ? 0 : 7) + (sign > 0 ? 0 : 3)) * 3;
      if (!best || score < best.score) best = { score, f, axis, plot };
    }
  }
  const F = best.f;
  // flatten the plot (and, except where it is meant to be hard, the room at its ends) into plain land
  const level = (i, keepForest) => {
    const t = terrain[i];
    if (t === T_FIELD || (keepForest && t === T_FOREST)) return;
    terrain[i] = T_GRASS; elev[i] = 0; dens[i] = 0;
  };
  for (let a = 0; a < PW; a++) for (let b = 0; b < PH; b++) {
    const [x, y] = frameTile(F, a, b);
    level(at(x, y), false);
    owned[at(x, y)] = 1;
  }
  if (!S.tight) {
    for (const [a0, a1] of [[-EXT, -1], [PW, PW - 1 + EXT]]) for (let a = a0; a <= a1; a++) for (let b = 0; b <= 4; b++) {
      const [x, y] = frameTile(F, a, b), i = at(x, y);
      if (terrain[i] === T_WATER || terrain[i] === T_HILL || terrain[i] === T_MOUNTAIN || terrain[i] === T_TOWN) level(i, true);
    }
  }

  // ── 7. the highway: along the plot's landside, from a map edge (not on an island) to the main town ──
  const hw = [];
  for (let a = 0; a < PW; a++) hw.push(at(...frameTile(F, a, PH)));
  // never across the plot; across the room at its ends (where the runway grows) only when there is no other way
  const inRect = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const plotR = frameRect(F, 0, PW - 1, 0, PH - 1), endR = frameRect(F, -EXT, PW - 1 + EXT, 0, 4);
  const cost = (x, y, i) => {
    if (inRect(plotR, x, y)) return Infinity;
    if (inRect(endR, x, y)) return 300;
    const t = terrain[i];
    return t === T_WATER ? HIGHWAY_COST.water : t === T_MOUNTAIN ? HIGHWAY_COST.mountain : t === T_HILL ? HIGHWAY_COST.hill
      : t === T_FOREST ? HIGHWAY_COST.forest : t === T_TOWN ? HIGHWAY_COST.town : HIGHWAY_COST.grass;
  };
  const headA = (s) => DIR4.findIndex(([dx, dy]) => dx === s * F.ax && dy === s * F.ay);
  const ends = [{ a: -1, s: -1 }, { a: PW, s: 1 }];
  let townEnd = 1;
  if (main) { const [ta] = frameLocal(F, main.x, main.y); townEnd = ta < PW / 2 ? 0 : 1; }
  if (main) {
    const e = ends[townEnd], [x, y] = frameTile(F, e.a, PH);
    const reach = Math.max(2, main.r * 0.35);
    // (round 5: on land — a harbour town's disc can reach into the water, and the highway then ended in a deck over the sea)
    const p = findPath(W, H, cost, [[x, y, headA(e.s)]], (tx, ty, i) => Math.hypot(tx - main.x, ty - main.y) <= reach && terrain[i] !== T_WATER);
    if (p) hw.push(...p);
  }
  if (G.shape !== 'island') {
    const e = ends[1 - townEnd], [x, y] = frameTile(F, e.a, PH);
    const p = findPath(W, H, cost, [[x, y, headA(e.s)]],
      (tx, ty, i) => (tx === 0 || ty === 0 || tx === W - 1 || ty === H - 1) && terrain[i] !== T_WATER);
    if (p) hw.push(...p);
  }
  // (round 5) no deck that ends over the water: a water tile with fewer than two highway neighbours (the map's edge counts
  // as one: the road goes on past it) is taken off the road, again and again from the loose ends (the highway along the
  // plot's landside may run into the sea at an island's or a coast's end; a bridge must start and end on land)
  // (the row along the plot is land: where the plot meets the shore the sea was one tile from it, and the road there hung over water)
  for (let a = 0; a < PW; a++) { const i = hw[a]; if (terrain[i] === T_WATER) { terrain[i] = T_GRASS; elev[i] = 0; dens[i] = 0; } }
  const onHw = new Set(hw);
  for (let again = true; again;) {
    again = false;
    for (const i of onHw) {
      if (terrain[i] !== T_WATER) continue;
      const x = i % W, y = (i - x) / W;
      let n = 0;
      for (const [dx, dy] of DIR4) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || onHw.has(at(nx, ny))) n++; }
      if (n < 2) { onHw.delete(i); again = true; }
    }
  }
  for (const i of hw) {
    if (!onHw.has(i)) continue;
    layer[i] = L_HIGHWAY;
    if (terrain[i] !== T_WATER) { terrain[i] = T_GRASS; elev[i] = 0; dens[i] = 0; }
  }

  // ── 8. the wind: the country's rose, a little different on every map; a valley's wind blows along it ──
  const rose = C.wind.map((w, k) => w * (0.85 + rng() * 0.3) * (valley && (k === 3 || k === 7) ? 1.8 : 1));
  const sum = rose.reduce((s, w) => s + w, 0);
  for (let k = 0; k < 8; k++) rose[k] = Math.round(rose[k] / sum * 1000) / 1000;
  const wind = { rose, main: rose.indexOf(Math.max(...rose)) };

  const plot = { x: best.plot.x0, y: best.plot.y0, w: best.plot.x1 - best.plot.x0 + 1, h: best.plot.y1 - best.plot.y0 + 1,
    axis: best.axis, frame: F, pw: PW, ph: PH };
  return { W, H, terrain, elev, dens, owned, layer, towns, plot, wind };
}

// ── the airport's name and code (New game › Name) ──
function suggestName(country, site, seed) {
  const A = AIRPORT_NAMES[country];
  const list = A.places[site] || A.places.capital;
  const place = list[hashString(country + site + seed) % list.length];
  const pattern = (A.patterns && A.patterns[site]) || '{place}';
  return pattern.replace('{capital}', COUNTRIES[country].capital).replace('{place}', place);
}
// a 3-letter code from a name: the place's first letter and its next consonants ("Stockholm Norrvik" → NRV)
function suggestCode(name, country) {
  let words = String(name || '').split(/[\s\-]+/).filter(Boolean);
  if (words.length > 1 && country && COUNTRIES[country] && words[0] === COUNTRIES[country].capital) words = words.slice(1);
  let s = '';
  for (const ch of words.join('').toLowerCase()) s += CODE_LETTERS[ch] !== undefined ? CODE_LETTERS[ch] : ch;
  s = s.replace(/[^a-z]/g, '');
  if (!s) return 'SKY';
  let code = s[0];
  for (let i = 1; i < s.length && code.length < 3; i++) if (!'aeiouy'.includes(s[i]) && s[i] !== code[code.length - 1]) code += s[i];
  for (let i = 1; i < s.length && code.length < 3; i++) if ('aeiouy'.includes(s[i])) code += s[i];
  while (code.length < 3) code += 'x';
  return code.toUpperCase();
}
