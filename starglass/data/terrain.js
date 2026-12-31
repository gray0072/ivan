'use strict';

// Starglass — the kinds of ground (used by sim/mapbuild.js, sim/world.js, render/paint.js). `cost` is lamp oil a step (null: nobody
// walks there), `mid` the colour of the ground in even light, `map` its colour on the mini-map. The number of a kind (its place in
// TERRAIN_IDS) is what MapBuild writes into a layer's `t`; add new kinds at the end only.
const TERRAIN_IDS = ['snow', 'heath', 'wood', 'thicket', 'mountain', 'ice', 'water', 'bog', 'gravel', 'shallow', 'drift'];
const TERRAIN = {
  snow:     { name: 'Snow',          cost: 2.5,  mid: [156, 165, 206], map: [172, 179, 212] },
  heath:    { name: 'Thawed heath',  cost: 2,    mid: [104, 116, 112], map: [122, 134, 116] },
  wood:     { name: 'Open wood',     cost: 3,    mid: [100, 114, 146], map: [98, 116, 134] },
  thicket:  { name: 'Thick forest',  cost: null, mid: [54, 70, 98],   map: [50, 74, 94] },
  mountain: { name: 'Mountains',     cost: null, mid: [88, 87, 126], map: [88, 84, 122] },
  ice:      { name: 'Ice',           cost: 1.5,  mid: [104, 150, 188], map: [134, 178, 208] },
  water:    { name: 'Deep water',    cost: null, mid: [28, 50, 96],   map: [38, 66, 114] },
  bog:      { name: 'Bog',           cost: 4,    mid: [74, 86, 96],    map: [82, 92, 90] },
  gravel:   { name: 'Stony ground',  cost: 2,    mid: [118, 114, 138], map: [130, 124, 142] },
  shallow:  { name: 'Shallow sea',   cost: null, mid: [52, 104, 124],  map: [66, 118, 138] },     // mission 6: what falls dry when the sea falls (sim/sea.js); a ship sails over it
  drift:    { name: 'Deep drifts',   cost: null, mid: [178, 188, 226], map: [212, 220, 246] }      // mission 8: snow that has shut a pass, until noon comes back over it (sim/light.js)
};
const T_SNOW = 0, T_HEATH = 1, T_WOOD = 2, T_THICKET = 3, T_MOUNTAIN = 4, T_ICE = 5, T_WATER = 6, T_BOG = 7, T_GRAVEL = 8, T_SHALLOW = 9, T_DRIFT = 10;
const TERRAIN_BLOCKS = TERRAIN_IDS.map((id) => TERRAIN[id].cost === null ? 1 : 0);
