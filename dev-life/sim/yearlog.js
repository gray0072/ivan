'use strict';

// Dev Life — sim/yearlog.js: this year's log (hours by activity, money, sick days, cards, monthly samples) and the
// past years compacted under their own key (devLife.life.v1.log). Owner: session 1 · track A (core sim); the year's
// closing: session 5 · track A (goals and the Gallery). Contract: spec/contracts.md › Saves.
//
// STUB (session 1): the API it will offer —
//   YearLog.hour(act) / YearLog.month() / YearLog.closeYear() → a compact year
//   YearLog.past() → [years]       read from Store (KEYS.log)

const YearLog = {};
