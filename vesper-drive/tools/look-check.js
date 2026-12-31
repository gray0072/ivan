#!/usr/bin/env node
'use strict';
// Checks the look without a browser: every car in every variant builds, has no broken numbers, keeps its size and its triangle budget;
// the sky has no jump at any hour and in any weather;
// the camera stays above the ground, never jumps and keeps the car in view on a winding, hilly drive; in the garage the whole car and every part fit the picture. Prints one line per car. Run: node vesper-drive/tools/look-check.js
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const ctx = vm.createContext({ console, THREE: require('../lib/three.min.js'), Materials: { level: 'high', cfg: () => ({}) } });
ctx.THREE.ColorManagement.legacyMode = false;
const names = 'VIEW, CAMERA, CAR_SHAPES, CAR_IDS, TRAFFIC_IDS, CAR_LOOK, CarGeo, CarParts, Car3D, Sky, Camera, Studio';
vm.runInContext(['constants.js', 'data/cars.js', 'data/car-shapes.js', 'render/car-geo.js', 'render/car-parts.js', 'render/car3d.js', 'render/sky.js', 'render/camera.js', 'render/studio.js'].map((f) => fs.readFileSync(path.join(root, f), 'utf8').replace("'use strict';", '')).join('\n') + `\nglobalThis.G = { ${names} };`, ctx);
const { CAR_SHAPES, CAR_IDS, TRAFFIC_IDS, CAR_LOOK, Car3D, Sky, Camera, CAMERA, Studio } = ctx.G; let bad = 0; const fail = (s) => { bad++; console.log('  FAIL ' + s); };
const BUDGET = [[8000, 19500], [2000, 6500], [300, 1500]];

function measure(id, look, detail) {
  const S = Car3D.shapeOf(id), l = Object.assign(Car3D.lookOf({ car: id }), look), t0 = process.hrtime.bigint(), d = Car3D.draw(S, l, detail, detail === 0), ms = Number(process.hrtime.bigint() - t0) / 1e6; let n = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const k in d.P.bags) { const b = d.P.bags[k]; n += b.triangles; for (let i = 0; i < b.p.length; i++) { if (!Number.isFinite(b.p[i]) || !Number.isFinite(b.n[i])) { fail(id + ' ' + JSON.stringify(look) + ' broken number in ' + k); return null; } } if (k === 'paint' || detail === 2) for (let i = 0; i < b.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], b.p[i]); hi[i % 3] = Math.max(hi[i % 3], b.p[i]); } }
  if (detail < 2) n += 4 * Car3D.wheelGeo(l.wheels, S, detail).index.count / 3; return { n, ms, lo, hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}
