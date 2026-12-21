'use strict';

// Kingdoms of Life — the chapters of the campaign (spec/world.md › Eras). A chapter has its era (millions of years ago,
// from → to: a creature is available if its era overlaps it), its map (an id of MAPS below; data/maps/<id>.js, loaded before this file, declares MAP_<ID>), the
// catastrophe (`cat`: its name, the HUD's icon, the days before it by difficulty, how each biome changes —
// `changes[biome]` = the conditions after, null when the biome vanishes), K (biomes with life needed by difficulty), the
// planet O₂ at the start, the Master of the Era (a unit of data/units.js, its lair is on the map), the hunters (units;
// those of the player's kingdom are skipped, DIFFICULTY.hunters of the rest come out from HUNTER_START_WEEK), the
// kingdoms that can be played, and the extinction fact of the result screen. Chapters 2–6 come after the prototype.
// Used by sim/state.js (newGame), sim/chapter.js (session 5), the HUD and the tools.

const CHAPTERS = {
  1: {
    name: 'First Seas', era: [540, 445], eraName: 'Cambrian – Ordovician', map: 'ch1',
    cat: {
      name: 'Glaciation', icon: '❄', days: { easy: 56, medium: 42, hard: 35 },
      changes: { shallows: null, reef: null, equator: [], mud: ['cold'], cold: ['cold'], depths: ['depth'], smokers: ['depth', 'stagnant'] },
      why: 'The Ordovician glaciation: the climate cools, ice covers the poles and the sea retreats.',
      fact: 'In the Ordovician glaciation about 85 % of species of sea animals died out.'
    },
    K: { easy: 2, medium: 3, hard: 4 },
    o2Start: 11,
    boss: 'greatAnomalocaris',
    hunters: [{ u: 'conodont', n: 20 }, { u: 'seaScorpion', n: 7 }, { u: 'jellyfish', n: 14 }, { u: 'hallucigenia', n: 22 }],
    kingdoms: ['arthropods', 'sea', 'micro']
  }
};

// the hand-made maps by id (CHAPTERS[n].map)
const MAPS = { ch1: MAP_CH1 };
