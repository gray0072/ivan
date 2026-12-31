'use strict';
// The people in the streets: simple bodies of our own, drawn in seven calls for all of them. Who stands where and gets out of the way is worked out in sim/folk.js.
//   People.frame(world, dt, on) before every Scene.frame (game.js) · People.stats: { n, triangles } · People.solid(list) many solids as one shape
// A body is a coat, a head, hair, two legs, two arms and in rain an umbrella; somebody of the street has a box in his hands: an accordion or a camera. The surface
// is that of the traffic (Materials.part), so the lamps of the town shine on them at night. Another quality builds everything again.

const People = (() => {
  const SKIN = ['#f0c9a4', '#d9a679', '#a9714a', '#7a4d33', '#f4d7bd'], HAIR = ['#2c211c', '#5a4632', '#8a6a42', '#d9c08a', '#a59f98', '#a5402c', '#20222e'], LEGS = ['#2a3040', '#4a3f38', '#5b6472', '#6b4a3a', '#22252c', '#7d7463'];
  const CLOTH = ['#c8553d', '#3f7cac', '#e0a63a', '#5a8f5c', '#8a5a9e', '#d9d4c7', '#2f3e5c', '#b8506e', '#4fa39a', '#7b3b46', '#c9b48a', '#454b57'], UMB = ['#2b2f3a', '#a82f3c', '#2f6f68', '#e0a63a', '#3f5c9a', '#d9d4c7'];
  let F = null, city = null, version = -1, group = null, M = null; const EYE = { x: 0, z: 0, dx: 0, dz: 1 };

  // one solid of one colour, painted per person where `own` is set
  function solid(list) {
    const p = [], n = [], c = [], x = []; for (const [g0, color, own, dx = 0, dy = 0, dz = 0] of list) { const g = g0.index ? g0.toNonIndexed() : g0, k = new THREE.Color(color); g.translate(dx, dy, dz); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { c.push(k.r, k.g, k.b); x.push(0.85, 0, own ? 7 : 0); } g.dispose(); g0.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(x, 3)); return g;
  }
  const tube = (top, low, h, k = 6) => new THREE.CylinderGeometry(top, low, h, k), ball = (r, a = 7, b = 5) => new THREE.SphereGeometry(r, a, b);
  // the parts stand at the height of a grown-up of 1.7 m; legs and arms hang from their joint
  const PARTS = {      // (n): 2 on low, fewer corners and no hands
    coat: [1, (n) => solid([[tube(0.16, 0.235, 0.66, 7 - n), '#ffffff', true, 0, 1.1], [tube(0.09, 0.16, 0.09, 7 - n), '#ffffff', true, 0, 1.465]])],
    head: [1, (n) => solid([[tube(0.05, 0.055, 0.1, 5 - n), '#ffffff', true, 0, 1.5], [ball(0.125, 7 - n, 5 - n / 2), '#ffffff', true, 0, 1.63]])],
    hair: [1, (n) => solid([[ball(0.137, 7 - n, 5 - n / 2), '#ffffff', true, 0, 1.665, -0.028]])],
    leg: [2, (n) => solid([[tube(0.082, 0.062, 0.8, 5 - n / 2), '#ffffff', true, 0, -0.4], [new THREE.BoxGeometry(0.1, 0.08, 0.24), '#1d1f24', false, 0, -0.8, 0.05]])],
    arm: [2, (n) => solid([[tube(0.052, 0.044, 0.56, 5 - n / 2), '#ffffff', true, 0, -0.27], ...(n ? [] : [[ball(0.05, 5, 4), '#d9a679', false, 0, -0.58]])])],
    umbrella: [1, () => solid([[new THREE.ConeGeometry(0.62, 0.26, 8, 1, true), '#ffffff', true, 0, 2.2], [new THREE.ConeGeometry(0.62, 0.25, 8, 1, true).scale(1, 1, -1), '#ffffff', true, 0, 2.195], [tube(0.012, 0.012, 0.98, 4), '#8a8f96', false, 0, 1.68]])],
    box: [1, () => solid([[new THREE.BoxGeometry(0.42, 0.3, 0.2), '#ffffff', true, 0, 1.12, 0.3], [new THREE.BoxGeometry(0.1, 0.32, 0.22), '#f4efe2', false, 0.2, 1.12, 0.3]])],
  };
  function build() {
    drop(); version = Materials.version; const most = FOLK.most[Materials.level]; F = Folk.create(city, most); group = new THREE.Group(); M = {}; const mat = Materials.part(true), low = Materials.level === 'low';
    for (const k in PARTS) { const [each, make] = PARTS[k], n = k === 'box' ? 2 : most * each, g = make(low ? 2 : 0), paint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('iPaint', paint); g.setAttribute('iGlow', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = !low && (k === 'coat' || k === 'umbrella'); if (m.castShadow) m.customDepthMaterial = Materials.shared('depth.many', () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); M[k] = { m, paint, n: 0, max: n, tris: g.attributes.position.count / 3 }; group.add(m); }
    Scene.three.add(group);
  }
  function drop() { if (!group) return; if (group.parent) group.parent.remove(group); let mat = null; for (const k in M) { M[k].m.geometry.dispose(); mat = M[k].m.material; M[k].m.dispose(); } if (mat) mat.dispose(); group = M = F = null; }

  // P: the numbers of somebody on their way into the lists: x, y, z, size, sine and cosine of the heading, then of the part that comes: bent forward, to the side (they leave no garbage)
  const P = new Float64Array(8);
  // one part of somebody with its joint at (jx, jy, jz) in his own space, turned as Light.turned does it
  function put(k, color, jx, jy, jz) {
    const q = M[k]; if (q.n >= q.max) return; const i = q.n++, e = q.m.instanceMatrix.array, o = i * 16, s = P[3], d = P[4], c = P[5], a = Math.cos(P[6]), b = Math.sin(P[6]), m = Math.cos(P[7]), n = Math.sin(P[7]);
    e[o] = (c * m + d * n * b) * s; e[o + 1] = a * n * s; e[o + 2] = (c * n * b - d * m) * s; e[o + 3] = 0; e[o + 4] = (d * m * b - c * n) * s; e[o + 5] = a * m * s; e[o + 6] = (d * n + c * m * b) * s; e[o + 7] = 0; e[o + 8] = a * d * s; e[o + 9] = -b * s; e[o + 10] = a * c * s; e[o + 11] = 0;
    e[o + 12] = P[0] + (c * jx + d * jz) * s; e[o + 13] = P[1] + jy * s; e[o + 14] = P[2] + (c * jz - d * jx) * s; e[o + 15] = 1; const w = Light.ink(color), p = q.paint.array; p[i * 3] = w.r; p[i * 3 + 1] = w.g; p[i * 3 + 2] = w.b;
  }
  function figure(i) {
    const w = F.show[i]; if (w < 0.03) return; const seed = F.seed[i], kind = F.kind[i], s = F.tall[i] * (0.25 + 0.75 * w), sit = F.sit[i] > 0.5, y = F.y[i] - (sit ? 0.36 * s : 0), coat = CLOTH[seed % CLOTH.length], legs = LEGS[(seed >> 5) % LEGS.length], step = F.walk[i];
    const swing = step >= 0 ? Math.sin(step * 6.283) * 0.55 : 0, up = F.arm[i], bob = step >= 0 ? Math.abs(Math.cos(step * 6.283)) * 0.025 : 0;
    P[0] = F.x[i]; P[1] = y; P[2] = F.z[i]; P[3] = s; P[4] = Math.sin(F.a[i]); P[5] = Math.cos(F.a[i]); P[7] = 0;
    P[6] = sit ? -0.96 : swing; put('leg', legs, 0.09, 0.84, sit ? 0.06 : 0); if (!sit) P[6] = -swing; put('leg', legs, -0.09, 0.84, sit ? 0.06 : 0);
    const umb = F.umb[i] > 0.5, hold = kind === Folk.MUSIC || kind === Folk.PHOTO, play = kind === Folk.MUSIC ? Math.sin(Materials.U.time.value * 5) * 0.16 : 0, crowd = kind === Folk.CROWD;
    P[6] = 0; if (umb) put('umbrella', UMB[(seed >> 17) % UMB.length], 0.12, 0, 0.12); if (hold) put('box', kind === Folk.MUSIC ? '#a82f3c' : '#22252c', 0, kind === Folk.MUSIC ? 0 : 0.36, 0);
    P[1] = y + bob; put('coat', coat, 0, 0, 0); put('head', SKIN[(seed >> 9) % SKIN.length], 0, 0, 0); put('hair', HAIR[(seed >> 13) % HAIR.length], 0, 0, 0);
    P[6] = hold ? -1.05 : umb ? -0.9 : -swing * 0.7 - up * 0.5; P[7] = hold ? -0.15 - play : up * 2.6 + 0.12; put('arm', coat, 0.21, 1.38, 0);
    P[6] = hold ? -1.05 : sit ? -0.7 : swing * 0.7 - (crowd ? up * 0.5 : 0); P[7] = hold ? 0.15 + play : crowd ? -up * 2.6 - 0.12 : -0.12; put('arm', coat, -0.21, 1.38, 0);
  }
  const stats = { n: 0, triangles: 0 };
  // on: false over a stopped city, where nobody moves but all are still there
  function frame(world, dt, on = true) {
    if (typeof Scene === 'undefined' || !Scene.three || Scene.lost || !world || typeof CityView === 'undefined' || !CityView.ready) return; if (version !== Materials.version || city !== world.city || !group) { city = world.city; build(); }
    if (group.parent !== Scene.three) Scene.three.add(group);
    const c = world.player.car, e = Camera.eye.position; EYE.x = e.x; EYE.z = e.z; if (Math.hypot(e.x - c.x, e.z - c.z) > 60) { EYE.x = c.x; EYE.z = c.z; } EYE.dx = Math.sin(c.a); EYE.dz = Math.cos(c.a);
    if (on || !F.n) Folk.step(F, world, on ? Math.min(dt, 0.1) : 0, EYE, FOLK.far[Materials.level]);
    for (const k in M) M[k].n = 0; for (let i = 0; i < F.n; i++) figure(i); let tris = 0;
    for (const k in M) { const q = M[k]; q.m.count = q.n; q.m.visible = q.n > 0; if (q.n) { q.m.instanceMatrix.updateRange.count = q.n * 16; q.m.instanceMatrix.needsUpdate = true; q.paint.updateRange.count = q.n * 3; q.paint.needsUpdate = true; tris += q.n * q.tris; } } stats.n = F.n; stats.triangles = tris;
  }
  return { frame, drop, stats, solid, get folk() { return F; } };
})();
