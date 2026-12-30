'use strict';

// Vesper Drive — the ten cars, all invented. Used by sim/build.js, the garage and the car models.
// power: kW at the wheels as bought · top: km/h as bought (the air drag is worked out from it) · grip: 1 = a plain road tyre
// slide 0..1: how easily the tail comes round · quick: how fast the nose answers · brake: × the brakes · loose: grip kept off the road 0..1
// down: extra grip by air at 70 m/s · reach: × the effect of technical parts · cost: × the price of parts
// size: l, w, h, wb wheelbase, tr track, r wheel radius, front: share of the weight on the front axle
// sound: the engine for core/audio.js · curve: the shape of the torque, in CURVES
const CURVES = {   // [rpm as a share of the red line, share of the most torque]
  four: [[0, 0.5], [0.15, 0.62], [0.35, 0.84], [0.55, 1], [0.75, 0.98], [0.9, 0.88], [1, 0.72]],
  six: [[0, 0.58], [0.15, 0.72], [0.35, 0.92], [0.5, 1], [0.7, 1], [0.88, 0.91], [1, 0.76]],
  eight: [[0, 0.72], [0.12, 0.84], [0.28, 0.97], [0.42, 1], [0.62, 0.95], [0.82, 0.83], [1, 0.62]],
  electric: [[0, 1], [0.3, 1], [0.36, 0.95], [0.5, 0.71], [0.7, 0.515], [0.85, 0.42], [1, 0.33]],
};

