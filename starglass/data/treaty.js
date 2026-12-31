'use strict';

// Starglass — the treaty with the Rootfolk: what they give for the groves that stand, and what a grove costs and yields. The rules
// are in sim/treaty.js; a mission has a treaty when its things hold groves. Names and lines are English keys of tr(); none of them
// holds a parameter, so a line can be put into another one as it is.

const TREATY = {
  // The band comes at five, the number that stands on the first day: who hurries to the Moot before the first axes has a gift in the first
  // weeks (at six it came about day 60, when it no longer mattered); the dear homes come at six, with a grove planted again.
  // `at` groves standing open a step, one less closes it again. `gives` is said before and when it opens, `loses` before and when it closes
  steps: [
    { at: 3, id: 'truce',   name: 'Truce',          gives: 'You can hire Moss Hedgehogs in their home.', loses: 'Moss Hedgehogs close their home: nobody can be hired there.' },
    { at: 4, id: 'ways',    name: 'Root ways',      gives: 'You can walk the root ways under the wood.', loses: 'The root ways under the wood close.' },
    { at: 5, id: 'march',   name: 'March',          gives: 'A band of the Rootfolk waits at the Moot and goes with you for nothing.', loses: 'The band at the Moot goes home.' },
    { at: 6, id: 'friends', name: 'Friendship',     gives: 'You can hire Antler Runners and Old Oakbacks in their homes.', loses: 'Antler Runners and Old Oakbacks close their homes: nobody can be hired there.' },
    { at: 7, id: 'whole',   name: 'The whole wood', gives: 'The Rootfolk ask less gold, and a second band gets ready at the Moot.', loses: 'The Rootfolk ask the full price, and the second band goes home.' }
  ],
  bands: { march: [['hedgehog', 12], ['antlerRunner', 6]], whole: [['oakback', 3]] },   // each once in a mission
  wholePrice: 0.7,                 // × the price of the Rootfolk with every grove standing
  keeps: 1 / 3,                    // the part of a castle's new soldiers that each standing grove beside it keeps (which groves: `beside` in the map)
  timber: { you: 14, regent: 10 }, // what a cut grove yields to who cut it: for the player a hall's worth at once, and that is the temptation
  notice: { easy: 6, medium: 4, hard: 3 },   // days from the Regent's notice on a grove to the axes
  first: { easy: 9, medium: 6, hard: 4 },    // the day from which his captains hang up papers …
  pace: { easy: 8, medium: 5, hard: 4 },     // … and the days from one paper to the next: never two at a time
  late: { easy: 6, medium: 2, hard: 3 },     // … and the days he waits for a captain to do it; then his surveyors come by themselves
  calm: 5,                         // days a grove is left in peace after a notice was taken down
  plant: { gold: 500 }, grow: 7,   // new saplings: the price, and the days until they count as a grove
  passing: 2,                      // a captain who camps so many tiles from a grove hangs up a notice too
  sight: 5,                        // tiles a greeted grove shows you
  shown: 3,                        // tiles the Rootfolk show you round a grove with a paper on it
  greeting: 150,                   // experience for the first greeting of a grove
  watchPart: 0.5,                  // the part of a stack that stays as a watch
  wayOil: 3                        // oil for the walk through a root way
};
