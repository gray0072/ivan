'use strict';

// ============================================================
// Aeropilot — small maths shared by the simulation, the renderer
// and the screens: clamping, angles, seeded randomness, noise.
// ============================================================

const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
// how much of the way to its goal a value goes in dt at the rate k, independent of the frame rate
function ease(k, dt) { return 1 - Math.exp(-k * dt); }
// a − b, the short way round, −π…π
function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function headingTo(x0, z0, x1, z1) { return Math.atan2(x1 - x0, -(z1 - z0)); }
function dist3(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }

// the simulation's own randomness: the same seed gives the same mission
let rndState = 1;
function seedRnd(n) { rndState = (n >>> 0) || 1; }
function rnd() {
  rndState = (rndState + 0x6D2B79F5) >>> 0;
  let t = rndState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rand(a, b) { return a + rnd() * (b - a); }

// value noise, −1…1, smooth, fixed for ever (the map is made of it)
function hash2(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = smooth(x - ix), fz = smooth(z - iz);
  return 2 * lerp(lerp(hash2(ix, iz), hash2(ix + 1, iz), fx), lerp(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), fx), fz) - 1;
}
function fbm(x, z, n) {
  let v = 0, a = 0.5;
  for (let i = 0; i < n; i++) { v += a * noise2(x, z); x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= 0.5; }
  return v;
}
