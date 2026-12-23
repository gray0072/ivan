'use strict';

// Kingdoms of Life — the colony buildings (spec/adventure.md › Capital, › Settlements). `levels` holds the price of each
// level (Sugar + C: the energy of building and a carbon frame); `opens` says what makes the building available: the
// molecule assembled from its blueprint (`mol`), a Colony Centre level (`centre`), an atom source of a kind
// owned (`source`, session 8a), or there from the start (`start`). `settlement: true` buildings can stand in a settlement
// too (a process that fits its biome, Nests 1–2 with half the growth, the Shell Wall); `onlySettlement: true` only there.
// `process` links a building to data/processes.js; `tier` a Nest to its creatures. Prices are a draft.
// Names and texts are English, shown through tr(). Used by sim/colony.js (session 2), the colony screen and the cards.

const BUILDINGS = {
  centre: { name: 'Colony Centre', levels: [{ sugar: 0, C: 0 }, { sugar: 15, C: 100 }, { sugar: 40, C: 240 }], opens: { start: true },
    text: '+{c} C a day from the water. Other buildings cannot be of a higher level.' },
  garden: { name: 'Algae Garden', process: 'photosynthesis', settlement: true, levels: [{ sugar: 5, C: 30 }, { sugar: 15, C: 80 }, { sugar: 30, C: 150 }], opens: { mol: 'glucose' },
    text: 'Photosynthesis: {n} Sugar a day. Only where there is light.' },
  ventBacteria: { name: 'Vent Bacteria', process: 'chemosynthesis', settlement: true, onlySettlement: true, levels: [{ sugar: 5, C: 30 }, { sugar: 15, C: 80 }, { sugar: 30, C: 150 }], opens: { mol: 'h2s' },
    text: 'Chemosynthesis: {n} Sugar a day without light. Only at the Black Smokers.' },
  protein: { name: 'Protein Factory', process: 'proteinSynthesis', town: true, levels: [{ sugar: 10, C: 30 }, { sugar: 20, C: 80 }, { sugar: 35, C: 150 }], opens: { mol: 'glycine' },
    text: 'Protein synthesis: {n} Protein a day.' },
  genes: { name: 'Gene Vault', process: 'dnaSynthesis', levels: [{ sugar: 15, C: 50 }, { sugar: 25, C: 100 }, { sugar: 40, C: 180 }], opens: { mol: 'nucleotide' },
    text: 'DNA synthesis: {n} DNA a day.' },
  nest1: { name: 'Level 1 Nest', tier: 1, settlement: true, levels: [{ sugar: 0, C: 0 }], opens: { start: true }, text: 'Hires level 1 creatures; they grow every week.' },
  nest2: { name: 'Level 2 Nest', tier: 2, settlement: true, levels: [{ sugar: 0, C: 0 }], opens: { start: true }, text: 'Hires level 2 creatures; they grow every week.' },
  nest3: { name: 'Level 3 Nest', tier: 3, town: true, levels: [{ sugar: 15, C: 60 }], opens: { centre: 1 }, text: 'Hires level 3 creatures; they grow every week.' },
  nest4: { name: 'Level 4 Nest', tier: 4, levels: [{ sugar: 30, C: 120 }], opens: { centre: 2 }, text: 'Hires level 4 creatures; they grow every week.' },
  nest5: { name: 'Level 5 Nest', tier: 5, levels: [{ sugar: 50, C: 200 }], opens: { centre: 3 }, text: 'Hires level 5 creatures; they grow every week.' },
  exchange: { name: 'Metabolism Exchange', levels: [{ sugar: 15, C: 80 }], opens: { centre: 2 }, text: 'Trades atoms and molecules at a worse rate.' },
  incubator: { name: 'Leader Incubator', levels: [{ sugar: 20, C: 120 }], opens: { centre: 2 }, text: 'Hatches a second Leader.' },
  // session 8a, the Fort of HMM3: a wall of shells (calcium carbonate, like the Limestone Rock) round a settlement —
  // hunters raid settlements, never the capital, so only a settlement builds it; it opens with a Limestone Rock owned
  wall: { name: 'Shell Wall', settlement: true, onlySettlement: true, levels: [{ sugar: 10, C: 50 }], opens: { source: 'limestone' },
    text: 'When a hunter attacks, the creatures here get +{n} Defence.' },
  // session 12d, a second town (spec/chapter3.md › 9.4, decision 12; HMM3's several towns): built in one settlement, it
  // makes it a town — its Nests 1–3 with full growth, the Protein Factory (`town: true`), hiring there; the capital stays
  // the only place of Nests 4–5 and the Incubator. `capitalCentre`: the capital's Colony Centre level it needs;
  // `fromChapter`: no spot for it in an earlier chapter (chapters 1–2 stay as they were)
  townHall: { name: 'Town Hall', settlement: true, onlySettlement: true, fromChapter: 3, levels: [{ sugar: 30, C: 80 }], opens: { capitalCentre: 2 },
    text: 'Makes this settlement a town: Nests 1–3 that grow as fast as the capital\'s, and the Protein Factory.' },
  // session 11c, chapter 2 (spec/chapter2.md › 7.2–7.3): plants on land and the water they need. `freeLevels`: a
  // settlement raises it without a Colony Centre (the capital still needs the Centre's level); `levelOpens` /
  // `levelNames` / `levelText`: a level that opens with its own molecule and has its own name (the Meadow's level 3 is the
  // Archaeopteris Grove, opened by the lignin link); `land`: only in a land colony (sim/colony.js isLandColony)
  meadow: { name: 'Plant Meadow', process: 'landPhotosynthesis', settlement: true, freeLevels: true,
    levels: [{ sugar: 10, C: 40 }, { sugar: 20, C: 90 }, { sugar: 35, C: 160 }, { sugar: 45, C: 200 }, { sugar: 40, C: 100 }], opens: { mol: 'cellulose' },
    // (session 12c, chapter 3: level 4, the Seed Meadow, opens with starch — a level whose molecule is not of the
    // chapter's book does not exist there: chapter 2's Meadow still tops at the Grove, sim/colony.js topLevel)
    // (session 13c, chapter 4: level 5, the Cycad Garden, opens with wax: a quarter Water a Sugar, the dry colony's Meadow)
    levelOpens: { 3: { mol: 'lignin' }, 4: { mol: 'starch' }, 5: { mol: 'wax' } }, levelNames: { 3: 'Archaeopteris Grove', 4: 'Seed Meadow', 5: 'Cycad Garden' },
    levelText: { 3: 'The first trees: {n} Sugar a day, 1 Water each, twice the oxygen and +{c} C a day from their litter.',
      4: 'Seed plants: {n} Sugar a day, half a Water each (seeds do not need wet ground), twice the oxygen, +{c} C a day from their litter.',
      5: 'Cycads with waxy leaves: {n} Sugar a day, a quarter Water each (the wax keeps the water in), twice the oxygen, +{c} C a day from their litter.' },
    text: 'Photosynthesis on land: {n} Sugar a day, 1 Water each. Only where there is light.' },
  // session 12c, chapter 3 (spec/chapter3.md › 7.3, decision 7): the Peat Bog buries carbon from the stock each day
  // (PEAT_C by level) and raises planet O₂ (O2_PER_BURIED a C); only in a colony in the wet Coal Swamp (`biome`); after
  // pulse 1 it becomes a Coal Seam (sim/air.js). It can be paused on its card.
  peatBog: { name: 'Peat Bog', settlement: true, freeLevels: true, biome: 'coalSwamp', levels: [{ sugar: 10, C: 40 }, { sugar: 20, C: 80 }], opens: { mol: 'coal' },
    text: 'Buries {n} C a day in the swamp water: +{o} % oxygen a week.' },
  roots: { name: 'Roots', settlement: true, land: true, freeLevels: true, levels: [{ sugar: 5, C: 30 }, { sugar: 15, C: 70 }], opens: { mol: 'water' },
    text: '+{n} Water a day: roots take water from the ground for the plants.' }
};
