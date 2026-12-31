'use strict';

// Vesper Drive — the hints, each shown once, at the moment it matters (the comment says when to ask). Story.hint(save, name, { input, t }).
// Where a control is named there are three texts: keys = keyboard, pad = gamepad, touch. One idea each. Translations: data/texts-story.js.

const HINTS = {
  start: {   // the player has the wheel for the first time
    keys: 'W or the up arrow is gas, A and D steer.',
    pad: 'The right trigger is gas, the left stick steers.',
    touch: 'Put your left thumb down and move it to steer. The car gives gas by itself.',
  },
  corner: {   // a sharp bend is 80 m ahead for the first time
    keys: 'Brake with S before the corner, let go, then turn.',
    pad: 'Brake with the left trigger before the corner, let go, then turn.',
    touch: 'Press the brake button before the corner, let go, then turn.',
  },
  slide: {   // the first slide, or the first tight corner on a wide road
    keys: 'A short tap on Space starts a slide. Hold it with gas and steer where you want to go.',
    pad: 'A short tap on B starts a slide. Hold it with gas and steer where you want to go.',
    touch: 'A short tap on the handbrake button starts a slide. Steer where you want to go.',
  },
  nitro: {   // a straight of 150 m with a full bottle
    keys: 'A straight! Hold Shift for nitro.',
    pad: 'A straight! Hold A for nitro.',
    touch: 'A straight! Hold the right half of the screen for nitro.',
  },
  nitroEmpty: 'The nitro fills up by itself, and faster in a slide or in the air.',   // the bottle is empty for the first time
  wall: 'A wall takes more speed than the brake. Go in slower and you come out faster.',   // the first hard knock
  rewind: {   // the second hard knock in a race, when a rewind is left
    keys: 'Press R to go back a few seconds.',
    pad: 'Press up on the D-pad to go back a few seconds.',
    touch: 'Tap the rewind button to go back a few seconds.',
  },
  wet: 'Wet road: less grip. Brake earlier and turn more softly.',   // the road is wet for the first time
  cobble: 'Cobbles are slippery. Finish braking before you turn.',   // the first corner on cobbles
  gravel: 'On gravel everything takes longer. Small moves, early brakes.',   // the first time on gravel or dirt
  jump: 'Go up the jump straight and leave the wheel alone until you land.',   // a jump is 60 m ahead for the first time
  locked: 'This is still closed. The card says what is missing and where to get it.',   // the first card that is still closed
  lamp: 'You drive faster than your lamps reach. The garage sells better ones.',   // fast in the dark with lamps of level 0 or 1
  tide: 'The water is coming. Leave the Low Road by the nearest end.',   // the player is on the Low Road and it closes soon
  tideShut: 'The Low Road is under water. The map shows when it is dry.',   // at the gate of the Low Road under water
  drag: {   // the start of the first drag race
    keys: 'You change the gears yourself: E is up. Press it just before the needle reaches the red.',
    pad: 'You change the gears yourself: RB is up. Press it just before the needle reaches the red.',
    touch: 'You change the gears yourself: tap the gear button just before the needle reaches the red.',
  },
  drift: 'Slide, and begin the next slide at once: the points count double, then triple. A wall takes them away.',   // the start of the first drift race
  trial: 'No rivals, only the clock. Drive one clean lap first, then a fast one.',   // the start of the first time trial
  chase: 'Stay close to the car in front. You do not have to pass it.',   // the start of the first chase
  duel: 'Get 300 metres ahead and you have won. Small streets help.',   // the start of the first duel
  draft: 'Close behind a car the air is calm and you gain speed. Then move out and pass.',   // close behind a car on a straight for the first time
  traffic: 'By day the streets are full. Look two cars ahead, the gap is there.',   // the first drive by day
  place: {   // standing at a place for the first time
    keys: 'Press Enter to open what is here.',
    pad: 'Press X to open what is here.',
    touch: 'Tap the sign on the screen to open what is here.',
  },
  map: {   // after the first race, or lost for a minute
    keys: 'M opens the map: races, shops, jobs and the time of the tide.',
    pad: 'The View button opens the map: races, shops, jobs and the time of the tide.',
    touch: 'Tap the small map to open the big one: races, shops, jobs and the time of the tide.',
  },
  garage: 'One part is marked: it gives your car the most for its price.',   // the first time in the garage with money
  lost: 'A lost race pays too, and the next rivals are a little slower.',   // the first race that is not won
  night: 'At night races pay half as much again. By day there are jobs and hidden things.',   // the first night in the open city
  find: 'Something of Viggo\'s is close. Read its riddle on the map and look off the road.',   // within 150 m of a hidden thing that may be found now
  call: 'A rival wants to race you. A race they ask for pays more.',   // a rival asks for a race for the first time
  route: 'Draw your own route on the map. Win on it three times and the street gets your name.',   // the first own route is possible
};
const HINT_IDS = Object.keys(HINTS);
