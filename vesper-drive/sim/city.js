'use strict';

// Vesper Drive — the city the game drives in. City.compile(CITY) builds it once from data/city.js with the help of sim/city-roads.js
// (roads, heights, land) and sim/city-fill.js (houses, walls, props); the rest are quick questions about it (spec/contracts.md, "City").
// Used by the car, traffic, races, the map and the renderer. Nothing here changes a compiled city except City.setTide and City.setBarriers.

const City = {
  compile(C) {
    const webs = CityRoads.webs(C), T = CityRoads.land(C, webs), S = C.size;
    const city = { size: S, terrain: T, water: T.water, districts: C.districts.map((d) => ({ id: d.id, name: d.name, style: d.style, poly: d.poly })), tide: { level: 1, y: C.sea.high, low: C.sea.low, high: C.sea.high }, garage: C.garage };
    this.areas(city);
    // open ground
    city.lots = C.lots.map((l) => {
      const w = l.web && webs[l.web], poly = l.poly || CityRoads.cellPoly(w, l.cell, (ROAD_KINDS[w.def.kind].w + 14) / 2 + 4), xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
      const x = xs.reduce((a, b) => a + b) / xs.length, z = zs.reduce((a, b) => a + b) / zs.length;
      return { id: l.id, name: l.name, kind: l.kind, surface: l.surface, district: this.districtAt(city, x, z), poly, y: 0, x, z, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
    });
    CityRoads.levelLots(T, city.lots);
    // roads
    const lines = CityRoads.lines(C, webs), { nodes, over } = CityRoads.nodes(C, webs, lines), pieces = CityRoads.pieces(lines, nodes);
    CityRoads.heights(C, T, pieces, nodes, over);
    const raw = CityRoads.split(pieces, nodes, over), seen = new Map();
    const used = nodes.filter((n) => raw.some((r) => r.a === n || r.b === n));
    city.nodes = used.map((n) => ({ id: n.id, x: n.x, y: n.y, z: n.z, roads: [], kind: n.kind, signal: false, r: n.r, flat: n.r > 0 }));
    used.forEach((n, i) => { n.i = i; n.open = raw.some((r) => (r.a === n || r.b === n) && r.level !== 'tunnel'); });
    city.roads = raw.map((r, i) => {
      const l = r.line, m = r.pts[r.pts.length >> 1], k = (seen.get(l.id) || 0) + 1; seen.set(l.id, k);
      city.nodes[r.a.i].roads.push(i); if (r.a !== r.b) city.nodes[r.b.i].roads.push(i);
      return { i, id: `${l.id}#${k}`, line: l.id, name: l.name, kind: l.kind, district: this.districtAt(city, m.x, m.z), width: l.w, lanes: l.lanes, oneway: l.oneway, surface: l.surface, level: r.level, a: r.a.id, b: r.b.id, ai: r.a.i, bi: r.b.i,
        a0: r.a.r, b0: r.b.r, length: r.length, closed: l.closed, build: l.build, bank: l.bank, first: l.dir === undefined ? undefined : l.dir > 0, pts: r.pts,
        steps: l.steps.some(([p, q]) => CityRoads.edgeDist([[p.x, p.z], [q.x, q.z]], m.x, m.z) < 6) };
    });
    // one-way lanes that would lock a corner of the old town in are open both ways
    const reach = (sign) => { const seen = new Set([0]), q = [0]; while (q.length) { const i = q.pop(); for (const k of city.nodes[i].roads) { const r = city.roads[k]; for (const [f, g, dir] of [[r.ai, r.bi, 1], [r.bi, r.ai, -1]]) if (f === i && !seen.has(g) && (!r.oneway || dir === sign)) { seen.add(g); q.push(g); } } } return seen; };
    for (let again = true; again;) { again = false; for (const seen of [reach(1), reach(-1)]) for (const r of city.roads) if (r.oneway && r.kind === 'lane' && !(seen.has(r.ai) && seen.has(r.bi))) { r.oneway = false; r.lanes = 2; again = true; } }
    city.over = over.filter((o) => o.u).map((o) => ({ up: o.up.id, low: o.low.id, gap: this.mix(o.u) - this.mix(o.l), x: this.mix(o.u, 'x'), z: this.mix(o.u, 'z') }));
    this.indexRoads(city, raw);
    city.plots = CityFill.plots(C, city);
    CityRoads.shape(T, raw, city.plots);
    city.ramps = C.ramps.map((r) => ({ x: r.x, z: r.z, a: r.a * Math.PI / 180, w: r.w, l: r.l, h: r.h, y: this.terrain(city, r.x, r.z) }));
    city.rampCells = new Set(); for (const r of city.ramps) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) city.rampCells.add(city.index.cz(r.z + j * 8) * city.index.nx + city.index.cx(r.x + i * 8));
    this.lotCells(city, city.lots);
    CityFill.run(C, city);
    this.lotCells(city, city.lots);
    this.indexSolids(city);
    for (let k = 0; k < 3 && CityFill.guards(k); k++) this.indexSolids(city);
    this.drySpots(city);
    return city;
  },
  mix(f, k = 'y') { return f.a[k] + (f.b[k] - f.a[k]) * f.t; },

  // ---------- look-up grids ----------
  // which polygon holds a point: a cell inside one is known at once, a cell on a border asks the polygons
  cellMap(city, list, step) {
    const S = city.size, nx = Math.ceil((S.x1 - S.x0) / step), nz = Math.ceil((S.z1 - S.z0) / step), v = new Uint8Array(nx * nz);   // 0 none, i + 1 inside, 255 ask
    for (let k = list.length - 1; k >= 0; k--) {
      const p = list[k].poly, xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), clampI = (x, n) => Utils.clamp(x, 0, n - 1);
      const i0 = clampI(Math.floor((Math.min(...xs) - S.x0) / step), nx), i1 = clampI(Math.floor((Math.max(...xs) - S.x0) / step), nx), j0 = clampI(Math.floor((Math.min(...zs) - S.z0) / step), nz), j1 = clampI(Math.floor((Math.max(...zs) - S.z0) / step), nz);
      // the edges mark the cells they touch; what is left of a row between them is all inside or all outside
      const w = i1 - i0 + 1, edge = new Uint8Array(w * (j1 - j0 + 1)), near = step * 0.72;
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
        const ax = p[b][0], az = p[b][1], dx = p[a][0] - ax, dz = p[a][1] - az, l2 = dx * dx + dz * dz || 1;
        const n0 = Math.max(j0, Math.floor((Math.min(az, p[a][1]) - near - S.z0) / step - 0.5)), n1 = Math.min(j1, Math.ceil((Math.max(az, p[a][1]) + near - S.z0) / step));
        const m0 = Math.max(i0, Math.floor((Math.min(ax, p[a][0]) - near - S.x0) / step - 0.5)), m1 = Math.min(i1, Math.ceil((Math.max(ax, p[a][0]) + near - S.x0) / step));
        for (let j = n0; j <= n1; j++) for (let i = m0; i <= m1; i++) {
          const x = S.x0 + (i + 0.5) * step - ax, z = S.z0 + (j + 0.5) * step - az; let t = (x * dx + z * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x - dx * t, ez = z - dz * t; if (Math.sqrt(ex * ex + ez * ez) < near) edge[(j - j0) * w + i - i0] = 1;
        }
      }
      for (let j = j0; j <= j1; j++) for (let i = i0, known = false, is = false; i <= i1; i++) {
        const q = j * nx + i; if (edge[(j - j0) * w + i - i0]) { v[q] = 255; known = false; continue; }
        if (!known) { is = CityRoads.inside(p, S.x0 + (i + 0.5) * step, S.z0 + (j + 0.5) * step); known = true; }
        if (is) v[q] = k + 1;
      }
    }
    return { step, nx, nz, v, list, x0: S.x0, z0: S.z0 };
  },
  ask(m, x, z) {
    const i = Math.floor((x - m.x0) / m.step), j = Math.floor((z - m.z0) / m.step); if (i < 0 || j < 0 || i >= m.nx || j >= m.nz) return -1;
    const v = m.v[j * m.nx + i]; if (v !== 255) return v - 1;
    for (let k = 0; k < m.list.length; k++) if (CityRoads.inside(m.list[k].poly, x, z)) return k;
    return -1;
  },
  askQ(m) {
    const x = this.Q[0], z = this.Q[1], i = Math.floor((x - m.x0) / m.step), j = Math.floor((z - m.z0) / m.step); if (i < 0 || j < 0 || i >= m.nx || j >= m.nz) return -1;
    const v = m.v[j * m.nx + i]; return v !== 255 ? v - 1 : this.ask(m, x, z);
  },
  areas(city) { city.districtMap = this.cellMap(city, city.districts, 25); },
  lotCells(city, lots) { city.lotMap = this.cellMap(city, lots, 10); },

  indexRoads(city, raw) {
    const S = city.size, c = CITY_RULES.cell, nx = Math.ceil((S.x1 - S.x0) / c), nz = Math.ceil((S.z1 - S.z0) / c);
    let n = 0; for (const r of city.roads) n += r.pts.length - 1;
    // per piece: ax az ay bx bz by atx atz btx btz ga gb
    const seg = { n, f: new Float64Array(n * 12), hw: new Float64Array(n), road: new Int32Array(n), level: new Uint8Array(n), s0: new Float64Array(n), len: new Float64Array(n), mouth: new Uint8Array(n) };
    const cx = (x) => Utils.clamp(Math.floor((x - S.x0) / c), 0, nx - 1), cz = (z) => Utils.clamp(Math.floor((z - S.z0) / c), 0, nz - 1), count = new Int32Array(nx * nz + 1), put = [];
    let q = 0;
    for (const r of city.roads) {
      r.seg = q;
      for (let i = 0; i + 1 < r.pts.length; i++, q++) {
        const a = r.pts[i], b = r.pts[i + 1], pad = r.width / 2 + CITY_RULES.apron + 1;
        seg.f.set([a.x, a.z, a.y, b.x, b.z, b.y, a.tx, a.tz, b.tx, b.tz, a.g, b.g], q * 12);
        seg.hw[q] = r.width / 2; seg.road[q] = r.i; seg.level[q] = r.level === 'bridge' ? 1 : r.level === 'tunnel' ? 2 : 0; seg.s0[q] = a.s; seg.len[q] = b.s - a.s;
        seg.mouth[q] = r.level === 'tunnel' && ((a.s < 20 && raw[r.i].a.open) || (b.s > r.length - 20 && raw[r.i].b.open)) ? 1 : 0;
        const x0 = cx(Math.min(a.x, b.x) - pad), x1 = cx(Math.max(a.x, b.x) + pad), z0 = cz(Math.min(a.z, b.z) - pad), z1 = cz(Math.max(a.z, b.z) + pad);
        for (let j = z0; j <= z1; j++) for (let k = x0; k <= x1; k++) { put.push(j * nx + k, q); count[j * nx + k + 1]++; }
      }
    }
    for (let i = 0; i < nx * nz; i++) count[i + 1] += count[i];
    const items = new Int32Array(put.length / 2), at = count.slice(); for (let i = 0; i < put.length; i += 2) items[at[put[i]]++] = put[i + 1];
    city.seg = seg; city.index = { nx, nz, x0: S.x0, z0: S.z0, c, cx, cz, start: count, items };
    // plates of the crossings
    const plate = city.plate = new Map(); city.nodeCells = new Map();
    city.nodes.forEach((m, i) => {
      const k = Math.floor(m.x / 60) * 4096 + Math.floor(m.z / 60); let l = city.nodeCells.get(k); if (!l) city.nodeCells.set(k, l = []); l.push(m);
      if (!m.r) return;
      const pad = m.r + CITY_RULES.apron;
      for (let j = cz(m.z - pad); j <= cz(m.z + pad); j++) for (let e = cx(m.x - pad); e <= cx(m.x + pad); e++) { let p = plate.get(j * nx + e); if (!p) plate.set(j * nx + e, p = []); p.push(i); }
    });
    city.hasPlate = new Uint8Array(nx * nz); for (const k of plate.keys()) city.hasPlate[k] = 1;
    city.nodesNear = (x, z, r) => { const out = []; for (let i = Math.floor((x - r) / 60); i <= Math.floor((x + r) / 60); i++) for (let j = Math.floor((z - r) / 60); j <= Math.floor((z + r) / 60); j++) for (const m of city.nodeCells.get(i * 4096 + j) || []) if (Math.hypot(m.x - x, m.z - z) < r) out.push(m); return out; };
  },

  // beside the water that is drawn nobody sinks: where two rivers meet a corner of the bed lies outside of both
  drySpots(city) {
    const T = city.terrain, W = T.water;
    for (let k = 0; k < T.wet.length; k++) {
      const w = T.wet[k] > 1 ? W[T.wet[k] - 1] : null; if (!w) continue; const x = T.x0 + (k % T.nx) * T.step, z = T.z0 + Math.floor(k / T.nx) * T.step;
      if (!W.some((q) => CityRoads.inside(q.poly, x, z)) && CityRoads.edgeDist(w.poly, x, z) > 2.5) T.wet[k] = 0;
    }
  },
  indexSolids(city) {
    const I = city.index, list = [], count = new Int32Array(I.nx * I.nz + 1), put = [];
    // a wall, a box and a post have one shape: hits() reads them without garbage
    const one = (o) => ({ t: o.t, x0: o.x0 || 0, z0: o.z0 || 0, dx: o.dx || 0, dz: o.dz || 0, l2: o.l2 || 0, x: o.x || 0, z: o.z || 0, sn: o.sn || 0, cs: o.cs || 0, w: o.w || 0, d: o.d || 0, r: o.r || 0, y0: o.y0, y1: o.y1, kind: o.kind, prop: o.prop });
    const add = (o, x0, z0, x1, z1) => { const k = list.length; list.push(one(o)); for (let j = I.cz(z0); j <= I.cz(z1); j++) for (let i = I.cx(x0); i <= I.cx(x1); i++) { put.push(j * I.nx + i, k); count[j * I.nx + i + 1]++; } };
    city.walls.forEach((w) => add({ t: 0, x0: w.x0, z0: w.z0, dx: w.x1 - w.x0, dz: w.z1 - w.z0, l2: (w.x1 - w.x0) ** 2 + (w.z1 - w.z0) ** 2 || 1, y0: w.y - 1.6, y1: w.y + w.h, kind: w.kind, prop: -1 },
      Math.min(w.x0, w.x1) - 0.3, Math.min(w.z0, w.z1) - 0.3, Math.max(w.x0, w.x1) + 0.3, Math.max(w.z0, w.z1) + 0.3));
    const box = (b, kind) => { const r = CityFill.corners(b), xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); add({ t: 1, x: b.x, z: b.z, sn: Math.sin(b.a), cs: Math.cos(b.a), w: b.w / 2, d: b.d / 2, y0: b.y - 2, y1: b.y + b.h, kind, prop: -1 }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); };
    city.blocks.forEach((b) => box(b, 'block'));
    const round = (o, r, h, kind, prop) => add({ t: 2, x: o.x, z: o.z, r, y0: o.y - 1.5, y1: o.y + h, kind, prop }, o.x - r, o.z - r, o.x + r, o.z + r);
    city.landmarks.forEach((m) => { if (m.r) round(m, m.r, m.h, 'landmark', -1); else box(m, 'landmark'); });
    city.props.forEach((p, i) => { if (p.solid) round(p, p.r, 5, 'prop', i); });
    // the sides and the back of a jump
    for (const r of city.ramps) {
      const f = [Math.sin(r.a), Math.cos(r.a)], n = [-Math.cos(r.a), Math.sin(r.a)], p = (u, v) => [r.x + f[0] * u + n[0] * v, r.z + f[1] * u + n[1] * v];
      const w = (a, b, h) => { const o = { x0: a[0], z0: a[1], x1: b[0], z1: b[1] }; add({ t: 0, x0: o.x0, z0: o.z0, dx: o.x1 - o.x0, dz: o.z1 - o.z0, l2: (o.x1 - o.x0) ** 2 + (o.z1 - o.z0) ** 2, y0: r.y - 1.6, y1: r.y + h, kind: 'ramp', prop: -1 }, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])); };
      for (const s of [-1, 1]) { w(p(0, s * r.w / 2), p(r.l / 4, s * r.w / 2), r.h * 0.45); w(p(r.l / 4, s * r.w / 2), p(r.l / 2, s * r.w / 2), r.h * 0.7); }
      w(p(r.l / 2, -r.w / 2), p(r.l / 2, r.w / 2), r.h * 0.72);
    }
    for (let i = 0; i < I.nx * I.nz; i++) count[i + 1] += count[i];
    const items = new Int32Array(put.length / 2), at = count.slice(); for (let i = 0; i < put.length; i += 2) items[at[put[i]]++] = put[i + 1];
    city.solid = { list, start: count, items, stamp: new Int32Array(list.length), tick: 0 };
  },

  // ---------- questions ----------
  // the height of the land without roads, jumps and bridges; the renderer draws the same triangles (diagonal from (i, j) to (i + 1, j + 1))
  terrain(city, x, z) { return CityRoads.sample(city.terrain, x, z); },
  districtAt(city, x, z) { const k = this.ask(city.districtMap, x, z); return k < 0 ? 'hills' : city.districts[k].id; },
  lotAt(city, x, z) { return this.ask(city.lotMap, x, z); },
  setTide(city, level) { city.tide.level = level; city.tide.y = city.tide.low + (city.tide.high - city.tide.low) * level; city.terrain.water[0].y = city.tide.y; },

  _g: { y: 0, nx: 0, ny: 1, nz: 0, surface: 'grass', road: -1, lot: -1, district: 'hills', water: 0 },
  // y: the height of the asker (null = from above); the answer is reused by the next call
  ground(city, x, z, y) { const Q = this.Q, any = y === null || y === undefined; Q[0] = x; Q[1] = z; Q[2] = any ? 0 : y; return this.groundQ(city, any); },
  // the same with x, z and y in City.Q, and hitsQ with x, z, y and r: numbers handed over like this leave nothing on the heap (cars ask some fifty times a step)
  Q: new Float64Array(4),
  groundQ(city, any) {
    const x = this.Q[0], z = this.Q[1], y = this.Q[2], out = this._g, I = city.index, S = city.seg, f = S.f, apron = CITY_RULES.apron, T = city.terrain;
    let ci = Math.floor((x - I.x0) / I.c), cj = Math.floor((z - I.z0) / I.c); ci = ci < 0 ? 0 : ci >= I.nx ? I.nx - 1 : ci; cj = cj < 0 ? 0 : cj >= I.nz ? I.nz - 1 : cj;
    const cell = cj * I.nx + ci;
    let W = 0, H = 0, NX = 0, NZ = 0, max = 0, bestW = 0, bestQ = -1, bestLat = 0, deck = -1e9, tun = false;
    for (let k = I.start[cell], e = I.start[cell + 1]; k < e; k++) {
      const q = I.items[k], o = q * 12, px = x - f[o], pz = z - f[o + 1], f0 = px * f[o + 6] + pz * f[o + 7]; if (f0 < 0) continue;
      const f1 = (x - f[o + 3]) * f[o + 8] + (z - f[o + 4]) * f[o + 9]; if (f1 >= 0) continue;
      const t = f0 / (f0 - f1), tx = f[o + 6] + (f[o + 8] - f[o + 6]) * t, tz = f[o + 7] + (f[o + 9] - f[o + 7]) * t;
      const ex = px - (f[o + 3] - f[o]) * t, ez = pz - (f[o + 4] - f[o + 1]) * t, lat = -ex * tz + ez * tx, al = lat < 0 ? -lat : lat, hw = S.hw[q], lv = S.level[q];
      if (al > hw + (lv ? 1.3 : apron)) continue;
      const h = f[o + 2] + (f[o + 5] - f[o + 2]) * t;
      if (lv === 1) { if (!any && h > y + 1.6) continue; } else if (lv === 2) { if (any || y > h + 4.6 || y < h - 3) continue; }
      if (lv === 2 && !tun) { tun = true; W = H = NX = NZ = max = bestW = 0; bestQ = -1; deck = h; } else if (tun && Math.abs(h - deck) > 2.5) continue;
      if (!tun && h > deck + 2.6) { W = H = NX = NZ = max = bestW = 0; bestQ = -1; } else if (!tun && h < deck - 2.6) continue;   // the upper one of two
      if (h > deck) deck = h;
      const w = lv || al <= hw ? 1 : 1 - (al - hw) / apron, u = w / (1.02 - w), g = f[o + 10] + (f[o + 11] - f[o + 10]) * t;
      W += u; H += u * h; NX -= u * g * tx; NZ -= u * g * tz; if (w > max) max = w;
      if (u > bestW) { bestW = u; bestQ = q; bestLat = al; }
    }
    if (city.hasPlate[cell]) for (const i of city.plate.get(cell)) {
      const n = city.nodes[i], d = Math.hypot(x - n.x, z - n.z); if (d > n.r + apron) continue;
      if ((!any && n.y > y + 2.6) || n.y < deck - 2.6 || (tun && Math.abs(n.y - deck) > 2.5)) continue;
      if (n.y > deck + 2.6) { W = H = NX = NZ = max = bestW = 0; bestQ = -1; deck = n.y; }
      const w = d <= n.r ? 1 : 1 - (d - n.r) / apron, u = w / (1.02 - w); W += u; H += u * n.y; if (w > max) max = w;
      if (u > bestW + 1e-9 && bestQ < 0) { bestQ = city.roads[n.roads[0]].seg; bestLat = d <= n.r ? 0 : 99; bestW = u; }
    }
    // the land
    let u = (x - T.x0) / T.step, v = (z - T.z0) / T.step; u = u < 0 ? 0 : u > T.nx - 1.001 ? T.nx - 1.001 : u; v = v < 0 ? 0 : v > T.nz - 1.001 ? T.nz - 1.001 : v;
    const i = u | 0, j = v | 0, m = j * T.nx + i, a = u - i, b = v - j, h = T.h, h00 = h[m], h11 = h[m + T.nx + 1]; let hx, hz;
    if (a > b) { const h10 = h[m + 1]; hx = h10 - h00; hz = h11 - h10; } else { const h01 = h[m + T.nx]; hz = h01 - h00; hx = h11 - h01; }
    const land = h00 + hx * a + hz * b, mix = max >= 0.999 || (W && land < H / W - 2.5) || tun ? (W ? 1 : 0) : max;
    let yy = land, sx = -hx / T.step, sz = -hz / T.step;
    if (W) { yy = land + (H / W - land) * mix; sx += (NX / W - sx) * mix; sz += (NZ / W - sz) * mix; }
    this.Q[0] = x; this.Q[1] = z; out.lot = this.askQ(city.lotMap); const di = this.askQ(city.districtMap); out.district = di < 0 ? 'hills' : city.districts[di].id; out.road = -1;
    if (city.rampCells.has(cell)) for (const r of city.ramps) {
      const dx = x - r.x, dz = z - r.z, sn = Math.sin(r.a), cs = Math.cos(r.a), al = dx * sn + dz * cs, la = -dx * cs + dz * sn;
      if (Math.abs(la) < r.w / 2 && Math.abs(al) < r.l / 2) { const top = r.y + r.h * (al / r.l + 0.5); if (top > yy) { yy = top; sx = -sn * r.h / r.l; sz = -cs * r.h / r.l; out.surface = 'metal'; out.lot = -2; } }
    }
    const len = 1 / Math.sqrt(sx * sx + sz * sz + 1); out.y = yy; out.nx = sx * len; out.ny = len; out.nz = sz * len;
    if (out.lot === -2) out.lot = this.lotAt(city, x, z);
    else if (bestQ >= 0 && bestLat <= S.hw[bestQ] + 0.4) { out.road = S.road[bestQ]; out.surface = city.roads[out.road].surface; }
    else if (out.lot >= 0) out.surface = city.lots[out.lot].surface;
    else if (max > 0.1 && bestQ >= 0 && city.roads[S.road[bestQ]].build > 0.3) out.surface = 'concrete';      // the pavement
    else out.surface = yy < 1.4 && z > 850 ? (x < -1120 && yy > 0 ? 'concrete' : 'sand') : out.district === 'harbour' && yy < 4 ? 'concrete' : out.district === 'iron' && x < 2260 && z < 440 && z > -640 ? 'gravel' : 'grass';
    const k = T.wet[m], wl = k ? T.water[k - 1].y : 0; out.water = k && wl > yy ? wl - yy : 0;
    return out;
  },

  _q: [],
  // solid things that a circle touches: fills out[0…n−1] with the way out (nx, nz) and the depth
  hits(city, x, z, y, r, out) { const Q = this.Q; Q[0] = x; Q[1] = z; Q[2] = y; Q[3] = r; return this.hitsQ(city, out); },
  hitsQ(city, out) {
    const x = this.Q[0], z = this.Q[1], y = this.Q[2], r = this.Q[3], I = city.index, S = city.solid, tick = ++S.tick; let n = 0;
    let x0 = Math.floor((x - r - I.x0) / I.c), x1 = Math.floor((x + r - I.x0) / I.c), z0 = Math.floor((z - r - I.z0) / I.c), z1 = Math.floor((z + r - I.z0) / I.c);
    x0 = x0 < 0 ? 0 : x0 >= I.nx ? I.nx - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= I.nx ? I.nx - 1 : x1; z0 = z0 < 0 ? 0 : z0 >= I.nz ? I.nz - 1 : z0; z1 = z1 < 0 ? 0 : z1 >= I.nz ? I.nz - 1 : z1;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) for (let c = j * I.nx + i, k = S.start[c], e = S.start[c + 1]; k < e; k++) {
      const id = S.items[k]; if (S.stamp[id] === tick) continue; S.stamp[id] = tick;
      const o = S.list[id]; if (y < o.y0 || y > o.y1) continue;
      let nx, nz, d;
      if (o.t === 1) {
        const px = x - o.x, pz = z - o.z, p = px * o.cs - pz * o.sn, q = px * o.sn + pz * o.cs, ap = Math.abs(p) - o.w, aq = Math.abs(q) - o.d;
        if (ap > r || aq > r) continue;
        let u = 0, v = 0;
        if (ap > 0 && aq > 0) { const l = Math.hypot(ap, aq); if (l >= r) continue; d = r - l; u = ap / l * Math.sign(p); v = aq / l * Math.sign(q); } else if (ap > aq) { d = r - ap; u = p < 0 ? -1 : 1; } else { d = r - aq; v = q < 0 ? -1 : 1; }
        nx = u * o.cs + v * o.sn; nz = -u * o.sn + v * o.cs;
      } else {
        let ex, ez, rr = r;
        if (o.t === 0) { let t = ((x - o.x0) * o.dx + (z - o.z0) * o.dz) / o.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; ex = x - o.x0 - o.dx * t; ez = z - o.z0 - o.dz * t; rr = r + 0.15; } else { ex = x - o.x; ez = z - o.z; rr = r + o.r; }
        const l2 = ex * ex + ez * ez; if (l2 >= rr * rr) continue;
        const l = Math.sqrt(l2); d = rr - l; if (l > 1e-6) { nx = ex / l; nz = ez / l; } else { nx = 1; nz = 0; }
      }
      const h = out[n] || (out[n] = { nx: 0, nz: 0, depth: 0, kind: '', prop: -1 }); h.nx = nx; h.nz = nz; h.depth = d; h.kind = o.kind; h.prop = o.prop; n++;
    }
    const B = city.barriers; if (B) for (let k = 0; k < B.length; k++) {
      const b = B[k], px = x - b.x, pz = z - b.z; if (px > b.reach + r || px < -b.reach - r || pz > b.reach + r || pz < -b.reach - r || y < b.y - 1.6 || y > b.y + 3) continue;
      let t = ((x - b.x0) * (b.x1 - b.x0) + (z - b.z0) * (b.z1 - b.z0)) / b.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - b.x0 - (b.x1 - b.x0) * t, ez = z - b.z0 - (b.z1 - b.z0) * t, l = Math.sqrt(ex * ex + ez * ez), rr = r + 0.3; if (l >= rr || l < 1e-6) continue;
      const h = out[n] || (out[n] = { nx: 0, nz: 0, depth: 0, kind: '', prop: -1 }); h.nx = ex / l; h.nz = ez / l; h.depth = rr - l; h.kind = 'barrier'; h.prop = -1; n++;
    }
    return n;
  },
  // barriers of a race, solid as long as they stand: [{x0, z0, x1, z1, y}] or null
  setBarriers(city, list) {
    if (list) for (const b of list) { b.x = (b.x0 + b.x1) / 2; b.z = (b.z0 + b.z1) / 2; b.l2 = (b.x1 - b.x0) ** 2 + (b.z1 - b.z0) ** 2 || 1; b.reach = Math.sqrt(b.l2) / 2 + 0.5; }
    city.barriers = list && list.length ? list : null;
  },

  // ok(road) may refuse roads; y (optional) prefers the road at that height. road −1 when nothing is within 600 m
  nearestRoad(city, x, z, y, ok) {
    const I = city.index, S = city.seg, f = S.f, ci = I.cx(x), cj = I.cz(z); let best = 1e9, bq = -1, bt = 0, real = 0;
    for (let ring = 0; ring < 40; ring++) {
      if (bq >= 0 && (ring - 1) * I.c > best) break;
      for (let j = cj - ring; j <= cj + ring; j++) for (let i = ci - ring; i <= ci + ring; i += (j === cj - ring || j === cj + ring) ? 1 : Math.max(1, ring * 2)) {
        if (i < 0 || j < 0 || i >= I.nx || j >= I.nz) continue;
        for (let c = j * I.nx + i, k = I.start[c], e = I.start[c + 1]; k < e; k++) {
          const q = I.items[k]; if (ok && !ok(city.roads[S.road[q]])) continue;
          const o = q * 12, dx = f[o + 3] - f[o], dz = f[o + 4] - f[o + 1]; let t = ((x - f[o]) * dx + (z - f[o + 1]) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = Math.hypot(x - f[o] - dx * t, z - f[o + 1] - dz * t), cost = d + (y === null || y === undefined ? (S.level[q] === 2 ? 30 : 0) : Math.max(0, Math.abs(f[o + 2] + (f[o + 5] - f[o + 2]) * t - y) - 2) * 4);
          if (cost < best) { best = cost; real = d; bq = q; bt = t; }
        }
      }
    }
    if (bq < 0) return { road: -1, s: 0, side: 0, dist: 1e9 };
    const o = bq * 12, tx = f[o + 6] + (f[o + 8] - f[o + 6]) * bt, tz = f[o + 7] + (f[o + 9] - f[o + 7]) * bt, ex = x - f[o] - (f[o + 3] - f[o]) * bt, ez = z - f[o + 1] - (f[o + 4] - f[o + 1]) * bt;
    return { road: S.road[bq], s: S.s0[bq] + S.len[bq] * bt, side: -ex * tz + ez * tx, dist: real };
  },
  at(city, road, s, side = 0) {
    const p = city.roads[road].pts; let a = 0, b = p.length - 2; s = Utils.clamp(s, 0, city.roads[road].length);
    while (a < b) { const c = (a + b + 1) >> 1; if (p[c].s <= s) a = c; else b = c - 1; }
    const q = p[a], r = p[a + 1], t = (s - q.s) / (r.s - q.s || 1); let tx = q.tx + (r.tx - q.tx) * t, tz = q.tz + (r.tz - q.tz) * t; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return { x: q.x + (r.x - q.x) * t - tz * side, y: q.y + (r.y - q.y) * t, z: q.z + (r.z - q.z) * t + tx * side, a: Math.atan2(tx, tz) };
  },
  // the middle of a lane, metres to the right of the road's line; dir 1 = along the points, −1 = against; k = 0 is the lane at the kerb
  lane(city, road, dir, k = 0) {
    const r = city.roads[road], w = r.width - (r.kind === 'lane' ? 0.6 : 1.4);
    if (r.oneway) { const lw = w / r.lanes; return w / 2 - lw * (Math.min(k, r.lanes - 1) + 0.5); }
    const n = Math.max(1, Math.floor(r.lanes / 2)), lw = w / 2 / n; return dir * (w / 2 - lw * (Math.min(k, n - 1) + 0.5));
  },

  // the quickest way; avoid: Set of road indexes or a function(road) → true; tide: true opens the Low Road; wrong ways cost four times their length
  route(city, from, to, { avoid, tide, strict } = {}) {
    const no = (r) => (r.closed === 'tide' && !tide) || (avoid && (typeof avoid === 'function' ? avoid(r) : avoid.has(r.i)));
    const ok = (r) => r.kind !== 'ramp' && !no(r), A = this.nearestRoad(city, from.x, from.z, from.y, ok), B = this.nearestRoad(city, to.x, to.z, to.y, ok);
    if (A.road < 0 || B.road < 0) return { pts: [], length: 0, roads: [] };
    const speed = { motorway: 1.7, avenue: 1.15, ramp: 1.1, street: 1, lane: 0.72, dirt: 0.7, seabed: 0.9 }, N = city.nodes.length;
    const cost = (r, dir, len) => len / speed[r.kind] * (r.oneway && dir < 0 ? (strict ? 1e6 : 4) : 1);
    const g = new Float64Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), way = new Int32Array(N), done = new Uint8Array(N), heap = [];
    const push = (i, f) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; const t = heap[c]; heap[c] = heap[k]; heap[k] = t; k = c; } } return top; };
    const ra = city.roads[A.road], rb = city.roads[B.road], est = (i) => Math.hypot(city.nodes[i].x - to.x, city.nodes[i].z - to.z) / 1.7;
    let end = 1e12, last = -1, lastDir = 1;
    if (A.road === B.road) { end = cost(ra, B.s >= A.s ? 1 : -1, Math.abs(B.s - A.s)); lastDir = 0; }
    const start = (i, dir, len) => { const c = cost(ra, dir, len); if (c < g[i]) { g[i] = c; prev[i] = -2; way[i] = dir; push(i, c + est(i)); } };
    start(ra.bi, 1, ra.length - A.s); start(ra.ai, -1, A.s);
    while (heap.length) {
      const [f, i] = pop(); if (f > end) break; if (done[i]) continue; done[i] = 1;
      for (const k of city.nodes[i].roads) {
        const r = city.roads[k];
        if (k === B.road) for (const dir of [1, -1]) if ((dir > 0 ? r.ai : r.bi) === i) { const c = g[i] + cost(r, dir, dir > 0 ? B.s : r.length - B.s); if (c < end) { end = c; last = i; lastDir = dir; } }
        if (no(r)) continue;
        for (const dir of [1, -1]) if ((dir > 0 ? r.ai : r.bi) === i) { const j = dir > 0 ? r.bi : r.ai, c = g[i] + cost(r, dir, r.length); if (c < g[j]) { g[j] = c; prev[j] = k; way[j] = dir; push(j, c + est(j)); } }
      }
    }
    if (end >= 1e12) return { pts: [], length: 0, roads: [] };
    const legs = [];
    if (last < 0) legs.push([A.road, A.s, B.s]);
    else {
      legs.push([B.road, lastDir > 0 ? 0 : rb.length, B.s]);
      let i = last; while (prev[i] >= 0) { const r = city.roads[prev[i]]; legs.push(way[i] > 0 ? [r.i, 0, r.length] : [r.i, r.length, 0]); i = way[i] > 0 ? r.ai : r.bi; }
      legs.push(way[i] > 0 ? [A.road, A.s, ra.length] : [A.road, A.s, 0]); legs.reverse();
    }
    return this.follow(city, legs);
  },
  // legs [road, from s, to s] → one line with the corners cut round, good to drive along
  follow(city, legs) {
    const raw = [];
    for (const [ri, s0, s1] of legs) {
      const r = city.roads[ri], dir = s1 >= s0 ? 1 : -1, w = r.width * (r.oneway || r.kind === 'ramp' ? 0.86 : 0.9), put = (x, y, z) => raw.push({ x, y, z, w, surface: r.surface, road: ri, turn: false, s: 0 });
      const a = this.at(city, ri, s0); put(a.x, a.y, a.z);
      const list = dir > 0 ? r.pts : r.pts.slice().reverse(); for (const p of list) if (dir > 0 ? p.s > s0 + 1 && p.s < s1 - 1 : p.s < s0 - 1 && p.s > s1 + 1) put(p.x, p.y, p.z);
      const b = this.at(city, ri, s1); put(b.x, b.y, b.z);
    }
    // round the corners: around a sharp turn the points give way to a curve
    let pts = []; for (const p of raw) { const q = pts[pts.length - 1]; if (!q || Math.hypot(p.x - q.x, p.z - q.z) > 0.8) pts.push(p); }
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      if (a && b) {
        const t = Math.abs(Utils.angle(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z)));
        if (t > 0.5) {
          const cut = Math.min(20, 7 + (p.w + b.w) * 0.35); let q = i + 1, f = 0;
          while (out.length > 1 && Math.hypot(out[out.length - 1].x - p.x, out[out.length - 1].z - p.z) < cut) out.pop();
          while (q < pts.length - 1 && (f = Math.hypot(pts[q].x - p.x, pts[q].z - p.z)) < cut) q++;
          const A = out[out.length - 1] || p, B = pts[q], la = Math.hypot(A.x - p.x, A.z - p.z) || 1, lb = Math.hypot(B.x - p.x, B.z - p.z) || 1;
          const e = (P, l, k) => ({ x: p.x + (P.x - p.x) * k / l, y: p.y + (P.y - p.y) * k / l, z: p.z + (P.z - p.z) * k / l }), u = e(A, la, Math.min(la, cut)), v = e(B, lb, Math.min(lb, cut));
          for (let k = 0; k <= 4; k++) { const m = k / 4, n = 1 - m; out.push({ x: u.x * n * n + 2 * p.x * n * m + v.x * m * m, y: u.y * n * n + 2 * p.y * n * m + v.y * m * m, z: u.z * n * n + 2 * p.z * n * m + v.z * m * m, w: Math.min(p.w, b.w), surface: p.surface, road: m < 0.5 ? p.road : b.road, turn: true, s: 0 }); }
          i = q - 1; continue;
        }
      }
      out.push(p);
    }
    let s = 0; const roads = []; out.forEach((p, i) => { if (i) s += Math.hypot(p.x - out[i - 1].x, p.z - out[i - 1].z); p.s = s; if (roads[roads.length - 1] !== p.road) roads.push(p.road); });
    return { pts: out, length: s, roads, legs };
  },
};
