'use strict';

// Starglass — the Cinderwrights of the hills beyond the Cinder Newt of data/units.js (session 7a, mission 7): the upgrade of each and the two new
// ones. They are hired round the forge Long Noon (data/maps/m7.js). Same fields and the same goals as data/units.js: after a change run
// tools/checks/battle-balance.js. The drawings: art/units/cinder.js.

Object.assign(ABILITIES, {
  embers:   { name: 'Deep embers', n: 0.25, rounds: 3, pct: true, text: 'What it hits burns for {rounds} more rounds: {n} of the damage at the start of each.' },
  gust:     { name: 'Long breath', n: 1, text: 'Its shot blows on and hits the enemy on the hex behind the target as well.' },
  stoke:    { name: 'Stoke', n: 0.25, pct: true, text: 'Does {n} more damage to whatever burns already.' },
  crust:    { name: 'Slag crust', n: 1, max: 5, over: '+{n} defence', text: 'Every hit it takes sets hard: {n} more defence for the whole battle, up to {max}.' },
  hotShell: { name: 'Hot shell', n: 0.25, rounds: 2, pct: true, text: 'Who strikes it by hand burns for {rounds} rounds: {n} of the damage done at the start of each.' }
});

(() => {
  const add = (id, name, tier, att, def, dmg, hp, speed, growth, cost, more) => {
    UNITS[id] = { id, name, people: 'cinderwrights', tier, att, def, min: dmg[0], max: dmg[1], hp, speed, growth, cost, abilities: [], ...more };
  };
  UNITS.newt.up = 'kilnNewt';
  add('kilnNewt',   'Kiln Newt',    3, 7, 6, [5, 7], 28, 6, 6, { gold: 250 }, { abilities: ['embers'] });
  add('bellowsman', 'Bellowsman',   4, 7, 5, [6, 10], 72, 4, 5, { gold: 340 }, { shots: 10, abilities: ['gust'], up: 'stoker' });
  add('stoker',     'Stoker',       4, 8, 7, [8, 12], 78, 4, 5, { gold: 450, copper: 1 }, { shots: 12, abilities: ['gust', 'stoke'] });
  add('slagOx',     'Slag Ox',      6, 12, 12, [13, 18], 100, 5, 2, { gold: 1000, copper: 1 }, { abilities: ['crust'], up: 'crucibleOx' });
  add('crucibleOx', 'Crucible Ox',  6, 13, 13, [14, 18], 101, 6, 2, { gold: 1320, copper: 2 }, { abilities: ['crust', 'hotShell'] });
})();
