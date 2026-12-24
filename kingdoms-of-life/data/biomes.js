'use strict';

// Kingdoms of Life — biomes and their conditions (spec/world.md › Biomes and conditions). A biome has a letter (the
// map grids in data/maps/), a colour, its conditions now (`cond`) and after the chapter's catastrophe (`condAfter`;
// null = it vanishes and becomes impassable), the move cost for stacks that can live there, the light (photosynthesis;
// `photo` multiplies it, as in the sunlit Shallows) and what it gives (`gives`, a short English text). `rock` is the impassable rim and islands of every map. Which
// biome changes how is also per chapter (data/chapters.js `changes`): chapter 1's values are the ones here.
// Used by sim/map.js, sim/path.js, sim/habitat.js, render/adventure.js, the cards and the tools.

const CONDITIONS = {
  cold: { name: 'Cold', icon: '❄', adaptation: 'coldTolerance', what: 'water colder than 5 °C' },
  depth: { name: 'Depth', icon: '⬇', adaptation: 'deepDwelling', what: 'dark, cold and high pressure' },
  stagnant: { name: 'Stagnant water', icon: '◌', adaptation: 'thriftyBreathing', what: 'the water does not mix and holds little oxygen' },
  // session 11a, chapter 2 (spec/chapter2.md › 5.1): the two realms — `realm: true`, hard in session 11b (an army
  // cannot enter a tile of a realm one of its stacks does not tolerate; soft until then); a creature's realm is in its
  // `tol` (every creature of chapter 1 has 'water'). A realm icon is shown only in a chapter that has both realms
  // (sim/habitat.js twoRealms). Dry (☀) is soft like the others.
  water: { name: 'Water', icon: '💧', realm: true, what: 'under water: breathing with gills' },
  land: { name: 'Land', icon: '🐾', realm: true, what: 'out of water: breathe air and carry your own weight' },
  drought: { name: 'Dry', icon: '☀', adaptation: 'waterSaving', what: 'far from water the body dries out' },
  // session 12a, chapter 3 (spec/chapter3.md › 5.1): Acidic water, soft like ❄ ⬇ ◌; only the Cold Sea gets it, at the
  // end (the Great Dying). A limestone body never gets Acid Resistance as its variant.
  acid: { name: 'Acidic water', icon: '⚗', adaptation: 'acidResistance', what: 'the water is sour: shells of limestone dissolve' },
  // session 14a, chapter 5 (spec/chapter5.md › 5.1, decisions 9–10): Dark, soft like ❄; only at the end of chapter 5 (the
  // dark winter after the asteroid), on every biome with light. No adaptation gives it (`adaptation: null`): a creature
  // tolerates it by its own way of life, `dark` in its `tol` with the reason in `darkWhy` (data/units.js)
  dark: { name: 'Dark', icon: '🌑', adaptation: null, what: 'no light reaches the ground or the sea: nothing makes fresh food' },
  // session 16a, chapter 6 (spec/chapter6.md › 5.1, 9.1, decisions 8–9): Hard frost, soft like ❄; at the end of chapter 6
  // (the Last Glacial Maximum). It includes ❄ (`includes`): a creature that tolerates 🧊 tolerates ❄ too (sim/habitat.js
  // tolOf), and a biome with 🧊 lists only 🧊. A creature lives in it by its own way of life, `severeCold` in its `tol`
  // with the reason in `iceWhy` (data/units.js); the Warm Fur or Feathers adaptation is offered only to a warm-blooded
  // creature without it
  severeCold: { name: 'Hard frost', icon: '🧊', adaptation: 'warmCoat', includes: ['cold'], what: 'frost far below zero, snow for most of the year' }
};

