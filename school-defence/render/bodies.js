'use strict';

// School Defence — the outline of the big ones for the finger. A boss is two lanes tall and wider than a cell, so a box
// round its middle is not where the player sees it: here the figure is drawn once, small, with every step of what it does,
// and each point knows how far it is from the picture. Used by View (what is under a finger): the balloons of the Mayor,
// the cannon of the Circus and the barbell over a head are body, the air beside a hat is not.
//
//   Bodies.has(z)          is it one of those: a boss, or taller than TALL_ONE
//   Bodies.away(z, x, y)   art units from its picture, 0 on it; x, y from the middle of its feet, up is negative

const Bodies = (() => {
  const TALL_ONE = 120;                       // art units
  const GRID = 4, W = 96, H = 92, X0 = -190, Y0 = -330;      // art units of a point; points; the corner
  const SOFT = 5;                             // art units: the gap between two legs is still the body
  const STEPS = { cast: [0.12, 0.3, 0.5, 0.7, 0.9], walk: [0, 0.25, 0.5, 0.75] };
  const MATTER = ['balloon', 'rider', 'stilts', 'digger'];   // the flags that change the outline
  const known = new Map();
  const has = (z) => z.boss || Crowd.tall(z) >= TALL_ONE;

  function outline(z) {
    const act = z.act === 'cast' || z.act === 'bang' || z.act === 'stumble' || z.act === 'stun' ? z.act : 'walk', phase = z.boss ? z.phase : 0;
    const key = [z.kind, z.look || '', phase, act].concat(MATTER.map((f) => (z.flags[f] ? 1 : 0))).join();
    let d = known.get(key);
    if (!d) known.set(key, (d = measure(z, act, phase)));
    return d;
  }
  // the distance of every point from the figure: two passes over the grid
  function measure(z, act, phase) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }), flags = {};
    for (const f of MATTER) if (z.flags[f]) flags[f] = true;
    if (z.kind === 'mayor') flags.balloons = 8;                // the place of a popped one, too: the next one comes there
    for (const k of STEPS[act] || STEPS.walk) {
      g.setTransform(1 / GRID, 0, 0, 1 / GRID, -X0 / GRID, -Y0 / GRID);
      Art.zombie(g, z.kind, { t: k * 1.3 + 0.1, act, k, walk: k, seed: z.seed, look: z.look || undefined, armour: 1, flags, boss: z.boss, phase, noShadow: true, solid: true });
    }
    const a = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H), S1 = 1, S2 = 1.414;
    for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 90 ? 0 : 1e6;
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1e6 : d[y * W + x]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = Math.min(d[y * W + x], at(x - 1, y) + S1, at(x, y - 1) + S1, at(x - 1, y - 1) + S2, at(x + 1, y - 1) + S2);
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) d[y * W + x] = Math.min(d[y * W + x], at(x + 1, y) + S1, at(x, y + 1) + S1, at(x + 1, y + 1) + S2, at(x - 1, y + 1) + S2);
    c.width = c.height = 0;
    return d;
  }
  function away(z, x, y) {
    const gx = (x - X0) / GRID, gy = (y - Y0) / GRID, ix = Util.clamp(Math.floor(gx), 0, W - 1), iy = Util.clamp(Math.floor(gy), 0, H - 1);
    const past = Math.hypot(gx < 0 ? gx : Math.max(0, gx - W), gy < 0 ? gy : Math.max(0, gy - H));      // outside the grid
    return Math.max(0, (outline(z)[iy * W + ix] + past) * GRID - SOFT);
  }
  return { has, away };
})();
