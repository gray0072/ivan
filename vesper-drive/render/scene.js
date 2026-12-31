'use strict';
// The renderer and the frame: Scene.init(canvas, quality), Scene.resize(w, h), Scene.setQuality(level), Scene.frame(world, view, dt, alpha).
// It reads the world of the sim and never changes it. The city comes from CityView when that file is there.

const Scene = (() => {
  let R = null, scene = null, wanted = 'auto', size = [1, 1], share = 1, pace = null, lost = false, F = null, cars = new Map(), fleets = {}, info = { calls: 0, triangles: 0 };
  // a first guess by the device; the resolution then follows the measured time of a frame
  function guess() { const n = navigator, touch = matchMedia('(pointer: coarse)').matches, cores = n.hardwareConcurrency || 4; return touch ? (cores >= 8 && (n.deviceMemory || 4) >= 6 && Math.max(screen.width, screen.height) > 1100 ? 'medium' : 'low') : cores >= 8 ? 'high' : 'medium'; }
  // The pace of the auto quality, without any drawing (tools/look-check.js runs it): step(dt, calm) → true when share or level has changed.
  // Slow: first the resolution goes down, then a level. Fair for a while: one step up as a trial; a trial that fails doubles the wait.
  // A level changes only in a calm moment, because the city is then built again: down while the car stands or in the garage, up only in the garage.
  const LEVELS = ['low', 'medium', 'high'];
  class Pace {
    constructor(top) { this.top = LEVELS.indexOf(top); this.at = this.top; this.share = 1; this.want = this.at; this.hold = VIEW.auto.wait; this.lift = VIEW.auto.lift; this.since = this.sinceLift = 1e9; this.rest(); }
    rest() { this.avg = (VIEW.autoSlow + VIEW.autoFast) / 2; this.slow = this.fair = this.quick = 0; }
    get level() { return LEVELS[this.at]; }
    step(dt, calm) {
      const A = VIEW.auto; if (dt <= 0 || dt > 0.25) return false; this.avg += (dt - this.avg) * 0.05; this.since += dt; this.sinceLift += dt; const late = this.avg > VIEW.autoSlow; this.slow = late ? this.slow + dt : 0; this.fair = late ? 0 : this.fair + dt; this.quick = this.avg < VIEW.autoFast ? this.quick + dt : 0;
      if (this.slow > 1.5) {
        this.slow = 0; if (this.want > this.at) this.want = this.at; if (this.since < A.trial) this.hold = Math.min(A.most, this.hold * 2); this.since = 1e9;
        if (this.share > VIEW.autoMin) { this.share = Math.max(VIEW.autoMin, this.share - VIEW.autoStep); return true; }
        if (this.at > 0) this.want = this.at - 1;
      } else if (this.share < 1 && (this.quick > 8 || this.fair > this.hold)) { this.want = Math.max(this.want, this.at); this.share = Math.min(1, this.share + VIEW.autoStep); this.fair = this.quick = this.since = 0; return true; }
      else if (this.share === 1 && this.at < this.top && this.quick > this.lift) this.want = this.at + 1;
      return calm && this.want < this.at ? this.calm() : false;
    }
    calm() { if (this.want === this.at) return false; if (this.want > this.at) this.sinceLift = 0; else if (this.sinceLift < VIEW.auto.lift * 4) this.lift = Math.min(VIEW.auto.most * 4, this.lift * 3); this.at = this.want; this.share = 1; this.rest(); return true; }
  }
  function follow() { if (pace.level !== Materials.level) { Materials.setLevel(pace.level); build(); if (typeof CityView !== 'undefined') CityView.again(Camera.eye.position); } share = pace.share; resize(...size); }
  // a moment when nobody sees the city: a level that waits may change now
  function calm() { if (pace && R && !lost && pace.calm()) follow(); }
  function init(canvas, quality = 'auto') {
    wanted = quality; pace = quality === 'auto' ? new Pace(guess()) : null; const level = quality === 'auto' ? guess() : quality; Materials.setLevel(level); const c = Materials.cfg();
    R = new THREE.WebGLRenderer({ canvas, antialias: c.aa, powerPreference: 'high-performance', stencil: false }); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; Sky.lost(); if (typeof CityView !== 'undefined') CityView.lost(); });
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#8899aa', 0.0005); Sky.init(scene); build(); resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  }
  // everything that depends on the quality
  function build() {
    const c = Materials.cfg(); R.shadowMap.enabled = !!c.shadow; Light.init(scene, c); if (F) for (const k of ['glows', 'pools', 'shadows']) { scene.remove(F[k].group || F[k].mesh); F[k].dispose(); }
    F = { glows: new Light.LampField(VIEW.maxGlows, { always: true }), pools: new Light.PoolField(VIEW.maxPools), shadows: new Light.PoolField(VIEW.maxPools, { dark: true }) }; scene.add(F.glows.group, F.pools.mesh, F.shadows.mesh);
    cars.forEach((g) => Car3D.dispose(g)); cars.clear(); for (const k in fleets) fleets[k].dispose(); fleets = {}; Sky.drop(); share = 1;
  }
  function setQuality(q) { if (q === 'auto' && wanted === 'auto' && pace) return; wanted = q; const l = q === 'auto' ? guess() : q; pace = q === 'auto' ? new Pace(l) : null; share = 1; if (l !== Materials.level) { Materials.setLevel(l); if (R) build(); } if (R) resize(...size); }
  function resize(w, h) { size = [w, h]; if (!R) return; const c = Materials.cfg(); R.setPixelRatio(Math.min(c.dpr, window.devicePixelRatio || 1) * share); R.setSize(w, h, false); Camera.resize(w, h, c.far); }
  function watch(dt, world) { const c = world.player && world.player.car; if (pace && pace.step(dt, !world.race && !!c && Math.abs(c.speed || 0) < 0.5)) follow(); }

  const lightsOn = (now) => (now.lamps > 0.1 || now.fog > 0.004 || now.wet > 0.4 ? 1 : 0);
  // has a build changed since its picture was made? asked for every car in every frame, so without text or lists
  function equal(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return (a === undefined || a === null) && (b === undefined || b === null); for (const k in a) if (!equal(a[k], b[k])) return false; for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false; return true; }
  const same = (key, build) => (build ? !!key && key.car === build.car && equal(key.look, build.look) : !key);
  // things that one frame needs again and again; made once
  const O = { brake: 0, lights: 0, pitch: 0, roll: 0, alpha: 1, near: true, ground: undefined }, AT = { x: 0, y: 0, z: 0, a: 0, pitch: 0, roll: 0 }, HOUR = {}, SEEN = { free: false, alpha: 1 }, V = new THREE.Vector3(), W = new THREE.Vector3(), used = {}, ENDS = [1, -1];
  const part = (world, c, alpha) => (c.px === undefined ? 1 : World.alpha ? World.alpha(world, c, alpha) : alpha), far = (c, x, z) => { const a = c.x - x, b = c.z - z; return Math.sqrt(a * a + b * b); };
  function pose(c, k) { AT.x = c.px === undefined ? c.x : c.px + (c.x - c.px) * k; AT.y = c.py === undefined ? c.y : c.py + (c.y - c.py) * k; AT.z = c.pz === undefined ? c.z : c.pz + (c.z - c.pz) * k; AT.a = c.pa === undefined ? c.a : c.pa + Math.atan2(Math.sin(c.a - c.pa), Math.cos(c.a - c.pa)) * k; AT.pitch = c.pitch || 0; AT.roll = c.roll || 0; }
  function fleet(id) { let f = fleets[id]; if (!f) f = fleets[id] = Car3D.fleet(id, 40); if (!f.mesh.parent) scene.add(f.mesh); if (used[id] === undefined) used[id] = 0; return f; }
  // a car of the sim → its group, made when it is first seen or when its build has changed
  function group(car, detail) {
    let g = cars.get(car); if (g && (g.userData.detail !== detail || !same(g.userData.key, car.build))) { Car3D.dispose(g); cars.delete(car); g = null; }
    if (!g) { g = Car3D.make(car.build || { car: 'pip', look: {} }, { detail }); g.userData.key = car.build ? JSON.parse(JSON.stringify({ car: car.build.car, look: car.build.look || null })) : null; scene.add(g); cars.set(car, g); } g.userData.seen = true; return g;
  }
  // the yellow lamps at the corners: which way it will turn, or all of them when it stands across
  function turnLamps(c, S, t = 0) {
    const side = c.hazard ? 2 : c.blink || 0; if (!side || t % 0.8 >= 0.45) return; const cs = Math.cos(AT.a), sn = Math.sin(AT.a), G = Light.G;
    for (const e of ENDS) { if (side !== 2 && e !== (side > 0 ? 1 : -1)) continue; for (const q of ENDS) { const zz = q > 0 ? S.zF - 0.1 : S.zR + 0.1; G.fill(0); G[0] = AT.x - cs * e * S.W * 0.46 + sn * zz; G[1] = AT.y + 0.7; G[2] = AT.z + sn * e * S.W * 0.46 + cs * zz; G[3] = 0.6; G[5] = 0.8; G[9] = AT.y; F.glows.put('#ff9a1c'); } }
  }
  function player(p, mode, now, lit, alpha) {
    const g = group(p, 0), on = p.flash ? VIEW.flash : lit; g.visible = mode !== 'bonnet'; O.lights = on; O.alpha = alpha; O.brake = undefined; g.userData.update(p, O); O.near = true; O.ground = p.ground; Car3D.shine(g, F, O);
    if (on) { V.set(0, -0.02, 1).applyQuaternion(g.quaternion); W.set(0, 0.7, g.userData.shape.zF).applyQuaternion(g.quaternion).add(g.position); Light.beam(W, V, g.userData.look.lamp, on * (1 - now.day * (p.flash ? 0.4 : 0.8)), p.stats.lamps); } else Light.spot.intensity = Light.lamp.on = 0;
  }
  // a rival: his own car near by, one of the fleet's further off
  function rival(world, c, lit, alpha) {
    const g = group(c, 1), e = Camera.eye.position, d = far(c, e.x, e.z), k = part(world, c, alpha); g.visible = d < VIEW.rivalFull[Materials.level]; if (d >= 420) return; O.lights = lit;
    if (g.visible) { O.alpha = c.px === undefined ? alpha : k; O.brake = undefined; g.userData.update(c, O); g.userData.close(d < VIEW.closeUp); O.near = d < 140; O.ground = c.ground; Car3D.shine(g, F, O); return; }
    const id = g.userData.build.car, f = fleet(id), i = used[id]; if (i >= 40) return; used[id] = i + 1; pose(c, k); O.brake = c.braking ? 1 : 0; O.pitch = AT.pitch; O.roll = AT.roll; f.set(i, AT.x, AT.y, AT.z, AT.a, g.userData.look.paint.a, O); f.shine(F, AT.x, AT.y, AT.z, AT.a, O);
  }
  function other(world, t, lit, dt, alpha) {
    const c = t.car || t, e = Camera.eye.position, d = far(c, e.x, e.z); if (d > VIEW.trafficTo[Materials.level]) return; pose(c, part(world, c, alpha));
    const id = CAR_SHAPES[t.kind] ? t.kind : 'mini', f = fleet(id), col = t.color || (typeof CITY_LOOK !== 'undefined' && CITY_LOOK.traffic[t.colour]) || '#8fa3b5', brake = c.braking || c.brake > 0.1 ? 1 : 0; O.brake = brake; O.lights = lit;
    if (d < VIEW.closeUp) {
      let g = cars.get(c), u = g && g.userData; if (!g || u.kind !== id || u.colour !== col) { if (g) Car3D.dispose(g); g = Car3D.make({ car: id, look: { paint: { kind: 'gloss', a: col } } }, { detail: 1 }); u = g.userData; u.kind = id; u.colour = col; scene.add(g); cars.set(c, g); }
      u.seen = true; u.close(true); g.visible = true; u.roll = (u.roll || 0) + (c.speed || 0) / u.shape.wheelR * dt; for (const w of u.wheels) w.spin.rotation.x = u.roll; O.alpha = 1; u.update(AT, O); O.near = true; O.ground = AT.y; Car3D.shine(g, F, O); turnLamps(c, u.shape, world.t); return;
    }
    const i = used[id]; if (i >= 40) return; used[id] = i + 1; O.pitch = AT.pitch; O.roll = AT.roll; f.set(i, AT.x, AT.y, AT.z, AT.a, col, O); f.shine(F, AT.x, AT.y, AT.z, AT.a, O); turnLamps(c, f.shape, world.t);
  }
  const unseen = (g) => { g.userData.seen = false; }, leave = (g, c) => { if (!g.userData.seen) { Car3D.dispose(g); cars.delete(c); } }; let land = null; const below = (x, z, y) => City.ground(land, x, z, y).y;
  function frame(world, view = {}, dt = 0, alpha = 1) {
    if (!R || lost) return; watch(dt, world); const w = world.weather; HOUR.hour = view.hour !== null && view.hour !== undefined ? view.hour : world.clock ? world.clock.hour : 12; HOUR.weather = w && (w.mix || w.kind); HOUR.wet = w && w.wet; HOUR.fog = w && w.fog; const now = Sky.set(HOUR, dt); Materials.U.time.value += dt;
    const mode = view.mode || view.cam || 'near', p = world.player && world.player.car, lit = lightsOn(now); land = world.city; F.glows.begin(); F.pools.begin(); F.shadows.begin(); cars.forEach(unseen); for (const k in used) used[k] = 0;
    if (p) player(p, mode, now, lit, alpha); if (world.rivals) for (const r of world.rivals) rival(world, r.car || r, lit, alpha); if (world.traffic) for (const t of world.traffic) { if (t.build) rival(world, t, lit, alpha); else other(world, t, lit, dt, alpha); }
    for (const k in fleets) fleets[k].end(used[k] || 0); cars.forEach(leave);
    if (p && !view.free) Camera.update(p, mode, dt, { alpha, ground: view.ground || (land && land.terrain ? below : null) }); Light.apply(now, p && !view.free ? p : Camera.eye.position, R); if (typeof CityView !== 'undefined') { SEEN.free = view.free; SEEN.alpha = alpha; CityView.update(Camera.eye, world, dt, SEEN); }
    draw(now, p || Camera.eye.position);
  }
  // three.js walks over the attributes of a program for every thing it draws; its own list leaves garbage each time, a plain copy leaves none
  const tidied = new WeakSet(); let programs = 0; function tidy() { programs = R.info.programs.length; for (const p of R.info.programs) if (!tidied.has(p)) { tidied.add(p); const list = JSON.parse(JSON.stringify(p.getAttributes())); p.getAttributes = () => list; } }
  function draw(now, focus, s = scene, eye = Camera.eye) { F.glows.end(); F.pools.end(); F.shadows.end(); Light.apply(now, focus, R); Light.frame(now, s === scene && land && land.terrain ? below(eye.position.x, eye.position.z, eye.position.y) : 0); Materials.U.town.value = s === scene && typeof CityView !== 'undefined' && CityView.ready ? 1 : 0; Sky.environment(R); R.info.reset(); R.render(s, eye); info.calls = R.info.render.calls; info.triangles = R.info.render.triangles; if (R.info.programs.length !== programs) tidy(); }
  return { init, setQuality, resize, frame, draw, calm, Pace, info: () => ({ ...info, geometries: R.info.memory.geometries, textures: R.info.memory.textures, quality: Materials.level, share }), get three() { return scene; }, get renderer() { return R; }, get fields() { return F; }, get cars() { return cars; }, get lost() { return lost; } };
})();
