'use strict';

// Hill Courier — the named shapes the player discovers. Each field gives the allowed steps [from, to]; `any` lists other
// conditions on a build. Build.shapeName() takes the first that fits. Names for the player are in ui/ through tr().

const BLUEPRINTS = [
  { id: 'dachshund',   length: [3, 4], clearance: [0, 1] },
  { id: 'grasshopper', length: [0, 3], clearance: [3, 4], wheelF: [3, 4], wheelR: [3, 4] },
  { id: 'mosquito',    length: [0, 1], maxMass: 470 },
  { id: 'bull',        length: [3, 4], minMass: 800 },
  // secret ones
  { id: 'giraffe',     length: [0, 1], clearance: [4, 4], wheelF: [0, 2], wheelR: [0, 2], secret: true },
  { id: 'kangaroo',    clearance: [2, 4], wheelF: [0, 1], wheelR: [3, 4], secret: true },
  { id: 'mole',        clearance: [0, 0], wheelF: [0, 1], wheelR: [0, 1], secret: true },
  { id: 'chopper',     length: [3, 4], wheelF: [3, 4], wheelR: [0, 1], secret: true },
];
