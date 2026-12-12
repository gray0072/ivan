'use strict';

// Sky Hub — the real shops, cafés and restaurants of the terminals' shop places (SPEC.md › Terminals: international
// chains in every country plus each country's own chains a family knows at first sight: 64 in all — the local ones
// first, then real international ones, no invented names). Each is shown as a simplified
// sign made for the game (art/brands.js), never a copied logo. Read by sim/terminal.js (rent, spend, the free places
// filled at night), the terminal's card and render/ (the signs). Each brand has:
//   name     its exact spelling (never translated)
//   short    the name as the sign writes it, up to BRAND_SHORT_MAX letters; a name longer than that must have one (the sign
//            is 56 x 18 px on the map); lists and cards still show `name`
//   kind     cafe, food, kiosk, shop, kids, dutyfree — a second brand of one kind in a terminal shares the passengers
//            with the first (BRAND_SAME_KIND)
//   size     the smallest place it fits: kiosk, unit, big (a terminal's places: sim/terminal.js placeSize)
//   rent     a month it pays the airport (money of the game, at the price level 1)
//   spend    × SHOP_SPEND: the airport's share of what a departing passenger spends there with full free time airside
//   fit      who spends more there: all, business (domestic and network flights), leisure (low-cost and charter),
//            family (in FAMILY_MONTHS), intl (international passengers only: duty free)
//   countries 'all' or the countries where it has shops (contracts § 1 ids)
//   sign     [background, text] colours of the game's sign; glyph: one or two letters (contracts § 6)
//   check    what is still to be checked (an airport shop in that country, the colours)

const BRAND_PLACE_SIZES = ['kiosk', 'unit', 'big'];

