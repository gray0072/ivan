'use strict';

// Starglass — mission 3, The Forest Treaty (session 3a). One great old wood, round like a leaf, with snow at its edges and a bog
// under it. Northlight, the Observatory's winter station, stands at its northern edge; the Regent holds Straightedge in the west and
// Ledgermain in the east, and his Ruled Road runs between them straight through the trees.
// Three plans: round the wood by the west (short, over the Icicle Stair) or by the east (longer, past the mint), or through the wood,
// where the Rootfolk help who leaves the seven groves standing (rules: sim/treaty.js, numbers: data/treaty.js, tasks: data/quests-m3.js).
// The wood is one thick forest first; its glades and ways are cut out of it afterwards, each with a width of its own.
MISSIONS.m3 = {
  id: 'm3', name: 'The Forest Treaty', w: 72, h: 72, seed: 9203,
  sky: ['dawn', 'noon', 'dawn', 'eclipse', 'dawn', 'noon', 'dawn'],
  par: [42, 60], heroes: 3,
  brief: 'The Regent is ruling a road through the oldest wood of the plateau, with a ruler. A standing grove keeps the new soldiers of the castle beside it. Leave the groves standing, and take Straightedge and Ledgermain.',
  base: 'snow',
  strokes: [
    // open ground round the wood
    { k: 'blob', t: 'heath', at: [35, 10], r: [8, 4], rough: 0.45 },
    { k: 'blob', t: 'heath', at: [50, 12], r: [4, 2.6], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [22, 7], r: [4.4, 2.4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [6, 25], r: [4, 3.4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [65, 26], r: [3.6, 4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [8, 38], r: [5, 4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [63, 43], r: [5, 4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [57, 7], r: [4, 2.6], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [6, 12], r: [3.4, 3], rough: 0.5 },
    // the bog in the south
    { k: 'line', t: 'bog', pts: [[12, 62], [24, 63], [37, 62.5], [50, 63.5], [60, 61]], w: 10, rough: 0.5 },
    { k: 'blob', t: 'heath', at: [29, 61.5], r: [3.4, 2], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [55, 61], r: [3, 2], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [13, 66], r: [3, 2], rough: 0.5 },
    // the wood: a loose rim, then the thick forest
    { k: 'blob', t: 'wood', at: [35.5, 37.5], r: [26, 20.5], rough: 0.3 },
    { k: 'blob', t: 'thicket', at: [35.5, 37.5], r: [24.6, 18.8], rough: 0.24 },
    { k: 'blob', t: 'wood', at: [35.5, 37.5], r: [22, 17], rough: 0.3, under: true },
    // glades
    { k: 'blob', t: 'heath', at: [35.5, 34], r: [7.8, 4.4], rough: 0.3 },           // the Moot: the hollow giant stump
    { k: 'blob', t: 'wood', at: [27, 23], r: [3.8, 2.6], rough: 0.5 },            // Nodding Birches
    { k: 'blob', t: 'wood', at: [48, 24], r: [4, 2.8], rough: 0.5 },              // Lantern Larches
    { k: 'blob', t: 'snow', at: [18.5, 31], r: [3.2, 2.8], rough: 0.5 },          // the Old Choir
    { k: 'blob', t: 'wood', at: [54, 34], r: [3.6, 3], rough: 0.5 },              // Three Sisters
    { k: 'blob', t: 'heath', at: [40, 50.5], r: [4.4, 2.6], rough: 0.5 },         // Mother Rowan
    { k: 'blob', t: 'wood', at: [21, 49], r: [3.8, 2.8], rough: 0.5 },            // the Quiet Ring
    { k: 'blob', t: 'gravel', at: [46.5, 41.5], r: [3.4, 2.2], rough: 0.5 },      // the Short Wood, cut already
    { k: 'blob', t: 'snow', at: [31, 44.8], r: [3.4, 2.4], rough: 0.4 },             // the Oakbacks' hollow
    { k: 'blob', t: 'wood', at: [50, 47], r: [2.6, 2], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [40.5, 25.5], r: [2.4, 1.8], rough: 0.5 },
    // the ways of the wood
    { k: 'line', t: 'wood', pts: [[34, 17], [31.5, 20], [28, 22.5], [29, 26.5], [33, 30], [35, 32]], w: 2.2, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[42, 17.5], [44, 21], [48, 23.5], [47.6, 27.6], [43.6, 31], [39, 33]], w: 1.9, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[44, 21], [41, 25], [39.6, 29], [37, 32]], w: 1.2, rough: 0.4 },
    { k: 'line', t: 'wood', pts: [[20.4, 20], [20.4, 24], [21, 26.6], [18.5, 30], [17.4, 35], [15, 38]], w: 2.2, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[48.5, 24.5], [54, 27.5], [54.6, 33], [57, 39]], w: 2, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[36, 37], [37.6, 42], [40, 48], [38.6, 53], [37, 58]], w: 1.8, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[24, 38.6], [21.6, 43], [21, 48], [18, 53], [15.6, 58]], w: 1.6, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[31, 39.6], [30.4, 44], [32.6, 48.6], [39, 50.4]], w: 1.3, rough: 0.4 },
    { k: 'line', t: 'wood', pts: [[49, 41], [50.4, 46.4], [52.6, 51], [53, 57]], w: 1.7, rough: 0.5 },
    // the lane he had cut for his road: bare and as wide as the form allows
    { k: 'line', t: 'gravel', pts: [[11, 38.5], [24, 38.9], [36, 39.3], [48, 39.7], [61, 40.2]], w: 3, rough: 0.22 },
    // small woods outside the great one
    { k: 'blob', t: 'wood', at: [3.6, 19], r: [3, 2.4], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [2.8, 19.2], r: [1.8, 1.5], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [11, 27.4], r: [2.8, 2.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [11.2, 27.6], r: [1.8, 1.7], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [5, 54], r: [4, 2.8], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [3.4, 53.6], r: [2.4, 1.7], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [68, 8], r: [3, 3], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [69, 7.4], r: [1.8, 2], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [69, 28], r: [2.4, 3], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [69.8, 28.4], r: [1.6, 1.9], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [28, 5], r: [2.6, 2], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [27.8, 4], r: [1.7, 1.2], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [66, 58.6], r: [3.2, 1.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [56.8, 24.4], r: [1.7, 1.5], rough: 0.3 },
    // the hedge between the western land and the Old Choir
    { k: 'line', t: 'thicket', pts: [[14.4, 26], [13.6, 30], [13.6, 34]], w: 2.4, rough: 0.4 },
    // the rim of the plateau: in pieces, thick here and thin there, so that it is a country's end and not a frame
    { k: 'line', t: 'mountain', pts: [[-1, 0.6], [6, 1.4], [12, 0]], w: 5, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[12, 0], [24, -1.6], [31, -0.6]], w: 3.4, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[31, -0.4], [40, 1.6], [47, -0.4]], w: 5, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[47, -1], [57, -0.8], [64, 0.6], [73, 0]], w: 3.8, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-1, 3], [0.4, 9], [-0.4, 15]], w: 4, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[-0.8, 15], [-1.2, 24], [1.2, 30], [-0.4, 36]], w: 3.6, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[-1, 36], [-0.6, 46], [0, 56], [-1.4, 64], [1, 73]], w: 3.6, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[72, 3], [71.6, 12], [73, 20], [71.6, 27]], w: 3.6, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[72.4, 27], [70.6, 36], [72.4, 45], [71, 54]], w: 4, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[72, 54], [72.6, 64], [70.6, 73]], w: 3.4, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[0, 71], [9, 72.4], [18, 71.4]], w: 4, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[18, 72.4], [30, 71], [39, 72.8], [50, 72]], w: 3.6, rough: 0.7 },
    { k: 'line', t: 'mountain', pts: [[50, 72.4], [58, 70.8], [66, 72], [73, 71]], w: 4, rough: 0.7 },
    // the Icicle Stair: broken ground on the short way west
    { k: 'blob', t: 'mountain', at: [4.6, 32.6], r: [1.5, 1], rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [67.6, 17.4], r: [1.4, 1.1], rough: 0.5 },
    // the two ridges that close the northern land, each with one gap
    { k: 'line', t: 'mountain', pts: [[14.6, 1], [15.4, 5.4], [13.4, 9.4]], w: 3.6, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[13, 15], [15.4, 18], [17, 21.4], [15.4, 24.6]], w: 4, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[61, 15.6], [57.6, 15.4], [55.4, 17.6], [57, 21], [60, 23]], w: 4, rough: 0.4 },
    { k: 'line', t: 'mountain', pts: [[62.6, 2], [62, 6], [63.6, 9]], w: 3.4, rough: 0.5 },
    // smaller heights: south of both castles, one alone in the bog
    { k: 'line', t: 'mountain', pts: [[1, 49], [5, 50.4], [8.6, 49.6]], w: 3.2, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[70, 52.4], [66, 53.6], [62.6, 52.4]], w: 3.2, rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [44.6, 66], r: [2.2, 1.5], rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [67, 33], r: [2.4, 1.5], rough: 0.5 },
    // the Murmur: from the north-west through the wood into the bog
    { k: 'river', t: 'ice', pts: [[25, -1], [26, 4], [24, 9], [22.4, 13.4], [23.4, 18]], w: 1.7 },
    { k: 'river', t: 'water', pts: [[23.4, 18], [23, 24], [25.4, 30], [27.6, 35], [26.6, 41], [25, 46], [27.4, 52], [30.4, 56], [32, 60], [35, 64]], w: 1.35 },
    { k: 'blob', t: 'water', at: [36, 65.4], r: [4.6, 2.3], rough: 0.45 },
    { k: 'blob', t: 'water', at: [20, 64], r: [2.4, 1.4], rough: 0.5 },
    { k: 'blob', t: 'water', at: [51, 65.8], r: [2.6, 1.4], rough: 0.5 },
    { k: 'blob', t: 'ice', at: [64.5, 64.5], r: [4, 3], rough: 0.4 },
    // roads: the Ruled Road, the station's paths, the carters' way round the east
    { k: 'road', pts: [[9, 39.2], [18, 39.2], [27, 39.4], [36, 39.6], [45, 39.8], [54, 40.2], [58.6, 41.6], [62, 42.2]], w: 0.95 },
    { k: 'road', pts: [[34, 12.3], [34.4, 15], [33.6, 18]], w: 0.6 },
    { k: 'road', pts: [[34.4, 15], [28, 14.4], [23, 13.4], [17, 12.4], [11, 12], [7.4, 15], [6, 21], [6.6, 28], [6, 33], [5, 36.6], [6.4, 39.2], [9, 39.3]], w: 0.55 },
    { k: 'road', pts: [[34.4, 15], [41, 14.6], [48, 13], [54, 11.4], [60, 11.6], [64, 14.6], [66, 20], [65.4, 27], [63, 32.6], [65.4, 35.4], [66, 39.4], [64.8, 42], [62, 42.2]], w: 0.6 },
    { k: 'road', pts: [[62, 42.2], [60.6, 46], [57.4, 50], [55.4, 55], [54.6, 60]], w: 0.5 },
    { k: 'road', pts: [[27.4, 51.6], [23.6, 50.4], [21, 48.6]], w: 0.45 },
    // soot
    { k: 'tone', t: 'grey', at: [8, 38], r: [9, 9] },
    { k: 'tone', t: 'grey', at: [63, 41], r: [10, 10] },
    { k: 'tone', t: 'grey', at: [24, 39], r: [12, 2.6] },
    { k: 'tone', t: 'grey', at: [47, 40], r: [12, 3.2] }
  ],
  start: { hero: 'ilva', x: 35, y: 13, l: 0, castle: 'northlight', stock: { gold: 9000, timber: 14, stone: 14, glass: 4, copper: 4, stardust: 4, frostsalt: 3 } },
  // which groves keep the new soldiers of which castle (sim/treaty.js): on each side two stand on the first day, the third he has cut.
  // Mother Rowan in the middle keeps nobody. `holds` and `frees` are put into other lines as they are: no parameter in them
  beside: {
    straightedge: { groves: ['birches', 'choir', 'ring'], holds: 'It keeps a third of the new soldiers of Straightedge.', frees: 'Straightedge gets more new soldiers each week.' },
    ledgermain: { groves: ['larches', 'sisters', 'short'], holds: 'It keeps a third of the new soldiers of Ledgermain.', frees: 'Ledgermain gets more new soldiers each week.' }
  },
  // both castles know the road between them; three captains hold two castles, so one is always on his way
  regent: {
    max: 3, incomePart: { easy: 1, medium: 1, hard: 0.9 },         // his part of the income of two castles: the rest goes into the road
    war: { hard: 12 },                    // from day 8 on two captains stood at the gate before the first new troops
    share: { medium: 1.15, hard: 1.42 },  // × his income, growth and start stock: whole groves take most of the growth away again (`beside`)
    fresh: { medium: 0.85, hard: 0.88 },  // × that when Ilva comes without a satchel (45 % and 10 % won before)
    stock: { gold: 3500, timber: 12, stone: 10, glass: 4, copper: 4, stardust: 4, frostsalt: 4 },
    captains: [{ who: 'rusk', x: 12, y: 40, l: 0 }, { who: 'crane', x: 58, y: 40, l: 0 }],
    chart: [[9, 38, 8], [17, 39, 4], [23, 39, 4], [29, 39, 4], [35, 39, 4], [41, 40, 4], [47, 40, 5], [53, 40, 4], [62, 41, 9]]
  },
  things: [
    { id: 'northlight', t: 'castle', style: 'observatory', name: 'Northlight', x: 34, y: 12, owner: 'you', built: ['hall1', 'hall2', 'home1', 'home2', 'tavern', 'wall1'], garrison: [[1, 16], [2, 4]] },
    { id: 'straightedge', t: 'castle', style: 'regency', name: 'Straightedge', x: 9, y: 38, owner: 'regent', built: ['hall1', 'home1', 'home2', 'wall1', 'wall2'], garrison: [[1, 60], [2, 26], [3, 17]] },
    { id: 'ledgermain', t: 'castle', style: 'regency', name: 'Ledgermain', x: 62, y: 41, owner: 'regent', built: ['hall1', 'home1', 'home2', 'wall1', 'wall2'], garrison: [[1, 54], [2, 30], [3, 17]] },
    // ── the seven groves: five stand, two he has cut already, one on each side of the road ──
    { id: 'birches', t: 'grove', look: 'birch', name: 'Nodding Birches', x: 29, y: 22 },
    { id: 'larches', t: 'grove', look: 'larch', name: 'Lantern Larches', x: 48, y: 24 },
    { id: 'choir', t: 'grove', look: 'choir', name: 'Old Choir', x: 18, y: 30 },
    { id: 'sisters', t: 'grove', look: 'sisters', name: 'Three Sisters', x: 54, y: 34 },
    { id: 'rowan', t: 'grove', look: 'rowan', name: 'Mother Rowan', x: 40, y: 50 },
    { id: 'ring', t: 'grove', look: 'ring', name: 'Quiet Ring', x: 20, y: 48, state: 'felled' },
    { id: 'short', t: 'grove', look: 'short', name: 'Short Wood', x: 47, y: 42, state: 'felled' },
    // ── the wood: the Moot, the homes, the root ways in pairs ──
    { id: 'moot', t: 'council', x: 35, y: 34 },
    { id: 'hogs', t: 'dwelling', people: 'rootfolk', unit: 'hedgehog', pact: 'truce', x: 25, y: 24 },
    { id: 'runners', t: 'dwelling', people: 'rootfolk', unit: 'antlerRunner', pact: 'friends', x: 51, y: 25 },
    { id: 'oaks', t: 'dwelling', people: 'rootfolk', unit: 'oakback', pact: 'friends', x: 31, y: 45 },
    { id: 'way1', t: 'rootway', name: 'under Northlight', to: 'way2', pact: 'ways', x: 45, y: 18 },
    { id: 'way2', t: 'rootway', name: 'the Moot, east side', to: 'way1', pact: 'ways', x: 40, y: 34 },
    { id: 'way3', t: 'rootway', name: 'the Moot, west side', to: 'way4', pact: 'ways', x: 31, y: 34 },
    { id: 'way4', t: 'rootway', name: 'behind Straightedge', to: 'way3', pact: 'ways', x: 12, y: 47 },
    { id: 'way5', t: 'rootway', name: 'by Mother Rowan', to: 'way6', pact: 'ways', x: 43, y: 51 },
    { id: 'way6', t: 'rootway', name: 'behind Ledgermain', to: 'way5', pact: 'ways', x: 55, y: 37 },
    // ── the people with a task ──
    { id: 'hob', t: 'person', quest: 'saw', look: 'hob', name: 'Hob Kindling', x: 43, y: 16 },
    { id: 'bolete', t: 'person', quest: 'soup', look: 'bolete', name: 'Mother Bolete', x: 38, y: 37 },
    { id: 'fennick', t: 'person', quest: 'letters', look: 'fennick', name: 'Fennick Stile', x: 25, y: 20 },
    { id: 'linnea', t: 'person', quest: 'bees', look: 'linnea', name: 'Linnea Humble', x: 57, y: 29 },
    { id: 'oldoak', t: 'person', quest: 'rings', look: 'oldoak', name: 'The Old Gentleman', x: 14, y: 55 },
    { id: 'mailbag', t: 'find', quest: 'letters', x: 30, y: 61, text: 'A mailbag, frozen shut and very full. One letter on top says: Urgent.', guard: [{ u: 'newt', n: 18 }] },
    { id: 'osric', t: 'captive', quest: 'bees', x: 30, y: 38, text: 'The lock opens. Osric Humble steps out, humming, and forty bees with him.', guard: [{ u: 'fencer', n: 10 }, { u: 'seal', n: 12 }] },
    { id: 'inspectors', t: 'guard', x: 20, y: 56, guard: [{ u: 'seal', n: 15 }, { u: 'page', n: 22 }] },
    // ── the northern land ──
    { id: 'hobsaw', t: 'working', res: 'timber', x: 44, y: 9 },
    { id: 'gold0', t: 'working', res: 'gold', x: 50, y: 5, guard: [{ u: 'page', n: 24 }, { u: 'crow', n: 9 }] },
    { id: 'quarry1', t: 'working', res: 'stone', x: 55, y: 7, guard: [{ u: 'page', n: 14 }] },
    { id: 'copper1', t: 'working', res: 'copper', x: 20, y: 7, guard: [{ u: 'crow', n: 14 }] },
    { id: 'kites', t: 'dwelling', people: 'observatory', unit: 'kite', x: 29, y: 10 },
    { id: 'well1', t: 'well', x: 46, y: 12 },
    { id: 'sign1', t: 'sign', x: 36, y: 17, text: 'South: the wood. It was here before the road, before the Regent and before this sign.' },
    { id: 'p1', t: 'pile', res: 'timber', n: 5, x: 31, y: 17 },
    { id: 'p2', t: 'pile', res: 'gold', n: 600, x: 40, y: 6 },
    { id: 'p3', t: 'pile', res: 'stone', n: 6, x: 51, y: 9 },
    { id: 'p4', t: 'pile', res: 'glass', n: 3, x: 18, y: 16 },
    { id: 'p5', t: 'pile', res: 'gold', n: 500, x: 50, y: 17 },
    { id: 'p18', t: 'pile', res: 'frostsalt', n: 2, x: 24, y: 3 },
    { id: 'c1', t: 'chest', x: 57, y: 4 },
    { id: 'c2', t: 'chest', x: 19, y: 11 },
    { id: 'c3', t: 'chest', x: 54, y: 24 },
    { id: 'gWest', t: 'guard', x: 14, y: 12, guard: [{ u: 'seal', n: 17 }, { u: 'page', n: 26 }] },
    { id: 'gEast', t: 'guard', x: 62, y: 12, guard: [{ u: 'fencer', n: 12 }, { u: 'page', n: 26 }] },
    { id: 'gChoir', t: 'guard', x: 20, y: 23, guard: [{ u: 'crow', n: 32 }] },
    { id: 'gBirch', t: 'guard', x: 28, y: 26, guard: [{ u: 'newt', n: 19 }] },
    { id: 'gLantern', t: 'guard', x: 40, y: 28, guard: [{ u: 'moth', n: 26 }] },
    { id: 'gLarch', t: 'guard', x: 47, y: 28, guard: [{ u: 'seal', n: 21 }] },
    { id: 'gBrook', t: 'guard', x: 54, y: 26, guard: [{ u: 'moth', n: 28 }] },
    // ── the western land, over the Icicle Stair ──
    { id: 'glass1', t: 'working', res: 'glass', x: 6, y: 9, guard: [{ u: 'newt', n: 16 }] },
    { id: 'gold1', t: 'working', res: 'gold', x: 4, y: 27, guard: [{ u: 'fencer', n: 12 }] },
    { id: 'camp1', t: 'camp', x: 9, y: 23 },
    { id: 'tower1', t: 'tower', x: 10, y: 19 },
    { id: 'p6', t: 'pile', res: 'frostsalt', n: 3, x: 10, y: 6 },
    { id: 'p7', t: 'pile', res: 'gold', n: 800, x: 4, y: 15 },
    { id: 'c4', t: 'chest', x: 8, y: 26 },
    { id: 'sign2', t: 'sign', x: 5, y: 30, text: 'The Icicle Stair. Steps are numbered. Number nine has been withdrawn.' },
    { id: 'gStair', t: 'guard', x: 9, y: 32, guard: [{ u: 'fencer', n: 11 }, { u: 'seal', n: 16 }] },
    { id: 'shrine1', t: 'shrine', spell: 'whisper', x: 20, y: 33 },
    { id: 'c5', t: 'chest', x: 21, y: 28 },
    // ── the eastern land, past the mint ──
    { id: 'copper2', t: 'working', res: 'copper', x: 68, y: 15, guard: [{ u: 'seal', n: 15 }] },
    { id: 'mint', t: 'working', res: 'gold', x: 69, y: 23, guard: [{ u: 'fencer', n: 11 }, { u: 'crow', n: 18 }] },
    { id: 'forge1', t: 'workshop', give: 'focus', x: 61, y: 20 },
    { id: 'well2', t: 'well', x: 63, y: 25 },
    { id: 'mill1', t: 'mill', x: 61, y: 29 },
    { id: 'p8', t: 'pile', res: 'stardust', n: 3, x: 69, y: 5 },
    { id: 'p9', t: 'pile', res: 'gold', n: 900, x: 62, y: 17 },
    { id: 'c6', t: 'chest', x: 68, y: 20 },
    { id: 'sign3', t: 'sign', x: 67, y: 26, text: 'The mint is closed for counting. It was closed for counting last winter too.' },
    { id: 'gGate', t: 'guard', x: 62, y: 33, guard: [{ u: 'fencer', n: 13 }, { u: 'seal', n: 18 }] },
    { id: 'gGlade', t: 'guard', x: 55, y: 31, guard: [{ u: 'crow', n: 30 }, { u: 'fencer', n: 10 }] },
    { id: 'p10', t: 'pile', res: 'frostsalt', n: 3, x: 51, y: 35 },
    // ── the middle and the south of the wood ──
    { id: 'p11', t: 'pile', res: 'gold', n: 700, x: 30, y: 36 },
    { id: 'sign4', t: 'sign', x: 26, y: 38, text: 'The Ruled Road. Keep to the line. The line is being checked.' },
    { id: 'p12', t: 'pile', res: 'timber', n: 8, x: 45, y: 38 },
    { id: 'camp2', t: 'camp', x: 50, y: 47 },
    { id: 'c7', t: 'chest', x: 36, y: 52 },
    { id: 'c8', t: 'chest', x: 23, y: 51 },
    // ── the bog and the snow behind the castles ──
    { id: 'salt1', t: 'working', res: 'frostsalt', x: 12, y: 59, guard: [{ u: 'newt', n: 17 }] },
    { id: 'star1', t: 'working', res: 'stardust', x: 43, y: 61, guard: [{ u: 'moth', n: 24 }] },
    { id: 'tower2', t: 'tower', x: 5, y: 62 },
    { id: 'c9', t: 'chest', x: 25, y: 57 },
    { id: 'p13', t: 'pile', res: 'glass', n: 4, x: 13, y: 66 },
    { id: 'boots', t: 'artifact', artifact: 'corkboots', x: 24, y: 66, guard: [{ u: 'newt', n: 14 }] },
    { id: 'p14', t: 'pile', res: 'gold', n: 1000, x: 55, y: 62 },
    { id: 'shrine2', t: 'shrine', spell: 'rime', x: 67, y: 57 },
    { id: 'desk', t: 'sign', look: 'desk', x: 64, y: 64, text: 'A desk stands on the ice. The ink is frozen, the lamp is not. The tray marked OUT holds one sheet: a request for a holiday, forty years old.' },
    { id: 'c10', t: 'chest', x: 66, y: 65 },
    { id: 'p17', t: 'pile', res: 'stardust', n: 4, x: 39, y: 69 },
    { id: 'c11', t: 'chest', x: 49, y: 68 },
    // ── what the Regent has ──
    { id: 'saw2', t: 'working', res: 'timber', x: 4, y: 45, owner: 'regent' },
    { id: 'pages', t: 'dwelling', people: 'regency', unit: 'page', x: 15, y: 38, owner: 'regent' },
    { id: 'quarry2', t: 'working', res: 'stone', x: 67, y: 47, owner: 'regent' },
    { id: 'gold2', t: 'working', res: 'gold', x: 69, y: 42, owner: 'regent' },
    { id: 'crows', t: 'dwelling', people: 'regency', unit: 'crow', x: 68, y: 38, owner: 'regent' },
    { id: 'p15', t: 'pile', res: 'gold', n: 900, x: 3, y: 41 },
    { id: 'c12', t: 'chest', x: 61, y: 52 },
    { id: 'p16', t: 'pile', res: 'copper', n: 5, x: 68, y: 50 }
  ],
  script: []
};
