#!/usr/bin/env node
'use strict';
// Draft pictures of the cars without a browser: a small z-buffer in Node with a made-up studio light. For the shapes only, not for light or materials.
// Run: node vesper-drive/tools/look-draft.js out.png [cars=all] [view=front] [cols=4] [look as JSON] [detail=0]     views: front rear side nose tail top wheel
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), root = path.join(__dirname, '..');
const ctx = vm.createContext({ console, THREE: require('../lib/three.min.js'), Materials: { level: 'high', cfg: () => ({}) } }); ctx.THREE.ColorManagement.legacyMode = false;
vm.runInContext(['constants.js', 'data/cars.js', 'data/car-shapes.js', 'render/car-geo.js', 'render/car-parts.js', 'render/car3d.js'].map((f) => fs.readFileSync(path.join(root, f), 'utf8').replace("'use strict';", '')).join('\n') + '\nglobalThis.G = { CAR_IDS, TRAFFIC_IDS, CarGeo, CarParts, Car3D };', ctx);
const { CAR_IDS, TRAFFIC_IDS, CarGeo, CarParts, Car3D } = ctx.G, [out, cars = 'all', view = 'front', cols = 4, look = '{}', detail = 0] = process.argv.slice(2);
const ids = cars === 'all' ? CAR_IDS : cars === 'traffic' ? TRAFFIC_IDS : cars.split(','), W = +process.env.TILE || 480, H = W * 5 / 8, SS = 2, C = Math.min(+cols, ids.length), R = Math.ceil(ids.length / C), img = Buffer.alloc(W * C * H * R * 3, 30);
const VIEW = { front: [0.62, 1.15, 6.2, 0.55, 34], rear: [2.55, 1.35, 6.2, 0.6, 34], side: [Math.PI / 2, 0.95, 7.4, 0.62, 31], nose: [0, 0.85, 6, 0.6, 26], tail: [Math.PI, 0.95, 6, 0.65, 26], top: [0.5, 5.4, 4.2, 0.5, 36], wheel: [0.95, 0.55, 2.6, 0.38, 34] }[view];
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sky = (d) => { let v = d[1] > 0 ? 0.55 + 0.5 * d[1] : 0.16 + 0.1 * d[1]; if (d[1] > 0.25 && Math.abs(d[0] / d[1] - 0.9) < 0.35) v += 1.6; if (d[1] > 0 && d[1] < 0.12) v *= 0.45; return v; };
ids.forEach((id, n) => {
  const S = Car3D.shapeOf(id), l = Object.assign(Car3D.lookOf({ car: id }), JSON.parse(look)), d = Car3D.draw(S, l, +detail, +detail === 0), base = CarGeo.lin(l.paint.a), bags = [[d.P.bags.paint, 0, 1], [d.P.bags.part, 0, 1]];
  if (+detail < 2) { const w = CarParts.wheel(l.wheels, S.wheelR, S.wheelW, +detail).bags.part; for (const z of [1, -1]) for (const s of [1, -1]) bags.push([w, [s, S.track / 2, S.wheelR, z * S.wheelbase / 2], 1]); } bags.push([d.P.bags.glass, 0, 0.7]);
  const k = 0.45 + 0.55 * S.L / 4.4, w = W * SS, h = H * SS, zb = new Float32Array(w * h).fill(1e9), px = new Float32Array(w * h * 3), eye = [Math.sin(VIEW[0]) * VIEW[2] * k, VIEW[1], Math.cos(VIEW[0]) * VIEW[2] * k], f = nrm([-eye[0], VIEW[3] - eye[1], -eye[2]]), r = nrm(cross(f, [0, 1, 0])), u = cross(r, f), q = h / 2 / Math.tan(VIEW[4] * Math.PI / 360), sun = nrm([0.5, 0.8, 0.45]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 3, v = 0.30 + 0.18 * y / h; px[i] = v * 0.9; px[i + 1] = v * 0.95; px[i + 2] = v; }
  for (const [b, at, alpha] of bags) {
    const N = b.p.length / 3, P = new Float32Array(N * 6), scr = new Float32Array(N * 3); for (let i = 0; i < N; i++) { let p = [b.p[i * 3], b.p[i * 3 + 1], b.p[i * 3 + 2]], m = [b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]]; if (at) { p = [at[0] * (p[0] + at[1]), p[1] + at[2], p[2] * at[0] + at[3]]; m = [m[0] * at[0], m[1], m[2] * at[0]]; } const e = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], z = dot(e, f); scr[i * 3] = w / 2 + dot(e, r) / z * q; scr[i * 3 + 1] = h / 2 - dot(e, u) / z * q; scr[i * 3 + 2] = z; P.set([...p, ...m], i * 6); }
    for (let t = 0; t < b.i.length; t += 3) {
      const I = [b.i[t], b.i[t + 1], b.i[t + 2]], X = I.map((i) => scr[i * 3]), Y = I.map((i) => scr[i * 3 + 1]), Z = I.map((i) => scr[i * 3 + 2]), A = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (A >= -1e-6) continue;   // looks away
      for (let y = Math.max(0, Math.ceil(Math.min(...Y))); y <= Math.min(h - 1, Math.max(...Y)); y++) for (let x = Math.max(0, Math.ceil(Math.min(...X))); x <= Math.min(w - 1, Math.max(...X)); x++) {
        const a = ((X[1] - x) * (Y[2] - y) - (X[2] - x) * (Y[1] - y)) / A, c = ((X[2] - x) * (Y[0] - y) - (X[0] - x) * (Y[2] - y)) / A, e = 1 - a - c; if (a < 0 || c < 0 || e < 0) continue; const z = 1 / (a / Z[0] + c / Z[1] + e / Z[2]), o = y * w + x; if (z >= zb[o]) continue;
        const g = (s) => a * P[I[0] * 6 + s] + c * P[I[1] * 6 + s] + e * P[I[2] * 6 + s], m = nrm([g(3), g(4), g(5)]), v = nrm([g(0) - eye[0], g(1) - eye[1], g(2) - eye[2]]), dn = dot(v, m), ref = [v[0] - 2 * dn * m[0], v[1] - 2 * dn * m[1], v[2] - 2 * dn * m[2]], paint = b === d.P.bags.paint, j = I[0] * 3, col = paint ? base : b === d.P.bags.glass ? [0.01, 0.015, 0.02] : [b.c[j], b.c[j + 1], b.c[j + 2]], ro = paint ? 0.2 : b.x[j], me = paint ? 0.1 : b.x[j + 1], ch = b.x[j + 2], fr = 0.05 + 0.75 * Math.pow(1 - Math.min(1, Math.abs(dn)), 4), li = 0.42 + 0.22 * m[1] + 0.85 * Math.max(0, dot(m, sun)), sp = sky(ref) * (1 - ro) * (fr + me * 0.6), em = ch === 1 ? 0.7 : ch === 2 || ch === 3 ? 0.15 : 0;
        for (let s = 0; s < 3; s++) { const val = col[s] * li * (1 - me * 0.6) + sp * (me > 0.5 ? col[s] : 1) + em * col[s]; px[o * 3 + s] = px[o * 3 + s] * (1 - alpha) + val * alpha; } if (alpha === 1) zb[o] = z;
      }
    }
  }
  const ox = (n % C) * W, oy = Math.floor(n / C) * H; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let s = 0; s < 3; s++) { let v = 0; for (let a = 0; a < SS; a++) for (let c = 0; c < SS; c++) v += Math.pow(Math.min(1, Math.max(0, px[((y * SS + a) * w + x * SS + c) * 3 + s])), 0.4545); img[((oy + y) * W * C + ox + x) * 3 + s] = 255 * v / SS / SS; }
});
const w = W * C, h = H * R, raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) img.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
const T = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, b) => { const o = Buffer.alloc(b.length + 12); o.writeUInt32BE(b.length, 0); o.write(t, 4, 'ascii'); b.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + b.length)), 8 + b.length); return o; }, hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log(out);
