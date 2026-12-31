'use strict';

// Vesper Drive — from the lines of data/city.js to roads: bends, crossings, interchanges, heights and the land around them.
// Used only by City.compile (sim/city.js). Steps: the natural land → webs and lines → ends joined → ramps of the motorway →
// crossings become nodes → pieces between nodes with points → heights solved together → bridges and tunnels cut off → the land shaped.

// A line with round bends: straight pieces and arcs, read at any distance s.
class CityPath {
  constructor(verts, closed, bend) {
    this.verts = verts; this.closed = !!closed; this.bend = bend;
    const n = verts.length, legs = [], m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = verts[i], b = verts[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1e-6;
      legs.push({ L, x: dx / L, z: dz / L });
    }
    const t = new Array(n).fill(0), half = new Array(n).fill(0), turn = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) continue;
      const u = legs[(i - 1 + m) % m], v = legs[i % m];
      const cross = u.x * v.z - u.z * v.x, dot = Utils.clamp(u.x * v.x + u.z * v.z, -1, 1);
      turn[i] = Math.atan2(cross, dot); half[i] = Math.tan(Math.abs(turn[i]) / 2);
      t[i] = Math.min((verts[i].r || bend) * half[i], 1e5);
    }
    // two bends share the straight between them
    const lim = t.slice();
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n, sum = t[i] + t[j], room = legs[i].L * 0.98;
      if (sum > room) { lim[i] = Math.min(lim[i], t[i] * room / sum); lim[j] = Math.min(lim[j], t[j] * room / sum); }
    }
    const el = this.el = []; let s = 0;
    const line = (x, z, d, L) => { if (L > 0.01) { el.push({ s, L, x, z, tx: d.x, tz: d.z, k: 0 }); s += L; } };
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n, d = legs[i];
      line(verts[i].x + d.x * lim[i], verts[i].z + d.z * lim[i], d, d.L - lim[i] - lim[j]);
      if ((closed || j < n - 1) && lim[j] > 0.01) {
        const R = lim[j] / half[j], L = R * Math.abs(turn[j]);
        el.push({ s, L, x: verts[j].x - d.x * lim[j], z: verts[j].z - d.z * lim[j], tx: d.x, tz: d.z, k: Math.sign(turn[j]) / R });
        s += L;
      }
    }
    this.length = s;
  }
  // k > 0 turns to the right; the right hand of (tx, tz) is (−tz, tx)
  at(s) {
    const el = this.el; s = Utils.clamp(s, 0, this.length);
    let a = 0, b = el.length - 1;
    while (a < b) { const c = (a + b + 1) >> 1; if (el[c].s <= s) a = c; else b = c - 1; }
    const e = el[a], l = s - e.s;
    if (!e.k) return { x: e.x + e.tx * l, z: e.z + e.tz * l, tx: e.tx, tz: e.tz, k: 0 };
    const f = l * e.k, sn = Math.sin(f), cs = Math.cos(f);
    return { x: e.x + (e.tx * sn - e.tz * (1 - cs)) / e.k, z: e.z + (e.tz * sn + e.tx * (1 - cs)) / e.k, tx: e.tx * cs - e.tz * sn, tz: e.tz * cs + e.tx * sn, k: e.k };
  }
  // short straight pieces for the search of crossings
  dense() {
    if (this._d) return this._d;
    const out = [];
    for (const e of this.el) {
      const step = e.k ? Math.min(6, 0.12 / Math.abs(e.k)) : 40, n = Math.max(1, Math.ceil(e.L / step));
      for (let i = 0; i < n; i++) { const p = this.at(e.s + e.L * i / n + 1e-6); out.push({ s: e.s + e.L * i / n, x: p.x, z: p.z }); }
    }
    const p = this.at(this.length); out.push({ s: this.length, x: p.x, z: p.z });
    return this._d = out;
  }
  // max: a line farther away than this may answer { d: 1e9 }
  nearest(x, z, max) {
    const d = this.dense();
    if (max !== undefined) {
      if (!this._box) { const b = this._box = [1e9, 1e9, -1e9, -1e9]; for (const p of d) { if (p.x < b[0]) b[0] = p.x; if (p.z < b[1]) b[1] = p.z; if (p.x > b[2]) b[2] = p.x; if (p.z > b[3]) b[3] = p.z; } }
      const b = this._box, m = max + 0.1; if (x < b[0] - m || z < b[1] - m || x > b[2] + m || z > b[3] + m) return { d: 1e9, s: 0, x: 0, z: 0 };
    }
    let best = 1e9, bi = -1, bt = 0, bx = 0, bz = 0, lim = 1e18;
    for (let i = 0; i + 1 < d.length; i++) {
      const a = d[i], b = d[i + 1], dx = b.x - a.x, dz = b.z - a.z; let t = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = a.x + dx * t, pz = a.z + dz * t, ex = x - px, ez = z - pz; if (ex * ex + ez * ez > lim) continue;     // hypot is slow: only for those that may win
      const q = Math.hypot(ex, ez);
      if (q < best) { best = q; bi = i; bt = t; bx = px; bz = pz; lim = q * q * 1.000001 + 1e-9; }
    }
    return bi < 0 ? { d: 1e9, s: 0, x: 0, z: 0 } : { d: best, s: d[bi].s + (d[bi + 1].s - d[bi].s) * bt, x: bx, z: bz };
  }
  // the same line, moved to the right by d
  offset(d) {
    const v = this.verts, n = v.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = v[(i - 1 + n) % n], b = v[i], c = v[(i + 1) % n];
      let ux = b.x - a.x, uz = b.z - a.z, wx = c.x - b.x, wz = c.z - b.z;
      const ul = Math.hypot(ux, uz), wl = Math.hypot(wx, wz); ux /= ul; uz /= ul; wx /= wl; wz /= wl;
      const turn = Math.atan2(ux * wz - uz * wx, ux * wx + uz * wz), m = d / (1 + ux * wx + uz * wz);
      out.push({ x: b.x + m * (-uz - wz), z: b.z + m * (ux + wx), r: (b.r || this.bend) - d * Math.sign(turn) });
    }
    return new CityPath(out, this.closed, this.bend);
  }
}

