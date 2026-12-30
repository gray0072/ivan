'use strict';

// ============================================================
// Aeropilot — the models of everything that flies, floats and is
// put into the world by a mission: Models3D.sync(dt, cam) reads
// targets[], props[], drops[], shots[] and draws each by its kind
// (the fields: spec/code.md "Props"); an unknown kind is a small
// bright marker. One pool of instances per model; nothing here
// changes the simulation. The planes themselves: Models3D.plane.
// ============================================================

const Models3D = (() => {
  const A = Kit.GLOW.always, B = Kit.Builder;
  const M = {};                                  // the pools by name
  const RAINBOW = [0xff5a4f, 0xffa23c, 0xffd93b, 0x4fcb6a, 0x3f9fea, 0x9b6be0];
  const PARTY = [[1, 0.35, 0.32], [1, 0.78, 0.2], [0.3, 0.8, 0.42], [0.25, 0.62, 0.95], [0.72, 0.42, 0.9], [1, 0.55, 0.75]];
  // draws `f` in a place of its own: moved, then scaled
  function inside(b, x, y, z, sx, sy, sz, f) {
    const g = b.base.clone();
    b.base.multiply(new THREE.Matrix4().makeTranslation(x, y, z)).scale(new THREE.Vector3(sx, sy, sz));
    f();
    b.base.copy(g);
  }

  // ---------- the planes ----------
  // body, trim: the paint; the front is −z, the wheels stand 3 m under the middle; mono: one wing (the rival)
  function plane(b, body, trim, mono) {
    const light = Kit.mix(body, 0xffffff, 0.75), deep = Kit.mix(body, 0x40200a, 0.18), wood = 0xb9824e;
    b.loft([{ z: -4.7, w: 1.05, h: 1.05, y: 0.1 }, { z: -4.2, w: 1.3, h: 1.3, y: 0.12 }, { z: -2.4, w: 1.38, h: 1.42, y: 0.15 }, { z: 0.6, w: 1.2, h: 1.32, y: 0.2 }, { z: 3.4, w: 0.72, h: 0.86, y: 0.45 }, { z: 6.1, w: 0.2, h: 0.42, y: 0.72 }, { z: 6.4, w: 0, h: 0, y: 0.75 }], 10,
      (i, k) => i === 0 ? trim : k === 2 || k === 7 ? light : k > 3 && k < 6 ? deep : body);
    b.add('cyl10', 0x3a4150, 0, 0.1, -4.6, 0.95, 0.25, 0.95, -Math.PI / 2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add('box', 0x6a7280, Math.sin(a) * 1.28, 0.12 + Math.cos(a) * 1.28, -3.7, 0.34, 0.34, 0.8); }
    // the wings: a long board with a lighter band and a round end
    const wing = (y, z, span, chord, up) => {
      for (const s of [-1, 1]) {
        const e = (x) => y + x * up;
        const seg = (x0, x1, c0, c1, col) => {
          const a = [s * x0, e(x0) + 0.17, z - c0 / 2], c = [s * x1, e(x1) + 0.13, z - c1 / 2], d = [s * x1, e(x1) + 0.05, z + c1 / 2], f = [s * x0, e(x0) + 0.07, z + c0 / 2];
          const g = [s * x0, e(x0) - 0.13, z - c0 / 2 + 0.1], h = [s * x1, e(x1) - 0.08, z - c1 / 2 + 0.1];
          const Q = (p, q, r, t, k) => s > 0 ? b.quad(p, q, r, t, k) : b.quad(t, r, q, p, k);
          Q(f, d, c, a, col); Q(g, h, d, f, deep); Q(a, c, h, g, light);
        };
        seg(0, span * 0.62, chord, chord, body); seg(span * 0.62, span * 0.72, chord, chord, 0xffffff);
        seg(span * 0.72, span * 0.92, chord, chord * 0.94, trim); seg(span * 0.92, span, chord * 0.94, chord * 0.5, trim);
      }
    };
    if (mono) wing(-0.45, -0.9, 7.6, 2.9, 0.07);
    else {
      wing(-0.75, -0.7, 6.8, 2.5, 0.045); wing(2.55, -1.3, 7.6, 2.7, 0.03);
      for (const s of [-1, 1]) {
        for (const z of [-1.9, -0.4]) b.bar(wood, s * 4.7, -0.5, z + 0.3, s * 4.9, 2.65, z - 0.2, 0.2);
        b.bar(wood, s * 0.8, 1.3, -1.9, s * 1.2, 2.55, -2.1, 0.16); b.bar(wood, s * 0.8, 1.3, -0.4, s * 1.2, 2.55, -0.5, 0.16);
      }
    }
    // the tail
    for (const s of [-1, 1]) {
      const q = [[0, 0.86, 4.5], [s * 2.6, 0.9, 5.2], [s * 2.6, 0.88, 6.3], [0, 0.84, 6.3]];
      if (s < 0) q.reverse();
      b.quad(q[3], q[2], q[1], q[0], body); b.quad(q[0], q[1], q[2], q[3], deep);
    }
    const fin = [[0.9, 4.3], [2.7, 5.5], [2.75, 6.5], [0.6, 6.6]];
    for (const x of [-0.07, 0.07]) { const q = fin.map((p) => [x, p[0], p[1]]); if (x > 0) q.reverse(); b.quad(q[3], q[2], q[1], q[0], trim); }
    b.add('box', 0xffffff, 0, 1.75, 5.85, 0.2, 0.55, 0.55);
    // the pilot: a leather cap, goggles, a scarf
    b.add('cyl8', 0x4a3426, 0, 1.38, 0.3, 0.72, 0.14, 0.85); b.add('ball7', 0xffcfa2, 0, 1.95, 0.35, 0.46); b.add('dome7', 0x7a4a2c, 0, 2.02, 0.38, 0.52, 0.5, 0.54);
    b.add('box', 0x9fe0ff, 0, 2.02, -0.08, 0.62, 0.22, 0.16); b.add('cyl6', 0xf0452f, 0, 1.46, 0.36, 0.46, 0.2, 0.46);
    if (!mono) {
      b.add('box', 0xf0452f, 0.25, 1.62, 1.3, 0.24, 0.12, 1.5, -0.1);
      const w = [[-0.7, 1.4, -0.75], [0.7, 1.4, -0.75], [0.55, 2.0, -0.55], [-0.55, 2.0, -0.55]];
      b.quad(w[0], w[1], w[2], w[3], 0xc9f0ff).quad(w[3], w[2], w[1], w[0], 0xc9f0ff);
    }
    // an envelope on each side (the Post) or the Baron's moustache on the nose
    for (const s of [-1, 1]) {
      if (!mono) { b.add('box', 0xffffff, s * 1.12, 0.32, 1.5, 0.12, 0.82, 1.3, 0, s * 0.12); b.add('box', 0xf0452f, s * 1.2, 0.32, 1.5, 0.08, 0.3, 0.3, 0, s * 0.12); continue; }
      b.add('ball6', 0x2a1a12, s * 0.62, -0.5, -4.72, 0.72, 0.26, 0.24, 0, 0, s * 0.35); b.add('ball5', 0x2a1a12, s * 1.3, -0.18, -4.6, 0.2, 0.34, 0.2);
      b.add('ball6', 0xffffff, s * 0.55, 0.62, -4.66, 0.34, 0.4, 0.2); b.add('ball5', 0x20242e, s * 0.5, 0.62, -4.85, 0.15);
    }
    // the wheels
    for (const s of [-1, 1]) {
      b.bar(wood, s * 0.75, -0.9, -2.5, s * 1.5, -2.35, -2.2, 0.17); b.bar(wood, s * 0.75, -0.9, -1.2, s * 1.5, -2.35, -2.1, 0.14);
      b.add('cyl9', 0x2f3440, s * 1.5 - 0.18, -2.35, -2.15, 0.66, 0.36, 0.66, 0, 0, -Math.PI / 2); b.add('cyl6', trim, s * 1.5 - 0.22, -2.35, -2.15, 0.3, 0.44, 0.3, 0, 0, -Math.PI / 2);
    }
    b.add('ball5', 0x2f3440, 0, 0.12, 6.1, 0.22);
  }
  function propeller(b, spinner) {
    b.add('cone7', spinner, 0, 0, 0.15, 0.5, 0.95, 0.5, -Math.PI / 2);
    for (const s of [-1, 1]) { b.add('box', 0x7a4a2c, 0, s * 1.15, -0.1, 0.34, 1.9, 0.1, 0, s * 0.4); b.add('box', 0xffd23f, 0, s * 2.05, -0.1, 0.36, 0.24, 0.12, 0, s * 0.4); }
  }

  // ---------- the balloons: radius 1, the middle at 0; drawn as wide as the target ----------
  const stripes = (cols, n) => (i, x, y, z) => cols[Math.floor((Math.atan2(x, z) / TAU + 1.001) * n) % cols.length];
  function string(b, y) { b.add('cone4', 0x6b4a2f, 0, y + 0.02, 0, 0.12, 0.16, 0.12); b.bar(0xfff1d6, 0, y, 0, 0.05, y - 0.55, 0.04, 0.03); b.bar(0xfff1d6, 0.05, y - 0.55, 0.04, -0.05, y - 1.05, -0.03, 0.03); }
  const BALLOONS = [
    (b) => {                                                             // the Baron himself
      b.add('ball10', (i, x, y) => y < -0.5 ? 0xd8453c : 0xffcf9f, 0, 0, 0, 1, 0.98, 0.96); Landmarks3D.baronFace(b, true); string(b, -1);
    },
    (b) => { b.add('ball10', stripes([0xff5a4f, 0xffffff], 10), 0, 0.08, 0, 1, 1.02, 1); b.add('cone10', 0xffd23f, 0, -1.12, 0, 0.36, 0.3, 0.36); string(b, -1.1); },
    (b) => {                                                             // a heart
      for (const s of [-1, 1]) b.add('ball8', 0xff5f93, s * 0.42, 0.28, 0, 0.6, 0.62, 0.46, 0, 0, s * 0.3);
      b.add('cone8', 0xff5f93, 0, 0.24, 0, 0.93, 1.26, 0.44, Math.PI); b.add('ball5', 0xffc2d6, 0.5, 0.52, -0.38, 0.18, 0.22, 0.1); string(b, -1);
    },
    (b) => {                                                             // a star
      const p = [];
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = k & 1 ? 0.52 : 1.08; p.push([Math.sin(a) * r, Math.cos(a) * r, 0]); }
      for (let k = 0; k < 10; k++) { const q = p[k], r = p[(k + 1) % 10]; b.face([0, 0, -0.42], q, r, k & 1 ? 0x35b9e6 : 0x5fd0f4); b.face([0, 0, 0.42], r, q, k & 1 ? 0x2a9fcc : 0x46bfe4); }
      for (const s of [-1, 1]) b.add('ball5', 0x20242e, s * 0.2, 0.12, -0.38, 0.08, 0.13, 0.08);
      b.add('box', 0x20242e, 0, -0.14, -0.38, 0.26, 0.06, 0.08); string(b, -0.6);
    },
    (b) => {                                                             // a fish
      b.loft([{ z: -1.05, w: 0.25, h: 0.3 }, { z: -0.7, w: 0.52, h: 0.66 }, { z: -0.1, w: 0.62, h: 0.86 }, { z: 0.5, w: 0.36, h: 0.5 }, { z: 0.85, w: 0.1, h: 0.16 }], 8, (i, k) => i === 1 ? 0xffffff : k === 3 || k === 4 ? 0xfff0c0 : i % 2 ? 0xff8a2e : 0xffa53c);
      b.add('disc8', 0xff8a2e, 0, 0, -1.05, 0.25, 1, 0.3, -Math.PI / 2);
      for (const y of [1, -1]) { const t = [[0, 0, 0.7], [0, 0.7 * y, 1.4], [0, 0.05 * y, 1.1]]; b.face(t[0], t[1], t[2], 0xff7a1e).face(t[1], t[0], t[2], 0xff7a1e); }
      for (const s of [-1, 1]) { b.add('ball6', 0xffffff, s * 0.42, 0.22, -0.68, 0.17); b.add('ball5', 0x20242e, s * 0.54, 0.24, -0.74, 0.09); b.add('cone4', 0xff7a1e, s * 0.55, -0.1, 0, 0.3, 0.5, 0.06, 0, 0, s * -1.9); }
      b.add('cone4', 0xff7a1e, 0, 0.7, 0.05, 0.08, 0.5, 0.45); string(b, -0.84);
    },
    (b) => {                                                             // a rainbow with a basket
      b.add('ball10', stripes(RAINBOW, 12), 0, 0.12, 0, 0.98, 1, 0.98); b.add('cone8', 0xffffff, 0, -1.02, 0, 0.32, 0.26, 0.32);
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.bar(0x6b4a2f, s * 0.2, -0.85, t * 0.2, s * 0.13, -1.3, t * 0.13, 0.02);
      b.add('cube', 0xb9824e, 0, -1.55, 0, 0.36, 0.28, 0.36);
    }
  ];
  function goldBalloon(b) {
    b.add('ball9', (i) => i & 1 ? 0xffc21a : 0xffe05a, 0, 0, 0, 1, 1, 1, 0, 0, 0, A);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; b.add('cone4', 0xfff3b0, Math.sin(a) * 0.42, 0.82, Math.cos(a) * 0.42, 0.16, 0.42, 0.16, 0, 0, 0, A); }
    b.add('cyl10', 0xffd23f, 0, 0.78, 0, 0.5, 0.18, 0.5, 0, 0, 0, A);
    for (const s of [-1, 1]) b.add('ball5', 0x5a3a10, s * 0.3, 0.12, -0.92, 0.11, 0.16, 0.1);
    b.add('box', 0x5a3a10, 0, -0.2, -0.96, 0.4, 0.07, 0.08); string(b, -1);
  }

  // ---------- robots, radius 1 ----------
  function drone(b, body, dark, eye) {
    b.add('ball8', (i, x, y) => y < -0.3 ? dark : body, 0, 0, 0, 0.56, 0.42, 0.56); b.add('cyl10', dark, 0, -0.06, 0, 0.6, 0.1, 0.6);
    b.add('ball7', 0xffffff, 0, 0.04, -0.46, 0.25, 0.25, 0.16); b.add('ball6', eye, 0, 0.04, -0.6, 0.14, 0.14, 0.08, 0, 0, 0, A); b.add('box', dark, 0, 0.32, -0.46, 0.5, 0.08, 0.12, 0.3);
    for (const s of [-1, 1]) { b.bar(dark, s * 0.4, 0.05, 0, s * 0.95, 0.22, 0, 0.1); b.add('torus10', body, s * 0.95, 0.24, 0, 0.36, 0.36, 0.42, Math.PI / 2); b.add('cyl5', dark, s * 0.95, 0.14, 0, 0.08, 0.2, 0.08); }
    b.add('cone5', dark, 0, 0.36, 0.1, 0.06, 0.34, 0.06); b.add('ball5', eye, 0, 0.72, 0.1, 0.07, 0.07, 0.07, 0, 0, 0, A);
  }
  function thief(b) {
    drone(b, 0x9aa5b8, 0x4a5468, 0xffb02e);
    b.add('box', 0x20242e, 0, 0.13, -0.42, 0.62, 0.2, 0.2);              // a burglar's mask
    for (const s of [-1, 1]) { b.bar(0x4a5468, s * 0.25, -0.3, -0.05, s * 0.42, -0.72, -0.08, 0.08); b.bar(0x4a5468, s * 0.42, -0.72, -0.08, s * 0.2, -0.95, -0.1, 0.07); }
  }
  function carrier(b) {
    drone(b, 0xc93a34, 0x5c2430, 0xffe04a);
    b.add('cube', 0x5c2430, 0, -0.62, 0.05, 0.8, 0.32, 0.9); b.add('box', 0x2a1018, 0, -0.45, 0.52, 0.6, 0.24, 0.06);
    for (const s of [-1, 1]) b.add('box', 0xffd23f, s * 0.41, -0.45, 0.05, 0.03, 0.12, 0.8);
  }

  // ---------- airships ----------
  function airship(b, len, r, body, stripe, fin) {
    const R = [[-1, 0.16], [-0.93, 0.42], [-0.78, 0.72], [-0.5, 0.95], [-0.1, 1], [0.3, 0.95], [0.62, 0.72], [0.86, 0.4], [1, 0.1]].map(([z, w]) => ({ z: z * len / 2, w: w * r, h: w * r }));
    b.loft(R, 12, (i, k) => k % 3 === 0 ? stripe : i % 2 ? body : Kit.mix(body, 0xffffff, 0.09));
    b.add('disc12', stripe, 0, 0, -len / 2, r * 0.16, 1, r * 0.16, -Math.PI / 2); b.add('disc12', stripe, 0, 0, len / 2, r * 0.1, 1, r * 0.1, Math.PI / 2);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, p = (u, z) => [Math.sin(a) * u, Math.cos(a) * u, z], q = [p(r * 0.35, len * 0.28), p(r * 1.35, len * 0.42), p(r * 1.35, len * 0.52), p(r * 0.1, len * 0.49)];
      b.quad(q[0], q[1], q[2], q[3], fin).quad(q[3], q[2], q[1], q[0], fin);
    }
  }
  function tetheredAirship(b) {
    airship(b, 74, 12, 0x6a4c9c, 0xffc93c, 0xe8453c);
    inside(b, 0, 1, -27, 9.5, 9.5, 11, () => Landmarks3D.baronFace(b, true));
    b.add('cube', 0xfff1d6, 0, -16, 2, 6, 5, 16);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add('box', 0xffe08a, s * 3.1, -13.2, -4 + k * 4, 0.3, 2, 2, 0, 0, 0, A);
  }
  // the Colossus: 300 m, the hull's radius 36 m; a palace hangs under it
  function colossus(b) {
    const L = 300, r = 36, P1 = 0x7b3fa8, P2 = 0x8f52bd, G = 0xffc93c, wall = 0xfff1d6, red = 0xe8453c;
    const S = [[-1, 0.1], [-0.96, 0.34], [-0.86, 0.62], [-0.7, 0.84], [-0.48, 0.96], [-0.2, 1], [0.1, 1], [0.36, 0.95], [0.6, 0.8], [0.8, 0.54], [0.93, 0.28], [1, 0.06]];
    b.loft(S.map(([z, w]) => ({ z: z * L / 2, w: w * r, h: w * r })), 18, (i, k) => k % 6 === 0 ? G : (i + k) & 1 ? P1 : P2);
    for (const i of [2, 4, 5, 6, 7, 8]) { const w = S[i][1] * r * 1.01, z = S[i][0] * L / 2; b.loft([{ z: z - 1.6, w, h: w }, { z, w: w * 1.03, h: w * 1.03 }, { z: z + 1.6, w, h: w }], 18, G); }
    inside(b, 0, 2, -L * 0.385, 27, 27, 40, () => Landmarks3D.baronFace(b, false));      // the Baron looks out of the bow
    b.add('cyl12', 0x3a2a5c, 0, r * 0.94, -58, 21, 2.6, 21); b.add('cyl12', G, 0, r * 0.99, -58, 14, 5, 14); b.add('cyl12', 0x3a2a5c, 0, r * 1.1, -58, 13.6, 17, 13.6);      // the top hat
    // the palace: two decks of windows, towers at the front
    b.add('cube', wall, 0, -r - 13, -6, 20, 15, 84); b.add('cube', G, 0, -r - 14.4, -6, 23, 1.6, 90); b.add('cube', wall, 0, -r - 21, -10, 14, 7, 54); b.add('cube', G, 0, -r - 22, -10, 16, 1.2, 58);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 12; k++) { b.add('box', 0xffe08a, s * 10.1, -r - 5, -44 + k * 7, 0.5, 4.6, 3, 0, 0, 0, A); if (k > 1 && k < 9) b.add('box', 0xffe08a, s * 7.1, -r - 17.6, -44 + k * 7, 0.5, 3, 3, 0, 0, 0, A); }
      b.add('cyl8', wall, s * 9, -r - 13, -50, 4.4, 15, 4.4); b.add('cone8', red, s * 9, -r + 1, -50, 5.4, 8, 5.4);
    }
    b.add('box', 0xffe08a, 0, -r - 5, -48.2, 9, 6, 0.6, 0, 0, 0, A);
    // four fins with golden ends
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, c = Math.sin(a), d = Math.cos(a), at2 = (u, z, w) => [c * u + d * w, d * u - c * w, z];
      for (const s of [-0.7, 0.7]) for (const [pts, col, w] of [[[[0.5, 0.3], [1.55, 0.43], [1.55, 0.52], [0.2, 0.49]], red, s], [[[1.2, 0.405], [1.56, 0.44], [1.56, 0.521], [1.2, 0.514]], G, s * 1.4]]) {
        const q = pts.map(([u, z]) => at2(u * r, z * L, w));
        if (s > 0) q.reverse();
        b.quad(q[0], q[1], q[2], q[3], col);
      }
    }
    for (const s of [-1, 1]) for (const z of [-62, 72]) { b.bar(G, s * 30, -14, z, s * 50, -14, z, 2.4); b.bar(G, s * 26, -24, z, s * 48, -15, z, 1.4); }      // the arms of the engines
  }
  function friend(b) {                            // radius 1: the school's rainbow, a basket full of children
    b.add('ball12', stripes(RAINBOW, 12), 0, 0.1, 0, 1, 1.06, 1);
    b.add('cone12', 0xffffff, 0, -0.62, 0, 0.62, -0.42, 0.62);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.bar(0x6b4a2f, s * 0.32, -0.9, t * 0.32, s * 0.24, -1.55, t * 0.24, 0.025);
    b.add('cube', 0xc48a55, 0, -1.95, 0, 0.62, 0.36, 0.62); b.add('cube', 0x8a5a36, 0, -1.62, 0, 0.68, 0.06, 0.68);
    const H = [0x6b4a2f, 0xffd23f, 0x20242e, 0xc9552e, 0x8a5a36];
    for (let k = 0; k < 5; k++) {
      const x = (k % 3 - 1) * 0.2, z = k < 3 ? -0.2 : 0.18, y = -1.4;
      b.add('ball6', 0xffcfa2, x, y, z, 0.09); b.add('dome6', H[k], x, y + 0.02, z, 0.1, 0.1, 0.1); b.add('cube', RAINBOW[k], x, y - 0.26, z, 0.14, 0.2, 0.12); b.bar(0xffcfa2, x + 0.06, y - 0.12, z, x + 0.14, y + 0.12, z - 0.04, 0.035);
    }
  }

  // ---------- things on the way ----------
  function hoop(b, tube, n, colors) {             // a standing ring, radius 1 inside
    const R = 1 + tube, S = 6;
    const pt = (i, k) => { const a = i / n * TAU, t = k / S * TAU, q = R + Math.cos(t) * tube; return [Math.cos(a) * q, Math.sin(a) * q, Math.sin(t) * tube * 1.5]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) b.quad(pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1), colors[i % colors.length], A);
  }
  function parachute(b, cols) {                   // 1 wide, hangs over 0
    b.add('dome10', stripes(cols, 10), 0, 1, 0, 1, 0.62, 1); b.add('dome10', 0xffffff, 0, 1, 0, 0.98, 0.5, -0.98);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; b.bar(0xffffff, Math.cos(a) * 0.95, 1.02, Math.sin(a) * 0.95, 0, 0, 0, 0.02); }
  }
  function mark(b) {                              // radius 1, flat on the ground
    b.jit = 0.02;
    const n = 28, p = (r, k, y) => { const a = k / n * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    const band = (r0, r1, col, y) => { for (let k = 0; k < n; k++) b.quad(p(r0, k, y), p(r0, k + 1, y), p(r1, k + 1, y), p(r1, k, y), typeof col === 'function' ? col(k) : col, A); };
    band(0.82, 1, (k) => k % 4 < 2 ? 0xff4f3c : 0xffffff, 0.03); band(0.35, 0.82, 0xffffff, 0.026); band(0.52, 0.66, 0xff4f3c, 0.034); band(0, 0.35, 0xffd23f, 0.034);
    for (let k = 0; k < n; k++) b.quad(p(1, k, 0.03), p(1, k + 1, 0.03), p(1.04, k + 1, -0.2), p(1.04, k, -0.2), 0xd8cbb4);
  }
  function flag(b) {
    b.add('cyl5', 0xffffff, 0, 0, 0, 0.35, 15, 0.35); b.add('ball5', 0xffd23f, 0, 15.3, 0, 0.7);
    const q = [[0, 14.6, 0], [6.5, 12.6, 0], [0, 10.2, 0]]; b.face(q[0], q[2], q[1], 0xff4f3c, A).face(q[0], q[1], q[2], 0xff4f3c, A);
  }
  // a geometry whose brightness is set by the place of each corner (for what adds light: black is invisible)
  function shaded(b, f) {
    const g = b.build(), p = g.attributes.position.array, c = g.attributes.color.array;
    for (let i = 0; i < b.n; i++) { c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = f(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); c[i * 4 + 3] = 255; }
    return g;
  }
  function halo(b) {                              // a soft round of light, turned to the eye when drawn
    b.jit = 0;
    const n = 16, p = (r, k) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r, 0];
    for (let k = 0; k < n; k++) b.face([0, 0, 0], p(0.42, k), p(0.42, k + 1), 0xffffff).face(p(0.42, k), p(1, k), p(1, k + 1), 0xffffff).face(p(0.42, k), p(1, k + 1), p(0.42, k + 1), 0xffffff);
    return shaded(b, (x, y) => { const r = Math.hypot(x, y); return r < 0.1 ? 210 : r < 0.6 ? 70 : 0; });
  }
  function column(b) { b.jit = 0; b.add('tube16', 0xffffff, 0, 0, 0, 1); return shaded(b, (x, y) => y > 0.5 ? 0 : 105); }      // fades upwards, 1 high, radius 1
  function cone(b) {                              // a searchlight: from 0 along −z, 1 long, radius 1 at its end
    b.jit = 0;
    for (const [q, n] of [[1, 20], [0.6, 14]]) for (let k = 0; k < n; k++) { const a = k / n * TAU, e = (k + 1) / n * TAU; b.face([0, 0, 0], [Math.cos(a) * q, Math.sin(a) * q, -1], [Math.cos(e) * q, Math.sin(e) * q, -1], 0xffffff); }
    return shaded(b, (x, y, z) => z > -0.5 ? 120 : 16);
  }
  function zigzag(b) {                            // lightning from 1 down to 0, with branches
    b.jit = 0;
    let x = 0, z = 0;
    const n = 13;
    for (let k = 0; k < n; k++) {
      const q = 0.17 * (1 - k / n), nx = k === n - 1 ? 0 : (hash2(k, 3) - 0.5) * q, nz = k === n - 1 ? 0 : (hash2(k, 4) - 0.5) * q, y0 = 1 - k / n, y1 = 1 - (k + 1) / n;
      b.bar(0xf4f0ff, x, y0, z, nx, y1, nz, 0.0045);
      if (k % 3 === 1) b.bar(0xd8ccff, x, y0, z, nx + (k & 1 ? 0.1 : -0.12), y1 - 0.05, nz + 0.05, 0.0024);
      x = nx; z = nz;
    }
  }
  function feather(b) {                           // 1 long, stands on its quill
    b.bar(0xfff3b0, 0, -0.5, 0, 0.06, 0.48, 0, 0.03, A);
    const w = (t) => Math.sin(Math.pow(t, 0.8) * Math.PI) * 0.2 + 0.015;
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
      const t0 = k / 7, t1 = (k + 1) / 7, y0 = -0.28 + t0 * 0.8, y1 = -0.28 + t1 * 0.8, x0 = t0 * 0.06, x1 = t1 * 0.06, c = k % 2 ? 0xffd23f : 0xffe680;
      const q = [[x0, y0, 0], [x0 + s * w(t0), y0 - 0.05, -0.05], [x1 + s * w(t1), y1 - 0.05, -0.05], [x1, y1, 0]];
      b.quad(q[0], q[1], q[2], q[3], c, A).quad(q[3], q[2], q[1], q[0], c, A);
    }
  }
  function yacht(b) {
    Landmarks3D.boatHull(b, 0xffffff);
    b.add('cube', 0xffffff, 0, 0.55, 0.45, 0.9, 0.55, 1.7); b.add('cube', 0x3a2a5c, 0, 0.7, 0.45, 0.92, 0.2, 1.72); b.add('cube', 0xffc93c, 0, 1.1, 0.45, 1, 0.07, 1.9);
    b.add('cube', 0xffffff, 0, 1.15, 0.6, 0.6, 0.36, 0.9); b.bar(0xffc93c, 0, 1.5, 0.6, 0, 2.7, 0.7, 0.05); b.add('box', 0x7b3fa8, 0, 2.5, 0.95, 0.03, 0.34, 0.55);
  }
  function engine(b) {
    b.loft([{ z: -1.1, w: 0.5, h: 0.5 }, { z: -0.7, w: 0.86, h: 0.86 }, { z: 0.5, w: 0.76, h: 0.76 }, { z: 1.2, w: 0.25, h: 0.25 }], 10, (i, k) => i === 0 ? 0xffc93c : k & 1 ? 0xe8453c : 0xf0584a);
    b.add('disc10', 0x3a2430, 0, 0, -1.1, 0.5, 1, 0.5, -Math.PI / 2); b.add('torus12', 0xffc93c, 0, 0, -0.95, 1.1, 1.1, 0.6);
  }

  // ---------- the pools: made in slices behind the menu ----------
  let banner = null;
  const list = [];
  const def = (name, make, cap, mat, colored) => list.push(() => { const b = new B(1200), g = make(b); M[name] = Kit.pool(g && g.isBufferGeometry ? g : b.build(), mat || Kit.lit, cap, colored); });
  BALLOONS.forEach((f, i) => def('balloon' + i, f, 60));
  def('gold', goldBalloon, 24);
  def('drone', (b) => drone(b, 0xe8453c, 0x5c2430, 0xffe04a), 24);
  def('thief', thief, 16);
  def('carrier', carrier, 6);
  def('rotor', (b) => { b.jit = 0; for (const a of [0, Math.PI / 2]) b.add('box', 0xe8eef6, 0, 0, 0, 0.62, 0.02, 0.07, 0, a); }, 90);
  def('rival', (b) => plane(b, 0xd92f3a, 0x2a2436, true), 3);
  def('prop', (b) => propeller(b, 0xffd23f), 6);
  def('airship', tetheredAirship, 8);
  def('colossus', colossus, 1);
  def('friend', friend, 2);
  def('patch', (b) => { b.add('box', 0xffffff, 0, 0, 0, 0.32, 0.32, 0.04); for (const s of [-1, 1]) b.bar(0x6b4a2f, -0.14 * s, -0.14, -0.03, 0.14 * s, 0.14, -0.03, 0.04); }, 20);
  def('ring', (b) => hoop(b, 0.075, 28, [0xffffff, 0xffffff, 0xd8d8d8]), 40, null, true);
  def('chequer', (b) => hoop(b, 0.12, 28, [0xffffff, 0x20242e]), 3);
  def('mark', mark, 12, null, true);
  def('flag', flag, 12);
  def('ferry', (b) => { b.add('box', 0x8a5a36, 0, -0.08, 0, 2.3, 0.12, 2.5); b.add('box', 0x3f7fc4, 0, -0.13, 0, 2.34, 0.1, 2.54); b.add('cube', 0xffffff, 0.9, 0, 0.95, 0.36, 0.3, 0.36); }, 4);
  def('flame', (b) => { b.add('cone5', 0xff6a1c, 0, 0, 0, 0.5, 1, 0.5, 0, 0, 0, A); b.add('cone5', 0xffd23f, 0, 0.02, -0.12, 0.3, 0.68, 0.3, 0, 0.4, 0, A); b.add('cone5', 0xffd23f, 0.08, 0.02, 0.14, 0.26, 0.6, 0.26, 0, 0.9, 0, A); }, 120);
  def('puff', (b) => { b.add('ico', 0xffffff, 0, 0, 0, 1); b.add('ico', 0xf4f4f4, 0.62, 0.2, 0.2, 0.7, 0.7, 0.7, 1, 2); b.add('ico', 0xffffff, -0.55, 0.05, -0.35, 0.66, 0.66, 0.66, 2, 1); }, 160, null, true);
  def('buoy', (b) => { b.add('cyl8', 0xff7a1e, 0, -0.5, 0, 1, 1.2, 1, 0, 0, 0, A); b.add('cone8', 0xffffff, 0, 0.7, 0, 0.7, 1.4, 0.7); b.add('ball5', 0xff4f3c, 0, 2.2, 0, 0.34, 0.34, 0.34, 0, 0, 0, A); }, 72);
  def('bag', (b) => {
    b.add('cyl7', 0xb9793f, 0, -0.75, 0, 0.68, 1.1, 0.56); b.add('ball7', 0xa8692f, 0, -0.62, 0, 0.74, 0.42, 0.62); b.add('cone7', 0xb9793f, 0, 0.32, 0, 0.62, 0.5, 0.52); b.add('cyl7', 0xf0d8a8, 0, 0.56, 0, 0.3, 0.16, 0.3); b.add('ball6', 0xc98a4c, 0, 0.84, 0, 0.36, 0.2, 0.32);
    b.add('box', 0xffffff, 0, -0.1, -0.6, 0.62, 0.42, 0.08); b.add('box', 0xf0452f, 0, -0.1, -0.66, 0.15, 0.15, 0.05);
  }, 20);
  def('chute', (b) => parachute(b, [0xffffff, 0xffc21a]), 16);
  def('chuteRed', (b) => parachute(b, [0xffffff, 0xf0452f]), 16);
  def('parcel', (b) => {
    b.add('box', 0xd29a5a, 0, 0, 0, 1.6, 1.2, 1.6); b.add('box', 0xf0452f, 0, 0.02, 0, 1.64, 1.22, 0.3); b.add('box', 0xf0452f, 0, 0.02, 0, 0.3, 1.22, 1.64);
    for (const s of [-1, 1]) b.add('box', 0xf0452f, s * 0.25, 0.75, 0, 0.5, 0.3, 0.21 + s * 0.01, 0, 0, s * 0.4);
  }, 24);
  def('drop', (b) => { b.add('ico', 0x58c8f0, 0, 0, 0, 1, 1, 1, 0, 0, 0, A); b.add('ico', 0xbff0ff, 0.3, 0.35, -0.2, 0.5, 0.5, 0.5, 1, 1, 0, A); }, 60);
  def('raft', (b) => { b.add('torus10', 0xff7a1e, 0, 0.3, 0, 1, 1, 1.4, Math.PI / 2, 0, 0, A); b.add('disc10', 0xffc36a, 0, 0.2, 0, 0.95, 1, 0.95); b.add('cyl5', 0xffffff, 0.5, 0.2, 0.3, 0.04, 1.3, 0.04); b.add('box', 0xffffff, 0.68, 1.3, 0.3, 0.36, 0.26, 0.03); }, 10);
  def('people', (b) => { for (let k = 0; k < 3; k++) { const x = (k - 1) * 1.5, z = (k & 1) * 0.8; Landmarks3D.person(b, x, 0, z, [0xf0452f, 0x3f9fea, 0x4fcb6a][k]); b.bar(0xffcf9f, x + 0.5, 1.8, z, x + 1, 3.4, z, 0.25); } }, 8);
  def('boatPost', (b) => { Landmarks3D.boatHull(b, 0xffc21a); Landmarks3D.cabin(b); }, 6);
  def('boatFisher', (b) => { Landmarks3D.boatHull(b, 0x2fae9a); Landmarks3D.cabin(b); b.bar(0x8a5a36, 0, 0.6, -0.6, 0, 2.9, -0.6, 0.08); b.bar(0x8a5a36, 0, 2.4, -0.6, 0, 1.5, 1.5, 0.05); }, 14);
  def('boatSail', (b) => { Landmarks3D.boatHull(b, 0xe8573f); Landmarks3D.sailRig(b, 0xffffff, 0xffc93c); }, 6);
  def('yacht', yacht, 3);
  def('lantern', (b) => { b.add('ball8', (i) => i & 1 ? 0xffffff : 0xe8e8e8, 0, 0, 0, 1, 1.15, 1, 0, 0, 0, A); b.add('cyl8', 0xe8453c, 0, 1, 0, 0.55, 0.22, 0.55); b.add('cyl8', 0xe8453c, 0, -1.2, 0, 0.55, 0.22, 0.55); }, 30, null, true);
  def('rock', (b) => { b.add('ico', (i) => i % 4 ? 0x3a2c34 : 0xff6a1c, 0, 0, 0, 1, 1, 1, 0, 0, 0, A); b.add('ico', 0x2a2028, 0.2, 0.15, 0.1, 0.93, 0.93, 0.93, 1, 2); }, 24);
  def('spot', (b) => { b.jit = 0; b.add('disc20', 0xffffff, 0, 0, 0, 1); }, 30, Kit.soft, true);
  def('halo', halo, 110, Kit.add, true);
  def('column', column, 40, Kit.add, true);
  def('cone', cone, 14, Kit.add, true);
  def('bolt', zigzag, 8, Kit.bright);
  def('feather', feather, 16);
  def('cable', (b) => { b.add('cyl5', 0xffffff, 0, 0, 0, 1); }, 40, null, true);
  def('engine', engine, 6, null, true);
  def('blades', (b) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; b.add('box', 0xfff1d6, Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0, 0.26, 1, 0.06, 0, 0.3, -a); } b.add('cone7', 0xffc93c, 0, 0, 0.1, 0.24, 0.5, 0.24, -Math.PI / 2); }, 10);
  def('cannon', (b) => { b.add('cyl12', 0xffc93c, 0, 0, 0.35, 1.05, 0.45, 1.05, -Math.PI / 2); b.add('cyl10', 0x3a2430, 0, 0, 0, 0.72, 0.9, 0.72, -Math.PI / 2); b.add('torus10', 0xffc93c, 0, 0, -0.9, 0.72, 0.72, 0.8); }, 8, null, true);
  def('hatch', (b) => { b.add('cyl12', 0x9b5cc8, 0, 0, -0.4, 1, 0.18, 1, -Math.PI / 2); b.add('box', 0xffc93c, 0, 0, -0.62, 1.7, 0.18, 0.1); b.add('box', 0xffc93c, 0, 0, -0.62, 0.18, 1.7, 0.1); }, 8);
  def('knot', (b) => { b.add('torus8', 0xf0d8a0, 0, 0, 0, 0.8, 0.8, 1.6); b.add('torus8', 0xd8b878, 0, 0, 0, 0.7, 0.7, 1.6, 0, Math.PI / 2); b.add('ball7', 0xe8453c, 0, 0, 0, 0.6); }, 8);
  def('loop', (b) => hoop(b, 0.07, 20, [0xffffff, 0xffb02e]), 6, null, true);
  def('ball', (b) => { b.add('ball9', (i) => i % 3 ? 0xffffff : 0xfff0a0, 0, 0, 0, 1, 1, 1, 0, 0, 0, A); }, 80, null, true);
  def('unknown', (b) => { b.add('octa', 0xff3fd0, 0, 0, 0, 1, 1.4, 1, 0, 0, 0, A); }, 20);
  def('arrow', (b) => { b.jit = 0; for (const s of [-1, 1]) b.quad([0, 0, -1], [s, 0, 0.1], [s, 0, 0.75], [0, 0, -0.35], 0xffffff); }, 24, Kit.soft, true);
  // where a drop would land: white and blue with a dark edge, seen on grass, sand, sea and fire; over the target its band and its middle are green
  const RING = [[0.86, 1, 0x0a1a30], [0.66, 0.88, 0xffffff], [0.46, 0.68, 0x1583ff], [0.38, 0.48, 0x0a1a30]];
  function dropRing(b, dot, band) {
    b.jit = 0;
    const n = 32, p = (r, k) => [Math.cos(k / n * TAU) * r, 0, Math.sin(k / n * TAU) * r];
    for (const [r0, r1, c] of RING) for (let k = 0; k < n; k++) b.quad(p(r0, k + 1), p(r0, k), p(r1, k), p(r1, k + 1), c === 0x1583ff ? band || c : c);
    b.add('disc12', 0x0a1a30, 0, 0, 0, 0.24); b.add('disc12', dot, 0, 0.004, 0, 0.17);
  }
  // drawn after everything else, the cockpit too: nothing covers it
  const over = new THREE.Scene(), top = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false });
  def('aim', (b) => dropRing(b, 0xffffff), 1, top); def('aimOn', (b) => dropRing(b, 0x3df06a, 0x1fd655), 1, top);
  list.push(() => over.add(M.aim.mesh, M.aimOn.mesh));

  // the great banner: LOOK AT ME, a cloth that waves
  list.push(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 1024, 160); x.fillStyle = '#e8453c'; x.fillRect(12, 12, 1000, 136); x.fillStyle = '#fff6dc';
    x.font = '900 118px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LOOK AT ME!', 512, 86, 960);
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    const mat = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0x443322 });
    mat.onBeforeCompile = (s) => { s.uniforms.uTime = Kit.U.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += sin(position.x * 0.09 + uTime * 3.0) * 2.4 * (0.5 - position.y / 30.0);'); };
    banner = new THREE.Group();                    // written on both sides, so that it reads right from left and right
    for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(190, 30, 24, 1), mat); m.rotation.y = s; m.position.z = s ? -0.6 : 0.6; m.frustumCulled = false; banner.add(m); }
    mat.side = THREE.FrontSide;
    banner.visible = false;
    banner.rotation.order = 'YXZ';
  });

  // ---------- drawing ----------
  const seen = new WeakMap();                    // what the renderer remembers of a prop: how long it has been done…
  const mem = (o) => { let m = seen.get(o); if (!m) seen.set(o, (m = { t: 0, a: Math.random() * 6 })); return m; };
  const E = { x: 0, y: 0, z: 0, dt: 0, t: 0 };   // the eye and the time of this frame
  const face = (o) => headingTo(o.x, o.z, E.x, E.z);
  const distTo = (o) => Math.hypot(o.x - E.x, o.y - E.y, o.z - E.z);
  function party(pool, c) { const p = PARTY[(Math.floor(c || 0) % 6 + 6) % 6]; pool.tint(p[0], p[1], p[2]); }
  function glow(x, y, z, s, r, g, b) { M.halo.put(x, y, z, headingTo(x, z, E.x, E.z), Math.atan2(E.y - y, Math.hypot(E.x - x, E.z - z)), 0, s).tint(r, g, b); }
  // a guide light: seen from far, gone when the plane is near (it would hide what it points at)
  const GUIDE = { gone: 230, full: 480 };
  function guide(x, y, z, r, h, cr, cg, cb) {
    const k = smooth(clamp((Math.hypot(x - E.x, z - E.z) - GUIDE.gone) / (GUIDE.full - GUIDE.gone), 0, 1));
    if (k > 0.01) M.column.put(x, y, z, 0, 0, 0, r, h, r).tint(cr * k, cg * k, cb * k);
  }
  // a rope from one point to another
  function rope(x0, y0, z0, x1, y1, z1, w, r, g, b) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1;
    M.cable.put(x0, y0, z0, Math.atan2(dx, -dz), Math.asin(dy / l) - Math.PI / 2, 0, w, l, w).tint(r, g, b);
  }
  // a flat thing on the ground, tilted as the ground is
  function onGround(pool, x, y, z, r, s, lift) {
    if (y < 0.5) return pool.put(x, y + lift, z, 0, 0, 0, s);
    const hx = (Terrain.ground(x + r, z) - Terrain.ground(x - r, z)) / (2 * r), hz = (Terrain.ground(x, z + r) - Terrain.ground(x, z - r)) / (2 * r);
    return pool.put(x, y + lift, z, 0, -Math.atan(hz), -Math.atan(hx), s);
  }
  // a point of a body with the plane's three turns: right, up, forward from its middle
  const at = { x: 0, y: 0, z: 0 };
  function local(o, rx, uy, fz) {
    const h = o.heading || 0, p = o.pitch || 0, r = o.roll || 0, ch = Math.cos(h), sh = Math.sin(h), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    const X = rx * cr + uy * sr, Y = uy * cr - rx * sr, F = fz * cp - Y * sp;
    at.x = o.x + X * ch + F * sh; at.y = o.y + Y * cp + fz * sp; at.z = o.z + X * sh - F * ch;
    return at;
  }
  function rotors(t, s) { for (const k of [-1, 1]) { local(t, k * 0.95 * s, 0.32 * s, 0); M.rotor.put(at.x, at.y, at.z, (t.heading || 0) + E.t * 30 * k, 0, 0, s); } }

  const PRIZE = { heart: [1, 0.25, 0.4], boost: [0.3, 0.75, 1], coins: [1, 0.8, 0.2] };
  const TARGET = {
    balloon(t) {
      const wob = Math.sin(E.t * 1.1 + t.id) * 0.09, look = ((t.color || 0) % 6 + 6) % 6;
      M['balloon' + look].put(t.x, t.y, t.z, face(t) + Math.sin(E.t * 0.6 + t.id) * 0.35, 0.04, wob, t.r);
      const c = PRIZE[t.prize];
      if (c) { glow(t.x, t.y, t.z, t.r * 1.9, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8); M.lantern.put(t.x, t.y - t.r * 1.9, t.z, E.t, 0, 0, t.r * 0.3).tint(c[0], c[1], c[2]); }
    },
    gold(t) {
      M.gold.put(t.x, t.y, t.z, t.flee ? t.heading : face(t) + Math.sin(E.t) * 0.4, 0, Math.sin(E.t * 2 + t.id) * 0.08, t.r);
      glow(t.x, t.y, t.z, t.r * (2.1 + 0.25 * Math.sin(E.t * 5)), 0.9, 0.65, 0.2);
      if (t.flee) M.blades.put(t.x - Math.sin(t.heading) * t.r, t.y, t.z + Math.cos(t.heading) * t.r, t.heading, 0, E.t * 25, t.r * 0.5);
    },
    drone(t) {
      const s = t.r * 0.95;
      M.drone.put(t.x, t.y, t.z, t.heading, t.pitch, t.roll, s); rotors(t, s);
      if (t.aim > 0.02) { local(t, 0, 0.04 * s, 0.7 * s); glow(at.x, at.y, at.z, s * (0.4 + t.aim * 1.1), 1, 0.35, 0.1); }
    },
    thief(t) {
      const s = t.r * 0.95;
      M.thief.put(t.x, t.y, t.z, t.heading, t.pitch, t.roll, s); rotors(t, s);
      if (t.bag) { local(t, 0, -1.35 * s, -0.1 * s); M.bag.put(at.x, at.y, at.z, t.heading, 0, Math.sin(E.t * 3) * 0.2, s * 0.62); }
      if (t.dodging > 0.1) for (const k of [-1, 1]) { local(t, k * s, 0, -0.3 * s); glow(at.x, at.y, at.z, s * 0.9 * t.dodging, 0.3, 0.7, 1); }
    },
    carrier(t) { const s = t.r * 0.95; M.carrier.put(t.x, t.y, t.z, t.heading, t.pitch, t.roll, s); rotors(t, s); },
    lamp(t) { M.lantern.put(t.x, t.y, t.z, t.heading, 0, 0, t.r * 0.55).tint(1, 0.95, 0.7); glow(t.x, t.y, t.z, t.r * 2, 0.9, 0.8, 0.5); },
    engine(t) {
      const h = t.hurt > 0 ? 1.6 : 1;
      M.engine.put(t.x, t.y, t.z, t.heading, t.pitch, t.roll, t.r * 0.86, t.r * 0.86, t.r * 1.1).tint(h, h, h);
      local(t, 0, 0, t.r * 1.35); M.blades.put(at.x, at.y, at.z, t.heading, t.pitch, E.t * 18 * (t.side || 1), t.r * 0.95);
      if (t.hp < t.hpMax * 0.6) Effects3D.smoke(t.x, t.y, t.z, 3, E.dt * 14, 0.4, 0.36, 0.38);
      glow(t.x, t.y, t.z, t.r * (1.7 + 0.2 * Math.sin(E.t * 6)), 0.5, 0.3, 0.1);
    },
    cannon(t) {
      const nx = t.nx || 0, ny = t.ny || 0, nz = t.nz === undefined ? -1 : t.nz, h = Math.atan2(nx, -nz), p = Math.asin(clamp(ny, -1, 1)), s = t.r * 0.85, o = t.open || 0, c = t.charge || 0, k = 1 + c * 0.6;
      const f = { x: t.x, y: t.y, z: t.z, heading: h, pitch: p, roll: 0 };
      M.cannon.put(t.x, t.y, t.z, h, p, 0, s).tint(k, k, k);
      local(f, s * 1.9 * o, 0, s * 0.4); M.hatch.put(at.x, at.y, at.z, h, p, o * 0.8, s);
      if (c > 0 || o > 0.4) { local(f, 0, 0, s * 1.3); glow(at.x, at.y, at.z, s * (0.9 + c * 1.9), 1, 0.55 + 0.4 * c, 0.2); }
    },
    rope(t) { M.knot.put(t.x, t.y, t.z, E.t * 0.6, 0, 0, t.r * 0.85); glow(t.x, t.y, t.z, t.r * (1.9 + 0.3 * Math.sin(E.t * 6)), 0.9, 0.4, 0.15); }
  };

  const PROP = {
    ring(o) {
      const m = mem(o), h = o.heading || 0, r = o.r || RING_R, pulse = Math.sin(E.t * 5);
      if (o.state === 'done') {
        m.t += E.dt;
        if (m.t < 0.55) { const k = 1 + m.t * 1.5; M.ring.put(o.x, o.y, o.z, h, 0, m.t * 4, r * k, r * k, r * (1 - m.t * 1.8)).tint(0.5, 1, 0.55); }
        return;
      }
      if (o.state === 'missed') { M.ring.put(o.x, o.y, o.z, h, 0, 0, r).tint(0.45, 0.47, 0.52); return; }
      const next = o.state !== 'later', s = next ? 1 + 0.025 * pulse : 1;
      if (o.finish) M.chequer.put(o.x, o.y, o.z, h, 0, E.t * 0.3, r * s);
      else {
        M.ring.put(o.x, o.y, o.z, h, 0, next ? E.t * 0.6 : 0, r * s);
        if (o.boost) M.ring.tint(0.25, 0.72, 1); else if (next) M.ring.tint(1, 0.76, 0.1); else M.ring.tint(0.98, 0.93, 0.82);
      }
      if (next && o.boost) glow(o.x, o.y, o.z, r * 1.75, 0.14, 0.34, 0.5);
      else if (next) glow(o.x, o.y, o.z, r * (1.75 + 0.06 * pulse), 0.42, 0.28, 0.08);
    },
    gate(o) { M.ring.put(o.x, o.y, o.z, o.heading, 0, E.t * 0.2, o.r || 40).tint(0.4, 1, 0.6); },
    mark(o) {
      const done = o.state === 'done', next = !o.state || o.state === 'next', boat = o.on === 'boat', y = boat ? 3.2 : o.y;
      if (boat) { M.ferry.put(o.x, 3, o.z, o.heading, 0, Math.sin(E.t) * 0.02, o.r, o.r * 0.8, o.r); M.mark.put(o.x, y, o.z, 0, 0, 0, o.r); } else onGround(M.mark, o.x, o.y, o.z, o.r * 0.8, o.r, 1.4);
      if (done) M.mark.tint(0.55, 0.95, 0.6); else if (next) M.mark.tint(1, 1, 1); else M.mark.tint(0.8, 0.8, 0.8);
      M.flag.put(o.x + o.r * 0.95, boat ? 3 : Terrain.ground(o.x + o.r * 0.95, o.z), o.z, E.t * 0.4, 0, 0, 1.3);
      if (next) guide(o.x, y, o.z, o.r * 0.3, 260, 1, 0.7, 0.2);
    },
    fire(o) {
      const m = mem(o), s = o.size === undefined ? 0.6 : Math.max(0, o.size), out = o.state === 'out', r = Math.max(6, o.r || 14);
      if (!out) {
        const n = 4 + Math.round(s * 7);
        for (let k = 0; k < n; k++) {
          const a = k * 2.4 + m.a, q = r * 0.62 * Math.sqrt((k + 0.3) / n), f = 0.75 + 0.35 * Math.sin(E.t * (7 + k % 3 * 2) + k * 2.1), x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q;
          M.flame.put(x, Terrain.ground(x, z) - 0.8, z, E.t * 2 + k, 0, Math.sin(E.t * 5 + k) * 0.12, (5 + s * 6) * (1.1 - 0.3 * f), (9 + s * 20) * (1 - 0.45 * k / n) * f, 5 + s * 6);
        }
        glow(o.x, o.y + 6 + s * 8, o.z, r * 1.6 + 14 + Math.sin(E.t * 13) * 2, 0.9, 0.42, 0.1);
      }
      // the smoke, seen from far
      const n = out ? 5 : 11, up = out ? 60 : 130 + s * 130;
      for (let k = 0; k < n; k++) {
        const q = (E.t * (out ? 0.16 : 0.12) + k / n + m.a) % 1, g = out ? 0.9 : lerp(0.32, 0.72, q), hot = out ? 0 : 1 - q;
        M.puff.put(o.x + q * q * up * 0.55 + Math.sin(k * 2.3) * 4, o.y + 8 + q * up, o.z + Math.cos(k * 1.9) * 4, k + E.t * 0.2, 0, 0, (4 + q * (out ? 8 : 17 + s * 10)) * Math.min(1, q * 8) * smooth((1 - q) * 3)).tint(g + 0.25 * hot, g + 0.05 * hot, g);
      }
    },
    scoop(o) {
      const n = 14, r = o.r || 100;
      for (let k = 0; k < n; k++) { const a = k / n * TAU; M.buoy.put(o.x + Math.cos(a) * r, Math.sin(E.t * 1.6 + k) * 0.5, o.z + Math.sin(a) * r, 0, 0.1 * Math.sin(E.t + k), 0.1 * Math.cos(E.t * 1.2 + k), 2.6); }
      guide(o.x, 0, o.z, 9, 240, 0.2, 0.6, 0.9);
    },
    bag(o) {
      const s = 4.2, sw = Math.sin(E.t * 2 + mem(o).a) * 0.18, st = o.state;
      M.bag.put(o.x, o.y + (st === 'sea' ? 1.5 + Math.sin(E.t * 2) * 0.6 : 0), o.z, E.t * 0.7, 0, sw, s);
      if (st === 'fall' || !st) M.chute.put(o.x, o.y + s * 0.8, o.z, E.t * 0.3, 0, sw, s * 2.4);
      if (st === 'lift') { M.lantern.put(o.x, o.y + s * 4, o.z, 0, 0, sw * 0.4, s * 1.5).tint(1, 1, 1); rope(o.x, o.y + s, o.z, o.x, o.y + s * 2.4, o.z, 0.15, 1, 1, 1); }
      glow(o.x, o.y + 4, o.z, s * (4 + 0.4 * Math.sin(E.t * 4)), 0.6, 0.46, 0.16);
      if (st === 'sea' || st === 'lift') guide(o.x, o.y, o.z, 4, 160, 0.9, 0.65, 0.2);
    },
    boat(o) {
      const look = o.look, p = look === 'yacht' ? M.yacht : look === 'fisher' ? M.boatFisher : look === 'sail' ? M.boatSail : M.boatPost, s = look === 'yacht' ? 8.5 : 5.6;
      p.put(o.x, 0.3 + Math.sin(E.t * 1.2 + o.x) * 0.4, o.z, o.heading || 0, Math.sin(E.t * 1.1 + o.z) * 0.06, Math.sin(E.t * 0.9 + o.x) * 0.09, s);
      if (o.state === 'saved') { M.raft.put(o.x + 17, 0.2, o.z + 6, E.t * 0.1, 0, 0, 4.4); M.people.put(o.x + 17, 1, o.z + 6, face(o), 0, 0, 1.1); glow(o.x, 8, o.z, 26, 0.2, 0.5, 0.25); }
      if (o.state === 'lost' || o.state === 'found') glow(o.x, s * 2.6, o.z, 9 + 3 * Math.sin(E.t * 4), 1, 0.6, 0.2);
      if (o.state === 'found') guide(o.x, 0, o.z, 7, 150, 1, 0.55, 0.15);
    },
    lantern(o) {
      const next = o.state === 'next', b = next ? 0.75 + 0.25 * Math.sin(E.t * 7) : 1;
      M.boatFisher.put(o.x, 0.3 + Math.sin(E.t * 1.2 + o.x) * 0.4, o.z, (o.heading || 0) + mem(o).a, 0.03, Math.sin(E.t + o.z) * 0.08, 5.2);
      M.lantern.put(o.x, 17, o.z, 0, 0, Math.sin(E.t + o.x) * 0.1, next ? 3 : 2.1);
      if (next) { M.lantern.tint(0.35 * b, 1.1 * b, 0.5 * b); glow(o.x, 17, o.z, 34, 0.15 * b, 0.95 * b, 0.35 * b); guide(o.x, 0, o.z, 7, 190, 0.15 * b, 0.9 * b, 0.35 * b); }
      else if (o.state === 'done') M.lantern.tint(0.4, 0.42, 0.5);
      else { M.lantern.tint(1, 0.75, 0.4); glow(o.x, 17, o.z, 15, 0.7, 0.4, 0.15); }
    },
    flare(o) {
      const k = Math.min(1, (1 - (o.t || 0)) * 3);
      glow(o.x, o.y, o.z, 70 * k, 1, 0.16, 0.1); glow(o.x, o.y, o.z, 22 * k, 1, 0.8, 0.6);
      if (o.y > 20) guide(o.x, 0, o.z, 3, o.y, 0.8 * k, 0.12, 0.08);
      Effects3D.smoke(o.x, o.y - 4, o.z, 2, E.dt * 8, 0.95, 0.5, 0.45);
    },
    raft(o) { M.raft.put(o.x, 0.3 + Math.sin(E.t * 1.4 + o.x) * 0.4, o.z, o.heading, 0, 0.06 * Math.sin(E.t), 4.6); },
    rival(o) {
      M.rival.put(o.x, o.y, o.z, o.heading, o.pitch, o.roll, 1.25);
      local(o, 0, 0.12, 6.1); M.prop.put(at.x, at.y, at.z, o.heading, o.pitch, (o.roll || 0) + E.t * 38, 1.25);
      local(o, 0, 0, -8);
      if (o.boosting) Effects3D.smoke(at.x, at.y, at.z, 2.2, E.dt * 26, 1, 0.6, 0.35); else if (o.state === 'race') Effects3D.smoke(at.x, at.y, at.z, 1.3, E.dt * 11, 0.95, 0.9, 0.9);
    },
    tower(o) {
      const k = (o.len || 74) / 74, w = (o.r || 12) / 12, y0 = Terrain.ground(o.x, o.z), al = o.state === 'alarm';
      M.airship.put(o.x, o.y, o.z, o.heading, 0, Math.sin(E.t * 0.5 + o.x) * 0.03, w, w, k);
      rope(o.x, o.y - 12, o.z, o.x, y0, o.z, 0.45, 0.75, 0.7, 0.6); M.buoy.put(o.x, y0, o.z, 0, 0, 0, 4);
      if (o.state !== 'dark') for (const s of [-1, 1]) { local(o, 0, 0, s * 39 * k); const b = al ? (Math.sin(E.t * 12) > 0 ? 1 : 0.2) : 0.35; glow(at.x, at.y, at.z, al ? 22 : 9, b, al ? 0.1 : b * 0.5, 0.1); }
    },
    beam(o) {
      if (o.state === 'off') return;
      const s = clamp(o.seen || 0, 0, 1), L = o.length || 500, tan = Math.tan(o.angle || 0.09), b = o.state === 'hunt' ? 0.8 + 0.15 * Math.sin(E.t * 20) : 0.62, down = -Math.sin(o.pitch || 0);
      M.cone.put(o.x, o.y, o.z, o.heading, o.pitch, 0, tan * L, tan * L, L).tint(b, b * lerp(0.86, 0.2, s), b * lerp(0.5, 0.12, s));
      glow(o.x, o.y, o.z, 13, b, b * lerp(0.9, 0.3, s), b * 0.5);
      if (down < 0.05 || o.y / down > L * 1.25) return;
      const d = o.y / down, c = Math.cos(o.pitch) * d, x = o.x + Math.sin(o.heading) * c, z = o.z - Math.cos(o.heading) * c, q = tan * d;
      M.spot.put(x, Terrain.ground(x, z) + 0.8, z, o.heading, 0, 0, q, 1, q / Math.max(0.35, down)).tint(1, lerp(0.95, 0.3, s), lerp(0.7, 0.2, s));
    },
    rock(o) {
      if (o.state === 'splash') return;
      const m = mem(o), r = o.r || 8, t = clamp(o.t || 0, 0, 1);
      M.rock.put(o.x, o.y, o.z, E.t * 2 + m.a, E.t * 3, 0, r); glow(o.x, o.y, o.z, r * 1.9, 0.9, 0.35, 0.08); Effects3D.smoke(o.x, o.y, o.z, r * 0.55, E.dt * 22, 0.42, 0.34, 0.34);
      if (o.sx === undefined) return;
      const R = (o.sr || 15) * lerp(2.6, 1, t), y = Math.max(0, o.sy === undefined ? Terrain.ground(o.sx, o.sz) : o.sy);
      onGround(M.spot, o.sx, y, o.sz, R, R, 1.5).tint(1, 0.16, 0.06); M.column.put(o.sx, y, o.sz, 0, 0, 0, R * 0.96, 14 + 16 * t, R * 0.96).tint(0.4 * (0.3 + t), 0.06, 0.02);
    },
    cloud(o) {
      const m = mem(o), r = o.r || 60, k0 = 1 - 0.75 * (o.inside || 0);
      for (let k = 0; k < 7; k++) { const a = k * 2.4 + m.a, q = k ? r * 0.55 : 0, s = r * (k ? 0.48 : 0.62) * k0; M.puff.put(o.x + Math.cos(a) * q, o.y + (k % 3 - 1) * r * 0.2, o.z + Math.sin(a) * q, a + E.t * 0.06, 0, 0, s, s * 0.75, s).tint(0.36, 0.31, 0.34); }
    },
    friend(o) {
      const s = o.r || 17, hurt = o.hurt || 0, happy = o.happy || 0, lost = Math.min(14, (o.hpMax || 0) - (o.hp || 0));
      M.friend.put(o.x, o.y + Math.sin(E.t), o.z, (o.heading || 0) + Math.sin(E.t * 0.4) * 0.3, 0, Math.sin(E.t * 0.8) * 0.04 + hurt * 0.2 * Math.sin(E.t * 30) + happy * 0.06 * Math.sin(E.t * 12), s);
      for (let k = 0; k < lost; k++) { const a = k * 2.4, p = (k % 5 - 2) * 0.28, c = Math.cos(p) * s * 1.01; M.patch.put(o.x + Math.sin(a) * c, o.y + s * 0.1 + Math.sin(p) * s * 1.05, o.z - Math.cos(a) * c, a, p, k, s * 0.8); }
      if (Math.sin(E.t * 0.9) > 0.55) glow(o.x, o.y - s * 1.15, o.z, s * 0.6, 1, 0.6, 0.2);
    },
    colossus(o) {
      const k = (o.len || 300) / 300, q = (o.r || 36) / 36, fl = o.flash || 0, w = o.wreck || 0;
      M.colossus.put(o.x, o.y, o.z, o.heading, o.pitch, o.roll, q, q, k);
      if (fl > 0) glow(o.x, o.y, o.z, 130 * fl, 0.8 * fl, 0.5 * fl, 0.2 * fl);
      if (w > 0) for (let i = o.state === 'towed' ? 3 : 0; i < 1 + w * 4; i++) { local(o, (i % 2 ? 24 : -20) * q, 22 * q, (60 - i * 38) * k); Effects3D.smoke(at.x, at.y, at.z, 4 + w * 3, E.dt * (4 + w * 5), 0.42, 0.38, 0.42); }
      for (const s of [-1, 1]) { local(o, s * 36 * q, 0, 0); glow(at.x, at.y, at.z, 7, s < 0 ? 1 : 0.1, s < 0 ? 0.1 : 1, 0.15); }
      if (banner && o.fall && o.fall.y > 6) {     // cut off: it sails down like a leaf
        const f = o.fall, a = f.t * 1.3;
        banner.visible = true; banner.position.set(f.x, f.y, f.z); banner.rotation.set(0.5 * Math.sin(a) * Math.min(1, f.t), Math.PI / 2 - f.heading + 0.12 * f.t, 0.16 * Math.sin(a * 0.7 + 0.4) * Math.min(1, f.t));
        return;
      }
      if (!banner || o.banner === 0) return;
      const n = o.banner === undefined ? 4 : o.banner, sw = o.sway || 0, h = o.heading || 0;
      local(o, Math.sin(sw) * 52, -36 * q - 52, 0);
      const bx = at.x, by = at.y, bz = at.z;
      banner.visible = true; banner.position.set(bx, by, bz); banner.rotation.set(0, Math.PI / 2 - h, (o.pitch || 0) + (4 - n) * 0.07 * Math.sin(E.t * 0.9));
      for (let i = 0; i < n; i++) { const z = 84 - i * 56; local(o, 0, -44 * q, z * k); rope(at.x, at.y, at.z, bx + Math.sin(h) * z, by + 15, bz - Math.cos(h) * z, 0.5, 1, 0.9, 0.6); }
    },
    hook(o) {
      const r = o.r || 25, next = o.state === 'next', done = o.state === 'done';
      M.loop.put(o.x, o.y, o.z, o.heading, 0, next ? E.t * 0.8 : 0, r);
      if (done) M.loop.tint(0.4, 0.9, 0.5); else if (next) M.loop.tint(1, 0.75, 0.15); else M.loop.tint(0.7, 0.7, 0.75);
      const c = props.find(isShip);
      if (c) { const h = c.heading || 0, side = Math.sign((o.x - c.x) * Math.cos(h) + (o.z - c.z) * Math.sin(h)) || 1, f = (o.x - c.x) * Math.sin(h) - (o.z - c.z) * Math.cos(h); local(c, side * 30, 0, f); rope(at.x, at.y, at.z, o.x - side * r * Math.cos(h), o.y, o.z - side * r * Math.sin(h), 0.9, 1, 0.8, 0.3); }
      if (next) glow(o.x, o.y, o.z, r * 1.7, 0.42, 0.28, 0.08);
      if (done && tail) { local(tail, 0, 0.4, -7); rope(at.x, at.y, at.z, o.x, o.y, o.z, 0.35, 1, 0.92, 0.7); }
    },
    bolt(o) {
      const r = o.r || 45, y = o.y || 0;
      if (o.state === 'strike') {
        const m = mem(o);
        if (!m.hit) { m.hit = true; Sky3D.lightning(1); Effects3D.burst(o.x, y + 3, o.z, 14, 0.85, 0.8, 1, 26); }
        m.t += E.dt;                               // it flickers: two flashes, the second of another shape
        if (m.t % 0.2 < 0.15) M.bolt.put(o.x, y, o.z, m.a + (m.t > 0.2 ? 2 : 0), 0, 0, 480, 620, 480);
        glow(o.x, y + 100, o.z, 110, 0.7, 0.65, 1);
        return;
      }
      const k = 1 - (o.t || 0), f = 0.5 + 0.5 * Math.sin(E.t * (14 + 20 * k));
      M.spot.put(o.x, y + 1.2, o.z, 0, 0, 0, r).tint(0.75, 0.4, 1);
      M.column.put(o.x, y, o.z, 0, 0, 0, r, 34, r).tint(0.3 * f + 0.1, 0.12 * f + 0.05, 0.55 * f + 0.1); guide(o.x, y, o.z, 3 + 4 * k, 560, 0.24, 0.16, 0.45);
    },
    feather(o) {
      const s = Math.max(13, (o.r || 12) * 0.55);
      M.feather.put(o.x, o.y + Math.sin(E.t * 1.5 + o.x) * 2, o.z, E.t * 1.2, 0, 0.35 * Math.sin(E.t * 0.8), s * 1.5); glow(o.x, o.y, o.z, s * (1.9 + 0.2 * Math.sin(E.t * 3)), 0.75, 0.52, 0.12);
      guide(o.x, o.y - 30, o.z, 4, 180, 0.6, 0.42, 0.1);
    }
  };
  const isShip = (o) => o.kind === 'colossus';

  // drops: parcels under a parachute, blobs of water, rafts
  function dropped(o) {
    const open = smooth((o.t === undefined ? 1 : o.t) * 2.5), sw = o.landed ? 0 : 0.2 * Math.sin(E.t * 4 + o.x);
    if (o.kind === 'water') { if (!o.landed) M.drop.put(o.x, o.y, o.z, E.t * 3 + (o.t || 0) * 9, E.t * 4, 0, 2.6 + (o.t || 0) * 1.4); return; }
    if (o.kind === 'raft') { M.raft.put(o.x, o.landed ? Math.max(0.3, o.y) : o.y, o.z, o.heading, sw, 0, 3.6); if (!o.landed) M.chuteRed.put(o.x, o.y + 2, o.z, E.t * 0.4, 0, sw, 6 * open); return; }
    M.parcel.put(o.x, o.y + (o.landed ? 1.2 : 0), o.z, (o.heading || 0) + 0.4, 0, sw, 1.5);
    if (o.landed) glow(o.x, o.y + 2, o.z, 9, 0.5, 0.4, 0.15); else M.chuteRed.put(o.x, o.y + 1, o.z, E.t * 0.3, 0, sw, 4.6 * open);
  }
  function shot(o) {
    const r = o.r || 3.5, c = o.color;
    M.ball.put(o.x, o.y, o.z, E.t * 6, E.t * 5, 0, r);
    if (c > 255) M.ball.tint((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); else party(M.ball, c === undefined ? o.id : c);
    glow(o.x, o.y, o.z, r * 2.3, 0.55, 0.35, 0.15);
  }
  // where a drop released now would land (null: nothing to drop, or the tank is being filled); Scene3D asks once a frame
  function dropPoint(nav) {
    return (nav && nav.kind === 'scoop') || !P.cargo || !P.cargo.fill || P.state !== 'fly' || (G.mode !== 'play' && G.mode !== 'pause') || G.show ? null : Drops.aim();
  }
  const AIM = { size: 0.095, r: [4, 30] };       // its radius: a share of the way to it, so many metres
  let aimed = false;                             // a drop now would hit: the action button shows it too (ui/hud.js)
  function aim(a) {
    aimed = !!a && props.some((o) => Drops.hits(o, a));
    if (!a) return;
    const on = aimed, s = clamp(distTo(a) * AIM.size, ...AIM.r) * (on ? 1.12 + 0.1 * Math.sin(E.t * 12) : 1);
    onGround(on ? M.aimOn : M.aim, a.x, Math.max(0, a.y), a.z, 12, s, 2);
  }
  // the ropes of the tow, from the ship's bow to the Swift's tail (drawn `size` times larger)
  const TOW = [[-33, 8, 78], [33, 8, 78], [-26, -6, 112], [26, -6, 112]];
  function tow(size) {
    const c = size && props.find(isShip);
    if (!c) return;
    local(tail, 0, 0.4, -7 * size);
    const x = at.x, y = at.y, z = at.z, k = (c.len || 300) / 300;
    for (const p of TOW) { local(c, p[0], p[1], p[2] * k); rope(at.x, at.y, at.z, x, y, z, 0.75, 1, 0.86, 0.5); glow(at.x, at.y, at.z, 7, 0.5, 0.35, 0.1); }
  }

  // the way down to the runway: soft arrows on the glide path
  const PATH_N = 11, PATH_STEP = 86;
  function approach(nav) {
    if (!nav || !G.landField || (nav.kind !== 'runway' && nav.kind !== 'gate') || P.state !== 'fly') return;
    const f = AIRFIELDS[G.landField], h = nav.heading, k0 = RUNWAY_LEN / 2 - 110, tx = f.x - Math.sin(h) * k0, tz = f.z + Math.cos(h) * k0;
    for (let i = 0; i < PATH_N; i++) {
      const k = 60 + i * PATH_STEP, x = tx - Math.sin(h) * k, z = tz + Math.cos(h) * k, y = f.elev + 5 + k * APPROACH_ALT / (APPROACH_DIST + 110), d = Math.hypot(x - E.x, y - E.y, z - E.z);
      const near = clamp((d - 26) / 70, 0, 1) * clamp((2600 - d) / 900, 0, 1), run = 0.45 + 0.55 * smooth(1 - Math.abs((E.t * 0.8 + i / PATH_N) % 1 - 0.5) * 3), s = (11 + d * 0.006) * near * (0.85 + 0.15 * run);
      if (near > 0) M.arrow.put(x, y, z, h, 0.62, 0, s, s, s * 0.9).tint(0.55 + 0.45 * run, 1, 0.6 + 0.3 * run);
    }
  }

  let tail = null;                               // the drawn plane (Scene3D): the towing ropes start at its tail
  function sync(dt, cam, view, nav, drop, towing) {
    E.x = cam.x; E.y = cam.y; E.z = cam.z; E.dt = dt; E.t = Kit.U.uTime.value; tail = view;
    for (const k in M) M[k].begin();
    if (banner) banner.visible = false;
    for (const t of targets) { if (t.dead) continue; const f = TARGET[t.kind]; if (f) f(t); else M.unknown.put(t.x, t.y, t.z, E.t, 0, 0, t.r || 8); }
    for (const o of props) { const f = PROP[o.kind]; if (f) f(o); else M.unknown.put(o.x, o.y, o.z, E.t, 0, 0, o.r || 8); }
    for (const o of drops) dropped(o);
    for (const o of shots) shot(o);
    approach(nav);
    aim(drop);
    tow(towing);
    for (const k in M) M[k].end();
  }

  // the look of the Swift: Progress.data.paint in PAINTS (data/upgrades.js)
  function paint() {
    const id = Progress.data.paint || 'yellow', p = typeof PAINTS !== 'undefined' && PAINTS.find((x) => x.id === id);
    return { id, body: p && p.body !== undefined ? p.body : 0xffc21a, trim: p && p.trim !== undefined ? p.trim : 0x2b3a55, shine: !!(p && p.shine) };
  }

  return { list, over, dropPoint, sync, plane, propeller, paint, local, at, get banner() { return banner; }, get aimed() { return aimed; } };
})();
