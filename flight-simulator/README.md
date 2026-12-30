<div align="center">

<img src="icon.svg" alt="" width="96" height="96">

# Aeropilot

[![Play online](https://img.shields.io/badge/▶_Play_online-gray0072.github.io%2Fivan%2Fflight--simulator-1b4f8a?style=for-the-badge)](https://gray0072.github.io/ivan/flight-simulator/)

*[Читать на русском](README_RU.md) · [Läs på svenska](README_SV.md)*

<a href="https://gray0072.github.io/ivan/flight-simulator/"><img src="docs/showcase.gif" alt="Aeropilot in motion: from the first letter to the great storm" width="800"></a>

</div>

You are the new pilot of the **Seagull Post**, a tiny air-mail company on the five Wind Islands, with one yellow plane, the Swift. Then Baron Puff fills the sky with his balloons, all of them with his face on. A first-person flying adventure in the browser, for children from about 8 and for adults who have ten good minutes.

## How to run

Open [index.html](index.html) in a browser: no build step, no server. It can be installed on a phone and works offline.

## Controls

| | Keyboard | Phone, tablet |
|---|---|---|
| Turn, climb, descend | arrows or W A S D | a thumb anywhere in the left half |
| Fire | hold Space or Ctrl | hold the right half |
| Boost | hold Shift | the button with the arrows |
| Drop, pour | E or Enter | the button that appears when it is needed |
| Cockpit or view from behind | C | in the pause |
| Pause | Esc or P | the pause button |

The Swift levels herself when you let go, and slows down by herself before a runway.

## The game

- **Story: 12 missions, each with a new thing to do.** Rings and a first landing, balloon pictures, parcels for the farms and for a moving ferry, a race through a snow canyon, a fire to put out with sea water, drones that steal the mail, a night between searchlights, boats lost in the fog, a volcano, a school in a slow balloon, a 300-metre airship and a great storm.
- **Up to three stars** for a mission: one for finishing it and one for each of its two goals.
- **Endless mail:** airfield to airfield against the clock. After every landing you choose the next letter: a calm one, or a daring one that pays more. The record is kept for each difficulty.
- **Mail of the day:** every day a new route, the same for everybody. Three letters, and a new stamp is in your album.
- **Free flight:** no clock and no enemies, but 15 golden feathers and a riddle for each.
- **The workshop:** coins buy a better engine, boost tank, guns, armour and aim, and new paint.

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Hearts | 6 | 4 | 3 |
| Help with landing and low flying | full | some | none |
| Help with aiming | wide | normal | narrow |
| Time limits | longer | normal | shorter |
| Drones | fewer, slower to fire | normal | more, faster to fire |
| After a crash | goes on from the last checkpoint, any number of times | the same, twice | the mission starts again |

## Settings

English, Russian or Swedish (the flags on the start screen), sound on or off, the difficulty: all are remembered on this device, like your stars and coins.

## Tech stack

Plain HTML, CSS and JavaScript, no build step. The islands are drawn with [three.js](https://threejs.org/) (included), all sounds and music are made in the browser with the Web Audio API.
