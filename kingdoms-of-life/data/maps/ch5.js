'use strict';

// Kingdoms of Life — the hand-made map of chapter 5 "Age of Dinosaurs" (session 14a; spec/chapter5.md › 8). 40 × 28,
// two continents and a land bridge: Laurasia in the north — the Polar Sea in the north-west, the Polar Forest along the
// north behind a ridge (row 6) with two passes (16,6 and 27,6), the Delta with the capital on the coast of the Chalk
// Sea, the Conifer Forest east of it with the river from its spring (28,10) west to the Delta (two fords) —; Gondwana in
// the south (the Gondwana Plain); between them the Lowland, a land bridge (x 14–21, rows 13–15) that the High Sea floods
// at pulse 1. The Reef Shelf fills the south-west (the asteroid falls at 6,25), the Deep Ocean the east and the strait
// along the south.
// `legend`: E Delta (C: the capital), F Conifer Forest, P Polar Forest, G Gondwana Plain, L Lowland, S Chalk Sea,
// Q Polar Sea, R Reef Shelf, D Deep Ocean, ~ the River, = a ford, # rocks.
// The Delta has no realm condition, so both realms of the start army stand on the capital's tile (no `harbour`).
// `splitAt: 1` (new, tools/map-check.js): from pulse 1 on the land is two areas, the north with the capital and
// Gondwana; only the drift rafts (raft1 ↔ raft2, spec/chapter5.md › 9.3) join them for a land army. Things of later
// sessions stay off a dealt map until their data exists (sim/state.js newGame); session 14d: the drift rafts (`raft`)
// stand from the start, the crater (`crater`, OBJECT_TYPES `later`) stays off until the impact places it (session 14e).
// `shuffle` and `bedSlots` (sim/mapgen.js): a group keeps one kind and one guard tier (tools/map-check.js names
// chapter 5's tiers); the capital, the biomes, the river, the fords, the ridge, the Lowland's things, the rafts, the
// Lair, the Magnolia Grove and the hunters' spawns never move. Used by sim/state.js (newGame) through MAPS
// (data/chapters.js) and the tools.

