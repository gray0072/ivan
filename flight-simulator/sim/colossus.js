'use strict';

// ============================================================
// Aeropilot — the Colossus, the Baron's 300 m airship: one prop
// that stays from step to step, the places on it (engines, guns,
// ropes, hooks), its hull that stops bullets and the plane.
// Missions 11 (steps/boss.js) and 12 (steps/rescue.js) move it.
// ============================================================

const Colossus = (() => {
  function get(o) {
    return props.find((p) => p.kind === 'colossus') || addProp('colossus', 0, COLOSSUS.alt, 0, Object.assign({ heading: 0, pitch: 0, roll: 0,
      len: COLOSSUS.len, r: COLOSSUS.r, state: 'proud', wreck: 0, flash: 0, banner: 4, sway: 0, vx: 0, vy: 0, vz: 0 }, o));
  }

  // its right, up and forward in the world
  function axes(c) {
    const sh = Math.sin(c.heading), ch = Math.cos(c.heading), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch), sr = Math.sin(c.roll), cr = Math.cos(c.roll);
    const u = [-sh * sp, cp, ch * sp];
    return { r: [ch * cr - u[0] * sr, -u[1] * sr, sh * cr - u[2] * sr], u: [u[0] * cr + ch * sr, u[1] * cr, u[2] * cr + sh * sr], f: [sh * cp, sp, -ch * cp] };
  }
  // a place on the ship [right, up, forward] → the world
  function at(c, [r, u, f]) {
    const a = axes(c);
    return { x: c.x + a.r[0] * r + a.u[0] * u + a.f[0] * f, y: c.y + a.r[1] * r + a.u[1] * u + a.f[1] * f, z: c.z + a.r[2] * r + a.u[2] * u + a.f[2] * f };
  }
  // the world → the ship, in hull sizes: inside when shorter than 1
  function hull(c, p, grow) {
    const a = axes(c), d = [p.x - c.x, p.y - c.y, p.z - c.z], g = grow || 0;
    const on = (v) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2];
    return [on(a.r) / (c.r + g), on(a.u) / (c.r + g), on(a.f) / (c.len / 2 + g)];
  }

  // is the hull between the plane and a point
  function hides(c, p) {
    const a = hull(c, P), b = hull(c, p), d = b.map((v, i) => v - a[i]);
    const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, k = clamp(-(a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / l2, 0, 1);
    return Math.hypot(a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k) < 0.97;
  }

  // once a frame after it moved: bullets stop at the hull, the plane is pushed off it
  function solid(c) {
    for (let i = bullets.length - 1; i >= 0; i--) if (Math.hypot(...hull(c, bullets[i])) < 0.96) bullets.splice(i, 1);
    if (P.state !== 'fly') return;
    const q = hull(c, P, COLOSSUS.push), l = Math.hypot(...q);
    if (l >= 1) return;
    const k = 1.02 / Math.max(l, 0.2), a = axes(c), s = [c.r + COLOSSUS.push, c.r + COLOSSUS.push, c.len / 2 + COLOSSUS.push].map((v, i) => v * q[i] * k);
    P.x = c.x + a.r[0] * s[0] + a.u[0] * s[1] + a.f[0] * s[2];
    P.y = c.y + a.r[1] * s[0] + a.u[1] * s[1] + a.f[1] * s[2];
    P.z = c.z + a.r[2] * s[0] + a.u[2] * s[1] + a.f[2] * s[2];
    // and it bounces off: the nose turns away from the hull
    const way = angDiff(Math.atan2(a.r[0] * s[0], -a.r[2] * s[0]), P.heading);
    P.heading += clamp(way, -COLOSSUS.bounce, COLOSSUS.bounce);
    P.roll = Math.sign(way) * 0.5;
    Plane.damage(1, 'target');
  }

  // a target tied to a place of the ship
  function part(c, kind, place, o) {
    const p = at(c, place);
    return Targets.add(kind, p.x, p.y, p.z, Object.assign({ place, hurt: 0 }, o));
  }
  function carry(c, t, dt) {
    const p = at(c, t.place);
    t.vx = c.vx; t.vy = c.vy; t.vz = c.vz;
    t.x = p.x; t.y = p.y; t.z = p.z;
    t.heading = c.heading;
    t.hurt = t.hp < (t.seenHp || t.hpMax) ? 1 : Math.max(0, t.hurt - dt * 3);
    t.seenHp = t.hp;
    t.noLock = hides(c, p);
  }

  // moves to a place and remembers its speed (the bullets lead it)
  function move(c, x, y, z, dt) {
    c.vx = (x - c.x) / dt; c.vy = (y - c.y) / dt; c.vz = (z - c.z) / dt;
    c.x = x; c.y = y; c.z = z;
    c.flash = Math.max(0, c.flash - dt);
  }

  return { get, axes, at, hull, hides, solid, part, carry, move };
})();
