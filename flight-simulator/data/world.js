'use strict';

// ============================================================
// Aeropilot — the Wind Islands: the islands' shapes, the five
// airfields, landmarks. Pure data; sim/terrain.js turns the
// islands into heights, render/ draws them. x east, z south.
// peak: height of the middle; rough: how hilly; style: colours
// and trees; cone: a volcano with a crater.
// ============================================================

const ISLANDS = [
  { id: 'west', name: 'Windmill Isle', x: -2700, z: 300, r: 1050, peak: 70, rough: 45, style: 'farm' },
  { id: 'central', name: 'Harbour', x: 0, z: 0, r: 900, peak: 110, rough: 70, style: 'town' },
  { id: 'south', name: 'Palm Bay', x: 500, z: 2800, r: 1000, peak: 50, rough: 60, style: 'palm', lagoon: { x: 760, z: 2560, r: 260 } },
  { id: 'east', name: 'Smoke Rock', x: 2900, z: 300, r: 1050, peak: 90, rough: 60, style: 'rock', cone: { x: 3150, z: 500, r: 620, h: 430, crater: 110 } },
  { id: 'north', name: 'Frost Cape', x: 200, z: -2900, r: 1200, peak: 230, rough: 260, style: 'snow', canyon: { x0: -700, z0: -2500, x1: 1000, z1: -3300, w: 95 } },
  { id: 'islet1', name: '', x: -1350, z: -900, r: 260, peak: 60, rough: 50, style: 'rock' },
  { id: 'islet2', name: '', x: 1500, z: 1500, r: 240, peak: 40, rough: 40, style: 'palm' },
  { id: 'islet3', name: '', x: -1300, z: 1700, r: 280, peak: 75, rough: 60, style: 'farm' },
  { id: 'islet4', name: '', x: 1700, z: -1500, r: 260, peak: 80, rough: 70, style: 'rock' }
];

// the runway's centre, its direction (radians, 0 = north, clockwise; usable from both ends), its height
const AIRFIELDS = {
  west: { id: 'west', name: 'Windmill Isle', x: -2350, z: 560, heading: 1.75, elev: 14 },
  central: { id: 'central', name: 'Harbour', x: -120, z: 480, heading: 1.35, elev: 12 },
  south: { id: 'south', name: 'Palm Bay', x: 200, z: 2600, heading: 0.35, elev: 9 },
  east: { id: 'east', name: 'Smoke Rock', x: 2380, z: 60, heading: 0.1, elev: 12 },
  north: { id: 'north', name: 'Frost Cape', x: 250, z: -2080, heading: 1.5, elev: 16 }
};

// What stands on the islands and can be seen from far away (drawn by render/scenery3d.js; nothing here stops the plane).
// size: metres, the height of a tower or the half-width of a place (the town, the arch); heading: where its front looks;
// sea: true for what stands in the water. An arch can be flown through: the hole is as wide as `size` and as high as
// 0.9 of it, along its heading. tools/map-svg.js puts them on docs/map.svg and checks that they stand well.
const LANDMARKS = [
  // Windmill Isle: the Post's home, farms, seven windmills
  { kind: 'posthangar', x: -2365, z: 640, heading: 6.1, size: 30 },
  { kind: 'windmill', x: -2900, z: 40, heading: 1.9, size: 34 },
  { kind: 'windmill', x: -2690, z: 130, heading: 1.7, size: 34 },
  { kind: 'windmill', x: -2440, z: 200, heading: 2.0, size: 30 },
  { kind: 'windmill', x: -3120, z: 330, heading: 1.8, size: 30 },
  { kind: 'windmill', x: -2760, z: 800, heading: 0.6, size: 34 },
  { kind: 'windmill', x: -2160, z: 200, heading: 1.2, size: 28 },
  { kind: 'farm', x: -3240, z: 760, heading: 0.4, size: 40 },
  { kind: 'farm', x: -2980, z: -230, heading: 2.7, size: 40 },
  { kind: 'farm', x: -2500, z: -300, heading: 3.4, size: 40 },
  { kind: 'farm', x: -2560, z: 960, heading: 0.2, size: 40 },
  { kind: 'radiohut', x: -2010, z: 330, heading: 1.8, size: 42 },
  // Harbour: the town on the west shore with its piers, the lighthouse on its rock, the big wheel, the gull on the hill
  { kind: 'town', x: -480, z: 20, heading: 4.7, size: 190 },
  { kind: 'clocktower', x: -500, z: 10, heading: 4.7, size: 48 },
  { kind: 'pier', x: -790, z: 60, heading: 4.7, size: 110, sea: true },
  { kind: 'pier', x: -790, z: -90, heading: 4.7, size: 110, sea: true },
  { kind: 'crane', x: -690, z: 130, heading: 4.7, size: 34 },
  { kind: 'lighthouse', x: -930, z: -300, heading: 4.7, size: 62, sea: true },
  { kind: 'ferris', x: -500, z: -380, heading: 4.2, size: 34 },
  { kind: 'gullstatue', x: 30, z: -60, heading: 4.4, size: 36 },
  { kind: 'billboard', x: 280, z: -460, heading: 0.6, size: 30 },
  { kind: 'farm', x: 670, z: -110, heading: 1.4, size: 36 },
  // Palm Bay: huts on stilts by the beach, the old pyramid, a wreck, the first arch
  { kind: 'stilthuts', x: 1100, z: 2130, heading: 0.51, size: 60, sea: true },
  { kind: 'beach', x: 1010, z: 2290, heading: 0.9, size: 70 },
  { kind: 'pyramid', x: 470, z: 2960, heading: 5.4, size: 44 },
  { kind: 'wreck', x: 1540, z: 2830, heading: 0.7, size: 40, sea: true },
  { kind: 'village', x: 60, z: 3360, heading: 4.1, size: 90 },
  { kind: 'arch', x: 1130, z: 1880, heading: 0.9, size: 70, sea: true },
  { kind: 'heads', x: 1500, z: 1500, heading: 5.2, size: 22 },
  // Smoke Rock: the observatory, a village, hot springs
  { kind: 'observatory', x: 2820, z: -330, heading: 5.6, size: 26 },
  { kind: 'village', x: 2590, z: -90, heading: 4.6, size: 90 },
  { kind: 'springs', x: 3520, z: -60, heading: 0, size: 50 },
  { kind: 'billboard', x: 2560, z: 840, heading: 4.4, size: 30 },
  // Frost Cape: the ice castle, igloos, the polar station, a snowman
  { kind: 'castle', x: -140, z: -3240, heading: 3.6, size: 70 },
  { kind: 'igloos', x: 60, z: -2165, heading: 3.1, size: 36 },
  { kind: 'station', x: 450, z: -2185, heading: 3.1, size: 40 },
  { kind: 'snowman', x: 250, z: -1960, heading: 0, size: 26 },
  // the islets
  { kind: 'ruin', x: -1350, z: -900, heading: 2.2, size: 30 },
  { kind: 'windmill', x: -1290, z: 1680, heading: 5.4, size: 32 },
  { kind: 'nest', x: 1700, z: -1500, heading: 3.6, size: 24 },
  { kind: 'arch', x: 1270, z: -1050, heading: 2.4, size: 80, sea: true }
];
