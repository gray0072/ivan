'use strict';

// Starglass — the Underside (session 4a): the things that stand only there or tie it to the land above, and the names of its ground. The kinds of
// ground are the same as above (data/terrain.js: what a step costs, where nobody walks); below the ice they are other places and other colours
// (render/paintbelow.js). The rules of the rings are in sim/gates.js, of the links in sim/links.js.
const GATE_OIL = 3;                // oil it takes to go through a ring in the ice or an Ice Well
const LINK_PEEK = 2;               // tiles shown round the other end of a link when one end is seen
const FOLLOW_STAY = 9;             // days a captain who followed somebody below looks round there
const LINK_MS = 3200;              // how long the ground takes to change before the player's eyes
const BELOW_DAYS = 6;              // the farthest, in days, a captain goes to the other layer for something of his own accord

Object.assign(OBJECTS, {
  shaft: { name: 'Foot of an ice well', size: [2.2, 3.6], clear: 0.6, block: [[0, -1]] },
  link:  { name: 'Something old',       size: [2.4, 2.8], clear: 0.6, block: [[0, -1]] },
  twin:  { name: 'Dead lamp post',      size: [1.5, 3],   clear: 0.4, block: [] },
  page:  { name: 'A page in the ice',   size: [1.4, 1.5], clear: 0.4, block: [] }
});
Object.assign(OBJECT_RULES, {
  portal: { name: 'Ring in the ice',     worth: 0 },
  shaft:  { name: 'Foot of an ice well', worth: 0 },
  link:   { name: 'Something old',       worth: 0, sight: 6 },
  twin:   { name: 'Dead lamp post',      worth: 0, sight: 8 },
  page:   { name: 'A page in the ice',   worth: 0 }
});

// what the ground is called down there
const TERRAIN_BELOW = {
  snow: 'Rime floor', heath: 'Glow moss', wood: 'Glass fungi', thicket: 'Hanging roots', mountain: 'Old ice', ice: 'Black ice', water: 'Still water', bog: 'Silt', gravel: 'Drowned paving'
};
