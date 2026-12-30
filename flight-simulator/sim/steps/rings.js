'use strict';

// Step `rings`: fly through the rings in order. points: [[x, y, z, 'boost'?], …]; r: the radius.
// A missed ring stays: the marker leads back to it. Through the middle (RING_CENTER) counts extra.

// did the plane's path of this frame (from s.px, s.py, s.pz) go through the ring g? null or { center }
function ringPassed(s, g) {
  const dx = P.x - s.px, dy = P.y - s.py, dz = P.z - s.pz, l2 = dx * dx + dy * dy + dz * dz || 1;
  const k = clamp(((g.x - s.px) * dx + (g.y - s.py) * dy + (g.z - s.pz) * dz) / l2, 0, 1);
  const d = Math.hypot(s.px + dx * k - g.x, s.py + dy * k - g.y, s.pz + dz * k - g.z);
  // the edge counts at once, the middle only when the plane is level with the ring
  const ahead = (g.x - P.x) * Math.sin(P.heading) - (g.z - P.z) * Math.cos(P.heading);
  s.px = P.x; s.py = P.y; s.pz = P.z;
  if (d >= g.r) return s.g === g ? { center: s.best < g.r * RING_CENTER } : null;   // in and out again
  if (s.g !== g) { s.g = g; s.best = d; } else s.best = Math.min(s.best, d);
  return ahead > 0 && P.state === 'fly' ? null : { center: s.best < g.r * RING_CENTER };
}
function ringBonus(g, center, n, of) {
  G.score += center ? 25 : 10;
  if (center) G.stats.centers++;
  if (g.boost) { P.boost = 1; G.stats.blue++; }
  GameEvents.emit('ring', { x: g.x, y: g.y, z: g.z, n, of, center, boost: !!g.boost });
}

Steps.rings = {
  start(s, step) {
    s.i = 0;
    s.rings = step.points.map(([x, y, z, boost], i) => {
      const a = i ? step.points[i - 1] : [P.x, 0, P.z], b = step.points[i + 1] || [2 * x - a[0], 0, 2 * z - a[2]];
      const p = { kind: 'ring', x, y, z, r: step.r || RING_R, heading: headingTo(a[0], a[2], b[0], b[2]), boost: !!boost, state: i ? 'later' : 'next' };
      props.push(p);
      return p;
    });
    s.px = P.x; s.py = P.y; s.pz = P.z;
  },
  update(s) {
    const g = s.rings[s.i], r = ringPassed(s, g);
    if (!r) return;
    g.state = 'done';
    s.i++;
    Mission.checkpoint();
    ringBonus(g, r.center, s.i, s.rings.length);
    Mission.note(s.i);
    if (s.i >= s.rings.length) return true;
    s.rings[s.i].state = 'next';
  },
  nav(s) { return s.rings[s.i]; },
  progress(s) { return { text: 'Rings: {n} of {of}', n: s.i, of: s.rings.length }; },
  clear(s) { for (const r of s.rings) props.splice(props.indexOf(r), 1); }
};
