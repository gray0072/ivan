'use strict';

// ============================================================
// Aeropilot — the Baron's drones and what they shoot. A drone
// (`drone`) hunts the plane, or raids what its `prey` is (the
// school's balloon); it glows before it shoots and its balls fly
// to where the goal will be if it flies straight on: a turn is
// enough to miss them. A `carrier` is slow, fat and lets drones out.
// ============================================================

const Enemies = {
  // o: prey (a prop; absent: the plane), and any field of the target
  drone(x, y, z, o) {
    return Targets.add('drone', x, y, z, Object.assign({ pitch: 0, roll: 0, aim: 0, vy: 0, away: 0, side: rnd() < 0.5 ? -1 : 1,
      wait: rand(0.5, 1) * DRONE.everyS, heading: headingTo(x, z, P.x, P.z) }, o));
  },
  carrier(x, y, z, o) {
    return Targets.add('carrier', x, y, z, Object.assign({ pitch: 0, roll: 0, aim: 0, vy: 0, wait: CARRIER.firstS, brood: [], load: Math.round(CARRIER.load * G.D.enemies),
      hp: Math.round(TARGET_KINDS.carrier.hp * G.D.enemies) }, o));
  },

  // a group in front of the plane or on a side (`a`: from its nose), `d` metres away
  group(n, a, d, o) {
    const h = P.heading + a, out = [];
    for (let i = 0; i < n; i++) {
      const k = (i - (n - 1) / 2) * 55, x = P.x + Math.sin(h) * d + Math.cos(h) * k, z = P.z - Math.cos(h) * d + Math.sin(h) * k;
      out.push(Enemies.drone(x, Math.max(P.y + 60, Terrain.ground(x, z) + 90), z, o));
    }
    return out;
  },

  count() { let n = 0; for (const t of targets) if (!t.dead && (t.kind === 'drone' || t.kind === 'carrier')) n++; return n; },

  // one ball from `a` to where `goal` will be; off: metres beside it
  shoot(a, goal, off, v) {
    v = v || SHOT.v;
    const f = goal === P ? Plane.forward() : null;
    const gv = f ? { x: f.x * P.speed, y: f.y * P.speed, z: f.z * P.speed } : { x: goal.vx || 0, y: goal.vy || 0, z: goal.vz || 0 };
    let t = dist3(a, goal) / v;
    for (let i = 0; i < 3; i++) t = Math.hypot(goal.x + gv.x * t - a.x, goal.y + gv.y * t - a.y, goal.z + gv.z * t - a.z) / v;
    const o = off || 0, x = goal.x + gv.x * t + rand(-o, o) - a.x, y = goal.y + gv.y * t + rand(-o, o) - a.y, z = goal.z + gv.z * t + rand(-o, o) - a.z, l = Math.hypot(x, y, z) || 1;
    Enemies.ball(a, x / l, y / l, z / l, v, goal === P ? null : goal);
  },
  ball(a, dx, dy, dz, v, at) {
    shots.push({ id: nextId++, x: a.x, y: a.y, z: a.z, vx: dx * v, vy: dy * v, vz: dz * v, r: SHOT.r, life: SHOT.life, color: Math.floor(rnd() * 6), at });
    GameEvents.emit('enemyShot', { x: a.x, y: a.y, z: a.z });
  },

  // the balls in the air; called once a frame by the steps that have enemies
  update(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const b = shots[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.life -= dt;
      let gone = b.life <= 0 || b.y < Terrain.ground(b.x, b.z);
      if (!gone && b.at && dist3(b, b.at) < b.at.r + b.r) { gone = true; b.at.hit = (b.at.hit || 0) + 1; }
      if (!gone && P.state === 'fly') {
        // the nearest moment of this frame, both moving
        const f = Plane.forward(), rx = b.x - P.x, ry = b.y - P.y, rz = b.z - P.z;
        const ux = b.vx - f.x * P.speed, uy = b.vy - f.y * P.speed, uz = b.vz - f.z * P.speed, u2 = ux * ux + uy * uy + uz * uz || 1;
        const k = clamp(-(rx * ux + ry * uy + rz * uz) / u2, -dt, 0);
        if (Math.hypot(rx + ux * k, ry + uy * k, rz + uz * k) < b.r + SHOT.hitR) { gone = true; Plane.damage(1, 'shot'); }
      }
      if (gone) shots.splice(i, 1);
    }
  },
  clear() {
    shots.length = 0;
    for (let i = targets.length - 1; i >= 0; i--) if (targets[i].kind === 'drone' || targets[i].kind === 'carrier') targets.splice(i, 1);
  }
};

