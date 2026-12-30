'use strict';

// Starglass — what the things on the map do (sim/visits.js reads it; the footprints are in data/objects.js).
//   away: gone after its use · owned: a side holds it · sight: tiles it shows its owner · zone: stops a hero one tile away
//   once: 'hero' (each hero once) | 'game' | 'day' · walk: a hero may walk over its tile · worth: for the Regent and the bot
// ALIAS: other names a map may use for the same thing.

const OBJECT_RULES = {
  guards:   { name: 'Guards',        away: true, zone: true },
  castle:   { name: 'Castle',        owned: true, sight: 8 },
  mine:     { name: 'Working',       owned: true, sight: 3, worth: 3000 },
  pile:     { name: 'Pile',          away: true, worth: 700 },
  chest:    { name: 'Chest',         away: true, worth: 1300 },
  artifact: { name: 'Artifact',      away: true, worth: 1500 },
  dwelling: { name: 'Dwelling',      worth: 900 },
  tower:    { name: 'Watchtower',    once: 'game', worth: 500 },
  shrine:   { name: 'Shrine',        once: 'hero', worth: 400 },
  workshop: { name: 'Workshop',      once: 'hero', worth: 1200 },
  well:     { name: 'Well',          once: 'day',  worth: 0 },
  sign:     { name: 'Sign',          worth: 0 },
  camp:     { name: 'Camp',          away: true, worth: 900 },
  mill:     { name: 'Old mill',      once: 'week', worth: 0 },
  keeper:   { name: 'Keeper',        away: true, worth: 0 }
};
// ── the wood of mission 3 (session 3a) ── `worth` of a grove is what his axes want: the Regent's captains plan for it like for a working
Object.assign(OBJECT_RULES, {
  grove:   { name: 'Grove',          worth: 1600, sight: 5 },
  council: { name: 'The Moot',       worth: 0 },
  rootway: { name: 'Root way',       worth: 0 },
  person:  { name: 'Somebody',       worth: 0 },
  captive: { name: 'Lock-up',        away: true, worth: 0 },
  find:    { name: 'Something lost', away: true, worth: 0 }
});
// places of the villages and the river (session 2a, sim/wayside.js)
Object.assign(OBJECT_RULES, {
  post:     { name: 'Ice post',      once: 'game', worth: 900 },
  lodge:    { name: 'House of the river warden', once: 'game', worth: 3000 },
  village:  { name: 'Village',       once: 'week', worth: 600 },
  toll:     { name: 'Toll house',    once: 'week', worth: 700 }
});
const OBJECT_ALIAS = { working: 'mine', watchtower: 'tower', guard: 'guards', signpost: 'sign' };

const CAMP_GIFT = { gold: 350, yard: 3 };
const MILL_GOLD = 450;             // once a week
const KEEPER_ARMY = { rams: [[3, 6]] };   // who joins from a tower with `keeper`: [tier or creature, count]
// the stocks of a mission that does not say its own
const START_STOCK = {
  you:    { gold: 6000, timber: 10, stone: 10, glass: 3, copper: 3, stardust: 3, frostsalt: 3 },
  regent: { gold: 3000, timber: 8, stone: 8, glass: 3, copper: 3, stardust: 3, frostsalt: 3 }
};
// what a castle starts with when the mission does not say
const CASTLE_START = {
  you:    { built: ['hall1', 'home1', 'home2', 'tavern'], garrison: [[1, 10]] },
  regent: { built: ['hall1', 'home1', 'home2', 'wall1'], garrison: [[1, 45], [2, 22], [3, 11]] }
};

// the chest: gold or experience, by its size
const CHESTS = [{ gold: 900, xp: 500 }, { gold: 1300, xp: 800 }, { gold: 1800, xp: 1200 }];
