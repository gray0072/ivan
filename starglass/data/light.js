'use strict';

// Starglass — the light of mission 8 (session 8a): the numbers of the rules and the things that belong to them. The rules are in sim/light.js, which lamp
// looks where stands in the mission (MISSIONS.m8.light), the drawings are in art/light.js, the light on the ground in render/lightview.js.
// The one idea: the light can be turned. A great lamp gives noon back round itself and in one straight beam; a looking-glass in the beam passes it on.
// Noon opens the passes and shuts the rivers.
const LIGHT = {
  half: 2.5,                       // tiles: half the width of a beam
  pool: 4.4,                       // tiles: the round of noon where a beam ends
  glare: -10,                      // %: how much weaker the creatures of the Regency hit where it is noon
  oil: { light: 6, again: 3, polish: 2 }, // oil of a hero: to light a lamp for the first time, once more after a captain has been there, to wipe a glass
  turns: 1                         // turns of a lamp or a glass a day, all of them together, from wherever one is
};

Object.assign(OBJECTS, {
  greatlamp:    { name: 'A great lamp',    size: [5, 6.9], clear: 1,   sight: 6, block: [...OBJ_ROW(-1, 1, -1), [-1, 0], [1, 0]] },
  lookingglass: { name: 'A looking-glass', size: [3.2, 3.4], clear: 0.7, sight: 3, block: [[-1, -1], [0, -1], [1, -1]] }
});
Object.assign(OBJECT_RULES, {
  greatlamp:    { name: 'A great lamp',    owned: true, sight: 6, worth: 5200 },
  lookingglass: { name: 'A looking-glass', owned: true, sight: 3, worth: 1100 }
});
