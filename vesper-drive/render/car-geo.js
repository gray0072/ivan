'use strict';
// Builds the surfaces of a car from its numbers in data/car-shapes.js. Used by render/car-parts.js and render/car3d.js.
// The body and the cabin are two shells. A shell is known as a formula (a point for every place on it), so lamps, grilles
// and shut lines are laid on it exactly, and the normals are those of the smooth surface, not of the triangles.

const CarGeo = (() => {
  // ---------- small mathematics ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const norm = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return n; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a smooth curve through the points that never swings past them
  function curve(pts) {
    const n = pts.length; if (n === 1) return () => pts[0][1];
    const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
      const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
    return (v) => {
      if (v <= x[0]) return y[0]; if (v >= x[n - 1]) return y[n - 1];
      let i = 0; while (v > x[i + 1]) i++;
      const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  // ---------- what the surfaces are made of ----------
  // [bag, colour, roughness, metalness, lamp]: lamp 1 head, 2 tail and brake, 3 brake only, 4 reverse, 5 turn (amber)
  const MATS = {
    paint: ['paint', '#ffffff', 0, 0, 0], second: ['part', '#ffffff', 0.3, 0.2, 9],
    black: ['part', '#07080a', 0.18, 0, 0], matte: ['part', '#101114', 0.72, 0, 0], rubber: ['part', '#0c0c0d', 0.9, 0, 0], well: ['part', '#030304', 1, 0, 0],
    line: ['part', '#050506', 0.8, 0, 0], mouth: ['part', '#060708', 0.65, 0, 0], chrome: ['part', '#d8dde2', 0.14, 1, 0], steel: ['part', '#777c83', 0.35, 1, 0], iron: ['part', '#3a3d42', 0.5, 0.8, 0],
    rim: ['part', '#b9bec6', 0.24, 0.9, 0], rimDark: ['part', '#23262b', 0.3, 0.8, 0], caliper: ['part', '#c7452b', 0.45, 0, 0],
    seat: ['part', '#1b1c20', 0.85, 0, 0], cloth: ['part', '#34435c', 0.9, 0, 0], helmet: ['part', '#e8e2d2', 0.25, 0, 0], visor: ['part', '#08090c', 0.1, 0.2, 0],
    lens: ['part', '#5b636d', 0.12, 0.85, 0], head: ['part', '#f4f6f8', 0.2, 0, 1], tail: ['part', '#7c0a0c', 0.22, 0, 2], brake: ['part', '#7c0a0c', 0.22, 0, 3], rev: ['part', '#c9ccd0', 0.25, 0, 4], amber: ['part', '#b45a10', 0.25, 0, 5],
    plate: ['part', '#dfe3e6', 0.5, 0, 0], plateInk: ['part', '#1c3a56', 0.5, 0, 0], darkGlass: ['part', '#07090d', 0.06, 0.1, 0], glass: ['glass', '#ffffff', 0, 0, 0]
  };
  const linear = {};
  function lin(hex) { if (!linear[hex]) { const c = new THREE.Color(hex); linear[hex] = [c.r, c.g, c.b]; } return linear[hex]; }

  // ---------- collecting triangles ----------
  class Bag {
    constructor() { this.p = []; this.n = []; this.c = []; this.x = []; this.i = []; }
    vert(v, m) { this.p.push(v[0], v[1], v[2]); this.n.push(v[3], v[4], v[5]); const c = lin(m[1]); this.c.push(c[0], c[1], c[2]); this.x.push(m[2], m[3], m[4]); return this.p.length / 3 - 1; }
    // turns the triangle so that it looks where its normals look: no surface can come out inside out
    tri(a, b, c) {
      const p = this.p, n = this.n; a *= 3; b *= 3; c *= 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-14) return;
      const s = nx * (n[a] + n[b] + n[c]) + ny * (n[a + 1] + n[b + 1] + n[c + 1]) + nz * (n[a + 2] + n[b + 2] + n[c + 2]);
      if (s >= 0) this.i.push(a / 3, b / 3, c / 3); else this.i.push(a / 3, c / 3, b / 3);
    }
    get triangles() { return this.i.length / 3; }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(this.x), 3));
      g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
      g.computeBoundingSphere(); return g;
    }
  }

  // ---------- a pen that draws on a set of bags ----------
  class Pen {
    constructor() { this.bags = { paint: new Bag(), part: new Bag(), glass: new Bag() }; this.mats = Object.create(MATS); }
    mat(k) { const m = this.mats[k]; if (!m) throw new Error('no material ' + k); return m; }
    // a net of (nu+1)·(nv+1) places [x,y,z,nx,ny,nz]; pick: a material or (i, j) → material | null; both: also on the other side of the car
    net(nu, nv, at, pick, both = true) {
      const V = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) V.push(at(i, j));
      for (const side of both ? [1, -1] : [1]) {
        const seen = {};
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          const k = typeof pick === 'string' ? pick : pick(i, j); if (!k) continue;
          const m = this.mat(k), bag = this.bags[m[0]], ids = seen[k] || (seen[k] = {});
          const get = (q) => { if (ids[q] === undefined) { const v = V[q]; ids[q] = bag.vert(side > 0 ? v : [-v[0], v[1], v[2], -v[3], v[4], v[5]], m); } return ids[q]; };
          const a = get(i * (nv + 1) + j), b = get((i + 1) * (nv + 1) + j), c = get((i + 1) * (nv + 1) + j + 1), d = get(i * (nv + 1) + j + 1);
          bag.tri(a, b, c); bag.tri(a, c, d);
        }
      }
    }
    // a flat face with its own normal
    face(pts, k, both = true) {
      const u = [0, 1, 2].map((q) => pts[1][q] - pts[0][q]), v = [0, 1, 2].map((q) => pts[pts.length - 1][q] - pts[0][q]), n = norm(cross(u, v)), m = this.mat(k), bag = this.bags[m[0]];
      for (const s of both ? [1, -1] : [1]) { const id = pts.map((p) => bag.vert([p[0] * s, p[1], p[2], n[0] * s, n[1], n[2]], m)); for (let i = 1; i < id.length - 1; i++) bag.tri(id[0], id[i], id[i + 1]); }
    }
    // a solid of eight corners: a, b two four-sided ends in the same order
    hexa(a, b, k, both = true) {
      const mid = [0, 1, 2].map((q) => (a.reduce((s, p) => s + p[q], 0) + b.reduce((s, p) => s + p[q], 0)) / 8);
      const out = (f) => { const u = [0, 1, 2].map((q) => f[1][q] - f[0][q]), v = [0, 1, 2].map((q) => f[3][q] - f[0][q]), n = cross(u, v), c = [0, 1, 2].map((q) => (f[0][q] + f[2][q]) / 2 - mid[q]); return n[0] * c[0] + n[1] * c[1] + n[2] * c[2] >= 0 ? f : [f[0], f[3], f[2], f[1]]; };
      for (const f of [a, b, [a[0], a[1], b[1], b[0]], [a[1], a[2], b[2], b[1]], [a[2], a[3], b[3], b[2]], [a[3], a[0], b[0], b[3]]]) this.face(out(f), k, both);
    }
    box(x, y, z, w, h, l, k, both = true, lean = 0) {
      const e = (zz, s) => [[x - w / 2, y - h / 2, zz], [x + w / 2, y - h / 2, zz], [x + w / 2, y + h / 2, zz + lean * s], [x - w / 2, y + h / 2, zz + lean * s]];
      this.hexa(e(z - l / 2, 1), e(z + l / 2, 1), k, both);
    }
    // an egg between ball and box: power 2 = ball, larger = squarer
    egg(x, y, z, rx, ry, rz, k, { nu = 10, nv = 7, power = 2, both = true, pick = null } = {}) {
      const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / power), g = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 - 2 / power);
      this.net(nu, nv, (i, j) => {
        const a = i / nu * Math.PI * 2, b = (j / nv - 0.5) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const n = norm([g(ca * cb) / rx, g(sb) / ry + 1e-9, g(sa * cb) / rz]);
        return [x + rx * f(ca) * f(cb), y + ry * f(sb), z + rz * f(sa) * f(cb), n[0], n[1], n[2]];
      }, pick || k, both);
    }
    // a pipe along any line, closed at the end by a disc of another material
    pipe(from, to, r0, r1, k, { seg = 10, cap = null, both = true, inset = 0 } = {}) {
      const d = norm([to[0] - from[0], to[1] - from[1], to[2] - from[2]]), u = norm(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), v = cross(d, u);
      const dir = (i) => { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; };
      this.net(seg, 1, (i, j) => { const n = dir(i), p = j ? to : from, r = j ? r1 : r0; return [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, n[0], n[1], n[2]]; }, k, both);
      if (cap) this.net(seg, 1, (i, j) => { const n = dir(i), r = j ? r1 * 0.999 : 0; return [to[0] - d[0] * inset + n[0] * r, to[1] - d[1] * inset + n[1] * r, to[2] - d[2] * inset + n[2] * r, d[0], d[1], d[2]]; }, cap, both);
    }
  }

  // ---------- the lower body ----------
  // o: {flare: metres the wheel arches stand out}
  function body(S, o = {}) {
    const low = curve(S.sill), belt = curve(S.belt), plan = curve(S.plan), side = curve(S.side), nose = curve(S.nose), tail = curve(S.tail), crown = curve(S.crown), crease = S.crease ? curve(S.crease.y) : null;
    const zf = S.wheelbase / 2, Ra = S.wheelR + (S.arch || 0.05), yw = S.wheelR, r = S.round, bumps = S.bump || [], cp = S.crownPower || 2.2;
    const lowF = low(S.zF), lowR = low(S.zR), topF = belt(S.zF), topR = belt(S.zR), flare = (S.flare || 0) + (o.flare || 0);
    const noseZ = (y) => S.zF - nose((y - lowF) / (topF - lowF)), tailZ = (y) => S.zR + tail((y - lowR) / (topR - lowR));
    const most = Math.max(...S.nose.map((q) => q[1])), mostR = Math.max(...S.tail.map((q) => q[1]));
    const rcF = Math.min(S.ends[0], S.zF - most - r - (zf + Ra) - 0.012), pF = S.ends[1], rcR = Math.min(S.ends[2], -(S.zR + mostR + r) - (zf + Ra) - 0.012), pR = S.ends[3];
    if (rcF < 0.05 || rcR < 0.05) throw new Error(S.name + ': no room for the corners ' + rcF.toFixed(2) + ' ' + rcR.toFixed(2));
    const dist = (z, y) => { const zw = z > 0 ? zf : -zf; return (y < yw ? Math.abs(z - zw) : Math.hypot(z - zw, y - yw)) - Ra; };
    // half the width at a height, before the shoulder's rounding
    const W = (z, y) => {
      const l = low(z), b = belt(z), t = clamp((y - l) / (b - l), 0, 1); let w = S.W / 2 * plan(z) - side(t);
      if (crease) { const d = y - crease(z), k = S.crease.d * (d < 0 ? Math.exp(d / 0.13) : Math.exp(-d / 0.022)); w += k - S.crease.d * 0.4; }
      if (flare) { const d = dist(z, y); w += flare * (d < 0 ? 1 : Math.exp(-(d / 0.17) * (d / 0.17))); }
      return w;
    };
    const G = (x, y, z) => {
      let g = Math.pow(Math.abs(x) / W(z, y), z > 0 ? pF : pR);
      const f = (z - (noseZ(y) - rcF)) / rcF, q = ((tailZ(y) + rcR) - z) / rcR;
      if (f > 0) g += Math.pow(f, pF); if (q > 0) g += Math.pow(q, pR); return g;
    };
    const wallNormal = (x, y, z) => { const h = 0.004; y = Math.min(y, belt(z) - r); return norm([G(x + h, y, z) - G(Math.max(0, x - h), y, z), G(x, y + h, z) - G(x, y - h, z), G(x, y, z + h) - G(x, y, z - h)]); };
    // the round of the shoulder at a height: how far the wall is drawn in
    const inset = (y, top) => { const d = top - y; return d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))); };
    const endF = (a) => [Math.pow(Math.sin(a), 2 / pF), Math.pow(Math.max(0, Math.cos(a)), 2 / pF)], endR = (a) => [Math.pow(Math.sin(a), 2 / pR), Math.pow(Math.max(0, Math.cos(a)), 2 / pR)];
    // a place on the wall: u 0…1 round the corner from the middle, over 1 metres along the side
    const wall = (which, u, y) => {
      const F = which === 'f', a = Math.min(u, 1) * Math.PI / 2, [ex, ez] = F ? endF(a) : endR(a), rc = F ? rcF : rcR;
      let z = F ? noseZ(y) - rc + rc * ez : tailZ(y) + rc - rc * ez; const i = inset(y, belt(z)); z += F ? -i : i;
      if (u > 1) z += F ? -(u - 1) : u - 1;
      const x = ex * (W(z, y) - i), n = wallNormal(x, y, z); return [x, y, z, n[0], n[1], n[2]];
    };
    // the same by x instead of u, for round lamps
    const front = (which, x, y) => { const F = which === 'f'; let z = F ? S.zF - 0.1 : S.zR + 0.1; const rc = F ? rcF : rcR, p = F ? pF : pR; for (let k = 0; k < 3; k++) { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / W(z, y)), p)), 1 / p); z = F ? noseZ(y) - rc + rc * e : tailZ(y) + rc - rc * e; } const n = wallNormal(x, y, z); return [x, y, z, n[0], n[1], n[2]]; };
    const flank = (z, y) => { const F = z > 0, rc = F ? rcF : rcR, p = F ? pF : pR, s = F ? (z - (noseZ(y) - rc)) / rc : ((tailZ(y) + rc) - z) / rc; const x = (W(z, y) - inset(y, belt(z))) * (s > 0 ? Math.pow(Math.max(0, 1 - Math.pow(s, p)), 1 / p) : 1), n = wallNormal(x, y, z); return [x, y, z, n[0], n[1], n[2]]; };
    // the deck from above
    const edge = (z) => { const y = belt(z), F = z > 0, rc = F ? rcF : rcR, p = F ? pF : pR, e = F ? noseZ(y) - r - rc : tailZ(y) + r + rc, s = F ? (z - e) / rc : (e - z) / rc; return Math.max(0.001, (W(z, y - r) - r) * (s > 0 ? Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, s), p)), 1 / p) : 1)); };
    const deckY = (x, z, w) => {
      let y = belt(z) + crown(z) * (1 - Math.pow(Math.min(1, Math.abs(x) / w), cp));
      for (const b of bumps) { const dx = (Math.abs(x) - b[0]) / b[2], dz = (z - b[1]) / b[3]; if (Math.abs(dx) < 1 && Math.abs(dz) < 1) y += b[4] * smooth(1, 0.55, Math.abs(dx)) * smooth(1, 0.35, Math.abs(dz)); } return y;
    };
    const deck = (x, z) => { const w = edge(z), h = 0.006, y = deckY(x, z, w), n = norm([-(deckY(x + h, z, w) - deckY(x - h, z, w)) / (2 * h), 1, -(deckY(x, z + h, w) - deckY(x, z - h, w)) / (2 * h)]); return [x, y, z, n[0], n[1], n[2]]; };
    return { S, zf, Ra, yw, r, low, belt, W, wall, front, flank, deck, edge, noseZ, tailZ, rcF, rcR, endF, endR, wallNormal, inset, crease, flare, dist };
  }

  // draws the body's skin. res: {ends, corner, arch, mid, rows, round, top}; hole(x, z): true where the cabin stands
  function drawBody(pen, B, res, hole) {
    const { S, zf, Ra, yw, r, low, belt, W, noseZ, tailZ, rcF, rcR } = B, cols = [];
    // the columns from the middle of the nose round the car to the middle of the tail; z(y, inset) and the share of the width
    for (let i = 0; i <= res.ends; i++) { const [ex, ez] = B.endF(i / res.ends * Math.PI / 2); cols.push({ k: ex, z: (y, d) => noseZ(y) - d - rcF + rcF * ez }); }
    const line = (fromF, toF, n) => { for (let i = 1; i < n; i++) { const t = i / n; cols.push({ k: 1, z: (y, d) => lerp(fromF(y, d), toF(y, d), t) }); } };
    const at = (z) => () => z, fEnd = (y, d) => noseZ(y) - d - rcF, rEnd = (y, d) => tailZ(y) + d + rcR;
    const arch = (zw) => { cols.push({ k: 1, z: at(zw + Ra + 0.001) }); for (let i = 0; i <= res.arch; i++) cols.push({ k: 1, z: at(zw + Ra * Math.cos(i / res.arch * Math.PI)), arch: zw }); cols.push({ k: 1, z: at(zw - Ra - 0.001) }); };
    line(fEnd, at(zf + Ra), res.corner); arch(zf); line(at(zf - Ra), at(-zf + Ra), res.mid); arch(-zf); line(at(-zf - Ra), rEnd, res.corner);
    for (let i = res.ends; i >= 0; i--) { const [ex, ez] = B.endR(i / res.ends * Math.PI / 2); cols.push({ k: ex, z: (y, d) => tailZ(y) + d + rcR - rcR * ez }); }
    const nl = res.rows, ny = 1 + nl * 2 + 1 + res.round, nv = ny + res.top, grid = [];
    for (const c of cols) {
      const zb = c.z(S.sill[0][1], 0), zt = c.z(belt(c.z(belt(zb), r)), r), top = belt(zt), bot = Math.max(low(zb), c.arch !== undefined ? yw + Math.sqrt(Math.max(0, Ra * Ra - (zb - c.arch) * (zb - c.arch))) : 0), hi = top - r;
      const cr = clamp(B.crease ? B.crease(zb) : (bot + hi) / 2, bot + (hi - bot) * 0.3, hi - (hi - bot) * 0.22), col = [];
      const put = (y, d) => { const z = c.z(y, d), x = c.k * (W(z, y) - d); return [x, y, z]; };
      const wallAt = (y) => { const p = put(y, 0), n = B.wallNormal(p[0], y, p[2]); return [...p, ...n]; };
      const foot = wallAt(bot), an = c.arch !== undefined ? norm([0, yw - bot - 0.02, c.arch - zb]) : [0, -1, 0]; col.push([foot[0] - foot[3] * 0.035, bot, foot[2] - foot[5] * 0.035, an[0], an[1], an[2]]);
      for (let j = 0; j <= nl; j++) col.push(wallAt(lerp(bot, cr, j / nl)));
      for (let j = 0; j <= nl; j++) col.push(wallAt(lerp(cr + 0.018, hi, j / nl)));
      const e = put(top, r), dk = B.deck(e[0], e[2]), wn = col[col.length - 1];
      for (let j = 1; j <= res.round; j++) { const f = j / res.round * Math.PI / 2, p = put(hi + r * Math.sin(f), r * (1 - Math.cos(f))), n = norm([wn[3] * Math.cos(f) + dk[3] * Math.sin(f), wn[4] * Math.cos(f) + dk[4] * Math.sin(f), wn[5] * Math.cos(f) + dk[5] * Math.sin(f)]); col.push([...p, ...n]); }
      for (let j = 1; j <= res.top; j++) { const q = 1 - j / res.top, d = B.deck(e[0] * q, e[2]); col.push(d); }
      grid.push(col);
    }
    const first = ny;   // the first row of the deck
    pen.net(cols.length - 1, nv, (i, j) => grid[i][j], (i, j) => {
      if (j === 0) return 'matte';
      if (hole && j >= first - 1) { const a = grid[i][j], b = grid[i + 1][j], c = grid[i][j + 1], d = grid[i + 1][j + 1]; if (hole(a) && hole(b) && hole(c) && hole(d)) return null; } return 'paint';
    });
    return cols.length;
  }

  // the wheel arches from inside and the floor
  function drawUnder(pen, B, seg) {
    const { S, zf, Ra, yw, low } = B, xi = S.track / 2 - S.wheelW / 2 - 0.07;
    for (const zw of [zf, -zf]) {
      pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 1.3 - Math.PI * 0.15, c = Math.cos(a), s = Math.sin(a), z = zw + c * Ra * 0.995, y = Math.max(low(zw) - 0.01, yw + s * Ra * 0.995), x = j ? xi : B.flank(clamp(z, zw - Ra, zw + Ra), Math.max(y, low(zw) + 0.02))[0] - 0.02; return [x, y, z, 0, -s, -c]; }, 'well');
      pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 1.3 - Math.PI * 0.15, z = zw + Math.cos(a) * Ra, y = Math.max(low(zw) - 0.01, yw + Math.sin(a) * Ra); return [xi, j ? y : yw, j ? z : zw, 1, 0, 0]; }, 'well');
    }
    const zs = []; for (let i = 0; i <= seg; i++) zs.push(lerp(S.zR + 0.12, S.zF - 0.14, i / seg)); for (const w of [zf, -zf]) zs.push(w - Ra - 0.002, w - Ra + 0.002, w + Ra - 0.002, w + Ra + 0.002); zs.sort((a, b) => a - b);
    pen.net(zs.length - 1, 1, (i, j) => { const z = zs[i], y = low(z) + 0.05, inW = Math.min(Math.abs(z - zf), Math.abs(z + zf)) < Ra; return [j ? (inW ? xi : B.flank(clamp(z, S.zR + 0.16, S.zF - 0.16), y)[0] - 0.03) : 0, y, z, 0, -1, 0]; }, 'well');
  }

  // ---------- the cabin ----------
  function cabin(S, B) {
    const C = S.cabin, roof = curve(C.roof), lo = curve(C.lo), hi = curve(C.hi), r = C.round, [rF, pF, rR, pR] = C.ends;
    const zA = (v) => lerp(C.A[0], C.A[1], v) + (C.bowF === undefined ? 0.05 : C.bowF) * 4 * v * (1 - v), zC = (v) => lerp(C.C[0], C.C[1], v) - (C.bowR === undefined ? 0.03 : C.bowR) * 4 * v * (1 - v);
    const taper = C.taper === undefined ? 0.05 : C.taper;
    const w = (z, v) => (lerp(C.w[0], C.w[1], v) + C.bow * 4 * v * (1 - v)) * (1 - taper * smooth(C.A[1], C.C[0], z));
    // s: 0…1 the front corner, 1…2 the side, 2…3 the rear corner; v: 0 foot, 1 edge of the roof
    const xz = (s, v, d = 0) => {
      let k = 1, z; const a0 = zA(v) - d - rF, c0 = zC(v) + d + rR;
      if (s < 1) { const a = Math.abs(s) * Math.PI / 2; k = Math.sign(s) * Math.pow(Math.sin(a), 2 / pF); z = a0 + rF * Math.pow(Math.max(0, Math.cos(a)), 2 / pF); }
      else if (s <= 2) z = lerp(a0, c0, s - 1);
      else { const a = Math.min(3 - s, 1) * Math.PI / 2; k = Math.sign(a) * Math.pow(Math.abs(Math.sin(a)), 2 / pR); z = c0 - rR * Math.pow(Math.max(0, Math.cos(a)), 2 / pR); }
      return [k * (w(z, v) - d), z];
    };
    const at = (s, v) => { const f = xz(s, 0), t = xz(s, 1, r), p = xz(s, v), yb = B.deck(f[0], clamp(f[1], S.zR + 0.12, S.zF - 0.12))[1] - 0.02, yt = roof(t[1]); return [p[0], lerp(yb, yt, v), p[1]]; };
    const wallTop = (s) => { const a = at(s, 0)[1], b = at(s, 1)[1]; return 1 - r * 0.95 / (b - a); };       // the share of the wall below the rounding
    const normal = (s, v) => { const e = 0.012, a = at(s - e, v), b = at(Math.min(3, s + e), v), c = at(s, Math.max(0, v - 0.02)), d = at(s, Math.min(1, v + 0.02)); const n = norm(cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]])); const p = at(s, v), out = n[0] * p[0] + n[2] * (p[2] - (C.A[0] + C.C[0]) / 2); if (out < 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; } return n; };
    const place = (s, v) => { const p = at(s, v), n = normal(s, v); if (s <= 0 || s >= 3) n[0] = 0; return [...p, ...n]; };
    const width = (z) => { const v = 1, a0 = zA(v) - r - rF, c0 = zC(v) + r + rR, W = w(z, v) - r; const s = z > a0 ? (z - a0) / rF : z < c0 ? (c0 - z) / rR : 0, p = z > a0 ? pF : pR; return Math.max(0.001, W * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, s), p)), 1 / p)); };
    const roofAt = (x, z) => { const W = width(z), q = Math.min(1, Math.abs(x) / W), h = 0.01, end = smooth(0, 0.22, Math.min(zA(1) - r - z, z - zC(1) - r)); const c = C.crown * end; return [x, roof(z) + c * (1 - Math.pow(q, 2.3)), z, ...norm([c * 2.3 * Math.pow(q, 1.3) / W * Math.sign(x || 1), 1, -(roof(z + h) - roof(z - h)) / (2 * h)])]; };
    // is a place of the deck under the cabin?
    const under = (p) => { const f = p[2]; if (f > C.A[0] - 0.01 || f < C.C[0] + 0.01) return false; const a0 = zA(0) - rF, c0 = zC(0) + rR, s = f > a0 ? (f - a0) / rF : f < c0 ? (c0 - f) / rR : 0, q = f > a0 ? pF : pR; return Math.abs(p[0]) < w(f, 0) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, s), q)), 1 / q) - 0.005; };
    return { C, r, place, at, wallTop, xz, roofAt, under, lo, hi, zA, zC, w };
  }

  // res: {ends, side, rows, round, top}; glass: the material of the panes
  function drawCabin(pen, K, res, glass) {
    const { C, r } = K, cols = [];   // {s, seg: what lies between this column and the next: 'pane' | 'trim' | 'skin', v: [lower, upper]}
    const span = (a, b, n, seg, v) => { for (let i = 0; i < n; i++) cols.push({ s: lerp(a, b, i / n), seg, v }); };
    const ws = C.ws, rw = C.rw, tF = 0.035, win = C.win, sideV = (s) => [K.lo(s - 1), K.hi(s - 1)], both = (a, b) => (s) => { const t = smooth(a, b, s), q = sideV(1 + Math.max(0, s - 1)); return [lerp(ws[0], q[0], t), lerp(ws[1], q[1], t)]; };
    span(0, ws[2], res.ends, 'pane', () => ws); span(ws[2], ws[2] + tF, 1, 'trim', () => ws);
    span(ws[2] + tF, 1 + win[0][0] - 0.012, Math.max(1, res.ends >> 2), 'skin', both(ws[2], 1 + win[0][0]));
    win.forEach((q, i) => {
      span(1 + q[0] - 0.012, 1 + q[0], 1, 'trim', sideV); span(1 + q[0], 1 + q[1], Math.max(1, Math.round(res.side * (q[1] - q[0]))), 'pane', sideV); span(1 + q[1], 1 + q[1] + 0.012, 1, 'trim', sideV);
      const nx = win[i + 1]; if (nx) span(1 + q[1] + 0.012, 1 + nx[0] - 0.012, 1, 'trim', sideV);
    });
    const last = 1 + win[win.length - 1][1] + 0.012, rs = 3 - rw[2], back = (s) => { const t = smooth(last, rs, s), q = sideV(Math.min(last, 2)); return [lerp(q[0], rw[0], t), lerp(q[1], rw[1], t)]; };
    if (last < 2) span(last, 2, Math.max(1, Math.round(res.side * (2 - last))), 'skin', back);
    span(Math.max(2, last), rs - tF, Math.max(1, res.ends >> 2), 'skin', back); span(rs - tF, rs, 1, 'trim', () => rw); span(rs, 3, res.ends, 'pane', () => rw); cols.push({ s: 3, seg: null, v: () => rw });
    const rows = [], e = 0.03; rows.push((v) => 0, (v) => v[0]); for (let j = 0; j <= res.rows; j++) rows.push((v) => lerp(v[0] + Math.min(e, (v[1] - v[0]) * 0.3), v[1] - Math.min(e, (v[1] - v[0]) * 0.3), j / res.rows)); rows.push((v) => v[1], () => 1);
    const nw = rows.length - 1, grid = [];
    for (const c of cols) {
      const v = c.v(c.s), vt = K.wallTop(c.s), col = rows.map((f) => K.place(c.s, clamp(f(v), 0, 1) * vt)), wn = col[nw], t = K.xz(c.s, 1, r * 1.35), rf = K.roofAt(t[0], t[1]), q = K.at(c.s, 1);
      for (let j = 1; j <= res.round; j++) { const u = j / res.round, f = u * Math.PI / 2, m = (i) => (1 - u) * (1 - u) * wn[i] + 2 * u * (1 - u) * q[i] + u * u * rf[i]; col.push([m(0), m(1), m(2), ...norm([wn[3] * Math.cos(f) + rf[3] * Math.sin(f), wn[4] * Math.cos(f) + rf[4] * Math.sin(f), wn[5] * Math.cos(f) + rf[5] * Math.sin(f)])]); }
      for (let j = 1; j <= res.top; j++) col.push(K.roofAt(t[0] * (1 - j / res.top), t[1])); grid.push(col);
    }
    const roofMat = C.roofMat || 'paint';
    pen.net(cols.length - 1, nw + res.round + res.top, (i, j) => grid[i][j], (i, j) => {
      if (j >= nw) return j >= nw + res.round - 1 ? roofMat : 'paint'; const seg = cols[i].seg; if (j === 0 || j === nw - 1) return 'paint';
      if (seg === 'skin') return 'paint'; if (seg === 'trim') return 'black'; return j === 1 || j === nw - 2 ? 'black' : glass;
    });
  }

  // ---------- things laid on the body ----------
  const lift = (p, d) => [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d, p[3], p[4], p[5]];
  // which: 'f' | 'r' | 's' (side, by z) | 't' (deck; cols are [z, x0, x1]); cols [[u, top, bottom]…]
  function band(pen, B, which, k, cols, off = 0.004, n = 6, m = 2) {
    const a = curve(cols.map((c) => [c[0], c[1]])), b = curve(cols.map((c) => [c[0], c[2]])), u0 = cols[0][0], u1 = cols[cols.length - 1][0], nu = Math.max(1, Math.round(n * (which === 's' || which === 't' ? 1 : Math.max(0.35, (u1 - u0) * 1.6))));
    pen.net(nu, m, (i, j) => { const u = lerp(u0, u1, i / nu), y = lerp(a(u), b(u), j / m); return lift(which === 's' ? B.flank(u, y) : which === 't' ? B.deck(y, u) : B.wall(which, u, y), off); }, k);
  }
  function disc(pen, B, which, k, x, y, rx, ry, r0 = 0, r1 = 1, off = 0.005, from = 0, to = Math.PI * 2, seg = 16) {
    pen.net(seg, 1, (i, j) => { const a = lerp(from, to, i / seg), r = j ? r1 : r0; return lift(B.front(which, x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r), off); }, k);
  }
  // a thin line: pts [[z, y]…] on the side, [[x, z]…] on the deck, [[u, y]…] in front and behind
  function stroke(pen, B, which, pts, width = 0.007, k = 'line', off = 0.0025, steps = 1) {
    const P = []; pts.forEach((p, i) => { if (!i) { P.push(p); return; } for (let q = 1; q <= steps; q++) P.push([lerp(pts[i - 1][0], p[0], q / steps), lerp(pts[i - 1][1], p[1], q / steps)]); });
    const on = (a, b) => (which === 's' ? B.flank(a, b) : which === 't' ? B.deck(a, b) : B.wall(which, a, b));
    pen.net(P.length - 1, 1, (i, j) => { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], c = on(...p), e = on(...a), f = on(...b), t = norm([f[0] - e[0], f[1] - e[1], f[2] - e[2]]), s = cross([c[3], c[4], c[5]], t), d = (j ? 0.5 : -0.5) * width; return lift([c[0] + s[0] * d, c[1] + s[1] * d, c[2] + s[2] * d, c[3], c[4], c[5]], off); }, k);
  }
  // a shelf that follows the body: lips, splitters, skirts. from, to: u (ends) or z (side); out(t): metres it stands out; t 0…1
  function shelf(pen, B, which, from, to, y, out, th, k, n = 10) {
    const P = []; for (let i = 0; i <= n; i++) { const t = i / n, q = which === 's' ? B.flank(lerp(from, to, t), typeof y === 'function' ? y(t) : y) : B.wall(which, lerp(from, to, t), typeof y === 'function' ? y(t) : y), l = Math.hypot(q[3], q[5]) || 1, o = typeof out === 'function' ? out(t) : out; P.push([q[0] - q[3] / l * 0.05, q[2] - q[5] / l * 0.05, q[0] + q[3] / l * o, q[2] + q[5] / l * o, q[1], q[3] / l, q[5] / l]); }
    pen.net(n, 1, (i, j) => [P[i][j * 2], P[i][4] + th / 2, P[i][j * 2 + 1], 0, 1, 0], k); pen.net(n, 1, (i, j) => [P[i][j * 2], P[i][4] - th / 2, P[i][j * 2 + 1], 0, -1, 0], k);
    pen.net(n, 1, (i, j) => [P[i][2], P[i][4] + (j ? th : -th) / 2, P[i][3], P[i][5], 0, P[i][6]], k);
    for (const i of [0, n]) { const p = P[i], q = P[i ? n - 1 : 1]; const nz = norm([p[2] - q[2], 0, p[3] - q[3]]); pen.net(1, 1, (a, b) => [p[a * 2], p[4] + (b ? th : -th) / 2, p[a * 2 + 1], nz[0], 0, nz[2]], k); }
  }

  return { clamp, lerp, smooth, norm, cross, curve, lin, MATS, Bag, Pen, body, drawBody, drawUnder, cabin, drawCabin, band, disc, stroke, shelf, lift };
})();
