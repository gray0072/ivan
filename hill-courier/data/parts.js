'use strict';

// Hill Courier — the parts of the machine as plain data: engines, energies, running gears, gadgets. Used by sim/build.js
// (weight, size), sim/vehicle.js (pull, energy, grip) and by the garage's cards. Names and words for the player are in ui/.
// The rule of the design: a part is different, never simply better.

const PARTS = {
  // torque: N·m at the wheels (all together) by share of the top speed; omega: rad/s of a wheel at the top speed;
  // eff: share of the energy that becomes work; box: size on the machine (m)
  engine: {
    petrol:   { mass: 115, torque: 1450, omega: 30, curve: [[-1, 1], [0, 0.9], [0.35, 1], [0.7, 0.8], [0.9, 0.5], [1, 0]], eff: 1, fuel: true, box: [0.5, 0.3] },
    diesel:   { mass: 215, torque: 2600, omega: 19.5, curve: [[-1, 1], [0, 1], [0.45, 1], [0.75, 0.78], [1, 0]], eff: 1.12, fuel: true, box: [0.62, 0.34] },
    electric: { mass: 85,  torque: 1650, omega: 28, curve: [[-1, 1], [0, 1], [0.35, 1], [0.6, 0.68], [0.85, 0.45], [1, 0]], eff: 1.25, fuel: false, regen: 0.7, box: [0.42, 0.26] },
    // spool: how fast the turbine wakes up (1/s) and falls asleep; the pull is low..1 of the torque by the spool
    turbo:    { mass: 135, torque: 2200, omega: 42, curve: [[-1, 1], [0, 1], [0.5, 1], [0.8, 0.8], [1, 0]], eff: 0.82, fuel: true, low: 0.36, spoolUp: 0.55, spoolDown: 0.8, heat: 0.085, cool: 0.045, box: [0.56, 0.32] },
  },
  // store: joules of work; slosh: share of the weight that swings
  energy: {
    tankS:    { mass: 32,  store: 520e3,  fuel: true, box: [0.36, 0.26] },
    tankL:    { mass: 105, store: 1250e3, fuel: true, slosh: 0.6, box: [0.62, 0.34] },
    batLight: { mass: 18,  store: 330e3,  fuel: false, cold: 0.55, box: [0.3, 0.2] },
    batHeavy: { mass: 190, store: 1150e3, fuel: false, cold: 0.7, box: [0.66, 0.26] },
    batQuick: { mass: 60,  store: 380e3,  fuel: false, cold: 0.6, regen: 1.6, box: [0.42, 0.24] },
    batSolar: { mass: 48,  store: 360e3,  fuel: false, cold: 0.6, solar: 2600, box: [0.62, 0.14] },   // solar: W in daylight
  },
  // grip: rubber on hard ground; width: tread against soft ground; tread: how well it bites into soft ground;
  // omega: top speed factor; torque: pull factor; roll: rolling resistance factor (add: a flat addition); wheelMass: factor
  gear: {
    plain:  { grip: 1,    width: 1,    tread: 1,    omega: 1,    torque: 1,    roll: 1,   mass: 0,  wheelMass: 1 },
    fast:   { grip: 1.08, width: 0.62, tread: 0.7,  omega: 1.34, torque: 0.96, roll: 0.6, mass: 0,  wheelMass: 0.85, ice: 0.6 },
    tracks: { grip: 0.98, width: 1.9,  tread: 1.3,  omega: 0.6,  torque: 1.12, roll: 1.8, mass: 95, wheelMass: 0.9, ice: 1.9, roadR: 0.2, roadGap: 0.44 },
    sticky: { grip: 1.05, width: 1.1,  tread: 0.75, omega: 0.72, torque: 1.6,  roll: 1.5, mass: 0,  wheelMass: 1.15, stick: true },
    studs:  { grip: 0.9,  width: 1,    tread: 1.05, omega: 0.9,  torque: 1,    roll: 1.3, mass: 0,  wheelMass: 1.1, ice: 6.6, rockAdd: 0.045 },
  },
  gadget: { winch: {}, wing: {}, booster: {}, floats: {}, magnet: {}, spring: {} },
};

// what the player has before the first delivery (the rest is opened by the deliveries, see `opens` in data/tracks/)
const START_PARTS = ['petrol', 'tankS', 'plain'];
