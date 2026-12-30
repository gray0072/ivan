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
    // caves: low roofs, and humps on the floor for those who are too low
    { id: 'volcano-21', n: 21, region: 'volcano', name: 'Lanterns for the cave', cargo: ['crate', 'crate', 'crate'], par: 44, event: null, opens: [], weather: 'night', letter: 'volcano-21', mat: 'rock',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'dirt'], ['hill', 24, 2], ['flat', 9], ['sign', 'low'], ['flat', 7], ['on', 'rock'], ['zone', 'dark', 34], ['flat', 5], ['tunnel', 22, 2.1, 5], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 16, 0.8], ['climb', 4, 22], ['flat', 10], ['on', 'rock'], ['sign', 'low'], ['flat', 18], ['ramp', 7, 1, 0], ['zone', 'dark', 46],
        ['fork', { clear: 1.5 }, [['flat', 10], ['crests', 2, 2.6, 0.35, 0.2], ['flat', 12]], [['air', 7, -0.5], ['flat', 30]]], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 20, 0.8], ['fall', 4, 19], ['on', 'rock'], ['flat', 9], ['boulder', 0.24], ['flat', 9], ['crests', 3, 2.6, 0.78, 0.15], ['flat', 9], ['on', 'dirt'], ['climb', 5, 25], ['flat', 14],
      ] },

    // a loop: speed, or sticky wheels; and a ceiling: sticky wheels, slowly, with something that holds the load
    { id: 'volcano-22', n: 22, region: 'volcano', name: 'The ceiling road', cargo: ['sheep', 'sheep'], par: 66, event: null, opens: [], weather: 'night', letter: 'volcano-22', mat: 'rock',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'dirt'], ['hill', 26, 2.4], ['flat', 9], ['on', 'rock'], ['coins', 5, 18, 0.8], ['up', 20, 4], ['flat', 5], ['mailbox'], ['flat', 9], ['sign', 'loop'], ['flat', 7],
        ['fork', { clear: 2.1, out: 24 }, [['down', 18, 2.6], ['flat', 14], ['boulder', 0.2], ['flat', 9], ['waves', 2, 9, 0.6], ['flat', 9]], [['planks', 9, { once: true }], ['flat', 5], ['down', 18, 2.2], ['flat', 3], ['loop', 2.7], ['coins', 8, 16, 0.8], ['flat', 13], ['up', 13, 1]]], ['flat', 9], ['mailbox'], ['flat', 5], ['can'], ['flat', 5],
        ['on', 'dirt'], ['fall', 3, 18], ['flat', 9], ['on', 'rock'], ['sign', 'ceiling'], ['flat', 9], ['zone', 'dark', 60],
        ['fork', { clear: 1.74, out: 29 }, [['flat', 12], ['boulder', 0.26], ['flat', 10], ['crests', 3, 5, 1.3, 0], ['flat', 10]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['overhang', 6, 3.5], ['coins', 8, 20, 0.8], ['flat', 22], ['parcel', 'volcano-22-ceiling', 0, 1.1], ['flat', 4]]], ['flat', 9], ['on', 'dirt'], ['coins', 5, 22, 0.8], ['down', 24, 4], ['flat', 14],
      ] },

    // hot ground: do not stand on it; steps for big wheels
    { id: 'volcano-23', n: 23, region: 'volcano', name: 'Lava steps', cargo: ['aquarium'], par: 54, event: null, opens: [], weather: 'night', letter: 'volcano-23', mat: 'rock',
      ledge: { h: 6, angle: 27, mat: 'lava', parcel: 'volcano-23-oven' },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'lava'], ['flat', 7], ['on', 'rock'], ['flat', 9], ['coins', 5, 20, 0.8], ['hill', 24, 2], ['flat', 9], ['sign', 'hot'], ['flat', 7], ['on', 'lava'], ['flat', 16], ['on', 'rock'], ['flat', 9],
        ['step', 0.17], ['flat', 7], ['step', 0.2], ['flat', 7], ['step', 0.24], ['flat', 9], ['mailbox'], ['flat', 9], ['on', 'lava'], ['climb', 3, 17], ['on', 'rock'], ['flat', 9], ['crests', 3, 2.6, 0.78, 0.2], ['flat', 7], ['boulder', 0.24], ['flat', 9],
        ['on', 'lava'], ['crests', 2, 3, 0.7, 0.2], ['on', 'rock'], ['flat', 9], ['coins', 5, 18, 0.8], ['fall', 4, 20], ['flat', 9], ['boulder', 0.26], ['flat', 9],
        ['on', 'lava'], ['waves', 2, 9, 0.7], ['on', 'rock'], ['flat', 9], ['mailbox'], ['flat', 7], ['climb', 4.5, 24], ['flat', 9], ['on', 'lava'], ['flat', 10], ['on', 'rock'], ['flat', 14],
      ] },

    // the load hates heat: do not stay in it. The engine heats it most (render/lava.js shows it, the failure card counts it), so the humps before the last hot hill are
    // low: who has a cool engine arrives at the first try, and nothing else is to blame when it burns. A turbo overheats here
    { id: 'volcano-24', n: 24, region: 'volcano', name: 'Fireworks', cargo: ['fireworks', 'fireworks'], par: 50, event: null, opens: ['batSolar'], weather: 'night', letter: 'volcano-24', mat: 'rock',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['zone', 'hot', 22, 0.8], ['flat', 6], ['hill', 18, 1.4], ['on', 'dirt'], ['flat', 10], ['coins', 5, 22, 0.8], ['waves', 2, 12, 1], ['flat', 9], ['sign', 'hot'], ['flat', 7], ['on', 'rock'],
        ['zone', 'hot', 62, 1], ['flat', 7], ['climb', 3.5, 36], ['flat', 3], ['climb', 3.5, 36], ['flat', 8], ['on', 'lava'], ['flat', 9], ['on', 'rock'], ['coins', 5, 18, 0.8], ['down', 20, 3], ['flat', 9], ['mailbox'], ['flat', 9], ['on', 'dirt'], ['fall', 3, 18], ['flat', 22], ['on', 'rock'],
        ['ramp', 7, 1, 0], ['fork', { clear: 1.46 }, [['flat', 20]], [['air', 6.4, -0.5], ['flat', 24]]], ['flat', 9], ['crests', 3, 2.6, 0.55, 0.15], ['flat', 9], ['mailbox'], ['flat', 8],
        ['zone', 'hot', 74, 1], ['climb', 8, 25], ['flat', 9], ['on', 'lava'], ['hill', 12, 1], ['on', 'rock'], ['flat', 9], ['climb', 3, 20], ['flat', 14],
      ] },

    // the lava rises: up and out. A great jump for who is fast, a low way for who fits
    { id: 'volcano-25', n: 25, region: 'volcano', name: 'The kettle boils', cargo: ['anvil', 'cake'], par: 48, opens: [], weather: 'night', letter: 'volcano-25', mat: 'rock',
      event: { type: 'lava', from: 58, deep: 9, warn: 1.5, speed: 0.78, grow: 0.004, keep: 7.8 },
      pieces: [
        ['flat', 18], ['coins', 5, 12, 0.8], ['hill', 24, 1.8], ['flat', 9], ['sign', 'lava'], ['flat', 12], ['climb', 5, 20], ['flat', 9], ['on', 'dirt'], ['coins', 5, 20, 0.8], ['waves', 2, 11, 0.9], ['on', 'rock'], ['flat', 9], ['climb', 6, 24], ['flat', 9], ['boulder', 0.24], ['flat', 26],
        ['ramp', 8, 1.2, 0], ['fork', { clear: 1.62, out: 26 }, [['flat', 18]], [['air', 7.8, -0.4], ['flat', 24]]], ['flat', 9], ['climb', 8, 26], ['flat', 9], ['crests', 2, 2.6, 0.7, 0.2], ['flat', 9],
        ['on', 'lava'], ['flat', 8], ['on', 'rock'], ['flat', 7], ['can'], ['flat', 5], ['climb', 6, 23], ['flat', 9], ['on', 'dirt'], ['coins', 5, 28, 0.8], ['up', 30, 9], ['flat', 9], ['climb', 5, 27], ['flat', 14],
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
    out.push(['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 450 * 1.6) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
