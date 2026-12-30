'use strict';

// Hill Courier — region 1, Green Valley: its deliveries and its endless road, written in the piece language of sim/track.js.
// The design is in spec/world.md. One new thing per delivery; the road is easy at first.
// ledge: the cliff behind the start with a parcel that only sticky wheels reach. par: seconds for the third star on Medium.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.valley = {
  id: 'valley',
  deliveries: [
    // gas and brake, soft hills: won by holding the gas
    { id: 'valley-1', n: 1, region: 'valley', name: 'The first letter', cargo: ['crate', 'crate'], par: 31, event: null, opens: [], weather: 'day', letter: 'valley-1',
      ledge: { h: 6, parcel: 'valley-1-cliff' },
      pieces: [
        ['coins', 5, 10, 0.7], ['flat', 16],
        ['hill', 28, 1.6], ['flat', 8], ['coins', 5, 12, 0.7], ['up', 18, 2.2], ['flat', 8], ['down', 20, 2.6],
        ['on', 'dirt'], ['waves', 2, 17, 0.9], ['flat', 8], ['coins', 7, 26, 0.8], ['hill', 28, 2.4], ['flat', 8],
        ['mailbox'], ['flat', 10], ['on', 'grass'], ['up', 20, 3], ['flat', 6], ['coins', 5, 14, 0.8], ['waves', 2, 20, 1.3], ['flat', 6],
        ['up', 18, 3], ['flat', 6], ['coins', 7, 26, 0.8], ['down', 34, 5.5], ['flat', 16],
      ] },

    // the cargo rolls: gentle driving, a deeper bed; the first cow
    { id: 'valley-2', n: 2, region: 'valley', name: 'Melons for the fair', cargo: ['melon', 'melon', 'melon', 'melon'], par: 35, event: null, opens: ['tankL'], weather: 'day', letter: 'valley-2',
      pieces: [
        ['flat', 14], ['coins', 5, 12, 0.7], ['hill', 26, 2], ['flat', 6], ['on', 'dirt'], ['waves', 3, 10, 0.55], ['flat', 10],
        ['on', 'grass'], ['climb', 4, 17], ['flat', 7], ['fall', 4.5, 18], ['sign', 'horn'], ['flat', 16], ['cow'], ['flat', 14],
        ['mailbox'], ['flat', 6], ['coins', 6, 24, 0.8], ['on', 'dirt'], ['waves', 4, 9.5, 0.7], ['on', 'grass'], ['flat', 8],
        ['hill', 22, 3], ['dip', 18, 1.6], ['flat', 7], ['coins', 5, 14, 0.8], ['up', 16, 3], ['flat', 6], ['on', 'dirt'], ['crest', 7, 0.7], ['flat', 9], ['on', 'grass'],
        ['fall', 4, 18], ['flat', 16],
      ] },

    // sharp tops in a row: a low belly lies on two of them and its wheels hang; a tall short machine tips over
    { id: 'valley-3', n: 3, region: 'valley', name: 'The hump road', cargo: ['crate', 'crate', 'crate'], par: 39, event: null, opens: ['diesel'], weather: 'day', letter: 'valley-3',
      pieces: [
        ['flat', 14], ['on', 'dirt'], ['crest', 5, 0.6], ['flat', 12], ['coins', 3, 5, 0.9, 0.3], ['hill', 10, 0.8], ['flat', 12], ['crests', 3, 2.6, 0.5, 0.2], ['flat', 12],
        ['on', 'grass'], ['hill', 22, 2.2], ['flat', 6], ['mailbox'], ['flat', 8],
        ['on', 'dirt'], ['crests', 3, 2.6, 0.62, 0.2], ['flat', 10], ['on', 'grass'], ['up', 14, 3], ['flat', 12],
        ['cave', 5, 1.32, 'valley-3-cave'], ['coins', 4, 6, 1.2], ['flat', 14],
        ['on', 'dirt'], ['crest', 3.6, 1.1], ['flat', 9], ['coins', 5, 14, 0.8], ['on', 'grass'], ['hill', 24, 2.6], ['flat', 7], ['mailbox'], ['flat', 8],
        ['on', 'dirt'], ['cow'], ['flat', 3], ['crest', 2.8, 1.15], ['flat', 10], ['on', 'grass'], ['coins', 5, 14, 0.8], ['down', 22, 3], ['flat', 14],
      ] },

    // steep: weight in front, a longer machine, enough pull; the cow at the foot takes the run-up away
    { id: 'valley-4', n: 4, region: 'valley', name: 'Granny\'s hill', cargo: ['anvil', 'crate'], par: 42, event: null, opens: ['winch'], weather: 'day', letter: 'valley-4',
      pieces: [
        ['flat', 14], ['hill', 26, 2.4], ['flat', 7], ['climb', 6, 23], ['flat', 8], ['fall', 3, 16], ['flat', 8], ['coins', 4, 9, 0.7], ['dip', 18, 1.4], ['flat', 6],
        ['on', 'dirt'], ['climb', 7, 27], ['flat', 10], ['on', 'grass'], ['down', 26, 4.5], ['flat', 8],
        ['mailbox'], ['flat', 14], ['cow'], ['flat', 5], ['on', 'dirt'], ['coins', 6, 30, 0.8], ['climb', 8, 30], ['flat', 6], ['climb', 7, 34], ['flat', 12],
        ['on', 'grass'], ['fall', 7, 20], ['flat', 9], ['waves', 2, 12, 0.8], ['flat', 5], ['mailbox'], ['flat', 7], ['climb', 3, 42], ['flat', 2.2], ['climb', 3, 42], ['flat', 14],
      ] },

    // the bridge falls behind the machine: quick, light, and the cake must stay whole
    { id: 'valley-5', n: 5, region: 'valley', name: 'The old bridge', cargo: ['cake'], par: 39, event: { type: 'collapse' }, opens: ['tracks'], weather: 'day', letter: 'valley-5',
      pieces: [
        ['flat', 14], ['hill', 24, 2], ['on', 'dirt'], ['waves', 2, 12, 0.6], ['flat', 7], ['coins', 4, 9, 0.9, 0.3], ['bridge', 11, 'rope', { sag: 0.5, depth: 7 }], ['flat', 10],
        ['on', 'grass'], ['up', 18, 3.5], ['flat', 6], ['fall', 3.5, 16], ['flat', 9], ['on', 'dirt'], ['crest', 6.4, 0.65], ['flat', 9], ['climb', 5, 24], ['flat', 9], ['on', 'grass'], ['down', 24, 4],
        ['flat', 7], ['mailbox'], ['flat', 7], ['sign', 'bridge'], ['flat', 9], ['coins', 8, 42, 0.8], ['bridge', 46, 'falling', { speed: 9.8, depth: 12 }], ['flat', 14],
        ['hill', 24, 2.6], ['dip', 18, 1.3], ['coins', 5, 14, 0.8], ['up', 18, 3], ['flat', 14],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 800), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 1.8], ['flat', 6]];
    out.push(['on', rng() < 0.55 ? 'grass' : 'dirt']);
    const pick = Math.floor(rng() * (4 + h1 * 6));
    if (pick === 0) out.push(['hill', r(20, 28), r(1.6, 3) + hard * 1.2]);
    else if (pick === 1) out.push(['waves', 2 + Math.floor(rng() * 3), r(9, 12), r(0.5, 0.8) + hard * 0.25]);
    else if (pick === 2) { const h = r(3, 5) + hard * 4; out.push(['climb', h, r(16, 20) + hard * 7], ['flat', r(5, 8)], ['fall', h * r(0.6, 1), r(14, 20) + hard * 4]); }
    else if (pick === 3) out.push(['dip', r(14, 20), r(1, 2) + hard * 0.7], ['up', 14, r(1, 3)]);
    else if (pick === 4) out.push(['crest', r(4.4, 5.2), r(0.5, 0.7) + hard * 0.25], ['flat', 8], ['crest', r(4.2, 5), r(0.6, 0.8) + hard * 0.25]);
    else if (pick === 5) out.push(['up', 12, r(2, 3)], ['coins', 5, 9, 1.2, 0.5], ['ramp', 7, r(0.8, 1.2) + hard * 0.3, r(1.5, 2.4) + hard * 0.5], ['flat', 12]);
    else if (pick === 6) out.push(['bridge', r(9, 14), 'rope', { sag: r(0.4, 0.7), depth: 8 }]);
    else if (pick === 7) out.push(['crests', 3, 2.6, r(0.45, 0.6) + hard * 0.1, 0.2]);
    else if (pick === 8) out.push(['climb', r(6, 10) + hard * 2, r(27, 30) + hard * 3], ['flat', 9], ['down', 26, r(5, 8)]);
    else out.push(['ramp', 6, r(1, 1.3) + hard * 0.2], ['flat', 9], ['waves', 2, 8.5, r(0.7, 0.9)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(['flat', r(6, 10)]);
    if (n % Math.round(5 + x / 800 * 3) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
