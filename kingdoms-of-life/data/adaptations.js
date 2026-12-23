'use strict';

// Kingdoms of Life — adaptations (spec/evolution.md › Adaptations). An environment adaptation (`kind: 'env'`) makes a
// creature tolerate one more condition (`tol`, an id of CONDITIONS in data/biomes.js); a combat one changes its battle
// numbers or rules (fields read by sim/combat.js in session 4). `chapter` is when it first appears. Names and texts are
// English, shown through tr(). Used by sim/habitat.js (tolerance), the cards, the Nest's Evolution and the tools.

const ADAPTATIONS = {
  // environment: survival and travel
  coldTolerance: { kind: 'env', tol: 'cold', chapter: 1, name: 'Cold Tolerance', text: 'Tolerates cold water.' },
  deepDwelling: { kind: 'env', tol: 'depth', chapter: 1, name: 'Deep Dwelling', text: 'Tolerates the dark, cold and pressure of the depths.' },
  thriftyBreathing: { kind: 'env', tol: 'stagnant', chapter: 1, name: 'Thrifty Breathing', text: 'Lives in stagnant water with little oxygen.' },
  acidResistance: { kind: 'env', tol: 'acid', chapter: 3, name: 'Acid Resistance', text: 'Tolerates acidic water.' },
  waterSaving: { kind: 'env', tol: 'drought', chapter: 2, name: 'Water Saving', text: 'Tolerates drought.' },
  warmCoat: { kind: 'env', tol: 'severeCold', chapter: 6, name: 'Warm Fur or Feathers', text: 'Tolerates the hard cold of the ice age.' },

  // combat
  spines: { kind: 'combat', chapter: 1, name: 'Spines', reflect: 0.15, text: 'A melee attacker is hurt by 15 % of the damage it deals.' },
  venom: { kind: 'combat', chapter: 1, name: 'Venom', attDown: 2, text: 'A hit lowers the target\'s Attack by 2 until the end of the battle.' },
  limestoneShell: { kind: 'combat', chapter: 1, name: 'Limestone Shell', body: 'limestone', def: 2, speed: -1,
    text: '+2 Defence, −1 Speed, but acid attacks on it × 1.5.' },
  acidSecretion: { kind: 'combat', chapter: 1, name: 'Acid Secretion', body: 'acidic', text: 'The body becomes acidic.' },
  keenEyes: { kind: 'combat', chapter: 1, name: 'Keen Eyes', speed: 1, text: '+1 Speed.' },
  camouflage: { kind: 'combat', chapter: 1, name: 'Camouflage', hidden: 1, text: 'In the first round it cannot be shot, and neutrals choose it last.' },
  swiftMovement: { kind: 'combat', chapter: 1, name: 'Swift Movement', speed: 2, text: '+2 Speed.' },
  // session 12a: the combat variant of Flora's plants (spec/chapter3.md › 6.5; Flora is played from session 12b)
  thickBark: { kind: 'combat', chapter: 3, name: 'Thick Bark', def: 3, text: '+3 Defence.' }
};
