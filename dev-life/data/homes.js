'use strict';

// Dev Life — data/homes.js: the homes the hero can live in (spec/life.md › Home): when they open, what they cost,
// their rooms (the scene's cut-away, art/rooms.js draws them by `art`), the space for the workplace and their
// effects. Names go through tr() (the `life` sections of the language tables). Owner: session 4 · track A; the
// integrator wrote the dorm (sim/state.js starts a life in it; the fixtures use more ids, listed in
// spec/contracts.md › Fixtures, which session 4 · track A must define).
//
// A home: { id, name, from: 'YYYY', to: 'YYYY' | null, needs: [conditions] (spec/contracts.md › Conditions),
//   rent: kr a month in 2010 money (0 when owned), buy: kr price in 2010 money | null (a mortgage home),
//   rooms: ['bed', 'desk', 'kitchen', 'living', 'kids', 'study', 'garden'] (the scene's rooms, in order),
//   space: 'corner' | 'small-desk' | 'kitchen-table' | 'window-desk' | 'bedroom-desk' | 'study' | 'office',
//   door: bool (a study with a door), dist: 'campus' | 'centre' | 'inner' | 'suburb' | 'out', shared: bool,
//   mods: { … } (spec/contracts.md › Effects › mods), art: a layout id for art/rooms.js }

const HOMES = [
  { id: 'dorm', name: 'Dorm room', from: '2010', to: null, needs: [['uni.status', 'in', ['studying', 'leave']]], rent: 3000, buy: null,
    rooms: ['bed', 'desk', 'kitchen'], space: 'corner', door: false, dist: 'campus', shared: true, mods: {}, art: 'dorm' }
];
