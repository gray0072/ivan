'use strict';

// Kingdoms of Life — the chapters of the campaign (spec/world.md › Eras). A chapter has its era (millions of years ago,
// from → to: a creature is available if its era overlaps it), its map (an id of MAPS below; data/maps/<id>.js, loaded before this file, declares MAP_<ID>), the
// catastrophe (`cat`: its name, the HUD's icon, the days before it by difficulty, how each biome changes —
// `changes[biome]` = the conditions after, null when the biome vanishes), K (biomes with life needed by difficulty), the
// planet O₂ at the start, the Master of the Era (a unit of data/units.js, its lair is on the map), the hunters (units;
// those of the player's kingdom or `notFor` it are skipped, DIFFICULTY.hunters of the rest come out from
// HUNTER_START_WEEK), the kingdoms that can be played, and the extinction fact of the result screen. Chapters 2–6 come
// after the prototype.
// Used by sim/state.js (newGame), sim/chapter.js (session 5), the HUD and the tools.

const CHAPTERS = {
  1: {
    name: 'First Seas', era: [540, 445], eraName: 'Cambrian – Ordovician', map: 'ch1',
    cat: {
      name: 'Glaciation', icon: '❄', days: { easy: 56, medium: 42, hard: 42 },
      changes: { shallows: null, reef: null, equator: [], mud: ['cold'], cold: ['cold'], depths: ['depth'], smokers: ['depth', 'stagnant'] },
      why: 'The Ordovician glaciation: the climate cools, ice covers the South Pole and the sea retreats.',
      fact: 'In the Ordovician glaciation about 85 % of species of sea animals died out.'
    },
    K: { easy: 2, medium: 3, hard: 3 },
    o2Start: 11,
    boss: 'greatAnomalocaris',
    // sea scorpions hunted animals, not microbes (and 6 of them beat any Microworld garrison of the depths: session 6b)
    hunters: [{ u: 'conodont', n: 20 }, { u: 'seaScorpion', n: 6, notFor: ['micro'] }, { u: 'jellyfish', n: 14 }, { u: 'hallucigenia', n: 22 }],
    kingdoms: ['arthropods', 'sea', 'micro']
  }
};

// the hand-made maps by id (CHAPTERS[n].map)
const MAPS = { ch1: MAP_CH1 };

// the six eras of the campaign for the Earth screen (spec/world.md › Eras): the chapter, its name, the era, the
// catastrophe at its end and its sign, and what life settles there (the globe fills with it). Only chapter 1 is in
// the prototype (CHAPTERS above); the others are shown as grey one-liners "comes later".
const ERAS = [
  { n: 1, name: 'First Seas', era: 'Cambrian – Ordovician', cat: 'Ordovician glaciation', icon: '❄', life: 'the seas' },
  { n: 2, name: 'Onto Land', era: 'Silurian – Devonian', cat: 'Late Devonian extinction', icon: '🌊', life: 'the coasts' },
  { n: 3, name: 'Forests and Giants', era: 'Carboniferous – Permian', cat: 'Permian extinction', icon: '🌋', life: 'the forests' },
  { n: 4, name: 'Dawn of the Reptiles', era: 'Triassic', cat: 'Triassic extinction', icon: '🔥', life: 'the deserts' },
  { n: 5, name: 'Age of Dinosaurs', era: 'Jurassic – Cretaceous', cat: 'the asteroid', icon: '💥', life: 'the continents' },
  { n: 6, name: 'Age of Mammals', era: 'Cenozoic', cat: 'the ice age', icon: '🧊', life: 'the poles' }
];
