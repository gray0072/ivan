'use strict';

// Starglass — the balance of mission 6 in small (tools/balance-lib.js), wide limits: Ilva comes with a typical satchel, both players fold a ship.
// The real table, with who opened the dam and which castles fell before and after it: tools/bot-table.js --mission m6 --satchel [--sea open|hold|leave].
const { run } = require('../balance-lib');
const ORDER = [['careful', 'medium'], ['careless', 'medium'], ['careful', 'hard'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];
const LIMITS = {
  careful: { easy: [1, 1], medium: [0.6, 1, 35, 85], hard: [0, 1] },
  careless: { easy: [0.5, 1], medium: [0, 0.8], hard: [0, 0.5] }
};
module.exports = { name: 'balance-m6', run: () => run({ mission: 'm6', limits: LIMITS, order: ORDER, seeds: 2, many: 5, days: 90, satchel: true }) };
