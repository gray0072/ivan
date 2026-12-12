'use strict';

// Sky Hub — everything the player can build (SPEC.md › What can be built; the type ids and footprints of
// spec/contracts.md § 1) and the build bar's tools. Prices are at the country price level 1 (Sweden) on the mainland:
// sim/placement.js multiplies them by the country's `price` and the site's `buildMul`. The terminals' own numbers are in
// data/terminals.js. Read by sim/ (placement, construction, finance, actions), ui/buildbar.js, ui/cards.js and the tools.
//
// A building type:
//   name, tab (BUILD_TABS), price, w × h (tiles at dir 0; oriented ones swap them at dir 1 and 3), oriented, tall
//   (never in an approach zone), nights to build (0 = at once), unlock (rank), snowOnly (only in countries with snow),
//   upkeep (share of the price a year), staff, gives (one line for the card),
//   needs: what it must touch to work, warned on its card — 'road' (a road linked to the highway), 'taxi' (the taxi
//   network linked to a runway), 'apron' (an apron tile), 'airside' + 'landside' (a terminal: apron in front, road behind),
//   onApron: stands, on apron tiles only;
//   joins: the pavement a building meets (sim/facing.js) — { front, back } a kind each ('air' a taxiway or an apron, 'apron', 'road'; the
//   front is the side `dir` names: doors, gate, airside), or { any } on every side; the ghost turns an oriented building's front to it;
//   upgrades: bought from the card — { key: { name, price, unlock, max, staff, after (another upgrade first),
//   contact (a stand next to a terminal's airside only), gives } }.
// A tile layer (taxiway, apron, road, fence) has `layer` and a price per tile.
// A runway's price, nights and unlock are by length (m); its footprint is RUNWAY_TILES[len] × 1 along its axis.

const BUILD_TABS = [
  { id: 'runways', name: 'Runways & taxiways' },
  { id: 'terminals', name: 'Terminals' },
  { id: 'apron', name: 'Apron' },
  { id: 'services', name: 'Services' },
  { id: 'roads', name: 'Roads & parking' },
  { id: 'other', name: 'Other' }
];

