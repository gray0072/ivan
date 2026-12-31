'use strict';
// Viggo's garage as the stage of the garage screens: Studio.show(null, build, {part, hour}) puts the car on the turntable,
// Studio.frame(dt) draws it, Studio.part(name) sends the camera to the part in question, Studio.drag(dx, dy) turns by hand, Studio.hide() ends it.

const Studio = (() => {
  let room = null, car = null, table = null, version = -1, from = null, F = null, t = 0, spin = 0, env = null, lampMesh = null, hand = 0, build = null, own = []; const eye = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60), cur = { a: 0.7, h: 1.25, d: 6.4, x: 0, y: 0.6, z: 0 }, goal = { ...cur }, state = { hour: 21 };
  // where to look from: angle from the nose, height of the eye, distance, the point looked at as shares of the car
  const VIEW = { all: [0.68, 1.25, 6.3, 0, 0.42, 0], front: [0.42, 0.75, 3.7, 0.12, 0.36, 0.82], rear: [2.72, 0.95, 3.8, 0.1, 0.45, -0.82], bonnet: [0.42, 1.95, 3.9, 0, 0.62, 0.5], wing: [2.45, 1.7, 3.9, 0, 0.75, -0.75], skirts: [1.35, 0.6, 4.2, 0.4, 0.25, 0], wheels: [1.02, 0.62, 2.7, 0.8, 0.26, 0.58], exhaust: [2.85, 0.5, 2.7, 0.3, 0.25, -0.95], paint: [0.85, 1.35, 5.4, 0, 0.45, 0], pattern: [1.15, 1.7, 5.7, 0, 0.45, 0], glow: [1.0, 0.75, 6.1, 0, 0.15, 0], lamp: [0.25, 0.8, 3.6, 0, 0.42, 0.9], tint: [1.15, 1.2, 4.2, 0, 0.7, 0], engine: [0.2, 1.7, 3.8, 0, 0.6, 0.6], suspension: [1.3, 0.45, 3.6, 0.6, 0.25, 0.5], tyres: [0.95, 0.5, 2.6, 0.8, 0.24, 0.6], brakes: [1.2, 0.5, 2.3, 0.8, 0.26, 0.6] };
  const alias = { turbo: 'engine', gearbox: 'engine', nitro: 'rear', weight: 'all', lamps: 'lamp', style: 'all' };

  function hall() {
    room = new THREE.Scene(); room.background = new THREE.Color('#0b0a0c'); room.fog = null; const M = (n, o) => Materials.wall(n, o), box = (w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; room.add(b); return b; };
    const tiled = (name, u, v, o = {}) => { const m = Materials.make({ map: Materials.map(name).clone(), rough: o.rough || 0.85, color: o.color || '#ffffff' }); m.map.needsUpdate = true; m.map.repeat.set(u, v); own.push(m); return m; }, brick = tiled('brick', 7, 2.4, { color: '#c9b2a4' }), side = tiled('brick', 6, 2.4, { color: '#b6a196' });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), tiled('concrete', 5, 4.4, { rough: 0.34, color: '#8b8884' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
    box(16, 5, 0.3, brick, 0, 2.5, -7); box(0.3, 5, 14, side, -8, 2.5, 0); box(0.3, 5, 14, side, 8, 2.5, 0); box(16, 0.2, 14, M('wood', { color: '#5a4a40' }), 0, 5.05, 0); box(16, 5, 0.3, side, 0, 2.5, 7);
    const beam = M('wood', { color: '#7a5f4c' }); for (const z of [-4.6, -1.5, 1.6, 4.7]) { box(16, 0.3, 0.26, beam, 0, 4.6, z); for (const s of [-1, 1]) { const b = box(1.7, 0.2, 0.2, beam, s * 7.2, 4.0, z); b.rotation.z = s * -0.75; } }
    // the big door to the quay, its panes hold the light of the evening
    const frame = M('metal', { color: '#4f6a66', metal: 0.4 }), glow = new THREE.MeshBasicMaterial({ color: '#33476e' }); state.door = glow; box(4.6, 3.5, 0.12, frame, 0.6, 1.75, -6.82); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) box(0.6, 0.55, 0.04, glow, -1.25 + i * 0.74, 2.95 - j * 0.68, -6.74); for (let j = 0; j < 3; j++) box(4.5, 0.035, 0.05, M('metal', { color: '#2f4442' }), 0.6, 0.45 + j * 0.55, -6.74);
    // the bench, the board with tools, drawers, tyres, shelves, the stove pipe, a lamp over the bench
    const wood = M('wood'), dark = M('metal', { color: '#5b6068', metal: 0.5 }), red = M('metal', { color: '#a5402c', metal: 0.2 }), cream = M('plaster', { color: '#d9c9a3' });
    box(4.4, 0.1, 0.85, wood, -5.4, 0.95, -6.25); for (const x of [-7.4, -5.4, -3.4]) box(0.1, 0.9, 0.7, wood, x, 0.45, -6.25); box(3.8, 1.35, 0.06, M('wood', { color: '#b89468' }), -5.4, 2.0, -6.8); const R = Materials.rng(71); for (let i = 0; i < 15; i++) { const x = -7.1 + i * 0.245, l = 0.22 + R() * 0.42; box(0.035, l, 0.035, dark, x, 2.45 - l / 2, -6.74); box(0.095, 0.07, 0.04, i % 3 ? dark : red, x, 2.45 - l * (i % 2), -6.73); }
    box(0.95, 1.0, 0.62, red, -2.55, 0.5, -6.35); for (let j = 0; j < 5; j++) box(0.82, 0.02, 0.03, dark, -2.55, 0.16 + j * 0.18, -6.03); box(0.5, 0.32, 0.22, cream, -6.7, 1.16, -6.3); box(0.3, 0.2, 0.02, M('wood', { color: '#6b4a30' }), -6.76, 1.17, -6.18);           // the radio that plays Dusk FM
    const tyre = new THREE.TorusGeometry(0.25, 0.11, 10, 24), rub = Materials.make({ color: '#111112', rough: 0.9 }); for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - (k === 2 ? 2 : 0); i++) { const m = new THREE.Mesh(tyre, rub); m.rotation.x = Math.PI / 2; m.position.set(5.0 + k * 0.85, 0.12 + i * 0.22, -6.2); room.add(m); }
    for (let j = 0; j < 4; j++) { box(0.55, 0.05, 5, wood, 7.5, 0.6 + j * 0.8, 0.5); for (let i = 0; i < 7; i++) { const h = 0.18 + R() * 0.4; box(0.34, h, 0.25 + R() * 0.32, [red, dark, cream, wood][R() * 4 | 0], 7.5, 0.63 + j * 0.8 + h / 2, -1.7 + i * 0.72); } }
    // nine pegs on the left wall: here hang Viggo's found parts later in the story
    box(0.05, 1.1, 4.2, M('wood', { color: '#8d6f52' }), -7.8, 2.15, 0.4); for (let i = 0; i < 9; i++) box(0.12, 0.05, 0.05, dark, -7.72, 2.5, -1.35 + i * 0.44);
    // the turntable, long lamps under the roof
    table = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.8, 0.09, 64), tiled('concrete', 1, 1, { rough: 0.3, color: '#5d6066' })); disc.position.y = 0.045; disc.receiveShadow = true; table.add(disc); const rim = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.018, 6, 96), new THREE.MeshBasicMaterial({ color: '#ffb45e' })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.085; table.add(rim); room.add(table);
    lampMesh = new THREE.MeshBasicMaterial({ color: '#fff3dd' }); for (const [x, z, l] of [[-2.3, 0, 5], [2.3, 0, 5]]) { box(0.16, 0.06, l, lampMesh, x, 4.02, z); box(0.34, 0.07, l + 0.15, dark, x, 4.09, z); } box(1.5, 0.05, 0.14, lampMesh, -5.4, 2.95, -6.45);
    const key = new THREE.SpotLight('#ffe9cc', 2.9, 16, 0.95, 0.7, 1); key.position.set(3.4, 4.6, 3.6); key.target.position.set(0, 0.4, 0); if (Materials.cfg().shadow) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.camera.near = 1.5; key.shadow.radius = 5; }
    const cold = new THREE.SpotLight('#9cc0ff', 2.6, 16, 0.9, 0.9, 1); cold.position.set(-4.6, 3.6, -3.8); cold.target.position.set(0, 0.6, 0); const bench = new THREE.PointLight('#ffb870', 1.7, 6.5, 1.5); bench.position.set(-5.2, 2.7, -5.4); room.add(key, key.target, cold, cold.target, bench, new THREE.HemisphereLight('#93a0b8', '#5a493c', 1.05));
    F = { glows: new Light.LampField(24, { always: true, streaks: false }), pools: new Light.PoolField(12), shadows: new Light.PoolField(4, { dark: true }) }; room.add(F.glows.group, F.pools.mesh, F.shadows.mesh); version = Materials.version;
  }
  // what the paint reflects here: two long soft lamps, a warm wall, a cool door
  function surroundings(R) {
    const s = new THREE.Scene(), b = (w, h, d, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); s.add(m); }; b(17, 0.1, 15, '#3a3735', 0.5, 0, -0.6, 0); b(17, 0.1, 15, '#2a221d', 0.35, 0, 5, 0); for (const z of [-7, 7]) b(17, 6, 0.1, '#5b3b2e', 0.42, 0, 2.2, z); for (const x of [-8, 8]) b(0.1, 6, 15, '#4b3730', 0.36, x, 2.2, 0); for (const x of [-2.3, 2.3]) b(0.65, 0.05, 6.5, '#fff0d6', 7, x, 4.2, 0); b(4.2, 1.6, 0.1, '#6d93d8', 1.5, 0.6, 2.6, -6.8); b(1.2, 2.6, 0.1, '#ffc98c', 1.4, -5, 2.0, 6.8); b(0.1, 0.5, 9, '#ffd9ac', 1.3, 7.8, 2.6, 0);
    let out; if (Materials.cfg().standard) { const p = new THREE.PMREMGenerator(R); out = p.fromScene(s, 0.012, 0.1, 40); p.dispose(); } else { const rt = new THREE.WebGLCubeRenderTarget(64, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }), c = new THREE.CubeCamera(0.1, 40, rt), tm = R.toneMapping, oe = R.outputEncoding; R.toneMapping = THREE.NoToneMapping; R.outputEncoding = THREE.LinearEncoding; c.position.y = 0.8; c.update(R, s); R.toneMapping = tm; R.outputEncoding = oe; out = rt; }
    s.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); return out;
  }
  // the hall belongs to one quality: at another one it is given back and built again
  function clear() {
    if (car) { table.remove(car); Car3D.dispose(car); } if (env) env.dispose(); if (F) for (const k in F) F[k].dispose(); if (room) { room.traverse((m) => { if (m.isLight) m.dispose(); else if (m.geometry) m.geometry.dispose(); }); own.forEach((m) => { m.map.dispose(); m.dispose(); }); } own = []; room = car = env = F = null;
  }
  function show(_, b, { part: p = 'all', hour = 21, at = null } = {}) {
    if (!car) Scene.calm(); if (!room || version !== Materials.version) { clear(); hall(); } state.hour = hour; from = { ...Materials.env };
    if (!env) env = surroundings(Scene.renderer); Materials.setEnv(Materials.cfg().standard ? env.texture : null, Materials.cfg().standard ? null : env.texture); build = b; if (car) { table.remove(car); Car3D.dispose(car); } car = Car3D.make(b, { detail: 0, driver: false }); car.position.y = 0.09; table.add(car); part(p); if (at) Object.assign(cur, goal, at);
    const s = Sky.at(hour); state.door.color.setRGB(s.horizon[0] * 1.1, s.horizon[1] * 1.1, s.horizon[2] * 1.1);
  }
  // where the camera rests for a part of a car, and how the lens stands in a box of this shape (width : height)
  function seat(name, S) { const v = VIEW[name] || VIEW[alias[name]] || VIEW.all, size = S.L / 4.5; return { a: v[0], h: v[1] * (0.6 + 0.4 * S.H / 1.35), d: v[2] * (0.35 + 0.65 * size), x: v[3] * S.W / 2, y: v[4] * S.H + 0.09, z: v[5] * S.L / 2 }; }
  function place(q, aspect) { eye.position.set(Math.max(-7.4, Math.min(7.0, q.x + Math.sin(q.a) * q.d)), q.h, Math.max(-6.2, Math.min(6.5, q.z * 0.75 + Math.cos(q.a) * q.d))); lens(aspect); eye.lookAt(q.x, q.y, q.z); return eye; }
  function part(name) { const v = seat(name, Car3D.shapeOf(build.car)); hand = 0; const turnTo = -table.rotation.y; let a = v.a; a += Math.round((cur.a - turnTo * 0 - a) / (Math.PI * 2)) * Math.PI * 2; Object.assign(goal, v, { a }); state.still = name !== 'all'; state.lights = ['lamp', 'lamps', 'glow', 'front', 'rear'].includes(name) ? 0.45 : 0; }
  function drag(dx, dy) { goal.a -= dx * 0.008; goal.h = Math.max(0.3, Math.min(3.2, goal.h + dy * 0.008)); hand = 4; }
  // the car keeps its share of the width: a narrow box looks through a wider angle
  const LENS = Math.tan(17 * Math.PI / 180), lens = (q) => { if (Math.abs(eye.aspect - q) < 0.001) return; eye.aspect = q; eye.fov = Math.min(78, Math.atan(LENS * Math.max(1, 1.6 / q)) * 360 / Math.PI); eye.updateProjectionMatrix(); };
  function frame(dt, { w, h } = {}) {
    if (!car) return; const R = Scene.renderer, k = 1 - Math.exp(-3.4 * dt); t += dt; hand = Math.max(0, hand - dt); if (!state.still && !hand) goal.a += dt * 0.14; for (const q in cur) cur[q] += (goal[q] - cur[q]) * k;
    place(cur, w && h ? w / h : R.domElement.width / R.domElement.height);
    car.userData.update(null, { lights: state.lights, brake: 0 }); F.glows.begin(); F.pools.begin(); F.shadows.begin(); car.updateMatrixWorld(); const old = Light.now; Light.now = { ...(old || {}), day: 0.35, lamps: 1 }; const keep = car.userData.look.glow; Car3D.shine(car, F, { ground: 0.09, near: false }); car.userData.look.glow = keep; Light.now = old;
    for (const f of [F.glows, F.pools, F.shadows]) f.end(); for (const f of [F.glows, F.pools, F.shadows]) f.u.uFog.value = 0; const wet = Materials.U.wet.value; Materials.U.wet.value = 0; R.toneMappingExposure = 0.92; R.info.reset(); R.render(room, eye); Materials.U.wet.value = wet; return { calls: R.info.render.calls, triangles: R.info.render.triangles };
  }
  function hide() { if (car) { table.remove(car); Car3D.dispose(car); car = null; } if (from) Materials.setEnv(from.soft, from.cube); Sky.again(); }
  return { show, frame, part, drag, hide, seat, place, get car() { return car; }, VIEWS: Object.keys(VIEW) };
})();
