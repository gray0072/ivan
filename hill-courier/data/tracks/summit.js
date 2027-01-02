'use strict';

// Hill Courier — region 6, Storm Summit: its deliveries and its endless road, in the piece language of sim/track.js.
// The design is in spec/world.md, what decides where in spec/sim.md. New here: strong wind, a road that asks for the spare gear,
// jumps and rope bridges in the wind, the rival as the load, and the long last climb with all regions in small.

// eslint-disable-next-line no-var
var TRACKS = typeof TRACKS === 'undefined' ? {} : TRACKS;

TRACKS.summit = {
  id: 'summit',
  deliveries: [
    // the scale of the wind guard: who weighs too little stays at home, the others meet the storm behind it. The balloons pull at the light ones
    { id: 'summit-26', n: 26, region: 'summit', name: 'Kites', cargo: ['balloons', 'balloons', 'balloons'], par: 76, event: null, opens: [], weather: 'storm', letter: 'summit-26', mat: 'grass',
      needs: { minMass: 759 },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['zone', 'wind', 24, -500], ['hill', 26, 2], ['flat', 9], ['on', 'rock'], ['sign', 'wind'], ['flat', 9], ['gate', { min: 780 }], ['flat', 3], ['zone', 'wind', 64, -1400], ['climb', 5, 23], ['flat', 9], ['crests', 2, 5, 0.9, 0.5], ['flat', 9],
        ['on', 'grass'], ['coins', 5, 18, 0.8], ['down', 20, 3], ['flat', 9], ['mailbox'], ['flat', 9], ['on', 'dirt'], ['fall', 3, 18], ['flat', 9], ['on', 'rock'], ['zone', 'wind', 44, -1100], ['bridge', 16, 'rope', { sag: 0.7, depth: 12 }], ['flat', 8], ['climb', 5, 25], ['flat', 9],
        ['on', 'grass'], ['coins', 5, 22, 0.8], ['waves', 2, 12, 1.1], ['flat', 9], ['mailbox'], ['flat', 7], ['parcel', 'summit-26-kite', 0, 3.35], ['flat', 6], ['on', 'rock'], ['zone', 'wind', 70, -1250], ['climb', 7, 26], ['flat', 9], ['hill', 18, 1.8], ['flat', 14],
      ] },

    // two halves that do not get on: three icy terraces behind a barrier (studs; the booster burns out on the second one), then a bog (tracks). One pair of wheels is never enough, the mailboxes
    // between them are the place to change; at the end the ice once more, with a run-up
    { id: 'summit-27', n: 27, region: 'summit', name: 'The two-gear road', cargo: ['crate', 'crate'], par: 65, event: null, opens: [], weather: 'storm', cold: 0.4, letter: 'summit-27', mat: 'rock',
      needs: { any: [{ gear: ['studs'], spare: ['tracks'] }, { gear: ['tracks'], spare: ['studs'] }] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 24, 2], ['flat', 9], ['sign', 'gears'], ['flat', 9], ['mailbox'], ['flat', 8], ['gate', {}], ['on', 'ice'], ['flat', 1.5], ['climb', 9, 36], ['flat', 3], ['climb', 8, 36], ['flat', 3], ['climb', 8, 36], ['on', 'rock'], ['flat', 11], ['mailbox'], ['flat', 10],
        ['coins', 5, 16, 0.8], ['down', 18, 3], ['flat', 9], ['on', 'dirt'], ['sign', 'sand'], ['flat', 8], ['on', 'bog'], ['flat', 36], ['on', 'dirt'], ['flat', 9], ['cow'], ['flat', 9], ['on', 'mud'], ['waves', 2, 9, 0.6], ['on', 'rock'], ['flat', 9], ['mailbox'], ['flat', 5], ['can'], ['flat', 5],
        ['coins', 5, 18, 0.8], ['down', 24, 5], ['flat', 7], ['crests', 3, 2.6, 0.6, 0.15], ['flat', 4], ['on', 'ice'], ['climb', 5.2, 18.5], ['flat', 7], ['on', 'rock'], ['flat', 14],
      ] },

    // the ski jump of the cable road: a barrier on top, then mirror ice down to the edge. All slide equally fast there, whatever engine and wheels they have, and the gap is too wide for
    // who only falls: a wing carries over it (also with the gas held in the air: it holds its nose by itself), or the booster pushes. Then rope bridges and two gaps with a run-up
    { id: 'summit-28', n: 28, region: 'summit', name: 'The broken cable road', cargo: ['pipes', 'eggs'], par: 46, event: null, opens: [], weather: 'storm', letter: 'summit-28', mat: 'rock',
      needs: { gadget: ['wing', 'booster'] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['on', 'dirt'], ['climb', 6, 22], ['flat', 9], ['on', 'rock'], ['climb', 5, 22], ['flat', 7], ['sign', 'gap'], ['flat', 7], ['gate', {}], ['on', 'glaze'], ['flat', 1], ['fall', 10, 38], ['flat', 2], ['ramp', 8, 1.7, 0], ['on', 'rock'], ['coins', 6, 15, 1, 0.8], ['gap', 16, 9], ['down', 14, 2], ['flat', 9], ['mailbox'], ['flat', 9],
        ['bridge', 16, 'rope', { sag: 0.5, depth: 14 }], ['flat', 14], ['mailbox'], ['coins', 5, 20, 0.8], ['flat', 34],
        ['ramp', 8, 1.7, 0], ['gap', 9, 9], ['down', 12, 1.2], ['flat', 12], ['mailbox'], ['flat', 6], ['can'], ['coins', 5, 18, 0.8], ['flat', 34],
        ['ramp', 8, 1.8, 0], ['gap', 11, 9], ['down', 14, 1.4], ['flat', 9], ['zone', 'wind', 44, -700], ['bridge', 18, 'rope', { sag: 0.9, depth: 14 }], ['flat', 9], ['climb', 5, 25], ['flat', 14],
      ] },

    // the rival is the load: long, not to be shaken, and far to go. First the barrier of the mountain rescue with its two buttons (long), then the fence, which only the spring hops over;
    // stone steps, and on the way down the avalanche
    { id: 'summit-29', n: 29, region: 'summit', name: 'SkyDrop falls', cargo: ['drone'], par: 57, opens: [], weather: 'storm', cold: 0.4, letter: 'summit-29', mat: 'rock',
      needs: { minSize: 3.1, gadget: ['spring'] },
      ledge: { h: 8, parcel: 'summit-29-nest' },
      event: { type: 'avalanche', from: 300, gap: 32, warn: 1.4, speed: 9.4, grow: 0.05, keep: 20 },
      pieces: [
        ['flat', 16], ['hill', 26, 2.4], ['flat', 9], ['gate', { reach: 3.1 }], ['flat', 3], ['climb', 3, 28], ['coins', 3, 3, 0.8], ['flat', 3.4], ['climb', 3, 28], ['flat', 9], ['mailbox'], ['flat', 16], ['fence', 1.2], ['coins', 3, 8, 1], ['flat', 9], ['boulder', 0.26], ['flat', 9], ['on', 'snow'], ['flat', 12], ['on', 'rock'], ['flat', 5], ['sign', 'bumps'], ['flat', 9], ['crests', 3, 5, 1.2, 0], ['flat', 9], ['mailbox'], ['flat', 9],
        ['zone', 'wind', 40, -1300], ['climb', 6, 28], ['coins', 3, 8, 0.8], ['flat', 9], ['sign', 'low'], ['flat', 18], ['ramp', 7, 1, 0], ['fork', { clear: 1.5 }, [['flat', 20]], [['air', 7, -0.5], ['flat', 24]]], ['flat', 12], ['fence', 1.1], ['coins', 3, 8, 1], ['flat', 9], ['mailbox'], ['flat', 10],
        ['down', 30, 7], ['flat', 9], ['on', 'ice'], ['down', 20, 4], ['on', 'rock'], ['flat', 9], ['waves', 2, 11, 1], ['flat', 9], ['on', 'snow'], ['flat', 9], ['on', 'rock'], ['coins', 3, 12, 0.8], ['climb', 4, 22], ['flat', 9], ['down', 26, 6], ['flat', 14],
      ] },

    // the exam of the whole game, all regions in small, a mailbox after every danger. The breath of the Kettle in a cave (only a battery), the canyon, Puddle End as a bog (tracks) and right behind it,
    // from a walk, the ice of the pass (studs: the change is at the mailbox between them), the storm, and then the lighthouse hill: 46 m and after a mailbox 54 m more without a can or a socket. A return gives 40 % of the energy back, and with
    // that only the heavy battery or the sun gets up the last half
    { id: 'summit-30', n: 30, region: 'summit', name: 'The lamp', cargo: ['lamp'], par: 129, event: null, opens: [], weather: 'storm', letter: 'summit-30', mat: 'grass',
      needs: { engine: ['electric'], energy: ['batHeavy', 'batSolar'], any: [{ gear: ['tracks'], spare: ['studs'] }, { gear: ['studs'], spare: ['tracks'] }] },
      pieces: [
        ['flat', 16], ['coins', 5, 12, 0.8], ['hill', 26, 2.4], ['flat', 9], ['on', 'rock'], ['sign', 'tunnel'], ['flat', 9], ['zone', 'dark', 88], ['flat', 4], ['zone', 'gas', 74], ['tunnel', 20, 1.95, 5], ['flat', 2], ['coins', 5, 14, 0.8], ['hill', 18, 1.1], ['flat', 2], ['tunnel', 22, 1.95, 5], ['flat', 16], ['mailbox'], ['flat', 9],
        ['on', 'dirt'], ['coins', 5, 18, 0.8], ['climb', 4, 25], ['flat', 9], ['on', 'rock'], ['boulder', 0.26], ['flat', 9], ['crests', 1, 5, 0.8, 0], ['crests', 1, 5, 1, 0], ['crests', 1, 5, 1.15, 0], ['flat', 9], ['mailbox'], ['flat', 9],
        ['on', 'grass'], ['down', 18, 2.4], ['flat', 6], ['sign', 'gears'], ['flat', 9], ['on', 'bog'], ['flat', 30], ['on', 'grass'], ['sign', 'ice'], ['flat', 7], ['mailbox'], ['flat', 2.5],
        ['on', 'ice'], ['flat', 1.5], ['climb', 8, 32], ['flat', 3], ['climb', 8, 32], ['flat', 3], ['climb', 8, 32], ['on', 'rock'], ['flat', 9], ['mailbox'], ['flat', 9],
        ['coins', 5, 20, 0.8], ['down', 24, 5], ['zone', 'wind', 60, -900], ['flat', 6], ['bridge', 18, 'rope', { sag: 1, depth: 14 }], ['flat', 9], ['mailbox'], ['flat', 7], ['sign', 'up'], ['flat', 7],
        ['climb', 13, 22], ['flat', 9], ['coins', 4, 10, 0.8], ['climb', 12, 24], ['flat', 7], ['hill', 12, 1.2], ['climb', 11, 22], ['flat', 9], ['climb', 10, 24], ['flat', 7], ['mailbox'], ['flat', 9],
        ['zone', 'wind', 70, -700], ['climb', 14, 23], ['flat', 9], ['coins', 4, 10, 0.8], ['climb', 13, 21], ['flat', 9], ['climb', 14, 24], ['flat', 7], ['climb', 13, 22], ['flat', 16],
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
    // the barrier of the deliveries, rare and soft, in the lee of the wind: every machine gets on, only the run-up is gone. (No bad air here: in a head wind it is a trap.) No chance in it, so the rest of the road stays as its seed made it
    if (n % 11 === 6) out.push(['on', 'rock'], ['flat', 20], ['gate', {}], ['flat', 2], ['climb', 2.2 + h1 * 0.8, 13 + h1 * 2]);
    out.push(['on', 'rock'], ['flat', r(8, 11)]);
    if (rng() < 0.6) out.push(['coins', 4 + Math.floor(rng() * 4), 10, 0.8]);
    out.push(rng() < 0.4 ? ['waves', 2, r(10, 13), r(0.6, 0.9)] : ['flat', r(4, 8)]);
    if (n % Math.round(4 + x / 420 * 1.6) === 0) out.push(['can'], ['flat', 5]);
    return out;
  },
};
