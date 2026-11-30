'use strict';

// Dev Life — data/homes.js: the homes the hero can live in (spec/life.md › Home): when they open, what they cost,
// their rooms (the scene's cut-away, art/rooms.js draws them by `art`), the space for the workplace and their
// effects. sim/home.js reads them (rent, buying, the commute, the chores, comfort and mods), sim/money.js the rent of
// the current one, the 🏠 tab and the scene show them. Names go through tr() (the `life` sections of the language
// tables). Owner: session 4 · track A (the integrator wrote the dorm).
//
// A home: { id, name, from: 'YYYY', to: 'YYYY' | null, needs: [conditions] (spec/contracts.md › Conditions),
//   rent: kr a month in 2010 money with the utilities (0 when owned or free), buy: the price in 2010 money | null (a
//   mortgage home: today's price = buy × the price index × HOUSING_X, constants.js › life),
//   fee: an owned home's kr a month in 2010 money (the building's fee or the house's upkeep, heating, utilities),
//   upkeep: a house's fee in parts { heating, repairs, garden, other } (2010 money, their sum = fee) | undefined,
//   rooms: ['bed', 'desk', 'kitchen', 'living', 'kids', 'study', 'garden'] (the scene's rooms, in order; the 🏠 tab
//   counts the rooms that are not a kitchen, a hall or a garden — a shared home counts as the hero's one room),
//   space: 'corner' | 'small-desk' | 'kitchen-table' | 'window-desk' | 'bedroom-desk' | 'study' | 'office',
//   door: bool (a study with a door), dist: 'campus' | 'centre' | 'inner' | 'suburb' | 'out', shared: bool,
//   fits: people who live there well (the hero, a partner, the kids at home), area: m², comfort: 0..100 (the home's
//   own, before furniture), mods: { … } (spec/contracts.md › Effects › mods; `noise` 1 = a noisy night), art: a layout
//   id for art/rooms.js }

