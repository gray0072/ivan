'use strict';

// Hill Courier — region 2, Mushroom Forest: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: mud, forks (under the roots or over them, boards
// over a hollow), rope bridges that swing, logs and trenches, the race with SkyDrop. The first of each kind is short and safe.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.forest = {
  id: 'forest',
  deliveries: [
    // mud, then the village street itself: a bog, where every wheel sinks and only tracks stay on top. Or over it: the boards of the village carry who is light (510 kg without the
    // load: a short one, the usual machine is a little too heavy). (On the largest wheels a petrol engine gets so far into
    // the bog that the winch reaches the other side: nobody planned it, and it may stay.) Boards over the next hollow carry more; the last mud goes uphill
    { id: 'forest-6', n: 6, region: 'forest', name: 'Boots for everybody', cargo: ['crate', 'crate'], par: 57, event: null, opens: [], weather: 'fog', letter: 'forest-6',
      late: 1, needs: { any: [{ gear: ['tracks'] }, { maxMass: 510 }, { wheels: [4], gadget: ['winch'] }] },
      pieces: [
        ['flat', 14], ['coins', 5, 14, 0.8], ['hill', 24, 1.4], ['flat', 8], ['on', 'mud'], ['flat', 5], ['on', 'grass'], ['flat', 9], ['waves', 2, 11, 0.7], ['flat', 7], ['mailbox'], ['flat', 7], ['sign', 'boards'], ['flat', 14],
        ['coins', 7, 24, 0.8], ['fork', { depth: 1.5, in: 18, out: 17 }, [['on', 'bog'], ['flat', 26], ['on', 'grass']], [['planks', 30, { limit: 515 }]]], ['flat', 9], ['up', 16, 1.8], ['flat', 8],
        ['sign', 'boards'], ['flat', 8], ['coins', 6, 20, 0.8], ['fork', { depth: 1.5, in: 18, out: 17 }, [['on', 'mud'], ['flat', 14], ['on', 'grass']], [['planks', 24, { limit: 690 }]]],
        ['flat', 8], ['mailbox'], ['flat', 7], ['parcel', 'forest-6-hat', 0, 3.35], ['flat', 6], ['on', 'mud'], ['climb', 1.2, 6], ['on', 'grass'], ['flat', 9], ['down', 18, 2.6], ['flat', 6],
        ['on', 'dirt'], ['crest', 5, 0.7], ['flat', 9], ['on', 'grass'], ['coins', 5, 14, 0.8], ['hill', 24, 1.8], ['flat', 7], ['on', 'mud'], ['flat', 6], ['climb', 1.2, 8], ['flat', 7], ['on', 'grass'], ['up', 14, 1.5], ['flat', 14],
      ] },

    // Uncle Ugo's front door: a beam at 1.4 m before a long root, and no way over it. Who is low enough may choose at the back door: once more under it, or a jump
    { id: 'forest-7', n: 7, region: 'forest', name: 'Under the roots', cargo: ['pipes'], par: 37, event: null, opens: ['electric', 'batLight'], weather: 'fog', letter: 'forest-7',
      needs: { clearance: [0, 1] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['waves', 2, 13, 0.9], ['flat', 9], ['tunnel', 9, 2.1, 0.8], ['flat', 9], ['hill', 24, 2.4], ['flat', 10],
        ['sign', 'low'], ['flat', 8], ['beam', 1.4], ['flat', 6], ['coins', 6, 13, 0.6], ['tunnel', 14, 1.5, 5.5], ['flat', 10], ['mailbox'], ['flat', 8], ['on', 'mud'], ['flat', 7], ['on', 'grass'], ['flat', 6],
        ['on', 'dirt'], ['crest', 5, 0.8], ['flat', 9], ['on', 'grass'], ['up', 16, 2.4], ['flat', 8], ['fall', 3, 17],
        ['sign', 'low'], ['flat', 20], ['ramp', 7, 1, 0], ['fork', { clear: 1.4 }, [['flat', 8], ['on', 'mud'], ['flat', 5], ['on', 'grass'], ['flat', 9]], [['air', 6.6, -0.5], ['coins', 5, 14, 0.8], ['flat', 12], ['crest', 4, 0.5], ['flat', 9]]],
        ['flat', 8], ['hill', 22, 2.4], ['flat', 14],
      ] },

    // the giant snail went up the hill: 10 m of 48° that no wheel holds on, too high for any run-up, and a post with a hook on top. Then the rope bridges: slowly, and not too heavy
    { id: 'forest-8', n: 8, region: 'forest', name: 'Swinging bridges', cargo: ['eggs'], par: 51, event: null, opens: ['spring'], weather: 'fog', letter: 'forest-8',
      needs: { gadget: ['winch'] },
      pieces: [
        ['flat', 9], ['coins', 4, 8, 0.9, 0.3], ['bridge', 10, 'rope', { sag: 0.3, depth: 7 }], ['flat', 9], ['coins', 5, 24, 0.8], ['hill', 24, 1.8], ['flat', 8], ['sign', 'up'], ['flat', 7],
        ['mailbox'], ['flat', 5], ['on', 'glaze'], ['flat', 1.5], ['climb', 10, 48], ['on', 'grass'], ['flat', 3.5], ['hook'], ['flat', 9],
        ['coins', 5, 14, 0.9, 0.3], ['bridge', 14, 'rope', { sag: 0.7, depth: 9 }], ['flat', 6], ['on', 'dirt'], ['crest', 5, 0.7], ['flat', 9], ['on', 'grass'], ['down', 28, 3.4], ['flat', 7], ['mailbox'], ['flat', 7],
        ['flat', 6], ['bridge', 12, 'rope', { sag: 0.3, depth: 9 }], ['flat', 7], ['bridge', 12, 'rope', { sag: 0.3, depth: 9 }], ['flat', 8],
        ['on', 'dirt'], ['waves', 3, 7.5, 0.7], ['on', 'grass'], ['coins', 5, 8, 0.8], ['flat', 8],
        ['sign', 'boards'], ['flat', 6], ['fork', { depth: 1.7, in: 20, out: 18 }, [['on', 'mud'], ['flat', 9], ['on', 'grass']], [['planks', 20, { limit: 590 }]]], ['flat', 7], ['mailbox'], ['flat', 6], ['sign', 'weight'], ['flat', 7],
        ['bridge', 20, 'rope', { sag: 1.2, depth: 12, limit: 1600 }], ['flat', 8], ['fall', 5, 17], ['flat', 14],
      ] },

    // Ole's sheep lock: two arms and 2.5 m between them. Behind it logs and sharp trenches, which a short machine likes; two sheep are all that fits into a short bed, and they hop out of a shallow one
    { id: 'forest-9', n: 9, region: 'forest', name: 'The flock moves house', cargo: ['sheep', 'sheep'], par: 44, event: null, opens: ['batQuick'], weather: 'fog', letter: 'forest-9',
      needs: { maxSize: 2.5 },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['log', 0.12], ['flat', 9], ['waves', 2, 12, 0.8], ['flat', 9], ['log', 0.16], ['flat', 10], ['mailbox'], ['flat', 6], ['on', 'dirt'], ['gate', { len: 2.5 }], ['flat', 8],
        ['ditch', 1.6, 0.45], ['flat', 10], ['on', 'grass'], ['coins', 5, 16, 0.8], ['up', 16, 2.6], ['flat', 8],
        ['log', 0.19], ['flat', 8], ['on', 'dirt'], ['crest', 2.8, 1.15], ['flat', 9], ['on', 'grass'],
        ['cave', 5, 1.3, 'forest-9-den'], ['coins', 5, 13, 0.8], ['flat', 14], ['on', 'dirt'], ['climb', 4, 24], ['on', 'grass'], ['flat', 8], ['mailbox'], ['flat', 8],
        ['on', 'mud'], ['flat', 9], ['on', 'dirt'], ['flat', 5], ['ditch', 2, 0.55], ['flat', 9], ['log', 0.22], ['flat', 9], ['on', 'grass'], ['coins', 5, 14, 0.8], ['waves', 2, 12, 1], ['flat', 7], ['fall', 4, 18], ['flat', 14],
      ] },

    // the race: SkyDrop flies over the hen fences, the pickup has to hop. He is faster, but drops his parcel all the time
    { id: 'forest-10', n: 10, region: 'forest', name: 'Race with SkyDrop', cargo: ['crate', 'crate'], par: 45, opens: ['fast'], weather: 'fog', letter: 'forest-10',
      needs: { gadget: ['spring'] },
      event: { type: 'race', from: 6, gap: -4, warn: 0.6, speed: 11.5, must: true, keep: 18, stops: [[104, 8.5], [180, 8.5], [272, 9]] },
      pieces: [
        ['coins', 3, 14, 0.8], ['flat', 22], ['hill', 26, 2.2], ['flat', 9], ['on', 'mud'], ['flat', 8], ['on', 'grass'], ['flat', 9], ['waves', 2, 13, 1], ['flat', 14],
        ['fence', 0.8], ['coins', 4, 9, 1], ['flat', 14], ['on', 'dirt'], ['crests', 2, 2.6, 0.65, 0.1], ['flat', 9], ['on', 'grass'], ['up', 16, 3], ['flat', 7], ['bridge', 12, 'rope', { sag: 0.5, depth: 9 }], ['flat', 12],
        ['fence', 1], ['coins', 4, 9, 1], ['flat', 14], ['fork', { depth: 1.5, in: 18, out: 17 }, [['on', 'mud'], ['flat', 10], ['on', 'grass']], [['planks', 20, { limit: 640 }]]], ['flat', 9],
        ['climb', 5, 22], ['flat', 8], ['fall', 4, 18], ['flat', 12], ['fence', 1.1], ['coins', 4, 9, 1], ['flat', 14], ['waves', 3, 10, 0.9], ['flat', 24],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  weather: 'fog',
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 800), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 1.8], ['flat', 8], ['on', 'mud'], ['flat', 5], ['on', 'grass'], ['flat', 7]];
    out.push(['on', rng() < 0.6 ? 'grass' : 'dirt']);
    const pick = Math.floor(rng() * (5 + h1 * 6));
    if (pick === 0) out.push(['hill', r(20, 28), r(1.8, 3) + hard * 1.2]);
    else if (pick === 1) out.push(['on', 'mud'], ['flat', r(6, 10) + hard * 6], ['on', 'grass']);
    else if (pick === 2) out.push(['bridge', r(10, 14) + hard * 4, 'rope', { sag: r(0.5, 0.8) + hard * 0.3, depth: 9 }]);
    else if (pick === 3) out.push(['log', r(0.12, 0.16) + hard * 0.05], ['flat', 9], ['log', r(0.14, 0.18) + hard * 0.05]);
    else if (pick === 4) { const h = r(3, 4.5) + hard * 3; out.push(['climb', h, r(18, 21) + hard * 6], ['flat', r(6, 9)], ['fall', h * r(0.6, 1), r(15, 20) + hard * 3]); }
    else if (pick === 5) out.push(['sign', 'low'], ['flat', 24], ['ramp', 7, 1, 0], ['fork', { clear: hard > 1.2 ? 1.56 : 1.76 }, [['flat', 16]], [['air', 6.4 + h1 * 0.8, -0.5], ['coins', 5, 14, 0.8], ['flat', 18]]]);
    else if (pick === 6) out.push(['sign', 'boards'], ['flat', 7], ['fork', { depth: 1.5, in: 18, out: 17 }, [['on', 'mud'], ['flat', 8 + hard * 4], ['on', 'grass']], [['planks', 20, { limit: 760 - hard * 60 }]]]);
    else if (pick === 7) out.push(['on', 'dirt'], ['ditch', r(1.6, 2) + hard * 0.3, r(0.45, 0.55) + hard * 0.12]);
    else if (pick === 8) out.push(['on', 'mud'], ['waves', 2, 8, 0.4 + hard * 0.15], ['on', 'grass']);
    else if (pick === 9) out.push(['on', 'dirt'], ['crest', r(4.4, 5), r(0.6, 0.8) + hard * 0.2], ['flat', 7], ['log', 0.16 + hard * 0.04]);
    else out.push(['bridge', 10, 'rope', { sag: 0.7, depth: 9 }], ['flat', 5], ['bridge', 10 + hard * 3, 'rope', { sag: 0.9, depth: 9 }]);
    out.push(['flat', r(7, 10)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.5 ? ['waves', 2, r(9, 12), r(0.5, 0.8)] : ['flat', r(4, 8)]);
    if (x > 200 && rng() < 0.07) out.push(['on', 'dirt'], ['gate', {}], ['flat', 4], ['bridge', 11, 'rope', { sag: 0.6, depth: 9 }], ['flat', 7]);      // the post barrier, only a stop: then slowly over a bridge
    if (n % Math.round(4 + x / 800 * 2) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
