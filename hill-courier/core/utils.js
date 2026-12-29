'use strict';

// Hill Courier — small helpers without game rules, used by every folder (also in Node by tools/lib.js).

const Utils = {
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  lerp(a, b, t) { return a + (b - a) * t; },
  smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); },
  // moves v towards target by at most step
  toward(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); },
  angle(a) { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; },
  // a repeatable random generator (mulberry32) with 0 <= value < 1
  rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  // a stable 0..1 number for an integer (decoration that must not flicker)
  hash(n, salt = 0) {
    let h = (n * 374761393 + salt * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  },
  // a number from a text: the seed of a delivery comes from its id
  hashText(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; },
  // the value of a table [[x, y], …] at x, straight between the points
  curve(table, x) {
    if (x <= table[0][0]) return table[0][1];
    for (let i = 1; i < table.length; i++) {
      const b = table[i];
      if (x <= b[0]) { const a = table[i - 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    }
    return table[table.length - 1][1];
  },
};
