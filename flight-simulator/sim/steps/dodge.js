'use strict';

// Step `dodge`: fly to the airfield `field` under the volcano's rocks, in `s` seconds (times D.time), and land.
// clouds: [[x, y, z, r], …] of ash: the plane is slow in them; power: how thick the rocks come (1 is usual).
// A rock is thrown to where the plane will be: any turn is enough; the shadow shows the place. The others of a salvo come
// down beside it. Flying over the crater counts (stats: `crater`), so does a rock that goes past close (`near`).
Steps.dodge = {
  lands: () => true,
  start(s, step) {
    s.land = {};
    Steps.land.start(s.land, step);
    s.v = ISLANDS.find((i) => i.cone).cone;
    s.top = Terrain.height(s.v.x + s.v.crater + 20, s.v.z);
    s.from = { x: P.x, z: P.z };
    s.t = 0;
    s.limit = step.s * G.D.time;
    s.next = 2;
    s.rocks = [];
    s.clouds = (step.clouds || []).map(([x, y, z, r]) => addProp('cloud', x, y, z, { r, inside: 0 }));
  },

  // a rock from the crater comes to a point in T seconds
  throw(s, to, T) {
    const x = s.v.x + rand(-30, 30), y = s.top, z = s.v.z + rand(-30, 30), g = DODGE.g;
    const vx = (to.x - x) / T, vz = (to.z - z) / T, vy = (to.y - y) / T + g * T / 2;
    s.rocks.push(addProp('rock', x, y, z, { r: DODGE.r, vx, vy, vz, spin: rand(1, 4), t: 0, T, age: 0, close: Infinity, state: 'fly',
      sx: to.x, sy: Terrain.ground(to.x, to.z), sz: to.z, sr: DODGE.r * 2.2 }));
    GameEvents.emit('rockLaunch', { x, y, z });
  },
  salvo(s, step) {
    const T = Math.max(rand(...DODGE.flyS), Math.hypot(P.x - s.v.x, P.z - s.v.z) / DODGE.v), p = planeIn(T), f = AIRFIELDS[step.field], landing = Math.hypot(f.x - P.x, f.z - P.z) < APPROACH_SLOW_DIST;
    const n = Math.round(rand(...DODGE.salvo) * G.D.enemies), a0 = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * TAU / Math.max(1, n - 1), off = landing ? DODGE.offLand * rand(1, 1.6) : i ? DODGE.off * rand(1, 1.6) : 0;      // on the approach they only look dangerous
      this.throw(s, { x: p.x + Math.sin(a) * off, y: Math.max(p.y, Terrain.ground(p.x, p.z) + 20), z: p.z + Math.cos(a) * off }, T + i * 0.25);
    }
  },

  flyRocks(s, step, dt) {
    for (let i = s.rocks.length - 1; i >= 0; i--) {
      const r = s.rocks[i];
      r.age += dt;
      r.t = Math.min(1, r.age / r.T);
      r.x += r.vx * dt; r.z += r.vz * dt;
      r.y += r.vy * dt - DODGE.g * dt * dt / 2;
      r.vy -= DODGE.g * dt;
      if (P.state === 'fly') {
        const d = dist3(r, P);
        if (d < r.r + SHOT.hitR) { if (Plane.damage(1, 'rock')) tell(s, step, 'hit'); r.close = -1; }
        else if (r.close >= 0) {
          if (d > r.close && r.close < DODGE.nearR) this.nearMiss(s, step, r);
          else r.close = Math.min(r.close, d);
        }
      }
      if (r.y < r.sy && r.vy < 0) {
        GameEvents.emit('rockSplash', { x: r.x, y: r.sy, z: r.z });
        dropProp(r);
        s.rocks.splice(i, 1);
      }
    }
  },
  nearMiss(s, step, r) {
    r.close = -1;
    G.stats.near++;
    G.score += DODGE.nearPoints;
    P.boost = Math.min(1, P.boost + BOOST_POP);
    GameEvents.emit('nearMiss', { points: DODGE.nearPoints, n: G.stats.near });
    tell(s, step, 'near');
  },

  update(s, dt, step) {
    this.flyRocks(s, step, dt);
    const r = Steps.land.update(s.land, dt, step);
    if (r) return r;
    s.t += dt;
    if (s.t > s.limit && P.state === 'fly') return 'again:The clock was faster than we were. Once more!';
    if (P.state !== 'fly') return;
    if (s.limit - s.t < 25) tell(s, step, 'late');
    s.next -= dt;
    if (s.next <= 0 && Math.hypot(P.x - s.from.x, P.z - s.from.z) > DODGE.calmR * (step.calm || 1)) {
      s.next = DODGE.everyS / (0.5 + G.D.fire / 2) / (step.power || 1) * rand(0.8, 1.2);
      this.salvo(s, step);
      tell(s, step, 'rocks');
    }
    let ash = 0;
    for (const c of s.clouds) {
      const d = Math.hypot(c.x - P.x, c.y - P.y, c.z - P.z);
      c.inside = clamp((c.r - d) / 40, 0, 1);
      ash = Math.max(ash, c.inside);
    }
    if (ash) {
      P.speed += (V_CRUISE * DODGE.ashDrag - P.speed) * ease(DODGE.ashEase * ash, dt);
      P.boost = Math.max(0, P.boost - DODGE.ashBoost * ash * dt);
      tell(s, step, 'ash');
    }
    if (step.crater && !G.stats.crater && Math.hypot(P.x - s.v.x, P.z - s.v.z) < DODGE.craterR) {
      G.stats.crater = 1;
      G.score += DODGE.craterPoints;
      GameEvents.emit('cheer', { x: P.x, y: P.y, z: P.z });
      tell(s, step, 'crater');
    }
  },

  nav(s, step) { return Steps.land.nav(s.land, step); },
  progress(s) { return { text: 'To {field}, quickly!', params: { field: s.land.f.name }, timeLeft: Math.max(0, s.limit - s.t) }; },
  clear(s) {
    Steps.land.clear(s.land);
    for (const p of [...s.rocks, ...s.clouds]) dropProp(p);
  }
};
