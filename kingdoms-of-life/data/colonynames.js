'use strict';

// Kingdoms of Life — the names of the colonies (session 15c, the owner's note 20: "the colonies are hard to tell
// apart; give them fun names that fit the theme"). Each kingdom has its own list; a colony gets one the first time it
// is asked for (sim/colony.js colonyName: a hash of the seed and its place, no name twice while the list has a free one)
// and keeps it in the save. English keys for tr(), with their Russian in data/lang-ru.js and Swedish in data/lang-sv.js
// (nominative: a name stands alone, never inside a sentence). Used by ui/colony.js (the town's top strip, the colonies
// list) and ui/cards.js (the stock card's makers).

const COLONY_NAMES = {
  arthropods: ['Claw Cove', 'Shell Town', 'Antenna Point', 'Molt Hollow', 'Many Legs', 'Chitin Castle', 'Crawly Creek', 'Pincer Rock'],
  sea: ['Coral Castle', 'Jelly Bay', 'Bubble Reef', 'Tentacle Town', 'Sponge Garden', 'Pearl Hollow', 'Wave Watch', 'Starfish Point'],
  micro: ['Bubble Town', 'Slime City', 'Tiny Harbour', 'Spore Village', 'Wiggle Bay', 'Cell Castle', 'Germ Garden', 'Speck Point'],
  flora: ['Fern Hollow', 'Green Gate', 'Moss Town', 'Root Hill', 'Leafy Nook', 'Seed Haven', 'Sunny Sprout', 'Spore Glade'],
  reptiles: ['Scale Rock', 'Sunny Nest', 'Egg Hill', 'Tail Bay', 'Fang Point', 'Warm Stone', 'Claw Ridge', 'Lizard Den']
};
