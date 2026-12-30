'use strict';

// ============================================================
// Aeropilot — the scene: puts the world together (in slices, behind
// the menu), moves the camera and draws a frame.
//   init(canvas), resize(), render(dt)      dt 0: the world stands still (a pause)
//   setEnv(name, now)                       the sky and the light (ENVS in sky3d.js), changes softly; now: at once
//                                           (a run that starts, seen by G.time going back, is always at once)
//   menuScene(dt)                           a slow flight round the islands; render() shows it too while G.mode is 'menu'
//   view = 'cockpit' | 'chase'
//   project(x, y, z) -> { x, y, front }     CSS pixels; behind the camera: the side to turn to is right
//   setQuality('high' | 'medium' | 'low'), stats() -> { calls, triangles, left (slices still to build), px }
// ============================================================

const Scene3D = (() => {
  const FOV = 60, FOV_BOOST = 13, EYE_UP = 2.4, EYE_FWD = 0.2;
  const CHASE = { back: 21, up: 6.2, ease: 4.2 };
  // towing the Colossus: beside the ship the camera is right behind the plane; when the ship hangs on its ropes (`near`
  // to `near + far` metres before its bow) from over the ship, `behind` metres behind the tip of its bow, wherever it hangs on the ropes;
  // the Swift is drawn larger, `size` of its way to the eye, or it would be lost before the ship
  const TOW = { behind: 185, back: [230, 460], up: 0.24, ease: 1.8, in: 1.5, look: 150, near: 30, far: 60, hat: 105, over: 1.65, size: 1 / 85 };
  // something to drop: the eye goes down until the ring is `under` radians below the middle; the chase camera also
  // rises, so that the plane is below the ring
  const DROP = { under: 0.25, underChase: 0.11, most: 0.42, ease: 2.6, up: 13, boatR: 700 };
  // more triangles than `most` in a frame: trees and hills get simple a little nearer, down to `least`
  const LEAN = { most: 205000, calm: 180000, least: 0.3 };
  // a scene of the story (G.show): how far, how high, how fast round; from where the ship is seen, radians from its bow
  const SHOW = { fov: 50, room: 1.22, high: 0.2, turn: 0.13, from: [0.72, -0.72, 2.1, -2.1, 0.2], ground: 14 };
  const QUALITY = { high: { px: 2, detail: 1.15 }, medium: { px: 1.5, detail: 0.9 }, low: { px: 1.1, detail: 0.65 } };
  const SLOW_FRAME = 1 / 36, SLOW_S = 4;         // slower than this for so long: the picture gets fewer pixels
  // the round of the menu: x, height, z
  const TOUR = [[-1330, 88, 330], [-1080, 74, -60], [-760, 84, -520], [-260, 120, -960], [330, 130, -1560], [980, 120, -1840], [1330, 105, -1240], [1980, 130, -760], [2080, 110, 200], [2220, 120, 1050], [1560, 110, 1160], [1190, 92, 1800], [880, 88, 2170], [420, 120, 1880], [-420, 110, 1980], [-1180, 100, 1400], [-1660, 100, 1180], [-2100, 120, 960], [-3080, 130, 1060], [-3420, 130, 200], [-2700, 165, -240], [-2050, 120, 80]];
  const TOUR_V = 36, TOUR_ENV_S = 75, TOUR_ENVS = ['morning', 'day', 'evening'];

  let R, scene, cam, swift, swiftProp, look = '', queue = [], env = 'morning', view = 'cockpit', quality = 'high', auto = 1, slow = 0, W = 1, H = 1, calls = 0, triangles = 0, tour, tourS = 0, tourT = 0, wasMenu = false, fov = FOV, orbit = 0, eased = null, cut = false, runT = 0, towK = 0, towOn = false, towBack = TOW.back[0], dropK = 0, tilt = 0, drop = null, shown = null, showA = 0, lost = false, lean = 1;
  const V = { x: 0, y: 200, z: 0, heading: 0, pitch: 0, roll: 0, speed: 0, fly: false };      // the plane as it is drawn
  const camAt = new THREE.Vector3(), v = new THREE.Vector3(), aim = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();

  function init(canvas) {
    R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.info.autoReset = false;
    R.autoClear = false;
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(FOV, 1, 1.5, 8600);
    cam.rotation.order = 'YXZ';
    Terrain3D.initSea(scene);
    Sky3D.init(scene);
    Scenery3D.init(scene);
    for (const f of Models3D.list) f();
    Effects3D.init(scene);
    if (Models3D.banner) scene.add(Models3D.banner);
    for (const p of Kit.pools) if (!p.mesh.parent) scene.add(p.mesh);      // (the drop ring has a scene of its own)
    swift = new THREE.Group(); swift.rotation.order = 'YXZ'; scene.add(swift);
    dress();
    Cockpit3D.init();
    tour = new THREE.CatmullRomCurve3(TOUR.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
    tour.arcLengthDivisions = 400;
    queue = Terrain3D.tasks(scene, TOUR[0][0] + 500, TOUR[0][2] - 200);
    build(260);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; GameEvents.emit('sceneLost', {}); });
    // three.js has listened before and has made its own things again; one frame sends every mesh, texture and shader anew
    canvas.addEventListener('webglcontextrestored', () => { lost = false; cold = null; resize(); frame(0, wasMenu); GameEvents.emit('sceneBack', {}); });
    resize();
  }

  // the Swift in its paint
  function dress() {
    const p = Models3D.paint();
    if (p.id === look) return;
    look = p.id;
    for (const m of [...swift.children]) { swift.remove(m); m.geometry.dispose(); }
    const b = new Kit.Builder(3000); Models3D.plane(b, p.body, p.trim, false);
    swift.add(new THREE.Mesh(b.build(), p.shine ? Kit.metal : Kit.lit));
    const q = new Kit.Builder(300); Models3D.propeller(q, 0xf0452f);
    swiftProp = new THREE.Mesh(q.build(), Kit.lit); swiftProp.position.set(0, 0.1, -4.9);
    swift.add(swiftProp);
  }

  // the slices of building, for at most `ms`
  function build(ms) {
    const end = performance.now() + ms;
    while (queue.length && performance.now() < end) queue.shift()();
  }

  function pixels() { return Math.min(QUALITY[quality].px * auto, window.devicePixelRatio || 1); }
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    const px = pixels();
    R.setPixelRatio(px);
    R.setSize(W, H);                             // the canvas gets its CSS size too
    cam.aspect = W / H;
    Cockpit3D.resize(W / H);
    Sky3D.pixels(px); Lamps.u.uPx.value = px;
  }
  function setQuality(q) { if (QUALITY[q]) { quality = q; auto = 1; slow = 0; if (R) resize(); } }

  // too slow for some seconds: fewer pixels (never back up by itself, that would swing)
  function watchSpeed(dt) {
    if (dt <= 0 || queue.length) return;
    slow = clamp(slow + (dt > SLOW_FRAME ? dt : -dt * 2), 0, SLOW_S);
    if (slow >= SLOW_S && api.adapt && auto > 0.6 && pixels() > 1) { auto *= 0.8; slow = 0; resize(); }
  }

  function setEnv(name, now) { env = name; cut = cut || !!now; }

  // ---------- the camera ----------
  // the lowest place for the camera: over the ground here and a little round it (the drawn land is made of 20 m
  // triangles, so it stands higher than Terrain.ground in a hollow), but not over a canyon's wall beside it
  const CLEAR = { up: 4, round: 11, most: 9 };
  function lowest(x, z) {
    const g = Terrain.ground(x, z), r = CLEAR.round;
    return g + CLEAR.up + clamp(Math.max(Terrain.ground(x + r, z), Terrain.ground(x - r, z), Terrain.ground(x, z + r), Terrain.ground(x, z - r)) - g, 0, CLEAR.most);
  }
  // ground between the camera and what it looks at lifts it too
  function lookFrom(x, y, z, tx, ty, tz, px, pz) {
    y = Math.max(y, lowest(x, z));
    if (px !== undefined) for (const k of [0.3, 0.6]) { const g = Terrain.ground(lerp(x, px, k), lerp(z, pz, k)) + 2; y = Math.max(y, Math.min(V.y + 24, V.y + (g - V.y) / (1 - k))); }
    y = overShip(x, y, z);
    cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); }
  // never inside the Colossus: over its back, clear of the hat
  const SHIP_CLEAR = 27;
  function overShip(x, y, z) {
    const c = wasMenu ? null : props.find((o) => o.kind === 'colossus');
    if (!c) return y;
    const q = Colossus.hull(c, { x, y, z }, SHIP_CLEAR), flat = q[0] * q[0] + q[2] * q[2];
    if (flat >= 1 || Math.hypot(...q) >= 1) return y;
    return Math.max(y, c.y + (c.r + SHIP_CLEAR) * Math.sqrt(1 - flat));
  }

  function tourPose(dt) {
    const L = tour.getLength();
    tourT += dt;
    tourS = (tourS + TOUR_V * dt / L) % 1;     // never below 0: the curve has no point there
    tour.getPointAt(tourS, v); tour.getPointAt((tourS + 30 / L) % 1, a3); tour.getPointAt((tourS + 90 / L) % 1, b3);
    const h = headingTo(v.x, v.z, a3.x, a3.z), h2 = headingTo(a3.x, a3.z, b3.x, b3.z), y = Math.max(v.y, Terrain.ground(a3.x, a3.z) + 34);
    V.x = v.x; V.z = v.z; V.y += (y + Math.sin(tourT * 0.7) * 2 - V.y) * (wasMenu ? ease(0.9, dt) : 1);
    V.heading = h; V.pitch = Math.sin(tourT * 0.7 + 0.8) * 0.04; V.roll += (clamp(angDiff(h2, h) * 2.2, -0.6, 0.6) - V.roll) * ease(1.6, dt); V.speed = TOUR_V; V.fly = false;
    // the camera goes slowly from one side of the plane to the other
    const side = 0.95 * Math.sin(tourT * 0.09 + 0.7), q = h + Math.PI + side, d = 25;
    lookFrom(V.x + Math.sin(q) * d, V.y + 5 + 2 * Math.sin(tourT * 0.13), V.z - Math.cos(q) * d, V.x + Math.sin(h) * 26, V.y + 1.5, V.z - Math.cos(h) * 26);
  }

  // ---------- a scene of the story: the thing is shown from outside, slowly round it ----------
  function showPose(dt, q) {
    const c = q.kind === 'colossus' ? props.find((o) => o.kind === 'colossus') : null, o = c || q, r = q.r || 20;
    const wide = c ? (c.len || 300) * 0.5 : r, hang = c && (c.banner || c.fall) ? 34 : 0, tall = c ? (c.r || 36) + 22 + hang : r, y = o.y - hang;
    const tv = Math.tan(SHOW.fov * Math.PI / 360), d0 = Math.max(wide / (tv * cam.aspect), tall / tv, 30) * SHOW.room + (c ? wide * 0.35 : 0);
    const d = d0 * (1.1 - 0.1 * smooth((q.t || 0) / 1.6)), place = (a) => [o.x + Math.sin(a) * d, o.z - Math.cos(a) * d];
    if (shown !== q) {                           // from the first side with no hill before the eye
      shown = q;
      const a0 = c ? c.heading || 0 : headingTo(q.x, q.z, P.x, P.z);
      let best = Infinity;
      for (const k of SHOW.from) {
        let bad = 0;
        for (const e of [0, 0.5]) { const [x, z] = place(a0 + k + e); for (let i = 0; i < 6; i++) { const f = i / 7; bad = Math.max(bad, Terrain.ground(lerp(x, o.x, f), lerp(z, o.z, f)) + SHOW.ground - lerp(y + d * SHOW.high, y, f)); } }
        if (bad < best - 1) { best = bad; showA = a0 + k; }
      }
    }
    showA += SHOW.turn * dt;
    const [x, z] = place(showA);
    let up = Math.max(y + d * SHOW.high, lowest(x, z), 10);
    for (const f of [0.25, 0.5, 0.75]) up = Math.max(up, y + (Math.min(Terrain.ground(lerp(x, o.x, f), lerp(z, o.z, f)) + 6, y + tall) - y) / (1 - f));
    cam.position.set(x, up, z); cam.up.set(0, 1, 0); cam.lookAt(o.x, y, o.z);
    V.fly = false; eased = null;
    return false;
  }

  // looks down to where a drop would land; `pitch`: the camera's own
  function lookDown(dt, pitch, under) {
    const seek = drop && G.dropKind === 'raft' && !props.some((o) => o.kind === 'boat' && o.state === 'found' && Math.hypot(o.x - P.x, o.z - P.z) < DROP.boatR);
    const k = dt > 0 ? ease(DROP.ease, dt) : 0, on = drop && !seek;
    dropK += ((on ? 1 : 0) - dropK) * k;
    const low = drop ? Math.atan2(cam.position.y - drop.y, Math.hypot(drop.x - cam.position.x, drop.z - cam.position.z)) + pitch : 0;
    tilt += ((on ? clamp(low - under, 0, DROP.most) : 0) - tilt) * k;
  }

  function playPose(dt) {
    V.x = P.x; V.y = P.y; V.z = P.z; V.heading = P.heading; V.pitch = P.pitch; V.roll = P.roll; V.speed = P.speed;
    V.fly = P.state === 'fly' && G.mode === 'play';
    towOn = false;
    if (G.show && (G.mode === 'play' || G.mode === 'pause')) return showPose(dt, G.show);
    const crashed = P.state === 'crashed', over = G.mode === 'over', towing = P.state === 'fly' && !!G.step && G.step.type === 'rescue' && G.step.part === 'tow';
    const ship = towing && props.find((o) => o.kind === 'colossus'), off = ship ? Math.hypot(P.x - ship.x, P.z - ship.z) - (ship.len || 300) / 2 : 0;
    towOn = !!ship;                              // beside the ship the camera is right behind the plane, later over the ship
    towK = ship ? towK + (smooth((off - TOW.near) / TOW.far) - towK) * (dt > 0 ? ease(TOW.in, dt) : 0) : 0;
    if (crashed) {                               // the plane lies on the water or in the grass, its tail up
      const t = Math.min(P.t, 1), y = Terrain.ground(P.x, P.z) + 1.2;
      V.y = lerp(P.y, y, smooth(t * 2.4)) + (y < 1.5 ? Math.sin(P.t * 3) * 0.5 : 0); V.pitch = lerp(P.pitch, -0.32, t); V.roll = lerp(P.roll, 0.3, t);
    }
    if (crashed || over) {
      orbit += dt * 0.22;
      const a = P.heading + 2.5 + orbit, d = over ? 27 : 32;
      eased = null;
      lookFrom(V.x + Math.sin(a) * d, V.y + (over ? 6.5 : 12), V.z - Math.cos(a) * d, V.x, V.y + 1.6, V.z, V.x, V.z);
      return false;
    }
    orbit = 0;
    if (view === 'chase' || towing) {
      let way = P.heading;                       // where the camera stands: behind the plane, in the tow on the ropes' line
      if (ship) { way += angDiff(headingTo(ship.x, ship.z, P.x, P.z), way) * towK; towBack = clamp(off + TOW.behind, ...TOW.back); }
      if (!eased || Math.hypot(eased.x - P.x, eased.z - P.z) > 300) eased = { h: P.heading, p: P.pitch, x: P.x, z: P.z };
      const k = dt > 0 ? ease(lerp(CHASE.ease, TOW.ease, towK), dt) : 0;
      eased.h += angDiff(way, eased.h) * k; eased.p += (P.pitch - eased.p) * k; eased.x = P.x; eased.z = P.z;
      const back = lerp(CHASE.back * (P.boosting ? 1.12 : 1), towBack, towK), cp = Math.cos(eased.p * 0.8), sp = Math.sin(eased.p * 0.8), hx = Math.sin(eased.h), hz = -Math.cos(eased.h);
      const x = P.x - hx * back * cp, z = P.z - hz * back * cp, low = P.y - sp * back * (1 - towK) + lerp(CHASE.up, TOW.up * towBack, towK) + DROP.up * dropK;
      let y = low;
      if (ship) {                                // over the ship: so high that the plane is seen past the hat, never in the hull
        const t = Math.min(0.6, TOW.hat / Math.max(1, off + TOW.behind)), top = (ship.r || 36) * TOW.over;
        y += Math.max(0, ship.y + (top + (ship.y - P.y) * t) / (1 - t) - low) * clamp((back - off + 60) / 60, 0, 1) * clamp(towK * 2, 0, 1);
      }
      const f = lerp(60, TOW.look, towK);
      if (towing) V.fly = false;                 // no streaks and trails: they would be round the small plane
      lookFrom(x, y, z, P.x + Math.sin(P.heading) * Math.cos(P.pitch) * f, P.y + Math.sin(P.pitch) * f + 1.5, P.z - Math.cos(P.heading) * Math.cos(P.pitch) * f, P.x, P.z);
      lookDown(dt, cam.rotation.x, DROP.underChase); cam.rotation.x -= tilt;
      cam.rotateZ(-P.roll * lerp(0.22, 0.1, towK));
      return false;
    }
    eased = null;
    const o = Models3D.local(V, 0, EYE_UP, EYE_FWD);
    cam.position.set(o.x, o.y, o.z);
    lookDown(dt, P.pitch, DROP.under);
    cam.rotation.set(P.pitch - tilt, -P.heading, -P.roll * 0.75);
    return true;
  }

  // ---------- shaders before they are needed ----------
  // three.js makes a shader when a mesh is drawn for the first time, a pause of up to half a second. Behind the title every
  // hidden kind of mesh is drawn once into one pixel, one kind a frame
  let cold = null, warmN = 0;
  function warm() {
    if (!cold) {
      const kinds = new Map();
      for (const s of [scene, Models3D.over, Cockpit3D.scene]) s.traverse((o) => {
        if (!o.material) return;
        const key = s.uuid + o.type + o.isInstancedMesh + o.material.uuid;
        if (!kinds.has(key)) kinds.set(key, { s, o });
      });
      cold = [...kinds.values()];
    }
    if (warmN++ % 3 || !cold.length) return;
    const { s, o } = cold.shift(), was = [], count = o.count, cull = o.frustumCulled;
    s.traverse((q) => { if (q !== s && !q.isLight) { was.push(q, q.visible); q.visible = false; } });
    for (let q = o; q !== s; q = q.parent) q.visible = true;
    o.frustumCulled = false;
    if (o.isInstancedMesh) o.count = 1;
    R.setScissorTest(true); R.setScissor(0, 0, 1, 1);
    R.render(s, s === Cockpit3D.scene ? Cockpit3D.camera : cam);
    R.setScissorTest(false);
    if (o.isInstancedMesh) o.count = count;
    o.frustumCulled = cull;
    for (let i = 0; i < was.length; i += 2) was[i].visible = was[i + 1];
  }

  // ---------- a frame ----------
  function render(dt) { frame(dt, G.mode === 'menu'); }
  function menuScene(dt) { frame(dt, true); }
  function frame(dt, menu) {
    dt = dt > 0 ? Math.min(dt, 0.25) : 0;        // the first frame of a page can come with a time below 0
    if (lost) return;
    build(menu ? 9 : 16);
    dress();
    watchSpeed(dt);
    Kit.U.uTime.value = (Kit.U.uTime.value + dt) % 3600;
    const nav = !menu && G.mode === 'play' && G.step ? Mission.nav() : null;
    drop = menu ? null : Models3D.dropPoint(nav);
    if (!drop && (menu || P.state !== 'fly')) dropK = tilt = 0;
    const fresh = menu !== wasMenu || cut || G.time < runT;      // another flight: every eased thing starts anew
    if (fresh || menu) towOn = false;
    if (fresh) { dropK = tilt = towK = 0; eased = shown = null; fov = menu ? 50 : FOV; }
    const inside = menu ? (tourPose(dt), false) : playPose(dt);
    if (fresh) Sky3D.set(menu ? TOUR_ENVS[0] : env, true);      // another flight: no soft change
    wasMenu = menu; cut = false; runT = G.time;
    Sky3D.set(menu ? TOUR_ENVS[Math.floor(tourT / TOUR_ENV_S) % TOUR_ENVS.length] : env);
    // the shake, the wide view of a boost
    const s = Effects3D.shake * Effects3D.shake, t = performance.now() / 1000;
    if (s > 0.001 && dt > 0) { cam.position.x += Math.sin(t * 71) * s * 0.7; cam.position.y += Math.sin(t * 83) * s * 0.7; cam.rotateZ(Math.sin(t * 57) * s * 0.035); }
    const wide = V.fly ? clamp((P.speed - V_CRUISE) / (V_BOOST - V_CRUISE), 0, 1) : 0;
    const show = !menu && G.show;                // into a scene of the story and out of it: a cut
    if (show) fov = SHOW.fov; else if (shown) { shown = null; fov = FOV; } else fov += ((menu ? 50 : FOV + wide * FOV_BOOST) - fov) * (dt > 0 ? ease(4, dt) : 0);
    cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    camAt.copy(cam.position);
    const wind = typeof G.wind === 'object' ? G.wind : null, far = Math.min(8000, Sky3D.fogFar + 100);
    Sky3D.update(dt, cam, wind);
    lean = clamp(lean * (triangles > LEAN.most ? 0.92 : triangles < LEAN.calm ? 1.01 : 1), LEAN.least, 1);
    Terrain3D.update(camAt, QUALITY[quality].detail * lean, far);
    Scenery3D.update(dt, camAt, far);
    const size = towOn ? lerp(1, TOW.size * towBack, towK) : 0;
    Models3D.sync(dt, camAt, V, nav, drop, size);
    Effects3D.update(dt, cam, V, inside);
    // the Swift itself
    swift.visible = !inside;
    if (!inside) { swift.scale.setScalar(!menu && size || 1); swift.position.set(V.x, V.y, V.z); swift.rotation.set(V.pitch, -V.heading, -V.roll); if (P.state !== 'crashed' || menu) swiftProp.rotation.z -= dt * (P.state === 'ground' && !menu ? 14 : 41); }
    if (menu && !queue.length) warm();
    R.info.reset();
    R.clear();
    R.render(scene, cam);
    if (inside) { R.clearDepth(); Cockpit3D.render(R, dt, V, s, dropK); }
    if (drop) R.render(Models3D.over, cam);
    calls = R.info.render.calls; triangles = R.info.render.triangles;
  }

  function project(x, y, z) {
    v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    const front = v.z < -0.5, d = Math.max(0.5, Math.abs(v.z)), k = 1 / Math.tan(cam.fov * Math.PI / 360);
    return { x: (v.x / d * k / cam.aspect * 0.5 + 0.5) * W, y: (0.5 - v.y / d * k * 0.5) * H, front };
  }

  const api = {
    init, resize, render, setEnv, menuScene, project, setQuality, adapt: true,
    stats: () => ({ calls, triangles, left: queue.length, px: R.getPixelRatio() }),
    get view() { return view; }, set view(n) { view = n === 'chase' ? 'chase' : 'cockpit'; },
    // for the checks and the pictures: finish building now; the camera; the renderer
    finish: () => build(1e9), tourOnly: (dt) => tourPose(dt), get camera() { return cam; }, get renderer() { return R; }, get scene() { return scene; }
  };
  return api;
})();