for (const id of [...CAR_IDS, ...TRAFFIC_IDS]) {
  const S = CAR_SHAPES[id], out = []; let most = 0;
  try {
    for (const detail of S.traffic ? [2] : [0, 1, 2]) { const m = measure(id, {}, detail); if (!m) continue; out.push(m.n + ' tri ' + m.ms.toFixed(0) + ' ms'); const [a, b] = BUDGET[detail]; if (m.n < a || m.n > b) fail(id + ' detail ' + detail + ': ' + m.n + ' triangles, wanted ' + a + '–' + b); if (detail === 0) { if (Math.abs(m.size[2] - S.L) > 0.12) fail(id + ' length ' + m.size[2].toFixed(2) + ' instead of ' + S.L); if (Math.abs(m.hi[1] - S.H) > 0.07) fail(id + ' height ' + m.hi[1].toFixed(2) + ' instead of ' + S.H); out.push('size ' + m.size.map((v) => v.toFixed(2)).join('×')); } }
    if (!S.traffic) { for (const k in CAR_LOOK.variants) for (let v = 1; v < CAR_LOOK.variants[k]; v++) for (const detail of [0, 1]) { const m = measure(id, { [k]: v }, detail); if (m && detail === 0) most = Math.max(most, m.n); } const all = measure(id, { front: 3, rear: 3, bonnet: 3, wing: 3, skirts: 3, wheels: 4, exhaust: 3 }, 0); if (all) { most = Math.max(most, all.n); if (all.n > 20500) fail(id + ' with everything: ' + all.n + ' triangles'); } }
  } catch (e) { fail(id + ': ' + e.stack.split('\n').slice(0, 3).join(' ')); }
  console.log(id.padEnd(8), out.join(' · '), most ? '· most ' + most : '');
}
// the sky: no colour may change by more than a little in 36 seconds of the game's clock
const flat = (s) => [...s.zenith, ...s.horizon, ...s.glow, ...s.light, ...s.ambTop, ...s.fogColor, s.power / 3, s.amb, s.exposure, s.stars, s.lamps, s.fog * 50, ...s.from.map((v) => v * Math.min(1, s.power))]; let worst = 0, where = '';
for (const w of Object.keys(Sky.WEATHER)) { let last = null; for (let h = 0; h <= 24.001; h += 0.01) { const f = flat(Sky.at(h, w)); if (f.some((v) => !Number.isFinite(v))) { fail('sky ' + w + ' ' + h); break; } if (last) f.forEach((v, i) => { const d = Math.abs(v - last[i]); if (d > worst) { worst = d; where = w + ' ' + h.toFixed(2) + ' #' + i; } }); last = f; } }
if (worst > 0.05) fail('the sky jumps by ' + worst.toFixed(3) + ' at ' + where); console.log('sky: largest step ' + worst.toFixed(4) + ' (' + where + ')');
// the camera on a winding road over hills, up to 80 m/s, at 60 pictures a second
{ const THREE = ctx.THREE, hill = (x, z) => 9 * Math.sin(x * 0.011) * Math.cos(z * 0.013), out = []; for (const mode of ['near', 'far', 'bonnet', 'orbit']) { const c = { x: 0, z: 0, y: 0, a: 0, speed: 0, slip: 0, pitch: 0, roll: 0, build: { car: 'k2' } }; let low = 1e9, off = 0, jump = 0, last = null; Camera.reset();
  for (let i = 0; i < 3000; i++) { const t = i / 60; c.speed = Math.min(80, t * 9); c.a = Math.sin(t * 0.7) * 1.6; c.slip = Math.sin(t * 1.9) * 0.5; c.x += Math.sin(c.a) * c.speed / 60; c.z += Math.cos(c.a) * c.speed / 60; c.y = hill(c.x, c.z); const e = Camera.update(c, mode, 1 / 60, { ground: hill }); e.updateMatrixWorld(); const p = e.position; if (![p.x, p.y, p.z, e.fov].every(Number.isFinite)) { fail('camera ' + mode + ': broken number'); break; } low = Math.min(low, p.y - hill(p.x, p.z)); if (mode !== 'bonnet') { const q = new THREE.Vector3(c.x, c.y + 0.6, c.z).project(e); off = Math.max(off, Math.abs(q.x), Math.abs(q.y)); } const rel = [p.x - c.x, p.y - c.y, p.z - c.z]; if (last) jump = Math.max(jump, Math.hypot(...rel.map((v, k) => v - last[k]))); last = rel; }
  out.push(mode + ' ' + low.toFixed(2) + ' m up, ' + off.toFixed(2) + ' off centre, step ' + jump.toFixed(2)); if (low < 0.5) fail('camera ' + mode + ' is ' + low.toFixed(2) + ' m over the ground'); if (off > 0.85) fail('camera ' + mode + ' loses the car'); if (jump > 0.45) fail('camera ' + mode + ' jumps ' + jump.toFixed(2) + ' m'); }
  console.log('camera: ' + out.join(' · ')); }
// the garage: the whole car stands in the picture from every side when no part is chosen, and the part in question when one is; boxes from a phone on its side to a wide screen
{ const THREE = ctx.THREE, v = new THREE.Vector3(), spots = { tyres: 'wheel', wheels: 'wheel', brakes: 'wheel', suspension: 'wheel', engine: 'front', turbo: 'front', gearbox: 'front', bonnet: 'front', front: 'front', lamps: 'front', rear: 'rear', nitro: 'rear', wing: 'rear', exhaust: 'rear' }; let most = 0, who = '';
  const at = (e, x, y, z) => { v.set(x, y + 0.09, z).project(e); return Math.max(Math.abs(v.x), Math.abs(v.y)); };
  for (const id of CAR_IDS) { const S = Car3D.shapeOf(id), W = S.W / 2; for (const q of [0.55, 0.65, 0.9, 1.3, 1.78, 2.4]) {
    for (let k = 0; k < 24; k++) { const g = Studio.seat('all', S); g.a = k * Math.PI / 12; const e = Studio.place(g, q); e.updateMatrixWorld(); let m = 0; for (const x of [-W, W]) for (const y of [0, S.H]) for (const z of [S.zR, S.zF]) m = Math.max(m, at(e, x * (y ? 0.8 : 1), y, z * (y ? 0.6 : 1))); if (m > most) { most = m; who = id + ' in a box ' + q; } }
    for (const p in spots) { const e = Studio.place(Studio.seat(p, S), q); e.updateMatrixWorld(); const m = spots[p] === 'wheel' ? Math.max(...[-1, 1].map((d) => at(e, S.track / 2, S.wheelR, S.wheelbase / 2 + d * S.wheelR))) : at(e, W * 0.5, S.H * 0.45, spots[p] === 'front' ? S.zF : S.zR); if (m > 1) fail('garage: ' + p + ' of ' + id + ' is out of the picture in a box ' + q + ' (' + m.toFixed(2) + ')'); } } }
  if (most > 1) fail('garage: the whole car does not fit, ' + who + ' (' + most.toFixed(2) + ')'); console.log('garage: the car takes at most ' + Math.round(most * 100) + ' % of the picture (' + who + ')'); }
console.log(bad ? bad + ' FAILED' : 'look-check: all good'); process.exit(bad ? 1 : 0);
