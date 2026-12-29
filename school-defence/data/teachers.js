'use strict';

// School Defence — the teachers and their abilities (spec/contracts.md › Data, SPEC › Teachers). sim/teachers.js reads
// them through teacherStats(id): the numbers of a bought upgrade (up1, up2) are laid over the teacher's own.
//   cd: cooldown, s   r: cells around the place   last: s it works   lane: the ability takes a whole lane
const TEACHERS = {
  chemistry: { id: 'chemistry', name: 'Chemistry teacher', ability: 'Sticky solution', desc: 'A sticky puddle: zombies in it walk very slowly. Please do not taste it.',
    opens: 4, cd: 30, r: 1.5, last: 10, slow: 0.4,
    up1: { name: 'Big flask', desc: 'The puddle is wider.', stars: 2, r: 2 },
    up2: { name: 'Quick reaction', desc: 'The next flask is ready sooner.', stars: 3, cd: 22.5 } },
  craft: { id: 'craft', name: 'Craft teacher', ability: 'Quick repair', desc: 'Pick a lane: its barricade and every post in it are whole again. Two nails are always left over.',
    opens: 8, cd: 45, r: 0, lane: true, beside: 0,
    up1: { name: 'Helping hands', desc: 'Repairs half of the damage in the two lanes beside it too.', stars: 2, beside: 0.5 },
    up2: { name: 'Tool belt', desc: 'The next repair is ready sooner.', stars: 3, cd: 33.75 } },
  pe: { id: 'pe', name: 'PE teacher', ability: 'Burst ball', desc: 'A ball pumped too hard bursts with a bang: hits and stuns a pack. Then everybody does ten squats.',
    opens: 11, cd: 35, r: 1.5, damage: 120, stun: 3,
    up1: { name: 'Louder bang', desc: 'The stun is longer.', stars: 2, stun: 4.5 },
    up2: { name: 'Better pump', desc: 'The next ball is ready sooner.', stars: 3, cd: 26.25 } },
  cook: { id: 'cook', name: 'Cook', ability: 'Soup pot', desc: 'Zombies near the pot in three lanes come to eat and forget the school. Bosses do not care: they have tried this soup before.',
    opens: 15, cd: 45, r: 3, last: 6, sides: 1,
    up1: { name: 'Second helping', desc: 'They eat for longer.', stars: 2, last: 9 },
    up2: { name: 'Fast kitchen', desc: 'The next pot is ready sooner.', stars: 3, cd: 33.75 } },
  physics: { id: 'physics', name: 'Physics teacher', ability: 'Power surge', desc: 'The posts around the place work twice as fast for a while. The electricity bill comes later.',
    opens: 21, cd: 45, r: 1.5, last: 10, haste: 2,
    up1: { name: 'Spare battery', desc: 'The surge is longer.', stars: 2, last: 12 },
    up2: { name: 'Fast charge', desc: 'The next surge is ready sooner.', stars: 3, cd: 33.75 } },
  head: { id: 'head', name: 'Head teacher', ability: 'School bell', desc: 'Every zombie on the field covers its ears, stumbles and steps back. Nobody is ever ready for the bell.',
    opens: 26, cd: 90, r: 9, stumble: 3, push: 1,
    up1: { name: 'Big bell', desc: 'Zombies step back twice as far.', stars: 2, push: 2 },
    up2: { name: 'Short break', desc: 'The next bell is ready sooner.', stars: 3, cd: 67.5 } }
};
const TEACHER_IDS = Object.keys(TEACHERS);
