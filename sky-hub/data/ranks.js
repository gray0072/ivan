'use strict';

// Sky Hub — the airport's six ranks (SPEC.md › Airport growth): the passengers a year that reach each and what it
// opens, for the HUD's progress bar and the rank card, and the local newspaper's headline of the new-rank card
// (`news`, {name} the airport's name). What each rank unlocks for building is in the `unlock` of data/buildings.js and
// data/terminals.js, the services' levels in LEVEL_RANK, the runways' count in RUNWAY_COUNT_RANK (constants.js):
// sim/ranks.js Ranks.opens(n) lists them. Rank 6 is the final (FINALE_RANK): "Airport of the year", then endless play.
// Session 4 · A2: rank 6 at 30 M (SPEC.md: 40 M) — Copenhagen, Oslo and Arlanda fly 27–30 M; at 40 M the bot reached
// it at 6–7 h of real time, at 30 M in ≈ 5 h (docs/balance.md).
// Session 5 · A1: the `pax` here are the capital's; a site's and a country's `rankK` scale them (Ranks.need(n), RANK_K_WEIGHT).
// Read by sim/ (ranks, cheats), ui/hud.js, the rank card and the tools.
// (Round 7 · Ж, rule 7) `opens` names no number: {rw} is the runway length the rank opens (BUILDINGS.runway.unlock), filled by Ranks.opensText(n).

const RANKS = [
  { n: 1, name: 'Airfield', pax: 0, opens: 'A {rw} runway, a small domestic terminal, C stands, a tower, firefighters, everything by hand',
    news: '{name} opens its gates: an airfield on the edge of town' },
  { n: 2, name: 'Regional', pax: 250000, opens: 'A {rw} runway, ILS (landing in fog), small international and low-cost terminals, teams, buses',
    news: '{pax} passengers: {name} is now a regional airport' },
  { n: 3, name: 'City', pax: 1000000, opens: 'Medium domestic and low-cost terminals, E stands, jet bridges, the first systems, a hotel, cargo, a multi-storey car park',
    news: '{pax} passengers a year: the whole city flies from {name}' },
  { n: 4, name: 'National', pax: 5000000, opens: 'A {rw} runway, a second runway, a large tower, a medium international terminal, the train, the Green score',
    news: '{name} becomes one of the country\'s great airports: {pax} a year' },
  { n: 5, name: 'International', pax: 15000000, opens: 'Large terminals of every kind, F stands (A380), integrated systems, a third runway',
    news: '{pax} passengers: the world lands at {name}' },
  { n: 6, name: 'World hub', pax: 30000000, opens: 'The final: Airport of the year, a fourth runway, then endless play',
    news: '{name} is the Airport of the year: {pax} passengers and counting' }
];