const HOMES = [
  { id: 'dorm', name: 'Dorm room', from: '2010', to: null, needs: [['uni.status', 'in', ['studying', 'leave']]], rent: 3000, buy: null,
    fee: 0, rooms: ['bed', 'desk', 'kitchen'], space: 'corner', door: false, dist: 'campus', shared: true, fits: 1, area: 14, comfort: 35,
    mods: { day: { friends: 0.1, calm: -0.1 }, noise: 1 }, art: 'dorm' },
  { id: 'shared-flat', name: 'Shared flat with friends', from: '2010', to: null,
    needs: [['$any', ['uni.year', '>=', 3], ['uni.status', '!=', 'studying']]], rent: 3800, buy: null,
    fee: 0, rooms: ['bed', 'kitchen', 'bed'], space: 'small-desk', door: false, dist: 'inner', shared: true, fits: 1, area: 18, comfort: 45,
    mods: { day: { friends: 0.12, mood: 0.05 } }, art: 'shared-flat' },
  { id: 'parents', name: "Parents' place", from: '2010', to: null, needs: [], rent: 0, buy: null,
    fee: 0, rooms: ['bed', 'kitchen', 'living'], space: 'kitchen-table', door: false, dist: 'suburb', shared: true, fits: 1, area: 12, comfort: 50,
    mods: { day: { mood: -0.15, friends: -0.08, love: -0.15 } }, art: 'parents-home' },
  { id: 'rented-room', name: 'Rented room in a flat', from: '2010', to: null, needs: [], rent: 4500, buy: null,
    fee: 0, rooms: ['bed', 'kitchen'], space: 'small-desk', door: false, dist: 'inner', shared: true, fits: 1, area: 15, comfort: 42,
    mods: {}, art: 'room' },
  { id: 'rented-studio', name: 'Rented studio', from: '2011', to: null, needs: [], rent: 6000, buy: null,
    fee: 0, rooms: ['bed', 'kitchen'], space: 'window-desk', door: false, dist: 'inner', shared: false, fits: 2, area: 32, comfort: 55,
    mods: { day: { calm: 0.08 } }, art: 'rented-studio' },
  { id: 'rented-flat-2', name: 'Rented 2-room flat', from: '2013', to: null, needs: [], rent: 8000, buy: null,
    fee: 0, rooms: ['bed', 'living', 'kitchen'], space: 'bedroom-desk', door: false, dist: 'inner', shared: false, fits: 3, area: 52, comfort: 62,
    mods: { day: { calm: 0.08 } }, art: 'rented-flat-2' },
  { id: 'own-flat-2', name: 'Own 2-room flat', from: '2016', to: null, needs: [], rent: 0, buy: 1280000,
    fee: 3000, rooms: ['bed', 'living', 'kitchen'], space: 'bedroom-desk', door: false, dist: 'inner', shared: false, fits: 3, area: 55, comfort: 66,
    mods: { day: { calm: 0.12 } }, art: 'own-flat-2' },
  { id: 'own-flat-3', name: 'Own 3-room flat', from: '2016', to: null, needs: [], rent: 0, buy: 1850000,
    fee: 3600, rooms: ['bed', 'kids', 'study', 'kitchen'], space: 'study', door: true, dist: 'inner', shared: false, fits: 4, area: 78, comfort: 70,
    mods: { day: { calm: 0.12 } }, art: 'own-flat-3' },
  // the big flats: a study with a door, the bedroom, the kids' rooms; the 5-room one in an old house in the centre
  { id: 'own-flat-4', name: 'Own 4-room flat', from: '2016', to: null, needs: [], rent: 0, buy: 2350000,
    fee: 4200, rooms: ['study', 'bed', 'kids', 'living', 'kitchen'], space: 'study', door: true, dist: 'inner', shared: false, fits: 5, area: 98, comfort: 73,
    mods: { day: { calm: 0.12 } }, art: 'own-flat-4' },
  { id: 'own-flat-5', name: 'Own 5-room flat', from: '2018', to: null, needs: [], rent: 0, buy: 3050000,
    fee: 4900, rooms: ['study', 'bed', 'kids', 'kids', 'living', 'kitchen'], space: 'study', door: true, dist: 'centre', shared: false, fits: 6, area: 124, comfort: 75,
    mods: { day: { calm: 0.12, mood: 0.03 } }, art: 'own-flat-5' },
  // the houses (session 8: a smaller and a bigger one beside the house with a garden): their fee is the upkeep a month,
  // its parts in `upkeep` (heating, repairs, the garden and the water, other: the row's association, the insurance,
  // the road) shown in the 🏠 tab; a house takes more chores (mods.choresH, hours a day)
  { id: 'town-house', name: 'Terraced house', from: '2018', to: null, needs: [], rent: 0, buy: 1650000,
    fee: 3400, upkeep: { heating: 1200, repairs: 900, garden: 500, other: 800 },
    rooms: ['bed', 'kids', 'study', 'living', 'kitchen', 'garden'], space: 'study', door: true, dist: 'inner', shared: false,
    fits: 4, area: 112, comfort: 72, mods: { day: { calm: 0.12, kids: 0.08, fitness: 0.02 }, choresH: 0.1 }, art: 'town-house' },
  { id: 'house-garden', name: 'House with a garden', from: '2022', to: null, needs: [], rent: 0, buy: 2535000,
    fee: 4500, upkeep: { heating: 1700, repairs: 1300, garden: 800, other: 700 },
    rooms: ['bed', 'kids', 'kids', 'study', 'living', 'kitchen', 'garden'], space: 'office', door: true, dist: 'suburb', shared: false,
    fits: 5, area: 140, comfort: 76, mods: { day: { calm: 0.12, kids: 0.15, fitness: 0.03 }, choresH: 0.2 }, art: 'house-garden' },
  { id: 'villa', name: 'Big house with a big garden', from: '2026', to: null, needs: [], rent: 0, buy: 4200000,
    fee: 7500, upkeep: { heating: 2800, repairs: 2400, garden: 1400, other: 900 },
    rooms: ['bed', 'kids', 'kids', 'study', 'living', 'dining', 'kitchen', 'garden', 'garage'], space: 'office', door: true, dist: 'out', shared: false,
    fits: 6, area: 215, comfort: 82, mods: { day: { calm: 0.14, kids: 0.2, fitness: 0.04, mood: 0.04 }, choresH: 0.4 }, art: 'villa' }
];
