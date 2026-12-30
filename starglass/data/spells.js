'use strict';

// Starglass — the spells (SPELLS): the first six; session 2 adds the rest (spec/world.md › Spells). Strength of a spell =
// base + per × Focus, more with the skill of its school. `on` = whom it is aimed at. Used by sim/battle.js and the book.

const SCHOOLS = {
  light: { name: 'Light', skill: 'lenscraft', phase: null, colour: '#ffc76b' },
  frost: { name: 'Frost', skill: 'frostcraft', phase: 'dawn', colour: '#a9dcf2' },
  gears: { name: 'Gears', skill: 'gearcraft', phase: null, colour: '#d99a5b' },
  echo:  { name: 'Echo',  skill: 'echocraft', phase: 'eclipse', colour: '#b49be6' }
};
const SPELLS = {
  kindle:   { id: 'kindle', name: 'Kindle', school: 'light', level: 1, glow: 5, on: 'enemy', base: 12, per: 8, text: 'A lamp bursts over a stack: {n} damage.' },
  mend:     { id: 'mend', name: 'Mend', school: 'light', level: 1, glow: 6, on: 'friend', base: 16, per: 9, text: 'Mends {n} health and wakes the fallen of a stack.' },
  lensWard: { id: 'lensWard', name: 'Lens Ward', school: 'light', level: 1, glow: 5, on: 'friend', base: 14, per: 8, rounds: 3, text: 'A shell of light takes the next {n} damage.' },
  rime:     { id: 'rime', name: 'Rime', school: 'frost', level: 1, glow: 4, on: 'enemy', base: 2, per: 0.25, rounds: 2, text: 'The stack is {n} slower for {rounds} rounds.' },
  windUp:   { id: 'windUp', name: 'Wind Up', school: 'gears', level: 1, glow: 4, on: 'friend', base: 2, per: 0.25, rounds: 2, text: 'The stack is {n} faster for {rounds} rounds.' },
  whisper:  { id: 'whisper', name: 'Whisper', school: 'echo', level: 1, glow: 4, on: 'enemy', base: 2, per: 0.1, rounds: 3, text: 'The stack loses {n} spirit for {rounds} rounds.' }
};
