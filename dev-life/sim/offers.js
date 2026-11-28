'use strict';

// Dev Life — sim/offers.js: job offers rolled from data/jobs.js by the market, the reputation and the year; the
// comparison rows; interviews. Owner: session 3 · track A (career sim). Contract: spec/contracts.md › Offers.
//
// STUB (session 1): the API it will offer —
//   Offers.roll() → offer          an offer object (spec/contracts.md › Offers)
//   Offers.compare(offer) → rows   [{ id, cur, new, better: -1 | 0 | 1, missing }] for ui/offer-compare.js
//   Offers.interviewStart(offer) / Offers.answer(i) / Offers.result()

const Offers = {};
