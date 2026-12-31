'use strict';

// Starglass — six artifacts of mission 6 (session 6a), found on the islands, in the lagoon, and one of them only where the sea has been. Same fields
// as data/artifacts.js.
Object.assign(ARTIFACTS, {
  boathook:    { name: 'Boathook of the Dry Fleet',   slot: 'main',  rank: 'fine',  bonus: { drill: 2 },                      text: 'Never been wet. It is a little ashamed of that.' },
  teaspoon:    { name: 'The Spoon from the Teapot',   slot: 'off',   rank: 'fine',  bonus: { breath: 2 },                     text: 'As long as an oar. Somebody takes a great deal of sugar.' },
  inkanchor:   { name: 'Anchor of Dried Ink',         slot: 'belt',  rank: 'rare',  bonus: { cover: 2, spirit: 1 },           text: 'Holds anything, as long as it is written down.' },
  thimblering: { name: 'Ring Lost in a Glove',        slot: 'ring',  rank: 'rare',  bonus: { focus: 2, xp: 10 },              text: 'Everybody looked in the other one.' },
  pilotcoat:   { name: 'Coat of the Harbour Pilot',   slot: 'cloak', rank: 'rare',  bonus: { oil: 3, sight: 1 },              text: 'Knows the way, and leans a little when you are wrong.' },
  tidebell:    { name: 'The Bell That Rang for Low Tide', slot: 'neck', rank: 'relic', bonus: { oil: 2, focus: 1, breath: 1, spirit: 1 }, text: 'Three winters without a chance. It has a lot to say.' }
});
