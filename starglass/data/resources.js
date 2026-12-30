'use strict';

// Starglass — the resources: names, worth on the market, what a working gives a day (sim/economy.js, ui/). The order is
// RESOURCES (constants.js). `icon` is the picture's id in ui/.

const RES = {
  gold:      { name: 'Gold',      worth: 1,   mine: 600, streak: 200, pile: [400, 800],  working: 'Copper-gilt mint' },
  timber:    { name: 'Timber',    worth: 110, mine: 3,   streak: 1,   pile: [4, 7],      working: 'Sawmill' },
  stone:     { name: 'Stone',     worth: 110, mine: 3,   streak: 1,   pile: [4, 7],      working: 'Quarry' },
  glass:     { name: 'Glass',     worth: 260, mine: 1,   streak: 1,   pile: [2, 4],      working: 'Glassworks' },
  copper:    { name: 'Copper',    worth: 260, mine: 1,   streak: 1,   pile: [2, 4],      working: 'Copper pit' },
  stardust:  { name: 'Stardust',  worth: 260, mine: 1,   streak: 1,   pile: [2, 4],      working: 'Stardust sieve' },
  frostsalt: { name: 'Frostsalt', worth: 260, mine: 1,   streak: 1,   pile: [2, 4],      working: 'Frostsalt pans' }
};
