'use strict';

// Kingdoms of Life — the four mentors (spec/learning.md › Mentors). One is picked at random for each new game (or the
// one chosen in the menu, kingdomsOfLife.settings.v1 `mentor`); the hints are the same for all of them (data/hints.js),
// but each has its own portrait (`look`, drawn by art/mentors.js), its greeting and a line about the catastrophe from
// its own science. Names and lines are English, shown through tr(). Used by ui/mentor.js, ui/results.js, the menu.

const MENTORS = {
  ada: { name: 'Dr. Ada Ammon', science: 'palaeontologist', color: '#d9a066',
    look: { skin: '#f2c9a8', hair: '#7a4a2a', style: 'bun', glasses: false, coat: '#e9e2d0', sign: 'fossil' },
    greeting: 'Hi! I am Dr. Ada Ammon. I study fossils, the stones that remember ancient life.',
    catLine: 'Fossils show it: after the glaciation, the survivors filled the empty seas with new species.' },
  otto: { name: 'Professor Otto Oxy', science: 'chemist', color: '#e53935',
    look: { skin: '#f6d2b5', hair: '#cfd8dc', style: 'bald', glasses: true, coat: '#ffffff', sign: 'flask' },
    greeting: 'Hello! I am Professor Otto Oxy. I study atoms and how they join into molecules.',
    catLine: 'Cold water holds more oxygen than warm water: that is why the cold seas stayed alive.' },
  mira: { name: 'Dr. Mira Micro', science: 'microbiologist', color: '#7e57c2',
    look: { skin: '#c98e62', hair: '#1f1a24', style: 'long', glasses: true, coat: '#e3f2fd', sign: 'cell' },
    greeting: 'Hi! I am Dr. Mira Micro. I study cells and bacteria, the smallest living things.',
    catLine: 'Bacteria lived through the glaciation everywhere: in the cold mud, under the ice and at the black smokers.' },
  leo: { name: 'Dr. Leo Lava', science: 'geologist', color: '#ff7043',
    look: { skin: '#8d5a3b', hair: '#2b2b2b', style: 'short', glasses: false, coat: '#ffe0b2', sign: 'volcano' },
    greeting: 'Hello! I am Dr. Leo Lava. I study rocks, volcanoes and the climate of the Earth.',
    catLine: 'Ice on the land took water from the oceans: so the sea fell and the warm shallow seas dried out.' }
};
const MENTOR_IDS = Object.keys(MENTORS);