const BRANDS = {
  // ---------- international ----------
  starbucks: { name: 'Starbucks', kind: 'cafe', size: 'unit', rent: 110000, spend: 0.85, fit: 'all', countries: ['se', 'no', 'fi', 'es', 'gr'],
    sign: ['#00704a', '#ffffff'], glyph: 'S', check: 'Iceland has no Starbucks (2026)' },
  burgerking: { name: 'Burger King', kind: 'food', size: 'unit', rent: 115000, spend: 0.8, fit: 'family', countries: ['se', 'no', 'fi', 'es', 'gr'],
    sign: ['#f5ebdc', '#d62300'], glyph: 'BK', check: 'Burger King in Iceland' },
  mcdonalds: { name: 'McDonald\'s', kind: 'food', size: 'unit', rent: 120000, spend: 0.8, fit: 'family', countries: ['se', 'no', 'fi', 'es', 'gr'],
    sign: ['#da291c', '#ffc72c'], glyph: 'M', check: 'McDonald\'s left Iceland in 2009' },
  lego: { name: 'LEGO', kind: 'kids', size: 'unit', rent: 90000, spend: 0.6, fit: 'family', countries: 'all',
    sign: ['#f90606', '#1a1a1a'], glyph: 'L', check: 'LEGO stores at the airports of each country' },
  dutyfree: { name: 'Duty Free', kind: 'dutyfree', size: 'big', rent: 250000, spend: 2.2, fit: 'intl', countries: 'all',
    sign: ['#1d1d1b', '#d4af37'], glyph: 'DF', check: 'a generic duty-free shop, not a brand' },
  hudson: { name: 'Hudson', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.45, fit: 'all', countries: ['es', 'gr'],
    sign: ['#021d46', '#ffffff'], glyph: 'H', check: 'Hudson (Avolta) shops in Spain and Greece' },
  joe: { name: 'Joe & The Juice', short: 'Joe & Juice', kind: 'cafe', size: 'kiosk', rent: 80000, spend: 0.6, fit: 'business', countries: ['se', 'no', 'fi', 'is', 'es'],
    sign: ['#510f8a', '#f2a7c3'], glyph: 'J', check: 'Joe & The Juice at Keflavík and Madrid' },
  kfc: { name: 'KFC', kind: 'food', size: 'unit', rent: 105000, spend: 0.6, fit: 'all', countries: 'all',
    sign: ['#e4002b', '#ffffff'], glyph: 'KF', check: 'KFC at the airports of each country (Iceland: its restaurants in Reykjavík)' },
  subway: { name: 'Subway', kind: 'food', size: 'kiosk', rent: 70000, spend: 0.45, fit: 'all', countries: 'all',
    sign: ['#00853e', '#ffd100'], glyph: 'Sw', check: 'Subway counters at the airports of each country' },
  dominos: { name: 'Domino\'s', kind: 'food', size: 'unit', rent: 90000, spend: 0.55, fit: 'family', countries: ['se', 'no', 'is', 'es', 'gr'],
    sign: ['#0b4f9c', '#ffffff'], glyph: 'D', check: 'its airport counters; Finland left out (the chain is small there)' },
  segafredo: { name: 'Segafredo Zanetti', short: 'Segafredo', kind: 'cafe', size: 'unit', rent: 90000, spend: 0.55, fit: 'business', countries: ['se', 'no', 'fi', 'es', 'gr'],
    sign: ['#8f3d53', '#1a1a1a'], glyph: 'SZ', check: 'its airport cafés in each of these countries' },
  swarovski: { name: 'Swarovski', kind: 'shop', size: 'kiosk', rent: 100000, spend: 0.5, fit: 'leisure', countries: 'all',
    sign: ['#0f0f8a', '#e8eef7'], glyph: 'SW', check: 'its airport boutiques' },
  pandora: { name: 'Pandora', kind: 'shop', size: 'kiosk', rent: 95000, spend: 0.5, fit: 'leisure', countries: 'all',
    sign: ['#fecdcd', '#2b2b2b'], glyph: 'P', check: 'its airport shops' },
  lindt: { name: 'Lindt', kind: 'shop', size: 'unit', rent: 100000, spend: 0.5, fit: 'family', countries: 'all',
    sign: ['#a3297a', '#f3d98b'], glyph: 'Li', check: 'its airport shops' },
  // ---------- Sweden ----------
  pressbyran: { name: 'Pressbyrån', kind: 'kiosk', size: 'kiosk', rent: 45000, spend: 0.45, fit: 'all', countries: ['se'],
    sign: ['#952b04', '#ffffff'], glyph: 'P', check: '' },
  espresso: { name: 'Espresso House', short: 'Espresso', kind: 'cafe', size: 'unit', rent: 100000, spend: 0.8, fit: 'all', countries: ['se', 'no', 'fi'],
    sign: ['#8a0f51', '#ffffff'], glyph: 'E', check: '' },
  max: { name: 'Max', kind: 'food', size: 'unit', rent: 110000, spend: 0.8, fit: 'family', countries: ['se', 'no'],
    sign: ['#fa4273', '#ffffff'], glyph: 'M', check: '' },
  waynes: { name: 'Wayne\'s Coffee', short: 'Wayne\'s', kind: 'cafe', size: 'unit', rent: 85000, spend: 0.6, fit: 'all', countries: ['se'],
    sign: ['#285a16', '#f5e6b0'], glyph: 'W', check: 'its café at Arlanda' },
  olearys: { name: 'O\'Learys', kind: 'food', size: 'unit', rent: 100000, spend: 0.6, fit: 'leisure', countries: ['se', 'no', 'fi'],
    sign: ['#072640', '#f3e6c8'], glyph: 'OL', check: 'its sports bars at the airports of the three countries' },
  kicks: { name: 'Kicks', kind: 'shop', size: 'unit', rent: 105000, spend: 0.5, fit: 'leisure', countries: ['se', 'no'],
    sign: ['#e5006d', '#ffffff'], glyph: 'K', check: 'its airport shops' },
  apotek: { name: 'Apotek Hjärtat', short: 'Apotek', kind: 'shop', size: 'kiosk', rent: 60000, spend: 0.4, fit: 'all', countries: ['se'],
    sign: ['#e9a5c0', '#c2185b'], glyph: 'AH', check: 'its pharmacy at Arlanda' },
  // ---------- Norway ----------
  narvesen: { name: 'Narvesen', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.45, fit: 'all', countries: ['no'],
    sign: ['#950404', '#ffffff'], glyph: 'N', check: '' },
  delideluca: { name: 'Deli de Luca', short: 'De Luca', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.55, fit: 'all', countries: ['no'],
    sign: ['#a8430f', '#ffe9b8'], glyph: 'DL', check: 'its airport shops' },
  kaffebrenneriet: { name: 'Kaffebrenneriet', short: 'Kaffebr.', kind: 'cafe', size: 'unit', rent: 85000, spend: 0.7, fit: 'business', countries: ['no'],
    sign: ['#2e4f22', '#e7d9b9'], glyph: 'K', check: 'its airport shops' },
  peppes: { name: 'Peppes Pizza', short: 'Peppes', kind: 'food', size: 'unit', rent: 95000, spend: 0.75, fit: 'family', countries: ['no'],
    sign: ['#cc3347', '#ffffff'], glyph: 'P', check: 'at Oslo airport' },
  bakerhansen: { name: 'Baker Hansen', short: 'Baker H.', kind: 'cafe', size: 'kiosk', rent: 65000, spend: 0.5, fit: 'all', countries: ['no'],
    sign: ['#e2f49a', '#6b3a1a'], glyph: 'BH', check: 'its bakery café at Oslo airport' },
  hellyhansen: { name: 'Helly Hansen', short: 'Helly H.', kind: 'shop', size: 'unit', rent: 115000, spend: 0.55, fit: 'leisure', countries: ['no'],
    sign: ['#1d2f6f', '#ffd400'], glyph: 'HH', check: 'its shop at Oslo airport' },
  vinmonopolet: { name: 'Vinmonopolet', short: 'Polet', kind: 'shop', size: 'kiosk', rent: 70000, spend: 0.45, fit: 'all', countries: ['no'],
    sign: ['#40073c', '#f1e0c5'], glyph: 'VP', check: 'its shop at the arrivals of Oslo airport' },
  norli: { name: 'Norli', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.35, fit: 'all', countries: ['no'],
    sign: ['#2e6b5f', '#1a1a1a'], glyph: 'No', check: 'its bookshop at Oslo airport' },
  // ---------- Finland ----------
  rkioski: { name: 'R-kioski', kind: 'kiosk', size: 'kiosk', rent: 45000, spend: 0.45, fit: 'all', countries: ['fi'],
    sign: ['#004a99', '#ffffff'], glyph: 'R', check: '' },
  roberts: { name: 'Robert\'s Coffee', short: 'Robert\'s', kind: 'cafe', size: 'unit', rent: 85000, spend: 0.75, fit: 'all', countries: ['fi'],
    sign: ['#4f4022', '#ffffff'], glyph: 'R', check: '' },
  hesburger: { name: 'Hesburger', kind: 'food', size: 'unit', rent: 100000, spend: 0.75, fit: 'family', countries: ['fi'],
    sign: ['#f94706', '#f3e6c8'], glyph: 'H', check: 'at Helsinki airport' },
  marimekko: { name: 'Marimekko', kind: 'shop', size: 'unit', rent: 120000, spend: 0.7, fit: 'leisure', countries: ['fi'],
    sign: ['#f4ee9a', '#1a1a1a'], glyph: 'M', check: '' },
  moomin: { name: 'Moomin Shop', short: 'Moomin', kind: 'kids', size: 'kiosk', rent: 70000, spend: 0.6, fit: 'family', countries: ['fi'],
    sign: ['#cdd4fe', '#1d3557'], glyph: 'MS', check: '' },
  fazer: { name: 'Fazer Café', kind: 'cafe', size: 'unit', rent: 90000, spend: 0.6, fit: 'all', countries: ['fi'],
    sign: ['#3d3d8f', '#ffffff'], glyph: 'F', check: 'its café at Helsinki airport' },
  paulig: { name: 'Paulig Kahvila', short: 'Paulig', kind: 'cafe', size: 'kiosk', rent: 65000, spend: 0.5, fit: 'all', countries: ['fi'],
    sign: ['#950417', '#fbe9d0'], glyph: 'Pa', check: 'its café at Helsinki airport' },
  stockmann: { name: 'Stockmann', kind: 'shop', size: 'unit', rent: 120000, spend: 0.55, fit: 'leisure', countries: ['fi'],
    sign: ['#460214', '#ffffff'], glyph: 'St', check: 'its shop at Helsinki airport' },
  kotipizza: { name: 'Kotipizza', kind: 'food', size: 'unit', rent: 90000, spend: 0.55, fit: 'family', countries: ['fi'],
    sign: ['#f4b223', '#8a1b1b'], glyph: 'KP', check: 'its airport counter' },
  // ---------- Iceland ----------
  kaffitar: { name: 'Kaffitár', kind: 'cafe', size: 'kiosk', rent: 70000, spend: 0.6, fit: 'all', countries: ['is'],
    sign: ['#4f2e22', '#f3e3c3'], glyph: 'K', check: 'its café at Keflavík' },
  northface66: { name: '66°North', kind: 'shop', size: 'unit', rent: 130000, spend: 0.8, fit: 'leisure', countries: ['is'],
    sign: ['#074035', '#ffffff'], glyph: '66', check: '' },
  bluelagoon: { name: 'Blue Lagoon', kind: 'shop', size: 'kiosk', rent: 90000, spend: 0.6, fit: 'leisure', countries: ['is'],
    sign: ['#cddafe', '#16485a'], glyph: 'BL', check: 'its skincare shop at Keflavík' },
  frihofnin: { name: 'Fríhöfnin', kind: 'dutyfree', size: 'big', rent: 250000, spend: 2.2, fit: 'intl', countries: ['is'],
    sign: ['#16165a', '#e8c25a'], glyph: 'Fr', check: 'Iceland\'s duty free at Keflavík (Isavia)' },
  tekaffi: { name: 'Te & Kaffi', kind: 'cafe', size: 'kiosk', rent: 65000, spend: 0.5, fit: 'all', countries: ['is'],
    sign: ['#2e6b46', '#ffffff'], glyph: 'TK', check: 'its café at Keflavík' },
  icewear: { name: 'Icewear', kind: 'shop', size: 'unit', rent: 115000, spend: 0.55, fit: 'leisure', countries: ['is'],
    sign: ['#0b5365', '#ffc72c'], glyph: 'IW', check: 'its shop at Keflavík' },
  eymundsson: { name: 'Eymundsson', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.35, fit: 'all', countries: ['is'],
    sign: ['#8a300f', '#f3e9d2'], glyph: 'Ey', check: 'its bookshop at Keflavík' },
  // ---------- Spain ----------
  montaditos: { name: '100 Montaditos', short: 'Montaditos', kind: 'food', size: 'unit', rent: 90000, spend: 0.7, fit: 'leisure', countries: ['es'],
    sign: ['#6b462e', '#ffffff'], glyph: '100', check: 'its airport bars' },
  pans: { name: 'Pans & Company', short: 'Pans & Co', kind: 'food', size: 'unit', rent: 95000, spend: 0.75, fit: 'all', countries: ['es'],
    sign: ['#cc3347', '#ffffff'], glyph: 'P', check: '' },
  rodilla: { name: 'Rodilla', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.55, fit: 'business', countries: ['es'],
    sign: ['#29a349', '#ffffff'], glyph: 'R', check: 'at Madrid airport' },
  desigual: { name: 'Desigual', kind: 'shop', size: 'unit', rent: 120000, spend: 0.7, fit: 'leisure', countries: ['es'],
    sign: ['#460241', '#f6c600'], glyph: 'D', check: '' },
  telepizza: { name: 'Telepizza', kind: 'food', size: 'unit', rent: 90000, spend: 0.55, fit: 'family', countries: ['es'],
    sign: ['#e8f906', '#c1121f'], glyph: 'TP', check: 'its airport counters' },
  museojamon: { name: 'Museo del Jamón', short: 'Jamón', kind: 'food', size: 'kiosk', rent: 70000, spend: 0.5, fit: 'all', countries: ['es'],
    sign: ['#8a0f0f', '#f7e3c8'], glyph: 'MJ', check: 'its bar at Madrid airport' },
  alehop: { name: 'Ale-Hop', kind: 'shop', size: 'kiosk', rent: 65000, spend: 0.4, fit: 'leisure', countries: ['es'],
    sign: ['#00a6a6', '#ffffff'], glyph: 'AH', check: 'its airport shops' },
  tous: { name: 'Tous', kind: 'shop', size: 'kiosk', rent: 100000, spend: 0.5, fit: 'leisure', countries: ['es'],
    sign: ['#403c07', '#e9d3a3'], glyph: 'T', check: 'its airport boutiques' },
  imaginarium: { name: 'Imaginarium', kind: 'kids', size: 'unit', rent: 85000, spend: 0.45, fit: 'family', countries: ['es'],
    sign: ['#f9a806', '#1a237e'], glyph: 'Im', check: 'its airport shops' },
  casadellibro: { name: 'Casa del Libro', short: 'Casa Libro', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.35, fit: 'all', countries: ['es'],
    sign: ['#b85614', '#fdf3e1'], glyph: 'CL', check: 'its airport bookshops' },
  // ---------- Greece ----------
  everest: { name: 'Everest', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.55, fit: 'all', countries: ['gr'],
    sign: ['#2e466b', '#ffffff'], glyph: 'E', check: '' },
  goodys: { name: 'Goody\'s Burger House', short: 'Goody\'s', kind: 'food', size: 'unit', rent: 95000, spend: 0.75, fit: 'family', countries: ['gr'],
    sign: ['#f94706', '#ffffff'], glyph: 'G', check: 'at Athens airport' },
  grigoris: { name: 'Grigoris', kind: 'food', size: 'kiosk', rent: 65000, spend: 0.6, fit: 'all', countries: ['gr'],
    sign: ['#f98806', '#ffffff'], glyph: 'Γ', check: 'its airport shops; the sign\'s letter' },
  coffeeisland: { name: 'Coffee Island', short: 'Coffee Isl.', kind: 'cafe', size: 'unit', rent: 80000, spend: 0.7, fit: 'all', countries: ['gr'],
    sign: ['#2d4007', '#ffffff'], glyph: 'CI', check: 'its airport cafés' },
  flocafe: { name: 'Flocafé', kind: 'cafe', size: 'unit', rent: 80000, spend: 0.55, fit: 'all', countries: ['gr'],
    sign: ['#43165a', '#f5a623'], glyph: 'Fl', check: 'its café at Athens airport' },
  mikel: { name: 'Mikel Coffee', short: 'Mikel', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.45, fit: 'all', countries: ['gr'],
    sign: ['#7a1f37', '#fbe7c6'], glyph: 'Mi', check: 'its airport cafés' },
  korres: { name: 'Korres', kind: 'shop', size: 'kiosk', rent: 95000, spend: 0.5, fit: 'leisure', countries: ['gr'],
    sign: ['#2e6b46', '#1a1a1a'], glyph: 'K', check: 'its shop at Athens airport' },
  mastiha: { name: 'Mastiha Shop', short: 'Mastiha', kind: 'shop', size: 'kiosk', rent: 80000, spend: 0.45, fit: 'leisure', countries: ['gr'],
    sign: ['#cdfecd', '#1a1a1a'], glyph: 'Ms', check: 'its shop at Athens airport' },
  public: { name: 'Public', kind: 'shop', size: 'unit', rent: 110000, spend: 0.5, fit: 'all', countries: ['gr'],
    sign: ['#5a1f16', '#ffd400'], glyph: 'Pu', check: 'its shop at Athens airport' }
};
