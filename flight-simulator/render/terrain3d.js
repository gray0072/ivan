'use strict';

// ============================================================
// Aeropilot — the drawn land: Terrain.height as a low-poly mesh in
// chunks with two levels of detail, coloured face by face (beach,
// meadows, fields in patches, rock, snow, lava), the five airfields,
// and the sea: one flat quad whose shader draws the moving facets,
// the shallows and the foam along the shore.
// Terrain3D.tasks() gives the work in small slices (render/scene3d.js
// runs them behind the menu).
// ============================================================

const Terrain3D = (() => {
  const CELL = 20, CHUNK = 40;                  // metres; cells along a chunk's side
  const SIZE = CELL * CHUNK, SKIRT = 14;
  const SEA_MAP = 1024, SEA_HALF = 5200;        // the texture of the depths: texels, half its width in metres
  const GRASS = {
    farm: [0x9ad653, 0x86c94a, 0xa9dd62], town: [0x86cf4f, 0x74c148, 0x9ad95c], palm: [0x74d65a, 0x55c452, 0x97e066],
    rock: [0x9fae55, 0x87984e, 0xb3b264], snow: [0xf4f9ff, 0xe6f1fd, 0xffffff]
  };
  const WOODS = { farm: 0x5fa83f, town: 0x52a03e, palm: 0x3ba04a, rock: 0x6d7f45, snow: 0xd3e6f2 };
  const SAND = { farm: 0xf6e2a4, town: 0xf4dfa2, palm: 0xffebb0, rock: 0x7d6f74, snow: 0xcbd9e4 };
  const ROCK = { farm: 0xb7ab93, town: 0xc0ab8c, palm: 0xe0a56c, rock: 0x6a5b66, snow: 0x8094b4 };
  const CROPS = [0xffd84a, 0x9edb4f, 0xf5c451, 0x6fbd45, 0xc79be8, 0xf98fb4, 0xc99a62, 0xffe95e, 0x85cf52, 0xf2705c];

  const chunks = [];
  let sea = null, seaTex = null;

  // where a field, a wood or a tree may not be: near a runway and in line with it, near a landmark
  const strips = Object.values(AIRFIELDS).map((f) => ({ f, s: Math.sin(f.heading), c: -Math.cos(f.heading) }));
  function nearRunway(x, z, side, along) {
    for (const o of strips) {
      const dx = x - o.f.x, dz = z - o.f.z, a = Math.abs(dx * o.s + dz * o.c), b = Math.abs(-dx * o.c + dz * o.s);
      if (a < RUNWAY_LEN / 2 + along && b < side) return true;
    }
    return false;
  }
  const YARD = { farm: 1.05, town: 1.05, village: 1.05, castle: 1, posthangar: 1.6, windmill: 0.45, stilthuts: 0.9, beach: 1, igloos: 1.1, station: 1, pyramid: 1.15, ferris: 1.2, observatory: 1.3, springs: 1, clocktower: 0.6, billboard: 0.8, radiohut: 0.7, gullstatue: 0.8, snowman: 0.8, nest: 1.4, ruin: 1, heads: 1.4 };
  function nearLandmark(x, z, k) {
    for (const l of LANDMARKS) {
      const r = l.size * (YARD[l.kind] || 1) * k + 6;
      if (Math.abs(x - l.x) < r && Math.abs(z - l.z) < r) return l;
    }
    return null;
  }

  // where the missions need free ground and free air: marks, fires, the lines through their rings (a race in the canyon)
  let kept = null;
  function missionPlaces() {
    kept = { spots: [], lines: [] };
    for (const m of MISSIONS) for (const s of m.steps) {
      for (const k of s.marks || []) if (k.at) kept.spots.push([k.at[0], k.at[1], k.r * 1.5 + 12]);
      for (const f of s.fires || []) kept.spots.push([f[0], f[1], 34]);
      const p = s.points || [];
      for (let i = 0; i + 1 < p.length; i++) kept.lines.push([p[i], p[i + 1]]);
    }
  }
  // y: the ground there; a tree of up to 25 m may not reach the line
  function onMission(x, z, y) {
    if (!kept) missionPlaces();
    for (const s of kept.spots) if (Math.abs(x - s[0]) < s[2] && Math.abs(z - s[1]) < s[2]) return true;
    for (const [a, b] of kept.lines) {
      const dx = b[0] - a[0], dz = b[2] - a[2], k = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(a[0] + dx * k - x, a[2] + dz * k - z) < 48 && y + 25 > lerp(a[1], b[1], k) - 40) return true;
    }
    return false;
  }

  // the patch of a field at a cell of the grid, or −1 (kept: a cell is asked for many times)
  const FN = 640, fieldsKept = new Int32Array(FN * FN).fill(-2);
  function fieldAt(i, j, style) {
    if (style !== 'farm' && style !== 'town') return -1;
    const k = (j + FN / 2) * FN + i + FN / 2;
    return fieldsKept[k] !== -2 ? fieldsKept[k] : (fieldsKept[k] = findField(i, j, style));
  }
  function findField(i, j, style) {
    const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
    const h = Terrain.height(x, z);
    if (h < 7 || h > 62) return -1;
    if (noise2(x / 420 + 40, z / 420) < (style === 'farm' ? -0.25 : 0.3)) return -1;
    const s = Math.abs(Terrain.height(x + CELL, z) - Terrain.height(x - CELL, z)) + Math.abs(Terrain.height(x, z + CELL) - Terrain.height(x, z - CELL));
    if (s > 13 || nearRunway(x, z, 85, 330)) return -1;
    const l = nearLandmark(x, z, 1);
    if (l && l.kind !== 'windmill') return -1;
    const pj = Math.floor(j / 5), pi = Math.floor((i + pj * 3) / 7);
    const n = hash2(pi * 7 + 3, pj * 13 + 5);
    if (n < 0.14) return -1;
    return (pi + 200) * 4096 + pj + 200;
  }
  function fieldEdge(i, j, style) { const f = fieldAt(i, j, style); return f >= 0 && (fieldAt(i + 1, j, style) !== f || fieldAt(i, j + 1, style) !== f); }

  function wood(x, z) { return noise2(x / 190 + 7.3, z / 190 - 3.1) * 0.7 + noise2(x / 60, z / 60) * 0.35; }

  // the colour of a face: its middle, its height, how level it is (1 flat … 0 a wall); returns the colour, sets glowOut
  let glowOut = 255;
  function colorAt(x, z, h, up, isl, i, j) {
    glowOut = 255;
    const st = isl ? isl.style : 'farm', n = noise2(x / 85, z / 85), g = GRASS[st];
    if (isl && isl.cone) {
      const c = isl.cone, dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz);
      if (r < c.crater - 34) { glowOut = Kit.GLOW.always; return n > 0.1 ? 0xff8a1f : 0xff5a12; }
      if (r < c.r * 0.98) {
        // three streams of lava run down from the rim
        const a = Math.atan2(dz, dx) + 0.16 * Math.sin(r / 55) + 0.1 * noise2(r / 40, 3);
        for (const [a0, len] of [[-2.5, 520], [0.55, 430], [2.35, 360]]) {
          const off = Math.abs(angDiff(a, a0)) * r;
          if (r < len && off < 15) { glowOut = Kit.GLOW.always; return r < c.crater + 60 ? 0xffa52e : 0xff6a1c; }
          if (r < len + 30 && off < 34) return 0x38303c;
        }
        const k = clamp((c.r - r) / 170, 0, 1);
        return Kit.mix(Kit.mix(g[0], 0x7a5f5c, k), Kit.mix(0x584a5a, 0x46394b, n), clamp(k * 1.4 - 0.3, 0, 1));
      }
    }
    if (h < 0.4) return Kit.mix(SAND[st], 0x7fc7b8, 0.45);
    const sandTo = st === 'palm' ? 8 : st === 'snow' ? 4 : 5.5;
    if (h < sandTo + n * 1.4) return h < 1.6 ? Kit.mix(SAND[st], 0xa88f62, 0.22) : SAND[st];
    if (st === 'snow') {
      if (isl.canyon && h < 9.5 && up > 0.9 && Math.hypot(x - isl.x, z - isl.z) < 900 && !nearRunway(x, z, 140, 200)) return n > 0 ? 0x9fe6f4 : 0xb9f0fa;   // the frozen river of the canyon
      if (up < 0.86) {                          // bands of blue rock
        const b = Math.floor((h + 6 * noise2(x / 70, z / 70)) / 17);
        return [0x7c90b3, 0x93a6c4, 0x6d81a6][((b % 3) + 3) % 3];
      }
      if (h < 24 && n > 0.25 && !nearRunway(x, z, 60, 40)) return 0xbcd3b4;
      return wood(x, z) > 0.22 && h < 170 ? WOODS.snow : g[(n * 1.5 + 1.5) | 0] || g[0];
    }
    if (up < 0.8) return Kit.mix(ROCK[st], h % 26 < 13 ? 0xffffff : 0x000000, 0.08);
    const f = fieldAt(i, j, st);
    if (f >= 0) {
      const crop = CROPS[Math.floor(hash2(f, 77) * CROPS.length)];
      return Kit.mix(crop, 0x6b5a20, (hash2(f, 5) > 0.5 ? i : j) & 1 ? 0.13 : 0);
    }
    const l = nearLandmark(x, z, 0.72);
    if (l && (l.kind === 'farm' || l.kind === 'village' || l.kind === 'town')) return n > 0 ? 0xe2cd98 : 0xd8c18a;
    if (l && l.kind === 'springs') return 0xd9c7a8;
    if (h > 130 && st !== 'rock') return Kit.mix(g[1], ROCK[st], 0.6);
    if (wood(x, z) > 0.2) return Kit.mix(WOODS[st], g[1], 0.25 + 0.2 * n);
    return g[clamp(Math.floor((n * 0.8 + 0.5) * 3), 0, 2)];
  }

  // a node of the mesh, moved a little off the grid so that the land does not look like a chessboard
  const nodeP = [0, 0, 0];
  function node(i, j, style) {
    let x = i * CELL, z = j * CELL;
    const quiet = nearRunway(x, z, 75, 80) || fieldAt(i, j, style) >= 0 || fieldAt(i - 1, j, style) >= 0 || fieldAt(i, j - 1, style) >= 0 || fieldAt(i - 1, j - 1, style) >= 0;
    if (!quiet) { x += (hash2(i, j) - 0.5) * CELL * 0.62; z += (hash2(i + 911, j - 77) - 0.5) * CELL * 0.62; }
    nodeP[0] = x; nodeP[1] = Terrain.height(x, z); nodeP[2] = z;
    return nodeP;
  }

  // a steep face is cut at every so many metres of height: the layers of the rock
  const LAYERS = { snow: [0x8ea3c6, 0x7389b0, 0xa6bbdb, 0x667ca4, 0xc3d8f0], palm: [0xe8b47c, 0xd8945c, 0xf0c896], rock: [0x7a6a74, 0x665662, 0x8c7a80], farm: [0xc4b7a0, 0xaea08a, 0xd4c8b2], town: [0xcbb596, 0xb7a084, 0xdac8ac] };
  function cliff(b, isl, H, p, q, r) {
    const L = LAYERS[isl.style], lo = Math.min(p[1], q[1], r[1]), hi = Math.max(p[1], q[1], r[1]);
    const lift = 7 * noise2(p[0] / 90, p[2] / 90);                     // the layers are not quite level
    for (let k = Math.floor((lo - lift) / H); k * H + lift < hi; k++) {
      let poly = [p, q, r];
      for (const [y, s] of [[k * H + lift, 1], [(k + 1) * H + lift, -1]]) {
        const out = [];
        for (let i = 0; i < poly.length; i++) {
          const m = poly[i], n = poly[(i + 1) % poly.length], dm = (m[1] - y) * s, dn = (n[1] - y) * s;
          if (dm >= 0) out.push(m);
          if (dm * dn < 0) { const t = dm / (dm - dn); out.push([lerp(m[0], n[0], t), y, lerp(m[2], n[2], t)]); }
        }
        poly = out;
      }
      const c = L[((Math.round(k * H / 13) % L.length) + L.length) % L.length];
      for (let i = 1; i + 1 < poly.length; i++) b.tri(...poly[0], ...poly[i], ...poly[i + 1], c);
    }
  }

  function buildChunk(ci, cj) {
    const i0 = ci * CHUNK, j0 = cj * CHUNK, W = CHUNK + 1;
    const isl = Terrain.islandAt((i0 + CHUNK / 2) * CELL, (j0 + CHUNK / 2) * CELL) || nearestIsland(i0, j0);
    const X = new Float32Array(W * W), Y = new Float32Array(W * W), Z = new Float32Array(W * W);
    let top = -99;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const p = node(i0 + i, j0 + j, isl.style), k = j * W + i;
      X[k] = p[0]; Y[k] = p[1]; Z[k] = p[2];
      if (p[1] > top) top = p[1];
    }
    if (top < -3) return null;
    const geo = [1, 2].map((step) => {
      const b = new Kit.Builder(9000);
      b.jit = 0.025;
      const face = (a, c, d, i, j) => {
        if (Y[a] < -4 && Y[c] < -4 && Y[d] < -4) return;
        const x = (X[a] + X[c] + X[d]) / 3, y = (Y[a] + Y[c] + Y[d]) / 3, z = (Z[a] + Z[c] + Z[d]) / 3;
        const ux = X[c] - X[a], uy = Y[c] - Y[a], uz = Z[c] - Z[a], wx = X[d] - X[a], wy = Y[d] - Y[a], wz = Z[d] - Z[a];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        const up = ny / (Math.hypot(nx, ny, nz) || 1);
        if (up < 0.72 && !(isl.cone && isl.style === 'rock' && Math.hypot(x - isl.cone.x, z - isl.cone.z) < isl.cone.r)) return cliff(b, isl, 13 * step, [X[a], Y[a], Z[a]], [X[c], Y[c], Z[c]], [X[d], Y[d], Z[d]]);
        const col = colorAt(x, z, y, up, isl, i, j);
        b.tri(X[a], Y[a], Z[a], X[c], Y[c], Z[c], X[d], Y[d], Z[d], col, glowOut);
      };
      for (let j = 0; j < CHUNK; j += step) for (let i = 0; i < CHUNK; i += step) {
        const a = j * W + i, c = a + step, d = a + step * W, e = d + step, gi = i0 + i + (step >> 1), gj = j0 + j + (step >> 1);
        // the diagonal along the smaller step of height: ridges stay sharp
        if (Math.abs(Y[a] - Y[e]) < Math.abs(Y[c] - Y[d])) { face(a, d, e, gi, gj); face(a, e, c, gi, gj); } else { face(a, d, c, gi, gj); face(c, d, e, gi, gj); }
      }
      // a skirt hides the gap to a neighbour of the other detail
      const skirt = (a, c) => {
        if (Y[a] < -4 && Y[c] < -4) return;
        const col = colorAt(X[a], Z[a], Math.max(1, Y[a]), 1, isl, i0 + a % W, j0 + Math.floor(a / W));
        b.tri(X[a], Y[a], Z[a], X[a], Y[a] - SKIRT, Z[a], X[c], Y[c], Z[c], col, glowOut);
        b.tri(X[c], Y[c], Z[c], X[a], Y[a] - SKIRT, Z[a], X[c], Y[c] - SKIRT, Z[c], col, glowOut);
      };
      for (let i = 0; i < CHUNK; i += step) {
        skirt(i + step, i); skirt(CHUNK * W + i, CHUNK * W + i + step);
        skirt(i * W, (i + step) * W); skirt((i + step) * W + CHUNK, i * W + CHUNK);
      }
      return b.n ? b.mesh() : null;
    });
    return { ci, cj, isl, x: (i0 + CHUNK / 2) * CELL, z: (j0 + CHUNK / 2) * CELL, near: geo[0], far: geo[1], sNear: null, sFar: null };
  }
  function nearestIsland(i0, j0) {
    const x = (i0 + CHUNK / 2) * CELL, z = (j0 + CHUNK / 2) * CELL;
    let best = ISLANDS[0], bd = Infinity;
    for (const i of ISLANDS) { const d = Math.hypot(x - i.x, z - i.z) - i.r; if (d < bd) { bd = d; best = i; } }
    return best;
  }

  // ---------- the airfields ----------
  const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  function airfield(f) {
    const b = new Kit.Builder(6000), isl = ISLANDS.find((i) => i.id === f.id), L = RUNWAY_LEN / 2, W = RUNWAY_WID / 2;
    b.jit = 0.03;
    const flat = (x0, z0, x1, z1, y, col, glow) => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, glow);
    b.at(f.x, f.elev, f.z, f.heading);
    const cold = isl.style === 'snow', hot = isl.style === 'palm';
    const tar = cold ? 0x56657a : hot ? 0x7d7468 : 0x565d6b, edge = cold ? 0xdfeaf6 : hot ? 0xf3dca2 : 0xc9b98a;
    flat(-W - 5, -L - 12, W + 5, L + 12, 0.12, edge);
    for (let z = -L; z < L; z += 46) flat(-W, z, W, Math.min(L, z + 46), 0.24, tar);
    const white = 0xfafafa, y = 0.42;
    for (const e of [1, -1]) {
      for (let k = 0; k < 8; k++) { const x = -W + 5 + k * (2 * W - 10) / 7.6; flat(x, Math.min(e * (L - 6), e * (L - 34)), x + 2.6, Math.max(e * (L - 6), e * (L - 34)), y, white); }
      for (const s of [-1, 1]) flat(s * 11 - 3, Math.min(e * (L - 96), e * (L - 132)), s * 11 + 3, Math.max(e * (L - 96), e * (L - 132)), y, white);    // the aiming point
      // the runway's number, read from the approach
      const num = String(Math.round((((e > 0 ? f.heading : f.heading + Math.PI) % TAU + TAU) % TAU) * 18 / Math.PI) || 36).padStart(2, '0');
      for (let d = 0; d < 2; d++) for (let q = 0; q < 15; q++) if (DIGITS[+num[d]][q] === '1') {
        const px = (-7.4 + d * 8.8 + (q % 3) * 2), pz = L - 62 + Math.floor(q / 3) * 3.4;
        if (e > 0) flat(px, pz, px + 2, pz + 3.4, y, white); else flat(-px - 2, -pz - 3.4, -px, -pz, y, white);
      }
    }
    for (let z = -L + 70; z < L - 74; z += 30) flat(-0.9, z, 0.9, z + 17, y, white);
    for (const s of [-1, 1]) flat(s * (W - 1.6) - 0.5, -L + 4, s * (W - 1.6) + 0.5, L - 4, y, 0xffd23f);
    // the apron on the left with the hangar and the tower
    flat(-W - 52, -36, -W - 4, 36, 0.2, tar);
    flat(-W - 46, -30, -W - 8, -28.6, y, 0xffd23f); flat(-W - 46, 28.6, -W - 8, 30, y, 0xffd23f);
    const roof = { farm: 0xe8573f, town: 0x3f7fd0, palm: 0x18b5a4, rock: 0xf08a2c, snow: 0xd9455b }[isl.style], wall = 0xfff3dc;
    const hx = -W - 66;
    b.add('cube', wall, hx, 0, 14, 26, 9, 34);
    // half a barrel: its lower half would lie in the plane of the walls and flicker (tools/zfight-check.js)
    b.add('cyl12', (i, x, y, z) => z > 0 ? -1 : i % 2 ? roof : Kit.mix(roof, 0xffffff, 0.16), hx, 9, -3, 13, 34, 6, Math.PI / 2, 0, 0);
    b.add('box', 0x4a5568, hx + 13.1, 4.4, 14, 0.4, 8.4, 22);
    for (let k = -1; k <= 1; k++) b.add('box', 0x6b7a93, hx + 13.4, 4.4, 14 + k * 7.2, 0.3, 8, 0.6);
    // the tower
    b.add('taper6', wall, hx + 4, 0, -24, 5, 17, 5); b.add('cyl8', 0x8fd8f2, hx + 4, 16.4, -24, 5.4, 4.6, 5.4, 0, 0, 0, Kit.GLOW.night);
    b.add('cone8', roof, hx + 4, 21, -24, 7, 4.4, 7); b.add('cyl5', 0xffffff, hx + 4, 25, -24, 0.3, 6, 0.3);
    // barrels, crates, a fuel cart
    for (let k = 0; k < 5; k++) b.add('cyl7', [0xf2b632, 0x3f7fd0, 0xe8573f][k % 3], hx + 17 + (k % 2) * 2.6, 0, -8 - k * 2.4, 1.2, 2.8, 1.2);
    b.add('cube', 0xb98450, hx + 18, 0, 36, 4, 4, 4, 0, 0.3); b.add('cube', 0xc99560, hx + 22, 0, 39, 3, 3, 3, 0, 0.8);
    // the windsocks at both ends
    for (const e of [1, -1]) {
      const wx = W + 16, wz = e * (L - 60);
      b.add('cyl5', 0xffffff, wx, 0, wz, 0.45, 11, 0.45);
      for (let k = 0; k < 4; k++) b.add('cyl7', k % 2 ? 0xffffff : 0xff5a3c, wx + 1 + k * 2.4, 10.4 - k * 0.35, wz, 1.5 - k * 0.22, 2.4, 1.5 - k * 0.22, 0, 0, -Math.PI / 2 - 0.12);
    }
    // the edge lights: a little post each, the glow in Lamps
    for (let z = -L; z <= L; z += 46) for (const s of [-1, 1]) {
      b.add('cube', 0xfff2b0, s * (W + 3), 0, z, 1, 1.4, 1, 0, 0, 0, Kit.GLOW.night);
      lamp(b, s * (W + 3), 2, z, 0xffd98a, 9, 0);
    }
    for (const e of [1, -1]) for (let x = -W; x <= W; x += W / 3) lamp(b, x, 1.4, e * (L + 8), 0x54ff9a, 11, 0.35);
    // the lights that lead to the threshold
    for (const e of [1, -1]) for (let k = 1; k <= 5; k++) for (const x of [-6, 0, 6]) {
      const d = L + 20 + k * 34, wx = f.x + Math.sin(f.heading) * -e * d + Math.cos(f.heading) * x, wz = f.z - Math.cos(f.heading) * -e * d + Math.sin(f.heading) * x;
      Lamps.add(wx, Math.max(0, Terrain.height(wx, wz)) + 3, wz, 0xffffff, 8, 0, k / 6);
    }
    return b.mesh();
  }
  const lv = new THREE.Vector3();
  function lamp(b, x, y, z, color, size, always) { lv.set(x, y, z).applyMatrix4(b.base); Lamps.add(lv.x, lv.y, lv.z, color, size, always); }

  // ---------- the sea ----------
  function seaMap(rows) {
    const d = seaMap.data || (seaMap.data = new Uint8Array(SEA_MAP * SEA_MAP));
    const wet = LANDMARKS.filter((l) => l.sea && ['lighthouse', 'arch', 'wreck'].includes(l.kind));
    for (const j of rows) for (let i = 0; i < SEA_MAP; i++) {
      const x = ((i + 0.5) / SEA_MAP * 2 - 1) * SEA_HALF, z = ((j + 0.5) / SEA_MAP * 2 - 1) * SEA_HALF;
      let h = SEA_FLOOR;
      for (const o of ISLANDS) if (Math.abs(x - o.x) < o.r * 1.4 && Math.abs(z - o.z) < o.r * 1.4) { h = Terrain.height(x, z); break; }
      for (const l of wet) {
        // an arch has two feet
        const side = l.kind === 'arch' ? l.size * 0.71 : 0, sx = Math.cos(l.heading) * side, sz = Math.sin(l.heading) * side;
        const r = Math.min(Math.hypot(x - l.x - sx, z - l.z - sz), Math.hypot(x - l.x + sx, z - l.z + sz)) - l.size * (side ? 0.3 : 0.4);
        if (r < 160) h = Math.max(h, -1 - r * 0.16); }
      d[j * SEA_MAP + i] = clamp((h + 30) / 36, 0, 1) * 255;
    }
  }
  const seaU = {
    uTime: Kit.U.uTime, uMap: { value: null }, uDeep: { value: new THREE.Color(0x1f78b4) }, uShallow: { value: new THREE.Color(0x4fd6cf) },
    uFoam: { value: new THREE.Color(0xffffff) }, uFog: { value: new THREE.Color(0xffffff) }, uSunFog: Kit.U.uSunFog, uSun: { value: new THREE.Vector3(0, 1, 0) },
    uGlit: { value: new THREE.Color(0xffffff) }, uSky: { value: new THREE.Color(0x9fd4f5) }, uFogNF: { value: new THREE.Vector2(1500, 6000) }, uWave: { value: 1 }
  };
  function makeSea() {
    seaTex = new THREE.DataTexture(seaMap.data, SEA_MAP, SEA_MAP, THREE.RedFormat, THREE.UnsignedByteType);
    seaTex.magFilter = seaTex.minFilter = THREE.LinearFilter;
    seaTex.needsUpdate = true;
    seaU.uMap.value = seaTex;
  }
  function initSea(scene) {
    seaMap.data = new Uint8Array(SEA_MAP * SEA_MAP);
    makeSea();
    const mat = new THREE.ShaderMaterial({
      uniforms: seaU,
      vertexShader: `varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        precision highp float;
        varying vec3 vP;
        uniform float uTime, uWave; uniform sampler2D uMap; uniform vec3 uDeep, uShallow, uFoam, uFog, uSunFog, uSun, uGlit, uSky; uniform vec2 uFogNF;
        float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.0); }
        // the height of a corner of the water's facets
        float wave(vec2 c) { float h = hash(c); return sin(uTime * (0.9 + h * 0.7) + h * 40.0) * 0.6 + sin(dot(c, vec2(0.55, 0.32)) - uTime * 0.8) * 0.6; }
        // the slope of the facet under a point: the sea is a net of triangles that move up and down
        // (even triangles: the net is skewed, K; the slope comes back the same way)
        const mat2 K = mat2(1.0, 0.0, 0.5774, 1.1547);
        vec2 skew(vec2 g) { return vec2(g.x, 0.5774 * g.x + 1.1547 * g.y); }
        vec2 facet(vec2 p, float s) {
          p = K * p / s; vec2 c = floor(p), f = p - c;
          float a = wave(c + vec2(1.0, 0.0)), b = wave(c + vec2(0.0, 1.0));
          if (f.x + f.y < 1.0) { float o = wave(c); return skew(vec2(a - o, b - o)) / s; }
          float d = wave(c + 1.0); return skew(vec2(d - b, d - a)) / s;
        }
        void main() {
          vec3 toP = vP - cameraPosition; float dist = length(toP); vec3 v = toP / dist;
          float depth = texture2D(uMap, vP.xz / ${(SEA_HALF * 2).toFixed(1)} + 0.5).r * 36.0 - 30.0;
          float near = 1.0 - smoothstep(250.0, 1500.0, dist), mid = 1.0 - smoothstep(1200.0, 4200.0, dist);
          vec2 g = facet(vP.xz, 13.0) * near * 1.5 + facet(vec2(0.8 * vP.x - 0.6 * vP.z, 0.6 * vP.x + 0.8 * vP.z), 41.0) * mid * 3.0;
          g *= uWave;
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
          float sh = smoothstep(-26.0, -1.0, depth);
          vec3 col = mix(uDeep, uShallow, sh * sh * 0.95);
          col *= 1.0 + dot(n.xz, uSun.xz + vec2(0.35, 0.2)) * 1.15;                 // facets towards the sun are lighter
          float fres = pow(1.0 - max(0.0, -v.y), 4.0);
          vec3 sky = mix(uSky, uSunFog, pow(max(0.0, dot(normalize(vec3(v.x, 0.0, v.z)), normalize(vec3(uSun.x, 0.0, uSun.z)))), 4.0) * 0.7);
          col = mix(col, sky, clamp(fres * 0.62, 0.0, 0.7));
          vec3 r = reflect(v, n);
          float s = max(0.0, dot(r, uSun));
          col += uGlit * (pow(s, 90.0) * 0.75 + smoothstep(0.955, 0.985, s) * 0.2 * mid);          // the sun's glitter
          // the foam: a line at the shore and two that run up to it
          float line = depth + 0.45 * sin(vP.x * 0.045) * sin(vP.z * 0.05 + 1.0);
          float run = fract(uTime * 0.09 + line * 0.22);
          float foam = smoothstep(-1.5, -0.7, line) + smoothstep(-5.6, -1.2, line) * smoothstep(0.84, 0.9, run) * 0.75;
          col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.85 * (1.0 - smoothstep(2500.0, 5000.0, dist)));
          float k = smoothstep(uFogNF.x, uFogNF.y, dist);
          float ts = max(0.0, dot(v, uSun));
          gl_FragColor = vec4(mix(col, mix(uFog, uSunFog, ts * ts * ts * 0.8), k), 1.0);
        }`
    });
    const g = new THREE.PlaneGeometry(26000, 26000, 8, 8).rotateX(-Math.PI / 2);
    sea = new THREE.Mesh(g, mat);
    sea.frustumCulled = false;
    sea.renderOrder = 2;               // after the land: what the land hides is not drawn
    scene.add(sea);
  }

  // the work of building the land, nearest to (x, z) first: a list of small functions
  function tasks(scene, x, z) {
    const list = [], from = -Math.ceil(5200 / SIZE), to = -from, cells = [];
    for (let cj = from; cj < to; cj++) for (let ci = from; ci < to; ci++) {
      const mx = (ci + 0.5) * SIZE, mz = (cj + 0.5) * SIZE;
      if (ISLANDS.some((i) => Math.hypot(mx - i.x, mz - i.z) < i.r * 1.1 + SIZE * 0.71)) cells.push([ci, cj, Math.hypot(mx - x, mz - z)]);
    }
    cells.sort((a, b) => a[2] - b[2]);
    for (const [ci, cj] of cells) {
      let c;
      list.push(() => {
        c = buildChunk(ci, cj);
        if (!c) return;
        chunks.push(c);
        for (const m of [c.near, c.far]) if (m) { m.visible = false; scene.add(m); }
      });
      list.push(() => { if (c) Scenery3D.fillChunk(c, scene, CELL, CHUNK); });
    }
    for (const f of Object.values(AIRFIELDS)) list.push(() => { const m = airfield(f); m.userData.far = 4200; scene.add(m); Scenery3D.watch(m, f.x, f.z); });
    for (let j = 0; j < SEA_MAP; j += 64) list.push(() => { const rows = []; for (let k = j; k < j + 64; k++) rows.push(k); seaMap(rows); seaTex.needsUpdate = true; });
    return list;
  }

  // which detail of each chunk is drawn
  function update(cam, detail, far) {
    const inner = 1050 * detail;
    for (const c of chunks) {
      const d = Math.hypot(Math.max(0, Math.abs(cam.x - c.x) - SIZE / 2), Math.max(0, Math.abs(cam.z - c.z) - SIZE / 2));
      const near = d < inner * 0.55, trees = d < inner, seen = d < far;
      if (c.near) c.near.visible = seen && near;
      if (c.far) c.far.visible = seen && !near;
      if (c.sNear) c.sNear.visible = seen && trees;
      if (c.sFar) c.sFar.visible = seen && !trees;
    }
    sea.position.set(Math.round(cam.x / 500) * 500, 0, Math.round(cam.z / 500) * 500);
    sea.updateMatrixWorld();
  }

  return { tasks, update, initSea, seaU, nearRunway, nearLandmark, onMission, fieldAt, fieldEdge, wood, CELL };
})();
