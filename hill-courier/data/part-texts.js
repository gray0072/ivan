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
  tracks: { name: 'Tracks', good: 'mud, deep snow, ditches', bad: 'slow' },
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
  pipes: 'Pipes', anvil: 'Anvil', bear: 'Sleeping bear', fireworks: 'Fireworks', lamp: 'The lamp', drone: 'SkyDrop'
};

const SURFACE_TEXT = {
  grass: 'Grass', dirt: 'Dirt road', rock: 'Rock', mud: 'Mud', sand: 'Sand', snow: 'Snow', ice: 'Ice', water: 'Water', metal: 'Metal',
  lava: 'Lava', bridge: 'Bridge', tunnel: 'Low tunnel', wall: 'Wall'
};

// the named shapes of the album: what the machine is like, a hint that never gives the steps
const BLUEPRINT_TEXT = {
  dachshund: { name: 'Dachshund', hint: 'Long and low. Good friends with steep hills.' },
  grasshopper: { name: 'Grasshopper', hint: 'Tall, on big wheels. Steps over everything.' },
  mosquito: { name: 'Mosquito', hint: 'Short and light. Quick and a little nervous.' },
  bull: { name: 'Bull', hint: 'Long and heavy. Nobody argues with it.' },
  giraffe: { name: 'Giraffe', hint: 'Sees far. Falls far, too.' },
  kangaroo: { name: 'Kangaroo', hint: 'Small feet in front, big feet behind.' },
  mole: { name: 'Mole', hint: 'So low that a tunnel feels like home.' },
  chopper: { name: 'Chopper', hint: 'A big wheel far in front and plenty of style.' }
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

const UPGRADE_TEXT = {
  engine: { name: 'Engine', glyph: 'petrol', good: 'pulls a little stronger' },
  grip: { name: 'Grip', glyph: 'plain', good: 'the wheels slip less' },
  suspension: { name: 'Springs', glyph: 'spring', good: 'softer landings' },
  energy: { name: 'Energy', glyph: 'energy', good: 'goes a little farther' }
};
// What a run pays (Progress.pay): the coins of the road, every star and every hidden parcel in full (RULES) the first time; a road
// that is delivered already and the endless one pay `again` a coin, so that nobody has to drive No. 1 forty times to be rich.
// A new delivery brings about 125 coins, so the prices give a new upgrade about every second delivery and last until region 6
// (tools/coins-check.js).
const PAY = { again: 2 };
// coins for level 1, 2, 3 of an upgrade
const UPGRADE_PRICES = [140, 290, 460];
