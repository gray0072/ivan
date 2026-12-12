'use strict';

// Sky Hub — the six countries (SPEC.md › Countries, ids of spec/contracts.md § 1): the New game card's text, the wage and
// price levels, which sites each has and what they are called there, the wind rose, the demand mix and its season,
// snow, the land the map generator draws (sim/mapgen.js) and a light climate by month for the weather of later sessions.
// Read by sim/ (mapgen, finance, placement), ui/newgame.js and the Node tools.
//
// wind: 8 weights, from where the wind blows: N, NE, E, SE, S, SW, W, NW (map north is the screen's up; a runway along
//       x runs NW–SE, along y NE–SW — contracts § 2).
// season: demand × by month, January first. climate: by month, January first — temp °C, snow (days with snow on the
//       ground falling), fog (days), wind (0..1 how often strong), light (hours of daylight).
// land: what the map generator draws — forest, lakes, fields, rock (lava), hills: 0..1 shares and weights.
// rankK: (session 5 · A1) × the passengers a year every rank needs in this country (× the site's rankK, data/sites.js): Iceland
//       and Greece fly few domestic passengers, the first terminals have little to carry (Ranks.need).
// first: 'easy' = a good country for a first game, 'tough' = a harder one (the New game card's badge; none = in between)
// pso: the sites whose airport the state pays a public-service grant while it is small (PSO_GRANT, PSO_RANK_MAX: as the
//       real remote routes are paid for — Lapland, Norway's valleys and north, the islands).

const COUNTRY_ORDER = ['se', 'no', 'fi', 'is', 'es', 'gr'];

