'use strict';

// Sky Hub — the five kinds of site (SPEC.md › Территории, ids of spec/contracts.md § 1): the map's size, the price of
// land, the demand, how hard it is, the start plot, the pros and cons the New game card shows, the rules a site adds
// (the valley's single runway axis) and the map generator's parameters (sim/mapgen.js). A country may change a site
// (SITE_VARIANTS: Iceland's capital is on a peninsula). Read by sim/mapgen.js, sim/placement.js, ui/newgame.js and the
// Node tools.
//
// gen.shape:  'land' — land everywhere, lakes; 'coast' — the sea along one edge; 'island' — the sea all round;
//             'peninsula' — the sea on three sides; 'valley' — a long valley floor along x between mountains, a river.
// gen.hills / mountains / lakes: shares of the land (× the country's land.hills / land.lakes).
// gen.towns:  the towns, the first the main one (the highway goes to it): r = radius in tiles, shore = on the coast,
//             end = at one end of the valley.
// gen.radius (island): its radius as a share of the map's side.
// gen.floorHalf, river, narrows (valley): the floor's half width, a river along it, how many narrows pinch it.
// gen.townDist: [min, max] tiles from the start plot to the main town's houses the generator aims for.
// plot:       the start plot, tiles (w along the runway); a minimal airport needs 42 × 13.
// buildMul:   × every building's price (an island gets everything by sea). startMul: × the start money (session 4 playtest · A2:
//             the island's dearer building took the minimal airport's change down to 59 M against 70–90 M elsewhere).
//             landPrice: per tile, × the country's price.
// mix:        (session 4 · A2) × the country's demand mix by segment here, the shares then scaled back to the same total
//             (Market.demand): the resorts fly low-cost and charters, the north and the valleys fly at home.
// rankK:      (session 5 · A1) × the passengers a year every rank needs here (Ranks.need; × the country's rankK): a site
//             with little demand or a capped runway reaches the ranks on fewer, so every site gets to rank 6 in a
//             comparable time (bots at Medium: the valley's one runway carries 4 M a year, the north 15 M).
// tight:      a 2 500 m runway is meant to be hard here (the generator keeps no room for it; tools/mapgen-check.js
//             only reports how often it fits). It also opens the second runway at RUNWAY2_RANK_TIGHT.
// early2:     only the second-runway rank of `tight` (a country's variant: Iceland's windy peninsula), the map is not changed.

const SITE_ORDER = ['capital', 'coast', 'island', 'valley', 'north'];

const SITES = {
  capital: {
    name: 'Near the capital', W: 120, H: 120, landPrice: 1.2 * MIO, demand: 1.3, hard: false, buildMul: 1,
    plot: { w: 44, h: 13 },
    pros: 'The biggest and steadiest demand, business travellers, plenty of room',
    cons: 'Land is dear, the neighbours are close (noise); the highway and the train are needed early',
    gen: { shape: 'land', hills: 0.08, mountains: 0, lakes: 0.07, townDist: [7, 18],
      towns: [{ r: 16, main: true, edge: true }, { r: 4 }, { r: 4 }, { r: 3 }] }
  },
  coast: {
    name: 'Coast', W: 120, H: 120, landPrice: 0.8 * MIO, demand: 1, hard: false, buildMul: 1,
    mix: { dom: 0.7, intl: 0.9, lcc: 1.4, charter: 1.8 },
    plot: { w: 44, h: 13 },
    pros: 'Resort demand, low-cost airlines and charters',
    cons: 'Seasons; a runway towards the sea grows only on a costly embankment',
    gen: { shape: 'coast', hills: 0.12, mountains: 0.02, lakes: 0.03, townDist: [5, 20],
      towns: [{ r: 8, main: true, shore: true }, { r: 5, shore: true }, { r: 4, shore: true }] }
  },
  island: {
    name: 'Island', W: 104, H: 104, landPrice: 0.6 * MIO, demand: 0.7, hard: true, tight: true, buildMul: 1.05, startMul: 1.04, rankK: 0.65,
    mix: { dom: 1.2, intl: 0.8, lcc: 1.3, charter: 2 },
    plot: { w: 44, h: 13 },
    pros: 'Tourists, few neighbours',
    cons: 'Little room: a long runway only on an embankment into the sea; everything comes by sea (building costs more)',
    gen: { shape: 'island', radius: 0.36, hills: 0.2, mountains: 0.06, lakes: 0.01, townDist: [3, 16],
      towns: [{ r: 6, main: true, shore: true }, { r: 3, shore: true }] }
  },
  valley: {
    name: 'Mountain valley', W: 150, H: 80, landPrice: 0.5 * MIO, demand: 0.8, hard: true, tight: true, buildMul: 1, rankK: 0.24,
    mix: { dom: 1.5, intl: 0.6, lcc: 0.6, charter: 1.5 },
    plot: { w: 44, h: 13 }, runwayAxis: 'x',
    pros: 'Ski season demand in winter, domestic flights',
    cons: 'A runway only along the valley, its length limited; wind and fog, a harder approach (fewer flights an hour)',
    gen: { shape: 'valley', hills: 0, mountains: 0, lakes: 0, townDist: [4, 40], floorHalf: 15, river: true, narrows: 2,
      towns: [{ r: 8, main: true, end: true }, { r: 3 }] }
  },
  north: {
    name: 'North', W: 120, H: 120, landPrice: 0.15 * MIO, demand: 0.5, hard: true, buildMul: 1, rankK: 0.5,
    mix: { dom: 1.5, intl: 0.5, lcc: 0.6, charter: 1.6 },
    plot: { w: 48, h: 15 },
    pros: 'Cheap land, all the room you want, almost no neighbours',
    cons: 'Small demand, heavy snow, short winter days; northern lights charters and cargo',
    gen: { shape: 'land', hills: 0.05, mountains: 0, lakes: 0.2, townDist: [4, 30],
      towns: [{ r: 5, main: true }, { r: 2 }] }
  }
};

// what a country changes in a site: 'country.site' → fields put over SITES[site] (gen merged one level deep)
const SITE_VARIANTS = {
  // (early2: the second runway opens at RUNWAY2_RANK_TIGHT like on a tight site, but the map keeps its room for a long runway — the
  // wind of Iceland shuts a single runway on a day in four, session 4 · A-balance)
  'is.capital': { name: 'Peninsula near the capital', early2: true, gen: { shape: 'peninsula', lakes: 0.02 } },
  'no.north': { gen: { hills: 0.1 } },
  'gr.capital': { gen: { hills: 0.14, lakes: 0 } },
  'es.capital': { gen: { lakes: 0.01 } }
};
