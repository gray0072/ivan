'use strict';

// ============================================================
// Aeropilot — small helpers the steps of chapters 3 and 4 share:
// the lines of the radio in the middle of a step, a point passed
// between two frames, the plane pushed and shaken from outside.
// ============================================================

// the lines `key` of the step's table `lines: { key: [[who, 'text'], …] }`, once in a run of the step
function tell(s, step, key) {
  s.told = s.told || {};
  if (s.told[key] || !step.lines || !step.lines[key]) return false;
  s.told[key] = true;
  for (const [who, text] of step.lines[key]) GameEvents.emit('radio', { who, text });
  return true;
}

// how near this frame's path of the plane came to a point; keeps the last position in `s`
function passDist(s, g) {
  const a = s.last || { x: P.x, y: P.y, z: P.z };
  const dx = P.x - a.x, dy = P.y - a.y, dz = P.z - a.z, l2 = dx * dx + dy * dy + dz * dz;
  // a jump (a respawn) is not a flight
  if (!l2 || l2 > 1e4) return dist3(P, g);
  const k = clamp(((g.x - a.x) * dx + (g.y - a.y) * dy + (g.z - a.z) * dz) / l2, 0, 1);
  return Math.hypot(a.x + dx * k - g.x, a.y + dy * k - g.y, a.z + dz * k - g.z);
}
function keepLast(s) { s.last = { x: P.x, y: P.y, z: P.z }; }

// where the plane will be in t seconds if nobody touches the controls
function planeIn(t) { const f = Plane.forward(); return { x: P.x + f.x * P.speed * t, y: P.y + f.y * P.speed * t, z: P.z + f.z * P.speed * t }; }

function addProp(kind, x, y, z, o) { const p = Object.assign({ kind, x, y, z }, o); props.push(p); return p; }
function dropProp(p) { const i = props.indexOf(p); if (i >= 0) props.splice(i, 1); }
function dropTarget(t) { t.dead = true; const i = targets.indexOf(t); if (i >= 0) targets.splice(i, 1); }
