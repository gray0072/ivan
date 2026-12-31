'use strict';
// The pen that draws the city: it collects quads with everything the materials of render/city-mat.js need and packs them small.
//   const p = new CityPen(); p.at(x, y, z, a) a place and a heading; then in its own space: right (as seen from the street), up, out (to the street)
//   p.ink(layer, colour, {kind, seed, power, district}); p.rect(o, r, u, uv); p.box(…); p.gable(…); p.geometry() → BufferGeometry or null
// CityPen with ground = true also keeps the coordinates of a road for every point.

class CityPen {
  constructor(ground = false, size = 4096) { this.ground = ground; this.n = 0; this.ni = 0; this.size = size; this.pos = new Float32Array(size * 3); this.nor = new Int8Array(size * 4); this.col = new Uint8Array(size * 4); this.dat = new Uint8Array(size * 4); if (ground) this.road = new Float32Array(size * 4); else this.uv = new Float32Array(size * 2); this.idx = new Uint32Array(size * 2); this.at(0, 0, 0, 0); this.c = [255, 255, 255, 0]; this.d = [0, 0, 0, 0]; }
  at(x, y, z, a) { this.x = x; this.y = y; this.z = z; this.cs = Math.cos(a); this.sn = Math.sin(a); return this; }
  grow() { const s = this.size *= 2, up = (k, T, m) => { const b = new T(s * m); b.set(this[k]); this[k] = b; }; up('pos', Float32Array, 3); up('nor', Int8Array, 4); up('col', Uint8Array, 4); up('dat', Uint8Array, 4); if (this.ground) up('road', Float32Array, 4); else up('uv', Float32Array, 2); up('idx', Uint32Array, 2); }
  static rgb(hex) { let c = CityPen.colours.get(hex); if (!c) { const q = new THREE.Color(hex); CityPen.colours.set(hex, c = [q.r * 255, q.g * 255, q.b * 255]); } return c; }
  // power 0…1: strength of its own light (share of lit windows for kind 1)
  ink(layer, colour, { kind = 0, seed = 0, power = 0, district = 15, shade = 1 } = {}) { const c = CityPen.rgb(colour || '#ffffff'); this.c = [Math.min(255, c[0] * shade), Math.min(255, c[1] * shade), Math.min(255, c[2] * shade), power * 255]; this.d = [layer, kind + 16 * district, seed, 0]; return this; }
  // a point in the pen's own space; returns its number
  v(px, py, pz, nx, ny, nz, u, v) {
    if (this.n >= this.size) this.grow(); const i = this.n++, a = i * 3, b = i * 4, cs = this.cs, sn = this.sn; this.pos[a] = this.x + cs * px + sn * pz; this.pos[a + 1] = this.y + py; this.pos[a + 2] = this.z - sn * px + cs * pz;
    this.nor[b] = (cs * nx + sn * nz) * 127; this.nor[b + 1] = ny * 127; this.nor[b + 2] = (-sn * nx + cs * nz) * 127; const c = this.c, d = this.d; this.col[b] = c[0]; this.col[b + 1] = c[1]; this.col[b + 2] = c[2]; this.col[b + 3] = c[3]; this.dat[b] = d[0]; this.dat[b + 1] = d[1]; this.dat[b + 2] = d[2]; this.dat[b + 3] = py <= 0 ? 0 : py > 127 ? 255 : py * 2;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v; return i;
  }
  tri(a, b, c) { if (this.ni + 3 > this.idx.length) { const q = new Uint32Array(this.idx.length * 2); q.set(this.idx); this.idx = q; } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  // four points round, seen from the side where they turn left; uv = [u0, v0, u1, v1] from the first to the third
  quad(a, b, c, d, uv = [0, 0, 1, 1]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1]); this.v(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[1]); this.v(c[0], c[1], c[2], nx, ny, nz, uv[2], uv[3]); this.v(d[0], d[1], d[2], nx, ny, nz, uv[0], uv[3]); this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3); return i;
  }
  tri3(a, b, c, uv = [0, 0, 1, 0, 0.5, 1]) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i = this.v(...a, nx, ny, nz, uv[0], uv[1]); this.v(...b, nx, ny, nz, uv[2], uv[3]); this.v(...c, nx, ny, nz, uv[4], uv[5]); this.tri(i, i + 1, i + 2); }
  // walls that look out (front), right, back, left; k = metres of one repeat, or uv by the function f(width, height) → [u, v]
  front(x0, x1, y0, y1, z, uv) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], uv); }
  back(x0, x1, y0, y1, z, uv) { this.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], uv); }
  right(x, y0, y1, z0, z1, uv) { this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], uv); }
  left(x, y0, y1, z0, z1, uv) { this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], uv); }
  top(x0, x1, y, z0, z1, k = 4) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 0, (x1 - x0) / k, (z1 - z0) / k]); }
  under(x0, x1, y, z0, z1, k = 4) { this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 0, (x1 - x0) / k, (z1 - z0) / k]); }
  // a box from its middle on the ground: w across, h up, d out; skip: letters of the sides left out (f b l r t u)
  box(x, y, z, w, h, d, { k = 4, skip = 'u' } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h, a = [0, 0, w / k, h / k], b = [0, 0, d / k, h / k];
    if (!skip.includes('f')) this.front(x0, x1, y, y1, z1, a); if (!skip.includes('b')) this.back(x0, x1, y, y1, z0, a); if (!skip.includes('r')) this.right(x1, y, y1, z0, z1, b); if (!skip.includes('l')) this.left(x0, y, y1, z0, z1, b); if (!skip.includes('t')) this.top(x0, x1, y1, z0, z1, k); if (!skip.includes('u')) this.under(x0, x1, y, z0, z1, k);
  }
  // a round post or tower from r0 below to r1 above
  tube(x, y, z, r0, r1, h, n = 8, { k = 4, cap = true, uv = null } = {}) {
    const s = Math.atan2(r0 - r1, h), ny = Math.sin(s), nr = Math.cos(s), first = this.n; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), u = uv ? uv[0] + (uv[2] - uv[0]) * i / n : i / n * Math.max(1, Math.round(r0 * 6.28 / k)); this.v(x + c * r0, y, z - e * r0, c * nr, ny, -e * nr, u, uv ? uv[1] : 0); this.v(x + c * r1, y + h, z - e * r1, c * nr, ny, -e * nr, u, uv ? uv[3] : h / k); }
    for (let i = 0; i < n; i++) { const a = first + i * 2; this.tri(a, a + 2, a + 3); this.tri(a, a + 3, a + 1); }
    if (cap && r1 > 0.01) { const m = this.v(x, y + h, z, 0, 1, 0, 0.5, 0.5), f = this.n; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; this.v(x + Math.cos(a) * r1, y + h, z - Math.sin(a) * r1, 0, 1, 0, 0.5 + Math.cos(a) * r1 / k, 0.5 + Math.sin(a) * r1 / k); } for (let i = 0; i < n; i++) this.tri(m, f + i, f + i + 1); }
  }
  // a beam between two points of the pen's space, square, t thick
  beam(a, b, t, k = 4) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f = d.map((q) => q / l), up = Math.abs(f[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0]; let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const m = Math.hypot(...s); s = s.map((q) => q / m * t / 2); const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    const p = (q, i, j) => [q[0] + s[0] * i + u[0] * j, q[1] + s[1] * i + u[1] * j, q[2] + s[2] * i + u[2] * j], uv = [0, 0, l / k, t / k]; for (const [i, j, g, h] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) this.quad(p(a, i, j), p(b, i, j), p(b, g, h), p(a, g, h), uv);
  }
  // a roof with its ridge across (along the street); e = how far it hangs over, wall = [layer, colour] of the triangles at its ends
  gable(x, y, z, w, d, h, { over = 0.45, k = 5, ends = true } = {}) {
    const x0 = x - w / 2 - (ends ? 0.15 : 0), x1 = x + w / 2 + (ends ? 0.15 : 0), dd = d / 2 + over, dy = h * over / (d / 2), l = Math.hypot(dd, h + dy) / k, uv = [0, 0, (x1 - x0) / k, l]; this.quad([x0, y - dy, z + dd], [x1, y - dy, z + dd], [x1, y + h, z], [x0, y + h, z], uv); this.quad([x1, y - dy, z - dd], [x0, y - dy, z - dd], [x0, y + h, z], [x1, y + h, z], uv);
  }
  hip(x, y, z, w, d, h, { over = 0.6, k = 5 } = {}) { const a = w / 2 + over, b = d / 2 + over, r = Math.max(0, a - b), l = Math.hypot(b, h) / k, p = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]], q = [x - r, y + h, z], s = [x + r, y + h, z]; this.quad(p[0], p[1], s, q, [0, 0, 2 * a / k, l]); this.quad(p[2], p[3], q, s, [0, 0, 2 * a / k, l]); this.tri3(p[1], p[2], s, [0, 0, 2 * b / k, 0, b / k, l]); this.tri3(p[3], p[0], q, [0, 0, 2 * b / k, 0, b / k, l]); }
  // ---------- ground ----------
  // a point in the world: normal, coordinates of its road
  g(x, y, z, nx, ny, nz, lat, s, len, hw) { if (this.n >= this.size) this.grow(); const i = this.n++, a = i * 3, b = i * 4, c = this.c, d = this.d; this.pos[a] = x; this.pos[a + 1] = y; this.pos[a + 2] = z; this.nor[b] = nx * 127; this.nor[b + 1] = ny * 127; this.nor[b + 2] = nz * 127; for (let k = 0; k < 4; k++) { this.col[b + k] = c[k]; this.dat[b + k] = d[k]; } this.road[b] = lat; this.road[b + 1] = s; this.road[b + 2] = len; this.road[b + 3] = hw; return i; }
  stone(layer, colour, style = 0, lanes = 0, flags = 0, marks = 1) { const c = CityPen.rgb(colour || '#ffffff'); this.c = [c[0], c[1], c[2], marks * 255]; this.d = [layer, style, lanes, flags]; return this; }

  get triangles() { return this.ni / 3; }
  geometry() {
    if (!this.ni) return null; const g = new THREE.BufferGeometry(), n = this.n, put = (k, a, m, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, m, norm)); put('position', this.pos.slice(0, n * 3), 3); put('normal', this.nor.slice(0, n * 4), 4, true); put('color', this.col.slice(0, n * 4), 4, true); put('data', this.dat.slice(0, n * 4), 4, false); if (this.ground) put('road', this.road.slice(0, n * 4), 4); else put('uv', this.uv.slice(0, n * 2), 2);
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1)); return g;
  }
}
CityPen.colours = new Map();
