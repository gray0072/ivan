'use strict';

// Starglass — the balance of mission 3 in small (tools/balance-lib.js), wide limits: Ilva comes with a typical satchel, the careful player
// keeps the treaty. What the treaty is worth: tools/bot-table.js --mission m3 --satchel --wood keep (ignore, cut).
const { run } = require('../balance-lib');
const ORDER = [['careful', 'medium'], ['careful', 'hard'], ['careless', 'medium'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];
// careful on Hard has days so that it plays five games: of two games both are won now and then, and that says nothing
const LIMITS = {
  careful: { easy: [1, 1], medium: [0.5, 1, 20, 60], hard: [0, 0.9, 30, 90] },
  careless: { easy: [0.6, 1], medium: [0, 0.8], hard: [0, 0.4] }
};
module.exports = { name: 'balance-m3', run: () => run({ mission: 'm3', limits: LIMITS, order: ORDER, seeds: 2, many: 5, days: 90, satchel: true }) };
