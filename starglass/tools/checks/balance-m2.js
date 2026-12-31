'use strict';

// Starglass — the balance of mission 2 in small (tools/balance-lib.js), wide limits, about 40 s alone. The ways over the river and the
// spells: tools/bot-table.js --mission m2 --probe.
const { run } = require('../balance-lib');
const ORDER = [['careful', 'medium'], ['careful', 'hard'], ['careless', 'medium'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];
// careless on Easy: not before day 10, or the first ice carries him to Paywater again (`skyFirst` in the map)
const LIMITS = {
  careful: { easy: [1, 1], medium: [0.6, 1, 25, 55], hard: [0, 0.9] },
  careless: { easy: [0.6, 1, 10, 60], medium: [0, 0.6], hard: [0, 0.3] }
};
module.exports = { name: 'balance-m2', run: () => run({ mission: 'm2', limits: LIMITS, order: ORDER, seeds: 3, many: 5, days: 80 }) };
