'use strict';

// ============================================================
// Aeropilot — the 15 golden feathers of free flight: where each
// hangs (over: metres above the ground or the sea there; the
// landmarks are in data/world.js), its name for the list, and
// the riddle Nils tells on the radio. The order is the index
// saved in Progress.data.feathers: add new ones at the end.
// tools/endless-check.js checks that each can be reached.
// ============================================================

const FEATHERS = [
  { x: -930, z: -300, over: 92, name: 'The lighthouse', riddle: 'A feather sits on the tallest lamp of Harbour, out in the waves.' },
  { x: -2795, z: 85, over: 46, name: 'Between the windmills', riddle: 'Two big windmills on our hill guard a feather between them. Mind the wings!' },
  { x: 1130, z: 1880, over: 30, name: 'The arch of Palm Bay', riddle: 'North-east of Palm Bay the rock has a window. Fly through it!' },
  { x: 470, z: 2960, over: 72, name: 'The old pyramid', riddle: 'Somebody built stairs to nowhere in the palms. The feather is at the top.' },
  { x: 3150, z: 500, over: 45, name: 'Inside the crater', riddle: 'It is warm there, and round, and it smokes. Look down inside, not above!' },
  { x: -314, z: -2783, over: 38, name: 'The west canyon', riddle: 'The canyon of Frost Cape hides a feather behind its first bend from the west. Fly low!' },
  { x: 536, z: -3183, over: 38, name: 'The east canyon', riddle: 'There is a feather at the east end of the canyon of Frost Cape too. Fly low!' },
  { x: 1270, z: -1050, over: 34, name: 'The lonely arch', riddle: 'An arch stands all alone in the sea between Harbour and Frost Cape. Fly through!' },
  { x: -140, z: -3240, over: 108, name: 'The ice castle', riddle: 'The ice castle has no king, but a feather over its towers.' },
  { x: -790, z: -15, over: 20, name: 'Between the piers', riddle: 'Harbour has two piers. Fly between them, so low that your wheels get wet.' },
  { x: -500, z: -380, over: 88, name: 'The big wheel', riddle: 'Harbour has a wheel that turns all day and gets nowhere. Look above it.' },
  { x: 1540, z: 2830, over: 40, name: 'The old wreck', riddle: 'A ship sleeps on the rocks east of Palm Bay. Something golden sits on its mast.' },
  { x: 250, z: -1960, over: 44, name: 'The hat of the snowman', riddle: 'Somebody very big and very cold watches the runway of Frost Cape. Nice hat!' },
  { x: -2010, z: 330, over: 64, name: 'My radio mast', riddle: 'A feather hangs over MY roof! Above my radio mast, on Windmill Isle. Wave to me!' },
  { x: -1300, z: 900, over: 740, name: 'The top of the sky', riddle: 'One hangs as high as the Swift can climb, between Windmill Isle and Harbour.' }
];
