'use strict';

// Vesper Drive — seconds a lap that each level of a part saves on each car: [level 1, level 2, level 3]. Written by tools/pace.js --parts, not by hand:
// bots of three skills on two rounds of the city of about 95 s. Headlights are not in it: they are for seeing.
// Used by the garage: Words.lapGain. races-check.js drives one of them again.
const LAP_GAIN = {
  pip: { engine: [1.7, 1.3, 1.1], turbo: [1.1, 0.8, 0.5], gearbox: [1, 1, 1.2], suspension: [0.5, 0.4, 0.3], tyres: [1.1, 1, 0.9], brakes: [0.5, 0.4, 0.4], weight: [0.8, 0.6, 0.5], nitro: [1.1, 1.2, 0.9] },
  civet: { engine: [1.5, 1.3, 1.1], turbo: [1, 0.8, 0.6], gearbox: [0.9, 1, 1.2], suspension: [0.5, 0.4, 0.4], tyres: [1, 0.9, 0.9], brakes: [0.4, 0.4, 0.5], weight: [0.7, 0.6, 0.5], nitro: [1, 1, 0.8] },
  regent: { engine: [1.6, 1.4, 1.3], turbo: [1.1, 0.9, 0.7], gearbox: [0.8, 1, 1.3], suspension: [0.5, 0.4, 0.4], tyres: [0.9, 0.8, 0.8], brakes: [0.4, 0.4, 0.4], weight: [0.7, 0.6, 0.6], nitro: [1.1, 1.1, 0.9] },
  zest: { engine: [1.1, 0.7, 0.6], turbo: [0.7, 0.5, 0.3], gearbox: [0.8, 0.8, 0.8], suspension: [0.4, 0.4, 0.4], tyres: [1.1, 1, 1.1], brakes: [0.5, 0.4, 0.5], weight: [0.4, 0.3, 0.2], nitro: [0.8, 0.8, 0.6] },
  dray: { engine: [1.3, 1.1, 1], turbo: [1, 0.7, 0.5], gearbox: [0.8, 0.7, 1], suspension: [0.4, 0.5, 0.4], tyres: [1, 1, 0.9], brakes: [0.5, 0.4, 0.5], weight: [0.5, 0.5, 0.4], nitro: [1, 1, 0.7] },
  ox: { engine: [1, 0.7, 0.5], turbo: [0.7, 0.4, 0.2], gearbox: [0.7, 0.5, 0.7], suspension: [0.5, 0.4, 0.4], tyres: [1.2, 1.2, 1.1], brakes: [0.7, 0.6, 0.6], weight: [0.5, 0.3, 0.2], nitro: [0.7, 0.6, 0.4] },
  aria: { engine: [1.2, 1.1, 1], turbo: [0.8, 0.7, 0.6], gearbox: [0.2, 0.2, 1.3], suspension: [0.4, 0.4, 0.5], tyres: [0.9, 0.8, 0.8], brakes: [0.5, 0.4, 0.5], weight: [0.7, 0.6, 0.6], nitro: [0.9, 0.8, 0.5] },
  k2: { engine: [1.1, 1, 0.8], turbo: [0.8, 0.6, 0.4], gearbox: [0.8, 0.8, 0.9], suspension: [0.4, 0.4, 0.4], tyres: [0.8, 0.8, 0.8], brakes: [0.5, 0.5, 0.5], weight: [0.4, 0.4, 0.3], nitro: [0.7, 0.7, 0.4] },
  gt: { engine: [0.6, 0.5, 0.4], turbo: [0.4, 0.4, 0.1], gearbox: [0.6, 0.7, 0.6], suspension: [0.4, 0.4, 0.3], tyres: [1, 1, 1], brakes: [0.6, 0.5, 0.5], weight: [0.2, 0.2, 0.1], nitro: [0.5, 0.5, 0.4] },
  halcyon: { engine: [1.5, 1.2, 0.8], turbo: [1, 0.7, 0.4], gearbox: [0.8, 0.9, 0.9], suspension: [0.5, 0.5, 0.5], tyres: [1.2, 1.2, 1.1], brakes: [0.7, 0.6, 0.5], weight: [0.6, 0.6, 0.4], nitro: [0.8, 0.8, 0.5] },
};
