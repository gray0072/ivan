'use strict';

// Vesper Drive — the last look: behind the result of a race that was won, its last seconds once more, seen by three cameras that stand at the road. Any key or
// tap ends it, the buttons of the result work at once. While the race runs the places of all its cars are written into a ring of numbers made once; nothing is
// kept after the result, nothing goes into the save.
//   Replay.note(world, dt) after the steps of the world · Replay.start(world) → true when there is something to show · Replay.look(world, dt, view) before the
//   picture puts the camera and lends the cars their old places · Replay.back(world) right after it gives everything back · Replay.stop()

const Replay = (() => {
  const F = 9, N = Math.ceil(REPLAY.keep * REPLAY.rate), M = REPLAY.cars, D = new Float32Array(N * M * F), T = new Float32Array(N), held = new Float64Array(M * 16), NONE = [], H = [], O = new Float32Array(F);
  let race = null, n = 0, next = 0, t = 0, from = 0, to = 0, on = false, cams = [], away = null, spin = 0, cam = -1;
  // oldest first: the ring is a list that moves by a block when it is full, so a rewind only cuts its end
  function note(world, dt) {
    const r = world.race; if (r !== race) { race = r; n = 0; next = 0; stop(); } if (!r || on || (r.state !== 'run' && r.state !== 'done')) return;
    t = r.state === 'done' ? t + dt : r.t; while (n && T[n - 1] > t) n--; if (n && t - T[n - 1] < 1 / REPLAY.rate - 0.004) return;
    if (n === N) { const cut = N >> 2; T.copyWithin(0, cut); D.copyWithin(0, cut * M * F); n -= cut; }
    T[n] = t; for (let i = 0; i < Math.min(M, r.cars.length); i++) { const c = r.cars[i].car, o = (n * M + i) * F; D[o] = c.x; D[o + 1] = c.y; D[o + 2] = c.z; D[o + 3] = c.a; D[o + 4] = c.pitch || 0; D[o + 5] = c.roll || 0; D[o + 6] = c.speed; D[o + 7] = c.wheels && c.wheels[0] ? c.wheels[0].steer || 0 : 0; D[o + 8] = c.braking ? 1 : 0; } n++;
  }
  function pose(i, s) {
    let a = 0, b = n - 1; while (a < b - 1) { const m = (a + b) >> 1; if (T[m] <= s) a = m; else b = m; } const k = Utils.clamp((s - T[a]) / Math.max(1e-4, T[b] - T[a]), 0, 1), p = (a * M + i) * F, q = (b * M + i) * F, jump = Math.abs(D[p] - D[q]) + Math.abs(D[p + 2] - D[q + 2]) > 14;
    for (let j = 0; j < F; j++) O[j] = jump ? D[(k < 0.5 ? p : q) + j] : j === 3 ? D[p + 3] + Utils.angle(D[q + 3] - D[p + 3]) * k : D[p + j] + (D[q + j] - D[p + j]) * k; return O;
  }
  // three places at the road from which the car can be seen: free of walls, with an open view to its way at the beginning, in the middle and at the end
  function stands(world) {
    const me = race.cars.indexOf(race.me), out = [], c = world.city, part = (to - from) / REPLAY.cams;
    const open = (x, y, z, q) => { const d = Math.hypot(q[0] - x, q[2] - z), m = Math.max(2, Math.ceil(d / 1.5)); for (let i = 0; i < m; i++) { const k = i / m, Y = y + (q[1] + 0.8 - y) * k; if (City.hits(c, x + (q[0] - x) * k, z + (q[2] - z) * k, Y, 0.2, H)) return false; } return true; };
    for (let i = 0; i < REPLAY.cams; i++) {
      const at = [0.12, 0.5, 0.9].map((k) => Float32Array.from(pose(me, from + part * (i + k)))), m = at[1], s = Math.sin(m[3]), q = Math.cos(m[3]); let best = null, score = -1;
      for (const [side, up] of REPLAY.stands) for (const e of i % 2 ? [-1, 1] : [1, -1]) for (const ahead of [6, 14, 0]) { const x = m[0] + s * ahead - q * e * side, z = m[2] + q * ahead + s * e * side, g = City.ground(c, x, z, m[1] + 1).y, y = Math.max(g, m[1] - 1.5) + up; if (Math.abs(g - m[1]) > 4 || City.hits(c, x, z, y, 0.45, H)) continue; const v = at.reduce((a, p) => a + (open(x, y, z, p) ? 1 : 0), 0); if (v > score) { score = v; best = [x, y, z]; } }
      if (best && score > 1) out.push([from + part * i, ...best]);
    }
    return out;
  }
  function start(world) {
    if (!race || world.race !== race || !race.result || !race.result.won || n < REPLAY.rate * 4 || !REPLAY.on[Materials.level]) return false;
    to = T[n - 1]; from = Math.max(T[0], to - REPLAY.time); cams = stands(world); if (cams.length < 2) return false; t = cams[0][0]; on = true; cam = -1; spin = 0; return true;
  }
  function look(world, dt, view) {
    if (!on) return false; t += dt; if (t > to || world.race !== race) { stop(); UI.name === 'result' && UI.def('result').seen(); return false; }
    let k = 0; while (k < cams.length - 1 && cams[k + 1][0] <= t) k++; cam = k; view.mode = 'near'; away = world.traffic; world.traffic = NONE;
    for (let i = 0; i < Math.min(M, race.cars.length); i++) {
      const c = race.cars[i].car, p = pose(i, t), h = i * 16; held[h] = c.x; held[h + 1] = c.y; held[h + 2] = c.z; held[h + 3] = c.a; held[h + 4] = c.pitch; held[h + 5] = c.roll; held[h + 6] = c.px; held[h + 7] = c.py; held[h + 8] = c.pz; held[h + 9] = c.pa; held[h + 10] = c.speed; held[h + 11] = c.braking ? 1 : 0;
      c.x = c.px = p[0]; c.y = c.py = p[1]; c.z = c.pz = p[2]; c.a = c.pa = p[3]; c.pitch = p[4]; c.roll = p[5]; c.speed = p[6]; c.braking = p[8] > 0.5; if (race.cars[i] === race.me) { spin += p[6] * dt / 0.33; const q = cams[k], d = Math.hypot(p[0] - q[1], p[1] - q[2], p[2] - q[3]); Camera.look(q[1], q[2], q[3], p[0], p[1] + 0.6, p[2], Utils.clamp(2 * Math.atan(REPLAY.frame / Math.max(4, d)) * 57.3, 9, 62)); }
      if (c.wheels) for (let w = 0; w < 4 && c.wheels[w]; w++) { held[h + 12 + w] = c.wheels[w].spin || 0; c.wheels[w].spin = held[h + 12 + w] + spin; }
    }
    return true;
  }
  function back(world) {
    if (!away) return; world.traffic = away; away = null;
    for (let i = 0; i < Math.min(M, race.cars.length); i++) { const c = race.cars[i].car, h = i * 16; c.x = held[h]; c.y = held[h + 1]; c.z = held[h + 2]; c.a = held[h + 3]; c.pitch = held[h + 4]; c.roll = held[h + 5]; c.px = held[h + 6]; c.py = held[h + 7]; c.pz = held[h + 8]; c.pa = held[h + 9]; c.speed = held[h + 10]; c.braking = held[h + 11] > 0; if (c.wheels) for (let w = 0; w < 4 && c.wheels[w]; w++) c.wheels[w].spin = held[h + 12 + w]; }
  }
  function stop() { if (!on) return; on = false; cams = []; if (typeof Flow !== 'undefined') Flow.eye(); }
  return { note, start, look, back, stop, stands, get on() { return on; }, get cam() { return cam; }, get cams() { return cams; }, get samples() { return n; } };
})();
