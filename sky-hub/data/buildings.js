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
//   why: when and why to build it, one or two plain sentences (round 6 · group 3: shown in the build bar's info panel and on the building's card with
//   the live numbers of sim/buildinfo.js — what it gives now, whether one more is needed; what is written here is what the simulation really does),
//   needs: what it must touch to work, warned on its card — 'road' (a road linked to the highway), 'taxi' (the taxi
//   network linked to a runway), 'apron' (an apron tile), 'airside' + 'landside' (a terminal: apron in front, road behind),
//   onApron: stands, on apron tiles only;
//   joins: the pavement a building meets (sim/facing.js) — { front, back } a kind each ('air' a taxiway or an apron, 'apron', 'road'; the
//   front is the side `dir` names: doors, gate, airside), or { any } on every side; the ghost turns an oriented building's front to it;
//   upgrades: bought from the card — { key: { name, price, unlock, max, staff, after (another upgrade first),
//   contact (a stand next to a terminal's airside only), gives } }.
// A tile layer (taxiway, apron, road, fence) has `layer` and a price per tile.
// A runway's price, nights and unlock are by length (m); its footprint is RUNWAY_TILES[len] × 1 along its axis.
// A road tunnel's footprint is (len + 2) × 1 along its axis (`axis`, `len` the tiles under the ground), but it takes only its two ends
// (eachTile): the tiles between are free for anything; its price is for len 1, TUNNEL_TILE_PRICE more for each further tile.

