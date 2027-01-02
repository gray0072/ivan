'use strict';

// Hill Courier — what the garage says about each part, in few words: the name, what it is good at, what it is bad at. The
// figures are in data/parts.js. Every text here is a key of the language tables (checked by tools/texts-check.js).

const PART_TEXT = {
  // engines
  petrol: { name: 'Petrol', good: 'even and simple', bad: 'never the best' },
  diesel: { name: 'Diesel', good: 'pulls up steep hills', bad: 'heavy and slow' },
  electric: { name: 'Electric', good: 'full pull at once, charges downhill', bad: 'needs a battery' },
  turbo: { name: 'Turbo', good: 'the fastest', bad: 'wakes up late, gets hot' },
  // energies
  tankS: { name: 'Small tank', good: 'light', bad: 'soon empty' },
  tankL: { name: 'Large tank', good: 'goes far', bad: 'heavy, the fuel sloshes' },
  batLight: { name: 'Light battery', good: 'weighs almost nothing', bad: 'a small charge' },
  batHeavy: { name: 'Heavy battery', good: 'goes far, holds the machine down', bad: 'very heavy' },
  batQuick: { name: 'Quick battery', good: 'charges a lot downhill', bad: 'a small store' },
  batSolar: { name: 'Solar battery', good: 'charges while you drive', bad: 'sleeps in caves and at night' },
  // running gears
  plain: { name: 'Plain wheels', good: 'fair everywhere', bad: 'the best nowhere' },
  fast: { name: 'Fast wheels', good: 'speed and rock', bad: 'slide on ice, sink in mud' },
  tracks: { name: 'Tracks', good: 'mud, sand, deep snow, ditches', bad: 'slow' },
  sticky: { name: 'Sticky wheels', good: 'walls and even ceilings', bad: 'sand clogs them' },
  studs: { name: 'Studs', good: 'ice', bad: 'slow on rock' },
  // gadgets
  winch: { name: 'Winch', good: 'pulls you out and up', bad: 'only when you stand still' },
  wing: { name: 'Wing', good: 'long and calm jumps', bad: 'the wind loves it too' },
  booster: { name: 'Booster', good: 'one big push', bad: 'eats energy' },
  floats: { name: 'Floats', good: 'water', bad: 'wide and slow' },
  magnet: { name: 'Cargo magnet', good: 'holds the cargo', bad: 'eats energy' },
  spring: { name: 'Jump spring', good: 'jumps on the spot', bad: 'the landing is yours' }
};

const CARGO_TEXT = {
  crate: 'Crate', melon: 'Watermelon', cake: 'Cake', aquarium: 'Aquarium', sheep: 'Sheep', balloons: 'Balloons', eggs: 'Eggs',
  pipes: 'Pipes', anvil: 'Anvil', bear: 'Sleeping bear', fireworks: 'Fireworks', bell: 'Church bell', lamp: 'The lamp', drone: 'SkyDrop'
};

const SURFACE_TEXT = {
  grass: 'Grass', dirt: 'Dirt road', rock: 'Rock', mud: 'Mud', bog: 'Bog', sand: 'Sand', dust: 'Moon dust', snow: 'Snow', ice: 'Ice', glaze: 'Mirror ice', slime: 'Snail slime', water: 'Water', salt: 'Salt water', metal: 'Metal',
  lava: 'Lava', bridge: 'Bridge', tunnel: 'Low tunnel', wall: 'Wall'
};

// the named shapes of the album: what the machine is like, a hint that never gives the steps
const BLUEPRINT_TEXT = {
  dachshund: { name: 'Dachshund', line: 'Arrives in two parts: first the nose, and much later the rest.', riddle: 'It climbs the steepest hill, but it cannot look over the grass.' },
  grasshopper: { name: 'Grasshopper', line: 'Steps over everything, even over good advice.', riddle: 'Others drive round a stone. This one only lifts its feet.' },
  mosquito: { name: 'Mosquito', line: 'Quick and a little nervous. The mud does not even notice it.', riddle: 'There is so little of it that a bridge forgets to count it.' },
  bull: { name: 'Bull', line: 'Nobody argues with it. Bridges tried, but not for long.', riddle: 'Very long, and it has put on everything heavy that hung in the garage.' },
  giraffe: { name: 'Giraffe', line: 'Sees far. Falls far, too.', riddle: 'Its head is in the clouds, and its shoes are small.' },
  kangaroo: { name: 'Kangaroo', line: 'It does not hop. But everybody asks.', riddle: 'Little hands in front, big feet behind, and a passenger in the pouch.' },
  mole: { name: 'Mole', line: 'So low that a tunnel feels like home.', riddle: 'Tiny feet, belly on the ground. It has never seen the sky and does not miss it.' },
  chopper: { name: 'Chopper', line: 'Always looks as if it drove into the sunset. Even at breakfast.', riddle: 'Very long. A giant runs in front, a button rolls behind.' }
};

// the paints of the workshop; the colours themselves are PAINTS in art/palettes.js, `color` is only for the button
const PAINT_SHOP = [
  { id: 'red', name: 'Post red', color: '#e8463a', price: 0 },
  { id: 'yellow', name: 'Sunny yellow', color: '#f7c531', price: 60 },
  { id: 'green', name: 'Frog green', color: '#58b04a', price: 60 },
  { id: 'blue', name: 'Sky blue', color: '#3f8fe0', price: 60 },
  { id: 'orange', name: 'Carrot', color: '#f58a2c', price: 100 },
  { id: 'pink', name: 'Bubble gum', color: '#f27da8', price: 100 },
  { id: 'violet', name: 'Plum', color: '#8a63d2', price: 100 },
  { id: 'white', name: 'Vanilla', color: '#f4eee2', price: 150 },
  { id: 'black', name: 'Midnight', color: '#4a4458', price: 150 },
  { id: 'gold', name: 'Pure gold', color: '#e5b13a', price: 500 }
];

// the upgrades of the workshop in its order. Their figures: upgradeValue(), their prices: UPGRADE_PRICES, both in constants.js
const UPGRADE_TEXT = {
  engine: { name: 'Engine', glyph: 'petrol', good: 'pulls stronger' },
  grip: { name: 'Grip', glyph: 'plain', good: 'the wheels slip less' },
  suspension: { name: 'Springs', glyph: 'suspension', good: 'softer landings' },
  energy: { name: 'Energy', glyph: 'energy', good: 'goes farther' },
  air: { name: 'Turning in the air', glyph: 'noseUp', good: 'the pedals turn it faster' },
  straps: { name: 'Straps', glyph: 'straps', good: 'knocks hurt the cargo less' },
  catcher: { name: 'Coin catcher', glyph: 'catcher', good: 'more coins, drawn to you' },
  gadgets: { name: 'Gadgets', glyph: 'winch', good: 'all of them are stronger' }
};
