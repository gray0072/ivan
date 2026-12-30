'use strict';

// ============================================================
// Aeropilot — the view from the pilot's seat: the nose with the two
// pop-guns, the turning propeller, the wings at the edges, a little
// windscreen and a toy gull on it that sways in the turns. Drawn
// after the world with a camera of its own; it leaves about 85 % of
// the picture free at any shape of the screen. While the plane carries
// something to drop its front goes down, out of the way of the ring.
// ============================================================

const Cockpit3D = (() => {
  const FOV = 55;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1.78, 0.05, 40), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 0.6), sun = new THREE.DirectionalLight(0xffffff, 0.8);
  const body = new THREE.Group(), sides = [new THREE.Group(), new THREE.Group()], prop = new THREE.Group(), toy = new THREE.Group(), front = new THREE.Group(), DOWN = 0.17;
  let nose = null, wings = [], disc, flashes, look = '', swing = 0, swingV = 0, lastRoll = 0;
  scene.add(hemi, sun, body);
  body.add(sides[0], sides[1], front);
  front.add(prop, toy);

  // the parts in the plane's paint; made again only when the paint changes
  function dress() {
    const p = Models3D.paint();
    if (p.id === look) return;
    look = p.id;
    const light = Kit.mix(p.body, 0xffffff, 0.7), deep = Kit.mix(p.body, 0x40200a, 0.22), wood = 0x8f6238;
    for (const m of [nose, ...wings]) if (m) { m.parent.remove(m); m.geometry.dispose(); }
    let b = new Kit.Builder(900);
    b.loft([{ z: -5.1, w: 0.86, h: 0.86, y: -2.5 }, { z: -4.75, w: 1.06, h: 1.06, y: -2.48 }, { z: -3.4, w: 1.14, h: 1.16, y: -2.42 }, { z: -1.2, w: 1.05, h: 1.1, y: -2.2 }], 14, (i, k) => i === 0 ? p.trim : k === 3 || k === 10 ? 0xffffff : k > 10 || k < 3 ? p.body : deep);
    b.loft([{ z: -5.12, w: 0.5, h: 0.5, y: -2.5 }, { z: -5.1, w: 0.86, h: 0.86, y: -2.5 }], 14, 0x3a4150);
    for (const s of [-1, 1]) { b.bar(0x4a5162, s * 0.42, -1.5, -4.95, s * 0.42, -1.44, -3.2, 0.1); b.bar(0xd9b25a, s * 0.42, -1.5, -5.02, s * 0.42, -1.5, -4.9, 0.14); }      // the pop-guns
    for (let k = 0; k < 5; k++) b.add('box', deep, 0, -1.33 + k * 0.012, -4.4 + k * 0.26, 0.34, 0.02, 0.05);
    // the windscreen's frame
    const W = [[-0.62, -0.74], [-0.5, -0.52], [-0.22, -0.43], [0.22, -0.43], [0.5, -0.52], [0.62, -0.74]];
    for (let k = 0; k < 5; k++) b.bar(0x6b4a2f, W[k][0], W[k][1], -1.25, W[k + 1][0], W[k + 1][1], -1.25, 0.014);
    const paint = p.shine ? Kit.metal : Kit.lit;
    nose = b.mesh(paint); front.add(nose);
    wings = [-1, 1].map((s, i) => {
      const w = new Kit.Builder(300), Q = (a, c, d, e, col) => s > 0 ? w.quad(a, c, d, e, col) : w.quad(e, d, c, a, col);
      // the lower wing at the bottom corner, the upper wing's edge at the top, two struts between
      Q([s * 0.9, -1.62, -1], [s * 5.6, -1.5, -1], [s * 5.6, -1.44, -3.35], [s * 0.9, -1.56, -3.45], p.body);
      Q([s * 2.6, -1.565, -1], [s * 3.1, -1.55, -1], [s * 3.1, -1.49, -3.41], [s * 2.6, -1.505, -3.42], light);
      Q([s * 0, 1.62, -3.35], [s * 5.8, 1.7, -3.2], [s * 5.8, 1.62, -1], [s * 0, 1.54, -1], deep);
      Q([s * 0, 1.62, -3.35], [s * 0, 1.72, -3.42], [s * 5.8, 1.8, -3.27], [s * 5.8, 1.7, -3.2], light);
      w.bar(wood, s * 2.5, -1.56, -2.95, s * 2.42, 1.66, -2.85, 0.075); w.bar(wood, s * 2.5, -1.56, -2.1, s * 2.42, 1.66, -2.0, 0.06);
      w.bar(0xd8dde4, s * 2.5, -1.4, -2.9, s * 1.0, 1.62, -2.8, 0.014);
      const m = w.mesh(paint); sides[i].add(m); return m;
    });
  }

  function init() {
    // the propeller: a pale disc and two soft blades
    let b = new Kit.Builder(200); b.jit = 0;
    b.add('disc24', 0xf4e6c0, 0, 0, 0, 1.85, 1, 1.85, Math.PI / 2);
    disc = new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }));
    b = new Kit.Builder(200); b.jit = 0;
    for (const s of [-1, 1]) { b.quad([-0.14, 0, 0], [0.14, 0, 0], [0.12, s * 1.7, 0], [-0.12, s * 1.7, 0], 0x6b4426); b.quad([-0.12, s * 1.7, 0], [0.12, s * 1.7, 0], [0.09, s * 1.88, 0], [-0.09, s * 1.88, 0], 0xffd23f); }
    const blades = new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    b = new Kit.Builder(60); b.add('cone8', 0xf0452f, 0, 0, 0.1, 0.32, 0.55, 0.32, -Math.PI / 2);
    prop.add(disc, blades, new THREE.Mesh(b.build(), Kit.lit)); prop.position.set(0, -2.5, -5.35);
    // the toy gull: round, sitting on the frame with its wings folded, a postman's cap on, looking at the pilot
    b = new Kit.Builder(900); b.jit = 0.02;
    const both = (f) => { f(-1); f(1); };
    b.add('cyl8', 0xe8573f, 0, -0.008, 0, 0.03, 0.012, 0.026);
    b.add('ball10', 0xffffff, 0, 0.04, 0, 0.043, 0.04, 0.042);
    both((k) => b.add('ball8', 0x8fa3b8, k * 0.037, 0.043, -0.004, 0.014, 0.03, 0.034, 0, 0, k * 0.2));
    b.add('ball10', 0xffffff, 0, 0.092, 0.006, 0.033, 0.031, 0.032);
    b.add('cone6', 0xffa62e, 0, 0.087, 0.032, 0.012, 0.034, 0.009, Math.PI / 2 + 0.15);
    both((k) => { b.add('ball6', 0x20242e, k * 0.015, 0.099, 0.034, 0.0055, 0.0075, 0.004); b.add('box', 0xffa62e, k * 0.017, 0.004, 0.032, 0.018, 0.007, 0.022); });
    b.add('cyl10', 0x2f6fc0, 0, 0.113, 0.002, 0.029, 0.017, 0.028); b.add('cyl10', 0x20304e, 0, 0.111, 0.014, 0.027, 0.004, 0.03); b.add('box', 0xffd23f, 0, 0.122, 0.031, 0.012, 0.009, 0.003);
    toy.add(new THREE.Mesh(b.build(), Kit.litTwo)); toy.position.set(0.32, -0.45, -1.24);
    // the flashes of the guns
    b = new Kit.Builder(60); b.jit = 0; for (const s of [-1, 1]) { b.add('octa', 0xffc23a, s * 0.42, -1.5, -5.3, 0.2, 0.2, 0.4); b.add('octa', 0xfff3b0, s * 0.42, -1.5, -5.25, 0.1, 0.1, 0.25); }
    flashes = new THREE.Mesh(b.build(), Kit.bright); front.add(flashes);
    body.traverse((o) => { o.frustumCulled = false; });
    dress();
  }

  function resize(aspect) {
    cam.aspect = aspect; cam.updateProjectionMatrix();
    for (const s of sides) s.scale.x = aspect / 1.78;      // the wings stay at the edges of a wide screen
  }

  // low 0–1: how far the front is down
  function render(R, dt, view, shake, low) {
    dress();
    const L = Sky3D.lights, t = Kit.U.uTime.value;
    hemi.color.copy(L.hemi.color); hemi.groundColor.copy(L.hemi.groundColor); hemi.intensity = L.hemi.intensity;
    sun.color.copy(L.sun.color); sun.intensity = L.sun.intensity; sun.position.copy(Kit.U.uSunV.value);
    prop.rotation.z -= dt * (P.state === 'ground' ? 14 : 41);
    flashes.visible = Effects3D.flash > 0;
    // the toy is a weight on a spring: it leans against the turn
    const push = clamp((view.roll - lastRoll) / Math.max(dt, 0.005), -4, 4); lastRoll = view.roll;
    swingV += (-swing * 90 - swingV * 5 + push * 9 + shake * 40 * Math.sin(t * 50)) * Math.min(dt, 0.03); swing = clamp(swing + swingV * Math.min(dt, 0.03), -0.7, 0.7);
    toy.rotation.set(-view.pitch * 0.4, 0, swing + Math.sin(t * 9) * 0.02);
    body.position.set(-view.roll * 0.035, -Math.abs(view.roll) * 0.02 + Math.sin(t * 31) * 0.0025 + shake * 0.03 * Math.sin(t * 60), 0);
    front.rotation.x = -DOWN * low;
    R.render(scene, cam);
  }

  // the scene and its camera: for the shaders made before the first flight (Scene3D)
  return { init, resize, render, get scene() { dress(); return scene; }, get camera() { return cam; } };
})();
