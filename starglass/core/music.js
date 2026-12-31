'use strict';

// Starglass — the music: rules that write it, no melody is stored anywhere. A mission's seed gives a "lamp figure" of 4–6 notes (a
// short random walk over a scale); every piece of that mission turns it about: higher, upside down, backwards, slower, thinner,
// so the map, the castle and the battle are related. A piece is a chain of phrases, then a long rest. Pure and seeded with a
// generator of its own (it never touches G.rng): tools/checks/music.js reads the notes in Node. Used by core/audio.js.
//   Music.begin(mood, { seed, figure }) → S       the state of a piece; S.mood may be changed between two phrases
//   Music.phrase(S) → { len, notes: [{ t, i, f, d, v, p }], end?, rest? }   seconds from the start of the phrase, i = an instrument of
//                                                core/instruments.js; end = the piece is over, rest = seconds of silence (null = for good)
//   MOODS[mood] = { vol, … }                    the moods: dawn, noon, eclipse (the map), below (the map under the ice), siege (a city behind its walls), sea (a map of islands), forge (two forges that do not speak), beam (a long dark with a light that can be turned), castle, battle, win, loss

const MOODS = {
  // cold clear air: a raised fourth, glass far above, much space
  dawn:    { map: true, vol: 1.05, root: 62, scale: [0, 2, 4, 6, 7, 9, 11], beat: 1.08, beats: [9, 12], grounds: [0, 1, 4, 5], lead: 'glass', second: 'bell', pad: 0.2, wind: [420, 0.05], ticks: 0,
    plan: { air: 3, figure: 3, answer: 2, hush: 2 }, phrases: [6, 8], rest: [40, 75] },
  // light at its highest: five open notes, a plucked comb, the clock heard now and then
  noon:    { map: true, vol: 0.9, root: 67, scale: [0, 2, 4, 7, 9], beat: 0.92, beats: [10, 12], grounds: [0, 3, 4, 2], lead: 'comb', second: 'glass', pad: 0.17, wind: [560, 0.03], ticks: 0.5,
    plan: { air: 2, figure: 4, answer: 3, hush: 1 }, phrases: [6, 8], rest: [40, 75] },
  // the light is gone: a low narrow scale, bowed glass, wind
  eclipse: { map: true, vol: 0.85, root: 64, scale: [0, 1, 3, 5, 7, 8, 10], beat: 1.25, beats: [8, 11], grounds: [0, 0, 3, 5], lead: 'bow', second: 'bell', pad: 0.22, wind: [300, 0.08], ticks: 0.2,
    plan: { air: 2, figure: 3, answer: 1, hush: 3 }, phrases: [5, 7], rest: [45, 80] },
  // under the ice: low bowed glass that stays, a figure answered from far away, now and then water that falls into still water
  below:   { map: true, vol: 0.9, root: 58, scale: [0, 2, 3, 7, 9, 10], beat: 1.42, beats: [8, 10], grounds: [0, 3, 1, 4], lead: 'bow', second: 'glass', pad: 0.21, wind: [170, 0.06], ticks: 0, drip: 0.7,
    plan: { air: 3, figure: 2, answer: 3, hush: 3 }, phrases: [5, 7], rest: [45, 85] },
  // a city behind its walls: the watchman's round, a kitchen that hums, now and then the drums of the camps, far off and always one beat short
  siege:   { map: true, vol: 0.95, root: 62, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.78, grounds: [0, 3, 2, 4], phrases: [7, 9], rest: [40, 70],
    plan: { round: 3, kitchen: 3, camps: 2, lamps: 3 } },
  // open water: a slow rocking on two sides, a paper ship that hums, a bell on a buoy that never keeps time, somebody who answers from an island
  sea:     { map: true, vol: 0.95, root: 65, scale: [0, 2, 4, 7, 9, 11], beat: 0.62, grounds: [0, 3, 1, 4], phrases: [6, 8], rest: [42, 75],
    plan: { rock: 3, hum: 4, buoy: 2, still: 2 } },
  // two hammers in two houses: one strikes every fifth beat, one every fourth, and each thinks that the other one is out of time
  forge:   { map: true, vol: 0.95, root: 63, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.56, grounds: [0, 3, 5, 1], phrases: [6, 8], rest: [42, 75],
    plan: { both: 4, hot: 3, cold: 3, none: 2 } },
  // a long dark that breathes, and in it a light somebody turns: a line that goes straight across from one side to the other, and where it ends it is day for a while
  beam:    { map: true, vol: 0.92, root: 59, scale: [0, 1, 3, 5, 7, 8, 10], day: [0, 2, 4, 7, 9], beat: 0.7, grounds: [0, 0, 5, 3], phrases: [6, 8], rest: [45, 80],
    plan: { dark: 3, sweep: 4, day: 3, hush: 2 } },
  // a warm room with a clock in it: threes, a comb over a low string
  castle:  { vol: 1.2, root: 60, scale: [0, 2, 4, 5, 7, 9, 10], beat: 0.7, bars: 4, grounds: [0, 3, 4, 1], phrases: [8, 11], rest: [25, 45] },
  // seven uneven beats of a machine that runs
  battle:  { vol: 1.55, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.225, bars: 4, grounds: [0, 0, 3, 6, 4], phrases: [16, 20], rest: [8, 14] },
  // the lamps go on all over the plateau, then it is quiet
  win:     { vol: 1, root: 62, scale: [0, 2, 4, 7, 9], beat: 0.62, grounds: [0, 3, 1, 0], phrases: [5, 5], rest: null },
  // the lamps are out but for one
  loss:    { vol: 0.9, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], beat: 1.3, grounds: [0, 5, 3, 0], phrases: [4, 4], rest: null }
};

