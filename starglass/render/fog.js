'use strict';

// Starglass — the picture of the fog (what a side has seen is sim/fog.js): slow painted clouds over the unseen, a cold dusk over what is
// seen but not in sight. The map ends in the same clouds, not in a straight side. The edge is a smoothed field torn by drifting noise: soft and never along a tile. Used by render/mapview.js.
//   FogView.set(w, h, seen: Uint8Array 0 unseen · 1 seen · 2 in sight; null: no fog, only the clouds round the map, l: 1 = the dark under the ice) · FogView.draw(ctx, view, now) · FogView.clear()
const FogView = (() => {
  const Q = 2;                                   // cells of the field a tile
  let w = 0, h = 0, F = null, D = null, pic = null, g = null, img = null, area = null, last = -1e9, tex = null, step = 6, low = false;

  function smooth(a, W, H, r, passes) {
    const t = new Float32Array(a.length), k = 1 / (2 * r + 1);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -r; i <= r; i++) s += a[y * W + Math.min(W - 1, Math.max(0, x + i))]; t[y * W + x] = s * k; }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[Math.min(H - 1, Math.max(0, y + i)) * W + x]; a[y * W + x] = s * k; }
    }
    return a;
  }
  function set(W, H, seen, l) {
    low = l > 0;
    w = W * Q; h = H * Q; F = new Float32Array(w * h); D = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = seen ? seen[(y >> 1) * W + (x >> 1)] : 2; F[y * w + x] = s ? 0 : 1; D[y * w + x] = s === 2 ? 0 : 1; }
    smooth(F, w, h, 1, 3); smooth(D, w, h, 1, 3); last = -1e9; tex = Paint.tex();
  }
  const ss = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };

  function render(now) {
    const { x0, y0, W, H } = area, d = img.data, N = tex.N, M = N - 1, T = tex.F, drift = now * 0.0011;
    const S = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, a = (iy & M) * N, b = ((iy + 1) & M) * N, i = ix & M, j = (ix + 1) & M, p = T[a + i], q = T[b + i], u = p + (T[a + j] - p) * fx; return u + (q + (T[b + j] - q) * fx - u) * fy; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = x0 + i * step, y = y0 + j * step, o = (j * W + i) * 4;
      const n1 = S(x * 0.42 + drift * 3, y * 0.52 + 40), n2 = S(x * 1.05 - drift * 5 + 200, y * 1.35 + drift + 90);
      const u = Math.max(0, Math.min(w - 1.01, (x + n2 * 12) * Q / TILE - 0.5)), v = Math.max(0, Math.min(h - 1.01, (y + n1 * 14) * Q / TILE - 0.5)), iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, k = iv * w + iu;
      const a = (1 - fu) * (1 - fv), b = fu * (1 - fv), c = (1 - fu) * fv, e = fu * fv;
      const out = Math.max(-x, x - w / Q * TILE, -y, y - h / Q * TILE) / TILE + Math.max(0, S(x * 0.17 + 60, y * 0.17 + 210) + 0.25) * 1.9, rim = out < -1.9 ? 0 : Math.min(1.3, 1 + out * 0.52);      // closed at the border itself, open two tiles inside
      const f = Math.max(rim, F[k] * a + F[k + 1] * b + F[k + w] * c + F[k + w + 1] * e), dim = D[k] * a + D[k + 1] * b + D[k + w] * c + D[k + w + 1] * e;
      const cloud = ss(0.30, 0.74, f + n1 * 0.13 + n2 * 0.09), shade = ss(0.2, 0.9, dim + n1 * 0.08) * (low ? 0.24 : 0.40);
      // clouds: rolls lit from above on a deep violet
      const r = S(x * 0.62 + n2 * 16 - drift * 4, y * 1.0 + n1 * 18), up = S(x * 0.62 + n2 * 16 - drift * 4 + 3, y * 1.0 + n1 * 18 + 8), lit = Math.max(-0.5, Math.min(1, (r - up) * 2.0 + r * 0.55 + 0.1));
      const al = cloud + shade * (1 - cloud); if (al < 0.004) { d[o + 3] = 0; continue; }
      const cr = 58 + lit * 50 + n1 * 8, cg = 60 + lit * 46 + n1 * 6, cb = 104 + lit * 52, q = cloud / al;
      if (low) { const dr = 14 + lit * 20 + n1 * 5, dg = 17 + lit * 25 + n1 * 6, db = 44 + lit * 40 + n1 * 8; d[o] = 8 + (dr - 8) * q; d[o + 1] = 8 + (dg - 8) * q; d[o + 2] = 30 + (db - 30) * q; d[o + 3] = al * 255; continue; }
      d[o] = 30 + (cr - 30) * q; d[o + 1] = 32 + (cg - 32) * q; d[o + 2] = 78 + (cb - 78) * q; d[o + 3] = al * 255;
    }
    g.putImageData(img, 0, 0);
  }

  // ctx in device px; the picture covers the view and a margin, so a drag does not redraw it each frame
  function draw(ctx, v, now) {
    if (!F) return;
    const m = 128, s = v.zoom < 0.8 ? 8 : 6;
    if (!area || s !== step || v.x0 < area.x0 || v.y0 < area.y0 || v.x1 > area.x0 + (area.W - 1) * step || v.y1 > area.y0 + (area.H - 1) * step) {
      step = s; const W = Math.ceil((v.x1 - v.x0 + 2 * m) / s) + 2, H = Math.ceil((v.y1 - v.y0 + 2 * m) / s) + 2;
      if (!pic) { pic = document.createElement('canvas'); g = pic.getContext('2d'); }
      if (pic.width !== W || pic.height !== H) { pic.width = W; pic.height = H; img = g.createImageData(W, H); }
      area = { x0: Math.floor((v.x0 - m) / s) * s, y0: Math.floor((v.y0 - m) / s) * s, W, H }; last = -1e9;
    }
    if (now - last > FOG_REDRAW_MS) { last = now; render(now); }
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(pic, (area.x0 - step / 2 - v.x0) * v.k, (area.y0 - step / 2 - v.y0) * v.k, area.W * step * v.k, area.H * step * v.k);
  }
  function release() { if (pic) pic.width = pic.height = 0; pic = null; area = null; }
  function clear() { F = null; release(); }
  return { set, draw, clear, release, get on() { return !!F; } };
})();
