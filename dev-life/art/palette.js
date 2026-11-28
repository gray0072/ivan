'use strict';

// Dev Life — art/palette.js: the colours: one palette per time of day blended by the clock, the season's tints, the
// era's touches; purely visual constants live here. Owner: session 1 · track B (look frame). Contract:
// spec/contracts.md › Drawing.
//
// STUB (session 1): the API it will offer —
//   Palette.at(hourF, season) → { sky, skyLow, wall, wallShade, floor, ink, light, lamp, glow, night } colours
//   Palette.mix(a, b, t) → colour

const Palette = {};
