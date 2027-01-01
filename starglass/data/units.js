'use strict';

// Starglass — the creatures (UNITS) and what their abilities do (ABILITIES): spec/world.md. The numbers come from our own
// goals (equal gold = a near-even fight between neighbours, an upgrade is worth 25–40 % more) and are measured by
// tools/checks/battle-balance.js: run it after any change here. `speed` = hexes a turn and the order in a round.
// Used by sim/battle.js, sim/battleai.js, the castle and the map.

// name and text are English keys of tr(); {n} is filled from `n`, shown as a percentage when `pct` is set
const ABILITIES = {
  mark:      { name: 'Mark', n: 0.1, pct: true, text: 'The next stack that hits its target does {n} more damage.' },
  brightMark:{ name: 'Bright mark', n: 0.2, pct: true, text: 'The next stack that hits its target does {n} more damage.' },
  static:    { name: 'Static', n: 2, text: 'The target loses {n} speed until the end of the next round.' },
  runup:     { name: 'Run-up', n: 0.06, pct: true, text: '{n} more damage for each hex it walks before the strike.' },
  push:      { name: 'Push', n: 1, text: 'Its strike pushes the target one hex away, out of reach of an answer.' },
  forecast:  { name: 'Forecast', n: 1, once: true, target: 'enemy', text: 'Once a battle: an enemy stack acts last in this round. Does not take the turn.' },
  glint:     { name: 'Glint', n: 0.5, pct: true, text: 'The first hit it takes in a battle does half the damage.' },
  prism:     { name: 'Prism', n: 1, pct: true, text: 'Its strike goes on into the enemy on the hex behind the target.' },
  swing:     { name: 'Swing', n: 0.4, pct: true, text: 'Odd rounds: strikes {n} harder. Even rounds: takes {n} less damage.' },
  swingPick: { name: 'Free swing', n: 0.4, pct: true, modes: ['strike', 'guard'], text: 'Chooses its swing: strikes {n} harder or takes {n} less damage. Does not take the turn.' },
  song:      { name: 'Deep song', n: 1, text: 'Friends next to it have {n} more spirit.' },
  auroraMend:{ name: 'Aurora', n: 60, once: true, target: 'friend', text: 'Once a battle: mends {n} health for each whale in a friendly stack and wakes the fallen.' },
  blot:      { name: 'Blot', n: 1, max: 4, text: 'Its hit takes {n} attack from the target for the whole battle, up to {max}.' },
  seal:      { name: 'Seal', n: 1, text: 'The stack it hits cannot answer until the end of the round.' },
  stepBack:  { name: 'Step back', n: 1, text: 'Goes back to where it came from after the strike, but stays beside a shooter to keep it from shooting.' },
  tithe:     { name: 'Tithe', n: 1, per: 8, text: 'Its hit takes {n} glow from the enemy hero, and one more for every {per} auditors.' },
  eclipse:   { name: 'Dark hour', n: 0.25, pct: true, text: 'In an eclipse it strikes {n} harder and takes {n} less damage.' },
  thorns:    { name: 'Thorns', n: 0.25, pct: true, text: 'Who strikes it takes {n} of the damage back. A shot or an answer does not count.' },
  burn:      { name: 'Embers', n: 0.25, rounds: 2, pct: true, text: 'What it hits burns for {rounds} more rounds: {n} of the damage at the start of each.' },
  hollow:    { name: 'Hollow', n: 0.3, pct: true, text: 'Passes through walls and everything else. Shots at it do {n} less damage.' },
  halted:    { name: 'Halted', n: 1, text: 'Nothing can slow it down or push it.' }
};

