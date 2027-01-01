'use strict';

// Kingdoms of Life — the hand-made map of chapter 6 "Age of Mammals" (session 16a; spec/chapter6.md › 8). 40 × 28,
// the whole Earth with Eurasia in the middle: the Lake Forest (Europe, Messel) with the capital on its coast, a harbour,
// the river Rhine with two fords; the Amber Forest (Scandinavia) north of it behind the Coastal Sea; the Steppe east;
// Africa south behind a ridge (row 14) with two passes (9,14 and 18,14): the Savanna and the Rainforest; the Prairie of
// North America on the east edge behind the Shallow Shelf of Beringia; Antarctica an island along the bottom; the Polar
// Sea along the top and the bottom, the Deep Ocean between.
// `legend`: F Lake Forest (C: the capital), N Amber Forest, M Steppe, V Savanna, J Rainforest, A Antarctica, B Shallow
// Shelf, P Prairie, K Coastal Sea, Q Polar Sea, O Deep Ocean, ~ the River, = a ford, # rocks.
// `landAreas` (new, tools/map-check.js; it generalises chapter 5's `splitAt`, which chapter 5 keeps for its drift rafts):
// the number of land areas at the start, after each pulse and at the end — 3 at the start (Eurasia with Africa, America,
// Antarctica), 2 after pulse 1 (Antarctica is under the ice), 1 after pulse 2 (the sea fell: the Shelf joins Doggerland
// and Beringia, America is reached on foot) and 1 at the end (Scandinavia under the ice). The sea is one area at every
// stage. The blueprints of glycerol, fat and taurine come with their molecules in session 16d: until then they stay off a
// dealt map (sim/state.js newGame), their guards stand.
// `shuffle` and `bedSlots` (sim/mapgen.js): a group keeps one kind and one guard tier (tools/map-check.js names chapter
// 6's tiers); the capital, the biomes, the river, the fords, the ridge, the Lair, the dwellings and the hunters' spawns
// never move. Used by sim/state.js (newGame) through MAPS (data/chapters.js) and the tools.

