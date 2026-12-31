'use strict';

// Vesper Drive — what stands beside the roads: plots of the places, rails and walls, houses, containers, lamps, trees.
// Used only by City.compile (sim/city.js), after the roads have their heights. Everything is repeatable by the seed of the city.

const CityFill = {
  // a turned box: x, z the middle, a its heading, w across, d along
  corners(b) {
    const s = Math.sin(b.a), c = Math.cos(b.a), w = b.w / 2, d = b.d / 2;
    return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [b.x + c * p + s * q, b.z - s * p + c * q]);
  },
  boxesMeet(a, b, gap) {
    const dx = b.x - a.x, dz = b.z - a.z, sa = Math.sin(a.a), ca = Math.cos(a.a), sb = Math.sin(b.a), cb = Math.cos(b.a);
    const c = Math.abs(ca * cb + sa * sb), s = Math.abs(ca * sb - sa * cb), aw = a.w / 2 + gap, ad = a.d / 2 + gap, bw = b.w / 2, bd = b.d / 2;
    return Math.abs(dx * ca - dz * sa) < aw + bw * c + bd * s && Math.abs(dx * sa + dz * ca) < ad + bw * s + bd * c
      && Math.abs(dx * cb - dz * sb) < bw + aw * c + ad * s && Math.abs(dx * sb + dz * cb) < bd + aw * s + ad * c;
  },
  // the shortest way between a straight piece and a box (0 when they meet)
  segBox(ax, az, bx, bz, b) {
    const s = Math.sin(b.a), c = Math.cos(b.a), w = b.w / 2, d = b.d / 2;
    const p0 = (ax - b.x) * c - (az - b.z) * s, q0 = (ax - b.x) * s + (az - b.z) * c, p1 = (bx - b.x) * c - (bz - b.z) * s, q1 = (bx - b.x) * s + (bz - b.z) * c;
    let t0 = 0, t1 = 1; const dp = p1 - p0, dq = q1 - q0; let hit = true;
    for (let k = 0; k < 2; k++) {
      const o = k ? q0 : p0, v = k ? dq : dp, m = k ? d : w;
      if (Math.abs(v) < 1e-9) { if (Math.abs(o) > m) hit = false; continue; }
      let u = (-m - o) / v, r = (m - o) / v; if (u > r) { const x = u; u = r; r = x; } if (u > t0) t0 = u; if (r < t1) t1 = r;
    }
    if (hit && t0 <= t1) return 0;
    const out = (p, q) => { const e = Math.max(0, Math.abs(p) - w), f = Math.max(0, Math.abs(q) - d); return e === 0 ? f : f === 0 ? e : Math.hypot(e, f); }; let best = Math.min(out(p0, q0), out(p1, q1));
    const l2 = dp * dp + dq * dq || 1;
    for (let k = 0; k < 4; k++) { const u = k < 2 ? -w : w, v = k & 1 ? d : -d, t = Utils.clamp(((u - p0) * dp + (v - q0) * dq) / l2, 0, 1); best = Math.min(best, Math.hypot(u - p0 - dp * t, v - q0 - dq * t)); }
    return best;
  },

  // the plot of a place lies beside the nearest road and looks at it
  plots(C, city) {
    const out = [];
    for (const p of C.places) {
      const [w, d] = p.plot, n = City.nearestRoad(city, p.x, p.z, null, (r) => r.level === 'ground' && !['motorway', 'ramp', 'seabed'].includes(r.kind)), r = city.roads[n.road];
      let s = Utils.clamp(n.s, Math.min(r.length / 2, w / 2 + r.a0), Math.max(r.length / 2, r.length - w / 2 - r.b0));
      const side = n.side >= 0 ? 1 : -1, off = side * (r.width / 2 + 1 + d / 2), q = City.at(city, n.road, s, off), a = q.a + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      const plot = { id: p.id, type: p.type, x: q.x, z: q.z, y: q.y, a: Utils.angle(a), w, d, road: n.road, def: p };
      out.push(plot);
    }
    return out;
  },

  run(C, city) {
    this.city = city; this.C = C; this.cells = new Map(); city.walls = []; city.blocks = []; city.props = []; city.places = []; city.landmarks = []; city.halls = [];
    this.keep = [];         // boxes that stay free of houses
    this.placesOf(); this.landmarksOf(); this.hallsOf(); this.wallsOf(); this.quaysOf(); this.housesOf(); this.yardsOf(); this.propsOf();
  },
  // nothing solid may reach into a road: free metres to every road near a box
  clear(b, extra, own) {
    const c = this.city, R = c.index, round = Math.hypot(b.w, b.d) / 2, r = round + 16, x0 = R.cx(b.x - r), x1 = R.cx(b.x + r), z0 = R.cz(b.z - r), z1 = R.cz(b.z + r), S = c.seg;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) for (let k = R.start[j * R.nx + i], e = R.start[j * R.nx + i + 1]; k < e; k++) {
      const q = R.items[k], o = q * 12, road = c.roads[S.road[q]];
      if (road.level === 'tunnel' && !S.mouth[q]) continue;
      const free = extra !== null ? extra : ROAD_KINDS[road.kind].free, need = road.width / 2 + (S.road[q] === own ? Math.min(free, ROAD_KINDS[road.kind].free) - 0.05 : free);
      // too far for the round hull of the box: no need to ask closely
      const f = S.f, ax = f[o], az = f[o + 1], dx = f[o + 3] - ax, dz = f[o + 4] - az; let t = ((b.x - ax) * dx + (b.z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = b.x - ax - dx * t, ez = b.z - az - dz * t, far = need + round + 0.01; if (ex * ex + ez * ez > far * far) continue;
      if (this.segBox(ax, az, f[o + 3], f[o + 4], b) < need) return false;
    }
    for (const n of c.nodesNear(b.x, b.z, r + 12)) if (n.r && this.segBox(n.x, n.z, n.x + 0.01, n.z, b) < n.r + (extra === null ? 2 : extra * 0.5)) return false;
    return true;
  },
  // the same for a small thing: a circle
  clearSpot(x, z, r, extra) {
    const c = this.city, R = c.index, S = c.seg, f = S.f, k = R.cz(z) * R.nx + R.cx(x);           // the cells reach 5 m beyond a road
    for (let j = R.start[k], e = R.start[k + 1]; j < e; j++) {
      const q = R.items[j], o = q * 12; if (S.level[q] === 2 && !S.mouth[q]) continue;
      const dx = f[o + 3] - f[o], dz = f[o + 4] - f[o + 1]; let t = ((x - f[o]) * dx + (z - f[o + 1]) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - f[o] - dx * t, ez = z - f[o + 1] - dz * t, m = S.hw[q] + extra + r; if (ex * ex + ez * ez < m * m) return false;
    }
    const p = c.plate.get(k); if (p) for (const i of p) { const n = c.nodes[i]; if (Math.hypot(n.x - x, n.z - z) < n.r + extra * 0.5 + r) return false; }
    return true;
  },
  hashAdd(b) {
    const r = Math.hypot(b.w, b.d) / 2;
    for (let i = Math.floor((b.x - r) / 50); i <= Math.floor((b.x + r) / 50); i++) for (let j = Math.floor((b.z - r) / 50); j <= Math.floor((b.z + r) / 50); j++) { const k = i * 4096 + j; let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push(b); }
  },
  taken(b, gap) {
    const own = Math.hypot(b.w, b.d) / 2, r = own + gap;
    for (let i = Math.floor((b.x - r) / 50); i <= Math.floor((b.x + r) / 50); i++) for (let j = Math.floor((b.z - r) / 50); j <= Math.floor((b.z + r) / 50); j++) {
      const l = this.cells.get(i * 4096 + j); if (!l) continue;
      for (let k = 0; k < l.length; k++) {          // round hulls apart: the boxes cannot meet
        const o = l[k], dx = o.x - b.x, dz = o.z - b.z, far = own + gap * 1.42 + Math.sqrt(o.w * o.w + o.d * o.d) / 2 + 0.01;
        if (dx * dx + dz * dz <= far * far && this.boxesMeet(b, o, gap)) return true;
      }
    }
    return false;
  },
  // dry and even enough? gives the height of the foot, or null
  foot(b, uneven) {
    const c = this.city, T = c.terrain; let lo = 1e9, hi = -1e9;
    for (const [x, z] of [...this.corners(b), [b.x, b.z]]) {
      const y = City.terrain(c, x, z), k = Math.round((z - T.z0) / T.step) * T.nx + Math.round((x - T.x0) / T.step), w = T.wet[k];
      if (w && y < T.water[w - 1].y + 1.1) return null;
      if (Math.abs(y - T.natural[k]) > 6) return null;
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    return hi - lo > uneven ? null : lo;
  },

  placesOf() {
    const c = this.city, look = { garage: 0.5, shop: 0.5, paint: 0.5, fuel: 0.3 };
    for (const p of c.plots) {
      const f = [Math.sin(p.a), Math.cos(p.a)], y = p.y;
      c.places.push({ id: p.id, type: p.type, name: p.def.name, x: p.x + f[0] * p.d * 0.22, y, z: p.z + f[1] * p.d * 0.22, a: p.a, road: p.road });
      c.lots.push({ id: 'plot-' + p.id, kind: 'plot', name: p.def.name, surface: p.type === 'view' ? 'gravel' : 'concrete', district: City.districtAt(c, p.x, p.z), y, poly: this.corners(p), place: p.id });
      this.hashAdd(p);
      if (look[p.type]) {
        const d = p.d * look[p.type] - 2, b = { x: p.x - f[0] * (p.d / 2 - d / 2 - 1), z: p.z - f[1] * (p.d / 2 - d / 2 - 1), y, a: p.a, w: p.w - 6, d, h: p.type === 'fuel' ? 5 : 8, style: p.type, district: City.districtAt(c, p.x, p.z), seed: Utils.hashText(p.id) % 65536, place: p.id };
        c.blocks.push(b);
      }
    }
  },
  landmarksOf() {
    const c = this.city;
    for (const m of this.C.landmarks) {
      const lot = m.lot && c.lots.find((l) => l.id === m.lot), x = lot ? lot.x + m.dx : m.x, z = lot ? lot.z + m.dz : m.z, a = (m.a || 0) * Math.PI / 180;
      const o = { type: m.type, name: m.name || null, x, z, y: City.terrain(c, x, z), a, w: m.w || m.r * 2, d: m.d || m.r * 2, r: m.r || 0, h: m.h, solid: true };
      c.landmarks.push(o); this.hashAdd(o);
    }
  },
  hallsOf() {
    const c = this.city;
    for (const h of this.C.halls) {
      const n = City.nearestRoad(c, h.x, h.z, null, (r) => r.line === h.road), r = c.roads[n.road], hw = r.width / 2 + 2.2, q = City.at(c, n.road, n.s, 0);
      const hall = { x: q.x, y: q.y, z: q.z, a: q.a, w: hw * 2 + 1, d: h.length, h: h.h, road: n.road, s: n.s };
      c.halls.push(hall); this.keep.push(hall);
      const box = { x: q.x, z: q.z, a: q.a, w: hw * 2 + 16, d: h.length + 6 }; this.hashAdd(box);
      for (const side of [-1, 1]) for (let s = n.s - h.length / 2; s < n.s + h.length / 2 - 1; s += 5) {
        const a = City.at(c, n.road, s, side * hw), b = City.at(c, n.road, Math.min(s + 5, n.s + h.length / 2), side * hw);
        c.walls.push({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, y: Math.min(a.y, b.y), h: h.h, kind: 'wall', hall: c.halls.length - 1 });
      }
    }
  },

  // is there a way through here: another road, the plate of a crossing, the front of a place?
  openAt(x, y, z, own, tight = 0) {
    const line = own >= 0 ? this.city.roads[own].line : null, c = this.city, I = c.index, k = I.cz(z) * I.nx + I.cx(x), S = c.seg;
    for (let q = I.start[k]; q < I.start[k + 1]; q++) {
      const g = I.items[q], r = S.road[g]; if (r === own || c.roads[r].line === line) continue;      // the next piece of the same road goes on, it does not open
      const o = g * 12, ax = S.f[o], az = S.f[o + 1], dx = S.f[o + 3] - ax, dz = S.f[o + 4] - az, t = Utils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.abs(S.f[o + 2] + (S.f[o + 5] - S.f[o + 2]) * t - y) < 3 && Math.hypot(x - ax - dx * t, z - az - dz * t) < c.roads[r].width / 2 + 0.9) return true;
    }
    for (const n of c.nodesNear(x, z, 26)) if (n.r && Math.hypot(n.x - x, n.z - z) < n.r + (own === n ? 0 : 1.5) && Math.abs(n.y - y) < 3) return true;
    for (const p of c.plots) if (Math.abs(p.x - x) < 40 && Math.abs(p.z - z) < 40 && Math.abs((x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a)) < p.w / 2 + 1 - tight && Math.abs((x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a)) < p.d / 2 + 3) return true;
    return false;
  },
  // a wall from a to b, only where nothing is open; the ends are found to a hand's breadth, or a car slips through beside them
  fence(a, b, own, free, made, tight) {
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L / 1.5)), at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }), open = (t) => { if (!free) return false; const p = at(t); return this.openAt(p.x, p.y, p.z, own, tight); };
    const edge = (u, v) => { for (let k = 0; k < 4; k++) { const m = (u + v) / 2; if (open(m)) v = m; else u = m; } return u; };      // u closed, v open
    let from = -1, was = false; const put = (f, e) => { if ((e - f) * L < 0.3) return; const p = at(f), q = at(e); this.city.walls.push({ x0: p.x, z0: p.z, x1: q.x, z1: q.z, y: (p.y + q.y) / 2, ...made }); };
    for (let m = 0; m <= n; m++) { const t = m / n, o = open(t); if (!o && from < 0) from = m ? edge(t, t - 1 / n) : 0; if (o && from >= 0) { put(from, edge(t - 1 / n, t)); from = -1; } was = o; }
    if (!was && from >= 0) put(from, 1);
  },

  // rails on bridges and above steep land, barriers of the motorway, the sides of tunnels; open wherever another road joins
  wallsOf() {
    const c = this.city, R = CITY_RULES, F = R.flight;
    c.roads.forEach((r, i) => {
      const big = r.kind === 'motorway' || r.kind === 'ramp', q = r.pts, hw = r.width / 2;
      for (const side of [-1, 1]) {
        const mid = r.kind === 'motorway' && side < 0;           // the middle of the motorway: one barrier for both halves
        if (mid && !r.first && r.level !== 'tunnel') continue;
        let off = r.level === 'tunnel' ? hw + (mid ? 0.6 : 0.9) : r.level === 'bridge' ? hw + 0.6 : hw + (big ? 0.9 : 1.1);
        if (mid && r.level !== 'tunnel') off = R.haloGap;
        const drop = q.map((p) => {
          if (r.level !== 'ground' || big) return true;
          if (r.kind === 'seabed') return false;
          const f = (d) => City.terrain(c, p.x - p.tz * side * (hw + d), p.z + p.tx * side * (hw + d));
          if (r.kind !== 'dirt' && p.y - Math.min(f(8), f(16)) > R.railDrop + (p.y - f(8) > 1.6 ? 0 : 1.2)) return true;
          for (let d = 4; d <= F.reach; d += 4) if (p.y - f(d) - d * d * F.fall > F.high) return true;      // a car that leaves the road here at speed would fly
          return false;
        });
        const kind = r.level === 'tunnel' ? 'tunnel' : big ? 'barrier' : 'rail', h = r.level === 'tunnel' ? 5.4 : big ? 0.95 : 0.85;
        const pt = (p) => ({ x: p.x - p.tz * side * off, z: p.z + p.tx * side * off, y: p.y });
        for (let k = 0; k + 1 < q.length; k++) {
          if (!(drop[k] && drop[k + 1]) && !(r.level === 'bridge')) continue;
          this.fence(pt(q[k]), pt(q[k + 1]), i, !mid && r.level !== 'tunnel', { h, kind, road: i });
        }
      }
    });
  },

  // a railing along the quays of the rivers, the canals and the harbour, where the land beside the water is flat; a bank between hills has none
  quaysOf() {
    const c = this.city, Q = CITY_RULES.quay, T = c.terrain, sea = this.C.sea;
    for (const w of c.water) {
      const P = w.poly, n = P.length, off = w.tide ? Q.sea : w.bank + Q.off - 3, y0 = w.tide ? this.C.sea.high : w.y; let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
      const out = area > 0 ? 1 : -1, at = (x, z) => ({ x, z, y: City.terrain(c, x, z) });
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * out, nz = -(b[0] - a[0]) / L * out, N = Math.max(1, Math.round(L / 6));
        if (w.tide && (Math.min(a[0], b[0]) < c.size.x0 + 20 || Math.max(a[0], b[0]) > sea.quayTo)) continue;
        for (let k = 0; k < N; k++) {
          const p = at(a[0] + (b[0] - a[0]) * k / N + nx * off, a[1] + (b[1] - a[1]) * k / N + nz * off), q = at(a[0] + (b[0] - a[0]) * (k + 1) / N + nx * off, a[1] + (b[1] - a[1]) * (k + 1) / N + nz * off);
          if (Math.max(p.y, q.y) > y0 + Q.high || Math.min(p.y, q.y) < y0 + Q.low || Math.abs(p.y - q.y) > 1 || Q.open.some((o) => Math.hypot((p.x + q.x) / 2 - o[0], (p.z + q.z) / 2 - o[1]) < o[2])) continue;      // hills, or the mouth of another water
          this.fence(p, q, -1, true, { h: 0.85, kind: 'rail' });
        }
      }
    }
  },

  // the edges that the rules above do not see: the ends of bridges, the mouths of tunnels, crossings high above the land. A car is sent off the road to
  // the side and slantwise, to and fro; where it would come to a step of more than `cliff` a rail closes the road. Runs when the solid things have their
  // grid (City.compile), and again until nothing is found. tools/city-check.js looks for what is left.
  WAYS: [[1, 0], [0.7, 0.7], [0.7, -0.7]],
  // metres to a step up or down on the way (dx, dz) from a place, or 0
  cliff(x, z, y, dx, dz, reach) {
    const c = this.city, G = CITY_RULES.guard, y0 = y; let at = 0, some = false;
    for (let d = 0; d < reach + 1.2 && !some; d += 1.2) { const h = City.ground(c, x + dx * d, z + dz * d, y + 0.6).y; some = d > 0 && Math.abs(h - y) > G.cliff; y = h; }      // a quick look first
    if (!some) return 0; y = y0;
    for (let d = 0; d < reach; d += 0.4) { const g = City.ground(c, x + dx * d, z + dz * d, y + 0.6), h = g.y; if (d && Math.abs(h - y) > G.cliff) { at = d; break; } if (g.water > 1) return 0; y = h; }
    if (!at) return 0; y = y0;                                   // is it closed already?
    for (let d = 0; d <= at; d += 0.4) { const px = x + dx * d, pz = z + dz * d; if (City.hits(c, px, pz, y, 0.95, this._hit)) return 0; y = City.ground(c, px, pz, y + 0.6).y; }
    return at;
  },
  _hit: [],
  // does the land fall or rise beside the plate of a crossing?
  high(n) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (const d of [2, 6]) if (Math.abs(City.terrain(this.city, n.x + Math.sin(a) * (n.r + d), n.z + Math.cos(a) * (n.r + d)) - n.y) > 1.2) return true; } return false; },
  guards(round) {
    const c = this.city, G = CITY_RULES.guard, had = c.walls.length;
    if (!round) {
      const near = c.nodes.filter((n) => new Set(n.roads.map((k) => c.roads[k].level)).size > 1 || (n.r && this.high(n))), at = new Map(), cell = (x, z) => Math.floor(x / 40) * 4096 + Math.floor(z / 40);
      for (const n of near) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = cell(n.x + i * 40, n.z + j * 40); if (!at.has(k)) at.set(k, []); at.get(k).push(n); }
      const by = (m) => (at.get(cell(m.x, m.z)) || []).some((n) => (n.x - m.x) ** 2 + (n.z - m.z) ** 2 < (G.near + n.r) ** 2);
      this.stands = [];
      for (const r of c.roads) if (r.level !== 'tunnel') for (let s = 0; s < r.length + G.step; s += G.step) { const m = City.at(c, r.i, s, 0);
        const all = by(m); for (const side of [-1, 1]) { const d = side * (r.width / 2 + 3); if (all || (r.level === 'ground' && m.y - City.terrain(c, m.x - Math.cos(m.a) * d, m.z + Math.sin(m.a) * d) > 1.6)) this.stands.push({ r, s: Math.min(s, r.length), side, m }); }
      }
    }
    const left = [];
    for (const o of this.stands) {
      const { r, side, m } = o, hw = r.width / 2 - 1, tx = Math.sin(m.a), tz = Math.cos(m.a), rx = -tz * side, rz = tx * side; let bad = 0;
      for (const [a, b] of this.WAYS) if (!City.hits(c, m.x + rx * (hw + 2) + tx * b * 2 / a, m.z + rz * (hw + 2) + tz * b * 2 / a, m.y, 0.9, this._hit) && (bad = this.cliff(m.x + rx * hw, m.z + rz * hw, m.y, rx * a + tx * b, rz * a + tz * b, G.reach))) break;
      if (bad) left.push(o);
    }
    const by = new Map(); for (const o of left) { const k = o.r.i * 2 + (o.side > 0 ? 1 : 0); if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    for (const l of by.values()) for (let i = 0; i < l.length;) {
      let j = i; while (j + 1 < l.length && l[j + 1].s - l[j].s < G.step * 2.5) j++;
      const { r, side } = l[i], off = side * (r.width / 2 + (r.level === 'bridge' ? 0.6 : 1.1)), s0 = Math.max(0, l[i].s - G.more), s1 = Math.min(r.length, l[j].s + G.more), n = Math.max(1, Math.round((s1 - s0) / 6));
      for (let k = 0; k < n; k++) this.fence(City.at(c, r.i, s0 + (s1 - s0) * k / n, off), City.at(c, r.i, s0 + (s1 - s0) * (k + 1) / n, off), r.i, true, { h: 0.85, kind: 'rail', road: r.i }, 4);
      i = j + 1;
    }
    // round the plates of the crossings, between the roads
    if (!round) for (const n of c.nodes) if (n.r && n.roads.some((k) => c.roads[k].level !== 'tunnel')) {
      const N = Math.ceil(n.r * 2 * Math.PI / 1.6), bad = []; let any = false;
      for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a); bad.push(this.cliff(n.x + sx * (n.r - 1), n.z + sz * (n.r - 1), n.y, sx, sz, G.reach) > 0); any = any || bad[k]; }
      if (!any) continue; const R = n.r + 0.8, at = (k) => ({ x: n.x + Math.sin(k / N * Math.PI * 2) * R, y: n.y, z: n.z + Math.cos(k / N * Math.PI * 2) * R });
      for (let k = 0; k < N; k++) if (bad[k] || bad[(k + 1) % N] || bad[(k + N - 1) % N] || bad[(k + 2) % N]) this.fence(at(k), at(k + 1), n, true, { h: 0.85, kind: 'rail' });
    }
    this.stands = left; return c.walls.length - had;
  },

  housesOf() {
    const c = this.city, inLot = (x, z) => { const l = City.lotAt(c, x, z); return l >= 0; };
    const put = (b, style, road) => {
      if (inLot(b.x, b.z)) return false;
      for (const [x, z] of this.corners(b)) if (inLot(x, z)) return false;
      if (this.taken(b, 0.05) || !this.clear(b, null, road)) return false;
      const y = this.foot(b, style.uneven); if (y === null) return false;
      b.y = y; c.blocks.push(b); this.hashAdd(b); return true;
    };
    const order = c.roads.map((r, i) => i).filter((i) => c.roads[i].level === 'ground' && c.roads[i].build > 0).sort((a, b) => c.roads[b].width - c.roads[a].width || a - b);
    const backs = [];
    for (const i of order) {
      const r = c.roads[i], rnd = Utils.rng(this.C.seed * 977 + Utils.hashText(r.name + r.id) + i), free = ROAD_KINDS[r.kind].free;
      for (const side of [-1, 1]) {
        let s = r.a0 + 2;
        while (s < r.length - r.b0 - 8) {
          const mid = City.at(c, i, Math.min(r.length, s + 12), side * 25), D = City.districtAt(c, mid.x, mid.z), base = c.districts.find((d) => d.id === D).style;
          let name = base; const core = Utils.clamp(1 - Math.hypot(mid.x - 150, mid.z - 40) / 720, 0, 1);
          if (base === 'tower' && rnd() > 0.35 + core * 0.55) name = 'podium';
          if ((base === 'hotel' && (mid.z < 1180 || rnd() < 0.25)) || (base !== 'villa' && r.line === 'salt') || (base === 'townhouse' && mid.x < -1760)) name = 'cottage';
          const st = BLOCK_STYLES[name], pick = (a, k = 1) => a[0] + (a[1] - a[0]) * Math.pow(rnd(), k), w = pick(st.w), d = pick(st.d), gap = pick(st.gap);
          if (rnd() > r.build) { s += w * 0.8 + gap; continue; }
          const back = free + (name === 'villa' || name === 'cottage' ? 3 + rnd() * 7 : name === 'townhouse' ? rnd() * 0.5 : rnd() * 3);
          const q = City.at(c, i, Math.min(r.length, s + w / 2), side * (r.width / 2 + back + d / 2));
          const h = name === 'tower' ? 60 + 140 * Math.pow(core, 1.1) * (0.35 + 0.65 * rnd()) : pick(st.h, 1.3);
          const b = { x: q.x, z: q.z, y: 0, a: Utils.angle(q.a + (side > 0 ? Math.PI / 2 : -Math.PI / 2)), w, d, h, style: name, district: D, seed: Math.floor(rnd() * 65536) };
          if (put(b, st, i)) { backs.push([b, st, name, core, rnd()]); s += w + gap; } else s += name === 'townhouse' ? 3 : 7;
        }
      }
    }
    // a second row in the yards behind
    for (const [b, st, name, core, chance] of backs) {
      if (chance > st.back) continue;
      const rnd = Utils.rng(b.seed), f = [Math.sin(b.a), Math.cos(b.a)], d = st.d[0] + (st.d[1] - st.d[0]) * rnd(), away = b.d / 2 + d / 2 + 4 + rnd() * 6;
      put({ x: b.x - f[0] * away, z: b.z - f[1] * away, y: 0, a: b.a, w: b.w * (0.7 + 0.3 * rnd()), d, h: name === 'tower' ? 50 + 90 * core * rnd() : b.h * (0.6 + 0.5 * rnd()), style: name, district: b.district, seed: Math.floor(rnd() * 65536) }, st, -1);
    }
  },

  // rows of containers with wide ways between them
  yardsOf() {
    const c = this.city;
    for (const l of c.lots) {
      if (l.kind !== 'yard') continue;
      const rnd = Utils.rng(this.C.seed + Utils.hashText(l.id)), p = l.poly, a0 = Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1]);   // rows along the first edge
      const u = [Math.sin(a0), Math.cos(a0)], v = [Math.cos(a0), -Math.sin(a0)], R = Math.hypot(p[2][0] - p[0][0], p[2][1] - p[0][1]) / 2;
      for (let i = -R; i < R; i += 26) for (let j = -R; j < R; j += 13.2) {
        if (rnd() < 0.34 || Math.abs(j) < 14) continue;
        const b = { x: l.x + v[0] * i + u[0] * j, z: l.z + v[1] * i + u[1] * j, y: 0, a: a0, w: 2.5 * (1 + Math.floor(rnd() * 3)), d: 12.2, h: 2.6 * (1 + Math.floor(rnd() * 4)), style: 'container', district: l.district, seed: Math.floor(rnd() * 65536) };
        if (!this.corners(b).every(([x, z]) => CityRoads.inside(l.poly, x, z)) || this.taken(b, 0.5) || !this.clear(b, 6, -1)) continue;
        if (c.ramps.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < 34)) continue;
        b.y = City.terrain(c, b.x, b.z); c.blocks.push(b); this.hashAdd(b);
      }
    }
  },

  propsOf() {
    const c = this.city, T = c.terrain;
    const add = (type, x, z, a, solid, r, free) => {
      if (!this.clearSpot(x, z, r, free) || this.taken({ x, z, a: 0, w: r * 2, d: r * 2 }, 0.3)) return false;
      const k = Math.round((z - T.z0) / T.step) * T.nx + Math.round((x - T.x0) / T.step), y = City.ground(c, x, z, null).y, w = T.wet[k];
      if (w && y < T.water[w - 1].y + 0.4) return false;
      if (c.ramps.some((q) => Math.hypot(q.x - x, q.z - z) < 24)) return false;
      c.props.push({ type, x, y, z, a, solid, r }); return true;
    };
    const tree = { glass: 'planetree', old: 'linden', harbour: null, iron: 'birch', coast: 'palm', hills: 'pine' };
    c.roads.forEach((r, i) => {
      if (r.level !== 'ground') return;
      const rnd = Utils.rng(this.C.seed * 31 + i * 7919), hw = r.width / 2;
      const D = r.district, city = r.build > 0 || r.kind === 'motorway' || r.kind === 'ramp', lampStep = r.kind === 'motorway' ? 60 : r.kind === 'lane' ? 34 : 42;
      if (r.kind === 'seabed') { for (let s = 12; s < r.length; s += 22) for (const side of [-1, 1]) { const p = City.at(c, i, s, side * (hw + 1)); c.props.push({ type: 'tidepole', x: p.x, y: p.y, z: p.z, a: p.a, solid: false, r: 0.12 }); } return; }
      if (city || r.kind === 'street' || r.kind === 'avenue') {
        let side = r.first === false ? 1 : rnd() < 0.5 ? 1 : -1;
        for (let s = r.a0 + 6; s < r.length - r.b0 - 4; s += lampStep) {
          const p = City.at(c, i, s, side * (hw + 1.6)); add('lamp', p.x, p.z, Utils.angle(p.a + (side > 0 ? Math.PI / 2 : -Math.PI / 2)), true, 0.18, 1.2);
          if (r.kind !== 'motorway' && r.kind !== 'ramp') side = -side;
        }
      }
      if (r.kind === 'motorway' || r.kind === 'ramp' || r.kind === 'dirt') return;
      const type = tree[D], dense = r.kind === 'lane' ? 90 : D === 'coast' ? 19 : D === 'glass' ? 24 : 38;
      if (type) for (const side of [-1, 1]) for (let s = r.a0 + 10 + rnd() * 10; s < r.length - r.b0 - 6; s += dense * (0.7 + rnd() * 0.6)) { const p = City.at(c, i, s, side * (hw + 2.7)); add(type, p.x, p.z, rnd() * 6, true, 0.3, 2); }
      const small = { glass: ['bench', 'kiosk', 'bin'], old: ['bench', 'barrel', 'planter'], harbour: ['bollard', 'crates', 'cone'], iron: ['crates', 'cone', 'barrel'], coast: ['bench', 'parasol', 'kiosk'], hills: ['bench', 'milestone'] }[D];
      for (let s = r.a0 + 14 + rnd() * 30; s < r.length - r.b0 - 8; s += 55 + rnd() * 60) {
        const t = small[Math.floor(rnd() * small.length)], side = rnd() < 0.5 ? 1 : -1, p = City.at(c, i, s, side * (hw + 2.4)); add(t, p.x, p.z, Utils.angle(p.a + (side > 0 ? Math.PI / 2 : -Math.PI / 2)), t === 'kiosk', t === 'kiosk' ? 1.1 : 0.4, 1.3);
      }
    });
    // names of the streets at the crossings, lights at the big ones
    for (const n of c.nodes) {
      if (n.kind !== 'cross') continue;
      const list = n.roads.map((i) => c.roads[i]), names = new Set(list.map((r) => r.name)), big = list.filter((r) => r.kind === 'avenue' || r.kind === 'street');
      n.signal = list.length > 2 && list.some((r) => r.kind === 'avenue') && big.length > 2 && !list.some((r) => r.line === 'oval' || r.kind === 'ramp');
      n.roads.forEach((i) => {
        const r = c.roads[i], start = r.a === n.id, s = start ? n.r + 1 : r.length - n.r - 1, side = start ? -1 : 1, p = City.at(c, i, Utils.clamp(s, 0, r.length), side * (r.width / 2 + 1.5));   // on the right of a driver who comes to the crossing
        if (n.signal && !(r.oneway && start)) add('signal', p.x, p.z, Utils.angle(p.a + (start ? 0 : Math.PI)), true, 0.16, 1);
      });
      if (names.size > 1) { const r = c.roads[n.roads[0]], s = r.a === n.id ? n.r + 2.5 : r.length - n.r - 2.5, p = City.at(c, n.roads[0], Utils.clamp(s, 0, r.length), r.width / 2 + 2.6); add('sign', p.x, p.z, p.a, false, 0.1, 1.5); }
    }
    // the woods of the hills and single trees of the fields
    const rnd = Utils.rng(this.C.seed * 13), S = this.C.size;
    for (let i = 0, n = 0; i < 30000 && n < CITY_RULES.forest; i++) {
      const x = S.x0 + rnd() * (S.x1 - S.x0), z = S.z0 + rnd() * 3500, D = City.districtAt(c, x, z), wood = CityRoads.noise(x / 210, z / 210, 5);
      const p = D === 'hills' ? (wood > 0.45 ? 0.9 : 0.1) : (D === 'iron' && x > 2300) || x < -1950 || (D === 'coast' && z < 1180) ? (wood > 0.55 ? 0.35 : 0.04) : 0;
      if (rnd() < p && City.lotAt(c, x, z) < 0 && add(D === 'hills' ? 'pine' : rnd() < 0.5 ? 'birch' : 'linden', x, z, rnd() * 6, true, 0.35, 4.5)) n++;
    }
    for (const l of c.lots) if (l.kind === 'park' || l.kind === 'plaza' || l.kind === 'square') {
      const box = l.box;
      for (let i = 0; i < (l.kind === 'park' ? 90 : 26); i++) { const x = box[0] + rnd() * (box[2] - box[0]), z = box[1] + rnd() * (box[3] - box[1]); if (CityRoads.inside(l.poly, x, z)) add(l.kind === 'park' || rnd() < 0.4 ? tree[l.district] : 'bench', x, z, rnd() * 6, true, 0.35, 5); }
    }
    this.squareOf(add); this.meadowOf(add);
  },

  // the wide open slopes of the hills: hay bales in loose rows and clumps of birches and lindens where little stands; 9 m and more from every road
  meadowOf(add) {
    const c = this.city, S = c.size, M = 60, rnd = Utils.rng(this.C.seed * 17), near = new Map(), key = (x, z) => Math.floor(x / M) * 4096 + Math.floor(z / M), tell = (x, z, n) => near.set(key(x, z), (near.get(key(x, z)) || 0) + n);
    const seen = new Set(); for (const r of c.roads) if (r.level === 'ground') for (const p of r.pts) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) seen.add(key(p.x + i * M, p.z + j * M));      // what a driver can see
    for (const b of c.blocks) tell(b.x, b.z, 2); for (const p of c.props) if (p.type === 'pine' || p.type === 'birch' || p.type === 'linden') tell(p.x, p.z, 1);
    for (let z = S.z0; z < S.z1; z += 52) for (let x = S.x0; x < S.x1; x += 52) {
      const mx = x + rnd() * 52, mz = z + rnd() * 52, turn = rnd() * 6.28, dice = rnd(); let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += near.get(key(mx + i * M, mz + j * M)) || 0;
      if (n > 13 || !seen.has(key(mx, mz)) || City.districtAt(c, mx, mz) !== 'hills') continue; const cs = Math.cos(turn), sn = Math.sin(turn), field = CityRoads.noise(mx / 150, mz / 150, 9) > 0.55;
      const at = (type, u, v, a, r) => { const px = mx + cs * u + sn * v, pz = mz - sn * u + cs * v; if (City.lotAt(c, px, pz) < 0) add(type, px, pz, a, true, r, 9); };
      if (field) { for (let k = 0; k < 6; k++) at('bale', (k % 3 - 1) * 13 + rnd() * 4, (k > 2 ? 9 : 0) + rnd() * 3, turn + rnd() * 0.5, 0.8); }
      else if (dice < 0.75) { const type = dice < 0.4 ? 'birch' : 'linden'; for (let k = 0; k < 4; k++) at(type, Math.cos(k * 2.1) * k * 2.6, Math.sin(k * 2.1) * k * 2.6, rnd() * 6, 0.35); }
    }
  },

  // Cathedral Square as a place to drive through: a market in the west, a fountain before the portal, the café in the south, trees in rows round
  // the church, a garden behind it. Metres from the cathedral, +z = before its portal. Lanes of 9 m and more stay free everywhere, and so do
  // 9 m round the lonely café table of data/finds.js at (0, 80). It comes last, so the numbers of all other things stay as they were.
  squareOf(add) {
    const c = this.city, m = c.landmarks.find((q) => q.type === 'cathedral'); if (!m) return;
    const lot = City.lotAt(c, m.x, m.z), old = c.props.filter((p) => Math.abs(p.x - m.x) < 140 && Math.abs(p.z - m.z) < 170), N = Math.PI;
    const put = (type, x, z, a, r) => { const X = m.x + x, Z = m.z + z; if (City.lotAt(c, X, Z) !== lot || old.some((p) => Math.hypot(p.x - X, p.z - Z) < p.r + r + 0.8)) return; add(type, X, Z, a, true, r, 2.4); };
    put('fountain', 0, 56, 0, 4.6);
    for (const z of [46, 64, 82]) for (let x = -86; x <= -50; x += 6) { put('stall', x, z, N, 1.7); put('stall', x, z + 3.8, 0, 1.7); }
    for (const x of [50, 62, 74, 86]) for (const z of [44, 57, 70, 83]) put('linden', x, z, x + z, 0.35);
    for (const x of [56, 80]) for (const z of [50, 76]) put('flowers', x, z, 0, 1.6);
    for (const [x, z] of [[-17, 93], [-10, 97], [10, 97], [17, 93], [22, 86], [-22, 86]]) put('cafe', x, z, x * 0.3, 1.3);
    for (const x of [-30, 30, -66, 66]) for (let z = -108; z <= 30; z += 12.5) put('linden', x, z, x + z, 0.35);
    for (const x of [-48, 48]) for (let z = -102; z <= 24; z += 21) put(z % 2 ? 'flowers' : 'bench', x, z, x > 0 ? -N / 2 : N / 2, z % 2 ? 1.6 : 0.9);
    put('statue', 0, -76, N, 2.4);
    for (let k = 0; k < 8; k++) if (k % 2) put('flowers', Math.sin(k * N / 4) * 17, -76 + Math.cos(k * N / 4) * 17, k * N / 4, 1.6);
    for (const x of [-88, 88]) for (let z = -96; z <= 24; z += 10) put(x > 0 || z > -40 ? 'cafe' : 'stall', x, z, x > 0 ? -N / 2 : N / 2, 1.7);
    for (const [x, z] of [[-24, 40], [24, 40], [-46, 57], [-46, 75], [-46, 93], [44, 64], [44, 90], [-14, -56], [14, -56], [-14, -96], [14, -96]]) put('lamp', x, z, Math.atan2(-x, 40 - z), 0.18);
    for (const x of [-34, 34, -78, 78]) for (let z = -95; z <= 20; z += 25) put('lamp', x, z + (Math.abs(x) > 50 ? 12 : 0), x > 0 ? -N / 2 : N / 2, 0.18);
  },
};
