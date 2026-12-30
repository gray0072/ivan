'use strict';

// The letters of endless mail (sim/endless.js). After each landing the pilot takes one of two: a calm one and a daring one.
//   pay       times the usual points        time     times the usual seconds
//   from      not before this letter        env      the sky on this way
//   drones    so many more hunters          chains   times the usual balloons
//   grade     its own pay by the landing (else ENDLESS.grade)
const LETTERS = [
  { id: 'post', title: 'A postcard', text: 'A calm flight. "The sea is wet. Kisses, Aunt Rosa."', pay: 1, time: 1 },
  { id: 'party', title: 'A party invitation', text: 'Balloons all the way, twice as many!', pay: 1, time: 0.95, chains: 2 },
  { id: 'honey', title: 'A jar of honey', text: 'It is heavy: a little more time, a little more pay.', pay: 1.25, time: 1.15, from: 4 },
  { id: 'express', title: 'An express letter', text: 'Double pay, but hurry: far less time.', pay: 2, time: 0.62, dare: true },
  { id: 'glass', title: 'A glass vase', text: 'Great pay for a good landing. A bumpy one, and it is a puzzle.', pay: 1, time: 1, dare: true, grade: { perfect: 3.5, good: 2.5, bumpy: 0.2 } },
  { id: 'secret', title: 'A secret letter', text: 'Double pay. The drones want to read it too!', pay: 2, time: 0.9, dare: true, drones: 3, from: 3 },
  { id: 'storm', title: 'A letter to the storm', text: 'Two and a half times the pay, right through the lightning.', pay: 2.5, time: 0.9, dare: true, env: 'storm', from: 4 }
];
