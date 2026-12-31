'use strict';

// Starglass — the balance of mission 4 in small (tools/balance-lib.js), wide limits: Ilva comes with a typical satchel, both players go below the
// ice. The real table, with the ways by which the castles fell: tools/bot-table.js --mission m4 --satchel --probe.
const { run } = require('../balance-lib');
const ORDER = [['careful', 'medium'], ['careless', 'medium'], ['careful', 'hard'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];
const LIMITS = {
  careful: { easy: [1, 1], medium: [0.6, 1, 30, 88], hard: [0, 1] },      // seeds 1–5 are slow: day 81 in the middle, 61 over seeds 1–20
  careless: { easy: [0.5, 1], medium: [0, 0.8], hard: [0, 0.5] }
};
module.exports = { name: 'balance-m4', run: () => run({ mission: 'm4', limits: LIMITS, order: ORDER, seeds: 2, many: 5, days: 90, satchel: true }) };
