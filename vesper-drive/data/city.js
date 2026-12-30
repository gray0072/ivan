'use strict';

// Vesper Drive — the city of Vesper as plain data. sim/city-roads.js turns it into roads with heights, sim/city-fill.js adds walls and houses.
// Look at docs/map.svg (node tools/city-map.js) after every change and run node tools/city-check.js.
//
// x east, z south, metres. How to write a road: path = points [x, z] or [x, z, radius of the bend], or 'web:col,row' (a corner of a web below).
//   * Two roads that cross get a crossing by themselves; an end within 24 m of another road is joined to it.
//   * The motorway goes over everything else, a part named in `tunnels` goes under. Over water a road becomes a bridge.
//   * Heights follow the land within the gradient of the kind (ROAD_KINDS); `pins` hold a point (y), or a whole deck (to). g = a gradient of its own.
// A web is a grid in a crooked quarter: corners tl, tr, br, bl; `jitter` moves the crossings, `drop` = share of missing pieces, `round` = drawn towards a disc;
// main = lines of another kind; its cells are named by the corner above left ('cell: [c0, r0, c1, r1]').

const CITY = {
  seed: 71,
  size: { x0: -2700, x1: 2700, z0: -2200, z1: 2200 },
  garage: 'garage',

  // the whole map belongs to a district; the first polygon that holds a point wins
  districts: [
    { id: 'glass', name: 'Glass Quarter', style: 'tower', poly: [[-490, -700], [900, -700], [1000, -480], [960, 820], [-540, 820], [-600, 560], [-470, 200]] },
    { id: 'old', name: 'Old Vesper', style: 'townhouse', poly: [[-2700, -560], [-490, -700], [-470, 200], [-600, 560], [-900, 820], [-1250, 680], [-1760, 600], [-2700, 420]] },
    { id: 'harbour', name: 'Tern Harbour', style: 'warehouse', poly: [[-2700, 420], [-1760, 600], [-1250, 680], [-900, 820], [-760, 1200], [-600, 1700], [-600, 2200], [-2700, 2200]] },
    { id: 'coast', name: 'Amber Coast', style: 'hotel', poly: [[-900, 820], [960, 820], [1180, 1040], [2700, 1010], [2700, 2200], [-600, 2200], [-600, 1700], [-760, 1200]] },
    { id: 'iron', name: 'Ironworks', style: 'brick', poly: [[900, -700], [1480, -760], [1420, -1500], [2700, -1500], [2700, 1010], [1180, 1040], [960, 820], [1000, -480]] },
    { id: 'hills', name: 'Lantern Hills', style: 'villa', poly: [[-2700, -2200], [2700, -2200], [2700, -1500], [1420, -1500], [1480, -760], [900, -700], [-490, -700], [-2700, -560]] },
  ],

  // ---------- the land ----------
  land: {
    base: 7, rough: 1.6,
    hills: [   // round hills: middle, half sizes, height
      { x: 480, z: -1480, rx: 1080, rz: 770, h: 172 },     // Lantern Hill
      { x: -1070, z: -1370, rx: 830, rz: 640, h: 124 },    // Cedar Hill
      { x: 1960, z: -1120, rx: 760, rz: 520, h: 44 },      // the quarry hill
      { x: 100, z: -585, rx: 560, rz: 190, h: 13 },        // Crown Rise, over the tunnel of the Halo
      { x: -1130, z: 60, rx: 420, rz: 380, h: 9 },         // the cathedral mound
      { x: 2380, z: 1290, rx: 330, rz: 380, h: 30 },       // Amber Head
      { x: -2420, z: -200, rx: 420, rz: 700, h: 26 },      // the west fields
    ],
    pits: [{ x: 1960, z: -1090, r: 285, floor: 13, flat: 0.42 }],
    flats: [   // level ground: the docks, the oval
      { y: 3.2, soft: 70, poly: [[-2230, 790], [-1130, 800], [-1100, 1090], [-1190, 1300], [-2240, 1300]] },
      { y: 9, soft: 60, poly: [[1390, 590], [2240, 590], [2240, 990], [1390, 990]] },
    ],
    islands: [{ x: -930, z: 1490, r: 95, h: 8 }],
  },
  // the sea with the tide: y between low and high; the bay is so shallow that its floor falls dry
  sea: { id: 'bay', high: 0, low: -3, bed: -2.5, deep: -9, quayTo: -1120,
    poly: [[-2700, 1360], [-2290, 1330], [-2200, 1262], [-1985, 1262], [-1985, 1120], [-1905, 1120], [-1905, 1262], [-1645, 1262], [-1645, 1105], [-1565, 1105], [-1565, 1262],
      [-1200, 1262], [-1165, 1180], [-1090, 1090], [-890, 1070], [-800, 1160], [-650, 1250], [-540, 1390], [-470, 1540], [-390, 1640], [-150, 1668], [300, 1645], [900, 1672], [1500, 1645],
      [2050, 1668], [2330, 1610], [2530, 1430], [2700, 1360], [2700, 2200], [-2700, 2200]] },
  // points [x, z, width]; bank = metres from the water to the height of the land, valley = how steep the land may rise beyond
  rivers: [
    { id: 'vey-upper', name: 'Upper Vey', y: 6, bank: 20, valley: 0.42, path: [[-180, -2200, 50], [-260, -1800, 46], [-330, -1520, 46], [-310, -1320, 54]] },
    { id: 'vey', name: 'Vey', y: 0.6, bank: 14, valley: 0.42, path: [[-306, -1312, 60], [-250, -1080, 56], [-390, -780, 60], [-505, -430, 68], [-505, -60, 70], [-500, 180, 70], [-550, 470, 74], [-690, 700, 84], [-860, 890, 120], [-985, 1080, 190], [-1000, 1190, 200]] },
    { id: 'canal-north', name: 'Candle Canal', y: 0.6, bank: 7, web: 'old', row: 1.5, from: 3.35, to: 10.3, w: 13 },
    { id: 'canal-south', name: 'Weavers Canal', y: 0.6, bank: 7, web: 'old', row: 6.5, from: 2.4, to: 10.3, w: 13 },
  ],

  // ---------- grids ----------
  webs: [
    { id: 'glass', district: 'glass', kind: 'street', w: 14, lanes: 4, tl: [-385, -430], tr: [640, -440], br: [650, 545], bl: [-425, 520], cols: 8, rows: 8, jitter: 3, drop: 0,
      main: { c3: { kind: 'avenue', w: 21, lanes: 6, name: 'Prism Avenue' }, r3: { kind: 'avenue', w: 21, lanes: 6, name: 'Signal Avenue' }, c0: { name: 'Lumen Quay' }, c7: { name: 'Eastern Row' } },
      without: ['c4,1-2', 'r2,4-6', 'c2,1-2', 'r5,1-2', 'c2,4-5', 'r6,5-7', 'c1,6-7', 'r1,0-1'],
      names: ['Quartz Street', 'Ledger Street', 'Mirror Street', 'Cobalt Street', 'Atrium Street', 'Relay Street', 'Lift Street', 'Beacon Street', 'Silver Row', 'Chart Street', 'Tally Street', 'Vector Street', 'Pane Street', 'Noon Street'] },
    { id: 'old', district: 'old', kind: 'lane', tl: [-1650, -440], tr: [-650, -430], br: [-690, 480], bl: [-1610, 480], cols: 10, rows: 9, jitter: 17, drop: 0.27, oneway: 0.3, round: 0.62,
      main: { c0: { kind: 'street', name: 'Wall Street West' }, c9: { kind: 'street', w: 10, name: 'Heron Quay' }, r0: { kind: 'street', name: 'North Wall' }, r8: { kind: 'street', name: 'South Wall' }, r4: { kind: 'street', w: 11, name: 'Bell Street', surface: 'cobble' } },
      without: ['c5,4-6', 'r5,4-6'], steps: ['c4,2-3', 'c6,3-4', 'r3,3-4'],
      names: ['Candle Lane', 'Thimble Lane', 'Weaver Lane', 'Pepper Lane', 'Copper Lane', 'Sparrow Lane', 'Inkwell Lane', 'Chandler Lane', 'Button Lane', 'Violet Lane', 'Cellar Lane', 'Organ Lane', 'Mustard Lane', 'Needle Lane', 'Baker Lane', 'Fiddle Lane'] },
    { id: 'harbour', district: 'harbour', kind: 'street', w: 13, surface: 'concrete', tl: [-2120, 835], tr: [-1220, 850], br: [-1235, 1205], bl: [-2125, 1205], cols: 5, rows: 3, jitter: 5, drop: 0,
      main: { r2: { name: 'Quay Road' }, r0: { name: 'Customs Road' }, r1: { name: 'Crane Road' } }, without: ['c1,1-2', 'r1,2-3'],
      names: ['Anchor Street', 'Ballast Street', 'Rope Street', 'Pilot Street', 'Bollard Street'] },
    { id: 'iron', district: 'iron', kind: 'street', w: 12, tl: [1260, -560], tr: [2200, -620], br: [2240, 420], bl: [1240, 440], cols: 5, rows: 5, jitter: 24, drop: 0,
      main: { r2: { kind: 'avenue', name: 'Foundry Avenue' }, c0: { name: 'Hammer Road' } }, without: ['c2,1-2', 'r3,0-1', 'c3,3-4', 'r1,3-4'],
      names: ['Slag Street', 'Bellows Street', 'Rivet Street', 'Boiler Street', 'Anvil Street', 'Coke Street', 'Girder Street', 'Furnace Street'] },
  ],

  // ---------- roads drawn by hand ----------
  halo: { id: 'halo', name: 'The Halo', w: 12.5,
    path: [[-1930, -430, 300], [-1250, -640, 700], [-450, -600, 700], [250, -592, 900], [790, -640, 400], [1070, -420, 280], [1010, 100, 900], [975, 600, 600], [830, 965, 260], [300, 1080, 700], [-400, 1030, 700], [-880, 890, 700], [-1250, 700, 420], [-1760, 610, 330], [-1960, 200, 420]],
    interchanges: ['vine', 'crown', 'foundry', 'oval-road', 'prism-south', 'estuary', 'tern', 'abbey'] },
  roads: [
    // between the districts
    { id: 'abbey', name: 'Abbey Avenue', kind: 'avenue', w: 15, path: [[-2275, 40], [-1960, 60], [-1790, 30], 'old:0,4'], build: 0.5 },
    { id: 'foundry', name: 'Foundry Avenue', kind: 'avenue', path: ['glass:7,3', [830, -30], [1040, -45], 'iron:0,2'], build: 0.5 },
    { id: 'comet', name: 'Comet Avenue', kind: 'avenue', w: 15, path: ['glass:3,3', 'glass:4,4', 'glass:5,5', 'glass:6,6', 'glass:7,7'] },
    { id: 'crescent', name: 'Garden Crescent', kind: 'street', w: 12, path: [[-535, 850], [-330, 830, 120], [-190, 700, 120], [60, 745, 160], [330, 850, 180], [600, 800, 160], [735, 560]], build: 0.75 },
    { id: 'prism-south', name: 'Prism Avenue', kind: 'avenue', w: 19, path: ['glass:3,7', [30, 700], [100, 900], [115, 1100], [115, 1480]], build: 0.7 },
    { id: 'prism-north', name: 'Prism Avenue', kind: 'avenue', w: 15, path: ['glass:3,0', [60, -600], [110, -700], [120, -792]], build: 0.5 },
    { id: 'crown', name: 'Crown Avenue', kind: 'avenue', w: 15, path: ['glass:7,0', [760, -500], [825, -640], [870, -805]], build: 0.5 },
    { id: 'oval-road', name: 'Track Road', kind: 'avenue', w: 15, path: ['glass:7,7', [800, 575], [980, 580], [1180, 600], [1345, 640]], build: 0.5 },
    { id: 'estuary', name: 'Estuary Road', kind: 'avenue', w: 15, path: ['glass:0,7', [-455, 660], [-530, 830], [-520, 1010], [-440, 1200], [-340, 1420], [-225, 1482, 100]], build: 0.35 },
    { id: 'tern', name: 'Tern Road', kind: 'avenue', w: 15, path: ['old:3,8', [-1330, 560], [-1390, 670], [-1430, 760], 'harbour:3,0'], build: 0.4 },
    { id: 'vine', name: 'Vine Road', kind: 'avenue', w: 14, path: ['old:2,0', [-1450, -520], [-1440, -640], [-1420, -760], [-1420, -870]], build: 0.4 },
    { id: 'viggo-quay', name: 'Heron Quay', kind: 'street', path: ['old:9,8', [-745, 590, 80], [-880, 745, 80], [-1020, 880, 80], [-1130, 1010, 80], 'harbour:4,1'], build: 0.5 },
    { id: 'salt', name: 'Salt Road', kind: 'street', w: 11, path: ['harbour:0,1', [-2290, 930, 120], [-2350, 500, 200], [-2275, 40, 200], [-2350, -400, 200], [-2210, -800, 160], [-1860, -960, 160], [-1590, -880, 120], [-1420, -870]], build: 0.18 },
    // bridges of the Vey
    { id: 'cooper-bridge', name: 'Copper Bridge', kind: 'street', w: 12, path: ['old:9,1', 'glass:0,1'], build: 0 },
    { id: 'bell-bridge', name: 'Bell Bridge', kind: 'avenue', w: 16, path: ['old:9,4', 'glass:0,3'], build: 0 },
    { id: 'clock-bridge', name: 'Clock Bridge', kind: 'street', w: 12, path: ['old:9,7', 'glass:0,6'], build: 0 },
    { id: 'garage-bridge', name: 'Heron Bridge', kind: 'street', w: 11, path: [[-790, 640], [-620, 720], [-478, 710]], build: 0 },
    // the harbour floor
    { id: 'low-road', name: 'Low Road', kind: 'seabed', closed: 'tide', path: ['harbour:3,2', [-1450, 1330], [-1230, 1440], [-930, 1462], [-680, 1590], [-430, 1570], [-225, 1482, 60]] },
    // the coast
    { id: 'amber-mile', name: 'Amber Mile', kind: 'avenue', w: 18, path: [[-225, 1482], [2215, 1482]], build: 0.75 },
    { id: 'palm', name: 'Palm Avenue', kind: 'street', w: 13, path: [[-435, 1210], [-160, 1235, 240], [170, 1310, 240], [560, 1205, 240], [960, 1330, 240], [1350, 1205, 240], [1750, 1330, 240], [2050, 1210, 200], [2290, 1130]], build: 0.7 },
    { id: 'dune', name: 'Dune Road', kind: 'street', w: 12, path: [[2215, 1482], [2400, 1455, 110], [2470, 1270, 120], [2300, 1130, 100], [2290, 940, 160], [2420, 760, 160], [2350, 500, 160], [2440, 200, 160], [2380, -80, 120], 'iron:4,2'], build: 0.15 },
    { id: 'parasol', name: 'Parasol Street', kind: 'street', path: [[500, 1220], [470, 1482]] },
    { id: 'shell', name: 'Shell Street', kind: 'street', path: [[890, 1310], [880, 1482]] },
    { id: 'gull', name: 'Gull Street', kind: 'street', path: [[1640, 1290], [1650, 1482]] },
    { id: 'lido', name: 'Lido Street', kind: 'street', path: [[1990, 1240], [1960, 1350], [1970, 1482]] },
    { id: 'pier', name: 'Lantern Pier', kind: 'lane', surface: 'metal', w: 9, oneway: true, path: [[655, 1482], [655, 1850, 22], [735, 1850, 22], [735, 1482]], build: 0, pier: true },
    { id: 'kiln-south', name: 'Kiln Road', kind: 'street', w: 13, path: ['iron:0,4', [1330, 640, 90], [1290, 860, 160], [1190, 1040, 160], [1240, 1240, 160], [1250, 1482]], build: 0.35 },
    // the Ironworks: ways through the halls
    { id: 'slag-cut', name: 'Slag Cut', kind: 'lane', surface: 'gravel', w: 9, path: ['iron:1,1', [1590, -210, 40], 'iron:2,2'], build: 0 },
    { id: 'crane-cut', name: 'Crane Cut', kind: 'lane', surface: 'gravel', w: 9, path: ['iron:2,3', [1870, 250, 40], 'iron:3,4'], build: 0 },
    { id: 'coal-cut', name: 'Coal Cut', kind: 'lane', surface: 'gravel', w: 9, path: ['iron:3,1', [2080, -210, 40], 'iron:4,2'], build: 0 },
    // the Test Oval
    { id: 'oval', name: 'Test Oval', kind: 'avenue', w: 17, closedLoop: true, bank: 0.2, path: [[1470, 660, 125], [2170, 660, 125], [2170, 920, 125], [1470, 920, 125]], build: 0 },
    { id: 'infield', name: 'Oval Infield', kind: 'street', w: 12, path: [[1640, 660], [1680, 745, 30], [1800, 720, 34], [1850, 830, 30], [1960, 770, 34], [2010, 920]], build: 0 },
    { id: 'oval-gate', name: 'Oval Gate', kind: 'street', w: 12, path: [[1300, 800], [1470, 790]], build: 0 },
    { id: 'oval-back', name: 'Marshal Road', kind: 'street', w: 11, path: [[2170, 790], [2290, 830], [2400, 790]], build: 0 },
    // the quarry
    { id: 'quarry-road', name: 'Quarry Road', kind: 'street', surface: 'gravel', w: 10, path: ['iron:2,0', [1730, -760, 90], [1610, -960, 120], [1630, -1210, 110], [1500, -1330, 80], [1322, -1284]], build: 0 },
    { id: 'pit-spiral', name: 'Pit Road', kind: 'dirt', path: [[1612, -1090], [1720, -1130, 60], [1750, -1250, 80], [1890, -1345, 110], [2060, -1330, 110], [2170, -1210, 110], [2185, -1060, 100], [2090, -985, 50], [2000, -1010, 40]] },
    { id: 'pit-floor', name: 'Pit Floor', kind: 'dirt', bumps: [30, 0.6], closedLoop: true, path: [[2000, -1010, 40], [2030, -1110, 45], [1950, -1180, 45], [1870, -1120, 40], [1890, -1030, 45]] },
    { id: 'haul', name: 'Haul Road', kind: 'dirt', path: [[1890, -1030], [1830, -880, 60], [1960, -760, 60], [2120, -740, 60], 'iron:4,0'] },
    // the hills
    { id: 'millrace', name: 'Millrace Road', kind: 'street', path: [[-1420, -870], [-1010, -815, 160], [-620, -850, 160], [-370, -790, 200], [120, -792, 200], [480, -815, 200], [870, -805, 200], [1150, -830, 160], [1400, -920, 140], [1611, -965]], build: 0.35 },
    { id: 'lantern-climb', name: 'Lantern Climb', kind: 'street', w: 10, g: 0.095, path: [[120, -792], [150, -870, 40], [480, -905, 17], [130, -985, 17], [500, -1062, 17], [150, -1142, 17], [520, -1220, 17], [215, -1310, 20], [350, -1420, 60], [505, -1470]], build: 0.2 },
    { id: 'pinewind', name: 'Pinewind Road', kind: 'street', w: 11, g: 0.095, path: [[505, -1470], [560, -1610, 60], [830, -1690, 110], [1100, -1590, 90], [1010, -1440, 40], [1240, -1390, 70], [1400, -1180, 90], [1120, -1060, 50], [1180, -930, 50], [1010, -880, 60], [870, -805]], build: 0.18 },
    { id: 'viaduct', name: 'Lantern Viaduct', kind: 'street', w: 11, g: 0.092, path: [[560, -1610], [330, -1730, 120], [60, -1640, 120], [-50, -1440, 110], [-310, -1385, 200], [-570, -1345, 200], [-760, -1440, 110], [-1000, -1545, 120], [-1330, -1430, 110], [-1500, -1240, 90], [-1270, -1120, 45], [-1530, -1010, 40], [-1420, -870]], build: 0.2 },
    { id: 'cedar', name: 'Cedar Steps', kind: 'street', w: 9.5, path: [[-760, -1440], [-900, -1270, 60], [-1220, -1200, 16], [-890, -1090, 16], [-1200, -1000, 16], [-930, -905, 18], [-1010, -815]], build: 0.35 },
    { id: 'fernside', name: 'Fernside Road', kind: 'street', w: 10, g: 0.09, path: [[438, -1062], [620, -1040, 90], [800, -1065, 90], [960, -1040, 80], [1135, -1052]], build: 0.4 },
    { id: 'cedar-link', name: 'Resin Lane', kind: 'street', w: 9.5, g: 0.09, path: [[-1165, -1000], [-1230, -1040, 40], [-1329, -1119]], build: 0.2 },
    { id: 'heron-meadow', name: 'Meadow Road', kind: 'street', w: 10, g: 0.09, path: [[-560, -845], [-530, -980, 60], [-700, -1040, 60], [-840, -950, 60], [-960, -906]], build: 0.35 },
    { id: 'weir-track', name: 'Weir Track', kind: 'dirt', w: 7.5, path: [[-90, -792], [-60, -930, 40], [-180, -1020, 30], [-60, -1120, 30], [60, -1040, 40], [172, -985]] },
  ],
  // parts that go under everything: road, from, to (any points near it), y = height of the road below, or by itself 7 m under the land
  tunnels: [
    { id: 'halo-tunnel', name: 'Crown Tunnel', road: 'halo', from: [-150, -597], to: [400, -600], y: 8 },
    { id: 'prism-under', name: 'Signal Underpass', road: 'glass.r3', from: [-255, -10], to: [-75, -10] },
    { id: 'relay-under', name: 'Relay Tunnel', road: 'glass.c6', from: [500, -140], to: [500, 120] },
  ],
  pins: [{ road: 'halo', x: -870, z: 893, y: 17 }, { road: 'viaduct', x: -75, z: -1435, y: 100, to: { x: -545, z: -1345, y: 68 } }],

  // ---------- open ground ----------
  lots: [
    { id: 'prism-plaza', name: 'Prism Plaza', kind: 'plaza', surface: 'concrete', web: 'glass', cell: [3, 1, 5, 2] },
    { id: 'relay-plaza', name: 'Relay Plaza', kind: 'plaza', surface: 'concrete', web: 'glass', cell: [1, 1, 3, 2] },
    { id: 'glass-park', name: 'Paper Park', kind: 'park', surface: 'grass', web: 'glass', cell: [1, 4, 3, 5] },
    { id: 'cathedral-square', name: 'Cathedral Square', kind: 'square', surface: 'cobble', web: 'old', cell: [4, 4, 6, 6] },
    { id: 'yard-a', name: 'Tern Yard', kind: 'yard', surface: 'concrete', web: 'harbour', cell: [0, 1, 1, 2] },
    { id: 'yard-b', name: 'Ballast Yard', kind: 'yard', surface: 'concrete', web: 'harbour', cell: [2, 0, 3, 2] },
    { id: 'yard-c', name: 'Rope Yard', kind: 'yard', surface: 'concrete', web: 'harbour', cell: [1, 0, 2, 1] },
    { id: 'slab', name: 'The Slab', kind: 'slab', surface: 'concrete', web: 'harbour', cell: [3, 1, 4, 2] },
    { id: 'ore-yard', name: 'Ore Yard', kind: 'gravel', surface: 'gravel', web: 'iron', cell: [1, 1, 3, 2] },
    { id: 'scrap-yard', name: 'Scrap Yard', kind: 'gravel', surface: 'gravel', web: 'iron', cell: [2, 3, 4, 4] },
    { id: 'quarry', name: 'Vesper Quarry', kind: 'quarry', surface: 'dirt', poly: [[1690, -1090], [1740, -1260], [1880, -1360], [2060, -1360], [2190, -1250], [2240, -1080], [2170, -920], [2040, -830], [1880, -830], [1750, -930]] },
    { id: 'oval-field', name: 'Oval Infield', kind: 'infield', surface: 'grass', poly: [[1590, 672], [2050, 672], [2110, 730], [2120, 800], [2100, 860], [2050, 908], [1590, 908], [1530, 850], [1520, 790], [1535, 720]] },
    { id: 'funfair', name: 'Lantern Funfair', kind: 'funfair', surface: 'concrete', poly: [[675, 1530], [715, 1530], [715, 1610], [675, 1610]] },
    { id: 'beach', name: 'Amber Beach', kind: 'beach', surface: 'sand', poly: [[-330, 1505], [2230, 1505], [2300, 1600], [2050, 1700], [1500, 1690], [900, 1710], [300, 1690], [-150, 1700], [-400, 1650]] },
    { id: 'gull-holm', name: 'Gull Holm', kind: 'island', surface: 'sand', poly: [[-1030, 1440], [-880, 1400], [-830, 1500], [-900, 1590], [-1010, 1560]] },
  ],
  // halls open at both ends over a road: the shortcuts of the Ironworks
  halls: [
    { road: 'slag-cut', x: 1538, z: -268, length: 70, h: 14 },
    { road: 'crane-cut', x: 1800, z: 212, length: 76, h: 16 },
    { road: 'coal-cut', x: 2030, z: -270, length: 66, h: 12 },
  ],
  // jumps: x, z, a = heading in degrees (0 = south, 90 = east), w, l, h; they stand on open ground, never on a lane
  ramps: [
    { x: -1345, z: 1100, a: 90, w: 7, l: 11, h: 1.7 }, { x: -1300, z: 1160, a: 270, w: 7, l: 11, h: 1.5 }, { x: -2040, z: 1040, a: 180, w: 6, l: 9, h: 1.3 },
    { x: 1830, z: -190, a: 90, w: 7, l: 12, h: 2 }, { x: 2080, z: 330, a: 100, w: 7, l: 12, h: 1.8 }, { x: 1780, z: 370, a: 90, w: 6, l: 10, h: 1.4 },
    { x: 1950, z: -1100, a: 20, w: 8, l: 13, h: 2.2 }, { x: 1300, z: 1560, a: 90, w: 7, l: 11, h: 1.6 }, { x: 330, z: 1555, a: 270, w: 7, l: 11, h: 1.6 },
  ],

  // ---------- what stands there: footprint w × d or radius r ----------
  landmarks: [
    { type: 'cathedral', name: 'Vesper Cathedral', lot: 'cathedral-square', dx: 0, dz: 20, a: 0, w: 34, d: 66, h: 62 },
    { type: 'spire', name: 'The Needle', lot: 'prism-plaza', dx: 30, dz: 0, r: 15, h: 235 },
    { type: 'screenring', name: 'The Halo Screen', lot: 'relay-plaza', dx: 0, dz: 0, r: 9, h: 40 },
    { type: 'crane', x: -1330, z: 1240, a: 0, w: 14, d: 10, h: 52 }, { type: 'crane', x: -1760, z: 1240, a: 0, w: 14, d: 10, h: 52 }, { type: 'crane', x: -2070, z: 1240, a: 0, w: 14, d: 10, h: 46 },
    { type: 'chimney', x: 1400, z: -330, r: 5, h: 74 }, { type: 'chimney', x: 1425, z: -300, r: 5, h: 66 }, { type: 'gasholder', x: 2100, z: 45, r: 26, h: 34 }, { type: 'furnace', x: 1360, z: 180, a: 10, w: 40, d: 34, h: 44 },
    { type: 'observatory', name: 'Lantern Observatory', x: 440, z: -1530, r: 13, h: 16 }, { type: 'lighthouse', name: 'Gull Holm Light', x: -950, z: 1515, r: 5, h: 30 },
    { type: 'wheel', name: 'The Big Lantern', x: 695, z: 1570, a: 90, w: 8, d: 20, h: 48 }, { type: 'grandstand', x: 1820, z: 632, a: 0, w: 150, d: 16, h: 14 },
    { type: 'weir', name: 'Vey Weir', x: -308, z: -1316, a: 15, w: 60, d: 6, h: 6 }, { type: 'watertower', x: -1700, z: 760, r: 7, h: 32 },
  ],

  // front = the plot beside the nearest road [along it, away from it]; view = nothing is built on it
  places: [
    { id: 'garage', type: 'garage', name: "Viggo's Garage", x: -835, z: 640, plot: [44, 34] },
    { id: 'shop-glass', type: 'shop', name: 'Clearcoat Parts', x: 330, z: 150, plot: [40, 32] },
    { id: 'shop-harbour', type: 'shop', name: 'Tidewater Motors', x: -1810, z: 800, plot: [44, 32] },
    { id: 'shop-iron', type: 'shop', name: "Flint's Yard Parts", x: 1230, z: -300, plot: [44, 32] },
    { id: 'paint-old', type: 'paint', name: 'The Pigment House', x: -1690, z: 260, plot: [36, 30] },
    { id: 'paint-coast', type: 'paint', name: 'Sundown Colours', x: 1010, z: 1510, plot: [40, 28] },
    { id: 'fuel-hills', type: 'fuel', name: 'Millrace Fuel', x: 620, z: -780, plot: [40, 26] },
    { id: 'fuel-coast', type: 'fuel', name: 'Palm Fuel', x: 1480, z: 1210, plot: [40, 26] },
    { id: 'fuel-west', type: 'fuel', name: 'Salt Road Fuel', x: -2310, z: 250, plot: [40, 26] },
    { id: 'view-lantern', type: 'view', name: 'Lantern Point', x: 590, z: -1500, plot: [46, 26] },
    { id: 'view-cedar', type: 'view', name: 'Cedar Terrace', x: -1040, z: -1570, plot: [40, 22] },
    { id: 'view-cape', type: 'view', name: 'Amber Head', x: 2490, z: 1370, plot: [40, 24] },
    { id: 'view-rise', type: 'view', name: 'Crown Rise', x: 40, z: -640, plot: [34, 22] },
    { id: 'race-glass', type: 'race', name: 'Signal Grid', x: 420, z: -300, plot: [36, 20] },
    { id: 'race-old', type: 'race', name: 'Wallgate', x: -1000, z: 500, plot: [30, 18] },
    { id: 'race-harbour', type: 'race', name: 'Slab Gate', x: -1210, z: 1000, plot: [36, 20] },
    { id: 'race-iron', type: 'race', name: 'Hammer Gate', x: 1700, z: 460, plot: [36, 20] },
    { id: 'race-hills', type: 'race', name: 'Millrace Start', x: -760, z: -820, plot: [36, 20] },
    { id: 'race-coast', type: 'race', name: 'Mile Start', x: 220, z: 1460, plot: [36, 20] },
    { id: 'oval', type: 'oval', name: 'Test Oval', x: 1400, z: 815, plot: [40, 26] },
    { id: 'low-west', type: 'tide', name: 'Low Road, harbour gate', x: -1520, z: 1190, plot: [22, 14] },
    { id: 'low-east', type: 'tide', name: 'Low Road, coast gate', x: -190, z: 1460, plot: [22, 14] },
  ],
};
