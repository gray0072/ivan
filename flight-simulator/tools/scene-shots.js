'use strict';

// Pictures of the 3D world without playing: the islands from the air and low, every sky, both views, every model of a
// mission with test data. A steps file for tools/cdp.js; each line of the log: the picture, draw calls, triangles.
//   node --experimental-websocket tools/cdp.js flight-simulator/tools/scene-shots.js <out-dir> --limit 100
//   SHOTS=islands,envs,views,props,drop,show,tow,beam,menu (default: all) or names of single pictures; SIZE=phone for 873 x 393
// Exits with an error in the log ("OVER") when a picture needs more than 200 draw calls or 220 k triangles.
const CALLS = 200, TRIANGLES = 220000;

// name: [group, sky, x, y, z, heading, pitch, what else to do (code), view]
const SHOTS = {
  west: ['islands', 'morning', -1500, 260, 900, -1.35, -0.12], westLow: ['islands', 'morning', -2700, 60, 760, 1.65, 0], westFields: ['islands', 'day', -3300, 210, 700, 0.75, -0.22],
  harbour: ['islands', 'day', -1250, 170, 260, 1.9, -0.1], town: ['islands', 'evening', -850, 75, 60, 1.6, 0], townNorth: ['islands', 'day', -420, 130, -700, 2.9, -0.1], hill: ['islands', 'morning', 400, 200, 420, -0.6, -0.12],
  palm: ['islands', 'day', 1700, 260, 1900, 3.9, -0.14], palmLow: ['islands', 'day', 1350, 45, 1950, 3.9, 0], pyramid: ['islands', 'evening', 180, 130, 3350, 0.6, -0.05], arch: ['islands', 'day', 1000, 35, 1990, 0.86, 0.02],
  rock: ['islands', 'day', 1900, 330, -500, 2.15, -0.08], crater: ['islands', 'evening', 2500, 560, 80, 2.1, -0.32], rockSouth: ['islands', 'morning', 2200, 120, 1300, 0.9, 0.05],
  frost: ['islands', 'day', -400, 300, -1500, 0.5, -0.05], canyon: ['islands', 'day', -480, 75, -2735, 1.7, 0], canyon2: ['islands', 'morning', 380, 75, -2930, 0.6, 0], castle: ['islands', 'evening', -420, 300, -2900, 0.6, -0.05], igloos: ['islands', 'day', -80, 45, -1900, 0.9, -0.05],
  islet1: ['islands', 'morning', -1650, 130, -750, 2.0, -0.12], nest: ['islands', 'day', 1500, 150, -1250, 0.75, -0.1], high: ['islands', 'day', -1700, 700, 2100, 0.75, -0.3],
  envMorning: ['envs', 'morning', -1200, 110, -60, 1.3, 0], envEvening: ['envs', 'evening', 300, 140, -900, 4.6, 0], envNight: ['envs', 'night', -1450, 120, 60, 1.75, -0.03], envNight2: ['envs', 'night', -1100, 60, 700, 1.35, -0.05], envFog: ['envs', 'fog', -1000, 50, 200, 1.0, 0],
  envAsh: ['envs', 'ash', 1900, 220, 500, 1.6, 0.03], envStorm: ['envs', 'storm', 2100, 200, 900, 1.0, 0], envStorm2: ['envs', 'storm', -1300, 90, 100, 1.7, 0, `Sky3D.lightning(1)`],
  runway: ['views', 'day', -2600, 21, 515.5, 1.75, 0], approach: ['views', 'day', -1220, 125, 745, 1.35, -0.09, `G.landField = 'central'; G.nav = 1`], approachNear: ['views', 'evening', -560, 38, 583, 1.35, -0.08, `G.landField = 'central'; G.nav = 1`], approachNight: ['views', 'night', -900, 90, 658, 1.35, -0.09, `G.landField = 'central'; G.nav = 1`],
  cockpitTurn: ['views', 'day', -1000, 90, -80, 1.2, 0.05, `P.roll = 0.8`], cockpitBoost: ['views', 'day', -900, 60, 500, 1.4, 0, `P.speed = 130; P.boosting = true`], chase: ['views', 'day', -1050, 90, 0, 1.4, 0.05, `P.roll = 0.5`, 'chase'], chaseLow: ['views', 'morning', 900, 12, 2010, 0.9, 0, `P.speed = 130; P.boosting = true; P.skim = 1`, 'chase'], chaseRunway: ['views', 'evening', -2560, 17, 523, 1.75, 0, `P.state = 'ground'; P.t = 0`, 'chase'],
  // down and along the volcano's slope: the camera stays outside the mountain
  chaseSlope: ['views', 'day', 2871, 0, 500, -1.57, -0.3, `P.y = Terrain.ground(P.x, P.z) + 9`, 'chase'], chaseAlong: ['views', 'evening', 3150, 0, 810, 1.57, 0, `P.y = Terrain.ground(P.x, P.z) + 9; P.roll = 0.7`, 'chase'],
  crashSea: ['views', 'day', -1100, 0, 100, 1.4, 0, `P.state = 'crashed'; P.t = 2; GameEvents.emit('crash', { x: P.x, y: 2, z: P.z, water: true })`],
  balloons: ['props', 'day', -900, 150, 900, 2.0, 0, `for (let i = 0; i < 30; i++) T('balloon', 60 + Math.floor(i / 6) * 8, (i % 6 - 2.5) * 28, (Math.floor(i / 6) - 2) * 28, { color: i % 6, prize: [0, 0, 0, 0, 0, 0, 0, 'coins', 'boost', 'heart'][i] }); T('gold', 95, 0, 8)`],
  balloonsNear: ['props', 'morning', -900, 150, 900, 2.0, 0, `for (let i = 0; i < 6; i++) T('balloon', 52, (i % 3 - 1) * 27, (i < 3 ? 13 : -14), { color: i })`],
  rings: ['props', 'day', -900, 100, 900, 1.6, 0, `for (let i = 0; i < 6; i++) O('ring', 110 + i * 120, Math.sin(i) * 60, i * 6, { r: 26, heading: 1.6, state: i ? 'later' : 'next', boost: i === 1 || i === 3, finish: i === 5 }); O('rival', 60, -20, 4, { heading: 1.5, pitch: 0, roll: 0.5, boosting: true, state: 'race' })`],
  marks: ['props', 'evening', -3300, 110, 420, 2.6, -0.2, `O2('mark', -3230, 610, { r: 46, state: 'next' }); O2('mark', -3130, 760, { r: 34, state: 'later' }); drops.push({ kind: 'parcel', x: P.x + 25, y: P.y - 18, z: P.z + 42, heading: 0, t: 1 })`],
  fires: ['props', 'evening', 250, 160, 2850, 1.3, -0.12, `O2('fire', 430, 2560, { r: 20, size: 0.35, state: 'burn' }); O2('fire', 640, 3060, { r: 30, size: 0.9, state: 'burn' }); O2('fire', 560, 2790, { r: 18, size: 0.5, state: 'burn' }); O2('fire', 700, 2880, { r: 18, size: 0, state: 'out' }); for (let i = 0; i < 6; i++) drops.push({ kind: 'water', x: P.x + 40 + i * 3, y: P.y - 12 - i, z: P.z + 10 - i * 2, t: i / 6 })`],
  scoop: ['props', 'evening', 640, 30, 2720, 0.4, -0.05, `O2('scoop', 760, 2560, { r: 130 })`], drones: ['props', 'day', -900, 130, 900, 2.2, 0, `T('drone', 45, -20, 4, { heading: 5, roll: 0.3, pitch: 0, aim: 1 }); T('thief', 42, 12, 0, { heading: 4.4, roll: 0, bag: true, dodging: 1 }); T('carrier', 75, 40, 12, { heading: 5.6, r: 16 }); O('bag', 50, -2, -14, { r: 12, state: 'fall' })`],
  bagSea: ['props', 'morning', -1000, 26, 900, 2.0, -0.05, `O2('boat', P.x + 60, P.z + 20, { r: 8, heading: 1, state: 'sail' }, 0); O2('bag', P.x + 45, P.z + 42, { r: 12, state: 'sea' }, 0); O2('boat', P.x + 90, P.z + 62, { look: 'yacht', state: 'found', heading: 2 }, 0); O2('boat', P.x + 70, P.z + 75, { look: 'fisher', state: 'saved', heading: 4 }, 0)`],
  lights: ['props', 'night', -1200, 40, 700, 0.9, 0.06, `const t = O('tower', 420, 40, 90, { heading: 0.4, len: 74, r: 12, state: 'alarm' }); O('beam', 420, 40, 76, { heading: 3.6, pitch: -0.45, length: 420, angle: 0.09, seen: 0, state: 'sweep' }); O('tower', 560, -190, 110, { heading: 5.4, len: 74, r: 12, state: 'calm' }); O('beam', 560, -190, 96, { heading: 3.0, pitch: -0.35, length: 460, angle: 0.09, seen: 0.9, state: 'hunt' }); O2('lantern', P.x + 170, P.z - 120, { state: 'next', r: 75 }, 0); O2('lantern', P.x + 330, P.z - 330, { state: 'later', r: 75 }, 0)`],
  fogBoat: ['props', 'fog', -1000, 50, 900, 2.0, -0.03, `O2('boat', P.x + 170, P.z + 90, { look: 'sail', state: 'found', heading: 1 }, 0); O('flare', 260, -60, 60, { t: 0.4 })`],
  volcano: ['props', 'ash', 2150, 220, 1050, 0.85, 0.05, `for (let i = 0; i < 4; i++) { const p = O('rock', 130 + i * 70, (i - 1.5) * 60, 40 - i * 8, { r: 15, t: 0.3 + i * 0.2, state: 'fly' }); p.sx = p.x + 40; p.sz = p.z - 30; p.sr = 30; p.sy = Terrain.ground(p.sx, p.sz); } O('cloud', 260, 90, 10, { r: 60, inside: 0 })`],
  friend: ['props', 'morning', -600, 150, 1100, 1.0, 0.02, `O('friend', 62, -14, 4, { heading: 4, r: 17, hp: 10, hpMax: 14, state: 'fly', happy: 1 }); T('drone', 90, 25, 12, { heading: 4, aim: 0.6 })`],
  colossus: ['props', 'day', -300, 320, 1500, 1.0, 0, `const c = O('colossus', 330, 40, 0, { heading: 3.6, pitch: 0, roll: 0, len: 300, r: 36, state: 'proud', wreck: 0, banner: 4, sway: 0.1 }); for (const p of [[-52, -14, 62], [52, -14, 62], [-50, -14, -72], [50, -14, -72]]) { const a = Models3D.local(c, ...p); T0('engine', a, { heading: c.heading, side: Math.sign(p[0]), r: 12, hp: 9, hpMax: 9 }); }`],
  colossusFront: ['props', 'evening', -300, 330, 1500, 1.0, 0, `const c = O('colossus', 300, 0, 0, { heading: 4.6, pitch: 0, roll: 0, len: 300, r: 36, state: 'sinking', wreck: 0.6, banner: 2, sway: 0.3 }); for (const p of [[0, 37, 25], [-36, 4, 48], [36, 4, 48]]) { const a = Models3D.local(c, ...p), o = Models3D.local(c, 0, 0, p[2]); const q = Models3D.local(c, ...p); const at = { x: q.x, y: q.y, z: q.z }, m = Models3D.local(c, 0, 0, p[2]), l = Math.hypot(at.x - m.x, at.y - m.y, at.z - m.z); T0('cannon', at, { nx: (at.x - m.x) / l, ny: (at.y - m.y) / l, nz: (at.z - m.z) / l, r: 9, open: p[0] ? 1 : 0, charge: 0.7 }); } for (let i = 0; i < 9; i++) shots.push({ id: i, x: P.x + 90 + i * 8, y: P.y + 10 * Math.sin(i), z: P.z - 90 + i * 14, r: 5, color: i })`],
  rescue: ['props', 'storm', -300, 230, 1500, 1.0, 0, `const c = O('colossus', 340, 60, 20, { heading: 1.2, pitch: 0.05, roll: 0.1, len: 300, r: 36, state: 'sinking', wreck: 0.8, banner: 0 }); for (const [i, p] of [[-72, 0, -85], [-72, 0, 85], [72, 0, 85], [72, 0, -85]].entries()) { const a = Models3D.local(c, ...p); O0('hook', a, { r: 25, heading: 1.2, state: ['done', 'next', 'later', 'later'][i], i }); } O2('bolt', P.x + 260, P.z + 60, { r: 46, state: 'strike', t: 0 }, 0); O2('bolt', P.x + 200, P.z - 190, { r: 46, state: 'warn', t: 0.5 }, 0)`],
  // something to drop: the ring and the target are seen in every paint, on every ground, from 60 to 110 m
  dropYellow: ['drop', 'evening', -3330, 0, 340, 2.6, 0, `DROP(60, 'yellow', 'mark', 20)`], dropRed: ['drop', 'evening', 250, 0, 2850, 1.3, 0, `DROP(90, 'red', 'fire', 30)`], dropSky: ['drop', 'day', -1000, 0, 900, 2.0, 0, `DROP(110, 'sky', 'boat', 0)`],
  dropMint: ['drop', 'day', 560, 0, 3420, 0.2, 0, `DROP(75, 'mint', 'mark', 0)`], dropPlum: ['drop', 'morning', -80, 0, -1800, 0.9, 0, `DROP(85, 'plum', 'mark', 45)`], dropNight: ['drop', 'fog', -1000, 0, 900, 2.0, 0, `DROP(100, 'night', 'boat', 25)`],
  dropChase: ['drop', 'evening', -3330, 0, 340, 2.6, 0, `DROP(80, 'yellow', 'mark', 0)`, 'chase'], dropDive: ['drop', 'evening', 250, 0, 2850, 1.3, -0.15, `DROP(70, 'red', 'fire', 0); P.roll = 0.35`], dropLow: ['drop', 'evening', -3330, 0, 340, 2.6, 0.08, `DROP(30, 'yellow', 'mark', 0)`],
  // the scenes of the story (G.show) and the tow of mission 12
  showShip: ['show', 'evening', -600, 330, 1500, 1.0, 0, `SHIP(-250, 330, 1300, 3.6, { state: 'proud', banner: 4 }); G.show = { x: 0, y: 0, z: 0, r: 150, t: 2, s: 4, kind: 'colossus' }`], showEnd: ['show', 'evening', 0, 200, 900, 1.0, 0, `SHIP(150, 160, 700, 1.2, { state: 'sinking', wreck: 1, banner: 0, pitch: -0.08 }); G.show = { x: 0, y: 0, z: 0, r: 150, t: 2, s: 4, kind: 'colossus' }`],
  showRocks: ['show', 'storm', 2300, 260, 300, 1.4, 0, `SHIP(2560, 270, 400, 1.7, { state: 'sinking', wreck: 0.9, banner: 0 }); G.show = { x: 0, y: 0, z: 0, r: 150, t: 2, s: 4, kind: 'colossus' }`], showBolt: ['show', 'storm', 1900, 260, -500, 1.4, 0, `O2('bolt', 2100, -420, { r: 46, state: 'strike', t: 0 }, 0); G.show = { x: 2100, y: 40, z: -420, r: 60, t: 2, s: 4, kind: 'bolt' }`],
  showPoint: ['show', 'day', -600, 200, 300, 1.4, 0, `G.show = { x: -330, y: 60, z: 380, r: 30, t: 2, s: 4, kind: 'point' }`],
  tow: ['tow', 'storm', 1500, 235, -790, -1.1, 0, `TOW(0)`], towTurn: ['tow', 'storm', 1190, 200, -380, 2.8, 0, `TOW(0.5); P.roll = 0.6`],
  beamFog: ['beam', 'fog', 0, 0, 0, 0, 0, `BEAM(420, 0.35, 0)`], beamFog2: ['beam', 'fog', 0, 0, 0, 0, 0, `BEAM(300, 0.1, 1.2)`], beamNight: ['beam', 'night', 0, 0, 0, 0, 0, `BEAM(520, 0.3, 0.5)`],
  feather: ['props', 'day', 1000, 35, 1990, 0.86, 0.02, `O('feather', 60, 0, 6, { r: 32, index: 0 }); O('thing', 60, 25, 6, { r: 6 })`]
};