const UNITS = {};
(() => {
  // id, name, people, tier, attack, defence, damage, health, speed, growth, gold, rest
  const add = (id, name, people, tier, att, def, dmg, hp, speed, growth, gold, more) => {
    const { res, ...rest } = more || {};
    UNITS[id] = { id, name, people, tier, att, def, min: dmg[0], max: dmg[1], hp, speed, growth, cost: Object.assign({ gold }, res), abilities: [], ...rest };
  };
  const O = 'observatory', R = 'regency';
  add('lamplighter',    'Lamplighter',     O, 1, 2, 2, [1, 3], 13, 4, 12, 60,    { shots: 10, abilities: ['mark'], up: 'lanternWarden' });
  add('lanternWarden',  'Lantern Warden',  O, 1, 3, 3, [2, 3], 14, 5, 12, 80,   { shots: 12, abilities: ['brightMark'] });
  add('paperKite',      'Paper Kite',      O, 2, 4, 2, [2, 3], 12, 8, 9, 95,    { fly: true, up: 'stormKite' });
  add('stormKite',      'Storm Kite',      O, 2, 5, 3, [2, 4], 12, 9, 9, 130,   { fly: true, abilities: ['static'] });
  add('clockworkRam',   'Clockwork Ram',   O, 3, 5, 6, [4, 6], 26, 5, 7, 190,   { abilities: ['runup'], up: 'brassRam' });
  add('brassRam',       'Brass Ram',       O, 3, 6, 6, [4, 6], 26, 6, 7, 250,   { abilities: ['runup', 'push'] });
  add('stargazer',      'Stargazer',       O, 4, 7, 5, [7, 10], 56, 5, 5, 330,   { shots: 12, up: 'astronomer' });
  add('astronomer',     'Astronomer',      O, 4, 8, 7, [8, 12], 62, 5, 5, 430,  { shots: 14, abilities: ['forecast'] });
  add('glassHeron',     'Glass Heron',     O, 5, 10, 6, [14, 19], 54, 7, 3, 560, { fly: true, abilities: ['glint'], res: { glass: 1 }, up: 'prismHeron' });
  add('prismHeron',     'Prism Heron',     O, 5, 11, 7, [11, 15], 50, 8, 3, 720, { fly: true, abilities: ['glint', 'prism'], res: { glass: 1 } });
  add('pendulumGuard',  'Pendulum Guard',  O, 6, 11, 13, [11, 16], 96, 5, 2, 1000, { abilities: ['swing'], res: { copper: 1 }, up: 'greatPendulum' });
  add('greatPendulum',  'Great Pendulum',  O, 6, 13, 15, [13, 18], 128, 5, 2, 1320, { abilities: ['swingPick'], res: { copper: 1 } });
  add('skyWhale',       'Sky Whale',       O, 7, 16, 15, [28, 40], 165, 7, 1, 2600, { fly: true, wide: true, abilities: ['song'], res: { stardust: 1 }, up: 'auroraWhale' });
  add('auroraWhale',    'Aurora Whale',    O, 7, 18, 17, [30, 42], 180, 8, 1, 3400, { fly: true, wide: true, abilities: ['song', 'auroraMend'], res: { stardust: 2 } });

  add('duskPage',       'Dusk Page',       R, 1, 4, 2, [2, 3], 8, 7, 13, 60);
  add('inkCrow',        'Ink Crow',        R, 2, 4, 3, [2, 4], 11, 8, 9, 100,   { fly: true, abilities: ['blot'] });
  add('sealbearer',     'Sealbearer',      R, 3, 5, 7, [3, 6], 27, 5, 7, 190,   { abilities: ['seal'] });
  add('shadowFencer',   'Shadow Fencer',   R, 4, 8, 5, [7, 10], 31, 7, 5, 330,  { abilities: ['stepBack'] });
  add('greyAuditor',    'Grey Auditor',    R, 5, 8, 6, [17, 25], 80, 4, 3, 560,  { shots: 10, abilities: ['tithe'], res: { frostsalt: 1 } });
  add('eclipseKnight',  'Eclipse Knight',  R, 6, 12, 11, [15, 23], 82, 6, 2, 1000, { abilities: ['eclipse'], res: { copper: 1 } });
  add('haltedColossus', 'Halted Colossus', R, 7, 17, 18, [26, 37], 235, 3, 1, 2600, { wide: true, abilities: ['halted'], res: { stardust: 1 } });

  // the peoples for hire: dwellings and guards on the map (session 1b has the three of mission 1)
  add('hedgehog',       'Moss Hedgehog',   'rootfolk', 2, 3, 6, [2, 4], 14, 5, 8, 110,       { abilities: ['thorns'] });
  add('newt',           'Cinder Newt',     'cinderwrights', 3, 6, 4, [4, 6], 27, 5, 6, 190,  { abilities: ['burn'] });
  add('moth',           'Hollow Moth',     'echofolk', 2, 4, 3, [3, 4], 17, 8, 8, 120,       { fly: true, abilities: ['hollow'] });
})();
// ten of the better ones fight like so many of the old ones: measured by tools/checks/battle-balance.js, which fails when it is no longer true.
// The castle tells it (UiUnit in ui/parts.js)
const UP_WORTH = { lamplighter: 14, paperKite: 15, clockworkRam: 13, stargazer: 13, glassHeron: 14, pendulumGuard: 13, skyWhale: 15, hedgehog: 13, newt: 14, moth: 14, antlerRunner: 13, oakback: 14, iceAngler: 14, mirrorStag: 15, bellowsman: 13, slagOx: 15 };
const RES_WORTH = { gold: 1, timber: 40, stone: 40, glass: 90, copper: 90, stardust: 120, frostsalt: 90 };   // gold a resource counts for in the worth of a creature

// how a creature is worth in gold (the AI's targets, the estimate, experience)
function unitWorth(id) {
  const c = UNITS[id].cost;
  let v = 0;
  for (const k in c) v += c[k] * RES_WORTH[k];
  return v;
}
