'use strict';

// Starglass — the owner's first demand: the ground shows no tiles (spec/look.md). Paints the bare ground of every mission that exists
// (render/paint.js, no browser) and sums the steps of brightness at each of the 32 places of a pixel inside a tile, along x and
// along y. A picture made of tiles has much more at the border of a tile than elsewhere; here no place may stand out:
//   ratio = steps at the border (the strongest of the offsets 31, 0, 1) / the mean of all offsets ≤ 1.05
// The same measure on the mission's plain tiles must fail loudly, which proves that the measure sees squares.
// The full picture (trees, things, browser) is measured by tools/grid-shot.js.
const { painter } = require('../ground-png');
const LIMIT = 1.05;

function measure(px, w, h, T, x0 = 0, y0 = 0) {
  const lum = new Float32Array(w * h), out = {};
  for (let i = 0; i < w * h; i++) lum[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
  for (const axis of ['x', 'y']) {
    const sum = new Float64Array(T), n = new Float64Array(T);
    for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x, k = ((axis === 'x' ? x + x0 : y + y0) % T + T) % T; sum[k] += Math.min(40, Math.abs(lum[i] - lum[axis === 'x' ? i - 1 : i - w])); n[k]++; }
    const e = [...sum].map((s, k) => s / n[k]), mean = e.reduce((a, b) => a + b) / T;
    out[axis] = Math.max(e[0], e[1], e[T - 1]) / mean;
  }
  return out;
}
module.exports = { measure, LIMIT, name: 'grid', run() {
  const c = painter(), lines = [];
  for (const id of c.run('Object.keys(MISSIONS)')) {
    c.run(`var B = MapBuild.build('${id}')`);
    const w = Math.min(c.run('B.w'), 48) * 32, h = Math.min(c.run('B.h'), 48) * 32, layers = c.run('B.layers.length');
    for (let l = 0; l < layers; l++) {
      const r = measure(c.run(`Paint.all(Paint.region(B, ${l}, 0, 0, ${w}, ${h}))`), w, h, 32);
      const flat = c.run(`(() => { const o = new Uint8ClampedArray(${w * h * 4}), L = B.layers[${l}]; for (let y = 0; y < ${h}; y++) for (let x = 0; x < ${w}; x++) { const m = TERRAIN[TERRAIN_IDS[L.t[(y >> 5) * B.w + (x >> 5)]]].mid, i = (y * ${w} + x) * 4; o[i] = m[0]; o[i + 1] = m[1]; o[i + 2] = m[2]; } return o; })()`);
      const bad = measure(flat, w, h, 32);
      if (Math.min(bad.x, bad.y) < 2) throw new Error(id + ': the measure does not see plain tiles (' + bad.x.toFixed(2) + ', ' + bad.y.toFixed(2) + ')');
      if (Math.max(r.x, r.y) > LIMIT) throw new Error(id + ' layer ' + l + ': tiles show, x ' + r.x.toFixed(3) + ', y ' + r.y.toFixed(3) + ' (limit ' + LIMIT + ')');
      lines.push(id + (l ? ' below' : '') + ' x ' + r.x.toFixed(3) + ' y ' + r.y.toFixed(3) + ' (plain tiles: ' + bad.x.toFixed(1) + ')');
    }
  }
  return lines.join(', ') + ', limit ' + LIMIT;
} };
