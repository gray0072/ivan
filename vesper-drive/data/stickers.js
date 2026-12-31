'use strict';

// Vesper Drive — the stickers for the player's car, drawn by our own hand: outlines on a field of 100 × 100, x to the right, y down.
//   id: { name, price | how, colour, d: [[role, path, width]…] }   role: c the colour the player picks, d dark, w white; with a width the path is a line
//   price: credits, paid once for all cars · how: earned, { leader } a district leader beaten, { gold } a trial at place 1, { goal } the goal of any car, { lap } the Last Lap won
// CAR_AREAS: where a sticker lies well on each car, metres in the car's own space (x left, y up, z forward), measured on the shapes by
// tools/look-check.js, which also proves them: door [from z, to z, from y, to y] · bonnet, roof [half width, from z, to z] · rear: on the back [half width, from y, to y, what the
// plate or the spare wheel takes in the middle] or, with deck: the height of the lid, on the boot [half width, from z, to z, 0].
// Used by sim/livery.js (rules, places), render/stickers.js (the car in 3D), ui/car-art.js and ui/livery.js.

const STICKERS = (() => {
  // a disc, a gear wheel, the rays of a sun
  const dot = (x, y, r) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z';
  const cog = (n, r0, r1) => { const p = []; for (let i = 0; i < n; i++) for (const [t, r] of [[0.02, r0], [0.12, r1], [0.38, r1], [0.48, r0]]) { const a = (i + t) / n * Math.PI * 2 - Math.PI / 2; p.push((50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1)); } return 'M' + p.join('L') + 'Z'; };
  const rays = (n, r0, r1) => { let s = ''; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = (d, r) => (50 + Math.cos(a + d) * r).toFixed(1) + ' ' + (50 + Math.sin(a + d) * r).toFixed(1); s += 'M' + q(-0.22, r0) + 'L' + q(0, r1) + 'L' + q(0.22, r0) + 'Z'; } return s; };
  return {
    gull: { name: 'Gull', price: 150, colour: '#f4f6fb', d: [['c', 'M4 40C18 18 38 22 50 48C62 22 82 18 96 40C82 33 70 40 62 54L55 70C53 75 47 75 45 70L38 54C30 40 18 33 4 40Z'], ['d', 'M4 40C10 30 17 25 25 25L28 33C18 32 10 35 4 40ZM96 40C90 30 83 25 75 25L72 33C82 32 90 35 96 40Z'], ['d', dot(46, 56, 2.2) + dot(54, 56, 2.2) + 'M46 60L54 60L50 68Z']] },
    wave: { name: 'Wave', price: 150, colour: '#3fd0b4', d: [['c', 'M6 80C18 78 24 68 28 56C34 34 54 18 76 26C90 31 96 44 91 54C87 45 79 42 71 46C62 51 63 62 72 66C80 69 88 68 94 64L94 80Z'], ['w', 'M38 64C42 46 54 35 70 34', 4], ['w', 'M48 70C49 60 54 52 62 47', 3.5], ['d', 'M8 89C16 83 24 83 32 89C40 95 48 95 56 89C64 83 72 83 80 89C84 92 88 93 92 92', 5]] },
    crab: { name: 'Crab', price: 150, colour: '#ff6b5e', d: [['c', 'M27 68L10 74M30 75L16 87M73 68L90 74M70 75L84 87M42 42L39 29M58 42L61 29', 5], ['c', 'M20 60C20 45 35 39 50 39C65 39 80 45 80 60C80 74 65 81 50 81C35 81 20 74 20 60Z'], ['c', 'M25 52C11 46 5 32 13 18C16 26 20 28 23 23C27 17 25 13 24 10C38 16 40 32 30 40L34 48ZM75 52C89 46 95 32 87 18C84 26 80 28 77 23C73 17 75 13 76 10C62 16 60 32 70 40L66 48Z'], ['d', dot(39, 28, 4.4) + dot(61, 28, 4.4)], ['d', 'M39 62C45 70 55 70 61 62', 3.5]] },
    lighthouse: { name: 'Lighthouse', price: 150, colour: '#ff6b5e', d: [['c', 'M38 21L6 10L6 34ZM62 21L94 10L94 34Z'], ['w', 'M41 34L59 34L67 88L33 88Z'], ['c', 'M39.700 43L60.300 43L62.300 56L37.700 56ZM35.800 69L64.200 69L66 81L34 81Z'], ['d', 'M40 16L60 16L60 34L40 34ZM36 32L64 32L64 37L36 37ZM24 87L76 87L76 94L24 94Z'], ['w', 'M44 20L56 20L56 30L44 30Z'], ['c', 'M37 17L50 5L63 17Z']] },
    tram: { name: 'Night tram', price: 150, colour: '#ffb648', d: [['d', 'M50 16L42 7L58 7M36 5L64 5', 3.5], ['c', 'M22 26C22 18 27 15 34 15L66 15C73 15 78 18 78 26L80 80L20 80Z'], ['d', 'M29 26L71 26L73 48L27 48Z'], ['w', 'M34 29L49 29L42 45L31 45Z'], ['w', 'M21.500 55L78.500 55L78.700 59L21.300 59Z'], ['w', dot(33, 69, 5) + dot(67, 69, 5)], ['d', 'M24 80L76 80L71 91L29 91Z']] },
    anchor: { name: 'Anchor', price: 150, colour: '#2f5fd0', d: [['c', dot(50, 17, 8), 6], ['c', 'M50 26L50 86M33 40L67 40', 8], ['c', 'M14 62C19 78 32 87 50 87C68 87 81 78 86 62', 8], ['c', 'M5 70L13 49L27 65ZM95 70L87 49L73 65Z']] },
    herring: { name: 'Herring', price: 150, colour: '#7fb8ee', d: [['c', 'M6 52C20 30 48 26 70 45L94 28C89 42 89 60 94 74L70 58C48 77 20 74 6 52Z'], ['d', 'M8 48C22 30 47 27 69 45C48 36 26 38 8 48Z'], ['w', dot(21, 50, 5)], ['d', dot(21, 50, 2.4)], ['w', 'M33 40C38 48 38 56 33 63M46 42C50 49 50 56 46 62M58 45C61 50 61 55 58 60', 3]] },
    lantern: { name: 'Tomas’s lantern', how: { leader: 'tomas-quill' }, colour: '#ffb648', d: [['c', 'M33 28C33 4 67 4 67 28', 5], ['c', 'M27 27L73 27L65 38L35 38Z'], ['d', 'M35 38L65 38L70 77L30 77Z'], ['c', 'M50 41C60 53 61 60 58 67C55 73 45 73 42 67C39 60 40 53 50 41Z'], ['w', 'M50 56C54 61 54 67 50 70C46 67 46 61 50 56Z'], ['c', 'M26 76L74 76L77 89L23 89Z']] },
    crane: { name: 'Juno’s crane', how: { leader: 'juno-kask' }, colour: '#ffb648', d: [['d', 'M46 13L90 25M46 13L12 33M83 24L83 56', 3], ['c', 'M8 36L94 24', 7], ['c', 'M46 36L46 10', 6], ['c', 'M30 88L40 46M66 88L56 46M36 70L62 70', 6], ['d', 'M35 35L62 32L62 49L35 49Z'], ['w', 'M40 38L49 37L49 45L40 45Z'], ['c', 'M69 56L96 56L96 75L69 75Z'], ['w', 'M76 59L76 72M83 59L83 72M90 59L90 72', 2.5], ['d', 'M20 87L76 87L76 94L20 94Z']] },
    prism: { name: 'Iris’s glass', how: { leader: 'iris-vane' }, colour: '#b48cff', d: [['c', 'M50 6L86 32L74 82L26 82L14 32Z'], ['w', 'M50 6L50 42L14 32Z'], ['d', 'M50 42L74 82L26 82Z'], ['w', 'M50 42L86 32M50 42L74 82M50 42L26 82M50 6L50 42', 2.5]] },
    gear: { name: 'Berta’s gear', how: { leader: 'berta-flint' }, colour: '#c9d2e4', d: [['c', cog(9, 34, 46)], ['d', dot(50, 50, 24)], ['c', dot(50, 50, 15)], ['d', 'M50 38L50 62M39.600 44L60.400 56M60.400 44L39.600 56', 3]] },
    pine: { name: 'Elio’s pine', how: { leader: 'elio-marsh' }, colour: '#2fae66', d: [['d', 'M44 80L56 80L56 96L44 96Z'], ['c', 'M50 5L70 34L61 34L79 58L66 58L88 83L12 83L34 58L21 58L39 34L30 34Z'], ['w', 'M50 5L61 21L54 27L49 21L42 26L39 21Z'], ['d', 'M34 58L66 58L58 63L50 59L42 64ZM39 34L61 34L55 38L49 35L44 39Z']] },
    sun: { name: 'Sunny’s sun', how: { leader: 'sunny-rask' }, colour: '#ffc94d', d: [['c', rays(10, 32, 47)], ['c', dot(50, 50, 29)], ['d', 'M24 42L76 42L73 55C71 60 59 60 56 55L52 47L48 47L44 55C41 60 29 60 27 55Z'], ['w', 'M31 45L38 45L34 53ZM60 45L67 45L63 53Z'], ['d', 'M39 65C45 71 55 71 61 65', 3.5]] },
    watch: { name: 'Golden watch', how: { gold: true }, colour: '#ffc94d', d: [['d', 'M42 6L58 6L58 20L42 20ZM74 18L86 30L79 37L67 25Z'], ['c', dot(50, 56, 38)], ['w', dot(50, 56, 28)], ['d', 'M50 32L50 38M74 56L68 56M50 80L50 74M26 56L32 56', 4], ['d', 'M50 57L50 42M50 57L62 64', 5.5]] },
    shoe: { name: 'Horseshoe', how: { goal: true }, colour: '#c9d2e4', d: [['c', 'M32 86C12 62 14 16 50 16C86 16 88 62 68 86', 17], ['c', 'M20 82L42 82L42 94L20 94ZM58 82L80 82L80 94L58 94Z'], ['d', dot(27, 66, 3) + dot(23, 50, 3) + dot(27, 34, 3) + dot(40, 21, 3) + dot(60, 21, 3) + dot(73, 34, 3) + dot(77, 50, 3) + dot(73, 66, 3)]] },
    crown: { name: 'Crown of the Last Lap', how: { lap: true }, colour: '#ffc94d', d: [['c', 'M6 34L29 53L50 14L71 53L94 34L84 84L16 84Z'], ['c', dot(6, 31, 5) + dot(50, 12, 6) + dot(94, 31, 5)], ['d', 'M16 70L84 70L83 77L17 77Z'], ['w', dot(50, 57, 5) + dot(30, 62, 3.5) + dot(70, 62, 3.5)]] }
  };
})();
const STICKER_IDS = Object.keys(STICKERS);

