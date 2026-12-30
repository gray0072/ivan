'use strict';
// What is put on a car's skin: lamps and grilles from the decor lists, the variants of every look part, the makers' marks,
// the inside and the wheels. Built with the pen of render/car-geo.js, used by render/car3d.js. All designs are our own.

const CarParts = (() => {
  const { clamp, lerp, smooth, norm, band, disc, stroke, shelf, lift } = CarGeo;

  // ---------- the decor lists of data/car-shapes.js ----------
  // f = front, r = rear: Band [mat, [[u, top, bottom]…], off] · Disc [mat, x, y, rx, ry, r0, r1, off] · Arc [mat, x, y, r, r0, r1, from, to, off]
  // Quad [mat, four corners [u, y], off] · Slats [mat, to u, bottom, top, how many]
  function decor(pen, B, S, detail, skipMouth) {
    const fine = detail === 0;
    const n = [10, 6, 3][detail], m = [3, 2, 1][detail], up = [0.013, 0.018, 0.03][detail];       // the coarser the skin, the higher the things on it
    for (const d of S.decor) {
      const which = d[0][0], kind = d[0].slice(1), k = d[1];
      if (skipMouth && k === 'mouth' && which === 'f') continue;
      if (!fine && (k === 'chrome' || kind === 'Slats' || k === 'amber')) continue;
      if (kind === 'Band') band(pen, B, which, k, d[2], (d[3] === undefined ? 0.004 : d[3]) + up, n, m);
      else if (kind === 'Disc') disc(pen, B, which, k, d[2], d[3], d[4], d[5], d[6], d[7], (d[8] === undefined ? 0.004 : d[8]) + up, 0, Math.PI * 2, fine ? 22 : 8);
      else if (kind === 'Arc') disc(pen, B, which, k, d[2], d[3], d[4], d[4], d[5], d[6], (d[9] === undefined ? 0.004 : d[9]) + up, d[7], d[8], fine ? 26 : 10);
      else if (kind === 'Quad') { const q = d[2]; pen.net(fine ? 3 : 1, m, (i, j) => { const t = i / (fine ? 3 : 1), v = j / m, a = [lerp(q[0][0], q[1][0], t), lerp(q[0][1], q[1][1], t)], b = [lerp(q[3][0], q[2][0], t), lerp(q[3][1], q[2][1], t)]; return lift(B.wall(which, lerp(a[0], b[0], v), lerp(a[1], b[1], v)), (d[3] || 0.004) + up); }, k); }
      else if (kind === 'Slats') for (let i = 0; i < d[5]; i++) { const y = lerp(d[3], d[4], (i + 0.5) / d[5]); shelf(pen, B, which, 0, d[2], y, 0.021, 0.007, k, 3); }
    }
  }

  // shut lines, handles, mirrors, arch lips, wipers, plates
  function details(pen, B, K, S, look) {
    const C = S.cabin, chrome = S.chrome;
    S.doors.forEach(([a, b], i) => {
      const y0 = B.low(0) + 0.09, top = (z) => B.belt(z) - B.r * 0.4, back = Math.max(b, -B.zf + B.Ra + 0.05), curveIn = b < -B.zf + B.Ra + 0.05;
      const pts = [[a - 0.05, top(a - 0.05)], [a, lerp(y0, top(a), 0.72)], [a, y0 + 0.05], [a - 0.05, y0], [back + 0.05, y0]];
      if (curveIn) pts.push([back + 0.02, y0 + 0.12], [b + 0.05, B.yw + B.Ra + 0.06], [b, top(b)]); else pts.push([b, y0 + 0.05], [b, lerp(y0, top(b), 0.7)], [b - 0.02, top(b - 0.02)]);
      stroke(pen, B, 's', pts, 0.008, 'line', 0.0045, 4);
      const hz = b + 0.2, hy = B.belt(hz) - 0.115, q = B.flank(hz, hy); pen.egg(q[0] + 0.012, hy, hz, 0.014, 0.014, 0.085, chrome || S.chromeLine ? 'chrome' : 'paint', { nu: 8, nv: 4, power: 3 });
    });
    // the bonnet, the tail lid
    const zb = C.A[0] + 0.05, x0 = B.edge(Math.min(zb, B.zf)) * 0.9, zn = S.zF - 0.24, x1 = B.edge(zn) * 0.86;
    stroke(pen, B, 't', [[x0, zb], [lerp(x0, x1, 0.5) * 1.02, lerp(zb, zn, 0.5)], [x1, zn], [x1 * 0.8, zn + 0.05], [0, zn + 0.075]], 0.008, 'line', 0.008, 5);
    const zt = S.zR + 0.10, zc = C.C[0] - 0.06; if (zc - zt > 0.2) stroke(pen, B, 't', [[B.edge(zc) * 0.86, zc], [B.edge(zt + 0.1) * 0.86, zt + 0.1], [B.edge(zt + 0.1) * 0.7, zt + 0.03], [0, zt + 0.02]], 0.008, 'line', 0.008, 4);
    // the arches: a lip of paint, or dark cladding on the off-roader
    const w = S.clad || 0.018, wide = look.skirts === 3 ? 0.045 : 0;
    for (const zw of [B.zf, -B.zf]) {
      const R = B.Ra - 0.012, n = 28, on = (a, r) => { const z = zw + (Math.sin(a) < 0 ? Math.sign(Math.cos(a)) : Math.cos(a)) * r, y = Math.max(B.low(zw) + 0.01, B.yw + Math.sin(a) * r * (Math.sin(a) < 0 ? 2.2 : 1)); return B.flank(clamp(z, S.zR + 0.05, S.zF - 0.05), Math.min(y, B.belt(z) - B.r * 0.5)); };
      const k = S.clad || wide ? 'matte' : 'paint', out = S.clad ? 0.028 : 0.007 + wide * 0.5, a0 = -Math.PI / 12, a1 = Math.PI * 13 / 12;
      pen.net(n, 3, (i, j) => { const a = lerp(a0, a1, i / n), p = on(a, R + (j < 2 ? 0 : w + wide + 0.012)), o = j === 0 ? -0.03 : j === 3 ? 0.0005 : out, c = [p[3], Math.sin(a) * (j < 2 ? -0.7 : 0.5), Math.cos(a) * (j < 2 ? -0.7 : 0.5)]; const nn = norm(c); return [p[0] + o, p[1], p[2], nn[0], nn[1], nn[2]]; }, k);
    }
    // mirrors
    const mz = K.zA(0.18) - C.ends[0] - 0.12, mp = K.place(1.08, 0.2), mx = mp[0] + 0.115, my = mp[1] + 0.045;
    pen.pipe([mp[0] - 0.01, mp[1] - 0.01, mp[2]], [mx - 0.03, my - 0.02, mp[2] + 0.01], 0.016, 0.012, chrome ? 'chrome' : 'black', { seg: 6 });
    if (chrome) { pen.egg(mx, my, mp[2], 0.062, 0.052, 0.05, 'chrome', { nu: 12, nv: 7, power: 2.2 }); }
    else pen.egg(mx, my, mp[2] + 0.01, 0.088, 0.055, 0.062, 'paint', { nu: 12, nv: 7, power: 2.7, pick: (i) => (i >= 7 && i <= 10 ? 'darkGlass' : 'paint') });
    // plates and the makers' marks
    const py = S.plateY || (S.zF > 0 ? lerp(S.mouth[0], S.mouth[1], 0.5) : 0.5);
    band(pen, B, 'f', 'plate', [[0, py + 0.05, py - 0.05], [0.13, py + 0.05, py - 0.05]], 0.034, 3, 1); for (const [a, b] of [[0.0, 0.012], [0.028, 0.05], [0.066, 0.088]]) band(pen, B, 'f', 'plateInk', [[a, py + 0.026, py - 0.026], [b, py + 0.026, py - 0.026]], 0.0365, 1, 1); band(pen, B, 'f', 'plateInk', [[0.115, py + 0.05, py - 0.05], [0.13, py + 0.05, py - 0.05]], 0.0365, 1, 1);
    const ry = S.rearPlate || lerp(B.low(S.zR), B.belt(S.zR), S.electric ? 0.52 : 0.44);
    if (!S.spare) { band(pen, B, 'r', 'plate', [[0, ry + 0.055, ry - 0.055], [0.15, ry + 0.055, ry - 0.055]], 0.016, 3, 1); for (const [a, b] of [[0.0, 0.014], [0.032, 0.056], [0.074, 0.098], [0.133, 0.15]]) { const h = a > 0.12 ? 0.055 : 0.028; band(pen, B, 'r', 'plateInk', [[a, ry + h, ry - h], [b, ry + h, ry - h]], 0.0185, 1, 1); } }
    mark(pen, B, S.maker, 'f', S.badge[0]); mark(pen, B, S.maker, 'r', S.badge[1]);
    if (S.sideVent) { const z = B.zf - B.Ra - 0.13, y = lerp(B.low(z), B.belt(z), 0.6); band(pen, B, 's', 'mouth', [[z - 0.10, y + 0.02, y - 0.01], [z - 0.02, y + 0.055, y - 0.045], [z + 0.03, y + 0.06, y - 0.07]], 0.007, 5, 1); for (let i = 0; i < 2; i++) band(pen, B, 's', 'black', [[z - 0.05 + i * 0.035, y + 0.045, y - 0.04], [z - 0.038 + i * 0.035, y + 0.05, y - 0.045]], 0.016, 1, 1); }
    if (S.chromeLine) { const pts = []; for (let i = 0; i <= 12; i++) { const s = lerp(1.05, 1.95, i / 12), p = K.place(s, K.lo(s - 1) - 0.018); pts.push(p); } pen.net(12, 1, (i, j) => { const p = pts[i]; return [p[0] + p[3] * 0.006, p[1] + (j ? 0.011 : -0.007), p[2], p[3], p[4], p[5]]; }, 'chrome'); }
    if (chrome) for (const [w2, y, u] of [['f', 0.47, 1.24], ['r', 0.545, 1.2]]) { bumper(pen, B, w2, y, u); }
    // the third brake lamp
    if (S.id !== 'halcyon') pen.net(4, 1, (i, j) => { const s = 3 - 0.2 * (i / 4), p = K.place(s, (C.rw[1] - (j ? 0.035 : 0.075)) * K.wallTop(s)); return lift(p, 0.006); }, 'brake');
    if (S.roofBar) { pen.box(0, 1.875, 0.36, 1.12, 0.07, 0.09, 'matte', false); for (const x of [0.12, 0.3, 0.47]) pen.box(x, 1.875, 0.41, 0.13, 0.045, 0.012, 'head'); for (const x of [0.60]) { pen.box(x, 1.83, -0.62, 0.035, 0.035, 2.0, 'matte'); } }
    if (S.spare) { const y = 0.93, z = S.zR - 0.10; pen.pipe([0, y, S.zR + 0.05], [0, y, z - 0.06], 0.33, 0.35, 'rubber', { seg: 24, cap: 'rubber', both: false }); pen.pipe([0, y, z - 0.03], [0, y, z - 0.075], 0.225, 0.20, 'rimDark', { seg: 18, cap: 'rimDark', both: false }); pen.pipe([0, y, z - 0.03], [0, y, z - 0.09], 0.06, 0.05, 'steel', { seg: 10, cap: 'steel', both: false }); }
  }
  // a chrome blade round the corners
  function bumper(pen, B, which, y, to) {
    const n = 14, m = 6; pen.net(n, m, (i, j) => { const u = to * i / n, p = B.wall(which, u, y), l = Math.hypot(p[3], p[5]) || 1, a = (j / m - 0.5) * Math.PI, end = i === n ? 0.2 : 1, h = 0.052 * end, o = 0.045 + 0.022 * Math.cos(a) * end; return [p[0] + p[3] / l * o, y + Math.sin(a) * h, p[2] + p[5] / l * o, ...norm([p[3] / l * Math.cos(a), Math.sin(a) * 0.8, p[5] / l * Math.cos(a)])]; }, 'chrome');
  }

  // the marks of the six invented makers, each a few plain shapes
  function mark(pen, B, maker, which, y) {
    const F = (pts, k = 'chrome', off = 0.026) => { const V = pts.map(([x, dy]) => lift(B.front(which, x, y + dy), off)); const bag = pen.bags.part, m = pen.mat(k); for (const s of [1, -1]) { const id = V.map((v) => bag.vert([v[0] * s, v[1], v[2], v[3] * s, v[4], v[5]], m)); for (let i = 1; i < id.length - 1; i++) bag.tri(id[0], id[i], id[i + 1]); } };
    if (maker === 'lumo') { disc(pen, B, which, 'chrome', 0, y - 0.012, 0.012, 0.012, 0, 1, 0.026); disc(pen, B, which, 'chrome', 0.034, y + 0.006, 0.010, 0.010, 0, 1, 0.026); disc(pen, B, which, 'chrome', 0.060, y + 0.026, 0.007, 0.007, 0, 1, 0.026); }          // five lights in a smile
    else if (maker === 'tarn') { F([[0, 0.028], [0.016, 0.028], [0.007, -0.028], [0, -0.028]]); F([[0.026, 0.028], [0.052, 0.028], [0.030, -0.010], [0.018, -0.010]]); }              // a reed between two leaves
    else if (maker === 'brack') { F([[0, 0.022], [0.062, 0.022], [0.062, 0.006], [0, 0.006]]); F([[0.014, -0.002], [0.034, -0.002], [0.034, -0.026], [0.014, -0.026]]); }        // a lintel on two posts
    else if (maker === 'kestrel') { F([[0, -0.004], [0.066, 0.024], [0.030, -0.004], [0, -0.026]]); }                                                                           // a hovering bird
    else if (maker === 'solen') { disc(pen, B, which, 'chrome', 0, y - 0.008, 0.032, 0.034, 0, 1, 0.026, 0, Math.PI / 2, 8); F([[0, -0.016], [0.056, -0.016], [0.056, -0.023], [0, -0.023]]); }   // the sun on the sea
    else { F([[0, 0.012], [0.036, 0.024], [0.070, 0.004], [0.036, 0.010], [0, -0.004]]); F([[0, -0.012], [0.026, -0.004], [0.044, -0.014], [0.024, -0.013], [0, -0.024]]); }        // two waves
  }

  // ---------- the variants of the look ----------
  function front(pen, B, S, v) {
    const [y0, y1, u] = S.mouth, low = B.low(S.zF);
    if (v === 0) { shelf(pen, B, 'f', 0, 0.98, low + 0.012, 0.02, 0.034, 'matte', 14); return; }
    if (v === 1) {          // Street: one calm wide mouth, a lip in paint
      band(pen, B, 'f', 'mouth', [[0, y1 + 0.03, y0 + 0.01], [u + 0.08, y1 + 0.02, y0 + 0.01], [u + 0.18, y1 - 0.03, y0 + 0.03]], 0.017, 10, 3);
      for (let i = 1; i < 3; i++) shelf(pen, B, 'f', 0, u + 0.08, lerp(y0, y1 + 0.03, i / 3), 0.010, 0.008, 'matte', 6);
      shelf(pen, B, 'f', 0, 1.06, low + 0.018, (t) => 0.045 * (1 - 0.5 * t), 0.035, 'paint', 16); shelf(pen, B, 'f', 0, 1.06, low - 0.006, (t) => 0.055 * (1 - 0.5 * t), 0.012, 'matte', 16);
    } else if (v === 2) {   // Gale: three mouths, posts between them, an open lip
      const a = u * 0.62; band(pen, B, 'f', 'mouth', [[0, y1 + 0.045, y0], [a, y1 + 0.035, y0]], 0.017, 8, 3); band(pen, B, 'f', 'mouth', [[a + 0.09, y1 + 0.05, y0 + 0.02], [Math.min(0.92, a + 0.34), y1 + 0.02, y0 + 0.04]], 0.017, 6, 3);
      shelf(pen, B, 'f', 0, a, lerp(y0, y1, 0.62), 0.024, 0.010, 'matte', 6);
      shelf(pen, B, 'f', 0, 1.12, low - 0.002, (t) => 0.085 - 0.05 * t * t, 0.014, 'matte', 18); shelf(pen, B, 'f', a + 0.02, a + 0.075, lerp(y0, y1, 0.5), 0.026, y1 - y0 + 0.02, 'paint', 2);
      for (const q of [0.34, 0.66]) { const p = B.wall('f', q, low); pen.box(p[0], low + 0.03, p[2] + 0.02, 0.012, 0.06, 0.09, 'matte'); }
    } else {                // Track: an open frame, a wide splitter on rods, winglets at the corners
      band(pen, B, 'f', 'mouth', [[0, y1 + 0.07, y0 - 0.01], [u * 0.8, y1 + 0.075, y0 - 0.01], [Math.min(0.95, u + 0.24), y1 + 0.02, y0 + 0.01]], 0.017, 12, 3);
      for (let i = 1; i < 5; i++) shelf(pen, B, 'f', 0, u * 0.8, lerp(y0, y1 + 0.07, i / 5), 0.006, 0.005, 'iron', 6);
      shelf(pen, B, 'f', 0, 1.16, low - 0.012, (t) => 0.135 - 0.06 * t, 0.012, 'black', 20);
      for (const q of [0.22, 0.6]) { const a = B.wall('f', q, y0), l = Math.hypot(a[3], a[5]); pen.pipe([a[0], a[1] + 0.02, a[2]], [a[0] + a[3] / l * 0.10, low - 0.008, a[2] + a[5] / l * 0.10], 0.006, 0.006, 'steel', { seg: 6 }); }
      for (const dy of [0.05, 0.17]) { const n = 3; pen.net(n, 1, (i, j) => { const q = B.wall('f', 0.86 + 0.24 * i / n, low + dy + 0.05 * i / n), l = Math.hypot(q[3], q[5]), o = j ? 0.085 - 0.012 * i : -0.01; return [q[0] + q[3] / l * o, q[1], q[2] + q[5] / l * o, 0, 1, 0]; }, 'matte'); pen.net(n, 1, (i, j) => { const q = B.wall('f', 0.86 + 0.24 * i / n, low + dy + 0.05 * i / n - 0.006), l = Math.hypot(q[3], q[5]), o = j ? 0.085 - 0.012 * i : -0.01; return [q[0] + q[3] / l * o, q[1], q[2] + q[5] / l * o, 0, -1, 0]; }, 'matte'); }
    }
  }
  function rear(pen, B, S, v) {
    const low = B.low(S.zR);
    if (v === 0) { band(pen, B, 'r', 'matte', [[0, low + 0.085, low + 0.004], [0.62, low + 0.085, low + 0.004], [0.8, low + 0.05, low + 0.004]], 0.010, 10, 1); return; }
    const h = [0, 0.12, 0.15, 0.18][v], w = [0, 0.62, 0.72, 0.9][v]; band(pen, B, 'r', 'mouth', [[0, low + h, low], [w * 0.8, low + h, low], [w, low + h * 0.5, low]], 0.010, 10, 1);
    const slab = (x, len, up, k = 'matte') => { const p = B.front('r', x, low + 0.03); pen.hexa([[x - 0.006, low - up, p[2] + 0.28], [x + 0.006, low - up, p[2] + 0.28], [x + 0.006, low + h, p[2] + 0.02], [x - 0.006, low + h, p[2] + 0.02]], [[x - 0.006, low - up + 0.02, p[2] - len], [x + 0.006, low - up + 0.02, p[2] - len], [x + 0.006, low + h * 0.9, p[2] - len * 0.6], [x - 0.006, low + h * 0.9, p[2] - len * 0.6]], k); };
    if (v === 1) { shelf(pen, B, 'r', 0, 1.02, low + h + 0.012, 0.018, 0.02, 'paint', 12); slab(0.2, 0.03, 0); }
    if (v === 2) { for (const x of [0.12, 0.32, 0.5]) slab(x, 0.06, 0.01); shelf(pen, B, 'r', 0, 1.1, low + 0.004, (t) => 0.05 * (1 - t * 0.4), 0.014, 'black', 14); band(pen, B, 'r', 'mouth', [[0.92, low + 0.36, low + 0.2], [1.02, low + 0.36, low + 0.2]], 0.017, 2, 3); }
    if (v === 3) {
      for (const x of [0.1, 0.27, 0.44, 0.62]) slab(x, 0.13, 0.03, 'black'); shelf(pen, B, 'r', 0, 1.14, low + h + 0.008, (t) => 0.035 + 0.03 * t, 0.014, 'black', 16);
      for (let i = 0; i < 4; i++) shelf(pen, B, 'r', 0.84, 1.02, low + 0.25 + i * 0.03, 0.022, 0.008, 'matte', 3); pen.box(0, low + 0.03, B.tailZ(low) - 0.055, 0.07, 0.05, 0.02, 'brake', false);
    }
  }
  function bonnet(pen, B, S, K, v) {
    if (!v) return; const za = S.cabin.A[0] + 0.12, zn = S.zF - 0.3, len = zn - za, zm = lerp(za, zn, 0.42), w = B.edge(zm);
    if (v === 1) for (const x of [0.34, 0.41, 0.48]) band(pen, B, 't', 'mouth', [[zm - 0.13, w * (x + 0.01), w * (x + 0.045)], [zm + 0.13, w * (x - 0.005), w * (x + 0.03)]], 0.003, 4, 1);
    if (v === 2) {          // a scoop that breathes
      const l0 = Math.min(0.62, len * 0.72), hw = 0.20, H = 0.07, z0 = zm - l0 / 2;
      pen.net(8, 8, (i, j) => { const t = i / 8, x = hw * (1 - j / 8), z = z0 + l0 * t, f = (xx, zz) => B.deck(xx, zz)[1] + H * smooth(0, 0.75, (zz - z0) / l0) * smooth(hw, hw * 0.66, xx) - 0.004, y = f(x, z), e = 0.01, n = norm([-(f(x + e, z) - f(Math.max(0, x - e), z)) / (x < e ? x + e : 2 * e), 1, -(f(x, z + e) - f(x, z - e)) / (2 * e)]); return [x, y, z, ...n]; }, 'paint');
      const z = z0 + l0; pen.net(8, 1, (i, j) => { const x = hw * (1 - i / 8), b = B.deck(x, z)[1] - 0.004; return [x, b + (j ? H * smooth(hw, hw * 0.66, x) : 0), z - 0.004, 0, 0.1, 1]; }, 'mouth');
      pen.net(8, 1, (i, j) => { const x = hw * 0.93 * (1 - i / 8), b = B.deck(x, z)[1] - 0.004 + H * smooth(hw, hw * 0.66, x); return [x, b - (j ? 0.012 : -0.002), z + 0.002, 0, 0.1, 1]; }, 'chrome');
    }
    if (v === 3) {          // louvres in two dark fields, pins
      for (const s of [0]) { const a = 0.24, b = 0.62; band(pen, B, 't', 'black', [[zm - len * 0.3, w * a, w * b], [zm + len * 0.3, w * (a + 0.03), w * (b - 0.04)]], 0.003, 6, 2); const N = 6; for (let i = 0; i < N; i++) { const z = zm + lerp(-len * 0.25, len * 0.25, i / (N - 1)), p = B.deck(w * (a + 0.05), z), q = B.deck(w * (b - 0.08), z); pen.net(1, 1, (e, j) => { const c = e ? q : p; return [c[0], c[1] + (j ? 0.022 : 0.003), c[2] - (j ? 0.012 : -0.035), 0, 0.85, 0.5]; }, 'matte'); } }
      const p = B.deck(B.edge(zn) * 0.6, zn); pen.pipe([p[0], p[1] - 0.01, p[2]], [p[0], p[1] + 0.012, p[2]], 0.018, 0.016, 'steel', { seg: 8, cap: 'steel' });
    }
  }
  // a wing's profile swept across the car
  function foil(pen, w, y, z, chord, tilt, k, bend = 0) {
    const pro = [[0.5, 0], [0.32, 0.055], [0, 0.075], [-0.3, 0.05], [-0.5, 0.012], [-0.5, 0], [-0.2, -0.012], [0.2, -0.03]], c = Math.cos(tilt), s = Math.sin(tilt), n = 6;
    const P = pro.map(([a, b]) => [a * c * chord - b * s * chord, a * s * chord * -1 + b * c * chord]);
    // every side of the profile is a strip of its own, its normal points away from the middle
    for (let k0 = 0; k0 < P.length; k0++) { const a = P[k0], b = P[(k0 + 1) % P.length], m = norm([0, -(b[0] - a[0]), b[1] - a[1]]), o = (a[0] + b[0]) / 2 * m[2] + ((a[1] + b[1]) / 2 - 0.02 * chord) * m[1] < 0 ? -1 : 1; pen.net(n, 1, (i, j) => { const q = j ? b : a, x = w / 2 * i / n; return [x, y + q[1] + bend * (i / n) * (i / n), z + q[0], 0, m[1] * o, m[2] * o]; }, k); }
  }
  function wing(pen, B, S, K, v) {
    const deckZ = S.zR + 0.16, hatch = S.cabin.C[1] < S.zR + 0.8, C = S.cabin;
    if (v === 0) { if (S.id === 'zest' || S.id === 'pip' || S.id === 'dray') roofLip(pen, S, K, 0.09, S.id === 'zest' ? 'black' : 'paint'); return; }
    if (v === 1) { if (hatch) { roofLip(pen, S, K, 0.19, 'paint'); return; } const n = 14; pen.net(n, 4, (i, j) => { const u = 0.99 * i / n, y = B.belt(S.zR), p = B.wall('r', u, y - B.r), t = j / 4, l = Math.hypot(p[3], p[5]) || 1, back = [0.13, 0.05, -0.035, -0.045, 0.0][j], h = [0.0, 0.012, 0.055, 0.045, -0.05][j]; const q = [p[0] - p[3] / l * back, y + h * (i === n ? 0.4 : 1), p[2] - p[5] / l * back]; return [...q, ...norm([p[3] / l * (j > 2 ? 1 : 0.05), j > 2 ? 0.1 : 1, p[5] / l * (j > 2 ? 1 : -0.3) * (j > 2 ? 1 : -1)])]; }, 'paint'); return; }
    const zc = hatch ? C.C[1] - 0.05 : deckZ, base = hatch ? K.roofAt(0, C.C[1] + 0.22)[1] : B.deck(0.3, deckZ + 0.05)[1], w = v === 2 ? S.W * 0.78 : S.W * 0.93, h = v === 2 ? (hatch ? 0.10 : 0.19) : (hatch ? 0.17 : 0.34), chord = v === 2 ? 0.21 : 0.29;
    foil(pen, w, base + h, zc - 0.04, chord, -0.12, v === 2 ? 'paint' : 'black', v === 2 ? -0.03 : 0); if (v === 3) foil(pen, w, base + h + 0.06, zc - 0.19, 0.10, -0.42, 'black');
    const xs = v === 2 ? w * 0.36 : w * 0.26, foot = hatch ? C.C[1] + 0.2 : deckZ + 0.04, fy = hatch ? K.roofAt(xs, foot)[1] - 0.02 : B.deck(xs, deckZ + 0.04)[1] - 0.02;
    pen.hexa([[xs - 0.009, fy, foot + 0.07], [xs + 0.009, fy, foot + 0.07], [xs + 0.009, base + h, zc + 0.03], [xs - 0.009, base + h, zc + 0.03]], [[xs - 0.009, fy, foot - 0.07], [xs + 0.009, fy, foot - 0.07], [xs + 0.009, base + h, zc - 0.09], [xs - 0.009, base + h, zc - 0.09]], v === 2 ? 'paint' : 'steel');
    const e = w / 2, eh = v === 2 ? 0.05 : 0.11; pen.hexa([[e - 0.007, base + h - eh, zc + chord * 0.45], [e + 0.007, base + h - eh, zc + chord * 0.45], [e + 0.007, base + h + 0.035, zc + chord * 0.35], [e - 0.007, base + h + 0.035, zc + chord * 0.35]], [[e - 0.007, base + h - eh * 1.2, zc - chord * 0.75], [e + 0.007, base + h - eh * 1.2, zc - chord * 0.75], [e + 0.007, base + h + 0.085, zc - chord * 0.8], [e - 0.007, base + h + 0.085, zc - chord * 0.8]], v === 2 ? 'paint' : 'black');
  }
  function roofLip(pen, S, K, len, k) {
    const z1 = K.zC(1) + 0.06, n = 8, w = K.w(z1, 1) * 0.93, f = (x, t) => { const q = K.roofAt(Math.min(x, w * 0.98), z1 + 0.10); return [x, q[1] + 0.012 - 0.02 * t - 0.03 * Math.pow(x / w, 3), z1 + 0.07 - t * (len + 0.12) + 0.05 * Math.pow(x / w, 2)]; };
    pen.net(n, 3, (i, j) => { const p = f(w * (1 - i / n), j / 3); return [...p, ...norm([0.05, 1, -0.1])]; }, k); pen.net(n, 1, (i, j) => { const p = f(w * (1 - i / n), 1); return [p[0], p[1] - (j ? 0.028 : 0), p[2] + (j ? 0.02 : 0), 0, 0.1, -1]; }, k); pen.net(n, 1, (i, j) => { const p = f(w * (1 - i / n), j); return [p[0], p[1] - 0.028, p[2] + (j ? 0.02 : 0), 0, -1, 0]; }, 'matte');
    const a = f(w, 0), b = f(w, 1); pen.face([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1] - 0.028, b[2] + 0.02], [a[0], a[1] - 0.028, a[2]]], k);
  }
  function skirts(pen, B, S, v) {
    const a = B.zf - B.Ra - 0.03, b = -B.zf + B.Ra + 0.03, y = B.low(0);
    if (S.id === 'dray' && !v) { const q = B.flank(0, y + 0.1); pen.pipe([q[0] + 0.03, y - 0.04, a - 0.05], [q[0] + 0.03, y - 0.04, b + 0.05], 0.032, 0.032, 'matte', { seg: 8, cap: 'matte' }); return; }
    if (!v) { shelf(pen, B, 's', a, b, y + 0.016, 0.006, 0.03, 'matte', 8); return; }
    shelf(pen, B, 's', a, b, y + (v === 1 ? 0.03 : 0.035), (t) => [0, 0.035, 0.05, 0.07][v] * (0.75 + 0.5 * Math.abs(t - 0.5)), v === 1 ? 0.055 : 0.06, 'paint', 12);
    if (v > 1) { shelf(pen, B, 's', a, b, y - 0.012, (t) => (v === 2 ? 0.075 : 0.115) - 0.02 * Math.sin(t * Math.PI), 0.012, 'black', 12); const q = B.flank(b + 0.08, y + 0.05); pen.hexa([[q[0] + 0.05, y - 0.012, b + 0.03], [q[0] + 0.09, y - 0.012, b + 0.03], [q[0] + 0.085, y + 0.10, b + 0.02], [q[0] + 0.075, y + 0.10, b + 0.02]], [[q[0] + 0.05, y - 0.012, b + 0.24], [q[0] + 0.09, y - 0.012, b + 0.24], [q[0] + 0.085, y + 0.0, b + 0.22], [q[0] + 0.075, y + 0.0, b + 0.22]], 'black'); }
  }
  // returns the places where flames come out
  function exhaust(pen, B, S, v) {
    if (S.electric) return []; const low = B.low(S.zR), out = [];
    const pipe = (x, r, y = low + 0.035, len = 0.07, k = 'steel', both = true) => { const z = B.front('r', Math.min(x, S.W * 0.4), y + 0.02)[2]; pen.pipe([x, y, z + 0.25], [x, y, z - len], r, r, k, { seg: 14, both }); pen.pipe([x, y, z + 0.02], [x, y, z - len], r * 0.8, r * 0.86, 'iron', { seg: 14, both }); pen.net(14, 1, (i, j) => { const a = i / 14 * Math.PI * 2, q = j ? r : r * 0.86; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z - len, 0, 0, -1]; }, k, both); pen.pipe([x, y, z + 0.03], [x, y, z], 0.001, 0.001, 'well', { seg: 10, cap: 'well', both }); disc2(pen, x, y, z + 0.01, r * 0.86, 'well', both); out.push([x, y, z - len]); if (both) out.push([-x, y, z - len]); };
    if (v === 0) pipe(S.W * 0.31, 0.030, low + 0.02, 0.035, 'steel', S.W > 1.8); else if (v === 1) pipe(S.W * 0.30, 0.046); else if (v === 2) pipe(0.075, 0.05, low + 0.06, 0.06, 'chrome'); else { pipe(S.W * 0.27, 0.042, low + 0.05, 0.09, 'steel'); pipe(S.W * 0.335, 0.042, low + 0.05, 0.075, 'steel'); }
    return out;
  }
  const disc2 = (pen, x, y, z, r, k, both) => pen.net(12, 1, (i, j) => { const a = i / 12 * Math.PI * 2; return [x + Math.cos(a) * r * j, y + Math.sin(a) * r * j, z, 0, 0, -1]; }, k, both);

  // ---------- the inside, seen through the glass ----------
  function inside(pen, B, K, S, driver) {
    const C = S.cabin, n = 28, zs = (s) => { const p = K.xz(s, 0.02, 0.02); return p; }, by = (p) => B.deck(p[0], clamp(p[1], S.zR + 0.15, S.zF - 0.15))[1];
    const tub = Math.min(B.belt(0) - 0.30, S.H - 0.075 - 0.80), ring = (s, k) => { const p = zs(s), a = Math.max(0, 1 - k), x = p[0] * lerp(1, 0.80, k), z = lerp(p[1], clamp(p[1], C.C[1] - 0.12, C.A[1] + 0.34), k); return [x, z]; };
    pen.net(n, 3, (i, j) => { const s = 3 * i / n, p = zs(s), y = by(p) + 0.012, q = ring(s, j ? 1 : 0); return j < 2 ? [q[0], j ? y + 0.01 : y, q[1], 0, 1, 0] : j === 2 ? [q[0], y - 0.05, q[1], -0.7, 0.3, 0] : [0, tub, clamp(q[1], C.C[1], C.A[1] + 0.3), 0, 1, 0]; }, 'seat');
    const sz = C.A[1] - 0.52, sx = C.w[1] * 0.56, sy = tub;                               // two seats, the driver sits on the left in the direction of travel (+x)
    pen.egg(sx, sy + 0.24, sz - 0.18, 0.20, 0.33, 0.075, 'cloth', { nu: 10, nv: 8, power: 3.2 }); pen.egg(sx, sy + 0.60, sz - 0.23, 0.115, 0.085, 0.05, 'cloth', { nu: 10, nv: 5, power: 2.8 });
    const wz = C.A[1] + 0.02, wy = sy + 0.37, N = 16; const tilt = 0.45; pen.net(N, 5, (i, j) => { const a = i / N * Math.PI * 2, b = j / 5 * Math.PI * 2, r = 0.155 + 0.013 * Math.cos(b), h = 0.013 * Math.sin(b), y = Math.sin(a) * r; return [sx + Math.cos(a) * r, wy + y * Math.cos(tilt) + h * Math.sin(tilt), wz + y * Math.sin(tilt) - h * Math.cos(tilt), Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b) * Math.cos(tilt), -Math.sin(b)]; }, 'matte', false);
    pen.box(sx, wy, wz + 0.01, 0.27, 0.035, 0.015, 'matte', false); pen.box(0, B.deck(0, C.A[0] - 0.05)[1] + 0.03, C.A[1] + 0.36, 0.34, 0.075, 0.12, 'black', false);
    if (driver) { pen.egg(sx, sy + 0.30, sz + 0.02, 0.19, 0.27, 0.13, 'cloth', { nu: 10, nv: 7, power: 2.4, both: false }); pen.egg(sx, sy + 0.655, sz + 0.03, 0.108, 0.125, 0.125, 'helmet', { nu: 14, nv: 9, power: 2.15, both: false, pick: (i, j) => ((i <= 6 && i >= 0 && j >= 4 && j <= 5) ? 'visor' : 'helmet') }); for (const e of [1, -1]) pen.pipe([sx + e * 0.17, sy + 0.42, sz + 0.05], [sx + e * 0.13, wy + 0.02, wz - 0.02], 0.042, 0.032, 'cloth', { seg: 6, both: false }); }
  }

  // ---------- wheels ----------
  // the axle lies along x, the outer face looks to +x; built once per design and size
  const LATHE = (pen, prof, seg, k, soft) => { for (let q = 0; q < prof.length - 1; q++) { const nr = (i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, own = (() => { const a = prof[q], b = prof[q + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; })(); pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = prof[q + j], n = soft ? nr(q + j) : own; return [p[0], p[1] * c, p[1] * s, n[0], n[1] * c, n[1] * s]; }, k, false); } };
  function wheel(design, r, w, detail) {
    const pen = new CarGeo.Pen(), seg = [30, 16, 9][detail], h = w / 2, rr = r * (design === 0 ? 0.68 : 0.72), side = r - rr;
    // profiles run from the inner side (−x) over the tread to the outer side; the normal is on the left of the way
    if (detail < 2) LATHE(pen, [[h * 0.82, rr], [h * 0.98, rr + side * 0.35], [h * 0.96, rr + side * 0.75], [h * 0.78, r * 0.988], [h * 0.5, r], [-h * 0.5, r], [-h * 0.78, r * 0.988], [-h * 0.98, rr + side * 0.5], [-h * 0.82, rr]], seg, 'rubber', true);
    else { LATHE(pen, [[h * 0.8, rr], [h, r * 0.93], [h * 0.6, r], [-h * 0.8, r]], seg, 'rubber', false); }
    const deep = [0.30, 0.42, 0.30, 0.18, 0.62][design] * w, face = h * 0.78, k = design === 4 ? 'rimDark' : design === 2 ? 'rimDark' : 'rim';
    if (detail < 2) LATHE(pen, [[-h * 0.7, rr * 0.93], [face - 0.02, rr * 0.90], [face - 0.004, rr * 0.945], [h * 0.86, rr * 0.965], [h * 0.84, rr * 1.005]], seg, detail ? 'rim' : 'rim', false);
    else { disc3(pen, face * 0.9, rr, 9, k); return pen; }
    pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 2; return [-h * 0.6, Math.cos(a) * rr * 0.95 * j, Math.sin(a) * rr * 0.95 * j, -1, 0, 0]; }, 'well', false);
    // the dark drum behind the spokes, the disc and its hub
    pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 2; return [face - deep - 0.05, Math.cos(a) * rr * 0.92 * j, Math.sin(a) * rr * 0.92 * j, 1, 0, 0]; }, 'well', false);
    pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 2, q = rr * (j ? 0.74 : 0.36); return [face - deep - 0.03, Math.cos(a) * q, Math.sin(a) * q, 1, 0, 0]; }, 'iron', false);
    const n = [5, 10, 9, 14, 6][design], hub = rr * [0.24, 0.2, 0.22, 0.26, 0.3][design], cone = [0.35, 0.55, 0.25, 0.3, 0.9][design] * deep;
    // a spoke: from the hub to the rim, turned by twist on the way, wide w0…w1 (as angles at the hub and the rim), its face raised by th
    const spoke = (a0, twist, w0, w1, th, k2, steps) => {
      const S2 = [], st = detail ? 1 : steps; for (let i = 0; i <= st; i++) { const t = i / st, q = lerp(hub * 0.9, rr * 0.93, t), a = a0 + twist * t, x = face - cone * (1 - t) * (1 - t * 0.3), hw = lerp(w0, w1, t) / 2; const at = (o) => [Math.cos(a) * q - Math.sin(a) * o, Math.sin(a) * q + Math.cos(a) * o]; S2.push([at(-hw), at(-hw * 0.6), at(hw * 0.6), at(hw)].map((p, e) => [x - (e === 0 || e === 3 ? th * 0.35 : 0), p[0], p[1]])); }
      for (let i = 0; i < st; i++) for (let e = 0; e < 3; e++) { if (detail && e !== 1) { continue; } const A = detail ? [S2[i][0], S2[i][3], S2[i + 1][3], S2[i + 1][0]] : [S2[i][e], S2[i][e + 1], S2[i + 1][e + 1], S2[i + 1][e]], m = pen.mat(k2), nn = norm([1, 0, 0]), dx = e === 0 ? -1 : e === 2 ? 1 : 0, mid = [(A[1][1] - A[0][1]), (A[1][2] - A[0][2])], l = Math.hypot(...mid) || 1; if (!detail && dx) { nn[0] = 0.75; nn[1] = mid[0] / l * dx * 0.66; nn[2] = mid[1] / l * dx * 0.66; } const id = A.map((p) => pen.bags.part.vert([...p, ...norm(nn)], m)); pen.bags.part.tri(id[0], id[1], id[2]); pen.bags.part.tri(id[0], id[2], id[3]); }
      if (!detail) for (let i = 0; i < st; i++) for (const e of [0, 3]) { const a = S2[i][e], b = S2[i + 1][e], d = th * 0.9, o = S2[i][3 - e], v = norm([0, a[1] - o[1], a[2] - o[2]]), m = pen.mat(k2), id = [a, b, [b[0] - d, b[1], b[2]], [a[0] - d, a[1], a[2]]].map((p) => pen.bags.part.vert([...p, ...v], m)); pen.bags.part.tri(id[0], id[1], id[2]); pen.bags.part.tri(id[0], id[2], id[3]); }
    };
    const T = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a = i * T;
      if (design === 0) spoke(a, 0, rr * 0.26, rr * 0.40, 0.022, k, 3);
      else if (design === 1) { spoke(a, 0.10, rr * 0.07, rr * 0.06, 0.018, k, 3); if (!detail) spoke(a, -0.10, rr * 0.07, rr * 0.06, 0.018, k, 3); }
      else if (design === 2) { spoke(a, T, rr * 0.055, rr * 0.06, 0.016, k, 4); spoke(a, -T, rr * 0.055, rr * 0.06, 0.016, k, 4); }
      else if (design === 3) spoke(a, 0.62, rr * 0.08, rr * 0.20, 0.03, k, 5);
      else spoke(a, 0, rr * 0.20, rr * 0.15, 0.03, k, 3);
    }
    const hx = face - cone + 0.004; pen.pipe([hx - 0.03, 0, 0], [hx + 0.006, 0, 0], hub, hub * 0.9, k, { seg: detail ? 8 : 18, cap: k, both: false }); if (!detail) { pen.pipe([hx, 0, 0], [hx + 0.016, 0, 0], hub * 0.42, hub * 0.36, 'black', { seg: 14, cap: 'black', both: false }); for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI * 2; pen.pipe([hx, Math.cos(a) * hub * 0.68, Math.sin(a) * hub * 0.68], [hx + 0.013, Math.cos(a) * hub * 0.68, Math.sin(a) * hub * 0.68], hub * 0.1, hub * 0.09, 'steel', { seg: 6, cap: 'steel', both: false }); } if (design === 4) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; pen.pipe([face - 0.01, Math.cos(a) * rr * 0.93, Math.sin(a) * rr * 0.93], [face + 0.008, Math.cos(a) * rr * 0.93, Math.sin(a) * rr * 0.93], 0.006, 0.005, 'steel', { seg: 5, cap: 'steel', both: false }); } }
    return pen;
  }
  const disc3 = (pen, x, r, seg, k) => pen.net(seg, 1, (i, j) => { const a = i / seg * Math.PI * 2; return [x, Math.cos(a) * r * j, Math.sin(a) * r * j, 1, 0, 0]; }, k, false);

  return { decor, details, front, rear, bonnet, wing, skirts, exhaust, inside, wheel };
})();
