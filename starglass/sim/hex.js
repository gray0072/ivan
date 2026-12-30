'use strict';

// Starglass — hex arithmetic of the battlefield. A hex is { q, r }: q = column 0…FIELD_W-1, r = row 0…FIELD_H-1, odd rows
// sit half a hex to the right. Inside the rules a hex is one integer (Hex.i). Used by sim/battle.js, sim/battleai.js and
// render/battleview.js.

const Hex = (() => {
  const N = FIELD_W * FIELD_H;
  const i = (q, r) => r * FIELD_W + q;
  const at = (k) => ({ q: k % FIELD_W, r: (k / FIELD_W) | 0 });
  const inside = (q, r) => q >= 0 && r >= 0 && q < FIELD_W && r < FIELD_H;
  // the six directions, clockwise from the right: [dq in an even row, dq in an odd row, dr]
  const DIRS = [[1, 1, 0], [0, 1, 1], [-1, 0, 1], [-1, -1, 0], [-1, 0, -1], [0, 1, -1]];
  const step = (k, d) => {
    const r = (k / FIELD_W) | 0, q = k % FIELD_W, D = DIRS[d];
    const q2 = q + D[r & 1], r2 = r + D[2];
    return inside(q2, r2) ? i(q2, r2) : -1;
  };
  const NEAR = [];
  for (let k = 0; k < N; k++) NEAR.push([0, 1, 2, 3, 4, 5].map((d) => step(k, d)).filter((n) => n >= 0));
  // all distances once: 117 × 117 bytes
  const D = new Uint8Array(N * N);
  for (let a = 0; a < N; a++) {
    const ar = (a / FIELD_W) | 0, ax = a % FIELD_W - ((ar - (ar & 1)) >> 1);
    for (let b = 0; b < N; b++) {
      const br = (b / FIELD_W) | 0, bx = b % FIELD_W - ((br - (br & 1)) >> 1);
      const dx = bx - ax, dr = br - ar;
      D[a * N + b] = (Math.abs(dx) + Math.abs(dr) + Math.abs(dx + dr)) / 2;
    }
  }
  const dist = (a, b) => D[a * N + b];
  // the direction 0…5 from a to its neighbour b, -1 when they are not neighbours
  const dir = (a, b) => { for (let d = 0; d < 6; d++) if (step(a, d) === b) return d; return -1; };
  return { N, i, at, inside, step, near: (k) => NEAR[k], dist, dir };
})();
