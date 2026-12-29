'use strict';

// Hill Courier — the test hill behind the garage, in the piece language of sim/track.js: a little of everything a machine meets,
// close together: a soft start, a steep hill, humps, a jump, a sharp crest, one long climb. Nobody can lose anything here.

const TEST_HILL = {
  id: 'test', n: 0, region: 'valley', name: 'Test hill', cargo: ['crate', 'crate'], par: 999, opens: [],
  pieces: [['on', 'grass'], ['flat', 14], ['climb', 3.5, 24], ['flat', 5], ['fall', 3.5, 20], ['on', 'dirt'], ['flat', 6], ['waves', 3, 7, 0.9], ['flat', 6],
    ['ramp', 9, 1.6], ['flat', 14], ['crest', 5, 1.1], ['flat', 9], ['on', 'grass'], ['climb', 6, 33], ['flat', 6], ['down', 26, -6], ['flat', 10]]
};
