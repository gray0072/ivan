'use strict';

// Starglass — the two forges (session 7a, mission 7): the numbers of the rules and the things that belong to them. The rules are in sim/forges.js, who
// the smiths are, what they give and what they do as enemies stands in the mission (MISSIONS.m7.forges), the drawings are in art/forges.js.
// The one idea: the sky has stopped, so there is no time any more but what one makes. A forge of this world beats hours. An hour goes into a pocket;
// a hero opens it when he likes, his lamp is full once more, and until the next morning the sky over him, and only over him, is the one it was
// forged under: the hot forge makes a noon, the cold one makes a small hour of the night.
const FORGES = {
  days: 3,                         // days a forge works on an hour
  most: 3,                         // hours that are kept: after that the smith makes nails
  noonHit: 15,                     // %: how much harder his troops hit under a noon of his own
  company: [1, 0.7, 0.4, 0],       // the part of the company that still marches in the first, second, … week; nobody after the last day
  price: 0.85,                     // × what the people of a friend ask for their pay
  watch: 0.8,                      // × guards (difficulty) for the watch of an enemy, 1 / × for the one of a friend
  warn: 3                          // days before the last day on which one is told so once more
};

Object.assign(OBJECTS, {
  forge: { name: 'A forge',        size: [7.4, 6.2], clear: 1.2, sight: 7, block: [...OBJ_ROW(-2, 2, -1), ...OBJ_ROW(-2, 2, -2), [-2, 0], [-1, 0], [1, 0], [2, 0]] },
  anvil: { name: 'A large anvil',  size: [5, 3.8],   clear: 0.8, block: [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0]] }
});
Object.assign(OBJECT_RULES, {
  forge: { name: 'A forge',        worth: 5200, sight: 7 },
  anvil: { name: 'A large anvil',  worth: 0 }
});
