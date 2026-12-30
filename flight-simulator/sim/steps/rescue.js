'use strict';

// Step `rescue`: the broken Colossus in the storm, in four parts (`part`), each a step of the mission:
// `reach` — fly to the ship, which drifts from `ship` [x, y, z] to the volcano; `hook` — fly along its sides through four hook
// loops, in any order, in `s` seconds (times D.time) before the wind has it on the rocks; `tow` — the plane is heavy, the ship follows it on
// the ropes through the gates `points`; `land` — the ship lies on the water, land on `field` in the crosswind.
// wind: [x, z] metres per second. The gusts and the lightning: sim/weather.js.
Steps.rescue = {
  lands: (s, step) => step.part === 'land',
  start(s, step) {
    const c = s.c = Colossus.get({ state: 'sinking', wreck: 0.9, banner: 0 });
    s.t = 0;
    s.engine = P.engine || 1;
    if (step.part === 'reach' || !c.goal) {
      [c.x, c.y, c.z] = step.ship || Object.values(planeIn(6));       // (without `reach` before it: a test, a cheat)
      c.goal = step.to || [c.x + 1000, 0, c.z];
      c.heading = headingTo(c.x, c.z, c.goal[0], c.goal[2]);
      c.drift = RESCUE.drift;
    }
    Weather.start({ wind: step.wind, gusts: step.gusts, bolts: step.bolts });
    if (step.part === 'hook') {
      // the step again: the ship is back where it was
      if (c.hook0) [c.x, c.y, c.z] = c.hook0; else c.hook0 = [c.x, c.y, c.z];
      s.limit = step.s * G.D.time;
      c.drift = Math.hypot(c.goal[0] - c.x, c.goal[2] - c.z) / s.limit;     // the clock and the way to the rocks are the same thing
      c.fall = (c.y - c.goal[1]) / s.limit;
      s.hooks = COLOSSUS.hooks.map((place, i) => addProp('hook', 0, 0, 0, { r: RESCUE.hookR * (1 + 0.25 * G.D.assist), place, i, state: 'next' }));
      this.carryHooks(s);
    }
    if (step.part === 'tow') {
      c.state = 'towed';
      s.i = 0;
      s.gates = step.points.map(([x, y, z], i) => {
        const a = i ? step.points[i - 1] : [P.x, 0, P.z];
        return addProp('ring', x, y, z, { r: RESCUE.gateR, heading: headingTo(a[0], a[2], x, z), state: i ? 'later' : 'next' });
      });
      P.engine = s.engine * RESCUE.heavy;
      Mission.show('colossus', c, RESCUE.showS);
      s.from = Math.hypot(P.x - step.points[0][0], P.z - step.points[0][2]);
    }
    if (step.part === 'land') { c.state = 'down'; s.land = {}; Steps.land.start(s.land, step); }
  },

  carryHooks(s) {
    for (const h of s.hooks) {
      Object.assign(h, Colossus.at(s.c, h.place));
      h.heading = s.c.heading;
    }
  },

  // the ship: with the wind to the rocks, behind the plane, or on the water
  ship(s, step, dt) {
    const c = s.c;
    c.roll = 0.09 * Math.sin(s.t * 0.7);
    if (c.state === 'sinking') {
      const h = headingTo(c.x, c.z, c.goal[0], c.goal[2]);
      c.pitch = -0.06 + 0.03 * Math.sin(s.t * 0.5);
      Colossus.move(c, c.x + Math.sin(h) * c.drift * dt, c.y - (c.fall || RESCUE.sink) * dt, c.z - Math.cos(h) * c.drift * dt, dt);
    } else if (c.state === 'towed') {
      const h = headingTo(c.x, c.z, P.x, P.z), d = Math.hypot(P.x - c.x, P.z - c.z), v = clamp((d - RESCUE.rope) * 0.8, 0, RESCUE.shipV);
      c.heading += clamp(angDiff(h, c.heading), -0.35 * dt, 0.35 * dt);
      c.pitch += (0.05 - c.pitch) * ease(1, dt);
      Colossus.move(c, c.x + Math.sin(h) * v * dt, c.y + clamp(P.y - 25 - c.y, -14, 14) * ease(1, dt), c.z - Math.cos(h) * v * dt, dt);
    } else {
      c.pitch *= 1 - ease(0.5, dt);
      Colossus.move(c, c.x, c.y + clamp(c.r * 0.6 - c.y, -16, 16) * ease(0.7, dt), c.z, dt);
    }
    if (c.state === 'sinking') Colossus.solid(c);
  },

  update(s, dt, step) {
    s.t += dt;
    const c = s.c;
    this.ship(s, step, dt);
    if (G.show) return;
    if (step.part !== 'land' || P.state === 'fly') Weather.update(dt);
    if (s.t > 7) tell(s, step, 'later');
    if (s.t > 20) tell(s, step, 'later2');
    if (step.part === 'reach') return Math.hypot(c.x - P.x, c.z - P.z) < RESCUE.flapsR;
    if (step.part === 'hook') return this.hook(s, step, dt);
    if (step.part === 'tow') return this.tow(s, step, dt);
    return this.land(s, step, dt);
  },

  // flown along the ship towards a loop, the plane is drawn to its line
  magnet(s, dt) {
    const h = this.best(s), fx = Math.sin(P.heading), fz = -Math.cos(P.heading), dx = h.x - P.x, dz = h.z - P.z, ahead = dx * fx + dz * fz, off = dx * -fz + dz * fx;
    if (P.state !== 'fly' || h.state === 'done' || ahead < 0 || ahead > RESCUE.magnetR || Math.abs(off) > h.r * 2.5 || Math.abs(Math.sin(angDiff(P.heading, h.heading))) > 0.5) return;
    const v = RESCUE.magnetV * (0.5 + 0.5 * G.D.assist), side = clamp(off * 0.6, -v, v) * dt;
    P.x += -fz * side; P.z += fx * side;
    P.y += clamp((h.y - P.y) * 0.6, -v, v) * dt;
  },

  hook(s, step, dt) {
    this.carryHooks(s);
    const near = Math.hypot(s.c.x - P.x, s.c.z - P.z) < RESCUE.flapsR;
    P.engine = s.engine * (near ? RESCUE.flaps : 1);
    if (near) tell(s, step, 'flaps');
    if (s.limit - s.t < 30) tell(s, step, 'rocks');
    if (s.t > s.limit) return 'again:The wind was faster this time. He is on the rocks, wet and cross. Try again!';
    this.magnet(s, dt);
    for (const h of s.hooks) {
      if (P.state !== 'fly' || h.state === 'done' || passDist(s, h) > h.r) continue;
      h.state = 'done';
      G.score += RESCUE.hookPoints;
      const n = this.caught(s);
      GameEvents.emit('hook', { n, of: s.hooks.length });
      GameEvents.emit('ring', { x: h.x, y: h.y, z: h.z, n, of: s.hooks.length });
      tell(s, step, 'hook' + n);
    }
    keepLast(s);
    return this.caught(s) === s.hooks.length;
  },

  caught(s) { return s.hooks.filter((h) => h.state === 'done').length; },
  // the loop that needs the smallest turn
  best(s) {
    let best = s.hooks[0], bd = Infinity;
    for (const h of s.hooks) {
      if (h.state === 'done') continue;
      const d = dist3(h, P), k = d + 260 * Math.abs(angDiff(headingTo(P.x, P.z, h.x, h.z), P.heading));
      if (k < bd) { bd = k; best = h; }
    }
    return best;
  },

  tow(s, step, dt) {
    if (P.state === 'fly' && !P.boosting) P.y -= RESCUE.sag * dt;       // it pulls the tail down
    const g = s.gates[s.i];
    if (passDist(s, g) < g.r) {
      g.state = 'done';
      s.i++;
      Mission.checkpoint();
      GameEvents.emit('ring', { x: g.x, y: g.y, z: g.z, n: s.i, of: s.gates.length });
      tell(s, step, 'gate' + s.i);
      if (s.gates[s.i]) s.gates[s.i].state = 'next';
    }
    keepLast(s);
    return s.i >= s.gates.length;
  },

  land(s, step, dt) {
    if (s.hold) return (s.hold += dt) > RESCUE.holdS;
    const r = Steps.land.update(s.land, dt, step);
    if (r === true) { s.hold = dt; G.landField = null; tell(s, step, 'home'); }
  },

  nav(s, step) {
    if (step.part === 'hook') { const h = this.best(s); return { x: h.x, y: h.y, z: h.z, r: h.r, heading: h.heading, kind: 'hook' }; }
    if (step.part === 'tow') return s.gates[Math.min(s.i, s.gates.length - 1)];
    if (step.part === 'land') return s.hold ? null : Steps.land.nav(s.land, step);
    return { x: s.c.x, y: s.c.y + 60, z: s.c.z, r: s.c.r, kind: 'ship' };
  },
  progress(s, step) {
    if (step.part === 'hook') return { text: 'Hooks: {n} of {of}', n: this.caught(s), of: s.hooks.length, timeLeft: Math.max(0, s.limit - s.t) };
    if (step.part === 'tow') return { text: 'Tow the Colossus to the bay', n: s.i, of: s.gates.length };
    if (step.part === 'land') return s.hold ? { text: 'Home' } : { text: 'Land in the side wind: {field}', params: { field: s.land.f.name } };
    return { text: 'Fly to the Colossus' };
  },
  clear(s) {
    P.engine = s.engine;
    for (const p of [...(s.hooks || []), ...(s.gates || [])]) dropProp(p);
    if (s.land) Steps.land.clear(s.land);
    Weather.stop();
  }
};
