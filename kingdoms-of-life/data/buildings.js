'use strict';

// Kingdoms of Life — the colony buildings (spec/adventure.md › Capital, › Settlements). `levels` holds the price of each
// level (Sugar + C: the energy of building and a carbon frame); `opens` says what makes the building available: the
// molecule assembled from its blueprint (`mol`), a Colony Centre level (`centre`), or there from the start (`start`).
// `settlement: true` buildings can stand in a settlement too (a process that fits its biome, Nests 1–2 with half the
// growth). `process` links a building to data/processes.js; `tier` a Nest to its creatures. Prices are a draft.
// Names and texts are English, shown through tr(). Used by sim/colony.js (session 2), the colony screen and the cards.

const BUILDINGS = {
  centre: { name: 'Colony Centre', levels: [{ sugar: 0, C: 0 }, { sugar: 30, C: 60 }, { sugar: 60, C: 120 }], opens: { start: true },
    text: '+{c} C a day from the water. Other buildings cannot be of a higher level.' },
  garden: { name: 'Algae Garden', process: 'photosynthesis', settlement: true, levels: [{ sugar: 10, C: 20 }, { sugar: 20, C: 40 }, { sugar: 35, C: 70 }], opens: { mol: 'glucose' },
    text: 'Photosynthesis: {n} Sugar a day. Only where there is light.' },
  ventBacteria: { name: 'Vent Bacteria', process: 'chemosynthesis', settlement: true, onlySettlement: true, levels: [{ sugar: 10, C: 20 }, { sugar: 20, C: 40 }, { sugar: 35, C: 70 }], opens: { mol: 'h2s' },
    text: 'Chemosynthesis: {n} Sugar a day without light. Only at the Black Smokers.' },
  protein: { name: 'Protein Factory', process: 'proteinSynthesis', levels: [{ sugar: 15, C: 25 }, { sugar: 25, C: 50 }, { sugar: 40, C: 80 }], opens: { mol: 'glycine' },
    text: 'Protein synthesis: {n} Protein a day.' },
  genes: { name: 'Gene Vault', process: 'dnaSynthesis', levels: [{ sugar: 20, C: 40 }, { sugar: 35, C: 70 }, { sugar: 50, C: 100 }], opens: { mol: 'nucleotide' },
    text: 'DNA synthesis: {n} DNA a day.' },
  nest1: { name: 'Level 1 Nest', tier: 1, settlement: true, levels: [{ sugar: 0, C: 0 }], opens: { start: true }, text: 'Hires level 1 creatures; they grow every week.' },
  nest2: { name: 'Level 2 Nest', tier: 2, settlement: true, levels: [{ sugar: 0, C: 0 }], opens: { start: true }, text: 'Hires level 2 creatures; they grow every week.' },
  nest3: { name: 'Level 3 Nest', tier: 3, levels: [{ sugar: 20, C: 30 }], opens: { centre: 1 }, text: 'Hires level 3 creatures; they grow every week.' },
  nest4: { name: 'Level 4 Nest', tier: 4, levels: [{ sugar: 40, C: 60 }], opens: { centre: 2 }, text: 'Hires level 4 creatures; they grow every week.' },
  nest5: { name: 'Level 5 Nest', tier: 5, levels: [{ sugar: 70, C: 100 }], opens: { centre: 3 }, text: 'Hires level 5 creatures; they grow every week.' },
  exchange: { name: 'Metabolism Exchange', levels: [{ sugar: 20, C: 40 }], opens: { centre: 2 }, text: 'Trades atoms and molecules at a worse rate.' },
  incubator: { name: 'Leader Incubator', levels: [{ sugar: 40, C: 60 }], opens: { centre: 2 }, text: 'Hatches a second Leader.' }
};
