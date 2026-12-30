'use strict';
// Short roads that only show things: every surface, thing and event of regions 2 to 4 once. For the drawing board (tools/look.html), not a part of the game.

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
    pieces: [['flat', 30], ['down', 40, 9], ['flat', 10], ['ramp', 12, 3, 9], ['flat', 50], ['hill', 24, 2], ['flat', 40]] }
] };