const CAR_AREAS = {
  pip: { door: [-0.80, 0.78, 0.26, 0.86], bonnet: [0.70, 1.14, 1.62], roof: [0.53, -1.40, 0.48], rear: [0.60, 0.61, 0.93, 0] },
  civet: { door: [-0.86, 0.86, 0.23, 0.76], bonnet: [0.74, 0.82, 1.74], roof: [0.55, -0.98, 0.14], rear: [0.67, -1.93, -1.53, 0], deck: 0.90 },
  regent: { door: [-1.00, 1.00, 0.25, 0.90], bonnet: [0.82, 1.08, 2.10], roof: [0.59, -1.18, 0.46], rear: [0.74, -2.27, -1.74, 0], deck: 1.00 },
  zest: { door: [-0.89, 0.66, 0.23, 0.88], bonnet: [0.70, 1.13, 1.83], roof: [0.55, -1.52, 0.46], rear: [0.76, 0.37, 0.71, 0.30] },
  ox: { door: [-1.00, 0.99, 0.25, 0.90], bonnet: [0.86, 0.66, 2.30], roof: [0.64, -1.18, 0.08], rear: [0.82, -2.30, -1.94, 0], deck: 1.01 },
  dray: { door: [-0.83, 0.81, 0.43, 1.14], bonnet: [0.84, 0.88, 2.02], roof: [0.55, -1.78, 0.28], rear: [0.84, 0.71, 1.17, 0.36] },
  aria: { door: [-1.07, 1.08, 0.21, 0.90], bonnet: [0.76, 1.53, 2.02], roof: [0.60, -1.30, 0.64], rear: [0.76, 0.47, 0.79, 0.21] },
  k2: { door: [-0.88, 0.64, 0.21, 0.82], bonnet: [0.74, 1.09, 1.87], roof: [0.59, -1.02, 0.28], rear: [0.82, 0.41, 0.62, 0.27] },
  gt: { door: [-0.99, 0.77, 0.21, 0.78], bonnet: [0.80, 0.42, 2.00], roof: [0.57, -1.25, -0.28], rear: [0.44, 0.61, 0.85, 0] },
  halcyon: { door: [-0.93, 0.92, 0.31, 0.82], bonnet: [0.80, 0.62, 2.04], roof: [0.57, -1.08, 0.10], rear: [0.57, -2.22, -2.00, 0], deck: 0.91 }
};

// the plates of the cars in metres: [width, height, height of the middle over the ground]; no rear one where the spare wheel hangs. tools/look-check.js
// measures them on the shapes of render/car-parts.js
const CAR_PLATES = {
  pip: { front: [0.352, 0.135, 0.326], rear: [0.468, 0.116, 0.543] },
  civet: { front: [0.384, 0.133, 0.308], rear: [0.514, 0.116, 0.526] },
  regent: { front: [0.538, 0.120, 0.317], rear: [0.630, 0.115, 0.580] },
  zest: { front: [0.464, 0.114, 0.357], rear: [0.576, 0.117, 0.591] },
  dray: { front: [0.684, 0.106, 0.655], rear: null },
  ox: { front: [0.670, 0.126, 0.338], rear: [0.778, 0.118, 0.601] },
  aria: { front: [0.350, 0.129, 0.255], rear: [0.438, 0.115, 0.607] },
  k2: { front: [0.380, 0.109, 0.296], rear: [0.526, 0.115, 0.565] },
  gt: { front: [0.334, 0.122, 0.313], rear: [0.464, 0.116, 0.531] },
  halcyon: { front: [0.446, 0.116, 0.376], rear: [0.590, 0.118, 0.432] }
};
