'use strict';

// Sky Hub — the technical service (round 6 · group 8; SPEC.md › "Playtest round 6 · group 8"): the owner's "there are many
// failures of the systems at ranks 4 and 5: a repair service, or some way to reduce them". A ladder of three levels bought in
// the Ops centre from rank SERVICE_RANK (constants.js), run by sim/service.js: preventive maintenance of the systems (fewer
// breakdowns and failed updates), a quicker repair, and an express repair of a failure that has happened (SERVICE_EXPRESS_*).
// It is not one of the services of data/domains.js (it has no tasks, no team ladder and no strike): its crew is paid as
// wages, its spare parts as a monthly sum.
//
// SERVICE_LEVELS[lv] (lv 1..3; index 0 is "none"):
//   name, text (one line for the card), price (to set up this level from the one below, × the country's price level),
//   perSystem (crew jobs for every system at level 2–3; at least SERVICE_CREW_MIN), month (spare parts and tools a month for the
//   whole level, × the price level), fail (× the chance of a breakdown and of a failed update), fix (× the time a breakdown
//   takes to mend), express (× the price of an express repair).

const SERVICE_LEVELS = [
  { name: 'No technical service', text: '' },
  { name: 'Maintenance crew', text: 'A crew checks the systems on a schedule: fewer breakdowns, a little quicker mending',
    price: 25 * MIO, perSystem: 0.3, month: 40000, fail: 0.75, fix: 0.8, express: 1 },
  { name: 'Workshop with a spare-parts store', text: 'Parts at hand and a workshop on site: the systems break down about half as often and are mended in two thirds of the time',
    price: 45 * MIO, perSystem: 0.5, month: 110000, fail: 0.55, fix: 0.65, express: 0.7 },
  { name: 'Round-the-clock repair service', text: 'Engineers on every shift and a remote watch on the systems: breakdowns are rare and mended in half the time',
    price: 90 * MIO, perSystem: 0.8, month: 240000, fail: 0.4, fix: 0.5, express: 0.5 }
];
