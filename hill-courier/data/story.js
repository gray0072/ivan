'use strict';

// Hill Courier — the words of the story: Grandpa's first letter, what people say before a delivery, the letters after it, the
// funny line of each failure and the hints of Greta the mechanic. Short and funny, for a child of 10. Every text here is a key
// of the language tables (tools/texts-check.js). A later region adds its deliveries to `before` and `letters` by their number.
// Used by ui/menu.js, ui/scout.js, ui/fail.js, ui/result.js.

const STORY = {
  people: {
    otto: { name: 'Grandpa Otto', role: 'the old postman', color: '#5b86c9' },
    greta: { name: 'Greta', role: 'the mechanic', color: '#e07b39' },
    skydrop: { name: 'SkyDrop', role: 'the courier drone', color: '#3fa7e0' },
    berta: { name: 'Berta', role: 'the baker of Button', color: '#e58bb0' },
    pip: { name: 'Mr. Pip', role: 'the judge of the melon fair', color: '#4fae4a' },
    twins: { name: 'Tim and Tam', role: 'the twins from Bumpton', color: '#c08a3e' },
    agatha: { name: 'Granny Agatha', role: 'lives on the steep hill', color: '#8e63c9' },
    bruno: { name: 'Bruno', role: 'the keeper of the old bridge', color: '#8a6b4d' }
  },

  intro: {
    who: 'otto',
    lines: ['Hello, my dear courier!',
      'Last night a piece of the mountain came down and sat on our road. Now the villages have no post, no jam and nobody to complain to.',
      'My old pickup is in the shed. It starts at the second kick. Sometimes it kicks back.',
      'Take it and open the post again!']
  },

  // the line on the scouting screen, by the delivery's number
  before: {
    1: { who: 'otto', text: 'Three weeks without letters in Button! Press the right pedal and think of something nice.' },
    2: { who: 'greta', text: 'Melons like to roll. They never come back by themselves.' },
    3: { who: 'skydrop', text: 'BEEP! I fly over the humps. My parcels fly too. Separately.' },
    4: { who: 'agatha', text: 'My hill is steep, dear. The last postman rolled down and became a baker.' },
    5: { who: 'bruno', text: 'The bridge is strong! Just do not stop on it. And do not breathe on it.' }
  },

  letters: {
    1: { who: 'berta', lines: ['Dear courier!',
      'Three weeks without a letter! I was so bored that I wrote to my oven. It never answered. How rude!',
      'Your crates are here, and one of them is even the right way up. I put the kettle on for you, but you had already gone. You are fast!'] },
    2: { who: 'pip', lines: ['Dear courier!',
      'The melons came to the fair. One has a dent that looks just like our mayor.',
      'It won the first prize. The mayor came second. He is very happy: last year he came third.'] },
    3: { who: 'twins', lines: ['Dear post!',
      'In Bumpton we do not walk, we bounce. And the ceilings are low. That is why we ordered three crates of soft hats.',
      'Today nobody said "ouch". It was so quiet that we got scared.'] },
    4: { who: 'agatha', lines: ['My dear!',
      'You carried a whole anvil up to me! At last I can crack my own biscuits. I baked them in spring.',
      'Come and have some. Bring a friend with strong teeth.'] },
    5: { who: 'bruno', lines: ['Dear courier!',
      'First I saw you. Then I saw the cake. Then I did not see the bridge any more.',
      'We ate the cake at once, so that nothing else could happen to it. The bridge says sorry.'] }
  },

  // how a failure is told: a joke first, then the plain cause. The keys are the causes of sim/ (Sim.fail).
  fails: {
    // not from the sim: the player pressed the wrong pedal at the start (Flow.failed)
    wrongWay: { title: 'The post is over there!', text: 'That was backwards. The road goes to the right.' },
    tipBack: { title: 'Wheels up!', text: 'The machine tipped over backwards.' },
    tipFront: { title: 'Nose first!', text: 'The machine tipped over forwards.' },
    belly: { title: 'Like a turtle on a rock', text: 'It hangs on its belly, the wheels turn in the air.' },
    energy: { title: 'All gone!', text: 'No energy is left.' },
    mud: { title: 'The mud says: mine!', text: 'The machine is stuck in the mud.' },
    snow: { title: 'A very big snowman', text: 'The machine is stuck in the snow.' },
    sand: { title: 'A sandcastle with wheels', text: 'The machine is stuck in the sand.' },
    grip: { title: 'The wheels dance', text: 'The wheels spin, the machine stays.' },
    weak: { title: 'Uff!', text: 'The engine is too weak for this place.' },
    roof: { title: 'Bonk!', text: 'The machine is too tall to go under.' },
    bridge: { title: 'Crack!', text: 'The machine went down with the bridge.' },
    fell: { title: 'Aaaaa!', text: 'The machine fell into the gap.' },
    cargo: { title: 'The cargo went for a walk', text: 'Too much cargo is lost.' },
    // not from the sim: a cargo failure with every piece still in the bed (Flow.failed)
    cargoBroken: { title: 'All there. In pieces.', text: 'The cargo is ruined.' },
    trench: { title: 'Parked in a ditch', text: 'Both wheels are down in the trench.' },
    wall: { title: 'Hello, wall!', text: 'These wheels do not climb a wall.' },
    jump: { title: 'Almost a bird!', text: 'The jump was too short.' },
    event: { title: 'Too late!', text: 'It caught up with you.' },
    drown: { title: 'Glug!', text: 'The machine went under water.' },
    burn: { title: 'Well done. Too well done!', text: 'The machine got too hot.' }
  },

  // Greta's hints: the first whose test fits the build is said. A word, never the answer.
  hints: {
    // the machine turned over in the air: that is the pedals, not the shape. Said once at any level (Flow.failed)
    air: [{ when: () => true, text: 'The pedals work in the air too: the gas lifts the nose, the brake drops it. Let go of the gas when you fly!' }],
    airFront: [{ when: () => true, text: 'The pedals work in the air too: the brake drops the nose, a little gas lifts it again.' }],
    wrongWay: [{ when: () => true, text: 'The green pedal drives, the red one brakes and goes back.' }],
    tipBack: [
      { when: (b) => b.engineAt === 'rear', text: 'The nose is as light as a feather. Could something heavy move forward?' },
      { when: (b) => b.engineHigh || b.energyHigh, text: 'Something heavy sits very high. Maybe lower?' },
      { when: (b) => b.length <= 2, text: 'A short dog likes to stand on its hind legs. A long dog does not.' },
      { when: (b) => b.clearance >= 2, text: 'High up there is a fine view. But on a steep hill? Maybe lower?' },
      { when: () => true, text: 'A little less gas at the steepest place helps too.' }
    ],
    tipFront: [
      { when: (b) => b.engineAt === 'front' && b.energyAt === 'front', text: 'Everything heavy sits in the nose. Maybe not everything?' },
      { when: (b) => b.length <= 1, text: 'It is so short that it turns somersaults. Maybe longer?' },
      { when: () => true, text: 'The brake pushes the nose down. Let go of it before the machine kneels.' }
    ],
    belly: [
      { when: (b) => b.length >= 3 && b.clearance <= 2, text: 'A long belly likes to lie down on humps. Maybe shorter? Or higher?' },
      { when: (b) => b.clearance <= 2, text: 'The belly scratches the hill. Maybe higher?' },
      { when: () => true, text: 'So high, and still it sat down! Maybe shorter?' }
    ],
    energy: [
      { when: (b) => b.energy === 'tankS' || b.energy === 'batLight', text: 'That was a very small lunch for such a long road.' },
      { when: () => true, text: 'You can roll downhill without gas. It is free!' }
    ],
    mud: [
      { when: (b) => b.gear === 'fast', text: 'Thin wheels in mud are like a spoon in porridge.' },
      { when: (b) => b.gear !== 'tracks', text: 'Mud swallows what is heavy and narrow.' },
      { when: () => true, text: 'Too heavy even so. What can stay at home?' }
    ],
    snow: [{ when: () => true, text: 'Snow carries what is wide and light. Ask any hare.' }],
    sand: [{ when: () => true, text: 'Do not stop in the sand. Whoever stops is planted.' }],
    grip: [
      { when: (b) => b.engineAt === 'front' && b.energyAt === 'front', text: 'All the weight is on one end. The other wheels only tickle the road.' },
      { when: () => true, text: 'Less gas, more grip. Strange, but true.' }
    ],
    weak: [
      { when: (b) => b.wheelF >= 3 || b.wheelR >= 3, text: 'Big wheels are fast, but hard to turn. Maybe smaller?' },
      { when: () => true, text: 'Too much luggage for this engine. Maybe lighter?' }
    ],
    roof: [{ when: () => true, text: 'You can duck. Can your machine? Maybe lower?' }],
    bridge: [{ when: () => true, text: 'The bridge has counted your kilograms. Maybe lighter? Or faster?' }],
    fell: [{ when: () => true, text: 'A run-up is half of the jump.' }],
    cargo: [
      { when: (b) => b.bed < 2, text: 'Your bed is like a plate. Some things would rather have a bowl.' },
      { when: () => true, text: 'The cargo flies when the machine flies. Softer over the top!' }
    ],
    cargoBroken: [
      { when: (b) => b.bed < 1, text: 'Your bed is like a plate. Some things would rather have a bowl.' },
      { when: () => true, text: 'Some cargo wants to be carried like a sleeping cat. Slower over the bumps!' }
    ],
    trench: [
      { when: (b) => b.wheelF <= 2 && b.wheelR <= 2, text: 'Small feet fall into small holes.' },
      { when: () => true, text: 'A long dog steps over the ditch. A short one takes a bath.' }
    ],
    wall: [{ when: () => true, text: 'A fly can do it. What does a fly have on its feet? Or go back and take the other way.' }],
    jump: [
      { when: (b) => b.clearance <= 1, text: 'A run-up is half of the jump. And low machines find a door under it.' },
      { when: () => true, text: 'A run-up is half of the jump.' }
    ],
    event: [{ when: () => true, text: 'Do not look back! Every kilogram less is a step faster.' }],
    drown: [{ when: () => true, text: 'High feet stay dry.' }],
    burn: [{ when: () => true, text: 'Let it catch its breath: off the gas for a moment.' }]
  },

  // the first machine tips, one at a time, in the garage (ui/garage.js)
  tips: {
    shape: 'Pull the white handles. The shape costs nothing, so try everything!',
    parts: 'A new part! It waits in the square with the red dot.'
  }
};
