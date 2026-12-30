'use strict';

// ============================================================
// Aeropilot — the shape of the land: the height at any point,
// the island and the runway under it. The one source for the
// collisions and for the drawn mesh (render/terrain3d.js).
// ============================================================

const Terrain = (() => {
  const fields = Object.values(AIRFIELDS).map((f) => ({ f, s: Math.sin(f.heading), c: -Math.cos(f.heading) }));

  function land(x, z) {
    let h = SEA_FLOOR;
    for (const i of ISLANDS) {
      const dx = x - i.x, dz = z - i.z, d = Math.hypot(dx, dz);
      if (d > i.r * 1.35) continue;
      // a coast that is not a circle
      const edge = d / (i.r * (1 + 0.22 * fbm(dx / i.r * 1.7 + i.x, dz / i.r * 1.7 + i.z, 2)));
      if (edge >= 1.15) continue;
      const up = smooth((1.15 - edge) / 0.42);              // from the sea floor to the shore
      const inner = smooth((0.86 - edge) / 0.7);             // from the shore to the middle
      let v = lerp(SEA_FLOOR, 7, up);
      v += inner * (i.peak + i.rough * 1.6 * fbm(x / 330, z / 330, 4)) * up;
      if (i.canyon) {
        const c = i.canyon, lx = c.x1 - c.x0, lz = c.z1 - c.z0, len = Math.hypot(lx, lz);
        const t = clamp(((x - c.x0) * lx + (z - c.z0) * lz) / (len * len), 0, 1);
        const bend = 130 * Math.sin(t * Math.PI * 3);
        const off = Math.abs(((x - c.x0) * lz - (z - c.z0) * lx) / len - bend);
        const wall = smooth((off - c.w * 0.45) / (c.w * 0.75));
        const near = smooth((420 - off) / 260) * smooth(Math.min(t, 1 - t) * 7);
        v = lerp(v, lerp(6, Math.max(v, 190 + 60 * noise2(x / 120, z / 120)), wall), near);
      }
      if (i.cone) {
        const c = i.cone, r = Math.hypot(x - c.x, z - c.z), k = 1 - r / c.r;
        if (k > 0) {
          let cone = c.h * Math.pow(k, 1.5) * 1.45 + 14 * noise2(x / 60, z / 60) * k;
          const rim = c.h * Math.pow(1 - c.crater / c.r, 1.5) * 1.45;
          if (r < c.crater) cone = rim - 70 * smooth((c.crater - r) / 50);
          v = Math.max(v, cone);
        }
      }
      if (i.lagoon) {
        const r = Math.hypot(x - i.lagoon.x, z - i.lagoon.z) / i.lagoon.r;
        if (r < 1.25) v = lerp(-9, v, smooth((r - 0.8) / 0.45));
      }
      if (v > h) h = v;
    }
    return h;
  }

  // along and across a runway from its centre
  function local(o, x, z) {
    const dx = x - o.f.x, dz = z - o.f.z;
    return { a: dx * o.s + dz * o.c, b: -dx * o.c + dz * o.s };
  }

  function exact(x, z) {
    let h = land(x, z);
    for (const o of fields) {
      const dx = x - o.f.x, dz = z - o.f.z;
      if (dx * dx + dz * dz > 4e6) continue;
      const a = Math.abs(dx * o.s + dz * o.c), b = Math.abs(-dx * o.c + dz * o.s);
      const over = Math.max(0, a - RUNWAY_LEN / 2 - RUNWAY_FLAT), side = Math.max(0, b - RUNWAY_WID / 2 - RUNWAY_FLAT);
      const cap = o.f.elev + over * APPROACH_SLOPE + side * APPROACH_SIDE;
      if (h > cap) h = cap;
      const k = smooth(1 - Math.max(over, side) / 90);      // the ground rises to the runway's own height
      if (k > 0) h = lerp(h, o.f.elev, k);
    }
    return h;
  }

  // the heights are kept on a grid as they are first asked for: 30 times faster, and the drawn mesh reads the same ones
  const CELL = 20, HALF = 6400, N = 2 * HALF / CELL + 1, grid = new Float32Array(N * N).fill(NaN);
  function node(i, j) {
    const k = j * N + i;
    let h = grid[k];
    if (h !== h) h = grid[k] = exact(i * CELL - HALF, j * CELL - HALF);
    return h;
  }
  function height(x, z) {
    const u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return SEA_FLOOR;
    const a = node(i, j), b = node(i + 1, j), c = node(i, j + 1), d = node(i + 1, j + 1);
    return lerp(lerp(a, b, u - i), lerp(c, d, u - i), v - j);
  }

  function runwayAt(x, z) {
    for (const o of fields) {
      const l = local(o, x, z);
      if (Math.abs(l.a) <= RUNWAY_LEN / 2 && Math.abs(l.b) <= RUNWAY_WID / 2) return { field: o.f, along: l.a, off: Math.abs(l.b) };
    }
    return null;
  }

  function islandAt(x, z) {
    let best = null, bd = Infinity;
    for (const i of ISLANDS) { const d = Math.hypot(x - i.x, z - i.z) / i.r; if (d < bd) { bd = d; best = i; } }
    return bd < 1.3 ? best : null;
  }

  return { height, runwayAt, islandAt, isWater: (x, z) => height(x, z) < 0, ground: (x, z) => Math.max(0, height(x, z)) };
})();
