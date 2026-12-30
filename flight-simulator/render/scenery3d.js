'use strict';

// ============================================================
// Aeropilot — what stands and lives on the islands: trees, bushes
// and flowers (joined into one mesh per chunk of the land, with a
// simple copy for far away), the landmarks, the lamps of the night,
// and what moves by itself: the windmills' sails, the big wheel, the
// lighthouse's beam, sailing boats, gulls, the volcano's smoke.
// ============================================================

// all the small lamps of the world in one draw call: soft rounds of light, seen from far
const Lamps = (() => {
  const CAP = 1600, pos = new Float32Array(CAP * 3), col = new Float32Array(CAP * 3), data = new Float32Array(CAP * 3);
  const u = { uNight: Kit.U.uNight, uTime: Kit.U.uTime, uPx: { value: 1 }, uFar: { value: 6000 } };
  let n = 0, geo, c = null;
  function init(scene) {
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('data', new THREE.BufferAttribute(data, 3));
    geo.setDrawRange(0, 0);
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexColors: true,
      // data: size in metres, how much it shines by day (0–1), its place in a running row of lights
      vertexShader: `attribute vec3 data; uniform float uNight, uTime, uPx, uFar; varying vec3 vC; varying float vA;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); float d = max(1.0, -p.z); float run = data.z > 0.0 ? 0.35 + 0.65 * smoothstep(0.75, 1.0, fract(uTime * 0.9 + data.z)) : 1.0;
          vA = max(uNight, data.y) * run * (1.0 - smoothstep(uFar * 0.5, uFar, d)); vC = color; gl_Position = projectionMatrix * p; gl_PointSize = vA < 0.02 ? 0.0 : clamp(uPx * 620.0 * data.x / d, 2.4 * uPx, 90.0 * uPx); }`,
      fragmentShader: 'varying vec3 vC; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float s = max(0.0, 1.0 - r); gl_FragColor = vec4((vC * s * s + vec3(1.0) * smoothstep(0.3, 0.0, r) * 0.8) * vA, 1.0); }' }));
    m.frustumCulled = false; m.renderOrder = 7;
    scene.add(m);
  }
  function add(x, y, z, color, size, always, run) {
    if (n >= CAP) return;
    c = c || new THREE.Color();
    c.setHex(color);
    pos.set([x, y, z], n * 3); col.set([c.r, c.g, c.b], n * 3); data.set([size, always || 0, run || 0], n * 3);
    n++;
    geo.setDrawRange(0, n);
    for (const k of ['position', 'color', 'data']) geo.attributes[k].needsUpdate = true;
  }
  return { init, add, u };
})();

