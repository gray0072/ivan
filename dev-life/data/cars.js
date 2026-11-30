'use strict';

// Dev Life — data/cars.js: the cars of the 🚗 Garage (spec/life.md › The garage), from a used small car to a premium
// one: when they come, what they cost, their upkeep a month in parts, their seats, how fast their value falls and
// what they do every day. sim/garage.js reads them (buying, selling, swapping, the upkeep's fixed line, the value,
// the daily effects), the 🏠 tab's Garage view lists them (ui/garage.js), art/cars.js draws them by `art`, the
// garage's picture (render/garage.js) and the houses' garages show the ones owned. Names go through tr() (the
// `homes and the garage` sections of the language tables). Owner: session 8 (group 4: homes and the garage).
//
// A car: { id, name, from: year it can be bought, kr: the price in 2010 money (× the price index when bought),
//   used: bool (bought second-hand: an older car, its value falls slower), seats, family: bool (room for a family:
//   a big boot, three seats in the back), upkeep: { insurance, fuel (charging for an electric car), service,
//   parking (with the road tax) } kr a month in 2010 money, fall: the share of its value lost a year,
//   day: { meter: points a day } while it is owned (a nicer car: Calm and a little Mood — the Mood fades to
//   CREEP_KEEP after CREEP_MONTHS: lifestyle creep; a family car: the kids' trips), forecast: bool (invented, after
//   2026), art: 'hatch' | 'estate' | 'ev' | 'sedan', color: its paint }
// Every car shortens the way to work the same (COMMUTE_MEANS_X.car) and costs Fitness (CAR_FITNESS_DAY).

const CARS = [
  { id: 'used-small', name: 'Used small car', from: 2010, kr: 45000, used: true, seats: 4, family: false,
    upkeep: { insurance: 400, fuel: 650, service: 350, parking: 200 }, fall: 0.1, day: {}, art: 'hatch', color: '#8fa0a6' },
  { id: 'new-small', name: 'New small car', from: 2010, kr: 140000, used: false, seats: 4, family: false,
    upkeep: { insurance: 450, fuel: 550, service: 150, parking: 250 }, fall: 0.15, day: { calm: 0.02, mood: 0.02 }, art: 'hatch', color: '#c9564a' },
  { id: 'family', name: 'Family car', from: 2010, kr: 210000, used: false, seats: 5, family: true,
    upkeep: { insurance: 550, fuel: 800, service: 250, parking: 300 }, fall: 0.15, day: { calm: 0.02, kids: 0.04 }, art: 'estate', color: '#4f7fa8' },
  { id: 'electric', name: 'Electric car', from: 2020, kr: 240000, used: false, seats: 5, family: false,
    upkeep: { insurance: 500, fuel: 200, service: 100, parking: 200 }, fall: 0.17, day: { calm: 0.03, mood: 0.04 }, art: 'ev', color: '#e9e6df' },
  { id: 'premium', name: 'Premium car', from: 2010, kr: 400000, used: false, seats: 5, family: false,
    upkeep: { insurance: 900, fuel: 900, service: 500, parking: 400 }, fall: 0.18, day: { calm: 0.03, mood: 0.08 }, art: 'sedan', color: '#2f3a4a' }
];
