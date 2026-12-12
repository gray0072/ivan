'use strict';

// Sky Hub — render/palette.js: the colours of the land by country (SPEC.md › Languages, app, graphics): Scandinavia (se, no, fi) with
// pines, spruces, birches, red wooden houses with white trim and darker greens — Norway's mountains steeper and
// snowier, Finland's lakes and spruce; Iceland with black lava, moss, no trees and colourful corrugated houses; Spain
// and Greece with white houses under terracotta, olives, palms, cypresses, dry grass and warm sand. Every terrain kind
// of the map has a colour here, plus the airport's own pavements (concrete, asphalt, the apron and its lines), the
// same in every country. Purely visual constants (AGENTS.md › Game constants). Read by render/*.js and the map
// renderer. Owner: session 1 · track B. Contract: spec/contracts.md § 3.
//
//   PALETTES[country] = { grass, grass2, field: [c1, c2, c3], forestFloor, water, waterDeep, shore, rock, hill,
//     mountain, snowCap, town, roadEdge, trees: [kind, …] (the first the most common), houseWalls: […],
//     houseRoofs: […], snowGround, lava (is only), concrete, asphalt,
//     — and beyond the contract —
//     style: 'nordic' | 'iceland' | 'med' (how houses are built), houseTrim, blockWalls: […] (flats in a town),
//     accent (doors, shutters, domes), lawn (a mown lawn: the terminal's reserve), dryGrass, sand,
//     steep (mountains' height factor), snowShare: [h1, h2, h3] (the share of a mountain under snow by its height),
//     flatRoofs (0..1: the share of town houses with a flat roof), apron, taxiLine, marking, glass, glassLit,
//     sky: [top, horizon] (the New game pictures) }
// Every value is '#rrggbb'. snowGround is the ground under full snow (spec/contracts.md § 7): the drawings mix their
// soft ground towards it by o.snow (render/art.js › Art.snowy), the renderer its ground tiles with Art.mix.

