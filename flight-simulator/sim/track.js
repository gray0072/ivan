'use strict';

// ============================================================
// Aeropilot — a smooth path through points in the air (a spline,
// measured in metres along it): the race's course, the runaway
// golden balloon, the thieves' rounds.
//   makeTrack([[x, y, z], …], loop) → { len, at(d), near(x, z, d) }
// ============================================================

function makeTrack(points, loop) {
  const n = points.length, list = [], marks = [];
  const p = (i) => (loop ? points[(i % n + n) % n] : points[clamp(i, 0, n - 1)]);
  const last = loop ? n : n - 1;
  let len = 0;
  for (let i = 0; i < last; i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    marks.push(len);
    const k = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / TRACK_STEP));
    for (let j = 0; j < k; j++) {
      const t = j / k, q = [0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t));
      if (list.length) { const o = list[list.length - 1]; len += Math.hypot(q[0] - o.x, q[1] - o.y, q[2] - o.z); }
      if (!j) marks[i] = len;
      list.push({ x: q[0], y: q[1], z: q[2], d: len });
    }
  }
  const e = loop ? points[0] : points[n - 1], o = list[list.length - 1];
  len += Math.hypot(e[0] - o.x, e[1] - o.y, e[2] - o.z);
  list.push({ x: e[0], y: e[1], z: e[2], d: len });
  marks.push(len);

  function seg(d) {
    let a = 0, b = list.length - 2;
    while (a < b) { const m = (a + b + 1) >> 1; if (list[m].d <= d) a = m; else b = m - 1; }
    return a;
  }
  // the point d metres from the start; past the end of an open path: straight on
  function at(d) {
    if (loop) d = (d % len + len) % len;
    const i = seg(d), a = list[i], b = list[i + 1], l = b.d - a.d || 1, t = (d - a.d) / l;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t, heading: Math.atan2(dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  }
  // how far along the path a point is, searched near the distance d it had before
  function near(x, z, d) {
    let best = d, bd = Infinity;
    for (let k = -TRACK_NEAR; k <= TRACK_NEAR; k += TRACK_STEP / 2) {
      if (!loop && (d + k < -TRACK_NEAR || d + k > len + TRACK_NEAR)) continue;
      const q = at(d + k), r = Math.hypot(q.x - x, q.z - z);
      if (r < bd) { bd = r; best = d + k; }
    }
    return { d: best, off: bd };
  }
  return { len, marks, at, near };
}