const CARS = {
  pip: {
    name: 'Lumo Pip', maker: 'Lumo', kind: 'Small hatchback', drive: 'front', start: true, price: 9000, cost: 0.7,
    text: 'Light and honest. It forgives every mistake and asks for a little more gas.',
    mass: 950, power: 65, top: 172, grip: 1.0, slide: 0.25, quick: 1.12, brake: 0.96, loose: 0.25, down: 0.02, reach: 1,
    gears: 5, redline: 6600, curve: 'four', sound: 'four',
    size: { l: 3.72, w: 1.68, h: 1.48, wb: 2.42, tr: 1.46, r: 0.3, front: 0.56 },
  },
  civet: {
    name: 'Tarn Civet', maker: 'Tarn', kind: 'Light coupe', drive: 'rear', start: true, price: 12000, cost: 0.8,
    text: 'The tail comes round early and stays where you put it.',
    mass: 1110, power: 89, top: 188, grip: 1.01, slide: 0.85, quick: 1.08, brake: 0.98, loose: 0.2, down: 0.03, reach: 1,
    gears: 5, redline: 7400, curve: 'four', sound: 'four',
    size: { l: 4.2, w: 1.7, h: 1.28, wb: 2.48, tr: 1.47, r: 0.31, front: 0.52 },
  },
  regent: {
    name: 'Tarn Regent', maker: 'Tarn', kind: 'Four-door', drive: 'all', start: true, price: 14000, cost: 0.85,
    text: 'Calm and heavy. It keeps its line in the rain when others lose theirs.',
    mass: 1470, power: 109, top: 182, grip: 1.04, slide: 0.1, quick: 0.9, brake: 1.0, loose: 0.5, down: 0.03, reach: 1,
    gears: 5, redline: 6400, curve: 'six', sound: 'six',
    size: { l: 4.68, w: 1.8, h: 1.42, wb: 2.72, tr: 1.54, r: 0.33, front: 0.54 },
  },
  zest: {
    name: 'Lumo Zest', maker: 'Lumo', kind: 'Hot hatchback', drive: 'front', price: 24000, cost: 1,
    text: 'Quick into a bend and quicker out of it. Lift the gas and it tucks in.',
    mass: 1130, power: 122, top: 210, grip: 1.05, slide: 0.35, quick: 1.2, brake: 1.02, loose: 0.3, down: 0.05, reach: 1,
    gears: 6, redline: 7600, curve: 'four', sound: 'four',
    size: { l: 3.96, w: 1.76, h: 1.42, wb: 2.52, tr: 1.52, r: 0.32, front: 0.58 },
  },
  dray: {
    name: 'Brack Dray', maker: 'Brack', kind: 'Off-roader', drive: 'all', price: 28000, cost: 1.05,
    text: 'Dirt, sand and jumps are its roads. On a long straight it runs out of breath.',
    mass: 1760, power: 152, top: 184, grip: 0.98, slide: 0.45, quick: 0.86, brake: 0.97, loose: 0.95, down: 0, reach: 0.95, soft: 1,
    gears: 5, redline: 5600, curve: 'eight', sound: 'eight',
    size: { l: 4.5, w: 1.92, h: 1.86, wb: 2.74, tr: 1.62, r: 0.41, front: 0.52 },
  },
  ox: {
    name: 'Brack Ox', maker: 'Brack', kind: 'Muscle car', drive: 'rear', price: 38000, cost: 1.15,
    text: 'All its strength is in the straights. Bends are a matter of opinion.',
    mass: 1590, power: 206, top: 232, grip: 1.01, slide: 0.75, quick: 0.86, brake: 0.95, loose: 0.2, down: 0.02, reach: 1,
    gears: 5, redline: 6000, curve: 'eight', sound: 'eight',
    size: { l: 4.86, w: 1.94, h: 1.36, wb: 2.8, tr: 1.62, r: 0.35, front: 0.55 },
  },
  aria: {
    name: 'Solen Aria', maker: 'Solen', kind: 'Electric', drive: 'rear', price: 52000, cost: 1.3,
    text: 'No gears, no waiting, hardly a sound. The push fades when the road gets long.',
    mass: 1690, power: 192, top: 218, grip: 1.07, slide: 0.4, quick: 1.0, brake: 1.03, loose: 0.25, down: 0.06, reach: 0.95,
    gears: 1, redline: 15000, curve: 'electric', sound: 'electric',
    size: { l: 4.62, w: 1.88, h: 1.4, wb: 2.88, tr: 1.62, r: 0.35, front: 0.48 },
  },
  k2: {
    name: 'Kestrel K2', maker: 'Kestrel', kind: 'Coupe', drive: 'all', price: 64000, cost: 1.4,
    text: 'It holds the road as if the road were its own.',
    mass: 1370, power: 186, top: 236, grip: 1.12, slide: 0.2, quick: 1.12, brake: 1.06, loose: 0.55, down: 0.1, reach: 1,
    gears: 6, redline: 7800, curve: 'six', sound: 'six',
    size: { l: 4.4, w: 1.84, h: 1.3, wb: 2.6, tr: 1.58, r: 0.34, front: 0.53 },
  },
  gt: {
    name: 'Solen GT', maker: 'Solen', kind: 'Grand tourer', drive: 'rear', price: 90000, cost: 1.6,
    text: 'Long legs, a long bonnet and a longer breath than anything else in the city.',
    mass: 1450, power: 256, top: 259, grip: 1.08, slide: 0.45, quick: 0.98, brake: 1.06, loose: 0.15, down: 0.1, reach: 1,
    gears: 6, redline: 7200, curve: 'eight', sound: 'eight',
    size: { l: 4.72, w: 1.92, h: 1.26, wb: 2.74, tr: 1.62, r: 0.35, front: 0.5 },
  },
  halcyon: {
    name: "Halcyon '71", maker: 'Halcyon', kind: "Viggo's fastback", drive: 'rear', price: 0, story: true, cost: 1.2,
    text: 'Viggo never finished it. What it becomes is up to you.',
    mass: 1240, power: 134, top: 208, grip: 1.03, slide: 0.6, quick: 1.04, brake: 0.98, loose: 0.35, down: 0.04, reach: 1.25,
    gears: 5, redline: 6800, curve: 'six', sound: 'six',
    size: { l: 4.48, w: 1.78, h: 1.28, wb: 2.58, tr: 1.5, r: 0.33, front: 0.52 },
  },
};
const CAR_IDS = Object.keys(CARS);
