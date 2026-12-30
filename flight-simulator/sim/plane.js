'use strict';

// ============================================================
// Aeropilot — the Swift: how it flies, takes off, lands, touches
// the ground and crashes. Reads CTRL, changes P, emits events.
// ============================================================

const Plane = (() => {
  function reset(o) {
    Object.assign(P, { x: 0, y: 200, z: 0, heading: 0, pitch: 0, roll: 0, vy: 0, speed: V_CRUISE, boosting: false,
      state: 'fly', t: 0, lock: null, invuln: 0, fireT: 0, field: null, skim: 0, wake: false, bounce: 0, hold: false }, o);
  }

  // on a runway, at its start, ready to take off; `end` = 1: from the other end
  function onRunway(id, end) {
    const f = AIRFIELDS[id], h = f.heading + (end ? Math.PI : 0), k = RUNWAY_LEN / 2 - 30;
    reset({ x: f.x - Math.sin(h) * k, z: f.z + Math.cos(h) * k, y: f.elev + PLANE_CLEAR, heading: h, speed: 0, state: 'ground', field: f });
  }

  function forward() {
    const c = Math.cos(P.pitch);
    return { x: Math.sin(P.heading) * c, y: Math.sin(P.pitch), z: -Math.cos(P.heading) * c };
  }

  function damage(n, by) {
    if (P.invuln > 0 || P.state !== 'fly') return false;
    P.hp = Math.max(G.safe ? 1 : 0, P.hp - n);
    P.invuln = INVULN_S;
    G.stats.damage += n;
    G.combo = G.comboT = G.chain = 0;
    GameEvents.emit('damage', { hp: P.hp, by });
    if (P.hp <= 0) crash();
    return true;
  }

  function crash() {
    P.state = 'crashed';
    P.t = 0;
    G.stats.crashes++;
    GameEvents.emit('crash', { x: P.x, y: P.y, z: P.z, water: Terrain.isWater(P.x, P.z) });
  }

  function grade(off, sink, head) {
    for (const g of ['perfect', 'good']) {
      const m = LAND_GRADES[g];
      if (off <= m.off && sink <= m.sink && head <= m.head) return g;
    }
    return 'bumpy';
  }

  function touch(ground) {
    const rw = Terrain.runwayAt(P.x, P.z);
    if (rw) {
      const d = Math.abs(angDiff(P.heading, rw.field.heading));
      const head = Math.min(d, Math.PI - d), sink = -P.vy;
      if (sink < LAND_SINK_MAX && Math.abs(P.roll) < LAND_ROLL_MAX && head < LAND_HEADING_MAX) {
        P.state = 'rollout';
        P.t = 0;
        P.field = rw.field;
        P.grade = grade(rw.off, sink, head);
        P.y = rw.field.elev + PLANE_CLEAR;
        P.landHeading = d < Math.PI / 2 ? rw.field.heading : rw.field.heading + Math.PI;
        G.stats.landing = P.grade;
        G.stats.landings++;
        GameEvents.emit('touchdown', { field: rw.field.id, grade: P.grade });
        return;
      }
    }
    P.y = ground + PLANE_CLEAR + 0.5;
    P.bounce = 0.7;
    damage(1, ground <= 0 ? 'sea' : 'ground');
  }

  // the runway to land on is near and ahead: the plane slows down by itself
  function approaching() {
    const f = G.landField && AIRFIELDS[G.landField];
    if (!f || P.y - f.elev > 220) return false;
    const d = Math.hypot(f.x - P.x, f.z - P.z);
    if (d > APPROACH_SLOW_DIST) return false;
    return d < RUNWAY_LEN / 2 || Math.abs(angDiff(headingTo(P.x, P.z, f.x, f.z), P.heading)) < 0.7;
  }

  // where the plane is to a runway's centre line, in the direction it flies: off (right is positive), along (from its middle), turn (to be in line)
  function line(f) {
    const h = Math.abs(angDiff(f.heading, P.heading)) < Math.PI / 2 ? f.heading : f.heading + Math.PI;
    return { h, turn: angDiff(h, P.heading), off: (P.x - f.x) * Math.cos(h) + (P.z - f.z) * Math.sin(h), along: (P.x - f.x) * Math.sin(h) - (P.z - f.z) * Math.cos(h) };
  }

  // the help away from a runway: a cushion of air over land and water; lower over water while the tank fills
  function cushion(climb) {
    const f = G.landField && AIRFIELDS[G.landField];
    if (f && Math.hypot(f.x - P.x, f.z - P.z) < APPROACH_SLOW_DIST) return climb;
    let top = 0, sea = Terrain.isWater(P.x, P.z);
    for (const a of CUSHION_AHEAD) top = Math.max(top, Terrain.ground(P.x + Math.sin(P.heading) * a, P.z - Math.cos(P.heading) * a));
    const want = top + (sea && top < 1 && P.cargo && P.cargo.kind === 'water' ? SKIM_Y : CUSHION_Y);
    return Math.max(climb, lerp(-1, clamp((want - P.y) * 0.045, -1, 1), G.D.assist));
  }

  function fly(dt) {
    let turn = clamp(CTRL.turn, -1, 1), climb = clamp(CTRL.climb, -1, 1);
    // the wind at the edge of the world turns the plane to the middle
    const out = Math.hypot(P.x, P.z) - WORLD_R;
    if (out > 0) {
      const k = clamp(out / WORLD_WIND_BAND, 0.15, 1), back = angDiff(headingTo(P.x, P.z, 0, 0), P.heading);
      if (Math.abs(back) > 0.4) turn = lerp(turn, Math.sign(back), clamp(k * 2, 0, 1));
    }
    P.windOut = out > 0;
    // the help on the approach: hands off, it turns to the centre line, a hand on the stick it only leans there; near the ground it softens the sink
    const help = G.D.assist * (approaching() ? 1 : 0);
    if (help) {
      const l = line(AIRFIELDS[G.landField]);
      if (Math.abs(l.off) < ASSIST_WIDTH && Math.abs(l.turn) < 0.6) {
        const to = clamp((l.turn - clamp(l.off / 220, -0.35, 0.35)) * 3, -1, 1);
        turn = Math.abs(turn) < 0.05 ? to * help : clamp(turn * (1 - ASSIST_HOLD * help) + clamp(to, -ASSIST_HOLD, ASSIST_HOLD) * help, -1, 1);
      }
      const above = P.y - AIRFIELDS[G.landField].elev - PLANE_CLEAR;
      // too high over the runway: it sinks, unless the pilot wants to go round again
      if (climb < 0.4 && Math.abs(l.off) < RUNWAY_WID && Math.abs(l.turn) < LAND_HEADING_MAX && Math.abs(l.along) < RUNWAY_LEN / 2 + 60) climb = Math.min(climb, lerp(climb, -0.3 - above * 0.012, help));
      if (above < 25 && Math.abs(l.off) < RUNWAY_WID) climb = Math.max(climb, lerp(-1, -0.28 - above * 0.02, help));
    }
    if (G.D.assist) climb = cushion(climb);
    P.roll += (turn * ROLL_MAX - P.roll) * ease(ROLL_EASE, dt);
    P.heading += (P.roll / ROLL_MAX) * TURN_RATE * dt;
    if (P.y > ALT_MAX - 60) climb = Math.min(climb, (ALT_MAX - P.y) / 60);
    P.pitch += (climb * PITCH_MAX - P.pitch) * ease(PITCH_EASE, dt);

    P.boosting = CTRL.boost && P.boost > 0.02 && !approaching();
    P.boost = clamp(P.boost + (P.boosting ? -BOOST_DRAIN / (P.boostTank || 1) : BOOST_FILL) * dt, 0, 1);
    const want = (P.boosting ? V_BOOST : approaching() ? V_LAND : V_CRUISE * (P.engine || 1)) - Math.sin(P.pitch) * DIVE_GAIN;
    P.speed += (want - P.speed) * ease(V_EASE * (P.boosting ? 2 : 1), dt);

    const f = forward();
    P.vy = f.y * P.speed;
    if (P.bounce > 0) { P.bounce -= dt; P.vy = Math.max(P.vy, GROUND_BOUNCE); P.pitch = Math.max(P.pitch, 0.15); }
    P.x += f.x * P.speed * dt;
    P.z += f.z * P.speed * dt;
    P.y += P.vy * dt;
    const ground = Terrain.ground(P.x, P.z);
    if (P.y - PLANE_CLEAR <= ground) touch(ground);
  }

  function update(dt) {
    P.t += dt;
    if (P.invuln > 0) P.invuln -= dt;
    if (P.state === 'fly') return fly(dt);
    if (P.state === 'ground') {
      P.roll = P.pitch = 0;
      if (P.hold) { P.t = 0; return; }           // the telegram is being read (ui/flow.js)
      if (P.t > 0.8) { P.state = 'takeoff'; P.t = 0; GameEvents.emit('takeoff', { field: P.field && P.field.id }); }
      return;
    }
    if (P.state === 'takeoff') {
      P.speed = Math.min(V_CRUISE, P.speed + TAKEOFF_ACC * dt);
      const up = P.speed >= TAKEOFF_V;
      P.pitch += ((up ? 0.26 : 0) - P.pitch) * ease(2, dt);
      P.vy = up ? Math.sin(P.pitch) * P.speed : 0;
      P.y += P.vy * dt;
      P.x += Math.sin(P.heading) * P.speed * dt;
      P.z -= Math.cos(P.heading) * P.speed * dt;
      if (!up) P.t = 0;
      else if (P.t > TAKEOFF_CLIMB_S) { P.state = 'fly'; P.t = 0; }
      return;
    }
    if (P.state === 'rollout') {
      P.speed = Math.max(0, P.speed - (V_LAND / ROLLOUT_S) * dt);
      P.heading += angDiff(P.landHeading, P.heading) * ease(3, dt);
      P.roll *= 1 - ease(5, dt);
      P.pitch *= 1 - ease(4, dt);
      P.vy = 0;
      P.x += Math.sin(P.heading) * P.speed * dt;
      P.z -= Math.cos(P.heading) * P.speed * dt;
      // a long landing ends at the runway's end, not in the grass
      if (P.t >= ROLLOUT_S) {
        P.state = 'ground';
        P.t = -1e9;                       // stays until the mission sends it off again
        P.speed = 0;
        GameEvents.emit('landed', { field: P.field.id, grade: P.grade });
      }
      return;
    }
    // crashed: sinks, the mission brings it back (sim/mission.js)
    P.speed *= 1 - ease(2, dt);
  }

  return { reset, onRunway, forward, damage, crash, update, approaching, line };
})();
