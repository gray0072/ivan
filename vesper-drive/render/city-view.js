'use strict';
// The city on the screen. CityView.build(city, focus) → Promise: textures, the far city, landmarks and the streets round the focus, in slices of
// at most VIEW.city.slice ms (it may be called without waiting: update() goes on with the work). CityView.update(eye, world, dt, view) every
// frame: brings streets in and out, sets light, tide, power cuts, trees, signals, race things and effects. CityView.ready, .stats, .dispose().
//
// Cells of 512 m (four chunks of 256 m): near ones have full streets and houses (ground, solid, and the detail that is only shown close by),
// all others one simple picture of ground and houses. The light of the lamps lies in one repeating map, a tile per chunk (render/city-mat.js).

const CityView = (() => {
  const C = 256, CELL = 512, HALF = CityMat.SIDE / C / 2; let city = null, scene = null, group = null, ready = false, job = null, wait = [], version = -1, chunks = new Map(), cells = new Map(), fresh = [], dirty = new Map(), stats = {};
  let sky = null, water = null, marks = [], turn = null, signals = null, lanterns = null, race = null, trees = null, street = null, neon = null, dark = null, treeAt = null, neonFor = -1, near = 0, building = null, tilesAt = '', done = 0;
  const key = (x, z) => x * 1000 + z, L = (k) => VIEW.city[k][Materials.level], nowMs = () => performance.now();

  // ---------- one chunk ----------
  function chunk(x, z) { const k = key(x, z); let c = chunks.get(k); if (!c) chunks.set(k, c = { x, z, blocks: [], props: [], trees: [], lights: [], glows: [], own: [], ownGlows: [], tile: false }); return c; }
  const at = (x, z) => chunk(Math.floor(x / C), Math.floor(z / C));
  // what light asks for: into the lists of the chunk it lies in
  function lamps(own) {
    return { pool(x, z, r, colour, p, when) { const c = CityPen.rgb(colour); at(x, z)[own ? 'own' : 'lights'].push({ x, z, r, c: [c[0] / 255, c[1] / 255, c[2] / 255], p, when, d: City.districtAt(city, x, z) }); }, glow(x, y, z, colour, size, { when = 0, power = 1, dir = null, ground } = {}) { at(x, z)[own ? 'ownGlows' : 'glows'].push({ x, y, z, colour, size, when, power, dir, ground: ground === undefined ? City.terrain(city, x, z) : ground, d: City.districtAt(city, x, z) }); } };
  }
  const nothing = { pool() {}, glow() {} }, mute = new Proxy({}, { get: (t, k) => (k === 'n' ? 0 : () => mute) });

  // bushes on the open grass of the hills, in groups: low crowns that hold no car, so the sim need not know them
  function* wild() {
    const S = city.size, D = VIEW.city.bushes, h = CityHouses.hash, rows = Math.ceil((S.z1 - S.z0) / D); for (let j = 0; j < rows; j++) { if (j % 24 === 23) yield 'bushes'; for (let i = 0; S.x0 + i * D < S.x1; i++) { const n = j * 977 + i, x = S.x0 + (i + h(n, 21)) * D, z = S.z0 + (j + h(n, 22)) * D; if (CityRoads.noise(x / 75, z / 75, 5) < 0.50 || City.districtAt(city, x, z) !== 'hills' || CityGround.surface(x, z) !== 'grass' || City.lotAt(city, x, z) >= 0) continue; const y = City.terrain(city, x, z); if (y < 2 || CityGround.covered(x, y, z, -1, 5)) continue; const s = 0.26 + 0.2 * h(n, 23); at(x, z).trees.push(1, x, y - 2.5 * s, z, h(n, 24) * 6.28, s, 0.62 + 0.3 * h(n, 25)); } }
  }
  function* sort() {
    const S = city.size, fix = lamps(false); for (const b of city.blocks) at(b.x, b.z).blocks.push(b); city.props.forEach((p, i) => { const c = at(p.x, p.z); if (CityProps.isTree(p.type)) CityProps.treeRow(c.trees, p, i); else if (p.type !== 'signal') { c.props.push(p, i); if (p.type === 'lamp') CityProps.draw(p, i, mute, mute, fix, city); } }); yield 'sorted'; yield* wild(); chunks.forEach((c) => { c.trees = Float32Array.from(c.trees); }); const m = city.landmarks.find((q) => q.type === 'cathedral'); if (m) CityMat.U.uStar.value.set(m.x, m.z + 82);
    for (let z = Math.floor(S.z0 / CELL); z * CELL < S.z1; z++) for (let x = Math.floor(S.x0 / CELL); x * CELL < S.x1; x++) cells.set(key(x, z), { x, z, far: [], near: null, state: 0 });
  }
  const mesh = (pen, name) => { const g = pen.geometry(); if (!g) return null; g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, CityMat.get(name)); m.matrixAutoUpdate = false; m.userData.triangles = pen.triangles; return m; };
  // bring a new mesh to the card without drawing it: nothing waits when it is first seen
  function send(m) { m.userData.draw = m.geometry.drawRange.count; m.geometry.setDrawRange(0, 0); m.frustumCulled = false; group.add(m); }
  function sent(m) { m.geometry.setDrawRange(0, Infinity); m.frustumCulled = true; }
  const drop = (m) => { if (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); } };

  function* farCell(c) {
    const G = new CityPen(true, 4096), S = new CityPen(false, 4096); for (let i = 0; i < 4; i++) { const x = c.x * 2 + (i & 1), z = c.z * 2 + (i >> 1), k = chunks.get(key(x, z)); CityGround.far(x, z, G); if (k) for (const b of k.blocks) CityHouses.box(b, S); yield; } c.far = [mesh(G, 'ground'), mesh(S, 'solid')].filter(Boolean); for (const m of c.far) group.add(m);
  }
  function* nearCell(c) {
    const list = []; for (let i = 0; i < 4; i++) {
      const x = c.x * 2 + (i & 1), z = c.z * 2 + (i >> 1), k = chunk(x, z), G = new CityPen(true, 8192), S = new CityPen(false, 16384), D = new CityPen(false, 16384), out = lamps(true); k.own = []; k.ownGlows = []; yield* CityGround.chunk(x, z, { G, S, D }); yield; let n = 0; for (const b of k.blocks) { CityHouses.draw(b, S, D, out); if (++n % 3 === 0) yield; } for (let q = 0; q < k.props.length; q += 2) { const p = k.props[q]; CityProps.draw(p, k.props[q + 1], D, S, p.type === 'lamp' ? nothing : out, city); if (q % 24 === 22) yield; } yield;
      for (const [pen, name, kind] of [[G, 'ground', 'g'], [S, 'solid', 's'], [D, 'solid', 'd']]) { const m = mesh(pen, name); yield; if (!m) continue; m.userData.kind = kind; m.castShadow = kind !== 'g' && !!Materials.cfg().shadow; if (kind === 'd') m.userData.mid = [(x + 0.5) * C, (z + 0.5) * C]; list.push(m); send(m); yield 'sent'; }
      k.live = true; touch(x, z);
    } return list;
  }
  // the tiles that a changed chunk shines into
  function touch(x, z) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) dirty.set(key(x + i, z + j), [x + i, z + j]); }

  // ---------- light ----------
  function tile(x, z) {
    const all = [], x0 = x * C, z0 = z * C; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = chunks.get(key(x + i, z + j)); if (c) for (const list of [c.lights, c.live ? c.own : null]) if (list) for (const l of list) if (l.d !== dark && l.x + l.r > x0 && l.x - l.r < x0 + C && l.z + l.r > z0 && l.z - l.r < z0 + C) all.push(l); } CityMat.putTile(Scene.renderer, x, z, C, CityMat.tile(x, z, C, all));
  }
  // the 8 x 8 tiles round the eye; one or two a frame, the nearest first
  function light(eye, budget) {
    const cx = Math.round(eye.x / C), cz = Math.round(eye.z / C), k = cx + ',' + cz; if (k !== tilesAt) { tilesAt = k; for (const t of tiles.keys()) { const [x, z] = tiles.get(t); if (x < cx - HALF || x >= cx + HALF || z < cz - HALF || z >= cz + HALF) tiles.delete(t); } for (let z = cz - HALF; z < cz + HALF; z++) for (let x = cx - HALF; x < cx + HALF; x++) if (!tiles.has(key(x, z))) dirty.set(key(x, z), [x, z]); }
    const t0 = nowMs(); while (dirty.size && nowMs() - t0 < budget) { let best = null, bd = 1e9; for (const [q, [x, z]] of dirty) { if (x < cx - HALF || x >= cx + HALF || z < cz - HALF || z >= cz + HALF) { dirty.delete(q); continue; } const d = Math.hypot((x + 0.5) * C - eye.x, (z + 0.5) * C - eye.z); if (d < bd) { bd = d; best = q; } } if (best === null) break; const [x, z] = dirty.get(best); dirty.delete(best); tiles.set(best, [x, z]); tile(x, z); }
  }
  const tiles = new Map();
  function put(F, g) { F.add(g.x, g.y, g.z, g.colour, g.size, { when: g.d === dark ? 3 : g.when, power: g.power, dir: g.dir, ground: g.ground }); }
  function streetLamps() { street.begin(); chunks.forEach((c) => { for (const g of c.glows) put(street, g); }); street.end(); }
  function neonLamps(eye) { neon.begin(); const r = L('near') + 200; chunks.forEach((c) => { if (c.live && Math.abs((c.x + 0.5) * C - eye.x) < r && Math.abs((c.z + 0.5) * C - eye.z) < r) for (const g of c.ownGlows) put(neon, g); }); neon.end(); }

  // ---------- building ----------
  function* make(focus) {
    const t0 = nowMs(); version = Materials.version; scene = Scene.three; group = new THREE.Group(); group.name = 'city'; scene.add(group); CityTex.plan([...new Set(city.roads.map((r) => r.name))]); yield* CityTex.paint(Scene.renderer); stats.paint = nowMs() - t0; CityMat.initLights(); CityMat.land(city.terrain); yield; CityGround.prepare(city, C); yield 'prepared'; yield* sort(); yield; stats.sorted = nowMs() - t0;
    let part = 0; for (const c of cells.values()) { yield* farCell(c); done = 0.45 + 0.15 * ++part / cells.size; } stats.far = nowMs() - t0; water = CityGround.water(); group.add(water.sea, water.still); yield; const b = CityGround.beyond(); let r; while (!(r = b.next()).done) yield; sky = r.value; group.add(sky); yield;
    marks = CityMarks.landmarks(city, () => lamps(false)); marks.forEach((m) => group.add(m)); yield; const w = city.landmarks.find((m) => m.type === 'wheel'); if (w) { turn = CityMarks.wheel(w); group.add(turn); } signals = new CityMarks.Signals(group, city); yield; lanterns = new CityMarks.Lanterns(group, city); race = new CityMarks.RaceThings(group); yield; trees = new CityProps.Trees(group, [L('treesNear'), L('treesFar')]); yield;
    for (const id of TRAFFIC_IDS) { const g = Car3D.make({ car: id, look: {} }, { detail: 1 }); g.userData.shell.keep = true; Car3D.dispose(g); yield; }      // full bodies for the cars right before the eye, ready before they are needed
    let n = 0; chunks.forEach((c) => { n += c.glows.length; }); street = new Light.LampField(n + 8, { gain: 0.17 }); streetLamps(); neon = new Light.LampField(VIEW.city.neon, { gain: 0.30 }); group.add(street.group, neon.group); Effects.init(group); yield; stats.marks = nowMs() - t0; tilesAt = ''; tiles.clear(); dirty.clear();
    if (focus) { const list = [...cells.values()].filter((c) => gap(c, focus) < L('first')).sort((a, d) => gap(a, focus) - gap(d, focus)); done = 0.75; part = 0; for (const c of list) { c.near = yield* nearCell(c); done = 0.75 + 0.25 * ++part / list.length; c.state = 2; near++; show(c); } } stats.ms = nowMs() - t0; ready = true;
  }
  const gap = (c, e) => { const x0 = c.x * CELL - e.x, z0 = c.z * CELL - e.z, x = x0 > 0 ? x0 : x0 < -CELL ? -CELL - x0 : 0, z = z0 > 0 ? z0 : z0 < -CELL ? -CELL - z0 : 0; return Math.sqrt(x * x + z * z); };
  function show(c) { for (const m of c.near) { sent(m); } for (const m of c.far) m.visible = false; }
  function hide(c) { c.near.forEach(drop); c.near = null; c.state = 0; near--; for (const m of c.far) m.visible = true; for (let i = 0; i < 4; i++) { const k = chunks.get(key(c.x * 2 + (i & 1), c.z * 2 + (i >> 1))); if (k) { k.live = false; k.own = []; k.ownGlows = []; } } neonFor = -1; }
  // one slice of the first building; true when all is done
  function slice(ms) { const t0 = nowMs(); let steps = 0; while (building) { const s0 = nowMs(), r = building.next(), d = nowMs() - s0; steps++; if (d > 20) (stats.slow || (stats.slow = [])).push((r.value || '?') + ' ' + Math.round(d)); if (d > (stats.worst || 0)) { stats.worst = d; stats.worstAt = stats.marks ? 'streets' : stats.far ? 'marks' : stats.sorted ? 'far' : stats.paint ? 'ground' : 'paint'; } if (r.done) { building = null; for (const f of wait) f(stats); wait = []; } else if (nowMs() - t0 > ms) break; } stats.slices = (stats.slices || 0) + 1; return !building; }
  function build(c, focus = null) {
    if (ready && c === city && version === Materials.version) return Promise.resolve(stats); if (building && c === city) return new Promise((f) => wait.push(f)); dispose(); city = c; stats = {}; done = 0; building = make(focus || c.garage || null); const p = new Promise((f) => wait.push(f)), go = () => { if (building && !slice(VIEW.city.slice)) setTimeout(go, 0); }; go(); return p;
  }
  function dispose() {
    building = job = null; if (!group) { chunks.clear(); cells.clear(); return; } for (const k of [signals, lanterns, trees]) if (k) k.dispose(); if (race) race.clear(); for (const f of [street, neon]) if (f) f.dispose(); Effects.dispose(); group.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); scene.remove(group); group = null; signals = lanterns = trees = race = street = neon = turn = water = sky = null; marks = []; chunks.clear(); cells.clear(); dirty.clear(); tiles.clear(); near = 0; ready = false; treeAt = null; neonFor = -1; dark = null; tilesAt = '';
  }

  // the same city at another quality
  function again(eye) { if (!city || !group || version === Materials.version) return; const c = city; dispose(); build(c, eye); }

  // ---------- every frame ----------
  // which cell next: the nearest that is not there, those ahead of the car first; far ones go
  function stream(eye, me, budget) {
    const r = L('near'), ax = me ? me.vx * 2.2 : 0, az = me ? me.vz * 2.2 : 0, ahead = { x: eye.x + ax, z: eye.z + az };
    if (!job) { let best = null, bd = 1e9; for (const c of cells.values()) { const d = Math.min(gap(c, eye), gap(c, ahead) + 20); if (c.state === 0 && d < r && d < bd) { bd = d; best = c; } else if (c.state === 2 && d > r + 160) { hide(c); break; } } if (best) { best.state = 1; job = { c: best, run: nearCell(best), left: 0 }; } }
    if (!job) return; const t0 = nowMs(), hurry = gap(job.c, eye) < 60, ms = hurry ? VIEW.city.hurry : budget; while (nowMs() - t0 < ms) { const r2 = job.run.next(); if (r2.done) { job.c.near = r2.value; job.c.state = 2; near++; show(job.c); job = null; neonFor = -1; break; } if (r2.value === 'sent' && !hurry) break; } stats.stream = Math.max(stats.stream || 0, nowMs() - t0);
  }
  function update(camera, world, dt = 0, view = {}) {
    if (!city || !group || Scene.lost) return; if (!ready) { slice(VIEW.city.slice); if (!ready) return; } if (version !== Materials.version) { again(camera.position); return; }
    const eye = camera.position, now = Light.now, F = Scene.fields, me = world && world.player && world.player.car && !view.free ? world.player.car : null, off = world && world.dark ? world.dark.district || world.dark : null, t0 = nowMs();
    if (off !== dark) { dark = off; CityMat.U.uDark.value = CityHouses.IDS.indexOf(dark); streetLamps(); neonFor = -1; for (const [k, v] of tiles) dirty.set(k, v); }
    stream(eye, me, VIEW.city.budget); light(eye, view.all ? 1e9 : 1.5); CityMat.frame(now, world); water.sea.position.y = city.tide.y; if (turn) turn.rotation.z = Materials.U.time.value * 0.05;
    const nk = near * 1000 + Math.round(eye.x / 100) * 31 + Math.round(eye.z / 100); if (nk !== neonFor) { neonFor = nk; neonLamps(eye); }
    const R = L('detail'); for (const c of cells.values()) if (c.near) for (const m of c.near) if (m.userData.kind === 'd') { const b = m.geometry.boundingBox, d = Math.hypot(Math.max(b.min.x - eye.x, 0, eye.x - b.max.x), Math.max(b.min.z - eye.z, 0, eye.z - b.max.z)); m.visible = d < R; }
    const q = camera.quaternion, dx = -2 * (q.x * q.z + q.w * q.y), dz = -(1 - 2 * (q.x * q.x + q.y * q.y)), l = Math.hypot(dx, dz) || 1, dir = { x: dx / l, z: dz / l, cos: Math.cos(Math.min(3.1, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + 0.30)) };
    if (!treeAt || Math.hypot(eye.x - treeAt.x, eye.z - treeAt.z) > 9 || dir.x * treeAt.dx + dir.z * treeAt.dz < 0.985 || treeAt.near !== near) { treeAt = { x: eye.x, z: eye.z, dx: dir.x, dz: dir.z, near }; const rf = L('treesTo'), list = []; chunks.forEach((c) => { if (c.trees.length && Math.hypot((c.x + 0.5) * C - eye.x, (c.z + 0.5) * C - eye.z) < rf + 185) list.push(c.trees); }); stats.trees = trees.fill(list, eye, dir, L('treesFull'), rf); }
    if (world) { signals.update(world, eye, F, dark); race.update(world, F); } lanterns.update(eye, F, now); Effects.update(world || {}, eye, F, dt, view); stats.frame = nowMs() - t0;
  }
  // for tools: everything round the eye at once
  function settle(eye) { if (!ready) while (!slice(1e9)); const open = () => [...cells.values()].some((c) => { const d = gap(c, eye); return (c.state !== 2 && d < L('near')) || (c.state === 2 && d > L('near') + 160); }); for (let i = 0; i < 9999 && (job || open()); i++) stream(eye, null, 1e9); light(eye, 1e9); treeAt = null; neonFor = -1; }
  return { build, again, update, settle, dispose, lost() { version = -1; }, get ready() { return ready; }, get share() { return ready ? 1 : !building ? 0 : Math.max(done, 0.42 * CityTex.share); }, get stats() { return { ...stats, near, dirty: dirty.size }; }, get group() { return group; } };
})();
