'use strict';

// Hill Courier — region 5, Kettle Volcano: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: dark caves with low roofs, a loop and a ceiling to
// drive on, hot ground that burns wheels that stand, heat for the cargo and the turbo, the rising lava.
// The first of each is short and safe.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.volcano = {
  id: 'volcano',
  deliveries: [
    // a beam before a cave with bad air: 74 m, more than any run-up carries a burning engine, so only a battery gets through, and only a machine that is not high. Then the old caves with a jump over the low way
    { id: 'volcano-21', n: 21, region: 'volcano', name: 'Lanterns for the cave', cargo: ['crate', 'crate', 'crate'], par: 38, event: null, opens: [], weather: 'night', letter: 'volcano-21', mat: 'rock',
      needs: { engine: ['electric'], clearance: [0, 1, 2] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'dirt'], ['hill', 24, 2], ['flat', 9], ['sign', 'low'], ['flat', 7], ['beam', 1.6], ['flat', 5], ['on', 'rock'], ['zone', 'dark', 92], ['flat', 4], ['zone', 'gas', 74],
        ['tunnel', 20, 1.7, 5], ['flat', 2], ['coins', 5, 14, 0.8], ['hill', 18, 1], ['flat', 2], ['tunnel', 24, 1.7, 5], ['flat', 16], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 16, 0.8], ['climb', 4, 22], ['flat', 10], ['on', 'rock'], ['sign', 'low'], ['flat', 18], ['ramp', 7, 1, 0], ['zone', 'dark', 46],
        ['fork', { clear: 1.5 }, [['flat', 10], ['crests', 2, 2.6, 0.35, 0.2], ['flat', 12]], [['air', 7, -0.5], ['flat', 30]]], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 20, 0.8], ['fall', 4, 19], ['on', 'rock'], ['flat', 9], ['boulder', 0.24], ['flat', 9], ['crests', 3, 2.6, 0.5, 0.15], ['flat', 9], ['on', 'dirt'], ['climb', 5, 25], ['flat', 14],
      ] },

    // the ceiling is the only way: the old mine under it is full of lava. Sticky wheels for the wall and the ceiling, and up there only the magnet keeps the load. Then a loop
    // for who dares, the way below it for the others
    { id: 'volcano-22', n: 22, region: 'volcano', name: 'The ceiling road', cargo: ['sheep', 'sheep'], par: 57, event: null, opens: [], weather: 'night', letter: 'volcano-22', mat: 'rock',
      needs: { gear: ['sticky'], gadget: ['magnet'] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'dirt'], ['hill', 26, 2.4], ['flat', 9], ['on', 'rock'], ['coins', 5, 14, 0.8], ['up', 20, 4], ['flat', 5], ['mailbox'], ['flat', 7], ['sign', 'ceiling'], ['flat', 9], ['zone', 'dark', 60],
        ['fork', { clear: 1.74, out: 29, only: true }, [['flat', 7], ['gap', 15, 5, 'lava'], ['flat', 7]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['overhang', 6, 3.5], ['coins', 8, 20, 0.8], ['flat', 22], ['parcel', 'volcano-22-ceiling', 0, 1.1], ['flat', 4]]], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['fall', 3, 18], ['flat', 9], ['on', 'rock'], ['sign', 'loop'], ['flat', 9],
        ['fork', { clear: 2.1, out: 24 }, [['down', 18, 2.6], ['flat', 14], ['boulder', 0.2], ['flat', 9], ['waves', 2, 9, 0.6], ['flat', 9]], [['planks', 9, { once: true }], ['flat', 5], ['down', 18, 2.2], ['flat', 3], ['loop', 2.7], ['coins', 8, 16, 0.8], ['flat', 13], ['up', 13, 1]]], ['flat', 9], ['mailbox'], ['flat', 5], ['can'], ['flat', 9],
        ['crests', 3, 5, 1.1, 0], ['flat', 9], ['on', 'dirt'], ['coins', 5, 22, 0.8], ['down', 24, 4], ['flat', 14],
      ] },

    // the garden of the hotel: a long grating where the steam comes out (small wheels fall in, tracks do not), hot ground: do not stand on it, and a field of charred stumps (a low belly stays
    // before them). Then steps and stones that go by with the same big wheels
    { id: 'volcano-23', n: 23, region: 'volcano', name: 'Lava steps', cargo: ['aquarium'], par: 42, event: null, opens: [], weather: 'night', letter: 'volcano-23', mat: 'rock',
      needs: { clearance: [3, 4], any: [{ wheels: [3, 4] }, { gear: ['tracks'] }] },
      ledge: { h: 6, angle: 27, mat: 'lava', parcel: 'volcano-23-oven' },
      pieces: [
        ['flat', 16], ['coins', 3, 8, 0.8], ['on', 'lava'], ['flat', 7], ['on', 'rock'], ['flat', 9], ['hill', 24, 2], ['flat', 9], ['sign', 'bumps'], ['flat', 9], ['grid', 0.5, 14], ['coins', 4, 6, 0.8], ['flat', 7], ['mailbox'], ['flat', 7],
        ['sign', 'hot'], ['flat', 7], ['on', 'lava'], ['flat', 14], ['on', 'rock'], ['flat', 24], ['stumps', 0.6, 14], ['coins', 4, 8, 0.8], ['flat', 9], ['mailbox'], ['flat', 9], ['step', 0.18], ['flat', 7], ['step', 0.22], ['flat', 7], ['step', 0.26], ['flat', 9],
        ['on', 'lava'], ['climb', 3, 17], ['on', 'rock'], ['flat', 9], ['crests', 3, 2.6, 0.55, 0.2], ['flat', 7], ['boulder', 0.26], ['flat', 9],
        ['on', 'lava'], ['crests', 2, 3, 0.5, 0.2], ['on', 'rock'], ['flat', 9], ['mailbox'], ['coins', 4, 14, 0.8], ['fall', 4, 15], ['flat', 9], ['boulder', 0.2], ['flat', 9],
        ['on', 'lava'], ['waves', 2, 9, 0.7], ['on', 'rock'], ['flat', 9], ['climb', 4.5, 24], ['flat', 9], ['on', 'lava'], ['flat', 10], ['on', 'rock'], ['flat', 14],
      ] },

    // the load hates heat, and the engine heats it most (render/lava.js shows it, the failure card counts it). A lock for short machines, and behind it from a standing start the
    // oven: 112 m so hot that a burning engine cooks the load on the way, with two steps where a short machine stands up on its hind legs when the gas is held (at 28° children fell over six times). Later a second, milder oven
    { id: 'volcano-24', n: 24, region: 'volcano', name: 'Fireworks', cargo: ['fireworks', 'fireworks'], par: 49, event: null, opens: ['batSolar'], weather: 'night', letter: 'volcano-24', mat: 'rock',
      needs: { engine: ['electric'], maxSize: 2.5 },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 18, 1.4], ['on', 'dirt'], ['flat', 10], ['coins', 5, 22, 0.8], ['waves', 2, 12, 1], ['flat', 9], ['sign', 'hot'], ['flat', 9], ['on', 'rock'], ['gate', { len: 2.5 }], ['flat', 3], ['mailbox'], ['flat', 3],
        ['zone', 'hot', 112, 2], ['climb', 3, 23], ['flat', 7], ['climb', 3, 23], ['flat', 8], ['on', 'lava'], ['flat', 9], ['on', 'rock'], ['crests', 3, 2.6, 0.6, 0.2], ['flat', 7], ['coins', 5, 18, 0.8], ['down', 20, 3], ['flat', 5], ['on', 'lava'], ['waves', 2, 9, 0.7], ['on', 'rock'], ['flat', 12], ['mailbox'], ['flat', 9], ['on', 'dirt'], ['fall', 3, 18], ['flat', 22], ['on', 'rock'],
        ['ramp', 7, 1, 0], ['coins', 5, 12, 1, 0.7], ['fall', 1, 20], ['flat', 14], ['crests', 3, 2.6, 0.55, 0.15], ['flat', 9], ['mailbox'], ['flat', 8],
        ['zone', 'hot', 74, 1], ['climb', 8, 25], ['flat', 9], ['on', 'lava'], ['hill', 12, 1], ['on', 'rock'], ['flat', 9], ['climb', 3, 20], ['flat', 14],
      ] },

    // the lava rises: up and out. A great jump for who is fast, a low way for who fits
    { id: 'volcano-25', n: 25, region: 'volcano', name: 'The kettle boils', cargo: ['anvil', 'cake'], par: 41, opens: [], weather: 'night', letter: 'volcano-25', mat: 'rock',
      event: { type: 'lava', from: 58, deep: 7, warn: 1.5, speed: 0.78, grow: 0.004, keep: 6 },
      pieces: [
        ['flat', 18], ['coins', 3, 8, 0.8], ['hill', 24, 1.8], ['flat', 9], ['sign', 'lava'], ['flat', 12], ['climb', 5, 20], ['flat', 9], ['on', 'dirt'], ['coins', 4, 16, 0.8], ['waves', 2, 11, 0.9], ['on', 'rock'], ['flat', 9], ['climb', 6, 24], ['flat', 9], ['boulder', 0.24], ['flat', 7], ['up', 14, 3], ['flat', 9],
        ['ramp', 8, 1.2, 0], ['fork', { clear: 1.62, out: 26 }, [['flat', 18]], [['air', 7.8, -0.4], ['flat', 24]]], ['coins', 4, 9, 0.8], ['flat', 9], ['climb', 8, 26], ['flat', 9], ['crests', 2, 2.6, 0.7, 0.2], ['flat', 9],
        ['on', 'lava'], ['flat', 8], ['on', 'rock'], ['flat', 7], ['can'], ['flat', 5], ['climb', 6, 23], ['flat', 9], ['on', 'dirt'], ['coins', 4, 24, 0.8], ['up', 30, 9], ['flat', 9], ['climb', 5, 27], ['flat', 14],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  weather: 'night', mat: 'rock',
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 450), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 1.8], ['flat', 8], ['on', 'lava'], ['flat', 7], ['on', 'rock'], ['flat', 7]];
    out.push(['on', rng() < 0.7 ? 'rock' : 'dirt']);
    const pick = Math.floor(rng() * (5 + h1 * 5));
    if (pick === 0) out.push(['hill', r(20, 28), r(2, 3.2) + hard]);
    else if (pick === 1) out.push(['on', 'lava'], ['flat', r(7, 11) + hard * 6], ['on', 'rock']);
    else if (pick === 2) out.push(['zone', 'dark', 30], ['flat', 4], ['tunnel', 20, 2.1 - h1 * 0.25, 5]);
    else if (pick === 3) out.push(['boulder', r(0.16, 0.2) + hard * 0.05], ['flat', 9], ['step', r(0.14, 0.2) + hard * 0.04]);
    else if (pick === 4) { const h = r(4, 5.5) + hard * 3; out.push(['climb', h, r(20, 23) + hard * 4], ['flat', r(6, 9)], ['fall', h * r(0.5, 0.9), r(16, 20) + hard * 3]); }
    else if (pick === 5) out.push(['on', 'rock'], ['crests', 3, 2.6, r(0.5, 0.65) + hard * 0.08, 0.2]);
    else if (pick === 6) out.push(['sign', 'low'], ['flat', 24], ['ramp', 7, 1, 0], ['fork', { clear: hard > 1.2 ? 1.46 : 1.62 }, [['flat', 16]], [['air', 6.4 + h1, -0.5], ['coins', 5, 14, 0.8], ['flat', 18]]]);
    else if (pick === 7) out.push(['sign', 'loop'], ['flat', 7], ['fork', { clear: 2.1, out: 24 }, [['down', 16, 1.9], ['flat', 14]], [['planks', 9, { once: true }], ['flat', 5], ['down', 14, 1.6], ['flat', 7], ['loop', 2.7], ['coins', 8, 16, 0.8], ['flat', 22]]]);
    else if (pick === 8) out.push(['on', 'lava'], ['climb', r(2, 3) + hard, r(14, 18) + hard * 2], ['on', 'rock']);
    else out.push(['down', 20, 3], ['on', 'lava'], ['waves', 2, 9, 0.6 + hard * 0.1], ['on', 'rock']);
    // the barrier and the bad air of the deliveries, rare and soft: every machine gets on, only the run-up is gone, or it must not stand about for seven metres. No chance in it, so the rest of the road stays as its seed made it
    if (n % 11 === 6) out.push(['flat', 9], ['gate', {}], ['flat', 2], ['climb', 2.4 + h1 * 0.8, 15 + h1 * 3]);
    if (n % 13 === 9) out.push(['flat', 9], ['zone', 'gas', 7], ['flat', 12]);
    out.push(['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 450 * 1.6) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
