'use strict';

// Starglass — the Echofolk of the Underside beyond the Hollow Moth of data/units.js (session 4a, mission 4): the upgrade of each and the two new
// ones. They are hired in their homes under the ice (data/maps/m4.js). Same fields and the same goals as data/units.js: after a change run
// tools/checks/battle-balance.js. The drawings: art/units/echofolk.js.

Object.assign(ABILITIES, {
  dust:    { name: 'Wing dust', n: 0.2, pct: true, text: 'What it hits does {n} less damage with its next strike or shot.' },
  freeze:  { name: 'Freeze', n: 1, text: 'What it hits is frozen to the ground until the end of the next round: it may strike and shoot, but not walk.' },
  brittle: { name: 'Brittle', n: 0.15, pct: true, text: 'What it has frozen takes {n} more damage from every hit.' },
  reflect: { name: 'Reflection', n: 1, text: 'Has the abilities of the creature it last struck, or was struck by, as well as its own. Not those that are used by hand.' },
  foreseen:{ name: 'Seen before', n: 1, text: 'Comes to the battle with the abilities of the strongest enemy stack.' }
});

(() => {
  const add = (id, name, tier, att, def, dmg, hp, speed, growth, cost, more) => {
    UNITS[id] = { id, name, people: 'echofolk', tier, att, def, min: dmg[0], max: dmg[1], hp, speed, growth, cost, abilities: [], ...more };
  };
  UNITS.moth.up = 'choirMoth';
  add('choirMoth',   'Choir Moth',   2, 5, 4, [3, 5], 19, 8, 8, { gold: 155 }, { fly: true, abilities: ['hollow', 'dust'] });
  add('iceAngler',   'Ice Angler',   4, 8, 7, [7, 10], 42, 5, 5, { gold: 340 }, { abilities: ['freeze'], up: 'deepAngler' });
  add('deepAngler',  'Deep Angler',  4, 9, 9, [8, 12], 47, 5, 5, { gold: 450, frostsalt: 1 }, { abilities: ['freeze', 'brittle'] });
  add('mirrorStag',  'Mirror Stag',  6, 12, 11, [13, 18], 74, 7, 2, { gold: 1000, glass: 1 }, { abilities: ['reflect'], up: 'secondStag' });
  add('secondStag',  'Second Stag',  6, 14, 13, [14, 19], 80, 8, 2, { gold: 1320, glass: 2 }, { abilities: ['reflect', 'foreseen'] });
})();
