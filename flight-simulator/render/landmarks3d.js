'use strict';

// ============================================================
// Aeropilot — the landmarks of data/world.js as wooden-toy models:
// Landmarks3D.draw(b, l, y, far) adds one to a Kit.Builder. A front
// looks to −z of its own place. Also what other models share: the
// Baron's face, letters of blocks, a small gull, a little person.
// What moves on them (sails, the wheel, beams) is in scenery3d.js.
// ============================================================

const Landmarks3D = (() => {
  const N = Kit.GLOW.night, A = Kit.GLOW.always;
  const WALLS = [0xfff1d6, 0xffd9b8, 0xf9c9c0, 0xcfe6f2, 0xffe9a6, 0xe3f0c8, 0xffffff], ROOFS = [0xe8573f, 0xd9452f, 0xf08a3c, 0x3f7fc4, 0xc94f6d, 0xe8573f];
  const LETTERS = { P: '111101111100100', U: '101101101101111', F: '111100111100100', B: '110101110101110', A: '010101111101101', R: '110101110101101', O: '111101101101111', N: '111101101101101', L: '100100100100111', K: '101101110101101', T: '111010010010010', M: '101111111101101', E: '111100110100111', Y: '101101010010010', S: '111100111001111', '!': '010010010000010' };
  // block letters on a plane that looks to −z, the text's middle at (x, y, z); s: the size of a block
  function text(b, str, x, y, z, s, color, glow) {
    const w = str.length * 4 - 1;
    for (let i = 0; i < str.length; i++) {
      const g = LETTERS[str[i]];
      if (g) for (let q = 0; q < 15; q++) if (g[q] === '1') b.add('box', color, x + (w / 2 - i * 4 - q % 3 - 0.5) * s, y + (2 - Math.floor(q / 3)) * s, z, s * 1.02, s * 1.02, s * 0.6, 0, 0, 0, glow);
    }
  }
  // the Baron's face on a ball of radius 1 round (0, 0, 0)
  function baronFace(b, hat) {
    const f = -1;
    for (const s of [-1, 1]) {
      b.add('ball6', 0xffffff, s * 0.3, 0.27, f * 0.86, 0.2, 0.24, 0.16);
      b.add('ball5', 0x20242e, s * 0.27, 0.25, f * 1.0, 0.09, 0.12, 0.08);
      b.add('box', 0x3b2418, s * 0.33, 0.57, f * 0.82, 0.32, 0.08, 0.1, 0, 0, s * -0.3);
      b.add('ball6', 0x3b2418, s * 0.22, -0.2, f * 0.97, 0.27, 0.12, 0.13, 0, 0, s * 0.18);
      b.add('ball6', 0x3b2418, s * 0.5, -0.14, f * 0.9, 0.18, 0.09, 0.1, 0, 0, s * 0.5);
      b.add('ball5', 0x3b2418, s * 0.66, 0.0, f * 0.8, 0.08, 0.14, 0.08);
    }
    b.add('torus8', 0xffd23f, -0.3, 0.27, f * 0.98, 0.25, 0.25, 0.2);
    b.add('ball6', 0xffa38f, 0, 0.04, f * 1.04, 0.17, 0.16, 0.18);
    b.add('box', 0xc23a4a, 0, -0.42, f * 0.9, 0.26, 0.07, 0.1);
    if (hat) {
      b.add('cyl10', 0x3a2a5c, 0, 0.86, 0, 0.68, 0.08, 0.68); b.add('cyl10', 0xffd23f, 0, 0.93, 0, 0.45, 0.12, 0.45);
      b.add('cyl10', 0x3a2a5c, 0, 1.04, 0, 0.44, 0.5, 0.44);
    }
  }
  function person(b, x, y, z, coat, h) {
    b.add('taper6', coat, x, y, z, 0.7, 2.1, 0.6, 0, h || 0); b.add('ball6', 0xffcf9f, x, y + 2.6, z, 0.62); b.add('dome6', 0x6b4a2f, x, y + 2.75, z, 0.68, 0.5, 0.68);
  }
  // a house: w wide, d deep, h high; the ridge along the depth
  function house(b, x, y, z, w, d, h, heading, wall, roof, far) {
    const g = b.base.clone();
    b.base.multiply(new THREE.Matrix4().makeRotationY(-heading).setPosition(x, y, z));
    b.add('cube', wall, 0, -7, 0, w, h + 7, d);
    b.add('gable', roof, 0, h, 0, w * 1.18, w * 0.52, d * 1.12);
    for (const s of [-1, 1]) {
      const n = Math.max(1, Math.round(w / 5));
      for (let k = 0; k < n; k++) for (let f = 0; f < Math.max(1, Math.floor(h / 5)); f++) b.add('box', f + k & 1 && far ? wall : 0xffd778, (k - (n - 1) / 2) * w / n, 3 + f * 4.6, s * d / 2, 1.9, 2.3, 0.3, 0, 0, 0, N);
      if (!far) for (let k = -1; k <= 1; k += 2) b.add('box', 0xffd778, s * w / 2, 3, k * d / 4, 0.3, 2.2, 1.9, 0, 0, 0, N);
    }
    if (!far) { b.add('box', 0x7a4a2c, w * 0.02, 1.3, -d / 2 - 0.1, 1.9, 3.4, 0.3); b.add('box', 0xb5796a, w * 0.24, h + w * 0.36, d * 0.2, 1.5, 4, 1.5); }
    b.base.copy(g);
  }
  function gull(b, x, y, z, s, heading, spread) {
    const g = b.base.clone();
    b.base.multiply(new THREE.Matrix4().makeRotationY(-(heading || 0)).setPosition(x, y, z)).scale(new THREE.Vector3(s, s, s));
    b.loft([{ z: -0.95, w: 0, h: 0, y: 0.32 }, { z: -0.62, w: 0.24, h: 0.24, y: 0.3 }, { z: -0.2, w: 0.38, h: 0.36 }, { z: 0.35, w: 0.32, h: 0.28 }, { z: 1, w: 0.22, h: 0.04, y: 0.08 }], 7, 0xffffff);
    b.add('cone4', 0xffa62e, 0, 0.3, -0.86, 0.1, 0.42, 0.1, -Math.PI / 2 - 0.2, 0, 0);
    for (const k of [-1, 1]) {
      b.add('box', 0x20242e, k * 0.17, 0.4, -0.72, 0.07, 0.09, 0.09);
      if (!spread) continue;
      const w = (i, j) => [[[0.2, 0.12, -0.35], [1.1, 0.62, -0.42], [2.1, 0.42, 0.12]], [[0.2, 0.12, 0.35], [1.05, 0.58, 0.32], [2.0, 0.4, 0.4]]][j][i].map((v, q) => q ? v : v * k);
      for (let i = 0; i < 2; i++) { const p = [w(i, 0), w(i + 1, 0), w(i + 1, 1), w(i, 1)], c = i ? 0x8fa3b8 : 0xf4f8ff; if (k > 0) { b.quad(p[3], p[2], p[1], p[0], c); b.quad(p[0], p[1], p[2], p[3], c); } else { b.quad(p[0], p[1], p[2], p[3], c); b.quad(p[3], p[2], p[1], p[0], c); } }
    }
    b.base.copy(g);
  }

  const yAt = (l, dx, dz) => { const c = Math.cos(l.heading), s = Math.sin(l.heading); return Terrain.height(l.x + dx * c - dz * s, l.z + dx * s + dz * c); };

  const DRAW = {
    posthangar(b, l, y, far) {                                // the Seagull Post: a big yellow barn with an envelope over the gate
      b.add('cube', 0xffc93c, 0, -2, 4, 36, 13, 34);
      b.add('cyl14', (i) => i % 4 < 2 ? 0x3f7fc4 : 0x4d90d6, 0, 10.5, 22, 18.8, 36, 10, -Math.PI / 2);
      b.add('box', 0x47536b, 0, 5, -13.2, 26, 10, 0.5); b.add('box', 0x20283a, 0, 4.2, -13.5, 15, 8.4, 0.4);
      b.add('box', 0xffffff, 0, 15.4, -14.4, 17, 9.4, 0.8); b.add('box', 0xff6b4a, 0, 14.6, -15.05, 3.4, 3.4, 0.5, 0, 0, Math.PI / 4);
      b.bar(0xa9b8c8, -8.4, 20, -14.9, 0, 15, -14.9, 0.5); b.bar(0xa9b8c8, 8.4, 20, -14.9, 0, 15, -14.9, 0.5);
      gull(b, 0, 23.4, -8, 4.2, 0, true);
      if (far) return;
      b.add('cube', 0xb98450, 22, 0, -8, 4, 4, 4, 0, 0.3); b.add('cube', 0xc99560, 26, 0, -5, 3, 3, 3, 0, 0.9); b.add('cube', 0xb98450, 22.4, 4, -8, 2.6, 2.6, 2.6, 0, 0.8);
      person(b, -15, 0, -17, 0x3f7fc4); person(b, -12.4, 0, -17.6, 0xf08a3c);                         // Marta and Bolt wave
      b.add('cube', 0xe8573f, 27, 1.2, 8, 5, 4.6, 10); b.add('cube', 0xfff1d6, 27, 1.2, 1, 5, 3, 4); for (const s of [-1, 1]) for (const t of [1, 11]) b.add('cyl7', 0x2b2f3a, 27 + s * 2.4, 1.3, t, 1.3, 0.8, 1.3, 0, 0, s * Math.PI / 2);
    },
    windmill(b, l) {
      const h = l.size * 0.62;
      b.add('cyl8', 0xb5a48c, 0, -8, 0, h * 0.42, 11, h * 0.42);
      b.add('taper8', (i) => i % 4 < 2 ? 0xffffff : 0xf4ead8, 0, 2, 0, h * 0.36, h, h * 0.36);
      b.add('cyl8', 0xc98a52, 0, h * 0.38, 0, h * 0.45, 0.8, h * 0.45);
      b.add('cone8', 0xe8573f, 0, h + 2, 0, h * 0.31, h * 0.34, h * 0.31);
      b.add('box', 0x7a4a2c, 0, 4.4, -h * 0.33, 2.6, 4.6, 1); b.add('box', 0xffd778, 0, h * 0.62, -h * 0.29, 2, 2.4, 1, 0, 0, 0, N);
      b.add('cyl6', 0x6b4a2f, 0, h * 0.94 + 2, -h * 0.2, 0.9, h * 0.3, 0.9, -Math.PI / 2);
    },
    farm(b, l, y, far) {
      house(b, -16, yAt(l, -16, -4) - y, -4, 12, 16, 7, 0.1, 0xfff1d6, 0x3f7fc4, far);
      const by = yAt(l, 12, 6) - y;                           // the red barn with white boards
      b.add('cube', 0xd9452f, 12, by - 5, 6, 18, 14, 26); b.add('gable', 0xf4ead8, 12, by + 9, 6, 21, 8, 28);
      b.add('box', 0xffffff, 12, by + 4, -7.2, 9, 8.4, 0.4); b.add('box', 0xb93522, 12, by + 4, -7.4, 7.6, 7, 0.4);
      b.bar(0xffffff, 8.4, by + 0.8, -7.8, 15.6, by + 7.2, -7.8, 0.7); b.bar(0xffffff, 15.6, by + 0.8, -7.8, 8.4, by + 7.2, -7.8, 0.7);
      const sy = yAt(l, 27, 12) - y;
      b.add('cyl9', 0xdfe6ee, 27, sy - 4, 12, 4.4, 22, 4.4); b.add('dome9', 0x9fb4c9, 27, sy + 18, 12, 4.5, 4, 4.5);
      if (far) return;
      for (let k = 0; k < 6; k++) { const x = -30 + k * 5, z = 20 + (k % 3) * 5; b.add('cyl8', 0xf2cf52, x, yAt(l, x, z) - y + 1.6, z, 1.9, 3, 1.9, Math.PI / 2, k); }
      // the pen: a fence, sheep, a cow or two
      for (let k = 0; k < 9; k++) { const x = -36 + k * 5; for (const z of [-34, -14]) { const g = yAt(l, x, z) - y; b.add('cube', 0xffffff, x, g - 1, z, 0.5, 3.4, 0.5); if (k < 8) b.bar(0xffffff, x, g + 1.8, z, x + 5, yAt(l, x + 5, z) - y + 1.8, z, 0.36); } }
      for (let k = 0; k < 11; k++) {
        const x = -34 + hash2(k, l.x) * 36, z = -32 + hash2(k, l.z) * 16, g = yAt(l, x, z) - y, h = hash2(k, 9) * 6, cow = k % 5 === 0;
        b.add('ball6', cow ? 0xffffff : 0xfffaf0, x, g + 1.7, z, cow ? 1.3 : 1.2, cow ? 1.2 : 1.1, cow ? 2.2 : 1.6, 0, h); b.add('box', cow ? 0x6b4a2f : 0x3b3540, x + Math.sin(h) * 2, g + 2.2, z - Math.cos(h) * 2, 0.9, 0.9, 1.1, 0, h);
        if (cow) b.add('box', 0x3b3540, x, g + 2.2, z, 1.6, 1.6, 1.2, 0, h);
      }
    },
    radiohut(b, l, y, far) {                                  // Nils, 9, listens to every flight
      house(b, 0, 0, 0, 13, 13, 7, 0, 0xcfe6f2, 0xe8573f, far);
      const h = l.size;
      for (let k = 0; k < 4; k++) { const sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1; b.bar(0xffffff, 16 + sx * 3, -3, 6 + sz * 3, 16 + sx * 0.5, h, 6 + sz * 0.5, 0.55); }
      for (let k = 1; k < 7; k++) { const w = 3 - k * 0.38; for (const s of [-1, 1]) { b.bar(k & 1 ? 0xff5a3c : 0xffffff, 16 - w * s, k * h / 7, 6 - w, 16 + w * s, (k + 0.8) * h / 7, 6 - w, 0.4); b.bar(k & 1 ? 0xff5a3c : 0xffffff, 16 - w, k * h / 7, 6 + w * s, 16 - w, (k + 0.8) * h / 7, 6 - w * s, 0.4); } }
      b.add('ball6', 0xff4030, 16, h + 1, 6, 1.1, 1.1, 1.1, 0, 0, 0, A);
      b.add('dome8', 0xffffff, -3, 11, 0, 3.4, 1.6, 3.4, 2.2, 0.6);
      person(b, 4, 0, -11, 0xff8a3c);
    },
    // the town: rows of bright houses down to the quay, lower at the edge
    town(b, l, y, far) {
      const S = l.size;
      let n = 0;
      for (let v = -S; v <= S; v += 27) for (let u = -S; u <= S; u += 23) {
        const row = Math.round((v + S) / 27), x = u + (row & 1 ? 11 : 0) + hash2(u, v) * 5, z = v + hash2(v, u) * 5, d = Math.hypot(x / 1.05, z / 1.0) / S;
        if (d > 1 - hash2(u + 5, v) * 0.22 || Math.hypot(x - 10, z + 14) < 31 || (Math.abs(x + 6) < 9 && z < 0)) continue;
        const h = yAt(l, x, z), w = 9 + hash2(u, v + 3) * 5;
        if (h < 4) continue;
        const slope = Math.abs(yAt(l, x + 8, z) - yAt(l, x - 8, z)) + Math.abs(yAt(l, x, z + 8) - yAt(l, x, z - 8));
        if (slope > 13) continue;
        house(b, x, h - y, z, w, w * (1 + hash2(u, v + 9) * 0.5), 6 + (1 - d) * 9 * hash2(u, v + 7) + 1, (hash2(u + 1, v) < 0.5 ? 0 : Math.PI / 2) + (hash2(u, v + 1) - 0.5) * 0.24, WALLS[Math.floor(hash2(u, v + 11) * WALLS.length)], ROOFS[Math.floor(hash2(u, v + 13) * ROOFS.length)], far);
        n++;
      }
      // a church on the upper side, lamps on the main street
      const cy = yAt(l, 60, 70) - y;
      b.add('cube', 0xffffff, 60, cy - 6, 70, 15, 18, 28); b.add('gable', 0x3f7fc4, 60, cy + 12, 70, 18, 10, 31); b.add('cube', 0xffffff, 60, cy - 4, 52, 9, 28, 9); b.add('cone4', 0x3f7fc4, 60, cy + 24, 52, 7.4, 17, 7.4, 0, Math.PI / 4);
      if (!far) for (let z = -S; z < 0; z += 26) { const g = yAt(l, -6, z) - y; if (g + y < 3) continue; b.add('cyl5', 0x47536b, -6, g - 1, z, 0.4, 8, 0.4); b.add('ball5', 0xffe9a0, -6, g + 7.4, z, 0.9, 0.9, 0.9, 0, 0, 0, N); }
    },
    clocktower(b, l) {
      const h = l.size * 0.72;
      b.add('cyl12', 0xe2cd98, 0, -9, 0, 24, 10.2, 24);
      b.add('cube', 0xffe2b0, 0, 0, 0, 11, h, 11); b.add('cube', 0xffffff, 0, h * 0.86, 0, 13, 1.6, 13); b.add('cube', 0xffffff, 0, 0, 0, 13, 3, 13);
      b.add('cone4', 0xe8573f, 0, h, 0, 10, l.size * 0.28, 10, 0, Math.PI / 4); b.add('ball5', 0xffd23f, 0, l.size * 1.0, 0, 1.4);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, sx = Math.sin(a), cz = -Math.cos(a); b.add('cyl10', 0xffffff, sx * 5.4, h * 0.7, cz * 5.4, 4, 0.6, 4, -Math.PI / 2, a, 0, N); b.bar(0x20242e, sx * 6.2, h * 0.7, cz * 6.2, sx * 6.2, h * 0.7 + 2.8, cz * 6.2, 0.5); b.bar(0x20242e, sx * 6.2, h * 0.7, cz * 6.2, sx * 6.2 + cz * 1.8, h * 0.7 + 0.6, cz * 6.2 - sx * 1.8, 0.5); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; b.add('cyl5', 0xffffff, Math.sin(a) * 17, 1, Math.cos(a) * 17, 0.3, 4, 0.3); b.add('cone8', k & 1 ? 0xe8573f : 0xffd23f, Math.sin(a) * 17, 4.4, Math.cos(a) * 17, 4, 2, 4); }
    },
    pier(b, l) {
      const L = l.size;                                       // from the shore (+z) out to the sea (−z)
      b.add('box', 0xc48a55, 0, 3, 0, 13, 1, L * 1.5); b.add('box', 0xb57a48, 0, 3.15, -L * 0.72, 44, 1, 12);
      for (let z = -L * 0.72; z < L * 0.75; z += 14) for (const s of [-1, 1]) b.add('cyl5', 0x7a5232, s * 5.6, -8, z, 0.9, 12.6, 0.9);
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {    // boats at rest
        boat(b, s * 15, 0, -L * 0.3 + k * 38, 6.2, k ? 0 : Math.PI, [0x3f7fc4, 0xe8573f, 0x2fae9a, 0xf08a3c][k * 2 + (s > 0 ? 1 : 0)], k === 0);
      }
      for (let k = 0; k < 7; k++) b.add('cube', [0xc99560, 0xe8573f, 0x3f7fc4][k % 3], -14 + k * 4.6, 3.4, -L * 0.72 + (k % 2) * 3, 3.6, 3 + (k % 3), 3.6, 0, k * 0.3);
      b.add('ball5', 0xffe9a0, 0, 9, -L * 0.77, 1.1, 1.1, 1.1, 0, 0, 0, N); b.add('cyl5', 0x47536b, 0, 3, -L * 0.77, 0.4, 5.4, 0.4);
    },
    crane(b, l) {
      const h = l.size;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.bar(0xffb52e, sx * 6, -4, sz * 6, sx * 3, h * 0.62, sz * 3, 1.2);
      b.add('cube', 0xffb52e, 0, h * 0.62, 0, 9, 6, 9); b.add('cube', 0x8fd8f2, 0, h * 0.62 + 1, -5, 6, 4, 2);
      b.bar(0xffb52e, 0, h * 0.75, 6, 0, h * 1.15, -h * 0.95, 1.8); b.bar(0x47536b, 0, h * 1.12, -h * 0.9, 0, h * 0.4, -h * 0.9, 0.4); b.add('cube', 0xe8573f, 0, h * 0.24, -h * 0.9, 6, 5, 10);
    },
    lighthouse(b, l) {
      const h = l.size;
      for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, r = 13 + hash2(k, 3) * 9; b.add('ico', [0x8d8894, 0x7a7583, 0xa29ca6][k % 3], Math.sin(a) * r, hash2(k, 5) * 3 - 1, Math.cos(a) * r, 8 + hash2(k, 4) * 5, 6 + hash2(k, 6) * 5, 8 + hash2(k, 7) * 4, k, k * 2); }
      b.add('cyl10', 0x9b95a0, 0, -10, 0, 17, 17, 17);
      for (let k = 0; k < 5; k++) { const r0 = 8 - k * 0.72; b.add('cyl12', k & 1 ? 0xf0452f : 0xffffff, 0, 6 + k * h * 0.145, 0, r0, h * 0.146, r0); }
      const t = 6 + 5 * h * 0.145;
      b.add('cyl12', 0x47536b, 0, t, 0, 8, 1.4, 8); b.add('cyl8', 0xfff0b0, 0, t + 1.4, 0, 4.2, 6.4, 4.2, 0, 0, 0, A); b.add('cone8', 0xf0452f, 0, t + 7.8, 0, 6.2, 5.2, 6.2); b.add('ball5', 0xffd23f, 0, t + 13.6, 0, 1);
      house(b, 13, 7, 3, 9, 11, 5, 0.4, 0xffffff, 0xf0452f, false);
    },
    ferris(b, l) {                                           // the legs; the wheel turns (scenery3d.js)
      const h = l.size;
      for (const s of [-1, 1]) for (const k of [-1, 1]) b.bar(0xffffff, k * h * 0.5, -5, s * 9, 0, h * 1.08, s * 4.4, 1.7);
      b.add('cyl8', 0xffd23f, 0, h * 1.08, 5, 2.6, 10, 2.6, -Math.PI / 2);
      b.add('cube', 0xe8573f, 0, -5, 0, h * 1.2, 7, 24); b.add('cube', 0xfff1d6, -h * 0.75, 0, -10, 8, 6, 8); b.add('cone6', 0xe8573f, -h * 0.75, 6, -10, 7, 4, 7); b.add('cone6', 0x3f7fc4, h * 0.8, 0, -8, 10, 11, 10); b.add('ball5', 0xffd23f, h * 0.8, 11.6, -8, 1);
    },
    gullstatue(b, l) {
      const h = l.size;
      b.add('cyl8', 0xd8cbb4, 0, -8, 0, 15, 11, 15); b.add('cyl8', 0xe8dcc6, 0, 3, 0, 11, 3, 11); b.add('taper6', 0xe8dcc6, 0, 6, 0, 6, h * 0.42, 6);
      gull(b, 0, h * 0.72, 0, 9, 0, true);
    },
    billboard(b, l) {
      const w = l.size, h = w * 0.62, y0 = 12;
      for (const s of [-1, 1]) { b.bar(0x8a5a36, s * w * 0.36, -10, 1, s * w * 0.36, y0 + h, 1, 1.6); b.bar(0x8a5a36, s * w * 0.36, -8, 12, s * w * 0.36, y0 + h * 0.7, 1.5, 1.1); }
      b.add('box', 0xffd23f, 0, y0 + h / 2, 0, w * 1.08, h * 1.12, 1.2); b.add('box', 0x7b3fa0, 0, y0 + h / 2, -0.5, w, h, 1.2);
      const g = b.base.clone(), s = h * 0.36;
      b.base.multiply(new THREE.Matrix4().makeTranslation(w * 0.25, y0 + h * 0.44, -0.2)).scale(new THREE.Vector3(s, s, s * 0.7));
      b.add('ball9', 0xffd9b8, 0, 0, 0, 1); baronFace(b, true);
      b.base.copy(g);
      text(b, 'BUY', -w * 0.22, y0 + h * 0.68, -1.4, w * 0.034, 0xffffff); text(b, 'PUFF', -w * 0.22, y0 + h * 0.3, -1.4, w * 0.034, 0xffd23f);
    },
    stilthuts(b, l) {
      for (let k = 0; k < 8; k++) {
        const x = (k % 4 - 1.5) * 26, z = k < 4 ? -14 : 16, r = [0xf2cf52, 0xe8a03c][k & 1];
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('cyl5', 0x8a5a36, x + sx * 5, -24, z + sz * 5, 0.8, 29, 0.8);
        b.add('box', 0xc48a55, x, 5, z, 15, 1, 15); b.add('cube', 0xffe3b0, x, 5.4, z, 10, 5.6, 10); b.add('cone4', r, x, 10.6, z, 10.4, 7.6, 10.4, 0, Math.PI / 4);
        b.add('box', 0xffd778, x, 8.4, z - Math.sign(z) * 5.1, 2.4, 2.4, 0.3, 0, 0, 0, N); b.add('box', 0x7a4a2c, x + 2.6, 7.6, z + Math.sign(z) * -5.1, 1.8, 3.8, 0.3);
      }
      b.add('box', 0xb57a48, 0, 4.6, 1, 100, 0.8, 5); b.add('box', 0xb57a48, 0, 4.4, 40, 5, 0.8, 78);
      for (let k = 0; k < 9; k++) b.add('cyl5', 0x8a5a36, 0, -20, 6 + k * 9, 0.7, 24.4, 0.7);
      boat(b, 24, 0, -32, 5, 1.2, 0x2fae9a, false); boat(b, -32, 0, -30, 4.4, 4.1, 0xe8573f, false);
    },
    beach(b, l, y, far) {
      for (let k = 0; k < 16; k++) {
        const a = hash2(k, 21) * TAU, r = l.size * (0.15 + 0.8 * hash2(k, 22)), x = Math.cos(a) * r, z = Math.sin(a) * r, g = yAt(l, x, z);
        if (g < 1.6 || g > 11) continue;
        const c = [0xff5a5a, 0x3f9fe0, 0xffc93c, 0x2fbf9a][k % 4];
        b.add('cyl5', 0xffffff, x, g - y, z, 0.3, 6, 0.3); b.add('cone8', (i) => i & 1 ? 0xffffff : c, x, g - y + 5, z, 5, 2.2, 5);
        if (!far) { b.add('box', c, x + 4, g - y + 0.6, z + 1, 2.2, 0.4, 5, 0, a); b.add('box', 0xffffff, x + 4, g - y + 0.9, z + 1, 1, 0.3, 5, 0, a); if (k % 3 === 0) b.add('ball7', (i) => [0xff5a5a, 0xffffff, 0x3f9fe0][i % 3], x - 4, g - y + 1.6, z, 1.4); }
      }
      // a sand castle as big as a house: Palm Bay is proud of it
      const g = yAt(l, -8, 0) - y; b.add('cube', 0xf0cf8a, -8, g - 3, 0, 18, 9, 18);
      for (const s of [-1, 1]) for (const t of [-1, 1]) { b.add('cyl8', 0xf6dba0, -8 + s * 9, g - 3, t * 9, 4, 14, 4); b.add('cone8', 0xeabf72, -8 + s * 9, g + 11, t * 9, 4.6, 6, 4.6); b.bar(0xffffff, -8 + s * 9, g + 16, t * 9, -8 + s * 9, g + 20, t * 9, 0.3); b.add('box', 0xff5a5a, -8 + s * 9 + 1.5, g + 19, t * 9, 3, 1.8, 0.06); }
    },
    pyramid(b, l) {
      const h = l.size;
      for (let k = 0; k < 5; k++) { const w = h * (2.1 - k * 0.36); b.add('cube', k & 1 ? 0xe0c78c : 0xd2b678, 0, k * h * 0.15 - (k ? 0 : 14), 0, w, h * 0.15 + (k ? 0 : 14), w); if (k < 4) b.add('cube', 0x6fbd55, w * 0.42 * (k & 1 ? 1 : -1), k * h * 0.15 + h * 0.15, w * 0.44, w * 0.16, 1.2, w * 0.1); }
      const top = h * 0.75;
      for (let k = 0; k < 15; k++) b.add('cube', 0xf0dcae, 0, k * top / 15, -h * 1.12 + k * h * 0.052, h * 0.3, top / 15 + 0.3, h * 0.09);     // (a little higher than the terraces)
      b.add('cube', 0xf0dcae, 0, top, 0, h * 0.44, h * 0.2, h * 0.4); b.add('cube', 0xd2b678, 0, top + h * 0.2, 0, h * 0.54, h * 0.06, h * 0.5); b.add('cube', 0x3a3040, 0, top, -h * 0.19, h * 0.14, h * 0.15, h * 0.05);
      b.add('ball8', 0xffd23f, 0, top + h * 0.35, 0, h * 0.085, h * 0.085, h * 0.085, 0, 0, 0, N);
    },
    wreck(b, l) {
      const s = l.size / 40;
      b.base.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.16, 0, 0.32)));
      b.loft([{ z: -36 * s, w: 0.6, h: 7 * s, y: 9 * s }, { z: -24 * s, w: 7 * s, h: 9 * s, y: 5 * s }, { z: -4 * s, w: 10 * s, h: 10 * s, y: 2 * s }, { z: 18 * s, w: 9 * s, h: 10 * s, y: 3 * s }, { z: 32 * s, w: 7 * s, h: 11 * s, y: 7 * s }], 8, (i, k) => k === 0 || k === 7 ? 0xa06a40 : [0x7a4a2c, 0x8a5633, 0x6b4028][(i + k) % 3], undefined);
      b.add('cube', 0x8a5633, 0, 10 * s, 24 * s, 15 * s, 8 * s, 14 * s);
      b.bar(0x5c3a22, 0, 8 * s, -8 * s, 2, 52 * s, -10 * s, 1.8 * s); b.bar(0x5c3a22, 0, 8 * s, 14 * s, -4, 34 * s, 16 * s, 1.7 * s); b.bar(0x5c3a22, -13 * s, 38 * s, -9 * s, 15 * s, 40 * s, -9 * s, 1.1 * s);
      const c = [[-12, 37, -9.6], [14, 39, -9.6], [10, 20, -12], [2, 24, -13], [-10, 17, -12]].map((p) => p.map((v) => v * s));
      b.face(c[0], c[2], c[1], 0xf4ead8).face(c[0], c[3], c[2], 0xe9dcc4).face(c[0], c[4], c[3], 0xf4ead8).face(c[1], c[2], c[0], 0xe9dcc4).face(c[2], c[3], c[0], 0xf4ead8).face(c[3], c[4], c[0], 0xe9dcc4);
      b.add('box', 0x2b2f3a, 4 * s, 50 * s, -10 * s, 8 * s, 5 * s, 0.4);
    },
    village(b, l, y, far) {
      const st = Terrain.islandAt(l.x, l.z).style, roofs = st === 'palm' ? [0xf2cf52, 0xe8a03c, 0x2fae9a] : [0xf08a3c, 0xb8483c, 0xe8b13c], walls = st === 'palm' ? [0xffffff, 0xffe3c0, 0xbfeee2] : [0xcbb9a8, 0xe8d2b4, 0xb7a6b0];
      for (let k = 0; k < 17; k++) {
        const a = k * 2.399, r = l.size * Math.sqrt((k + 0.7) / 17) * 0.95, x = Math.cos(a) * r, z = Math.sin(a) * r, h = yAt(l, x, z);
        if (h < 3 || Terrain3D.nearRunway(l.x + x, l.z + z, 78, 420)) continue;
        house(b, x, h - y, z, 9 + hash2(k, 31) * 4, 11 + hash2(k, 32) * 5, 5.5 + hash2(k, 33) * 3, a + Math.PI / 2, walls[k % 3], roofs[(k * 7) % 3], far);
      }
      b.add('cyl8', 0xb5a48c, 0, -2, 0, 3, 4, 3); b.add('cone6', 0xe8573f, 0, 6, 0, 4, 3, 4); for (const s of [-1, 1]) b.add('cyl5', 0x7a5232, s * 2.4, 2, 0, 0.4, 4.4, 0.4);
    },
    arch(b, l) {                                              // a gate of rock in the sea: fly through it
      const W = l.size / 2, H = l.size * 0.9, n = 15, T = l.size * 0.21;
      for (let k = 0; k < n; k++) {
        const a = Math.PI * (k / (n - 1)), t = T * (1.05 + 0.45 * hash2(k, l.x) - 0.25 * Math.sin(a)), x = -Math.cos(a) * (W + T), y = Math.sin(a) * (H + T * 0.6) - 6;
        b.add('ico', k % 3 === 0 ? 0xe2b184 : k % 3 === 1 ? 0xd09a6c : 0xedc398, x, y, (hash2(k, 8) - 0.5) * 6, t * 1.25, t * 1.15, t * 1.35, k * 1.3, k * 0.7);
        if (Math.sin(a) > 0.72) b.add('ico', 0x7ed05c, x, y + t * 0.86, 0, t * 0.95, t * 0.42, t * 1.05, 0, k);
      }
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.add('ico', k & 1 ? 0xc08a60 : 0xd9a87a, s * (W + T) + (hash2(k, s + 5) - 0.5) * T * 2.6, hash2(k, 9) * 5 - 3, (hash2(k, s + 7) - 0.5) * T * 3.4, 6 + hash2(k, 11) * 8, 6 + hash2(k, 12) * 9, 6 + hash2(k, 13) * 7, k, k);
      for (let k = -1; k <= 1; k++) { b.add('tube4', 0x8a5a36, k * 9, H + T * 0.5, 2 * k, 0.8, 6, 0.8); b.add('ico', 0x55b84a, k * 9, H + T * 0.5 + 8, 2 * k, 4.6, 4.2, 4.6, k); }
    },
    heads(b, l, y) {                                          // stone heads look at the sea and wait
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 15, z = Math.abs(k - 2) * 5, g = yAt(l, x, z) - y - 2, s = l.size * (0.8 + hash2(k, 41) * 0.35) / 22, c = [0x9a939c, 0x8b8590, 0xa9a2a8][k % 3];
        b.add('cube', c, x, g, z, 9 * s, 21 * s, 8 * s, 0.06, 0, 0); b.add('box', c, x, g + 16.6 * s, z - 4 * s, 9.6 * s, 2.6 * s, 3 * s); b.add('box', c, x, g + 12 * s, z - 5 * s, 2.6 * s, 7 * s, 3.4 * s);
        b.add('box', 0x6c6672, x, g + 6.8 * s, z - 4 * s, 5 * s, 1.4 * s, 1.4 * s); for (const q of [-1, 1]) { b.add('box', 0x57525e, x + q * 2.8 * s, g + 14.4 * s, z - 4 * s, 2 * s, 1.6 * s, 0.8 * s); b.add('box', c, x + q * 5 * s, g + 12 * s, z, 1.2 * s, 7 * s, 3 * s); }
        if (k === 2) { b.add('cyl8', 0xe8573f, x, g + 21 * s, z, 6 * s, 4 * s, 6 * s); }
      }
    },
    observatory(b, l) {
      const r = l.size * 0.55;
      b.add('cyl12', 0xf4ead8, 0, -8, 0, r, 8 + r * 0.8, r); b.add('cyl12', 0xc98a52, 0, r * 0.78, 0, r * 1.08, 1.2, r * 1.08);
      b.add('ball12', (i, x, y, z) => y < 0.02 ? -1 : Math.abs(x) < 0.2 && z < 0.1 ? 0x2b3350 : 0xdfe9f4, 0, r * 0.8, 0, r * 0.98);
      b.bar(0xffc93c, 0, r * 1.05, 0, 0, r * 2.05, -r * 1.25, r * 0.3); b.add('cube', 0xf4ead8, r * 1.3, -8, 3, r, 14, r * 1.1); b.add('cube', 0xe8573f, r * 1.3, 6, 3, r * 1.1, 1.4, r * 1.2); b.add('box', 0xffd778, 0, 3, -r * 0.98, 3, 4, 0.6, 0, 0, 0, N);
    },
    springs(b, l, y, far) {
      for (let k = 0; k < 6; k++) {
        const a = k * 2.4, d = l.size * 0.16 * Math.sqrt(k) * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 7 + hash2(k, 51) * 7, g = yAt(l, x, z) - y;
        b.add('cyl9', 0xe9d9bd, x, g - 7, z, r * 1.25, 8.2, r * 1.25); b.add('cyl9', 0xffa94d, x, g - 6, z, r * 1.08, 7.5, r * 1.08); b.add('disc9', 0x3fd8e0, x, g + 1.62, z, r * 0.9, 1, r * 0.9, 0, 0, 0, N);
      }
    },
    castle(b, l) {
      const ice = [0xbfeaff, 0x9fdcff, 0xdff6ff], h = l.size;
      const tower = (x, z, r, t) => { b.add('cyl8', (i) => ice[i % 3], x, -22, z, r, t + 22, r); b.add('cyl8', 0xffffff, x, t, z, r * 1.2, 2.6, r * 1.2); b.add('cone8', (i) => i & 1 ? 0x6fb8f0 : 0x8accff, x, t + 2.6, z, r * 1.15, r * 2.9, r * 1.15); b.bar(0xffffff, x, t + r * 2.8, z, x, t + r * 3.9, z, 0.4); b.add('box', 0xff5a7a, x + 2, t + r * 3.7, z, 4, 2.2, 0.1); for (let q = 0; q < 3; q++) b.add('box', 0xfff0a0, x, t * (0.4 + q * 0.2), z - r * 0.96, 1.8, 3.2, 0.6, 0, 0, 0, N); };
      b.add('cube', 0xd2f0ff, 0, -20, 0, h * 0.72, 20 + h * 0.36, h * 0.6);
      tower(-h * 0.38, -h * 0.32, 7, h * 0.52); tower(h * 0.38, -h * 0.32, 7, h * 0.52); tower(-h * 0.38, h * 0.32, 7, h * 0.6); tower(h * 0.38, h * 0.32, 7, h * 0.6); tower(0, 4, 11, h * 0.86);
      b.add('box', 0x4f8fd0, 0, 4, -h * 0.305, 10, 14, 0.8); for (let k = -4; k <= 4; k++) b.add('cube', 0xffffff, k * h * 0.075, h * 0.36, -h * 0.29, 3.2, 3, 3);
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; b.add('octa', ice[k % 3], Math.cos(a) * h * 0.68, -2, Math.sin(a) * h * 0.62, 4, 13 + hash2(k, 61) * 9, 4, hash2(k, 62) * 0.5, k); }
    },
    igloos(b, l, y, far) {
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * TAU, x = Math.cos(a) * 21, z = Math.sin(a) * 15, g = yAt(l, x, z) - y;
        b.add('dome9', (i) => i % 3 ? 0xffffff : 0xdcecfb, x, g - 0.6, z, 7, 6.4, 7); b.add('box', 0xf4faff, x, g + 1.6, z - 7, 4, 4.4, 4); b.add('box', 0xffc860, x, g + 1.4, z - 9.1, 2.4, 3.2, 0.3, 0, 0, 0, N);
      }
      if (!far) for (let k = 0; k < 14; k++) { const x = -26 + k * 3.7 + hash2(k, 5) * 2, z = -25 + hash2(k, 6) * 9, g = yAt(l, x, z) - y; b.add('ball6', 0x2b3350, x, g + 1.5, z, 0.9, 1.5, 0.8); b.add('ball5', 0xffffff, x, g + 1.4, z - 0.4, 0.66, 1.2, 0.6); b.add('box', 0xffa62e, x, g + 2.4, z - 1, 0.4, 0.3, 0.8); }
      b.bar(0xffffff, 0, 0, 0, 0, 13, 0, 0.6); b.add('box', 0xff5a7a, 3.4, 11.6, 0, 6, 3, 0.3);
    },
    station(b, l, y) {
      for (let k = -1; k <= 1; k++) { const x = k * 18; for (const s of [-1, 1]) for (const t of [-1, 1]) b.bar(0x47536b, x + s * 6, -6, t * 5, x + s * 5, 5, t * 4, 0.9); b.add('cyl8', k ? 0xe8453c : 0xf4f8ff, x, 8.4, 8, 6, 16, 5, -Math.PI / 2); for (let q = -1; q <= 1; q++) b.add('box', 0xffe08a, x + 5.6, 9, q * 4.6, 0.8, 2.1, 2.4, 0, 0, 0, N); if (k < 1) b.add('box', 0xc9d4e0, x + 9, 8.4, 0, 9, 3.6, 3.6); }
      b.add('ball9', (i) => i % 2 ? 0xffffff : 0xe2ecf6, 18, 19, 3, 7); b.add('cyl8', 0xc9d4e0, 18, 12, 3, 3, 4, 3); b.bar(0xff5a3c, -18, 12, 0, -18, 34, 0, 0.7); b.add('ball5', 0xff4030, -18, 34.5, 0, 1, 1, 1, 0, 0, 0, A);
      b.add('cube', 0xffb52e, 2, 0, -18, 6, 5, 9); b.add('cube', 0x8fd8f2, 2, 5, -19, 5, 3, 5); for (const s of [-1, 1]) b.add('box', 0x2b2f3a, 2 + s * 3.4, 1.4, -18, 1.4, 2.8, 11);
    },
    snowman(b, l) {
      const s = l.size / 26;
      b.add('ball9', 0xffffff, 0, 5 * s, 0, 8.4 * s, 7.6 * s, 8.4 * s); b.add('ball9', 0xf4f9ff, 0, 14.6 * s, 0, 5.9 * s); b.add('ball8', 0xffffff, 0, 21.6 * s, 0, 4.2 * s);
      b.add('cone6', 0xff8a2e, 0, 21.4 * s, -3.6 * s, 0.9 * s, 5 * s, 0.9 * s, -Math.PI / 2); for (const k of [-1, 1]) { b.add('ball5', 0x20242e, k * 1.5 * s, 22.8 * s, -3.6 * s, 0.6 * s); b.bar(0x7a5232, k * 5 * s, 15 * s, 0, k * 13 * s, 20 * s, -1, 0.7 * s); }
      for (let k = 0; k < 3; k++) b.add('ball5', 0x20242e, 0, (12 + k * 2.6) * s, (-5.7 + Math.abs(k - 1) * 0.3) * s, 0.6 * s);
      b.add('cyl9', 0xe8453c, 0, 17.8 * s, 0, 4 * s, 1.8 * s, 4 * s); b.add('box', 0xe8453c, 2.4 * s, 15 * s, -5 * s, 1.8 * s, 5.6 * s, 0.8 * s); b.add('cyl9', 0x2b3350, 0, 24.6 * s, 0, 5 * s, 0.8 * s, 5 * s); b.add('cyl9', 0x2b3350, 0, 25.2 * s, 0, 3.2 * s, 5 * s, 3.2 * s);
    },
    ruin(b, l, y) {
      for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, h = l.size * (0.3 + 0.75 * hash2(k, 71)); b.add('cube', k & 1 ? 0xc9bfae : 0xb3a897, Math.cos(a) * 11, -10, Math.sin(a) * 11, 6.6, h + 10 + (k & 1) * 0.3, 4.4, 0, a + Math.PI / 2); }
      for (let k = 0; k < 7; k++) { const x = 16 + k * 6, g = yAt(l, x, 4) - y; b.add('cube', 0xbdb2a0, x, g - 6, 4, 5.6, 9 + 6 * hash2(k, 72), 4); }
      b.add('ico', 0x6fbd55, 4, l.size * 0.55, 9, 5, 4, 3); b.add('ico', 0x55a84a, -9, 6, -7, 4, 5, 4); b.bar(0x7a5232, 0, 0, 0, 0, l.size * 1.15, 0, 0.8); b.add('box', 0xffd23f, 4.4, l.size * 1.05, 0, 8, 5, 0.3);
    },
    nest(b, l) {                                             // the first gull of the Post is said to live here
      const r = l.size * 0.7;
      for (let k = 0; k < 34; k++) { const a = k * 1.7, q = r * (0.82 + hash2(k, 81) * 0.3); b.bar([0xb98450, 0x9a6a3e, 0xcfa060][k % 3], Math.cos(a) * q, hash2(k, 82) * 8, Math.sin(a) * q, Math.cos(a + 1.1) * q, 1 + hash2(k, 83) * 8, Math.sin(a + 1.1) * q, 1.5); }
      b.add('cyl12', 0xa87a4a, 0, -5, 0, r, 7.5, r);
      for (let k = 0; k < 3; k++) b.add('ball8', k === 1 ? 0xffd23f : 0xf4f0e2, Math.cos(k * 2.1) * r * 0.42, 6.4, Math.sin(k * 2.1) * r * 0.42, 4.2, 5.8, 4.2, 0.2, k);
      gull(b, r * 0.6, 14, r * 0.7, 6.4, 5.6, false);
    }
  };

  // a small boat: s its size, a sail or a cabin
  function boat(b, x, y, z, s, heading, color, sail) {
    const g = b.base.clone();
    b.base.multiply(new THREE.Matrix4().makeRotationY(-heading).setPosition(x, y, z)).scale(new THREE.Vector3(s, s, s));
    boatHull(b, color);
    if (sail) sailRig(b, 0xffffff, color); else cabin(b);
    b.base.copy(g);
  }
  function boatHull(b, color) {                              // about 4 long, its front at −z, floats at y = 0
    const R = [{ z: -2.1, w: 0.05, d: 0.95 }, { z: -1.1, w: 0.55, d: 0.75 }, { z: 0.2, w: 0.78, d: 0.68 }, { z: 1.7, w: 0.6, d: 0.7 }];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const p = R[i], q = R[i + 1], a = [s * p.w, p.d, p.z], c = [s * q.w, q.d, q.z], d = [s * q.w * 0.45, -0.4, q.z], e = [s * p.w * 0.45, -0.4, p.z];
      const m1 = [s * p.w * 0.94, p.d - 0.22, p.z], m2 = [s * q.w * 0.94, q.d - 0.22, q.z];
      if (s > 0) { b.quad(a, c, m2, m1, 0xffffff); b.quad(m1, m2, d, e, color); } else { b.quad(c, a, m1, m2, 0xffffff); b.quad(m2, m1, e, d, color); }
      if (s > 0) b.quad([-p.w, p.d - 0.1, p.z], [-q.w, q.d - 0.1, q.z], [q.w, q.d - 0.1, q.z], [p.w, p.d - 0.1, p.z], 0xd9a86c);
    }
    b.quad([0.6, 0.7, 1.7], [-0.6, 0.7, 1.7], [-0.27, -0.4, 1.7], [0.27, -0.4, 1.7], color);
  }
  function sailRig(b, color, stripe) {
    b.bar(0x8a5a36, 0, 0.6, -0.2, 0, 4.4, -0.2, 0.09); b.bar(0x8a5a36, 0, 1.05, -0.2, 0, 1.0, 1.6, 0.07);
    for (const s of [-1, 1]) {
      const t = (p, q, r, c) => s > 0 ? b.face(p, q, r, c) : b.face(p, r, q, c), k = 0.02 * s;
      t([k, 4.3, -0.12], [k + 0.16, 2.3, 0.5], [k, 1.15, -0.12], color); t([k, 1.15, -0.12], [k + 0.16, 2.3, 0.5], [k, 1.1, 1.55], color); t([k, 4.3, -0.12], [k, 1.1, 1.55], [k + 0.16, 2.3, 0.5], stripe);
      t([k, 3.7, -0.3], [k, 0.95, -0.35], [k, 0.95, -2.0], color);
    }
  }
  function cabin(b) { b.add('cube', 0xffffff, 0, 0.55, 0.5, 0.8, 0.95, 1.1); b.add('box', 0x7fd0f0, 0, 1.15, -0.08, 0.66, 0.4, 0.06); b.add('box', 0xe8573f, 0, 1.54, 0.5, 0.95, 0.1, 1.3); b.add('box', 0xffe08a, 0.42, 1.12, 0.5, 0.05, 0.36, 0.5, 0, 0, 0, N); }

  function draw(b, l, y, far) {
    const f = DRAW[l.kind];
    if (!f) return;
    b.at(l.x, y, l.z, l.heading);
    f(b, l, y, far);
    b.at();
  }
  return { draw, baronFace, text, person, house, gull, boat, boatHull, sailRig, cabin };
})();
