'use strict';

// Vesper Drive — the real page played in Chrome: index.html itself, nothing replaced. (tools/flow-check.js looks at every screen, with a stand-in
// for the picture; this one looks at the joints between the real modules.) Four windows at a time:
//   keys   960 × 540: the title is there at once, the city from the worker is the same as the one of the page, new game, the car on the turntable,
//          the wheel with real keys, rewind, reset, camera, a place, the race card, the intro, a race to its end, the result, a part bought in the
//          3D garage, the map, a reload, Continue
//   touch  873 × 393: a player quicker than the loader sees an honest progress, the thumb steers, brake, pause, a race
//   street 800 × 450: a rival of the night is called, raced and paid; power cuts, heats, the marks of a trial, a new day
//   feel   a minute each in Old Vesper, the Glass Quarter and the Lantern Hills by key events along a way: speed, slides, knocks; the camera; the
//          garbage of a minute; the automatic quality
// A steps file for tools/cdp.js, about a minute and a half on four slow processors:
//
//   bash vesper-drive/tools/cpu4.sh node --experimental-websocket tools/cdp.js vesper-drive/tools/play-check.js <out-dir> --port 9381 --wait 1800 --limit 280
//   QUALITY=auto  the picture as on a good card, for screenshots (else low: the checks do not need it and are quicker)
//   ONLY=keys | touch | street | feel     one part · PAGE=<path of an index.html>   another copy of the game
//
// The last line is "play: N checks, 0 failed". Chrome draws in software here: times of the picture say nothing about a real card, those of the sim do.

const path = require('path');
const url = 'file:///' + path.resolve(process.env.PAGE || path.join(__dirname, '..', 'index.html')).replace(/\\/g, '/');

