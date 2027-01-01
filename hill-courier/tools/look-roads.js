'use strict';
// Short roads that only show things: every surface, thing and event of regions 2 to 7 once. For the drawing board (tools/look.html), not a part of the game.

TRACKS.look = { id: 'look', endless: () => [['flat', 20]], deliveries: [
  { id: 'look-forest', n: 201, region: 'forest', name: 'Look: forest', cargo: ['crate', 'crate', 'crate'], par: 60, event: null, opens: [],
    pieces: [['flat', 16], ['on', 'mud'], ['flat', 16], ['on', 'grass'], ['hill', 20, 2], ['flat', 6], ['on', 'dirt'], ['tunnel', 14, 1.9, 2.5], ['on', 'grass'], ['flat', 8], ['log', 0.4], ['flat', 7], ['bridge', 15, 'rope', { sag: 0.6, depth: 9 }], ['flat', 8], ['up', 14, 3], ['flat', 10], ['on', 'mud'], ['dip', 14, 1.2], ['on', 'grass'], ['flat', 22]] },
  { id: 'look-canyon', n: 202, region: 'canyon', name: 'Look: canyon', cargo: ['crate', 'crate'], par: 60, event: { type: 'rockfall', from: 90, gap: 9, speed: 5.5 }, opens: [], mat: 'dirt',
    pieces: [['flat', 14], ['on', 'sand'], ['flat', 16], ['waves', 2, 10, 0.8], ['on', 'rock'], ['flat', 6], ['boulder', 0.5], ['flat', 8], ['boulder', 0.7, true], ['flat', 9], ['on', 'dirt'], ['flat', 30], ['hill', 18, 2], ['tunnel', 10, 1.9, 2.4], ['flat', 10], ['up', 12, 2.4], ['ramp', 8, 1.6, 4.5], ['flat', 22], ['wall', 7], ['on', 'rock'], ['flat', 8], ['on', 'sand'], ['flat', 14], ['on', 'dirt'], ['flat', 20]] },
  { id: 'look-snow', n: 203, region: 'snow', name: 'Look: snow', cargo: ['bear'], par: 60, event: { type: 'avalanche', from: 118, gap: 10, speed: 7, to: 190 }, opens: [], mat: 'snow',
    pieces: [['flat', 16], ['on', 'ice'], ['flat', 14], ['hill', 16, 1.4], ['on', 'snow'], ['waves', 2, 9, 0.7], ['flat', 6], ['thing', 'den', 3, 0], ['flat', 12], ['bridge', 18, 'weak', { limit: 1400, depth: 5 }], ['flat', 10], ['tunnel', 9, 1.9, 2.4], ['flat', 14], ['down', 50, 12], ['flat', 12], ['up', 12, 2], ['flat', 24]] },
  { id: 'look-race', n: 204, region: 'forest', name: 'Look: race', cargo: ['crate'], par: 60, event: { type: 'race', from: 12, gap: -4, speed: 5.5 }, opens: [],
    pieces: [['flat', 24], ['hill', 24, 2.4], ['on', 'dirt'], ['flat', 20], ['waves', 2, 14, 1], ['on', 'grass'], ['flat', 24]] },
  { id: 'look-jump', n: 205, region: 'canyon', name: 'Look: jump', cargo: ['cake'], par: 60, event: null, opens: [], mat: 'dirt',
    pieces: [['flat', 30], ['down', 40, 9], ['flat', 10], ['ramp', 12, 3, 9], ['flat', 50], ['hill', 24, 2], ['flat', 40]] },
  // region 5: a cave with low roofs, a loop, hot ground, a pool of lava to jump over, the rising lava on steps
  { id: 'look-volcano', n: 206, region: 'volcano', name: 'Look: volcano', cargo: ['crate', 'fireworks'], par: 60, event: null, opens: [], mat: 'rock',
    pieces: [['flat', 24], ['zone', 'dark', 72], ['flat', 14], ['hill', 14, 1.2], ['tunnel', 9, 2.1, 1.6], ['flat', 12], ['dip', 12, 1], ['flat', 11], ['on', 'dirt'], ['flat', 14], ['zone', 'hot', 22, 1], ['flat', 24], ['on', 'rock'], ['flat', 12], ['loop', 3.6], ['flat', 14], ['ramp', 8, 1.4, 1.2], ['lava', 7, 1.6], ['flat', 24]] },
  { id: 'look-lava', n: 207, region: 'volcano', name: 'Look: the kettle boils', cargo: ['anvil'], par: 60, event: { type: 'lava', from: 8, deep: 3.4, speed: 0.55, keep: 5 }, opens: [], mat: 'rock',
    pieces: [['flat', 26], ['up', 14, 3], ['flat', 8], ['up', 12, 3], ['down', 10, 1.4], ['flat', 10], ['up', 18, 5], ['flat', 24], ['up', 16, 4], ['flat', 26]] },
  // region 6: wind from behind and against, a rope bridge in it, the way up to the lighthouse
  { id: 'look-summit', n: 208, region: 'summit', name: 'Look: summit', cargo: ['balloons'], par: 60, event: null, opens: [],
    pieces: [['flat', 22], ['zone', 'wind', 34, 900], ['flat', 16], ['hill', 18, 2], ['flat', 10], ['zone', 'wind', 46, -1400], ['flat', 14], ['bridge', 14, 'rope', { sag: 0.5, depth: 9 }], ['flat', 18], ['on', 'rock'], ['up', 16, 4], ['flat', 14], ['thing', 'skydrop', 3, 0], ['flat', 18]] },
  { id: 'look-lamp', n: 209, region: 'summit', name: 'Look: the lamp', cargo: ['lamp'], par: 60, event: null, opens: [],
    pieces: [['flat', 24], ['up', 26, 6], ['flat', 10], ['up', 26, 7], ['flat', 20]] },
  // region 7
  { id: 'look-moon', n: 210, region: 'moon', name: 'Look: the Moon', gravity: 0.4, airless: true, cargo: ['crate', 'cake'], par: 60, event: null, opens: [],
    pieces: [['flat', 22], ['hill', 18, 2], ['on', 'dirt'], ['dip', 14, 1.4], ['on', 'rock'], ['flat', 10], ['ramp', 9, 1.6, 2.2], ['on', 'grass'], ['flat', 34], ['hill', 16, 1.5], ['flat', 20]] },
  // what bars the road (sim/barriers.js): a plain gate, a scale, a lock, a fence, a bog, bad air, an icy hill with a hook
  { id: 'look-bars', n: 213, region: 'forest', name: 'Look: barriers', cargo: ['crate', 'crate'], par: 60, event: null, opens: [], mat: 'dirt',
    pieces: [['flat', 14], ['gate', {}], ['flat', 10], ['gate', { max: 700 }], ['flat', 10], ['gate', { len: 3.2 }], ['flat', 10], ['fence', 1.1], ['flat', 14], ['on', 'bog'], ['flat', 22], ['on', 'dirt'], ['flat', 12], ['zone', 'gas', 26], ['flat', 36], ['gate', {}], ['flat', 1.5], ['on', 'glaze'], ['climb', 8, 48], ['on', 'grass'], ['flat', 3.5], ['hook'], ['flat', 16]] },
  { id: 'look-shapes', n: 214, region: 'valley', name: 'Look: what asks for a shape', cargo: ['crate', 'crate'], par: 60, event: null, opens: [], mat: 'dirt',
    pieces: [['flat', 16], ['beam', 1.4], ['flat', 14], ['stumps', 0.4, 8], ['flat', 14], ['grid', 0.5], ['flat', 14], ['gate', { reach: 3.2 }], ['flat', 16]] },
  // a wide stretch, a high way over a wooden deck
  { id: 'look-fork', n: 211, region: 'volcano', name: 'Look: a fork', cargo: ['crate'], par: 60, event: null, opens: [], mat: 'rock',
    pieces: [['flat', 24], ['fork', { clear: 2 }, [['flat', 18]], [['air', 5, 0], ['flat', 13]]], ['flat', 24]] }
] };
// a wall that leads into a ceiling and over its edge onto the top (sticky wheels), a loop in the high way, a pit with lava: as soon as the piece language knows them
if (/'overhang'/.test(String(Track._piece))) TRACKS.look.deliveries.push({ id: 'look-over', n: 212, region: 'volcano', name: 'Look: a ceiling', cargo: ['crate'], par: 60, event: null, opens: [], mat: 'rock',
  pieces: [['flat', 24], ['fork', { clear: 2.2 }, [['flat', 26]], [['planks', 6, { once: true }], ['flat', 12], ['overhang', 5.6, 5], ['flat', 14]]], ['flat', 14], ['ramp', 8, 1.4, 1.2], ['gap', 6, 5, 'lava'], ['flat', 10], ['on', 'lava'], ['flat', 14], ['on', 'rock'], ['flat', 20]] });
// the pool of lava until the piece language has one: a pit whose floor is a zone of lava
if (!/'lava'/.test(String(Track._piece).split("case 'pool'")[1] || '')) { const piece = Track._piece; Track._piece = function (t, p) { if (p[0] !== 'lava') return piece.call(Track, t, p); const x = t.cur.x, y = t.cur.y; piece.call(Track, t, ['dip', p[1], p[2]]); t.zones.push({ type: 'lava', x0: x, x1: t.cur.x, y0: y - p[2] - 1, y1: y - 0.35, value: 1 }); }; }
