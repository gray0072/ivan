'use strict';

// Hill Courier — finds the contacts for sim/physics.js: the road (Terrain, one-sided polylines) against circles and convex
// polygons, and bodies against each other. The road is solid on the right side of a chain's direction: the ground runs from
// left to right, the inside of a loop counter-clockwise, a roof from right to left.
// The inner joints of a chain never catch a shape: a corner of a body is tested against the faces, a corner of the road
// only when it sticks out.

const CELL = 2;          // m, width of a search column

class Terrain {
  constructor(chains) {
    this.x0 = []; this.y0 = []; this.x1 = []; this.y1 = []; this.nx = []; this.ny = []; this.len = [];
    this.mat = []; this.chain = []; this.prev = []; this.next = []; this.turn = [];      // turn < 0: the road sticks out here
    this.solid = []; this.stamp = []; this.now = 0;
    this.cells = new Map(); this.count = 0; this.chains = []; this.done = [];
    for (const c of chains) this.addChain(c);
  }
  addChain(c) { this.chains.push(c); this.done.push(0); this.solid.push(true); this.extend(this.chains.length - 1); }
  // takes over points that were added to a chain (the endless road)
  extend(ci) {
    const c = this.chains[ci], pts = c.pts, from = this.done[ci];
    const closed = pts.length > 2 && !c.open && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6;
    let first = -1;
    for (let i = from; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (l < 1e-6) continue;
      const k = this.count++, p = c.lastSeg === undefined || from === 0 && first < 0 ? -1 : c.lastSeg;
      if (first < 0) first = k;
      this.x0.push(a[0]); this.y0.push(a[1]); this.x1.push(b[0]); this.y1.push(b[1]); this.nx.push(-dy / l); this.ny.push(dx / l); this.len.push(l);
      this.mat.push(c.mat[Math.min(i, c.mat.length - 1)]); this.chain.push(ci); this.prev.push(p); this.next.push(-1); this.turn.push(-9); this.stamp.push(0);
      if (p >= 0) this.link(p, k);
      c.lastSeg = k;
      const lo = Math.floor(Math.min(a[0], b[0]) / CELL), hi = Math.floor(Math.max(a[0], b[0]) / CELL);
      for (let q = lo; q <= hi; q++) { let list = this.cells.get(q); if (!list) this.cells.set(q, list = []); list.push(k); }
    }
    if (closed && from === 0 && first >= 0) this.link(c.lastSeg, first);
    this.done[ci] = Math.max(0, pts.length - 1);
  }
  link(p, k) {
    this.next[p] = k; this.prev[k] = p;
    this.turn[k] = this.ny[p] * this.nx[k] * -1 + this.nx[p] * this.ny[k];      // sine of the turn, minus: sticks out
  }
  // the segments near a box, into out
  near(x0, y0, x1, y1, out) {
    out.length = 0; const s = ++this.now;
    for (let q = Math.floor(x0 / CELL), e = Math.floor(x1 / CELL); q <= e; q++) {
      const list = this.cells.get(q);
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const k = list[i];
        if (this.stamp[k] === s) continue;
        this.stamp[k] = s;
        if (!this.solid[this.chain[k]]) continue;
        const ax = this.x0[k], bx = this.x1[k], ay = this.y0[k], by = this.y1[k];
        if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
        out.push(k);
      }
    }
    return out;
  }
  // the first hit of a ray: {t, x, y, seg} or null; t from 0 to 1
  ray(ax, ay, bx, by) {
    const list = this.near(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by), this.rayList || (this.rayList = []));
    let best = null, bt = 1;
    const dx = bx - ax, dy = by - ay;
    for (const k of list) {
      const den = dx * this.nx[k] + dy * this.ny[k];
      if (den >= 0) continue;                                            // only from outside
      const t = ((this.x0[k] - ax) * this.nx[k] + (this.y0[k] - ay) * this.ny[k]) / den;
      if (t < 0 || t > bt) continue;
      const x = ax + dx * t, y = ay + dy * t, u = ((x - this.x0[k]) * this.ny[k] - (y - this.y0[k]) * this.nx[k]);
      if (u < -1e-6 || u > this.len[k] + 1e-6) continue;
      bt = t; best = { t, x, y, seg: k };
    }
    return best;
  }
}

// a face or a corner of the road as the "shape" of a contact (friction is set by the material)
const ROAD_SHAPE = {};
for (const m in MATS) ROAD_SHAPE[m] = { mu: MATS[m].solid, e: 0 };

