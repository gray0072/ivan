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
// `alt` replaces the army when its creatures belong to the player's kingdom; a stack's `nFor: { kingdom: n }` (session
// 10g) is its count for that kingdom instead of `n` (sim/state.js stackN). A guard stands next to what it guards:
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
    // Dwellers' start army on day 8–10, half of it lost; 7 make it wait for the Nests, as on Hard; session 10g: 5 for
    // the Sea Dwellers and the Microworld, whose protein waits for this nitrogen, docs/balance.md › Session 10g)
    { id: 'gNitro', x: 7, y: 19, army: [{ u: 'wiwaxia', n: 7, nFor: { sea: 5, micro: 5 } }], guards: 'srcNitro' },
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
    // (session 10g: 12 chasmataspis for the Sea Dwellers, whose one settler of the vents, the starfish, comes from one
    // Nest; 13 for the Microworld, which loses a third of its army at the depths guard just before)
    { id: 'gSmokers', x: 25, y: 7, army: [{ u: 'chasmataspis', n: 15, nFor: { sea: 12, micro: 13 } }], alt: [{ u: 'urchin', n: 15 }], guards: 'siteSmokers' },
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
  hunterSpawns: [{ x: 19, y: 16 }, { x: 29, y: 3 }, { x: 8, y: 22 }, { x: 15, y: 1 }],
  // session 10e: the reshuffle (sim/mapgen.js). Each game deals the things of a group (an object and the neutral that
  // guards it; ids and armies unchanged) to as many of its slots, [x, y] or [x, y, guard x, guard y], by the seed. The
  // objects and neutrals above are one of the layouts (the fixed one, `fixedMap`). A group keeps one kind and one guard
  // tier: a source stays in a biome it can be in, the first days' needs (the Limestone Rock, the glycine blueprint, the
  // Upwelling, the CO₂ Vent) stay in the near ring, a site in its biome, the finds in their zone. No tile is in two
  // groups (tools/map-check.js). Fixed: the capital, the currents, the whirlpools, the Lair and its boss.
  shuffle: [
    // atom sources
    { ids: ['srcLime'], slots: [[11, 9, 10, 9], [9, 12, 8, 12], [11, 7, 11, 8]] },
    { ids: ['srcUp'], slots: [[14, 6, 14, 7], [13, 4, 13, 5]] },
    { ids: ['srcVent'], slots: [[14, 3], [15, 5], [13, 2]] },
    { ids: ['srcPhos'], slots: [[21, 13, 21, 14], [24, 11, 24, 12]] },
    // blueprints: glycine near the capital; the guarded ones swap among the slots of their guards' tier
    { ids: ['bpGlycine'], slots: [[6, 13], [3, 13], [7, 10]] },
    { ids: ['bpChitin', 'bpAdren'], slots: [[3, 4, 4, 4], [6, 4, 6, 5], [3, 21, 4, 21], [2, 20, 2, 19]] },
    // (the DNA link not nearer the hunters of the Depths than the fixed map has it: evolution-check's careful player)
    { ids: ['bpDna', 'bpVitA'], slots: [[13, 17, 13, 16], [12, 13, 11, 13]] },
    { ids: ['bpH2s', 'bpCreatine', 'bpPeroxide'], slots: [[23, 8, 22, 8], [26, 3, 25, 3], [28, 13, 28, 12], [23, 15, 23, 14], [22, 4, 22, 5]] },
    // settlement sites: a few spots in their biome, the guard's tier kept. Not moved (the bot, 24 seeds: the good
    // player won far less often with them moved): the Reef's site (its guard on the way east), the Cold Sea's second, the
    // Muddy Floor's first, and the Nitrogen Bacteria
    { ids: ['siteShallows'], slots: [[3, 7], [5, 14], [6, 7]] },
    { ids: ['siteCold1'], slots: [[10, 1, 11, 2], [10, 4, 11, 4]] },
    { ids: ['siteMud2'], slots: [[14, 20, 15, 19], [12, 22, 12, 21]] },
    { ids: ['siteDepths1'], slots: [[19, 7, 18, 8], [16, 7, 17, 7]] },
    { ids: ['siteDepths2'], slots: [[27, 10, 27, 11], [29, 7, 28, 7]] },
    { ids: ['siteSmokers'], slots: [[24, 6, 25, 7], [22, 10, 21, 10]] },
    { ids: ['siteEquator1', 'siteEquator2'], slots: [[24, 18, 25, 18], [29, 16, 29, 17], [24, 21, 25, 21]] },
    // the Tide Pool by the rocks of the shallows, the Jellyfish Polyps in the Cold Sea
    { ids: ['tide1'], slots: [[3, 9], [6, 10], [1, 13]] },
    { ids: ['polyps1'], slots: [[5, 1, 6, 1], [3, 2, 4, 2], [7, 3, 7, 2]] },
    // session 10f's Radiolarian Swarm: in the north-west corner of the Cold Sea, one of 2 spots
    { ids: ['swarm1'], slots: [[1, 1, 2, 1], [1, 4, 1, 3]] },
    // the fossils that uncover the fossil map stay near the capital and the ways out (fos1, fos5 by the capital, fos2
    // on the way to the Cold Sea's east, fos3 on the mud), as on the fixed map, so the third star stays near
    { ids: ['fos1', 'fos5'], slots: [[2, 14], [9, 15], [7, 14], [6, 16]] },
    { ids: ['fos3'], slots: [[11, 21], [5, 22]] },
    { ids: ['fos2'], slots: [[19, 1], [16, 9]] },
    // the other finds of each zone (Marine Snow, Sunken Carcasses, the Gene Spring, the free blueprints) mix
    { ids: ['snow1', 'snow2', 'carcass1', 'carcass2', 'bpFormic'], slots: [[7, 9], [2, 7], [1, 6], [8, 16], [4, 18], [3, 16], [1, 10]] },
    { ids: ['snow3', 'carcass3', 'spring1', 'bpAmmonia'], slots: [[16, 11], [17, 15], [15, 22], [16, 14], [15, 16], [17, 12]] },
    { ids: ['snow4', 'fos4'], slots: [[27, 5], [29, 9], [26, 13], [20, 1], [29, 4]] }
  ],
  // the fossil bed: one of these that is free and out of every guard's zone (on the mud, at the foot of the reef)
  bedSlots: [[11, 16], [7, 17], [13, 19], [5, 17]]
};
