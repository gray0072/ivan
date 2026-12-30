'use strict';

// ============================================================
// Aeropilot — what floats and flies: balloons, drones and the
// rest (TARGET_KINDS), and the plane's guns that shoot them.
// A kind's own movement is in Targets.move[kind](t, dt).
// ============================================================

const Targets = {
  move: {
    // t.rise: nobody needs it any more, it flies away
    balloon(t, dt) { if (t.rise && (t.y0 += 16 * dt) > ALT_MAX) t.dead = true; t.bob += dt; t.y = t.y0 + Math.sin(t.bob * 1.3) * 5; t.x += t.vx * dt; t.z += t.vz * dt; },
    gold(t, dt) { if (t.flee && !t.rise) Targets.flee(t, dt); else Targets.move.balloon(t, dt); }
  },

  add(kind, x, y, z, o) {
    const k = TARGET_KINDS[kind];
    const t = Object.assign({ id: nextId++, kind, x, y, z, y0: y, heading: 0, r: k.r, hp: k.hp, hpMax: k.hp, points: k.points,
      solid: k.solid, bob: rand(0, 6), vx: 0, vz: 0, color: Math.floor(rnd() * 6), dead: false }, o);
    targets.push(t);
    return t;
  },

  // a golden balloon that runs away along its path, and gets tired in the end
  flee(t, dt) {
    const f = t.flee;
    f.t += dt;
    const v = f.v * clamp(1 - (f.t - FLEE_TIRED_S) / 60, 0.6, 1), q = f.track.at(f.d += v * dt);
    t.x = q.x; t.y = q.y; t.z = q.z; t.heading = q.heading;
    t.vx = Math.sin(q.heading) * v; t.vz = -Math.cos(q.heading) * v; t.vy = Math.sin(q.pitch) * v;
  },

  prize(t) {
    if (t.prize === 'coins') { G.stats.coins += PRIZE_COINS; GameEvents.emit('coin', { n: PRIZE_COINS }); }
    else if (t.prize === 'boost') P.boost = 1;
    else if (t.prize === 'heart') P.hp = Math.min(P.hpMax, P.hp + 1);
    GameEvents.emit('prize', { prize: t.prize, x: t.x, y: t.y, z: t.z });
  },

  hit(t, n) {
    if (t.dead || t.shield) return;
    t.hp -= n;
    if (t.hp > 0) { GameEvents.emit('hit', { target: t }); return; }
    t.dead = true;
    G.combo = G.comboT > 0 ? Math.min(COMBO_MAX, G.combo + 1) : 1;
    G.chain = G.comboT > 0 ? G.chain + 1 : 1;
    G.stats.best = Math.max(G.stats.best, G.chain);
    G.comboT = COMBO_S;
    const points = t.points * G.combo;
    G.score += points;
    G.stats.pops++;
    if (t.kind === 'gold') G.stats.gold++;
    if (t.prize) Targets.prize(t);
    P.boost = Math.min(1, P.boost + BOOST_POP);
    GameEvents.emit('pop', { target: t, points, combo: G.combo, chain: G.chain });
  },

  update(dt) {
    if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = G.comboT = G.chain = 0;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      if (!t.dead && Targets.move[t.kind]) Targets.move[t.kind](t, dt);
      if (!t.dead && t.solid && P.state === 'fly' && dist3(t, P) < t.r + 5) {
        if (t.kind === 'balloon' || t.kind === 'gold') Targets.hit(t, 99);   // flown through: it pops all the same
        else { Plane.damage(1, 'target'); Targets.hit(t, 99); }
      }
      if (t.dead) targets.splice(i, 1);
    }
  }
};

const Guns = {
  // the target nearest to the crosshair, within the cone
  findLock() {
    const f = Plane.forward(), cone = G.D.aim * (P.aim || 1);
    let best = null, ba = cone;
    for (const t of targets) {
      if (t.dead || t.shield || t.noLock) continue;
      const dx = t.x - P.x, dy = t.y - P.y, dz = t.z - P.z, d = Math.hypot(dx, dy, dz);
      if (d > AIM_RANGE || d < 1) continue;
      const cos = (dx * f.x + dy * f.y + dz * f.z) / d;
      if (cos <= 0) continue;
      const a = Math.acos(Math.min(1, cos)) - t.r / d;
      if (a < ba) { ba = a; best = t; }
    }
    return best;
  },

  update(dt) {
    const lock = P.state === 'fly' ? Guns.findLock() : null;
    if (lock !== P.lock) { P.lock = lock; if (lock) GameEvents.emit('lock', { target: lock }); }
    P.fireT -= dt;
    if (CTRL.fire && P.state === 'fly' && P.fireT <= 0 && !G.noGuns) Guns.shoot();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      const px = b.x, py = b.y, pz = b.z;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.life -= dt;
      let gone = b.life <= 0 || b.y < Terrain.ground(b.x, b.z);
      if (!gone) for (const t of targets) {
        if (t.dead) continue;
        // the closest point of this frame's path to the target
        const dx = b.x - px, dy = b.y - py, dz = b.z - pz, l2 = dx * dx + dy * dy + dz * dz || 1;
        const k = clamp(((t.x - px) * dx + (t.y - py) * dy + (t.z - pz) * dz) / l2, 0, 1);
        if (Math.hypot(px + dx * k - t.x, py + dy * k - t.y, pz + dz * k - t.z) < t.r + 1.5) { Targets.hit(t, b.dmg); gone = true; break; }
      }
      if (gone) bullets.splice(i, 1);
    }
  },

  shoot() {
    P.fireT = FIRE_EVERY / (P.gunRate || 1);
    let d = Plane.forward();
    if (P.lock) {
      const t = P.lock, time = dist3(t, P) / BULLET_V;
      const dx = t.x + (t.vx || 0) * time - P.x, dy = t.y + (t.vy || 0) * time - P.y, dz = t.z + (t.vz || 0) * time - P.z, l = Math.hypot(dx, dy, dz);
      d = { x: dx / l, y: dy / l, z: dz / l };
    }
    const rx = Math.cos(P.heading) * GUN_SIDE, rz = Math.sin(P.heading) * GUN_SIDE;
    for (const side of [-1, 1]) {
      bullets.push({ x: P.x + rx * side + d.x * 5, y: P.y - 1 + d.y * 5, z: P.z + rz * side + d.z * 5,
        vx: d.x * BULLET_V, vy: d.y * BULLET_V, vz: d.z * BULLET_V, life: BULLET_LIFE, dmg: P.gunDmg || 1 });
    }
    G.stats.shots++;
    GameEvents.emit('shot', {});
  }
};
