'use strict';
// The cars: Car3D.make(build, {detail: 0 player and garage, 1 rivals, 2 traffic, driver}) → THREE.Group whose
// userData.update(car, {brake, lights, hour, glow}) poses it. One car costs 7 calls: paint, everything else, glass, four wheels.
// Car3D.fleet(id, max) draws any number of traffic cars of one kind in one call.
// Signs: pitch > 0 = nose up, roll > 0 = right side down, a wheel's steer > 0 = to the right, spin grows when driving forward.

const Car3D = (() => {
  const RES = [
    { body: { ends: 10, corner: 2, arch: 12, mid: 6, rows: 4, round: 3, top: 7 }, cabin: { ends: 8, side: 16, rows: 3, round: 3, top: 6 }, under: 14 },
    { body: { ends: 6, corner: 1, arch: 8, mid: 3, rows: 3, round: 2, top: 4 }, cabin: { ends: 4, side: 7, rows: 1, round: 1, top: 3 }, under: 8 },
    { body: { ends: 2, corner: 1, arch: 5, mid: 1, rows: 1, round: 1, top: 1 }, cabin: { ends: 1, side: 3, rows: 1, round: 1, top: 1 }, under: 5 }
  ];
  const shells = {}, wheels = {};
  const LOOK0 = { front: 0, rear: 0, bonnet: 0, wing: 0, skirts: 0, wheels: 0, exhaust: 0, pattern: null, patternColor: '#ffffff', glow: null, tint: 0 };
  const shapeOf = (id) => { const S = CAR_SHAPES[id] || CAR_SHAPES.pip; if (!S.id) S.id = CAR_SHAPES[id] ? id : 'pip'; return S; };
  function lookOf(build) { const S = shapeOf(build.car), l = Object.assign({}, LOOK0, S.look, build.look); l.paint = Object.assign({ kind: 'metal', a: S.paint, b: null }, build.look && build.look.paint); l.lamp = l.lamp || S.lamp; return l; }

  // the pen with a whole car drawn on it (without wheels), and its places of interest
  function draw(S, look, detail, driver) {
    const P = new CarGeo.Pen(), res = RES[detail], B = CarGeo.body(S, { flare: look.skirts === 3 ? 0.045 : 0 }), K = CarGeo.cabin(S, B), solid = detail > 0;
    if (detail === 2) { P.mats.paint = ['part', '#ffffff', 0.3, 0.1, 7]; P.mats.glass = ['part', '#07090d', 0.08, 0.1, 0]; }
    CarGeo.drawBody(P, B, res.body, K.under); CarGeo.drawCabin(P, K, res.cabin, solid && detail < 2 ? 'darkGlass' : 'glass'); CarGeo.drawUnder(P, B, res.under);
    CarParts.decor(P, B, S, detail, look.front > 0);
    let flames = [];
    if (detail < 2) { if (detail === 0) CarParts.details(P, B, K, S, look); CarParts.front(P, B, S, look.front); CarParts.rear(P, B, S, look.rear); CarParts.bonnet(P, B, S, K, look.bonnet); CarParts.wing(P, B, S, K, look.wing); CarParts.skirts(P, B, S, look.skirts); flames = CarParts.exhaust(P, B, S, look.exhaust); }
    if (detail === 0) CarParts.inside(P, B, K, S, driver);
    if (detail === 2) for (const zw of [B.zf, -B.zf]) for (const s of [1, -1]) { const w = CarParts.wheel(0, S.wheelR, S.wheelW, 2).bags.part, b = P.bags.part, o = b.p.length / 3; for (let i = 0; i < w.p.length; i += 3) { b.p.push(s * (w.p[i] + S.track / 2), w.p[i + 1] + S.wheelR, w.p[i + 2] * s + zw); b.n.push(s * w.n[i], w.n[i + 1], w.n[i + 2] * s); } b.c.push(...w.c); b.x.push(...w.x); for (const i of w.i) b.i.push(i + o); }
    const middle = (which, k) => {      // of all lamps of one colour, wide ones count more
      let n = 0; const m = [0, 0, 0], put = (p, w) => { n += w; for (let i = 0; i < 3; i++) m[i] += p[i] * w; };
      for (const d of S.decor) if (d[0][0] === which && d[1] === k) { const kind = d[0].slice(1); if (kind === 'Band' || kind === 'Quad') { const c = d[2], a = c[0], b = c[kind === 'Quad' ? 1 : c.length - 1], u = Math.max(a[0], (a[0] + b[0]) / 2); put(B.wall(which, Math.max(0.3, u), kind === 'Quad' ? (c[0][1] + c[2][1]) / 2 : (a[1] + a[2] + b[1] + b[2]) / 4), 0.3 + b[0] - a[0]); } else put(B.front(which, d[2], d[3]), 0.8); }
      return [m.map((v) => v / n)]; };
    const lamps = { front: middle('f', 'head'), rear: middle('r', 'tail') };
    return { P, B, K, flames, lamps, seat: [S.cabin.w[1] * 0.56, S.belt.length ? B.belt(0) + 0.33 : 1.1, S.cabin.A[1] - 0.45], hood: [0, B.deck(0, S.cabin.A[0])[1] + 0.20, S.cabin.A[0] - 0.12] };
  }
  const keyOf = (id, l, detail, driver) => [id, detail, l.front, l.rear, l.bonnet, l.wing, l.skirts, l.exhaust, driver ? 1 : 0].join('.');
  // surfaces are kept: a second car with the same parts costs no time
  function shell(id, look, detail, driver) {
    const key = keyOf(id, look, detail, driver); let s = shells[key];
    if (!s) { const d = draw(shapeOf(id), look, detail, driver), g = {}; for (const k in d.P.bags) if (d.P.bags[k].i.length) g[k] = d.P.bags[k].geometry(); s = shells[key] = { g, flames: d.flames, lamps: d.lamps, seat: d.seat, hood: d.hood, triangles: Object.values(d.P.bags).reduce((n, b) => n + b.triangles, 0), users: 0 }; }
    s.users++; return s;
  }
  function wheelGeo(design, S, detail) { const k = [design, S.wheelR, S.wheelW, detail].join('.'); return wheels[k] || (wheels[k] = CarParts.wheel(design, S.wheelR, S.wheelW, detail).bags.part.geometry()); }

  function make(build, { detail = 0, driver = true, shadow = detail < 2 } = {}) {
    const S = shapeOf(build.car), look = lookOf(build), s = shell(S.id, look, detail, driver && detail === 0), root = new THREE.Group(), hull = new THREE.Group(); root.add(hull); root.rotation.order = 'YXZ';
    const liv = detail < 2 ? Stickers.wear(look, S) : null, part = Materials.part(false, liv && liv.part); part.userData.u.uHeadCol.value.set(look.lamp); part.userData.u.uSecond.value.set(look.patternColor || '#ffffff');
    const paint = s.g.paint && Materials.paint(look.paint, look.pattern, look.patternColor, [S.L / 2, S.H, S.crease ? CarGeo.curve(S.crease.y)(0) : S.H * 0.5], detail === 0, liv && liv.paint), own = liv ? [part, liv] : [part];
    const add = (g, m, cast) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = shadow && cast; mesh.receiveShadow = shadow; hull.add(mesh); return mesh; };
    if (paint) { own.push(paint); add(s.g.paint, paint, true); } else part.userData.u.uSecond.value.set(look.paint.a);
    add(s.g.part, part, true); if (s.g.glass) { const m = add(s.g.glass, Materials.glass(look.tint, false), false); m.renderOrder = 4; }
    const W = []; if (detail < 2) { const wg = wheelGeo(look.wheels, S, detail), wm = detail ? Materials.shared('wheel', () => Materials.part(false)) : Materials.shared('wheel', () => Materials.part(false)); for (let i = 0; i < 4; i++) { const left = i % 2 === 0, hub = new THREE.Group(), turn = new THREE.Mesh(wg, wm); hub.position.set((left ? 1 : -1) * (S.track / 2 + (look.skirts === 3 ? 0.035 : 0)), S.wheelR, (i < 2 ? 1 : -1) * S.wheelbase / 2); if (!left) turn.rotation.y = Math.PI; turn.castShadow = shadow; hub.add(turn); const spin = new THREE.Group(); spin.add(turn); hub.add(spin); hub.rotation.order = 'YXZ'; root.add(hub); W.push({ hub, spin, turn }); } }
    const glow = part.userData.u.uGlow.value, st = { head: 0, tail: 0, brake: 0, rev: 0 };
    const ud = root.userData; Object.assign(ud, { build, look, shape: S, detail, shell: s, hull, wheels: W, own, state: st, version: Materials.version, triangles: s.triangles + (detail < 2 ? 4 * wheelGeo(look.wheels, S, detail).index.count / 3 : 0) });
    // car: what the sim knows (or null for a car that stands); alpha: where between two steps of the sim we are
    ud.update = (car, { brake, lights = 0, glow: under = 1, alpha = 1, rev } = {}) => {
      if (car) {
        const k = car.px === undefined || alpha >= 1 ? 1 : alpha, f = (a, b) => (a === undefined ? b : a + (b - a) * k), da = car.pa === undefined ? 0 : Math.atan2(Math.sin(car.a - car.pa), Math.cos(car.a - car.pa));
        root.position.set(f(car.px, car.x), f(car.py, car.y), f(car.pz, car.z)); root.rotation.set(-(car.pitch || 0), car.a - da * (1 - k), car.roll || 0);
        if (car.wheels) for (let i = 0; i < W.length; i++) { const w = car.wheels[i]; if (!w) continue; W[i].hub.rotation.y = -(w.steer || 0); W[i].spin.rotation.x = w.spin || 0; if (w.y !== undefined) W[i].hub.position.y = w.y; }
        const lean = car.lean || [0, 0, 0]; hull.rotation.set(-lean[0], 0, lean[1]); hull.position.y = lean[2];
      }
      st.head = lights; st.tail = lights > 0 ? 1 : 0; st.brake = brake === undefined ? (car && car.braking ? 1 : 0) : +brake; st.rev = rev === undefined ? (car && car.gear === -1 ? 1 : 0) : +rev; st.under = under; glow.set(st.head, st.tail, st.brake, st.rev);
    };
    // a rival right before the eye gets the wheels of the player's car
    ud.close = (on) => { if (detail !== 1 || ud.isClose === on) return; ud.isClose = on; const g = wheelGeo(look.wheels, S, on ? 0 : 1); for (const w of W) w.turn.geometry = g; };
    ud.update(null, {}); return root;
  }
  function dispose(root) { const u = root.userData; if (!u.own) return; u.own.forEach((m) => m.dispose()); u.shell.users--; if (root.parent) root.parent.remove(root); u.own = null; }

  // writes what shines from this car into the fields of the frame: glows, light on the road, light and shadow under it
  const m4 = new THREE.Vector3(), d3 = new THREE.Vector3(), G = typeof Light === 'undefined' ? null : Light.G /* tools/look-check.js has no light */, WHOLE = {};
  // two lamps for each place of the list, looking to z: the glow of a car's head or tail
  function pair(F, root, list, z, colour, size, power, ground) {
    const p = root.position; d3.set(0, z > 0 ? -0.04 : 0.03, z).applyQuaternion(root.quaternion);
    for (let i = 0; i < list.length; i++) for (let s = 1; s > -2; s -= 2) { const q = list[i]; m4.set(q[0] * s, q[1], q[2] + z * 0.03).applyQuaternion(root.quaternion).add(p); G[0] = m4.x; G[1] = m4.y; G[2] = m4.z; G[3] = size; G[4] = 0; G[5] = power; G[6] = d3.x; G[7] = d3.y; G[8] = d3.z; G[9] = ground; F.glows.put(colour); }
  }
  const pool = (field, colour, x, y, z, sx, sz, a, shape, power, pitch, roll) => { G[0] = x; G[1] = y; G[2] = z; G[3] = sx; G[4] = sz; G[5] = a; G[6] = shape; G[7] = power; G[8] = pitch; G[9] = roll; G[10] = 0; field.put(colour); };
  function shine(root, F, o = WHOLE) {
    const u = root.userData, S = u.shape, st = u.state, p = root.position, ground = o.ground === undefined ? p.y : o.ground, near = o.near !== false, a = root.rotation.y, pitch = -root.rotation.x, roll = root.rotation.z, lift = Math.max(0, p.y - ground), low = lift < 0.3 ? 1 : 0, dark = 1 - (Light.now ? Light.now.day : 0) * 0.75;
    pool(F.shadows, null, p.x, ground + 0.008, p.z, S.W * 0.5 * 1.32, S.L * 0.5 * 1.16, a, 1, 0.86 / (1 + lift * 1.2), pitch * low, roll * low);
    if (st.head > 0) pair(F, root, u.shell.lamps.front, 1, u.look.lamp, 0.95, st.head * (0.35 + 0.75 * dark), ground);
    if (st.tail > 0 || st.brake > 0) pair(F, root, u.shell.lamps.rear, -1, '#ff1a10', st.brake ? 0.80 : 0.46, (0.55 * st.tail + 0.8 * st.brake) * (0.35 + 0.65 * dark), ground);
    if (st.head > 0 && dark > 0.3 && near) { m4.set(0, 0, S.zF + 7.3).applyQuaternion(root.quaternion).add(p); pool(F.pools, u.look.lamp, m4.x, m4.y + 0.012, m4.z, 4.4, 7.6, a, 2, st.head * dark * (Materials.cfg().spot && u.detail === 0 ? 0.16 : 0.26), pitch, roll); }
    if (u.look.glow && st.under > 0) pool(F.pools, u.look.glow, p.x, ground + 0.012, p.z, S.W * 0.5 * 1.75, S.L * 0.5 * 1.24, a, 1, st.under * dark * dark * 0.9, pitch, roll);
    if (st.tail > 0 && dark > 0.4 && near) { m4.set(0, 0, S.zR - 0.7).applyQuaternion(root.quaternion).add(p); pool(F.pools, '#ff1c10', m4.x, ground + 0.012, m4.z, 1.25, 1.1, a, 0, (0.05 + 0.17 * st.brake) * dark, 0, 0); }
  }

  // traffic: one call for all cars of a kind; set(i, x, y, z, a, colour, {brake, lights, pitch})
  function fleet(id, max) {
    const S = shapeOf(id), look = lookOf({ car: id }), d = draw(S, look, 2, false), g = d.P.bags.part.geometry(), mat = Materials.part(true); mat.userData.u.uHeadCol.value.set(S.lamp);
    const pa = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3), gl = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('iPaint', pa); g.setAttribute('iGlow', gl);
    const mesh = new THREE.InstancedMesh(g, mat, max); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.customDepthMaterial = Materials.shared('depth.many', () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));      // its own: one shared with single things is looked up again at each change
    return { mesh, shape: S, lamps: d.lamps, triangles: d.P.bags.part.triangles, version: Materials.version,
      set(i, x, y, z, a, color, { brake = 0, lights = 0, pitch = 0, roll = 0 } = {}) { Light.turned(mesh.instanceMatrix.array, i * 16, x, y, z, 1, 1, 1, -pitch, a, roll); const c = Light.ink(color); pa.setXYZ(i, c.r, c.g, c.b); gl.setXYZ(i, lights, lights > 0 ? 1 : 0, brake); },
      // the same lights as Car3D.shine, for a car of the fleet
      shine(F, x, y, z, a, { brake = 0, lights = 0 } = {}) {
        pool(F.shadows, null, x, y + 0.02, z, S.W * 0.66, S.L * 0.58, a, 1, 0.8, 0, 0); const s = Math.sin(a), k = Math.cos(a), dark = 1 - (Light.now ? Light.now.day : 0) * 0.75;
        for (let q = 0; q < 2; q++) { const list = q ? d.lamps.rear : d.lamps.front, zz = q ? -1 : 1, power = (q ? lights * 0.5 + brake * 0.8 : lights) * dark; if (power > 0) for (let i = 0; i < list.length; i++) for (let e = 1; e > -2; e -= 2) { const l = list[i]; G[0] = x + l[0] * e * k + l[2] * s; G[1] = y + l[1]; G[2] = z - l[0] * e * s + l[2] * k; G[3] = q ? (brake ? 0.7 : 0.42) : 0.8; G[4] = 0; G[5] = power; G[6] = s * zz; G[7] = 0; G[8] = k * zz; G[9] = y; F.glows.put(q ? '#ff1a10' : S.lamp); } }
        if (lights > 0 && dark > 0.3) pool(F.pools, S.lamp, x + s * (S.zF + 5.5), y + 0.03, z + k * (S.zF + 5.5), 3.8, 5.8, a, 2, lights * dark * 0.16, 0, 0);
      },
      end(n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = pa.needsUpdate = gl.needsUpdate = true; }, dispose() { g.dispose(); mat.dispose(); mesh.dispose(); if (mesh.parent) mesh.parent.remove(mesh); } };
  }
  // drops surfaces nobody uses, e.g. after an hour in the garage
  function tidy() { for (const k in shells) if (shells[k].users <= 0 && !shells[k].keep) { Object.values(shells[k].g).forEach((g) => g.dispose()); delete shells[k]; } }

  return { make, dispose, shine, fleet, tidy, draw, lookOf, shapeOf, wheelGeo };
})();
