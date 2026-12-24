'use strict';

// Kingdoms of Life — the hand-made map of chapter 4 "Dawn of the Reptiles" (session 13a; spec/chapter4.md › 8). 40 × 28:
// Panthalassa, the huge ocean, in the west and round the south; the Boreal Sea in the north-west; the Polar Forest
// along the north behind a ridge (row 6) with two passes (20,6 and 27,6); the Tethys Sea cutting in from the east. The
// Rift Valley, where Pangaea will split, runs north–south in the middle-west with the capital between the Lake Basin (a
// salt flat until pulse 1) and the river; the Red Desert fills the middle on both sides of the rift; the Conifer Upland
// is in the south-east, where the river rises and runs west into the rift (two fords). Wadis (dry river beds) cross the
// desert: one north–south from the ridge to the river (x 23), one west from the rift to the ocean (y 20).
// `legend`: V Rift Valley (C: the capital's tile), L Lake Basin, A Red Desert, U Conifer Upland, P Polar Forest,
// T Tethys Sea, B Boreal Sea, D Panthalassa Deep, ~ the River, = a ford, : a wadi, # rocks.
// The rift has no realm condition, so both realms of the start army stand on the capital's tile (no `harbour`). Until
// session 13c a wadi is dry desert all chapter; since then it is a river in a wet week and desert in a dry one (the
// monsoon, sim/water.js). Things of later sessions stay off a dealt map until their data exists (sim/state.js
// newGame): the volcanic fissure (`fissure`, 13d/13e).
// `shuffle` and `bedSlots` (sim/mapgen.js, from the first build): a group keeps one kind and one guard tier
// (tools/map-check.js names chapter 4's tiers); the capital, the biomes, the river, the fords, the wadis, the ridge, the
// Lair, the Lake Basin's things and the hunters' spawns never move. The waterholes by the two desert sites stay; the
// other three are dealt among five spots (spec/chapter4.md › 8.3). Used by sim/state.js (newGame) through MAPS
// (data/chapters.js) and the tools.