const Music = (() => {
  // mulberry32 on S.r
  function rnd(S) { let t = (S.r = (S.r + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const between = (S, a, b) => a + rnd(S) * (b - a);
  const int = (S, a, b) => a + Math.floor(rnd(S) * (b - a + 1));
  const pick = (S, list) => list[Math.floor(rnd(S) * list.length)];
  const chance = (S, p) => rnd(S) < p;
  function weighted(S, table) { let sum = 0; for (const k in table) sum += table[k]; let x = rnd(S) * sum; for (const k in table) if ((x -= table[k]) < 0) return k; return Object.keys(table)[0]; }

  // Hz of a degree of the mood's scale (0 = the root; it goes on below and above), some octaves away
  function hz(M, deg, oct = 0) { const n = M.scale.length, o = Math.floor(deg / n); return 440 * Math.pow(2, (M.root - 69 + 12 * (o + oct) + M.scale[deg - o * n]) / 12); }

  // the lamp figure: degrees and lengths in beats
  function figure(seed) {
    const S = { r: (seed ^ 0x51a7e) >>> 0 }, n = int(S, 4, 6), deg = [pick(S, [0, 2, 4])], len = [];
    while (deg.length < n) {
      const last = deg[deg.length - 1], next = last + pick(S, [-3, -2, -1, 1, 2, 3, 4]);
      if (next < -2 || next > 7 || next === deg[deg.length - 2]) continue;
      deg.push(next);
    }
    for (let i = 0; i < n; i++) len.push(i === n - 1 ? 3 : pick(S, [1, 1, 1.5, 2, 0.5]));
    return { deg, len };
  }
  // the figure turned about
  function turn(S, F) {
    let deg = F.deg.slice(), len = F.len.slice();
    const how = pick(S, ['plain', 'up', 'mirror', 'back', 'slow', 'thin']);
    if (how === 'up') { const k = pick(S, [-2, 2, 3]); deg = deg.map((d) => d + k); }
    if (how === 'mirror') deg = deg.map((d) => 2 * F.deg[0] - d + 2);
    if (how === 'back') { deg.reverse(); len.reverse(); }
    if (how === 'slow') len = len.map((l) => l * 1.5);
    if (how === 'thin' && deg.length > 3) { const k = int(S, 1, deg.length - 2); deg.splice(k, 1); len[k - 1] += len.splice(k, 1)[0]; }
    // one note strays by a step: it is never quite the same twice
    if (chance(S, 0.5)) deg[int(S, 1, deg.length - 1)] += pick(S, [-1, 1]);
    return { deg, len, how };
  }

  function begin(mood, o = {}) {
    const seed = (o.seed === undefined ? 1 : o.seed) >>> 0, S = { r: Math.imul(seed + 1, 0x9e3779b1) >>> 0, mood, n: 0, ground: 0, last: null, F: figure(o.figure === undefined ? seed : o.figure) };
    S.of = int(S, ...MOODS[mood].phrases);
    return S;
  }
  function ground(S, M) { let g = pick(S, M.grounds); if (g === S.ground) g = pick(S, M.grounds); return (S.ground = g); }

  // ── the map: no bar lines, a breath between everything ──
  function open(S, M, N) {
    const beats = int(S, ...M.beats), B = M.beat, len = beats * B, g = ground(S, M);
    let kind = S.n === 0 ? pick(S, ['air', 'figure']) : weighted(S, M.plan);
    if (kind === S.last && kind !== 'figure') kind = 'figure';
    S.last = kind;
    N(0, 'wind', M.wind[0] * between(S, 0.85, 1.2), len + 2.5, M.wind[1]);
    if (kind !== 'hush') { N(0, 'pad', hz(M, g, -1), len + 1.5, M.pad, -0.25); N(0.8, 'pad', hz(M, g + (M.scale.length === 5 ? 3 : 4), -1), len + 0.7, M.pad * 0.75, 0.25); }
    const line = (F, at, i, oct, v, hold) => { let x = at; F.deg.forEach((d, k) => { if (x < beats - 0.6) N(x * B + between(S, -0.02, 0.03), i, hz(M, d + g, oct), Math.max(hold, F.len[k] * B * 1.25), v * between(S, 0.75, 1.05), between(S, -0.35, 0.35)); x += F.len[k]; }); return x; };
    const hold = M.lead === 'bow' ? 2.6 : 2.8;
    if (kind === 'figure') {
      const end = line(turn(S, S.F), between(S, 0.8, 1.6), M.lead, M.lead === 'glass' ? 1 : M.lead === 'comb' ? 0 : 0, 0.3, hold);
      if (chance(S, 0.5) && end < beats) N(Math.min(end, beats - 1) * B, M.second, hz(M, g + S.F.deg[0], 1), 3.2, 0.12, 0.45);
    } else if (kind === 'answer') {
      line(turn(S, S.F), between(S, 1, 2.2), M.second, M.second === 'glass' ? 1 : 0, 0.26, 3);
      N(0.2, M.lead, hz(M, g, 1), 3.4, 0.12, -0.45);
    } else if (kind === 'air') {
      const n = int(S, 2, 4);
      for (let k = 0; k < n; k++) N((0.8 + (beats - 2.5) * (k + between(S, 0, 0.7)) / n) * B, k % 2 ? M.second : 'glass', hz(M, g + pick(S, [0, 2, 4, 5]), k % 2 ? 0 : 1), 3.4, between(S, 0.13, 0.22), between(S, -0.5, 0.5));
    } else {
      N(1.1 * B, 'bell', hz(M, 0, -1), 4, 0.24); if (chance(S, 0.6)) N((beats - 3) * B, 'glass', hz(M, g + 4, 1), 3, 0.11, 0.4);
    }
    if (M.ticks && chance(S, M.ticks)) for (let x = 1; x < beats - 1; x += 2) { N(x * B, 'tick', 1900, 0.03, 0.055, -0.5); N((x + 1) * B, 'tick', 1500, 0.03, 0.045, 0.5); }
    if (M.drip && chance(S, M.drip)) for (let x = between(S, 0.6, 1.8), k = 0; x < beats - 1 && k < 5; x += between(S, 0.7, 2.6), k++) N(x * B, 'comb', hz(M, pick(S, [0, 1, 3, 4]), 2), 0.7, between(S, 0.04, 0.085), between(S, -0.7, 0.7));
    return len;
  }

  // ── the city besieged: four things one hears from a wall at night ──
  function rampart(S, M, N) {
    const B = M.beat, g = ground(S, M);
    let kind = S.n === 0 ? 'round' : weighted(S, M.plan); if (kind === S.last) kind = kind === 'lamps' ? 'round' : 'lamps'; S.last = kind;
    const beats = kind === 'camps' ? 15 : kind === 'kitchen' ? 12 : 14;
    N(0, 'wind', 380 * between(S, 0.85, 1.2), beats * B + 2, 0.035); N(0, 'pad', hz(M, g, -1), beats * B + 1.4, kind === 'camps' ? 0.13 : 0.18, -0.2); if (kind !== 'camps') N(0.6, 'pad', hz(M, g + 4, -1), beats * B + 0.8, 0.12, 0.25);
    if (kind === 'round') {                     // his steps on the wall, there and back; at the end he strikes the hour
      for (let k = 0; k < 9; k++) N(k * B + between(S, 0, 0.03), 'tick', k % 2 ? 620 : 700, 0.05, 0.15 * (1 - Math.abs(k - 4) * 0.13), -0.7 + k * 0.17);
      const n = int(S, 2, 4); for (let k = 0; k < n; k++) N((9.4 + k * 1.1) * B, 'bell', hz(M, g, 0), 2.6, 0.24 - k * 0.03, 0.3); N(3 * B, 'glass', hz(M, g + pick(S, [2, 4, 6]), 1), 3, 0.12, -0.4);
    } else if (kind === 'kitchen') {            // threes, like the castle: somebody is baking
      const F = turn(S, S.F); for (let b = 0; b < 4; b++) { N(b * 3 * B, 'pluck', hz(M, b === 2 ? g + 2 : g, -1), 1.5, 0.23, -0.15); N((b * 3 + 1) * B, 'comb', hz(M, g + 2), 0.9, 0.1, 0.2); if (b % 2) N((b * 3 + 2) * B, 'comb', hz(M, g + 4), 0.9, 0.09, 0.3); }
      let x = 1; F.deg.forEach((d, k) => { if (x < 11) N(x * B + between(S, -0.01, 0.02), 'comb', hz(M, d + g, 1), 1.5, 0.2 * between(S, 0.8, 1.05), 0.1); x += F.len[k] * 1.3; });
    } else if (kind === 'camps') {              // three bars of five with a hole in them, and a low voice that does not like it
      for (let b = 0; b < 3; b++) for (const [k, v] of [[0, 0.24], [1.5, 0.12], [3, 0.17]]) N((b * 5 + k) * B, 'drum', k ? 92 : 74, 0.4, v * (b === 1 ? 1 : 0.7), 0.55);
      N(1 * B, 'bow', hz(M, g, -1), 4.4, 0.19, -0.2); N(6.5 * B, 'bow', hz(M, g + pick(S, [1, 2, 5]), -1), 4.2, 0.17, -0.2); N(12.5 * B, 'bell', hz(M, g + 4, 0), 3, 0.13, -0.4);
    } else {                                    // the lamps outside: the figure on a bell, and each note is answered from another hill
      const F = turn(S, S.F); let x = 0.8; F.deg.forEach((d, k) => { if (x < beats - 3) { N(x * B, 'bell', hz(M, d + g, 0), 2.8, 0.22 * between(S, 0.8, 1.05), -0.3); if (k % 2 === 0) N((x + 1.4) * B, 'glass', hz(M, d + g, 1), 2.6, 0.12, 0.6); } x += F.len[k] * 1.4; });
    }
    return beats * B;
  }

  // ── the sea: bars of six, one wave a bar; the wave comes a little late every time ──
  function swell(S, M, N) {
    const B = M.beat, g = ground(S, M);
    let kind = S.n === 0 ? 'rock' : weighted(S, M.plan); if (kind === S.last) kind = kind === 'hum' ? 'rock' : 'hum'; S.last = kind;
    const bars = kind === 'still' ? 3 : 4, at = []; let len = 0; for (let b = 0; b < bars; b++) { at.push(len); len += (6 + between(S, 0, 0.7)) * B; }
    N(0, 'pad', hz(M, g, -1), len + 1.6, kind === 'still' ? 0.13 : 0.18, -0.25); if (kind !== 'still') N(0.7, 'pad', hz(M, g + 3, -1), len + 0.9, 0.12, 0.25);
    // the wave goes over from one side to the other
    at.forEach((x, b) => N(x, 'wind', 260 + 90 * (b % 2) + between(S, -20, 20), 5.4 * B, kind === 'still' ? 0.075 : 0.05, b % 2 ? 0.6 : -0.6));
    if (kind === 'rock' || kind === 'hum') at.forEach((x, b) => { const h = b === 2 ? g + 1 : g; N(x, 'pluck', hz(M, h, -1), 1.9, 0.22, -0.2); N(x + 3 * B + between(S, 0, 0.04), 'pluck', hz(M, h + 3, -1), 1.6, 0.13, 0.2); });
    if (kind === 'rock') at.forEach((x, b) => { if (b && chance(S, 0.8)) N(x + (pick(S, [1, 2, 4])) * B, 'glass', hz(M, g + pick(S, [2, 3, 5]), 1), 3, between(S, 0.12, 0.18), b % 2 ? 0.4 : -0.4); });
    else if (kind === 'hum') {                  // the figure in threes, long and short; its last note is taken up from an island
      const F = turn(S, S.F); let x = 1, last = 0; F.deg.forEach((d, k) => { if (x * B < len - 2.4) { N(x * B + between(S, -0.01, 0.03), 'comb', hz(M, d + g, 1), 1.8, 0.21 * between(S, 0.82, 1.05), 0.12); last = d; } x += k % 2 ? 1 : 2; if (F.len[k] > 1.5) x += 1; });
      N(Math.min(x * B, len - 2) + 0.3, 'bow', hz(M, last + g, 0), 3.2, 0.13, -0.6);
    } else if (kind === 'buoy') { let x = between(S, 0.4, 1.2); for (let k = 0; k < 6 && x < len - 1.5; k++) { N(x, 'bell', hz(M, k % 3 === 2 ? g + 2 : g, 0), 3, 0.21 - k * 0.018, 0.45); x += between(S, 1.3, 3.1); } N(2.2, 'glass', hz(M, g + pick(S, [4, 5]), 1), 3.4, 0.11, -0.5); }
    else { N(1.2, 'glass', hz(M, g + S.F.deg[0], 1), 4, 0.15, -0.3); N(between(S, 4.2, 6), 'glass', hz(M, g + S.F.deg[1], 1), 4, 0.11, 0.35); if (chance(S, 0.6)) for (let k = 0; k < 3; k++) N(7 + k * between(S, 0.5, 0.9), 'comb', hz(M, pick(S, [0, 2, 3]), 2), 0.7, 0.06, between(S, -0.6, 0.6)); }
    return len;
  }

  // ── two forges: twenty beats, the hammers of five and of four fall together only on the first of them; the last phrase is the one where both wait ──
  function hammers(S, M, N) {
    const B = M.beat, g = ground(S, M), last = S.n === S.of - 1;
    let kind = S.n === 0 ? 'both' : last ? 'meet' : weighted(S, M.plan); if (kind === S.last) kind = kind === 'hot' ? 'cold' : 'hot'; S.last = kind;
    const beats = kind === 'none' ? 16 : 20, hot = (x, v = 1) => { N(x * B, 'drum', 104, 0.22, 0.17 * v, -0.55); N(x * B, 'pluck', hz(M, g, -1), 1.3, 0.21 * v, -0.45); }, cold = (x, h, v = 1) => { N(x * B, 'tick', 2300, 0.03, 0.07 * v, 0.55); N(x * B + 0.01, 'bell', hz(M, h, 1), 2.2, 0.12 * v, 0.5); };
    N(0, 'pad', hz(M, g, -1), beats * B + 1.4, kind === 'none' ? 0.12 : 0.17, -0.2); if (kind !== 'hot') N(0.8, 'pad', hz(M, g + 4, -1), beats * B + 0.6, 0.11, 0.25);
    if (kind === 'both' || kind === 'hot') for (let x = 0; x < beats; x += 5) { hot(x); if (chance(S, 0.7)) N((x + 1.5) * B, 'pluck', hz(M, g + pick(S, [2, 4]), -1), 0.9, 0.11, -0.35); }
    if (kind === 'both' || kind === 'cold') for (let x = 0; x < beats; x += 4) cold(x, g + pick(S, [0, 2, 4]));
    if (kind === 'hot') { const F = turn(S, S.F); let x = 1; F.deg.forEach((d, k) => { if (x < beats - 2) N(x * B + between(S, -0.01, 0.03), 'comb', hz(M, d + g), 1.6, 0.2 * between(S, 0.82, 1.05), -0.1); x += F.len[k] * 1.6; }); }
    else if (kind === 'cold') { const F = turn(S, S.F); let x = 1, d1 = 0, x1 = 0; F.deg.forEach((d, k) => { if (x < beats - 6) { N(x * B, 'glass', hz(M, d + g, 1), 2.6, 0.17 * between(S, 0.82, 1.05), 0.15); x1 = x; d1 = d; } x += F.len[k] * 1.5; }); N((x1 + 1.8) * B, 'glass', hz(M, d1 + g, 1), 2.6, 0.1, 0.5); N((x1 + 3.4) * B, 'glass', hz(M, d1 + g, 1), 2.8, 0.055, 0.7); }      // the echo says its end twice, its end twice
    else if (kind === 'none') { N(0, 'wind', 340, beats * B + 1, 0.05); N(between(S, 1, 2.4), 'bow', hz(M, g + pick(S, [0, 2]), 0), 4.4, 0.14, -0.4); N(between(S, 5, 6.6), 'bow', hz(M, g + pick(S, [4, 5]), 0), 3.4, 0.12, 0.45); }
    else if (kind === 'meet') { for (const x of [0, 6, 12]) { hot(x, 0.9); cold(x, g + (x ? 4 : 0), 1.1); } S.F.deg.slice(0, 4).forEach((d, k) => { N((1.5 + k * 3) * B, 'comb', hz(M, d + g), 1.8, 0.19, -0.2); N((1.5 + k * 3) * B + 0.03, 'glass', hz(M, d + g + 2, 1), 2.4, 0.13, 0.25); }); }
    return beats * B;
  }

  // ── the light that can be turned: dark on a narrow scale; a sweep of steps all of one length, from the left to the right or back; day on five open notes ──
  function turning(S, M, N) {
    const B = M.beat, g = ground(S, M), last = S.n === S.of - 1, D = { ...M, scale: M.day, root: M.root + 3 };
    let kind = S.n === 0 ? 'dark' : last ? 'day' : S.last === 'sweep' ? 'day' : weighted(S, M.plan); if (kind === S.last) kind = kind === 'dark' ? 'sweep' : 'dark'; S.last = kind;
    const beats = kind === 'sweep' ? 14 : kind === 'hush' ? 12 : 16;
    if (kind === 'day') {
      N(0, 'pad', hz(D, 0, -1), beats * B + 1.6, 0.17, -0.25); N(0.3, 'pad', hz(D, 2, -1), beats * B + 1.2, 0.13, 0.25); N(0.6, 'pad', hz(D, 3, -1), beats * B + 0.8, 0.1, 0.05);
      const F = turn(S, S.F); let x = 1; F.deg.forEach((d, k) => { if (x < beats - 3) { N(x * B, 'comb', hz(D, d), 1.9, 0.2 * between(S, 0.85, 1.05), -0.1); if (chance(S, 0.5)) N((x + 0.5) * B, 'glass', hz(D, d + 2, 1), 2.4, 0.09, 0.4); } x += F.len[k] * 1.7; });
      if (last) N((beats - 2.4) * B, 'bell', hz(D, 0, 1), 4, 0.13, 0.1);
      return beats * B;
    }
    N(0, 'pad', hz(M, g, -1), beats * B + 1.5, 0.2, -0.15); N(0, 'wind', 260, beats * B + 1, kind === 'sweep' ? 0.04 : 0.075);
    if (kind === 'dark') { const F = turn(S, S.F); let x = 1.5; F.deg.slice(0, 4).forEach((d, k) => { if (x < beats - 4) N(x * B, 'bow', hz(M, d + g, 0), 3.4, 0.15 * between(S, 0.85, 1.05), between(S, -0.4, 0.4)); x += 1.4 + F.len[k] * 1.9; }); if (chance(S, 0.6)) N((beats - 3) * B, 'bell', hz(M, g + 4, 0), 3.6, 0.08, 0.5); }
    else if (kind === 'sweep') { const back = chance(S, 0.4), up = chance(S, 0.75) ? 1 : -1, d0 = g + pick(S, [0, 2]) + (up < 0 ? 8 : 0); for (let k = 0; k < 10; k++) { const pan = (back ? -1 : 1) * (-0.75 + k / 9 * 1.5); N((1.5 + k) * B, k % 5 === 4 ? 'glass' : 'pluck', hz(M, d0 + up * k, k % 5 === 4 ? 0 : -1), k % 5 === 4 ? 2.6 : 1.5, (0.13 + k * 0.008) * (k % 5 === 4 ? 0.9 : 1), pan); } N(12 * B, 'bell', hz(M, d0 + up * 11, up < 0 ? 0 : -1), 3.4, 0.12, back ? -0.7 : 0.7); }
    else { N(between(S, 1, 2.5), 'glass', hz(M, g + pick(S, [0, 2, 4]), 1), 3.6, 0.07, between(S, -0.6, 0.6)); N(between(S, 4.5, 6), 'bow', hz(M, g + pick(S, [1, 3]), 0), 3.2, 0.1, between(S, -0.4, 0.4)); }
    return beats * B;
  }

  // ── the castle: four bars of three ──
  function hearth(S, M, N) {
    const B = M.beat, g = ground(S, M), sing = S.n % 3 !== 0, still = S.n % 4 === 3, F = turn(S, S.F);
    for (let b = 0; b < M.bars; b++) {
      const x = b * 3 * B, h = b < 2 ? g : g + (b === 2 ? 2 : -1);
      N(x, 'pluck', hz(M, h, -1), 1.7, 0.27, -0.15);
      if (!still) { N(x + B + between(S, 0, 0.02), 'comb', hz(M, h + pick(S, [2, 2, 3, 5])), 1, 0.12, 0.2); if (chance(S, 0.8)) N(x + 2 * B + between(S, 0, 0.02), 'comb', hz(M, h + pick(S, [4, 4, 6, 1])), 1, 0.1, 0.3); }
      N(x, 'tick', 1300, 0.03, 0.07, 0.55); if (b % 2) N(x + 1.5 * B, 'tick', 1000, 0.03, 0.05, 0.55);
    }
    N(0, 'pad', hz(M, g, -1), M.bars * 3 * B + 1, 0.12);
    if (sing) { let x = 1; F.deg.forEach((d, k) => { if (x < M.bars * 3 - 1) N(x * B + between(S, -0.01, 0.02), S.n % 2 ? 'glass' : 'bell', hz(M, d + g, S.n % 2 ? 1 : 0), 1.9, 0.2 * between(S, 0.8, 1.05), 0.1); x += F.len[k] * 1.5; }); }
    return M.bars * 3 * B;
  }

  // ── the battle: bars of seven, 4 + 3; the layers come and go so that a long fight does not press ──
  function machine(S, M, N) {
    const B = M.beat, g = ground(S, M), part = S.n % 8, quiet = part === 7, full = part >= 2 && part <= 5;
    if (!S.wheel || part === 0) { const F = turn(S, S.F); S.wheel = [0, 1, 2, 3, 4, 5, 6].map((k) => (k === 0 || rnd(S) < 0.62 ? F.deg[k % F.deg.length] : null)); }
    for (let b = 0; b < M.bars; b++) {
      const x = b * 7 * B;
      if (quiet) { N(x, 'tick', 1200, 0.03, 0.13, -0.4); N(x + 4 * B, 'tick', 950, 0.03, 0.1, 0.4); if (b === 0) N(x, 'bow', hz(M, g + 4, 0), 4.6, 0.2); continue; }
      N(x, 'drum', 82, 0.34, 0.36); N(x + 4 * B, 'drum', 98, 0.24, 0.2); if (full && b % 2) N(x + 6 * B, 'drum', 110, 0.18, 0.13);
      N(x, 'pluck', hz(M, g, -1), 0.9, 0.27, -0.2); if (full) N(x + 4 * B, 'pluck', hz(M, g + 4, -1), 0.7, 0.18, -0.2);
      for (let k = 0; k < 7; k++) {
        if (k % 2 || k === 4) N(x + k * B, 'tick', k === 4 ? 1300 : 1900, 0.03, k === 4 ? 0.1 : 0.065, k % 2 ? 0.45 : -0.45);
        if (S.wheel[k] !== null && (part !== 0 || b > 1) && !(b === 3 && k > 4)) N(x + k * B + between(S, 0, 0.012), 'comb', hz(M, S.wheel[k] + g, 0), 0.75, (k === 0 ? 0.2 : 0.14) * between(S, 0.85, 1.05), 0.25);
      }
    }
    if (full && S.n % 2 === 0) turn(S, S.F).deg.slice(0, 4).forEach((d, k) => N(k * 7 * B, 'bell', hz(M, d + g, 0), 1.8, 0.2, 0.05));
    return M.bars * 7 * B;
  }

  // ── the two endings ──
  function lamps(S, M, N) {
    const B = M.beat, g = ground(S, M), first = S.n < 2, beats = first ? 14 : 16;
    N(0, 'pad', hz(M, g, -1), beats * B + 2, 0.24, -0.2); N(0.3, 'pad', hz(M, g + 3, -1), beats * B + 1.7, 0.18, 0.2);
    if (first) {
      for (let k = 0; k < 9; k++) N((0.2 + k * 0.5) * B, k % 3 === 2 ? 'glass' : 'comb', hz(M, g + k + (S.n ? pick(S, [0, 1, 2]) : 0)), 1.6, 0.15 + k * 0.008, -0.4 + k * 0.1);
      N(0, 'pluck', hz(M, g, -1), 2, 0.26); N(5 * B, 'bell', hz(M, g, 0), 3.2, 0.26); N(5 * B, 'bell', hz(M, g + 3, 0), 3, 0.18);
      S.F.deg.slice(0, 4).forEach((d, k) => N((7 + k * 1.5) * B, 'bell', hz(M, d + g + 2, 0), 2.6, 0.22, 0.1));
    } else {
      const F = turn(S, S.F); let x = 1; F.deg.forEach((d, k) => { if (x < beats - 2) N(x * B, 'glass', hz(M, d + g, 1), 3, 0.2 - S.n * 0.02, between(S, -0.4, 0.4)); x += F.len[k] * 1.6; });
      N(0, 'pluck', hz(M, g, -1), 2.2, 0.2);
    }
    return beats * B;
  }
  function embers(S, M, N) {
    const B = M.beat, g = ground(S, M), beats = 10, over = S.n === S.of - 1;
    N(0, 'wind', 320, beats * B + 2, 0.06);
    N(0, 'pad', hz(M, g, -1), beats * B + 1.5, 0.2);
    if (over) { N(1.5 * B, 'glass', hz(M, 0, 1), 4.5, 0.24); N(4.5 * B, 'glass', hz(M, 4, 1), 4.5, 0.15); return beats * B; }
    const down = S.F.deg.slice().sort((a, b) => b - a).slice(0, 4);
    down.forEach((d, k) => N((0.6 + k * 1.9) * B, k % 2 ? 'bell' : 'bow', hz(M, d + g - S.n, 0), 3.4, 0.24 - k * 0.02, between(S, -0.3, 0.3)));
    N(0.1, 'bell', hz(M, 0, -1), 4, 0.24);
    return beats * B;
  }

  const FORM = { siege: rampart, sea: swell, forge: hammers, beam: turning, castle: hearth, battle: machine, win: lamps, loss: embers };
  function phrase(S) {
    const M = MOODS[S.mood];
    let notes, len, key;
    // the same notes as a moment ago: write the phrase again
    for (let k = 0; k < 6; k++) {
      notes = [];
      len = (FORM[S.mood] || open)(S, M, (t, i, f, d, v, p = 0) => notes.push({ t: Math.max(0, t), i, f, d, v: v * M.vol, p }));
      key = notes.map((n) => n.i + Math.round(n.f)).join(' ');
      if (!(S.past = S.past || []).includes(key)) break;
    }
    S.past = S.past.concat(key).slice(-4);
    notes.sort((a, b) => a.t - b.t);
    const out = { len, notes };
    if (++S.n >= S.of) { out.end = true; out.rest = M.rest ? between(S, ...M.rest) : null; }
    return out;
  }
  return { begin, phrase, figure, hz };
})();