const PALETTES = (() => {
  // the airport's pavements and paint: the same everywhere, so the runway, the apron and the buildings' forecourts
  // match whichever file draws them
  const AIRPORT = {
    concrete: '#bdb9b0', asphalt: '#46494e', apron: '#c3bfb5', taxiLine: '#f2c230', marking: '#f4f4f0',
    glass: '#6f93ab', glassLit: '#ffd98a'
  };

  const P = {
    // Sweden: pine and spruce forest with birches, falu-red and yellow wooden houses with white corners, grey-black roofs
    se: {
      grass: '#6f9a4e', grass2: '#638e45', field: ['#b3b45c', '#c8bb6a', '#8c9b4b'], forestFloor: '#41603a',
      water: '#3e6e8e', waterDeep: '#2f5a78', shore: '#c4b78e', rock: '#8a8f94', hill: '#6a8c4a', mountain: '#7d8388',
      snowCap: '#f4f7fa', town: '#9aa68a', roadEdge: '#a8a28c', trees: ['pine', 'spruce', 'birch'],
      houseWalls: ['#8e2a1e', '#9a3324', '#e2c063', '#f0ece2', '#8e2a1e'], houseRoofs: ['#34373b', '#55595e', '#6e2a20'],
      houseTrim: '#f4f1ea', blockWalls: ['#d9b77a', '#c96f4a', '#e9e2d2', '#b8c2b0'], accent: '#2f5f8f',
      snowGround: '#eef2f6', lawn: '#79a653', dryGrass: '#a9a36a', sand: '#d8c9a0',
      style: 'nordic', steep: 1, snowShare: [0.2, 0.35, 0.5], flatRoofs: 0.1, sky: ['#7fa6cf', '#dfe9f0']
    },
    // Norway: darker greens, steep snowy mountains, red and white houses, some with turf roofs
    no: {
      grass: '#638d46', grass2: '#57803f', field: ['#9fae58', '#b7b465', '#7f9447'], forestFloor: '#385634',
      water: '#33627f', waterDeep: '#244c69', shore: '#a9a38e', rock: '#7c8288', hill: '#5c7f42', mountain: '#727a80',
      snowCap: '#f6f9fb', town: '#93a184', roadEdge: '#a29e8c', trees: ['spruce', 'pine', 'birch'],
      houseWalls: ['#8e2a1e', '#f0ece2', '#e0bf62', '#5f7a8c', '#a3351f'], houseRoofs: ['#34373b', '#5f7d3c', '#55595e'],
      houseTrim: '#f4f1ea', blockWalls: ['#e9e2d2', '#c9a06a', '#a8b4bc', '#d4c4a8'], accent: '#2c4f75',
      snowGround: '#eef2f6', lawn: '#72a04d', dryGrass: '#9f9d68', sand: '#cfc4a2',
      style: 'nordic', steep: 1.2, snowShare: [0.3, 0.42, 0.52], flatRoofs: 0.1, sky: ['#6f97c2', '#d9e4ec']
    },
    // Finland: spruce first, lakes everywhere, birches, red and yellow houses
    fi: {
      grass: '#6c984c', grass2: '#5f8b43', field: ['#adb35b', '#c2b968', '#899a4a'], forestFloor: '#3d5c37',
      water: '#355f80', waterDeep: '#284c6b', shore: '#bfb48e', rock: '#868b90', hill: '#668948', mountain: '#7a8085',
      snowCap: '#f4f7fa', town: '#97a487', roadEdge: '#a8a28c', trees: ['spruce', 'birch', 'pine'],
      houseWalls: ['#8e2a1e', '#e2c063', '#f0ece2', '#a7b89f', '#8e2a1e'], houseRoofs: ['#34373b', '#55595e', '#7a2c22'],
      houseTrim: '#f4f1ea', blockWalls: ['#e9e2d2', '#d8c08a', '#bcc4c8', '#c98f6a'], accent: '#2b4f86',
      snowGround: '#eef2f6', lawn: '#77a451', dryGrass: '#a8a26a', sand: '#d6c8a0',
      style: 'nordic', steep: 0.9, snowShare: [0.25, 0.4, 0.5], flatRoofs: 0.15, sky: ['#86acd2', '#e6eef2']
    },
    // Iceland: moss over black lava, no trees (only low scrub), dark rock, colourful corrugated houses
    is: {
      grass: '#7c9a5a', grass2: '#6d8b50', field: ['#93a866', '#a6ae6e', '#80975f'], forestFloor: '#5a7444',
      water: '#3a6680', waterDeep: '#284f68', shore: '#3d3b3a', rock: '#4d4d50', hill: '#6c8457', mountain: '#5b5d61',
      snowCap: '#f2f5f8', town: '#8f9a86', roadEdge: '#7d7a74', trees: ['shrub'],
      houseWalls: ['#c8382c', '#2f6fb3', '#f0ece2', '#e2b83f', '#3a8f6b', '#e8e4dc'], houseRoofs: ['#b93b2c', '#2e6f9e', '#34373b', '#3f8a4f'],
      houseTrim: '#f4f1ea', blockWalls: ['#e9e2d2', '#c9d3d8', '#e2b83f', '#b9573f'], accent: '#c8382c',
      snowGround: '#eef2f6', lava: '#2d2b2c', lawn: '#7ea65a', dryGrass: '#9a9a6a', sand: '#3d3b3a',
      style: 'iceland', steep: 1.1, snowShare: [0.3, 0.45, 0.6], flatRoofs: 0.05, sky: ['#7d9bb8', '#e2e8ec']
    },
    // Spain: dry grass, ochre fields, olives, cypresses and palms, white and cream houses under terracotta
    es: {
      grass: '#a3a05c', grass2: '#b0a864', field: ['#d4b86a', '#c69f5c', '#9a9a52'], forestFloor: '#8b8a54',
      water: '#2f86b0', waterDeep: '#1f6a96', shore: '#e6d2a0', rock: '#b3a38c', hill: '#a59563', mountain: '#9c8b74',
      snowCap: '#f4f4f2', town: '#d8ccb2', roadEdge: '#cdbf9e', trees: ['olive', 'cypress', 'palm', 'shrub'],
      houseWalls: ['#f6f2ea', '#f1e6cf', '#efe0c0', '#f6f2ea', '#e9d3b0'], houseRoofs: ['#c0603a', '#b5532f', '#cc6d43'],
      houseTrim: '#ffffff', blockWalls: ['#f3ede0', '#efdcbc', '#e8cfa8', '#f6f2ea'], accent: '#7a4a2a',
      snowGround: '#eef2f6', lawn: '#8fae5a', dryGrass: '#c4b277', sand: '#ead6a4',
      style: 'med', steep: 1, snowShare: [0, 0.15, 0.3], flatRoofs: 0.3, sky: ['#4d97d6', '#cfe6f3']
    },
    // Greece: dry hills, olives and cypresses, white cubes with blue doors, flat roofs, an Aegean sea
    gr: {
      grass: '#aba363', grass2: '#b8ad6b', field: ['#cdb46e', '#bfa064', '#a09d58'], forestFloor: '#8a8a58',
      water: '#1f7fb8', waterDeep: '#145f96', shore: '#e8dab2', rock: '#b9b2a2', hill: '#a69c6a', mountain: '#a39985',
      snowCap: '#f4f4f2', town: '#e2dccd', roadEdge: '#d2c8ae', trees: ['olive', 'cypress', 'shrub', 'pine'],
      houseWalls: ['#fbfbf8', '#f6f4ee', '#fbfbf8', '#f2eee4'], houseRoofs: ['#c0603a', '#b85a36'],
      houseTrim: '#ffffff', blockWalls: ['#f6f4ee', '#efe6d4', '#fbfbf8'], accent: '#1f5fa8',
      snowGround: '#eef2f6', lawn: '#90ad5c', dryGrass: '#c8b97c', sand: '#ecdcb0',
      style: 'med', steep: 0.95, snowShare: [0, 0.1, 0.25], flatRoofs: 0.7, sky: ['#3f8fd6', '#d3e9f5']
    }
  };
  for (const k in P) P[k] = Object.assign({ country: k }, AIRPORT, P[k]);
  return P;
})();