const Collide = {
  segs: [],

  all(world, live) {
    const T = world.terrain, n = live.length;
    for (let i = 0; i < n; i++) {
      const b = live[i];
      if (b.im !== 0 && b.mask & CAT.road) Collide.road(world, T, b);
    }
    // planks never touch each other: they are tried only against the rest, or a long bridge would cost more than the machine
    const rest = Collide.rest; rest.length = 0;
    for (let i = 0; i < n; i++) if (live[i].cat !== CAT.plank) rest.push(i);
    let from = 0;
    for (let i = 0; i < n; i++) {
      const a = live[i], plank = a.cat === CAT.plank;
      while (from < rest.length && rest[from] <= i) from++;
      for (let k = plank ? from : i + 1, e = plank ? rest.length : n; k < e; k++) {
        const b = live[plank ? rest[k] : k];
        if (!(a.cat & b.mask) || !(b.cat & a.mask) || (a.im === 0 && b.im === 0)) continue;
        const m = PHYS.margin + (Math.abs(a.vx - b.vx) + Math.abs(a.vy - b.vy)) * PHYS.dt * 1.3;
        if (a.x0 > b.x1 + m || b.x0 > a.x1 + m || a.y0 > b.y1 + m || b.y0 > a.y1 + m) continue;
        Collide.pair(world, a, b, m);
      }
    }
  },
  rest: [],

  road(world, T, b) {
    const m = PHYS.margin + (Math.abs(b.vx) + Math.abs(b.vy)) * PHYS.dt * 1.3 + (b.round ? 0 : Math.abs(b.w) * b.reach * PHYS.dt);
    const segs = T.near(b.x0 - m, b.y0 - m, b.x1 + m, b.y1 + m, Collide.segs);
    if (!segs.length) return;
    for (let k = 0; k < b.shapes.length; k++) {
      const h = b.shapes[k];
      if (h.type === 0) Collide.circleRoad(world, T, b, h, k, segs, m); else Collide.polyRoad(world, T, b, h, k, segs, m);
    }
  },

  emitRoad(world, T, b, h, key, nx, ny, x, y, sep, seg) {
    const c = world.contact(null, b, key, nx, ny, x, y, sep, ROAD_SHAPE[T.mat[seg]], h);
    if (c) { c.mat = T.mat[seg]; c.seg = seg; }
  },

  circleRoad(world, T, b, h, k, segs, m) {
    const cx = h.wx, cy = h.wy, r = h.r; let ord = 0;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], ex = cx - T.x0[s], ey = cy - T.y0[s], nx = T.nx[s], ny = T.ny[s];
      const t = ex * ny - ey * nx, d = ex * nx + ey * ny;
      if (t >= 0 && t <= T.len[s]) {
        if (d < -r * 0.6 || d - r > m) continue;
        Collide.emitRoad(world, T, b, h, k * 128 + (ord++ & 63), nx, ny, cx - nx * d, cy - ny * d, d - r, s);
      } else if (t < 0) {
        // the corner before this face, when it sticks out and the centre lies between the two faces' directions
        if (T.turn[s] > -0.004) continue;
        const p = T.prev[s];
        if (p >= 0 && (cx - T.x1[p]) * T.ny[p] - (cy - T.y1[p]) * T.nx[p] < 0) continue;
        Collide.corner(world, T, b, h, k * 128 + (ord++ & 63), ex, ey, T.x0[s], T.y0[s], r, m, s);
      } else if (T.next[s] < 0) Collide.corner(world, T, b, h, k * 128 + (ord++ & 63), cx - T.x1[s], cy - T.y1[s], T.x1[s], T.y1[s], r, m, s);
    }
  },
  corner(world, T, b, h, key, ex, ey, x, y, r, m, s) {
    const l = Math.hypot(ex, ey);
    if (l - r > m || l < 1e-6) return;
    Collide.emitRoad(world, T, b, h, key, ex / l, ey / l, x, y, l - r, s);
  },

  polyRoad(world, T, b, h, k, segs, m) {
    const v = h.wv, n = h.n;
    for (let q = 0; q < n; q++) {
      const x = v[q * 2], y = v[q * 2 + 1];
      let s1 = -1, d1 = 0, s2 = -1, d2 = 0;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i], ex = x - T.x0[s], ey = y - T.y0[s], t = ex * T.ny[s] - ey * T.nx[s];
        if (t < 0 || t > T.len[s]) continue;
        const d = ex * T.nx[s] + ey * T.ny[s];
        if (d > m || d < -0.32) continue;
        if (s1 < 0) { s1 = s; d1 = d; continue; }
        if (d1 < 0 && d < 0) { if (d > d1) { s1 = s; d1 = d; } continue; }                       // inside both faces: the nearer way out
        if (T.nx[s] * T.nx[s1] + T.ny[s] * T.ny[s1] > 0.9) { if (d < d1) { s1 = s; d1 = d; } continue; }
        if (s2 < 0 || d < d2) { s2 = s; d2 = d; }
      }
      if (s1 >= 0) Collide.emitRoad(world, T, b, h, k * 128 + q * 2, T.nx[s1], T.ny[s1], x, y, d1, s1);
      if (s2 >= 0) Collide.emitRoad(world, T, b, h, k * 128 + q * 2 + 1, T.nx[s2], T.ny[s2], x, y, d2, s2);
    }
    // corners of the road that stick out against the faces of the shape
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (T.turn[s] <= -0.012) Collide.roadCorner(world, T, b, h, k, s, T.x0[s], T.y0[s], T.prev[s], m);
      if (T.next[s] < 0) Collide.roadCorner(world, T, b, h, k, s, T.x1[s], T.y1[s], s, m);
    }
  },
  roadCorner(world, T, b, h, k, s, x, y, p, m) {
    if (x < h.x0 - m || x > h.x1 + m || y < h.y0 - m || y > h.y1 + m) return;
    const v = h.wv, wn = h.wn; let best = -Infinity, f = 0;
    // the road pushes towards its open side: only faces that look at the road count
    let ox = T.nx[s], oy = T.ny[s];
    if (p >= 0) { ox += T.nx[p]; oy += T.ny[p]; const l = Math.hypot(ox, oy) || 1; ox /= l; oy /= l; }
    for (let i = 0; i < h.n; i++) {
      const d = (x - v[i * 2]) * wn[i * 2] + (y - v[i * 2 + 1]) * wn[i * 2 + 1];
      if (d > m) return;
      if (-(wn[i * 2] * ox + wn[i * 2 + 1] * oy) < 0.25) { if (d > 0) return; continue; }
      if (d > best) { best = d; f = i; }
    }
    if (best < -0.32) return;
    Collide.emitRoad(world, T, b, h, k * 128 + 64 + s % 64, -wn[f * 2], -wn[f * 2 + 1], x, y, best, s);
  },

  pair(world, a, b, m) {
    for (let i = 0; i < a.shapes.length; i++) {
      const p = a.shapes[i];
      if (p.x0 > b.x1 + m || b.x0 > p.x1 + m || p.y0 > b.y1 + m || b.y0 > p.y1 + m) continue;
      for (let j = 0; j < b.shapes.length; j++) {
        const q = b.shapes[j];
        if (p.x0 > q.x1 + m || q.x0 > p.x1 + m || p.y0 > q.y1 + m || q.y0 > p.y1 + m) continue;
        const key = (i * 16 + j) * 16;
        if (p.type === 0 && q.type === 0) Collide.circles(world, a, p, b, q, key, m);
        else if (p.type === 0) Collide.circlePoly(world, b, q, a, p, key, m, true);
        else if (q.type === 0) Collide.circlePoly(world, a, p, b, q, key, m, false);
        else Collide.polys(world, a, p, b, q, key, m);
      }
    }
  },

  circles(world, a, p, b, q, key, m) {
    const dx = q.wx - p.wx, dy = q.wy - p.wy, l = Math.hypot(dx, dy);
    if (l - p.r - q.r > m) return;
    const nx = l > 1e-9 ? dx / l : 0, ny = l > 1e-9 ? dy / l : 1;
    world.contact(a, b, key, nx, ny, p.wx + nx * p.r, p.wy + ny * p.r, l - p.r - q.r, p, q);
  },

  // P: the body with the polygon h; C: the body with the circle o. swap: the circle is the first body of the pair
  circlePoly(world, P, h, C, o, key, m, swap) {
    const v = h.wv, wn = h.wn, n = h.n, cx = o.wx, cy = o.wy;
    let best = -Infinity, f = 0;
    for (let i = 0; i < n; i++) {
      const d = (cx - v[i * 2]) * wn[i * 2] + (cy - v[i * 2 + 1]) * wn[i * 2 + 1];
      if (d > best) { best = d; f = i; }
    }
    if (best - o.r > m) return;
    const g = (f + 1) % n, ax = v[f * 2], ay = v[f * 2 + 1], bx = v[g * 2], by = v[g * 2 + 1];
    let nx = wn[f * 2], ny = wn[f * 2 + 1], sep = best - o.r;
    if (best > 1e-6) {
      const ex = bx - ax, ey = by - ay, t = ((cx - ax) * ex + (cy - ay) * ey) / (ex * ex + ey * ey);
      if (t < 0 || t > 1) {
        const qx = t < 0 ? ax : bx, qy = t < 0 ? ay : by, l = Math.hypot(cx - qx, cy - qy);
        if (l - o.r > m) return;
        nx = (cx - qx) / l; ny = (cy - qy) / l; sep = l - o.r;
      }
    }
    const x = cx - nx * (o.r + sep / 2), y = cy - ny * (o.r + sep / 2);
    if (swap) world.contact(C, P, key, -nx, -ny, x, y, sep, o, h); else world.contact(P, C, key, nx, ny, x, y, sep, h, o);
  },

  bestFace: { d: 0, i: 0 },
  faceGap(p, q, out) {
    const v = p.wv, wn = p.wn, u = q.wv; let best = -Infinity, bi = 0;
    for (let i = 0; i < p.n; i++) {
      const nx = wn[i * 2], ny = wn[i * 2 + 1], ax = v[i * 2], ay = v[i * 2 + 1];
      let lo = Infinity;
      for (let j = 0; j < q.n; j++) { const d = (u[j * 2] - ax) * nx + (u[j * 2 + 1] - ay) * ny; if (d < lo) lo = d; }
      if (lo > best) { best = lo; bi = i; }
    }
    out.d = best; out.i = bi;
  },
  gapA: { d: 0, i: 0 }, gapB: { d: 0, i: 0 },
  polys(world, a, p, b, q, key, m) {
    const A = Collide.gapA, B = Collide.gapB;
    Collide.faceGap(p, q, A); if (A.d > m) return;
    Collide.faceGap(q, p, B); if (B.d > m) return;
    const flip = B.d > A.d + 0.003, r = flip ? q : p, o = flip ? p : q, f = flip ? B.i : A.i;     // r: the face that decides
    const nx = r.wn[f * 2], ny = r.wn[f * 2 + 1], g = (f + 1) % r.n;
    const ax = r.wv[f * 2], ay = r.wv[f * 2 + 1], bx = r.wv[g * 2], by = r.wv[g * 2 + 1];
    // the face of the other shape that looks against it
    let e = 0, lo = Infinity;
    for (let i = 0; i < o.n; i++) { const d = o.wn[i * 2] * nx + o.wn[i * 2 + 1] * ny; if (d < lo) { lo = d; e = i; } }
    const e2 = (e + 1) % o.n;
    let x1 = o.wv[e * 2], y1 = o.wv[e * 2 + 1], x2 = o.wv[e2 * 2], y2 = o.wv[e2 * 2 + 1];
    // cut to the width of the deciding face
    const len = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / len, ty = (by - ay) / len;
    let u1 = (x1 - ax) * tx + (y1 - ay) * ty, u2 = (x2 - ax) * tx + (y2 - ay) * ty;
    if (Math.max(u1, u2) < 0 || Math.min(u1, u2) > len) return;
    const X1 = x1, Y1 = y1, U1 = u1, du = u2 - u1;
    if (Math.abs(du) > 1e-9) {
      const cut = (u) => { const t = (u - U1) / du; return t; };
      if (u1 < 0 || u1 > len) { const t = cut(u1 < 0 ? 0 : len); x1 = X1 + (x2 - X1) * t; y1 = Y1 + (y2 - Y1) * t; }
      if (u2 < 0 || u2 > len) { const t = cut(u2 < 0 ? 0 : len), xx = X1 + (x2 - X1) * t, yy = Y1 + (y2 - Y1) * t; x2 = xx; y2 = yy; }
    }
    const d1 = (x1 - ax) * nx + (y1 - ay) * ny, d2 = (x2 - ax) * nx + (y2 - ay) * ny, k = key + (flip ? 8 : 0), s = flip ? -1 : 1;
    if (d1 <= m) world.contact(a, b, k, nx * s, ny * s, x1 - nx * d1 / 2, y1 - ny * d1 / 2, d1, p, q);
    if (d2 <= m) world.contact(a, b, k + 1, nx * s, ny * s, x2 - nx * d2 / 2, y2 - ny * d2 / 2, d2, p, q);
  },
};