// ---------- in the page ----------
// a driver who has only keys: looks 0.75 s ahead on the way, holds or lets go, brakes before a bend, sees the road 0.12 s late
function keyDriver() {
  const down = {}, set = (code, on) => { if (!!down[code] === !!on) return; down[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); };
  let i = 0, wait = 0, still = 0, back = 0;
  window.Keys = {
    free() { for (const k in down) set(k, false); i = 0; },
    // one look at the road; path: points with x, z
    look(path, dt, loop) {
      if ((wait -= dt) > 0) return; wait = 0.12;
      const c = Flow.player(), v = Math.abs(c.speed), n = path.length; let bd = 1e9, b = i;
      for (let k = -6; k < 26; k++) { const j = loop ? (i + k + n) % n : Math.min(n - 1, Math.max(0, i + k)), d = Math.hypot(path[j].x - c.x, path[j].z - c.z); if (d < bd) { bd = d; b = j; } } i = b;
      const ahead = (m) => { let j = i, s = 0; while (s < m && (loop || j < n - 1)) { const k = (j + 1) % n; s += Math.hypot(path[k].x - path[j].x, path[k].z - path[j].z); j = k; } return path[j]; };
      const to = ahead(5 + v * 0.55), off = Utils.angle(Math.atan2(to.x - c.x, to.z - c.z) - c.a - (c.slip || 0) * -0.4);
      // the sharpest bend within the way to a stand
      let slow = 60; for (let m = 0; m < 12 + v * v / 12; m += 5) { const p = ahead(m), q = ahead(m + 11), r = ahead(m + 22), t = Math.abs(Utils.angle(Math.atan2(r.x - q.x, r.z - q.z) - Math.atan2(q.x - p.x, q.z - p.z))); if (t > 0.06) slow = Math.min(slow, Math.sqrt(8.5 * 13 / t + 13 * m)); }
      still = v < 1.2 ? still + 0.12 : 0; if (still > 0.9) { back = 1.3; still = 0; } const rev = (back -= 0.12) > 0, dead = 0.045, turn = rev ? -off : off;
      set('KeyA', turn > dead); set('KeyD', turn < -dead); set('KeyW', !rev && v < slow); set('KeyS', rev || (v > slow + 2.5 && v > 7));
    },
    get at() { return i; }
  };
  return true;
}
// a minute of driving in a district, stepped faster than the clock: Flow.step reads the real controls and moves the whole game
function minute(district) {
  const w = Flow.world, city = w.city, c = Flow.player(), def = RACES.find((r) => r.district === district && r.kind === 'circuit' && !r.leader && !r.tide), P = Race.build(city, def).pts, dt = 1 / 60;
  Keys.free(); Car.place(c, { x: P[3].x, y: P[3].y, z: P[3].z, a: Math.atan2(P[5].x - P[3].x, P[5].z - P[3].z) });
  const F = { s: 0, m: 0, top: 0, hits: 0, hard: 0, slide: 0, slides: 0, back: 0, off: 0, steer: 0, flips: 0, stand: 0, lag: [], fov: [1e9, 0], turn: 0, eye: 0 }, off = [];
  const on = (n, f) => off.push(Events.on(n, f)), own = (e) => e.car === c;
  on('hit', (e) => { if (own(e)) { F.hits++; if (e.force > 5) F.hard++; } }); on('putBack', (e) => { if (own(e)) F.back++; });
  let sliding = false, ms = 0, worst = 0; Camera.reset();
  for (let k = 0; k < 3600; k++) {
    Keys.look(P, dt, true); const t0 = performance.now(); Flow.step(dt); const t = performance.now() - t0; ms += t; worst = Math.max(worst, t);
    if (Flow.state !== 'drive') { Dialog.clear(); for (let q = 0; q < 60 && UI.hasDialog; q++) UI.press('next'); if (Flow.state !== 'drive') Flow.drive(); }
    const v = Math.abs(c.speed); F.s += dt; F.m += v * dt; F.top = Math.max(F.top, v * 3.6); if (v < 1) F.stand += dt;
    const slip = Math.abs(c.slip || 0) > 0.2 && v > 6; if (slip) { F.slide += dt; if (!sliding) F.slides++; } sliding = slip;
    if (c.surface === 'grass' || c.road < 0) F.off += dt;
    const e = Camera.update(c, 'near', dt, { alpha: 1, ground: (x, z, y) => City.ground(city, x, z, y).y }), lag = Math.abs(Utils.angle(Math.atan2(c.x - e.position.x, c.z - e.position.z) - c.a)); F.turn = Math.max(F.turn, lag); F.fov[0] = Math.min(F.fov[0], e.fov); F.fov[1] = Math.max(F.fov[1], e.fov); if (e.position.y < City.ground(city, e.position.x, e.position.z, e.position.y).y + 0.3) F.eye++;
  }
  Keys.free(); off.forEach((f) => f());
  const r = (x, d = 1) => +x.toFixed(d);
  return { district, race: def.id, km: r(F.m / 1000, 2), kmh: r(F.m / F.s * 3.6), top: r(F.top), knocks: F.hits, hard: F.hard, slides: F.slides, slideS: r(F.slide), offS: r(F.off), standS: r(F.stand), putBack: F.back, camLagDeg: r(F.turn * 57.3), fov: F.fov.map((x) => r(x)), eyeInGround: F.eye, stepMs: r(ms / 3600, 2), worstMs: r(worst) };
}
// how quickly the car answers to a key: s from the press to half and to nine tenths of the turning rate it ends at, by speed
function answer() {
  const w = Flow.world, c = Flow.player(), r = w.city.roads.filter((q) => q.kind === 'motorway' && q.level === 'ground').sort((a, b) => b.length - a.length)[0], out = [], key = (n, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: n }));
  for (const kmh of [40, 80, 130]) {
    const p = City.at(w.city, r.i, r.length * 0.3, 0), dt = 1 / 120, rate = []; Car.place(c, { x: p.x, y: p.y, z: p.z, a: p.a, speed: kmh / 3.6 }); key('KeyW', true); for (let k = 0; k < 24; k++) Flow.step(dt);
    key('KeyA', true); for (let k = 0; k < 96; k++) { Flow.step(dt); rate.push(Math.abs(c.w)); } key('KeyA', false); const top = Math.max(...rate), to = (s) => +(rate.findIndex((v) => v >= top * s) * dt).toFixed(3); let k = 0; for (; k < 240 && Math.abs(c.w) > top * 0.1; k++) Flow.step(dt); key('KeyW', false); out.push({ kmh, half: to(0.5), most: to(0.9), radS: +top.toFixed(2), back: +(k * dt).toFixed(2) });
  }
  return out;
}

