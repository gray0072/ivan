'use strict';

// Dev Life — data/desk.js: the desk and the workplace's items (spec/computer.md › The desk and the workplace): what
// the hero can put on and around the desk, by slot, with their price, years and effects while at the desk. Names go
// through tr() (the `computer` sections of the language tables). Owner: session 3 · track B; the integrator wrote the
// dorm's start items (sim/state.js gives them to a new life).
//
// An item: { id, slot, name, from: year, to: year | null, price: [[year, kr]] (nominal, like parts), tier: 0..3,
//   mods: { … } (spec/contracts.md › Effects › mods: back, focus, mood a day at the desk …), art: a drawing id for
//   art/furniture.js (defaults to the id) }
// slots: desk, chair, monitor, arm, keyboard, mouse, lamp, headphones, webcam, plant, shelf, whiteboard, panels,
//   rug, decor (S.desk.items holds one id per slot, S.desk.extras the plants and the decor)

const DESK_ITEMS = [
  { id: 'dorm-desk',    slot: 'desk',       name: 'Small dorm desk',  from: 2010, to: null, price: [[2010, 0]],  tier: 0, mods: {} },
  { id: 'wooden-chair', slot: 'chair',      name: 'Wooden chair',     from: 2010, to: null, price: [[2010, 300]], tier: 0, mods: {} },
  { id: 'ceiling-light', slot: 'lamp',      name: 'Ceiling light',    from: 2010, to: null, price: [[2010, 0]],  tier: 0, mods: {} },
  { id: 'earbuds',      slot: 'headphones', name: 'Earbuds',          from: 2010, to: null, price: [[2010, 100]], tier: 0, mods: {} }
];
