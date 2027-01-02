'use strict';

// Hill Courier — region 4, Snow Pass: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: ice (studs, or speed from before it), cold
// batteries, deep snow and drifts, thin ice over a cold lake, a sleeping bear, the avalanche. The first of each is short and safe.
// Brown is the cleared road, white is deep snow, blue is ice.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.snow = {
  id: 'snow',
  deliveries: [
    // an ice wall behind a barrier: no run-up, and no hook holds on the ice. Studs walk up (10 m at 31°), or a booster pushes who is not too heavy: its fire lasts just so long. After it the ice is a friend: slides, and hills that studs take as if they were a street
    { id: 'snow-16', n: 16, region: 'snow', name: 'Hot soup', cargo: ['eggs'], par: 45, event: null, gives: ['studs'], opens: [], weather: 'snow', cold: 0.7, letter: 'snow-16', mat: 'dirt', needs: { any: [{ gear: ['studs'] }, { gadget: ['booster'] }] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 24, 1.8], ['flat', 8], ['on', 'ice'], ['flat', 9], ['on', 'dirt'], ['flat', 9], ['sign', 'ice'], ['flat', 7],
        ['gate', {}], ['on', 'ice'], ['flat', 1.5], ['climb', 10, 31], ['flat', 3], ['on', 'dirt'], ['flat', 5], ['mailbox'], ['flat', 8], ['on', 'ice'], ['coins', 6, 26, 0.8], ['down', 30, 6], ['flat', 9], ['on', 'dirt'], ['flat', 12],
        ['on', 'snow'], ['flat', 7], ['on', 'dirt'], ['flat', 9], ['climb', 4, 25], ['flat', 9], ['coins', 5, 18, 0.8], ['down', 20, 3], ['flat', 7], ['on', 'rock'], ['crests', 3, 2.6, 0.6, 0.15], ['on', 'dirt'], ['flat', 4],
        ['on', 'ice'], ['climb', 4.5, 18], ['flat', 6], ['waves', 3, 8, 0.8], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 7], ['on', 'ice'], ['down', 24, 4], ['climb', 3, 17], ['on', 'dirt'], ['flat', 9], ['up', 14, 2], ['flat', 14],
      ] },

    // low and wide feet: the only way leads under the glacier (1.33 m, the two lowest steps), and behind it the bog lies under the snow: tracks. Deep snow for the same feet between them
    { id: 'snow-17', n: 17, region: 'snow', name: 'Deep snow', cargo: ['crate', 'crate', 'crate'], par: 53, event: null, opens: ['batHeavy'], weather: 'snow', cold: 0.7, letter: 'snow-17', mat: 'dirt', needs: { clearance: [0, 1], gear: ['tracks'] },
      ledge: { h: 5, angle: 24, mat: 'ice', parcel: 'snow-17-glacier' },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'snow'], ['flat', 8], ['on', 'dirt'], ['flat', 8], ['sign', 'low'], ['flat', 13], ['beam', 1.4], ['flat', 6], ['coins', 5, 14, 0.5], ['tunnel', 18, 1.33, 5], ['flat', 9], ['mailbox'], ['flat', 7],
        ['up', 18, 3], ['flat', 9], ['sign', 'snow'], ['flat', 9], ['on', 'snow'], ['flat', 9], ['on', 'bog'], ['flat', 26], ['on', 'snow'], ['hill', 9, 0.7], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 7],
        ['coins', 5, 16, 0.8], ['fall', 4, 20], ['flat', 9], ['on', 'snow'], ['waves', 3, 9, 0.7], ['on', 'dirt'], ['flat', 9], ['can'], ['flat', 4], ['on', 'rock'], ['crests', 3, 5, 0.8, 0], ['on', 'dirt'], ['flat', 9], ['on', 'snow'], ['climb', 3, 13], ['flat', 6], ['on', 'dirt'], ['down', 26, 5], ['flat', 14],
      ] },

    // thin ice over deep water and no way round: it carries 498 kg, load included, at any speed: the usual machine brings 557 and must lose 59 kg, and no single part weighs that much. An electric engine with the light battery, and one thing
    // more: shorter or smaller wheels (a flat bed alone is 5 kg short of it; in the cold that battery is small). The second sheet carries the same, but it is longer and the road to it a slide
    { id: 'snow-18', n: 18, region: 'snow', name: 'The frozen lake', cargo: ['pipes'], par: 42, event: null, opens: ['floats'], weather: 'snow', cold: 0.7, letter: 'snow-18', mat: 'dirt', needs: { maxMass: 460 },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 24, 2], ['flat', 9], ['sign', 'weight'], ['flat', 12], ['fork', { depth: 3.1, in: 30, out: 30 }, [['pool', 20, 0.3, -2.7]], [['planks', 32, { limit: 498, ice: true }]]], ['flat', 9], ['mailbox'], ['flat', 7],
        ['on', 'snow'], ['flat', 8], ['on', 'dirt'], ['coins', 5, 14, 0.8], ['climb', 5, 24], ['flat', 9], ['sign', 'bumps'], ['flat', 9], ['on', 'rock'], ['crests', 1, 5, 0.75, 0], ['crests', 2, 5, 0.85, 0], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 6], ['on', 'ice'], ['coins', 5, 20, 0.8], ['down', 26, 5], ['on', 'dirt'],
        ['flat', 6], ['sign', 'weight'], ['flat', 8], ['fork', { depth: 3.1, in: 30, out: 30 }, [['pool', 34, 0.3, -2.7]], [['planks', 46, { limit: 498, ice: true }]]], ['flat', 9], ['coins', 5, 12, 0.8], ['climb', 3, 40], ['flat', 9], ['on', 'ice'], ['flat', 10], ['on', 'dirt'], ['down', 18, 3], ['flat', 14],
      ] },

    // the river is open this time, 30 m wide and as deep as a house: only what swims gets over (the wheels are the paddles). The bear: no horn, no hard knocks; cows leave by themselves
    { id: 'snow-19', n: 19, region: 'snow', name: 'The bear sleeps', cargo: ['bear'], par: 74, event: null, opens: ['magnet'], weather: 'snow', cold: 0.7, letter: 'snow-19', mat: 'dirt', needs: { gadget: ['floats'] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 26, 1.8], ['flat', 8], ['sign', 'bear'], ['flat', 9], ['cow'], ['flat', 12], ['sign', 'water'], ['flat', 14],
        ['fall', 2.4, 22], ['coins', 6, 26, 2.4], ['pool', 30, 0.4, -1.9], ['climb', 2.4, 22], ['flat', 9], ['mailbox'], ['flat', 7], ['coins', 5, 22, 0.8], ['waves', 2, 12, 0.9], ['flat', 9], ['on', 'snow'], ['flat', 9], ['on', 'dirt'], ['flat', 9],
        ['climb', 6, 26], ['flat', 9], ['cow'], ['flat', 9], ['mailbox'], ['flat', 5], ['can'], ['flat', 4], ['coins', 5, 20, 0.8], ['down', 22, 4], ['flat', 9], ['sign', 'water'], ['flat', 7],
        ['fall', 2.2, 22], ['pool', 16, 0.4, -1.7], ['climb', 2.2, 22], ['flat', 9], ['on', 'ice'], ['flat', 9], ['on', 'dirt'], ['flat', 6], ['climb', 5, 27], ['flat', 9], ['cow'], ['flat', 10], ['fall', 4, 18], ['flat', 9], ['waves', 2, 9, 0.8], ['flat', 14],
      ] },

    // Karla's ski jump, and it is the start of the road: mirror ice up to the edge, and a gap. No wheel holds there, only the booster pushes. The landing wakes the mountain: after that down it, faster than the snow
    { id: 'snow-20', n: 20, region: 'snow', name: 'Avalanche', cargo: ['crate', 'crate'], par: 36, opens: [], weather: 'snow', cold: 0.7, letter: 'snow-20', mat: 'dirt', back: 6, needs: { gadget: ['booster'] },
      event: { type: 'avalanche', from: 80, gap: 34, warn: 1.2, speed: 9.8, grow: 0.06, keep: 20, horn: false },
      pieces: [
        ['flat', 5], ['sign', 'gap'], ['on', 'glaze'], ['coins', 6, 24, 0.8], ['flat', 3], ['up', 18, 4.5], ['ramp', 7, 1.2, 0], ['gap', 8, 10],
        ['on', 'snow'], ['flat', 3], ['down', 18, 3.4], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 9], ['sign', 'snow'], ['flat', 9], ['coins', 6, 30, 0.8], ['down', 34, 8], ['flat', 9], ['on', 'snow'], ['flat', 7], ['on', 'dirt'], ['flat', 6], ['down', 26, 6], ['flat', 14],
        ['ramp', 7, 1, 0], ['fork', { clear: 1.5 }, [['flat', 16]], [['air', 8, -0.5], ['flat', 18]]], ['flat', 9], ['on', 'ice'], ['down', 24, 5], ['on', 'dirt'], ['flat', 9], ['waves', 2, 12, 1.1], ['coins', 5, 14, 0.8], ['flat', 9],
        ['down', 26, 7], ['flat', 10], ['coins', 5, 16, 1.2, 1], ['dip', 16, 0.9], ['flat', 8], ['climb', 7, 21], ['flat', 9], ['down', 30, 8], ['flat', 8], ['on', 'rock'], ['crests', 2, 3, 0.5, 0.3], ['on', 'dirt'], ['flat', 9], ['down', 26, 7], ['flat', 18],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  weather: 'snow', mat: 'dirt', cold: 0.7,
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 650), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 1.8], ['flat', 8], ['on', 'ice'], ['flat', 7], ['on', 'dirt'], ['flat', 7]];
    out.push(['on', rng() < 0.7 ? 'dirt' : 'rock']);
    const pick = Math.floor(rng() * (5 + h1 * 5));
    if (pick === 0) out.push(['hill', r(20, 28), r(1.8, 3) + hard]);
    else if (pick === 1) out.push(['on', 'snow'], ['flat', r(6, 10) + hard * 6], ['on', 'dirt']);
    else if (pick === 2) out.push(['flat', 8], ['on', 'ice'], ['climb', r(1.2, 1.8) + hard * 0.5, r(9, 11) + hard * 2], ['on', 'dirt']);
    else if (pick === 3) out.push(['on', 'ice'], ['down', r(18, 24), r(2, 3) + hard], ['flat', r(6, 10)], ['on', 'dirt']);
    else if (pick === 4) { const h = r(3, 4.5) + hard * 3; out.push(['climb', h, r(18, 21) + hard * 5], ['flat', r(6, 9)], ['fall', h * r(0.6, 1), r(15, 20) + hard * 3]); }
    else if (pick === 5) out.push(['on', 'snow'], ['waves', 2, 8, r(0.6, 0.8) + hard * 0.1], ['on', 'dirt']);
    else if (pick === 6) out.push(['sign', 'ice'], ['flat', 7], ['fork', { depth: 1.4, in: 18, out: 17 }, [['pool', 14, 0.2, -0.3 - h1 * 0.1]], [['planks', 26, { limit: 740 - hard * 50, ice: true }]]]);
    else if (pick === 7) out.push(['sign', 'low'], ['flat', 24], ['ramp', 7, 1, 0], ['fork', { clear: hard > 1.2 ? 1.46 : 1.6 }, [['flat', 16]], [['air', 6.4 + h1 * 0.8, -0.5], ['coins', 5, 14, 0.8], ['flat', 18]]]);
    else if (pick === 8) out.push(['cow'], ['flat', 12]);
    else out.push(['bridge', r(12, 15) + hard * 3, 'rope', { sag: r(0.5, 0.8) + hard * 0.2, depth: 9 }]);
    // the barriers and the water of the deliveries, rare and soft: every machine gets on, only the run-up is gone (a bog would end the trip of every wheel). No chance in it, so the rest of the road stays as its seed made it
    if (n % 11 === 6) out.push(['flat', 9], ['gate', {}], ['flat', 2], ['climb', 2.4 + h1 * 0.8, 15 + h1 * 3]);
    if (n % 11 === 10) out.push(['flat', 9], ['sign', 'water'], ['flat', 7], ['pool', 11, 0.5, 0.12]);
    out.push(['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 650 * 2) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
