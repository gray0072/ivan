'use strict';

// Kingdoms of Life — the hand-made map of chapter 1 "First Seas" (spec/adventure.md › Map, spec/world.md › Biomes of
// chapter 1). `rows`: one letter per tile (BIOMES[…].letter in data/biomes.js: W Warm Shallows, R Ancient Reef,
// E Equatorial Sea, M Muddy Floor, C Cold Sea, D Depths, B Black Smokers, # rocks — the impassable rim and islands).
// The layout tells the chapter's story: the capital in the rich but doomed Warm Shallows (west) with the Ancient
// Reef beside it; the Cold Sea (north), the Muddy Floor (south) and the Depths (east, with the Black Smokers inside)
// are poorer but survive the glaciation; the Equatorial Sea is far away in the south-east, past the Depths, with the
// Lair of the Master of the Era. Guards grow stronger away from the start.
// `objects`: { id, t, x, y, … } (spec/code.md › Map objects; a source names its kind in SOURCE_KINDS, data/objects.js).
// `neutrals`: guards { id, x, y, army: [{ u, n }], alt, guards: objectId } — `n` is for Medium (× DIFFICULTY.neutral);
// `alt` replaces the army when its creatures belong to the player's kingdom. A guard stands next to what it guards:
// the tiles around a neutral are its zone, a Leader's move ends on entering it.
// `hunterSpawns`: where the hunters of CHAPTERS[1].hunters start (they come out from HUNTER_START_WEEK).
// `bed` (session 10d): the hidden fossil bed, the Grail of HMM3 (sim/fossils.js): no object until FOSSIL_MAP_SHOW
// fossils are studied, so it must stay a free tile of water, out of every neutral's zone, that a path reaches without the
// far guards (tools/map-check.js). `capital`: the capital and the Leader's start. Checked by tools/map-check.js (it prints the map as ASCII).

