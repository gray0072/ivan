'use strict';

// Sky Hub — the weather of each country beyond the light climate of data/countries.js (temp, snow days, fog days,
// windiness, daylight by month): the latitude (the sun of render/sky.js Sky.light), thunderstorm days, gale days
// (Iceland, Norway), heat days, freezing-rain days, the nights the northern lights may show, and how each kind of
// site changes it (a valley's fog, an island's wind, the north's cold). sim/weather.js makes the played day's weather
// from these (snow on the runways and the plough, ice and de-icing, fog and ILS, storms and crosswind, heat, ash); the
// volcanic ash comes as an event (data/events.js, Iceland only). Read by sim/weather.js and the Node tools.
//
// WEATHER[country]: lat (°N of the capital's airport), months January first, in days of the month:
//   thunder (thunderstorm afternoons), gale (days of a gale: hours of strong wind, crosswind closes runways sooner),
//   heat (days whose top passes HEAT_TEMP), freezing (freezing rain: de-icing, ice), rain (rainy days, for the drawing)
//   aurora: the share of clear winter nights the northern lights show (0 where they never do)
// WEATHER_SITES[site]: × the chances (fog, wind, snow, thunder), + temp (°C), + lat (°): a valley is foggier and
//   snowier, a coast and an island windier, the north colder and farther north (Lapland, Finnmark).

const WEATHER = {
  se: { lat: 59.6,
    thunder: [0, 0, 0, 0, 1, 3, 4, 3, 1, 0, 0, 0], gale: [2, 2, 1, 1, 0, 0, 0, 0, 1, 1, 2, 2],
    heat: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], freezing: [2, 2, 2, 1, 0, 0, 0, 0, 0, 0, 1, 2],
    rain: [8, 7, 7, 7, 8, 9, 10, 11, 10, 11, 11, 10], aurora: 0.15 },
  no: { lat: 60.2,
    thunder: [0, 0, 0, 0, 1, 2, 3, 3, 1, 0, 0, 0], gale: [4, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 4],
    heat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], freezing: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2],
    rain: [10, 8, 9, 8, 9, 10, 11, 12, 12, 13, 12, 11], aurora: 0.25 },
  fi: { lat: 60.3,
    thunder: [0, 0, 0, 0, 1, 3, 4, 3, 1, 0, 0, 0], gale: [1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1],
    heat: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], freezing: [2, 2, 2, 1, 0, 0, 0, 0, 0, 0, 1, 2],
    rain: [8, 7, 7, 6, 7, 8, 9, 11, 10, 11, 11, 10], aurora: 0.3 },
  is: { lat: 64,
    thunder: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], gale: [7, 7, 6, 4, 2, 1, 1, 1, 3, 5, 6, 7],
    heat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], freezing: [3, 3, 3, 2, 0, 0, 0, 0, 0, 1, 2, 3],
    rain: [13, 12, 13, 11, 10, 10, 10, 11, 12, 13, 12, 13], aurora: 0.45 },
  es: { lat: 40.5,
    thunder: [0, 0, 1, 1, 3, 3, 2, 2, 2, 1, 0, 0], gale: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
    heat: [0, 0, 0, 0, 1, 6, 14, 13, 4, 0, 0, 0], freezing: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rain: [5, 5, 4, 6, 5, 3, 1, 1, 3, 6, 6, 6], aurora: 0 },
  gr: { lat: 37.9,
    thunder: [1, 1, 1, 1, 2, 2, 1, 1, 1, 2, 2, 1], gale: [1, 1, 1, 0, 0, 1, 2, 2, 1, 0, 1, 1],
    heat: [0, 0, 0, 0, 2, 9, 18, 18, 5, 0, 0, 0], freezing: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rain: [9, 8, 7, 5, 3, 1, 1, 1, 2, 5, 7, 9], aurora: 0 }
};

const WEATHER_SITES = {
  capital: { fog: 1, wind: 1, snow: 1, thunder: 1, temp: 0, lat: 0 },
  coast: { fog: 1.2, wind: 1.25, snow: 0.8, thunder: 0.9, temp: 1, lat: 0 },
  island: { fog: 1.1, wind: 1.45, snow: 0.7, thunder: 0.8, temp: 1.5, lat: 0 },
  valley: { fog: 1.6, wind: 1.15, snow: 1.35, thunder: 1.2, temp: -2, lat: 1 },
  north: { fog: 0.9, wind: 1.1, snow: 1.5, thunder: 0.7, temp: -6, lat: 7 }
};
