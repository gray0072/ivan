'use strict';
// The pen that draws the city: it collects quads with everything the materials of render/city-mat.js need and packs them small.
//   const p = new CityPen(); p.at(x, y, z, a) a place and a heading; then in its own space: right (as seen from the street), up, out (to the street)
//   p.ink(layer, colour, {kind, seed, power, district}); p.rect(o, r, u, uv); p.box(…); p.gable(…); p.geometry() → BufferGeometry or null
// CityPen with ground = true also keeps the coordinates of a road for every point.
// A chunk of the city is tens of thousands of points, drawn while the player drives: points go through the numbers Q and not through arguments,
// because every number given to a function that is not built in becomes an object. CityPen.take() gives a used pen again, its memory grown.

class CityPen {
  constructor(ground = false, size = 4096) { this.ground = ground; this.n = 0; this.ni = 0; this.size = size; this.pos = new Float32Array(size * 3); this.nor = new Int8Array(size * 4); this.col = new Uint8Array(size * 4); this.dat = new Uint8Array(size * 4); if (ground) this.road = new Float32Array(size * 4); else this.uv = new Float32Array(size * 2); this.idx = new Uint32Array(size * 2); this.at(0.5, 0.5, 0.5, 0.5); this.c = [255, 255, 255, 0]; this.d = [0, 0, 0, 0]; this.at(0, 0, 0, 0); }
  // pens for the streets that come in on the road: used again, so that their memory is asked for once
  static take(ground, size) { const l = CityPen.rest[ground ? 1 : 0], p = l.pop(); if (!p) return new CityPen(ground, size); p.n = p.ni = 0; p.at(0, 0, 0, 0); p.c = [255, 255, 255, 0]; p.d = [0, 0, 0, 0]; return p; }
  give() { const l = CityPen.rest[this.ground ? 1 : 0]; if (l.length < (this.ground ? 1 : 2)) l.push(this); }
  at(x, y, z, a) { this.x = x; this.y = y; this.z = z; this.cs = Math.cos(a); this.sn = Math.sin(a); return this; }
  grow() { const s = this.size *= 2, up = (k, T, m) => { const b = new T(s * m); b.set(this[k]); this[k] = b; }; up('pos', Float32Array, 3); up('nor', Int8Array, 4); up('col', Uint8Array, 4); up('dat', Uint8Array, 4); if (this.ground) up('road', Float32Array, 4); else up('uv', Float32Array, 2); up('idx', Uint32Array, 2); }
  static rgb(hex) { let c = CityPen.colours.get(hex); if (!c) { const q = new THREE.Color(hex); CityPen.colours.set(hex, c = [q.r * 255, q.g * 255, q.b * 255]); } return c; }
  // power 0…1: strength of its own light (share of lit windows for kind 1)
  ink(layer, colour, { kind = 0, seed = 0, power = 0, district = 15, shade = 1 } = {}) { const c = CityPen.rgb(colour || '#ffffff'); this.c = [Math.min(255, c[0] * shade), Math.min(255, c[1] * shade), Math.min(255, c[2] * shade), power * 255]; this.d = [layer, kind + 16 * district, seed, 0]; return this; }
  // a point in the pen's own space: place, normal, picture; returns its number. put() takes them from Q[0…7]
  v(px, py, pz, nx, ny, nz, u, v) { Q[0] = px; Q[1] = py; Q[2] = pz; Q[3] = nx; Q[4] = ny; Q[5] = nz; Q[6] = u; Q[7] = v; return this.put(); }
  put() {
    if (this.n >= this.size) this.grow(); const i = this.n++, a = i * 3, b = i * 4, cs = this.cs, sn = this.sn, px = Q[0], py = Q[1], pz = Q[2], nx = Q[3], nz = Q[5]; this.pos[a] = this.x + cs * px + sn * pz; this.pos[a + 1] = this.y + py; this.pos[a + 2] = this.z - sn * px + cs * pz;
    this.nor[b] = (cs * nx + sn * nz) * 127; this.nor[b + 1] = Q[4] * 127; this.nor[b + 2] = (-sn * nx + cs * nz) * 127; const c = this.c, d = this.d; this.col[b] = c[0]; this.col[b + 1] = c[1]; this.col[b + 2] = c[2]; this.col[b + 3] = c[3]; this.dat[b] = d[0]; this.dat[b + 1] = d[1]; this.dat[b + 2] = d[2]; this.dat[b + 3] = py <= 0 ? 0 : py > 127 ? 255 : py * 2;
    this.uv[i * 2] = Q[6]; this.uv[i * 2 + 1] = Q[7]; return i;
  }
  // four points from Q[10…21], the normal from Q[3…5], uv: the first and the third corner in Q[22…25]
  four() {
    const i = this.n, u0 = Q[22], v0 = Q[23], u1 = Q[24], v1 = Q[25]; Q[0] = Q[10]; Q[1] = Q[11]; Q[2] = Q[12]; Q[6] = u0; Q[7] = v0; this.put(); Q[0] = Q[13]; Q[1] = Q[14]; Q[2] = Q[15]; Q[6] = u1; this.put(); Q[0] = Q[16]; Q[1] = Q[17]; Q[2] = Q[18]; Q[7] = v1; this.put(); Q[0] = Q[19]; Q[1] = Q[20]; Q[2] = Q[21]; Q[6] = u0; this.put(); this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3); return i;
  }
  // a rectangle that looks along an axis (0 front, 1 back, 2 right, 3 left, 4 up, 5 down), turned round when it is drawn from its end to its start; the corners of the picture lie in Q[22…25] already
  flat(axis, a0, a1, b0, b1, c) {
    if (axis < 2) { const x0 = axis ? a1 : a0, x1 = axis ? a0 : a1; Q[3] = 0; Q[4] = 0; Q[5] = Math.sign((x1 - x0) * (b1 - b0)); Q[10] = Q[19] = x0; Q[13] = Q[16] = x1; Q[11] = Q[14] = b0; Q[17] = Q[20] = b1; Q[12] = Q[15] = Q[18] = Q[21] = c; }
    else if (axis < 4) { const z0 = axis === 3 ? a0 : a1, z1 = axis === 3 ? a1 : a0; Q[3] = Math.sign((z0 - z1) * (b1 - b0)); Q[4] = Q[5] = 0; Q[12] = Q[21] = z0; Q[15] = Q[18] = z1; Q[11] = Q[14] = b0; Q[17] = Q[20] = b1; Q[10] = Q[13] = Q[16] = Q[19] = c; }
    else { const z0 = axis === 4 ? b1 : b0, z1 = axis === 4 ? b0 : b1; Q[3] = Q[5] = 0; Q[4] = Math.sign((a1 - a0) * (z0 - z1)); Q[10] = Q[19] = a0; Q[13] = Q[16] = a1; Q[12] = Q[15] = z0; Q[18] = Q[21] = z1; Q[11] = Q[14] = Q[17] = Q[20] = c; }
    return this.four();
  }
  pic(uv) { if (uv) { Q[22] = uv[0]; Q[23] = uv[1]; Q[24] = uv[2]; Q[25] = uv[3]; } else { Q[22] = Q[23] = 0; Q[24] = Q[25] = 1; } }
  tri(a, b, c) { if (this.ni + 3 > this.idx.length) { const q = new Uint32Array(this.idx.length * 2); q.set(this.idx); this.idx = q; } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  // four points round, seen from the side where they turn left; uv = [u0, v0, u1, v1] from the first to the third
  quad(a, b, c, d, uv = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; this.pic(uv);
    Q[3] = nx / l; Q[4] = ny / l; Q[5] = nz / l; Q[10] = a[0]; Q[11] = a[1]; Q[12] = a[2]; Q[13] = b[0]; Q[14] = b[1]; Q[15] = b[2]; Q[16] = c[0]; Q[17] = c[1]; Q[18] = c[2]; Q[19] = d[0]; Q[20] = d[1]; Q[21] = d[2]; return this.four();
  }
  tri3(a, b, c, uv = [0, 0, 1, 0, 0.5, 1]) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i = this.v(...a, nx, ny, nz, uv[0], uv[1]); this.v(...b, nx, ny, nz, uv[2], uv[3]); this.v(...c, nx, ny, nz, uv[4], uv[5]); this.tri(i, i + 1, i + 2); }
  // walls that look out (front), right, back, left; k = metres of one repeat, or uv by the function f(width, height) → [u, v]
  front(x0, x1, y0, y1, z, uv) { this.pic(uv); this.flat(0, x0, x1, y0, y1, z); }
  back(x0, x1, y0, y1, z, uv) { this.pic(uv); this.flat(1, x0, x1, y0, y1, z); }
  right(x, y0, y1, z0, z1, uv) { this.pic(uv); this.flat(2, z0, z1, y0, y1, x); }
  left(x, y0, y1, z0, z1, uv) { this.pic(uv); this.flat(3, z0, z1, y0, y1, x); }
  top(x0, x1, y, z0, z1, k = 4) { Q[22] = Q[23] = 0; Q[24] = (x1 - x0) / k; Q[25] = (z1 - z0) / k; this.flat(4, x0, x1, z0, z1, y); }
  under(x0, x1, y, z0, z1, k = 4) { Q[22] = Q[23] = 0; Q[24] = (x1 - x0) / k; Q[25] = (z1 - z0) / k; this.flat(5, x0, x1, z0, z1, y); }
  // a box from its middle on the ground: w across, h up, d out; skip: letters of the sides left out (f b l r t u)
  box(x, y, z, w, h, d, { k = 4, skip = 'u' } = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h; Q[22] = Q[23] = 0; Q[24] = w / k; Q[25] = h / k;
    if (!skip.includes('f')) this.flat(0, x0, x1, y, y1, z1); if (!skip.includes('b')) this.flat(1, x0, x1, y, y1, z0); Q[24] = d / k; if (!skip.includes('r')) this.flat(2, z0, z1, y, y1, x1); if (!skip.includes('l')) this.flat(3, z0, z1, y, y1, x0); if (!skip.includes('t')) this.top(x0, x1, y1, z0, z1, k); if (!skip.includes('u')) this.under(x0, x1, y, z0, z1, k);
  }
  // a round post or tower from r0 below to r1 above
  tube(x, y, z, r0, r1, h, n = 8, { k = 4, cap = true, uv = null } = {}) {
    const s = Math.atan2(r0 - r1, h), ny = Math.sin(s), nr = Math.cos(s), first = this.n, turns = Math.max(1, Math.round(r0 * 6.28 / k)); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), e = Math.sin(a); Q[0] = x + c * r0; Q[1] = y; Q[2] = z - e * r0; Q[3] = c * nr; Q[4] = ny; Q[5] = -e * nr; Q[6] = uv ? uv[0] + (uv[2] - uv[0]) * i / n : i / n * turns; Q[7] = uv ? uv[1] : 0; this.put(); Q[0] = x + c * r1; Q[1] = y + h; Q[2] = z - e * r1; Q[7] = uv ? uv[3] : h / k; this.put(); }
    for (let i = 0; i < n; i++) { const a = first + i * 2; this.tri(a, a + 2, a + 3); this.tri(a, a + 3, a + 1); }
    if (cap && r1 > 0.01) { const m = this.v(x, y + h, z, 0, 1, 0, 0.5, 0.5), f = this.n; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a) * r1, e = Math.sin(a) * r1; Q[0] = x + c; Q[2] = z - e; Q[6] = 0.5 + c / k; Q[7] = 0.5 + e / k; this.put(); } for (let i = 0; i < n; i++) this.tri(m, f + i, f + i + 1); }
  }
  // a beam between two points of the pen's space, square, t thick
  beam(a, b, t, k = 4) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, fx = dx / l, fy = dy / l, fz = dz / l, flat = Math.abs(fy) <= 0.94; let sx = flat ? -fz : 0, sy = flat ? 0 : fz, sz = flat ? fx : -fy; const m = Math.sqrt(sx * sx + sy * sy + sz * sz) / (t / 2); sx /= m; sy /= m; sz /= m; const ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx;
    for (let e = 0; e < 4; e++) {      // its four sides: from corner (i, j) to corner (g, h)
      const i = e < 2 ? 1 : -1, j = e === 0 || e === 3 ? -1 : 1, g = e === 0 || e === 3 ? 1 : -1, h = e < 2 ? 1 : -1, X = sx * i + ux * j, Y = sy * i + uy * j, Z = sz * i + uz * j, X2 = sx * g + ux * h, Y2 = sy * g + uy * h, Z2 = sz * g + uz * h, vx = X2 - X, vy = Y2 - Y, vz = Z2 - Z, nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx, q = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      Q[3] = nx / q; Q[4] = ny / q; Q[5] = nz / q; Q[10] = a[0] + X; Q[11] = a[1] + Y; Q[12] = a[2] + Z; Q[13] = b[0] + X; Q[14] = b[1] + Y; Q[15] = b[2] + Z; Q[16] = b[0] + X2; Q[17] = b[1] + Y2; Q[18] = b[2] + Z2; Q[19] = a[0] + X2; Q[20] = a[1] + Y2; Q[21] = a[2] + Z2; Q[22] = Q[23] = 0; Q[24] = l / k; Q[25] = t / k; this.four();
    }
  }
  // a roof with its ridge across (along the street); e = how far it hangs over, wall = [layer, colour] of the triangles at its ends
  gable(x, y, z, w, d, h, { over = 0.45, k = 5, ends = true } = {}) {
    const x0 = x - w / 2 - (ends ? 0.15 : 0), x1 = x + w / 2 + (ends ? 0.15 : 0), dd = d / 2 + over, dy = h * over / (d / 2), l = Math.hypot(dd, h + dy) / k, uv = [0, 0, (x1 - x0) / k, l]; this.quad([x0, y - dy, z + dd], [x1, y - dy, z + dd], [x1, y + h, z], [x0, y + h, z], uv); this.quad([x1, y - dy, z - dd], [x0, y - dy, z - dd], [x0, y + h, z], [x1, y + h, z], uv);
  }
  hip(x, y, z, w, d, h, { over = 0.6, k = 5 } = {}) { const a = w / 2 + over, b = d / 2 + over, r = Math.max(0, a - b), l = Math.hypot(b, h) / k, p = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]], q = [x - r, y + h, z], s = [x + r, y + h, z]; this.quad(p[0], p[1], s, q, [0, 0, 2 * a / k, l]); this.quad(p[2], p[3], q, s, [0, 0, 2 * a / k, l]); this.tri3(p[1], p[2], s, [0, 0, 2 * b / k, 0, b / k, l]); this.tri3(p[3], p[0], q, [0, 0, 2 * b / k, 0, b / k, l]); }
  // ---------- ground ----------
  // a point in the world: normal, coordinates of its road
  g(x, y, z, nx, ny, nz, lat, s, len, hw) { Q[0] = x; Q[1] = y; Q[2] = z; Q[3] = nx; Q[4] = ny; Q[5] = nz; Q[6] = lat; Q[7] = s; Q[8] = len; Q[9] = hw; return this.ground1(); }
  ground1() { if (this.n >= this.size) this.grow(); const i = this.n++, a = i * 3, b = i * 4, c = this.c, d = this.d; this.pos[a] = Q[0]; this.pos[a + 1] = Q[1]; this.pos[a + 2] = Q[2]; this.nor[b] = Q[3] * 127; this.nor[b + 1] = Q[4] * 127; this.nor[b + 2] = Q[5] * 127; for (let k = 0; k < 4; k++) { this.col[b + k] = c[k]; this.dat[b + k] = d[k]; } this.road[b] = Q[6]; this.road[b + 1] = Q[7]; this.road[b + 2] = Q[8]; this.road[b + 3] = Q[9]; return i; }
  stone(layer, colour, style = 0, lanes = 0, flags = 0, marks = 1) { const c = CityPen.rgb(colour || '#ffffff'); this.c = [c[0], c[1], c[2], marks * 255]; this.d = [layer, style, lanes, flags]; return this; }

  get triangles() { return this.ni / 3; }
  geometry() {
    if (!this.ni) return null; const g = new THREE.BufferGeometry(), n = this.n, put = (k, a, m, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, m, norm)); put('position', this.pos.slice(0, n * 3), 3); put('normal', this.nor.slice(0, n * 4), 4, true); put('color', this.col.slice(0, n * 4), 4, true); put('data', this.dat.slice(0, n * 4), 4, false); if (this.ground) put('road', this.road.slice(0, n * 4), 4); else put('uv', this.uv.slice(0, n * 2), 2);
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1)); return g;
  }
}
CityPen.colours = new Map(); CityPen.rest = [[], []];
// the numbers of the point or the four points in work: 0…2 place, 3…5 normal, 6…9 picture or road; 10…21 four places; 22…25 two corners of the picture
const Q = CityPen.Q = new Float64Array(26);