const MAP_CH5 = {
  w: 40, h: 28,
  legend: { E: 'delta', C: 'delta', F: 'conifer5', P: 'polar5', G: 'gondwana', L: 'lowland', S: 'chalkSea', Q: 'polarSea', R: 'shelf5', D: 'deep5', '~': 'river', '=': 'ford', '#': 'rock' },
  rows: [
    '########################################', //  0
    '#QQQQQQQQQPPPPPPPPPPPPPPPPPPPPPPPPPPPPP#', //  1
    '#QQQQQQQQQPPPP#PPPPPPPPPPPPPPPPPPPPPPPP#', //  2
    '#QQQQQQQQQPPPPPPPPPPPPPPP##PPPPPPPPPPPP#', //  3
    '#QQQQQQQQQPPPPPPPPPPPPPPPPPPPPPPPPPPPPP#', //  4
    '#SSSSSSSSSPPPPPPPPPPPPPPPPPPPPPPPPDDDDD#', //  5
    '#SSSSSSSEEE#####F##########F######DDDDD#', //  6
    '#SSSSSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#', //  7
    '#SSSSSSSEEEEEFFFFFFFFFFFFFFFFF#FFFDDDDD#', //  8
    '#SS#SSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#', //  9
    '#SSSSSSSEECEE~~~~~=~~~~~=~~~FFFFFFDD#DD#', // 10
    '#SSSSSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#', // 11
    '#SSSSSSSEEEEEFFFFFFFFFFFFFFFFFFFFFDDDDD#', // 12
    '#SSSSSSSSSSSSSSLLLLLLLLDDDDDDDDDDDDDDDD#', // 13
    '#SSSSSSSSSSSSSSLLLLLLLLDDDDDDDDDDDDDDDD#', // 14
    '#SSSSSSSSSSSSSSLLLLLLLLDDDDDDDDDDDDDDDD#', // 15
    '#SSSSSSSSSGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#', // 16
    '#SSSSSSSSSGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#', // 17
    '#RRRRRRRRRGGGGGGGGGG##GGGGGGGGGGGGDDDDD#', // 18
    '#RRRRRRRRRGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#', // 19
    '#RRRRRRRRRGGGGGGGGGGGGGGGGGGG#GGGGDD#DD#', // 20
    '#RRRRRRRRRGGGGGGG#GGGGGGGGGGGGGGGGDDDDD#', // 21
    '#RRRR#RRRRGGGGGGGGGGGGGGGGGGGGGGGGDDDDD#', // 22
    '#RRRRRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDDDDD#', // 23
    '#RRRRRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDDDDD#', // 24
    '#RRRRRRRRRRR#RRDDDDDDDDDDDDDDDDDDDDDDDD#', // 25
    '#RRRRRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDDDDD#', // 26
    '########################################'  // 27
  ],
  capital: { x: 10, y: 10 },
  // new (spec/chapter5.md › 8.1, decision 7): the land realm is one area before pulse `splitAt` and two after it
  splitAt: 1,
  objects: [
    // atom sources (spec/chapter5.md › 7.1): two nitrogen sources in the near ring (the Delta Mud, free; the Dung Field
    // behind a weak guard: the 13g lesson), the Swamp Cypress Litter by the capital, the Chalk Ooze, the Conifer Litter,
    // the Polar Upwelling, and far: the Rudist Reef (dies at the impact), the Phosphorite of the deep, the Weathered Rock
    // of Gondwana
    { id: 'srcMud', t: 'source', kind: 'deltaMud', x: 9, y: 7 },
    { id: 'srcCypress', t: 'source', kind: 'cypressLitter', x: 11, y: 12 },
    { id: 'srcChalk', t: 'source', kind: 'chalkOoze', x: 5, y: 11 },
    { id: 'srcDung', t: 'source', kind: 'dungField', x: 15, y: 8 },
    { id: 'srcLitter', t: 'source', kind: 'coniferLitter', x: 24, y: 8 },
    { id: 'srcUp', t: 'source', kind: 'upwelling', x: 3, y: 3 },
    { id: 'srcReef', t: 'source', kind: 'rudistReef', x: 3, y: 24 },
    { id: 'srcPhos', t: 'source', kind: 'phosphorite', x: 30, y: 25 },
    { id: 'srcRock', t: 'source', kind: 'weatheredRock', x: 22, y: 20 },
    // blueprints: chlorophyll (chapter 2's) near; melanin, sucrose (across the bridge) and the Master's collagen come with
    // their molecules in session 14c — until then they stay off the map (sim/state.js), their guards stand
    { id: 'bpChloro', t: 'blueprint', mol: 'chlorophyll', x: 14, y: 12 },
    { id: 'bpMelanin', t: 'blueprint', mol: 'melanin', x: 3, y: 14 },
    { id: 'bpSucrose', t: 'blueprint', mol: 'sucrose', x: 24, y: 17 },
    // settlement sites: a second one in the Delta; two in most biomes; the Lowland's is a land site before pulse 1 and a
    // water site after it; the Reef Shelf's are rich and doomed (the impact)
    { id: 'siteDelta', t: 'site', x: 11, y: 7 },
    { id: 'siteF1', t: 'site', x: 20, y: 8 },
    { id: 'siteF2', t: 'site', x: 26, y: 12 },
    { id: 'siteS1', t: 'site', x: 4, y: 7 },
    { id: 'siteS2', t: 'site', x: 6, y: 15 },
    { id: 'siteQ1', t: 'site', x: 5, y: 2 },
    { id: 'siteLow', t: 'site', x: 18, y: 14 },
    { id: 'siteP1', t: 'site', x: 15, y: 3 },
    { id: 'siteP2', t: 'site', x: 30, y: 2 },
    { id: 'siteG1', t: 'site', x: 13, y: 18 },
    { id: 'siteG2', t: 'site', x: 27, y: 19 },
    { id: 'siteR1', t: 'site', x: 5, y: 20 },
    { id: 'siteR2', t: 'site', x: 10, y: 24 },
    { id: 'siteD1', t: 'site', x: 36, y: 8 },
    { id: 'siteD2', t: 'site', x: 25, y: 24 },
    { id: 'lair', t: 'lair', x: 31, y: 9 },
    // the dwellings of other kingdoms (their pictures come in session 14d): the Ammonite Shoal (Sea Dwellers' kin), the
    // Amber Tree (Kalligramma, the Arthropods'), Mareld Bay (dinoflagellates, the Microworld's), the Maiasaura Nests
    // (the Reptiles' kin), the Magnolia Grove (Archaeanthus, Flora's)
    { id: 'dwAmmo', t: 'dwelling', unit: 'hoploscaphites', x: 2, y: 6 },
    { id: 'dwAmber', t: 'dwelling', unit: 'kalligramma', x: 22, y: 11 },
    { id: 'dwMareld', t: 'dwelling', unit: 'dinoflagellate', x: 7, y: 1 },
    { id: 'dwMaia', t: 'dwelling', unit: 'maiasaura', x: 18, y: 20 },
    { id: 'dwMagnolia', t: 'dwelling', unit: 'archaeanthus', x: 31, y: 11 },
    { id: 'spring1', t: 'spring', stat: 'att', x: 17, y: 4 },
    // the Lookout (a monkey puzzle tree on a hill: its text by chapter comes in session 14d)
    { id: 'look1', t: 'lookout', x: 19, y: 12 },
    // fossils (their atlas cards come in session 14f): the Korsaröd fern, an Archaeopteryx feather, Mary Anning's
    // plesiosaur, a Maiasaura egg, a Tanis fish
    { id: 'fos1', t: 'fossil', exp: 80, card: 'fossilKorsarod', x: 13, y: 7 },
    { id: 'fos2', t: 'fossil', exp: 100, card: 'fossilFeather', x: 28, y: 11 },
    { id: 'fos3', t: 'fossil', exp: 80, card: 'fossilAnning', x: 2, y: 16 },
    { id: 'fos4', t: 'fossil', exp: 120, card: 'fossilMaiaEgg', x: 15, y: 19 },
    { id: 'fos5', t: 'fossil', exp: 60, card: 'fossilTanis', x: 12, y: 11 },
    // carcasses: a dead sauropod (the land's whale fall), a mosasaur on the sea floor
    { id: 'carcass1', t: 'carcass', C: 20, N: 8, P: 3, exp: 100, x: 27, y: 7 },
    { id: 'carcass2', t: 'carcass', C: 15, N: 5, P: 2, exp: 70, x: 37, y: 23 },
    // the drift rafts (spec/chapter5.md › 9.3: chapter 1's whirlpool pair on land, once a week; session 14d) and the
    // crater of the impact (drawn in session 14d; the impact places it, session 14e)
    { id: 'raft1', t: 'raft', pair: 'raft2', x: 33, y: 12 },
    { id: 'raft2', t: 'raft', pair: 'raft1', x: 33, y: 16 },
    { id: 'crater', t: 'crater', x: 6, y: 25 }
  ],
  // the guards (spec/chapter5.md › 8.3, Medium; × the difficulty; `nFor` per kingdom is session 14g's). `alt` is the army
  // for a kingdom whose own creature or kin the guard is (sim/state.js neutralArmy): the Sea Dwellers' mosasaurs and
  // nautiloids, the Reptiles' Brachiosaurus and Spinosaurus. The Lowland's guard cannot live in the sea: it dies at
  // pulse 1 (`wilds`); the reef guards die at the impact
  // Session 14g (the bot, docs/balance.md › Session 14g; the owner's rule: Medium for a good player about 70 %, raised
  // through the wild groups of the middle): the middle sites' guards are × 3 of 8.3's draft (the Lowland's and the far
  // Polar site's × 2), with `nFor` per kingdom: the Reptiles × 2, Flora × 4 on the land sites, the Sea Dwellers and the
  // Microworld × 7 on the Chalk Sea and Polar Sea sites (the Microworld × 4 on the land ones). `nEasy` keeps 8.3's draft
  // number on Easy (sim/state.js neutralArmy): the goal line of the newcomer (TUTORIAL_CH5, newbie-check) was made with it
  // Balance 4-5 (docs/balance.md › Balance 4-5; spec/chapter5.md › 15, the question 14g left): the water kingdoms' third
  // biome was free — the Lowland after the High Sea (its land guard drowns) and the Chalk Sea's and Polar Sea's sites in
  // the dark week (their Stenopterygius starve). Now the Chalk Sea's site 1 and the Polar Sea's site are guarded by
  // Squalicorax (it eats dead things: it lives through the dark, as gS2's did), and Deinosuchus (it waits out the dark)
  // move into the Lowland when the High Sea floods it (`from: 1`, sim/chapter.js guardsCome), with `nFor` per kingdom
  // — and the forest sites keep 3 Repenomamus (they burrow: they live through the dark) with the Microworld's numbers
  // higher there and on gLow: its bacteria live in both realms and in the dark, and took those sites when they opened
  // Balance 4-5b (docs/balance.md › Balance 4-5b): the Arthropods' Chalk Sea, Polar Sea and Lowland guards higher (they won
  // 100 % of Medium); the Reptiles' forest guards fewer dinosaurs (they starve in the dark week) and more Repenomamus (they
  // live through it): a good player takes the site before the asteroid, a late one meets the burrowers in the dark
  neutrals: [
    // near: weaker than the starting army
    { id: 'gChalk', x: 5, y: 12, army: [{ u: 'hesperornis', n: 8 }], guards: 'srcChalk' },
    { id: 'gDung', x: 16, y: 8, army: [{ u: 'compsognathus', n: 10 }], guards: 'srcDung' },
    { id: 'gChloro', x: 15, y: 12, army: [{ u: 'confuciusornis', n: 8 }], guards: 'bpChloro' },
    { id: 'gDelta', x: 12, y: 7, army: [{ u: 'leptoceratops', n: 6 }], guards: 'siteDelta' },
    { id: 'gAmmoDw', x: 2, y: 7, army: [{ u: 'hoploscaphites', n: 12 }], guards: 'dwAmmo' },
    // the middle: hard for the starting army, easy after two weeks of Nests
    { id: 'gF1', x: 21, y: 8, army: [{ u: 'edmontosaurus', n: 18, nFor: { reptiles: 8, micro: 32, flora: 24 }, nEasy: 6 }, { u: 'repenomamus', n: 3, nFor: { micro: 12, flora: 4, reptiles: 5 }, nEasy: 1 }], guards: 'siteF1' },
    { id: 'gF2', x: 26, y: 11, army: [{ u: 'triceratops', n: 15, nFor: { reptiles: 7, micro: 27, flora: 20 }, nEasy: 5 }, { u: 'repenomamus', n: 3, nFor: { micro: 12, flora: 4, reptiles: 5 }, nEasy: 1 }], guards: 'siteF2' },
    { id: 'gS1', x: 4, y: 8, army: [{ u: 'squalicorax', n: 5, nFor: { reptiles: 3, sea: 15, micro: 24, arthropods: 11 }, nEasy: 2 }], guards: 'siteS1' },
    { id: 'gS2', x: 6, y: 14, army: [{ u: 'squalicorax', n: 24, nFor: { reptiles: 16, sea: 56, micro: 56 }, nEasy: 8 }], guards: 'siteS2' },
    { id: 'gQ1', x: 5, y: 3, army: [{ u: 'squalicorax', n: 7, nFor: { reptiles: 5, sea: 20, micro: 30, arthropods: 13 }, nEasy: 2 }], guards: 'siteQ1' },
    { id: 'gLow', x: 18, y: 13, army: [{ u: 'leptoceratops', n: 12, nFor: { reptiles: 12, flora: 24, micro: 24 }, nEasy: 6 }], guards: 'siteLow' },
    // (balance 4-5: the crocodiles of the flooded Lowland: off the map until the High Sea, on gLow's tile)
    { id: 'gLowSea', x: 18, y: 13, from: 1, army: [{ u: 'deinosuchus', n: 4, nFor: { arthropods: 7, sea: 9, micro: 14 }, nEasy: 2 }], guards: 'siteLow' },
    { id: 'gLitter', x: 24, y: 9, army: [{ u: 'compsognathus', n: 8 }, { u: 'velociraptor', n: 4 }], guards: 'srcLitter' },
    { id: 'gUp', x: 3, y: 4, army: [{ u: 'hybodus', n: 6 }], guards: 'srcUp' },
    { id: 'gMelanin', x: 3, y: 13, army: [{ u: 'tylosaurus', n: 3 }], alt: [{ u: 'cretoxyrhina', n: 8 }], guards: 'bpMelanin' },
    { id: 'gAmberDw', x: 22, y: 12, army: [{ u: 'rhamphorhynchus', n: 10 }], guards: 'dwAmber' },
    { id: 'gMareldDw', x: 7, y: 2, army: [{ u: 'cretoxyrhina', n: 6 }], guards: 'dwMareld' },
    { id: 'gP1', x: 15, y: 4, army: [{ u: 'edmontosaurus', n: 18, nFor: { reptiles: 8, micro: 32, flora: 24 }, nEasy: 6 }, { u: 'repenomamus', n: 3, nFor: { micro: 12, flora: 4, reptiles: 5 }, nEasy: 1 }], guards: 'siteP1' },
    // far: strong
    { id: 'gP2', x: 30, y: 3, army: [{ u: 'velociraptor', n: 8, nFor: { reptiles: 6, flora: 16 }, nEasy: 4 }, { u: 'edmontosaurus', n: 8, nFor: { reptiles: 6, flora: 16 }, nEasy: 4 }, { u: 'repenomamus', n: 3, nFor: { micro: 12, flora: 4, reptiles: 5 }, nEasy: 1 }], guards: 'siteP2' },
    { id: 'gG1', x: 13, y: 17, army: [{ u: 'velociraptor', n: 6 }], guards: 'siteG1' },
    { id: 'gG2', x: 27, y: 18, army: [{ u: 'spinosaurus', n: 2 }], alt: [{ u: 'velociraptor', n: 8 }], guards: 'siteG2' },
    { id: 'gR1', x: 5, y: 19, army: [{ u: 'cretoxyrhina', n: 8 }], guards: 'siteR1' },
    { id: 'gR2', x: 10, y: 23, army: [{ u: 'liopleurodon', n: 2 }], guards: 'siteR2' },
    { id: 'gD1', x: 36, y: 9, army: [{ u: 'liopleurodon', n: 3 }], guards: 'siteD1' },
    { id: 'gD2', x: 25, y: 23, army: [{ u: 'mosasaurus', n: 3 }], alt: [{ u: 'cretoxyrhina', n: 8 }], guards: 'siteD2' },
    { id: 'gReef', x: 3, y: 23, army: [{ u: 'hybodus', n: 10 }], guards: 'srcReef' },
    { id: 'gPhos', x: 30, y: 24, army: [{ u: 'eutrephoceras', n: 8 }], alt: [{ u: 'liopleurodon', n: 6 }], guards: 'srcPhos' },
    { id: 'gRock', x: 22, y: 19, army: [{ u: 'triceratops', n: 6 }], guards: 'srcRock' },
    { id: 'gSucrose', x: 24, y: 16, army: [{ u: 'velociraptor', n: 4 }, { u: 'confuciusornis', n: 4 }], guards: 'bpSucrose' },
    { id: 'gMaiaDw', x: 18, y: 19, army: [{ u: 'maiasaura', n: 8 }], guards: 'dwMaia' },
    { id: 'gMagnoliaDw', x: 31, y: 12, army: [{ u: 'brachiosaurus', n: 2 }], alt: [{ u: 'triceratops', n: 6 }], guards: 'dwMagnolia' },
    // the crocodiles by the north raft (they live through the dark: they wait)
    { id: 'gRaft', x: 32, y: 12, army: [{ u: 'deinosuchus', n: 6 }], guards: 'raft1' },
    // the Master of the Era in its Lair in the Conifer Forest (it starves three days after the impact: session 14c)
    { id: 'boss', x: 32, y: 9, army: [{ u: 'greatTyrannosaurus', n: 1 }], guards: 'lair', boss: true }
  ],
  // the fossil bed: Jehol (Liaoning, China), volcanic ash over lakes full of feathered dinosaurs, birds, flowers and
  // mammals (its card comes in session 14f); on the home side, out of every guard's zone
  bed: { x: 28, y: 4, card: 'jehol' },
  bedSlots: [[28, 4], [32, 7], [22, 2]],
  // one land spawn on each continent (the Polar Forest, Gondwana), two in the water (the Deep, the Chalk Sea)
  hunterSpawns: [{ x: 37, y: 2 }, { x: 30, y: 21 }, { x: 37, y: 25 }, { x: 2, y: 17 }],
  // the reshuffle (sim/mapgen.js): [x, y] or [x, y, guard x, guard y]; one kind and one guard tier a group
  shuffle: [
    // the near ring: the Delta Mud and the Swamp Cypress Litter among spots of the Delta near the capital (no guard),
    // the Dung Field, the chlorophyll blueprint and the Chalk Ooze with their weak guards among near spots
    { ids: ['srcMud'], slots: [[9, 7], [8, 8], [12, 9]] },
    { ids: ['srcCypress'], slots: [[11, 12], [8, 11], [9, 12]] },
    { ids: ['srcDung'], slots: [[15, 8, 16, 8], [17, 9, 17, 8], [14, 9, 15, 9]] },
    { ids: ['bpChloro'], slots: [[14, 12, 15, 12], [13, 11, 14, 11], [17, 12, 18, 12]] },
    { ids: ['srcChalk'], slots: [[5, 11, 5, 12], [6, 9, 6, 10], [2, 11, 2, 12]] },
    // the middle: the Polar Upwelling, the sites of the Conifer Forest and of the Chalk Sea swap with each other
    { ids: ['srcUp'], slots: [[3, 3, 3, 4], [2, 1, 2, 2]] },
    { ids: ['siteF1', 'siteF2'], slots: [[20, 8, 21, 8], [26, 12, 26, 11], [29, 8, 29, 9]] },
    { ids: ['siteS1', 'siteS2'], slots: [[4, 7, 4, 8], [6, 15, 6, 14], [10, 14, 10, 13]] },
    { ids: ['dwAmmo'], slots: [[2, 6, 2, 7], [1, 9, 1, 10]] },
    // far: the second Polar site, the sites of Gondwana, of the Reef Shelf and of the Deep, the Maiasaura Nests
    { ids: ['siteP2'], slots: [[30, 2, 30, 3], [34, 3, 34, 4]] },
    { ids: ['siteG1', 'siteG2'], slots: [[13, 18, 13, 17], [27, 19, 27, 18], [20, 22, 20, 21]] },
    { ids: ['siteR1', 'siteR2'], slots: [[5, 20, 5, 19], [10, 24, 10, 23], [8, 21, 8, 20]] },
    { ids: ['siteD1', 'siteD2'], slots: [[36, 8, 36, 9], [25, 24, 25, 23], [37, 17, 37, 18]] },
    { ids: ['dwMaia'], slots: [[18, 20, 18, 19], [25, 22, 25, 21], [12, 21, 12, 20]] },
    // the fossils stay in their biomes, near their first spots; the Gene Spring moves in the Polar Forest
    { ids: ['fos1'], slots: [[13, 7], [18, 9]] },
    { ids: ['fos2'], slots: [[28, 11], [25, 7]] },
    { ids: ['fos3'], slots: [[2, 16], [8, 16]] },
    { ids: ['fos4'], slots: [[15, 19], [21, 17]] },
    { ids: ['fos5'], slots: [[12, 11], [9, 9]] },
    { ids: ['spring1'], slots: [[17, 4], [22, 4]] }
  ]
};
