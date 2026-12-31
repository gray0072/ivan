'use strict';

// Starglass — ships and the sea (session 6a, mission 6): the numbers of the rules and the things that stand in the water or beside it. The rules are in
// sim/sea.js, the ways over sea and land in sim/seapath.js, the drawings in art/sea.js, the places in the mission.
// The one idea: the sky stopped, and the wind and the tide with it, so nothing that needs a wind sails any more. What sails is paper: a ship folded
// out of the Regent's old forms, which moves towards light. A hero carries it folded; it opens on any shore and folds up again on the other one.
//   harbour  folds a ship for a hero, for gold and timber; a quay: from its tile a ship goes out and comes in without the oil of folding
//   sealamp  a lamp on a pole in the sea: lit, it halves the oil of the player's ships round it; the Regent's captains put it out again
//   crate, bottle  adrift, picked up from the deck · mast, roof  what stands out of the water; when the sea falls the mission puts wrecks and houses there
//   attic    a village that has moved up one floor: once a week, like a village · wreck  lies dry after the sea has fallen, for whoever comes first
//   In a map a thing that stands in the water has `sea: true`: no ground is cleared for it.
const SEA = {
  dark: 2, lit: 1,                 // oil of a step at sea, and within the light of a sea lamp (the player only: the Regent does not believe in lamps)
  fold: 3,                         // oil it takes to unfold the ship, and to fold it up again
  radius: 8,                       // tiles a sea lamp lights
  light: 3,                        // oil out of the hero's own lamp to light one
  price: { gold: 800, timber: 4 },
  wreck: { gold: 700, n: 5 },      // in a wreck that has fallen dry: gold, and so many of its resource
  bottle: 250                      // gold in a bottle that says nothing else of it
};

Object.assign(OBJECTS, {
  harbour: { name: 'Folding harbour',  size: [4.4, 3.6], clear: 0,   sight: 4, block: OBJ_ROW(-1, 1, -1) },
  sealamp: { name: 'Sea lamp',         size: [2.2, 4.4], clear: 0,   sight: 9, block: [] },
  crate:   { name: 'Something adrift', size: [1.7, 1.3], clear: 0,   block: [], pick: true },
  bottle:  { name: 'A bottle',         size: [1.3, 1.1], clear: 0,   block: [], pick: true },
  mast:    { name: 'A mast',           size: [2.4, 3.2], clear: 0,   block: [] },
  roof:    { name: 'A roof',           size: [3, 2],     clear: 0,   block: [[0, 0], [1, 0]] },
  attic:   { name: 'A village in the attic', size: [4.6, 3.4], clear: 0, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  wreck:   { name: 'A wreck',          size: [4.2, 3],   clear: 0.4, block: [[-1, 0], [1, 0]] },
  chimney: { name: 'A chimney',        size: [2, 4],     clear: 0.3, block: [[0, 0]] },
  sleeper: { name: 'Something asleep', size: [4, 2.6],   clear: 0.4, block: [[-1, 0], [0, -1], [1, 0]] },
  stopgap: { name: 'The Stopgap',      size: [8.4, 4],   clear: 0.6, sight: 6, block: [...OBJ_ROW(-3, 3, -1), [-3, 0], [-2, 0], [-1, 0], [1, 0], [2, 0], [3, 0]] }
});
Object.assign(OBJECT_RULES, {
  harbour: { name: 'Folding harbour',  worth: 2600, sight: 4 },
  sealamp: { name: 'Sea lamp',         owned: true, sight: 9, worth: 700 },
  crate:   { name: 'Something adrift', away: true, worth: 700 },
  bottle:  { name: 'A bottle',         away: true, worth: 400 },
  mast:    { name: 'A mast',           worth: 0 },
  roof:    { name: 'A roof',           walk: true, worth: 0 },
  attic:   { name: 'A village in the attic', once: 'week', worth: 600 },
  wreck:   { name: 'A wreck',          once: 'game', worth: 1300 },
  chimney: { name: 'A chimney',        walk: true, worth: 0 },
  sleeper: { name: 'Something asleep', once: 'hero', worth: 300 },
  stopgap: { name: 'The Stopgap',      worth: 0, sight: 6 }
});
