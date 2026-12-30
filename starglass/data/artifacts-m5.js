'use strict';

// Starglass — six artifacts of mission 5 (session 5a), found in the city, in his camps and in the land behind them. Same fields as
// data/artifacts.js.
Object.assign(ARTIFACTS, {
  gatekey:   { name: 'Key to a Gate That Is Gone', slot: 'neck',   rank: 'fine',  bonus: { cover: 2 },             text: 'The gate fell. The key never heard of it.' },
  doughcap:  { name: 'The Baker\'s Tall Hat',      slot: 'head',   rank: 'fine',  bonus: { cover: 1, spirit: 1 },  text: 'From the wall it looks like one more soldier.' },
  snowbutton:{ name: 'Coal Button of a Snow General', slot: 'ring', rank: 'plain', bonus: { drill: 1, oil: 1 },    text: 'He lost it in April. He lost everything in April.' },
  tapebelt:  { name: 'Belt of Red Tape',           slot: 'belt',   rank: 'rare',  bonus: { cover: 1, gold: 200 },  text: 'Goes round twice, and then once more to be sure.' },
  latecloak: { name: 'Cloak of the Night Shift',   slot: 'cloak',  rank: 'rare',  bonus: { sight: 1, carry: 4, cover: 1 }, text: 'Nobody ever told it that the shift was over.' },
  kettledrum:{ name: 'A Kettle Used as a Drum',    slot: 'off',    rank: 'rare',  bonus: { drill: 1, spirit: 1, breath: 1 }, text: 'Wakes the watch, and there is tea in it.' }
});
