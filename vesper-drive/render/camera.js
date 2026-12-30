'use strict';
// The eye: Camera.update(car, mode, dt, {alpha, ground}) moves Camera.eye behind (near, far), on the bonnet or round the car (orbit).
// car needs x, y, z, a, speed and may have slip, pitch, roll, air, px…pa. ground(x, z, y) → height, so that the eye never dives into a hill.

const Camera = (() => {
  const eye = new THREE.PerspectiveCamera(58, 16 / 9, 0.15, 4000), at = new THREE.Vector3(), dir = new THREE.Vector3();
  const s = { a: 0, y: 0, fov: 58, t: 0, spin: 0.6, kick: 0, mode: null, fresh: true, back: 0 };
  const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d)), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  function reset() { s.fresh = true; }
  function hit(force) { s.kick = Math.min(1, s.kick + force); }          // a bump, a landing: 0…1
  function update(car, mode, dt, { alpha = 1, ground = null } = {}) {
    const k = car.px === undefined ? 1 : alpha, f = (p, q) => (p === undefined ? q : p + (q - p) * k), x = f(car.px, car.x), y = f(car.py, car.y), z = f(car.pz, car.z), a = car.pa === undefined ? car.a : car.pa + turn(car.a - car.pa) * k;
    const v = Math.abs(car.speed || 0), M = CAMERA[mode] || CAMERA.near, fast = Math.min(1, v / CAMERA.wideAt); s.t += dt; s.kick *= Math.exp(-5 * dt);
    if (mode !== s.mode) { s.mode = mode; s.fresh = true; }
    const want = a + (car.slip || 0) * CAMERA.slipShare * (car.speed < -1 ? 0 : 1);
    if (s.fresh) { s.a = want; s.y = y; s.fov = M.fov; s.back = M.back || 0; s.fresh = false; }
    s.a += turn(want - s.a) * ease(CAMERA.follow, dt); s.y += (y - s.y) * ease(CAMERA.rise + v * 0.1, dt); s.fov += (M.fov + CAMERA.wide * fast * fast * (mode === 'orbit' ? 0 : 1) - s.fov) * ease(4, dt);
    const shake = (Math.max(0, v - CAMERA.shakeFrom) / CAMERA.shakeFrom * CAMERA.shake + s.kick * 0.09) * (mode === 'orbit' ? 0 : 1), sx = Math.sin(s.t * 31) * 0.6 + Math.sin(s.t * 47.3) * 0.4, sy = Math.sin(s.t * 37.7 + 1) * 0.6 + Math.sin(s.t * 53.1) * 0.4; eye.up.set(0, 1, 0);
    if (mode === 'bonnet') {
      const S = car.build && CAR_SHAPES[car.build.car], h = S ? S.belt[S.belt.length >> 1][1] + 0.26 : 1.1, l = S ? S.cabin.A[0] + 0.05 : 0.6; dir.set(Math.sin(a), Math.sin(car.pitch || 0), Math.cos(a)); eye.position.set(x + dir.x * l, y + h + (car.pitch || 0) * l + shake * sy, z + dir.z * l); at.copy(eye.position).addScaledVector(dir, 10); at.y -= 0.45; eye.up.set(Math.cos(a) * Math.sin(car.roll || 0) * -0.6, 1, Math.sin(a) * Math.sin(car.roll || 0) * 0.6).normalize();
    } else if (mode === 'orbit') { s.spin += CAMERA.orbit.turn * dt; eye.position.set(x + Math.sin(s.spin) * M.back, y + M.up, z + Math.cos(s.spin) * M.back); at.set(x, y + M.look, z); } else {
      s.back += (M.back * (1 + 0.10 * fast + (car.boost > 0 ? 0.08 : 0)) - s.back) * ease(3, dt); dir.set(Math.sin(s.a), 0, Math.cos(s.a)); eye.position.set(x - dir.x * s.back + dir.z * shake * sx, s.y + M.up + shake * sy, z - dir.z * s.back - dir.x * shake * sx); at.set(x + dir.x * M.ahead, y * 0.6 + s.y * 0.4 + M.look, z + dir.z * M.ahead);
    }
    if (ground && mode !== 'bonnet') { const g = ground(eye.position.x, eye.position.z, eye.position.y); if (g !== undefined && eye.position.y < g + CAMERA.clear) eye.position.y = g + CAMERA.clear; }
    eye.lookAt(at); if (Math.abs(eye.fov - s.fov) > 0.01) { eye.fov = s.fov; eye.updateProjectionMatrix(); } return eye;
  }
  // a picture from a given place, for tools and photos
  function look(px, py, pz, x, y, z, fov = 40) { eye.up.set(0, 1, 0); eye.position.set(px, py, pz); at.set(x, y, z); eye.lookAt(at); eye.fov = s.fov = fov; eye.updateProjectionMatrix(); s.fresh = true; return eye; }
  function resize(w, h, far) { eye.aspect = w / h; if (far) eye.far = far; eye.updateProjectionMatrix(); }
  return { eye, update, look, reset, hit, resize };
})();
