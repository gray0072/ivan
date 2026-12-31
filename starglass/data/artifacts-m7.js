'use strict';

// Starglass — six artifacts of mission 7 (session 7a). The two halves of the mainspring lie in the two forges: one comes with the word one gives, the
// other only to whoever takes the second forge as well. Same fields as data/artifacts.js.
Object.assign(ARTIFACTS, {
  hothalf:   { name: 'The Hot Half of a Mainspring',  slot: 'main',    rank: 'rare',  bonus: { drill: 2, spirit: 1 },           text: 'Coiled at noon. It has been leaning to one side ever since, as if somebody were missing.' },
  coldhalf:  { name: 'The Cold Half of a Mainspring', slot: 'off',     rank: 'rare',  bonus: { cover: 2, breath: 1 },           text: 'Coiled in the small hours. It would never say so, but it is waiting.' },
  longtongs: { name: 'Tongs with a Long Memory',      slot: 'belt',    rank: 'fine',  bonus: { drill: 1, cover: 1 },            text: 'They still hold whatever they held last.' },
  slagboots: { name: 'Boots Soled with Slag',         slot: 'boots',   rank: 'rare',  bonus: { oil: 2, ground: 2 },             text: 'Snow gives up as soon as it sees them.' },
  earmuffs:  { name: 'Ear Warmers of the Night Smith', slot: 'head',   rank: 'fine',  bonus: { focus: 2 },                      text: 'It is as loud as before. One simply minds less.' },
  sparehour: { name: 'An Hour Nobody Used',           slot: 'satchel', rank: 'relic', bonus: { oil: 2, carry: 4, spirit: 1 },   text: 'Small, round and still warm. Somebody was saving it for something better.' }
});
