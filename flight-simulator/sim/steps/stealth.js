'use strict';

// Step `stealth`: from lantern to lantern between the Baron's tethered airships at night.
// points: [[x, y, z], …] the lanterns, y: the height to fly at; towers: [{ x, z, y, pitch, length, face, amp, s }] — y: the
// lamp's height, pitch and length: how steep and how far the light goes, face: the middle of its swing (heading), amp: how
// far it swings, s: in how many seconds, angle: half of its cone.
// Too long in a light is an alarm: drones come and the lights follow the plane for a while. Low over the sea most lights
// do not reach; a lamp can be shot out. stats: `alarms`, `lamps` (shot out).
Steps.stealth = {
  start(s, step) {
    s.i = 0; s.alert = 0; s.hunt = 0; s.alarms = 0;
    s.lanterns = step.points.map(([x, y, z], i) => addProp('lantern', x, 1, z, { r: STEALTH.lanternR, fly: y, state: i ? 'later' : 'next' }));
    s.towers = step.towers.map((o, i) => ({ o, t: i * 1.7,
      ship: addProp('tower', o.x, o.y + STEALTH.towerR + 4, o.z, { heading: o.face + 0.4, len: STEALTH.towerLen, r: STEALTH.towerR, state: 'calm' }),
      beam: addProp('beam', o.x, o.y, o.z, { heading: o.face, pitch: o.pitch, length: o.length, angle: o.angle || STEALTH.angle, seen: 0, state: 'sweep' }),
      lamp: Targets.add('lamp', o.x, o.y, o.z) }));
  },

  lit(b, p) {
    const c = Math.cos(b.pitch), dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z;
    const fx = Math.sin(b.heading) * c, fy = Math.sin(b.pitch), fz = -Math.cos(b.heading) * c, a = dx * fx + dy * fy + dz * fz;
    if (a < 0 || a > b.length) return false;
    return Math.hypot(dx - fx * a, dy - fy * a, dz - fz * a) < a * Math.tan(b.angle) + STEALTH.wing;
  },

  // one light: it swings, or follows the plane; true when the plane is in it
  shine(s, step, w, dt) {
    const b = w.beam, hunt = s.hunt > 0 && Math.hypot(P.x - b.x, P.z - b.z) < b.length * 1.3;
    if (w.lamp.dead) {
      if (b.state !== 'off') { b.state = 'off'; b.seen = 0; w.ship.state = 'dark'; G.stats.lamps++; tell(s, step, 'lamp'); }
      return false;
    }
    w.t += dt;
    const goal = hunt ? headingTo(b.x, b.z, P.x, P.z) : w.o.face + (w.o.amp || STEALTH.sweep) * Math.sin(w.t * TAU / (w.o.s || STEALTH.sweepS));
    const most = (hunt ? STEALTH.huntTurn : STEALTH.sweepTurn) * dt;      // after the hunt it finds back to its swing without a jump
    b.heading += clamp(angDiff(goal, b.heading), -most, most);
    b.state = hunt ? 'hunt' : 'sweep';
    const on = P.state === 'fly' && this.lit(b, P);
    b.seen = clamp(b.seen + (on ? dt * 4 : -dt * 2), 0, 1);
    return on;
  },

  update(s, dt, step) {
    Enemies.update(dt);
    let lit = false;
    for (const w of s.towers) lit = this.shine(s, step, w, dt) || lit;
    if (s.hunt > 0) {
      s.hunt -= dt;
      if (s.hunt <= 0) {
        s.alert = 0;
        for (const w of s.towers) if (w.ship.state === 'alarm') w.ship.state = 'calm';
        GameEvents.emit('alarmOver', {});
      }
    } else {
      s.alert = clamp(s.alert + (lit ? dt / (STEALTH.noticeS * G.D.time) : -dt / STEALTH.forgetS), 0, 1);
      if (lit) tell(s, step, 'lit');
      if (s.alert >= 1) this.alarm(s, step);
    }
    const g = s.lanterns[s.i];
    if (passDist(s, { x: g.x, y: P.y, z: g.z }) < g.r) {
      g.state = 'done';
      s.i++;
      Mission.checkpoint();
      GameEvents.emit('ring', { x: g.x, y: g.y, z: g.z, n: s.i, of: s.lanterns.length });
      tell(s, step, 'at' + s.i);
      if (s.lanterns[s.i]) s.lanterns[s.i].state = 'next';
    }
    keepLast(s);
    return s.i >= s.lanterns.length;
  },

  alarm(s, step) {
    s.alarms++;
    s.hunt = STEALTH.huntS;
    G.stats.alarms++;
    for (const w of s.towers) if (!w.lamp.dead) w.ship.state = 'alarm';
    const n = Math.min(Math.round(STEALTH.drones * G.D.enemies), STEALTH.dronesMax - Enemies.count());
    if (n > 0) Enemies.group(n, rand(-0.5, 0.5), STEALTH.droneFrom);
    GameEvents.emit('alarm', { n: s.alarms });
    tell(s, step, 'alarm' + Math.min(s.alarms, 3));
  },

  nav(s) { const g = s.lanterns[Math.min(s.i, s.lanterns.length - 1)]; return { x: g.x, y: g.fly, z: g.z, r: g.r, kind: 'lantern', low: true }; },
  progress(s) { return { text: s.hunt > 0 ? 'Alarm! Shake them off' : 'Lanterns: {n} of {of}', n: s.i, of: s.lanterns.length, alert: s.hunt > 0 ? 1 : s.alert }; },
  clear(s) {
    for (const g of s.lanterns) dropProp(g);
    for (const w of s.towers) { dropProp(w.ship); dropProp(w.beam); dropTarget(w.lamp); }
    Enemies.clear();
  }
};