const MAP_CH1 = {
  w: 32, h: 24,
  rows: [
    '################################', //  0
    '#CCCCCCCCCCCCCCCCCCCDDDDDDDDDDD#', //  1
    '#CCCCCCC##CCCCCCCCCCDDDDDDDDDDD#', //  2
    '#CCCCCCCC#CCCCCCCCCDDDDDDDDDDDD#', //  3
    '#CCCCCCCCCCCCCCCCCDDDDDDDDDDDDD#', //  4
    '#CCCCCCCCCCCCCCCCDDDDDDD##DDDDD#', //  5
    '#WWWWWWWCCRRCCCDDDDDDBBBBDDDDDD#', //  6
    '#WWWWWWWWRRRRCCDDDDDDBBBBBDDDDD#', //  7
    '#WWWWWWWWRRRRRDDDDDDDBBB#BDDDDD#', //  8
    '#WWW##WWWRRRRRDDDDDDDBBBBDDDDDD#', //  9
    '#WWWWWWWWWRRRRDDDDDDDDBBDDDDDDD#', // 10
    '#WWWWWWWWWRRRRRDDDDDDDDDDDDDDDD#', // 11
    '#WWWWWWWWRRRRRDDDD###DDDDDDDDDD#', // 12
    '#WWWWWWWWWRRRDDDDD##DDDDDDDDDDD#', // 13
    '#WWWWWWWWRRRRDDDDDDDDDDDDDDDDDD#', // 14
    '#WWWWWWMMMRRMMDDDDDDDDDDDDDDDDD#', // 15
    '#MMMMMMMMMMMMMMMDDDD##DDDDDEEEE#', // 16
    '#MMMMMMMMMMMMMMMMDD###DDDEEEEEE#', // 17
    '#MMMM##MMMMMMMMMMM####DDEEEEEEE#', // 18
    '#MMMMMMMMMMMMMMMMM####DEEEEEEEE#', // 19
    '#MMMMMMMMMMMMMMMMM###DDEEEEEEEE#', // 20
    '#MMMMMMMMMMMMMMMM####DEEEEEEEEE#', // 21
    '#MMMMMMMMMMMMMMM#####DEEEEEEEEE#', // 22
    '################################'  // 23
  ],
  capital: { x: 4, y: 11 },
  objects: [
    // atom sources: C near the start, N at the Upwelling and on the mud, P in the Depths
    { id: 'srcLime', t: 'source', kind: 'limestone', x: 11, y: 9 },
    { id: 'srcVent', t: 'source', kind: 'co2vent', x: 14, y: 3 },
    { id: 'srcUp', t: 'source', kind: 'upwelling', x: 14, y: 6 },
    { id: 'srcNitro', t: 'source', kind: 'nitroBacteria', x: 6, y: 19 },
    { id: 'srcPhos', t: 'source', kind: 'phosphorite', x: 21, y: 13 },
    // blueprints: glycine close to the capital, the DNA link guarded, artifacts spread out
    { id: 'bpGlycine', t: 'blueprint', mol: 'glycine', x: 6, y: 13 },
    { id: 'bpFormic', t: 'blueprint', mol: 'formicAcid', x: 2, y: 7 },
    { id: 'bpDna', t: 'blueprint', mol: 'nucleotide', x: 13, y: 17 },
    { id: 'bpChitin', t: 'blueprint', mol: 'chitin', x: 3, y: 4 },
    { id: 'bpVitA', t: 'blueprint', mol: 'vitaminA', x: 12, y: 13 },
    { id: 'bpAmmonia', t: 'blueprint', mol: 'ammonia', x: 15, y: 22 },
    { id: 'bpAdren', t: 'blueprint', mol: 'adrenaline', x: 3, y: 21 },
    { id: 'bpH2s', t: 'blueprint', mol: 'h2s', x: 23, y: 8 },
    { id: 'bpCreatine', t: 'blueprint', mol: 'creatine', x: 26, y: 3 },
    { id: 'bpPeroxide', t: 'blueprint', mol: 'peroxide', x: 28, y: 13 },
    // Marine Snow, fossils, the Gene Spring
    { id: 'snow1', t: 'snow', C: 10, N: 3, x: 7, y: 9 },
    { id: 'snow2', t: 'snow', C: 12, N: 4, x: 10, y: 21 },
    { id: 'snow3', t: 'snow', C: 15, N: 5, x: 17, y: 9 },
    { id: 'snow4', t: 'snow', C: 20, N: 6, x: 27, y: 5 },
    { id: 'fos1', t: 'fossil', exp: 60, card: 'fossilTrilobite', x: 2, y: 14 },
    { id: 'fos2', t: 'fossil', exp: 80, card: 'fossilGraptolite', x: 18, y: 2 },
    { id: 'fos3', t: 'fossil', exp: 80, card: 'fossilHallucigenia', x: 12, y: 21 },
    { id: 'fos4', t: 'fossil', exp: 120, card: 'fossilAnomalocaris', x: 29, y: 9 },
    // session 10d: a fifth fossil on the way to the DNA link, so the fossil map's FOSSIL_MAP_SHOW come by mid-chapter
    { id: 'fos5', t: 'fossil', exp: 60, card: 'fossilOrthoceras', x: 9, y: 15 },
    { id: 'spring1', t: 'spring', stat: 'att', x: 17, y: 15 },
    // a current from the shallows' north edge to the Depths in the north-east; a pair of whirlpools mud ↔ south-east Depths
    { id: 'cur1', t: 'current', x: 8, y: 6, to: { x: 20, y: 3 } },
    { id: 'wp1', t: 'whirlpool', pair: 'wp2', x: 2, y: 17 },
    { id: 'wp2', t: 'whirlpool', pair: 'wp1', x: 26, y: 15 },
    // settlement sites: 1–2 in every biome
    { id: 'siteShallows', t: 'site', x: 3, y: 7 },
    { id: 'siteReef', t: 'site', x: 12, y: 10 },
    { id: 'siteCold1', t: 'site', x: 10, y: 1 },
    { id: 'siteCold2', t: 'site', x: 17, y: 4 },
    { id: 'siteMud1', t: 'site', x: 9, y: 17 },
    { id: 'siteMud2', t: 'site', x: 14, y: 20 },
    { id: 'siteDepths1', t: 'site', x: 19, y: 7 },
    { id: 'siteDepths2', t: 'site', x: 27, y: 10 },
    { id: 'siteSmokers', t: 'site', x: 24, y: 6 },
    { id: 'siteEquator1', t: 'site', x: 24, y: 18 },
    { id: 'siteEquator2', t: 'site', x: 29, y: 16 },
    { id: 'lair', t: 'lair', x: 28, y: 20 },
    // session 8a, more of HMM3: Sunken Carcasses (atoms for the colony or experience for the Leader), the Jellyfish
    // Polyps (a creature dwelling in the Cold Sea: jellyfish tolerate the cold), a Tide Pool by the rocks of the shallows
    { id: 'carcass1', t: 'carcass', C: 15, N: 5, P: 2, exp: 70, x: 7, y: 14 },
    { id: 'carcass2', t: 'carcass', C: 15, N: 6, P: 2, exp: 80, x: 4, y: 18 },
    { id: 'carcass3', t: 'carcass', C: 20, N: 8, P: 3, exp: 100, x: 16, y: 11 },
    { id: 'polyps1', t: 'dwelling', unit: 'jellyfish', x: 5, y: 1 },
    { id: 'tide1', t: 'tidepool', x: 3, y: 9 },
    // session 10f: a Radiolarian Swarm (a dwelling of single cells with glass skeletons) in the north-west corner of the
    // Cold Sea (radiolarians tolerate the cold), off the hunters' ways and the main routes
    { id: 'swarm1', t: 'dwelling', unit: 'radiolarian', x: 1, y: 1 }
  ],
  neutrals: [
    // near the start: clearly weaker than the starting army of either kingdom (tools/battle-check.js; gLime is the
    // tutorial's first battle)
    { id: 'gLime', x: 10, y: 9, army: [{ u: 'jellyfish', n: 5 }], guards: 'srcLime' },
    { id: 'gUp', x: 14, y: 7, army: [{ u: 'hallucigenia', n: 10 }], guards: 'srcUp' },
    { id: 'gCold1', x: 11, y: 2, army: [{ u: 'hallucigenia', n: 10 }], guards: 'siteCold1' },
    { id: 'gChitin', x: 4, y: 4, army: [{ u: 'jellyfish', n: 4 }, { u: 'seaCucumber', n: 3 }], guards: 'bpChitin' },
    { id: 'gMud2', x: 15, y: 19, army: [{ u: 'bacteriophage', n: 15 }], guards: 'siteMud2' },
    { id: 'gAdren', x: 4, y: 21, army: [{ u: 'hallucigenia', n: 12 }], guards: 'bpAdren' },
    // the middle: a hard fight for the starting army, easy once the Nests have grown
    // (gNitro 6 → 7 in session 10b: split into 2 stacks since 9b, 6 Wiwaxia were a sure but costly win for the Sea
    // Dwellers' start army on day 8–10, half of it lost; 7 make it wait for the Nests, as on Hard)
    { id: 'gNitro', x: 7, y: 19, army: [{ u: 'wiwaxia', n: 7 }], guards: 'srcNitro' },
    { id: 'gVitA', x: 11, y: 13, army: [{ u: 'wiwaxia', n: 5 }, { u: 'seaCucumber', n: 4 }], guards: 'bpVitA' },
    { id: 'gReef', x: 13, y: 10, army: [{ u: 'stromatoporoid', n: 3 }], guards: 'siteReef' },
    { id: 'gCold2', x: 17, y: 3, army: [{ u: 'jellyfish', n: 8 }], guards: 'siteCold2' },
    { id: 'gMud1', x: 9, y: 18, army: [{ u: 'wiwaxia', n: 8 }], guards: 'siteMud1' },
    { id: 'gDna', x: 13, y: 16, army: [{ u: 'stromatoporoid', n: 2 }], guards: 'bpDna' },
    { id: 'gPolyps', x: 6, y: 1, army: [{ u: 'jellyfish', n: 8 }], guards: 'polyps1' },
    // session 10f: foraminifera in chalk shells and radiolarians that shoot guard the Radiolarian Swarm
    { id: 'gSwarm', x: 2, y: 1, army: [{ u: 'foraminifer', n: 7 }, { u: 'radiolarian', n: 6 }], guards: 'swarm1' },
    // farther: stronger
    { id: 'gPhos', x: 21, y: 14, army: [{ u: 'seaScorpion', n: 8 }], alt: [{ u: 'arandaspis', n: 8 }], guards: 'srcPhos' },
    { id: 'gDepths1', x: 18, y: 8, army: [{ u: 'seaScorpion', n: 6 }], alt: [{ u: 'arandaspis', n: 5 }], guards: 'siteDepths1' },
    { id: 'gH2s', x: 22, y: 8, army: [{ u: 'wiwaxia', n: 18 }], guards: 'bpH2s' },
    { id: 'gSmokers', x: 25, y: 7, army: [{ u: 'chasmataspis', n: 15 }], alt: [{ u: 'urchin', n: 15 }], guards: 'siteSmokers' },
    { id: 'gPeroxide', x: 28, y: 12, army: [{ u: 'jellyfish', n: 25 }], guards: 'bpPeroxide' },
    { id: 'gCreatine', x: 25, y: 3, army: [{ u: 'seaScorpion', n: 10 }], alt: [{ u: 'astraspis', n: 9 }], guards: 'bpCreatine' },
    { id: 'gDepths2', x: 27, y: 11, army: [{ u: 'orthoceras', n: 4 }], alt: [{ u: 'anomalocaris', n: 4 }], guards: 'siteDepths2' },
    // the Equatorial Sea: the strongest
    { id: 'gEq1', x: 25, y: 18, army: [{ u: 'anomalocaris', n: 6 }], alt: [{ u: 'orthoceras', n: 6 }], guards: 'siteEquator1' },
    { id: 'gEq2', x: 29, y: 17, army: [{ u: 'pentecopterus', n: 3 }], alt: [{ u: 'endoceras', n: 3 }], guards: 'siteEquator2' },
    { id: 'boss', x: 27, y: 20, army: [{ u: 'greatAnomalocaris', n: 1 }], guards: 'lair', boss: true }
  ],
  // session 10d: the fossil bed at the foot of the Ancient Reef, on the mud that buried the animals (like the Burgess
  // Shale at the foot of its reef cliff); the fossils (fos1–fos4) uncover the fossil map that leads here
  bed: { x: 11, y: 16, card: 'fossilBed' },
  hunterSpawns: [{ x: 19, y: 16 }, { x: 29, y: 3 }, { x: 8, y: 22 }, { x: 15, y: 1 }]
};
