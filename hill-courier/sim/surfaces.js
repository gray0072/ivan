'use strict';

// Hill Courier — what the ground does to a wheel: grip, rolling resistance, sinking into soft ground, a sticky tread's hold
// and its dirt. Everything follows from the weight on the wheel and its contact area, there is no table of "good" gears.
// Used by sim/vehicle.js every step and by Build.stats().

const Surfaces = {
  // contact area of one axle (both sides), m²
  area(gear, r, g) {
    if (gear.roadR) return 2 * 0.19 * gear.width * (g.wheelbase + 0.3) / g.wheels.length;     // a part of the belt
    return 2 * GROUND.contactLen * r * (0.11 + 0.17 * r) * gear.width;
  },
  contactLen(gear, r, g) { return gear.roadR ? g.wheelbase : GROUND.contactLen * r; },

  // kPa under the whole machine on soft ground
  pressure(b) {
    const g = Build.geometry(b), gear = PARTS.gear[b.gear]; let A = 0;
    for (const w of g.wheels) A += Surfaces.area(gear, w.r, g);
    return g.mass * PHYS.g / A / 1000;
  },

  // friction of a tread on a material under a load (N)
  grip(gear, m, name, load, area, up) {
    let mu;
    if (m.soft) mu = Math.min(1.25, (m.soft.tan + m.soft.c * 1000 * area / Math.max(load, 300)) * gear.tread);
    else if (name === 'ice') mu = Math.min(0.85, m.mu * (gear.ice || 1));
    else if (name === 'glaze') mu = m.mu;
    else mu = m.mu * gear.grip;
    return mu * up;
  },

  // depth a wheel would sink to, m
  depth(gear, m, load, area, len, speed, slip, r) {
    if (!m.soft) return 0;
    const s = m.soft, p = load / area / 1000, stay = len / Math.max(0.05, speed);
    const z = s.depth * Math.pow(p / (s.pRef || GROUND.pRef), s.n) * (1 - Math.exp(-stay / s.tau)) * (1 + GROUND.slipDig * slip);
    return Math.min(z, r * GROUND.maxSink);
  },

  // force that holds the rolling wheel back, N
  drag(gear, m, name, load, sink, r) {
    let k = m.roll * gear.roll;
    if (gear.rockAdd && (name === 'rock' || name === 'metal')) k += gear.rockAdd;
    if (m.soft) k += m.soft.plow * (m.soft.flat ? sink / Math.max(r, 0.3) : Math.sqrt(sink / (2 * Math.max(r, 0.3))));
    return k * load;
  },

  // pull of a sticky tread towards the surface, N
  hold(gear, m, area, clog) {
    return gear.stick ? STICKY.kPa * 1000 * area * m.stick * (1 - clog * (1 - STICKY.minHold)) : 0;
  },
};
