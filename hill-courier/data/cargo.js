'use strict';

// Hill Courier — the kinds of cargo as plain data, used by sim/cargo.js. shape: ['box', w, h] | ['ball', r] |
// ['poly', [[x, y], …]] (counter-clockwise, metres). knock: m/s of a sudden change of speed it takes without harm;
// frail: condition lost per m/s above it. mu: friction, bounce: restitution.
// Special behaviour: roll (damping of rolling), hop (a sheep jumps: m/s, every s), lift (N upwards), slosh (kg of water that
// swings, spill: tilt in radians from which it is lost), shake (harmed by long shaking), heat (harmed by heat), sleep (the horn wakes it),
// wet (spoilt while its bottom is under water: share lost per s),
// ring (a bell in its frame: it swings, and rings when the clapper is so far off, rad).

const CARGO = {
  crate:     { mass: 24,  shape: ['box', 0.36, 0.36], knock: 4, frail: 0.08, mu: 0.6,  bounce: 0.05 },
  melon:     { mass: 9,   shape: ['ball', 0.165],     knock: 3.5, frail: 0.12,  mu: 0.55, bounce: 0.12, roll: 1.2 },
  cake:      { mass: 12,  shape: ['box', 0.52, 0.3],  knock: 2.9, frail: 0.16,  mu: 0.7,  bounce: 0,    shake: 0.012 },
  anvil:     { mass: 150, shape: ['poly', [[-0.17, -0.15], [0.17, -0.15], [0.27, 0.15], [-0.27, 0.15]]], knock: 7, frail: 0.03, mu: 0.55, bounce: 0 },
  pipes:     { mass: 42,  shape: ['box', 1.1, 0.2],   knock: 4.2,   frail: 0.07, mu: 0.45, bounce: 0.05 },
  eggs:      { mass: 10,  shape: ['box', 0.44, 0.2],  knock: 2.3, frail: 0.2, mu: 0.65, bounce: 0 },
  sheep:     { mass: 34,  shape: ['poly', [[-0.18, -0.19], [0.18, -0.19], [0.25, -0.05], [0.23, 0.13], [0.13, 0.19], [-0.14, 0.19], [-0.24, 0.11], [-0.25, -0.05]]], knock: 4, frail: 0.07, mu: 0.7, bounce: 0.15, hop: [1.7, 1.6] },
  aquarium:  { mass: 26,  shape: ['box', 0.56, 0.4],  knock: 3.2, frail: 0.085, mu: 0.7,  bounce: 0,    slosh: 26, spill: 0.75, wet: 1.3 },
  balloons:  { mass: 7,   shape: ['box', 0.34, 0.3],  knock: 3, frail: 0.12, mu: 0.6,  bounce: 0.1,  lift: 52 },
  bear:      { mass: 150, shape: ['poly', [[-0.44, -0.24], [0.44, -0.24], [0.5, -0.05], [0.3, 0.2], [-0.1, 0.27], [-0.42, 0.12]]], knock: 5, frail: 0.05, mu: 0.75, bounce: 0, sleep: true },
  fireworks: { mass: 16,  shape: ['box', 0.4, 0.44],  knock: 3.5, frail: 0.1,  mu: 0.6,  bounce: 0,    heat: 0.12 },
  lamp:      { mass: 22,  shape: ['box', 0.32, 0.56], knock: 2.7, frail: 0.15, mu: 0.7,  bounce: 0 },
  drone:     { mass: 30,  shape: ['box', 0.7, 0.26],  knock: 3.5,   frail: 0.09,  mu: 0.6,  bounce: 0 },
  bell:      { mass: 400, shape: ['box', 0.8, 0.74],  knock: 6,   frail: 0.04, mu: 0.7,  bounce: 0,    ring: 0.3 },
  // the second running gear carried in the bed: takes the room of a piece, is not part of the delivery
  spare:     { mass: 38,  shape: ['ball', 0.24],      knock: 99,  frail: 0,    mu: 0.8,  bounce: 0.1, roll: 6, extra: true },
};
