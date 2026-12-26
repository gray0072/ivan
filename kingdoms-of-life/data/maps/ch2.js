'use strict';

// Kingdoms of Life — the hand-made map of chapter 2 "Onto Land" (session 11a; spec/chapter2.md › 8). 40 × 28: the sea
// in the west, the land in the east, the Tidal Coast between them from north to south with the capital at the river
// mouth. A river comes down from the north-east, fills the Swamp, runs west through the forest and meets the sea at the
// capital: a road for water armies, a wall for land armies with two fords as gates.
// `legend`: this map's own letters (BIOME_BY_LETTER is chapter 1's): S Shelf Sea, R Great Reef, D Deep Basin, T Tidal
// Coast, V the Swamp, ~ the River (one tile wide, part of "River and Swamp", cost 0.75), F First Forest, U Dry Upland,
// = a ford, # rocks.
// `objects`, `neutrals`, `hunterSpawns`, `capital`: as in data/maps/ch1.js. A blueprint whose molecule is not in
// data/molecules.js yet (the land chemistry comes in session 11c) stays off the map (sim/state.js) — its guard stands.
// Session 11c: the land blueprints are on the map (their molecules exist), and Humus lies in the forest. Session 11e: the
// fossil bed (as chapter 1's: hidden, no guard, out of every zone). Objects never stand on a river or ford tile (tools/map-check.js, with the realm checks).
// Used by sim/state.js (newGame) through MAPS (data/chapters.js) and the tools.

