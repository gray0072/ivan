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
  // a car of the sim → its group, made when it is first seen or when its build has changed
  function group(car, detail) {
    let g = cars.get(car); const key = car.build && JSON.stringify([car.build.car, car.build.look]); if (g && (g.userData.key !== key || g.userData.detail !== detail)) { Car3D.dispose(g); cars.delete(car); g = null; }
    if (!g) { g = Car3D.make(car.build || { car: 'pip', look: {} }, { detail }); g.userData.key = key; scene.add(g); cars.set(car, g); } g.userData.seen = true; return g;
  }
  // the yellow lamps at the corners: which way it will turn, or all of them when it stands across
  function turnLamps(c, S, x, y, z, a, t = 0) { const side = c.hazard ? 2 : c.blink || 0; if (!side || t % 0.8 >= 0.45) return; const cs = Math.cos(a), sn = Math.sin(a); for (const e of side === 2 ? [1, -1] : [side > 0 ? 1 : -1]) for (const zz of [S.zF - 0.1, S.zR + 0.1]) F.glows.add(x - cs * e * S.W * 0.46 + sn * zz, y + 0.7, z + sn * e * S.W * 0.46 + cs * zz, '#ff9a1c', 0.6, { power: 0.8, ground: y }); }
  function frame(world, view = {}, dt = 0, alpha = 1) {
    if (!R || lost) return; watch(dt, world); const now = Sky.set({ hour: world.clock ? world.clock.hour : 12, weather: world.weather && (world.weather.mix || world.weather.kind), wet: world.weather && world.weather.wet, fog: world.weather && world.weather.fog }, dt); Materials.U.time.value += dt;
    const mode = view.mode || view.cam || 'near', ground = view.ground || (world.city && world.city.terrain ? (x, z, y) => City.ground(world.city, x, z, y).y : null), p = world.player && world.player.car, lit = lightsOn(now); F.glows.begin(); F.pools.begin(); F.shadows.begin(); cars.forEach((g) => { g.userData.seen = false; });
    if (p) { const g = group(p, 0); g.visible = mode !== 'bonnet'; const on = p.flash ? VIEW.flash : lit; g.userData.update(p, { lights: on, alpha }); Car3D.shine(g, F, { ground: p.ground }); if (on) { const d = new THREE.Vector3(0, -0.02, 1).applyQuaternion(g.quaternion), o = new THREE.Vector3(0, 0.7, g.userData.shape.zF).applyQuaternion(g.quaternion).add(g.position); Light.beam(o, d, g.userData.look.lamp, on * (1 - now.day * (p.flash ? 0.4 : 0.8))); } else Light.spot.intensity = 0; }
    const n = {}, full = VIEW.rivalFull[Materials.level]; for (const r of world.rivals || []) { const c = r.car || r, g = group(c, 1), e = Camera.eye.position, d = Math.hypot(c.x - e.x, c.z - e.z); g.visible = d < full; if (d >= 420) continue; if (!g.visible) { const id = g.userData.build.car, f = fleets[id] || (fleets[id] = Car3D.fleet(id, 40)), i = n[id] || 0, A = World.alpha && c.px !== undefined ? World.alpha(world, c, alpha) : 1, x = c.px === undefined ? c.x : c.px + (c.x - c.px) * A, y = c.py === undefined ? c.y : c.py + (c.y - c.py) * A, z = c.pz === undefined ? c.z : c.pz + (c.z - c.pz) * A, o = { brake: c.braking ? 1 : 0, lights: lit, pitch: c.pitch || 0, roll: c.roll || 0 }; if (!f.mesh.parent) scene.add(f.mesh); if (i < 40) { n[id] = i + 1; f.set(i, x, y, z, c.a, g.userData.look.paint.a, o); f.shine(F, x, y, z, c.a, o); } continue; } g.userData.update(c, { lights: lit, alpha: World.alpha && c.px !== undefined ? World.alpha(world, c, alpha) : alpha }); g.userData.close(d < VIEW.closeUp); Car3D.shine(g, F, { near: d < 140, ground: c.ground }); }
    for (const t of world.traffic || []) { const c = t.car || t; if (Math.hypot(c.x - Camera.eye.position.x, c.z - Camera.eye.position.z) > VIEW.trafficTo[Materials.level]) continue; const A = c.px === undefined || !world.traffic ? 1 : World.alpha ? World.alpha(world, c, alpha) : alpha, x = c.px === undefined ? c.x : c.px + (c.x - c.px) * A, y = c.py === undefined ? c.y : c.py + (c.y - c.py) * A, z = c.pz === undefined ? c.z : c.pz + (c.z - c.pz) * A, a = c.pa === undefined ? c.a : c.pa + Math.atan2(Math.sin(c.a - c.pa), Math.cos(c.a - c.pa)) * A, id = CAR_SHAPES[t.kind] ? t.kind : 'mini', f = fleets[id] || (fleets[id] = Car3D.fleet(id, 40)); if (!f.mesh.parent) scene.add(f.mesh); const o = { brake: c.braking || c.brake > 0.1 ? 1 : 0, lights: lit, pitch: c.pitch || 0, roll: c.roll || 0 }, col = t.color || (typeof CITY_LOOK !== 'undefined' && CITY_LOOK.traffic[t.colour]) || '#8fa3b5'; if (Math.hypot(c.x - Camera.eye.position.x, c.z - Camera.eye.position.z) < VIEW.closeUp) { let g = cars.get(c); if (!g || g.userData.key !== id + col) { if (g) Car3D.dispose(g); g = Car3D.make({ car: id, look: { paint: { kind: 'gloss', a: col } } }, { detail: 1 }); g.userData.key = id + col; scene.add(g); cars.set(c, g); } g.userData.seen = true; g.userData.close(true); g.visible = true; const v = (c.speed || 0) / g.userData.shape.wheelR; g.userData.roll = (g.userData.roll || 0) + v * dt; for (const w of g.userData.wheels) w.spin.rotation.x = g.userData.roll; g.userData.update({ x, y, z, a, pitch: c.pitch || 0, roll: c.roll || 0 }, { lights: lit, brake: o.brake }); Car3D.shine(g, F, { ground: y }); turnLamps(c, g.userData.shape, x, y, z, a, world.t); continue; }
      const i = n[id] || 0; if (i >= 40) continue; n[id] = i + 1; f.set(i, x, y, z, a, col, o); f.shine(F, x, y, z, a, o); turnLamps(c, f.shape, x, y, z, a, world.t); }
    for (const k in fleets) fleets[k].end(n[k] || 0); cars.forEach((g, c) => { if (!g.userData.seen) { Car3D.dispose(g); cars.delete(c); } });
    if (p && !view.free) Camera.update(p, mode, dt, { alpha, ground }); Light.apply(now, p && !view.free ? p : Camera.eye.position, R); if (typeof CityView !== 'undefined') CityView.update(Camera.eye, world, dt, { free: view.free, alpha });
    draw(now, p || Camera.eye.position);
  }
  function draw(now, focus, s = scene, eye = Camera.eye) { F.glows.end(); F.pools.end(); F.shadows.end(); Light.apply(now, focus, R); Light.frame(now); Materials.U.town.value = s === scene && typeof CityView !== 'undefined' && CityView.ready ? 1 : 0; Sky.environment(R); R.info.reset(); R.render(s, eye); info = { calls: R.info.render.calls, triangles: R.info.render.triangles }; }
  return { init, setQuality, resize, frame, draw, calm, Pace, info: () => ({ ...info, geometries: R.info.memory.geometries, textures: R.info.memory.textures, quality: Materials.level, share }), get three() { return scene; }, get renderer() { return R; }, get fields() { return F; }, get cars() { return cars; }, get lost() { return lost; } };
})();
