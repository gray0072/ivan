'use strict';

// ============================================================
// Aeropilot — what the workshop sells. UPGRADES: three levels
// each; `values` is the plane's field `key` at level 0…3 (read by
// sim/plane.js and sim/targets.js, put on by Progress.fitPlane),
// `prices` the coins for level 1…3. PAINTS: the Swift's colours
// (render/models3d.js: body, trim). tools/shop-check.js plays it.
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
  { id: 'night', title: 'Night owl', price: 120, body: 0x27304a, trim: 0xffb02e }
];
