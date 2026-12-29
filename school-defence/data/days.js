'use strict';

// School Defence — the 30 days (spec/contracts.md › Data, SPEC › The 30 days): lanes, weather, starting parts, cells where
// nothing is built, what opens, the radio's news, and the waves written by hand. Checked by tools/day-bot.js.
//   waves: a list of waves, each a list of groups. waveGroup(kind, n, lanes, at, gap): n zombies in turn over the lanes
//   (or 'any': spread over all open lanes), the first `at` seconds after the wave's start, then one every `gap` seconds
//   boxes: day 7, the cards on the belt (a shuffled bag)   prebuilt: [kind, lane, col, level] standing from the start
//   breakTime, waveBonus: instead of WAVE_BREAK, WAVE_BONUS   drops: the parts zombies drop, times this   lanterns: free lanterns of day 21
// Days 15–30 have their waves empty: session 2b writes them.
const waveGroup = (kind, n, lanes, at, gap) => ({ kind, n, lanes, at, gap });
const WEATHER = {
  CLEAR: { rain: false, night: false }, RAIN: { rain: true, night: false },
  NIGHT: { rain: false, night: true }, NIGHT_RAIN: { rain: true, night: true }
};

const DAYS = {
  1: {
    day: 1, name: 'Monday morning', story: 'Good news: lessons are cancelled. Bad news: zombies. They are slow today, so throw stones and build, {name}!',
    weather: WEATHER.CLEAR, lanes: [2], parts: 100, blocked: [], opens: ['stone', 'chalk'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 3, 'any', 1, 6.5)],
      [waveGroup('walker', 5, 'any', 1, 4.5)],
      [waveGroup('walker', 4, 'any', 1, 4), waveGroup('walker', 6, 'any', 18, 1.8)]
    ]
  },
  2: {
    day: 2, name: 'Hold the doors', story: 'The zombies have found two more paths. A broken barricade can be repaired. The insurance does not cover zombies, we asked.',
    weather: WEATHER.CLEAR, lanes: [1, 2, 3], parts: 140, blocked: [], opens: ['repair', 'level2'], reward: 'upgrades', special: null, boss: null,
    waves: [
      [waveGroup('walker', 7, 'any', 1, 4.3)],
      [waveGroup('walker', 9, 'any', 1, 3.1), waveGroup('walker', 4, [1], 24, 1.8)],
      [waveGroup('walker', 10, 'any', 1, 2.7), waveGroup('walker', 6, [3], 16, 1.3), waveGroup('walker', 7, [1, 2], 28, 1.2)]
    ]
  },
  3: {
    day: 3, name: 'Late for school', story: 'These zombies were always late for school, and today they run, right past your posts. A wall of desks stops anybody who is in a hurry.',
    weather: WEATHER.CLEAR, lanes: [1, 2, 3], parts: 140, blocked: [[1, 5, 'bench']], opens: ['desk'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 10, 'any', 1, 3.2)],
      [waveGroup('runner', 5, 'any', 1, 4.8), waveGroup('walker', 12, 'any', 4, 2.2)],
      [waveGroup('walker', 12, 'any', 1, 2.4), waveGroup('runner', 6, [1], 14, 1.3), waveGroup('walker', 5, [3], 22, 1.3)],
      [waveGroup('walker', 16, 'any', 1, 1.9), waveGroup('runner', 8, [2], 16, 0.8), waveGroup('runner', 8, [1, 3], 26, 0.8)]
    ]
  },
  4: {
    day: 4, name: 'The whole yard', story: 'They come along all five paths today. At last the chemistry teacher may use the sticky solution: nobody else ever wanted it.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 220, blocked: [[0, 4, 'bench'], [4, 4, 'bench']], opens: ['chemistry'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 13, 'any', 1, 2.5)],
      [waveGroup('walker', 13, 'any', 1, 2.3), waveGroup('walker', 8, [0], 12, 1.2), waveGroup('runner', 8, 'any', 20, 1.5)],
      [waveGroup('walker', 9, [1, 2], 1, 1.4), waveGroup('walker', 10, [4], 14, 1.3), waveGroup('runner', 10, [2, 3], 26, 1)],
      [waveGroup('walker', 18, 'any', 1, 1.6), waveGroup('walker', 9, [1], 14, 0.9), waveGroup('runner', 10, 'any', 18, 1.3), waveGroup('walker', 10, [3, 4], 28, 0.7)]
    ]
  },
  5: {
    day: 5, name: 'The Strongman', story: 'The circus is missing its Strongman, and he is on his way to you with his dumbbells. All the fire into his lane, and a stone when he lifts one!',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 240, blocked: [[2, 6, 'sandpit']], opens: [], reward: 'balloon', special: null, boss: 'strongman',
    waves: [
      [waveGroup('walker', 18, 'any', 1, 1.7)],
      [waveGroup('runner', 14, 'any', 1, 1.7), waveGroup('walker', 12, 'any', 6, 1.9), waveGroup('walker', 9, [4], 22, 0.9)],
      [waveGroup('walker', 21, 'any', 1, 1.5), waveGroup('runner', 11, [0], 12, 0.7), waveGroup('walker', 9, [3], 20, 0.9)],
      [waveGroup('strongman', 1, [1, 2, 3], 2, 0), waveGroup('walker', 23, 'any', 5, 1.6), waveGroup('runner', 9, [4], 18, 0.8), waveGroup('runner', 9, [0], 32, 0.8)]
    ]
  },
  6: {
    day: 6, name: 'Buckets', story: 'The hardware shop had a sale on buckets, and the zombies wear them. Chalk does only half to a bucket. A water balloon does not mind.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 270, blocked: [[0, 6, 'sandpit'], [3, 3, 'bench']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 12, 'any', 1, 2.6)],
      [waveGroup('bucket', 5, 'any', 1, 5), waveGroup('walker', 11, 'any', 4, 2.4)],
      [waveGroup('runner', 6, [2], 1, 1.4), waveGroup('bucket', 6, 'any', 8, 3.4), waveGroup('walker', 7, [4], 20, 1.5)],
      [waveGroup('walker', 11, [0, 1], 1, 1.5), waveGroup('bucket', 6, [3, 4], 10, 2.3), waveGroup('runner', 7, [2], 26, 1.1)],
      [waveGroup('bucket', 6, 'any', 1, 4), waveGroup('walker', 13, 'any', 4, 2.2), waveGroup('bucket', 5, [1], 18, 1.6), waveGroup('runner', 8, [3, 4], 28, 1)]
    ]
  },
  7: {
    day: 7, name: 'Delivery day', story: 'Your parents throw boxes over the fence, so building is free today. Take what comes. One box is only warm socks, sorry.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 50, waveBonus: 15, drops: 0.25, blocked: [[1, 4, 'bench'], [3, 6, 'sandpit']], opens: [], reward: 'craft', special: 'delivery', boss: null,
    boxes: ['chalk', 'chalk', 'chalk', 'chalk', 'desk', 'desk', 'desk', 'balloon'],
    waves: [
      [waveGroup('walker', 27, 'any', 1, 1.1)],
      [waveGroup('walker', 25, 'any', 1, 1.1), waveGroup('runner', 16, [3], 14, 0.6)],
      [waveGroup('bucket', 18, 'any', 1, 1.5), waveGroup('walker', 16, [0], 10, 0.6), waveGroup('walker', 16, [2], 24, 0.6)],
      [waveGroup('runner', 16, [1], 1, 0.5), waveGroup('bucket', 20, 'any', 8, 1.1), waveGroup('runner', 16, [4], 24, 0.5)],
      [waveGroup('walker', 31, 'any', 1, 0.9), waveGroup('bucket', 12, [2], 10, 0.9), waveGroup('bucket', 12, [0], 22, 0.8), waveGroup('runner', 27, 'any', 26, 0.4)]
    ]
  },
  8: {
    day: 8, name: 'The first rain', story: 'Rain all day, and the zombies forgot their umbrellas. The chalk is soggy. Jumpers come over your posts, but nobody jumps well on soap.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 290, blocked: [[0, 3, 'puddle'], [2, 5, 'puddle'], [4, 4, 'puddle']], opens: ['soap', 'level3'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 11, 'any', 1, 2.8)],
      [waveGroup('jumper', 5, 'any', 1, 5.3), waveGroup('walker', 11, 'any', 4, 2.4)],
      [waveGroup('bucket', 7, 'any', 1, 3.4), waveGroup('jumper', 5, [2], 14, 1.7), waveGroup('runner', 7, [4], 26, 1.1)],
      [waveGroup('walker', 14, 'any', 1, 2.1), waveGroup('jumper', 4, [1], 12, 2), waveGroup('jumper', 5, [3], 24, 1.7)],
      [waveGroup('bucket', 6, 'any', 1, 3.5), waveGroup('jumper', 11, 'any', 6, 2.6), waveGroup('bucket', 4, [0], 16, 2.2), waveGroup('walker', 8, [3, 4], 26, 1.1)]
    ]
  },
  9: {
    day: 9, name: 'Road works', story: 'The road signs are gone, and now we know who has them. Straight shots hit the sign: throw over it, or knock it down with a stone.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 280, blocked: [[1, 3, 'sandpit'], [3, 5, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 18, 'any', 1, 1.7), waveGroup('runner', 8, 'any', 16, 1.5)],
      [waveGroup('sign', 9, 'any', 1, 2.9), waveGroup('walker', 20, 'any', 3, 1.4)],
      [waveGroup('jumper', 14, 'any', 1, 1.7), waveGroup('sign', 9, [3], 12, 1.2), waveGroup('walker', 14, [0], 24, 0.7)],
      [waveGroup('bucket', 15, 'any', 1, 1.6), waveGroup('runner', 12, [2], 14, 0.7), waveGroup('sign', 8, 'any', 18, 1.9), waveGroup('runner', 9, [4], 30, 0.7)],
      [waveGroup('sign', 10, 'any', 1, 2.5), waveGroup('walker', 24, 'any', 4, 1.2), waveGroup('sign', 8, [1], 16, 1.1), waveGroup('jumper', 14, [3, 4], 27, 0.7)]
    ]
  },
  10: {
    day: 10, name: 'The School Bus', story: 'The school bus is on time today. That is how we knew something was wrong. It lets zombies out at the gate, now here, now there.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 290, blocked: [[0, 5, 'bench'], [4, 5, 'bench']], opens: [], reward: 'pe', special: null, boss: 'bus',
    waves: [
      [waveGroup('walker', 20, 'any', 1, 1.5)],
      [waveGroup('runner', 10, [0], 1, 0.8), waveGroup('bucket', 10, 'any', 6, 2.2), waveGroup('runner', 9, [3], 20, 0.8)],
      [waveGroup('sign', 12, 'any', 1, 2.1), waveGroup('walker', 12, [1], 10, 0.9), waveGroup('jumper', 9, [4], 24, 1)],
      [waveGroup('bucket', 16, 'any', 1, 1.5), waveGroup('runner', 13, [2], 12, 0.8), waveGroup('jumper', 10, 'any', 24, 1.1)],
      [waveGroup('bus', 1, [0, 1, 2, 3], 1, 0), waveGroup('walker', 21, 'any', 8, 2.3), waveGroup('jumper', 6, [0], 20, 1.2), waveGroup('jumper', 6, [4], 38, 1.2)]
    ]
  },
  11: {
    day: 11, name: 'Two for one', story: 'Rain, and petrol is expensive: some zombies ride on others. When the big one sits down, the small one runs on.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 270, blocked: [[1, 5, 'puddle'], [2, 2, 'puddle'], [3, 5, 'puddle']], opens: ['tennis'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 12, 'any', 1, 2.2), waveGroup('piggy', 4, 'any', 10, 4.5)],
      [waveGroup('piggy', 10, 'any', 1, 2.7), waveGroup('runner', 11, [1], 14, 0.8)],
      [waveGroup('bucket', 11, 'any', 1, 2), waveGroup('piggy', 6, [3], 10, 1.7), waveGroup('jumper', 9, [0], 26, 0.9)],
      [waveGroup('runner', 15, 'any', 1, 1.3), waveGroup('sign', 9, 'any', 6, 2.2), waveGroup('runner', 11, [4], 18, 0.7), waveGroup('piggy', 6, [2], 28, 1.3)],
      [waveGroup('piggy', 11, 'any', 1, 2.3), waveGroup('walker', 18, 'any', 4, 1.4), waveGroup('piggy', 6, [1], 18, 1.3), waveGroup('jumper', 11, [3, 4], 28, 0.8)]
    ]
  },
  12: {
    day: 12, name: 'Heavy steps', story: 'That is not thunder, {name}, that is the Big Guys. Walls, many shooters and a sticky puddle help. Books would too, but the library opens tomorrow.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 280, blocked: [[0, 4, 'sandpit'], [2, 6, 'bench'], [4, 2, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 23, 'any', 1, 1.2)],
      [waveGroup('big', 3, 'any', 1, 5.3), waveGroup('walker', 17, 'any', 3, 1.6), waveGroup('runner', 12, [3], 18, 0.7)],
      [waveGroup('big', 5, 'any', 1, 3.6), waveGroup('sign', 12, 'any', 5, 1.7), waveGroup('jumper', 12, [1], 22, 0.7)],
      [waveGroup('bucket', 18, 'any', 1, 1.2), waveGroup('piggy', 8, [0], 12, 1.1), waveGroup('big', 5, [2, 3], 18, 1.8), waveGroup('piggy', 6, [4], 28, 1.1)],
      [waveGroup('runner', 14, [2], 1, 0.6), waveGroup('big', 8, 'any', 8, 2.1), waveGroup('walker', 12, [4], 16, 0.7), waveGroup('runner', 14, [1], 30, 0.5)],
      [waveGroup('big', 8, 'any', 1, 2.5), waveGroup('bucket', 18, 'any', 4, 1.3), waveGroup('big', 3, [3], 18, 2), waveGroup('jumper', 15, [0, 1], 28, 0.6)]
    ]
  },
  13: {
    day: 13, name: 'Library day', story: 'Rain, but the library is open. An encyclopedia is heavy, and that is its best side. No late fees for zombies today.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 290, blocked: [[0, 5, 'puddle'], [2, 4, 'puddle'], [3, 1, 'puddle'], [4, 6, 'puddle']], opens: ['books'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('bucket', 9, 'any', 1, 2.5), waveGroup('walker', 12, 'any', 4, 1.8)],
      [waveGroup('big', 5, 'any', 1, 4), waveGroup('runner', 13, [2], 10, 0.8)],
      [waveGroup('sign', 12, 'any', 1, 1.8), waveGroup('bucket', 8, [4], 10, 1.4), waveGroup('jumper', 9, [0], 26, 0.9)],
      [waveGroup('piggy', 8, 'any', 1, 2.6), waveGroup('big', 6, 'any', 6, 3), waveGroup('piggy', 6, [1], 16, 1.3), waveGroup('runner', 14, [3, 4], 28, 0.7)],
      [waveGroup('bucket', 11, 'any', 1, 2), waveGroup('jumper', 8, [3], 10, 1.1), waveGroup('bucket', 8, [0], 18, 1.3), waveGroup('sign', 8, 'any', 22, 1.6)],
      [waveGroup('big', 6, 'any', 1, 3.3), waveGroup('bucket', 17, 'any', 4, 1.5), waveGroup('big', 4, [2], 16, 2.2), waveGroup('piggy', 9, [0, 1], 22, 1.1), waveGroup('runner', 14, [3, 4], 33, 0.6)]
    ]
  },
  14: {
    day: 14, name: 'Slingshot day', story: 'No new posts today: the builders are asleep on the desks. Your shots are four times as strong, {name}. The PE teacher calls it a test.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 80, waveBonus: 15, drops: 0, blocked: [], opens: [], reward: 'cook', special: 'slingshot', boss: null,
    prebuilt: [['desk', 0, 3, 2], ['desk', 1, 3, 2], ['desk', 2, 3, 2], ['desk', 3, 3, 2], ['desk', 4, 3, 2],
      ['soap', 0, 5, 1], ['soap', 1, 5, 1], ['soap', 2, 5, 1], ['soap', 3, 5, 1], ['soap', 4, 5, 1]],
    waves: [
      [waveGroup('walker', 16, 'any', 1, 1.4)],
      [waveGroup('runner', 14, 'any', 1, 1.3), waveGroup('walker', 12, [3], 8, 0.9)],
      [waveGroup('jumper', 14, 'any', 1, 1.3), waveGroup('bucket', 9, [1], 10, 1.1), waveGroup('sign', 6, 'any', 16, 1.3)],
      [waveGroup('piggy', 12, 'any', 1, 1.6), waveGroup('bucket', 12, [4], 12, 0.9), waveGroup('big', 3, 'any', 20, 2)],
      [waveGroup('runner', 12, [0], 1, 0.6), waveGroup('runner', 12, [2], 14, 0.6), waveGroup('big', 9, 'any', 8, 2.3)],
      [waveGroup('big', 9, 'any', 1, 2.3), waveGroup('bucket', 15, 'any', 4, 1.5), waveGroup('jumper', 14, [3, 4], 26, 0.6)]
    ]
  },
  15: {
    day: 15, name: 'The Rock Star', story: 'A concert in your yard tonight, and tickets cannot be returned. When the guitar goes up, throw a stone. Critics do the same.',
    weather: WEATHER.CLEAR, dusk: true, lanes: [0, 1, 2, 3, 4], parts: 450, blocked: [], opens: ['pick3'], reward: 'masteries', special: null, boss: 'rockstar', waves: []
  },
  16: {
    day: 16, name: 'Lights out', story: 'The street lights are off: the electrician is a zombie too. Your posts do not shoot into the dark, so aim at the eyes, {name}.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 450, blocked: [], opens: ['static', 'pick6'], reward: null, special: null, boss: null, waves: []
  },
  17: {
    day: 17, name: 'Up in the air', story: 'Zombies float over the walls today: the balloon seller gave a discount. One stone, one pop, one very surprised zombie.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 475, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  18: {
    day: 18, name: 'Rubber suits', story: 'Rain, and some zombies have dressed for it. A rubber suit laughs at water, soap and glue. It does not laugh at a book.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 475, blocked: [], opens: ['band'], reward: null, special: null, boss: null, waves: []
  },
  19: {
    day: 19, name: 'Louder!', story: 'A zombie has found a megaphone. The others hurry, just to get away from it. Make it quiet first.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 500, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  20: {
    day: 20, name: 'The Digger', story: 'The Digger has come to repair the road, only eight years late. Straight shots hit its bucket: use books and balloons.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 500, blocked: [], opens: [], reward: 'physics', special: null, boss: 'digger', waves: []
  },
  21: {
    day: 21, name: 'Blackout', story: 'The school is dark: somebody plugged in the kettle, the heater and the aquarium at once. You have a few lanterns. Choose what you want to see.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 500, blocked: [], lanterns: 5, opens: [], reward: 'drone', special: 'blackout', boss: null, waves: []
  },
  22: {
    day: 22, name: 'Match day', story: 'The football team is back and charges at the first thing it sees. Soap on the field is against the rules. The referee is asleep.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 525, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  23: {
    day: 23, name: 'Shopping trip', story: 'Everything is half price, and the zombies have taken the carts. A cart flattens the first post it meets, so give it a cheap one.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 525, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  24: {
    day: 24, name: 'Science fair', story: 'Night, rain and a science fair: what could go wrong? Wet zombies conduct electricity very well. Please write that down.',
    weather: WEATHER.NIGHT_RAIN, lanes: [0, 1, 2, 3, 4], parts: 550, blocked: [], opens: ['foam'], reward: null, special: null, boss: null, waves: []
  },
  25: {
    day: 25, name: 'The Circus', story: 'The circus has parked at your gate and shoots zombies from a cannon. A stone brings them down early. Clapping is not required.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 550, blocked: [], opens: [], reward: 'head', special: null, boss: 'circus', waves: []
  },
  26: {
    day: 26, name: 'Rush hour', story: 'Everybody is running to work, and nobody remembers where it is. Many of them, and very fast.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 575, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  27: {
    day: 27, name: 'Iron day', story: 'The scrap yard is empty: the zombies are wearing it. Buckets, signs, carts. Heavy books beat iron, and always have.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 575, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  28: {
    day: 28, name: 'The last supplies', story: 'This is the last box of parts, {name}. Nobody pays today and nobody drops a thing. Count twice, the maths teacher is watching.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 1500, waveBonus: 0, drops: 0, blocked: [], opens: [], reward: null, special: 'supplies', boss: null, waves: []
  },
  29: {
    day: 29, name: 'The longest night', story: 'The longest night, and it rains. Old friends come back to say hello: do not open. The vaccine is almost ready, and so is our coffee.',
    weather: WEATHER.NIGHT_RAIN, lanes: [0, 1, 2, 3, 4], parts: 600, blocked: [], opens: [], reward: null, special: null, boss: null, waves: []
  },
  30: {
    day: 30, name: "The Mayor's parade", story: 'The mayor holds a parade in your honour, {name}, and it goes straight through your wall. Hold on until dawn: the helicopter is in the air!',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 650, blocked: [], opens: [], reward: null, special: null, boss: 'mayor', waves: []
  }
};

// What a day opens or gives that is not a post or a teacher: the other ids of `opens` and `reward`.
const OPENS = {
  stone: { id: 'stone', name: 'The stone', desc: 'Tap a zombie: a stone makes it stumble. Hold to keep throwing.' },
  repair: { id: 'repair', name: 'Repairs', desc: 'Tap a damaged barricade to repair it for parts.' },
  level2: { id: 'level2', name: 'Level 2', desc: 'Tap a post to make it stronger.' },
  level3: { id: 'level3', name: 'Level 3', desc: 'Posts can grow to the third level.' },
  upgrades: { id: 'upgrades', name: 'The Upgrades board', desc: 'Spend your stars on the hero, the teachers and the school.' },
  pick3: { id: 'pick3', name: 'Three teachers', desc: 'Pick the three teachers who help today. The others correct homework.' },
  pick6: { id: 'pick6', name: 'Six posts', desc: 'Pick the six posts you take into the day.' },
  masteries: { id: 'masteries', name: 'Masteries', desc: 'A post of the top level can learn one of two special skills.' }
};
