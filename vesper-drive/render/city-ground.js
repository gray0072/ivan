'use strict';
// The ground of the city: land, roads with kerbs, pavements and crossings, bridges, tunnels, rails, jumps, water, the land beyond the map.
// CityGround.prepare(city, size) sorts everything into chunks once; CityGround.chunk(cx, cz, {G, S, D}) is a generator that draws one chunk
// (G: ground pen, S: solid pen of the middle distance, D: solid pen of what is only seen near).

const CityGround = (() => {
  let city = null, size = 256, T = null, list = null, kindOf = null; const Lr = CityTex.L, key = (cx, cz) => (cx + 64) * 256 + cz + 64;
  const PAVE = { lane: 1.9, street: 3.4, avenue: 4.4 }, KERB = 0.07, DEEP = 0.95;
  const LOT = { plaza: 'slabs', park: 'grass', square: 'cobble', yard: 'yard', slab: 'yard', gravel: 'gravel', quarry: 'dirt', infield: 'grass', funfair: 'slabs', beach: 'sand', island: 'sand', plot: 'yard' }, LAYERS = ['grass', 'sand', 'dirt', 'gravel', 'yard', 'slabs', 'cobble', 'rock', 'seabed'], HARD = { yard: 1, slabs: 1, cobble: 1 };
  const SURF = { asphalt: 'asphalt', wet: 'asphalt', cobble: 'cobble', concrete: 'yard', gravel: 'gravel', dirt: 'dirt', metal: 'deck', seabed: 'seabed' };
  const TINT = { asphalt: '#c9cbd0', cobble: '#d8d0c4', concrete: '#d0d0cc', gravel: '#d8d0c4', dirt: '#e2d2bf', metal: '#e0cfb8', seabed: '#e6dcc6' };

  function prepare(c, s) {
    city = c; size = s; T = c.terrain; list = new Map(); kindOf = new Uint8Array(T.nx * T.nz).fill(255); const at = (x, z) => { const k = key(Math.floor(x / size), Math.floor(z / size)); let l = list.get(k); if (!l) list.set(k, l = { seg: [], node: [], wall: [], ramp: [] }); return l; };
    c.roads.forEach((r, i) => { for (let k = 0; k + 1 < r.pts.length; k++) { const a = r.pts[k], b = r.pts[k + 1]; at((a.x + b.x) / 2, (a.z + b.z) / 2).seg.push(i, k); } }); c.nodes.forEach((n, i) => { if (n.r > 0) at(n.x, n.z).node.push(i); }); for (const w of c.walls) at((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2).wall.push(w); for (const r of c.ramps) at(r.x, r.z).ramp.push(r);
  }
  // is there another road (or a crossing) at this height?
  function covered(x, y, z, own, pad = 0) {
    const I = city.index, S = city.seg, f = S.f, k = I.cz(z) * I.nx + I.cx(x);
    for (let q = I.start[k]; q < I.start[k + 1]; q++) { const g = I.items[q]; if (S.road[g] === own) continue; const o = g * 12, dx = f[o + 3] - f[o], dz = f[o + 4] - f[o + 1], t = Math.max(0, Math.min(1, ((x - f[o]) * dx + (z - f[o + 1]) * dz) / (dx * dx + dz * dz || 1))), ex = x - f[o] - dx * t, ez = z - f[o + 1] - dz * t, w = S.hw[g] + pad; if (ex * ex + ez * ez < w * w && Math.abs(f[o + 2] + (f[o + 5] - f[o + 2]) * t - y) < 2.4) return true; }
    const p = city.plate.get(k); if (p) for (const i of p) { const n = city.nodes[i]; if (Math.abs(n.y - y) < 2.4 && Math.hypot(n.x - x, n.z - z) < n.r + pad) return true; } return false;
  }
  // ---------- land ----------
  function surface(i, j) {
    const m = j * T.nx + i; if (kindOf[m] !== 255) return kindOf[m]; const x = T.x0 + i * T.step, z = T.z0 + j * T.step, h = T.h[m], sx = (T.h[m + (i < T.nx - 1 ? 1 : 0)] - T.h[m - (i > 0 ? 1 : 0)]) / 20, sz = (T.h[m + (j < T.nz - 1 ? T.nx : 0)] - T.h[m - (j > 0 ? T.nx : 0)]) / 20, steep = Math.hypot(sx, sz), lot = City.lotAt(city, x, z), D = City.districtAt(city, x, z), wood = CityRoads.noise(x / 90, z / 90, 9); let s = 'grass';
    if (lot >= 0) s = city.lots[lot].kind === 'plot' ? (city.lots[lot].surface === 'gravel' ? 'gravel' : 'yard') : LOT[city.lots[lot].kind] || 'grass';
    else if (T.wet[m] && h < -0.4) s = z > 900 ? 'seabed' : 'dirt'; else if (h < 1.6 && z > 850) s = x < -1120 && h > 0.6 ? 'yard' : 'sand';
    else if (D === 'glass' && x > -480 && x < 720 && z > -520 && z < 620) s = 'slabs'; else if (D === 'old' && x > -1740 && x < -560 && z > -500 && z < 540) s = wood > 0.56 ? 'grass' : 'slabs'; else if (D === 'harbour' && h < 5) s = 'yard'; else if (D === 'iron' && x > 1190 && x < 2280 && z > -660 && z < 470) s = wood > 0.62 ? 'grass' : 'gravel'; else if (D === 'coast' && z > 1430) s = 'sand'; else if (wood > 0.74 && D !== 'coast') s = 'dirt';
    if (steep > 0.62 && s !== 'slabs' && s !== 'yard') s = D === 'iron' || steep > 0.8 || D === 'hills' ? 'rock' : 'dirt'; return (kindOf[m] = LAYERS.indexOf(s));
  }
  const GRASS = { glass: '#e6f0da', old: '#dfe8cf', harbour: '#e2dcc0', coast: '#f2ecc4', iron: '#d8cfaa', hills: '#c4d8b0' };
  // one ink, one set of layers and one count for all cells: a chunk has 700 of them and leaves no garbage
  const INK = [0, 0, 0, 0], LAY = [0, 100, 0, 0], KIND = [0, 0, 0, 0], many = new Uint8Array(LAYERS.length);
  function corner(G, i, j, A, w) {
    const m = j * T.nx + i, x = T.x0 + i * T.step, z = T.z0 + j * T.step, l = T.h[m - (i > 0 ? 1 : 0)], r = T.h[m + (i < T.nx - 1 ? 1 : 0)], u = T.h[m - (j > 0 ? T.nx : 0)], d = T.h[m + (j < T.nz - 1 ? T.nx : 0)], nx = l - r, nz = u - d, q = 1 / Math.hypot(nx, 20, nz), s = LAYERS[surface(i, j)], k = 0.86 + 0.28 * CityRoads.noise(x / 60, z / 60, 21);
    const c = CityPen.rgb(s === 'grass' ? GRASS[City.districtAt(city, x, z)] : s === 'dirt' && city.lots[City.lotAt(city, x, z)] ? '#e6d6c2' : '#f0eee8'); INK[0] = Math.min(255, c[0] * k); INK[1] = Math.min(255, c[1] * k); INK[2] = Math.min(255, c[2] * k); G.c = INK; return G.g(x, T.h[m], z, nx * q, 20 * q, nz * q, w, 0, 0, 1);
  }
  function cell(G, i, j, step = 1) {
    const s = KIND; s[0] = surface(i, j); s[1] = surface(i, j + step); s[2] = surface(i + step, j + step); s[3] = surface(i + step, j); many.fill(0); for (let k = 0; k < 4; k++) many[s[k]]++;
    // the two kinds with the most corners, the lower number first
    let A = -1, B = -1; for (let k = 0; k < many.length; k++) if (many[k]) { if (A < 0 || many[k] > many[A]) { B = A; A = k; } else if (B < 0 || many[k] > many[B]) B = k; } if (B < 0) B = A; if (A > B) { const q = A; A = B; B = q; }
    LAY[0] = Lr[LAYERS[A]]; LAY[2] = Lr[LAYERS[B]]; LAY[3] = HARD[LAYERS[A]] || HARD[LAYERS[B]] ? 1 : 0; G.d = LAY; const w = (q) => (q === A ? 0 : q === B ? 1 : 0.5), a = corner(G, i, j, A, w(s[0])), b = corner(G, i, j + step, A, w(s[1])), c = corner(G, i + step, j + step, A, w(s[2])), d = corner(G, i + step, j, A, w(s[3])); G.tri(a, b, c); G.tri(a, c, d);
  }
  function cells(cx, cz, step = 1) { const f = (v, o) => Math.ceil((v - o - T.step * step / 2) / (T.step * step)) * step; return [Math.max(0, f(cx * size, T.x0)), Math.min(T.nx - 1 - step, f((cx + 1) * size, T.x0) - step), Math.max(0, f(cz * size, T.z0)), Math.min(T.nz - 1 - step, f((cz + 1) * size, T.z0) - step)]; }
  function* land(cx, cz, G) { const [i0, i1, j0, j1] = cells(cx, cz); for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) if (!T.hole[j * T.nx + i]) cell(G, i, j); if (j % 5 === 0) yield; } }
  // far away: cells of 40 m, sunk a little; the same pen
  function coarse(cx, cz, G) { const [i0, i1, j0, j1] = cells(cx, cz, 4); for (let j = j0; j <= j1; j += 4) for (let i = i0; i <= i1; i += 4) cell(G, i, j, 4); }

  // ---------- roads ----------
  // everything about a road that its segments need, worked out once
  function about(r) {
    if (r._look) return r._look; const A = city.nodes[r.ai], B = city.nodes[r.bi], hw = r.width / 2, city1 = (n) => n.r > 0 && n.kind === 'cross' && n.roads.length > 2, big = r.kind === 'street' || r.kind === 'avenue', paved = ['asphalt', 'cobble', 'concrete'].includes(r.surface) && r.kind !== 'motorway' && r.kind !== 'ramp';
    const cut = (a0) => (a0 > hw ? Math.sqrt(a0 * a0 - hw * hw) : 0), s0 = cut(r.a0), s1 = r.length - cut(r.b0), off = A.r > 0 ? 0 : 900, end = B.r > 0 ? 0 : 900, D = r.district, town = r.build > 0.3 || (D === 'glass' && big) || r.line.startsWith('harbour');
    let flags = r.oneway ? 32 : 0; const zebra = big && r.surface !== 'gravel' && town; if (zebra && city1(A)) flags |= 1; if (zebra && city1(B)) flags |= 2; if (big && A.signal) flags |= 4; if (big && B.signal) flags |= 8; if (r.kind === 'avenue' && r.lanes > 3 && (A.signal || B.signal) && r.length > 60) flags |= 16; if (r.level === 'tunnel') flags |= 64;
    const style = r.kind === 'motorway' || r.kind === 'ramp' ? 1 : r.line === 'oval' ? 4 : ['gravel', 'dirt', 'seabed'].includes(r.surface) ? 5 : r.kind === 'avenue' ? 2 : r.kind === 'street' && r.surface !== 'cobble' ? 3 : 0;
    return (r._look = { hw, s0, s1, flags, style, S0: r.a0 - off, len: r.length - r.a0 - r.b0 + off + end, pave: paved && r.level === 'ground' && (r.build > 0.3 || (town && r.line !== 'oval')) && r.line !== 'infield' ? PAVE[r.kind] || 0 : 0, tint: CITY_LOOK.districts[D].pave });
  }
  const P = (r, k) => r.pts[k], lerp = (a, b, t) => a + (b - a) * t;
  // the cross of a road at a share t of a segment: middle, direction
  function mid(a, b, t) { let tx = lerp(a.tx, b.tx, t), tz = lerp(a.tz, b.tz, t); const l = Math.hypot(tx, tz) || 1; return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), s: lerp(a.s, b.s, t), tx: tx / l, tz: tz / l }; }
  const out = (m, lat) => [m.x - m.tz * lat, m.z + m.tx * lat];
  // a strip between two crosses from lat0 to lat1 (left to right), heights by functions
  function strip(G, m0, m1, l0, l1, y, L, up = true) {
    const p = [[m0, l0, 0], [m0, l1, 1], [m1, l1, 1], [m1, l0, 0]].map(([m, l, e]) => { const [x, z] = out(m, l); return [x, y(m, l, x, z, e), z, l, m.s - L.S0]; }), g = (m1.y - m0.y) / Math.max(0.1, m1.s - m0.s), dy = (p[1][1] - p[0][1]) / Math.max(0.05, Math.abs(l1 - l0)), nx = -g * m0.tx + dy * m0.tz, nz = -g * m0.tz - dy * m0.tx, q = 1 / Math.hypot(nx, 1, nz), v = p.map((a) => G.g(a[0], a[1], a[2], nx * q, q, nz * q, a[3], a[4], L.len, L.hw)); G.tri(v[0], v[1], v[2]); G.tri(v[0], v[2], v[3]);
  }
  function segment(i, k, G, S, D) {
    const r = city.roads[i], L = about(r), a = P(r, k), b = P(r, k + 1), hw = L.hw; if (b.s <= L.s0 || a.s >= L.s1) return; const t0 = a.s < L.s0 ? (L.s0 - a.s) / (b.s - a.s) : 0, t1 = b.s > L.s1 ? (L.s1 - a.s) / (b.s - a.s) : 1, m0 = mid(a, b, t0), m1 = mid(a, b, t1), flat = (m) => m.y, ground = r.level === 'ground';
    const deck = r.surface === 'metal', stone = () => G.stone(Lr[SURF[r.surface]], TINT[r.surface], L.style, r.lanes, L.flags); stone(); strip(G, m0, m1, -hw, hw, flat, L);
    if (r.kind === 'motorway' && r.first) { G.stone(Lr.yard, '#c8c8c4'); const off = 2 * CITY_RULES.haloGap - 2 * hw; if (off > 0 && r.level !== 'tunnel') strip(G, m0, m1, -hw - off, -hw, (m) => m.y + 0.02, L); }
    if (ground) for (const side of [-1, 1]) {
      const n = 4, cov = [0, 1].map((e) => { const m = e ? m1 : m0, [x, z] = out(m, side * (hw + 0.8)); return covered(x, m.y, z, i, 0.3); }); if (cov[0] && cov[1]) continue; const parts = cov[0] !== cov[1] || a.s < L.s0 + 1 || b.s > L.s1 - 1 ? n : 1;
      for (let e = 0; e < parts; e++) {
        const q0 = mid(m0, m1, e / parts), q1 = mid(m0, m1, (e + 1) / parts); if (parts > 1) { const c = mid(q0, q1, 0.5), [x, z] = out(c, side * (hw + 0.8)); if (covered(x, c.y, z, i, 0.1)) continue; }
        const edge = (w, up) => (m, l, x, z) => (Math.abs(l) <= hw + 0.3 ? m.y + up : City.ground(city, x, z, m.y + 0.5).y + up), put = (l0, l1, y) => (side > 0 ? strip(G, q0, q1, l0, l1, y, L) : strip(G, q0, q1, -l1, -l0, y, L));
        if (L.pave) { G.stone(Lr.concrete, '#e4e2dc'); put(hw, hw + 0.26, (m, l) => m.y + (Math.abs(l) > hw + 0.1 ? KERB : 0)); G.stone(r.surface === 'concrete' ? Lr.yard : Lr.slabs, L.tint); put(hw + 0.26, hw + L.pave, edge(0, KERB)); }
        else if (!(r.kind === 'motorway' && side < 0)) { const s = r.kind === 'dirt' ? 'dirt' : r.kind === 'seabed' ? 'seabed' : 'gravel', D2 = City.districtAt(city, q0.x, q0.z), to = r.kind === 'seabed' ? 'seabed' : D2 === 'coast' && q0.z > 1430 ? 'sand' : D2 === 'harbour' && q0.y < 5 ? 'yard' : D2 === 'iron' && q0.z > -650 && q0.z < 460 && q0.x < 2270 ? 'gravel' : 'grass'; G.stone(Lr[s], to === 'grass' ? GRASS[D2] : '#f0eee8', 100, Lr[to], 0); const w0 = hw, w1 = hw + 3.6, y = edge(0, 0.015), f = (l0, l1) => { const start = G.n; put(l0, l1, y); for (let v = start; v < G.n; v++) G.road[v * 4] = Math.abs(Math.abs(G.road[v * 4]) - w0) < 0.1 ? 0 : 1; }; f(w0, w1); }
      }
    } else if (r.level === 'bridge') bridge(r, i, k, L, m0, m1, G, S, deck); else tunnel(r, i, L, m0, m1, G, S, k);
  }
  function wallQuad(S, m0, m1, l, y0, y1, k, inside) { const [x0, z0] = out(m0, l), [x1, z1] = out(m1, l), len = Math.hypot(x1 - x0, z1 - z0), a = [x0, m0.y + y0, z0], b = [x1, m1.y + y0, z1], c = [x1, m1.y + y1, z1], d = [x0, m0.y + y1, z0], uv = [0, 0, len / k, (y1 - y0) / k]; if (inside) S.quad(a, b, c, d, uv); else S.quad(b, a, d, c, uv); }      // inside: it looks to the right of the road, else to the left
  function bridge(r, i, k, L, m0, m1, G, S, deck) {
    const hw = L.hw, left = r.kind === 'motorway' && !r.first ? 0 : 0.75, right = 0.75, l0 = -hw - (r.kind === 'motorway' && r.first ? 2 * CITY_RULES.haloGap - 2 * hw : left), l1 = hw + right, seed = r.i % 250; S.at(0, 0, 0, 0);
    if (!deck) { G.stone(Lr.concrete, '#dcdad4'); for (const s of [-1, 1]) { if (s < 0 && r.kind === 'motorway') continue; const e = (m, l) => m.y + (Math.abs(l) > hw + 0.02 ? 0.12 : 0); if (s > 0) strip(G, m0, m1, hw, l1, e, L); else strip(G, m0, m1, l0, -hw, e, L); } }
    S.ink(deck ? Lr.wood : Lr.concrete, r.line === 'viaduct' || r.district === 'old' ? '#cdbfa8' : deck ? '#a88a68' : '#c2c4c4', { seed }); wallQuad(S, m0, m1, l1, -DEEP, 0.12, 4, true); if (!(r.kind === 'motorway' && !r.first)) wallQuad(S, m0, m1, l0, -DEEP, 0.12, 4, false);
    const lo = City.terrain(city, m0.x, m0.z), high = m0.y - lo; if (high > 2.6 && !deck) { const p = (m, l) => { const [x, z] = out(m, l); return [x, m.y - DEEP, z]; }; S.ink(Lr.concrete, '#8f9192', { seed }); S.quad(p(m0, l0), p(m1, l0), p(m1, l1), p(m0, l1), [0, 0, (m1.s - m0.s) / 4, (l1 - l0) / 4]); }
    // piers: every few points, where the land is deep enough and no road below
    const gap = deck ? 1 : r.line === 'viaduct' ? 4 : 3; if (k % gap === (deck ? 0 : 1) && high > 2.2) {
      const big = r.line === 'viaduct', w = big ? 2.6 : 1.5, a = Math.atan2(m0.tx, m0.tz), put = (lat, wd) => { const [x, z] = out(m0, lat), f = City.terrain(city, x, z); if (covered(x, f, z, i, 1.6)) return; S.at(x, f - 1.5, z, a); if (deck) S.tube(0, 0, 0, 0.2, 0.2, m0.y - f + 1.4, 6, { cap: false }); else { S.box(0, 0, 0, wd, m0.y - DEEP - f + 1.5, w, { skip: 'tu' }); S.box(0, m0.y - DEEP - f + 0.9, 0, wd + 0.9, 0.62, w + 0.7, { skip: 't' }); } S.at(0, 0, 0, 0); };
      S.ink(deck ? Lr.wood : Lr.concrete, big || r.district === 'old' ? '#cbbda6' : deck ? '#8a7258' : '#b9bcbc', { seed }); if (deck) { put(-hw + 0.4, 0); put(hw - 0.4, 0); } else if (r.kind === 'motorway') { if (r.first) put(-CITY_RULES.haloGap, 5.5); } else if (hw > 6) { put(-hw * 0.55, 1.8); put(hw * 0.55, 1.8); } else put(0, big ? 5.4 : 3.6);
    }
    // the arches of the viaduct
    if (r.line === 'viaduct' && high > 9) { const u = ((k - 1) % gap + gap) % gap, f = (t) => { const q = (u + t) / gap * 2 - 1; return -DEEP - Math.min(high - 3, 15) * (1 - Math.sqrt(Math.max(0, 1 - q * q))) - 0.3; }; S.ink(Lr.brick, '#c9b594', { seed }); for (const [l, ins] of [[l0 + 0.35, false], [l1 - 0.35, true]]) for (let e = 0; e < 3; e++) { const q0 = mid(m0, m1, e / 3), q1 = mid(m0, m1, (e + 1) / 3), [x0, z0] = out(q0, l), [x1, z1] = out(q1, l), a = [x0, q0.y + f(e / 3), z0], b = [x1, q1.y + f((e + 1) / 3), z1], c = [x1, q1.y - DEEP, z1], d = [x0, q0.y - DEEP, z0], uv = [0, 0, (q1.s - q0.s) / 4, 1]; if (ins) S.quad(a, b, c, d, uv); else S.quad(b, a, d, c, uv); } }
  }
  const HIGH = 5.4;
  function tunnel(r, i, L, m0, m1, G, S, k) {
    const hw = L.hw, half = r.kind === 'motorway', l0 = -hw - (half ? 0.6 : 0.9), l1 = hw + 0.9, seed = r.i % 250, len = m1.s - m0.s; S.at(0, 0, 0, 0); G.stone(Lr.concrete, '#cfcdc6', 0, 0, 64); const e = (m, l) => m.y + (Math.abs(l) > hw + 0.02 ? 0.16 : 0); strip(G, m0, m1, hw, l1, e, L); strip(G, m0, m1, l0, -hw, e, L);
    const face = (lat, inside) => { S.ink(Lr.slabs, '#e8dfca', { kind: 6, power: 0.9, seed }); wallQuad(S, m0, m1, lat, 0.1, 2.5, 3, inside); S.ink(Lr.plain, '#e08a2c', { kind: 6, power: 1, seed }); wallQuad(S, m0, m1, lat, 2.5, 2.8, 3, inside); S.ink(Lr.concrete, '#9a9890', { kind: 6, power: 0.5, seed }); wallQuad(S, m0, m1, lat, 2.8, HIGH, 4, inside); }; face(l1, false); face(l0, true);
    const p = (m, l, y) => { const [x, z] = out(m, l); return [x, m.y + y, z]; }; S.ink(Lr.concrete, '#6f6e6a', { kind: 6, power: 0.35, seed }); S.quad(p(m0, l0, HIGH), p(m1, l0, HIGH), p(m1, l1, HIGH), p(m0, l1, HIGH), [0, 0, len / 4, (l1 - l0) / 4]);
    S.ink(Lr.plain, '#ffc98a', { kind: 4, power: 0.62, seed }); for (const lat of [-hw * 0.5, hw * 0.5]) { const a = mid(m0, m1, 0.3), b = mid(m0, m1, 0.62); S.quad(p(a, lat - 0.28, HIGH - 0.06), p(b, lat - 0.28, HIGH - 0.06), p(b, lat + 0.28, HIGH - 0.06), p(a, lat + 0.28, HIGH - 0.06)); }
    // where the land does not cover it: the roof from outside
    const y = HIGH + 0.7, lm = Math.min(City.terrain(city, m0.x, m0.z), City.terrain(city, m1.x, m1.z)); if (lm < m0.y + y + 2) { S.ink(Lr.concrete, '#b4b3ad', { seed }); S.quad(p(m0, l0 - 0.6, y), p(m0, l1 + 0.6, y), p(m1, l1 + 0.6, y), p(m1, l0 - 0.6, y), [0, 0, (l1 - l0) / 4, len / 4]); if (!half || r.first === false || true) { wallQuad(S, m0, m1, l1 + 0.6, 0, y, 4, true); wallQuad(S, m0, m1, l0 - 0.6, 0, y, 4, false); } }
    // the mouths
    for (const [end, m, dir] of [[0, m0, -1], [1, m1, 1]]) { const n = city.nodes[end ? r.bi : r.ai], last = end ? k === r.pts.length - 2 : k === 0; if (!last || !n.roads.some((q) => q !== i && city.roads[q].level !== 'tunnel')) continue; const side = (lat0, lat1, y0, y1, layer, col, o) => { const a = p(m, lat0, y0), b = p(m, lat1, y0), c = p(m, lat1, y1), d = p(m, lat0, y1), w = dir * m.tx * 0.25, v = dir * m.tz * 0.25; for (const q of [a, b, c, d]) { q[0] += w; q[2] += v; } S.ink(layer, col, { seed, ...o }); const uv = [0, 0, Math.abs(lat1 - lat0) / 4, (y1 - y0) / 4]; if (dir > 0) S.quad(b, a, d, c, uv); else S.quad(a, b, c, d, uv); };
      const wing = half ? 3.5 : 6; side(l1, l1 + wing, -0.5, HIGH + 2.6, Lr.concrete, '#c9c5bb'); side(l0 - (half ? 0.8 : wing), l0, -0.5, HIGH + 2.6, Lr.concrete, '#c9c5bb'); side(l0, l1, HIGH, HIGH + 2.6, Lr.concrete, '#bdb9ae'); side(l0, l1, HIGH + 0.15, HIGH + 0.42, Lr.plain, '#ffb45a', { kind: 3, power: 0.5 }); const name = CityTex.signs.streets.get(r.name); if (name) { const c = (l0 + l1) / 2, a = p(m, c - 3.2, HIGH + 0.75), b = p(m, c + 3.2, HIGH + 0.75), w = dir * m.tx * 0.32, v = dir * m.tz * 0.32, q = dir > 0 ? [b, a] : [a, b]; for (const h of q) { h[0] += w; h[2] += v; } S.ink(name[0], '#ffffff', { kind: 2, power: 0.45, seed: 1 }); S.quad(q[0], q[1], [q[1][0], q[1][1] + 1.3, q[1][2]], [q[0][0], q[0][1] + 1.3, q[0][2]], [name[1], name[2], name[3], name[4]]); }
    }
  }
  // the plate of a crossing and the pavements at its corners
  function crossing(i, G) {
    const n = city.nodes[i], R = n.roads.map((k) => { const r = city.roads[k], st = r.ai === i, p = r.pts, a = st ? p[0] : p[p.length - 1], s = st ? 1 : -1; return { r, i: k, L: about(r), a: Math.atan2(a.tx * s, a.tz * s) }; }), wide = R.slice().sort((a, b) => b.r.width - a.r.width)[0].r; if (wide.level === 'tunnel') return;
    G.stone(Lr[SURF[wide.surface]], TINT[wide.surface]); const c = G.g(n.x, n.y, n.z, 0, 1, 0, 0, 0, 0, 1), N = 20, f = G.n; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2; G.g(n.x + Math.sin(a) * n.r, n.y, n.z + Math.cos(a) * n.r, 0, 1, 0, 0, 0, 0, 1); } for (let k = 0; k < N; k++) G.tri(c, f + k, f + (k + 1) % N);
    R.sort((a, b) => a.a - b.a); for (let k = 0; k < R.length; k++) {
      const A = R[k], B = R[(k + 1) % R.length]; let gap = B.a - A.a; if (gap <= 0) gap += Math.PI * 2; if (R.length === 1) gap = Math.PI * 2; const w = Math.min(A.L.pave || 9, B.L.pave || 9), e0 = Math.asin(Math.min(1, A.L.hw / n.r)), e1 = Math.asin(Math.min(1, B.L.hw / n.r)), t0 = A.a + e0, t1 = A.a + gap - e1; if (t1 - t0 < 0.02) continue; const pw = w === 9 ? 0 : w, m = Math.max(1, Math.ceil((t1 - t0) / 0.35)), pt = (t, r, up) => { const x = n.x + Math.sin(t) * r, z = n.z + Math.cos(t) * r; return [x, r > n.r + 0.3 ? City.ground(city, x, z, n.y + 0.5).y + up : n.y + up, z]; };
      for (let q = 0; q < m; q++) { const a = t0 + (t1 - t0) * q / m, b = t0 + (t1 - t0) * (q + 1) / m, quad = (r0, r1, u0, u1) => { const v = [pt(a, r0, u0), pt(b, r0, u0), pt(b, r1, u1), pt(a, r1, u1)].map((p) => G.g(p[0], p[1], p[2], 0, 1, 0, r0, 0, 0, 1)); G.tri(v[0], v[2], v[1]); G.tri(v[0], v[3], v[2]); }; if (pw) { G.stone(Lr.concrete, '#e4e2dc'); quad(n.r, n.r + 0.26, 0, KERB); G.stone(Lr.slabs, A.L.tint); quad(n.r + 0.26, n.r + pw * 1.25, KERB, KERB); } else { G.stone(Lr[SURF[wide.surface]], TINT[wide.surface]); quad(n.r, n.r + 3, 0, 0.01); } }
    }
  }
  function wall(w, S, D) {
    const dx = w.x1 - w.x0, dz = w.z1 - w.z0, l = Math.hypot(dx, dz); if (l < 0.3 || w.kind === 'tunnel' || w.kind === 'wall') return; const r = city.roads[w.road], a = Math.atan2(dx, dz), slope = City.at; let y0 = w.y, y1 = w.y; if (r) { const h = (x, z) => { const n = City.nearestRoad(city, x, z, w.y, (q) => q.i === w.road); return n.road >= 0 ? City.at(city, n.road, n.s).y : w.y; }; y0 = h(w.x0, w.z0); y1 = h(w.x1, w.z1); }
    const nx = Math.cos(a), nz = -Math.sin(a), p = (e, o, y) => [e ? w.x1 + nx * o : w.x0 + nx * o, (e ? y1 : y0) + y, e ? w.z1 + nz * o : w.z0 + nz * o], q = (Q, o0, h0, o1, h1, flip, k = 4) => { const A = p(0, o0, h0), B = p(1, o0, h0), C = p(1, o1, h1), E = p(0, o1, h1), uv = [0, 0, l / k, Math.max(0.1, Math.hypot(h1 - h0, o1 - o0) / k)]; if (flip) Q.quad(A, B, C, E, uv); else Q.quad(B, A, E, C, uv); }; S.at(0, 0, 0, 0); D.at(0, 0, 0, 0);
    if (w.kind === 'barrier') { S.ink(Lr.concrete, '#c4c6c4'); q(S, 0.28, -0.25, 0.09, w.h, false); q(S, -0.28, -0.25, -0.09, w.h, true); q(S, 0.09, w.h, -0.09, w.h, false); }
    else if (r && r.level === 'bridge') { const old = r.district === 'old' || r.line === 'viaduct' || r.district === 'glass' && r.kind !== 'motorway'; if (old) { S.ink(Lr.concrete, r.district === 'glass' ? '#cfd4d8' : '#d3c5ac'); q(S, 0.16, 0, 0.14, w.h, false); q(S, -0.16, 0, -0.14, w.h, true); S.ink(Lr.concrete, '#e6dcc8'); q(S, 0.22, w.h, -0.22, w.h, false); } else { S.ink(Lr.metal, r.surface === 'metal' ? '#e9e2d2' : '#8fa0a8'); for (const h of [0.4, 0.82]) { q(S, 0.04, h, 0.04, h + 0.09, false); q(S, -0.04, h, -0.04, h + 0.09, true); } for (let s = 0; s <= l; s += 2.5) { const t = s / l; D.ink(Lr.metal, r.surface === 'metal' ? '#d8cfba' : '#7d8e96'); D.at(w.x0 + dx * t, lerp(y0, y1, t), w.z0 + dz * t, a); D.box(0, 0, 0, 0.09, 0.9, 0.09, { skip: 'tu' }); D.at(0, 0, 0, 0); } } }
    else { S.ink(Lr.metal, '#c9ced0'); q(S, 0.05, 0.42, 0.05, 0.76, false); q(S, -0.05, 0.42, -0.05, 0.76, true); for (let s = 0.6; s <= l; s += 3.8) { const t = s / l; D.ink(Lr.metal, '#8d9294'); D.at(w.x0 + dx * t, lerp(y0, y1, t) - 0.4, w.z0 + dz * t, a); D.box(0, 0, 0, 0.12, 1.1, 0.1, { skip: 'u' }); D.at(0, 0, 0, 0); } }
  }
  function jump(r, S) { S.at(r.x, r.y - 0.1, r.z, r.a); const w = r.w / 2, l = r.l / 2, h = r.h + 0.1; S.ink(Lr.emblem, '#ffffff', { kind: 8, power: 0.12 }); S.quad([w, 0.1, -l], [-w, 0.1, -l], [-w, h, l], [w, h, l], [0.5, 0.02, 1, 0.24]); S.ink(Lr.metal, '#a34a2c'); S.tri3([w, 0, -l], [w, 0, l], [w, h, l]); S.tri3([-w, 0, l], [-w, 0, -l], [-w, h, l]); S.front(-w, w, 0, h, l, [0, 0, 2, 0.5]); }

  function* chunk(cx, cz, pens) {
    const l = list.get(key(cx, cz)), { G, S, D } = pens; yield* land(cx, cz, G); if (!l) return; for (let i = 0; i < l.seg.length; i += 2) { segment(l.seg[i], l.seg[i + 1], G, S, D); if (i % 12 === 10) yield; } yield; for (const n of l.node) { crossing(n, G); yield; } let k = 0; for (const w of l.wall) { wall(w, S, D); if (++k % 24 === 0) yield; } for (const r of l.ramp) jump(r, S);
  }
  // roads of a far chunk as plain ribbons
  function far(cx, cz, G) { const l = list.get(key(cx, cz)); coarse(cx, cz, G); if (!l) return; for (let i = 0; i < l.seg.length; i += 2) { const r = city.roads[l.seg[i]], k = l.seg[i + 1]; if (r.level === 'tunnel' || (r.kind === 'lane' && r.level === 'ground')) continue; const L = about(r); G.stone(Lr[SURF[r.surface]], TINT[r.surface], 6, 0, 0); strip(G, mid(P(r, k), P(r, k), 0), mid(P(r, k + 1), P(r, k + 1), 0), -L.hw, L.hw, (m) => m.y + 0.6, L); } }

  // ---------- water and the land beyond ----------
  function water() {
    const make = (tris, still) => { const g = new THREE.BufferGeometry(), n = tris.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris), 3)); g.setAttribute('still', new THREE.BufferAttribute(new Float32Array(n).fill(still), 1)); g.computeBoundingSphere(); return new THREE.Mesh(g, CityMat.get('water')); };
    const poly = (p, y) => { const c = p.map((q) => new THREE.Vector2(q[0], q[1])), out = []; for (const t of THREE.ShapeUtils.triangulateShape(c, [])) { const [a, b, d] = t.map((k) => p[k]), up = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0; for (const q of up ? [a, b, d] : [a, d, b]) out.push(q[0], y, q[1]); } return out; };
    const rect = (x0, x1, z0, z1) => [x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0], W = [], sea = city.water[0], S = city.size; const s = make([...poly(sea.poly, 0), ...rect(-9000, S.x0, 1360, 9000), ...rect(S.x1, 9000, 1360, 9000), ...rect(S.x0, S.x1, S.z1, 9000)], 0); s.renderOrder = 1; W.push(s); const still = []; for (const w of city.water.slice(1)) still.push(...poly(w.poly, w.y)); const r = make(still, 1); r.renderOrder = 1; W.push(r); return { sea: s, still: r };
  }
  function* beyond() {
    const G = new CityPen(true, 8192), S = city.size, step = 200, X0 = -6300, X1 = 6300, Z0 = -5800, Z1 = 1400, h = (x, z) => { const cx = Math.max(S.x0 + 4, Math.min(S.x1 - 4, x)), cz = Math.max(S.z0 + 4, Math.min(S.z1 - 4, z)), d = Math.hypot(x - cx, z - cz), e = City.terrain(city, cx, cz) - 0.6; const far = 46 * CityRoads.noise(x / 700, z / 700, 31) + 260 * Math.pow(CityRoads.noise(x / 1500, z / 1500, 7), 2.2) * Math.min(1, Math.max(0, -z + 900) / 2600), k = Math.min(1, d / 900), y = e + (Math.max(6, far) - e) * k * k * (3 - 2 * k); return z > 1150 ? y + (-3 - y) * Math.min(1, (z - 1150) / 230) * Math.min(1, d / 60) : y; };
    const xs = [], zs = []; for (let x = X0; x < S.x0; x += step) xs.push(x); for (let x = S.x0; x <= S.x1; x += 100) xs.push(x); for (let x = S.x1 + step; x <= X1; x += step) xs.push(x); for (let z = Z0; z < S.z0; z += step) zs.push(z); for (let z = S.z0; z <= Z1 + 60; z += 100) zs.push(z); const w = xs.length, id = new Int32Array(w * zs.length).fill(-1); G.d = [Lr.grass, 100, Lr.rock, 0];
    const at = (i, j) => { const m = j * w + i; if (id[m] >= 0) return id[m]; const x = xs[i], z = zs[j], y = h(x, z), a = h(x + 60, z) - h(x - 60, z), b = h(x, z + 60) - h(x, z - 60), q = 1 / Math.hypot(a, 120, b), k = 0.8 + 0.3 * CityRoads.noise(x / 300, z / 300, 3); G.c = [150 * k, 178 * k, 128 * k, 0]; return (id[m] = G.g(x, y, z, -a * q, 120 * q, -b * q, Math.min(1, Math.hypot(a, b) / 120), 0, 0, 1)); };
    for (let j = 0; j + 1 < zs.length; j++) { for (let i = 0; i + 1 < w; i++) { if (xs[i] >= S.x0 && xs[i + 1] <= S.x1 && zs[j] >= S.z0) continue; const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); G.tri(a, b, c); G.tri(a, c, d); } yield; } const m = new THREE.Mesh(G.geometry(), CityMat.get('ground')); m.geometry.computeBoundingSphere(); return m;
  }
  return { prepare, chunk, far, water, beyond, covered, about, surface: (x, z) => LAYERS[surface(Math.round((x - T.x0) / T.step), Math.round((z - T.z0) / T.step))], out, mid };
})();