// turns to a heading and a height, flies on
function droneFly(t, goalH, goalY, v, dt) {
  const turn = clamp(angDiff(goalH, t.heading) * 2, -1, 1) * DRONE.turn;
  t.heading += turn * dt;
  t.roll += (turn / DRONE.turn * 0.8 - t.roll) * ease(4, dt);
  const low = Terrain.ground(t.x, t.z) + DRONE.clear;
  t.vy += (clamp((Math.max(goalY, low) - t.y) * 0.9, -DRONE.climb, DRONE.climb) - t.vy) * ease(3, dt);
  t.speed = t.speed ? t.speed + (v - t.speed) * ease(1.6, dt) : v;
  t.pitch = Math.atan2(t.vy, t.speed);
  t.vx = Math.sin(t.heading) * t.speed;
  t.vz = -Math.cos(t.heading) * t.speed;
  t.x += t.vx * dt; t.z += t.vz * dt;
  t.y = Math.max(t.y + t.vy * dt, low - DRONE.clear / 2);
}

Targets.move.drone = function (t, dt) {
  const prey = t.prey || P, d = Math.hypot(prey.x - t.x, prey.z - t.z), h = headingTo(t.x, t.z, prey.x, prey.z);
  if (t.prey && t.ammo === undefined) t.ammo = DRONE.raidShots[G.difficulty];
  if (t.prey && t.ammo <= 0) {
    // no confetti left: home
    droneFly(t, h + Math.PI, prey.y + 60, DRONE.v, dt);
    t.aim = 0;
    if ((t.home = (t.home || 0) + dt) > DRONE.homeS) t.dead = true;     // Targets.update takes it off the list
    return;
  }
  if (t.prey) {
    // round the balloon, the nose on it
    const ring = d > DRONE.raidR * 1.6 ? 0 : (d < DRONE.raidR * 0.7 ? 2.4 : 1.35) * t.side;
    droneFly(t, h + ring, prey.y + 12 + 10 * Math.sin(t.bob += dt), d > DRONE.far ? DRONE.v * 1.2 : d > DRONE.raidR * 1.6 ? DRONE.v : DRONE.vNear * 0.75, dt);
  } else if (t.away > 0) {
    t.away -= dt;
    droneFly(t, t.awayH, P.y + DRONE.above * 1.5, DRONE.v, dt);
  } else if (Math.abs(angDiff(headingTo(P.x, P.z, t.x, t.z), P.heading)) > DRONE.view) {
    // behind the plane nobody can see it: it overtakes and comes back from the front
    const p = planeIn(DRONE.passS), k = DRONE.passSide * t.side;
    droneFly(t, headingTo(t.x, t.z, p.x + Math.cos(P.heading) * k, p.z + Math.sin(P.heading) * k), P.y + DRONE.above, DRONE.vFar, dt);
  } else {
    const p = planeIn(clamp(d / 220, 0, 2)), ahead = Math.abs(angDiff(headingTo(P.x, P.z, t.x, t.z), P.heading)) < 0.8;
    droneFly(t, headingTo(t.x, t.z, p.x, p.z), P.y + DRONE.above, d > DRONE.far ? DRONE.vFar : ahead ? DRONE.vNear : P.speed * 0.95, dt);
    if (d < DRONE.breakAt) { t.away = DRONE.awayS; t.awayH = t.heading + t.side * rand(0.6, 1.3); t.side = -t.side; }
  }
  if (P.state !== 'fly') { t.aim = 0; return; }
  const seen = !G.D.assist || Math.abs(angDiff(headingTo(P.x, P.z, t.x, t.z), P.heading)) < DRONE.view;
  const facing = t.prey ? d < DRONE.raidR * 2 : seen && Math.abs(angDiff(h, t.heading)) < 0.7 && d < DRONE.see && d > DRONE.near;
  if (facing) t.wait -= dt;
  if (t.wait > 0 || (!facing && !t.aim)) return;
  t.aim += dt / DRONE.chargeS;
  if (t.aim < 1) return;
  t.aim = 0;
  t.wait = (t.prey ? DRONE.raidEveryS : DRONE.everyS) / G.D.fire * rand(0.8, 1.2);
  if (facing && t.prey) t.ammo--;
  if (facing) Enemies.shoot(t, prey, t.prey ? 0 : SHOT.spread * (1 + G.D.assist));
};

Targets.move.carrier = function (t, dt) {
  const prey = t.prey || P, d = Math.hypot(prey.x - t.x, prey.z - t.z);
  droneFly(t, headingTo(t.x, t.z, prey.x, prey.z) + (d < DRONE.raidR * 2.4 ? 1.5 : 0), prey.y + 45, CARRIER.v, dt);
  t.wait -= dt;
  t.aim = clamp(1 - t.wait, 0, 1);
  if (!t.load && !t.brood.some((c) => !c.dead) && (t.home = (t.home || 0) + dt) > DRONE.homeS) { t.dead = true; return; }
  if (t.wait > 0 || !t.load) return;
  t.wait = CARRIER.everyS / G.D.fire;
  t.brood = t.brood.filter((c) => !c.dead);
  if (t.brood.length >= CARRIER.brood) return;
  t.load--;
  t.brood.push(Enemies.drone(t.x - Math.sin(t.heading) * 25, t.y - 12, t.z + Math.cos(t.heading) * 25, { prey: t.prey, heading: t.heading + Math.PI }));
};
