'use strict';

// Hill Courier — region 3, Red Canyon: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: boulders, deep sand, a wall with the mine as the
// long way round, a canyon to jump over or to climb through, and the rockfall. The first of each kind is short and safe.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.canyon = {
  id: 'canyon',
  deliveries: [
    // a salt river: the water comes over the bed of a machine of the usual height and into the fish tank (CARGO.aquarium.wet), at any speed; one step higher stays dry. The stones
    // before and after it ask for the same, softly: big wheels and a soft foot. The opening can be flown over or passed below (2.1 m: room for the tall ones)
    { id: 'canyon-11', n: 11, region: 'canyon', name: 'Water for the miners', cargo: ['aquarium'], par: 54, event: null, opens: [], weather: 'hot', letter: 'canyon-11', mat: 'dirt', needs: { clearance: [3, 4] },
      ledge: { h: 7, parcel: 'canyon-11-cliff' },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 26, 1.5], ['flat', 9], ['on', 'rock'], ['boulder', 0.16], ['flat', 10], ['boulder', 0.19], ['flat', 7], ['sign', 'water'], ['flat', 12],
        ['fall', 1.1, 20], ['pool', 18, 0.05, -0.78], ['climb', 1.1, 20], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 7],
        ['up', 16, 2.4], ['flat', 8], ['on', 'rock'], ['boulder', 0.2], ['flat', 7], ['boulder', 0.27], ['flat', 9], ['on', 'dirt'], ['coins', 5, 20, 0.8], ['hill', 24, 2], ['flat', 12],
        ['ramp', 7, 1, 0], ['fork', { clear: 2.1 }, [['flat', 18]], [['air', 6.4, -0.5], ['on', 'rock'], ['coins', 5, 14, 0.8], ['flat', 12], ['boulder', 0.2], ['flat', 13]]], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 14, 0.8], ['fall', 3, 17], ['flat', 9], ['mailbox'], ['flat', 9], ['on', 'rock'], ['sign', 'rocks'], ['flat', 9], ['boulder', 0.34, true], ['flat', 9], ['fall', 1.1, 20], ['pool', 15, 0.05, -0.74], ['thing', 'boulder', -9, 0.12, { r: 0.22 }], ['climb', 1.1, 20],
        ['on', 'dirt'], ['flat', 9], ['up', 18, 2.4], ['flat', 14],
      ] },

    // the long sand asks two things. At once: bigger wheels (the thin fast ones only in the largest size) or tracks (or the winch, step by step), the others dig themselves in, with any run-up. And for the whole way: the large tank, there is no can (the small tank and every battery are
    // empty before the end, also from the last mailbox)
    { id: 'canyon-12', n: 12, region: 'canyon', name: 'The long sand', cargo: ['melon', 'melon', 'melon'], par: 88, event: null, opens: ['turbo'], weather: 'hot', letter: 'canyon-12', mat: 'dirt', late: 1, needs: { energy: ['tankL'], any: [{ wheels: [3, 4], gear: ['plain', 'studs'] }, { gear: ['tracks'] }, { gadget: ['winch'] }, { wheels: [4] }] },
      pieces: [
        ['flat', 18], ['coins', 3, 8, 0.8], ['hill', 24, 2], ['sign', 'sand'], ['flat', 9], ['on', 'sand'], ['flat', 30], ['up', 30, 4], ['flat', 14], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 7],
        ['coins', 3, 8, 0.8], ['climb', 7, 24], ['flat', 8], ['on', 'sand'], ['waves', 3, 14, 1.1], ['flat', 9], ['on', 'rock'], ['flat', 9], ['crests', 3, 5, 0.85, 0], ['on', 'dirt'], ['climb', 8, 25], ['coins', 3, 8, 0.8], ['flat', 9],
        ['mailbox'], ['flat', 7], ['on', 'sand'], ['flat', 36], ['up', 30, 5], ['on', 'dirt'], ['coins', 4, 9, 0.8], ['flat', 9], ['climb', 8, 26], ['flat', 9], ['on', 'sand'], ['flat', 12], ['waves', 3, 14, 1.8], ['on', 'dirt'], ['flat', 9], ['coins', 3, 12, 0.8], ['down', 30, 6], ['flat', 14],
      ] },

    // two walls and no other way: sticky wheels drive up, and who has the winch hangs on the hook over the edge and goes up like a lift (the mine has fallen in). Low ones climb best, tall ones fall off backwards. Before the second wall the sand clogs
    // the wheels and a puddle washes them: who waits in it a moment gets up
    { id: 'canyon-13', n: 13, region: 'canyon', name: 'Up the wall', cargo: ['crate', 'crate'], par: 41, event: null, gives: ['sticky'], opens: [], weather: 'hot', letter: 'canyon-13', mat: 'dirt', needs: { any: [{ gear: ['sticky'] }, { gadget: ['winch'] }] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 24, 2], ['flat', 9], ['on', 'rock'], ['flat', 6], ['sign', 'wall'], ['flat', 12],
        ['wall', 6], ['flat', 2.5], ['hook'], ['coins', 4, 8, 0.8], ['flat', 9], ['mailbox'], ['flat', 7], ['on', 'dirt'], ['fall', 4, 20], ['flat', 9], ['coins', 5, 14, 0.8], ['hill', 24, 2.2], ['flat', 7], ['can'], ['flat', 3],
        ['bridge', 14, 'rope', { sag: 0.5, depth: 11 }], ['flat', 9], ['on', 'sand'], ['flat', 9], ['on', 'rock'], ['flat', 5], ['puddle', 6], ['flat', 9], ['sign', 'wall'], ['flat', 9],
        ['wall', 7.5], ['flat', 2.5], ['hook'], ['coins', 5, 10, 0.8], ['flat', 11], ['mailbox'], ['flat', 7], ['on', 'dirt'], ['down', 26, 5], ['flat', 9], ['on', 'rock'], ['crests', 3, 5, 0.9, 0], ['on', 'dirt'], ['flat', 9], ['down', 20, 3], ['flat', 14],
      ] },

    // three canyons. The first has no ground, and it comes at once: the start is the standing start (back: nobody rolls back for a longer one), 45 m, most of it uphill: 16 m wide, so the turbo has to do it, on fast or on big wheels. (On the flat a light petrol engine on fast
    // wheels flew 19 m; uphill the strong one wins: 19 to 22 m without many upgrades, the others 14 to 16 m with all of them.) Into the last one a slow one can creep down and climb out. The road falls away behind each jump and catches the cake softly
    { id: 'canyon-14', n: 14, region: 'canyon', name: 'Canyon jump', cargo: ['cake'], par: 24, event: null, opens: ['wing'], weather: 'hot', letter: 'canyon-14', mat: 'dirt', back: 6, late: 1, needs: { engine: ['turbo'], any: [{ gear: ['fast'] }, { wheels: [3, 4], gear: ['plain'] }, { wheels: [4], gear: ['sticky'] }] },
      pieces: [
        ['flat', 4], ['sign', 'gap'], ['on', 'rock'], ['coins', 6, 26, 0.8], ['climb', 6.4, 10], ['flat', 2], ['ramp', 8, 1.3, 0], ['gap', 15.8, 12], ['flat', 3], ['down', 16, 2], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 9],
        ['coins', 5, 18, 0.8], ['waves', 2, 13, 1.1], ['flat', 7], ['sign', 'gap'], ['flat', 24], ['on', 'rock'], ['coins', 5, 14, 1.4, 1],
        ['ramp', 8, 1.2, 0], ['fall', 3, 45], ['flat', 2], ['climb', 2.4, 31], ['flat', 3], ['down', 16, 2], ['on', 'dirt'], ['flat', 9], ['mailbox'], ['flat', 6], ['up', 16, 3], ['flat', 26],
        ['zone', 'wind', 40, -500], ['on', 'rock'], ['ramp', 8, 1.5, 0], ['fall', 3.2, 45], ['flat', 2], ['climb', 2, 36], ['flat', 3], ['down', 16, 2], ['flat', 18],
      ] },

    // the rockfall: it comes with a rumble and a warning, and it gets faster
    { id: 'canyon-15', n: 15, region: 'canyon', name: 'Rockfall', cargo: ['anvil', 'crate', 'crate'], par: 41, opens: ['booster'], weather: 'hot', letter: 'canyon-15', mat: 'dirt',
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
    // the barriers and the river of the deliveries, rare and soft: every machine gets on, only the run-up is gone, or the brakes are wet. No chance in it, so the rest of the road stays as its seed made it
    if (n % 11 === 6) out.push(['flat', 9], ['gate', {}], ['flat', 2], ['climb', 2.6 + h1 * 0.8, 16 + h1 * 3]);
    if (n % 11 === 10) out.push(['flat', 9], ['sign', 'water'], ['flat', 7], ['pool', 12, 0.5, 0.12]);
    out.push(['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 700 * 2) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
