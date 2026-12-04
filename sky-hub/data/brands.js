'use strict';

// Sky Hub — the real shops, cafés and restaurants of the terminals' shop places (SPEC.md › Терминалы: international
// chains in every country plus each country's own chains a family knows at first sight). Each is shown as a simplified
// sign made for the game (art/brands.js), never a copied logo. Read by sim/terminal.js (rent, spend, the free places
// filled at night), the terminal's card and render/ (the signs). Each brand has:
//   name     its exact spelling (never translated)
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
    sign: ['#e3000b', '#ffed00'], glyph: 'L', check: 'LEGO stores at the airports of each country' },
  dutyfree: { name: 'Duty Free', kind: 'dutyfree', size: 'big', rent: 250000, spend: 2.2, fit: 'intl', countries: 'all',
    sign: ['#1d1d1b', '#d4af37'], glyph: 'DF', check: 'a generic duty-free shop, not a brand' },
  hudson: { name: 'Hudson', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.45, fit: 'all', countries: ['es', 'gr'],
    sign: ['#00205b', '#ffffff'], glyph: 'H', check: 'Hudson (Avolta) shops in Spain and Greece' },
  joe: { name: 'Joe & The Juice', kind: 'cafe', size: 'kiosk', rent: 80000, spend: 0.6, fit: 'business', countries: ['se', 'no', 'fi', 'is'],
    sign: ['#111111', '#f2a7c3'], glyph: 'J', check: 'Joe & The Juice at Keflavík' },
  // ---------- Sweden ----------
  pressbyran: { name: 'Pressbyrån', kind: 'kiosk', size: 'kiosk', rent: 45000, spend: 0.45, fit: 'all', countries: ['se'],
    sign: ['#d71920', '#ffffff'], glyph: 'P', check: '' },
  espresso: { name: 'Espresso House', kind: 'cafe', size: 'unit', rent: 100000, spend: 0.8, fit: 'all', countries: ['se', 'no', 'fi'],
    sign: ['#8e1b2a', '#ffffff'], glyph: 'E', check: '' },
  max: { name: 'Max', kind: 'food', size: 'unit', rent: 110000, spend: 0.8, fit: 'family', countries: ['se', 'no'],
    sign: ['#e30613', '#ffffff'], glyph: 'M', check: '' },
  // ---------- Norway ----------
  narvesen: { name: 'Narvesen', kind: 'kiosk', size: 'kiosk', rent: 50000, spend: 0.45, fit: 'all', countries: ['no'],
    sign: ['#e30613', '#ffffff'], glyph: 'N', check: '' },
  delideluca: { name: 'Deli de Luca', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.55, fit: 'all', countries: ['no'],
    sign: ['#1b1b1b', '#e2001a'], glyph: 'DL', check: 'its airport shops' },
  kaffebrenneriet: { name: 'Kaffebrenneriet', kind: 'cafe', size: 'unit', rent: 85000, spend: 0.7, fit: 'business', countries: ['no'],
    sign: ['#2b2b2b', '#e7d9b9'], glyph: 'K', check: 'its airport shops' },
  peppes: { name: 'Peppes Pizza', kind: 'food', size: 'unit', rent: 95000, spend: 0.75, fit: 'family', countries: ['no'],
    sign: ['#c8102e', '#ffffff'], glyph: 'P', check: 'at Oslo airport' },
  // ---------- Finland ----------
  rkioski: { name: 'R-kioski', kind: 'kiosk', size: 'kiosk', rent: 45000, spend: 0.45, fit: 'all', countries: ['fi'],
    sign: ['#004a99', '#ffffff'], glyph: 'R', check: '' },
  roberts: { name: 'Robert\'s Coffee', kind: 'cafe', size: 'unit', rent: 85000, spend: 0.75, fit: 'all', countries: ['fi'],
    sign: ['#5a2d1a', '#ffffff'], glyph: 'R', check: '' },
  hesburger: { name: 'Hesburger', kind: 'food', size: 'unit', rent: 100000, spend: 0.75, fit: 'family', countries: ['fi'],
    sign: ['#e30613', '#ffffff'], glyph: 'H', check: 'at Helsinki airport' },
  marimekko: { name: 'Marimekko', kind: 'shop', size: 'unit', rent: 120000, spend: 0.7, fit: 'leisure', countries: ['fi'],
    sign: ['#ffffff', '#1a1a1a'], glyph: 'M', check: '' },
  moomin: { name: 'Moomin Shop', kind: 'kids', size: 'kiosk', rent: 70000, spend: 0.6, fit: 'family', countries: ['fi'],
    sign: ['#bfe3f2', '#1d3557'], glyph: 'MS', check: '' },
  // ---------- Iceland ----------
  kaffitar: { name: 'Kaffitár', kind: 'cafe', size: 'kiosk', rent: 70000, spend: 0.6, fit: 'all', countries: ['is'],
    sign: ['#3b2416', '#f3e3c3'], glyph: 'K', check: 'its café at Keflavík' },
  northface66: { name: '66°North', kind: 'shop', size: 'unit', rent: 130000, spend: 0.8, fit: 'leisure', countries: ['is'],
    sign: ['#1a1a1a', '#ffffff'], glyph: '66', check: '' },
  bluelagoon: { name: 'Blue Lagoon', kind: 'shop', size: 'kiosk', rent: 90000, spend: 0.6, fit: 'leisure', countries: ['is'],
    sign: ['#bfe6ea', '#16485a'], glyph: 'BL', check: 'its skincare shop at Keflavík' },
  // ---------- Spain ----------
  montaditos: { name: '100 Montaditos', kind: 'food', size: 'unit', rent: 90000, spend: 0.7, fit: 'leisure', countries: ['es'],
    sign: ['#5b3a1e', '#f4d35e'], glyph: '100', check: 'its airport bars' },
  pans: { name: 'Pans & Company', kind: 'food', size: 'unit', rent: 95000, spend: 0.75, fit: 'all', countries: ['es'],
    sign: ['#e30613', '#ffffff'], glyph: 'P', check: '' },
  rodilla: { name: 'Rodilla', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.55, fit: 'business', countries: ['es'],
    sign: ['#00843d', '#ffffff'], glyph: 'R', check: 'at Madrid airport' },
  desigual: { name: 'Desigual', kind: 'shop', size: 'unit', rent: 120000, spend: 0.7, fit: 'leisure', countries: ['es'],
    sign: ['#1a1a1a', '#f6c600'], glyph: 'D', check: '' },
  // ---------- Greece ----------
  everest: { name: 'Everest', kind: 'cafe', size: 'kiosk', rent: 60000, spend: 0.55, fit: 'all', countries: ['gr'],
    sign: ['#1d3f8f', '#ffffff'], glyph: 'E', check: '' },
  goodys: { name: 'Goody\'s Burger House', kind: 'food', size: 'unit', rent: 95000, spend: 0.75, fit: 'family', countries: ['gr'],
    sign: ['#e2001a', '#ffffff'], glyph: 'G', check: 'at Athens airport' },
  grigoris: { name: 'Grigoris', kind: 'food', size: 'kiosk', rent: 65000, spend: 0.6, fit: 'all', countries: ['gr'],
    sign: ['#f39200', '#ffffff'], glyph: 'Γ', check: 'its airport shops; the sign\'s letter' },
  coffeeisland: { name: 'Coffee Island', kind: 'cafe', size: 'unit', rent: 80000, spend: 0.7, fit: 'all', countries: ['gr'],
    sign: ['#231f20', '#e6b800'], glyph: 'CI', check: 'its airport cafés' }
};
