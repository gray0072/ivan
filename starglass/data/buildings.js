'use strict';

// Starglass — the castle buildings (sim/castles.js, ui/castle.js). Both sides build from this table; a home gives the
// creature of its tier from the side's own people (SIDE_PEOPLE), the upgrade home the upgraded one where UNITS has it.
// `need` = buildings first; `gold` = gold a day; `once` texts are what the card says. The order is the order of the list.

const SIDE_PEOPLE = { you: 'observatory', regent: 'regency' };

const BUILDINGS = {
  hall1:  { name: 'Lamp Hall',          text: 'Gives {gold} gold a day.',                 gold: 400,  cost: {} },
  hall2:  { name: 'Council Hall',       text: 'Gives {gold} gold a day.',                 gold: 750,  cost: { gold: 1800, timber: 4 }, need: ['hall1'] },
  hall3:  { name: 'Hall of Hours',      text: 'Gives {gold} gold a day.',                 gold: 1300, cost: { gold: 4200, timber: 6, stone: 6 }, need: ['hall2', 'market'] },
  hall4:  { name: 'Hall of Mornings',   text: 'Gives {gold} gold a day.',                 gold: 2100, cost: { gold: 8500, stone: 12, glass: 4 }, need: ['hall3', 'tower2'] },
  tavern: { name: 'The Warm Kettle',    text: 'Heroes for hire and news of the Regent.',  cost: { gold: 500, timber: 4 } },
  market: { name: 'Market Steps',       text: 'Trade one resource for another.',          cost: { gold: 600, timber: 5 } },
  wall1:  { name: 'Snow Wall',          text: 'A turret in a siege; growth +{growth} %.',   cost: { gold: 1500, stone: 8 } },
  wall2:  { name: 'Stone Wall',         text: 'Two turrets in a siege; growth +{growth} %.', cost: { gold: 2800, stone: 14 }, need: ['wall1'] },
  wall3:  { name: 'Mirror Wall',        text: 'Three turrets in a siege; growth +{growth} %.', cost: { gold: 5200, stone: 18, glass: 5 }, need: ['wall2', 'forge'] },
  home1:  { name: 'Lamp Yard',          tier: 1, cost: { gold: 400, timber: 2 } },
  home2:  { name: 'Folding Loft',       tier: 2, cost: { gold: 900, timber: 4 }, need: ['home1'] },
  home3:  { name: 'Winding Shed',       tier: 3, cost: { gold: 1500, stone: 5, copper: 1 }, need: ['home1'] },
  home4:  { name: 'Open Dome',          tier: 4, cost: { gold: 2300, timber: 6, glass: 3 }, need: ['home2'] },
  home5:  { name: 'Annealing Pond',     tier: 5, cost: { gold: 3400, glass: 6, frostsalt: 2 }, need: ['home4'] },
  home6:  { name: 'Weight Tower',       tier: 6, cost: { gold: 5200, stone: 10, copper: 6 }, need: ['home3', 'forge'] },
  home7:  { name: 'High Mooring',       tier: 7, cost: { gold: 9500, timber: 12, stardust: 10, frostsalt: 5 }, need: ['home5', 'home6'] },
  home1b: { name: 'Lantern School',     tier: 1, up: true, cost: { gold: 900, timber: 3 }, need: ['home1'] },
  home2b: { name: 'Storm Loft',         tier: 2, up: true, cost: { gold: 1300, timber: 4, stardust: 1 }, need: ['home2'] },
  home3b: { name: 'Brass Shed',         tier: 3, up: true, cost: { gold: 1900, copper: 3 }, need: ['home3'] },
  home4b: { name: 'Great Dome',         tier: 4, up: true, cost: { gold: 2600, glass: 4 }, need: ['home4', 'tower1'] },
  home5b: { name: 'Prism Pond',         tier: 5, up: true, cost: { gold: 3600, glass: 6 }, need: ['home5'] },
  home6b: { name: 'Long Weight Tower',  tier: 6, up: true, cost: { gold: 5400, copper: 7 }, need: ['home6'] },
  home7b: { name: 'Aurora Mooring',     tier: 7, up: true, cost: { gold: 10500, stardust: 12 }, need: ['home7'] },
  tower1: { name: 'Reading Room',       text: 'A visiting hero learns its spells.',       cost: { gold: 1600, timber: 4, stone: 4 } },
  tower2: { name: 'Charted Gallery',    text: 'A visiting hero learns its spells.',       cost: { gold: 2200, timber: 4, glass: 3 }, need: ['tower1'] },
  tower3: { name: 'Quiet Gallery',      text: 'A visiting hero learns its spells.',       cost: { gold: 3200, glass: 4, stardust: 4 }, need: ['tower2'], mission: 7 },      // there are no spells of step 3 and 4 yet (spec/plan.md): two dear buildings that give nothing
  tower4: { name: 'Roof of the Night',  text: 'A visiting hero learns its spells.',       cost: { gold: 4800, glass: 6, stardust: 7 }, need: ['tower3'], mission: 8 },
  forge:  { name: 'Bell Forge',         text: 'Siege tools for the attack on a castle.',  cost: { gold: 1400, timber: 3, copper: 2 } },
  dial:   { name: 'Sky Dial',           text: 'Once a week: move the sky of tomorrow by one step.', cost: { gold: 2000, glass: 3, stardust: 2 }, need: ['tower1'] },
  lens:   { name: 'Lens Hall',          text: 'Every week a choice of one of three small blessings.', cost: { gold: 2200, glass: 4 }, need: ['market'] },
  well:   { name: 'Ice Well',           text: 'The way down to the Underside.',           cost: { gold: 2500, stone: 6, frostsalt: 3 }, need: ['wall1'], mission: 4 },
  lamp:   { name: 'Great Lamp',         text: 'Lights the land {sight} tiles round; growth +{growth} %.', cost: { gold: 14000, glass: 12, copper: 8, stardust: 8 }, need: ['hall4', 'home7'] }
};

// the blessings of the Lens Hall: three of them are offered each week, one is taken; `do` is applied by Castles.bless
const BLESSINGS = {
  purse:  { name: 'A Full Purse',      text: '{n} gold now.',                              now: { gold: 900 }, n: 900 },
  yard:   { name: 'A Stocked Yard',    text: '{n} timber and {n} stone now.',              now: { timber: 5, stone: 5 }, n: 5 },
  shelf:  { name: 'A Bright Shelf',    text: '{n} glass and {n} copper now.',              now: { glass: 2, copper: 2 }, n: 2 },
  wick:   { name: 'A Longer Wick',     text: 'This week every hero has {n} more oil a day.', week: 'oil', n: 3 },
  window: { name: 'A Clear Window',    text: 'This week every hero sees {n} tiles further.', week: 'sight', n: 2 },
  lesson: { name: 'A Good Teacher',    text: 'This week {n} % more experience.',            week: 'xp', n: 25 }
};
