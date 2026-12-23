'use strict';

// Kingdoms of Life — the hand-made map of chapter 3 "Forests and Giants" (session 12a; spec/chapter3.md › 8). 40 × 28:
// the deep ocean (Panthalassa) in the west, the Coal Swamp at the equator in the middle with the capital at the river
// mouth, the Central Pangaean Mountains (a ridge at x 28–29 with one land pass at rows 13–14 and the river's gorge at
// row 6) and the Dry Upland in the east, the Southern Forest of Gondwana in the south with the ice sheet at its edge,
// the Cold Sea in the south-west. A river comes from the Upland, runs west through the gorge and the swamp and meets the
// sea two tiles north of the capital: a road for water armies, a wall for land armies with three fords.
// `legend`: K Coal Swamp (C: the capital's tile), S Warm Shelf Sea, R Sea-lily Meadow, D Deep Ocean, O Cold Sea,
// U Dry Upland, G Southern Forest, ~ the River, = a ford, I the ice sheet, # rocks.
// `capital.harbour` (spec/chapter3.md › 5.1, decision 15): both realms stand on the capital's own tile all chapter, even
// after pulse 1 dries the swamp (sim/realms.js tileRealm). The blueprints of chapter 3's molecules (coal, starch, calcium
// carbonate, uric acid, pinene) stay off the map until their molecules exist (session 12c; sim/state.js) — their guards
// stand. The Peat Bog, the Coal Seam, Charcoal, the fire and the volcanic fissure come in sessions 12c and 12e.
// `shuffle` and `bedSlots` (sim/mapgen.js, from the first build): the groups keep one kind and one guard tier
// (tools/map-check.js names chapter 3's tiers); the capital, the biomes, the river, the fords, the ridge, the Lair and the
// hunters' spawns never move. Used by sim/state.js (newGame) through MAPS (data/chapters.js) and the tools.