module.exports = async (first) => {
  let n = 0, bad = 0;
  const { log, sleep } = first, quality = process.env.QUALITY || 'low', only = process.env.ONLY, is = (ok, text) => { n++; if (!ok) { bad++; log('FAIL ' + text); } return ok; };

  function hands(api, touch) {
    const { ev, send, tap, click } = api, H = {};
    H.until = async (js, s = 20) => { for (let i = 0; i < s * 20; i++) { if (await ev(js) === true) return true; await sleep(50); } return false; };
    let ready = false;
    H.open = async (fresh) => {
      if (!ready) { ready = true; await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!localStorage.getItem('vesperDrive.v1')) localStorage.setItem('vesperDrive.v1', JSON.stringify({ v: 1, lang: 'en', sound: 'off', music: 'off', quality: '${quality}' })); } catch (e) { }` }); }
      await send('Page.navigate', { url }); const t = Date.now(); await H.until(`document.readyState !== 'loading' && typeof UI === 'object' && UI.name === 'title'`, 30);
      if (fresh) { await ev(`localStorage.removeItem('vesperDrive.v1'); Save.load(); Save.data.sound = Save.data.music = 'off'; Save.data.quality = '${quality}'; Save.write(); I18N.set('en'); 1`); }
      return Date.now() - t;
    };
    H.press = async (sel) => { const p = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed'); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!Array.isArray(p)) { is(false, 'nothing to press: ' + sel); return; } await (touch ? tap : click)(...p); await sleep(80); };
    H.quiet = () => ev(`(() => { for (let i = 0; i < 80 && UI.hasDialog; i++) UI.press('next'); Dialog.clear(); return !UI.hasDialog; })()`);
    H.wheel = async (what, s = 60) => { is(await H.until(`!Flow.loading && (Flow.state === 'talk' || Flow.state === 'drive')`, s), what + ': the city is there'); await H.quiet(); is(await H.until(`Flow.state === 'drive' && !UI.hasDialog`), what + ': the wheel is free, ' + await ev(`Flow.state`)); };
    H.hold = (key, code, on) => send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', key, code });
    // a bot brings the race to its end faster than the clock
    H.finish = async (what) => { let r = false; for (let i = 0; i < 60 && !r; i++) r = await ev(`(() => { const w = Flow.world, t = performance.now(); Intro.stop(); if (!w.auto) World.autopilot(w, 1); while (performance.now() - t < 700) { if (!w.race || w.race.state === 'done') { World.autopilot(w, null); return true; } for (let i = 0; i < 60; i++) World.step(w, {}, PHYS.dt); } return false; })()`); is(r === true && await H.until(`UI.name === 'result'`, 30), what + ' ends with its result'); };
    H.lit = async () => ev(`(() => { const R = Scene.renderer, g = R.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, a = new Uint8Array(w * h * 4); Flow.draw(0); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); const s = new Set(); let l = 0; for (let i = 0; i < a.length; i += 4 * 397) { s.add((a[i] >> 4) * 256 + (a[i + 1] >> 4) * 16 + (a[i + 2] >> 4)); l += a[i] + a[i + 1] + a[i + 2]; } return { colours: s.size, light: Math.round(l / (a.length / (4 * 397)) / 3) }; })()`);
    return H;
  }

  // ---------- keys ----------
  async function keys(api) {
    const { ev, shot, key, send } = api, H = hands(api, false), { until, press } = H;
    await api.desktop(960, 540);
    log('keys: the title after ' + await H.open(true) + ' ms'); is(await ev(`!document.getElementById('screen').hidden && Flow.state === 'title'`), 'the title is on the screen'); await shot('title');
    is(await until(`!!CityLoad.city`, 60), 'the city is built behind the title'); log('keys: the city by the ' + await ev(`CityLoad.by + ' in ' + CityLoad.ms + ' ms ' + CityLoad.why`)); is(await ev(`CityLoad.by`) === 'worker', 'the worker did it, from file:// too');
    const same = await ev(`(() => { const t = performance.now(), d = City.compile(CITY), ms = Math.round(performance.now() - t), c = CityLoad.city, R = Utils.rng(5); let bad = 0; for (let i = 0; i < 4000; i++) { const x = -2650 + R() * 5300, z = -2150 + R() * 4300, a = JSON.stringify(City.ground(c, x, z, null)), b = JSON.stringify(City.ground(d, x, z, null)); if (a !== b || City.hits(c, x, z, 5, 2, []) !== City.hits(d, x, z, 5, 2, []) || c.nodesNear(x, z, 70).length !== d.nodesNear(x, z, 70).length) bad++; } return [bad, ms]; })()`); is(same[0] === 0, 'the city of the worker is that of the page: ' + same); log('keys: the page alone would need ' + same[1] + ' ms');
    await press('[data-act="fresh"]'); is(await until(`UI.name === 'start'`), 'New game asks for a car'); is(await until(`!!(Studio.car)`), 'the car stands on the turntable'); await sleep(900); await press('[data-act="pick"][data-arg="civet"]'); await sleep(1500); await shot('start');
    const t0 = Date.now(); await ev(`(() => { window._t = 0; const f = Scene.frame; let n = 0; Scene.frame = function (...a) { const r = f.apply(this, a); if (!n++) window._t = performance.now(); return r; }; window._from = performance.now(); return 1; })()`).catch(() => 0); await press('[data-act="take"]'); await until(`window._t > 0`, 60); log('keys: from "Take" to the first frame ' + Math.round(await ev(`window._t - window._from`)) + ' ms (seen after ' + (Date.now() - t0) + ')' + await ev(`typeof CityView === 'undefined' ? '' : ', the houses ' + JSON.stringify(CityView.stats)`));
    is(await until(`UI.hasDialog`, 20), 'the story begins'); await shot('first-talk'); await H.wheel('new game'); is(await ev(`!Studio.car && Career.car(Save.data).car === 'civet' && Career.car(Save.data).look.paint.a === '#c01f3a'`), 'the turntable is empty again, the red Civet is ours'); await sleep(500); await shot('drive'); const p = await H.lit(); is(p.colours > 12, 'there is a picture: ' + JSON.stringify(p));
    // real keys
    const at = () => ev(`(() => { const c = Flow.player(); return { x: c.x, z: c.z, v: c.speed, a: c.a, t: Flow.world.t }; })()`), a = await at(); await H.hold('w', 'KeyW', true); await sleep(2500); const b = await at(); is(b.v > 4 && Math.hypot(b.x - a.x, b.z - a.z) > 3, 'W drives: ' + b.v.toFixed(1) + ' m/s after ' + (b.t - a.t).toFixed(1) + ' s of the game'); await H.hold('a', 'KeyA', true); await sleep(700); const c = await at(); is(Math.sin(c.a - b.a) > 0.01, 'A turns to the left: ' + (c.a - b.a).toFixed(2)); await H.hold('a', 'KeyA', false); await H.hold('w', 'KeyW', false); await H.hold(' ', 'Space', true); await sleep(1200); is((await at()).v < c.v, 'Space brakes'); await H.hold(' ', 'Space', false);
    const eye = `(() => { const e = Camera.eye.position, c = Flow.player(); return Math.round(Math.hypot(e.x - c.x, e.z - c.z) * 10) / 10; })()`, m = []; for (const there of ['> CAMERA.far.back - 0.6', '< 2.5', '> 2.5']) { await key('c', 'KeyC'); await until(eye + there, 5); await sleep(350); m.push(await ev(eye)); } is(m[0] > m[2] + 1.4 && m[1] < 2.5, 'C changes the camera (far, bonnet, near): ' + m);
    // the page itself watches its clock: the four windows share a process, and an answer may come seconds late
    await ev(`(() => { let last = Flow.world.t; window._gone = 0; (function look() { const t = Flow.world.t; if (t < last) window._gone = last - t; else { last = t; requestAnimationFrame(look); } })(); return 1; })()`); await key('r', 'KeyR'); is(await until(`window._gone > 1`, 10), 'R goes back in time: ' + (await ev(`window._gone`)).toFixed(1) + ' s');
    is(await ev(`(() => { const c = Flow.player(); Car.place(c, { x: c.x + 60, y: c.y + 1, z: c.z + 35, a: c.a }); World.reset(Flow.world); return City.ground(Flow.world.city, c.x, c.z, c.y).road >= 0; })()`), 'a reset stands the car on a road');
    // a place, its card, a race
    await ev(`(() => { const g = Flow.world.city.places.find((p) => p.id === 'race-old'); Car.place(Flow.player(), { x: g.x, y: g.y, z: g.z, a: g.a }); return 1; })()`); is(await until(`HUD.place && HUD.place.type === 'race'`), 'the gate of the races is felt'); await sleep(600); await H.quiet(); await until(`Flow.state === 'drive'`); await shot('place'); await key('Enter', 'Enter'); is(await until(`UI.name === 'card'`), 'Enter opens the race card'); await H.quiet(); await sleep(200); await shot('card');
    await ev(`(() => { const r = Trips.races('old').find((x) => x.kind === 'circuit' && Career.raceInfo(Save.data, Trips.rule(x)).ok); UI.open('card', { race: r.id }); return 1; })()`); await ev(`(() => { const d = Intro.step; let n = 0; Intro.step = (dt, i) => d.call(Intro, Intro.on && !n++ ? INTRO.hold + 0.01 : Math.min(dt, 0.004), i); return 1; })()`); /* a long flight: an answer may come seconds late */ await press('[data-act="start"]'); await H.quiet(); is(await until(`!!Flow.world.race && Flow.state === 'drive'`), 'the race is on the road'); is(await ev(`Intro.on`), 'the camera flies along the grid'); const g0 = await ev(`Flow.world.race.t + Flow.world.race.wait`); await sleep(700); is(await ev(`['actBtn', 'hudSpeed', 'hudMap'].every((id) => { const e = document.getElementById(id); return e.hidden || getComputedStyle(e).visibility === 'hidden'; })`), 'the HUD waits while the camera flies'); await shot('intro'); is(await ev(`Flow.world.race.t + Flow.world.race.wait`) === g0, 'the race waits for it'); await key('Enter', 'Enter'); is(await until(`!Intro.on`, 3), 'Enter goes on at once');
    is(await until(`Flow.world.race.state === 'run'`, 40), 'the count runs down to go'); await H.hold('w', 'KeyW', true); is(await until(`Flow.player().speed > 9`, 30), 'the race can be driven'); await shot('race'); await H.hold('w', 'KeyW', false); await H.finish('the race'); await sleep(200); await shot('result');
    await press('[data-act="on"]'); await H.wheel('after the race');
    // the garage
    const before = await ev(`Scene.info()`); await ev(`Save.data.credits += 5000; const g = Flow.world.city.places.find((p) => p.id === Flow.world.city.garage); Car.place(Flow.player(), { x: g.x, y: g.y, z: g.z, a: g.a }); 1`); await until(`HUD.place && HUD.place.type === 'garage'`); await sleep(500); await H.quiet(); await until(`Flow.state === 'drive'`); await key('Enter', 'Enter'); is(await until(`UI.name === 'garage' && !!Studio.car`), 'the garage has the 3D car'); await H.quiet(); await press('[data-act="sel"][data-arg="engine"]'); await press('[data-act="level"][data-arg="1"]'); await sleep(1500); await shot('garage-part'); const l0 = await ev(`Career.car(Save.data).parts.engine`), m0 = await ev(`Save.data.credits`); await press('[data-act="buy"]'); is(await ev(`Career.car(Save.data).parts.engine`) === l0 + 1 && await ev(`Save.data.credits`) < m0, 'the engine is bought'); await H.quiet();
    await press('[data-act="tab"][data-arg="look"]'); const paint = await ev(`(() => { const b = [...document.querySelectorAll('.swatch:not(.on)')].find((x) => !x.querySelector('svg')); b.id = 'tryme'; return b.dataset.arg; })()`), k0 = await ev(`Studio.car.uuid`); await press('#tryme'); is(await ev(`Studio.car.uuid`) !== k0, 'another colour is on the car at once: ' + paint); await sleep(1500); await shot('garage-paint'); const box = await ev(`(() => { const r = document.querySelector('.mid').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); for (const [type, dx] of [['mousePressed', 0], ['mouseMoved', 60], ['mouseMoved', 130], ['mouseReleased', 130]]) await send('Input.dispatchMouseEvent', { type, x: box[0] + dx, y: box[1], button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }); await sleep(900); await shot('garage-turned');
    // the visits happen between two frames: the street does not move, so what is more afterwards is of the garage
    await ev(`Flow.drive(); 1`); await H.quiet(); await until(`Flow.state === 'drive'`); const mem = await ev(`(() => { const n = () => { Flow.draw(0.016); CityView.settle(Camera.eye.position); Flow.draw(0.016); const i = Scene.info();      // all streets there: a street that comes in is no leak
      return [i.geometries, i.textures]; }, out = [n()]; for (let i = 0; i < 4; i++) { Flow.open('garage', { focus: null }); for (let k = 0; k < 40 && UI.hasDialog; k++) UI.press('next'); UI.press('tab', 'look'); for (const w of ['wing', 'front', 'rear']) { UI.press('sel', w); UI.press('try', String(1 + i % 3)); Flow.draw(0.016); } Flow.drive(); out.push(n()); } return out; })()`); log('keys: geometries, textures: before the garage ' + [before.geometries, before.textures] + ', in the street and after each of four visits ' + JSON.stringify(mem)); is(mem[4][0] <= mem[1][0] && mem[4][1] <= mem[1][1], 'a visit to the garage leaves nothing behind: ' + JSON.stringify(mem)); is(await ev(`(() => { const v = Scene.renderer.getViewport(new THREE.Vector4()); return Math.abs(v.z - innerWidth) < 2 && Math.abs(v.w - innerHeight) < 2; })()`), 'the city has the whole window again');
    // the map, the save
    await key('m', 'KeyM'); is(await until(`UI.name === 'map'`), 'M opens the map'); await H.quiet(); await sleep(500); await shot('map'); await key('Escape', 'Escape'); await H.wheel('out of the map');
    await ev(`Flow.pause(); 1`); const pic = `JSON.stringify([Save.data.credits, Save.data.day, Save.data.cars, Save.data.career.runs, Save.data.pos])`, was = await ev(pic), kept = `(() => { const t = localStorage.getItem('vesperDrive.v1'); return t ? t.length + (JSON.parse(t).pos ? ' with a place' : ' without a place') : 'nothing'; })()`; log('keys: written ' + await ev(`Save.write()`) + ', in the storage ' + await ev(kept)); log('keys: after the reload the title is there in ' + await H.open(false) + ' ms, in the storage ' + await ev(kept)); is(await ev(pic) === was, 'a reload loses nothing'); await press('[data-act="go"]'); is(await ev(`Flow.loading`) === true, 'Continue shows the curtain while the city is built'); await H.wheel('Continue'); is(await ev(`(() => { const p = Save.data.pos, c = Flow.player(); return Math.hypot(p.x - c.x, p.z - c.z) < 3; })()`), 'the car stands where it stood'); await sleep(300); await shot('continue');
  }

  // ---------- touch ----------
  async function touch(api) {
    const { ev, shot, send } = api, H = hands(api, true), { until, press } = H, t = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    await api.phone(873, 393); await H.open(true); await ev(`(() => { const e = document.getElementById('curtainN'); window._seen = []; new MutationObserver(() => { const v = parseInt(e.textContent); if (Flow.loading && v !== _seen[_seen.length - 1]) _seen.push(v); }).observe(e, { childList: true, characterData: true, subtree: true }); Flow.begin('pip'); return 1; })()`);
     for (let i = 0; i < 400; i++) { if (!(await ev(`!!Flow.loading`))) break; if (i === 3) await shot('phone-loading'); await sleep(40); } const seen = await ev(`window._seen`); log('touch: the progress a quick player sees: ' + seen.join(' ')); is((seen.length > 1 || seen[0] === 100 /* the city was ready before him */) && seen.every((v, i) => !i || v >= seen[i - 1]), 'the progress goes on and never goes back');
    await H.open(true); await shot('phone-title'); await press('[data-act="fresh"]'); await until(`UI.name === 'start'`); await sleep(1200); await shot('phone-start'); await press('[data-act="take"]');
    await H.wheel('new game with a finger'); const a = await ev(`Flow.player().a`); await t('touchStart', [[200, 250, 1]]); await t('touchMove', [[245, 252, 1]]); await sleep(2600); const i = await ev(`(() => { const c = Flow.player(); return { a: c.a, v: c.speed, device: Input.device }; })()`); await shot('phone-drive'); is(i.v > 3 && i.device === 'touch', 'the gas is automatic: ' + i.v.toFixed(1) + ' m/s'); is(Math.sin(i.a - a) < -0.02, 'the thumb to the right turns to the right: ' + (i.a - a).toFixed(2)); await t('touchEnd', []);
    const br = await ev(`(() => { const r = document.getElementById('tBrake').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); const v0 = await ev(`Flow.player().speed`); await t('touchStart', [[...br, 2]]); await sleep(900); const v1 = await ev(`Flow.player().speed`); is(v1 < v0, 'the brake button brakes: ' + v0.toFixed(1) + ' to ' + v1.toFixed(1) + ' m/s'); await t('touchEnd', []);
    const def = `RACES.find((r) => r.district === 'old' && r.kind === 'sprint' && !r.leader)`; await H.quiet(); await until(`Flow.state === 'drive'`); await ev(`(() => { const def = ${def}; const s = Intro.start, d = Intro.step; window._intro = 0; Intro.start = function (...a) { const r = s.apply(this, a); window._intro = Intro.on ? 1 : 0; return r; }; Intro.step = (dt, i) => (dt = Math.min(dt, 0.004), d.call(Intro, dt, i)); Flow.race({ type: 'race', def, rule: Trips.rule(def), rivals: Trips.field(def) }); return 1; })()`); await H.quiet(); is(await until(`window._intro === 1 && Intro.on`), 'a race with a finger has its intro'); await sleep(900); await shot('phone-intro'); await press('#introKey'); is(await until(`!Intro.on`, 5), 'a tap skips it'); await until(`Flow.world.race.state === 'run'`, 40); await sleep(1500); await shot('phone-race'); await press('#pauseBtn'); is(await until(`UI.name === 'pause'`), 'the pause'); await press('[data-act="leaveRace"]'); await H.wheel('out of the race'); await ev(`Flow.open('garage', { focus: null }); 1`); await H.quiet(); await sleep(1500); await shot('phone-garage'); await ev(`Flow.drive(); 1`);
  }

  // ---------- street ----------
  // a rival of the night is called with the lamps, raced and paid; the light of a district, the heats of a drag and the marks of a trial are said
  async function street(api) {
    const { ev, shot, key } = api, H = hands(api, false), { until } = H; await api.desktop(800, 450); await H.open(true); await ev(`Save.data.hints = false; Flow.begin('civet'); 1`); await H.wheel('street');
    const met = await ev(`(() => { const w = Flow.world, c = w.player.car; w.clock.hour = 22.5; const put = (o, d, back) => { const x = o.x - Math.sin(o.a) * d, z = o.z - Math.cos(o.a) * d; Car.place(c, { x, y: City.ground(w.city, x, z, d < 40 ? o.y : null).y, z, a: o.a + (back ? Math.PI : 0) }); };
      for (let k = 0; k < 9600 && !w.cruisers.length; k++) World.step(w, {}, PHYS.dt); const q = w.cruisers[0]; if (!q) return 'nobody is out'; for (let k = 0; k < 2400 && !q.near; k++) { if (k % 240 === 0) put(q.c, TRAFFIC.ring.near + 15, true); World.step(w, {}, PHYS.dt); } if (!q.near) return 'he never comes near'; put(q.c, 14); c.speed = 8; window._q = q; return ''; })()`); is(met === '', 'a rival drives in the street at night: ' + met);
    // he drives on while the real loop runs, so the car is set behind him until the prompt is there
    is(await until(`(() => { const o = _q.c, c = Flow.player(); if (Math.hypot(o.x - c.x, o.z - c.z) > 40) Car.place(c, { x: o.x - Math.sin(o.a) * 14, y: o.y, z: o.z - Math.cos(o.a) * 14, a: o.a }); return !!HUD.place && HUD.place.type === 'rival'; })()`), 'beside him the HUD offers a race'); await shot('street-rival');
    is(await ev(`(() => { const k = (n) => dispatchEvent(new KeyboardEvent(n, { code: 'KeyL', bubbles: true })); k('keydown'); const a = Input.read(0.001).lights; k('keyup'); return a && !Input.read(0.001).lights; })()`), 'L is the lamps'); await ev(`window._cr = Save.data.credits; window._met = Board.row(Save.data.board, _q.id).met.won; 1`);
    // Enter in the same moment in which the prompt is there and he is near: between two answers of the page he may be far away
    is(await until(`(() => { if (Flow.world.hail || Flow.world.race) return true; const o = _q.c, c = Flow.player(), d = Math.hypot(o.x - c.x, o.z - c.z); if (d > 30) Car.place(c, { x: o.x - Math.sin(o.a) * 14, y: o.y, z: o.z - Math.cos(o.a) * 14, a: o.a }); else if (HUD.place && HUD.place.type === 'rival') for (const n of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(n, { key: 'Enter', code: 'Enter', bubbles: true })); return false; })()`), 'he answers'); await sleep(300); await shot('street-hail');
    is(await until(`!!Flow.world.race && !!Trips.now && Trips.now.type === 'duel' && Trips.now.street`, 20), 'the duel starts by itself and is counted as a trip'); await H.finish('the street duel'); is(await ev(`Trips.now.result.won && Save.data.credits > _cr && Board.row(Save.data.board, _q.id).met.won === _met + 1 && Trips.now.result.cars[0].me && Trips.now.result.cars[0].place === 1`), 'it is paid and the Board remembers it'); await shot('street-result'); await ev(`UI.press('on'); 1`); await H.wheel('after the duel'); is(await ev(`!Flow.world.race && !Trips.now`), 'the street is free again');
    // texts of the events, in three languages
    const say = await ev(`(() => { const out = []; for (const l of ['en', 'ru', 'sv']) { I18N.set(l); for (const [n, e] of [['dark', { state: 'warn', district: 'old', hours: 0.8 }], ['dark', { state: 'on', district: 'old', hours: 2 }], ['dark', { state: 'off', district: 'old', hours: 0 }], ['heat', { n: 1, of: 3, win: true, won: 1, lost: 0, time: 12, rival: 13 }], ['hailOff', { id: _q.id }]]) { Events.emit(n, e); out.push(document.getElementById('hudMsg').textContent); } } I18N.set('en'); return out; })()`); log('street: ' + say.join(' | ')); is(new Set(say).size >= 14 && say.every((x) => x && !/undefined|NaN|\{/.test(x)), 'light, heats and a lost rival are said in three languages');
    const card = await ev(`(() => { const d = RACES.find((r) => r.district === 'old' && r.kind === 'trial' && !r.leader) || RACES.find((r) => r.kind === 'trial' && !r.leader), t = Career.targets(d, Career.rating(Career.car(Save.data)), Save.data); Flow.open('card', { race: d.id }); const x = document.querySelector('#screen .cardPage').textContent; Flow.drive(); return [d.id, t.map((v) => UI.time(v, 0)), t.every((v) => x.includes(UI.time(v, 0))), d.par]; })()`); is(card[2], 'the card shows the marks for this car: ' + JSON.stringify(card)); await H.quiet();
    is(await ev(`(() => { const w = Flow.world, b = Save.data.board.day; Flow.drive(); w.clock.hour = 23.98; for (let k = 0; k < 400; k++) { World.step(w, {}, PHYS.dt); Career.now(w); } Flow.clock(); return w.clock.day === Save.data.day && Save.data.board.day > b; })()`), 'a new day is counted once the clock passes midnight');
  }

  // ---------- feel ----------
  async function feel(api) {
    const { ev, send } = api, H = hands(api, false); await api.desktop(320, 180); await H.open(true); await ev(`Save.data.hints = false; Flow.begin('pip'); 1`); await H.wheel('feel'); await ev(`(${keyDriver})()`);
    // the page's own loop stands still while these run; every number is of the time of the game
    log('feel: answer to a key ' + JSON.stringify(await ev(`(${answer})()`)));
    for (const d of ['old', 'glass', 'hills']) { const r = await ev(`(${minute})('${d}')`); log('feel: ' + JSON.stringify(r)); is(r && r.kmh > 25, d + ': a minute with keys gets somewhere'); is(r && r.eyeInGround === 0, d + ': the camera never dives into the ground'); is(r && r.stepMs < 4, d + ': the step of a frame costs under 4 ms: ' + (r && r.stepMs)); }
    // garbage: what 10 s of the game allocate, by function
    await H.quiet(); await send('HeapProfiler.enable'); await send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await ev(`(() => { World.autopilot(Flow.world, 0.6); for (let k = 0; k < 600; k++) Flow.step(1 / 60); return 1; })()`); const sim = await send('HeapProfiler.stopSampling');
    await send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await ev(`(() => { for (let k = 0; k < 40; k++) Flow.draw(1 / 60); return 1; })()`); const pic = await send('HeapProfiler.stopSampling');
    const sum = (r, frames) => { const by = {}; let all = 0; (function walk(n) { const k = (n.callFrame.functionName || '?') + ' ' + n.callFrame.url.split('/').pop().replace(/\?.*/, '') + ':' + (n.callFrame.lineNumber + 1); by[k] = (by[k] || 0) + n.selfSize; all += n.selfSize; n.children.forEach(walk); })(r.result.result ? r.result.result.profile.head : r.result.profile.head); return (all / frames / 1024).toFixed(1) + ' kB a frame: ' + Object.entries(by).sort((p, q) => q[1] - p[1]).slice(0, 9).map(([k, v]) => k + ' ' + (v / frames / 1024).toFixed(2)).join(' · '); };
    log('feel: garbage of the step ' + sum(sim, 600)); log('feel: garbage of the picture ' + sum(pic, 40)); await ev(`World.autopilot(Flow.world, null); 1`);
    // the automatic quality: slow frames bring the resolution down, quick ones up again, in between it rests
    const q = await ev(`(() => { Save.data.quality = 'auto'; Scene.setQuality('auto'); const out = [], go = (dt, s) => { for (let t = 0; t < s; t += dt) Scene.frame(Flow.world, { mode: 'near' }, dt, 1); out.push([Math.round(1 / dt), +Scene.info().share.toFixed(2)]); }; go(1 / 20, 9); go(1 / 45, 3); go(1 / 60, 24); return { level: Scene.info().quality, steps: out }; })()`); log('feel: automatic quality [frames a second, share of the resolution] ' + JSON.stringify(q)); is(q.steps && q.steps[0][1] < 0.8 && q.steps[2][1] > q.steps[0][1], 'the resolution goes down when it is slow and comes back');
  }

  const parts = [['keys', keys], ['touch', touch], ['street', street], ['feel', feel]].filter(([k]) => !only || only.split(',').includes(k));
  const tabs = []; for (let i = 0; i < parts.length; i++) tabs.push(i ? await first.tab() : first);
  await Promise.all(parts.map(async ([k, run], i) => { const t = Date.now(); try { await run(tabs[i]); } catch (e) { is(false, k + ' stopped: ' + (e && e.stack || e)); } log(k + ': ' + ((Date.now() - t) / 1000).toFixed(0) + ' s'); }));
  log('play: ' + n + ' checks, ' + bad + ' failed');
  if (bad) throw new Error(bad + ' failed');
};
