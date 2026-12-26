'use strict';

// Kingdoms of Life — the names of the colonies (session 15c, the owner's note 20: "the colonies are hard to tell
// apart; give them fun names that fit the theme"). Each kingdom has its own list of 24, more than the sites of the
// biggest map (chapter 6: 21), so no name comes twice in a game (tools/economy-check.js checks
// it); a colony gets one the first time it is asked for (sim/colony.js colonyName: a hash of the seed and its place, no
// name twice while the list has a free one) and keeps it in the save. English keys for tr(), with their Russian in data/lang-ru.js and Swedish in data/lang-sv.js
// (nominative: a name stands alone, never inside a sentence). Used by ui/colony.js (the town's top strip, the colonies
// list) and ui/cards.js (the stock card's makers).

const COLONY_NAMES = {
  arthropods: ['Claw Cove', 'Shell Town', 'Antenna Point', 'Molt Hollow', 'Many Legs', 'Chitin Castle', 'Crawly Creek', 'Pincer Rock',
    'Feeler Field', 'Shrimp Shore', 'Beetle Bend', 'Snapper Cave', 'Trilobite Hill', 'Sting Harbour', 'Hard Hat', 'Jointed Gate',
    'Leg Lane', 'Crab Corner', 'Big Eyes', 'Tiptoe Town', 'Armour Bay', 'Click Clack', 'Scuttle Street', 'New Skin'],
  sea: ['Coral Castle', 'Jelly Bay', 'Bubble Reef', 'Tentacle Town', 'Sponge Garden', 'Pearl Hollow', 'Wave Watch', 'Starfish Point',
    'Fin Harbour', 'Blue Lagoon', 'Seaweed Square', 'Gill Gate', 'Tide Town', 'Ink Cave', 'Salty Rock', 'Splash Corner',
    'Foam Beach', 'Whirlpool Way', 'Quiet Deep', 'Anemone Alley', 'Silver Shoal', 'Lantern Bay', 'Spiral Shell', 'Current Cross'],
  micro: ['Bubble Town', 'Slime City', 'Tiny Harbour', 'Spore Village', 'Wiggle Bay', 'Cell Castle', 'Germ Garden', 'Speck Point',
    'Droplet Den', 'Flagella Falls', 'Yeast Yard', 'Amoeba Alley', 'Dot Town', 'Mould Meadow', 'Gel Hill', 'Micro Metropolis',
    'Split Street', 'Film Field', 'Zero Point', 'Invisible Isle', 'Fungus Fort', 'Swarm Square', 'Whisker Wharf', 'Goo Lagoon'],
  flora: ['Fern Hollow', 'Green Gate', 'Moss Town', 'Root Hill', 'Leafy Nook', 'Seed Haven', 'Sunny Sprout', 'Spore Glade',
    'Petal Place', 'Cone Corner', 'Shady Grove', 'Bark Bridge', 'Dew Meadow', 'Tall Trunk', 'Bud Bay', 'Twig Town',
    'Pollen Path', 'Resin Rock', 'Light Clearing', 'Horsetail Harbour', 'Vine Village', 'Chlorophyll City', 'Acorn Yard', 'Green Roof'],
  reptiles: ['Scale Rock', 'Sunny Nest', 'Egg Hill', 'Tail Bay', 'Fang Point', 'Warm Stone', 'Claw Ridge', 'Lizard Den',
    'Dragon Gate', 'Turtle Beach', 'Horn Hill', 'Footprint Field', 'Basking Bluff', 'Roar Valley', 'Spike Castle', 'Feather Fork',
    'Hatchling Home', 'Sand Bath', 'Thunder Steps', 'Wing Cliff', 'Snake Bend', 'Gecko Wall', 'Long Neck', 'Crocodile Creek'],
  warm: ['Furry Hill', 'Burrow Town', 'Whisker Bay', 'Paw Point', 'Milk Meadow', 'Mammoth Gate', 'Snow Den', 'Warm Nose',
    'Howl Hill', 'Hoof Harbour', 'Bat Cave', 'Tusk Rock', 'Cub Corner', 'Antler Woods', 'Beaver Bridge', 'Squeak Street',
    'Woolly Village', 'Hedgehog Hollow', 'Fluffy Tail', 'Winter Coat', 'Mole Hole', 'Otter Pool', 'Steppe Camp', 'Cosy Cave']
};
