'use strict';
// The renderer and the frame: Scene.init(canvas, quality), Scene.resize(w, h), Scene.setQuality(level), Scene.frame(world, view, dt, alpha).
// It reads the world of the sim and never changes it. The city comes from CityView when that file is there.

const Scene = (() => {
  let R = null, scene = null, wanted = 'auto', size = [1, 1], share = 1, slow = 0, quick = 0, avg = 1 / 60, lost = false, F = null, cars = new Map(), fleets = {}, info = { calls: 0, triangles: 0 };
  // a first guess by the device; the resolution then follows the measured time of a frame
  function guess() { const n = navigator, touch = matchMedia('(pointer: coarse)').matches, cores = n.hardwareConcurrency || 4; return touch ? (cores >= 8 && (n.deviceMemory || 4) >= 6 && Math.max(screen.width, screen.height) > 1100 ? 'medium' : 'low') : cores >= 8 ? 'high' : 'medium'; }
  function init(canvas, quality = 'auto') {
    wanted = quality; const level = quality === 'auto' ? guess() : quality; Materials.setLevel(level); const c = Materials.cfg();
    R = new THREE.WebGLRenderer({ canvas, antialias: c.aa, powerPreference: 'high-performance', stencil: false }); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; Sky.lost(); });
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#8899aa', 0.0005); Sky.init(scene); build(); resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  }
  // everything that depends on the quality
  function build() {
    const c = Materials.cfg(); R.shadowMap.enabled = !!c.shadow; Light.init(scene, c); if (F) for (const k of ['glows', 'pools', 'shadows']) { scene.remove(F[k].group || F[k].mesh); F[k].dispose(); }
    F = { glows: new Light.LampField(VIEW.maxGlows, { always: true }), pools: new Light.PoolField(VIEW.maxPools), shadows: new Light.PoolField(VIEW.maxPools, { dark: true }) }; scene.add(F.glows.group, F.pools.mesh, F.shadows.mesh);
    cars.forEach((g) => Car3D.dispose(g)); cars.clear(); for (const k in fleets) fleets[k].dispose(); fleets = {}; Sky.lost(); share = 1;
  }
  function setQuality(q) { wanted = q; const l = q === 'auto' ? guess() : q; if (l !== Materials.level) { Materials.setLevel(l); if (R) build(); } if (R) resize(...size); }
  function resize(w, h) { size = [w, h]; if (!R) return; const c = Materials.cfg(); R.setPixelRatio(Math.min(c.dpr, window.devicePixelRatio || 1) * share); R.setSize(w, h, false); Camera.resize(w, h, c.far); }
  function watch(dt) {        // keeps the pace by the resolution, never by surprises
    if (wanted !== 'auto' || dt <= 0 || dt > 0.25) return; avg += (dt - avg) * 0.05; slow = avg > VIEW.autoSlow ? slow + dt : 0; quick = avg < VIEW.autoFast ? quick + dt : 0;
    if (slow > 1.5 && share > VIEW.autoMin) { share = Math.max(VIEW.autoMin, share - VIEW.autoStep); slow = 0; resize(...size); } else if (quick > 8 && share < 1) { share = Math.min(1, share + VIEW.autoStep); quick = 0; resize(...size); }
  }

  const lightsOn = (now) => (now.lamps > 0.1 || now.fog > 0.004 || now.wet > 0.4 ? 1 : 0);
  // a car of the sim → its group, made when it is first seen or when its build has changed
  function group(car, detail) {
    let g = cars.get(car); const key = car.build && JSON.stringify([car.build.car, car.build.look]); if (g && (g.userData.key !== key || g.userData.detail !== detail)) { Car3D.dispose(g); cars.delete(car); g = null; }
    if (!g) { g = Car3D.make(car.build || { car: 'pip', look: {} }, { detail }); g.userData.key = key; scene.add(g); cars.set(car, g); } g.userData.seen = true; return g;
  }
  function frame(world, view = {}, dt = 0, alpha = 1) {
    if (!R || lost) return; watch(dt); const now = Sky.set({ hour: world.clock ? world.clock.hour : 12, weather: world.weather && (world.weather.mix || world.weather.kind), wet: world.weather && world.weather.wet, fog: world.weather && world.weather.fog }, dt); if (world.dark) now.lamps *= view.darkHere ? 0 : 1; Materials.U.time.value += dt;
    const p = world.player && world.player.car, on = lightsOn(now); F.glows.begin(); F.pools.begin(); F.shadows.begin(); cars.forEach((g) => { g.userData.seen = false; });
    if (p) { const g = group(p, 0); g.visible = view.mode !== 'bonnet'; g.userData.update(p, { lights: on, alpha }); Car3D.shine(g, F, { ground: p.ground }); if (on) { const d = new THREE.Vector3(0, -0.02, 1).applyQuaternion(g.quaternion), o = new THREE.Vector3(0, 0.7, g.userData.shape.zF).applyQuaternion(g.quaternion).add(g.position); Light.beam(o, d, g.userData.look.lamp, on * (1 - now.day * 0.8)); } else Light.spot.intensity = 0; }
    for (const r of world.rivals || []) { const c = r.car || r, g = group(c, 1), e = Camera.eye.position, d = Math.hypot(c.x - e.x, c.z - e.z); g.visible = d < 420; if (!g.visible) continue; g.userData.update(c, { lights: on, alpha }); Car3D.shine(g, F, { near: d < 140, ground: c.ground }); }
    const n = {}; for (const t of world.traffic || []) { const c = t.car || t, id = CAR_SHAPES[t.kind] ? t.kind : 'mini', f = fleets[id] || (fleets[id] = Car3D.fleet(id, 40)); if (!f.mesh.parent) scene.add(f.mesh); const i = n[id] || 0; if (i >= 40) continue; n[id] = i + 1; const o = { brake: c.braking ? 1 : 0, lights: on, pitch: c.pitch || 0, roll: c.roll || 0 }; f.set(i, c.x, c.y, c.z, c.a, t.color || c.color || '#8fa3b5', o); f.shine(F, c.x, c.y, c.z, c.a, o); }
    for (const k in fleets) fleets[k].end(n[k] || 0); cars.forEach((g, c) => { if (!g.userData.seen) { Car3D.dispose(g); cars.delete(c); } });
    if (p && !view.free) Camera.update(p, view.mode || 'near', dt, { alpha, ground: view.ground }); if (typeof CityView !== 'undefined') CityView.update(Camera.eye, now.hour, now.wet, dt);
    draw(now, p || Camera.eye.position);
  }
  function draw(now, focus, s = scene, eye = Camera.eye) { F.glows.end(); F.pools.end(); F.shadows.end(); Light.apply(now, focus, R); Light.frame(now); Sky.environment(R); R.info.reset(); R.render(s, eye); info = { calls: R.info.render.calls, triangles: R.info.render.triangles }; }
  return { init, setQuality, resize, frame, draw, info: () => ({ ...info, geometries: R.info.memory.geometries, textures: R.info.memory.textures, quality: Materials.level, share }), get three() { return scene; }, get renderer() { return R; }, get fields() { return F; }, get cars() { return cars; }, get lost() { return lost; } };
})();
