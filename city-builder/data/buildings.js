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
//   everyHouse  points of happiness for every house of the city, wherever it stands
//   one       one per city: its tool leaves the bar while it stands
//   choice    what it does that the other projects of a title do not, for the Next title card ({draw}, {happy}, {radius},
//             {w}, {h}, {every}: its own figures)
//   unlock    the milestone (data/milestones.js) that makes it available
//   burns     can catch fire; shore: only on a land tile next to water
//   key       the keyboard shortcut; desc: the toolbar tooltip and the info panel
//   serves    the residents its effect is enough for; with more of them it is crowded and gives less (sim/city.js)
//   smoke     what leaves the chimney on the map: 'dark', 'steam' (a little, white) or nothing (only a picture)
//   towers    apartment blocks in its reach may grow into towers (sim/towers.js)
//   levels    the building's better versions, the second, the third …, bought one after the other from its card on
//             the same tiles (b.up says how many it has): each says what it changes against the one before (price = $
//             for this step, unlock = the milestone that allows it; any of upkeep, jobs, effect, serves, cover, heli,
//             draw, smoke, towers), its name and desc. Its look is the type + 2, 3 … (render/sprites.js).
//             heli: the station keeps a helicopter that flies straight to the fires in its cover
// What the city lives on (session E1, sim/economy.js):
//   goods     what a factory makes, one for every level; trade: $ a month a harbour gets for each of them
//   sight     guests come to see it (one of each kind counts); perGuest: $ a month a hotel gets for each of its guests
//   wantsUni  outside the reach of every university only half of its jobs are filled; teaches: this level is a university
//   dry       a flood does it no harm (and is not stopped by it); shore on a big lot: one of its tiles at least touches water

// The halls of the World Fair (session G2, sim/fair.js), opened in any order from its card. Each shows what the city has and brings
// one newcomer a month for every `per` of it:
//   shows     the figure it lives on, in the words of the card ({n}: how much there is now)
//   more      what the city needs more of for it
const FAIR_HALLS = [
  { id: 'machines', name: 'Machine Hall', per: 6, shows: 'Goods of the factories: {n}', more: 'More goods from factories make it stronger.' },
  { id: 'ideas', name: 'Hall of Ideas', per: 120, shows: 'Desks in offices: {n}', more: 'More office desks near a university make it stronger.' },
  { id: 'guests', name: 'World Hall', per: 15, shows: 'Guests in hotels: {n}', more: 'More guests in the hotels make it stronger.' },
  { id: 'towers', name: 'Tower Hall', per: 4, shows: 'Residential towers: {n}', more: 'More residential towers make it stronger.' },
  { id: 'shores', name: 'Sea Hall', per: 120, shows: 'Residents over the water: {n}', more: 'More residents on the other bank make it stronger.' },
  { id: 'gardens', name: 'Garden Hall', per: 0.5, shows: 'City Gardens: {n}', more: 'More City Gardens make it stronger.' }
];
// $ of the first hall that is opened, the second …, whichever it is
const FAIR_PRICES = [30000, 50000, 70000, 100000, 140000, 190000];

