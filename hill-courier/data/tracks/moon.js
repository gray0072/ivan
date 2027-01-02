'use strict';

// Hill Courier — region 7, the Moon (secret, after the lamp): its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: little gravity (jumps of four seconds, a nose that nothing holds
// down), no air (no wing, no wind, burning engines breathe from a bottle), dust, craters, and 1204 parcels that all want to go home at once.
// A reward: easier than the summit. Each of the three roads asks for another shape, once and early; the rest forgives.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.moon = {
  id: 'moon', gravity: 0.3, airless: true,
  deliveries: [
    // three short hops, then the gate of the Moon: two buttons, so three short machines may knock in vain and one long one opens it. Behind it the flight, and a beam
    // for flat machines; before each flight a climb so steep that short and high ones lie down on their backs: long and low
    { id: 'moon-31', n: 31, region: 'moon', name: 'Three short, one long', cargo: ['crate', 'crate'], par: 66, event: null, opens: [], weather: 'space', gravity: 0.3, airless: true, letter: 'moon-31', mat: 'dirt', needs: { minSize: 3.1, clearance: [0, 1] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['ramp', 8, 1, 0], ['coins', 5, 14, 1, 0.7], ['fall', 1, 20], ['flat', 12], ['ramp', 8, 1.1, 0], ['coins', 5, 14, 1, 0.7], ['fall', 1.1, 20], ['flat', 12], ['ramp', 8, 1.2, 0], ['coins', 5, 14, 1, 0.7], ['fall', 1.2, 20], ['flat', 12], ['mailbox'], ['flat', 9],
        ['gate', { reach: 3.1 }], ['flat', 14], ['beam', 1.4], ['flat', 12], ['on', 'rock'], ['climb', 2, 20], ['flat', 9], ['climb', 24, 48], ['flat', 30], ['on', 'dirt'], ['ramp', 12, 2.4, 0], ['parcel', 'moon-31-arc', 17, 11], ['coins', 7, 22, 1, 0.7], ['fall', 14, 34], ['flat', 12], ['mailbox'], ['flat', 14],
        ['on', 'rock'], ['climb', 2, 20], ['flat', 9], ['climb', 24, 53], ['flat', 28], ['on', 'dirt'], ['ramp', 12, 2.6, 0], ['coins', 9, 26, 1, 0.8], ['fall', 14, 34], ['flat', 14],
      ] },
    // a crater of 74 m right behind the start (`back`: nobody rolls back for a run-up). With so little weight the wheels hold little: whatever the engine, a machine leaves the edge at 8 to
    // 12 m/s, and there is no air for a wing. Only the booster pushes without a road: here it is three times as strong as the weight, and the machine flies like a rocket (the parcel hangs above its way: who lifts the nose gets it). Then deep dust that
    // swallows narrow wheels, and rows of small craters that catch long machines and trip short ones
    { id: 'moon-32', n: 32, region: 'moon', name: 'The sea of dust', cargo: ['drone'], par: 34, event: null, opens: [], weather: 'space', gravity: 0.3, airless: true, back: 4, letter: 'moon-32', mat: 'dirt', needs: { gadget: ['booster'] },
      pieces: [
        ['sign', 'gap'], ['flat', 2], ['ramp', 6, 2, 0], ['coins', 7, 92, 2, 8], ['parcel', 'moon-32-high', 70, 16.6], ['gap', 74, 12], ['flat', 24], ['mailbox'], ['flat', 14], ['coins', 3, 7, 0.8], ['dip', 28, 1.2], ['flat', 9], ['on', 'dust'], ['flat', 20], ['on', 'rock'], ['flat', 14],
        ['crests', 5, 3.4, 1.1, 0.8], ['flat', 14], ['mailbox'], ['flat', 9],
        ['on', 'dust'], ['coins', 3, 12, 0.8], ['flat', 30], ['climb', 4, 22], ['flat', 10], ['on', 'rock'], ['flat', 9], ['boulder', 0.28], ['coins', 2, 6, 0.8], ['flat', 9], ['crests', 4, 3.4, 1.25, 0.8], ['flat', 14],
      ] },
    // moon plants between the wheels, 7 m: who has the legs walks over them, the jump spring flies over them. Then 1204 parcels want to go home at once: downhill before them, over pits that only a quick machine on big wheels clears, or under the roof for the flat ones
    { id: 'moon-33', n: 33, region: 'moon', name: '1204 parcels', cargo: ['crate', 'crate', 'crate'], par: 54, opens: [], weather: 'space', gravity: 0.3, airless: true, letter: 'moon-33', mat: 'dirt', needs: { any: [{ clearance: [3, 4] }, { gadget: ['spring'] }] },
      event: { type: 'parcels', from: 96, gap: 18, warn: 1.6, speed: 6.9, grow: 0.03, keep: 12 },
      pieces: [
        ['flat', 16], ['coins', 3, 8, 0.8], ['flat', 9], ['sign', 'bumps'], ['flat', 14], ['stumps', 0.6, 7], ['coins', 4, 9, 0.8], ['flat', 12], ['cow'], ['flat', 7], ['up', 26, 5], ['coins', 3, 8, 0.8], ['flat', 20], ['down', 40, 8], ['flat', 9], ['sign', 'low'], ['flat', 22], ['ramp', 7, 1, 0], ['fork', { clear: 1.55 }, [['coins', 4, 12, 0.7], ['flat', 20]], [['coins', 4, 18, 1, 0.7], ['air', 12, -0.5], ['flat', 24]]], ['flat', 14], ['mailbox'], ['flat', 9],
        ['down', 40, 8], ['waves', 3, 16, 1.4], ['coins', 3, 8, 0.8], ['flat', 9], ['sign', 'gap'], ['flat', 22], ['ramp', 9, 1.6, 0], ['coins', 5, 20, 1, 0.8], ['gap', 14, 9], ['flat', 14], ['mailbox'], ['flat', 9],
        ['down', 30, 6], ['flat', 9], ['boulder', 0.22], ['flat', 24], ['ramp', 9, 1.6, 0], ['coins', 4, 20, 1, 0.8], ['gap', 16, 9], ['flat', 16], ['climb', 3, 20], ['flat', 14],
      ] },
  ],

  // part n of the endless road, starting at x: a list of pieces. It gets harder all the time, and the cans get rarer.
  weather: 'space', mat: 'dirt',
  endless(n, x, rng) {
    const r = (a, b) => a + rng() * (b - a), hard = Track.hardness(x, 340), h1 = Math.min(1, hard), out = [];
    if (n === 0) return [['flat', 16], ['coins', 5, 12, 0.7], ['hill', 26, 2], ['flat', 10], ['ramp', 8, 1, 0], ['coins', 5, 14, 1, 0.7], ['fall', 1, 20], ['flat', 14]];
    out.push(['on', rng() < 0.5 ? 'dirt' : 'rock']);
    const pick = Math.floor(rng() * (4 + h1 * 5));
    if (pick === 0) { const h = r(0.9, 1.3) + hard * 0.3; out.push(['flat', 12], ['ramp', 8, h, 0], ['coins', 5, 16, 1, 0.7], ['fall', h, 20], ['flat', 12]); }
    else if (pick === 1) out.push(['hill', r(20, 28), r(2, 3) + hard]);
    else if (pick === 2) out.push(['on', 'dust'], ['flat', r(8, 12) + hard * 6]);
    else if (pick === 3) { const h = r(4, 6) + hard * 3; out.push(['on', 'rock'], ['climb', h, r(28, 32) + hard * 5], ['flat', r(14, 18)], ['ramp', 10, 1.4, 0], ['coins', 7, 20, 1, 0.7], ['fall', h * r(0.6, 1), 30], ['flat', 14]); }
    else if (pick === 4) out.push(['on', 'rock'], ['crests', 3, 3.4, r(0.8, 0.95) + hard * 0.13, 0.8]);
    else if (pick === 5) out.push(['sign', 'gap'], ['flat', 24], ['ramp', 9, 1.5, 0], ['gap', 6 + hard * 3, 9], ['flat', 14]);
    else if (pick === 6) out.push(['on', 'rock'], ['boulder', r(0.18, 0.22) + hard * 0.04], ['flat', 9], ['crests', 2, 2.6, r(0.55, 0.7) + hard * 0.05, 0.2]);
    else if (pick === 7) out.push(['on', 'dust'], ['flat', r(6, 9) + hard * 4], ['climb', r(1.6, 2.4) + hard * 0.4, 17 + hard * 2], ['flat', 7]);
    else out.push(['sign', 'low'], ['flat', 24], ['ramp', 7, 1, 0], ['fork', { clear: hard > 1.2 ? 1.5 : 1.62 }, [['flat', 18]], [['air', 9 + h1 * 2, -0.5], ['coins', 5, 14, 0.8], ['flat', 22]]]);
    // the barrier of the deliveries, rare and soft: every machine gets on, only the run-up is gone. No chance in it, so the rest of the road stays as its seed made it
    if (n % 11 === 6) out.push(['on', 'rock'], ['flat', 9], ['gate', {}], ['flat', 2], ['climb', 4 + h1, 20 + h1 * 6]);
    out.push(['on', 'dirt'], ['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(11, 14), r(0.7, 1)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 340 * 1.8) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