const BUILDINGS = {
  runway: {
    name: 'Runway', tab: 'runways', oriented: false, tall: false,
    price: { 1800: 90 * MIO, 2500: 180 * MIO, 3300: 320 * MIO },
    nights: { 1800: 2, 2500: 3, 3300: 4 },
    unlock: { 1800: 1, 2500: 2, 3300: 4 },
    upkeep: 0.03, staff: 4, needs: [],
    gives: 'Where planes land and take off; the longer, the bigger the planes',
    upgrades: {
      lights: { name: 'Runway lights', price: 15 * MIO, unlock: 1, max: 1, staff: 1, gives: 'Flights in the dark' },
      ils: { name: 'ILS', price: 15 * MIO, unlock: 2, max: 1, staff: 1, after: 'lights', gives: 'Landings in fog' }
    }
  },
  taxiway: { name: 'Taxiway', tab: 'runways', layer: 'taxiway', price: 1 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Links the stands to a runway; a parallel taxiway gives more flights an hour' },
  apron: { name: 'Apron', tab: 'apron', layer: 'apron', price: 3 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Room for the stands' },
  road: { name: 'Road', tab: 'roads', layer: 'road', price: 0.3 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Links the terminals and the car parks to the highway' },
  fence: { name: 'Fence', tab: 'other', layer: 'fence', price: 0.05 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Keeps people and animals off the airside' },

  standC: { name: 'Stand C', tab: 'apron', price: 4 * MIO, w: 1, h: 1, oriented: false, tall: false, nights: 0, unlock: 1,
    upkeep: 0.03, staff: 0, onApron: true, needs: ['taxi'], gives: 'A place for an A320 or a 737',
    upgrades: { bridge: { name: 'Jet bridge', price: 25 * MIO, unlock: 3, max: 1, staff: 1, contact: true, gives: 'Faster boarding, happier passengers' } } },
  standE: { name: 'Stand E', tab: 'apron', price: 10 * MIO, w: 2, h: 2, oriented: false, tall: false, nights: 0, unlock: 3,
    upkeep: 0.03, staff: 0, onApron: true, needs: ['taxi'], gives: 'A place for a 787, a 777 or an A330',
    upgrades: { bridge: { name: 'Jet bridge', price: 25 * MIO, unlock: 3, max: 1, staff: 1, contact: true, gives: 'Faster boarding; long-haul flights need it' } } },
  standF: { name: 'Stand F', tab: 'apron', price: 18 * MIO, w: 2, h: 2, oriented: false, tall: false, nights: 0, unlock: 5,
    upkeep: 0.03, staff: 0, onApron: true, needs: ['taxi'], gives: 'A place for an A380',
    upgrades: { bridge: { name: 'Jet bridge', price: 25 * MIO, unlock: 3, max: 1, staff: 1, contact: true, gives: 'Faster boarding; long-haul flights need it' } } },

  towerS: { name: 'Control tower', tab: 'services', price: 12 * MIO, w: 1, h: 1, oriented: false, joins: { any: 'road' }, tall: true, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 6, needs: ['road'], gives: 'No flights without a tower' },
  towerL: { name: 'Large control tower', tab: 'services', price: 80 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: true, nights: 3, unlock: 4,
    upkeep: 0.04, staff: 18, needs: ['road'], gives: 'More flights an hour; needed for a second runway' },
  fire: { name: 'Fire station', tab: 'services', price: 20 * MIO, w: 3, h: 2, oriented: true, joins: { front: 'air' }, tall: false, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 12, needs: ['taxi'], gives: 'Fire category 6; more trucks up to category 10',
    upgrades: { trucks: { name: 'Fire truck', price: 8 * MIO, unlock: 1, max: 4, staff: 3, gives: 'Fire category +1; long-haul planes need a high one' } } },
  fuel: { name: 'Fuel farm', tab: 'services', price: 15 * MIO, w: 3, h: 2, oriented: true, joins: { front: 'air', back: 'road' }, tall: false, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 4, needs: ['road', 'taxi'], gives: 'Fuel for the planes',
    upgrades: { trucks: { name: 'Fuel truck', price: 2 * MIO, unlock: 1, max: 8, staff: 1, gives: 'Refuels one more plane at a time' } } },
  snowDepot: { name: 'Snow plough depot', tab: 'services', price: 10 * MIO, w: 2, h: 2, oriented: true, joins: { front: 'air' }, tall: false, nights: 1, unlock: 1,
    snowOnly: true, upkeep: 0.04, staff: 4, needs: ['taxi'], gives: 'Clears snow from the runways and the apron',
    upgrades: { ploughs: { name: 'Snow plough', price: 3 * MIO, unlock: 1, max: 8, staff: 1, gives: 'Clears snow faster' } } },
  deice: { name: 'De-icing pad', tab: 'apron', price: 40 * MIO, w: 3, h: 3, oriented: false, joins: { any: 'air' }, tall: false, nights: 1, unlock: 3,
    snowOnly: true, upkeep: 0.04, staff: 6, needs: ['taxi'], gives: 'Faster departures in winter' },
  bagHall: { name: 'Baggage hall', tab: 'apron', price: 30 * MIO, w: 2, h: 2, oriented: true, joins: { front: 'apron', back: 'road' }, tall: false, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 10, needs: ['apron', 'road'], gives: 'Bags onto the flights' },
  bagSystem: { name: 'Baggage sorting system', tab: 'apron', price: 400 * MIO, w: 4, h: 3, oriented: true, joins: { front: 'apron', back: 'road' }, tall: false, nights: 3, unlock: 3,
    upkeep: 0.03, staff: 8, needs: ['apron', 'road'], gives: 'Fewer handlers, fewer lost bags' },
  power: { name: 'Backup power station', tab: 'services', price: 30 * MIO, w: 2, h: 1, oriented: false, joins: { any: 'road' }, tall: false, nights: 1, unlock: 3,
    upkeep: 0.03, staff: 2, needs: ['road'], gives: 'The systems keep working in a power cut' },
  solar: { name: 'Solar field', tab: 'services', price: 40 * MIO, w: 4, h: 4, oriented: false, tall: false, nights: 1, unlock: 4,
    upkeep: 0.02, staff: 0, needs: [], gives: 'A smaller energy bill, a greener score' },

  parking: { name: 'Car park', tab: 'roads', price: 4 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: false, nights: 0, unlock: 1,
    upkeep: 0.05, staff: 1, needs: ['road'], gives: '300 places: parking income' },
  parkingL: { name: 'Multi-storey car park', tab: 'roads', price: 120 * MIO, w: 3, h: 3, oriented: false, joins: { any: 'road' }, tall: true, nights: 3, unlock: 3,
    upkeep: 0.03, staff: 4, needs: ['road'], gives: '2 000 places: parking income' },
  busStop: { name: 'Bus stop', tab: 'roads', price: 10 * MIO, w: 1, h: 1, oriented: true, joins: { front: 'road' }, tall: false, nights: 0, unlock: 2,
    upkeep: 0.03, staff: 0, needs: ['road'], gives: 'Happier passengers, a share of the tickets, fewer cars' },
  rail: { name: 'Railway station', tab: 'roads', price: 1500 * MIO, w: 6, h: 2, oriented: true, joins: { front: 'road' }, tall: true, nights: 8, unlock: 4,
    upkeep: 0.02, staff: 12, needs: ['road'], gives: 'Happier passengers and neighbours, ticket income, less parking' },

  cargo: { name: 'Cargo terminal', tab: 'other', price: 200 * MIO, w: 6, h: 4, oriented: true, joins: { front: 'apron', back: 'road' }, tall: true, nights: 4, unlock: 3,
    upkeep: 0.03, staff: 30, needs: ['road', 'apron'], gives: 'Cargo flights (at night: noise)' },
  hotel: { name: 'Hotel', tab: 'other', price: 150 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: true, nights: 4, unlock: 3,
    upkeep: 0.02, staff: 0, needs: ['road'], gives: 'Rent every month' },
  offices: { name: 'Office block', tab: 'other', price: 80 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: true, nights: 3, unlock: 3,
    upkeep: 0.02, staff: 0, needs: ['road'], gives: 'Rent every month' },

  terminal: { name: 'Terminal', tab: 'terminals', oriented: true, tall: true, upkeep: 0.03, needs: ['airside', 'landside'],
    gives: 'Where passengers check in, pass security and board',
    // round 2 · T2: the refit of a medium or large terminal — the price is a share of the terminal's own (`share`, placement.js upgradeCost), `size` the least size
    upgrades: { refit: { name: 'Refit: more capacity', share: REFIT_PRICE, unlock: REFIT_RANK, max: REFIT_MAX, staff: 0, size: 1, gives: 'More passengers an hour and desks without more land' } } }   // price, staff, nights, unlock by kind and size: data/terminals.js
};

// the build bar's buttons, tab by tab, in order. drag: 'line' (an L from the first tile, like City Builder),
// 'rect' (a rectangle), none = one placement (a runway by its centre and axis, a terminal plot or a building by its
// top corner and dir)
const BUILD_TOOLS = [
  { id: 'runway1800', tab: 'runways', type: 'runway', len: 1800 },
  { id: 'runway2500', tab: 'runways', type: 'runway', len: 2500 },
  { id: 'runway3300', tab: 'runways', type: 'runway', len: 3300 },
  { id: 'taxiway', tab: 'runways', type: 'taxiway', drag: 'line' },
  { id: 'terminalDom', tab: 'terminals', type: 'terminal', kind: 'dom' },
  { id: 'terminalIntl', tab: 'terminals', type: 'terminal', kind: 'intl' },
  { id: 'terminalLcc', tab: 'terminals', type: 'terminal', kind: 'lcc' },
  { id: 'apron', tab: 'apron', type: 'apron', drag: 'rect' },
  { id: 'standC', tab: 'apron', type: 'standC' },
  { id: 'standE', tab: 'apron', type: 'standE' },
  { id: 'standF', tab: 'apron', type: 'standF' },
  { id: 'bagHall', tab: 'apron', type: 'bagHall' },
  { id: 'bagSystem', tab: 'apron', type: 'bagSystem' },
  { id: 'deice', tab: 'apron', type: 'deice' },
  { id: 'towerS', tab: 'services', type: 'towerS' },
  { id: 'towerL', tab: 'services', type: 'towerL' },
  { id: 'fire', tab: 'services', type: 'fire' },
  { id: 'fuel', tab: 'services', type: 'fuel' },
  { id: 'snowDepot', tab: 'services', type: 'snowDepot' },
  { id: 'power', tab: 'services', type: 'power' },
  { id: 'solar', tab: 'services', type: 'solar' },
  { id: 'road', tab: 'roads', type: 'road', drag: 'line' },
  { id: 'parking', tab: 'roads', type: 'parking' },
  { id: 'parkingL', tab: 'roads', type: 'parkingL' },
  { id: 'busStop', tab: 'roads', type: 'busStop' },
  { id: 'rail', tab: 'roads', type: 'rail' },
  { id: 'fence', tab: 'other', type: 'fence', drag: 'line' },
  { id: 'cargo', tab: 'other', type: 'cargo' },
  { id: 'hotel', tab: 'other', type: 'hotel' },
  { id: 'offices', tab: 'other', type: 'offices' },
  { id: 'buyLand', tab: 'other', type: 'buyLand', drag: 'rect', name: 'Buy land', unlock: 1,
    gives: 'More room: land next to yours, by the tile' },
  { id: 'buyHouses', tab: 'other', type: 'buyHouses', drag: 'rect', name: 'Buy houses', unlock: 3,
    gives: 'Houses in a noise footprint: happier neighbours, the land is yours' },
  { id: 'reclaim', tab: 'other', type: 'reclaim', drag: 'rect', name: 'Reclaim land', unlock: RECLAIM_RANK,
    gives: 'Fills the water next to your land with solid ground you can build on, by the tile (costly)' },
  { id: 'bulldoze', tab: 'other', type: 'bulldoze', drag: 'rect', name: 'Bulldozer', unlock: 1,
    gives: 'Demolishes, takes up paving, clears forest' }
];
