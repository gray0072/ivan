'use strict';

// Kingdoms of Life — the seeded randomness of a game (spec/code.md › Module APIs). The generator is mulberry32 and its
// whole state is one integer kept in G.rng, so a saved game goes on with the same numbers it would have had. Works in
// Node. Used by sim/ (Leader names, battles, the mutation of the week); decoration uses hash2 (core/utils.js) instead.

const Rng = {
  // a new state from a seed (newGame)
  seed(n) { return (n >>> 0) || 1; },
  // a number in [0, 1), advancing G.rng
  next() {
    let a = ((G && G.rng) >>> 0) + 0x6D2B79F5 >>> 0;
    if (G) G.rng = a;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  // an integer in [a, b]
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); },
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
};
