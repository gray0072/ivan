'use strict';

// Vesper Drive — how the city looks, as plain data for render/city-*.js: colours of each district, shops, hotels, bills, lamps, trees.
// Every name here is invented for Vesper. Signs are painted in English, as in the city itself; nothing here changes the driving.

const CITY_LOOK = {
  // lamp: colour of the street lamps · neon: colours of its signs · walls, roofs: paints of the houses · warm: share of warm windows · awake: share lit in the evening
  // pave: colour of the pavement · head: the shape of its lamp (arm | lantern | mast | globe | flood | post)
  districts: {
    glass: { lamp: '#d6e4f4', neon: ['#2fe0ff', '#ff3fa4', '#7a6bff', '#38ffc4', '#ffffff'], walls: ['#c9d3dc', '#aab8c6', '#dfe3e6', '#8f9dab', '#c2c7cf'], roofs: ['#6d747c', '#7e858c'], warm: 0.38, awake: 0.52, pave: '#b9bec4', head: 'arm' },
    old: { lamp: '#ffb765', neon: ['#ffb347', '#ff7a4a', '#ffe08a', '#ff5d6c', '#8fe3c8'], walls: ['#e2b483', '#d98f6a', '#e9cf9c', '#c8785a', '#b9c3a0', '#e8d9c2', '#9fb1b6', '#d4a05f', '#cf9d92'], roofs: ['#b4553a', '#a24a35', '#8f4636', '#c0684a', '#74524a'], warm: 1, awake: 0.6, pave: '#a99f92', head: 'lantern' },
    harbour: { lamp: '#ffd08a', neon: ['#ff9d2e', '#35d6ff', '#ff4b3a', '#fff0c0'], walls: ['#7f97a3', '#9b5b46', '#b7b9b2', '#5f7f86', '#c2a878', '#6d7a80'], roofs: ['#79838a', '#6a5a52', '#8b9296'], warm: 0.7, awake: 0.3, pave: '#a4a6a4', head: 'mast' },
    coast: { lamp: '#ffe2b4', neon: ['#ff5fa2', '#3fe8d8', '#ffc93f', '#ff7a45', '#a78bff'], walls: ['#f6f0e4', '#f3e2cf', '#e8f0ee', '#f8e6da', '#eef0f2', '#f4d9c4'], roofs: ['#d9d3c6', '#c9826a', '#cfd5d4'], warm: 0.85, awake: 0.62, pave: '#d2c5ae', head: 'globe' },
    iron: { lamp: '#ff9c4a', neon: ['#ff6a2a', '#ffd23f', '#ff3d2e', '#7de0ff'], walls: ['#a65b3f', '#93503a', '#b06a4a', '#7f4636', '#9c6a50'], roofs: ['#5d5f63', '#6f655c', '#51565c'], warm: 0.9, awake: 0.34, pave: '#8f8a84', head: 'flood' },
    hills: { lamp: '#ffc98a', neon: ['#ffcf87', '#ffe9bd'], walls: ['#f0e8da', '#d9c4a5', '#b98c62', '#e3ddd2', '#a9774f'], roofs: ['#5c5450', '#7c4a3a', '#48525a'], warm: 1, awake: 0.55, pave: '#9d978c', head: 'post' },
  },

  // shops by district: [name, colour of the board, colour of the letters, neon]
  shops: {
    old: [['Crumb & Kettle', '#3d2a1e', '#f4d59a'], ['Two Left Shoes', '#23402f', '#f0e2b6'], ['The Button Tin', '#7a2230', '#ffe6c8'], ['Candlewright', '#1e2c44', '#ffcf6e'], ['Moth & Lamp Books', '#4a3423', '#f7e4bd'], ['Umbrella Hospital', '#0f4a55', '#e8f6f2'], ['Pepper & Plum', '#5a2348', '#ffd9e6'], ['Old Heron Inn', '#25324a', '#f2cf83'],
      ['Bell Street Bakery', '#8a4b1f', '#fff0d2'], ['Clocks, Slow & Fast', '#2f3b2a', '#eadcae'], ['Inkwell Paper', '#1c2438', '#dfe8ff'], ['The Soup Window', '#7c2d1c', '#ffe0a8'], ['Fiddle & Bow', '#50301b', '#ffd690'], ['Marta Mends It', '#33533f', '#f6efcf'], ['Goose Cheese', '#d2a63c', '#3a240e'], ['Seven Teapots', '#235a63', '#fbe9c6']],
    glass: [['PRISMA FLOOR', '#0a1220', '#38e4ff', 1], ['Noon Deli', '#101820', '#ffd257', 1], ['LEDGER & LIFT', '#0d1018', '#ff4fae', 1], ['Quartz Optics', '#0b1524', '#8fd8ff', 1], ['Paperglass', '#120f22', '#a78bff', 1], ['Relay Records', '#170b18', '#ff5f8a', 1], ['Tall Coffee', '#0d1a17', '#48ffc6', 1], ['STACK NOODLES', '#1c0d0a', '#ff8a3d', 1],
      ['Vector Gym', '#0c1420', '#6ef0ff', 1], ['Night Tailor', '#14101f', '#ffe27a', 1], ['Atrium Plants', '#0c1a12', '#7dff9a', 1], ['Silver Row Cinema', '#1a0c14', '#ff3f6e', 1], ['Mirror Bureau', '#10141a', '#ffffff', 1], ['Pixel Laundry', '#0a1626', '#54a8ff', 1], ['Lumen Pharmacy', '#0b1b14', '#54ff9f', 1], ['Upstairs Sushi', '#1b0f10', '#ff6a5a', 1]],
    coast: [['Salt & Sundae', '#fbe3ec', '#e0457b', 1], ['Parasol Bar', '#fff1cf', '#e36a1f', 1], ['Shell Souvenirs', '#dff5f3', '#128a86', 1], ['The Wet Towel', '#e4f0ff', '#2c62b8', 1], ['Gull Got My Chips', '#fff3c4', '#b8401f', 1], ['Dune Surf', '#1b6f7c', '#fff2c8', 1], ['Lido Records', '#ffd9c7', '#a12f58', 1], ['Mile Milkshakes', '#ffeaf1', '#d8437f', 1]],
    harbour: [['Knots & Nets', '#1f3a48', '#ffe2a0'], ['Rope Street Canteen', '#7a3018', '#fff0cf', 1], ['Bollard Bikes', '#2c3e2f', '#ffd35a'], ['Tern Diving', '#0f4660', '#d8f4ff'], ['Ballast Bolts', '#3b3f45', '#ff9d3a'], ['Third Shift Diner', '#2a1420', '#ff6d5a', 1], ['Oilskin & Son', '#d0a030', '#2a1d08'], ['Crane View Rooms', '#30424c', '#ffe9b4', 1]],
    iron: [['Rivet Canteen', '#40241a', '#ffb45a', 1], ['Anvil Boots', '#2b2b2e', '#f2d27a'], ['Slag Street Tyres', '#1f2226', '#ff7a35', 1], ['Bellows Boxing', '#5c1c18', '#ffe0c4'], ['Coke & Crumpet', '#2d2119', '#ffcf82'], ['Girder Bar', '#1c1a22', '#ff5a3a', 1], ['Boiler Room Club', '#1a1420', '#ff4a86', 1], ['Spare Everything', '#36403c', '#ffe48f']],
    hills: [['Pine Honey', '#3a4a2c', '#ffe3a1'], ['Viewpoint Cocoa', '#4a2f22', '#ffdfb0'], ['Cedar Sledges', '#5a3422', '#fff0d0'], ['The Last Bend', '#28343c', '#ffd58a']],
  },
  hotels: ['Hotel Amberine', 'The White Gull', 'Hotel Meridiana', 'Palmira House', 'The Long Balcony', 'Hotel Tidewell', 'Casa Lantern', 'The Sundial'],
  towers: ['VANE', 'NOCTA', 'ORRIN', 'HELIO 9', 'TALLIS', 'QUORUM', 'LUMEN', 'ARKADE'],
  // big pictures: [big line, small line, from, to, ink, picture]; the makers are those of data/cars.js
  bills: [['LUMO PIP', 'Small car. Big Monday.', '#ffd23f', '#ff7a3c', '#2a1a10', 'car'], ['DUSK FM', 'Pelle talks. You drive.', '#2a1b5a', '#e0457b', '#ffe7b0', 'waves'], ['THE LAST LAP', 'One night. Every street.', '#081020', '#1f5d86', '#ffcf5e', 'moon'], ['SOLEN', 'Quiet, then gone.', '#0c2a35', '#25c4b4', '#eafffb', 'bolt'],
    ['TIDE TIMES', 'Look twice, cross once.', '#0b4a6b', '#58c8d8', '#f4ffff', 'waves'], ['KESTREL', 'Holds the bend for you.', '#30343c', '#c83a3a', '#ffffff', 'wing'], ['BRACK', 'It was heavy when we got it.', '#241a14', '#c9742b', '#ffeccd', 'car'], ['OAT & HONEY', 'Breakfast, any hour.', '#f7e2b0', '#e8a63c', '#5a3310', 'sun'],
    ['CLEARCOAT', 'Parts that fit. Mostly.', '#101826', '#2fd0ff', '#ffffff', 'bolt'], ['BIG LANTERN', 'Ride above the sea.', '#3a1454', '#ff6f5a', '#ffe9a0', 'wheel'], ['TARN', 'Four doors, no excuses.', '#1c3a2c', '#7fae6a', '#f7ffe9', 'car'], ['NIGHT FERRY', 'Last one is at two.', '#0a1430', '#3b5fae', '#ffdf8a', 'moon']],
  containers: ['#b5482f', '#2f6f8f', '#c98a2b', '#4f7d5a', '#8a3040', '#5b6770', '#d0c9b8', '#31506e', '#a85f36'],
  traffic: ['#c9ced2', '#8fa3b5', '#7d3b34', '#3f5a48', '#d8d2c2', '#2f3a4a', '#b08d4a', '#5b6f86', '#a9b3a4', '#6d2f3f', '#e4e4e0', '#3c3f45'],
  // the mark of a place: its colour and its picture on the lantern
  places: { garage: ['#ffb347', 'garage'], shop: ['#35d0ff', 'parts'], paint: ['#ff5fb0', 'paint'], fuel: ['#59e07a', 'fuel'], race: ['#ff5040', 'flag'], view: ['#fff0c4', 'view'], oval: ['#b48cff', 'oval'], tide: ['#4fb4ff', 'tide'] },
};