const MAP_CH4 = {
  w: 40, h: 28,
  legend: { V: 'rift', C: 'rift', L: 'lakeBasin', A: 'desert', U: 'upland4', P: 'polar4', T: 'tethys', B: 'boreal', D: 'panthalassa', '~': 'river', '=': 'ford', ':': 'wadi', '#': 'rock' },
  rows: [
    '########################################', //  0
    '#DDDDDBBBBBBBBBBPPPPPPPPPPPPPPPPPPPPPPP#', //  1
    '#DDDDDBBBBBBBBBBPPPPPPPPPPPPPPPPPPP##PP#', //  2
    '#DDDDDBBBBBBB#BBPPPPPPPPPPPPPPPPPPPPPPP#', //  3
    '#DDDDDBBBBBBBBBBPPPPPPPPPPPPPPPPPPPPPPP#', //  4
    '#DDDDDAAAAAVVVVVVPPPPPPPPPPPPPPPPPPPPPP#', //  5
    '#DDDDDAAAAAVVVVVVA##A######A####PPPPPPP#', //  6
    '#DDDDDAAAAAVVVVVVAAAAAA:AAAAAAAATTTTTTT#', //  7
    '#DDDDDAAAAAVLLLLVAAAAAA:AAAAAAAATTTTTTT#', //  8
    '#DDDDDAA#AAVLLLLVAA#AAA:AAAAAAAATTTTTTT#', //  9
    '#DDDDDAA#AAVLLLLVAAAAAA:AAAAAAAATTTTTTT#', // 10
    '#DDDDDAAAAAVLLLLVAAAAAA:AAAA##AATTTTTTT#', // 11
    '#DD#DDAAAAAVLLLLVAAAAAA:AAAAAAAATTTTTTT#', // 12
    '#DDDDDAAAAAVVVVVVAAAAAA:AAAAAAAATTTTTTT#', // 13
    '#DDDDDAAAAAVVVVVVAAAAAA:AAAAAAAATTTTTTT#', // 14
    '#DDDDDA#AAAVVVVVVAAAAAA:AAAAAAAATT#TTTT#', // 15
    '#DDDDDAAAAAVVVCVV~~~AAA:AAAAAAAATTTTTTT#', // 16
    '#DDDDDAAAAAVVVVVVAA~AAA:AAAAAAAATTTTTTT#', // 17
    '#DDDDDAAAAAVVVVVVAA~AAA:AUUUUUUUTTTTTTT#', // 18
    '#DDDDDAAAAAVVVVVVAA~~~=~~~=~~~UUTTTTTTT#', // 19
    '#DDDDD:::::VVVVVVAAAAAAUUUUUUUUUTTTTTTT#', // 20
    '#DDDDDAAAAAVVVVVVAAAAAAUUUUUUUUUTTTTTTT#', // 21
    '#DDDDDAAAAAVVVVVVAAAAAAUUUU#UUUUTTTTTTT#', // 22
    '#DDDDDAAAAAAAAAAAAAAAAAUUUUUUUUUTTTTTTT#', // 23
    '#DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDTTTTTTT#', // 24
    '#DDDDDDDDDDDDDDDDDDDDDDDD#DDDDDDTTTTTTT#', // 25
    '#DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDTTTTTTT#', // 26
    '########################################'  // 27
  ],
  capital: { x: 14, y: 16 },
  objects: [
    // atom sources (spec/chapter4.md › 7.1): the Horsetail Reeds by the capital (unguarded: the day 2 target), the Lake
    // Mud of the rift, the Weathered Rock of the desert, the litter of the Upland's conifers and of the Polar Forest's
    // Dicroidium, the Upwelling and the Reef Limestone of the Tethys, the Cold Upwelling, the Phosphorite of the deep
    { id: 'srcReeds', t: 'source', kind: 'horsetailReeds', x: 16, y: 13 },
    { id: 'srcMud', t: 'source', kind: 'lakeMud', x: 12, y: 19 },
    { id: 'srcRock', t: 'source', kind: 'weatheredRock', x: 18, y: 9 },
    { id: 'srcLitter', t: 'source', kind: 'coniferLitter', x: 24, y: 21 },
    { id: 'srcDicro', t: 'source', kind: 'dicroLitter', x: 22, y: 3 },
    { id: 'srcUp', t: 'source', kind: 'upwelling', x: 35, y: 11 },
    { id: 'srcReef', t: 'source', kind: 'reefLimestone', x: 34, y: 18 },
    { id: 'srcCold', t: 'source', kind: 'coldUpwelling', x: 9, y: 2 },
    { id: 'srcPhos', t: 'source', kind: 'phosphorite', x: 3, y: 20 },
    // blueprints of chapter 4's chemistry (session 13c gives them their molecules; until then they stay off the map):
    // wax near, salt on the salt flat (lost in the lake at pulse 1 if nobody took it), trehalose far
    { id: 'bpWax', t: 'blueprint', mol: 'wax', x: 17, y: 18 },
    { id: 'bpSalt', t: 'blueprint', mol: 'salt', x: 13, y: 9 },
    { id: 'bpTreh', t: 'blueprint', mol: 'trehalose', x: 30, y: 17 },
    // settlement sites: the rift (rich and doomed), the salt flat (a land site before pulse 1, a water site after), two
    // in every other biome (the river, the fords and the wadis have none)
    { id: 'siteRift', t: 'site', x: 12, y: 21 },
    { id: 'siteLake', t: 'site', x: 14, y: 11 },
    { id: 'siteDes1', t: 'site', x: 20, y: 14 },
    { id: 'siteDes2', t: 'site', x: 8, y: 11 },
    { id: 'siteUp1', t: 'site', x: 27, y: 21 },
    { id: 'siteUp2', t: 'site', x: 30, y: 20 },
    { id: 'sitePol1', t: 'site', x: 20, y: 2 },
    { id: 'sitePol2', t: 'site', x: 33, y: 4 },
    { id: 'siteTeth1', t: 'site', x: 33, y: 9 },
    { id: 'siteTeth2', t: 'site', x: 36, y: 22 },
    { id: 'siteBor1', t: 'site', x: 6, y: 4 },
    { id: 'siteBor2', t: 'site', x: 14, y: 2 },
    { id: 'siteDeep1', t: 'site', x: 3, y: 5 },
    { id: 'siteDeep2', t: 'site', x: 3, y: 16 },
    { id: 'lair', t: 'lair', x: 30, y: 13 },
    // the waterholes of the desert (session 13c: near water for colonies — within WATER_NEAR_R, 2 tiles, of each desert
    // site —, a drink for armies; HMM3's Oasis)
    { id: 'wh1', t: 'waterhole', x: 20, y: 12 },
    { id: 'wh2', t: 'waterhole', x: 27, y: 15 },
    { id: 'wh3', t: 'waterhole', x: 6, y: 12 },   // session 13c: 6,12 (not 8,14): within WATER_NEAR_R of siteDes2
    { id: 'wh4', t: 'waterhole', x: 29, y: 8 },
    { id: 'wh5', t: 'waterhole', x: 18, y: 22 },
    // fossils (their atlas cards come in session 13f): Lystrosaurus of Antarctica, a petrified log, the Morganucodon
    // tooth, the Chaohusaurus mother, dinosaur footprints of Skåne
    { id: 'fos1', t: 'fossil', exp: 120, card: 'fossilLystrosaurus', x: 31, y: 2 },
    { id: 'fos2', t: 'fossil', exp: 120, card: 'fossilLog', x: 30, y: 23 },
    { id: 'fos3', t: 'fossil', exp: 60, card: 'fossilMorganucodon', x: 17, y: 20 },
    { id: 'fos4', t: 'fossil', exp: 80, card: 'fossilChaohusaurus', x: 34, y: 21 },
    { id: 'fos5', t: 'fossil', exp: 60, card: 'fossilFootprints', x: 15, y: 5 },
    // the Lookout tree (a Petrified Forest tree about 60 m high), the dwellings of other kingdoms, the Gene Spring,
    // carcasses (a dead Placerias, a fallen ichthyosaur on the sea floor), the volcanic fissure of the rift
    { id: 'look1', t: 'lookout', x: 25, y: 21 },
    { id: 'dwHyper', t: 'dwelling', unit: 'hyperodapedon', x: 9, y: 7 },
    { id: 'dwBeetle', t: 'dwelling', unit: 'triassoblatta', x: 20, y: 17 },
    { id: 'dwCycad', t: 'dwelling', unit: 'bjuvia', x: 26, y: 23 },
    { id: 'dwCocco', t: 'dwelling', unit: 'coccolith', x: 12, y: 3 },
    { id: 'dwCono', t: 'dwelling', unit: 'conodont', x: 4, y: 9 },
    { id: 'spring1', t: 'spring', stat: 'def', x: 22, y: 9 },
    { id: 'carcass1', t: 'carcass', C: 15, N: 5, P: 2, exp: 70, x: 9, y: 21 },
    { id: 'carcass2', t: 'carcass', C: 20, N: 8, P: 3, exp: 100, x: 33, y: 13 },
    { id: 'vent', t: 'fissure', x: 15, y: 20 }
  ],
  // the guards (spec/chapter4.md › 8.3, Medium; × the difficulty). `nFor` (session 13g, the bot, docs/balance.md › Session 13g)
  // sets the number per kingdom: more for Flora (its plants win the land fights easily), fewer for the other kingdoms on
  // the guards they must pass; it applies to the `alt` stack too (sim/state.js stackN).
  // `alt` is the army for a kingdom whose own creature or kin the guard is (the Sea Dwellers' conodonts, nautiloids and
  // ichthyosaurs, Flora's Bjuvia, the Reptiles' Herrerasaurus and their kin Hyperodapedon and Coelophysis: session 13b,
  // sim/state.js neutralArmy). The two guards of the salt flat cannot live in a lake: they die at
  // pulse 1 (session 13e)
  // Balance 4-5 (docs/balance.md › Balance 4-5; the bot now counts the guards on the way, as chapter 5's): Flora's desert,
  // Upland, Polar and far Boreal guards higher; the Microworld's Upland and Polar guards higher; the Arthropods' and the
  // Reptiles' Upland and Polar guards lower, and the Arthropods' gBor1 (on their way north) lower
  // Balance 4-5b (docs/balance.md › Balance 4-5b): the Polar Forest's guards a little lower for the Sea Dwellers and the
  // Reptiles (gUp2's Coelophysis too), a little higher for the Microworld and Flora (gBor2 too): good Hard over 60 %
  neutrals: [
    // near: weaker than the starting army
    { id: 'gWax', x: 17, y: 17, army: [{ u: 'proganochelys', n: 8 }], guards: 'bpWax' },
    { id: 'gRift', x: 12, y: 22, army: [{ u: 'lystrosaurus', n: 8 }], guards: 'siteRift' },
    { id: 'gRock', x: 18, y: 10, army: [{ u: 'proganochelys', n: 8 }], guards: 'srcRock' },
    { id: 'gSalt', x: 13, y: 10, army: [{ u: 'proganochelys', n: 6 }], guards: 'bpSalt' },
    { id: 'gCoccoDw', x: 12, y: 4, army: [{ u: 'conodont', n: 12 }], alt: [{ u: 'saurichthys', n: 6 }], guards: 'dwCocco' },
    // the middle: hard for the starting army, easy after two weeks of Nests; the ford guards guard the crossings
    { id: 'gLake', x: 14, y: 12, army: [{ u: 'desmatosuchus', n: 5 }], guards: 'siteLake' },
    { id: 'gHyperDw', x: 9, y: 8, army: [{ u: 'hyperodapedon', n: 8 }], alt: [{ u: 'proganochelys', n: 10 }], guards: 'dwHyper' },
    { id: 'gBeetleDw', x: 20, y: 18, army: [{ u: 'placerias', n: 6 }], guards: 'dwBeetle' },
    { id: 'gDes1', x: 20, y: 15, army: [{ u: 'hyperodapedon', n: 6, nFor: { flora: 13, micro: 4 } }], alt: [{ u: 'placerias', n: 6 }], guards: 'siteDes1' },
    { id: 'gDes2', x: 8, y: 12, army: [{ u: 'desmatosuchus', n: 5, nFor: { flora: 11, micro: 4 } }], guards: 'siteDes2' },
    { id: 'gFord1', x: 22, y: 18, army: [{ u: 'coelophysis', n: 6 }], alt: [{ u: 'cynognathus', n: 6 }] },
    { id: 'gFord2', x: 26, y: 18, army: [{ u: 'placerias', n: 6, nFor: { reptiles: 4 } }] },
    { id: 'gCold', x: 9, y: 3, army: [{ u: 'mixosaurus', n: 10, nFor: { sea: 7 } }], guards: 'srcCold' },
    { id: 'gBor1', x: 7, y: 4, army: [{ u: 'mixosaurus', n: 6, nFor: { sea: 4, flora: 11, arthropods: 4 } }, { u: 'saurichthys', n: 6, nFor: { sea: 4, flora: 11, arthropods: 4 } }], guards: 'siteBor1' },
    { id: 'gConoDw', x: 4, y: 10, army: [{ u: 'conodont', n: 14 }, { u: 'saurichthys', n: 4 }], alt: [{ u: 'saurichthys', n: 9 }], guards: 'dwCono' },
    { id: 'gDeep1', x: 3, y: 6, army: [{ u: 'hybodus', n: 6, nFor: { sea: 4 } }], guards: 'siteDeep1' },
    // far: strong
    { id: 'gTreh', x: 30, y: 16, army: [{ u: 'coelophysis', n: 6 }, { u: 'desmatosuchus', n: 3 }], alt: [{ u: 'desmatosuchus', n: 8 }], guards: 'bpTreh' },
    { id: 'gUp1', x: 27, y: 20, army: [{ u: 'placerias', n: 8, nFor: { flora: 22, reptiles: 4, micro: 5, arthropods: 4 } }], guards: 'siteUp1' },
    { id: 'gUp2', x: 30, y: 21, army: [{ u: 'herrerasaurus', n: 3, nFor: { flora: 5 } }], alt: [{ u: 'coelophysis', n: 10, nFor: { reptiles: 5 } }], guards: 'siteUp2' },
    { id: 'gLitter', x: 24, y: 22, army: [{ u: 'cynognathus', n: 8 }], guards: 'srcLitter' },
    { id: 'gCycadDw', x: 26, y: 22, army: [{ u: 'bjuvia', n: 2 }, { u: 'proganochelys', n: 6 }], alt: [{ u: 'proganochelys', n: 10 }], guards: 'dwCycad' },
    { id: 'gUpw', x: 35, y: 12, army: [{ u: 'placodus', n: 8 }], guards: 'srcUp' },
    { id: 'gReef', x: 34, y: 19, army: [{ u: 'saurichthys', n: 10 }, { u: 'placodus', n: 4 }], guards: 'srcReef' },
    { id: 'gTeth1', x: 33, y: 10, army: [{ u: 'hybodus', n: 6 }], guards: 'siteTeth1' },
    { id: 'gTeth2', x: 36, y: 23, army: [{ u: 'shonisaurus', n: 3 }], alt: [{ u: 'hybodus', n: 8 }], guards: 'siteTeth2' },
    { id: 'gBor2', x: 14, y: 3, army: [{ u: 'mixosaurus', n: 14, nFor: { sea: 10, flora: 30 } }], guards: 'siteBor2' },
    { id: 'gPhos', x: 3, y: 21, army: [{ u: 'germanonautilus', n: 10 }], alt: [{ u: 'hybodus', n: 8 }], guards: 'srcPhos' },
    { id: 'gDeep2', x: 3, y: 17, army: [{ u: 'cymbospondylus', n: 3 }], alt: [{ u: 'hybodus', n: 8, nFor: { sea: 6 } }], guards: 'siteDeep2' },
    { id: 'gPol1', x: 21, y: 2, army: [{ u: 'lystrosaurus', n: 10, nFor: { flora: 22, reptiles: 4, micro: 9, arthropods: 5, sea: 8 } }], guards: 'sitePol1' },
    { id: 'gPol2', x: 33, y: 5, army: [{ u: 'cynognathus', n: 8, nFor: { flora: 18, reptiles: 5, micro: 8, arthropods: 4, sea: 6 } }, { u: 'thrinaxodon', n: 6, nFor: { flora: 13, reptiles: 3, micro: 6, arthropods: 3, sea: 5 } }], guards: 'sitePol2' },
    { id: 'gDicro', x: 22, y: 4, army: [{ u: 'cynognathus', n: 8 }], guards: 'srcDicro' },
    // the Master of the Era in its Lair in the Red Desert: the desert does not change, so it can be fought to the last day
    { id: 'boss', x: 30, y: 14, army: [{ u: 'greatPostosuchus', n: 1 }], guards: 'lair', boss: true }
  ],
  // the fossil bed: Ghost Ranch, where hundreds of Coelophysis were found together (its card comes in session 13f);
  // hidden until the fossils uncover the fossil map; one of `bedSlots` that is free and out of every zone
  bed: { x: 21, y: 21, card: 'ghostRanch' },
  bedSlots: [[21, 21], [8, 18], [26, 11]],
  // two on land (the Polar Forest, the south-west desert), two in the water (the Tethys, the Deep)
  hunterSpawns: [{ x: 37, y: 4 }, { x: 7, y: 22 }, { x: 37, y: 25 }, { x: 2, y: 3 }],
  // the reshuffle (sim/mapgen.js): [x, y] or [x, y, guard x, guard y]; one kind and one guard tier a group
  shuffle: [
    // the first days: the Reeds among 3 spots of the rift near the capital (no guard), the Lake Mud among 3, the wax
    // blueprint and its weak guard among 3 near spots of the desert
    { ids: ['srcReeds'], slots: [[16, 13], [12, 14], [13, 19]] },   // session 13a: [13, 19] for the draft [15, 21], which lay out of the Leader's sight on day 1
    { ids: ['srcMud'], slots: [[12, 19], [11, 17], [16, 20]] },
    { ids: ['bpWax'], slots: [[17, 18, 17, 17], [18, 14, 18, 15], [10, 17, 10, 16]] },
    // the far blueprint among its spots of the east desert
    { ids: ['bpTreh'], slots: [[30, 17, 30, 16], [25, 9, 25, 10], [28, 13, 28, 12]] },
    // settlement sites: the sites of a biome swap with each other (one guard tier), or move among their spots
    { ids: ['siteDeep1'], slots: [[3, 5, 3, 6], [4, 2, 4, 3]] },
    { ids: ['siteDeep2'], slots: [[3, 16, 3, 17], [4, 13, 4, 14]] },
    { ids: ['siteUp1', 'siteUp2'], slots: [[27, 21, 27, 20], [30, 20, 30, 21], [29, 23, 29, 22]] },
    { ids: ['sitePol1', 'sitePol2'], slots: [[20, 2, 21, 2], [33, 4, 33, 5], [27, 3, 27, 4]] },
    { ids: ['siteTeth1', 'siteTeth2'], slots: [[33, 9, 33, 10], [36, 22, 36, 23], [37, 15, 37, 16]] },
    // three waterholes among five spots of the desert (the two by the desert sites stay)
    { ids: ['wh2', 'wh4', 'wh5'], slots: [[27, 15], [29, 8], [18, 22], [25, 12], [26, 16]] },
    // the fossils stay in their biomes, near their first spots
    { ids: ['fos1'], slots: [[31, 2], [25, 2]] },
    { ids: ['fos2'], slots: [[30, 23], [24, 23]] },
    { ids: ['fos3'], slots: [[17, 20], [21, 11]] },
    { ids: ['fos4'], slots: [[34, 21], [33, 24]] },
    { ids: ['fos5'], slots: [[15, 5], [12, 6]] },
    // the Gene Spring and the Coprolite Heap move in the middle desert
    { ids: ['spring1'], slots: [[22, 9], [24, 15]] },
    { ids: ['dwBeetle'], slots: [[20, 17, 20, 18], [24, 16, 24, 17]] }
  ]
};
