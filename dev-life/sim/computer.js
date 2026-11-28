'use strict';

// Dev Life — sim/computer.js: the computers: compatibility rules, the five performance numbers against the year's
// need, reliability and wear, prices by year with the spikes, orders and deliveries, the desk items' effects. Owner:
// session 3 · track B (computer sim and parts). Contract: spec/contracts.md › The state › computer, desk.
//
// STUB (session 1): the API it will offer —
//   Computer.fits(machine, partId) → { ok: "yes" | "cond" | "no", why, params }
//   Computer.perf(machine) → { build, multi, load, gfx, quiet } (1 = the year's need)
//   Computer.price(partId, year?) · Computer.order(partIds) · Computer.deskMods()

const Computer = {};
