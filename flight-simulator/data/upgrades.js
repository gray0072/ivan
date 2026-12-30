'use strict';

// ============================================================
// Aeropilot — what the workshop sells. UPGRADES: three levels
// each; `values` is the plane's field `key` at level 0…3 (read by
// sim/plane.js and sim/targets.js, put on by Progress.fitPlane),
// `prices` the coins for level 1…3. PAINTS: the Swift's colours
// (render/models3d.js: body, trim; shine: like metal in the sun).
// A paint has a price, or it is earned: need { kind, n, text }, the
// kinds are Progress.NEEDS. tools/shop-check.js plays the prices.
// ============================================================

const UPGRADES = [
  { id: 'engine', key: 'engine', title: 'Engine', does: 'Cruises faster', unit: 'percent',
    values: [1, 1.06, 1.12, 1.2], prices: [50, 110, 180] },
  { id: 'boost', key: 'boostTank', title: 'Boost tank', does: 'Boost lasts longer', unit: 'percent',
    values: [1, 1.3, 1.6, 2], prices: [50, 100, 170] },
  { id: 'guns', key: 'gunRate', title: 'Guns', does: 'Fire faster', unit: 'percent',
    values: [1, 1.2, 1.4, 1.7], prices: [60, 120, 190] },
  { id: 'aim', key: 'aim', title: 'Gunsight', does: 'Locks on more easily', unit: 'percent',
    values: [1, 1.25, 1.5, 1.8], prices: [50, 100, 160] },
  { id: 'armour', key: 'hp', title: 'Armour', does: 'More hearts', unit: 'hearts',
    values: [0, 1, 2, 3], prices: [60, 120, 190] }
];

const PAINTS = [
  { id: 'yellow', title: 'Post yellow', price: 0, body: 0xffc21a, trim: 0x2b3a55 },
  { id: 'red', title: 'Tomato', price: 40, body: 0xe5402f, trim: 0xfff3da },
  { id: 'sky', title: 'Sky', price: 40, body: 0x3fa9f5, trim: 0xffffff },
  { id: 'mint', title: 'Mint', price: 60, body: 0x4fc79a, trim: 0x17405a },
  { id: 'plum', title: 'Plum', price: 80, body: 0x8e4fc4, trim: 0xffd54a },
  { id: 'night', title: 'Night owl', price: 120, body: 0x27304a, trim: 0xffb02e },
  // earned in the air
  { id: 'silver', title: 'Silver', need: { kind: 'medium', n: 12, text: 'All {n} missions on Medium' }, body: 0xb9c6d2, trim: 0x1f4f94, shine: true },
  { id: 'comet', title: 'Comet', need: { kind: 'stars', n: 36, text: 'All {n} stars, on any level' }, body: 0x2b45d8, trim: 0xffe14d },
  { id: 'firebird', title: 'Firebird', need: { kind: 'hard', n: 12, text: 'All {n} missions on Hard' }, body: 0xff6a1f, trim: 0xffe14d },
  { id: 'gold', title: 'Pure gold', need: { kind: 'hardStars', n: 36, text: 'All {n} stars on Hard' }, body: 0xe09c00, trim: 0xb3202a, shine: true },
  { id: 'postcard', title: 'Postcard', need: { kind: 'stamps', n: 3, text: '{n} stamps in the album' }, body: 0xfff3da, trim: 0xe5402f },
  { id: 'bee', title: 'Bumblebee', need: { kind: 'stamps', n: 10, text: '{n} stamps in the album' }, body: 0x33302e, trim: 0xffc21a },
  { id: 'lagoon', title: 'Lagoon', need: { kind: 'stamps', n: 30, text: '{n} stamps in the album' }, body: 0x12a5a0, trim: 0xff7f6b, shine: true },
  { id: 'gull', title: 'Seagull', need: { kind: 'feathers', n: 15, text: 'All {n} golden feathers' }, body: 0xffffff, trim: 0x8fa3b0 }
];
