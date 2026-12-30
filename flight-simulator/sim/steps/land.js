'use strict';

// Step `land`: land on the airfield `field`. The marker first leads to the approach gate in line
// with the runway (the end nearer to the plane), then to the touch-down point.
Steps.land = {
  lands: () => true,
  start(s, step) {
    s.f = AIRFIELDS[step.field];
    s.gate = null;
    G.landField = step.field;
  },
  // the approach from the end that needs the shorter way
  pick(s) {
    const f = s.f;
    let best = null;
    for (const h of [f.heading, f.heading + Math.PI]) {
      const k = RUNWAY_LEN / 2 + APPROACH_DIST, x = f.x - Math.sin(h) * k, z = f.z + Math.cos(h) * k;
      const d = Math.hypot(x - P.x, z - P.z) + 500 * Math.abs(angDiff(h, headingTo(P.x, P.z, x, z)));
      if (!best || d < best.d) best = { d, h, x, z };
    }
    s.gate = { x: best.x, y: f.elev + APPROACH_ALT, z: best.z, heading: best.h, kind: 'gate', passed: false };
    const k = RUNWAY_LEN / 2 - 110;
    s.touch = { x: f.x - Math.sin(best.h) * k, y: f.elev, z: f.z + Math.cos(best.h) * k, heading: best.h, kind: 'runway' };
  },
  update(s, dt, step) {
    if (P.state === 'ground' && P.field === s.f && P.t < 0) return true;
    if (P.state === 'ground' && P.t < 0) { Plane.onRunway(P.field.id); return; }       // the wrong airfield: off again
    if (P.state !== 'fly') return;
    if (!s.gate) this.pick(s);
    const h = s.gate.heading, dx = s.touch.x - P.x, dz = s.touch.z - P.z;
    const along = dx * Math.sin(h) - dz * Math.cos(h), off = Math.abs(dx * Math.cos(h) + dz * Math.sin(h));
    if (!s.gate.passed) {
      if (Math.hypot(s.gate.x - P.x, s.gate.z - P.z) < 170 || (along > 250 && along < APPROACH_DIST + 200 && off < along * 0.25)) {
        s.gate.passed = true;
        Mission.checkpoint();
      }
    } else if (along < 60 - RUNWAY_LEN * 0.75 || (along > 200 && off > along * 0.9)) { s.gate = null; this.pick(s); }   // flew past: round again
  },
  // after the gate `aim` is the point to fly to now: on the glide path, a little ahead of the plane
  nav(s) {
    if (!s.gate) this.pick(s);
    if (!s.gate.passed) return s.gate;
    const h = s.gate.heading, along = (s.touch.x - P.x) * Math.sin(h) - (s.touch.z - P.z) * Math.cos(h), k = Math.max(0, along - 220);
    s.touch.aim = { x: s.touch.x - Math.sin(h) * k, z: s.touch.z + Math.cos(h) * k, y: s.f.elev + PLANE_CLEAR + k * APPROACH_ALT / (APPROACH_DIST + 110) };
    if (along < 220) { s.touch.aim.x += Math.sin(h) * 250; s.touch.aim.z -= Math.cos(h) * 250; }
    return s.touch;
  },
  progress(s) { return { text: 'Land: {field}', params: { field: s.f.name } }; },
  clear() { G.landField = null; }
};