const CityRoads = {
  inside(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  },
  edgeDist(poly, x, z) {
    let best = 1e18;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0], az = poly[j][1], dx = poly[i][0] - ax, dz = poly[i][1] - az;
      let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - ax - dx * t, ez = z - az - dz * t, q = ex * ex + ez * ez;
      if (q < best) best = q;
    }
    return Math.sqrt(best);
  },
  noise(x, z, salt) {
    const i = Math.floor(x), j = Math.floor(z), u = Utils.smooth(x - i), v = Utils.smooth(z - j), h = (a, b) => Utils.hash(a * 7919 + b, salt);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  },

  // ---------- webs ----------
  webs(C) {
    const out = {};
    for (const w of C.webs) {
      const rnd = Utils.rng(C.seed * 131 + Utils.hashText(w.id));
      const warp = (c, r) => {
        let u = c / (w.cols - 1), v = r / (w.rows - 1);
        if (w.round) {                                                  // a square drawn towards a disc: corners in, sides out
          const p = u * 2 - 1, q = v * 2 - 1, k = w.round;
          u = 0.5 + 0.5 * (p + (p * Math.sqrt(Math.max(0.1, 1 - q * q / 2)) * 1.15 - p) * k); v = 0.5 + 0.5 * (q + (q * Math.sqrt(Math.max(0.1, 1 - p * p / 2)) * 1.15 - q) * k);
        }
        return { x: (w.tl[0] * (1 - u) + w.tr[0] * u) * (1 - v) + (w.bl[0] * (1 - u) + w.br[0] * u) * v, z: (w.tl[1] * (1 - u) + w.tr[1] * u) * (1 - v) + (w.bl[1] * (1 - u) + w.br[1] * u) * v };
      };
      const p = [];
      for (let c = 0; c < w.cols; c++) for (let r = 0; r < w.rows; r++) {
        const q = warp(c, r), edge = c === 0 || r === 0 || c === w.cols - 1 || r === w.rows - 1, j = w.jitter * (edge ? 0.4 : 1);
        p.push({ x: q.x + (rnd() * 2 - 1) * j, z: q.z + (rnd() * 2 - 1) * j });
      }
      out[w.id] = { def: w, warp, at: (c, r) => p[c * w.rows + r], rnd };
    }
    return out;
  },
  cellPoly(web, cell, inset) {
    const q = [web.at(cell[0], cell[1]), web.at(cell[2], cell[1]), web.at(cell[2], cell[3]), web.at(cell[0], cell[3])], out = [];
    for (let i = 0; i < 4; i++) {
      const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4];
      let ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z; const ul = Math.hypot(ux, uz), vl = Math.hypot(vx, vz); ux /= ul; uz /= ul; vx /= vl; vz /= vl;
      const m = inset / (1 + ux * vx + uz * vz);
      out.push([b.x + m * (-uz - vz), b.z + m * (ux + vx)]);
    }
    return out;
  },
  webRoads(web) {
    const w = web.def, rnd = web.rnd, out = [], C = w.cols, R = w.rows;
    const has = { c: [], r: [] }, deg = new Array(C * R).fill(0);
    for (let c = 0; c < C; c++) has.c.push(new Array(R - 1).fill(true));
    for (let r = 0; r < R; r++) has.r.push(new Array(C - 1).fill(true));
    const id = (c, r) => c * R + r;
    for (let c = 0; c < C; c++) for (let r = 0; r + 1 < R; r++) { deg[id(c, r)]++; deg[id(c, r + 1)]++; }
    for (let r = 0; r < R; r++) for (let c = 0; c + 1 < C; c++) { deg[id(c, r)]++; deg[id(c + 1, r)]++; }
    const cut = (kind, line, k) => {
      const a = kind === 'c' ? id(line, k) : id(k, line), b = kind === 'c' ? id(line, k + 1) : id(k + 1, line);
      has[kind][line][k] = false; deg[a]--; deg[b]--;
    };
    for (const t of w.without || []) { const [l, range] = t.split(','), [f, g] = range.split('-').map(Number); for (let k = f; k < g; k++) cut(l[0], +l.slice(1), k); }
    // a seeded share of the inner pieces is missing, but nobody ends in a dead end
    const free = [];
    for (const kind of ['c', 'r']) for (let l = 1; l < (kind === 'c' ? C : R) - 1; l++) if (!(w.main || {})[kind + l]) for (let k = 0; k < has[kind][l].length; k++) if (has[kind][l][k]) free.push([kind, l, k]);
    let want = Math.round(free.length * w.drop);
    while (want > 0 && free.length) {
      const [kind, l, k] = free.splice(Math.floor(rnd() * free.length), 1)[0];
      const a = kind === 'c' ? id(l, k) : id(k, l), b = kind === 'c' ? id(l, k + 1) : id(k + 1, l);
      if ((w.steps || []).includes(`${kind}${l},${k}-${k + 1}`)) continue;
      if (deg[a] > 2 && deg[b] > 2) { cut(kind, l, k); want--; }
    }
    let name = 0;
    for (const kind of ['c', 'r']) for (let l = 0; l < (kind === 'c' ? C : R); l++) {
      const main = (w.main || {})[kind + l] || {}, line = has[kind][l], pt = (k) => (kind === 'c' ? web.at(l, k) : web.at(k, l));
      const title = main.name || w.names[name++ % w.names.length], one = !main.kind && !main.name && rnd() < (w.oneway || 0), back = one && rnd() < 0.5;
      const pieces = []; let k = 0;
      while (k < line.length) {
        if (!line[k]) { k++; continue; }
        const from = k; while (k < line.length && line[k]) k++;
        pieces.push([from, k]);
      }
      pieces.forEach(([f, g], i) => {
        const path = []; for (let q = f; q <= g; q++) path.push([pt(q).x, pt(q).z]);
        if (back) path.reverse();
        out.push(Object.assign({ id: `${w.id}.${kind}${l}${i ? 'bcdefgh'[i - 1] : ''}`, name: title, kind: w.kind, w: w.w, lanes: one ? 1 : w.lanes, surface: w.surface, district: w.district, oneway: one, path,
          steps: (w.steps || []).filter((s) => s.startsWith(kind + l + ',')).map((s) => { const [a, b] = s.split(',')[1].split('-').map(Number); return [pt(a), pt(b)]; }) },
        main.kind ? { kind: main.kind, w: main.w, lanes: main.lanes, surface: main.surface } : null));
      });
    }
    return out;
  },

  // ---------- the natural land ----------
  land(C, webs) {
    const G = CITY_RULES.gridStep, S = C.size, nx = Math.round((S.x1 - S.x0) / G) + 1, nz = Math.round((S.z1 - S.z0) / G) + 1;
    const h = new Float32Array(nx * nz), wet = new Uint8Array(nx * nz), L = C.land, sea = C.sea;
    const water = [{ id: sea.id, y: sea.high, tide: true, poly: sea.poly }];
    const rivers = C.rivers.map((r) => {
      let path = r.path;
      if (r.web) { path = []; for (let c = r.from; c <= r.to + 1e-6; c += Math.min(0.5, Math.max(0.05, r.to - c) || 1)) { const q = webs[r.web].warp(c, r.row); path.push([q.x, q.z, r.w]); } }
      // smooth the bends: a spline through the points
      const pts = [];
      for (let i = 0; i + 1 < path.length; i++) {
        const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(path.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 40));
        for (let k = 0; k < n; k++) {
          const t = k / n, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
          pts.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]);
        }
      }
      pts.push(path[path.length - 1].slice());
      const left = [], right = [];
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nxx = -(b[1] - a[1]) / l, nzz = (b[0] - a[0]) / l, e = p[2] / 2 + 3;
        left.push([p[0] - nxx * e, p[1] - nzz * e]); right.push([p[0] + nxx * e, p[1] + nzz * e]);
      });
      water.push({ id: r.id, name: r.name, y: r.y, tide: false, bank: r.bank, poly: left.concat(right.reverse()) });
      return { def: r, pts };
    });
    const T = { x0: S.x0, z0: S.z0, step: G, nx, nz, h, wet, water };
    this.hills(T, L); this.pitsAndFlats(T, L);
    rivers.forEach((r, i) => this.river(T, r, i + 2, L.base));
    this.seaside(T, sea, L.islands);
    return T;
  },
  hills(T, L) {
    const { nx, nz, h, step } = T, M = L.hills, cell = 170, gx = Math.ceil(nx * step / cell) + 2, gz = Math.ceil(nz * step / cell) + 2, g = new Float64Array(gx * gz);
    for (let k = 0; k < g.length; k++) g[k] = Utils.hash(k, 1);
    const col = new Int32Array(nx), part = new Float64Array(nx); for (let i = 0; i < nx; i++) { const u = i * step / cell; col[i] = u | 0; part[i] = Utils.smooth(u - col[i]); }
    for (let j = 0; j < nz; j++) {
      const z = T.z0 + j * step, v = j * step / cell, vj = v | 0, vs = Utils.smooth(v - vj), row = M.filter((m) => Math.abs(z - m.z) <= m.rz);     // the hills this row meets
      for (let i = 0; i < nx; i++) {
        const x = T.x0 + i * step, us = part[i], k = vj * gx + col[i]; let hill = 0;
        for (let q = 0; q < row.length; q++) { const m = row[q], a = (x - m.x) / m.rx; if (a >= 1 || a <= -1) continue; const b = (z - m.z) / m.rz, d = a * a + b * b; if (d < 1) hill += m.h * (1 - d) * (1 - d); }
        const n = (g[k] * (1 - us) + g[k + 1] * us) * (1 - vs) + (g[k + gx] * (1 - us) + g[k + gx + 1] * us) * vs;
        h[j * nx + i] = L.base + hill + (n - 0.5) * 2 * (L.rough + Math.min(6, hill * 0.08)) + Math.max(0, -1700 - z) * 0.04;
      }
    }
  },
  pitsAndFlats(T, L) {
    for (const p of L.pits) this.eachVertex(T, [p.x, p.z, p.x, p.z], p.r * 1.05, (k, x, z) => {     // terraces round a flat floor
      const d = Math.hypot(x - p.x, z - p.z) / p.r, t = Utils.clamp((d - p.flat) / (1 - p.flat), 0, 1) * 4;
      T.h[k] = Utils.lerp(p.floor, T.h[k], Math.min(1, (Math.floor(t) + Utils.smooth((t % 1) * 1.8)) / 4));
    });
    for (const f of L.flats) {
      const xs = f.poly.map((p) => p[0]), zs = f.poly.map((p) => p[1]);
      this.eachVertex(T, [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], f.soft, (k, x, z) => {
        const d = this.inside(f.poly, x, z) ? 0 : this.edgeDist(f.poly, x, z); if (d < f.soft) T.h[k] = Utils.lerp(f.y, T.h[k], Utils.smooth(d / f.soft));
      });
    }
  },
  river(T, r, index, base) {
    const P = r.pts, R = r.def, best = new Float32Array(T.h.length).fill(1e9), wide = new Float32Array(T.h.length);
    for (let m = 0; m + 1 < P.length; m++) {
      const ax = P[m][0], az = P[m][1], aw = P[m][2], dx = P[m + 1][0] - ax, dz = P[m + 1][1] - az, dw = P[m + 1][2] - aw, l2 = dx * dx + dz * dz || 1;
      const reach = R.valley && az < -520 ? 460 : R.bank + 30 + aw / 2;                // a valley only between the hills
      this.nearLine(T, best, wide, ax, az, aw, dx, dz, dw, l2, reach);
    }
    for (let k = 0; k < best.length; k++) {
      const d = best[k]; if (d > 500) continue;
      const y = T.h[k]; let c;
      if (d <= 0) c = Utils.lerp(R.y - 0.5, R.y - Math.min(3.4, 1.6 + wide[k] * 0.03), Utils.smooth(-d / 9));
      else if (d < R.bank) c = Utils.lerp(R.y - 0.5, Math.min(y, base), Utils.smooth(d / R.bank));
      else c = Math.max(base, R.y + 3) + (d - R.bank) * (R.valley || 9);
      if (c < y) T.h[k] = c;
      if (d < R.bank * 0.7) T.wet[k] = index;
    }
  },
  nearLine(T, best, wide, ax, az, aw, dx, dz, dw, l2, reach) {
    const G = T.step, i0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - reach - T.x0) / G)), i1 = Math.min(T.nx - 1, Math.floor((Math.max(ax, ax + dx) + reach - T.x0) / G));
    const j0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - reach - T.z0) / G)), j1 = Math.min(T.nz - 1, Math.floor((Math.max(az, az + dz) + reach - T.z0) / G));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = T.x0 + i * G - ax, pz = T.z0 + j * G - az, k = j * T.nx + i; let t = (px * dx + pz * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const w = aw + dw * t, ex = px - dx * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ez * ez) - w / 2;
      if (d < best[k]) { best[k] = d; wide[k] = w; }
    }
  },
  // the sea: a beach, or a steep quay in the harbour
  seaside(T, sea, islands) {
    this.eachVertex(T, [T.x0, 850, T.x0 + T.nx * T.step, T.z0 + T.nz * T.step], 0, (k, x, z) => {
      const d = this.edgeDist(sea.poly, x, z), quay = x < sea.quayTo;
      if (this.inside(sea.poly, x, z)) {
        const out = Math.max(Utils.smooth((z - 1650) / 220), Utils.smooth((x + 430) / 160)), bed = sea.bed - (sea.bed - sea.deep) * out * Utils.smooth((d - 90) / 260);
        let y = Utils.lerp(0, bed, Utils.smooth(d / (quay ? 9 : 45)));
        for (const s of islands) { const e = Math.hypot(x - s.x, z - s.z) / s.r; if (e < 1) y = Math.max(y, sea.bed + (s.h - sea.bed) * Utils.smooth(1 - e)); }
        T.h[k] = y; if (T.wet[k] < 2) T.wet[k] = 1;
      } else {
        const reach = quay ? 9 : 85, y = T.h[k];
        if (d < reach) T.h[k] = Math.min(y, Utils.lerp(quay ? 0.6 : 0.3, y, Utils.smooth(d / reach)));
        if (d < 22 && !T.wet[k]) T.wet[k] = 1;
      }
    });
  },
  sample(T, x, z) {
    let u = (x - T.x0) / T.step, v = (z - T.z0) / T.step;
    u = u < 0 ? 0 : u > T.nx - 1.001 ? T.nx - 1.001 : u; v = v < 0 ? 0 : v > T.nz - 1.001 ? T.nz - 1.001 : v;
    const i = u | 0, j = v | 0, k = j * T.nx + i, a = u - i, b = v - j, h = T.h;
    return a > b ? h[k] + (h[k + 1] - h[k]) * a + (h[k + T.nx + 1] - h[k + 1]) * b : h[k] + (h[k + T.nx] - h[k]) * b + (h[k + T.nx + 1] - h[k + T.nx]) * a;
  },
  // a lot is level: its middle height is written into the land
  levelLots(T, lots) {
    for (const l of lots) {
      if (['quarry', 'beach', 'island', 'infield', 'funfair'].includes(l.kind)) { l.y = this.sample(T, l.x, l.z); continue; }
      l.y = (this.sample(T, l.x, l.z) + l.poly.reduce((s, p) => s + this.sample(T, p[0], p[1]), 0)) / (l.poly.length + 1);
      this.eachVertex(T, l.box, 30, (k, x, z) => {
        const d = this.inside(l.poly, x, z) ? 0 : this.edgeDist(l.poly, x, z);
        if (d < 30 && !(T.wet[k] && d > 0)) T.h[k] = Utils.lerp(l.y, T.h[k], Utils.smooth(d / 30));
      });
    }
  },
  eachVertex(T, box, pad, fn) {
    const i0 = Math.max(0, Math.ceil((box[0] - pad - T.x0) / T.step)), i1 = Math.min(T.nx - 1, Math.floor((box[2] + pad - T.x0) / T.step));
    const j0 = Math.max(0, Math.ceil((box[1] - pad - T.z0) / T.step)), j1 = Math.min(T.nz - 1, Math.floor((box[3] + pad - T.z0) / T.step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * T.nx + i, T.x0 + i * T.step, T.z0 + j * T.step);
  },

  // ---------- lines ----------
  lines(C, webs) {
    const point = (p) => {
      if (typeof p !== 'string') return { x: p[0], z: p[1], r: p[2] };
      const [w, c] = p.split(':'), [a, b] = c.split(',').map(Number), q = webs[w].at(a, b); return { x: q.x, z: q.z };
    };
    const defs = []; for (const w of C.webs) defs.push(...this.webRoads(webs[w.id]));
    defs.push(...C.roads);
    const make = (d) => {
      const K = ROAD_KINDS[d.kind];
      return { id: d.id, name: d.name, kind: d.kind, K, w: d.w || K.w, lanes: d.lanes || K.lanes, oneway: !!d.oneway, surface: d.surface || K.surface, closed: d.closed || null,
        build: d.build === undefined ? K.build : d.build, g: d.g || K.g, bank: d.bank || 0, bumps: d.bumps || null, steps: d.steps || [], pier: !!d.pier, home: d.district || null,
        path: new CityPath(d.path.map(point), d.closedLoop, K.bend), tunnels: [], events: [] };
    };
    const lines = defs.map(make);
    // ends join the nearest road
    for (const l of lines) {
      if (l.path.closed) continue;
      for (const end of [0, 1]) {
        const v = l.path.verts, p = end ? v[v.length - 1] : v[0]; let best = null;
        for (const o of lines) { if (o === l) continue; const n = o.path.nearest(p.x, p.z, CITY_RULES.snap); if (n.d < CITY_RULES.snap && (!best || n.d < best.d - 0.01)) best = n; }
        if (best) { p.x = best.x; p.z = best.z; l.path = new CityPath(v, false, l.K.bend); }
      }
    }
    // the motorway: two halves, and four ramps at every interchange
    const H = C.halo, mid = new CityPath(H.path.map(point), true, ROAD_KINDS.motorway.bend), halves = [];
    for (const dir of [1, -1]) {
      let p = mid.offset(CITY_RULES.haloGap * dir);
      if (dir < 0) p = new CityPath(p.verts.slice().reverse(), true, p.bend);
      const l = Object.assign(make({ id: dir > 0 ? 'halo-out' : 'halo-in', name: H.name, kind: 'motorway', w: H.w, oneway: true, path: [[0, 0], [1, 1]] }), { path: p, group: H.id, dir });
      lines.push(l); halves.push(l);
    }
    const R = CITY_RULES;
    for (const id of H.interchanges) {
      const av = lines.find((l) => l.id === id), hit = this.crossings(av, halves[0])[0];
      if (!hit) throw new Error(`city: ${id} does not meet the motorway`);
      for (const half of halves) {
        const x = this.crossings(av, half)[0], P = half.path, L = P.length, at = (ds, side) => { const q = P.at(((x.t + ds) % L + L) % L); return { x: q.x - q.tz * side, z: q.z + q.tx * side }; };
        const foot = at(0, R.rampSide), n = av.path.nearest(foot.x, foot.z);
        const shape = [[-R.rampLength, 0], [-R.rampLength + 55, 2.6, 260], [-R.rampLength + 105, 12, 200], [-45, R.rampSide - 1, 120]];
        const off = shape.map(([ds, side, r]) => Object.assign(at(ds, side), { r })), on = shape.map(([ds, side, r]) => Object.assign(at(-ds, side), { r })).reverse();
        off.push({ x: n.x, z: n.z }); on.unshift({ x: n.x, z: n.z });
        for (const [k, verts] of [['off', off], ['on', on]]) lines.push(Object.assign(make({ id: `${half.id}.${id}.${k}`, name: `${H.name}: ${av.name}`, kind: 'ramp', oneway: true, path: [[0, 0], [1, 1]] }), { path: new CityPath(verts, false, 110), of: half, avenue: av }));
      }
    }
    for (const t of C.tunnels) for (const l of lines) if (l.id === t.road || l.group === t.road) {
      const a = l.path.nearest(t.from[0], t.from[1]).s, b = l.path.nearest(t.to[0], t.to[1]).s; l.tunnels.push({ a: Math.min(a, b), b: Math.max(a, b), y: t.y, id: t.id });
    }
    return lines;
  },
  // where two lines cross: s on the first, t on the second
  crossings(A, B) {
    const a = A.path.dense(), b = B.path.dense(), out = [];
    for (let i = 0; i + 1 < a.length; i++) for (let j = 0; j + 1 < b.length; j++) { const c = this.cross(a[i], a[i + 1], b[j], b[j + 1]); if (c) out.push(c); }
    return out;
  },
  cross(p, p2, q, q2) {
    const rx = p2.x - p.x, rz = p2.z - p.z, sx = q2.x - q.x, sz = q2.z - q.z, den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((q.x - p.x) * sz - (q.z - p.z) * sx) / den, u = ((q.x - p.x) * rz - (q.z - p.z) * rx) / den;
    if (t < 0 || t >= 1 || u < 0 || u >= 1) return null;
    return { s: p.s + (p2.s - p.s) * t, t: q.s + (q2.s - q.s) * u, x: p.x + rx * t, z: p.z + rz * t };
  },

  // ---------- crossings → nodes ----------
  nodes(C, webs, lines) {
    const cell = 50, hash = new Map(), events = [], over = [];
    const under = (l, s) => l.tunnels.some((t) => s > t.a - 40 && s < t.b + 40);
    const seen = new Set();
    const pair = (A, B, c) => {
      if (A.of === B || B.of === A) return;           // a ramp and its own half of the motorway
      const near = (l, s) => !l.path.closed && (s < 3 || s > l.path.length - 3);
      const ua = under(A, c.s), ub = under(B, c.t);
      if (ua !== ub) { over.push(ua ? { up: B, us: c.t, low: A, ls: c.s } : { up: A, us: c.s, low: B, ls: c.t }); return; }
      if (A.kind === 'motorway' || B.kind === 'motorway') {
        const M = A.kind === 'motorway' ? A : B, o = M === A ? B : A, ms = M === A ? c.s : c.t, os = M === A ? c.t : c.s;
        if (o.kind === 'motorway' || (o.kind === 'ramp' && near(o, os))) return;
        over.push({ up: M, us: ms, low: o, ls: os }); return;
      }
      if (near(A, c.s) || near(B, c.t)) return;       // an end: handled below
      join([[A, c.s], [B, c.t]], c.x, c.z);
    };
    const join = (list, x, z) => { const e = { x, z, list }; events.push(e); return e; };
    lines.forEach((l, li) => {
      const d = l.path.dense();
      for (let i = 0; i + 1 < d.length; i++) {
        const a = d[i], b = d[i + 1], x0 = Math.floor(Math.min(a.x, b.x) / cell), x1 = Math.floor(Math.max(a.x, b.x) / cell), z0 = Math.floor(Math.min(a.z, b.z) / cell), z1 = Math.floor(Math.max(a.z, b.z) / cell);
        for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
          const key = cx * 4096 + cz; let list = hash.get(key); if (!list) hash.set(key, list = []);
          for (const o of list) {
            if (o.li === li) continue;
            const c = this.cross(lines[o.li].path.dense()[o.i], lines[o.li].path.dense()[o.i + 1], a, b); if (!c) continue;
            const id = `${o.li},${li},${Math.round(c.s)}`; if (seen.has(id)) continue; seen.add(id);
            pair(lines[o.li], l, c);
          }
          list.push({ li, i });
        }
      }
    });
    // ends: on another road, on another end, or a dead end
    for (const l of lines) {
      if (l.path.closed) continue;
      for (const s of [0, l.path.length]) {
        const p = l.path.at(s), list = [[l, s]];
        if (l.kind === 'ramp') {
          const o = (s === 0) === l.id.endsWith('.off') ? l.of : l.avenue, n = o.path.nearest(p.x, p.z); list.push([o, n.s]);
        } else for (const o of lines) { if (o === l || o.kind === 'motorway' || o.kind === 'ramp') continue; const n = o.path.nearest(p.x, p.z, 1.6); if (n.d < 1.6) list.push([o, n.s]); }
        join(list, p.x, p.z);
      }
    }
    // near ones become one node
    const nodes = [];
    for (const e of events) {
      const merge = e.list.some(([l]) => l.kind === 'motorway');
      let n = merge ? null : nodes.find((m) => !m.merge && Math.hypot(m.x - e.x, m.z - e.z) < CITY_RULES.merge);
      if (!n) { n = { x: e.x, z: e.z, merge, at: [] }; nodes.push(n); }
      for (const [l, s] of e.list) if (!n.at.some((q) => q[0] === l && (Math.abs(q[1] - s) < 40 || (l.path.closed && Math.abs(q[1] - s) > l.path.length - 40)))) n.at.push([l, s]);
    }
    // a loop without crossings still needs a start
    const used = new Set();
    for (const n of nodes) {
      let id = null;
      for (const w of C.webs) for (let c = 0; c < w.cols && !id; c++) for (let r = 0; r < w.rows; r++) { const q = webs[w.id].at(c, r); if (Math.hypot(q.x - n.x, q.z - n.z) < 14) { id = `${w.id}:${c},${r}`; break; } }
      if (!id) id = [...new Set(n.at.map(([l]) => l.id))].sort().slice(0, 2).join('+');
      let k = 1, full = id; while (used.has(full)) full = `${id}~${++k}`;
      used.add(full); n.id = full;
      for (const [l, s] of n.at) l.events.push({ s, n });
    }
    return { nodes, over };
  },

  // ---------- pieces with points ----------
  pieces(lines, nodes) {
    const out = [];
    for (const l of lines) {
      const ev = l.events.sort((a, b) => a.s - b.s), P = l.path, m = P.closed ? ev.length : ev.length - 1;
      for (let i = 0; i < m; i++) {
        const a = ev[i], b = ev[(i + 1) % ev.length], len = i + 1 < ev.length ? b.s - a.s : b.s + P.length - a.s;
        if (len > 2) out.push({ line: l, a: a.n, b: b.n, s0: a.s, len });
      }
    }
    for (const n of nodes) n.ends = [];
    for (const e of out) { e.a.ends.push([e, 1]); e.b.ends.push([e, -1]); }
    // the size of the plate of a crossing: as far as the edges of two neighbours meet
    for (const n of nodes) {
      const dirs = n.ends.map(([e, d]) => { const P = e.line.path, s = d > 0 ? e.s0 : e.s0 + e.len, q = P.at(this.wrap(P, s + d * 14)), o = P.at(this.wrap(P, s)); return { a: Math.atan2(q.x - o.x, q.z - o.z), hw: e.line.w / 2 }; }).sort((p, q) => p.a - q.a);
      n.r = 0; n.kind = n.ends.length <= 1 ? 'end' : 'cross';
      if (n.ends.length === 1) { n.r = n.ends[0][0].line.w / 2 + 3; continue; }
      const max = Math.max(...dirs.map((d) => d.hw));
      if (n.merge) { n.kind = 'join'; continue; }
      for (let i = 0; i < dirs.length; i++) {
        const p = dirs[i], q = dirs[(i + 1) % dirs.length]; let f = q.a - p.a; if (f <= 0) f += Math.PI * 2;
        if (f > Math.PI) f = Math.PI * 2 - f;
        const big = Math.max(p.hw, q.hw), small = Math.min(p.hw, q.hw), sn = Math.max(0.35, Math.sin(f)), c = Math.cos(f), along = Math.abs(sn) > 0.36 ? (small + big * c) / sn : 0;
        if (dirs.length === 2 && f > 2.75) { n.kind = 'join'; if (f < 3.09) n.r = Math.max(n.r, max); continue; }
        n.r = Math.max(n.r, Math.min(1.75 * max + 2, Math.hypot(along, big) + 1.2));
      }
    }
    for (const e of out) {
      const P = e.line.path, K = e.line.K, ss = [0], A = Math.min(e.a.r, e.len * 0.4), B = Math.min(e.b.r, e.len * 0.4), end = e.len - B;
      if (A > 1) ss.push(A);
      let s = A;
      for (;;) {
        const k = Math.max(Math.abs(P.at(this.wrap(P, e.s0 + s + 0.5)).k), Math.abs(P.at(this.wrap(P, e.s0 + s + 5)).k), Math.abs(P.at(this.wrap(P, e.s0 + s + K.step)).k));
        const st = Math.max(2.6, Math.min(K.step, k ? 0.17 / k : 99)); s += st;
        if (s > end - st * 0.45) break;
        ss.push(s);
      }
      ss.push(end); if (B > 1) ss.push(e.len);
      if (ss[ss.length - 1] < e.len - 1e-6) ss[ss.length - 1] = e.len;
      e.flatA = A > 1; e.flatB = B > 1;
      e.pts = ss.map((q) => { const p = P.at(this.wrap(P, e.s0 + q)); return { x: p.x, z: p.z, tx: p.tx, tz: p.tz, k: p.k, s: q, ls: this.wrap(P, e.s0 + q) }; });
      // nodes made of two near crossings: lead the line there softly
      for (const [n, from] of [[e.a, 0], [e.b, e.len]]) {
        const p0 = from ? e.pts[e.pts.length - 1] : e.pts[0], dx = n.x - p0.x, dz = n.z - p0.z;
        if (n.merge || Math.hypot(dx, dz) < 0.02) continue;
        const reach = Math.min(45, e.len * 0.5);
        for (const p of e.pts) { const t = 1 - Math.abs(p.s - from) / reach; if (t > 0) { const f = Utils.smooth(t); p.x += dx * f; p.z += dz * f; p.moved = true; } }
      }
      if (e.pts.some((p) => p.moved)) {
        const q = e.pts; let sum = 0;
        for (let i = 0; i < q.length; i++) {
          const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
          if (q[i].moved) { q[i].tx = (b.x - a.x) / l; q[i].tz = (b.z - a.z) / l; }
          if (i) sum += Math.hypot(q[i].x - q[i - 1].x, q[i].z - q[i - 1].z); q[i].s = sum;
        }
        e.len = sum;
      }
    }
    return out;
  },
  wrap(P, s) { return P.closed ? ((s % P.length) + P.length) % P.length : s; },

  // ---------- heights ----------
  heights(C, T, pieces, nodes, over) {
    const y = [], tgt = [], stiff = [], min = [], links = [], bends = [], glue = [], cross = [], pin = [];
    const add = () => { y.push(0); tgt.push(0); stiff.push(0); min.push(-1e9); pin.push(false); return y.length - 1; };
    for (const n of nodes) { n.v = add(); n.sum = 0; n.cnt = 0; }
    const levelOf = (x, z) => { const k = Math.round((z - T.z0) / T.step) * T.nx + Math.round((x - T.x0) / T.step), w = T.wet[k]; return w ? T.water[w - 1].y : -99; };
    for (const e of pieces) {
      const K = e.line.K, q = e.pts, last = q.length - 1;
      q.forEach((p, i) => {
        p.v = i === 0 || (i === 1 && e.flatA) ? e.a.v : i === last || (i === last - 1 && e.flatB) ? e.b.v : add();
        p.nat = this.sample(T, p.x, p.z);
        let want = p.nat, hard = 1;
        const t = e.line.tunnels.find((u) => p.ls > u.a && p.ls < u.b);
        p.sea = !t && e.line.kind !== 'seabed' && p.nat < levelOf(p.x, p.z) + 0.25;
        if (t) { want = t.y !== undefined ? t.y : p.nat - 7.2; hard = 14; p.tun = t.id; }
        if (p.sea) { const lv = levelOf(p.x, p.z), c = lv + (e.line.pier ? 4.2 : K.clear); min[p.v] = Math.max(min[p.v], c); want = Math.max(want, c); }
        if (e.line.bumps && i > 1 && i < last - 1) want += Math.sin(p.s / e.line.bumps[0] * Math.PI * 2) * e.line.bumps[1] * 1.6;
        const L = ((q[Math.min(last, i + 1)].s - q[Math.max(0, i - 1)].s) / 2) || 1, st = hard * L / (K.ease * K.ease) * (e.line.bumps ? 6 : 1);
        tgt[p.v] += want * st; stiff[p.v] += st;
      });
      for (let i = 0; i < last; i++) {
        const a = q[i], b = q[i + 1]; if (a.v === b.v) continue;
        const L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(Math.abs(a.k), Math.abs(b.k)), plate = (i <= 1 && e.flatA && a.v === e.a.v) || (b.v === e.b.v && e.flatB);
        links.push([a.v, b.v, L, e.line.g * (1 - Math.min(0.5, k * e.line.w * 0.42)) * (plate ? 0.62 : 1)]);
        if (i && q[i - 1].v !== a.v) bends.push([q[i - 1].v, a.v, b.v, Math.hypot(a.x - q[i - 1].x, a.z - q[i - 1].z), L, 1 / K.crest]);
      }
    }
    for (const n of nodes) if (n.kind === 'join' && n.ends.length === 2) {   // a smooth hilltop through a plain joint too
      const side = n.ends.map(([e, d]) => { const p = d > 0 ? e.pts[1] : e.pts[e.pts.length - 2]; return [p.v, Math.hypot(p.x - n.x, p.z - n.z), e.line.K.crest]; });
      bends.push([side[0][0], n.v, side[1][0], side[0][1], side[1][1], 1 / side[0][2]]);
    }
    for (let i = 0; i < y.length; i++) { tgt[i] = stiff[i] ? tgt[i] / stiff[i] : 0; y[i] = Math.max(tgt[i], min[i]); }
    for (const p of C.pins) for (const e of pieces) if (e.line.id === p.road || e.line.group === p.road) {
      let best = null, d = 30; for (const q of e.pts) { const f = Math.hypot(q.x - p.x, q.z - p.z); if (f < d) { d = f; best = q; } }
      if (best) { tgt[best.v] = p.y; stiff[best.v] = 6; y[best.v] = p.y; }
      if (p.to) {                                                       // a high deck: straight from one height to the other
        const a = e.line.path.nearest(p.x, p.z).s, b = e.line.path.nearest(p.to.x, p.to.z).s;
        for (const q of e.pts) { const t = (q.ls - a) / (b - a); if (t >= 0 && t <= 1) { tgt[q.v] = y[q.v] = p.y + (p.to.y - p.y) * t; stiff[q.v] = 3; } }
      }
    }
    const find = (line, s) => {
      for (const e of pieces) if (e.line === line) {
        let q = s - e.s0; if (line.path.closed && q < -1e-6) q += line.path.length;
        if (q >= -1e-6 && q <= e.len + 1e-6) for (let i = 0; i + 1 < e.pts.length; i++) if (q <= e.pts[i + 1].s + 1e-6) return { e, i, a: e.pts[i], b: e.pts[i + 1], t: Utils.clamp((q - e.pts[i].s) / (e.pts[i + 1].s - e.pts[i].s || 1), 0, 1) };
      }
      return null;
    };
    for (const o of over) {
      const u = find(o.up, o.us), l = find(o.low, o.ls); if (!u || !l) continue;
      const share = o.up.kind === 'motorway' ? 0.82 : l.e.line.tunnels.length ? 0.03 : 0.6;
      cross.push([u.a.v, u.b.v, u.t, l.a.v, l.b.v, l.t, CITY_RULES.over, share]); o.u = u; o.l = l;
    }
    // where two roads leave a crossing side by side their surfaces are one; the two ways of one line from the crossing on are not side by side
    for (const n of nodes) for (const [e, d] of n.ends) for (const [f, g] of n.ends) {
      if (e.line === f.line || (e.line.w > f.line.w || (e.line.w === f.line.w && e.line.id > f.line.id))) continue;
      const q = d > 0 ? e.pts : e.pts.slice().reverse(), o = g > 0 ? f.pts : f.pts.slice().reverse();
      for (let i = 1; i < q.length && Math.abs(q[i].s - q[0].s) < 170; i++) {
        let best = null, bd = 1e9;
        for (let j = 0; j + 1 < o.length && Math.abs(o[j].s - o[0].s) < 190; j++) {
          const dx = o[j + 1].x - o[j].x, dz = o[j + 1].z - o[j].z, t = Utils.clamp(((q[i].x - o[j].x) * dx + (q[i].z - o[j].z) * dz) / (dx * dx + dz * dz || 1), 0, 1), r = Math.hypot(q[i].x - o[j].x - dx * t, q[i].z - o[j].z - dz * t);
          if (r < bd) { bd = r; best = [o[j].v, o[j + 1].v, t]; }
        }
        if (bd > (e.line.w + f.line.w) / 2 + 3) break;
        if (q[i].v !== n.v) glue.push([q[i].v, best[0], best[1], best[2]]);
      }
    }
    // the two halves of the motorway are one deck
    const other = pieces.filter((e) => e.line.kind === 'motorway' && e.line.dir < 0).flatMap((e) => e.pts.slice(1).map((b, i) => [e.pts[i], b]));
    for (const e of pieces) if (e.line.kind === 'motorway' && e.line.dir > 0) for (const p of e.pts) {
      let best = null, bd = 1e9; for (const [a, b] of other) { if (Math.abs(a.x - p.x) > 30 || Math.abs(a.z - p.z) > 30) continue; const dx = b.x - a.x, dz = b.z - a.z, t = Utils.clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), r = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); if (r < bd) { bd = r; best = [a.v, b.v, t]; } }
      if (best) glue.push([p.v, best[0], best[1], best[2]]);
    }
    this.solve(y, tgt, stiff, min, links, bends, glue, cross);
    for (const n of nodes) n.y = y[n.v];
    for (const e of pieces) for (const p of e.pts) p.y = y[p.v];
  },

  // every height is pulled to the land and to its neighbours, then the rules are applied again and again until they hold together
  solve(out, tgt0, stiff0, min0, links, bends, glue, cross) {
    const N = out.length, y = Float64Array.from(out), tgt = Float64Array.from(tgt0), stiff = Float64Array.from(stiff0), min = Float64Array.from(min0);
    const column = (l, k, A) => { const a = new A(l.length); for (let i = 0; i < l.length; i++) a[i] = l[i][k]; return a; };
    const flat = (l, idx) => ({ n: l.length, i: idx.map((k) => column(l, k, Int32Array)), f: l.length ? l[0].map((_, k) => column(l, k, Float64Array)) : [] });
    const K = flat(links, [0, 1]), B = flat(bends, [0, 1, 2]), G = flat(glue, [0, 1, 2]), wsum = new Float64Array(N), acc = new Float64Array(N);
    const [ka, kb] = K.i, kL = K.f[2], kg = K.f[3], kw = kL.map((L) => 1 / L), [ba, bb, bc] = B.i, bl = new Float64Array(B.n), bm = new Float64Array(B.n), [ga, gu, gv] = G.i, gt = G.f[3];
    for (let i = 0; i < B.n; i++) { const L = B.f[3][i], M = B.f[4][i]; bl[i] = B.f[5][i] * L * M / 2; bm[i] = L / (L + M); }
    for (let i = 0; i < K.n; i++) { wsum[ka[i]] += kw[i]; wsum[kb[i]] += kw[i]; }
    // flat copies: the rules run some 1000 times over 9000 links
    const km = new Float64Array(K.n); for (let i = 0; i < K.n; i++) km[i] = kg[i] * kL[i];
    const X = flat(cross, [0, 1, 3, 4]), [xa, xb, xc, xd] = X.i, xt = X.f[2], xu = X.f[5], xg = X.f[6], xs = X.f[7], low = []; for (let i = 0; i < N; i++) if (min[i] > -1e8) low.push(i);
    let back = false;                                                  // to and fro, so that a long climb settles soon
    const rules = (loose) => {
      back = !back;
      for (let i = 0; i < G.n; i++) { const a = ga[i], u = gu[i], v = gv[i], t = gt[i], d = y[u] + (y[v] - y[u]) * t - y[a]; y[a] += d * 0.8; y[u] -= d * 0.2 * (1 - t); y[v] -= d * 0.2 * t; }
      for (let i = 0; i < X.n; i++) { const a = xa[i], b = xb[i], t = xt[i], c = xc[i], d = xd[i], u = xu[i], share = xs[i], m = xg[i] - (y[a] + (y[b] - y[a]) * t - y[c] - (y[d] - y[c]) * u); if (m > 0) { y[a] += m * share; y[b] += m * share; y[c] -= m * (1 - share); y[d] -= m * (1 - share); } }
      for (let j = 0; j < B.n; j++) {
        const i = back ? B.n - 1 - j : j, a = ba[i], b = bb[i], c = bc[i], d = y[b] - y[a] - (y[c] - y[a]) * bm[i], lim = bl[i] * loose, over = d > lim ? d - lim : d < -lim ? d + lim : 0;
        if (over) { y[b] -= over * 0.5; y[a] += over * 0.25; y[c] += over * 0.25; }
      }
      for (let j = 0; j < K.n; j++) { const i = back ? K.n - 1 - j : j, a = ka[i], b = kb[i], d = y[b] - y[a], m = km[i], over = d > m ? d - m : d < -m ? d + m : 0; if (over) { y[b] -= over / 2; y[a] += over / 2; } }
      for (let k = 0; k < low.length; k++) { const i = low[k]; if (y[i] < min[i]) y[i] = min[i]; }
    };
    for (let it = 0; it < 160; it++) {
      acc.fill(0);
      for (let i = 0; i < K.n; i++) { const a = ka[i], b = kb[i], w = kw[i]; acc[a] += y[b] * w; acc[b] += y[a] * w; }
      for (let i = 0; i < N; i++) if (wsum[i]) y[i] += ((stiff[i] * tgt[i] + acc[i]) / (stiff[i] + wsum[i]) - y[i]) * 0.65;
      rules(1); rules(1); rules(1);
    }
    // done as soon as no road is steeper than its rule by more than a hundredth of the way
    const settled = () => { for (let i = 0; i < K.n; i++) if (Math.abs(y[kb[i]] - y[ka[i]]) > (kg[i] * 1.06 + 0.002) * kL[i]) return false; for (const [a, b, t, c, d, u, gap] of cross) if (y[a] + (y[b] - y[a]) * t - y[c] - (y[d] - y[c]) * u < gap - 0.15) return false; return true; };
    for (let it = 0; it < 900; it++) { rules(1.25); if (it % 20 === 19 && settled()) break; }
    for (let i = 0; i < N; i++) out[i] = y[i];
  },

  // ---------- bridges and tunnels, final roads ----------
  split(pieces, nodes, over) {
    const R = CITY_RULES, up = new Map();
    for (const o of over) if (o.u) { let l = up.get(o.u.e); if (!l) up.set(o.u.e, l = []); l.push({ s: o.u.a.s + (o.u.b.s - o.u.a.s) * o.u.t, half: o.low.w / 2 + 9 }); }
    const roads = [];
    for (const e of pieces) {
      const q = e.pts, n = q.length - 1, high = e.line.kind === 'motorway' || e.line.kind === 'ramp' ? R.viaduct : R.embankment, lv = [];
      for (let i = 0; i < n; i++) {
        const a = q[i], b = q[i + 1], m = (p) => (p.tun && p.nat - p.y > R.tunnelDepth ? 2 : p.sea || (e.line.kind !== 'seabed' && p.y - p.nat > high) ? 1 : 0);
        let v = m(a) === 2 && m(b) === 2 ? 2 : m(a) === 1 || m(b) === 1 ? 1 : 0;
        for (const o of up.get(e) || []) if (v !== 2 && b.s > o.s - o.half && a.s < o.s + o.half) v = 1;
        lv.push(v);
      }
      // no scraps: a short piece of ground between two bridges, or before a crossing, belongs to the bridge
      const short = (from, to) => q[to].s - q[from].s < 26;
      for (let i = 0; i < n;) { let j = i; while (j < n && lv[j] === lv[i]) j++; if (lv[i] === 0 && short(i, j) && (i > 0 && lv[i - 1] === 1) && (j < n && lv[j] === 1)) for (let k = i; k < j; k++) lv[k] = 1; i = j; }
      let from = 0, a = e.a, part = 0;
      for (let i = 1; i <= n; i++) {
        if (i < n && lv[i] === lv[from]) continue;
        let b = e.b;
        if (i < n) { b = { id: `${e.line.id}/${e.a.id}/${++part}`, x: q[i].x, z: q[i].z, y: q[i].y, kind: 'join', r: 0 }; nodes.push(b); }
        const pts = q.slice(from, i + 1).map((p) => ({ x: p.x, y: p.y, z: p.z, s: p.s - q[from].s, tx: p.tx, tz: p.tz, w: e.line.w, k: p.k, g: 0 }));
        roads.push({ line: e.line, a, b, level: ['ground', 'bridge', 'tunnel'][lv[from]], pts, length: pts[pts.length - 1].s });
        from = i; a = b;
      }
    }
    for (const r of roads) for (let i = 0; i < r.pts.length; i++) { const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(r.pts.length - 1, i + 1)]; r.pts[i].g = (b.y - a.y) / (b.s - a.s || 1); }
    return roads;
  },

  // the land is cut and filled so that it meets every road, and never stands above one
  shape(T, roads, plots) {
    const R = CITY_RULES, n = T.h.length, sum = new Float32Array(n), wt = new Float32Array(n), far = new Float32Array(n).fill(1e9), lim = new Float32Array(n).fill(1e9), nat = T.natural = T.h.slice();
    const seg = (a, b, hw, mode) => {
      const reach = mode === 'deck' ? hw + 5 : hw + R.flat + R.slope + 26, box = [Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)];
      const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
      const deck = mode === 'deck', ax = a.x, az = a.z, ay = a.y, dy = b.y - a.y, G = T.step, most = (reach + 0.01) * (reach + 0.01);
      const i0 = Math.max(0, Math.ceil((box[0] - reach - T.x0) / G)), i1 = Math.min(T.nx - 1, Math.floor((box[2] + reach - T.x0) / G)), j0 = Math.max(0, Math.ceil((box[1] - reach - T.z0) / G)), j1 = Math.min(T.nz - 1, Math.floor((box[3] + reach - T.z0) / G));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = T.x0 + i * G, z = T.z0 + j * G; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - ax - dx * t, ez = z - az - dz * t, e2 = ex * ex + ez * ez; if (e2 > most) continue;                 // the corners of the box
        const k = j * T.nx + i, d = Math.sqrt(e2) - hw, y = ay + dy * t;
        if (deck) { if (d < 5 && y - 1.4 < lim[k]) lim[k] = y - 1.4; continue; }
        if (d < R.flat && y - 0.14 < lim[k]) lim[k] = y - 0.14;
        if (d < reach - hw) { const e = d > 0 ? d + 1.5 : 1.5, w = 1 / (e * e * e); sum[k] += (y - 0.14) * w; wt[k] += w; if (d < far[k]) far[k] = d; }
      }
    };
    for (const r of roads) {
      const q = r.pts, hw = r.line.w / 2;
      for (let i = 0; i + 1 < q.length; i++) {
        if (r.level === 'ground') seg(q[i], q[i + 1], hw, 'ground');
        else if (r.level === 'bridge') seg(q[i], q[i + 1], hw, 'deck');
        else if ((q[i].s < 13 && r.a.open) || (q[i + 1].s > r.length - 13 && r.b.open)) seg(q[i], q[i + 1], hw, 'ground');   // the mouth of a tunnel
      }
    }
    for (const p of plots) for (const s of [-1, 1]) {
      const c = { x: p.x + Math.cos(p.a) * s * p.w * 0.25, z: p.z - Math.sin(p.a) * s * p.w * 0.25 }, f = { x: Math.sin(p.a) * p.d * 0.5, z: Math.cos(p.a) * p.d * 0.5 };
      seg({ x: c.x - f.x, z: c.z - f.z, y: p.y }, { x: c.x + f.x, z: c.z + f.z, y: p.y }, p.w * 0.25, 'ground');
    }
    for (let k = 0; k < n; k++) {
      if (wt[k]) {
        const y = sum[k] / wt[k], wet = T.wet[k] && nat[k] < T.water[T.wet[k] - 1].y + 0.3 && y > nat[k];     // a bank never fills a river
        const d = Math.max(0, far[k] - (wet ? 0 : R.flat)), w = wet ? 7 : R.slope + Math.min(26, Math.abs(y - nat[k]) * 2.2);
        T.h[k] = Utils.lerp(y, nat[k], Utils.smooth(d / w));
      }
      if (T.h[k] > lim[k]) T.h[k] = lim[k];
    }
    // holes: cells of the land that would hang in the mouth of a tunnel
    T.hole = new Uint8Array(n);
    for (const r of roads) if (r.level === 'tunnel') for (const p of r.pts) for (let d = -r.line.w / 2 - 1; d <= r.line.w / 2 + 1; d += 3) {
      const x = p.x - p.tz * d, z = p.z + p.tx * d; if (this.sample(T, x, z) < p.y + 5.2) T.hole[Math.floor((z - T.z0) / T.step) * T.nx + Math.floor((x - T.x0) / T.step)] = 1;
    }
  },
};