const BUILD_TABS = [
  { id: 'runways', name: 'Runways & taxiways' },
  { id: 'terminals', name: 'Terminals' },
  { id: 'apron', name: 'Apron' },
  { id: 'services', name: 'Ground services' },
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
    why: 'Nothing flies without a runway. Build a longer one when airlines with bigger aircraft want to come, and a second one when the first is full at the busy hours.',
    upgrades: {
      lights: { name: 'Runway lights', price: 15 * MIO, unlock: 1, max: 1, staff: 1, gives: 'Flights in the dark' },
      ils: { name: 'ILS (landing in fog)', price: 15 * MIO, unlock: 2, max: 1, staff: 1, after: 'lights', gives: 'Landings in fog' }
    }
  },
  taxiway: { name: 'Taxiway', tab: 'runways', layer: 'taxiway', price: 1 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Links the stands to a runway: a stand with no taxiway to one carries no flights',
    why: 'Draw it from the apron to the runway right after them: a stand that no taxiway joins to a runway is never used. A second taxiway does not add flights.' },
  apron: { name: 'Apron', tab: 'apron', layer: 'apron', price: 3 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Room for the stands',
    why: 'Stands are built on the apron: pave it on the terminal\'s plane side before the stands. Pave more when it runs out of free tiles for new stands.' },
  road: { name: 'Road', tab: 'roads', layer: 'road', price: 0.3 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Links the terminals and the car parks to the highway',
    why: 'The terminal, the tower, the fuel farm, the baggage halls and the car parks work only with a road to the highway: draw it early, from the highway to the terminal.' },
  tunnel: { name: 'Road tunnel', tab: 'roads', price: 5 * MIO, oriented: false, tall: false, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0, needs: [],
    gives: 'Takes a road under a taxiway, an apron or anything else',
    why: 'When a road must cross a taxiway: drag from one end to the other, then build the taxiway over the tiles between the ends. Draw a road to each end: a road joins the tunnel only at its ends.' },
  fence: { name: 'Fence', tab: 'other', layer: 'fence', price: 0.05 * MIO, nights: 0, unlock: 1, upkeep: LAYER_UPKEEP, staff: 0,
    gives: 'Marks the airside border; no effect on flights or safety yet',
    why: 'Only for looks: it draws the border of the airside. It changes nothing in the game, and every tile costs upkeep, so it is optional.' },

  standC: { name: 'Stand C', tab: 'apron', price: 4 * MIO, w: 1, h: 1, oriented: false, tall: false, nights: 0, unlock: 1,
    upkeep: 0.03, staff: 0, onApron: true, needs: ['taxi'], gives: 'A place for an A320 or a 737',
    why: 'You need stands first: each parks one plane at a time, so three are the smallest start. Add more when planes wait for a stand at the busy hours.',
    upgrades: { bridge: { name: 'Jet bridge', price: 25 * MIO, unlock: 3, max: 1, staff: 1, contact: true, gives: 'Boards and unloads faster, no stairs truck' } } },
  standE: { name: 'Stand E', tab: 'apron', price: 10 * MIO, w: 2, h: 2, oriented: false, tall: false, nights: 0, unlock: 3,
    upkeep: 0.03, staff: 0, onApron: true, needs: ['taxi'], gives: 'A place for a 787, a 777 or an A330',
    why: 'Build it when an airline with wide-body aircraft (787, 777, A330) wants to come: they do not land without an E stand, a long enough runway ({rwSmall} for a 787 or an A330, {rwBig} for a 777) and fire category {fire}. More of them when the E stands are short at the busy hours.',
    upgrades: { bridge: { name: 'Jet bridge', price: 25 * MIO, unlock: 3, max: 1, staff: 1, contact: true, gives: 'Boards and unloads faster; the long-haul airlines need one' } } },
  standF: { name: 'Stand F', tab: 'apron', price: 18 * MIO, w: 2, h: 2, oriented: false, tall: false, nights: 0, unlock: 5,
    upkeep: 0.03, staff: 0, onApron: true, needs: ['taxi'], gives: 'A place for an A380',
    why: 'Only for the A380, the biggest aircraft: build it when an airline that flies it wants to come, it needs the longest runway and the highest fire category as well.',
    upgrades: { bridge: { name: 'Jet bridge', price: 25 * MIO, unlock: 3, max: 1, staff: 1, contact: true, gives: 'Boards and unloads faster; the long-haul airlines need one' } } },

  towerS: { name: 'Control tower', tab: 'services', price: 12 * MIO, w: 1, h: 1, oriented: false, joins: { any: 'road' }, tall: true, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 6, needs: ['road'], gives: 'No flights without a tower',
    why: 'Build it near the start: nothing flies without a control tower. Put it by the road and out of the runway\'s approach zone.' },
  towerL: { name: 'Large control tower', tab: 'services', price: 80 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: true, nights: 3, unlock: 4,
    upkeep: 0.04, staff: 18, needs: ['road'], gives: 'Half as many take-offs and landings again on every runway',
    why: 'When the only runway is full at the busy hours: a large tower lets every runway carry half as many take-offs and landings again, much cheaper than a second runway.' },
  fire: { name: 'Fire station', tab: 'services', price: 20 * MIO, w: 3, h: 2, oriented: true, joins: { front: 'air' }, tall: false, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 12, needs: ['taxi'], gives: 'Fire category 6; more trucks up to category 10',
    why: 'Nothing flies without a fire station. Later add trucks: a long-haul airline needs category {a} or {b}, and Safety takes points off when the category is below what your biggest aircraft needs.',
    upgrades: { trucks: { name: 'Fire truck', price: 8 * MIO, unlock: 1, max: 4, staff: 3, gives: 'Fire category +1; long-haul planes need a high one' } } },
  fuel: { name: 'Fuel farm', tab: 'services', price: 15 * MIO, w: 3, h: 2, oriented: true, joins: { front: 'air', back: 'road' }, tall: false, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 4, needs: ['road', 'taxi'], gives: 'Fuel for the planes',
    why: 'The farm brings a fuel truck of your own: every refuelling by it pays you a fee, otherwise the supplier\'s truck does it for nothing to you. Build it after the first flights; buy more trucks when the supplier\'s truck still takes refuellings.',
    upgrades: { trucks: { name: 'Fuel truck', price: 2 * MIO, unlock: 1, max: 8, staff: 1, gives: 'Refuels one more plane at a time' } } },
  snowDepot: { name: 'Snow plough depot', tab: 'services', price: 10 * MIO, w: 2, h: 2, oriented: true, joins: { front: 'air' }, tall: false, nights: 1, unlock: 1,
    snowOnly: true, upkeep: 0.04, staff: 4, needs: ['taxi'], gives: 'Clears snow from the runways and the apron',
    why: 'Only in snowy countries: your own ploughs clear a runway faster and cheaper than a contractor, and take the snow risk off Safety. Build it before the first winter.',
    upgrades: { ploughs: { name: 'Snow plough', price: 3 * MIO, unlock: 1, max: 8, staff: 1, gives: 'Clears snow faster' } } },
  deice: { name: 'De-icing pad', tab: 'apron', price: 40 * MIO, w: 3, h: 3, oriented: false, joins: { any: 'air' }, tall: false, nights: 1, unlock: 3,
    snowOnly: true, upkeep: 0.04, staff: 6, needs: ['taxi'], gives: 'Faster departures in winter',
    why: 'Only where there is winter: in frost every departure must be de-iced, and at the pad it takes less than half as long as at the stand. Build it when frosty departures start to be late.' },
  bagHall: { name: 'Baggage hall', tab: 'apron', price: 30 * MIO, w: 2, h: 2, oriented: true, joins: { front: 'apron', back: 'road' }, tall: false, nights: 1, unlock: 1,
    upkeep: 0.04, staff: 10, needs: ['apron', 'road'], gives: 'Bags onto the flights',
    why: 'A terminal sorts only a few bags a minute itself. Build a hall when baggage is short at the busy hours: bags pile up and flights wait for them.' },
  bagSystem: { name: 'Baggage sorting system', tab: 'apron', price: 400 * MIO, w: 4, h: 3, oriented: true, joins: { front: 'apron', back: 'road' }, tall: false, nights: 3, unlock: 3,
    upkeep: 0.03, staff: 8, needs: ['apron', 'road'], gives: 'Sorts as many bags as almost four baggage halls',
    why: 'For a big airport: one sorting system takes the place of almost four baggage halls and their land. It does nothing else, so build it when halls would take too much room.' },
  power: { name: 'Backup power station', tab: 'services', price: 30 * MIO, w: 2, h: 1, oriented: false, joins: { any: 'road' }, tall: false, nights: 1, unlock: 3,
    upkeep: 0.03, staff: 2, needs: ['road'], gives: 'The systems keep working in a power cut',
    why: 'The systems and the desks stop in a power cut, and it happens now and then. One station saves the airport that day: build it before you rely on systems.' },
  solar: { name: 'Solar field', tab: 'services', price: 40 * MIO, w: 4, h: 4, oriented: false, tall: false, nights: 1, unlock: 4,
    upkeep: 0.02, staff: 0, needs: [], gives: 'A smaller energy bill, a greener score',
    why: 'A way to cut the terminals\' energy bill and to raise the Green score. It pays back slowly: build it when the money is spare.' },

  parking: { name: 'Car park', tab: 'roads', price: 4 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: false, nights: 0, unlock: 1,
    upkeep: 0.05, staff: 1, needs: ['road'], gives: '{n} places: parking income',
    why: 'Passengers who drive need a place for the car, and each car pays a fee for its stay. Build one beside the first terminal; add more when cars outnumber the places.' },
  parkingL: { name: 'Multi-storey car park', tab: 'roads', price: 120 * MIO, w: 3, h: 3, oriented: false, joins: { any: 'road' }, tall: true, nights: 3, unlock: 3,
    upkeep: 0.03, staff: 4, needs: ['road'], gives: '{n} places: parking income',
    why: 'The same for a big airport: {n} places on a small plot. Build it when the small car parks are full every day.' },
  busStop: { name: 'Bus stop', tab: 'roads', price: 10 * MIO, w: 1, h: 1, oriented: true, joins: { front: 'road' }, tall: false, nights: 0, unlock: 2,
    upkeep: 0.03, staff: 0, needs: ['road'], gives: 'A share of the tickets, fewer cars, happier neighbours',
    why: 'Some of the passengers come by bus: the airport takes a share of each ticket, fewer cars come, the neighbours and Green are happier and demand grows by {p} %. One stop is enough: build it once.' },
  rail: { name: 'Railway station', tab: 'roads', price: 1500 * MIO, w: 6, h: 2, oriented: true, joins: { front: 'road' }, tall: true, nights: 8, unlock: 4,
    upkeep: 0.02, staff: 12, needs: ['road'], gives: 'A share of the tickets, fewer cars, happier neighbours and a greener airport',
    why: 'The big version of the bus stop: {p} % of the passengers come by train, and Neighbours and Green gain the most. It costs a great deal, so it is for a late-game airport. One station is enough.' },

  cargo: { name: 'Cargo terminal', tab: 'terminals', price: 200 * MIO, w: 6, h: 4, oriented: true, joins: { front: 'apron', back: 'road' }, tall: true, nights: 4, unlock: 3,
    upkeep: 0.03, staff: 20, needs: ['road', 'apron'], gives: 'Lets cargo airlines come; rent from the forwarders',
    why: 'Cargo airlines fly only to an airport with a cargo terminal. Build it when you want freighters (they pay by the tonne), after the passengers\' basics work: its rent alone does not pay for it, the freighters\' fees do. Small freighters (an ATR 72F, a 737F) need only a C stand and a {rwC} runway, a 767F an E stand and {rwE}; the big 747-8F needs an F stand and {rwF}. Freight flights at night make noise.' },
  hotel: { name: 'Hotel', tab: 'other', price: 150 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: true, nights: 4, unlock: 3,
    upkeep: 0.02, staff: 0, needs: ['road'], gives: 'Rent every month, more with more passengers',
    why: 'A building that earns rent and a share of what passengers spend, month by month: a way to put spare money to work once the airport is busy.' },
  offices: { name: 'Office block', tab: 'other', price: 80 * MIO, w: 2, h: 2, oriented: false, joins: { any: 'road' }, tall: true, nights: 3, unlock: 3,
    upkeep: 0.02, staff: 0, needs: ['road'], gives: 'Rent every month',
    why: 'Only rent, nothing else: it brings no passengers and no flights, and it pays back very slowly. Build it only with spare money and nothing better to build.' },

  terminal: { name: 'Terminal', tab: 'terminals', oriented: true, tall: true, upkeep: 0.03, needs: ['airside', 'landside'],
    gives: 'Where passengers check in, pass security and board',
    why: 'Nothing flies without a terminal, and every airline needs a terminal of its kind. Build the next one, or expand the one you have, when its busy hours are full and passengers go unserved.',
    // round 2 · T2: the refit of a medium or large terminal — the price is a share of the terminal's own (`share`, placement.js upgradeCost), `size` the least size
    upgrades: { refit: { name: 'Refit: more capacity', share: REFIT_PRICE, unlock: REFIT_RANK, max: REFIT_MAX, staff: 0, size: 1, gives: 'More passengers an hour and desks without more land' } } }   // price, staff, nights, unlock by kind and size: data/terminals.js
};