const BUILDINGS = {
  house: {
    name: 'House', w: 1, h: 1, price: 100, upkeep: 0, unlock: 0, burns: true, key: 'h',
    desc: 'Home for residents. Grows into a bigger house, an apartment block and, near a hospital, a tower when its people are happy.'
  },
  shop: {
    name: 'Shop', w: 1, h: 1, price: 250, upkeep: 10, jobs: 8, unlock: 0, burns: true, key: 's',
    effect: { radius: 6, happy: 10 }, serves: 100,
    desc: 'Gives jobs. Houses nearby are happier.',
    levels: [{
      name: 'Shopping Mall', price: 1200, unlock: 2, upkeep: 60, jobs: 30, effect: { radius: 9, happy: 15 }, serves: 400,
      desc: 'A big mall: many more jobs, and houses in a wider area are happier.'
    }, {
      name: 'Department Store', price: 12000, unlock: 4, upkeep: 200, jobs: 80, effect: { radius: 12, happy: 18 }, serves: 1200,
      desc: 'Everything under one roof: room for very many visitors, and a very wide reach.'
    }]
  },
  factory: {
    name: 'Factory', w: 2, h: 2, price: 400, upkeep: 0, jobs: 30, unlock: 0, burns: true, key: 'f',
    effect: { radius: 4, happy: -20 }, smoke: 'dark', goods: 1,
    desc: 'Gives many jobs, but its smoke makes houses nearby unhappy.',
    levels: [{
      name: 'Modern Factory', price: 1500, unlock: 2, upkeep: 40, jobs: 60, effect: { radius: 3, happy: -12 }, smoke: 'steam', goods: 2,
      desc: 'Twice the jobs, and a filter on the chimney: much less smoke.'
    }, {
      name: 'High-Tech Plant', price: 7000, unlock: 4, upkeep: 160, jobs: 130, effect: { radius: 0, happy: 0 }, smoke: '', goods: 3,
      desc: 'Many clean jobs and no smoke at all: homes may stand next to it.'
    }]
  },
  // ----- E1: the office and the harbour -----
  office: {
    name: 'Office', w: 1, h: 1, price: 2000, upkeep: 40, jobs: 40, unlock: 3, burns: true, key: 'o', wantsUni: true,
    desc: 'Many clean jobs on one tile. Far from a university only half of its desks are filled.',
    levels: [{
      name: 'Office Tower', price: 8000, unlock: 4, upkeep: 150, jobs: 120,
      desc: 'Three times the desks on the same tile.'
    }, {
      name: 'Skyscraper', price: 30000, unlock: 5, upkeep: 450, jobs: 300, draw: 2,
      desc: 'The skyline is seen from far away: new residents come for it, and one tile gives work to a whole district.'
    }]
  },
  harbour: {
    name: 'Harbour', w: 2, h: 2, price: 4000, upkeep: 100, jobs: 50, unlock: 2, burns: true, shore: true, one: true, dry: true, key: 'd', trade: 15,
    desc: 'Ships take what the factories make: the more factories and the higher their level, the more money. It stands on the shore, and a flood does it no harm.',
    levels: [{
      name: 'Container Port', price: 40000, unlock: 4, upkeep: 300, jobs: 120, trade: 35,
      desc: 'Big ships and a tall crane: much more money for everything the factories make.'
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
    name: 'Fire Station', w: 2, h: 2, price: 1000, upkeep: 80, jobs: 10, unlock: 2, key: 'e',
    cover: 8,
    desc: 'Its fire truck puts out fires nearby. Houses in its cover feel safer.',
    levels: [{
      name: 'Helicopter Fire Station', price: 3000, unlock: 2, upkeep: 200, jobs: 20, cover: 16, heli: true,
      desc: 'A fire helicopter flies straight to fires twice as far away, no road needed. The truck still drives to the near ones.'
    }]
  },
  embankment: {
    name: 'Embankment', w: 1, h: 1, price: 50, upkeep: 1, unlock: 2, shore: true, key: 'k',
    desc: 'A wall on the shore: a flood does not get past it.'
  },
  school: {
    name: 'School', w: 2, h: 2, price: 1500, upkeep: 100, jobs: 20, unlock: 1, burns: true, key: 'c',
    effect: { radius: 8, happy: 10 }, serves: 300,
    desc: 'Houses nearby can grow into apartment blocks.',
    choice: 'Houses near it may grow into apartment blocks.',
    levels: [{
      name: 'University', price: 4000, unlock: 2, upkeep: 400, jobs: 50, effect: { radius: 12, happy: 15 }, serves: 900, draw: 6, teaches: true,
      choice: 'No new land: a school becomes one. {draw} newcomers a month. It opens the Inventors\' Show, and offices need one near.',
      desc: 'New residents come to study here. Many jobs, and houses in a wide area are happier and can grow into apartment blocks.'
    }]
  },
  // ----- S3: the beach -----
  beach: {
    name: 'Beach', w: 1, h: 1, price: 150, upkeep: 10, unlock: 3, shore: true, dry: true, sight: true, key: 'w',
    effect: { radius: 4, happy: 6 }, serves: 150,
    desc: 'Sand by the water: happier houses nearby. A flood does it no harm, and it stops no flood. It needs no road.'
  },
  // ----- E1: the hotel -----
  hotel: {
    name: 'Hotel', w: 1, h: 1, price: 3000, upkeep: 80, jobs: 15, unlock: 3, burns: true, key: 'g', perGuest: 8,
    desc: 'Guests pay to see the city. More sights bring more guests; more hotels share them.',
    levels: [{
      name: 'Grand Hotel', price: 25000, unlock: 4, upkeep: 250, jobs: 40, perGuest: 24,
      desc: 'Suites with a view: every guest pays three times as much.'
    }]
  },
  // H1: the clinic pleases a few houses; what it is bought for is its hospital, round which apartment blocks grow into towers
  clinic: {
    name: 'Clinic', w: 2, h: 2, price: 3000, upkeep: 150, jobs: 15, unlock: 2, burns: true, key: 'i',
    effect: { radius: 8, happy: 5 }, serves: 600,
    desc: 'A doctor nearby: happier houses. It can become a hospital, and towers grow only near one.',
    levels: [{
      name: 'Hospital', price: 20000, unlock: 3, upkeep: 450, jobs: 60, effect: { radius: 12, happy: 8 }, serves: 4000, towers: true,
      desc: 'Every four months an apartment block in its reach grows into a tower with 100 residents.'
    }]
  },
  stadium: {
    name: 'Stadium', w: 3, h: 3, price: 5000, upkeep: 300, jobs: 30, unlock: 2, burns: true, key: 'm', sight: true,
    effect: { radius: 10, happy: 15 }, serves: 1500, draw: 3,
    choice: 'Happier houses in a wide area: {happy}. {draw} newcomers a month. It opens the Concert.',
    desc: 'Football matches! A big happiness bonus for a large area, and new residents come for it.',
    levels: [{
      name: 'Arena', price: 20000, unlock: 3, upkeep: 600, jobs: 60, effect: { radius: 14, happy: 22 }, serves: 4000, draw: 6,
      choice: 'No new land: a stadium becomes one. Happier houses, no noise. It opens the Games.',
      desc: 'A covered arena with matches and concerts all year: even happier houses in a huge area, and even more new residents.'
    }]
  },
  airport: {
    name: 'Airport', w: 4, h: 8, price: 60000, upkeep: 1000, jobs: 150, unlock: 3, burns: true, one: true, sight: true, key: 'a',
    effect: { radius: 6, happy: -15 },
    draw: 8,
    choice: 'The most newcomers: {draw} a month. The hotels get more guests. It is loud and takes {w} × {h} tiles.',
    desc: 'Planes bring more new residents every month, and more guests for the hotels — but they are loud.',
    levels: [{
      name: 'International Airport', price: 250000, unlock: 5, upkeep: 2000, jobs: 300, draw: 16,
      desc: 'Big planes from all over the world: even more new residents and many more jobs.'
    }]
  },
  hall: {
    name: 'Village Hall', w: 2, h: 2, price: 800, upkeep: 30, jobs: 5, unlock: 1, burns: true, one: true, key: 't', draw: 2,
    desc: 'The heart of the city: more newcomers every month. It grows with the city.',
    levels: [{
      name: 'Town Hall', price: 3500, unlock: 2, upkeep: 100, jobs: 15, draw: 4,
      desc: 'A clock tower over the roofs: even more newcomers.'
    }, {
      name: 'City Hall', price: 150000, unlock: 5, upkeep: 1000, jobs: 40, draw: 7, sight: true,
      desc: 'Columns, a green dome and a golden spike: a Capital needs it.',
      choice: 'The hall gets its dome. {draw} newcomers a month.'
    }]
  },
  amusement: {
    name: 'Amusement Park', w: 3, h: 3, price: 80000, upkeep: 800, jobs: 40, unlock: 3, burns: true, one: true, sight: true, key: 'u',
    effect: { radius: 10, happy: 6 }, draw: 6,
    desc: 'Families move here for the big wheel: the most newcomers, and happier houses around.',
    choice: 'The most newcomers: {draw} a month.'
  },
  zoo: {
    name: 'Zoo', w: 3, h: 3, price: 60000, upkeep: 600, jobs: 30, unlock: 3, burns: true, one: true, sight: true, key: 'z',
    effect: { radius: 12, happy: 10 }, draw: 3,
    desc: 'The happiest neighbourhood: a big bonus for the houses in a wide area, and new residents come for it.',
    choice: 'The happiest houses: {happy} for {radius} tiles around.'
  },
  tvTower: {
    name: 'TV Tower', w: 1, h: 1, price: 70000, upkeep: 600, jobs: 10, unlock: 3, burns: true, one: true, sight: true, key: 'v',
    everyHouse: 3, draw: 2,
    desc: 'Every house in the city is a little happier, wherever it stands. It takes only one tile.',
    choice: 'Every house of the city: {every}. It takes only one tile.'
  },
  // ----- G2: the Old Town Square and the World Fair (sim/fair.js) -----
  oldTown: {
    name: 'Old Town Square', w: 1, h: 1, price: 15000, upkeep: 200, jobs: 5, unlock: 4, burns: true, one: true, sight: true, key: 'q',
    desc: 'Houses round the square stay small, and people come to see them.'
  },
  // its levels are the number of its open halls (b.halls names them: b.up is always as many): not bought as an upgrade, but on its card
  worldFair: {
    name: 'World Fair', w: 6, h: 2, price: 30000, upkeep: 500, jobs: 60, unlock: 5, burns: true, one: true, sight: true, key: 'x',
    desc: 'Every hall shows what your city has: the more you have, the more people come.',
    levels: FAIR_PRICES.map((price, k) => ({ name: 'World Fair', price, unlock: 5, upkeep: 500 + 400 * (k + 1), desc: 'Every next hall is dearer. Open the best one first!' }))
  },
  // ----- G3: the Central Station: its two trains are chosen on its card (city.trains, sim/economy.js) -----
  station: {
    name: 'Central Station', w: 4, h: 2, price: 30000, upkeep: 800, jobs: 40, unlock: 5, burns: true, one: true, key: 'l',
    desc: 'Trains bring people for your empty jobs: do they move in, or come for the day and pay?'
  }
};

// The toolbar, left to right; 'road' and 'bulldoze' are tools, not buildings, and stand at its two ends for good. Between
// them the parts, a thin line between two: what a new city has, then what the Village, the Town, the City and the titles after it open. So what
// is new always stands on the right of what was there, and no tool moves when another one opens. What a city can do
// without (trees, the wall, the beach) stands at the end of its part.
const TOOL_PARTS = [['house', 'shop', 'factory', 'park'], ['school', 'hall'], ['harbour', 'clinic', 'fireStation', 'stadium', 'trees', 'embankment'], ['office', 'hotel', 'amusement', 'zoo', 'tvTower', 'airport', 'beach'], ['oldTown'], ['worldFair', 'station']];
const TOOLS = ['road', ...TOOL_PARTS.flat(), 'bulldoze'];
const TOOL_INFO = {
  road: { name: 'Road', key: 'r', unlock: 0, desc: 'Drag to draw a road. Every building but a park and a beach needs one. Over water it is a bridge.' },
  trees: { name: 'Plant trees', key: 'n', unlock: 2, price: TREE_PRICE, desc: 'Young trees on free grass, drawn as a line. In a year they are forest: four of them within two tiles make a house happier.' },
  bulldoze: { name: 'Bulldozer', key: 'b', unlock: 0, desc: 'Removes buildings, roads, ruins and trees. A road gives its price back, a building half of it.' }
};
// tools drawn as a line from where the drag starts to where it ends
const LINE_TOOLS = ['road', 'embankment', 'trees', 'bulldoze'];

// how a house of each level is called in the info panel
const HOUSE_LEVEL_NAMES = ['', 'Cottage', 'House', 'Apartment block', 'Tower'];
