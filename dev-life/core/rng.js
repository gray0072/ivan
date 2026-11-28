'use strict';

// Dev Life — core/rng.js: the seeded random numbers (spec/contracts.md › Randomness). Every random choice of the
// sim goes through the functions below, which read and advance `S.rng` — a 32-bit integer kept in the state, so a
// saved life resumes exactly as it would have gone on and the same seed with the same inputs gives the same life.
// Math.random() is never used in sim/. render/ and ui/ must not touch S.rng (a drawing would change the life):
// they use Rng.stream(seed), an independent generator, for cosmetic variety (a tree's shape, a poster) seeded by
// an id or a day. Owner: the integrator (frozen contract).
//
//   Rng.float() 0..1 · Rng.int(1, 6) · Rng.range(0.5, 1.5) · Rng.chance(0.3) · Rng.pick(list)
//   Rng.weighted(list, (x) => x.weight) · Rng.normal(70, 5) · Rng.shuffle(list)
//   Rng.seed('any text or number') → a state · Rng.hash(a, b, …) → a stable 32-bit number
//   const r = Rng.stream(Rng.hash('poster', day)); r.float(); r.pick(list)   (not the life's stream)

const Rng = (() => {
  // mulberry32: one step from a state to [a number in 0..1, the next state]
  function step(state) {
    const a = (state + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
  }

  // a stable 32-bit hash (FNV-1a) of any number of strings / numbers
  function hash(...parts) {
    let h = 2166136261 >>> 0;
    const s = parts.map((p) => String(p)).join('|');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  // a state from a seed: a number is used as it is, anything else hashed
  function seed(x) { return typeof x === 'number' && isFinite(x) ? (x >>> 0) : hash(x); }

  // the helpers, over a get/set of the state
  function make(get, set) {
    const float = () => { const r = step(get()); set(r[1]); return r[0]; };
    const range = (a, b) => a + (b - a) * float();
    const int = (a, b) => a + Math.floor(float() * (b - a + 1));
    const chance = (p) => float() < p;
    const pick = (list) => (list && list.length ? list[Math.floor(float() * list.length)] : undefined);
    const weighted = (list, w) => {
      let sum = 0;
      for (const x of list) sum += Math.max(0, w(x));
      if (sum <= 0) return undefined;
      let r = float() * sum;
      for (const x of list) { r -= Math.max(0, w(x)); if (r < 0) return x; }
      return list[list.length - 1];
    };
    // Box–Muller, one value per call (two draws)
    const normal = (mean, sd) => {
      const u = Math.max(1e-9, float()), v = float();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    const shuffle = (list) => {
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(float() * (i + 1)); const t = list[i]; list[i] = list[j]; list[j] = t; }
      return list;
    };
    return { float, range, int, chance, pick, weighted, normal, shuffle };
  }

  // the life's own stream: S.rng (sim/state.js declares S)
  const life = make(() => S.rng, (v) => { S.rng = v; });

  // an independent generator for render/, ui/, fixtures and tools: never touches S
  function stream(x) {
    let st = seed(x);
    const g = make(() => st, (v) => { st = v; });
    g.state = () => st;
    return g;
  }

  return Object.assign({ step, hash, seed, stream }, life);
})();
