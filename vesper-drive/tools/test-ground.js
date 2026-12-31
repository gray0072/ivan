'use strict';

// Vesper Drive — a small made-up city for checks of the car: the City.* functions that sim/car.js and sim/driver.js use,
// on a plane with a hill, a ramp, walls, patches of every surface and one closed road of 3.4 km. Used by tools/feel.js.
// Returns {City, city, loop, spots}: give City to the sim as the global of that name.
//   x −1500…1500, z −1500…1500. North-west: the loop road. East (x > 900): empty asphalt for straights and circles.
const makeTestGround = function (Utils) {
  // the loop: corner points [x, z, width]; a closed smooth curve goes through them
  const marks = [[-1200, -900, 14], [-700, -960, 14], [-260, -900, 14], [40, -960, 12], [250, -860, 12], [270, -690, 10], [130, -610, 9], [150, -500, 9], [290, -420, 10],
    [280, -270, 12], [80, -180, 12], [-180, -240, 14], [-330, -360, 12], [-430, -250, 9], [-560, -240, 8], [-610, -350, 8], [-720, -330, 9], [-900, -200, 12], [-1180, -240, 14], [-1330, -420, 14], [-1330, -720, 14]];
  const hill = (x, z) => { const d = ((x + 620) ** 2 + (z + 620) ** 2) / (560 * 560); return d < 1 ? 26 * (1 - d) * (1 - d) : 0; };
  const ramp = { x: 1000, z: 0, w: 8, len: 16, h: 2.4 };        // drive over it towards +z
  const patches = [['wet', 600], ['cobble', 640], ['concrete', 680], ['gravel', 720], ['dirt', 760], ['grass', 800], ['sand', 840]];   // strips 30 m wide along z > 200
  const height = (x, z) => {
    if (x > ramp.x - ramp.w / 2 && x < ramp.x + ramp.w / 2 && z > ramp.z && z < ramp.z + ramp.len) return ramp.h * (z - ramp.z) / ramp.len;
    return hill(x, z);
  };

  const raw = [], n = marks.length;
  for (let i = 0; i < n; i++) {
    const p = marks[(i + n - 1) % n], a = marks[i], b = marks[(i + 1) % n], q = marks[(i + 2) % n];
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = c => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t2 + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t3);
      raw.push({ x: f(0), z: f(1), w: a[2] + (b[2] - a[2]) * t });
    }
  }
  let s = 0;
  const loop = raw.map((p, i) => {
    const q = raw[(i + 1) % raw.length], o = { x: p.x, y: height(p.x, p.z), z: p.z, w: p.w, s, surface: i > 150 && i < 185 ? 'cobble' : 'asphalt' };
    s += Math.hypot(q.x - p.x, q.z - p.z);
    return o;
  });
  loop.push({ ...loop[0], s });

  // walls: 3 m beside the loop on both sides, and one long wall in the east; kept in cells of 20 m
  const walls = [], cells = new Map(), key = (i, j) => i * 1000 + j;
  const add = (x0, z0, x1, z1) => {
    const w = { x0, z0, x1, z1 }, id = walls.push(w) - 1;
    for (let i = Math.floor((Math.min(x0, x1) - 1) / 20); i <= Math.floor((Math.max(x0, x1) + 1) / 20); i++)
      for (let j = Math.floor((Math.min(z0, z1) - 1) / 20); j <= Math.floor((Math.max(z0, z1) + 1) / 20); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(id); }
  };
  for (const side of [-1, 1]) {
    let last = null;
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % (loop.length - 1)], o = loop[(i + loop.length - 2) % (loop.length - 1)], l = Math.hypot(q.x - o.x, q.z - o.z) || 1;
      const x = p.x - (q.z - o.z) / l * side * (p.w / 2 + 3), z = p.z + (q.x - o.x) / l * side * (p.w / 2 + 3);
      if (last) add(last[0], last[1], x, z);
      last = [x, z];
    }
  }
  add(1300, -1500, 1300, 1500);
  const city = { size: { x0: -1500, x1: 1500, z0: -1500, z1: 1500 }, walls };

  const out = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', road: -1, lot: null, district: null, water: 0 };
  const seen = new Set();
  const City = {
    ground(c, x, z) {
      out.y = height(x, z);
      const e = 0.4, fx = (height(x + e, z) - height(x - e, z)) / (2 * e), fz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.sqrt(1 + fx * fx + fz * fz);
      out.nx = Math.abs(fx) > 1.5 ? 0 : -fx / l; out.ny = 1 / l; out.nz = Math.abs(fz) > 1.5 ? 0 : -fz / l;
      out.surface = 'asphalt';
      if (z > 200 && x > 585 && x < 855) for (let i = 0; i < patches.length; i++) if (Math.abs(x - patches[i][1]) <= 20) { out.surface = patches[i][0]; break; }
      return out;
    },
    hits(c, x, z, y, r, list) {
      let n = 0;
      const i0 = Math.floor((x - r) / 20), i1 = Math.floor((x + r) / 20), j0 = Math.floor((z - r) / 20), j1 = Math.floor((z + r) / 20);
      if (i0 !== i1 || j0 !== j1) seen.clear();
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const cell = cells.get(key(i, j));
        if (cell) for (let k = 0; k < cell.length; k++) {
          if (i0 !== i1 || j0 !== j1) { if (seen.has(cell[k])) continue; seen.add(cell[k]); }
          const w = walls[cell[k]], dx = w.x1 - w.x0, dz = w.z1 - w.z0, t = Utils.clamp(((x - w.x0) * dx + (z - w.z0) * dz) / (dx * dx + dz * dz), 0, 1);
          const ex = x - w.x0 - dx * t, ez = z - w.z0 - dz * t, d = Math.sqrt(ex * ex + ez * ez);
          if (d < r && d > 1e-6) { const h = list[n] || (list[n] = {}); h.nx = ex / d; h.nz = ez / d; h.depth = r - d; h.kind = 'wall'; h.prop = null; n++; }
        }
      }
      return n;
    },
  };
  City.Q = new Float64Array(4); City.groundQ = (c) => City.ground(c, City.Q[0], City.Q[1]); City.hitsQ = (c, list) => City.hits(c, City.Q[0], City.Q[1], City.Q[2], City.Q[3], list);      // as in sim/city.js: the numbers wait in Q
  return { City, city, loop, spots: { ramp, patches, wall: { x: 1300 }, open: { x: 1100, z: -1400 } } };
};
if (typeof module !== 'undefined') module.exports = makeTestGround;
