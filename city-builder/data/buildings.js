'use strict';

// City Builder — the buildings and the tools of the toolbar, as plain data. Read by sim/build.js
// (prices, sizes, where they may stand), sim/city.js (jobs, upkeep, effects on the houses),
// sim/disasters.js (what burns, the fire stations' cover) and ui/toolbar.js (order, keys, names).
//   w, h      footprint in tiles (h runs along the map's y)
//   price     $ to build; upkeep $ a month
//   jobs      workers it employs
//   effect    { radius (tiles), happy (points for the houses in it) } — one per kind counts
//   cover     a fire station's reach, tiles
//   draw      newcomers a month it brings the whole city (cityDraw) — one per kind counts
//   unlock    the milestone (data/milestones.js) that makes it available
//   burns     can catch fire; shore: only on a land tile next to water
//   key       the keyboard shortcut; desc: the toolbar tooltip and the info panel
//   serves    the residents its effect is enough for; with more of them it is crowded and gives less (sim/city.js)
//   smoke     what leaves the chimney on the map: 'dark', 'steam' (a little, white) or nothing (only a picture)
//   levels    the building's better versions, the second, the third …, bought one after the other from its card on
//             the same tiles (b.up says how many it has): each says what it changes against the one before (price = $
//             for this step, unlock = the milestone that allows it; any of upkeep, jobs, effect, serves, cover, heli,
//             draw, smoke), its name and desc. Its look is the type + 2, 3 … (render/sprites.js).
//             heli: the station keeps a helicopter that flies straight to the fires in its cover

const BUILDINGS = {
  house: {
    name: 'House', w: 1, h: 1, price: 100, upkeep: 0, unlock: 0, burns: true, key: 'h',
    desc: 'Home for residents. Grows into a bigger house and an apartment block when its people are happy.'
  },
  shop: {
    name: 'Shop', w: 1, h: 1, price: 250, upkeep: 10, jobs: 8, unlock: 0, burns: true, key: 's',
    effect: { radius: 6, happy: 10 }, serves: 100,
    desc: 'Gives jobs. Houses nearby are happier.',
    levels: [{
      name: 'Shopping Mall', price: 1200, unlock: 2, upkeep: 60, jobs: 30, effect: { radius: 9, happy: 15 }, serves: 400,
      desc: 'A big mall: many more jobs, and houses in a wider area are happier.'
    }, {
      name: 'Department Store', price: 12000, unlock: 3, upkeep: 200, jobs: 80, effect: { radius: 12, happy: 18 }, serves: 1200,
      desc: 'Everything under one roof: room for very many visitors, and a very wide reach.'
    }]
  },
  factory: {
    name: 'Factory', w: 2, h: 2, price: 400, upkeep: 0, jobs: 30, unlock: 0, burns: true, key: 'f',
    effect: { radius: 4, happy: -20 }, smoke: 'dark',
    desc: 'Gives many jobs, but its smoke makes houses nearby unhappy.',
    levels: [{
      name: 'Modern Factory', price: 1500, unlock: 2, upkeep: 40, jobs: 60, effect: { radius: 3, happy: -12 }, smoke: 'steam',
      desc: 'Twice the jobs, and a filter on the chimney: much less smoke.'
    }]
  },
  park: {
    name: 'Park', w: 1, h: 1, price: 150, upkeep: 15, unlock: 0, key: 'p',
    effect: { radius: 4, happy: 15 }, serves: 100,
    desc: 'Houses nearby are happier. It needs no road.',
    levels: [{
      name: 'Big Park', price: 500, unlock: 1, upkeep: 40, effect: { radius: 6, happy: 20 }, serves: 250,
      desc: 'A playground and a fountain: houses in a wider area are even happier.'
    }, {
      name: 'City Garden', price: 5000, unlock: 3, upkeep: 120, effect: { radius: 8, happy: 24 }, serves: 700,
      desc: 'A big fountain, flowers and a pavilion: the best park, with room for a whole district.'
    }]
  },
  fireStation: {
    name: 'Fire Station', w: 2, h: 2, price: 1000, upkeep: 80, jobs: 10, unlock: 1, burns: true, key: 'e',
    cover: 8,
    desc: 'Its fire truck puts out fires nearby. Houses in its cover feel safer.',
    levels: [{
      name: 'Helicopter Fire Station', price: 3000, unlock: 2, upkeep: 200, jobs: 20, cover: 16, heli: true,
      desc: 'A fire helicopter flies straight to fires twice as far away, no road needed. The truck still drives to the near ones.'
    }]
  },
  embankment: {
    name: 'Embankment', w: 1, h: 1, price: 50, upkeep: 1, unlock: 1, shore: true, key: 'k',
    desc: 'A wall on the shore: a flood does not get past it.'
  },
  school: {
    name: 'School', w: 2, h: 2, price: 1500, upkeep: 150, jobs: 20, unlock: 2, burns: true, key: 'c',
    effect: { radius: 8, happy: 10 }, serves: 300,
    desc: 'Houses nearby can grow into apartment blocks.',
    levels: [{
      name: 'University', price: 4000, unlock: 2, upkeep: 400, jobs: 50, effect: { radius: 12, happy: 15 }, serves: 900, draw: 3,
      desc: 'New residents come to study here. Many jobs, and houses in a wide area are happier and can grow into apartment blocks.'
    }]
  },
  stadium: {
    name: 'Stadium', w: 3, h: 3, price: 5000, upkeep: 300, jobs: 30, unlock: 2, burns: true, key: 'm',
    effect: { radius: 10, happy: 15 }, serves: 1500, draw: 3,
    desc: 'Football matches! A big happiness bonus for a large area, and new residents come for it.',
    levels: [{
      name: 'Arena', price: 8000, unlock: 4, upkeep: 600, jobs: 60, effect: { radius: 14, happy: 22 }, serves: 4000, draw: 6,
      desc: 'A covered arena with matches and concerts all year: even happier houses in a huge area, and even more new residents.'
    }]
  },
  airport: {
    name: 'Airport', w: 4, h: 8, price: 20000, upkeep: 1000, jobs: 150, unlock: 3, burns: true, key: 'a',
    effect: { radius: 6, happy: -15 },
    draw: 8,
    desc: 'Planes bring more new residents every month — but they are loud.',
    levels: [{
      name: 'International Airport', price: 30000, unlock: 4, upkeep: 2000, jobs: 300, draw: 16,
      desc: 'Big planes from all over the world: even more new residents and many more jobs.'
    }]
  }
};

// the toolbar, left to right; 'road' and 'bulldoze' are tools, not buildings
const TOOLS = ['road', 'house', 'shop', 'factory', 'park', 'fireStation', 'embankment', 'school', 'stadium', 'airport', 'bulldoze'];
const TOOL_INFO = {
  road: { name: 'Road', key: 'r', unlock: 0, desc: 'Drag to draw a road. Every building but a park needs one. Over water it is a bridge.' },
  bulldoze: { name: 'Bulldozer', key: 'b', unlock: 0, desc: 'Removes buildings, roads, ruins and trees. A road gives its price back, a building half of it.' }
};
// tools drawn as a line from where the drag starts to where it ends
const LINE_TOOLS = ['road', 'embankment', 'bulldoze'];

// how a house of each level is called in the info panel
const HOUSE_LEVEL_NAMES = ['', 'Cottage', 'House', 'Apartment block'];