const MAP_CH2 = {
  w: 40, h: 28,
  legend: { S: 'shelf', R: 'greatReef', D: 'deepBasin', T: 'coast', V: 'swamp', '~': 'river', F: 'forest', U: 'upland', '=': 'ford', '#': 'rock' },
  rows: [
    '########################################', //  0
    '#DDDDDDDDDSSSSSSTTTFFFUUUUUUUUUUUUUUUUU#', //  1
    '#DDDDDDDDDSSSSSSTTTFFFUUUUUUUUUUUUUU##U#', //  2
    '#DDDDDDDDDSSSSSSSTTTFFUUU##UUUU~UUUU##U#', //  3
    '#DDDDDDDDDSSSSSSSTTTFFUUUUUUUUU~UUUUUUU#', //  4
    '#DDDDDDDDD##SSSSSTTTFFUUUUUUUUU~UUUUUUU#', //  5
    '#DDDDDDDDDSSSSSSSTTTFFFFFFFUUUU~UUUUUUU#', //  6
    '#DDDDDDDDSSSSSSSSTTTFFFFFFFUUUU~UUUUUUU#', //  7
    '#DDDDDDDSSSSSSSSTTTFFFFFFFFUUU~~UUUUUUU#', //  8
    '#DDDDDDSSSSSSSSSTTTFFFFF#FFUUU~UUUUUUUU#', //  9
    '#DDDDDDSSSSSSSSTTTFFFFFF#FFFFF=FFFFUUUU#', // 10
    '#DDDDDDSSSSSSSTTTFFFFFFFFFFFFF~FFFFUUUU#', // 11
    '#DDDDDDSSSSSSSTTTFFFFFFFFFFFFF~FFFFUUUU#', // 12
    '#DDDDDDSSSSSST~~~~~FFFFFFFFFFF~FFFFUUUU#', // 13
    '#DDDDDDSSSSSSTTTFF~~=~FFFFFFVV~FFFFUUUU#', // 14
    '#SSSSSSSSSSSSTTTFFFFFVVVVVVVVVVVVVFUUUU#', // 15
    '#SSSSSSSSSSSSTTTFFFFFFFFFVVVVVVVVVFUUUU#', // 16
    '#SS##SSSSSSSSTTTFFFFFFFFVVVVVVVVVVVUUUU#', // 17
    '#SSSSRRRRRRRRSTTTFFFFFFFFVVVVVVVVVFUUUU#', // 18
    '#SSSSRRRRRRRRSTTTFFF##FFFVVVVVVVVVFUUUU#', // 19
    '#DDDDRRRRRRRRRSTTTFFFFFFFFFFVVVFFFFUUUU#', // 20
    '#DDDDRRRRRRRRSTTTFFFFFFFFFFFFFFFFFFUUUU#', // 21
    '#DDDDRRRRRRRRSTTTFFFFFFFFFFFFFFFFFFFFFF#', // 22
    '#DDDDRRRRRRRRRSTTTFFFFFFFFFFFFFFFFFFFFF#', // 23
    '#DDDDRRRRRRRRRSTTTFFFFUUUUUUUUUUUUUUUUU#', // 24
    '#DDDDRRRRRRRRRSTTTFFFFUUUUUUUUUUU##UUUU#', // 25
    '#DDDDSSSSSSSSSSTTTFFFFUUUUUUUUUUUUUUUUU#', // 26
    '########################################'  // 27
  ],
  capital: { x: 14, y: 14 },
  objects: [
    // atom sources (spec/chapter2.md › 7.1): C on the reef and in the forest, N at the Upwelling, in the soil and the
    // swamp mud, P from the river silt (unguarded: the day 2 target) and the weathered rock
    { id: 'srcLime', t: 'source', kind: 'limestone', x: 8, y: 20 },
    { id: 'srcUp', t: 'source', kind: 'upwelling', x: 9, y: 10 },
    { id: 'srcSilt', t: 'source', kind: 'riverSilt', x: 15, y: 12 },
    { id: 'srcLitter', t: 'source', kind: 'plantLitter', x: 21, y: 11 },
    { id: 'srcSoil', t: 'source', kind: 'soilBacteria', x: 24, y: 18 },
    { id: 'srcMud', t: 'source', kind: 'swampMud', x: 29, y: 17 },
    { id: 'srcRock', t: 'source', kind: 'weatheredRock', x: 33, y: 6 },
    // blueprints of the land chemistry (session 11c; the water blueprint comes from the mentor with the first land colony)
    { id: 'bpCellulose', t: 'blueprint', mol: 'cellulose', x: 15, y: 17 },
    { id: 'bpUrea', t: 'blueprint', mol: 'urea', x: 19, y: 8 },
    { id: 'bpLignin', t: 'blueprint', mol: 'lignin', x: 25, y: 12 },
    { id: 'bpChloro', t: 'blueprint', mol: 'chlorophyll', x: 11, y: 23 },
    { id: 'bpHaem', t: 'blueprint', mol: 'haem', x: 31, y: 18 },
    { id: 'bpOzone', t: 'blueprint', mol: 'ozone', x: 29, y: 5 },
    // settlement sites: two in every biome (the river and the fords have none)
    { id: 'siteShelf', t: 'site', x: 6, y: 16 },
    { id: 'siteReef', t: 'site', x: 10, y: 22 },
    { id: 'siteDeep1', t: 'site', x: 3, y: 5 },
    { id: 'siteDeep2', t: 'site', x: 2, y: 23 },
    { id: 'siteCoastN', t: 'site', x: 17, y: 4 },
    { id: 'siteCoastS', t: 'site', x: 15, y: 23 },
    { id: 'siteSwamp1', t: 'site', x: 27, y: 16 },
    { id: 'siteSwamp2', t: 'site', x: 32, y: 19 },
    { id: 'siteForest1', t: 'site', x: 22, y: 8 },
    { id: 'siteForest2', t: 'site', x: 23, y: 21 },
    { id: 'siteUpland1', t: 'site', x: 27, y: 3 },
    { id: 'siteUpland2', t: 'site', x: 36, y: 14 },
    { id: 'lair', t: 'lair', x: 4, y: 15 },
    // fossils (their atlas cards come in session 11f), the Gene Spring, Marine Snow in the sea, the tide pool
    { id: 'fos1', t: 'fossil', exp: 60, card: 'fossilEurypterus', x: 11, y: 16 },
    { id: 'fos2', t: 'fossil', exp: 80, card: 'fossilCooksonia', x: 18, y: 10 },
    { id: 'fos3', t: 'fossil', exp: 80, card: 'fossilTiktaalik', x: 26, y: 13 },
    { id: 'fos4', t: 'fossil', exp: 120, card: 'fossilArchaeopteris', x: 25, y: 7 },
    { id: 'fos5', t: 'fossil', exp: 60, card: 'fossilGoniatite', x: 7, y: 3 },
    { id: 'spring1', t: 'spring', stat: 'def', x: 21, y: 22 },
    { id: 'snow1', t: 'snow', C: 10, N: 3, x: 11, y: 11 },
    { id: 'snow2', t: 'snow', C: 15, N: 5, x: 5, y: 9 },
    // session 11c: Humus, the Marine Snow of the land (spec/chapter2.md › 7.1)
    { id: 'hum1', t: 'humus', C: 12, N: 4, x: 18, y: 16 },
    { id: 'hum2', t: 'humus', C: 15, N: 5, x: 27, y: 11 },
    { id: 'tide1', t: 'tidepool', x: 16, y: 8 },
    // carcasses (on land: a stranded giant), the creature dwellings, a pair of whirlpools Deep Basin ↔ the south Shelf
    { id: 'carcass1', t: 'carcass', C: 15, N: 5, P: 2, exp: 70, x: 10, y: 13 },
    { id: 'carcass2', t: 'carcass', C: 15, N: 6, P: 2, exp: 80, x: 20, y: 17 },
    { id: 'carcass3', t: 'carcass', C: 20, N: 8, P: 3, exp: 100, x: 33, y: 13 },
    { id: 'dwLitter', t: 'dwelling', unit: 'springtail', x: 20, y: 6 },
    { id: 'dwShoal', t: 'dwelling', unit: 'cephalaspis', x: 12, y: 3 },
    { id: 'wp1', t: 'whirlpool', pair: 'wp2', x: 2, y: 13 },
    { id: 'wp2', t: 'whirlpool', pair: 'wp1', x: 8, y: 26 },
    // session 11b: the Lookout tree (spec/chapter2.md › 9.3): a land Leader on it sees far over the forest
    { id: 'look1', t: 'lookout', x: 26, y: 20 }
  ],
  // session 11g2 (docs/balance.md › Session 11g2): `nFor` per kingdom (read by sim/state.js stackN) — the land guards of
  // the Forest and the Upland weaker for the Arthropods (all three of their biomes are on land, one Leader for them), the
  // first Swamp guard and the Limestone guard weaker for the Sea Dwellers, the Swamp guard stronger for the Microworld
  // (session 11j: 10 → 16 for the Microworld, with the dearer bacteria and Sugar 35 at the start; docs/balance.md › Session 11j);
  // the Deep Basin's guards stronger for the Microworld since its chytrid can live there (docs/balance.md › The Microworld in the Deep Basin)
  neutrals: [
    // near: weaker than the starting army
    { id: 'gUp', x: 10, y: 10, army: [{ u: 'cephalaspis', n: 8 }], guards: 'srcUp' },
    { id: 'gCell', x: 15, y: 18, army: [{ u: 'springtail', n: 10 }], guards: 'bpCellulose' },
    { id: 'gLitter', x: 21, y: 12, army: [{ u: 'springtail', n: 12 }], guards: 'srcLitter' },
    { id: 'gCoastN', x: 17, y: 5, army: [{ u: 'centipede', n: 6 }], guards: 'siteCoastN' },
    { id: 'gLime', x: 9, y: 20, army: [{ u: 'jellyfish', n: 5, nFor: { sea: 3 } }, { u: 'seaCucumber', n: 3, nFor: { sea: 2 } }], guards: 'srcLime' },
    // the middle: hard for the starting army, easy after two weeks of Nests
    { id: 'gFord1', x: 21, y: 13, army: [{ u: 'centipede', n: 8 }] },
    { id: 'gUrea', x: 19, y: 9, army: [{ u: 'centipede', n: 6 }], guards: 'bpUrea' },
    { id: 'gSoil', x: 24, y: 19, army: [{ u: 'trigonotarbid', n: 6 }], alt: [{ u: 'centipede', n: 12 }], guards: 'srcSoil' },
    { id: 'gForest1', x: 22, y: 7, army: [{ u: 'springtail', n: 14, nFor: { arthropods: 11 } }, { u: 'centipede', n: 4, nFor: { arthropods: 3 } }], guards: 'siteForest1' },
    { id: 'gSwamp1', x: 26, y: 16, army: [{ u: 'bothriolepis', n: 8, nFor: { sea: 6, micro: 16 } }], guards: 'siteSwamp1' },
    { id: 'gReef', x: 10, y: 23, army: [{ u: 'stromatoporoid', n: 3 }], guards: 'siteReef' },
    { id: 'gChloro', x: 11, y: 24, army: [{ u: 'seaLily', n: 3 }, { u: 'seaCucumber', n: 4 }], guards: 'bpChloro' },
    { id: 'gShelf', x: 6, y: 17, army: [{ u: 'climatius', n: 10 }], alt: [{ u: 'cephalaspis', n: 10 }], guards: 'siteShelf' },
    { id: 'gLignin', x: 25, y: 13, army: [{ u: 'trigonotarbid', n: 8 }], alt: [{ u: 'centipede', n: 14 }], guards: 'bpLignin' },
    { id: 'gMud', x: 28, y: 17, army: [{ u: 'bothriolepis', n: 12 }], guards: 'srcMud' },
    { id: 'gShoal', x: 12, y: 4, army: [{ u: 'cephalaspis', n: 10 }], guards: 'dwShoal' },
    { id: 'gLitterDw', x: 20, y: 7, army: [{ u: 'springtail', n: 10 }], guards: 'dwLitter' },
    // far: strong
    { id: 'gDeep1', x: 3, y: 6, army: [{ u: 'stethacanthus', n: 6, nFor: { micro: 11 } }], guards: 'siteDeep1' },
    { id: 'gDeep2', x: 2, y: 24, army: [{ u: 'coccosteus', n: 5, nFor: { micro: 9 } }], alt: [{ u: 'eurypterus', n: 5, nFor: { micro: 9 } }], guards: 'siteDeep2' },
    { id: 'gCoastS', x: 15, y: 24, army: [{ u: 'trigonotarbid', n: 10 }], alt: [{ u: 'centipede', n: 16 }], guards: 'siteCoastS' },
    { id: 'gForest2', x: 23, y: 22, army: [{ u: 'eoarthropleura', n: 12 }], alt: [{ u: 'centipede', n: 14, nFor: { arthropods: 11 } }], guards: 'siteForest2' },
    { id: 'gHaem', x: 31, y: 19, army: [{ u: 'tiktaalik', n: 6 }], alt: [{ u: 'bothriolepis', n: 14 }], guards: 'bpHaem' },
    { id: 'gSwamp2', x: 33, y: 19, army: [{ u: 'eurypterus', n: 4 }], alt: [{ u: 'coccosteus', n: 5 }], guards: 'siteSwamp2' },
    { id: 'gFord2', x: 29, y: 10, army: [{ u: 'gondwanascorpio', n: 8 }], alt: [{ u: 'centipede', n: 16 }] },
    { id: 'gRock', x: 33, y: 7, army: [{ u: 'gondwanascorpio', n: 10 }], alt: [{ u: 'centipede', n: 20 }], guards: 'srcRock' },
    { id: 'gOzone', x: 29, y: 6, army: [{ u: 'prototaxites', n: 1 }], alt: [{ u: 'trigonotarbid', n: 12 }], guards: 'bpOzone' },
    { id: 'gUpland1', x: 27, y: 4, army: [{ u: 'centipede', n: 16, nFor: { arthropods: 13 } }], guards: 'siteUpland1' },
    { id: 'gUpland2', x: 36, y: 15, army: [{ u: 'prototaxites', n: 2 }], alt: [{ u: 'gondwanascorpio', n: 14 }], guards: 'siteUpland2' },
    { id: 'boss', x: 3, y: 16, army: [{ u: 'greatDunkleosteus', n: 1 }], guards: 'lair', boss: true }
  ],
  // session 11e: the fossil bed, the Rhynie hot spring (spec/chapter2.md › 8.2) in the Dry Upland, hidden until the
  // fossils (fos1–fos5) uncover the fossil map that leads here; as chapter 1's: no guard, out of every zone
  bed: { x: 36, y: 8, card: 'rhynie' },
  // two in the water (the hunters of the sea), two on land
  hunterSpawns: [{ x: 2, y: 2 }, { x: 37, y: 24 }, { x: 12, y: 26 }, { x: 38, y: 1 }]
};
