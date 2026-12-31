'use strict';

// Starglass — mission 1, The First Lamp (the ground and the places: session 1a; guards, rewards, script and balance: 1c).
// Three lands: the home valley in the south-west (woods, the river and the lake close it), the middle (the north shelf and the
// south-east basin) and the Regent's land behind the ridge. Two ways through the ridge: the mill road over the pass at (30, 19),
// short and watched, and the frozen river through the gorge at (22, 8), long but quick on the ice.
// Coordinates of strokes are tiles (12 = the middle of tile 12). Kinds of strokes: sim/mapbuild.js.
MISSIONS.m1 = {
  id: 'm1', name: 'The First Lamp', w: 48, h: 48, seed: 4117,
  sky: ['dawn', 'dawn', 'noon', 'dawn', 'noon', 'dawn', 'eclipse'],
  brief: 'Three winters the sky has stood still. Light the first lamp of Vesper Height, gather who will follow it, and take Stillgate from the Regent.',
  base: 'snow',
  strokes: [
    // open ground
    { k: 'blob', t: 'heath', at: [11, 37], r: [6.5, 4], rough: 0.45 },
    { k: 'blob', t: 'heath', at: [17, 43], r: [4, 2], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [34, 34], r: [6, 4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [27, 25], r: [2.6, 3.4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [8, 10], r: [5, 3.2], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [30, 19], r: [3, 3.4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [38, 13], r: [6, 3.4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [5, 43], r: [3, 2], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [44, 41], r: [3, 3], rough: 0.5 },
    { k: 'blob', t: 'bog', at: [37, 42.5], r: [4, 2.4], rough: 0.5 },
    { k: 'blob', t: 'bog', at: [21.5, 16.5], r: [2.4, 1.8], rough: 0.5 },
    // woods: a wide open wood first, the thick forest inside it
    { k: 'line', t: 'wood', pts: [[-1, 29], [5, 28], [12, 29], [20, 29.5]], w: 5.4, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[-1, 28.5], [4, 28], [8.6, 28.6]], w: 3.6, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[14, 28.6], [17.5, 28.4], [21, 29]], w: 2.8, rough: 0.5 },
    { k: 'blob', t: 'wood', at: [32, 44], r: [6, 3.4], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [33, 45.6], r: [4.6, 1.9], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [44, 34], r: [4.4, 4], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [45.4, 33], r: [2.8, 3], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [22, 36.5], r: [1.3, 1.9], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [22, 37], r: [1.6, 3.4], rough: 0.5, under: true },
    { k: 'blob', t: 'wood', at: [3, 18], r: [4.4, 6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [1.4, 18.6], r: [2.7, 4.6], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [13, 13.5], r: [2.8, 2.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [13, 13.6], r: [1.7, 1.5], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [3, 4], r: [5, 3.4], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [1.6, 3], r: [3.4, 2.4], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [28, 2.4], r: [3.6, 2.8], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [27.6, 1.4], r: [2.8, 1.8], rough: 0.5 },
    { k: 'blob', t: 'wood', at: [43, 20], r: [4, 2.6], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [44, 20.4], r: [2.6, 1.5], rough: 0.5 },
    { k: 'blob', t: 'thicket', at: [27.4, 11.4], r: [1.7, 1.3], rough: 0.5 },
    // the ridge, in three pieces: the gorge and the pass are between them
    { k: 'line', t: 'mountain', pts: [[17.6, -1.5], [19, 1.5], [21, 4.4]], w: 4.6, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[22, 11.4], [23.4, 14], [27.2, 17.2]], w: 4.4, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[33, 19.4], [37, 23.4], [42, 25.2], [49, 26.6]], w: 4.6, rough: 0.5 },
    // the rim of the plateau
    { k: 'line', t: 'mountain', pts: [[-0.6, 31], [-0.4, 38], [-0.5, 47]], w: 3.4, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-1, 47.6], [7, 47.4], [15, 48], [24, 48.4]], w: 3.6, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[6, -1], [12, -0.6], [18, -1]], w: 3.4, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[37, -1], [43, -0.4], [47.6, 1], [48, 6], [48, 12], [47.7, 18], [48.2, 25]], w: 3.8, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[47.6, 27], [48.4, 32], [47.8, 37], [48, 42], [47.6, 48], [38, 48.4]], w: 3.8, rough: 0.6 },
    { k: 'blob', t: 'mountain', at: [38.4, 29.6], r: [2, 1.2], rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [32.6, 5.6], r: [1.4, 1.2], rough: 0.5 },
    // the river and the lake: ice above, open water below the lake
    { k: 'river', t: 'ice', pts: [[36, -1.5], [34.4, 3], [29.5, 6.6], [22, 7.8], [17.6, 9.8], [17, 14], [16, 18]], w: 2.2 },
    { k: 'blob', t: 'ice', at: [15.6, 21], r: [6.2, 4.2], rough: 0.35 },
    { k: 'blob', t: 'water', at: [17.4, 21.8], r: [3, 1.8], rough: 0.4 },
    { k: 'river', t: 'water', pts: [[18, 22], [21, 24.4], [23.6, 27.4], [25, 31], [25.2, 35.6], [27, 40.4], [28, 44], [27.6, 49]], w: 2 },
    { k: 'blob', t: 'ice', at: [27, 40.4], r: [2.3, 1.5], rough: 0.3 },
    { k: 'blob', t: 'water', at: [42, 45], r: [2.6, 1.3], rough: 0.4 },
    // the ways
    { k: 'road', pts: [[9, 41.3], [12.6, 40.8], [16, 36.4], [20, 33], [25, 31], [28.6, 28.4], [30, 24], [29.6, 19.6], [32, 16.4], [36, 15.4], [40, 13.4]], w: 0.8 },
    { k: 'road', pts: [[16, 36.4], [13, 33.4], [11.4, 29], [8.6, 24.6], [7.4, 19], [8.4, 13.6], [12, 9.6]], w: 0.55 },
    { k: 'road', pts: [[28.6, 28.4], [32.4, 30.6], [36.6, 35.6], [41, 38.4]], w: 0.55 },
    // the Regent's land: the same snow under soot
    { k: 'tone', t: 'grey', at: [41, 9], r: [15, 12] }
  ],
  start: { hero: 'ilva', x: 10, y: 41, l: 0, castle: 'vesper' },
  regent: { castles: ['stillgate'], captains: [{ who: 'rusk', x: 38, y: 15, l: 0 }],
    war: { hard: 14 }, share: { medium: 0.92, hard: 1.55 } },       // × his income, growth and start stock; the pass is light enough for his first captain with troops (session A1)
  things: [
    { id: 'vesper', t: 'castle', style: 'observatory', name: 'Vesper Height', x: 9, y: 40, owner: 'you' },
    { id: 'stillgate', t: 'castle', style: 'regency', name: 'Stillgate', x: 40, y: 13, owner: 'regent' },
    // home valley
    { id: 'saw1', t: 'working', res: 'timber', x: 17, y: 32 },
    { id: 'quarry1', t: 'working', res: 'stone', x: 4, y: 44 },
    { id: 'kites', t: 'dwelling', people: 'observatory', unit: 'kite', x: 20, y: 41 },
    { id: 'well1', t: 'well', x: 14, y: 44 },
    { id: 'sign1', t: 'sign', x: 15, y: 38, text: 'East: the mill bridge. North: the lake. Beyond both: his office hours.' },
    { id: 'p1', t: 'pile', res: 'timber', n: 5, x: 13, y: 37 },
    { id: 'p2', t: 'pile', res: 'gold', n: 500, x: 4, y: 37 },
    { id: 'p3', t: 'pile', res: 'stone', n: 5, x: 7, y: 33 },
    { id: 'c1', t: 'chest', x: 20, y: 45 },
    { id: 'p4', t: 'pile', res: 'glass', n: 3, x: 3, y: 33 },
    { id: 'a1', t: 'artifact', artifact: 'quilt', x: 9, y: 44 },
    // the bridge and the ford
    { id: 'gBridge', t: 'guard', x: 27, y: 30, guard: [{ u: 'page', n: 14 }] },
    { id: 'gFord', t: 'guard', x: 28, y: 41, guard: [{ u: 'crow', n: 9 }] },
    // the north shelf
    { id: 'gNorth', t: 'guard', x: 11, y: 28, guard: [{ u: 'page', n: 10 }] },
    { id: 'salt', t: 'working', res: 'frostsalt', x: 12, y: 21, guard: [{ u: 'newt', n: 13 }] },
    { id: 'glass1', t: 'working', res: 'glass', x: 8, y: 9, guard: [{ u: 'crow', n: 18 }] },
    { id: 'shrine1', t: 'shrine', spell: 'mend', x: 5, y: 24 },
    { id: 'c2', t: 'chest', x: 4, y: 11 },
    { id: 'p5', t: 'pile', res: 'copper', n: 4, x: 14, y: 5 },
    { id: 'p6', t: 'pile', res: 'gold', n: 600, x: 9, y: 16 },
    { id: 'c3', t: 'chest', x: 13, y: 17 },
    { id: 'a2', t: 'artifact', artifact: 'corkboots', x: 17, y: 13, guard: [{ u: 'moth', n: 10 }] },
    { id: 'gGorge', t: 'guard', x: 20, y: 8, guard: [{ u: 'fencer', n: 11 }] },
    // the middle
    { id: 'mill', t: 'mill', x: 33, y: 27 },
    { id: 'tower1', t: 'tower', x: 26, y: 22, keeper: 'rams' },
    { id: 'star1', t: 'working', res: 'stardust', x: 22, y: 21, guard: [{ u: 'moth', n: 18 }] },
    { id: 'gold1', t: 'working', res: 'gold', x: 39, y: 33, guard: [{ u: 'seal', n: 15 }] },
    { id: 'copper1', t: 'working', res: 'copper', x: 43, y: 39, guard: [{ u: 'newt', n: 22 }] },
    { id: 'roots', t: 'dwelling', people: 'rootfolk', unit: 'hedgehog', x: 32, y: 42 },
    { id: 'forge1', t: 'workshop', give: 'drill', x: 41, y: 31 },
    { id: 'camp1', t: 'camp', x: 35, y: 39 },
    { id: 'sign2', t: 'sign', x: 28, y: 26, text: 'To the pass. Travellers are reminded that dawn is cancelled.' },
    { id: 'p7', t: 'pile', res: 'gold', n: 700, x: 31, y: 37 },
    { id: 'p8', t: 'pile', res: 'timber', n: 6, x: 33, y: 34 },
    { id: 'p9', t: 'pile', res: 'stardust', n: 3, x: 38, y: 44 },
    { id: 'c4', t: 'chest', x: 45, y: 43 },
    { id: 'c5', t: 'chest', x: 37, y: 27 },
    { id: 'p10', t: 'pile', res: 'stone', n: 6, x: 25, y: 19 },
    { id: 'a3', t: 'artifact', artifact: 'meltring', x: 29, y: 34 },
    { id: 'a4', t: 'artifact', artifact: 'spanner', x: 39, y: 40, guard: [{ u: 'page', n: 20 }] },
    // the Regent's land
    { id: 'gPass', t: 'guard', x: 30, y: 18, guard: [{ u: 'seal', n: 10 }, { u: 'page', n: 20 }] },
    { id: 'saw2', t: 'working', res: 'timber', x: 33, y: 11, owner: 'regent' },
    { id: 'gold2', t: 'working', res: 'gold', x: 44, y: 6, owner: 'regent' },
    { id: 'barracks', t: 'dwelling', people: 'regency', unit: 'page', x: 45, y: 16, owner: 'regent' },
    { id: 'well2', t: 'well', x: 29, y: 10 },
    { id: 'p11', t: 'pile', res: 'frostsalt', n: 4, x: 25, y: 4 },
    { id: 'p12', t: 'pile', res: 'gold', n: 800, x: 38, y: 4 },
    { id: 'c6', t: 'chest', x: 38, y: 19 },
    { id: 'a5', t: 'artifact', artifact: 'thimble', x: 37, y: 9, guard: [{ u: 'seal', n: 10 }] }
  ],
  script: [
    // Easy: the first defence of a new player. An inspection, not a siege: he can win a fee, never the castle
    { id: 'inspection', t: 'raid', levels: ['easy'], hire: true, tell: 9, notice: 3, until: 16, target: 'vesper', army: [['duskPage', 5]], fee: 400,
      passes: ['gPass', 'gBridge'], chart: [[36, 15], [32, 17], [30, 19], [30, 24], [28, 29], [25, 31], [20, 33], [16, 37], [13, 41], [9, 41]] }
  ]
};