const Scenery3D = (() => {
  const watched = [];                            // single meshes shown only within their distance
  const v = new THREE.Vector3();
  let sails, wheel, beam, beamMat, boats, hulls, gulls, gullU, plume, plumeCap = 16;
  const fleet = [], flocks = [], mills = [], houses3 = {};

  // ---------- trees: (builder, x, y, z, height, turn 0–1, style, far) ----------
  const GREEN = { pine: [0x2f8f56, 0x3a9d5c, 0x2a7f50], round: [0x5cbf4a, 0x74cc4e, 0x4bab45, 0x93d455], dry: [0xc9a03c, 0xb0883a, 0x8c9a45], palm: [0x3fbf52, 0x5ace58] };
  function pine(b, x, y, z, h, r, snow, far) {
    const c = snow ? 0x4f9a86 : GREEN.pine[Math.floor(r * 3)], w = h * 0.3;
    if (far) { b.add('cone4', snow ? 0xbfdce0 : c, x, y + h * 0.1, z, w, h * 0.9, w, 0, r * 6); return; }
    b.add('tube4', 0x8a5a36, x, y - 1, z, h * 0.05, h * 0.25 + 1, h * 0.05);
    b.add('cone6', c, x, y + h * 0.16, z, w, h * 0.42, w, 0, r * 6);
    b.add('cone6', Kit.mix(c, 0xffffff, snow ? 0.35 : 0.08), x, y + h * 0.4, z, w * 0.78, h * 0.36, w * 0.78, 0, r * 6 + 0.5);
    b.add('cone6', snow ? 0xffffff : Kit.mix(c, 0xffffff, 0.16), x, y + h * 0.63, z, w * 0.55, h * 0.37, w * 0.55, 0, r * 6 + 1);
  }
  function round(b, x, y, z, h, r, dry, far) {
    const L = dry ? GREEN.dry : GREEN.round, c = L[Math.floor(r * L.length)], w = h * 0.36;
    if (far) { b.add('octa', c, x, y + h * 0.58, z, w * 1.1, h * 0.46, w * 1.1, 0, r * 6); return; }
    b.add('tube4', 0x94643c, x, y - 1, z, h * 0.06, h * 0.45 + 1, h * 0.06);
    const shade = (i, px, py) => py < -0.2 ? Kit.mix(c, 0x1d5a3c, 0.35) : py > 0.5 ? Kit.mix(c, 0xfff9a0, 0.2) : c;
    b.add('ico', shade, x, y + h * 0.62, z, w, h * 0.38, w, r * 3, r * 6);
    if (r > 0.45) b.add('ico', shade, x + w * 0.62, y + h * 0.48, z + w * 0.3, w * 0.62, h * 0.24, w * 0.62, r * 5, r * 9);
  }
  function palm(b, x, y, z, h, r, far) {
    const c = GREEN.palm[r > 0.5 ? 1 : 0], a = r * TAU, tx = x + Math.cos(a) * h * 0.18, tz = z + Math.sin(a) * h * 0.18, ty = y + h * 0.86;
    if (far) { b.add('octa', c, tx, ty, tz, h * 0.36, h * 0.1, h * 0.36, 0, a); return; }
    const mx = x + Math.cos(a) * h * 0.05, mz = z + Math.sin(a) * h * 0.05;
    b.bar(0xb58a5a, x, y - 1.5, z, mx, y + h * 0.45, mz, h * 0.062); b.bar(0xa67c4e, mx, y + h * 0.43, mz, tx, ty, tz, h * 0.05);
    for (let k = 0; k < 5; k++) {                // (an island has many palms: every triangle counts)
      const q = a + k * TAU / 5, cx = Math.cos(q), cz = Math.sin(q), L = h * 0.42, w = h * 0.075, col = k & 1 ? c : Kit.mix(c, 0x1d6a3c, 0.22);
      const m = [tx + cx * L * 0.55, ty + h * 0.09, tz + cz * L * 0.55], e = [tx + cx * L, ty - h * 0.12, tz + cz * L], s = [tx, ty, tz], l = [m[0] - cz * w, m[1] - w * 0.6, m[2] + cx * w], o = [m[0] + cz * w, m[1] - w * 0.6, m[2] - cx * w];
      b.face(s, l, m, col).face(s, m, o, col).face(l, e, m, col).face(m, e, o, col).face(l, s, e, Kit.mix(col, 0, 0.25)).face(o, e, s, Kit.mix(col, 0, 0.25));
    }
  }
  function poplar(b, x, y, z, h, r, far) { b.add(far ? 'cone4' : 'cone6', GREEN.round[2], x, y, z, h * 0.14, h, h * 0.14, 0, r * 6); if (!far) b.add('cone6', GREEN.round[0], x, y + h * 0.05, z, h * 0.17, h * 0.55, h * 0.17, 0, r * 6 + 0.5); }
  function rock(b, x, y, z, s, r, color) { b.add('ico', color, x, y + s * 0.1, z, s, s * 0.75, s * 0.9, r * 9, r * 7); }

  function grow(b, bf, c, i, j, CELL) {
    const x0 = (i + 0.5) * CELL, z0 = (j + 0.5) * CELL, st = c.isl.style;
    if (Terrain.height(x0, z0) < 1.8) return;
    const r = hash2(i * 3 + 1, j * 5 + 2), r2 = hash2(i * 7 + 4, j * 3 + 8), r3 = hash2(i + 400, j + 900);
    // flowers and grass at the runways: something near that goes by
    if (Terrain3D.nearRunway(x0, z0, 118, 70)) {
      if (Terrain3D.nearRunway(x0, z0, 36, 40)) return;
      for (let k = 0; k < 4; k++) {
        const x = x0 + (hash2(i * 5 + k, j) - 0.5) * CELL, z = z0 + (hash2(i, j * 5 + k) - 0.5) * CELL, y = Terrain.height(x, z);
        if (Terrain3D.nearLandmark(x, z, 0.9) || Terrain3D.nearRunway(x, z, 30, 30)) continue;
        const f = st === 'snow' ? 0xffffff : [0x6fc044, 0xffe04a, 0xff8fb0, 0xffffff, 0x7fd052][Math.floor(hash2(i + k * 31, j) * 5)];
        b.add('cone4', f, x, y - 0.2, z, 0.5 + r * 0.4, st === 'snow' ? 0.7 : 0.9 + r2, 0.5 + r * 0.4, 0, r3 * 6 + k * 0.37);
      }
      return;
    }
    if (Terrain3D.nearRunway(x0, z0, 62, 480)) return;
    const n = Terrain3D.wood(x0, z0), edge = Terrain3D.fieldEdge(i, j, st), field = Terrain3D.fieldAt(i, j, st) >= 0;
    if (field && !edge) return;
    const count = field ? (r < 0.34 ? 1 : 0) : n > 0.2 ? (r < 0.9 ? (r2 < 0.42 ? 2 : 1) : 0) : (r < 0.09 ? 1 : 0);
    const beach = Terrain.height(x0, z0) < 9;
    const total = st === 'palm' && beach ? (r < 0.24 ? 1 : 0) : beach && !field ? (r < 0.04 ? 1 : 0) : count;
    for (let k = 0; k < total; k++) {
      const x = x0 + (hash2(i + k * 57, j + 3) - 0.5) * CELL * 0.8, z = z0 + (hash2(i + 5, j + k * 91) - 0.5) * CELL * 0.8;
      if (Terrain3D.nearLandmark(x, z, 0.95)) continue;
      const y = Terrain.height(x, z), slope = Math.abs(Terrain.height(x + 9, z) - Terrain.height(x - 9, z)) + Math.abs(Terrain.height(x, z + 9) - Terrain.height(x, z - 9));
      if (y < 2.4 || slope > 22 || Terrain3D.onMission(x, z, y)) continue;
      const q = hash2(i + k * 17, j * 3), h = 11 + q * 8;
      if (st === 'snow') { if (y > 185) continue; if (y < 10 && c.isl.canyon) continue; pine(b, x, y, z, h + 4, r3, true); pine(bf, x, y, z, h + 4, r3, true, true); }
      else if (st === 'palm') {
        if (beach || q > 0.45) { palm(b, x, y, z, h + 3, r3); palm(bf, x, y, z, h + 3, r3, true); } else { round(b, x, y, z, h, r3); round(bf, x, y, z, h, r3, false, true); }
      } else if (st === 'rock') {
        if (c.isl.cone && Math.hypot(x - c.isl.cone.x, z - c.isl.cone.z) < c.isl.cone.r * 0.86) { rock(b, x, y, z, 2 + q * 4, r3, 0x453a48); continue; }
        if (q > 0.5) { pine(b, x, y, z, h, r3, false); pine(bf, x, y, z, h, r3, false, true); } else { round(b, x, y, z, h * 0.85, r3, true); round(bf, x, y, z, h * 0.85, r3, true, true); }
      } else if (edge) { if (q > 0.4) { poplar(b, x, y, z, h + 6, r3); poplar(bf, x, y, z, h + 6, r3, true); } else round(b, x, y, z, h * 0.6, r3); }
      else if (y > 70 && q > 0.35) { pine(b, x, y, z, h + 3, r3, false); pine(bf, x, y, z, h + 3, r3, false, true); }
      else { round(b, x, y, z, h, r3); round(bf, x, y, z, h, r3, false, true); }
    }
    // flowers in the meadows
    if (!total && !beach && !field && r3 > 0.62 && st !== 'snow' && st !== 'rock') for (let k = 0; k < 3; k++) {
      const x = x0 + (hash2(i * 5 + k, j) - 0.5) * CELL, z = z0 + (hash2(i, j * 5 + k) - 0.5) * CELL;
      if (!Terrain3D.nearLandmark(x, z, 0.9)) b.add('cone4', [0xffe04a, 0xffffff, 0xff8fb0, 0x5fb83c][Math.floor(r2 * 4)], x, Terrain.height(x, z) - 0.2, z, 0.5, 0.9 + r * 0.5, 0.5, 0, r * 6);
    }
    if (!total && r3 < 0.05 && !beach && !field) rock(b, x0, Terrain.height(x0, z0), z0, 1.6 + r2 * 3, r, st === 'snow' ? 0x9fb4d4 : st === 'rock' ? 0x5a4d5a : 0xb8ad9c);
  }

  // the trees and the landmarks of one chunk of the land
  function fillChunk(c, scene, CELL, CHUNK) {
    const b = new Kit.Builder(12000), bf = new Kit.Builder(4000), i0 = c.ci * CHUNK, j0 = c.cj * CHUNK, S = CELL * CHUNK;
    b.jit = bf.jit = 0.035;
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) grow(b, bf, c, i0 + i, j0 + j, CELL);
    for (const l of LANDMARKS) if (!l.sea && l.x >= i0 * CELL && l.x < i0 * CELL + S && l.z >= j0 * CELL && l.z < j0 * CELL + S) {
      const y = Terrain.height(l.x, l.z);
      Landmarks3D.draw(b, l, y, false); Landmarks3D.draw(bf, l, y, true);
    }
    if (b.n) { c.sNear = b.mesh(); c.sNear.visible = false; scene.add(c.sNear); }
    if (bf.n) { c.sFar = bf.mesh(); c.sFar.visible = false; scene.add(c.sFar); }
  }

  function watch(mesh, x, z, far) { watched.push({ mesh, x, z, far: far || 1e9 }); }

  // ---------- what moves ----------
  function sailsModel() {
    const b = new Kit.Builder(600);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (u, v0, z) => [c * v0 - s * u, s * v0 + c * u, z];
      b.bar(0x7a5232, 0, 0, 0, c, s, 0, 0.035);
      for (const f of [1, -1]) { const q = [p(0.02, 0.2, 0.01), p(0.24, 0.2, -0.03), p(0.24, 0.98, -0.03), p(0.02, 0.98, 0.01)]; if (f > 0) b.quad(q[0], q[1], q[2], q[3], 0xfff8ea); else b.quad(q[3], q[2], q[1], q[0], 0xfff8ea); }
      for (let q = 0; q < 4; q++) { const t = p(0.13, 0.32 + q * 0.2, -0.02); b.add('box', 0xe8573f, t[0], t[1], t[2], 0.22, 0.02, 0.03, 0, 0, a + Math.PI / 2); }
    }
    b.add('ball6', 0xffd23f, 0, 0, -0.03, 0.08);
    return b.build();
  }
  function wheelModel(r) {
    const b = new Kit.Builder(3000), C = [0xff5a5a, 0xffc93c, 0x3f9fe0, 0x4fcf7a, 0xc77be8];
    for (const s of [-1, 1]) for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, e = (k + 1) / 20 * TAU; b.bar(0xffffff, Math.cos(a) * r, Math.sin(a) * r, s * 2.6, Math.cos(e) * r, Math.sin(e) * r, s * 2.6, 0.7); if (k % 2 === 0) b.bar(0xffffff, 0, 0, s * 2.6, Math.cos(a) * r, Math.sin(a) * r, s * 2.6, 0.4); }
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; b.add('ball5', C[k % 5], Math.cos(a) * r, Math.sin(a) * r, -3, 0.9, 0.9, 0.9, 0, 0, 0, Kit.GLOW.night); }
    return b;
  }
  let cabins;
  function init(scene) {
    Lamps.init(scene);
    for (const l of LANDMARKS) {
      const y = l.sea ? 0 : Terrain.height(l.x, l.z);
      if (l.sea) { const b = new Kit.Builder(3000); Landmarks3D.draw(b, l, 0, false); const m = b.mesh(); scene.add(m); watch(m, l.x, l.z); }
      if (l.kind === 'windmill') { const h = l.size * 0.62; mills.push({ x: l.x + Math.sin(l.heading) * h * 0.52, y: y + 2 + h * 0.94, z: l.z - Math.cos(l.heading) * h * 0.52, h: l.heading, r: l.size * 0.56, a: hash2(l.x, l.z) * 6, v: 0.7 + hash2(l.z, l.x) * 0.5 }); }
      if (l.kind === 'lighthouse') houses3.light = { x: l.x, y: 6 + 5 * l.size * 0.145 + 4.6, z: l.z };
      if (l.kind === 'ferris') houses3.wheel = { x: l.x, y: y + l.size * 1.08, z: l.z, h: l.heading, r: l.size };
      if (l.kind === 'radiohut') Lamps.add(l.x + 16 * Math.cos(l.heading) - 6 * Math.sin(l.heading), y + l.size + 1, l.z + 16 * Math.sin(l.heading) + 6 * Math.cos(l.heading), 0xff4030, 14, 0.5);
      if (l.kind === 'lighthouse') Lamps.add(l.x, houses3.light.y, l.z, 0xffe9a0, 60, 0.12);
      if (['town', 'village', 'stilthuts', 'pier', 'farm', 'igloos', 'station', 'castle'].includes(l.kind)) {
        const n = l.kind === 'town' ? 84 : l.kind === 'village' ? 16 : 6;
        for (let k = 0; k < n; k++) { const a = k * 2.399, r = l.size * 0.92 * Math.sqrt((k + 0.4) / n), x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r; Lamps.add(x, Math.max(0, Terrain.height(x, z)) + 7, z, k % 3 ? 0xffc46a : 0xffe2a0, 15 + (k % 4) * 5, 0); }
      }
    }
    sails = Kit.pool(sailsModel(), Kit.lit, 16);
    const w = houses3.wheel;
    wheel = new THREE.Mesh(wheelModel(w.r).build(), Kit.lit); wheel.rotation.order = 'YXZ'; wheel.position.set(w.x, w.y, w.z); wheel.rotation.y = -w.h; scene.add(wheel); watch(wheel, w.x, w.z, 4500);
    const cb = new Kit.Builder(100); cb.add('taper6', 0xffffff, 0, -3.4, 0, 2.1, 2.6, 2.1); cb.add('cone6', 0xffffff, 0, -0.6, 0, 2.5, 1.4, 2.5);
    cabins = Kit.pool(cb.build(), Kit.lit, 10, true);
    // the beam: two cones of light; the shader takes the light away at their edges, at their end and round the eye
    const N = 28, Q = 0.085, bp = [], bn = [];
    for (const c of [1, -1]) for (let k = 0; k < N; k++) for (const [e, l] of [[0, 0.004], [1, 1], [0, 1], [0, 0.004], [1, 0.004], [1, 1]]) { const a = (k + e) / N * TAU, x = Math.cos(a), y = Math.sin(a) * 0.7; bp.push(x * Q * l, y * Q * l, -c * l); bn.push(x, y, c * Q); }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bp), 3)); bg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bn), 3));
    beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uFar: { value: 5000 } },
      vertexShader: 'varying vec3 vN, vE; varying float vL; void main() { vL = abs(position.z); vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vE = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uK, uFar; varying vec3 vN, vE; varying float vL; void main() { float d = length(vE), e = abs(dot(normalize(vN), vE / d)); float l = 1.0 - vL; gl_FragColor = vec4(vec3(1.0, 0.9, 0.6) * uK * smoothstep(0.02, 0.7, e) * e * e * l * l * smoothstep(30.0, 260.0, d) * exp(-d / uFar), 1.0); }' });
    beam = new THREE.Mesh(bg, beamMat); beam.scale.set(900, 900, 900); beam.position.set(houses3.light.x, houses3.light.y, houses3.light.z); beam.renderOrder = 7; scene.add(beam);
    // sailing boats on slow rounds
    const cols = [[0xffffff, 0x3f7fc4], [0xffe08a, 0xe8573f], [0xff8a6a, 0xffffff]];
    boats = cols.map(([sail, stripe]) => { const b = new Kit.Builder(300); Landmarks3D.boatHull(b, stripe === 0xffffff ? 0xe8573f : stripe); Landmarks3D.sailRig(b, sail, stripe); return Kit.pool(b.build(), Kit.lit, 8); });
    for (let k = 0; k < 18; k++) {
      const spots = [[-1000, 80, 330], [-1500, -300, 420], [1400, 2300, 380], [-700, 2400, 300], [1500, 500, 420], [-900, -2100, 330], [700, -1300, 300], [-2000, 1500, 380], [2100, 2100, 350]], s = spots[k % 9];
      fleet.push({ x: s[0], z: s[1], r: s[2] * (0.6 + hash2(k, 90) * 0.5), a: hash2(k, 91) * TAU, v: (k & 1 ? 1 : -1) * (7 + hash2(k, 92) * 5), s: 5.5 + hash2(k, 93) * 3, m: k % 3 });
    }
    // gulls: the wings are bent by the shader
    const gb = new Kit.Builder(300);
    Landmarks3D.gull(gb, 0, 0, 0, 1, 0, true);
    gullU = Kit.patch(new THREE.MeshLambertMaterial({ vertexColors: true }), Object.assign((s) => {
      s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3][0] * 0.31 + instanceMatrix[3][2] * 0.17;
        float out1 = max(0.0, abs(position.x) - 0.25);
        transformed.y += out1 * (sin(uTime * 7.0 + float(gl_InstanceID) * 1.7) * 0.42 * smoothstep(-0.3, 0.6, sin(uTime * 0.7 + float(gl_InstanceID))) - 0.12);`);
    }, { key: 'gull' }));
    gulls = Kit.pool(gb.build(), gullU, 60);
    for (const [x, z, y, r, n] of [[-900, -260, 95, 90, 9], [-620, 60, 90, 130, 8], [-2300, 760, 70, 110, 7], [1010, 2250, 60, 100, 8], [1700, -1500, 150, 70, 8], [150, -1800, 70, 120, 6], [1130, 1880, 90, 70, 7]]) flocks.push({ x, z, y, r, n });
    // the volcano's smoke: big soft-edged balls that rise, grow and go
    const pb = new Kit.Builder(300); pb.jit = 0.04; pb.add('ico', 0xffffff, 0, 0, 0, 1); pb.add('ico', 0xf0eaf0, 0.7, 0.25, 0.2, 0.7, 0.7, 0.7, 1, 2); pb.add('ico', 0xffffff, -0.6, 0.1, -0.4, 0.66, 0.66, 0.66, 2, 1);
    plume = Kit.pool(pb.build(), Kit.lit, plumeCap, true);
  }

  function update(dt, cam, far) {
    const t = Kit.U.uTime.value, night = Kit.U.uNight.value;
    for (const w of watched) w.mesh.visible = Math.hypot(w.x - cam.x, w.z - cam.z) < Math.min(w.far, far + 400);
    sails.begin();
    for (const m of mills) { m.a += m.v * dt * (1 + (Sky3D.cur.rain || 0) * 2); if (Math.hypot(m.x - cam.x, m.z - cam.z) < far) sails.put(m.x, m.y, m.z, m.h, 0, m.a, m.r); }
    sails.end();
    cabins.begin();
    if (wheel.visible) {
      const w = houses3.wheel, a = t * 0.16, C = [[1, 0.36, 0.36], [1, 0.8, 0.25], [0.28, 0.65, 0.9], [0.35, 0.85, 0.5], [0.8, 0.5, 0.92]];
      wheel.rotation.z = a;
      for (let k = 0; k < 10; k++) { const q = a + k / 10 * TAU, x = Math.cos(q) * w.r; cabins.put(w.x + x * Math.cos(w.h), w.y + Math.sin(q) * w.r, w.z + x * Math.sin(w.h), w.h, 0, 0, 1.25).tint(...C[k % 5]); }
    }
    cabins.end();
    beam.visible = night > 0.12;
    if (beam.visible) { beam.rotation.y = -t * 0.55; beamMat.uniforms.uK.value = night * lerp(0.24, 0.55, smooth((far - 700) / 2500)); beamMat.uniforms.uFar.value = far * 0.6; beam.updateMatrixWorld(); }
    for (const p of boats) p.begin();
    for (const b of fleet) {
      b.a += b.v / b.r * dt;
      const x = b.x + Math.cos(b.a) * b.r, z = b.z + Math.sin(b.a) * b.r;
      if (Math.hypot(x - cam.x, z - cam.z) > far * 0.7 || Terrain.height(x, z) > -3) continue;
      boats[b.m].put(x, 0.1 + Math.sin(t * 1.3 + b.a * 9) * 0.35, z, b.v > 0 ? b.a + Math.PI : b.a, Math.sin(t * 1.1 + b.a * 7) * 0.05, 0.1 + Math.sin(t * 0.9 + b.r) * 0.06, b.s);
    }
    for (const p of boats) p.end();
    gulls.begin();
    if (night < 0.8 && Sky3D.cur.rain < 0.5) for (const f of flocks) {
      if (Math.hypot(f.x - cam.x, f.z - cam.z) > 1500) continue;
      for (let k = 0; k < f.n; k++) { const s = k & 1 ? 1 : -1, a = s * t * (0.16 + 0.03 * k) + k * 1.9, r = f.r * (0.5 + 0.12 * k); gulls.put(f.x + Math.cos(a) * r, f.y + Math.sin(t * 0.5 + k * 2) * 14 + k * 4, f.z + Math.sin(a) * r, s > 0 ? a + Math.PI : a, 0, s * 0.35, 2.3); }
    }
    gulls.end();
    plume.begin();
    const c = ISLANDS.find((i) => i.cone).cone, busy = Sky3D.cur.ash || 0;
    if (Math.hypot(c.x - cam.x, c.z - cam.z) < far + 900) for (let k = 0; k < plumeCap; k++) {
      const q = (t * (0.028 + busy * 0.02) + k / plumeCap) % 1, up = q * (420 + busy * 260), s = (26 + q * 120 + busy * 40) * Math.min(1, q * 9) * smooth((1 - q) * 3.4), g = lerp(lerp(0.62, 0.95, q), 0.42, busy);
      plume.put(c.x + up * 0.55 * q + Math.sin(k * 2.4) * 24, 405 + up, c.z + Math.cos(k * 1.7) * 24 + up * 0.12, k * 2 + t * 0.05, 0, 0, s).tint(g + 0.12 * (1 - q), g * 0.96, g);
    }
    plume.end();
  }

  return { init, fillChunk, watch, update };
})();
