'use strict';

// Starglass — the spells (SPELLS) of the first two steps (spec/world.md › Spells); steps 3 and 4 come later. Strength of a spell =
// base + per × Focus, more with the skill of its school, never above `most`. `on` = whom it is aimed at in a battle; `map` = a spell of
// the adventure map, not in the battle's book. What a spell does: sim/spells/<school>.js, on the map sim/spells/mapspells.js; how it
// looks: render/spellfx.js. Used by the castle's spell tower (level = the tower's step), shrines, the books of battle and hero.

const SCHOOLS = {
  light: { name: 'Light', skill: 'lenscraft', phase: null, colour: '#ffc76b' },
  frost: { name: 'Frost', skill: 'frostcraft', phase: 'dawn', colour: '#a9dcf2' },
  gears: { name: 'Gears', skill: 'gearcraft', phase: null, colour: '#d99a5b' },
  echo:  { name: 'Echo',  skill: 'echocraft', phase: 'eclipse', colour: '#b49be6' }
};
const SPELLS = {
  // Light
  kindle:   { id: 'kindle', name: 'Kindle', school: 'light', level: 1, glow: 5, on: 'enemy', base: 12, per: 8, text: 'A lamp bursts over a stack: {n} damage.' },
  mend:     { id: 'mend', name: 'Mend', school: 'light', level: 1, glow: 6, on: 'friend', base: 16, per: 9, text: 'Mends {n} health and wakes the fallen of a stack.' },
  lensWard: { id: 'lensWard', name: 'Lens Ward', school: 'light', level: 1, glow: 5, on: 'friend', base: 14, per: 8, rounds: 3, text: 'A shell of light takes the next {n} damage.' },
  guidingLamp: { id: 'guidingLamp', name: 'Guiding Lamp', school: 'light', level: 1, glow: 6, map: true, base: 5, per: 0.5, most: 12, text: 'On the map: a lamp floats out and shows the land {n} tiles round.' },
  beacon:   { id: 'beacon', name: 'Beacon', school: 'light', level: 2, glow: 12, map: true, base: 1, per: 0, text: 'On the map: the hero stands in the nearest castle of yours at once. The oil of the day is used up.' },
  // Frost
  rime:     { id: 'rime', name: 'Rime', school: 'frost', level: 1, glow: 4, on: 'enemy', base: 2, per: 0.25, rounds: 2, text: 'The stack is {n} slower for {rounds} rounds.' },
  icicle:   { id: 'icicle', name: 'Icicle', school: 'frost', level: 1, glow: 5, on: 'enemy', base: 10, per: 6.5, text: '{n} damage, half as much again to a stack that is slowed.' },
  glacierShield: { id: 'glacierShield', name: 'Glacier Shield', school: 'frost', level: 2, glow: 6, on: 'friend', base: 16, per: 2.5, most: 45, rounds: 3, text: 'For {rounds} rounds the stack takes {n} % less damage, but goes 1 hex less.' },
  blackIce: { id: 'blackIce', name: 'Black Ice', school: 'frost', level: 2, glow: 5, on: 'enemy', base: 1.4, per: 0.35, most: 4, text: 'The ground turns to glass: the stack slides {n} hexes back.' },
  // Gears
  windUp:   { id: 'windUp', name: 'Wind Up', school: 'gears', level: 1, glow: 4, on: 'friend', base: 2, per: 0.25, rounds: 2, text: 'The stack is {n} faster for {rounds} rounds.' },
  loosenBolts: { id: 'loosenBolts', name: 'Loosen Bolts', school: 'gears', level: 1, glow: 4, on: 'enemy', base: 2, per: 0.5, rounds: 3, text: 'The stack has {n} less defence for {rounds} rounds.' },
  overwind: { id: 'overwind', name: 'Overwind', school: 'gears', level: 2, glow: 6, on: 'friend', base: 4, per: 0.8, rounds: 2, text: 'The stack has {n} more attack and half as much less defence for {rounds} rounds.' },
  grapple:  { id: 'grapple', name: 'Grapple', school: 'gears', level: 2, glow: 5, on: 'enemy', base: 2, per: 0.4, most: 5, text: 'A hook on a chain pulls the stack up to {n} hexes towards your side.' },
  // Echo
  whisper:  { id: 'whisper', name: 'Whisper', school: 'echo', level: 1, glow: 4, on: 'enemy', base: 2, per: 0.1, rounds: 3, text: 'The stack loses {n} spirit for {rounds} rounds.' },
  mirrorWound: { id: 'mirrorWound', name: 'Mirror Wound', school: 'echo', level: 1, glow: 5, on: 'friend', base: 16, per: 3, most: 50, rounds: 2, text: 'For {rounds} rounds whoever hurts the stack takes {n} % of it back.' },
  hush:     { id: 'hush', name: 'Hush', school: 'echo', level: 2, glow: 6, on: 'enemy', base: 1, per: 0, text: 'The enemy hero casts nothing until the end of the next round.' },
  sleep:    { id: 'sleep', name: 'Sleep', school: 'echo', level: 2, glow: 7, on: 'enemy', base: 70, per: 45, text: 'A stack of up to {n} health in all sleeps through its next turn. The blow that wakes it gets no answer.' }
};
