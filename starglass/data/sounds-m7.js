'use strict';

// Starglass — how the creatures of the Cinderwrights sound (session 7a): more lines for UNIT_SOUND of ui/sounds.js, so this file comes after it. Node
// reads data/ without ui/: then there is no table to add to.
if (typeof UNIT_SOUND !== 'undefined') Object.assign(UNIT_SOUND, {
  kilnNewt: { hit: 'ember' }, bellowsman: { hit: 'brass', shot: 'lamp' }, stoker: { hit: 'brass', shot: 'lamp' }, slagOx: { hit: 'stone' }, crucibleOx: { hit: 'stone' }
});
