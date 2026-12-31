'use strict';

// Starglass — the painter of the ground, pixel by pixel: no DOM, so a Node check can look at the same picture (tools/checks/grid.js).
// It reads the fine ground of MapBuild (never the tiles): every kind of ground is a soft field, bent by noise, and where two meet
// they push into each other by their own texture. One light from the upper left makes the relief; mountains are a height field seen
// at a slant, so no two are alike and nothing is stamped. Used by render/ground.js.
//   Paint.region(build, layer, x, y, w, h) → a generator; yields now and then, returns Uint8ClampedArray RGBA (w × h)
//   x, y, w, h in ground pixels: PAINT_PX of them a tile
const PAINT_PX = 32;
const Paint = (() => {
  const N = 512, M = N - 1;
  const { floor, min, max, abs, sqrt, exp, round, ceil } = Math;
  let F = null, R = null, B = null, C = null;     // seamless textures: soft noise, ridges, brush strokes (all −1…1), cracks (0…1)

  // periodic gradient noise, several octaves; ridge: sharp crests
  function noiseTex(seed, period, oct, ridge) {
    const out = new Float32Array(N * N);
    let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++, period *= 2, amp *= 0.5) {
      const p = period, gx = new Float32Array(p * p), gy = new Float32Array(p * p);
      for (let i = 0; i < p * p; i++) { const a = hash2(i, o, seed) * 6.2832; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
      const k = p / N;
      for (let y = 0; y < N; y++) {
        const fy = y * k, iy = floor(fy), ty = fy - iy, j0 = iy * p, j1 = ((iy + 1) % p) * p, v = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
        for (let x = 0; x < N; x++) {
          const fx = x * k, ix = floor(fx), tx = fx - ix, i1 = (ix + 1) % p, u = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
          const a = gx[j0 + ix] * tx + gy[j0 + ix] * ty, b = gx[j0 + i1] * (tx - 1) + gy[j0 + i1] * ty;
          const c = gx[j1 + ix] * tx + gy[j1 + ix] * (ty - 1), d = gx[j1 + i1] * (tx - 1) + gy[j1 + i1] * (ty - 1);
          let n = (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v) * 1.5;
          if (ridge) n = 1 - min(1, abs(n) * 1.9) * 2;
          out[y * N + x] += n * amp;
        }
      }
      sum += amp;
    }
    for (let i = 0; i < out.length; i++) out[i] /= ridge ? sum : sum * 0.62;
    return out;
  }

  // brush strokes: white noise smeared along a slowly turning direction, as a dry brush does
  function brushTex(flow) {
    const src = new Float32Array(N * N), out = new Float32Array(N * N);
    for (let i = 0; i < src.length; i++) src[i] = hash2(i & M, i >> 9, 5) * 2 - 1;
    let sq = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = 0.5 + flow[y * N + x] * 1.1, dx = Math.cos(a), dy = Math.sin(a);
      let s = 0;
      for (let k = -6; k <= 6; k++) { const Y = y + round(dy * k), X = x + round(dx * k), g = 7 - abs(k); s += (src[(Y & M) * N + (X & M)] * 2 + src[((Y + 1) & M) * N + (X & M)] + src[(Y & M) * N + ((X + 1) & M)]) * g; }
      out[y * N + x] = s; sq += s * s;
    }
    const f = 0.42 / sqrt(sq / out.length);
    for (let i = 0; i < out.length; i++) out[i] = max(-1, min(1, out[i] * f));
    return out;
  }

  // distance to the border between scattered cells: cracks of the ice
  function crackTex() {
    const out = new Float32Array(N * N), g = 6, s = N / g;
    const at = (i, j) => { const a = ((i % g) + g) % g, b = ((j % g) + g) % g; return [(i + 0.1 + hash2(a, b, 71) * 0.8) * s, (j + 0.1 + hash2(a, b, 72) * 0.8) * s]; };
    for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) {
      const near = [];
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) near.push(at(i + a, j + b));
      for (let y = ceil(j * s); y < (j + 1) * s; y++) for (let x = ceil(i * s); x < (i + 1) * s; x++) {
        let d1 = 1e9, d2 = 1e9;
        for (const p of near) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        out[y * N + x] = min(1, (d2 - d1) / 40);
      }
    }
    return out;
  }

  function init() {
    if (F) return;
    F = noiseTex(11, 4, 6, false); R = noiseTex(23, 5, 5, true); B = brushTex(F); C = crackTex();
  }

  function S(T, x, y) {
    const ix = floor(x), iy = floor(y), fx = x - ix, fy = y - iy;
    const x0 = ix & M, x1 = (ix + 1) & M, y0 = (iy & M) * N, y1 = ((iy + 1) & M) * N;
    const a = T[y0 + x0], c = T[y1 + x0], t = a + (T[y0 + x1] - a) * fx;
    return t + (c + (T[y1 + x1] - c) * fx - t) * fy;
  }
  const ss = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };

  const rd = (a, q, pw, c00, c10, c01, c11) => a[q] * c00 + a[q + 1] * c10 + a[q + pw] * c01 + a[q + pw + 1] * c11;

  // three passes of a small box blur over a patch
  function blur(a, w, h, r, passes) {
    const t = new Float32Array(a.length), k = 1 / (2 * r + 1);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += a[y * w + min(w - 1, max(0, x + i))]; t[y * w + x] = s * k; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[min(h - 1, max(0, y + i)) * w + x]; a[y * w + x] = s * k; }
    }
    return a;
  }

  // the fine ground round a region as soft fields, one for each kind present
  function patch(fine, cell, x, y, w, h) {
    const m = 11, x0 = floor(x / cell) - m, y0 = floor(y / cell) - m, pw = ceil(w / cell) + 2 * m + 2, ph = ceil(h / cell) + 2 * m + 2;
    const kinds = [], byKind = {}, dist = new Float32Array(pw * ph), tone = new Float32Array(pw * ph);
    let rock = 0;
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
      const id = min(fine.h - 1, max(0, y0 + j)) * fine.w + min(fine.w - 1, max(0, x0 + i)), k = fine.mat[id], o = j * pw + i;
      if (!byKind[k]) { byKind[k] = new Float32Array(pw * ph); kinds.push(k); }
      byKind[k][o] = 1; dist[o] = fine.dist[id]; tone[o] = fine.tone[id] / 255; rock = max(rock, dist[o]);
    }
    for (const k of kinds) blur(byKind[k], pw, ph, k === T_ICE || k === T_WATER || k === T_MOUNTAIN ? 1 : 2, k === T_ICE || k === T_WATER ? 2 : 3);      // shallow water runs out softly into the deep
    if (rock) blur(dist, pw, ph, 1, 2);
    blur(tone, pw, ph, 2, 2);
    return { x0, y0, w: pw, h: ph, kinds, f: kinds.map((k) => byKind[k]), dist, tone, rock };
  }

  // for each pixel of a region the distance (px) to the middle of a road, minus its half width there
  function roadField(roads, X, Y, W, H) {
    let d = null;
    const reach = 22;
    for (const r of roads) {
      const p = r.pts;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i] * PAINT_PX - X, y = p[i + 1] * PAINT_PX - Y, hw = p[i + 2] * PAINT_PX, Rr = hw + reach;
        if (x < -Rr || y < -Rr || x > W + Rr || y > H + Rr) continue;
        if (!d) d = new Float32Array(W * H).fill(99);
        const x0 = max(0, ceil(x - Rr)), x1 = min(W - 1, floor(x + Rr)), y1 = min(H - 1, floor(y + Rr));
        for (let j = max(0, ceil(y - Rr)); j <= y1; j++) {
          const dy = (j - y) * (j - y);
          for (let k = x0, o = j * W + x0; k <= x1; k++, o++) { const v = sqrt((k - x) * (k - x) + dy) - hw; if (v < d[o]) d[o] = v; }
        }
      }
    }
    return d;
  }

  const LX = -0.58, LY = -0.46, LZ = 0.67;           // the light: from the upper left, half way up
  const MID = TERRAIN_IDS.map((id) => TERRAIN[id].mid);
  const PUSH = [-1, 1, 0.4, 1, 0.6, 0.8, -0.8, 1.2, 0.7, -0.6, 1.1];   // which way a kind's own texture bends its edge: by the kind, never by its order in a chunk
  const RISE = 34;                                   // px of height for a tile of depth into a mountain

  function* region(build, l, X, Y, W, H) {
    init();
    const L = build.layers[l], cell = PAINT_PX / MapBuild.FINE;
    let P = patch(L.fine, cell, X, Y, W, H), below = 0;
    if (P.rock || patch(L.fine, cell, X, Y + H, W, 96).rock) { below = 112; P = patch(L.fine, cell, X, Y, W, H + below); }
    // the Underside: other matter (render/paintbelow.js), and the ground of the layer above, seen by the light it lets through
    const low = l > 0, PB = low ? PaintBelow : null, Q = low ? PB.Q : null, T = low ? { F, R, B, C } : null, U = low ? patch(build.layers[l - 1].fine, cell, X, Y, W, H + below) : null;
    const above = (k) => { const i = U.kinds.indexOf(k); return i < 0 ? null : U.f[i]; }, uw = low && above(T_WATER), ui = low && above(T_ICE), ut = low && above(T_THICKET), um = low && above(T_MOUNTAIN);
    // one pixel more on each side for the slopes; more below, for the mountains that rise into the region
    const w = W + 2, h = H + below + 2, n = w * h, ox = X - 1, oy = Y - 1;
    const Z = new Float32Array(n), RISEN = below ? new Float32Array(n) : null, col = new Float32Array(n * 3), dim = new Float32Array(n), own = low ? new Float32Array(n * 3) : null, lift = below ? new Float32Array(n) : null;
    const road = roadField(L.roads, ox, oy, w, h), is = P.kinds.indexOf(T_SHALLOW), sunk = is >= 0 && L.later.length ? roadField(L.later, ox, oy, w, h) : null;      // streets under the shallow water, until the sea falls
    const K = P.kinds, nk = K.length, f = P.f, wt = new Float32Array(nk), iw = K.indexOf(T_WATER), ii = K.indexOf(T_ICE), im = K.indexOf(T_MOUNTAIN);
    const pw = P.w, inv = 1 / cell;
    let work = 0;
    const lw = (w >> 2) + 2, lh = (h >> 2) + 2, N1 = new Float32Array(lw * lh), N2 = new Float32Array(lw * lh);
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) { const x = ox + i * 4, y = oy + j * 4; N1[j * lw + i] = S(F, x * 0.29 + 31, y * 0.29 + 7); N2[j * lw + i] = S(F, x * 0.31 + 190, y * 0.27 + 340); }
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const x = ox + i, y = oy + j, o = j * w + i;
        const lq = (j >> 2) * lw + (i >> 2), lx = (i & 3) / 4, ly = (j & 3) / 4, l00 = (1 - lx) * (1 - ly), l10 = lx * (1 - ly), l01 = (1 - lx) * ly, l11 = lx * ly;
        const n1 = rd(N1, lq, lw, l00, l10, l01, l11), n2 = rd(N2, lq, lw, l00, l10, l01, l11), n3 = S(F, x * 1.37 + 9, y * 1.31 + 77), n4 = S(F, y * 1.33 + 260, x * 1.29 + 140);
        const b = S(B, x * 0.83 + y * 0.17, y * 0.86 - x * 0.14), b2 = S(B, x * 0.37 - y * 0.21 + 90, y * 0.41 + x * 0.23);
        // the place read from the fields is bent: broad bends, then small ones
        const u = (x + n1 * 15 + n3 * 9) * inv - P.x0 - 0.5, v = (y + n2 * 15 + n4 * 9) * inv - P.y0 - 0.5;
        const iu = max(0, min(pw - 2, floor(u))), iv = max(0, min(P.h - 2, floor(v)));
        const fu = min(1, max(0, u - iu)), fv = min(1, max(0, v - iv)), q = iv * pw + iu;
        const c00 = (1 - fu) * (1 - fv), c10 = fu * (1 - fv), c01 = (1 - fu) * fv, c11 = fu * fv;
        let top = 0;
        for (let k = 0; k < nk; k++) { let a = rd(f[k], q, pw, c00, c10, c01, c11); if (a > 0.004) a += PUSH[K[k]] * (b * 0.09 + n3 * 0.16); else a = 0; wt[k] = a; if (a > top) top = a; }
        let sum = 0;
        for (let k = 0; k < nk; k++) { const a = wt[k] - top + 0.42; wt[k] = a > 0 ? a * a : 0; sum += wt[k]; }
        let r = 0, g = 0, bl = 0, z = n2 * 7 + n1 * 5, sh = 0, up = 0, er = 0, eg = 0, eb = 0;
        const rawW = iw < 0 ? 0 : rd(f[iw], q, pw, c00, c10, c01, c11), rawI = ii < 0 ? 0 : rd(f[ii], q, pw, c00, c10, c01, c11), rawS = is < 0 ? 0 : rd(f[is], q, pw, c00, c10, c01, c11), wet = rawW + rawI + rawS;
        for (let k = 0; k < nk; k++) {
          const a = wt[k] / sum; if (!a) continue;
          const t = K[k], m = MID[t];
          if (low) {
            let D = 0;
            if (t === T_MOUNTAIN) { const mu = max(0, min(pw - 1.01, (x + n1 * 15 + n3 * 2.5) * inv - P.x0 - 0.5)), mv = max(0, min(P.h - 1.01, (y + n2 * 15 + n4 * 2.5) * inv - P.y0 - 0.5)), mi = floor(mu), mj = floor(mv), mx = mu - mi, my = mv - mj; D = rd(P.dist, mj * pw + mi, pw, (1 - mx) * (1 - my), mx * (1 - my), (1 - mx) * my, mx * my); }
            PB.kind(t, x, y, n1, n2, n3, n4, b, b2, D, t === T_WATER ? rawW : rawI, S, T);
            r += Q[0] * a; g += Q[1] * a; bl += Q[2] * a; z += Q[3] * a; sh += Q[4] * a; er += Q[5] * a; eg += Q[6] * a; eb += Q[7] * a; if (Q[8]) up = Q[8] * min(1, a * 1.15);
            continue;
          }
          let cr = m[0], cg = m[1], cb = m[2], dz = 0;
          if (t === T_SNOW) {
            const drift = S(R, x * 0.62 + y * 0.34, y * 1.02 - x * 0.36), far = S(F, x * 0.13 + 77, y * 0.12);
            dz = drift * 2.9 + b * 0.2 + n3 * 1.05; cr += far * 30 + b2 * 7 + b * 3 + drift * 8; cg += far * 20 + b2 * 6 + b * 3 + drift * 6; cb += far * 7 + b2 * 4 + b * 2 + drift * 2;
          } else if (t === T_HEATH) {
            const tuft = S(F, x * 2.6, y * 2.9), old = ss(-0.1, 0.45, S(F, x * 0.55 + 300, y * 0.6 + 20) + b * 0.2), sn = ss(0.12, 0.42, n4 * 0.8 + n1 * 0.6 + b * 0.1);
            dz = tuft * 1.5 + n3 * 1.6 + b * 0.3 + sn * 1.8; cr += old * 15 + b * 8 + b2 * 9 + tuft * 9; cg += old * 6 + b * 8 + b2 * 9 + tuft * 9; cb += -old * 9 + b * 5 + b2 * 9;
            cr += (170 - cr) * sn * 0.85; cg += (177 - cg) * sn * 0.85; cb += (208 - cb) * sn * 0.85;
          } else if (t === T_WOOD || t === T_THICKET) {
            const litter = S(F, x * 1.9 + 50, y * 2.1 + 90), sn = t === T_WOOD ? ss(-0.15, 0.4, n4 + b * 0.2) : ss(0.3, 0.6, n4);
            dz = litter * 1.5 + n3 * 1.5 + b * 0.25; cr += litter * 14 + b2 * 9; cg += litter * 12 + b2 * 9; cb += litter * 4 + b2 * 6;
            cr += (158 - cr) * sn * 0.8; cg += (167 - cg) * sn * 0.8; cb += (202 - cb) * sn * 0.8;
          } else if (t === T_MOUNTAIN) {
            const mu = max(0, min(pw - 1.01, (x + n1 * 15 + n3 * 1.5) * inv - P.x0 - 0.5)), mv = max(0, min(P.h - 1.01, (y + n2 * 15 + n4 * 1.5) * inv - P.y0 - 0.5));
            const mi = floor(mu), mj = floor(mv), mx = mu - mi, my = mv - mj;
            const D = rd(P.dist, mj * pw + mi, pw, (1 - mx) * (1 - my), mx * (1 - my), (1 - mx) * my, mx * my), De = 2.3 * (1 - exp(-D / 1.7)), r1 = S(R, x * 0.36 + n4 * 4, y * 0.31 + n3 * 4), r2 = S(R, x * 0.8 + y * 0.2 + 60, y * 0.52 + 210);
            up = max(0, ss(0.02, 0.5, D) * (De * RISE * (0.66 + 0.92 * r1) + r2 * 13 * min(1, De)) );
            dz = b * 0.3 + n3; cr += b2 * 12 + r1 * 13; cg += b2 * 11 + r1 * 9; cb += b2 * 9 + r1 * 4;
            sh -= max(0, 0.25 - r1) * 0.2 * min(1, De);
          } else if (t === T_ICE) {
            const ck = S(C, x * 0.8 + n3 * 14, y * 0.95 + n4 * 14), sheen = S(F, (x + y) * 0.22, (x - y) * 0.95 + 40), sn = ss(0.12, 0.42, n1 * 0.7 + S(F, x * 0.7 + 5, y * 1.2 + 60) * 0.8 + b * 0.12);
            const crack = (1 - ss(0.015, 0.07, ck)) * ss(-0.25, 0.25, n2 + n4 * 0.4), deep = ss(0.5, 1, wet);
            cr += -deep * 26 + sheen * 24 + crack * 58; cg += -deep * 18 + sheen * 20 + crack * 44; cb += -deep * 8 + sheen * 12 + crack * 30;
            cr += (186 - cr) * sn * 0.72; cg += (194 - cg) * sn * 0.72; cb += (222 - cb) * sn * 0.72;
            dz = sn * 2.2 - crack * 0.8 + b * 0.2;
          } else if (t === T_SHALLOW || (t === T_WATER && rawS > 0.01)) {
            // one sea, deep or shallow: the bottom shows where it is shallow — sand, weed, a net of light, and the streets somebody has left there
            const all = min(1, rawW + rawS), deep = ss(0.46, 1, all + n4 * 0.08), sand = ss(-0.3, 0.4, n1 * 0.8 + n3 * 0.35), weed = ss(0.16, 0.5, n2 * 0.7 + n4 * 0.5 + b * 0.1), p = ss(0.12, 0.86, rawS + n1 * 0.14 + b * 0.05);
            const net = (1 - ss(0.03, 0.2, S(C, x * 1.5 + n3 * 26, y * 1.9 + n4 * 26))) * ss(-0.3, 0.3, n4 + n1 * 0.5) * 0.2, rip = S(F, x * 0.9 + n4 * 12, y * 2.9 + n3 * 12), fo = all + n3 * 0.06 + b * 0.025;
            let sr = 58 + sand * 36 + b2 * 7 - weed * 22, sg = 112 + sand * 28 + b2 * 7 - weed * 20, sb = 128 + sand * 10 + b2 * 5 - weed * 34;
            if (sunk) { const d = sunk[o] + n3 * 8 + n1 * 5, st = ss(5, -4, d) * 0.62, kerb = ss(3, 0, abs(d - 2)) * 0.22, slab = S(R, x * 2.1 + 17, y * 2.3 + 5) * 9; sr += (128 + slab - sr) * st; sg += (142 + slab - sg) * st; sb += (156 + slab - sb) * st; sr -= sr * kerb; sg -= sg * kerb; sb -= sb * kerb * 0.8; }
            sr += (196 - sr) * net; sg += (222 - sg) * net; sb += (226 - sb) * net;
            cr = MID[T_WATER][0]; cg = MID[T_WATER][1]; cb = MID[T_WATER][2]; cr += (sr - cr) * p; cg += (sg - cg) * p; cb += (sb - cb) * p;
            const near = (1 - deep) * (1 - p * 0.45); cr += near * 44; cg += near * 84; cb += near * 70;
            const foam = ss(0.05, 0, abs(fo - 0.56)) * 0.85 + ss(0.028, 0, abs(fo - 0.72)) * ss(-0.1, 0.3, n4) * 0.45, gl = ss(0.3, 0.62, rip) * (0.32 - p * 0.16);
            cr += (206 - cr) * foam + (120 - cr) * gl * (1 - foam); cg += (222 - cg) * foam + (160 - cg) * gl * (1 - foam); cb += (238 - cb) * foam + (200 - cb) * gl * (1 - foam);
            dz = rip * 0.9 - 4;
          } else if (t === T_WATER) {
            const deep = ss(0.46, 1, rawW + n4 * 0.08), rip = S(F, x * 0.9 + n4 * 12, y * 2.9 + n3 * 12), fo = rawW + n3 * 0.06 + b * 0.025;
            cr += (1 - deep) * 44; cg += (1 - deep) * 84; cb += (1 - deep) * 70;
            const foam = ss(0.05, 0, abs(fo - 0.56)) * 0.85 + ss(0.028, 0, abs(fo - 0.72)) * ss(-0.1, 0.3, n4) * 0.45, gl = ss(0.3, 0.62, rip) * 0.32;
            cr += (206 - cr) * foam + (120 - cr) * gl * (1 - foam); cg += (222 - cg) * foam + (160 - cg) * gl * (1 - foam); cb += (238 - cb) * foam + (200 - cb) * gl * (1 - foam);
            dz = rip * 0.9 - 4;
          } else if (t === T_BOG) {
            const pool = ss(0.08, 0.3, S(F, x * 0.75 + 400, y * 1.05 + 130) + n3 * 0.15), tuft = S(F, x * 2.7, y * 2.2);
            cr += tuft * 18 + b * 12 + b2 * 10; cg += tuft * 15 + b * 10 + b2 * 10; cb += tuft * 2 + b2 * 8;
            const gl = ss(0.2, 0.6, S(F, x * 0.5, y * 2.2 + 80)) * 26;
            cr += (46 + gl - cr) * pool; cg += (78 + gl - cg) * pool; cb += (104 + gl - cb) * pool; dz = (1 - pool) * (2.2 + tuft * 1.5 + b * 0.3);
          } else if (t === T_DRIFT) {
            // snow blown up against itself: long steep waves across the way, blue in the hollows, and here and there the top of a pole somebody once followed
            const wave = S(R, x * 0.4 + n4 * 9, y * 0.98 - x * 0.12 + n3 * 9), comb = S(R, x * 0.95 + 300, y * 2.1 + 40), low1 = ss(0.25, -0.75, wave);
            dz = wave * 9.5 + comb * 2.2 + n3 * 0.8; cr += wave * 13 + b * 5; cg += wave * 11 + b * 5; cb += wave * 5 + b * 3;
            cr += (92 - cr) * low1 * 0.72; cg += (112 - cg) * low1 * 0.72; cb += (178 - cb) * low1 * 0.72;
          } else {
            const st = S(R, x * 2.1 + 17, y * 2.3 + 5), sn = ss(0.1, 0.5, n4 + n2 * 0.5 + b * 0.15);
            dz = st * 1.9 + n3 * 1.2 + b * 0.25; cr += st * 12 + b2 * 12; cg += st * 10 + b2 * 11; cb += st * 8 + b2 * 9;
            cr += (170 - cr) * sn * 0.8; cg += (177 - cg) * sn * 0.8; cb += (208 - cb) * sn * 0.8;
          }
          r += cr * a; g += cg * a; bl += cb * a; z += dz * a;
          if (up && t === T_MOUNTAIN) up *= min(1, a * 1.15);
        }
        // the shore: a bank that goes down, a dark wet foot, a bright broken edge of ice
        if (wet > 0.02) {
          z -= ss(0.1, 0.7, wet) * 5.5;
          const foot = ss(0.16, 0, abs(wet - 0.36 + n4 * 0.05)) * 0.12; sh -= foot;
          if (rawI > 0.05) { const rim = ss(0.05, 0, abs(wet - 0.6 + n3 * 0.07)) * 0.4 * ss(-0.3, 0.2, n2 + n4); r += (222 - r) * rim; g += (232 - g) * rim; bl += (244 - bl) * rim; }
        }
        if (low) {
          PB.ceiling(x, y, n1, n2, n3, n4, (uw ? rd(uw, q, pw, c00, c10, c01, c11) : 0) + (ui ? rd(ui, q, pw, c00, c10, c01, c11) * 0.7 : 0), ut ? rd(ut, q, pw, c00, c10, c01, c11) : 0, um ? rd(um, q, pw, c00, c10, c01, c11) : 0, im < 0 ? 0 : min(1, rd(f[im], q, pw, c00, c10, c01, c11)), S, T);
          er += Q[5]; eg += Q[6]; eb += Q[7]; sh += Q[4];
        }
        // the shadow a mountain throws to the lower right
        if (P.rock) {
          const su = max(0, min(pw - 2, round(u - 4))), sv = max(0, min(P.h - 2, round(v - 3)));
          const lee = P.dist[sv * pw + su] - (im < 0 ? 0 : rd(P.dist, q, pw, c00, c10, c01, c11)); if (lee > 0) sh -= min(0.26, lee * 0.2);
        }
        if (road) {
          const d = road[o] + n3 * 6 + n1 * 3 + b * 1.2;
          if (d < 12) {
            const rw = ss(5, -5, d) * (wet > 0.5 ? 0 : 1), bank = ss(9, 4, d) * ss(-2, 3, d) * (wet > 0.4 ? 0 : 1), rut = ss(2.6, 0, abs(road[o] + 6 + n4 * 3)) * ss(-0.2, 0.35, n2 + n4 * 0.7);
            const kr = low ? 112 : 146, kg = low ? 100 : 126, kb = low ? 128 : 132;
            r += (kr + b2 * 16 + b * 8 + n4 * 12 - r) * rw * 0.8; g += (kg + b2 * 13 + b * 7 + n4 * 11 - g) * rw * 0.8; bl += (kb + b2 * 9 + b * 6 + n4 * 10 - bl) * rw * 0.8;
            z += bank * 0.9 - rw * 1.7 - rut * rw * 1; sh -= rut * rw * 0.07; up *= 1 - rw;
          }
        }
        // soot on the Regent's land: greyer, darker, no warmth
        const so = rd(P.tone, q, pw, c00, c10, c01, c11);
        if (so > 0.01) { const y1 = (r * 0.3 + g * 0.55 + bl * 0.15) * 0.70, e = so * (0.8 + n1 * 0.12); r += (y1 * 0.99 - r) * e; g += (y1 * 0.97 - g) * e; bl += (y1 * 1.12 + 5 - bl) * e; }
        if (low) { own[o * 3] = er; own[o * 3 + 1] = eg; own[o * 3 + 2] = eb; }
        const c = o * 3; col[c] = r; col[c + 1] = g; col[c + 2] = bl; Z[o] = z + up; dim[o] = sh; if (below) { lift[o] = up; RISEN[o] = im < 0 ? 0 : min(1, up / 16); }
      }
      work += w; if (work > 5000) { work = 0; yield; }
    }
    const out = new Uint8ClampedArray(W * H * 4), full = new Float32Array((H + below) * 3);
    for (let i = 1; i <= W; i++) {
      let top = H;                                 // the rows below it are painted already (from the front to the back)
      for (let j = H + below; j >= 1; j--) {
        const o = j * w + i, up = below ? lift[o] : 0, sy = round(j - 1 - up);
        if (sy >= top) continue;
        let zx = (Z[o + 1] - Z[o - 1]) * 0.5, zy = (Z[o + w] - Z[o - w]) * 0.5;
        const hill = below ? RISEN[o] : 0, soft = 1 - hill * 0.34; zx *= soft; zy *= soft;
        const len = 1 / sqrt(zx * zx + zy * zy + 1), nz = len;
        let s = (-zx * LX - zy * LY + LZ) * len - LZ + dim[o];
        let r = col[o * 3], g = col[o * 3 + 1], b = col[o * 3 + 2];
        if (low) {                                 // a dim cold light on the slopes, then what shines by itself
          if (hill > 0.05) { const wall = ss(0.75, 0.3, nz) * hill, n = S(B, (X + i) * 1.3, (Y + j) * 0.35); r += (64 + n * 20 - r) * wall * 0.6; g += (100 + n * 26 - g) * wall * 0.6; b += (164 + n * 30 - b) * wall * 0.6; }
          if (s > 0) { const e = min(1, s * 1.7); r += (150 - r) * e * 0.42; g += (172 - g) * e * 0.44; b += (226 - b) * e * 0.46; }
          else { const e = min(1, -s * 1.6); r += (r * 0.3 + 5 - r) * e; g += (g * 0.32 + 6 - g) * e; b += (b * 0.44 + 16 - b) * e; }
          const q = 1 + max(-0.6, min(0.5, s * 1.4)); r += own[o * 3] * q; g += own[o * 3 + 1] * q; b += own[o * 3 + 2] * q;
        } else if (hill > 0.05) {                         // snow lies where the rock is not steep, thicker high up
          const x = X + i, y = Y + j, n = S(F, x * 1.1, y * 1.2) * 0.12 + S(B, x * 0.9, y * 0.9) * 0.07;
          const sn = ss(0.60, 0.80, nz + up * 0.0016 + n + s * 0.3) * hill;
          r += (196 - r) * sn; g += (201 - g) * sn; b += (230 - b) * sn; s += (1 - sn) * hill * -0.05;
        }
        if (low) { /* done above */ } else if (s > 0) { const e = min(1, s * 1.75); r += (250 - r) * e * 0.62; g += (238 - g) * e * 0.60; b += (232 - b) * e * 0.55; }
        else { const e = min(1, -s * 1.5); r += (r * 0.34 + 10 - r) * e; g += (g * 0.36 + 10 - g) * e; b += (b * 0.52 + 26 - b) * e; }
        const to = max(0, sy);
        for (let k = to; k < top; k++) { const p = (k * W + i - 1) * 4; out[p] = r; out[p + 1] = g; out[p + 2] = b; out[p + 3] = 255; }
        top = to; if (!top) break;
      }
      if (!(i & 15)) yield;
    }
    return out;
  }

  // the whole map small, one pixel a fine cell: the mini-map and what shows while a chunk is being painted
  function overview(build, l) {
    init();
    const f = build.layers[l].fine, out = new Uint8ClampedArray(f.w * f.h * 4), low = l > 0, map = low ? PaintBelow.MAP : TERRAIN_IDS.map((id) => TERRAIN[id].map), up = low ? build.layers[l - 1].fine.mat : null;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const i = y * f.w + x, c = map[f.mat[i]], d = f.dist[i], lee = d - f.dist[max(0, y - 2) * f.w + max(0, x - 2)];
      const wet = up && (up[i] === T_WATER || up[i] === T_ICE) ? 0.34 : 0, k = 1 + S(F, x * 3.1, y * 3.3) * 0.09 + (low ? wet * (f.mat[i] === T_MOUNTAIN ? 0.6 : 1) : max(-0.35, min(0.5, lee * 0.5))), so = f.tone[i] / 255 * 0.6, g = (c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15) * 0.82;
      out[i * 4] = (c[0] + (g - c[0]) * so) * k; out[i * 4 + 1] = (c[1] + (g * 0.97 - c[1]) * so) * k; out[i * 4 + 2] = (c[2] + (g * 1.14 - c[2]) * so) * k; out[i * 4 + 3] = 255;
    }
    for (const r of build.layers[l].roads) for (let i = 0; i < r.pts.length; i += 3) {
      const x = floor(r.pts[i] * MapBuild.FINE), y = floor(r.pts[i + 1] * MapBuild.FINE); if (x < 0 || y < 0 || x >= f.w || y >= f.h) continue;
      const p = (y * f.w + x) * 4; out[p] = 142; out[p + 1] = 122; out[p + 2] = 122;
    }
    return { w: f.w, h: f.h, data: out };
  }

  const all = (gen) => { for (;;) { const s = gen.next(); if (s.done) return s.value; } };
  return { init, region, overview, all, noise: (x, y) => { init(); return S(F, x, y); }, ridge: (x, y) => { init(); return S(R, x, y); }, tex: () => { init(); return { F, R, B, C, N }; } };
})();
