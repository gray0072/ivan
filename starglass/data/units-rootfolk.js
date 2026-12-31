'use strict';

// Starglass — the Rootfolk beyond the Moss Hedgehog of data/units.js (session 3a, mission 3): the upgrade of each and the two new
// ones. They are hired in their homes in the wood (data/maps/m3.js) or come as a band of the treaty (data/treaty.js). Same fields and
// the same goals as data/units.js: after a change run tools/checks/battle-balance.js. The drawings: art/units/rootfolk.js.

Object.assign(ABILITIES, {
  snag:    { name: 'Snag', n: 2, text: 'Who strikes it hangs in the thorns: {n} less speed until the end of the next round.' },
  bound:   { name: 'Bound', n: 1, text: 'Jumps over stacks and stones on its way, but not over a wall.' },
  unasked: { name: 'Unannounced', n: 1, text: 'Its first strike in a battle is not answered.' },
  sap:     { name: 'Sap', n: 10, text: 'From round 2 on it mends {n} health for each of its own at the start of a round and wakes the fallen.' },
  shade:   { name: 'Wide crown', n: 5, text: 'Friends next to it mend {n} health for each oakback at the start of a round. Does not wake the fallen.' }
});

(() => {
  const add = (id, name, tier, att, def, dmg, hp, speed, growth, cost, more) => {
    UNITS[id] = { id, name, people: 'rootfolk', tier, att, def, min: dmg[0], max: dmg[1], hp, speed, growth, cost, abilities: [], ...more };
  };
  UNITS.hedgehog.up = 'briarHedgehog';
  add('briarHedgehog',   'Briar Hedgehog',   2, 4, 7, [3, 5], 17, 5, 8, { gold: 145 }, { abilities: ['thorns', 'snag'] });
  add('antlerRunner',    'Antler Runner',    4, 8, 5, [7, 10], 28, 9, 5, { gold: 340 }, { abilities: ['bound'], up: 'antlerHerald' });
  add('antlerHerald',    'Antler Herald',    4, 9, 6, [8, 12], 35, 9, 5, { gold: 450 }, { abilities: ['bound', 'unasked'] });
  add('oakback',         'Old Oakback',      6, 10, 14, [13, 18], 92, 4, 2, { gold: 980, timber: 2 }, { abilities: ['sap'], up: 'councilOakback' });
  add('councilOakback',  'Council Oakback',  6, 13, 17, [15, 21], 100, 4, 2, { gold: 1300, timber: 3 }, { abilities: ['sap', 'shade'] });
})();
