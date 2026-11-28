'use strict';

// Dev Life — data/market.js: the job market's demand by skill and year, 2010 → 2050 (spec/career.md › The market):
// the multiplier of the salaries and of the number of offers that need a skill. Real trends to 2026, invented after
// (the Market chart labels them *forecast*). Owner: session 3 · track A (spec/contracts.md › data/market.js).
//
// MARKET.demand[skill] = [[year, value], …] keyframes (value 0.5–2.0, linear between them, the last held after);
//   a year may be a float (2020.25 = about April 2020).
// MARKET.juniors = [[year, value], …] — how much the market wants beginners (junior titles' offers × this).
// MARKET.shocks = [{ id, from: 'YYYY-MM', months, all: −0.2, skills: { web: −0.15 }, layoffs: 0.1 }] — on top of
//   the curves, scaled by DIFFICULTY[*].shocks; history events (data/eras.js HISTORY) may start them.
// MARKET.forecastFrom = 2027 — the first invented year.

const MARKET = {
  demand: {},
  juniors: [[2010, 1]],
  shocks: [],
  forecastFrom: 2027
};