const MAP_CH3 = {
  w: 40, h: 28,
  legend: { K: 'coalSwamp', C: 'coalSwamp', S: 'shelf3', R: 'crinoids', D: 'deepOcean', O: 'coldSea', U: 'upland3', G: 'southForest', '~': 'river', '=': 'ford', I: 'ice', '#': 'rock' },
  rows: [
    '########################################', //  0
    '#DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUUUUUU#', //  1
    '#DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#', //  2
    '#DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#', //  3
    '#DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#', //  4
    '#DDD##DDSSSSSSKKKKKKKKKKKKKK##UUUUU~UUU#', //  5
    '#DDDDDDDSSSSSSKKKKKKKK~~~=~~~~~~~=~~UUU#', //  6
    '#DDDDDDDSSSSSSKKKKKKKK~KKKKK##UUUUUUUUU#', //  7
    '#DDDDDDDSSSSSSKKKKKKKK~KKKKK##UUUUUUUUU#', //  8
    '#DDDDDDDSSSSSSKKKKKKKK~KKKKK##UUUUUUUUU#', //  9
    '#DDDDDDDSSSSSS~~~~=~~~~KKKKK##UUUUUUUUU#', // 10
    '#DDDDDDDSSSSSSSKKKKKKKKKKKKK##UUU##UUUU#', // 11
    '#DDDDDRRRRRRSSSCKKKKKKKKKKKK##UUUUUUUUU#', // 12
    '#DDDDDRRRRRRSSSKKKKKKKKKKKKKUUUUUUUUUUU#', // 13
    '#DDDDDRRRRRRSSKKKKKKKKKKKKKKUUUUUUUUUUU#', // 14
    '#DDDDDRRRRRRSSKK#KKKKKKKKKKK##UUUUUU##U#', // 15
    '#DDDDDRRRRRRSSKKKKKKKKKKKKKK##UUUUUUUUU#', // 16
    '#DDDDDDDSSSSSSKKKKKKKKKKKKKK##UUUUUUUUU#', // 17
    '#OOOOOOOOOOOOGKKKKKKKKKKKKKKGGGUUUUUUUU#', // 18
    '#OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGUUUUUUUU#', // 19
    '#OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGUUUUUUUU#', // 20
    '#OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGU##UUUUU#', // 21
    '#OOOOOOOOOOOOGGGGGGG##GGGGGGGGGUUUUUUUU#', // 22
    '#OOOOOOOOO#OOGGGGGGGGGGGGGGGGGGUUUUUUUU#', // 23
    '#OOOOOOOOOOOOGGGGGGGGGGGGGGGGGGUUUUUUUU#', // 24
    '#OOOOOOOOOOOOGGGIIIIIIIIIIIGGGGUUUUUUUU#', // 25
    '#OOOOOOOOOOOIIIIIIIIIIIIIIIIIIIIUUUUUUU#', // 26
    '########################################'  // 27
  ],
  capital: { x: 15, y: 12, harbour: true },
  objects: [
    // atom sources (spec/chapter3.md › 7.1): Peat next to the capital (unguarded: the day 2 target), Swamp Mud, the
    // Upwelling of the Shelf, the limestone of the sea lilies, the Phosphorite of the deep, the Cold Upwelling, the
    // Weathered Rock of the Upland, the Glossopteris Litter of the south
    { id: 'srcPeat', t: 'source', kind: 'peat', x: 17, y: 13 },
    { id: 'srcMud', t: 'source', kind: 'swampMud', x: 24, y: 15 },
    { id: 'srcUp', t: 'source', kind: 'upwelling', x: 10, y: 4 },
    { id: 'srcLime', t: 'source', kind: 'crinoidLimestone', x: 8, y: 14 },
    { id: 'srcPhos', t: 'source', kind: 'phosphorite', x: 3, y: 9 },
    { id: 'srcColdUp', t: 'source', kind: 'coldUpwelling', x: 6, y: 21 },
    { id: 'srcRock', t: 'source', kind: 'weatheredRock', x: 34, y: 9 },
    { id: 'srcLitter', t: 'source', kind: 'glossLitter', x: 21, y: 20 },
    // blueprints of chapter 3's chemistry (session 12c gives them their molecules; until then they stay off the map)
    { id: 'bpCoal', t: 'blueprint', mol: 'coal', x: 18, y: 15 },
    { id: 'bpStarch', t: 'blueprint', mol: 'starch', x: 32, y: 3 },
    { id: 'bpLime', t: 'blueprint', mol: 'calciumCarbonate', x: 10, y: 16 },
    { id: 'bpUric', t: 'blueprint', mol: 'uricAcid', x: 36, y: 19 },
    { id: 'bpPinene', t: 'blueprint', mol: 'pinene', x: 25, y: 23 },
    // settlement sites: two in every biome (the river and the fords have none)
    { id: 'siteSwamp1', t: 'site', x: 19, y: 4 },
    { id: 'siteSwamp2', t: 'site', x: 25, y: 16 },
    { id: 'siteShelf', t: 'site', x: 11, y: 2 },
    { id: 'siteMeadow', t: 'site', x: 7, y: 13 },
    { id: 'siteDeep1', t: 'site', x: 3, y: 3 },
    { id: 'siteDeep2', t: 'site', x: 3, y: 15 },
    { id: 'siteCold1', t: 'site', x: 4, y: 23 },
    { id: 'siteCold2', t: 'site', x: 10, y: 19 },
    { id: 'siteUp1', t: 'site', x: 37, y: 3 },
    { id: 'siteUp2', t: 'site', x: 36, y: 23 },
    { id: 'siteSouth1', t: 'site', x: 15, y: 21 },
    { id: 'siteSouth2', t: 'site', x: 28, y: 22 },
    { id: 'lair', t: 'lair', x: 35, y: 13 },
    // fossils (their atlas cards come in session 12f): Meganeura, an Arthropleura trackway, Lepidodendron bark, the
    // Tully monster, a Glossopteris leaf
    { id: 'fos1', t: 'fossil', exp: 80, card: 'fossilMeganeura', x: 24, y: 3 },
    { id: 'fos2', t: 'fossil', exp: 80, card: 'fossilArthropleura', x: 21, y: 16 },
    { id: 'fos3', t: 'fossil', exp: 60, card: 'fossilLepidodendron', x: 15, y: 7 },
    { id: 'fos4', t: 'fossil', exp: 60, card: 'fossilTully', x: 12, y: 9 },
    { id: 'fos5', t: 'fossil', exp: 120, card: 'fossilGlossopteris', x: 18, y: 23 },
    // the Lookout tree (a Lepidodendron 40 m high), the dwellings of other kingdoms (decision 13), the Gene Spring, the
    // Tide Pool, carcasses, Humus
    { id: 'look1', t: 'lookout', x: 26, y: 9 },
    { id: 'dwRoach', t: 'dwelling', unit: 'archimylacris', x: 23, y: 12 },
    { id: 'dwFusu', t: 'dwelling', unit: 'fusulinid', x: 12, y: 6 },
    { id: 'dwGloss', t: 'dwelling', unit: 'glossopteris', x: 18, y: 21 },
    { id: 'spring1', t: 'spring', stat: 'att', x: 30, y: 20 },
    { id: 'tide1', t: 'tidepool', x: 13, y: 14 },
    { id: 'carcass1', t: 'carcass', C: 15, N: 5, P: 2, exp: 70, x: 9, y: 7 },
    { id: 'carcass2', t: 'carcass', C: 20, N: 8, P: 3, exp: 100, x: 31, y: 12 },
    { id: 'hum1', t: 'humus', C: 12, N: 4, x: 16, y: 4 },
    { id: 'hum2', t: 'humus', C: 15, N: 5, x: 23, y: 21 }
  ],
  // session 12g (docs/balance.md › Session 12g): `nFor` per kingdom (sim/state.js stackN) — Flora's guards of the
  // Upland, the South and the Cold Sea are bigger (its Nests' Sugar and early second Leader won 83–100 % of Medium for
  // good and decent alike); the Deep guards smaller for the Arthropods (horseshoe crabs: decent won no Medium game), the
  // South and the Cold Sea smaller for the Sea Dwellers
  neutrals: [
    // near: weaker than the starting army
    { id: 'gCoal', x: 18, y: 16, army: [{ u: 'archimylacris', n: 10 }], alt: [{ u: 'diplocaulus', n: 8 }], guards: 'bpCoal' },
    { id: 'gUp', x: 10, y: 5, army: [{ u: 'phillipsia', n: 8 }], guards: 'srcUp' },
    { id: 'gSwamp1', x: 19, y: 5, army: [{ u: 'diplocaulus', n: 8 }], guards: 'siteSwamp1' },
    { id: 'gFusu', x: 12, y: 7, army: [{ u: 'fusulinid', n: 10 }], guards: 'dwFusu' },
    { id: 'gRoachDw', x: 23, y: 13, army: [{ u: 'archimylacris', n: 12 }], alt: [{ u: 'diplocaulus', n: 10 }], guards: 'dwRoach' },
    // the middle: hard for the starting army, easy after two weeks of Nests; the ford guards guard the crossings
    { id: 'gFord1', x: 19, y: 11, army: [{ u: 'eryops', n: 6 }] },
    { id: 'gFord2', x: 25, y: 7, army: [{ u: 'eryops', n: 6 }] },
    { id: 'gMud', x: 24, y: 16, army: [{ u: 'diplocaulus', n: 8 }, { u: 'eryops', n: 3 }], guards: 'srcMud' },
    { id: 'gSwamp2', x: 26, y: 17, army: [{ u: 'edaphosaurus', n: 6 }], guards: 'siteSwamp2' },
    { id: 'gLime', x: 8, y: 15, army: [{ u: 'seaLily', n: 3 }, { u: 'pentremites', n: 4 }], guards: 'srcLime' },
    { id: 'gMeadow', x: 7, y: 14, army: [{ u: 'pentremites', n: 6 }, { u: 'phillipsia', n: 6 }], guards: 'siteMeadow' },
    { id: 'gLimeBp', x: 10, y: 15, army: [{ u: 'orthacanthus', n: 5 }], guards: 'bpLime' },
    { id: 'gShelf', x: 11, y: 3, army: [{ u: 'akmonistion', n: 10 }], alt: [{ u: 'phillipsia', n: 12 }], guards: 'siteShelf' },
    { id: 'gColdUp', x: 7, y: 21, army: [{ u: 'orthacanthus', n: 6 }], guards: 'srcColdUp' },
    { id: 'gCold2', x: 10, y: 20, army: [{ u: 'fusulinid', n: 12, nFor: { flora: 13, sea: 8 } }, { u: 'stethacanthus', n: 4, nFor: { sea: 3 } }], guards: 'siteCold2' },
    { id: 'gSouth1', x: 16, y: 22, army: [{ u: 'glossopteris', n: 2 }, { u: 'lystrosaurus', n: 8, nFor: { flora: 12, sea: 6 } }], guards: 'siteSouth1' },
    { id: 'gLitter', x: 21, y: 21, army: [{ u: 'lystrosaurus', n: 10 }], guards: 'srcLitter' },
    // far: strong
    { id: 'gDeep1', x: 4, y: 4, army: [{ u: 'stethacanthus', n: 6, nFor: { arthropods: 4, sea: 4 } }], guards: 'siteDeep1' },
    { id: 'gPhos', x: 3, y: 10, army: [{ u: 'edestus', n: 5 }], alt: [{ u: 'orthacanthus', n: 8 }], guards: 'srcPhos' },
    { id: 'gDeep2', x: 3, y: 16, army: [{ u: 'helicoprion', n: 4, nFor: { arthropods: 3 } }], alt: [{ u: 'stethacanthus', n: 6, nFor: { sea: 4 } }], guards: 'siteDeep2' },
    { id: 'gCold1', x: 4, y: 22, army: [{ u: 'stethacanthus', n: 6, nFor: { flora: 9, sea: 4 } }], guards: 'siteCold1' },
    { id: 'gFord3', x: 33, y: 7, army: [{ u: 'varanops', n: 8 }] },
    { id: 'gStarch', x: 32, y: 4, army: [{ u: 'varanops', n: 8 }], guards: 'bpStarch' },
    { id: 'gRock', x: 34, y: 10, army: [{ u: 'dimetrodon', n: 4 }], alt: [{ u: 'varanops', n: 10 }], guards: 'srcRock' },
    { id: 'gUp1', x: 37, y: 4, army: [{ u: 'varanops', n: 12, nFor: { flora: 18 } }], guards: 'siteUp1' },
    { id: 'gUp2', x: 36, y: 22, army: [{ u: 'dimetrodon', n: 4, nFor: { flora: 5 } }, { u: 'varanops', n: 6, nFor: { flora: 9 } }], alt: [{ u: 'varanops', n: 14 }], guards: 'siteUp2' },
    { id: 'gUric', x: 35, y: 19, army: [{ u: 'pulmonoscorpius', n: 3 }], alt: [{ u: 'varanops', n: 10 }], guards: 'bpUric' },
    { id: 'gSouth2', x: 28, y: 23, army: [{ u: 'arthropleura', n: 3, nFor: { flora: 4 } }], alt: [{ u: 'lystrosaurus', n: 12 }], guards: 'siteSouth2' },
    { id: 'gPinene', x: 25, y: 24, army: [{ u: 'lepidodendron', n: 2 }, { u: 'medullosa', n: 6 }], alt: [{ u: 'glossopteris', n: 4 }, { u: 'lystrosaurus', n: 8 }], guards: 'bpPinene' },
    // the Master of the Era in its Lair in the Dry Upland: its biome does not die, so it can be fought to the last day
    { id: 'boss', x: 35, y: 14, army: [{ u: 'greatInostrancevia', n: 1 }], guards: 'lair', boss: true }
  ],
  // the fossil bed: Joggins, the hollow scale-tree stumps where Hylonomus was found (its card comes in session 12f);
  // hidden until the fossils uncover the fossil map; one of `bedSlots` that is free and out of every zone
  bed: { x: 20, y: 7, card: 'joggins' },
  bedSlots: [[20, 7], [26, 12], [15, 17]],
  // two in the water (the hunters of the sea), two on land
  hunterSpawns: [{ x: 2, y: 2 }, { x: 2, y: 25 }, { x: 38, y: 25 }, { x: 38, y: 8 }],
  // the reshuffle (sim/mapgen.js): [x, y] or [x, y, guard x, guard y]; one kind and one guard tier a group
  shuffle: [
    // the first days: the Peat among 3 near spots (no guard), the coal blueprint and its weak guard among 3
    { ids: ['srcPeat'], slots: [[17, 13], [16, 14], [17, 11]] },
    { ids: ['bpCoal'], slots: [[18, 15, 18, 16], [20, 14, 21, 14], [14, 15, 14, 16]] },
    { ids: ['srcUp'], slots: [[10, 4, 10, 5], [9, 9, 9, 10]] },
    // the guarded blueprints of the far ring swap among their slots
    { ids: ['bpStarch', 'bpUric', 'bpPinene'], slots: [[32, 3, 32, 4], [36, 19, 35, 19], [25, 23, 25, 24], [33, 25, 33, 24]] },
    // settlement sites: the sites of a biome swap with each other (one guard tier), or move among their spots
    { ids: ['siteDeep1', 'siteDeep2'], slots: [[3, 3, 4, 4], [3, 15, 3, 16], [2, 7, 3, 7]] },
    { ids: ['siteUp1', 'siteUp2'], slots: [[37, 3, 37, 4], [36, 23, 36, 22], [31, 17, 31, 16]] },
    { ids: ['siteSwamp1'], slots: [[19, 4, 19, 5], [22, 2, 22, 3]] },
    { ids: ['siteSwamp2'], slots: [[25, 16, 26, 17], [20, 18, 20, 17]] },
    { ids: ['siteCold1'], slots: [[4, 23, 4, 22], [3, 19, 3, 20]] },
    { ids: ['siteCold2'], slots: [[10, 19, 10, 20], [8, 24, 8, 23]] },
    { ids: ['siteSouth1'], slots: [[15, 21, 16, 22], [19, 19, 19, 20]] },
    { ids: ['siteSouth2'], slots: [[28, 22, 28, 23], [24, 19, 25, 19]] },
    // the Glossopteris Grove somewhere in the south
    { ids: ['dwGloss'], slots: [[18, 21], [25, 21], [14, 19]] },
    // the fossils stay near the capital and the ways out, so the third star stays near
    { ids: ['fos1', 'fos3'], slots: [[24, 3], [15, 7], [20, 2], [16, 9]] },
    { ids: ['fos2'], slots: [[21, 16], [22, 18]] },
    { ids: ['fos4'], slots: [[12, 9], [12, 11]] },
    { ids: ['fos5'], slots: [[18, 23], [22, 24]] },
    // the other finds of the south and the Upland
    { ids: ['hum2', 'spring1'], slots: [[23, 21], [30, 20], [27, 19], [20, 24]] },
    { ids: ['carcass2'], slots: [[31, 12], [31, 9]] }
  ]
};
