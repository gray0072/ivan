'use strict';

// Starglass — the balance of mission 5 in small (tools/balance-lib.js), wide limits: Ilva comes with a typical satchel; until the ring breaks both players
// do what tools/bot-siege.js says. The real table, with what became of the gates and the lamps: tools/bot-table.js --mission m5 --satchel.
const { run } = require('../balance-lib');
const ORDER = [['careful', 'medium'], ['careless', 'medium'], ['careful', 'hard'], ['careful', 'easy'], ['careless', 'hard'], ['careless', 'easy']];
// very wide on purpose: the levers (`regent` in data/maps/m5.js) are turned again after the session that changes the Regent and the battles
const LIMITS = {
  careful: { easy: [0.75, 1], medium: [0.5, 1, 16, 75], hard: [0, 1] },
  careless: { easy: [0.5, 1], medium: [0, 1], hard: [0, 0.5] }
};
module.exports = { name: 'balance-m5', run: () => run({ mission: 'm5', limits: LIMITS, order: ORDER, seeds: 2, many: 4, days: 90, satchel: true }) };
