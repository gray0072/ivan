'use strict';

// Dev Life — sim/money.js: money: income and expense lines, the month closing (S.money.month → history), the price
// index, savings and the index fund, installments, the mortgage and "Money is tight". Owner: session 1 · track A
// (core sim). Contract: spec/contracts.md › Money.
//
// STUB (session 1): the API it will offer —
//   Money.price(kr2010) → kr now  × S.money.priceIndex
//   Money.add(line, kr) / Money.spend(line, kr) → bool   a line id of the month (salary, stipend, parents, rent, food …)
//   Money.canAfford(kr) · Money.move(from, to, kr) · Money.worth() → net worth
//   Money.month()                 closes the month: history, fixed lines, interest; emits month

const Money = {};
