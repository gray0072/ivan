'use strict';

// Dev Life — art/hero.js: the hero puppet drawn in Canvas 2D: head, hair, body, arms, legs; poses with tweening; age,
// weight, glasses, clothes by era and occasion. Owner: session 1 · track B (look frame); aging and clothes: session 4
// · track D (art: homes and family). Contract: spec/contracts.md › Drawing.
//
// STUB (session 1): the API it will offer —
//   HeroArt.draw(ctx, x, y, scale, p)   feet at (x, y), scale = px per metre (the hero ≈ heightCm / 100 m tall)
//   p = { pose, t, facing: 1 | -1, age, heightCm, weightKg, look: { body, skin, hair, hairColor, eyes, beard }, glasses, clothes, mood }
//   HeroArt.params(S, pose) → p          from the state; poses: sleep, desk, read, walk, stand, sit, run, eat, play, cheer, phone

const HeroArt = {};
