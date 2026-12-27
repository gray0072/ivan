'use strict';

// City Builder — the city's titles as it grows. Read by sim/titles.js and sim/city.js (when a title is reached),
// sim/build.js (what is unlocked: a building's `unlock` is an index here), the HUD, the Next title card, the milestone
// dialog and the records (core/storage.js keeps the best time to each one, keyed by `id`).
//   pop    the residents it asks for
//   any    … and one of these projects, the player's choice: [{ type, up: how many levels it must have been given }]
//   all    … or every one of them (the last title). The World Fair's levels are its open halls: up: 3 asks for three, any of them
// Every title but the last has a project that takes no big lot (a level, or one tile), so a full map stops nobody.

const MILESTONES = [
  { id: 'hamlet',     name: 'Hamlet',     pop: 0,    icon: '🏡' },
  { id: 'village',    name: 'Village',    pop: 50,   icon: '🏘️' },
  { id: 'town',       name: 'Town',       pop: 300,  icon: '🏙️', any: [{ type: 'school', up: 0 }] },
  { id: 'city',       name: 'City',       pop: 1500, icon: '🌆', any: [{ type: 'stadium', up: 0 }, { type: 'school', up: 1 }] },
  { id: 'bigcity',    name: 'Big City',   pop: 4500, icon: '🌇', any: [{ type: 'amusement', up: 0 }, { type: 'zoo', up: 0 }, { type: 'tvTower', up: 0 }] },
  { id: 'metropolis', name: 'Metropolis', pop: 9500, icon: '🌃', any: [{ type: 'airport', up: 0 }, { type: 'stadium', up: 1 }] },
  { id: 'capital',    name: 'Capital',    pop: 15000, icon: '🏛️', all: [{ type: 'hall', up: 2 }, { type: 'worldFair', up: 3 }] }
];

// a new city is called one of these (a place name: the same in every language)
const CITY_NAMES = ['Riverside', 'Greenfield', 'Oakwood', 'Brookhaven', 'Pinehill', 'Lakeview', 'Stonebridge',
  'Willowby', 'Fairmont', 'Elmstead', 'Sunnyvale', 'Maple Bay', 'Cedar Falls', 'Silverton', 'Ashford', 'Birchwood'];
