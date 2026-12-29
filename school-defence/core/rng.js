'use strict';

// School Defence — a seeded random generator (mulberry32): makeRng(seed) returns a function that gives numbers in [0, 1).
// The sim's only source of chance is S.rng, so the same day, seed and actions give the same result. Works in Node.
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
