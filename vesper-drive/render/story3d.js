'use strict';
// Vesper Drive — what the story puts into the city: each leader's car beside the gate of his district, a string of lanterns with pennants in the
// colour of the player's car over a gate that is won, the people with lamps along the Last Lap, and the morning on Heron Quay for the ending.
//   StoryView.frame(world, save, dt) before every Scene.frame · StoryView.parked(world, save) sets world.parked (sim/world.js), so the cars are solid
//   StoryView.quay(world, save) → the stage of the ending: { shot(name, u) places the camera, step(dt), dispose() }
// It only adds to Scene.three; what is far away is not drawn, another quality builds everything again. Used by game.js and ui/film.js.

const StoryView = (() => {
  const FAR = 260, CROWD_FAR = 230, SKIN = ['#f0c9a4', '#d9a679', '#a9714a', '#7a4d33', '#f4d7bd'], CLOTH = ['#c8553d', '#3f7cac', '#e0a63a', '#5a8f5c', '#8a5a9e', '#d9d4c7', '#2f3e5c', '#b8506e'], LAMP = '#ffc46b';
  let version = -1, gates = [], crowd = null, crowdOf = null, look = '';
  const scene = () => (typeof Scene !== 'undefined' && Scene.three && !Scene.lost ? Scene.three : null);

  // ---------- small shapes: many solids of one colour each in one surface ----------
  class Pile {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(g, color, x = 0, y = 0, z = 0, ry = 0, rx = 0) {
      const q = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z), c = new THREE.Color(color); q.applyMatrix4(m);
      this.p.push(...q.attributes.position.array); this.n.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) this.c.push(c.r, c.g, c.b); q.dispose(); if (q !== g) g.dispose(); return this;
    }
    box(w, h, d, color, x, y, z, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry); }
    tube(r0, r1, h, color, x, y, z, k = 8) { return this.add(new THREE.CylinderGeometry(r1, r0, h, k), color, x, y + h / 2, z); }
    ball(r, color, x, y, z) { return this.add(new THREE.SphereGeometry(r, 8, 6), color, x, y, z); }
    geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
    mesh() { const m = new THREE.Mesh(this.geometry(), Materials.shared('story', () => Materials.make({ vertex: true, rough: 0.85 }))); m.castShadow = true; m.receiveShadow = true; return m; }
  }
  const bright = (color) => new THREE.MeshBasicMaterial({ color });
  // a person of simple shapes, 1.7 m: coat, legs, head, hair; arm up with a lamp when `wave`
  function person(p, x, y, z, a, { coat, hair = '#3a2c22', skin = SKIN[0], tall = 1, hat = null }) {
    const s = Math.sin(a), c = Math.cos(a), at = (sx, sz) => [x + c * sx + s * sz, z - s * sx + c * sz], h = tall;
    for (const e of [-0.1, 0.1]) { const q = at(e, 0); p.tube(0.075, 0.085, 0.78 * h, '#2a3040', q[0], y, q[1], 6); }
    p.tube(0.25, 0.17, 0.72 * h, coat, x, y + 0.7 * h, z, 8); p.ball(0.135, skin, x, y + 1.56 * h, z); const b = at(0, -0.035); p.ball(0.142, hair, b[0], y + 1.6 * h, b[1]);
    for (const e of [-1, 1]) { const q = at(e * 0.25, 0.05); p.tube(0.05, 0.06, 0.6 * h, coat, q[0], y + 0.78 * h, q[1], 6); }
    if (hat) p.tube(0.17, 0.15, 0.12, hat, x, y + 1.68 * h, z, 10);
  }
  const drop = (o) => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.isInstancedMesh && m.dispose) m.dispose(); if (m.geometry) m.geometry.dispose(); if (m.material && m.material.isMeshBasicMaterial) m.material.dispose(); }); };

  // ---------- the gates ----------
  // where the leader of a district parks: beside the ring of its gate, off the road
  function spot(city, district, side = 1) {
    const g = city.places.find((p) => p.type === 'race' && p.id === 'race-' + district), s = side * 11, d = -4; if (!g) return null;
    const x = g.x + Math.cos(g.a) * s + Math.sin(g.a) * d, z = g.z - Math.sin(g.a) * s + Math.cos(g.a) * d; return { x, z, y: City.ground(city, x, z, g.y + 1).y, a: g.a - side * 0.45, gate: g };
  }
  const buildOf = (save, id) => Board.build(Board.row(save.board, id));
  // the leaders who wait at the open gates, and Noor beside Iris when only she is left
  let set = '', setOf = null;
  function parked(world, save) {
    const key = Career.open(save).join() + '/' + Career.leaders(save); if (key === set && world === setOf) return; set = key; setOf = world; const list = []; for (const d of Career.open(save)) { const at = spot(world.city, d); if (at) list.push([DISTRICTS[d].leader, at]); }
    if (Career.leaders(save) >= LEADER_IDS.length) { const at = spot(world.city, 'glass', -1); if (at) list.push([CHAMPION.id, at]); }
    world.parked = list.map(([id, at]) => Object.assign(World.park(buildOf(save, id), at), { who: id }));
  }
  // two poles over the gate, a rope between them, lanterns and pennants
  function garland(city, district, color) {
    const g = city.places.find((p) => p.id === 'race-' + district), G = new THREE.Group(), p = new Pile(), W = 9, H = 6.4, n = 13, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), bright(LAMP), n), m = new THREE.Matrix4(); let k = 0;
    for (const z of [-3.4]) { for (const e of [-1, 1]) { p.tube(0.09, 0.07, H, '#3a424c', e * W, 0, z); p.ball(0.16, color, e * W, H + 0.1, z); }
      for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -W + 2 * W * u, y = H - 1.5 * Math.sin(u * Math.PI); bulbs.setMatrixAt(k++, m.makeTranslation(x, y - 0.32, z)); if (i < n - 1) { const x1 = x + 2 * W / (n - 1), y1 = H - 1.5 * Math.sin((i + 1) / (n - 1) * Math.PI), l = Math.hypot(x1 - x, y1 - y); p.add(new THREE.BoxGeometry(l, 0.03, 0.03).rotateZ(Math.atan2(y1 - y, x1 - x)), '#20262e', (x + x1) / 2, (y + y1) / 2, z);
        const f = new THREE.BufferGeometry(), X = (x + x1) / 2, Y = (y + y1) / 2; f.setAttribute('position', new THREE.Float32BufferAttribute([-0.32, 0, 0, 0.32, 0, 0, 0, -0.8, 0, 0.32, 0, 0, -0.32, 0, 0, 0, -0.8, 0], 3)); f.computeVertexNormals(); p.add(f, i % 2 ? color : '#f4efe2', X, Y - 0.03, z); } } }
    G.add(p.mesh(), bulbs); G.position.set(g.x, g.y, g.z); G.rotation.y = g.a; G.userData.at = g; return G;
  }
  function clearGates() { for (const q of gates) { if (q.car) Car3D.dispose(q.car); drop(q.rope); } gates = []; }

  // ---------- the people along the Last Lap ----------
  function people(city, race) {
    const R = Materials.rng(4711), G = new THREE.Group(), body = new Pile(), clusters = [], L = race.goal - race.line; person(body, 0, 0, 0, 0, { coat: '#ffffff', hair: '#4a3a2e' });
    const shape = body.geometry(); G.userData.shape = shape;
    for (let k = 0; k < 24; k++) {
      const s0 = k === 0 ? race.line + 6 : k === 23 ? race.goal - 24 : race.line + L * (k + R() * 0.5) / 24, at = [];
      for (let i = 0; i < 26; i++) {
        const s = s0 + (R() - 0.3) * 60, e = i % 2 ? 1 : -1, c = Race.at(race, s, 0), q = Race.at(race, s, e * (c.w / 2 + 1.8 + R() * 2.6)), y = City.ground(city, q.x, q.z, c.y + 1); if (Math.abs(y.y - c.y) > 1.6 || y.water > 0.1 || y.road >= 0 || City.hits(city, q.x, q.z, y.y + 0.5, 0.35, [])) continue;
        at.push([q.x, y.y, q.z, Math.atan2(c.x - q.x, c.z - q.z), 0.86 + R() * 0.2, R()]);
      }
      if (!at.length) continue; const M = new THREE.InstancedMesh(shape, Materials.shared('story', () => Materials.make({ vertex: true, rough: 0.85 })), at.length), B = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5), bright(LAMP), at.length), m = new THREE.Matrix4(), c = new THREE.Color();
      at.forEach((a, i) => { m.makeRotationY(a[3]).scale(new THREE.Vector3(a[4], a[4], a[4])).setPosition(a[0], a[1], a[2]); M.setMatrixAt(i, m); M.setColorAt(i, c.set(CLOTH[a[5] * CLOTH.length | 0])); m.makeTranslation(a[0] + Math.sin(a[3]) * 0.35, a[1] + 1.25, a[2] + Math.cos(a[3]) * 0.35); B.setMatrixAt(i, m); });
      const mid = at[at.length >> 1], q = new THREE.Group(); M.frustumCulled = B.frustumCulled = false; q.add(M, B); q.visible = false; q.userData.mid = mid; q.userData.at = at; clusters.push(q); G.add(q);
    }
    G.userData.clusters = clusters; return G;
  }

  // ---------- every frame ----------
  function frame(world, save, dt) {
    const S = scene(); if (!S || !world || !save.board) return; const paint = Career.car(save).look.paint.a, key = save.story.leaders.join() + '/' + paint + '/' + (world.parked || []).map((c) => c.who).join();
    if (version !== Materials.version || key !== look) {
      clearGates(); drop(crowd); crowd = crowdOf = null; version = Materials.version; look = key;
      for (const c of world.parked || []) gates.push({ who: c.who, at: c.home, sim: c, car: null, rope: null });
      for (const d of DISTRICT_IDS) if (save.story.leaders.includes(DISTRICTS[d].leader)) { const rope = garland(world.city, d, paint); S.add(rope); gates.push({ at: rope.userData.at, rope }); }
    }
    const e = Camera.eye.position, race = world.race;
    for (const q of gates) {
      const near = Math.hypot(q.at.x - e.x, q.at.z - e.z) < FAR; if (q.rope) { q.rope.visible = near; continue; }
      if (near && !race && !q.car) { q.car = Car3D.make(q.sim.build, { detail: 1 }); S.add(q.car); q.car.userData.update({ x: q.at.x, y: q.at.y, z: q.at.z, a: q.at.a, pitch: 0, roll: 0 }, { lights: 1 }); } else if ((!near || race) && q.car) { Car3D.dispose(q.car); q.car = null; }
    }
    const lap = race && race.id === 'last-lap' ? race : null; if (lap !== crowdOf) { drop(crowd); crowd = null; crowdOf = lap; if (lap) { crowd = people(world.city, lap); S.add(crowd); } }
    if (crowd) for (const q of crowd.userData.clusters) { q.visible = Math.hypot(q.userData.mid[0] - e.x, q.userData.mid[2] - e.z) < CROWD_FAR; }
  }

  // ---------- the morning on Heron Quay ----------
  function quay(world, save) {
    const S = scene(); if (!S) return null; const city = world.city, g = city.places.find((p) => p.id === city.garage), sn = Math.sin(g.a), cs = Math.cos(g.a), G = new THREE.Group(), cars = [], R = Materials.rng(99);
    const at = (s, d) => { const x = g.x + cs * s + sn * d, z = g.z - sn * s + cs * d; return { x, z, y: City.ground(city, x, z, g.y + 1).y }; };
    const p = new Pile(), stand = (s, d, a, o) => { const q = at(s, d); person(p, q.x, q.y, q.z, g.a + a, o); }, park = (build, s, d, a, full) => { const q = at(s, d), c = Car3D.make(build, { detail: full ? 0 : 1, driver: false }); S.add(c); c.userData.update({ x: q.x, y: q.y, z: q.z, a: g.a + a, pitch: 0, roll: 0 }, { lights: 1 }); cars.push(c); return c; };
    // the winner's car before the open door, the seven others on the grass by the river, their drivers beside them
    park(Career.car(save), 0, 1.5, 0, true); const hal = save.cars.find((b) => b.car === 'halcyon'); if (hal && Career.car(save) !== hal) park(hal, -8, 1, 0.3, true);
    const row = [['tomas-quill', -17], ['juno-kask', -9.5], ['iris-vane', -2], ['berta-flint', 5.5], ['elio-marsh', 13], ['sunny-rask', 20.5], ['noor-adair', 29]], spots = {};
    row.forEach(([id, s], i) => { const d = 31 + Math.abs(i - 2.5) * 0.9; park(buildOf(save, id), s, d, Math.PI + (i - 3) * 0.05); spots[id] = [s, d]; stand(s + 2.3, d - 1.2, Math.PI, { coat: PEOPLE[id.split('-')[0]].color, hair: ['#8a8580', '#2c211c', '#d9c08a', '#a5402c', '#5a4632', '#e8c65a', '#20222e'][i], skin: SKIN[[0, 2, 4, 0, 1, 3, 2][i]], tall: id === 'berta-flint' ? 1.08 : 1, hat: id === 'tomas-quill' ? '#2f4a7a' : null }); });
    stand(2.6, 2.6, 0.25, { coat: PEOPLE.mira.color, hair: '#7a3b22', skin: SKIN[1], tall: 0.94 }); stand(3.8, 3.4, 0.4, { coat: PEOPLE.pelle.color, hair: '#c9c4bc', skin: SKIN[0], hat: '#4a3a66' });
    // bread, jam and folding chairs between the road and the river, between the places the camera looks from
    const TABLES = [[-21, 26], [-5.6, 26], [9.3, 26]];
    for (const [s, d] of TABLES) { const q = at(s, d); p.box(2.6, 0.06, 0.9, '#c79a62', q.x, q.y + 0.72, q.z, g.a); for (const e of [-1.1, 1.1]) { const w = at(s + e, d); p.box(0.07, 0.72, 0.7, '#5b6068', w.x, w.y, w.z, g.a); } for (let i = 0; i < 6; i++) { const w = at(s - 1 + i * 0.4, d + (i % 2 ? 0.2 : -0.18)); if (i % 3 === 0) p.box(0.34, 0.14, 0.16, '#d99a4a', w.x, q.y + 0.78, w.z, g.a + i); else p.tube(0.07, 0.07, 0.16, i % 3 === 1 ? '#a82f3c' : '#f2efe4', w.x, q.y + 0.78, w.z); } for (const e of [-1.9, 1.9]) { const w = at(s + e, d - 0.4); p.box(0.5, 0.05, 0.5, '#3f7cac', w.x, w.y + 0.45, w.z, g.a); p.box(0.5, 0.5, 0.05, '#3f7cac', w.x, w.y + 0.5, w.z, g.a); p.box(0.4, 0.45, 0.06, '#5b6068', w.x, w.y, w.z, g.a); } }
    for (let i = 0; i < 60; i++) { const near = i % 4 === 0, s = near ? TABLES[(i >> 2) % 3][0] - 2.4 + R() * 4.8 : -28 + R() * 66, d = near ? 27 + R() * 0.8 : 37 + R() * 8; stand(s, d, near ? R() * 6.28 : Math.PI + R() - 0.5, { coat: CLOTH[R() * CLOTH.length | 0], hair: ['#2c211c', '#8a6a42', '#d9c08a', '#a59f98'][R() * 4 | 0], skin: SKIN[R() * SKIN.length | 0], tall: R() < 0.25 ? 0.66 : 0.92 + R() * 0.14 }); }
    G.add(p.mesh());
    // the lamps of the night, still burning, on a rope along the quay
    const n = 30, rope = new Pile(), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), bright(LAMP), n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const s = -28 + i * 2.1, q = at(s, 21.4), y = q.y + 3.6 - 0.7 * Math.sin((i % 6) / 6 * Math.PI); bulbs.setMatrixAt(i, m.makeTranslation(q.x, y, q.z)); if (i % 6 === 0) rope.tube(0.06, 0.05, 3.7, '#3a424c', q.x, q.y, q.z); if (i < n - 1) { const w = at(s + 2.1, 21.4), y1 = q.y + 3.6 - 0.7 * Math.sin(((i + 1) % 6) / 6 * Math.PI), l = Math.hypot(w.x - q.x, w.z - q.z, y1 - y); rope.add(new THREE.BoxGeometry(0.03, 0.03, l), '#20262e', (q.x + w.x) / 2, (y + y1) / 2 + 0.16, (q.z + w.z) / 2, Math.atan2(w.x - q.x, w.z - q.z), -Math.asin((y1 - y) / l)); } } bulbs.frustumCulled = false; G.add(rope.mesh(), bulbs);
    // the Little Otter comes up the river
    const F = new Pile(); F.box(5.6, 1.7, 17, '#f4efe2', 0, -0.4, 0); F.box(5.8, 0.35, 17.4, '#c8553d', 0, 0.2, 0); F.add(new THREE.CylinderGeometry(2.8, 2.8, 1.7, 14, 1, false, -Math.PI / 2, Math.PI), '#f4efe2', 0, 0.45, 8.4); F.box(4.4, 2, 9, '#fbf8f0', 0, 1.3, -1.6); F.box(4.8, 0.2, 9.6, '#3f7cac', 0, 3.3, -1.6); F.box(2.6, 1.7, 2.6, '#fbf8f0', 0, 3.5, 1.2); F.box(3, 0.16, 3, '#3f7cac', 0, 5.2, 1.2); F.tube(0.5, 0.44, 2.2, '#c8553d', 0, 3.5, -3.4, 12); F.tube(0.52, 0.52, 0.4, '#20262e', 0, 5.3, -3.4, 12); for (let i = 0; i < 5; i++) person(F, -2.2 + (i % 2) * 4.3, 1.3, 4 + i * 0.9, i, { coat: CLOTH[i], skin: SKIN[i] });
    const ferry = new THREE.Group(), panes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.8, 0.9), bright('#ffe2a0'), 12); for (let i = 0; i < 12; i++) panes.setMatrixAt(i, m.makeTranslation(i % 2 ? 2.24 : -2.24, 2.5, -5.3 + (i >> 1) * 1.45)); ferry.add(F.mesh(), panes); for (const e of [-0.7, 0.7]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bright('#fff6d8')); l.position.set(e, 4.7, 2.6); ferry.add(l); } G.add(ferry); S.add(G);
    let t = 0; const eye = (a, b, u, fov) => { const k = Utils.smooth(u), A = at(a[0], a[1]), B = at(b[0], b[1]), mix = (x, y) => x + (y - x) * k; Camera.look(mix(A.x, B.x), g.y + mix(a[2], b[2]), mix(A.z, B.z), ...fov); };
    const to = (s, d, h) => { const q = at(s, d); return [q.x, g.y + h, q.z]; }, pair = (a, b, u) => { const s = (spots[a][0] + spots[b][0]) / 2, d = spots[a][1]; eye([s - 5, 22.6, 1.9], [s + 4, 23.4, 1.6], u, [...to(s + 0.8, d, 0.5), 44]); };
    // u = 0…1 of the time of a shot
    const SHOTS = {
      quay: (u) => eye([-30, 6, 9], [-16, 14, 4.2], u, [...to(8, 40, 1), 52]), ferry: (u) => { const f = ferry.position; Camera.look(...at2(-2 - u * 5, 66, 3.4), f.x - 9, f.y + 3.4, f.z, 40); },
      old: (u) => pair('tomas-quill', 'juno-kask', u), glass: (u) => pair('iris-vane', 'berta-flint', u), hills: (u) => pair('elio-marsh', 'sunny-rask', u),
      noor: (u) => { const [s, d] = spots['noor-adair']; eye([s - 7, d - 7, 1.4], [s - 3, d - 7.5, 1.7], u, [...to(s + 1.2, d, 0.9), 40]); }, mira: (u) => eye([7, 10, 1.5], [3.6, 9, 1.7], u, [...to(1.8, 0, 1.1), 44]), door: (u) => eye([-3, 13, 1.6], [-1, 27, 6.5], u, [...to(0, 0, 1.6), 48]), end: (u) => eye([12, -2, 5.5], [11, -14, 15], u, [...to(8, 60, 0), 54])
    };
    const at2 = (s, d, h) => { const q = at(s, d); return [q.x, Math.max(g.y, q.y) + h, q.z]; };
    function step(dt) { t += dt; const a = at(-46 + Math.min(80, t * 1.4), 104), o = at(0, 104), b = at(10, 104); ferry.position.set(a.x, 0.25 + Math.sin(t * 1.3) * 0.06, a.z); ferry.rotation.set(0, Math.atan2(b.x - o.x, b.z - o.z), Math.sin(t * 0.9) * 0.015); }
    step(0.01);
    return { step, shot(name, u) { (SHOTS[name] || SHOTS.quay)(Utils.clamp(u, 0, 1)); }, shots: Object.keys(SHOTS), dispose() { cars.forEach((c) => Car3D.dispose(c)); drop(G); } };
  }
  return { frame, parked, quay, spot, get gates() { return gates; }, get crowd() { return crowd; } };
})();
