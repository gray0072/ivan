'use strict';

// Kingdoms of Life — the colony processes: real reactions that turn atoms into the molecules of life (spec/life.md ›
// Floor 2). A process runs in its building once a day as far as the atoms and the building's capacity (`perLevel`,
// molecules a day at levels 1–3) allow. `from` is the atoms of one molecule — the real proportions of its formula
// (tools/data-check.js checks them against data/molecules.js `recipeOf`). `light`: needs a biome with light;
// `biome`: only there; `o2`: each molecule made adds O2_PER_SUGAR to the planet. `equation` is the real reaction (the
// Advanced science mode), `words` the Basic mode's picture in words. Used by sim/processes.js (session 2) and the
// colony screen's flow diagram.

const PROCESSES = {
  photosynthesis: { name: 'Photosynthesis', building: 'garden', makes: 'sugar', from: { C: 6 }, perLevel: [4, 8, 12], light: true, o2: true, realm: 'water', recipeOf: 'glucose',
    equation: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', words: 'Light + carbon dioxide + water → sugar + oxygen' },
  // session 11c (spec/chapter2.md › 7.2–7.3): the same reaction on land, where water is not free: `water` per sugar
  // (a land colony's Water a day caps it), `o2Mult` and `litterC` by level (the Archaeopteris Grove)
  // (session 12c: level 4, the Seed Meadow of chapter 3 — 14 Sugar a day, half a Water each: `water` may be by level)
  landPhotosynthesis: { name: 'Photosynthesis on land', building: 'meadow', makes: 'sugar', from: { C: 6 }, perLevel: [4, 8, 12, 14, 16], light: true, o2: true, realm: 'land',
    water: [1, 1, 1, 0.5, 0.25], o2Mult: [1, 1, 2, 2, 2], litterC: [0, 0, 5, 5, 5], recipeOf: 'glucose',
    equation: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', words: 'Light + carbon dioxide + water from the roots → sugar + oxygen' },
  chemosynthesis: { name: 'Chemosynthesis', building: 'ventBacteria', makes: 'sugar', from: { C: 6 }, perLevel: [4, 8, 12], biome: 'smokers', o2: false, recipeOf: 'glucose',
    equation: '6CO₂ + 24H₂S + 6O₂ → C₆H₁₂O₆ + 24S + 18H₂O', words: 'Hydrogen sulfide + carbon dioxide → sugar, without light' },
  proteinSynthesis: { name: 'Protein synthesis', building: 'protein', makes: 'protein', from: { C: 2, N: 1 }, perLevel: [4, 8, 12], o2: false, recipeOf: 'glycine',
    equation: 'amino acids → a protein chain', words: 'Carbon + nitrogen → protein' },
  dnaSynthesis: { name: 'DNA synthesis', building: 'genes', makes: 'dna', from: { C: 10, N: 5, P: 1 }, perLevel: [1, 2, 3], o2: false, recipeOf: 'nucleotide',
    equation: 'sugar + phosphate + base → a DNA link', words: 'Carbon + nitrogen + phosphorus → DNA' }
};