const MAP_CH6 = {
  w: 40, h: 28,
  legend: { F: 'lakeForest', C: 'lakeForest', N: 'scandia', M: 'steppe', V: 'savanna', J: 'rainforest', A: 'antarctica', B: 'shelf6',
    P: 'prairie', K: 'coast6', Q: 'polar6', O: 'deep6', '~': 'river', '=': 'ford', '#': 'rock' },
  rows: [
    '########################################', //  0
    '#QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ#', //  1
    '#QQQQNNNNNNNKKKQQQQQQQQQQQQQQQBBBPPPPPP#', //  2
    '#KKKKNNN#NNNKKKMMMMMMMMMMMMMMMBBBPPPPPP#', //  3
    '#KKKKNNN#NNNKKKMMMMMMMMMMMMMMMBBBPPPPPP#', //  4
    '#KKKKNNNN#NNKKKMMMMMMMMMMMMMMMBBBPPPPPP#', //  5
    '#KKKKNNNNNNNKKKMMMMMMMMM#MMMMMBBBPPPPPP#', //  6
    '#KBBBNNNNNNNKKKMMMMMMMMM#MMMMMOOOPP#PPP#', //  7
    '#KBBBFFFFFFF~FFFFMMMMMMMMMMMMMOOOPP#PPP#', //  8
    '#KBBBFFFFFFF~FFFFMMMMMMMMMMMMMOOOPP#PPP#', //  9
    '#KKKKFFFFFFF=FFFFMMM#MMMMMMMMMOOOPPPPPP#', // 10
    '#KKKKCFFFFFF~FFFFMMMMMMMMMMMMMOOOPPPPPP#', // 11
    '#KKKKFFFFFFF=FFFFMMMMMMMMMMMMMOOOPPPPPP#', // 12
    '#KKKKFFFFFFF~FFFFMMMMMMMMMMMMMOOOPPPPPP#', // 13
    '#OOOO####V########V###########OOOPPPPPP#', // 14
    '#OOOOVVVVVVVVVVVVVVVVVOOOOOOOOOOOPPPPPP#', // 15
    '#OOOOVVVVVVVVVVVVVVVVVOOOOOOOOOOOPPPPPP#', // 16
    '#OOOOVVVVVVVVV#VVVVVVVOOOOOOOOOOOPPPPPP#', // 17
    '#OO#OVVVVVVVVVVVVVVVVVOOOOOOOOOOOOOOOOO#', // 18
    '#OOOOVVVVVVVVVVVVVVVVVOOO#OOOOOOOOOOOOO#', // 19
    '#OOOOOOJJJJJJJJJJJOOOOOOOOOOOOOOOOOOOOO#', // 20
    '#OOOOOOJJJJJJJJJJJOOOOOOOOOOOOOOOOOOOOO#', // 21
    '#OOOOOOJJJJJJJJJJJOOOOOOOOOOOOOOOOOOOOO#', // 22
    '#OOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO#', // 23
    '#QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ#', // 24
    '#QQQQQAAAAAA#AAAAAAAAAAAAAAAAAAAQQQQQQQ#', // 25
    '#QQQQQAAAAAAAAAAAAAAAAAAAAAAAAAAQQQQQQQ#', // 26
    '########################################'  // 27
  ],
  // the capital on the coast of the Lake Forest: its tile is a harbour (chapter 3's `harbour`), so the Sea Dwellers'
  // start army stands there with the land one
  capital: { x: 5, y: 11, harbour: true },
  // new (spec/chapter6.md › 8.1, decision 14): the land areas at the start, after pulse 1, after pulse 2 and at the end
  landAreas: [3, 2, 1, 1],
  objects: [
    // atom sources (spec/chapter6.md › 7.1): two nitrogen sources by the capital (the Lake Mud near and free, the Herd
    // Dung in the middle ring behind a weak guard: the 13g lesson), the Leaf Litter near, the Kelp Forest and the Amber
    // Resin near behind weak guards (the resin is lost at the end), and far: the Whale Pump, the Weathered Rock of
    // Africa, the Phosphorite of the deep
    { id: 'srcMud', t: 'source', kind: 'lakeMud6', x: 7, y: 12 },
    { id: 'srcKelp', t: 'source', kind: 'kelpForest', x: 3, y: 12 },
    { id: 'srcLitter', t: 'source', kind: 'leafLitter', x: 8, y: 9 },
    { id: 'srcAmber', t: 'source', kind: 'amberResin', x: 6, y: 6 },
    { id: 'srcDung', t: 'source', kind: 'herdDung', x: 15, y: 10 },
    { id: 'srcRock', t: 'source', kind: 'weatheredRock', x: 12, y: 18 },
    { id: 'srcUp', t: 'source', kind: 'whalePump', x: 20, y: 2 },
    { id: 'srcPhos', t: 'source', kind: 'phosphorite', x: 25, y: 22 },
    // blueprints (spec/chapter6.md › 7.6; their molecules come in session 16d, until then off the map, the guards stand)
    { id: 'bpGlycerol', t: 'blueprint', mol: 'glycerol', x: 9, y: 6 },
    // (notes 2 · evolution: the fat blueprint stood far east behind 5 cave bears and was never assembled — 16g's bot;
    // now in the middle of the Steppe, south of the Gene Spring by the ridge, behind a middle guard)
    { id: 'bpFat', t: 'blueprint', mol: 'fat', x: 19, y: 13 },
    // settlement sites: one more in the Lake Forest, two in most biomes; the Shelf's are water sites until the sea falls,
    // then land; Antarctica's are lost at pulse 1, the Amber Forest's at the end
    { id: 'siteF', t: 'site', x: 10, y: 12 },
    { id: 'siteB1', t: 'site', x: 3, y: 8 },
    { id: 'siteB2', t: 'site', x: 31, y: 4 },
    { id: 'siteN1', t: 'site', x: 7, y: 4 },
    { id: 'siteN2', t: 'site', x: 10, y: 3 },
    { id: 'siteK1', t: 'site', x: 2, y: 4 },
    { id: 'siteK2', t: 'site', x: 13, y: 4 },
    { id: 'siteQ1', t: 'site', x: 2, y: 1 },
    { id: 'siteQ2', t: 'site', x: 20, y: 24 },
    { id: 'siteV1', t: 'site', x: 8, y: 16 },
    { id: 'siteV2', t: 'site', x: 18, y: 18 },
    { id: 'siteM1', t: 'site', x: 20, y: 8 },
    { id: 'siteM2', t: 'site', x: 26, y: 11 },
    { id: 'siteJ1', t: 'site', x: 10, y: 21 },
    { id: 'siteJ2', t: 'site', x: 15, y: 22 },
    { id: 'siteD1', t: 'site', x: 2, y: 20 },
    { id: 'siteD2', t: 'site', x: 27, y: 20 },
    { id: 'siteA1', t: 'site', x: 10, y: 26 },
    { id: 'siteA2', t: 'site', x: 25, y: 25 },
    { id: 'siteP1', t: 'site', x: 36, y: 12 },
    { id: 'siteP2', t: 'site', x: 34, y: 4 },
    // the Master of the Era's Lair by the tar pits of La Brea (the Prairie, the far side)
    { id: 'lair', t: 'lair', x: 36, y: 15 },
    // the dwellings of other kingdoms and kin (each with its own picture since session 16h): reindeer (kin of the Mammals),
    // Gastornis (kin of the Reptiles), the amber ants (the Arthropods'), the lichen (the Microworld's), the grass
    // (Flora's), the walking seals (the Sea Dwellers')
    { id: 'dwReindeer', t: 'dwelling', unit: 'reindeer', x: 18, y: 5 },
    { id: 'dwGastornis', t: 'dwelling', unit: 'gastornis', x: 14, y: 12 },
    { id: 'dwAmberAnt', t: 'dwelling', unit: 'amberAnt', x: 11, y: 7 },
    { id: 'dwLichen', t: 'dwelling', unit: 'reindeerLichen', x: 23, y: 3 },
    { id: 'dwGrass', t: 'dwelling', unit: 'earlyGrass', x: 15, y: 16 },
    { id: 'dwSeal', t: 'dwelling', unit: 'puijila', x: 14, y: 2 },
    { id: 'spring1', t: 'spring', stat: 'att', x: 19, y: 11 },
    // the Lookout beside the ford
    { id: 'look1', t: 'lookout', x: 13, y: 10 },
    // fossils (their atlas cards come in session 16f): a gecko in Baltic amber, Lyuba the baby mammoth, Pakicetus, the
    // Laetoli footprints, the Pilgrimstad mammoth of Sweden
    { id: 'fos1', t: 'fossil', exp: 80, card: 'fossilAmberGecko', x: 8, y: 7 },
    { id: 'fos2', t: 'fossil', exp: 100, card: 'fossilLyuba', x: 27, y: 8 },
    { id: 'fos3', t: 'fossil', exp: 80, card: 'fossilPakicetus', x: 22, y: 12 },
    { id: 'fos4', t: 'fossil', exp: 120, card: 'fossilLaetoli', x: 6, y: 18 },
    { id: 'fos5', t: 'fossil', exp: 60, card: 'fossilPilgrimstad', x: 6, y: 3 },
    // carcasses: a frozen mammoth on the steppe, a whale fall in the deep
    { id: 'carcass1', t: 'carcass', C: 20, N: 8, P: 3, exp: 100, x: 28, y: 12 },
    { id: 'carcass2', t: 'carcass', C: 15, N: 5, P: 2, exp: 70, x: 30, y: 20 }
  ],
  // the guards (spec/chapter6.md › 8.3, Medium; × the difficulty; `nFor` per kingdom is session 16g's). `alt`: the army for
  // a kingdom whose own creature or kin the guard is (sim/state.js neutralArmy). A guard that lives in 🧊 lives through
  // the end; the others leave or die with their biome (`wilds`): the Shelf's herring at pulse 2, Antarctica's at pulse 1
  // Session 16g (the bot and the balance; docs/balance.md › Session 16g): the middle sites' guards — the Savanna's, the
  // Coastal Sea's, the near Polar site's, the Steppe's first, the Rainforest's, the near Shelf's — about × 2 of 8.3's draft
  // on Medium (the owner's rule: Medium for a good player about 70 %, raised through the wild groups of the middle), with
  // `nFor` per kingdom; on Easy each keeps its draft number (`nEasy`: the newcomer's goal line, TUTORIAL_CH6, was made with
  // it); the Sea Dwellers meet 2 walruses at the Whale Pump (`alt`: the orca and the walrus are their kin), their only
  // nitrogen; musk oxen move onto the near Shelf site when the sea falls (`from: 2`), so it is not free after pulse 2
  neutrals: [
    // near: weaker than the starting army
    { id: 'gKelp', x: 3, y: 13, army: [{ u: 'ringedSeal', n: 6 }], alt: [{ u: 'walrus', n: 4 }], guards: 'srcKelp' },
    { id: 'gAmber', x: 6, y: 7, army: [{ u: 'darwinius', n: 10 }], guards: 'srcAmber' },
    { id: 'gGlycerol', x: 10, y: 6, army: [{ u: 'amberAnt', n: 6 }], alt: [{ u: 'leptictidium', n: 12 }], guards: 'bpGlycerol' },
    { id: 'gF', x: 11, y: 12, army: [{ u: 'leptictidium', n: 12 }], guards: 'siteF' },
    { id: 'gB1', x: 2, y: 8, army: [{ u: 'herring', n: 24, nFor: { flora: 12 }, nEasy: 12 }], alt: [{ u: 'walrus', n: 2, nEasy: 3 }], guards: 'siteB1' },
    // (session 16g: the musk oxen walk onto the dry Shelf when the sea falls — sim/chapter.js guardsCome; not for Flora,
    // whose third biome is this Shelf and whose settlers there could not beat even one: `notFor`, sim/state.js newGame)
    { id: 'gB1L', x: 2, y: 8, from: 2, notFor: ['flora'], army: [{ u: 'muskOx', n: 3, nFor: { arthropods: 2 }, nEasy: 2 }], guards: 'siteB1' },
    { id: 'gN1', x: 7, y: 5, army: [{ u: 'darwinius', n: 8 }], guards: 'siteN1' },
    // the middle: hard for the starting army, easy after two weeks of Nests
    { id: 'gDung', x: 16, y: 10, army: [{ u: 'giantDeer', n: 6 }], guards: 'srcDung' },
    { id: 'gRock', x: 12, y: 17, army: [{ u: 'hipparion', n: 10 }], guards: 'srcRock' },
    { id: 'gN2', x: 10, y: 4, army: [{ u: 'gastornis', n: 5 }], guards: 'siteN2' },
    { id: 'gK1', x: 2, y: 5, army: [{ u: 'walrus', n: 5, nFor: { sea: 2, arthropods: 4, micro: 5 }, nEasy: 3 }], guards: 'siteK1' },
    { id: 'gK2', x: 13, y: 5, army: [{ u: 'ringedSeal', n: 9, nFor: { arthropods: 7 }, nEasy: 6 }], alt: [{ u: 'walrus', n: 2, nEasy: 3 }], guards: 'siteK2' },
    { id: 'gQ1', x: 3, y: 1, army: [{ u: 'walrus', n: 5, nFor: { sea: 2, arthropods: 4, micro: 5 }, nEasy: 3 }], guards: 'siteQ1' },
    { id: 'gV1', x: 9, y: 16, army: [{ u: 'hipparion', n: 20, nFor: { flora: 15, micro: 22, warm: 16 }, nEasy: 10 }], guards: 'siteV1' },
    { id: 'gV2', x: 18, y: 17, army: [{ u: 'gastornis', n: 10, nFor: { flora: 8, micro: 13 }, nEasy: 5 }], guards: 'siteV2' },
    { id: 'gM1', x: 21, y: 8, army: [{ u: 'muskOx', n: 6, nFor: { warm: 4 }, nEasy: 3 }], guards: 'siteM1' },
    // (notes 2 · evolution: the fat blueprint's cave bears, moved from the far east to the middle — two bears, about the
    // musk oxen of the Steppe's first site; one on Easy. A bear stores fat for its winter sleep)
    { id: 'gFat', x: 20, y: 13, army: [{ u: 'caveBear', n: 2, nEasy: 1 }], guards: 'bpFat' },
    { id: 'gA1', x: 10, y: 25, army: [{ u: 'muskOx', n: 3 }], guards: 'siteA1' },
    { id: 'gD1', x: 2, y: 19, army: [{ u: 'orca', n: 2 }], guards: 'siteD1' },
    { id: 'gReindeerDw', x: 18, y: 6, army: [{ u: 'reindeer', n: 8 }], guards: 'dwReindeer' },
    { id: 'gGastDw', x: 14, y: 13, army: [{ u: 'gastornis', n: 4 }], guards: 'dwGastornis' },
    { id: 'gAntDw', x: 11, y: 6, army: [{ u: 'leptictidium', n: 10 }], guards: 'dwAmberAnt' },
    { id: 'gGrassDw', x: 15, y: 15, army: [{ u: 'hipparion', n: 8 }], guards: 'dwGrass' },
    { id: 'gSealDw', x: 15, y: 2, army: [{ u: 'walrus', n: 3 }], guards: 'dwSeal' },
    // far: strong
    { id: 'gUp', x: 21, y: 2, army: [{ u: 'walrus', n: 4 }, { u: 'orca', n: 1 }], alt: [{ u: 'walrus', n: 2, nEasy: 1 }], guards: 'srcUp' },
    { id: 'gPhos', x: 25, y: 21, army: [{ u: 'megalodon', n: 1 }], guards: 'srcPhos' },
    { id: 'gM2', x: 26, y: 10, army: [{ u: 'woollyRhino', n: 3 }], guards: 'siteM2' },
    { id: 'gJ1', x: 10, y: 20, army: [{ u: 'megatherium', n: 4, nFor: { warm: 2 }, nEasy: 2 }], guards: 'siteJ1' },
    { id: 'gJ2', x: 15, y: 21, army: [{ u: 'darwinius', n: 15, nEasy: 10 }, { u: 'megatherium', n: 2, nEasy: 1 }], guards: 'siteJ2' },
    { id: 'gD2', x: 27, y: 21, army: [{ u: 'orca', n: 3 }], guards: 'siteD2' },
    { id: 'gQ2', x: 21, y: 24, army: [{ u: 'walrus', n: 5 }], guards: 'siteQ2' },
    { id: 'gA2', x: 25, y: 26, army: [{ u: 'caveBear', n: 3 }], guards: 'siteA2' },
    { id: 'gB2', x: 31, y: 5, army: [{ u: 'walrus', n: 4 }], guards: 'siteB2' },
    { id: 'gP1', x: 36, y: 13, army: [{ u: 'direWolf', n: 6 }], guards: 'siteP1' },
    { id: 'gP2', x: 35, y: 4, army: [{ u: 'glyptodon', n: 3 }], guards: 'siteP2' },
    { id: 'gLichenDw', x: 23, y: 4, army: [{ u: 'direWolf', n: 4 }], guards: 'dwLichen' },
    // the Master of the Era at its Lair by La Brea, with its pack
    { id: 'boss', x: 37, y: 15, army: [{ u: 'greatSmilodon', n: 1 }, { u: 'smilodon', n: 4 }], guards: 'lair', boss: true }
  ],
  // the fossil bed: Messel (Germany, UNESCO), a still crater lake that kept a horse with her foal inside, bats with their
  // colours and "Ida" (its card comes in session 16f); on the home side next to the capital, out of every guard's zone
  bed: { x: 9, y: 10, card: 'messel' },
  bedSlots: [[9, 10], [14, 9], [7, 13]],
  // the hunters' spawns: the far steppe, the Prairie, the deep west, the southern Polar Sea
  hunterSpawns: [{ x: 28, y: 3 }, { x: 37, y: 10 }, { x: 2, y: 22 }, { x: 30, y: 24 }],
  // the reshuffle (sim/mapgen.js): [x, y] or [x, y, guard x, guard y]; one kind and one guard tier a group
  shuffle: [
    // the near ring: the Lake Mud and the Leaf Litter among spots of the Lake Forest by the capital (no guard)
    { ids: ['srcMud'], slots: [[7, 12], [6, 12], [8, 11]] },
    { ids: ['srcLitter'], slots: [[8, 9], [6, 9], [10, 9]] },
    // the middle: the Herd Dung, the sites of the Savanna and of the Coastal Sea, the Steppe's first site
    { ids: ['srcDung'], slots: [[15, 10, 16, 10], [15, 12, 16, 12], [14, 11, 15, 11]] },
    { ids: ['siteV1', 'siteV2'], slots: [[8, 16, 9, 16], [18, 18, 18, 17], [11, 19, 11, 18]] },
    { ids: ['siteK1', 'siteK2'], slots: [[2, 4, 2, 5], [13, 4, 13, 5], [3, 10, 2, 10]] },
    { ids: ['siteM1'], slots: [[20, 8, 21, 8], [19, 4, 19, 5]] },
    // the fossils stay in their biomes, near their first spots; the Gene Spring moves on the Steppe
    { ids: ['fos1'], slots: [[8, 7], [9, 7]] },
    { ids: ['fos2'], slots: [[27, 8], [25, 9]] },
    { ids: ['fos3'], slots: [[22, 12], [22, 10]] },
    { ids: ['spring1'], slots: [[19, 11], [23, 9]] }
  ]
};
