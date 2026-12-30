'use strict';

// Hill Courier — region 6, Storm Summit: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: strong wind, a road that asks for the spare gear,
// jumps and rope bridges in the wind, the rival as the load, and the long last climb with all regions in small.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.summit = {
  id: 'summit',
  deliveries: [
    // head wind: low and heavy; the balloons pull at the light ones
    { id: 'summit-26', n: 26, region: 'summit', name: 'Kites', cargo: ['balloons', 'balloons', 'balloons'], par: 56, event: null, opens: [], weather: 'storm', letter: 'summit-26', mat: 'grass',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['zone', 'wind', 24, -500], ['hill', 26, 2], ['flat', 9], ['on', 'rock'], ['sign', 'wind'], ['flat', 9], ['zone', 'wind', 60, -1000], ['climb', 5, 23], ['flat', 9], ['crests', 2, 5, 0.9, 0.5], ['flat', 9],
        ['on', 'grass'], ['coins', 5, 18, 0.8], ['down', 20, 3], ['flat', 9], ['mailbox'], ['flat', 9], ['on', 'dirt'], ['fall', 3, 18], ['flat', 9], ['on', 'rock'], ['zone', 'wind', 44, -1100], ['bridge', 16, 'rope', { sag: 0.7, depth: 12 }], ['flat', 8], ['climb', 5, 25], ['flat', 9],
        ['on', 'grass'], ['coins', 5, 22, 0.8], ['waves', 2, 12, 1.1], ['flat', 9], ['mailbox'], ['flat', 7], ['parcel', 'summit-26-kite', 0, 3.35], ['flat', 6], ['on', 'rock'], ['zone', 'wind', 70, -1250], ['climb', 7, 26], ['flat', 9], ['hill', 18, 1.8], ['flat', 14],
      ] },

    // ice first, then a wall or deep snow: one gear is not enough, the mailbox is the place to change it
    { id: 'summit-27', n: 27, region: 'summit', name: 'The two-gear road', cargo: ['crate', 'crate'], par: 66, event: null, opens: [], weather: 'storm', cold: 0.4, letter: 'summit-27', mat: 'rock',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 24, 2], ['flat', 9], ['sign', 'gears'], ['flat', 9], ['crests', 3, 2.6, 0.6, 0.15], ['flat', 4], ['on', 'ice'], ['climb', 4.8, 18], ['flat', 9], ['on', 'rock'], ['flat', 8], ['mailbox'], ['flat', 10],
        ['coins', 5, 16, 0.8], ['down', 18, 3], ['flat', 9], ['on', 'dirt'], ['sign', 'wall'], ['flat', 6], ['cow'], ['flat', 3],
        ['fork', { clear: 2.1, out: 28 }, [['flat', 8], ['on', 'mud'], ['flat', 18], ['on', 'rock'], ['flat', 14]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 6], ['coins', 8, 20, 0.8], ['flat', 20]]], ['flat', 9],
        ['on', 'mud'], ['flat', 22], ['waves', 2, 8, 0.5], ['on', 'rock'], ['flat', 8], ['can'], ['flat', 4], ['on', 'snow'], ['flat', 10], ['on', 'rock'], ['flat', 9], ['mailbox'], ['flat', 10],
        ['crests', 3, 2.6, 0.6, 0.15], ['flat', 4], ['on', 'ice'], ['climb', 5.2, 18.5], ['flat', 7], ['on', 'rock'], ['flat', 14],
      ] },

    // jumps and rope bridges in the wind
    { id: 'summit-28', n: 28, region: 'summit', name: 'The broken cable road', cargo: ['pipes', 'eggs'], par: 52, event: null, opens: [], weather: 'storm', letter: 'summit-28', mat: 'rock',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'dirt'], ['hill', 24, 2], ['on', 'rock'], ['flat', 9], ['sign', 'gap'], ['flat', 24], ['ramp', 8, 1.6, 0], ['gap', 3, 9], ['down', 12, 1.4], ['flat', 9], ['mailbox'], ['flat', 9],
        ['bridge', 14, 'rope', { sag: 0.9, depth: 14 }], ['flat', 6], ['bridge', 14, 'rope', { sag: 0.9, depth: 14 }], ['flat', 9], ['mailbox'], ['coins', 5, 20, 0.8], ['flat', 34],
        ['ramp', 8, 1.7, 0], ['gap', 9, 9], ['down', 12, 1.2], ['flat', 26], ['ramp', 8, 1.7, 0], ['gap', 9.5, 9], ['down', 12, 1.2], ['flat', 12], ['mailbox'], ['flat', 6], ['can'], ['coins', 5, 18, 0.8], ['flat', 34],
        ['ramp', 8, 1.8, 0], ['gap', 10.5, 9], ['down', 14, 1.4], ['flat', 9], ['zone', 'wind', 44, -700], ['bridge', 18, 'rope', { sag: 1.2, depth: 14 }], ['flat', 9], ['climb', 5, 25], ['flat', 14],
      ] },

    // the rival is the load: long, not to be shaken, and far to go
    { id: 'summit-29', n: 29, region: 'summit', name: 'SkyDrop falls', cargo: ['drone'], par: 62, opens: [], weather: 'storm', cold: 0.4, letter: 'summit-29', mat: 'rock',
      ledge: { h: 8, parcel: 'summit-29-nest' },
      event: { type: 'avalanche', from: 250, gap: 32, warn: 1.4, speed: 9.4, grow: 0.05, keep: 20, to: 420 },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 26, 2.4], ['flat', 9], ['boulder', 0.26], ['flat', 9], ['on', 'snow'], ['flat', 12], ['on', 'rock'], ['flat', 5], ['mailbox'], ['flat', 9], ['climb', 3, 38], ['flat', 3.4], ['climb', 3, 38], ['flat', 3], ['sign', 'bumps'], ['flat', 7], ['crests', 3, 5, 1.35, 0], ['flat', 9], ['mailbox'], ['flat', 9],
        ['zone', 'wind', 40, -1300], ['climb', 6, 28], ['flat', 9], ['sign', 'low'], ['flat', 18], ['ramp', 7, 1, 0], ['fork', { clear: 1.46 }, [['flat', 20]], [['air', 7, -0.5], ['flat', 24]]], ['flat', 14], ['mailbox'], ['flat', 10],
        ['coins', 5, 26, 0.8], ['down', 30, 7], ['flat', 9], ['on', 'ice'], ['down', 20, 4], ['on', 'rock'], ['flat', 9], ['waves', 2, 11, 1], ['flat', 9], ['on', 'snow'], ['flat', 9], ['on', 'rock'], ['climb', 4, 22], ['flat', 9], ['coins', 5, 22, 0.8], ['down', 26, 6], ['flat', 14],
      ] },

    // the last climb: all regions in small. The humps in the middle grow one by one behind a sign, and a mailbox stands before every danger: long, never unfair
    { id: 'summit-30', n: 30, region: 'summit', name: 'The lamp', cargo: ['lamp'], par: 92, event: null, opens: [], weather: 'storm', letter: 'summit-30', mat: 'grass',
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 26, 2.4], ['flat', 9], ['on', 'dirt'], ['climb', 6, 24], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'mud'], ['flat', 13], ['on', 'grass'], ['flat', 9], ['sign', 'low'], ['flat', 16], ['ramp', 7, 1, 0], ['fork', { clear: 1.62 }, [['flat', 18]], [['air', 6.4, -0.5], ['flat', 22]]], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 18, 0.8], ['climb', 5, 25], ['flat', 9], ['on', 'sand'], ['flat', 12], ['on', 'rock'], ['flat', 4], ['mailbox'], ['flat', 8], ['boulder', 0.26], ['flat', 3], ['sign', 'bumps'], ['flat', 11], ['crests', 1, 5, 0.8, 0], ['crests', 1, 5, 1, 0], ['crests', 1, 5, 1.15, 0], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'snow'], ['coins', 4, 10, 0.8], ['flat', 12], ['on', 'rock'], ['flat', 9], ['on', 'ice'], ['climb', 2.4, 13], ['on', 'rock'], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'lava'], ['flat', 14], ['on', 'rock'], ['flat', 9], ['crests', 3, 2.6, 0.77, 0.15], ['flat', 9], ['climb', 6, 26], ['flat', 9], ['mailbox'], ['flat', 9],
        ['zone', 'wind', 90, -1100], ['bridge', 18, 'rope', { sag: 1, depth: 14 }], ['flat', 5], ['can'], ['mailbox'], ['flat', 7], ['climb', 9, 27], ['flat', 9], ['climb', 5, 24], ['flat', 14],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  weather: 'storm', mat: 'rock',
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 420), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 1.8], ['flat', 8], ['zone', 'wind', 30, -700], ['flat', 8]];
    out.push(['on', rng() < 0.5 ? 'rock' : rng() < 0.5 ? 'grass' : 'dirt']);
    if (rng() < 0.3 + h1 * 0.3) out.push(['zone', 'wind', 34, -700 - hard * 450]);
    const pick = Math.floor(rng() * (5 + h1 * 6));
    if (pick === 0) out.push(['hill', r(20, 28), r(2, 3) + hard]);
    else if (pick === 1) { const h = r(4, 5.5) + hard * 3; out.push(['climb', h, r(20, 23) + hard * 4], ['flat', r(6, 9)], ['fall', h * r(0.5, 0.9), r(16, 20) + hard * 3]); }
    else if (pick === 2) out.push(['bridge', r(12, 15) + hard * 3, 'rope', { sag: r(0.5, 0.8) + hard * 0.2, depth: 12 }]);
    else if (pick === 3) out.push(['boulder', r(0.16, 0.2) + hard * 0.05], ['flat', 9], ['crests', 2, 2.6, r(0.5, 0.65) + hard * 0.08, 0.2]);
    else if (pick === 4) out.push(['on', rng() < 0.5 ? 'snow' : 'mud'], ['flat', r(7, 11) + hard * 4]);
    else if (pick === 5) out.push(['on', 'ice'], ['climb', r(1.4, 2) + hard * 0.4, r(10, 12) + hard * 1.5]);
    else if (pick === 6) out.push(['on', 'lava'], ['flat', r(8, 11) + hard * 4]);
    else if (pick === 7) out.push(['sign', 'low'], ['flat', 24], ['ramp', 7, 1, 0], ['fork', { clear: hard > 1.2 ? 1.46 : 1.62 }, [['flat', 16]], [['air', 6.4 + h1, -0.5], ['coins', 5, 14, 0.8], ['flat', 18]]]);
    else if (pick === 8) out.push(['sign', 'wall'], ['flat', 6], ['cow'], ['flat', 3], ['fork', { clear: 2.1, out: 28 }, [['flat', 14]], [['planks', 9, { once: true }], ['up', 7, 1.4], ['wall', 5], ['coins', 8, 14, 0.8], ['flat', 18]]]);
    else if (pick === 9) out.push(['sign', 'boards'], ['flat', 7], ['fork', { depth: 1.5, in: 18, out: 17 }, [['on', 'mud'], ['flat', 10], ['on', 'rock']], [['planks', 22, { limit: 720 - hard * 50 }]]]);
    else out.push(['on', 'rock'], ['crests', 3, 5, 1 + hard * 0.2, 0]);
    out.push(['on', 'rock'], ['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 420 * 1.6) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