const BIOMES = {
  shallows: { letter: 'W', name: 'Warm Shallows', color: '#4fc3c8', pattern: 'ripple', cond: [], condAfter: null, move: 1, light: 3, photo: 1.5,
    gives: 'Much light: photosynthesis × 1.5. The capital is here.' },
  reef: { letter: 'R', name: 'Ancient Reef', color: '#d9a066', pattern: 'coral', cond: [], condAfter: null, move: 1.5, light: 3,
    gives: 'Much light: photosynthesis. Limestone (C). Obstacles in battle.' },
  equator: { letter: 'E', name: 'Equatorial Sea', color: '#3fb58a', pattern: 'ripple', cond: [], condAfter: [], move: 1, light: 3,
    gives: 'Warm and safe, but far away and guarded. The Lair of the Master of the Era.' },
  mud: { letter: 'M', name: 'Muddy Floor', color: '#8a7a55', pattern: 'dots', cond: ['stagnant'], condAfter: ['cold'], move: 1.5, light: 1,
    gives: 'The mud is rich in nitrogen and phosphorus.' },
  cold: { letter: 'C', name: 'Cold Sea', color: '#7fa7d9', pattern: 'ripple', cond: ['cold'], condAfter: ['cold'], move: 1, light: 2,
    gives: 'Cold water holds more oxygen.' },
  depths: { letter: 'D', name: 'Depths', color: '#2c4a7a', pattern: 'dots', cond: ['depth'], condAfter: ['depth'], move: 1.5, light: 0,
    gives: 'Phosphorites (P).' },
  smokers: { letter: 'B', name: 'Black Smokers', color: '#3b3045', pattern: 'chimney', cond: ['depth', 'stagnant'], condAfter: ['depth', 'stagnant'], move: 1.5, light: 0,
    gives: 'Chemosynthesis: sugar without light.' },
  // ───── chapter 2 "Onto Land" (session 11a, spec/chapter2.md › 5.2): no `letter` — the map's own `legend`
  // (data/maps/ch2.js) names them; `chapter: 2`. `noSite`: a narrow tile kind where no settlement stands (the river,
  // the fords). The catastrophe's changes are in data/chapters.js (two pulses; the final state in `changes`). `water`
// (session 11c): the Water a day of a land colony there (sim/colony.js colonyWater).
  shelf: { chapter: 2, name: 'Shelf Sea', color: '#3f9fc4', pattern: 'ripple', cond: ['water'], condAfter: null, move: 1, light: 3,
    gives: 'Much light: photosynthesis. The Upwelling. The Lair of the Master of the Era.' },
  greatReef: { chapter: 2, name: 'Great Reef', color: '#e0ad6a', pattern: 'coral', cond: ['water'], condAfter: null, move: 1.5, light: 3,
    gives: 'Much light: photosynthesis. Limestone (C). The richest site, and the first to die.' },
  deepBasin: { chapter: 2, name: 'Deep Basin', color: '#2a4775', pattern: 'dots', cond: ['water', 'depth'], condAfter: ['water', 'depth'], move: 1.5, light: 0,
    gives: 'Far and quiet: cool deep water keeps its oxygen.' },
  coast: { chapter: 2, name: 'Tidal Coast', color: '#c9b37a', pattern: 'sand', cond: [], condAfter: ['land'], move: 1, light: 3,
    gives: 'Where water and land meet: both realms can stand here. River Silt (P). The capital is here.' },
  swamp: { chapter: 2, name: 'River and Swamp', color: '#5f8a63', pattern: 'reeds', cond: ['water', 'stagnant'], condAfter: ['water', 'stagnant'], move: 1.5, light: 2,
    gives: 'The water road into the land. Swamp Mud (N).' },
  river: { chapter: 2, name: 'River', color: '#4f9fb8', pattern: 'flow', cond: ['water', 'stagnant'], condAfter: ['water', 'stagnant'], move: 0.75, light: 2, noSite: true,
    gives: 'A road for water creatures, a wall for land creatures. Land armies cross it at a ford.' },
  forest: { chapter: 2, name: 'First Forest', color: '#3f7a3a', pattern: 'trees', cond: ['land'], condAfter: ['land', 'cold'], move: 1.5, light: 2, water: 4,
    gives: 'Plant Litter (C) and Soil Bacteria (N). Trunks are obstacles in battle.' },
  upland: { chapter: 2, name: 'Dry Upland', color: '#b39a6b', pattern: 'stones', cond: ['land', 'drought'], condAfter: ['land', 'drought'], move: 1.25, light: 3, water: 2,
    gives: 'Open, dry ground. Weathered Rock (P).' },
  ford: { chapter: 2, name: 'Ford', color: '#8fb3a6', pattern: 'ford', cond: [], condAfter: [], move: 1, light: 2, noSite: true,
    gives: 'A shallow place: land armies cross the river here, water armies swim through.' },
  // ───── chapter 3 "Forests and Giants" (session 12a, spec/chapter3.md › 5.2): no `letter` (data/maps/ch3.js `legend`);
  // the River and the Ford of chapter 2 come again. `condAfter` is the state at the end (the last pulse); pulse 1 dries
  // the Coal Swamp (data/chapters.js). The Coal Swamp has no realm condition: both realms meet there, like chapter 2's
  // Tidal Coast; its `water` counts once it is dry land. The ice sheet is impassable, like rock.
  coalSwamp: { chapter: 3, name: 'Coal Swamp', color: '#4d6b3c', pattern: 'scaleTrees', cond: ['stagnant'], condAfter: ['land', 'drought'], move: 1.5, light: 2, water: 2,
    gives: 'Giant trees stand in warm water: both realms meet here. Peat (C) and Swamp Mud (N). The capital is here.' },
  shelf3: { chapter: 3, name: 'Warm Shelf Sea', color: '#3fa6c2', pattern: 'ripple', cond: ['water'], condAfter: null, move: 1, light: 3,
    gives: 'Much light: photosynthesis. The Upwelling (N, P).' },
  crinoids: { chapter: 3, name: 'Sea-lily Meadow', color: '#c99a8a', pattern: 'stalks', cond: ['water'], condAfter: null, move: 1.5, light: 3,
    gives: 'Sea lilies cover the floor. Their stems make limestone (C).' },
  deepOcean: { chapter: 3, name: 'Deep Ocean', color: '#263f6c', pattern: 'dots', cond: ['water', 'depth'], condAfter: ['water', 'depth', 'stagnant'], move: 1.5, light: 0,
    gives: 'Dark, far and deep. Phosphorite (P).' },
  coldSea: { chapter: 3, name: 'Cold Sea', color: '#86acd6', pattern: 'ripple', cond: ['water', 'cold'], condAfter: ['water', 'acid'], move: 1, light: 2,
    gives: 'Near the ice of the South Pole. The Cold Upwelling (N, P).' },
  upland3: { chapter: 3, name: 'Dry Upland', color: '#b89a68', pattern: 'stones', cond: ['land', 'drought'], condAfter: ['land', 'drought'], move: 1.25, light: 3, water: 2,
    gives: 'Open, dry ground far from the sea. Weathered Rock (P). The Lair of the Master of the Era.' },
  southForest: { chapter: 3, name: 'Southern Forest', color: '#4f7d68', pattern: 'tongueTrees', cond: ['land', 'cold'], condAfter: ['land', 'drought'], move: 1.5, light: 2, water: 4,
    gives: 'Cold forests of Glossopteris near the ice. Glossopteris Litter (C).' },
  ice: { chapter: 3, name: 'Ice sheet', color: '#e9f1f6', pattern: 'ice', cond: [], condAfter: [], move: 0, light: 0, impassable: true,
    gives: 'The ice of the South Pole. Nobody can cross it.' },
  // ───── chapter 4 "Dawn of the Reptiles" (session 13a, spec/chapter4.md › 5.2): no `letter` (data/maps/ch4.js
  // `legend`); the River and the Ford of chapter 2 come again. The Rift Valley has no realm condition (lakes and shores:
  // both realms meet there, and a colony there needs no Water); it dies under lava at the end. The Lake Basin is a salt
  // flat until pulse 1 floods it (data/chapters.js). Session 13c, the monsoon (sim/water.js): `rain` is a land
  // colony's Water a day in a wet and a dry week (`water` the wet week's, for the tools); the wadi's `byWeek` its
  // conditions in a wet week (a river tile, 💧) and a dry one (desert, 🐾 ☀), drawn so by the week (`wadi` pattern);
  // `nearWater` — the rift's lakes are near water for a colony beside them.
  rift: { chapter: 4, name: 'Rift Valley', color: '#7b8f5e', pattern: 'riftLakes', cond: [], condAfter: null, move: 1.25, light: 3, nearWater: true,
    gives: 'Lakes and reeds in a long valley: both realms meet here. Horsetail Reeds (C) and Lake Mud (N, P). The capital is here.' },
  lakeBasin: { chapter: 4, name: 'Lake Basin', color: '#ddd3bd', pattern: 'saltFlat', cond: ['land', 'drought'], condAfter: ['water', 'acid'], move: 1.25, light: 3, water: 0,
    gives: 'A dry salt flat: the little water here is too salty to drink. Heavy rain could make it a lake.' },
  desert: { chapter: 4, name: 'Red Desert', color: '#c47b4f', pattern: 'dunes', cond: ['land', 'drought'], condAfter: ['land', 'drought'], move: 1.5, light: 3, water: 2, rain: { wet: 2, dry: 0 },
    gives: 'Red sand and rock far from the sea, hot and dry. Weathered Rock (P). The Lair of the Master of the Era.' },
  upland4: { chapter: 4, name: 'Conifer Upland', color: '#5d8350', pattern: 'conifers', cond: ['land'], condAfter: ['land', 'drought'], move: 1.25, light: 3, water: 4, rain: { wet: 4, dry: 2 },
    gives: 'Tall conifers where the river begins. Conifer Litter (C).' },
  polar4: { chapter: 4, name: 'Polar Forest', color: '#4b7266', pattern: 'forkLeaves', cond: ['land', 'cold'], condAfter: ['land', 'cold'], move: 1.5, light: 2, water: 4,
    gives: 'Forests in the far north: no ice, but long dark winters. Dicroidium Litter (C).' },
  tethys: { chapter: 4, name: 'Tethys Sea', color: '#36b1be', pattern: 'reefs', cond: ['water'], condAfter: null, move: 1, light: 3,
    gives: 'A warm sea with reefs. The Upwelling (N, P) and Reef Limestone (C).' },
  boreal: { chapter: 4, name: 'Boreal Sea', color: '#7fa4cc', pattern: 'floes', cond: ['water', 'cold'], condAfter: ['water', 'cold'], move: 1, light: 2,
    gives: 'A cold sea in the far north. The Cold Upwelling (N, P).' },
  panthalassa: { chapter: 4, name: 'Panthalassa Deep', color: '#233e6c', pattern: 'dots', cond: ['water', 'depth'], condAfter: ['water', 'depth', 'stagnant'], move: 1.5, light: 0,
    gives: 'The huge ocean round Pangaea: dark and deep. Phosphorite (P).' },
  wadi: { chapter: 4, name: 'Wadi', color: '#c47b4f', pattern: 'wadi', cond: ['land', 'drought'], condAfter: ['land', 'drought'], byWeek: { wet: ['water'], dry: ['land', 'drought'] },
    move: 1, light: 3, noSite: true, gives: 'A dry river bed. After heavy rain it fills with water for a while.' },
  // ───── chapter 5 "Age of Dinosaurs" (session 14a, spec/chapter5.md › 5.2): no `letter` (data/maps/ch5.js `legend`);
  // the River and the Ford of chapter 2 come again. The Delta has no realm condition (channels and banks: both realms
  // meet there, and a colony there is near water); it is the capital's biome and turns 🌑 at the end, like every biome
  // with light. The Lowland is the land bridge until pulse 1 floods it; the Reef Shelf dies at the impact; the Deep
  // Ocean was dark already and does not change. `condAfter` is the state at the end (data/chapters.js `changes`).
  delta: { chapter: 5, name: 'Delta', color: '#6f9a63', pattern: 'deltaChannels', cond: [], condAfter: ['dark'], move: 1.25, light: 3, nearWater: true,
    gives: 'Rivers split into many channels by the sea: both realms meet here. Delta Mud (N, P) and Swamp Cypress Litter (C). The capital is here.' },
  conifer5: { chapter: 5, name: 'Conifer Forest', color: '#4f7c48', pattern: 'conifers', cond: ['land'], condAfter: ['land', 'dark'], move: 1.25, light: 3, water: 4,
    gives: 'Tall conifers where the giant plant eaters walk. The Dung Field (N, P) and Conifer Litter (C). The Lair of the Master of the Era.' },
  polar5: { chapter: 5, name: 'Polar Forest', color: '#5a7f78', pattern: 'polarTrees', cond: ['land', 'cold'], condAfter: ['land', 'cold', 'dark'], move: 1.5, light: 2, water: 4,
    gives: 'Forests near the North Pole: no ice, but months of winter night. Dinosaurs lived here too.' },
  gondwana: { chapter: 5, name: 'Gondwana Plain', color: '#c8a466', pattern: 'dryPlain', cond: ['land', 'drought'], condAfter: ['land', 'drought', 'dark'], move: 1.5, light: 3, water: 2,
    gives: 'The dry plain of the southern continent, where giant dinosaurs laid their eggs. Weathered Rock (P).' },
  lowland: { chapter: 5, name: 'Lowland', color: '#94b26a', pattern: 'lowFerns', cond: ['land'], condAfter: ['water', 'dark'], move: 1, light: 3, water: 4,
    gives: 'A low land bridge between the two continents. If the sea rises, it will be under water.' },
  chalkSea: { chapter: 5, name: 'Chalk Sea', color: '#7fcfc8', pattern: 'chalkFlecks', cond: ['water'], condAfter: ['water', 'dark'], move: 1, light: 3,
    gives: 'A warm, shallow sea, milky with tiny algae in chalk plates. Chalk Ooze (C).' },
  polarSea: { chapter: 5, name: 'Polar Sea', color: '#7d9ec6', pattern: 'floes', cond: ['water', 'cold'], condAfter: ['water', 'cold', 'dark'], move: 1, light: 2,
    gives: 'A cold sea in the far north. The Upwelling (N, P).' },
  shelf5: { chapter: 5, name: 'Reef Shelf', color: '#33a9b6', pattern: 'rudists', cond: ['water'], condAfter: null, move: 1.25, light: 3,
    gives: 'The richest sea: reefs built by clams shaped like cups. Rudist Reef (C).' },
  deep5: { chapter: 5, name: 'Deep Ocean', color: '#22406e', pattern: 'dots', cond: ['water', 'depth'], condAfter: ['water', 'depth'], move: 1.5, light: 0,
    gives: 'The young Atlantic: dark, cold and deep. Phosphorite (P).' },
  // ───── chapter 6 "Age of Mammals" (session 16a, spec/chapter6.md › 5.2): no `letter` (data/maps/ch6.js `legend`);
  // the River and the Ford come again. The Lake Forest is the capital's biome (its tile is a harbour); the Amber Forest
  // and Antarctica die under the ice sheets (`dies`: impassable then, `deadPassable: false`); the Shallow Shelf is sea
  // until the sea falls (`dries`), then land; at the end 🧊 lies on the north. `condAfter` is the state at the end
  // (data/chapters.js `changes`).
  lakeForest: { chapter: 6, name: 'Lake Forest', color: '#5f9a5a', pattern: 'leafTrees', cond: ['land'], condAfter: ['land', 'severeCold'], move: 1.25, light: 3, water: 4,
    gives: 'Warm forests round lakes, like Messel in Germany. Lake Mud (N, P) and Leaf Litter (C). The capital is here.' },
  scandia: { chapter: 6, name: 'Amber Forest', color: '#4b7558', pattern: 'amberTrees', cond: ['land'], condAfter: null, move: 1.25, light: 3, water: 4,
    gives: 'The forests of Scandinavia, whose resin became Baltic amber. Amber Resin (C). The ice sheet will cover it.' },
  steppe: { chapter: 6, name: 'Steppe', color: '#a8a466', pattern: 'grassTufts', cond: ['land'], condAfter: ['land', 'severeCold'], move: 1, light: 3, water: 3,
    gives: 'The wide grassland of Asia, later the cold mammoth steppe. Big herds and their hunters.' },
  savanna: { chapter: 6, name: 'Savanna', color: '#c4a85c', pattern: 'acacias', cond: ['land'], condAfter: ['land', 'drought'], move: 1, light: 3, water: 2,
    gives: 'The grassland of Africa with lone trees. Weathered Rock (P).' },
  rainforest: { chapter: 6, name: 'Rainforest', color: '#2f7a46', pattern: 'jungle', cond: ['land'], condAfter: ['land'], move: 1.5, light: 3, water: 4,
    gives: 'The warm, wet forest of Africa. It stays green through the ice age.' },
  antarctica: { chapter: 6, name: 'Antarctica', noThe: true, color: '#c9d9e3', pattern: 'ice', cond: ['land', 'cold'], condAfter: null, move: 1.5, light: 2, water: 2,
    gives: 'The land of the South Pole, still with forests. The ice sheet will cover it.' },
  shelf6: { chapter: 6, name: 'Shallow Shelf', color: '#5cb5c2', pattern: 'ripple', cond: ['water'], condAfter: ['land', 'severeCold'], move: 1, light: 3,
    gives: 'A shallow sea between the lands. When the sea falls it becomes land: a bridge to America.' },
  prairie: { chapter: 6, name: 'Prairie', color: '#b8ad6a', pattern: 'dryPlain', cond: ['land'], condAfter: ['land', 'drought'], move: 1, light: 3, water: 2,
    gives: 'The grassland of North America, on the far side. The Lair of the Master of the Era at La Brea.' },
  coast6: { chapter: 6, name: 'Coastal Sea', color: '#4f9cbd', pattern: 'kelp', cond: ['water'], condAfter: ['water', 'cold'], move: 1, light: 3,
    gives: 'The North Sea and the Baltic. The Kelp Forest (C).' },
  polar6: { chapter: 6, name: 'Polar Sea', color: '#7d9ec6', pattern: 'floes', cond: ['water', 'cold'], condAfter: ['water', 'severeCold'], move: 1, light: 2,
    gives: 'The cold seas of the north and the south. The Whale Pump (N, P).' },
  deep6: { chapter: 6, name: 'Deep Ocean', color: '#22406e', pattern: 'dots', cond: ['water', 'depth'], condAfter: ['water', 'depth'], move: 1.5, light: 0,
    gives: 'The open ocean: dark, cold and deep. Phosphorite (P).' },
  rock: { letter: '#', name: 'Rocks', color: '#5d5348', pattern: 'rock', cond: [], condAfter: [], move: 0, light: 0, impassable: true,
    gives: 'Nobody can swim through rock.' }
};
// letter → biome id (the map grids)
const BIOME_BY_LETTER = Object.fromEntries(Object.entries(BIOMES).filter(([, b]) => b.letter).map(([id, b]) => [b.letter, id]));
