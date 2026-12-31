'use strict';

// Starglass — mission 2, The Frozen Road (session 2a). One long river, the Slow, bends twice between Kettle Landing in the west and
// Paywater, the Regent's castle, in the east. South bank: the trade road, two villages, three toll houses, two narrows with a guard
// each. North bank: wild hills in three bowls with most of the workings. Three bridges, all watched.
// In eclipse (`phases`) the river is ice, twice as dear as a road: a way for both sides, open at the back of every guard. At the price
// of a road the first ice carried a hero from castle to castle in two days and the mission ended on day 6; now a run starts half-way.
// On Easy the army of the first day was enough for Paywater when the first ice came on day 5, and a mission of three weeks was over on day 6:
// there the river waits a week (`skyFirst`). Not on Medium: a careless player who gets the ice later comes over it with twice the army
// and wins 93 % of his games instead of 10 % (session T1).
// Plans: the road through both narrows · over the Near Bridge, the hills and down on the Upper Bridge · two or three days on the ice from the
// Elbow to his back gate. What only the ice reaches: the islet in the Pool.
// Rules of the river: sim/phasepath.js, sim/thaw.js; posts, lodge, villages, toll houses: sim/wayside.js. Tiles as in m1.js.
MISSIONS.m2 = {
  id: 'm2', name: 'The Frozen Road', w: 64, h: 64, seed: 7302,
  sky: ['dawn', 'noon', 'dawn', 'noon', 'eclipse', 'eclipse', 'eclipse'],   // three days of ice in a row; at ×1.5 oil the Regent stood in Kettle Landing on day 10 and Hard was lost at once
  skyFirst: { easy: ['dawn', 'noon', 'dawn', 'noon', 'dawn', 'noon', 'dawn'] },   // … and on Easy the first ice comes on day 12
  phases: { eclipse: { of: 'river', from: 'water', to: 'ice', oil: 2 } },
  par: [35, 50],
  brief: 'The river Slow has two banks, three bridges and one opinion: it freezes only in the eclipse. Then it is a road, for you and for the Regent. Read the sky, find the river warden, and take Paywater before he takes Kettle Landing.',
  base: 'snow',
  strokes: [
    // open ground, south
    { k: 'blob', t: 'heath', at: [8, 33], r: [6.5, 4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [28, 49], r: [7, 3.6], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [37, 58], r: [4, 2.4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [54, 48], r: [5, 3.6], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [52, 30], r: [5, 4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [13, 47], r: [3.4, 3], rough: 0.5 },
    { k: 'blob', t: 'bog', at: [30, 60], r: [4.6, 2.2], rough: 0.5 },
    { k: 'blob', t: 'bog', at: [50, 57], r: [3.4, 2.6], rough: 0.5 },
    // … and north
    { k: 'blob', t: 'heath', at: [27, 25], r: [4.6, 4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [8, 9], r: [4, 2.6], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [24, 9], r: [4.6, 3], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [47, 7], r: [5, 2.6], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [61, 12], r: [2.4, 5], rough: 0.5 },
    { k: 'blob', t: 'bog', at: [33, 13], r: [2.6, 2], rough: 0.5 },
    // woods: open wood first, the thick forest inside
    { k: 'line', t: 'wood', pts: [[1, 42], [6, 44], [9, 50]], w: 6, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[-1, 42], [4, 44], [6, 50]], w: 3.8, rough: 0.5 },
    { k: 'blob', t: 'wood', at: [22, 55], r: [4, 4.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [21.4, 56], r: [2.2, 3], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [37.5, 47.5], r: [3.6, 2.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [38, 48], r: [2, 1.4], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [59, 55], r: [4, 5], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [60.6, 54], r: [2.2, 3.4], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [22, 30], r: [2.6, 3.4], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [21.6, 30], r: [1.4, 2], rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[27, 17], [32, 18.6], [36, 17]], w: 4.4, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[28.6, 17], [32, 18.2], [35, 16.6]], w: 2.4, rough: 0.5 },
    { k: 'blob', t: 'wood', at: [4, 3], r: [5, 3], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [3, 2], r: [3.4, 1.8], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [55, 4.6], r: [3, 2.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [54.6, 4], r: [1.7, 1.4], rough: 0.5 },
    // the hills between the three bowls of the north
    { k: 'line', t: 'mountain', pts: [[16, -1], [16.6, 4], [15, 8.6]], w: 4, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[17.6, 14.4], [19.6, 19], [18.6, 23.4]], w: 3.4, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[37, -1], [37.4, 4], [39.4, 8.4]], w: 4.2, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[37, 21.4], [33.6, 23.6], [32.2, 26.4]], w: 2.8, rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [25.4, 14.4], r: [2, 1.3], rough: 0.5 },
    // the narrows of the road: the Low Toll and the High Toll
    { k: 'line', t: 'mountain', pts: [[15.4, 64], [16.6, 57], [18.4, 50], [18.6, 47.4]], w: 4.2, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[44, 64], [43.4, 57], [44.6, 51], [44, 46.4]], w: 4.2, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[42.6, 28], [44.4, 33], [43.4, 37], [44, 39.6]], w: 2.6, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[20, 36.6], [21, 39.4], [20.4, 41.4]], w: 2.4, rough: 0.5 },
    // the rim
    { k: 'line', t: 'mountain', pts: [[-0.8, 5], [-0.6, 10], [-1, 15]], w: 3, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-0.8, 23], [-0.4, 30], [-0.8, 39]], w: 2.8, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-0.6, 52], [2, 60], [10, 63.6], [20, 64.4]], w: 4, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[24, 64.4], [34, 64], [46, 64.4], [58, 63.8], [64, 62]], w: 3.4, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[6, -1], [14, -0.6], [26, -1], [36, -0.6], [48, -1], [60, -0.4]], w: 3, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[64.4, -1], [64, 8], [64.6, 17], [64.2, 27], [64.6, 34]], w: 2.8, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[64.4, 44], [64, 52], [64.4, 62]], w: 3, rough: 0.6 },
    // the river Slow: out of the west, down to the Elbow, up round Paywater, away to the east
    { k: 'river', is: 'river', t: 'water', pts: [[-1.5, 18.4], [4, 19.4], [9, 21.6], [13.4, 26], [16.4, 32], [21, 37], [27, 39.4], [33, 38.4], [37.4, 34], [39.4, 28], [40.4, 22], [43.4, 17.4], [48.4, 15], [54, 16.6], [58, 21], [59.4, 27.6], [59, 34], [61.4, 38.4], [66, 39.6]], w: 2.9 },
    { k: 'blob', is: 'river', t: 'water', at: [36, 32], r: [4, 3.4], rough: 0.35 },
    { k: 'blob', t: 'snow', at: [36, 32], r: [1.3, 1.1], rough: 0.3 },
    { k: 'blob', t: 'ice', at: [8, 14.6], r: [2.6, 1.3], rough: 0.4 },
    { k: 'blob', t: 'water', at: [33.6, 55], r: [2.2, 1.3], rough: 0.4 },
    // the trade road …
    { k: 'road', pts: [[7.6, 31.2], [11.4, 34], [14, 38.6], [17, 42.6], [22, 45], [28, 46], [34, 43.6], [40, 42.4], [45, 42.4], [48.6, 39], [49.4, 35], [51.4, 29.4]], w: 0.85 },
    { k: 'road', pts: [[28, 46], [29.4, 51], [34, 52.4]], w: 0.5 },
    { k: 'road', pts: [[45, 42.4], [49.4, 45], [52, 49.4], [55.6, 50.4]], w: 0.5 },
    // … and the hill path over the three bridges
    { k: 'road', pts: [[7.6, 31.2], [11, 30.8], [12, 27.6], [13.6, 24], [15.4, 19.4], [15.8, 12.4], [20.4, 10.8], [25.4, 11.4], [30, 9.4], [35, 11.6], [41, 11.4], [47.4, 10.6]], w: 0.5 },
    { k: 'road', pts: [[30, 45.4], [30, 41.6], [30.4, 36.4], [29.2, 33], [28, 28], [26.4, 21.4], [23, 16], [20.4, 10.8]], w: 0.5 },
    { k: 'road', pts: [[51.4, 29.6], [48.4, 29.4], [46.6, 26], [46.4, 21], [47.6, 15.4], [47.4, 10.6]], w: 0.55 },
    { k: 'tone', t: 'grey', at: [52, 27], r: [12, 13] }
  ],
  start: { hero: 'ilva', x: 9, y: 31, l: 0, castle: 'kettle' },
  // share: on Hard he gets × 1.31 here instead of × 1.5; with a working of his own from the first day 1.5 left nobody a chance
  regent: { castles: ['paywater'], captains: [{ who: 'crane', x: 49, y: 32, l: 0 }], max: 3, war: { hard: 12 }, share: { hard: 1.31 } },
  things: [
    { id: 'kettle', t: 'castle', style: 'observatory', name: 'Kettle Landing', x: 7, y: 30, owner: 'you', built: ['hall1', 'home1', 'home2', 'tavern', 'wall1'], garrison: [[1, 20], [2, 6]] },
    { id: 'paywater', t: 'castle', style: 'regency', name: 'Paywater', x: 52, y: 28, owner: 'regent', garrison: [[1, 55], [2, 28], [3, 18], [4, 6]] },
    // home: the bend of Kettle Landing
    { id: 'saw1', t: 'working', res: 'timber', x: 5, y: 37 },
    { id: 'quarry1', t: 'working', res: 'stone', x: 13, y: 48 },
    { id: 'post1', t: 'post', x: 10, y: 24 },
    { id: 'lodge', t: 'lodge', hero: 'yrsa', need: 2, x: 17, y: 38 },
    { id: 'well1', t: 'well', x: 11, y: 38 },
    { id: 'sign1', t: 'sign', x: 13, y: 35, text: 'Trade road, east. The river is not a road. Except when it is.' },
    { id: 'p1', t: 'pile', res: 'timber', n: 5, x: 5, y: 25 },
    { id: 'p2', t: 'pile', res: 'gold', n: 500, x: 12, y: 42 },
    { id: 'p3', t: 'pile', res: 'stone', n: 5, x: 3, y: 33 },
    { id: 'c1', t: 'chest', x: 10, y: 54 },
    // the watched ways: three bridges, two narrows. The road is a day shorter and its High Toll strong, the Upper Bridge at the end
    // of the hills is held by half as much: neither way is always the better one
    { id: 'gNear', t: 'guard', x: 14, y: 24, guard: [{ u: 'inkCrow', n: 10 }] },
    { id: 'gLow', t: 'guard', x: 20, y: 44, guard: [{ u: 'duskPage', n: 16 }] },
    { id: 'gMiddle', t: 'guard', x: 30, y: 36, guard: [{ u: 'shadowFencer', n: 9 }] },
    { id: 'gHigh', t: 'guard', x: 44, y: 42, guard: [{ u: 'sealbearer', n: 22 }, { u: 'duskPage', n: 34 }] },
    { id: 'gUpper', t: 'guard', x: 48, y: 18, guard: [{ u: 'sealbearer', n: 8 }, { u: 'shadowFencer', n: 5 }] },
    // the trade road
    { id: 'upperSock', t: 'village', name: 'Upper Sock', x: 26, y: 50 },
    { id: 'lowerSock', t: 'village', name: 'Lower Sock', x: 56, y: 49 },
    { id: 'toll1', t: 'toll', x: 23, y: 43 },
    { id: 'toll2', t: 'toll', x: 33, y: 42 },
    { id: 'toll3', t: 'toll', x: 51, y: 43 },
    { id: 'gold1', t: 'working', res: 'gold', x: 38, y: 53, guard: [{ u: 'sealbearer', n: 14 }] },
    { id: 'copper1', t: 'working', res: 'copper', x: 25, y: 59, guard: [{ u: 'newt', n: 18 }] },
    { id: 'kites', t: 'dwelling', people: 'observatory', unit: 'kite', x: 31, y: 54 },
    { id: 'forge1', t: 'workshop', give: 'drill', x: 39, y: 58 },
    { id: 'post2', t: 'post', x: 27, y: 42 },
    { id: 'sign2', t: 'sign', x: 29, y: 44, text: 'Upper Sock is south. Lower Sock is east. The pair was never found.' },
    { id: 'p4', t: 'pile', res: 'gold', n: 700, x: 34, y: 49 },
    { id: 'p5', t: 'pile', res: 'glass', n: 3, x: 20, y: 52 },
    { id: 'c2', t: 'chest', x: 33, y: 60 },
    { id: 'purse', t: 'artifact', artifact: 'tollpurse', x: 40, y: 46, guard: [{ u: 'duskPage', n: 20 }] },
    // the hills
    { id: 'salt', t: 'working', res: 'frostsalt', x: 6, y: 9, guard: [{ u: 'moth', n: 12 }] },
    { id: 'shrine1', t: 'shrine', spell: 'icicle', x: 12, y: 6 },
    { id: 'star1', t: 'working', res: 'stardust', x: 24, y: 8, guard: [{ u: 'newt', n: 18 }] },
    { id: 'glass1', t: 'working', res: 'glass', x: 33, y: 6, guard: [{ u: 'inkCrow', n: 18 }] },
    { id: 'roots', t: 'dwelling', people: 'rootfolk', unit: 'hedgehog', x: 24, y: 24 },
    { id: 'tower1', t: 'tower', x: 31, y: 31 },
    { id: 'post3', t: 'post', x: 33, y: 28 },
    { id: 'camp1', t: 'camp', x: 19, y: 14 },
    { id: 'copper2', t: 'working', res: 'copper', x: 46, y: 6, guard: [{ u: 'moth', n: 20 }] },
    { id: 'shrine2', t: 'shrine', spell: 'blackIce', x: 59, y: 7, guard: [{ u: 'shadowFencer', n: 12 }] },
    { id: 'gauge', t: 'artifact', artifact: 'icegauge', x: 61, y: 12, guard: [{ u: 'sealbearer', n: 12 }] },
    { id: 'lamp', t: 'artifact', artifact: 'ferrylamp', x: 5, y: 15 },
    { id: 'p6', t: 'pile', res: 'stone', n: 6, x: 28, y: 6 },
    { id: 'p7', t: 'pile', res: 'gold', n: 800, x: 43, y: 8 },
    { id: 'p8', t: 'pile', res: 'stardust', n: 3, x: 22, y: 34 },
    { id: 'c3', t: 'chest', x: 33, y: 21 },
    { id: 'c4', t: 'chest', x: 51, y: 9 },
    { id: 'p10', t: 'pile', res: 'glass', n: 4, x: 62, y: 28 },
    { id: 'well2', t: 'well', x: 36, y: 10 },
    { id: 'sign3', t: 'sign', x: 28, y: 12, text: 'You are here. We checked twice.' },
    // only over the ice: the islet in the Pool
    { id: 'skates', t: 'artifact', artifact: 'ferryskates', x: 36, y: 32 },
    // the corner of the bell nobody rings
    { id: 'sign4', t: 'sign', x: 57, y: 59, text: 'The bell is not broken. It is waiting to be asked politely.' },
    { id: 'scarf', t: 'artifact', artifact: 'longscarf', x: 55, y: 60, guard: [{ u: 'moth', n: 16 }] },
    // the Regent's bend
    { id: 'saw2', t: 'working', res: 'timber', x: 57, y: 43, owner: 'regent' },
    { id: 'gold2', t: 'working', res: 'gold', x: 55, y: 36, owner: 'regent' },
    { id: 'barracks', t: 'dwelling', people: 'regency', unit: 'duskPage', x: 51, y: 21, owner: 'regent' },
    { id: 'cloak', t: 'artifact', artifact: 'sailcloak', x: 55, y: 22, guard: [{ u: 'sealbearer', n: 16 }] },
    { id: 'p9', t: 'pile', res: 'frostsalt', n: 4, x: 47, y: 34 }
  ],
  script: []
};
