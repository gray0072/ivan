'use strict';

// Hill Courier — region 3, Red Canyon: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: boulders, deep sand, a wall with the mine as the
// long way round, a canyon to jump over or to climb through, and the rockfall. The first of each kind is short and safe.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.canyon = {
  id: 'canyon',
  deliveries: [
    // boulders: big wheels or height; a low machine takes the tunnel under the worst of them (1.36 m: the usual height is too tall for it, so who is slow, a heavy one on
    // tracks above all, neither flies over nor creeps under)
    { id: 'canyon-11', n: 11, region: 'canyon', name: 'Water for the miners', cargo: ['aquarium'], par: 50, event: null, opens: [], weather: 'hot', letter: 'canyon-11', mat: 'dirt',
      ledge: { h: 7, parcel: 'canyon-11-cliff' },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 26, 1.5], ['flat', 9], ['on', 'rock'], ['boulder', 0.16], ['flat', 10], ['boulder', 0.19], ['flat', 9], ['on', 'dirt'],
        ['up', 16, 2.4], ['flat', 8], ['on', 'rock'], ['boulder', 0.18], ['flat', 7], ['boulder', 0.32], ['flat', 9], ['on', 'dirt'], ['coins', 5, 20, 0.8], ['hill', 24, 2], ['flat', 6], ['mailbox'], ['flat', 7],
        ['sign', 'low'], ['flat', 18], ['ramp', 7, 1, 0], ['fork', { clear: 1.36 }, [['flat', 18]], [['air', 5, -0.5], ['on', 'rock'], ['flat', 12], ['boulder', 0.2], ['flat', 13]]], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 14, 0.8], ['fall', 3, 17], ['flat', 9], ['on', 'rock'], ['boulder', 0.2], ['flat', 12], ['boulder', 0.34, true], ['flat', 14], ['boulder', 0.2], ['flat', 9], ['on', 'dirt'], ['up', 18, 2.4], ['flat', 14],
      ] },

    // the long sand, one question and asked at once: wheels of the usual size dig themselves in after about 35 m, with any run-up and always at the same place, 10 s after
    // the start; one bigger wheel in front, tracks or a very light machine roll through any length. What follows asks for the same, but shorter
    { id: 'canyon-12', n: 12, region: 'canyon', name: 'The long sand', cargo: ['melon', 'melon', 'melon'], par: 48, event: null, opens: ['turbo'], weather: 'hot', letter: 'canyon-12', mat: 'dirt',
      pieces: [
        ['flat', 18], ['coins', 5, 12, 0.8], ['on', 'sand'], ['flat', 7], ['on', 'dirt'], ['flat', 10], ['hill', 26, 2], ['sign', 'sand'], ['flat', 9], ['on', 'sand'], ['flat', 44], ['on', 'dirt'], ['flat', 10],
        ['coins', 5, 16, 0.8], ['up', 18, 3], ['flat', 8], ['fall', 3, 18], ['flat', 4], ['on', 'sand'], ['flat', 8], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'rock'], ['crests', 3, 5, 0.85, 0], ['flat', 26], ['on', 'sand'], ['dip', 14, 1], ['on', 'rock'], ['flat', 13], ['mailbox'], ['flat', 7],
        ['on', 'dirt'], ['climb', 5, 23], ['flat', 9], ['coins', 6, 24, 0.8], ['down', 26, 5], ['on', 'sand'], ['flat', 12], ['hill', 10, 1], ['flat', 9], ['on', 'dirt'], ['flat', 14],
      ] },

    // a wall: sticky wheels go up, the others go back and fall into the old mine, the long way round
    { id: 'canyon-13', n: 13, region: 'canyon', name: 'Up the wall', cargo: ['crate', 'crate'], par: 58, event: null, gives: ['sticky'], opens: [], weather: 'hot', letter: 'canyon-13', mat: 'dirt',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 24, 2], ['flat', 9], ['on', 'rock'], ['flat', 9], ['sign', 'wall'], ['flat', 6], ['cow'], ['flat', 3],
        ['fork', { clear: 1.88, out: 28 }, [['flat', 16]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 6], ['coins', 6, 12, 0.8], ['flat', 8], ['can'], ['flat', 8]]], ['flat', 9],
        ['on', 'dirt'], ['mailbox'], ['flat', 5], ['can'], ['flat', 3], ['fall', 4, 20], ['flat', 9], ['on', 'sand'], ['flat', 7], ['on', 'rock'], ['flat', 5], ['puddle', 5], ['flat', 7], ['sign', 'wall'], ['flat', 6], ['cow'], ['flat', 3],
        ['fork', { clear: 1.76, out: 33 }, [['flat', 8], ['on', 'sand'], ['flat', 9], ['on', 'rock'], ['flat', 5], ['crests', 3, 4, 0.95, 0], ['flat', 7], ['boulder', 0.32], ['flat', 10]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 7.5], ['coins', 8, 20, 0.8], ['flat', 24]]], ['flat', 9],
        ['on', 'dirt'], ['down', 26, 4], ['flat', 14],
      ] },

    // canyons to jump over: with a longer machine or fast wheels the cake arrives, the road falls away behind each jump and catches it softly. Into the first and the last
    // one can also creep down and climb out; the second one has no ground: it asks for speed, not for much of it, only a slow heavy machine falls in.
    // The mailbox behind it keeps the cake for the last canyon, which breaks it more often than the others
    { id: 'canyon-14', n: 14, region: 'canyon', name: 'Canyon jump', cargo: ['cake'], par: 46, event: null, opens: ['wing'], weather: 'hot', letter: 'canyon-14', mat: 'dirt',
      pieces: [
        ['flat', 18], ['coins', 5, 12, 0.8], ['on', 'rock'], ['ramp', 7, 0.8, 0.9], ['flat', 14], ['on', 'dirt'], ['hill', 24, 2], ['flat', 24], ['on', 'rock'], ['coins', 6, 16, 1.4, 1],
        ['ramp', 8, 1.2, 0], ['fall', 3, 45], ['flat', 2], ['climb', 2.4, 31], ['flat', 3], ['down', 16, 2], ['on', 'dirt'], ['down', 18, 2.6], ['flat', 7], ['mailbox'], ['flat', 9], ['sign', 'gap'], ['flat', 17],
        ['on', 'rock'], ['ramp', 8, 1.3, 0], ['gap', 4.4, 6], ['flat', 3], ['down', 16, 2], ['on', 'dirt'], ['waves', 2, 12, 1], ['flat', 8], ['mailbox'], ['flat', 6], ['up', 16, 3], ['flat', 26],
        ['zone', 'wind', 40, -500], ['on', 'rock'], ['ramp', 8, 1.5, 0], ['fall', 3.2, 45], ['flat', 2], ['climb', 2, 36], ['flat', 3], ['down', 16, 2], ['flat', 18],
      ] },

    // the rockfall: it comes with a rumble and a warning, and it gets faster
    { id: 'canyon-15', n: 15, region: 'canyon', name: 'Rockfall', cargo: ['anvil', 'crate', 'crate'], par: 46, opens: ['booster'], weather: 'hot', letter: 'canyon-15', mat: 'dirt',
      event: { type: 'rockfall', from: 62, gap: 40, warn: 1.2, speed: 6.7, grow: 0.045, keep: 20 },
      pieces: [
        ['flat', 18], ['coins', 5, 12, 0.8], ['hill', 26, 2], ['flat', 10], ['sign', 'rocks'], ['flat', 14], ['down', 26, 4], ['flat', 10], ['on', 'rock'], ['thing', 'rockdrop', 0, 0, { r: 0.3, lead: 26, high: 8 }], ['flat', 12],
        ['on', 'dirt'], ['coins', 5, 22, 0.8], ['waves', 2, 12, 0.9], ['flat', 10], ['on', 'sand'], ['flat', 6], ['on', 'dirt'], ['flat', 16], ['ramp', 7, 1, 0], ['fork', { clear: 1.6 }, [['flat', 16]], [['air', 6.4, -0.5], ['flat', 18]]], ['flat', 9],
        ['climb', 4, 20], ['coins', 5, 14, 0.8], ['flat', 9], ['thing', 'rockdrop', 0, 0, { r: 0.36, lead: 28, high: 8 }], ['flat', 9], ['down', 20, 4], ['flat', 8], ['bridge', 14, 'rope', { sag: 0.5, depth: 12 }], ['can'], ['flat', 9],
        ['thing', 'rockdrop', 0, 0, { r: 0.4, lead: 28, high: 8 }], ['flat', 12], ['up', 28, 7], ['flat', 10], ['thing', 'rockdrop', 0, 0, { r: 0.42, lead: 26, high: 8 }], ['flat', 16], ['up', 20, 4.6], ['flat', 14],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  weather: 'hot', mat: 'dirt',
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 700), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 2], ['flat', 8], ['on', 'sand'], ['flat', 6], ['on', 'dirt'], ['flat', 8]];
    out.push(['on', rng() < 0.5 ? 'dirt' : 'rock']);
    const pick = Math.floor(rng() * (5 + h1 * 5));
    if (pick === 0) out.push(['boulder', r(0.16, 0.2) + hard * 0.05], ['flat', 9], ['boulder', r(0.16, 0.2) + hard * 0.05]);
    else if (pick === 1) out.push(['on', 'sand'], ['flat', r(8, 12) + hard * 6], ['on', 'dirt']);
    else if (pick === 2) out.push(['flat', 12], ['ramp', 8, 1 + hard * 0.2, 0], ['fall', 2.6 + hard * 0.6, 45], ['flat', 2], ['climb', 2.2 + hard * 0.4, 30 + hard * 3]);
    else if (pick === 3) { const h = r(4, 5.5) + hard * 3; out.push(['climb', h, r(20, 23) + hard * 5], ['flat', r(6, 9)], ['fall', h * r(0.6, 1), r(16, 20) + hard * 3]); }
    else if (pick === 4) out.push(['hill', r(20, 26), r(2, 3) + hard]);
    else if (pick === 5) out.push(['thing', 'rockdrop', 0, 0, { r: r(0.28, 0.34) + hard * 0.05, lead: 27, high: 8 }], ['flat', 10], ['thing', 'rockdrop', 0, 0, { r: r(0.28, 0.36) + hard * 0.05, lead: 27, high: 8 }]);
    else if (pick === 6) out.push(['sign', 'low'], ['flat', 24], ['ramp', 7, 1, 0], ['fork', { clear: hard > 1.2 ? 1.42 : 1.6 }, [['flat', 16]], [['air', 6.4 + h1 * 0.8, -0.5], ['coins', 5, 14, 0.8], ['flat', 18]]]);
    else if (pick === 7) out.push(['sign', 'wall'], ['flat', 6], ['cow'], ['flat', 3], ['fork', { clear: 2.1, out: 28 }, [['flat', 14]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 5], ['coins', 8, 14, 0.8], ['flat', 16]]]);
    else if (pick === 8) out.push(['on', 'rock'], ['crests', 3, 3, r(0.5, 0.65) + hard * 0.1, 0.3]);
    else out.push(['down', 24, 5], ['on', 'sand'], ['flat', 16 + hard * 6], ['on', 'dirt']);
    out.push(['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 700 * 2) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
