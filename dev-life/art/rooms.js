'use strict';

// Dev Life — art/rooms.js: the homes in a side cut-away: their layout in metres (rooms, the window, the spots where
// each activity happens) and their drawing. Owner: session 1 · track B (look frame) (the dorm); session 2 · track C
// (scene) (dorm, shared flat); session 4 · track D (art: homes and family) (the other homes). Contract:
// spec/contracts.md › Drawing.
//
// STUB (session 1): the API it will offer —
//   RoomsArt.layout(homeId) → { w, h, rooms: [{ id, kind, x, y, w, h }], window: { room, x, y, w, h }, spots: { act: { room, x, y, pose } } }
//   RoomsArt.draw(ctx, layout, cam, light)   cam = { x, y, scale } (px per metre); light = Palette.at(…)

const RoomsArt = {};
