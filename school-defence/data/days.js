'use strict';

// School Defence — the 30 days (spec/contracts.md › Data, SPEC › The 30 days): lanes, weather, starting parts, cells where
// nothing is built, what opens, the radio's news, and the waves written by hand. Checked by tools/day-bot.js.
//   waves: a list of waves, each a list of groups. waveGroup(kind, n, lanes, at, gap): n zombies in turn over the lanes
//   (or 'any': spread over all open lanes), the first `at` seconds after the wave's start, then one every `gap` seconds
//   boxes: day 7, the cards on the belt (a shuffled bag)   prebuilt: [kind, lane, col, level] standing from the start
//   tough: the zombies' health of the day, times this (they grow with the posts)
//   strong: fewer zombies than the yard could send, each (not the bosses) with so many times the health and the parts
//   breakTime, waveBonus: instead of WAVE_BREAK, WAVE_BONUS   drops: the parts zombies drop, times this   lanterns: free lanterns of day 21
//   lamps: [lane, col] of the yard's lamps, at night   guest(group): a boss that comes back as a plain strong enemy
const waveGroup = (kind, n, lanes, at, gap) => ({ kind, n, lanes, at, gap });
const guest = (group) => Object.assign(group, { guest: true });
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
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 220, tough: 1, strong: 1.17, blocked: [[0, 4, 'bench'], [4, 4, 'bench']], opens: ['chemistry'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 12, 'any', 1, 2.72)],
      [waveGroup('walker', 12, 'any', 1, 2.48), waveGroup('walker', 7, [0], 12, 1.4), waveGroup('runner', 7, 'any', 20, 1.75)],
      [waveGroup('walker', 8, [1, 2], 1, 1.6), waveGroup('walker', 8, [4], 14, 1.67), waveGroup('runner', 8, [2, 3], 26, 1.29)],
      [waveGroup('walker', 16, 'any', 1, 1.8), waveGroup('walker', 8, [1], 14, 1.03), waveGroup('runner', 8, 'any', 18, 1.67), waveGroup('walker', 8, [3, 4], 28, 0.9)]
    ]
  },
  5: {
    day: 5, name: 'The Strongman', story: 'The circus is missing its Strongman, and he is on his way to you with his dumbbells. All the fire into his lane, and a stone when he lifts one!',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 240, tough: 1.06, strong: 1.13, blocked: [[2, 6, 'sandpit']], opens: [], reward: 'balloon', special: null, boss: 'strongman',
    waves: [
      [waveGroup('walker', 17, 'any', 1, 1.8)],
      [waveGroup('runner', 13, 'any', 1, 1.87), waveGroup('walker', 11, 'any', 6, 2.04), waveGroup('walker', 8, [4], 22, 1.03)],
      [waveGroup('walker', 19, 'any', 1, 1.63), waveGroup('runner', 11, [0], 12, 0.7), waveGroup('walker', 8, [3], 20, 1.03)],
      [waveGroup('strongman', 1, [1, 2, 3], 2, 0), waveGroup('walker', 21, 'any', 5, 1.73), waveGroup('runner', 8, [4], 18, 0.91), waveGroup('runner', 8, [0], 32, 0.91)]
    ]
  },
  6: {
    day: 6, name: 'Buckets', story: 'The hardware shop had a sale on buckets, and the zombies wear them. Chalk hardly dents a bucket. A water balloon does not mind.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 270, tough: 0.82, blocked: [[0, 6, 'sandpit'], [3, 3, 'bench']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 10, 'any', 1, 3.2)],
      [waveGroup('bucket', 4, 'any', 1, 6.7), waveGroup('walker', 9, 'any', 4, 3)],
      [waveGroup('runner', 5, [2], 1, 1.8), waveGroup('bucket', 5, 'any', 8, 4.2), waveGroup('walker', 6, [4], 20, 1.8)],
      [waveGroup('walker', 9, [0, 1], 1, 1.9), waveGroup('bucket', 5, [3, 4], 10, 2.9), waveGroup('runner', 6, [2], 26, 1.3)],
      [waveGroup('bucket', 5, 'any', 1, 5), waveGroup('walker', 10, 'any', 4, 2.9), waveGroup('bucket', 4, [1], 18, 2.1), waveGroup('runner', 7, [3, 4], 28, 1.2)]
    ]
  },
  7: {
    day: 7, name: 'Delivery day', story: 'Your parents throw boxes over the fence, so building is free today. Take what comes. One box is only warm socks, sorry.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 50, tough: 1.19, strong: 1.33, waveBonus: 15, drops: 0.25, blocked: [[1, 4, 'bench'], [3, 6, 'sandpit']], opens: [], reward: 'craft', special: 'delivery', boss: null,
    boxes: ['chalk', 'chalk', 'chalk', 'chalk', 'desk', 'desk', 'desk', 'balloon'],
    waves: [
      [waveGroup('walker', 23, 'any', 1, 1.31)],
      [waveGroup('walker', 22, 'any', 1, 1.27), waveGroup('runner', 14, [3], 14, 0.69)],
      [waveGroup('bucket', 16, 'any', 1, 1.6), waveGroup('walker', 14, [0], 10, 0.69), waveGroup('walker', 14, [2], 24, 0.69)],
      [waveGroup('runner', 14, [1], 1, 0.58), waveGroup('bucket', 17, 'any', 8, 1.31), waveGroup('runner', 14, [4], 24, 0.58)],
      [waveGroup('walker', 26, 'any', 1, 1.09), waveGroup('bucket', 10, [2], 10, 1.11), waveGroup('bucket', 10, [0], 22, 0.97), waveGroup('runner', 23, 'any', 26, 0.48)]
    ]
  },
  8: {
    day: 8, name: 'The first rain', story: 'Rain all day, and the zombies forgot their umbrellas. The chalk is soggy. Jumpers come over your posts, but nobody jumps well on soap.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 290, tough: 0.88, blocked: [[0, 3, 'puddle'], [2, 5, 'puddle'], [4, 4, 'puddle']], opens: ['soap', 'level3'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 11, 'any', 1, 2.8)],
      [waveGroup('jumper', 5, 'any', 1, 5.3), waveGroup('walker', 11, 'any', 4, 2.4)],
      [waveGroup('bucket', 7, 'any', 1, 3.4), waveGroup('jumper', 5, [2], 14, 1.7), waveGroup('runner', 7, [4], 26, 1.1)],
      [waveGroup('walker', 14, 'any', 1, 2), waveGroup('jumper', 4, [1], 12, 2), waveGroup('jumper', 5, [3], 24, 1.7)],
      [waveGroup('bucket', 6, 'any', 1, 3.5), waveGroup('jumper', 11, 'any', 6, 2.6), waveGroup('bucket', 4, [0], 16, 2.2), waveGroup('walker', 8, [3, 4], 26, 1.1)]
    ]
  },
  9: {
    day: 9, name: 'Road works', story: 'The road signs are gone, and now we know who has them. Straight shots hit the sign: throw over it, or knock it down with a stone.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 280, tough: 1.13, strong: 1.25, blocked: [[1, 3, 'sandpit'], [3, 5, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 14, 'any', 1, 2.22), waveGroup('runner', 6, 'any', 16, 2.1)],
      [waveGroup('sign', 7, 'any', 1, 3.87), waveGroup('walker', 16, 'any', 3, 1.77)],
      [waveGroup('jumper', 11, 'any', 1, 2.21), waveGroup('sign', 7, [3], 12, 1.6), waveGroup('walker', 11, [0], 24, 0.91)],
      [waveGroup('bucket', 12, 'any', 1, 2.04), waveGroup('runner', 10, [2], 14, 0.86), waveGroup('sign', 6, 'any', 18, 2.66), waveGroup('runner', 7, [4], 30, 0.93)],
      [waveGroup('sign', 8, 'any', 1, 3.21), waveGroup('walker', 19, 'any', 4, 1.53), waveGroup('sign', 6, [1], 16, 1.54), waveGroup('jumper', 11, [3, 4], 27, 0.91)]
    ]
  },
  10: {
    day: 10, name: 'The School Bus', story: 'The school bus is on time today. That is how we knew something was wrong. It lets zombies out at the gate, now here, now there.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 290, tough: 0.88, blocked: [[0, 5, 'bench'], [4, 5, 'bench']], opens: [], reward: 'pe', special: null, boss: 'bus',
    waves: [
      [waveGroup('walker', 13, 'any', 1, 2.4)],
      [waveGroup('runner', 7, [0], 1, 1.2), waveGroup('bucket', 7, 'any', 6, 3.4), waveGroup('runner', 7, [3], 20, 1.1)],
      [waveGroup('sign', 8, 'any', 1, 3.3), waveGroup('walker', 8, [1], 10, 1.4), waveGroup('jumper', 7, [4], 24, 1.3)],
      [waveGroup('bucket', 11, 'any', 1, 2.2), waveGroup('runner', 8, [2], 12, 1.4), waveGroup('jumper', 7, 'any', 24, 1.6)],
      [waveGroup('bus', 1, [0, 1, 2, 3], 1, 0), waveGroup('walker', 14, 'any', 8, 3.6), waveGroup('jumper', 4, [0], 20, 2), waveGroup('jumper', 4, [4], 38, 2)]
    ]
  },
  11: {
    day: 11, name: 'Two for one', story: 'Rain, and petrol is expensive: some zombies ride on others. When the big one sits down, the small one runs on.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 270, tough: 1.08, strong: 1.25, blocked: [[1, 5, 'puddle'], [2, 2, 'puddle'], [3, 5, 'puddle']], opens: ['tennis'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 11, 'any', 1, 2.34), waveGroup('piggy', 3, 'any', 10, 6.75)],
      [waveGroup('piggy', 8, 'any', 1, 3.47), waveGroup('runner', 10, [1], 14, 0.89)],
      [waveGroup('bucket', 10, 'any', 1, 2.2), waveGroup('piggy', 5, [3], 10, 2.12), waveGroup('jumper', 7, [0], 26, 1.2)],
      [waveGroup('runner', 14, 'any', 1, 1.35), waveGroup('sign', 7, 'any', 6, 2.93), waveGroup('runner', 10, [4], 18, 0.78), waveGroup('piggy', 5, [2], 28, 1.62)],
      [waveGroup('piggy', 10, 'any', 1, 2.57), waveGroup('walker', 16, 'any', 4, 1.52), waveGroup('piggy', 5, [1], 18, 1.62), waveGroup('jumper', 10, [3, 4], 28, 0.89)]
    ]
  },
  12: {
    day: 12, name: 'Heavy steps', story: 'That is not thunder, {name}, that is the Big Guys. Walls, many shooters and a sticky puddle help. Books would too, but the library opens tomorrow.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 280, tough: 1.07, strong: 1.33, blocked: [[0, 4, 'sandpit'], [2, 6, 'bench'], [4, 2, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 16, 'any', 1, 1.82)],
      [waveGroup('big', 2, 'any', 1, 10.6), waveGroup('walker', 12, 'any', 3, 2.32), waveGroup('runner', 9, [3], 18, 0.96)],
      [waveGroup('big', 4, 'any', 1, 4.8), waveGroup('sign', 9, 'any', 5, 2.34), waveGroup('jumper', 9, [1], 22, 0.96)],
      [waveGroup('bucket', 13, 'any', 1, 1.73), waveGroup('piggy', 6, [0], 12, 1.54), waveGroup('big', 4, [2, 3], 18, 2.4), waveGroup('piggy', 4, [4], 28, 1.83)],
      [waveGroup('runner', 10, [2], 1, 0.87), waveGroup('big', 6, 'any', 8, 2.94), waveGroup('walker', 9, [4], 16, 0.96), waveGroup('runner', 10, [1], 30, 0.72)],
      [waveGroup('big', 6, 'any', 1, 3.5), waveGroup('bucket', 13, 'any', 4, 1.87), waveGroup('big', 2, [3], 18, 4), waveGroup('jumper', 11, [0, 1], 28, 0.84)]
    ]
  },
  13: {
    day: 13, name: 'Library day', story: 'Rain, but the library is open. An encyclopedia is heavy, and that is its best side. No late fees for zombies today.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 290, tough: 1.05, strong: 1.25, blocked: [[0, 5, 'puddle'], [2, 4, 'puddle'], [3, 1, 'puddle'], [4, 6, 'puddle']], opens: ['books'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('bucket', 7, 'any', 1, 3.33), waveGroup('walker', 8, 'any', 4, 2.83)],
      [waveGroup('big', 4, 'any', 1, 5.33), waveGroup('runner', 9, [2], 10, 1.2)],
      [waveGroup('sign', 8, 'any', 1, 2.83), waveGroup('bucket', 6, [4], 10, 1.96), waveGroup('jumper', 7, [0], 26, 1.2)],
      [waveGroup('piggy', 6, 'any', 1, 3.64), waveGroup('big', 5, 'any', 6, 3.75), waveGroup('piggy', 5, [1], 16, 1.62), waveGroup('runner', 10, [3, 4], 28, 1.01)],
      [waveGroup('bucket', 8, 'any', 1, 2.83), waveGroup('jumper', 6, [3], 10, 1.54), waveGroup('bucket', 6, [0], 18, 1.82), waveGroup('sign', 6, 'any', 22, 2.24)],
      [waveGroup('big', 5, 'any', 1, 4.12), waveGroup('bucket', 12, 'any', 4, 2.16), waveGroup('big', 3, [2], 16, 3.3), waveGroup('piggy', 7, [0, 1], 22, 1.47), waveGroup('runner', 10, [3, 4], 33, 0.87)]
    ]
  },
  14: {
    day: 14, name: 'Slingshot day', story: 'No new posts today: the builders are asleep on the desks. Your shots are four times as strong, {name}. The PE teacher calls it a test.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 80, tough: 1.12, strong: 1.25, waveBonus: 15, drops: 0, blocked: [], opens: [], reward: 'cook', special: 'slingshot', boss: null,
    prebuilt: [['desk', 0, 3, 2], ['desk', 1, 3, 2], ['desk', 2, 3, 2], ['desk', 3, 3, 2], ['desk', 4, 3, 2],
      ['soap', 0, 5, 1], ['soap', 1, 5, 1], ['soap', 2, 5, 1], ['soap', 3, 5, 1], ['soap', 4, 5, 1]],
    waves: [
      [waveGroup('walker', 11, 'any', 1, 2.08)],
      [waveGroup('runner', 10, 'any', 1, 1.83), waveGroup('walker', 9, [3], 8, 1.24)],
      [waveGroup('jumper', 10, 'any', 1, 1.83), waveGroup('bucket', 7, [1], 10, 1.47), waveGroup('sign', 5, 'any', 16, 1.62)],
      [waveGroup('piggy', 9, 'any', 1, 2.25), waveGroup('bucket', 9, [4], 12, 1.24), waveGroup('big', 2, 'any', 20, 4)],
      [waveGroup('runner', 9, [0], 1, 0.83), waveGroup('runner', 9, [2], 14, 0.83), waveGroup('big', 7, 'any', 8, 3.07)],
      [waveGroup('big', 7, 'any', 1, 3.07), waveGroup('bucket', 10, 'any', 4, 2.27), waveGroup('jumper', 10, [3, 4], 26, 0.87)]
    ]
  },
  15: {
    day: 15, name: 'The Rock Star', story: 'A concert in your yard tonight, and tickets cannot be returned. When the guitar goes up, throw a stone. Critics do the same.',
    weather: WEATHER.CLEAR, dusk: true, lanes: [0, 1, 2, 3, 4], parts: 450, tough: 1.01, strong: 1.6, blocked: [[1, 6, 'bench'], [3, 6, 'bench']], opens: ['pick3'], reward: 'masteries', special: null, boss: 'rockstar',
    waves: [
      [waveGroup('walker', 12, 'any', 1, 2.07), waveGroup('runner', 8, [2], 12, 0.89)],
      [waveGroup('runner', 12, 'any', 1, 1.64), waveGroup('bucket', 10, 'any', 6, 2.33)],
      [waveGroup('big', 4, 'any', 1, 4), waveGroup('sign', 10, 'any', 4, 2), waveGroup('runner', 10, [0], 20, 0.7)],
      [waveGroup('piggy', 10, 'any', 1, 2.33), waveGroup('jumper', 9, [4], 12, 1.01), waveGroup('bucket', 8, [1], 24, 1.2)],
      [waveGroup('runner', 12, [1], 1, 0.6), waveGroup('runner', 12, [3], 10, 0.6), waveGroup('big', 6, 'any', 14, 2.34)],
      [waveGroup('rockstar', 1, [1, 2, 3], 2, 0), waveGroup('runner', 14, 'any', 5, 1.86), waveGroup('walker', 14, 'any', 8, 1.86), waveGroup('runner', 10, [0, 4], 30, 0.8), waveGroup('bucket', 10, 'any', 36, 1.83)]
    ]
  },
  16: {
    day: 16, name: 'Lights out', story: 'The street lights are off: the electrician is a zombie too. Your posts do not shoot into the dark, so aim at the eyes, {name}.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 450, tough: 1.26, strong: 1.6, blocked: [[2, 5, 'sandpit']], lamps: [[0, 6], [2, 6], [4, 6]], opens: ['static', 'pick6'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 16, 'any', 1, 2)],
      [waveGroup('bucket', 9, 'any', 1, 2.6), waveGroup('walker', 13, 'any', 3, 1.83)],
      [waveGroup('jumper', 9, 'any', 1, 2.11), waveGroup('runner', 13, [2], 14, 0.82)],
      [waveGroup('sign', 10, 'any', 1, 2.33), waveGroup('walker', 16, [1, 3], 10, 0.87)],
      [waveGroup('piggy', 10, 'any', 1, 2.33), waveGroup('big', 4, 'any', 6, 4), waveGroup('runner', 10, [0], 24, 0.8)],
      [waveGroup('big', 7, 'any', 1, 2.38), waveGroup('bucket', 13, 'any', 4, 1.55), waveGroup('jumper', 10, [0, 4], 24, 0.9), waveGroup('walker', 13, [2], 32, 0.75)]
    ]
  },
  17: {
    day: 17, name: 'Up in the air', story: 'Zombies float over the walls today: the balloon seller gave a discount. One stone, one pop, one very surprised zombie.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 475, tough: 1.23, strong: 1.6, blocked: [[0, 4, 'bench'], [4, 5, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('floater', 7, 'any', 1, 3.17), waveGroup('walker', 14, 'any', 14, 1.28)],
      [waveGroup('walker', 22, 'any', 1, 1.17), waveGroup('floater', 8, 'any', 6, 2.57)],
      [waveGroup('bucket', 16, 'any', 1, 1.47), waveGroup('floater', 9, [2], 12, 1.38), waveGroup('runner', 14, [4], 24, 0.57)],
      [waveGroup('sign', 16, 'any', 1, 1.33), waveGroup('piggy', 10, [0], 12, 1.1), waveGroup('floater', 8, 'any', 20, 1.42)],
      [waveGroup('floater', 16, 'any', 1, 1.47), waveGroup('jumper', 14, [1], 10, 0.69), waveGroup('big', 7, 'any', 14, 1.83)],
      [waveGroup('big', 9, 'any', 1, 2.11), waveGroup('bucket', 16, [1, 3], 6, 1.17), waveGroup('floater', 12, [0, 4], 20, 1.21), waveGroup('runner', 16, [2], 30, 0.58)]
    ]
  },
  18: {
    day: 18, name: 'Rubber suits', story: 'Rain, and some zombies have dressed for it. A rubber suit laughs at water, soap and glue. It does not laugh at a book.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 475, tough: 1.23, strong: 1.6, blocked: [[1, 4, 'puddle'], [3, 5, 'puddle'], [2, 2, 'puddle']], opens: ['band'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('rubber', 5, 'any', 1, 5.08), waveGroup('walker', 7, 'any', 16, 2.38)],
      [waveGroup('walker', 12, 'any', 1, 2.07), waveGroup('rubber', 6, 'any', 4, 3.96)],
      [waveGroup('jumper', 11, 'any', 1, 1.76), waveGroup('rubber', 6, [3], 10, 1.98)],
      [waveGroup('bucket', 12, 'any', 1, 1.9), waveGroup('floater', 6, 'any', 8, 2.88), waveGroup('runner', 7, [0], 24, 1.19)],
      [waveGroup('rubber', 11, 'any', 1, 1.92), waveGroup('piggy', 7, [1], 10, 1.8)],
      [waveGroup('big', 6, 'any', 1, 3.2), waveGroup('sign', 7, 'any', 4, 2.93), waveGroup('rubber', 7, [4], 20, 1.47)],
      [waveGroup('rubber', 12, 'any', 1, 1.73), waveGroup('big', 4, [2], 10, 2.67), waveGroup('floater', 6, 'any', 16, 2.52), waveGroup('rubber', 7, [0, 3], 28, 1.5)]
    ]
  },
  19: {
    day: 19, name: 'Louder!', story: 'A zombie has found a megaphone. The others hurry, just to get away from it. Make it quiet first.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 500, tough: 1.38, strong: 1.6, blocked: [[2, 4, 'bench'], [4, 3, 'sandpit']], lamps: [[1, 6], [3, 6]], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('shouter', 2, [2], 1, 9), waveGroup('walker', 14, 'any', 3, 1.53)],
      [waveGroup('shouter', 2, [1], 1, 14.1), waveGroup('walker', 9, [1], 2, 1.75), waveGroup('bucket', 7, 'any', 16, 2.33)],
      [waveGroup('runner', 14, 'any', 1, 1.29), waveGroup('shouter', 3, 'any', 4, 6), waveGroup('sign', 9, [3], 18, 1.2)],
      [waveGroup('piggy', 12, 'any', 1, 1.54), waveGroup('jumper', 12, [0], 10, 0.9), waveGroup('shouter', 2, [0], 11, 6.9)],
      [waveGroup('shouter', 3, [2, 4], 1, 7.6), waveGroup('big', 6, [2, 4], 3, 3.24), waveGroup('floater', 7, 'any', 20, 2.17)],
      [waveGroup('bucket', 16, 'any', 1, 1.83), waveGroup('shouter', 4, 'any', 6, 4.67), waveGroup('rubber', 7, [1], 22, 1.28)],
      [waveGroup('big', 5, 'any', 1, 3.32), waveGroup('shouter', 5, 'any', 4, 4.2), waveGroup('walker', 20, 'any', 5, 1.11), waveGroup('runner', 12, [3], 24, 0.7), waveGroup('sign', 9, [0], 32, 1.01)]
    ]
  },
  20: {
    day: 20, name: 'The Digger', story: 'The Digger has come to repair the road, only eight years late. Straight shots hit its bucket: use books and balloons.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 500, tough: 1.38, strong: 1.6, blocked: [[0, 5, 'sandpit'], [2, 6, 'sandpit'], [4, 5, 'sandpit']], opens: [], reward: 'physics', special: null, boss: 'digger',
    waves: [
      [waveGroup('sign', 7, 'any', 1, 3.3), waveGroup('walker', 9, 'any', 4, 2.45)],
      [waveGroup('bucket', 11, 'any', 1, 2.21), waveGroup('runner', 9, [2], 12, 1.1)],
      [waveGroup('big', 5, 'any', 1, 3.68), waveGroup('jumper', 9, [4], 10, 1.38), waveGroup('floater', 5, 'any', 18, 2.45)],
      [waveGroup('sign', 11, 'any', 1, 1.87), waveGroup('bucket', 7, [0], 12, 1.65), waveGroup('shouter', 2, [0], 13, 8.1)],
      [waveGroup('rubber', 9, 'any', 1, 2.27), waveGroup('piggy', 7, [3], 10, 1.8), waveGroup('floater', 6, 'any', 22, 1.92)],
      [waveGroup('big', 6, 'any', 1, 3.06), waveGroup('sign', 9, [1], 10, 1.38), waveGroup('runner', 11, [4], 28, 0.78)],
      [waveGroup('digger', 1, [1, 2, 3], 2, 0), waveGroup('bucket', 12, 'any', 5, 2.59), waveGroup('walker', 14, 'any', 8, 1.94), waveGroup('sign', 7, [0, 4], 26, 2.02), waveGroup('shouter', 2, 'any', 30, 8.1)]
    ]
  },
  21: {
    day: 21, name: 'Blackout', story: 'The school is dark: somebody plugged in the kettle, the heater and the aquarium at once. You have a few lanterns. Choose what you want to see.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 500, tough: 1.46, strong: 1.6, blocked: [[1, 5, 'bench'], [3, 4, 'bench']], lamps: [[2, 7]], lanterns: 5, opens: [], reward: 'drone', special: 'blackout', boss: null,
    waves: [
      [waveGroup('walker', 17, 'any', 1, 1.69)],
      [waveGroup('bucket', 10, [0, 1], 1, 1.83), waveGroup('runner', 10, [4], 16, 0.9)],
      [waveGroup('jumper', 12, [3, 4], 1, 1.36), waveGroup('sign', 9, 'any', 10, 1.93)],
      [waveGroup('big', 7, 'any', 1, 2.38), waveGroup('floater', 9, 'any', 8, 1.79), waveGroup('walker', 14, [2], 18, 0.81)],
      [waveGroup('piggy', 12, 'any', 1, 1.54), waveGroup('rubber', 10, [1], 12, 1.1)],
      [waveGroup('runner', 14, [0, 4], 1, 0.9), waveGroup('shouter', 4, 'any', 8, 4), waveGroup('bucket', 14, 'any', 10, 1.44)],
      [waveGroup('big', 9, 'any', 1, 2.11), waveGroup('rubber', 10, 'any', 4, 2), waveGroup('jumper', 12, [2], 18, 0.8), waveGroup('floater', 9, 'any', 26, 1.38), waveGroup('sign', 9, [3], 34, 1.01)]
    ]
  },
  22: {
    day: 22, name: 'Match day', story: 'The football team is back and charges at the first thing it sees. Soap on the field is against the rules. The referee is asleep.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 525, tough: 1.27, strong: 1.6, blocked: [[2, 4, 'puddle']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('football', 3, 'any', 1, 7.6), waveGroup('walker', 9, 'any', 6, 2.27)],
      [waveGroup('football', 6, 'any', 1, 3.52), waveGroup('runner', 9, [1], 12, 1.1)],
      [waveGroup('football', 5, [3], 1, 2.45), waveGroup('bucket', 9, 'any', 6, 2.27), waveGroup('shouter', 2, [3], 8, 8.1)],
      [waveGroup('walker', 12, 'any', 1, 2.59), waveGroup('floater', 6, 'any', 8, 2.72)],
      [waveGroup('football', 7, 'any', 1, 3), waveGroup('sign', 9, 'any', 8, 2.11)],
      [waveGroup('big', 6, 'any', 1, 2.88), waveGroup('football', 6, [0], 14, 1.92), waveGroup('jumper', 9, [4], 24, 1.1)],
      [waveGroup('football', 8, 'any', 1, 2.74), waveGroup('rubber', 7, 'any', 4, 3), waveGroup('football', 5, [2], 22, 1.5), waveGroup('runner', 10, [1, 3], 30, 0.87), waveGroup('shouter', 2, 'any', 32, 6)]
    ]
  },
  23: {
    day: 23, name: 'Shopping trip', story: 'Everything is half price, and the zombies have taken the carts. A cart flattens the first post it meets, so give it a cheap one.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 525, tough: 1.36, strong: 1.6, blocked: [[0, 4, 'puddle'], [2, 6, 'puddle'], [4, 3, 'puddle']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('cart', 3, 'any', 1, 9), waveGroup('walker', 12, 'any', 8, 1.54)],
      [waveGroup('cart', 4, 'any', 1, 4), waveGroup('big', 3, 'any', 6, 5.2), waveGroup('runner', 12, 'any', 10, 1.19)],
      [waveGroup('cart', 3, [1], 1, 4.4), waveGroup('rubber', 7, [1], 8, 1.83), waveGroup('bucket', 10, 'any', 12, 1.83)],
      [waveGroup('floater', 9, 'any', 1, 2.1), waveGroup('sign', 12, 'any', 3, 1.54), waveGroup('football', 4, [4], 22, 2.17)],
      [waveGroup('cart', 7, 'any', 1, 2.38), waveGroup('rubber', 10, 'any', 5, 1.83), waveGroup('shouter', 2, 'any', 12, 8.1), waveGroup('jumper', 7, [2], 20, 1.04)],
      [waveGroup('big', 7, 'any', 1, 2.57), waveGroup('cart', 4, [3], 12, 2.33), waveGroup('rubber', 12, [0], 22, 1)],
      [waveGroup('cart', 9, 'any', 1, 1.75), waveGroup('bucket', 15, 'any', 6, 1.28), waveGroup('football', 6, [2], 18, 1.57), waveGroup('runner', 16, [0, 4], 28, 0.6), waveGroup('big', 3, 'any', 32, 3)]
    ]
  },
  24: {
    day: 24, name: 'Science fair', story: 'Night, rain and a science fair: what could go wrong? Wet zombies conduct electricity very well. Please write that down.',
    weather: WEATHER.NIGHT_RAIN, lanes: [0, 1, 2, 3, 4], parts: 550, tough: 1.54, strong: 1.6, blocked: [[1, 6, 'puddle'], [3, 2, 'puddle']], lamps: [[0, 6], [2, 6], [4, 6]], opens: ['foam'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 16, [2], 1, 1)],
      [waveGroup('bucket', 9, [1], 1, 1.65), waveGroup('walker', 11, [3], 12, 1.04)],
      [waveGroup('floater', 7, 'any', 1, 2.75), waveGroup('jumper', 11, [0], 8, 1.04)],
      [waveGroup('big', 5, [2, 3], 1, 2.98), waveGroup('piggy', 6, [2, 3], 6, 1.98), waveGroup('sign', 7, [4], 14, 1.5)],
      [waveGroup('runner', 14, 'any', 1, 1.18), waveGroup('rubber', 6, [4], 5, 1.98), waveGroup('shouter', 3, 'any', 10, 5.2)],
      [waveGroup('rubber', 11, 'any', 1, 1.87), waveGroup('football', 6, [1], 12, 1.57), waveGroup('bucket', 7, [3], 24, 1.36)],
      [waveGroup('big', 7, [0, 2, 4], 1, 2.5), waveGroup('walker', 18, [1, 3], 6, 0.86), waveGroup('floater', 6, 'any', 24, 1.92)],
      [waveGroup('big', 6, 'any', 1, 2.88), waveGroup('rubber', 9, [1, 2], 6, 1.5), waveGroup('bucket', 11, [3, 4], 16, 1.17), waveGroup('sign', 7, [0], 26, 1.36), waveGroup('runner', 11, 'any', 34, 0.78)]
    ]
  },
  25: {
    day: 25, name: 'The Circus', story: 'The circus has parked at your gate and shoots zombies from a cannon. A stone brings them down early. Clapping is not required.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 550, tough: 1.84, strong: 1.6, blocked: [[0, 6, 'bench'], [4, 6, 'bench']], opens: [], reward: 'head', special: null, boss: 'circus',
    waves: [
      [waveGroup('jumper', 10, 'any', 1, 2.17), waveGroup('floater', 4, 'any', 10, 4)],
      [waveGroup('piggy', 12, 'any', 1, 1.64), waveGroup('runner', 9, [2], 14, 0.89)],
      [waveGroup('big', 6, 'any', 1, 3.04), waveGroup('floater', 9, 'any', 6, 2.11)],
      [waveGroup('football', 7, 'any', 1, 2.5), waveGroup('jumper', 10, [3], 10, 1.1), waveGroup('shouter', 2, [3], 11, 8.1)],
      [waveGroup('rubber', 10, 'any', 1, 1.83), waveGroup('cart', 4, 'any', 6, 4.4), waveGroup('floater', 6, [1], 20, 1.54)],
      [waveGroup('bucket', 14, 'any', 1, 1.45), waveGroup('piggy', 9, [0], 14, 1.12), waveGroup('jumper', 9, [4], 26, 0.89)],
      [waveGroup('big', 7, 'any', 1, 2.75), waveGroup('sign', 10, 'any', 4, 2), waveGroup('football', 6, [2], 22, 1.41)],
      [waveGroup('circus', 1, [2], 1, 0), waveGroup('walker', 19, 'any', 4, 1.61), waveGroup('bucket', 12, 'any', 12, 2.29), waveGroup('floater', 7, 'any', 24, 3.48), waveGroup('big', 4, 'any', 34, 4), waveGroup('runner', 10, [1, 3], 44, 1.1)]
    ]
  },
  26: {
    day: 26, name: 'Rush hour', story: 'Everybody is running to work, and nobody remembers where it is. Many of them, and very fast.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 575, tough: 1.35, strong: 1.6, breakTime: 9, blocked: [[2, 5, 'bench']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('runner', 12, 'any', 1, 1.36)],
      [waveGroup('football', 6, 'any', 1, 2.34), waveGroup('runner', 9, [1], 8, 0.82)],
      [waveGroup('runner', 11, [3], 1, 0.78), waveGroup('shouter', 3, 'any', 3, 4.4), waveGroup('jumper', 11, 'any', 6, 1.17)],
      [waveGroup('piggy', 11, 'any', 1, 1.43), waveGroup('football', 6, [0], 10, 1.33)],
      [waveGroup('runner', 19, 'any', 1, 0.9), waveGroup('shouter', 4, 'any', 4, 3.5)],
      [waveGroup('football', 9, 'any', 1, 1.75), waveGroup('floater', 9, 'any', 4, 1.65)],
      [waveGroup('runner', 12, [2], 1, 0.67), waveGroup('jumper', 11, [4], 8, 0.78), waveGroup('football', 6, [1], 16, 1.26)],
      [waveGroup('football', 11, 'any', 1, 1.56), waveGroup('runner', 20, 'any', 4, 0.78), waveGroup('shouter', 5, 'any', 8, 2.45), waveGroup('piggy', 9, [0, 3], 18, 1.24)]
    ]
  },
  27: {
    day: 27, name: 'Iron day', story: 'The scrap yard is empty: the zombies are wearing it. Buckets, signs, carts. Heavy books beat iron, and always have.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 575, tough: 1.48, strong: 1.6, blocked: [[0, 3, 'puddle'], [1, 6, 'puddle'], [3, 5, 'puddle'], [4, 4, 'puddle']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('bucket', 10, 'any', 1, 2.67)],
      [waveGroup('sign', 10, 'any', 1, 2.5), waveGroup('big', 3, [2], 10, 4.4)],
      [waveGroup('cart', 5, 'any', 1, 4.38), waveGroup('rubber', 5, 'any', 5, 3.85)],
      [waveGroup('big', 5, 'any', 1, 4.2), waveGroup('sign', 7, [4], 8, 1.83)],
      [waveGroup('bucket', 11, 'any', 1, 2.08), waveGroup('rubber', 5, [1], 8, 2.62), waveGroup('football', 4, [4], 18, 2.6)],
      [waveGroup('cart', 5, 'any', 1, 4.02), waveGroup('big', 4, [3], 10, 3), waveGroup('sign', 7, [0], 22, 1.67)],
      [waveGroup('rubber', 12, 'any', 1, 1.8), waveGroup('shouter', 2, 'any', 5, 12), waveGroup('bucket', 10, [1, 2], 16, 1.15)],
      [waveGroup('big', 5, 'any', 1, 4.38), waveGroup('cart', 5, 'any', 5, 4.02), waveGroup('bucket', 12, 'any', 8, 1.64), waveGroup('sign', 10, [3, 4], 26, 1.15), waveGroup('rubber', 5, [0], 34, 1.93)]
    ]
  },
  28: {
    day: 28, name: 'The last supplies', story: 'This is the last box of parts, {name}. Nobody pays today and nobody drops a thing. Count twice, the maths teacher is watching.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 1500, tough: 1.6, strong: 1.6, waveBonus: 0, drops: 0, blocked: [[2, 3, 'sandpit']], opens: [], reward: null, special: 'supplies', boss: null,
    waves: [
      [waveGroup('walker', 12, 'any', 1, 2.29)],
      [waveGroup('runner', 12, 'any', 1, 1.52), waveGroup('bucket', 6, 'any', 5, 2.88)],
      [waveGroup('jumper', 9, 'any', 1, 2.27), waveGroup('floater', 6, 'any', 6, 2.88)],
      [waveGroup('big', 6, 'any', 1, 2.88), waveGroup('sign', 6, [2], 10, 1.98)],
      [waveGroup('football', 6, 'any', 1, 3.06), waveGroup('piggy', 7, 'any', 5, 2.67)],
      [waveGroup('cart', 6, 'any', 1, 2.88), waveGroup('rubber', 7, [1], 10, 1.83), waveGroup('shouter', 2, 'any', 14, 8.1)],
      [waveGroup('bucket', 12, 'any', 1, 1.64), waveGroup('runner', 12, [3], 12, 0.83), waveGroup('floater', 6, 'any', 18, 2.16)],
      [waveGroup('big', 6, 'any', 1, 3.42), waveGroup('football', 6, 'any', 5, 2.88), waveGroup('sign', 7, [0], 20, 1.5), waveGroup('jumper', 9, [4], 28, 0.96)]
    ]
  },
  29: {
    day: 29, name: 'The longest night', story: 'The longest night, and it rains. Old friends come back to say hello: do not open. The vaccine is almost ready, and so is our coffee.',
    weather: WEATHER.NIGHT_RAIN, lanes: [0, 1, 2, 3, 4], parts: 600, tough: 1.68, strong: 1.6, blocked: [[1, 5, 'puddle'], [3, 5, 'puddle'], [2, 2, 'puddle']], lamps: [[0, 6], [2, 6], [4, 6]], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 11, 'any', 1, 2.4), waveGroup('runner', 6, [0], 12, 1.44)],
      [waveGroup('jumper', 7, 'any', 1, 2.93), waveGroup('piggy', 6, 'any', 4, 3.52), waveGroup('sign', 5, [4], 18, 1.93)],
      [guest(waveGroup('strongman', 1, [1, 3], 1, 0)), waveGroup('bucket', 9, 'any', 4, 2.8), waveGroup('floater', 5, 'any', 12, 3.68)],
      [waveGroup('rubber', 7, 'any', 1, 2.93), waveGroup('football', 5, 'any', 6, 3.68), waveGroup('shouter', 3, 'any', 10, 5.2)],
      [waveGroup('cart', 5, 'any', 1, 3.68), waveGroup('big', 4, [2], 8, 3.17), waveGroup('runner', 9, [1, 3], 22, 1.14)],
      [guest(waveGroup('bus', 1, [0, 1, 2, 3], 1, 0)), waveGroup('walker', 10, 'any', 6, 3.33), waveGroup('jumper', 5, [4], 24, 1.75)],
      [waveGroup('football', 7, 'any', 1, 2.93), waveGroup('floater', 7, 'any', 4, 2.93), waveGroup('piggy', 6, [0], 18, 1.76), waveGroup('bucket', 6, [2], 28, 1.6)],
      [guest(waveGroup('strongman', 1, [1, 3], 1, 0)), waveGroup('big', 5, 'any', 3, 4.2), waveGroup('cart', 4, 'any', 8, 5), waveGroup('rubber', 6, 'any', 14, 3.2), waveGroup('sign', 6, [2], 28, 1.6), waveGroup('football', 5, [0, 4], 36, 1.75), waveGroup('runner', 9, 'any', 42, 0.98)]
    ]
  },
  30: {
    day: 30, name: "The Mayor's parade", story: 'The mayor holds a parade in your honour, {name}, and it goes straight through your wall. Hold on until dawn: the helicopter is in the air!',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 650, tough: 2.31, strong: 1.6, blocked: [[0, 5, 'bench'], [4, 5, 'bench']], lamps: [[1, 6], [3, 6]], opens: [], reward: null, special: null, boss: 'mayor',
    waves: [
      [waveGroup('walker', 14, 'any', 1, 1.62)],
      [waveGroup('runner', 10, 'any', 1, 1.58), waveGroup('jumper', 8, 'any', 5, 2.23)],
      [waveGroup('bucket', 11, 'any', 1, 2.21), waveGroup('sign', 6, [2], 14, 1.8)],
      [waveGroup('floater', 10, 'any', 1, 2.17), waveGroup('piggy', 8, 'any', 4, 2.57)],
      [waveGroup('football', 8, 'any', 1, 2.57), waveGroup('shouter', 3, 'any', 6, 5.2)],
      [waveGroup('rubber', 11, 'any', 1, 2.04), waveGroup('cart', 6, 'any', 5, 3.04)],
      [waveGroup('big', 6, 'any', 1, 3.6), waveGroup('runner', 10, [4], 14, 0.87)],
      [waveGroup('bucket', 10, [0, 1], 1, 1.3), waveGroup('sign', 8, [3, 4], 10, 1.41), waveGroup('football', 6, [2], 20, 1.41)],
      [waveGroup('cart', 6, 'any', 1, 2.88), waveGroup('floater', 8, 'any', 4, 2.4), waveGroup('big', 4, [1, 3], 12, 3), waveGroup('shouter', 3, 'any', 16, 4.4)],
      [waveGroup('mayor', 1, [2], 1, 0), waveGroup('walker', 17, 'any', 4, 2.7), waveGroup('bucket', 8, 'any', 12, 4.11), waveGroup('football', 6, 'any', 24, 4.16), waveGroup('floater', 6, 'any', 34, 4.32), waveGroup('big', 4, 'any', 44, 5.8), waveGroup('runner', 10, [0, 4], 56, 1.43)]
    ]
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
