'use strict';

// Dev Life — sim/market.js: the job market by year: each skill's demand and the juniors' factor from data/market.js,
// the shocks (scaled by the difficulty), the news lines. Owner: session 3 · track A (career sim). Contract:
// spec/contracts.md › data/market.js.
//
// STUB (session 1): the API it will offer —
//   Market.month()                updates S.market.demand from the curves and the shocks; emits market
//   Market.demand(skill, year?) → 0.5..2

const Market = {};
