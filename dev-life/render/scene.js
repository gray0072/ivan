'use strict';

// Dev Life — render/scene.js: the main scene: the home cut-away with the hero in the room of the current activity,
// the window, the lights, the vignettes when the hero is out, the effects' pop-ups; drawn from a view built from S.
// Owner: session 1 · track B (look frame) (first version); session 2 · track C (scene). Contract: spec/contracts.md ›
// Drawing.
//
// STUB (session 1): the API it will offer —
//   Scene.attach(canvas)            sizes it (devicePixelRatio) and keeps it sized
//   Scene.view(S) → view           the only reader of S: { hourF, date, season, weather, year, homeId, now, hero, others, desk, pc, pops }
//   Scene.frame(S, dtReal)         draws one frame (game.js and the steps files call it)
//   Scene.pick(x, y) → "desk" | "window" | "hero" | null   a tap on the scene

const Scene = {};
