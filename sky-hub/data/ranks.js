'use strict';

// Sky Hub — the airport's six ranks (SPEC.md › Рост аэропорта): the passengers a year that reach each and what it
// opens, for the HUD's progress bar and the rank card. What each rank unlocks for building is in the `unlock` of
// data/buildings.js and data/terminals.js. Read by sim/ (cheats, later ranks.js), ui/hud.js and the tools.

const RANKS = [
  { n: 1, name: 'Airfield', pax: 0, opens: 'A 1 800 m runway, a small domestic terminal, C stands, a tower, firefighters, everything by hand' },
  { n: 2, name: 'Regional', pax: 250000, opens: 'A 2 500 m runway, ILS, small international and low-cost terminals, teams, buses' },
  { n: 3, name: 'City', pax: 1000000, opens: 'Medium domestic and low-cost terminals, E stands, jet bridges, the first systems, a hotel, cargo, a multi-storey car park' },
  { n: 4, name: 'National', pax: 5000000, opens: 'A 3 300 m runway, a second runway, a large tower, a medium international terminal, the train, the green score' },
  { n: 5, name: 'International', pax: 15000000, opens: 'Large terminals of every kind, F stands (A380), integrated systems' },
  { n: 6, name: 'World hub', pax: 40000000, opens: 'A third runway; the final: Airport of the year, then endless play' }
];
