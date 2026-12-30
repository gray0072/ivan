'use strict';

// Starglass — the balance of mission 1 in small (tools/balance-lib.js): wide limits; also no captain at the gates before day 21 on Easy.
const { run } = require('../balance-lib');
const ORDER = [['careful', 'medium'], ['careful', 'hard'], ['careless', 'medium'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];
// the share of wins allowed, and the median day of a win (judged by 6 games: the middle of three wins says nothing)
const LIMITS = {
  careful: { easy: [1, 1], medium: [0.5, 1, 18, 42], hard: [0, 0.8] },
  careless: { easy: [0.6, 1], medium: [0, 0.6], hard: [0, 0.25] }
};
module.exports = { name: 'balance-m1', run: () => run({ mission: 'm1', limits: LIMITS, order: ORDER, seeds: 3, many: 6, days: 70, gates: 21 }) };
