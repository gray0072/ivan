'use strict';

// Kingdoms of Life — biomes and their conditions (spec/world.md › Biomes and conditions). A biome has a letter (the
// map grids in data/maps/), a colour, its conditions now (`cond`) and after the chapter's catastrophe (`condAfter`;
// null = it vanishes and becomes impassable), the move cost for stacks that can live there, the light (photosynthesis;
// `photo` multiplies it, as in the sunlit Shallows) and what it gives (`gives`, a short English text). `rock` is the impassable rim and islands of every map. Which
// biome changes how is also per chapter (data/chapters.js `changes`): chapter 1's values are the ones here.
// Used by sim/map.js, sim/path.js, sim/habitat.js, render/adventure.js, the cards and the tools.

const CONDITIONS = {
  cold: { name: 'Cold', icon: '❄', adaptation: 'coldTolerance', what: 'water colder than 5 °C' },
  depth: { name: 'Depth', icon: '⬇', adaptation: 'deepDwelling', what: 'dark, cold and high pressure' },
  stagnant: { name: 'Stagnant water', icon: '◌', adaptation: 'thriftyBreathing', what: 'the water does not mix and holds little oxygen' }
};

const BIOMES = {
  shallows: { letter: 'W', name: 'Warm Shallows', color: '#4fc3c8', pattern: 'ripple', cond: [], condAfter: null, move: 1, light: 3, photo: 1.5,
    gives: 'Much light: photosynthesis × 1.5. The capital is here.' },
  reef: { letter: 'R', name: 'Ancient Reef', color: '#d9a066', pattern: 'coral', cond: [], condAfter: null, move: 1.5, light: 3,
    gives: 'Much light: photosynthesis. Limestone (C). Obstacles in battle.' },
  equator: { letter: 'E', name: 'Equatorial Sea', color: '#3fb58a', pattern: 'ripple', cond: [], condAfter: [], move: 1, light: 3,
    gives: 'Warm and safe, but far away and guarded. The Lair of the Master of the Era.' },
  mud: { letter: 'M', name: 'Muddy Floor', color: '#8a7a55', pattern: 'dots', cond: ['stagnant'], condAfter: ['cold'], move: 1.5, light: 1,
    gives: 'The mud is rich in nitrogen and phosphorus.' },
  cold: { letter: 'C', name: 'Cold Sea', color: '#7fa7d9', pattern: 'ripple', cond: ['cold'], condAfter: ['cold'], move: 1, light: 2,
    gives: 'Cold water holds more oxygen.' },
  depths: { letter: 'D', name: 'Depths', color: '#2c4a7a', pattern: 'dots', cond: ['depth'], condAfter: ['depth'], move: 1.5, light: 0,
    gives: 'Phosphorites (P).' },
  smokers: { letter: 'B', name: 'Black Smokers', color: '#3b3045', pattern: 'chimney', cond: ['depth', 'stagnant'], condAfter: ['depth', 'stagnant'], move: 1.5, light: 0,
    gives: 'Chemosynthesis: sugar without light.' },
  rock: { letter: '#', name: 'Rocks', color: '#5d5348', pattern: 'rock', cond: [], condAfter: [], move: 0, light: 0, impassable: true,
    gives: 'Nobody can swim through rock.' }
};
// letter → biome id (the map grids)
const BIOME_BY_LETTER = Object.fromEntries(Object.entries(BIOMES).map(([id, b]) => [b.letter, id]));