const COUNTRIES = {
  se: {
    name: 'Sweden', capital: 'Stockholm', wage: 1, price: 1, first: 'easy',
    climate: 'Cold snowy winters, light summers',
    special: 'Snow and ice are the big winter task',
    demandText: 'Business flights at home and to Europe',
    sites: ['capital', 'coast', 'north'], pso: ['north'],
    siteNames: { capital: 'Near Stockholm', coast: 'West coast', north: 'Lapland' },
    wind: [0.10, 0.07, 0.06, 0.10, 0.15, 0.22, 0.18, 0.12],
    demand: { dom: 0.45, intl: 0.35, lcc: 0.15, charter: 0.05 },
    season: [0.85, 0.9, 0.95, 1, 1.05, 1.1, 0.95, 1.05, 1.1, 1.05, 1, 1],
    snow: true,
    land: { forest: 0.42, lakes: 0.3, fields: 0.3, rock: 0, hills: 0.3 },
    climateByMonth: {
      temp: [-3, -3, 0, 5, 11, 15, 18, 17, 12, 7, 2, -1], snow: [10, 9, 6, 1, 0, 0, 0, 0, 0, 0, 3, 8],
      fog: [3, 3, 2, 2, 1, 1, 1, 2, 3, 4, 4, 4], wind: [0.4, 0.4, 0.35, 0.3, 0.25, 0.2, 0.2, 0.2, 0.3, 0.35, 0.4, 0.4],
      light: [6.5, 8.5, 11.5, 14.5, 17.5, 18.5, 18, 15.5, 12.5, 9.5, 7, 6]
    }
  },
  no: {
    name: 'Norway', capital: 'Oslo', wage: 1.2, price: 1.2,
    climate: 'Wind, fog and snow among the mountains',
    special: 'Short runways in the mountains, crosswind',
    demandText: 'A great many domestic flights',
    sites: ['capital', 'valley', 'north'], pso: ['valley', 'north'],
    siteNames: { capital: 'Near Oslo', valley: 'Mountain valley', north: 'Finnmark' },
    wind: [0.15, 0.10, 0.06, 0.08, 0.18, 0.18, 0.12, 0.13],
    demand: { dom: 0.6, intl: 0.25, lcc: 0.1, charter: 0.05 },
    season: [0.9, 0.95, 1, 1, 1.05, 1.1, 1.1, 1.05, 1.05, 1, 0.95, 1],
    snow: true,
    land: { forest: 0.38, lakes: 0.15, fields: 0.15, rock: 0, hills: 0.6 },
    climateByMonth: {
      temp: [-4, -4, 0, 5, 10, 14, 16, 15, 11, 6, 1, -3], snow: [12, 10, 8, 2, 0, 0, 0, 0, 0, 1, 5, 10],
      fog: [4, 4, 3, 3, 2, 2, 2, 3, 4, 5, 5, 5], wind: [0.55, 0.55, 0.5, 0.45, 0.35, 0.3, 0.3, 0.35, 0.45, 0.5, 0.55, 0.55],
      light: [6, 8.5, 11.5, 14.5, 17.5, 19, 18.5, 15.5, 12.5, 9.5, 7, 5.5]
    }
  },
  fi: {
    name: 'Finland', capital: 'Helsinki', wage: 1, price: 1,
    climate: 'The snowiest and the coldest',
    special: 'Long-haul transit to Asia, a Christmas peak in the north',
    demandText: 'Transit to Asia, winter charters to the north',
    sites: ['capital', 'north'], pso: ['north'],
    siteNames: { capital: 'Near Helsinki', north: 'Lapland' },
    wind: [0.10, 0.08, 0.08, 0.12, 0.16, 0.20, 0.15, 0.11],
    demand: { dom: 0.3, intl: 0.45, lcc: 0.1, charter: 0.15 },
    season: [1, 0.95, 0.95, 0.95, 1, 1.1, 1.1, 1.05, 1, 0.95, 1, 1.3],
    snow: true,
    land: { forest: 0.55, lakes: 0.5, fields: 0.2, rock: 0, hills: 0.15 },
    climateByMonth: {
      temp: [-6, -6, -2, 3, 10, 14, 17, 15, 10, 5, 0, -4], snow: [14, 12, 9, 3, 0, 0, 0, 0, 0, 1, 6, 12],
      fog: [3, 3, 3, 2, 2, 1, 1, 2, 3, 4, 4, 4], wind: [0.35, 0.35, 0.3, 0.25, 0.2, 0.2, 0.2, 0.2, 0.25, 0.3, 0.35, 0.35],
      light: [6, 8.5, 11.5, 15, 18, 19, 18.5, 16, 12.5, 9, 6.5, 5.5]
    }
  },
  is: {
    name: 'Iceland', capital: 'Reykjavík', wage: 1.2, price: 1.2, rankK: 0.6, first: 'tough',
    climate: 'Wind and storms, mild winters',
    special: 'Very strong wind; now and then volcanic ash',
    demandText: 'Transfers across the Atlantic, tourists',
    sites: ['capital', 'island'], pso: ['island'],
    siteNames: { capital: 'Near Reykjavík (peninsula)', island: 'Westman Islands' },
    wind: [0.12, 0.15, 0.18, 0.15, 0.10, 0.10, 0.10, 0.10],
    demand: { dom: 0.1, intl: 0.6, lcc: 0.2, charter: 0.1 },
    season: [0.7, 0.75, 0.85, 0.9, 1, 1.3, 1.5, 1.45, 1.1, 0.9, 0.75, 0.8],
    snow: true,
    land: { forest: 0, lakes: 0.1, fields: 0.08, rock: 0.35, hills: 0.4 },
    climateByMonth: {
      temp: [0, 0, 1, 3, 7, 10, 11, 11, 8, 5, 2, 0], snow: [7, 7, 7, 4, 1, 0, 0, 0, 0, 2, 5, 7],
      fog: [2, 2, 2, 2, 3, 3, 4, 4, 3, 2, 2, 2], wind: [0.8, 0.8, 0.75, 0.65, 0.55, 0.5, 0.5, 0.5, 0.6, 0.7, 0.75, 0.8],
      light: [5, 7.5, 11, 14.5, 18.5, 21, 20, 16.5, 12.5, 9, 6, 4.5]
    }
  },
  es: {
    name: 'Spain', capital: 'Madrid', wage: 0.8, price: 0.8, rankK: 0.9, first: 'easy',   // (round 3 · BAL: 0.9 — the capital's terminal row runs out of room at 27–28 M, the airlines' moods fall to 25 and nothing grows: rank 6 at 27 M instead of 30)
    climate: 'Hot summers, mild winters',
    special: 'Heat, a summer peak × 2, queues of tourists',
    demandText: 'Resorts, low-cost airlines, a huge summer season',
    sites: ['capital', 'coast', 'island'], pso: ['island'],
    siteNames: { capital: 'Near Madrid', coast: 'Costa', island: 'Balearic island' },
    wind: [0.12, 0.15, 0.08, 0.06, 0.08, 0.18, 0.20, 0.13],
    demand: { dom: 0.25, intl: 0.25, lcc: 0.35, charter: 0.15 },
    season: [0.6, 0.65, 0.8, 0.95, 1.1, 1.5, 2, 2, 1.4, 1, 0.7, 0.75],
    snow: false,
    land: { forest: 0.15, lakes: 0, fields: 0.45, rock: 0, hills: 0.35 },
    climateByMonth: {
      temp: [6, 8, 11, 13, 17, 23, 26, 25, 21, 15, 10, 7], snow: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      fog: [4, 2, 1, 1, 0, 0, 0, 0, 0, 1, 3, 4], wind: [0.3, 0.3, 0.3, 0.3, 0.25, 0.2, 0.2, 0.2, 0.2, 0.25, 0.3, 0.3],
      light: [9.5, 10.5, 12, 13, 14.5, 15, 14.5, 13.5, 12.5, 11, 10, 9.5]
    }
  },
  gr: {
    name: 'Greece', capital: 'Athens', wage: 0.75, price: 0.75, rankK: 0.82, first: 'tough',
    climate: 'Hot dry summers',
    special: 'Strong seasons: in summer nothing is enough, in winter it is quiet',
    demandText: 'Islands, charters, summer × 3, quiet winters',
    sites: ['capital', 'island'], pso: ['island'],
    siteNames: { capital: 'Near Athens', island: 'Aegean island' },
    wind: [0.30, 0.20, 0.06, 0.04, 0.12, 0.12, 0.06, 0.10],
    demand: { dom: 0.2, intl: 0.2, lcc: 0.32, charter: 0.28 },   // (round 3 · BAL: lcc 0.25 → 0.32, charter 0.35 → 0.28 — a low-cost-only airport stalled at rank 4 with ≈ 11 M of the 12.3 M a year rank 5 needs)
    season: [0.35, 0.35, 0.5, 0.8, 1.3, 2.2, 3, 3, 2, 1, 0.4, 0.4],
    snow: false,
    land: { forest: 0.2, lakes: 0, fields: 0.3, rock: 0, hills: 0.55 },
    climateByMonth: {
      temp: [10, 10, 12, 16, 21, 26, 29, 29, 24, 19, 15, 11], snow: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      fog: [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1], wind: [0.35, 0.35, 0.3, 0.25, 0.3, 0.4, 0.5, 0.5, 0.4, 0.3, 0.35, 0.35],
      light: [10, 10.5, 12, 13, 14, 14.5, 14.5, 13.5, 12.5, 11, 10, 9.5]
    }
  }
};
