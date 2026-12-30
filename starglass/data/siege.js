'use strict';

// Starglass — a city under siege (session 5a): the things that stand only there and the numbers of the rules. The rules are in
// sim/siege.js, the drawings in art/city.js, the places, the works and the calendar of the attacks in the mission (MISSIONS.m5.siege).
//   citygate   the entry is the door of the guardhouse; the road goes through on the tile to the left of it
//   rampart    a tower or a piece of wall (look): nobody enters it; `block` in the map = the tiles it takes
//   work       an outer work: gives something every morning while its lamp is lit · siegecamp: a camp of the Regent with its reserve
//   barrier    closes a road out of the ring (barrierV: a road that runs east) · house, tents: only to look at
const SIEGE = {
  power: { easy: 0.6, medium: 1, hard: 1.15 },       // × the troops of an attack
  help: { easy: 1.25, medium: 1, hard: 0.85 },        // × those who come on the last morning
  levelMost: 3,                                       // walls of a gate at most
  wornMost: 2,                                        // levels a gate may be battered down until somebody mends it
  mend: { timber: 3, stone: 3 },
  raise: [null, { gold: 500, stone: 6 }, { gold: 900, stone: 9 }, { gold: 1600, stone: 13, glass: 1 }],      // to level 1, 2, 3
  call: { gold: 500 }, callArmy: [['lamplighter', 12], ['clockworkRam', 3]], calls: 5,      // neighbours for the watch; so many times in all
  relight: { timber: 3 },                             // a lamp somebody has put out
  snowDays: 1, pullDays: 2, burnDays: 1,              // days a captain comes later: snowmen, a work pulled down, his camp burnt
  burnt: 0.67,                                        // × the troops of later captains from a burnt camp
  loot: { gold: 700, timber: 4 },                     // in a camp that is taken
  cheer: 300,                                         // gold the town collects after a storm that failed
  thanks: { gold: 800, timber: 4, stone: 4 },         // on the last morning, for every gate that is shut
  homePart: { easy: 1.7, medium: 1.4, hard: 1.1 },    // afterwards he sits behind his walls: for REGENT_HOME, of a castle and all his captains, shared by two castles
  fee: 500,                                           // what a captain takes on Easy when a gate falls: there he never goes for the castle
  wellOil: 6                                          // oil of the Warm Well, every hero, every morning
};

Object.assign(OBJECTS, {
  citygate:  { name: 'City gate',      size: [7, 4],     clear: 0.3, sight: 7, block: [[-3, 0], [-2, 0], [1, 0]] },
  rampart:   { name: 'City wall',      size: [11.4, 6.8], clear: 0,  block: [[0, 0]] },
  house:     { name: 'Town house',     size: [3.4, 3.2], clear: 0.2, block: [[0, 0], [1, 0]] },
  work:      { name: 'Outer work',     size: [4.4, 4],   clear: 0.8, sight: 4, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  siegecamp: { name: 'Siege camp',     size: [5.4, 3.2], clear: 0.9, block: [...OBJ_ROW(-2, 2, -1), [-2, 0], [-1, 0], [1, 0], [2, 0]] },
  tents:     { name: 'Tents in line',  size: [3.4, 2.2], clear: 0.5, block: [[0, 0], [1, 0]] },
  barrier:   { name: 'Road closed',    size: [6, 2],     clear: 0,   block: [[0, 0], ...OBJ_ROW(-2, 2, 0)] },
  barrierV:  { name: 'Road closed',    size: [2.4, 6],   clear: 0,   block: [[0, 0], [0, -1], [0, -2], [0, -3], [0, -4]] },
  snowmen:   { name: 'The Snow Regiment', size: [5, 3],  clear: 0.8, block: [...OBJ_ROW(-2, 2, -1)] }
});
Object.assign(OBJECT_RULES, {
  citygate:  { name: 'City gate',      sight: 7, worth: 0 },
  rampart:   { name: 'City wall',      walk: true, worth: 0 },
  house:     { name: 'Town house',     walk: true, worth: 0 },
  work:      { name: 'Outer work',     owned: true, sight: 4, worth: 900 },
  siegecamp: { name: 'Siege camp',     worth: 0 },
  tents:     { name: 'Tents in line',  walk: true, worth: 0 },
  barrier:   { name: 'Road closed',    walk: true, worth: 0 },
  barrierV:  { name: 'Road closed',    walk: true, worth: 0 },
  snowmen:   { name: 'The Snow Regiment', once: 'game', worth: 0 }
});
