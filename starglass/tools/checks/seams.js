'use strict';

// Starglass — a chunk of the ground painted alone is the same as the same place in a neighbour or in one large picture: no straight cut at a
// chunk's border. (It happened: an edge's bend hung on the order of the kinds of ground in a chunk.) Paints a few pairs of chunks of
// every mission with their overlap and compares; under the ice as well, and once more after every link has changed the ground.
const { painter } = require('../ground-png');
module.exports = { name: 'seams', run() {
  const c = painter(); let pairs = 0, worst = 0;
  // … and once more for each phase that changes the ground (a frozen river)
  for (const [id, ph, l] of c.run('Object.keys(MISSIONS).flatMap((id) => { const M = MISSIONS[id], two = M.layers > 1; return ["", ...Object.keys(M.phases || {})].map((ph) => [id, ph, 0]).concat(two ? [[id, "", 1]] : [], M.links && M.links.length ? [[id, "links", 0]] : []); })')) {
    c.run(`var B = MapBuild.build('${id}'); if ('${ph}' === 'links') for (const k of MISSIONS['${id}'].links) MapBuild.change(B, k.turn || [], k.id); else if ('${ph}') B = { ...B, layers: B.layers.map((L) => ({ ...L, fine: MapBuild.fineIn(L, '${ph}') })) }`);
    const two = c.run('B.layers.length') > 1, from = two ? 3 : 0, nx = Math.min(two ? 4 : 6, c.run('B.w') / 8), ny = Math.min(two ? 4 : 6, c.run('B.h') / 8);      // of two layers the middle, where the links are
    // strips along the borders: the last px of one chunk, the first of the next, each painted as its own chunk would
    const chunk = (x, y) => c.run(`Paint.all(Paint.region(B, ${l}, ${(x + from) * 256 - 2}, ${(y + from) * 256 - 2}, 260, 260))`), kept = {};
    const get = (x, y) => kept[x + ',' + y] || (kept[x + ',' + y] = chunk(x, y));
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const a = get(x, y);
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (x + dx >= nx || y + dy >= ny) continue;
        const b = get(x + dx, y + dy); let sum = 0, far = 0;
        for (let i = 0; i < 260; i++) for (let k = 0; k < 4; k++) { const p = dx ? i * 260 + 256 + k : (256 + k) * 260 + i, q = dx ? i * 260 + k : k * 260 + i, d = Math.abs(a[p * 4] - b[q * 4]) + Math.abs(a[p * 4 + 2] - b[q * 4 + 2]); sum += d; if (d > 60) far++; }
        const mean = sum / 1040; pairs++; worst = Math.max(worst, mean);
        if (mean > 2 || far > 40) throw new Error(id + ' ' + ph + (l ? ' below' : '') + ': chunks ' + x + ', ' + y + ' and ' + (x + dx) + ', ' + (y + dy) + ' do not meet (mean step ' + mean.toFixed(1) + ', ' + far + ' px far off)');
      }
    }
  }
  return pairs + ' borders, the largest mean step ' + worst.toFixed(2) + ' of 255';
} };
