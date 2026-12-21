'use strict';

// Kingdoms of Life — the Leader's skills (spec/adventure.md › Skills): six skills, three levels each. `levels` holds the
// number of each level (its unit is in `unit`); Ecology's travel penalty and move bonus are ECOLOGY_MOVE_MULT and
// ECOLOGY_MOVE_BONUS in constants.js. Names and texts are English, shown through tr(). Used by sim/leader.js (level-up
// choices, session 4–5), sim/path.js (Ecology) and the Leader's card.

const SKILLS = {
  anatomy: { name: 'Anatomy', levels: [1, 2, 3], unit: 'att', text: '+{n} Attack to all creatures' },
  immunity: { name: 'Immunity', levels: [1, 2, 3], unit: 'def', text: '+{n} Defence to all creatures' },
  instinct: { name: 'Instinct', levels: [1, 2, 3], unit: 'ins', text: '+{n} Instinct' },
  biochemistry: { name: 'Biochemistry', levels: [15, 30, 50], unit: '%', text: 'processes in the colony where the Leader stands give {n} % more' },
  genetics: { name: 'Genetics', levels: [15, 30, 50], unit: '%', text: 'evolution variants cost {n} % less DNA' },
  ecology: { name: 'Ecology', levels: [1, 2, 3], unit: 'level', text: 'a smaller travel penalty in biomes the army cannot live in' }
};
