'use strict';

// Sky Hub — the three kinds of terminal and their three sizes (SPEC.md › Terminals, › Sizes; kinds and plots of
// spec/contracts.md § 1). Every terminal stands on the plot of its kind's large size from the start and grows on it.
// Read by sim/placement.js, sim/construction.js, sim/finance.js, ui/cards.js and render/terminals.js.
//
// TERMINAL_KINDS[kind]: name, plot (w × h tiles at dir 0: w along the airside edge; the RES_ROWS rows of apron reserve in front of it are not in it),
//   gates (2026-12-20: the first column of each gate of a large terminal along the edge, a gate two columns wide on every row of the reserve; the other
//   columns are lanes the aircraft taxi along to the gates' stands), fees (× the charges), shops (× what passengers spend), passport (a passport control
//   is a must), why (round 6 · group 3: when and why to build this kind, for the build bar's info panel).
// TERMINALS[kind][size]: price (the small one includes preparing its plot), building (w × h tiles on the plot, the long
//   side along the airside edge), gates, bridged (informative only: the sim does not read it; a stand's jet bridge is an upgrade of the stand), gatesE / gatesF
//   (also informative only), counters, security (lanes), passport (booths; lcc: 0 at start, up to passportMax), shops (places),
//   paxHour (passengers an hour at the peak), staff, unlock (rank), nights, edge (round 8, 2026-12-20: the tiles in the middle of the reserve's first
//   row open to contact stands at a small and a medium size; a large terminal opens its gates instead, sim/terminal.js standFits), busGates (2026-12-20:
//   the flights of this terminal that may stand at a remote stand at once with no penalty for it — the bus gates, sim/stands.js busGate).

const TERMINAL_KIND_ORDER = ['dom', 'intl', 'lcc'];

const TERMINAL_KINDS = {
  dom: { name: 'Domestic', plot: { w: 8, h: 2 }, gates: [1, 5], fees: 1, shops: 1, passport: false,
    why: 'Flights inside the country, with ordinary fees and no passport control: the first terminal of most airports, and the cheapest way to start.' },
  intl: { name: 'International', plot: { w: 10, h: 3 }, gates: [1, 4, 7], fees: 1.6, shops: 2, passport: true,
    why: 'Flights abroad: passport control, fees 1.6 times higher and twice the spending in the shops, and the long-haul airlines fly only from here. It costs more and needs more staff: build it when passengers want to fly abroad.' },
  lcc: { name: 'Low-cost', plot: { w: 8, h: 2 }, gates: [1, 5], fees: 0.5, shops: 1.2, passport: false,
    why: 'For low-cost airlines: cheap to build and it takes more passengers an hour, but the fees are half of a domestic terminal\'s, so it pays only with many passengers.' }
};

const TERMINAL_SIZE_NAMES = ['Small', 'Medium', 'Large'];

const TERMINALS = {
  dom: [
    { name: 'Small domestic terminal', price: 60 * MIO, building: { w: 2, h: 1 }, gates: 4, bridged: 0, gatesE: 0, gatesF: 0,
      counters: 6, security: 2, passport: 0, passportMax: 0, shops: 2, paxHour: 300, bags: 3, staff: 20, unlock: 1, nights: 2, edge: 4, busGates: 0 },
    { name: 'Medium domestic terminal', price: 250 * MIO, building: { w: 4, h: 1.6 }, gates: 10, bridged: 4, gatesE: 0, gatesF: 0,
      counters: 16, security: 5, passport: 0, passportMax: 0, shops: 6, paxHour: 900, bags: 6, staff: 60, unlock: 3, nights: 4, edge: 8, busGates: 2 },
    { name: 'Large domestic terminal', price: 800 * MIO, building: { w: 8, h: 2 }, gates: 24, bridged: 12, gatesE: 0, gatesF: 0,
      counters: 36, security: 12, passport: 0, passportMax: 0, shops: 14, paxHour: 2400, bags: 14, staff: 150, unlock: 5, nights: 6, edge: 8, busGates: 6 }
  ],
  intl: [
    { name: 'Small international terminal', price: 120 * MIO, building: { w: 2.4, h: 1.2 }, gates: 4, bridged: 1, gatesE: 0, gatesF: 0,
      counters: 8, security: 3, passport: 4, passportMax: 4, shops: 4, paxHour: 300, bags: 3, staff: 35, unlock: 2, nights: 2, edge: 4, busGates: 0 },
    { name: 'Medium international terminal', price: 550 * MIO, building: { w: 5, h: 2.2 }, gates: 12, bridged: 8, gatesE: 2, gatesF: 0,
      counters: 24, security: 8, passport: 10, passportMax: 10, shops: 10, paxHour: 1200, bags: 10, staff: 110, unlock: 4, nights: 4, edge: 8, busGates: 2 },
    { name: 'Large international terminal', price: 2000 * MIO, building: { w: 10, h: 3 }, gates: 32, bridged: 24, gatesE: 6, gatesF: 4,
      counters: 60, security: 20, passport: 24, passportMax: 24, shops: 30, paxHour: 3600, bags: 30, staff: 300, unlock: 5, nights: 6, edge: 10, busGates: 6 }
  ],
  lcc: [
    { name: 'Small low-cost terminal', price: 35 * MIO, building: { w: 2, h: 1 }, gates: 6, bridged: 0, gatesE: 0, gatesF: 0,
      counters: 6, security: 2, passport: 0, passportMax: 2, shops: 2, paxHour: 450, bags: 3, staff: 15, unlock: 2, nights: 2, edge: 4, busGates: 0 },
    { name: 'Medium low-cost terminal', price: 140 * MIO, building: { w: 4, h: 1.4 }, gates: 16, bridged: 0, gatesE: 0, gatesF: 0,
      counters: 14, security: 5, passport: 0, passportMax: 4, shops: 5, paxHour: 1300, bags: 5, staff: 40, unlock: 3, nights: 4, edge: 8, busGates: 2 },
    { name: 'Large low-cost terminal', price: 450 * MIO, building: { w: 8, h: 2 }, gates: 36, bridged: 0, gatesE: 0, gatesF: 0,
      counters: 30, security: 12, passport: 0, passportMax: 8, shops: 12, paxHour: 3600, bags: 12, staff: 100, unlock: 5, nights: 6, edge: 8, busGates: 6 }
  ]
};