// the build bar's buttons, tab by tab, in order. drag: 'line' (an L from the first tile, like City Builder),
// 'rect' (a rectangle), none = one placement (a runway by its centre and axis, a terminal plot or a building by its
// top corner and dir); span: a road tunnel — a drag from one end to the other, or a tap for one tile under the ground
const BUILD_TOOLS = [
  { id: 'runway1800', tab: 'runways', type: 'runway', len: 1800 },
  { id: 'runway2500', tab: 'runways', type: 'runway', len: 2500 },
  { id: 'runway3300', tab: 'runways', type: 'runway', len: 3300 },
  { id: 'taxiway', tab: 'runways', type: 'taxiway', drag: 'line' },
  { id: 'terminalDom', tab: 'terminals', type: 'terminal', kind: 'dom' },
  { id: 'terminalIntl', tab: 'terminals', type: 'terminal', kind: 'intl' },
  { id: 'terminalLcc', tab: 'terminals', type: 'terminal', kind: 'lcc' },
  { id: 'cargo', tab: 'terminals', type: 'cargo' },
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
  { id: 'tunnel', tab: 'roads', type: 'tunnel', span: true },
  { id: 'parking', tab: 'roads', type: 'parking' },
  { id: 'parkingL', tab: 'roads', type: 'parkingL' },
  { id: 'busStop', tab: 'roads', type: 'busStop' },
  { id: 'rail', tab: 'roads', type: 'rail' },
  { id: 'fence', tab: 'other', type: 'fence', drag: 'line' },
  { id: 'hotel', tab: 'other', type: 'hotel' },
  { id: 'offices', tab: 'other', type: 'offices' },
  { id: 'buyLand', tab: 'other', type: 'buyLand', drag: 'rect', name: 'Buy land', unlock: 1,
    gives: 'More room: land next to yours, by the tile',
    why: 'When the plot is too small for the runway, the apron or another terminal: land is bought tile by tile, next to yours, and is never part of a loan.' },
  { id: 'buyHouses', tab: 'other', type: 'buyHouses', drag: 'rect', name: 'Buy houses', unlock: 3,
    gives: 'Any houses, by the tile: the land becomes yours; under the noise, happier neighbours',
    why: 'When the noise over houses costs you Neighbours points, buy the houses under it: the noise has no one left to disturb. When the town stands where you want to build, buy those houses: the land becomes yours. Quiet houses change no meter.' },
  { id: 'levelHills', tab: 'other', type: 'levelHills', drag: 'rect', name: 'Level hills', unlock: HILLS_RANK,
    gives: 'Flattens hills into ground you can build on, by the tile (not mountains); the land under them becomes yours',
    why: 'When a hill stands where a runway, an apron or a terminal should go, or under an approach and slows the landings: levelling turns it into flat ground you can build on. A tile in the middle of a ridge costs more than one at its edge; mountains stay.' },
  { id: 'reclaim', tab: 'other', type: 'reclaim', drag: 'rect', name: 'Fill in water', unlock: RECLAIM_RANK,
    gives: 'Fills the water next to your land with solid ground you can build on, by the tile (costly)',
    why: 'When the only free space is water next to your land: it fills the water with ground you can build on. Costly, so buy land first where there is any.' },
  { id: 'bulldoze', tab: 'other', type: 'bulldoze', drag: 'rect', name: 'Bulldozer', unlock: 1,
    gives: 'Demolishes, takes up paving, clears forest',
    why: 'To clear a mistake or make room: it demolishes buildings and takes up paving, and clears forest for a fee. A building brings most of its money back.' }
];