const SETUP = `
  window.__raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  Scene3D.finish(); Scene3D.adapt = false;
  const over = document.getElementById('overlay'); if (over) over.hidden = true;
  for (const e of document.querySelectorAll('body > *:not(canvas):not(script)')) e.style.display = 'none';
  // a target or a prop so far ahead of the plane, right, up; O2: at a place of the map; T0, O0: at a point
  window.ahead = (f, r, u) => ({ x: P.x + Math.sin(P.heading) * f + Math.cos(P.heading) * r, y: P.y + u, z: P.z - Math.cos(P.heading) * f + Math.sin(P.heading) * r });
  window.T0 = (kind, a, o) => { const k = TARGET_KINDS[kind] || { r: 10, hp: 5, points: 1 }; const t = Object.assign({ id: nextId++, kind, x: a.x, y: a.y, z: a.z, heading: 0, r: k.r, hp: k.hp, hpMax: k.hp, color: 0 }, o); targets.push(t); return t; };
  window.T = (kind, f, r, u, o) => T0(kind, ahead(f, r, u), o);
  window.O0 = (kind, a, o) => { const p = Object.assign({ kind, x: a.x, y: a.y, z: a.z }, o); props.push(p); return p; };
  window.O = (kind, f, r, u, o) => O0(kind, ahead(f, r, u), o);
  window.O2 = (kind, x, z, o, y) => O0(kind, { x, y: y === undefined ? Terrain.ground(x, z) : y, z }, o);
  // something to drop so high over the ground, a target "off" metres behind the ring
  window.DROP = (high, paint, what, off) => {
    Progress.data.paint = paint; P.y = Terrain.ground(P.x, P.z) + high; G.dropKind = what === 'fire' ? 'water' : 'parcel'; P.cargo = { kind: G.dropKind, fill: 1, n: 1 };
    const a = Drops.aim(), x = a.x + Math.sin(P.heading) * off, z = a.z - Math.cos(P.heading) * off;
    if (what === 'fire') O2('fire', x, z, { r: 24, size: 0.6, state: 'burn' }); else O2('mark', x, z, { r: 40, state: 'next', on: what === 'boat' ? 'boat' : 'land', heading: P.heading });
  };
  window.SHIP = (x, y, z, heading, o) => { const c = Object.assign({ kind: 'colossus', x, y, z, heading, pitch: 0, roll: 0, len: 300, r: 36, wreck: 0, sway: 0.1 }, o); props.push(c); for (const p of COLOSSUS.engines) if (!c.wreck) T0('engine', Colossus.at(c, p), { heading, side: Math.sign(p[0]), r: 12, hp: 9, hpMax: 9 }); return c; };
  // the tow: the ship on its ropes behind the plane, turned by "lag", the next gates ahead
  window.TOW = (lag) => {
    const h = P.heading - lag; SHIP(P.x - Math.sin(h) * 300, P.y - 25, P.z + Math.cos(h) * 300, h, { state: 'towed', wreck: 0.9, banner: 0 });
    G.step = { type: 'rescue', part: 'tow' };
    const g = [[1750, 260, -900], [1400, 230, -750], [1180, 200, -350], [1120, 170, 120], [1050, 140, 600], [900, 110, 1050]]; let n = 0;
    g.forEach(([x, y, z], i) => { const a = g[i - 1] || [P.x, 0, P.z]; if ((x - P.x) * Math.sin(P.heading) - (z - P.z) * Math.cos(P.heading) > 0) O0('ring', { x, y, z }, { r: 85, heading: headingTo(a[0], a[2], x, z), state: n++ ? 'later' : 'next' }); });
  };
  // the lighthouse from "d" metres, its beam turned by "a" from the eye, looking "off" beside it
  window.BEAM = (d, a, off) => { const l = LANDMARKS.find((x) => x.kind === 'lighthouse'); P.x = l.x; P.z = l.z + d; P.y = 45; P.heading = off * 0.4; Kit.U.uTime.value = (TAU - a) / 0.55 - 0.7; };
  window.nav0 = Mission.nav;
  Mission.nav = () => { if (!G.nav) return null; const f = AIRFIELDS[G.landField]; return { kind: 'runway', x: f.x, y: f.elev, z: f.z, heading: 1.35 }; };
  window.frames = async (n, dt) => { for (let i = 0; i < n; i++) { Scene3D.render(dt); } await new Promise((r) => __raf(r)); Scene3D.render(0); await new Promise((r) => __raf(r)); };
`;

