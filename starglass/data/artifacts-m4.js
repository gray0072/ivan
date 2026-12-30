'use strict';

// Starglass — six artifacts of mission 4 (session 4a), found under the ice or on the way down. `echolamp` is the first relic: a relic is taken
// along into the next mission (Turn.people: carry.relic). Same fields as data/artifacts.js.
Object.assign(ARTIFACTS, {
  echolamp:   { name: 'The Lamp That Answers',     slot: 'off',     rank: 'relic', bonus: { sight: 2, focus: 2, breath: 2 }, text: 'Light it, and somewhere below another one lights. It has never been rude about it.' },
  icepick:    { name: 'The Late Miner\'s Pick',    slot: 'main',    rank: 'fine',  bonus: { drill: 2 },             text: 'He is not dead. He is only never on time.' },
  mothveil:   { name: 'Veil of Moth Silk',         slot: 'head',    rank: 'fine',  bonus: { focus: 1, breath: 1 },  text: 'So light that one keeps looking for it on one\'s own head.' },
  wetslippers:{ name: 'Slippers of a Drowned Mayor', slot: 'boots', rank: 'rare',  bonus: { oil: 3, ground: 2.5 },  text: 'He left in a hurry and in the wrong shoes.' },
  callingbell:{ name: 'Bell with No Clapper',      slot: 'neck',    rank: 'rare',  bonus: { spirit: 1, focus: 1 },  text: 'It rings all the same. Nobody asks.' },
  anglerring: { name: 'Ring on a Fishing Line',    slot: 'ring',    rank: 'fine',  bonus: { drill: 1, carry: 3 },   text: 'Somebody down there is still holding the other end.' }
});
