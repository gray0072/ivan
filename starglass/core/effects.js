'use strict';

// Starglass — the effects: short sounds of glass, brass, paper, wax, wood and snow, each made of core/instruments.js. The tuned
// ones use D, E, G and A only (fourths and fifths), so they fit any of the pieces of core/music.js. Played by
// AudioEngine.play(id, opts), from ui/sounds.js only.
//   EFFECTS[id] = { size, gain?, wet?, make(a, t, o, p) → seconds }
//     size: how loud it is meant to be, 'small' (many times a minute) | 'mid' | 'large' (an event); SOUND_LOUD of constants.js
//           has the range of each and tools/checks/sound.js measures it · gain: the trim that puts it there
//     wet:  its share of echo · o: { n, res… } · p: the pitch factor, a little different each time for the small ones

const EFFECTS = (() => {
  const { tone, noise, glass, bell, comb, bow, pad, pluck, wood, tick, drum } = Instruments;
  const D3 = 146.83, E3 = 164.81, G3 = 196, A3 = 220, D4 = 293.66, E4 = 329.63, G4 = 392, A4 = 440, D5 = 587.33, E5 = 659.26, G5 = 783.99, A5 = 880, D6 = 1174.66, E6 = 1318.51, A6 = 1760;
  const run = (fn, a, t, list, step, d, v) => list.forEach((f, i) => fn(a, t + i * step, { f, d, v }));
  // a handful of grains: snow, salt, coins, embers
  const grains = (a, t, n, step, fn) => { for (let i = 0; i < n; i++) fn(t + i * step + ((i * 0.618) % 1) * step * 0.6, 1 - i / (n * 1.6), i); };

  const E = {
    // ── the screens ──
    tap: { size: 'small', gain: 1.4, make(a, t, o, p) { wood(a, t, { f: 760 * p, d: 0.06, v: 0.2 }); return 0.1; } },
    refuse: { size: 'mid', gain: 1.2, make(a, t) { wood(a, t, { f: 250, d: 0.12, v: 0.3 }); wood(a, t + 0.13, { f: 212, d: 0.16, v: 0.3 }); noise(a, t, 0.05, 0.05, 'lowpass', 700, 300); return 0.32; } },

    // ── the map ──
    step: { size: 'small', gain: 4, make(a, t, o, p) { noise(a, t, 0.07, 0.12, 'bandpass', 900 * p, 520 * p, 0.9, 0.012); noise(a, t + 0.055, 0.09, 0.09, 'bandpass', 1500 * p, 800 * p, 1.1, 0.02); return 0.18; } },
    stepHard: { size: 'small', gain: 2.5, make(a, t, o, p) { wood(a, t, { f: 420 * p, d: 0.05, v: 0.12 }); noise(a, t, 0.05, 0.05, 'bandpass', 1300 * p, 900, 1.2, 0.003); return 0.1; } },
    stepIce: { size: 'small', gain: 2.4, make(a, t, o, p) { glass(a, t, { f: 1250 * p, d: 0.09, v: 0.07 }); noise(a, t, 0.06, 0.06, 'bandpass', 2400 * p, 1500, 1.4, 0.004); return 0.12; } },
    'take-gold': { size: 'mid', gain: 1.2, wet: 0.15, make(a, t) { grains(a, t, 6, 0.055, (x, v, i) => { tone(a, x, 2093 + (i * 377) % 900, 0, 0.13, 0.1 * v, 'sine', 0.002); tone(a, x, 3410 + (i * 211) % 700, 0, 0.07, 0.05 * v, 'sine', 0.002); }); return 0.5; } },
    'take-timber': { size: 'mid', gain: 1, make(a, t) { [[0, 330], [0.1, 392], [0.23, 294]].forEach(([d, f]) => { wood(a, t + d, { f, d: 0.13, v: 0.3 }); noise(a, t + d, 0.04, 0.06, 'lowpass', 1200, 500); }); return 0.42; } },
    'take-stone': { size: 'mid', gain: 1.4, make(a, t) { [[0, 210], [0.12, 170], [0.2, 240]].forEach(([d, f]) => { tone(a, t + d, f, f * 0.7, 0.09, 0.24, 'triangle', 0.003); noise(a, t + d, 0.07, 0.17, 'bandpass', 900, 500, 1.3, 0.002); }); return 0.34; } },
    'take-glass': { size: 'mid', gain: 0.8, wet: 0.2, make(a, t) { [[0, A5], [0.07, E6], [0.16, D6]].forEach(([d, f]) => glass(a, t + d, { f, d: 0.5, v: 0.15 })); return 0.7; } },
    'take-copper': { size: 'mid', gain: 1, wet: 0.1, make(a, t) { [[0, 523], [0.14, 466]].forEach(([d, f]) => { tone(a, t + d, f, 0, 0.36, 0.13, 'sine', 0.003); tone(a, t + d, f * 1.51, 0, 0.26, 0.09, 'sine', 0.003); tone(a, t + d, f * 2.63, 0, 0.12, 0.07, 'triangle', 0.002); }); return 0.55; } },
    'take-stardust': { size: 'mid', gain: 1.1, wet: 0.35, make(a, t) { grains(a, t, 9, 0.05, (x, v, i) => tone(a, x, [D6, E6, 1568, A6, 2349, 2637][(i * 5) % 6], 0, 0.3, 0.07 * v, 'sine', 0.01)); return 0.85; } },
    'take-frostsalt': { size: 'mid', gain: 2.8, make(a, t) { grains(a, t, 11, 0.032, (x, v, i) => { noise(a, x, 0.03, 0.17 * v, 'bandpass', 2600 + (i * 531) % 1700, 0, 3, 0.002); }); glass(a, t + 0.1, { f: 1568, d: 0.3, v: 0.07 }); return 0.48; } },
    chest: { size: 'mid', gain: 0.95, wet: 0.2, make(a, t) { tick(a, t, { f: 1500, v: 0.35 }); tone(a, t + 0.08, 190, 290, 0.24, 0.06, 'triangle', 0.06); noise(a, t + 0.08, 0.22, 0.04, 'bandpass', 700, 1100, 6, 0.05); wood(a, t + 0.34, { f: 230, d: 0.14, v: 0.25 }); run(glass, a, t + 0.42, [A5, D6, E6], 0.08, 0.6, 0.1); return 1.25; } },
    relic: { size: 'mid', gain: 0.5, wet: 0.4, make(a, t) { bow(a, t, { f: D5, d: 1.5, v: 0.16 }); run(glass, a, t + 0.25, [D5, A5, E6, A6], 0.13, 1, 0.12); return 1.9; } },
    // a wheel gets going, a lamp is lit
    working: { size: 'mid', gain: 0.87, wet: 0.2, make(a, t) { [0, 0.17, 0.31, 0.43, 0.53, 0.62].forEach((d, i) => tick(a, t + d, { f: 1100 + i * 60, v: 0.3 })); tone(a, t, 98, 196, 0.7, 0.1, 'triangle', 0.2); bell(a, t + 0.68, { f: D5, d: 1.1, v: 0.2 }); glass(a, t + 0.8, { f: A5, d: 0.9, v: 0.1 }); return 1.85; } },
    workingLost: { size: 'mid', gain: 1.3, wet: 0.15, make(a, t) { [0, 0.1, 0.22, 0.38, 0.6].forEach((d) => tick(a, t + d, { f: 900, v: 0.26 })); tone(a, t, 220, 104, 0.8, 0.13, 'triangle', 0.05); return 0.95; } },
    // the windows light up one by one
    castleLit: { size: 'large', gain: 0.45, wet: 0.35, make(a, t) { [D4, G4, A4, D5, E5, A5, D6].forEach((f, i) => { const x = t + 0.1 + i * 0.21 - i * i * 0.006; noise(a, x, 0.12, 0.035, 'bandpass', 900, 2200, 1, 0.03); bell(a, x, { f, d: 1.7, v: 0.16 }); }); pad(a, t + 0.5, { f: D3, d: 3, v: 0.3 }); pad(a, t + 0.5, { f: A3, d: 3, v: 0.24 }); return 3.7; } },
    castleLost: { size: 'large', gain: 1, wet: 0.25, make(a, t) { [A5, E5, D5, A4, E4].forEach((f, i) => glass(a, t + i * 0.24, { f, d: 0.7, v: 0.15 - i * 0.012 })); drum(a, t + 1.25, { f: 73, d: 0.7, v: 0.4 }); tone(a, t + 1.25, D3, 138, 1.3, 0.14, 'triangle', 0.02); return 2.7; } },
    learn: { size: 'mid', gain: 0.54, wet: 0.45, make(a, t) { bow(a, t, { f: A4, d: 1.3, v: 0.2 }); bow(a, t + 0.25, { f: E5, d: 1.3, v: 0.15 }); glass(a, t + 0.7, { f: A5, d: 0.9, v: 0.11 }); return 1.7; } },
    well: { size: 'mid', gain: 1.3, wet: 0.4, make(a, t) { [[0, 520], [0.19, 640], [0.31, 470]].forEach(([d, f]) => tone(a, t + d, f, f * 1.7, 0.1, 0.18, 'sine', 0.004)); noise(a, t, 0.3, 0.035, 'bandpass', 700, 1400, 1, 0.08); return 0.95; } },
    paper: { size: 'small', gain: 1.7, make(a, t, o, p) { noise(a, t, 0.13, 0.12, 'bandpass', 1900 * p, 3400 * p, 0.9, 0.04); noise(a, t + 0.14, 0.09, 0.08, 'bandpass', 3000 * p, 1700 * p, 1, 0.015); return 0.28; } },
    lookout: { size: 'mid', gain: 0.59, wet: 0.4, make(a, t) { pluck(a, t, { f: D4, d: 0.7, v: 0.2 }); pluck(a, t + 0.16, { f: A4, d: 0.8, v: 0.2 }); bow(a, t + 0.3, { f: D5, d: 1.2, v: 0.2 }); return 1.7; } },
    visit: { size: 'mid', gain: 1, wet: 0.2, make(a, t) { wood(a, t, { f: 420, d: 0.09, v: 0.16 }); comb(a, t + 0.09, { f: G4, d: 0.5, v: 0.16 }); comb(a, t + 0.18, { f: D5, d: 0.6, v: 0.14 }); return 0.85; } },
    joined: { size: 'mid', gain: 1, wet: 0.15, make(a, t) { [0, 0.2, 0.4].forEach((d, i) => { drum(a, t + d, { f: 98, d: 0.16, v: 0.2 }); wood(a, t + d, { f: 380 + i * 30, d: 0.06, v: 0.12 }); }); bell(a, t + 0.52, { f: G4, d: 0.9, v: 0.18 }); return 1.5; } },
    iceBreak: { size: 'large', gain: 0.93, wet: 0.4, make(a, t) { noise(a, t, 0.09, 0.35, 'bandpass', 1800, 700, 1.5, 0.002); noise(a, t + 0.16, 0.07, 0.22, 'bandpass', 2600, 1100, 1.5, 0.002); tone(a, t, 150, 58, 0.9, 0.3, 'sine', 0.005); run(glass, a, t + 0.35, [E6, D6, A5, E5, D5], 0.11, 1, 0.12); return 1.9; } },

    // above and below (mission 4): one goes down through a ring, one comes up; something is heard to hang together; the other side gives way
    goDown: { size: 'mid', gain: 0.6, wet: 0.55, make(a, t) { [A5, E5, D5, A4].forEach((f, i) => glass(a, t + i * 0.11, { f, d: 0.8, v: 0.15 })); tone(a, t + 0.1, 330, 110, 0.7, 0.1, 'sine', 0.06); noise(a, t, 0.55, 0.05, 'bandpass', 1900, 420, 1, 0.08); return 1.3; } },
    goUp: { size: 'mid', gain: 1, wet: 0.4, make(a, t) { [A4, D5, E5, A5].forEach((f, i) => glass(a, t + i * 0.1, { f, d: 0.7, v: 0.15 })); noise(a, t, 0.5, 0.05, 'bandpass', 500, 2300, 1, 0.12); bell(a, t + 0.42, { f: D5, d: 0.9, v: 0.13 }); return 1.4; } },
    linkSeen: { size: 'mid', gain: 1, wet: 0.6, make(a, t) { bell(a, t, { f: D4, d: 0.9, v: 0.2 }); glass(a, t + 0.36, { f: D6, d: 0.9, v: 0.12 }); return 1.4; } },
    opens: { size: 'large', gain: 1, wet: 0.4, make(a, t) { drum(a, t, { f: 62, d: 0.7, v: 0.42 }); tone(a, t + 0.05, 104, 58, 1.1, 0.2, 'triangle', 0.08); grains(a, t + 0.3, 8, 0.09, (x, v, i) => noise(a, x, 0.09, 0.24 * v, 'bandpass', 1500 - i * 90, 600, 1.2, 0.004)); [D4, A4, D5, G5].forEach((f, i) => bell(a, t + 1.05 + i * 0.13, { f, d: 1.3, v: 0.15 })); return 2.8; } },

    // the sea (mission 6): a paper ship opens on the shore and folds up again, a step over the water, a lamp in the sea is lit and put out, a bottle,
    // the Cat, the day the sea will fall is told, the sea goes out
    stepSea: { size: 'small', gain: 3, make(a, t, o, p) { noise(a, t, 0.2, 0.1, 'bandpass', 520 * p, 980 * p, 0.9, 0.07); tone(a, t + 0.08, 420 * p, 610 * p, 0.05, 0.03, 'sine', 0.01); return 0.24; } },
    shipOpens: { size: 'mid', gain: 1.8, wet: 0.2, make(a, t) { [0, 0.12, 0.22].forEach((d, i) => noise(a, t + d, 0.1, 0.13, 'bandpass', 1700 + i * 700, 3400 + i * 500, 1, 0.02)); noise(a, t + 0.36, 0.45, 0.12, 'bandpass', 420, 1100, 0.8, 0.12); run(comb, a, t + 0.4, [G4, D5], 0.1, 0.5, 0.12); return 0.9; } },
    shipFolds: { size: 'mid', gain: 1.8, wet: 0.15, make(a, t) { noise(a, t, 0.2, 0.09, 'bandpass', 900, 420, 0.8, 0.05); [0.16, 0.28, 0.38].forEach((d, i) => noise(a, t + d, 0.08, 0.14, 'bandpass', 3400 - i * 700, 1700 - i * 200, 1, 0.012)); wood(a, t + 0.48, { f: 300, d: 0.08, v: 0.16 }); return 0.8; } },
    seaLamp: { size: 'mid', gain: 0.8, wet: 0.4, make(a, t) { noise(a, t, 0.12, 0.07, 'bandpass', 900, 2400, 1, 0.03); run(glass, a, t + 0.1, [A4, E5, A5], 0.13, 1, 0.15); bow(a, t + 0.2, { f: A4, d: 1.1, v: 0.12 }); return 1.5; } },
    seaLampOut: { size: 'mid', gain: 1.1, wet: 0.3, make(a, t) { run(glass, a, t, [A5, E5, 415.3], 0.13, 0.6, 0.14); noise(a, t + 0.36, 0.5, 0.08, 'bandpass', 2600, 700, 0.8, 0.03); return 1.1; } },
    bottle: { size: 'mid', gain: 1.2, wet: 0.15, make(a, t) { glass(a, t, { f: 1180, d: 0.16, v: 0.13 }); tone(a, t + 0.17, 260, 620, 0.07, 0.24, 'sine', 0.004); noise(a, t + 0.34, 0.14, 0.12, 'bandpass', 1900, 3400, 0.9, 0.04); return 0.55; } },
    purr: { size: 'mid', gain: 6, make(a, t) { for (let i = 0; i < 26; i++) { const out = i > 12, k = Math.sin(((i % 13) + 1) / 14 * Math.PI); noise(a, t + i * 0.052 + (out ? 0.1 : 0), 0.045, (out ? 0.2 : 0.26) * k, 'bandpass', out ? 280 : 350, out ? 220 : 300, 1.6, 0.01); } return 1.55; } },
    tide: { size: 'large', gain: 1, wet: 0.5, make(a, t) { bell(a, t, { f: G3, d: 2.2, v: 0.3 }); bell(a, t + 0.7, { f: D4, d: 1.9, v: 0.22 }); noise(a, t + 0.2, 1.5, 0.09, 'bandpass', 320, 760, 0.8, 0.6); return 2.8; } },
    seaFalls: { size: 'large', gain: 0.9, wet: 0.4, make(a, t) { wood(a, t, { f: 180, d: 0.14, v: 0.45 }); drum(a, t + 0.16, { f: 55, d: 0.9, v: 0.45 }); noise(a, t + 0.25, 2.2, 0.3, 'bandpass', 900, 260, 0.6, 0.35); [A4, E4, D4, A3].forEach((f, i) => comb(a, t + 0.7 + i * 0.36, { f, d: 0.9, v: 0.13 })); return 3.2; } },

    // ── the castle ──
    build: { size: 'mid', gain: 0.56, wet: 0.15, make(a, t) { [0, 0.19, 0.38].forEach((d, i) => { wood(a, t + d, { f: 300 + i * 34, d: 0.1, v: 0.32 }); tone(a, t + d, 1650, 1600, 0.06, 0.05, 'triangle', 0.002); }); run(comb, a, t + 0.58, [D4, G4, A4, D5], 0.09, 0.8, 0.17); return 1.7; } },
    hire: { size: 'mid', gain: 1.3, wet: 0.1, make(a, t, o) { const n = clamp(o.n || 3, 2, 5); for (let i = 0; i < n; i++) { noise(a, t + i * 0.12, 0.06, 0.1, 'bandpass', 800, 500, 1, 0.006); wood(a, t + i * 0.12, { f: 270 + (i % 2) * 45, d: 0.07, v: 0.2 }); } bell(a, t + n * 0.12 + 0.04, { f: A4, d: 0.7, v: 0.17 }); return n * 0.12 + 0.8; } },
    hero: { size: 'mid', gain: 0.62, wet: 0.3, make(a, t) { run(pluck, a, t, [D4, A4, G4, D5], 0.15, 0.7, 0.22); glass(a, t + 0.6, { f: A5, d: 0.9, v: 0.1 }); return 1.6; } },
    level: { size: 'large', gain: 0.42, wet: 0.35, make(a, t) { [D5, E5, A5, D6, E6].forEach((f, i) => glass(a, t + i * 0.1, { f, d: 1.1, v: 0.15 })); pad(a, t, { f: D4, d: 1.8, v: 0.3 }); pad(a, t, { f: A4, d: 1.8, v: 0.2 }); return 2.4; } },
    quest: { size: 'mid', gain: 0.63, wet: 0.3, make(a, t) { comb(a, t, { f: A4, d: 0.7, v: 0.2 }); comb(a, t + 0.14, { f: E5, d: 0.7, v: 0.18 }); bell(a, t + 0.3, { f: D5, d: 1.2, v: 0.2 }); return 1.6; } },

    // ── the days ──
    day: { size: 'mid', gain: 0.71, wet: 0.35, make(a, t) { bell(a, t, { f: A4, d: 1.5, v: 0.24 }); glass(a, t + 0.3, { f: E5, d: 1.1, v: 0.1 }); return 1.7; } },
    week: { size: 'large', gain: 1.2, wet: 0.4, make(a, t) { [[0, D4], [0.42, A4], [0.84, G4], [1.26, D5]].forEach(([d, f]) => bell(a, t + d, { f, d: 1.9, v: 0.24 })); return 3.3; } },
    // his turn: a clock that has almost stopped
    hisTurn: { size: 'mid', gain: 0.61, wet: 0.35, make(a, t) { bell(a, t, { f: G3, d: 1.7, v: 0.26 }); tone(a, t, 415.3, 0, 1.1, 0.1, 'sine', 0.01); tick(a, t + 0.5, { f: 1000, v: 0.3 }); tick(a, t + 1.15, { f: 850, v: 0.22 }); return 1.9; } },
    threat: { size: 'mid', gain: 0.48, wet: 0.25, make(a, t) { drum(a, t, { f: 82, d: 0.35, v: 0.34 }); drum(a, t + 0.24, { f: 82, d: 0.5, v: 0.4 }); bow(a, t + 0.1, { f: 466.2, d: 1.1, v: 0.16 }); return 1.35; } },

    // ── a battle ──
    battle: { size: 'large', gain: 0.85, wet: 0.3, make(a, t) { [0, 0.2, 0.4].forEach((d, i) => drum(a, t + d, { f: 90 - i * 6, d: 0.35, v: 0.3 + i * 0.06 })); bell(a, t + 0.42, { f: D4, d: 1.5, v: 0.24 }); bell(a, t + 0.42, { f: G4, d: 1.3, v: 0.16 }); return 2; } },
    round: { size: 'small', gain: 2.5, make(a, t) { tick(a, t, { f: 1500, v: 0.32 }); tick(a, t + 0.17, { f: 1100, v: 0.28 }); return 0.23; } },
    walk: { size: 'small', gain: 1.8, make(a, t, o, p) { wood(a, t, { f: 200 * p, d: 0.08, v: 0.15 }); noise(a, t, 0.06, 0.08, 'bandpass', 800 * p, 450, 1, 0.008); return 0.12; } },
    fly: { size: 'small', gain: 3, make(a, t, o, p) { [0, 0.15].forEach((d) => noise(a, t + d, 0.14, 0.13, 'bandpass', 500 * p, 1100 * p, 1.1, 0.05)); return 0.34; } },
    // blows, by what the creature is made of; p is lower for the larger ones
    'hit-paper': { size: 'mid', gain: 2.5, make(a, t, o, p) { noise(a, t, 0.05, 0.34, 'bandpass', 2300 * p, 1100 * p, 1, 0.002); noise(a, t + 0.05, 0.12, 0.13, 'bandpass', 3300 * p, 1600 * p, 1.2, 0.01); wood(a, t, { f: 330 * p, d: 0.06, v: 0.14 }); return 0.2; } },
    'hit-brass': { size: 'mid', gain: 1.2, wet: 0.12, make(a, t, o, p) { [[1, 0.14, 0.3], [1.48, 0.11, 0.24], [2.09, 0.08, 0.17], [3.36, 0.05, 0.09]].forEach(([r, v, d]) => tone(a, t, 370 * r * p, 364 * r * p, d, v, 'triangle', 0.002)); noise(a, t, 0.04, 0.17, 'lowpass', 1600, 500, 0.7, 0.002); tone(a, t, 170 * p, 80, 0.13, 0.18, 'sine', 0.003); return 0.36; } },
    'hit-glass': { size: 'mid', gain: 1, wet: 0.2, make(a, t, o, p) { glass(a, t, { f: 1480 * p, d: 0.32, v: 0.17 }); glass(a, t + 0.018, { f: 1980 * p, d: 0.24, v: 0.12 }); noise(a, t, 0.05, 0.15, 'bandpass', 3600 * p, 2400, 1.6, 0.002); return 0.42; } },
    'hit-bell': { size: 'mid', gain: 0.57, wet: 0.3, make(a, t, o, p) { bell(a, t, { f: 262 * p, d: 0.95, v: 0.34 }); tone(a, t, 130 * p, 62, 0.2, 0.22, 'sine', 0.003); noise(a, t, 0.03, 0.12, 'lowpass', 1200, 500, 0.7, 0.002); return 1; } },
    'hit-wax': { size: 'mid', gain: 1.2, make(a, t, o, p) { tone(a, t, 240 * p, 120 * p, 0.1, 0.32, 'sine', 0.004); noise(a, t, 0.07, 0.2, 'lowpass', 800 * p, 260, 0.9, 0.004); noise(a, t + 0.07, 0.1, 0.035, 'highpass', 3000, 2000, 0.7, 0.02); return 0.2; } },
    'hit-deep': { size: 'mid', gain: 0.48, wet: 0.4, make(a, t, o, p) { drum(a, t, { f: 60, d: 0.6, v: 0.45 }); tone(a, t + 0.04, 320 * p, 190 * p, 0.7, 0.12, 'sine', 0.09); tone(a, t + 0.04, 482 * p, 283 * p, 0.6, 0.06, 'sine', 0.09); return 0.85; } },
    'hit-blade': { size: 'mid', gain: 2.3, make(a, t, o, p) { noise(a, t, 0.12, 0.22, 'bandpass', 1300 * p, 4300 * p, 1.7, 0.03); tone(a, t + 0.075, 1870 * p, 1840 * p, 0.17, 0.07, 'triangle', 0.002); wood(a, t + 0.075, { f: 380 * p, d: 0.05, v: 0.16 }); return 0.28; } },
    'hit-moss': { size: 'mid', gain: 1.7, make(a, t, o, p) { grains(a, t, 5, 0.022, (x, v) => noise(a, x, 0.04, 0.2 * v, 'bandpass', 1250 * p, 700, 1.5, 0.002)); tone(a, t, 190 * p, 110, 0.1, 0.24, 'sine', 0.004); return 0.2; } },
    'hit-ember': { size: 'mid', gain: 1.4, make(a, t, o, p) { tone(a, t, 210 * p, 105, 0.11, 0.26, 'sine', 0.004); noise(a, t, 0.24, 0.13, 'bandpass', 1500, 600, 0.8, 0.01); grains(a, t + 0.05, 5, 0.04, (x, v) => noise(a, x, 0.012, 0.2 * v, 'bandpass', 3100, 0, 3, 0.0015)); return 0.34; } },
    'hit-stone': { size: 'mid', gain: 1.3, make(a, t, o, p) { tone(a, t, 150 * p, 62, 0.2, 0.3, 'triangle', 0.003); noise(a, t, 0.12, 0.25, 'lowpass', 1300, 300, 0.8, 0.002); return 0.28; } },
    // shots: when it leaves (the blow of the shot is a hit- of its own)
    'shot-lamp': { size: 'mid', gain: 2.8, make(a, t, o, p) { noise(a, t, 0.17, 0.17, 'bandpass', 600 * p, 2100 * p, 1, 0.03); tone(a, t, 330 * p, 700 * p, 0.17, 0.08, 'sine', 0.02); return 0.24; } },
    'shot-star': { size: 'mid', gain: 1.2, wet: 0.4, make(a, t, o, p) { tone(a, t, 1980 * p, 1180 * p, 0.24, 0.11, 'sine', 0.003); glass(a, t, { f: 1568 * p, d: 0.4, v: 0.1 }); return 0.5; } },
    'shot-ink': { size: 'mid', gain: 1.9, make(a, t, o, p) { tick(a, t, { f: 1700 * p, v: 0.5 }); tone(a, t + 0.015, 520 * p, 210 * p, 0.14, 0.16, 'sine', 0.004); return 0.2; } },
    'shot-stone': { size: 'mid', gain: 1.5, make(a, t) { wood(a, t, { f: 190, d: 0.13, v: 0.34 }); noise(a, t + 0.02, 0.24, 0.1, 'bandpass', 420, 1000, 1, 0.05); return 0.32; } },
    // spells, by school
    'spell-light': { size: 'mid', gain: 0.6, wet: 0.4, make(a, t) { noise(a, t, 0.35, 0.05, 'bandpass', 700, 3000, 1, 0.12); [D5, A5, D6].forEach((f, i) => glass(a, t + 0.08 + i * 0.05, { f, d: 1, v: 0.15 })); return 1.25; } },
    'spell-frost': { size: 'mid', gain: 0.55, wet: 0.4, make(a, t) { [E6, 1244.5, D6, 1108.7].forEach((f, i) => glass(a, t + i * 0.06, { f, d: 0.8, v: 0.12 })); noise(a, t, 0.5, 0.05, 'highpass', 5200, 2600, 0.7, 0.05); bow(a, t, { f: E5, d: 0.9, v: 0.1 }); return 1.1; } },
    'spell-gears': { size: 'mid', gain: 1.3, wet: 0.1, make(a, t) { for (let i = 0; i < 9; i++) tick(a, t + i * 0.062 - i * i * 0.0022, { f: 1000 + i * 90, v: 0.32 }); tone(a, t, 130, 330, 0.42, 0.12, 'triangle', 0.05); comb(a, t + 0.42, { f: D5, d: 0.5, v: 0.17 }); return 1; } },
    'spell-echo': { size: 'mid', gain: 0.31, wet: 0.7, make(a, t) { [[0, 0.24], [0.2, 0.15], [0.4, 0.09]].forEach(([d, v]) => { bow(a, t + d, { f: 415.3, d: 0.62, v }); tone(a, t + d, 622, 554, 0.5, v * 0.35, 'sine', 0.12); }); return 1.15; } },
    mend: { size: 'mid', gain: 0.64, wet: 0.35, make(a, t) { run(comb, a, t, [G4, A4, D5, E5], 0.085, 0.6, 0.17); return 0.95; } },
    ward: { size: 'mid', gain: 0.35, wet: 0.35, make(a, t) { bow(a, t, { f: D5, d: 0.8, v: 0.24 }); bow(a, t, { f: A5, d: 0.8, v: 0.12 }); return 1.2; } },
    good: { size: 'small', gain: 0.55, wet: 0.2, make(a, t) { comb(a, t, { f: A5, d: 0.35, v: 0.15 }); comb(a, t + 0.07, { f: D6, d: 0.4, v: 0.12 }); return 0.5; } },
    bad: { size: 'small', gain: 1.1, wet: 0.1, make(a, t) { tone(a, t, 330, 262, 0.2, 0.14, 'triangle', 0.01); return 0.25; } },
    // spells and tricks with a voice of their own (after the sound of their school)
    glacier: { size: 'mid', gain: 1, wet: 0.35, make(a, t) { noise(a, t, 0.3, 0.12, 'bandpass', 900, 2600, 2, 0.09); [G4, D5, A5].forEach((f, i) => glass(a, t + 0.12 + i * 0.09, { f, d: 0.7, v: 0.13 })); return 1; } },
    slide: { size: 'mid', gain: 2.1, wet: 0.2, make(a, t) { noise(a, t, 0.42, 0.13, 'bandpass', 3400, 1300, 2.6, 0.03); tone(a, t, 1320, 620, 0.4, 0.05, 'sine', 0.03); return 0.5; } },
    bolts: { size: 'mid', gain: 2.2, wet: 0.08, make(a, t) { for (let i = 0; i < 6; i++) tick(a, t + i * 0.05 + i * i * 0.012, { f: 1500 - i * 130, v: 0.34 }); tone(a, t + 0.52, 520, 180, 0.16, 0.12, 'triangle', 0.003); return 0.74; } },
    overwind: { size: 'mid', gain: 0.8, wet: 0.1, make(a, t) { for (let i = 0; i < 12; i++) tick(a, t + i * 0.036, { f: 900 + i * 110, v: 0.24 + i * 0.012 }); pluck(a, t + 0.45, { f: A5, d: 0.5, v: 0.22 }); return 0.95; } },
    chain: { size: 'mid', gain: 1.1, wet: 0.1, make(a, t) { grains(a, t, 9, 0.042, (x, v, i) => { tone(a, x, 1200 + (i * 317) % 800, 0, 0.05, 0.12 * v, 'triangle', 0.002); }); wood(a, t + 0.4, { f: 170, d: 0.15, v: 0.34 }); return 0.58; } },
    mirror: { size: 'mid', gain: 0.8, wet: 0.45, make(a, t) { glass(a, t, { f: E5, d: 0.5, v: 0.16 }); glass(a, t + 0.17, { f: E5 / 1.012, d: 0.6, v: 0.11 }); glass(a, t + 0.34, { f: E5 / 1.025, d: 0.7, v: 0.07 }); return 1.05; } },
    hush: { size: 'mid', gain: 1.75, wet: 0.25, make(a, t) { noise(a, t, 0.75, 0.13, 'bandpass', 3800, 700, 0.8, 0.12); tone(a, t + 0.1, A4, G3, 0.6, 0.05, 'sine', 0.1); return 0.85; } },
    lull: { size: 'mid', gain: 0.75, wet: 0.45, make(a, t) { [[0, E5], [0.26, D5], [0.52, A4]].forEach(([d, f]) => comb(a, t + d, { f, d: 0.9, v: 0.17 })); return 1.5; } },
    snooze: { size: 'small', gain: 1.3, wet: 0.2, make(a, t) { noise(a, t, 0.42, 0.12, 'bandpass', 900, 520, 0.8, 0.2); tone(a, t + 0.12, 440, 330, 0.32, 0.04, 'sine', 0.12); return 0.5; } },
    // spells of the map
    lampOut: { size: 'mid', gain: 0.6, wet: 0.45, make(a, t) { noise(a, t, 0.5, 0.05, 'bandpass', 600, 2200, 1, 0.15); [D5, G4 * 2, A5, D6].forEach((f, i) => glass(a, t + 0.1 + i * 0.16, { f, d: 1, v: 0.14 - i * 0.018 })); return 1.7; } },
    homeward: { size: 'mid', gain: 0.55, wet: 0.45, make(a, t) { pad(a, t, { f: D4, d: 1.1, v: 0.26 }); tone(a, t, 220, 880, 0.6, 0.07, 'sine', 0.2); bell(a, t + 0.62, { f: D5, d: 1.3, v: 0.22 }); bell(a, t + 0.74, { f: A5, d: 1.1, v: 0.1 }); return 2; } },
    // the wood: a paper is nailed up, a grove falls, saplings go in, a grove stands again
    nailed: { size: 'mid', gain: 1.1, wet: 0.2, make(a, t) { noise(a, t, 0.12, 0.09, 'bandpass', 2200, 3300, 1, 0.04); [0.18, 0.36, 0.52].forEach((d) => { wood(a, t + d, { f: 290, d: 0.09, v: 0.32 }); tone(a, t + d, 1850, 1800, 0.04, 0.05, 'triangle', 0.002); }); return 0.72; } },
    treeFalls: { size: 'large', gain: 1.2, wet: 0.25, make(a, t) { [0, 0.3].forEach((d) => { wood(a, t + d, { f: 230, d: 0.1, v: 0.4 }); noise(a, t + d, 0.05, 0.16, 'bandpass', 1500, 700, 1.2, 0.002); }); grains(a, t + 0.56, 9, 0.07, (x, v, i) => noise(a, x, 0.05, 0.05 + i * 0.02, 'bandpass', 420 + i * 25, 0, 7, 0.01)); noise(a, t + 1.0, 0.5, 0.26, 'bandpass', 1800, 500, 0.7, 0.18); drum(a, t + 1.36, { f: 62, d: 0.5, v: 0.5 }); return 2.4; } },
    planted: { size: 'mid', gain: 1.3, wet: 0.2, make(a, t) { [0, 0.2].forEach((d) => noise(a, t + d, 0.12, 0.17, 'lowpass', 1100, 420, 0.8, 0.02)); comb(a, t + 0.42, { f: G4, d: 0.5, v: 0.13 }); comb(a, t + 0.54, { f: D5, d: 0.6, v: 0.12 }); return 1.15; } },
    grown: { size: 'large', gain: 0.7, wet: 0.4, make(a, t) { noise(a, t, 1.1, 0.045, 'bandpass', 1400, 2600, 0.7, 0.4); [G3, D4, G4, A4, D5].forEach((f, i) => pluck(a, t + 0.15 + i * 0.15, { f, d: 0.9, v: 0.22 })); pad(a, t + 0.3, { f: G3, d: 1.9, v: 0.32 }); return 2.5; } },
    // nobody dies here: they fall asleep, stop, fold up
    fall: { size: 'mid', gain: 0.92, wet: 0.25, make(a, t, o, p) { tone(a, t, 392 * p, 147 * p, 0.55, 0.18, 'sine', 0.03); tone(a, t + 0.06, 588 * p, 220 * p, 0.45, 0.06, 'triangle', 0.03); noise(a, t + 0.36, 0.2, 0.12, 'lowpass', 600, 250, 0.8, 0.03); return 0.7; } },
    wallHit: { size: 'mid', gain: 0.68, make(a, t) { drum(a, t, { f: 68, d: 0.35, v: 0.45 }); noise(a, t, 0.22, 0.6, 'bandpass', 1000, 500, 0.8, 0.003); return 0.4; } },
    wallFalls: { size: 'large', gain: 0.94, wet: 0.15, make(a, t) { drum(a, t, { f: 58, d: 0.6, v: 0.5 }); grains(a, t + 0.05, 9, 0.085, (x, v, i) => { noise(a, x, 0.15, 0.6 * v, 'bandpass', 1000 - i * 50, 500, 0.9, 0.004); tone(a, x, 190 - i * 9, 90, 0.09, 0.14 * v, 'triangle', 0.003); }); return 1.1; } },
    fightWon: { size: 'large', gain: 0.98, wet: 0.35, make(a, t) { run(pluck, a, t, [D4, G4, A4], 0.13, 0.6, 0.24); [D4, A4, D5, E5].forEach((f, i) => bell(a, t + 0.4 + i * 0.02, { f, d: 1.7, v: 0.14 })); return 2.2; } },
    fightLost: { size: 'large', gain: 0.44, wet: 0.35, make(a, t) { [A4, G4, E4, D4].forEach((f, i) => bow(a, t + i * 0.28, { f, d: 0.95, v: 0.3 })); drum(a, t + 1.05, { f: 73, d: 0.6, v: 0.26 }); return 2.1; } }
  };
  return E;
})();