module.exports = async ({ page, phone, desktop, ev, shot, log }) => {
  const want = (process.env.SHOTS || 'islands,envs,views,props,drop,show,tow,beam,menu').split(','), small = process.env.SIZE === 'phone';
  if (small) await phone(873, 393); else await desktop(1280, 720);
  await page('flight-simulator', 1500);
  log(await ev(`(() => { const t = performance.now(); ${SETUP} return 'the rest of the building: ' + Math.round(performance.now() - t) + ' ms'; })()`));
  let over = 0;
  const report = async (name) => { const s = await ev('Scene3D.stats()'), bad = s.calls > CALLS || s.triangles > TRIANGLES; if (bad) over++; log(`${name}: ${s.calls} calls, ${Math.round(s.triangles / 1000)} k triangles${bad ? '   OVER' : ''}`); };
  if (want.includes('menu')) for (const [i, s] of [0, 70, 150, 240].entries()) {
    log(await ev(`(async () => { G.mode = 'menu'; for (let i = 0; i < ${s ? (s - [0, 0, 70, 150][i]) * 5 : 1}; i++) { Scene3D.tourOnly(0.2); } await frames(3, 0.02); return 'ok'; })()`));
    await shot('menu' + i); await report('menu' + i);
  }
  for (const [name, [group, env, x, y, z, heading, pitch, code, view]] of Object.entries(SHOTS)) {
    if (!want.includes(group) && !want.includes(name)) continue;
    const r = await ev(`(async () => {
      clearWorld(); GameEvents.emit('respawn', {}); Object.assign(P, { x: ${x}, y: ${y}, z: ${z}, heading: ${heading}, pitch: ${pitch}, roll: 0, speed: V_CRUISE, boosting: false, state: 'fly', t: 0, hp: 4, hpMax: 4, skim: 0, cargo: null });
      G.show = null; Progress.data.paint = 'yellow'; G.mode = 'play'; G.env = '${env}'; G.nav = 0; G.landField = null; G.step = { type: 'rings' }; G.wind = null; Scene3D.view = '${view || 'cockpit'}'; Scene3D.setEnv('${env}'); Sky3D.set('${env}', true);
      ${code || ''};
      await frames(${/drop|show|tow/.test(group) ? '16, 0.15' : group === 'props' || view || /crash|cockpit/.test(name) ? '26, 0.033' : '3, 0.033'}); return 'ok'; })()`);
    if (r !== 'ok') log(name, r);
    await shot(name); await report(name);
  }
  log(over ? `${over} pictures are OVER the limit` : 'all pictures are within the limit');
};
