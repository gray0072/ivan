'use strict';

// School Defence — the 30 days (spec/contracts.md › Data, SPEC › The 30 days): lanes, weather, starting parts, cells where
// nothing is built, what opens, the radio's news, and the waves written by hand. Checked by tools/day-bot.js.
//   waves: a list of waves, each a list of groups. waveGroup(kind, n, lanes, at, gap): n zombies in turn over the lanes
//   (or 'any': spread over all open lanes), the first `at` seconds after the wave's start, then one every `gap` seconds
//   boxes: day 7, the cards on the belt (a shuffled bag)   prebuilt: [kind, lane, col, level] standing from the start
//   tough: the zombies' health of the day, times this (they grow with the posts)
//   easy, hard: the health on that level only, times this
//   pack: { easy, medium, hard }: instead of the level's, so many zombies of an 'any' group walk behind each other in one lane
//   strong: fewer zombies than the yard could send, each (not the bosses) with so many times the health and the parts
//   slam: instead of SLAM_HIT, when a zombie got in: on the first days doing nothing has to be lost
//   breakTime, waveBonus: instead of WAVE_BREAK, WAVE_BONUS   drops: the parts zombies drop, times this   lanterns: free lanterns of day 21
//   supplies: day 28, the boxes of parts that come after a wave   dawn: day 30, the last crowd that comes for the vaccine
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
    weather: WEATHER.CLEAR, lanes: [2], parts: 100, slam: 0.3, blocked: [], opens: ['stone', 'chalk'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 5, 'any', 1, 3)],
      [waveGroup('walker', 8, 'any', 0, 2.2)],
      [waveGroup('walker', 8, 'any', 0, 1.9), waveGroup('walker', 14, 'any', 13, .85)]
    ]
  },
  2: {
    day: 2, name: 'Hold the doors', story: 'The zombies have found two more paths. A broken barricade can be repaired. The insurance does not cover zombies, we asked.',
    weather: WEATHER.CLEAR, lanes: [1, 2, 3], parts: 140, hard: 0.8, slam: 0.3, blocked: [], opens: ['repair', 'level2'], reward: 'upgrades', special: null, boss: null,
    waves: [
      [waveGroup('walker', 8, 'any', 1, 3.2)],
      [waveGroup('walker', 9, 'any', 0, 2.8), waveGroup('walker', 5, [1], 18, 1.4)],
      [waveGroup('walker', 11, 'any', 0, 2.2), waveGroup('walker', 7, [3], 12, 1.1), waveGroup('walker', 8, [1, 2], 23, 1)]
    ]
  },
  3: {
    day: 3, name: 'Late for school', story: 'These zombies were always late for school, and today they run, right past your posts. A wall of desks stops anybody who is in a hurry.',
    weather: WEATHER.CLEAR, lanes: [1, 2, 3], parts: 140, slam: 0.6, tough: 1.09, pack: { easy: 2 }, hard: 0.92, blocked: [[1, 5, 'bench']], opens: ['desk'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 9, 'any', 1, 2.6)],
      [waveGroup('walker', 7, 'any', 0, 2.4), waveGroup('runner', 6, [2], 14, .7)],
      [waveGroup('walker', 7, 'any', 0, 2.4), waveGroup('runner', 11, [1], 8, .6), waveGroup('runner', 11, [3], 20, .6)],
      [waveGroup('walker', 8, 'any', 0, 2.2), waveGroup('runner', 11, [2], 8, .6), waveGroup('runner', 11, [1], 17, .6), waveGroup('runner', 11, [3], 26, .6)]
    ]
  },
  4: {
    day: 4, name: 'The whole yard', story: 'They come along all five paths today. At last the chemistry teacher may use the sticky solution: nobody else ever wanted it.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 220, tough: 1.06, pack: { easy: 2, medium: 2 }, hard: 0.84, strong: 1.17, blocked: [[0, 4, 'bench'], [4, 4, 'bench']], opens: ['chemistry'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 10, 'any', 1, 2.4)],
      [waveGroup('walker', 11, 'any', 0, 2), waveGroup('walker', 7, [0], 11, 1.2), waveGroup('runner', 6, [4], 19, 0.5)],
      [waveGroup('walker', 7, [1, 2], 0, 1.4), waveGroup('walker', 8, [4], 12, 1.3), waveGroup('runner', 7, [0], 22, 0.45)],
      [waveGroup('walker', 14, 'any', 0, 1.6), waveGroup('walker', 7, [1], 12, 0.9), waveGroup('runner', 8, [3], 18, 0.4), waveGroup('walker', 8, [3, 4], 25, 0.8), waveGroup('runner', 6, [0], 30, 0.4)]
    ]
  },
  5: {
    day: 5, name: 'The Strongman', story: 'The circus is missing its Strongman, and he is on his way to you with his dumbbells. All the fire into his lane, and a stone when he lifts one!',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 240, breakTime: 9, tough: 1.05, pack: { easy: 2, medium: 2 }, easy: 0.85, hard: 0.84, strong: 1.33, blocked: [[2, 6, 'sandpit']], opens: [], reward: 'balloon', special: null, boss: 'strongman',
    waves: [
      [waveGroup('walker', 16, 'any', 1, 1.7)],
      [waveGroup('runner', 9, 'any', 0, 2), waveGroup('walker', 12, 'any', 3, 1.8), waveGroup('runner', 8, [4], 20, 0.45)],
      [waveGroup('walker', 19, 'any', 0, 1.5), waveGroup('runner', 9, [0], 11, 0.4), waveGroup('walker', 8, [3], 18, 0.9)],
      [waveGroup('strongman', 1, [1, 2, 3], 2, 0), waveGroup('walker', 21, 'any', 3, 1.52), waveGroup('runner', 8, [4], 16, 0.45), waveGroup('runner', 9, [0], 29, 0.45)]
    ]
  },
  6: {
    day: 6, name: 'Buckets', story: 'The hardware shop had a sale on buckets, and the zombies wear them. Chalk hardly dents a bucket. A water balloon does not mind.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 270, pack: { medium: 7 }, breakTime: 7, tough: 0.68, strong: 1.65, hard: 1.04, blocked: [[0, 6, 'sandpit'], [3, 3, 'bench']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 5, 'any', 1, 5.08)],
      [waveGroup('bucket', 2, 'any', 1, 17.7), waveGroup('walker', 4, 'any', 3.5, 5.28)],
      [waveGroup('runner', 3, [2], 1, 1), waveGroup('bucket', 3, 'any', 7, 7.4), waveGroup('walker', 4, [4], 17.5, 2.63)],
      [waveGroup('walker', 4, [0, 1], 1, 3.34), waveGroup('bucket', 3, [3, 4], 9, 5.1), waveGroup('runner', 4, [2], 23, 0.83)],
      [waveGroup('bucket', 3, 'any', 1, 8.8), waveGroup('walker', 6, 'any', 3.5, 4.59), waveGroup('bucket', 2, [1], 16, 5.55), waveGroup('runner', 4, [3, 4], 25, 1)]
    ]
  },
  7: {
    day: 7, name: 'Delivery day', story: 'Your parents throw boxes over the fence, so building is free today. Take what comes. One box is only warm socks, sorry.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 50, pack: { medium: 6 }, breakTime: 7, tough: 1.1, easy: 0.76, hard: 0.94, strong: 1.2, waveBonus: 15, drops: 0.25, blocked: [[1, 4, 'bench'], [3, 6, 'sandpit']], opens: [], reward: 'craft', special: 'delivery', boss: null,
    boxes: ['chalk', 'chalk', 'chalk', 'chalk', 'desk', 'desk', 'desk', 'balloon'],
    waves: [
      [waveGroup('walker', 23, 'any', 1, 1)],
      [waveGroup('walker', 23, 'any', 1, 0.96), waveGroup('runner', 15, [3], 12.5, 0.41)],
      [waveGroup('bucket', 17, 'any', 1, 1.2), waveGroup('walker', 15, [0], 9, 0.5), waveGroup('walker', 15, [2], 21.5, 0.5)],
      [waveGroup('runner', 16, [1], 1, 0.41), waveGroup('bucket', 18, 'any', 7.5, 0.99), waveGroup('runner', 16, [4], 21.5, 0.41)],
      [waveGroup('walker', 30, 'any', 1, 0.82), waveGroup('bucket', 11, [2], 9, 0.82), waveGroup('bucket', 11, [0], 20, 0.71), waveGroup('runner', 26, 'any', 23.5, 0.36)]
    ]
  },
  8: {
    day: 8, name: 'The first rain', story: 'Rain all day, and the zombies forgot their umbrellas. The chalk is soggy. Jumpers come over your posts, but nobody jumps well on soap.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 290, pack: { medium: 6 }, breakTime: 9, tough: 1.03, strong: 1.21, hard: 0.98, blocked: [[0, 3, 'puddle'], [2, 5, 'puddle'], [4, 4, 'puddle']], opens: ['soap', 'level3'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 8, 'any', 1, 3)],
      [waveGroup('runner', 6, [2], 1, 0.67), waveGroup('walker', 8, 'any', 3.5, 2.32), waveGroup('jumper', 5, [3], 14, 0.6)],
      [waveGroup('bucket', 2, 'any', 1, 8), waveGroup('jumper', 6, [2], 7, 0.6), waveGroup('walker', 4, 'any', 8, 2.25), waveGroup('runner', 7, [4], 18, 0.51)],
      [waveGroup('walker', 7, 'any', 1, 2.83), waveGroup('jumper', 6, [1], 8, 0.51), waveGroup('jumper', 7, [3], 17, 0.51)],
      [waveGroup('bucket', 3, 'any', 0, 4.5), waveGroup('jumper', 7, 'any', 3, 2.57), waveGroup('jumper', 6, [4], 12, 0.51), waveGroup('runner', 11, [0], 20, 0.41), waveGroup('jumper', 6, [2], 27, 0.47)]
    ]
  },
  9: {
    day: 9, name: 'Road works', story: 'The road signs are gone, and now we know who has them. Straight shots hit the sign: throw over it, or knock it down with a stone.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 280, pack: { medium: 2 }, breakTime: 10, tough: 1.12, easy: 0.88, hard: 1.08, strong: 1.25, blocked: [[1, 3, 'sandpit'], [3, 5, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 12, 'any', 1, 1.95), waveGroup('runner', 5, 'any', 14, 1.85)],
      [waveGroup('sign', 6, 'any', 1, 3.41), waveGroup('walker', 14, 'any', 3, 1.56), waveGroup('runner', 10, [4], 12, 0.35)],
      [waveGroup('jumper', 9, 'any', 1, 1.94), waveGroup('sign', 6, [3], 10.5, 1.41), waveGroup('walker', 9, [0], 21, 0.8)],
      [waveGroup('bucket', 11, 'any', 1, 1.8), waveGroup('runner', 8, [2], 12.5, 0.5), waveGroup('sign', 5, 'any', 16, 2.34), waveGroup('runner', 6, [4], 26.5, 0.5)],
      [waveGroup('sign', 7, 'any', 1, 2.82), waveGroup('walker', 16, 'any', 3.5, 1.35), waveGroup('sign', 5, [1], 14, 1.36), waveGroup('jumper', 10, [3, 4], 24, 0.5), waveGroup('runner', 10, [2], 26, 0.35)]
    ]
  },
  10: {
    day: 10, name: 'The School Bus', story: 'The school bus is on time today. That is how we knew something was wrong. It lets zombies out at the gate, now here, now there.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 290, pack: { medium: 3 }, breakTime: 8, easy: 0.88, tough: 0.64, strong: 1.75, hard: 1.17, blocked: [[0, 5, 'bench'], [4, 5, 'bench']], opens: [], reward: 'pe', special: null, boss: 'bus',
    waves: [
      [waveGroup('walker', 6, 'any', 1, 4.22)],
      [waveGroup('runner', 3, [0], 1, 1), waveGroup('bucket', 4, 'any', 5.5, 5.98), waveGroup('runner', 6, [3], 17.5, 0.64)],
      [waveGroup('sign', 4, 'any', 1, 5.08), waveGroup('walker', 5, [1], 9, 2.15), waveGroup('jumper', 4, [4], 21, 1)],
      [waveGroup('bucket', 6, 'any', 1, 3.88), waveGroup('runner', 5, [2], 10.5, 0.88), waveGroup('jumper', 4, 'any', 21, 2.82)],
      [waveGroup('bus', 1, [0, 1, 2, 3], 1, 0), waveGroup('walker', 9, 'any', 7, 5.36), waveGroup('jumper', 2, [0], 17.5, 1.5), waveGroup('jumper', 3, [4], 33.5, 1.08), waveGroup('runner', 7, [4], 35.5, 0.64)]
    ]
  },
  11: {
    day: 11, name: 'Two for one', story: 'Rain, and petrol is expensive: some zombies ride on others. When the big one sits down, the small one runs on.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 270, breakTime: 7, tough: 1.31, pack: { easy: 1, medium: 3 }, easy: 0.81, hard: 1.17, strong: 1.05, blocked: [[1, 5, 'puddle'], [2, 2, 'puddle'], [3, 5, 'puddle']], opens: ['tennis'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 8, 'any', 1, 1.64), waveGroup('runner', 9, [3], 12, 0.29)],
      [waveGroup('piggy', 8, 'any', 1, 2.27), waveGroup('runner', 15, [1], 12, 0.28)],
      [waveGroup('bucket', 7, 'any', 1, 2.17), waveGroup('piggy', 7, [3], 7, 1.33), waveGroup('runner', 18, [0], 18, 0.23)],
      [waveGroup('runner', 23, 'any', 1, 0.79), waveGroup('sign', 8, 'any', 5, 1.78), waveGroup('runner', 21, [4], 14, 0.2), waveGroup('piggy', 7, [2], 22, 0.85)],
      [waveGroup('piggy', 15, 'any', 0, 1.25), waveGroup('walker', 20, 'any', 3, 0.89), waveGroup('piggy', 8, [1], 14, 0.76), waveGroup('runner', 27, [4], 20, 0.19), waveGroup('runner', 24, [0], 27, 0.18)]
    ]
  },
  12: {
    day: 12, name: 'Heavy steps', story: 'That is not thunder, {name}, that is the Big Guys. Walls, many shooters and a sticky puddle help. Books would too, but the library opens tomorrow.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 340, tough: 1.05, pack: { easy: 8, medium: 7 }, breakTime: 7, hard: 1.1, easy: 0.8, strong: 1.4, blocked: [[0, 4, 'sandpit'], [2, 6, 'bench'], [4, 2, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 12, 'any', 1, 1.21)],
      [waveGroup('big', 2, 'any', 1, 7.02), waveGroup('walker', 10, 'any', 2.5, 1.54), waveGroup('runner', 7, [3], 12, 0.41)],
      [waveGroup('big', 4, 'any', 1, 3.18), waveGroup('sign', 8, 'any', 3.5, 1.55), waveGroup('jumper', 9, [1], 15.5, 0.41), waveGroup('runner', 11, [1], 12.5, 0.35)],
      [waveGroup('bucket', 11, 'any', 1, 1.4), waveGroup('piggy', 6, [0, 1], 8.5, 1.02), waveGroup('big', 3, [2, 3], 12, 2.4), waveGroup('piggy', 4, [4], 19, 1.21)],
      [waveGroup('runner', 12, [2], 1, 0.35), waveGroup('big', 4, 'any', 5.5, 3.2), waveGroup('walker', 9, [4], 11, 0.73), waveGroup('runner', 11, [1], 20, 0.38)],
      [waveGroup('big', 5, 'any', 1, 2.51), waveGroup('bucket', 15, 'any', 3, 1.11), waveGroup('jumper', 14, [0, 1], 19, 0.34), waveGroup('runner', 14, [4], 20.5, 0.31)]
    ]
  },
  13: {
    day: 13, name: 'Library day', story: 'Rain, but the library is open. An encyclopedia is heavy, and that is its best side. No late fees for zombies today.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 320, breakTime: 7, tough: 1.03, pack: { easy: 3, medium: 2 }, easy: 0.92, hard: 1.15, strong: 1.43, blocked: [[0, 5, 'puddle'], [2, 4, 'puddle'], [3, 1, 'puddle'], [4, 6, 'puddle']], opens: ['books'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 6, 'any', 1, 2.33), waveGroup('big', 2, 'any', 2, 3)],
      [waveGroup('big', 4, 'any', 1, 3.25), waveGroup('runner', 7, [2], 9, 0.46)],
      [waveGroup('sign', 6, 'any', 1, 2.64), waveGroup('big', 2, [0], 8, 2), waveGroup('bucket', 4, [4], 12, 2.13)],
      [waveGroup('piggy', 5, 'any', 1, 3), waveGroup('big', 6, 'any', 4, 2.52), waveGroup('runner', 11, [3], 20, 0.38)],
      [waveGroup('bucket', 5, 'any', 1, 3.25), waveGroup('big', 4, [1], 8, 2), waveGroup('jumper', 6, [3], 14, 0.6), waveGroup('big', 3, 'any', 18, 2)],
      [waveGroup('big', 6, 'any', 0, 2.42), waveGroup('bucket', 10, 'any', 3, 1.65), waveGroup('big', 3, [2], 6, 2), waveGroup('runner', 13, [1], 24, 0.38)]
    ]
  },
  14: {
    day: 14, name: 'Slingshot day', story: 'No new posts today: the builders are asleep on the desks. Your shots are four times as strong, {name}. The PE teacher calls it a test.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 80, pack: { medium: 4 }, tough: 1.18, easy: 0.97, breakTime: 9, hard: 1.2, strong: 1.46, waveBonus: 15, drops: 0, blocked: [], opens: [], reward: 'cook', special: 'slingshot', boss: null,
    prebuilt: [['desk', 0, 3, 2], ['desk', 1, 3, 2], ['desk', 2, 3, 2], ['desk', 3, 3, 2], ['desk', 4, 3, 2],
      ['soap', 0, 5, 1], ['soap', 1, 5, 1], ['soap', 2, 5, 1], ['soap', 3, 5, 1], ['soap', 4, 5, 1]],
    waves: [
      [waveGroup('walker', 6, 'any', 1, 2.04)],
      [waveGroup('runner', 8, 'any', 1, 1.62), waveGroup('walker', 6, [3], 6.5, 1.11)],
      [waveGroup('jumper', 8, 'any', 1, 1.62), waveGroup('bucket', 6, [1], 8, 1.38), waveGroup('sign', 4, 'any', 13, 1.69)],
      [waveGroup('piggy', 8, 'any', 1, 2.01), waveGroup('bucket', 8, [4], 9.5, 1.11), waveGroup('big', 2, 'any', 15.5, 3.13)],
      [waveGroup('runner', 9, [0], 1, 0.48), waveGroup('runner', 9, [2], 11, 0.48), waveGroup('big', 6, 'any', 6.5, 2.49)],
      [waveGroup('big', 3, 'any', 1, 1.5), waveGroup('bucket', 13, 'any', 3.5, 1.09), waveGroup('jumper', 12, [3, 4], 16.5, 0.41), waveGroup('runner', 12, 'any', 23, 0.48)]
    ]
  },
  15: {
    day: 15, name: 'The Rock Star', story: 'A concert in your yard tonight, and tickets cannot be returned. When the guitar goes up, throw a stone. Critics do the same.',
    weather: WEATHER.CLEAR, dusk: true, lanes: [0, 1, 2, 3, 4], parts: 450, breakTime: 7, tough: 1.35, pack: { easy: 5, medium: 2 }, easy: 0.95, hard: 1.07, strong: 1.55, blocked: [[1, 6, 'bench'], [3, 6, 'bench']], opens: ['pick3'], reward: 'masteries', special: null, boss: 'rockstar',
    waves: [
      [waveGroup('walker', 11, 'any', 1, 1.48), waveGroup('runner', 8, [2], 9.5, 0.44)],
      [waveGroup('runner', 11, 'any', 1, 1.17), waveGroup('bucket', 10, 'any', 5, 1.64)],
      [waveGroup('big', 3, 'any', 1, 3.12), waveGroup('sign', 10, 'any', 3.5, 1.4), waveGroup('runner', 10, [0], 16, 0.45)],
      [waveGroup('piggy', 11, 'any', 1, 1.64), waveGroup('jumper', 9, [4], 9.5, 0.44), waveGroup('bucket', 9, [1], 19, 0.82)],
      [waveGroup('runner', 12, [1], 1, 0.43), waveGroup('runner', 13, [3], 8, 0.43), waveGroup('big', 7, 'any', 11, 1.53)],
      [waveGroup('rockstar', 1, [1, 2, 3], 2, 0), waveGroup('runner', 15, 'any', 4, 1.35), waveGroup('walker', 15, 'any', 6.5, 1.35), waveGroup('runner', 11, [0, 4], 23.5, 0.45), waveGroup('bucket', 11, 'any', 28.5, 1.29)]
    ]
  },
  16: {
    day: 16, name: 'Lights out', story: 'The street lights are off: the electrician is a zombie too. Your posts do not shoot into the dark, so aim at the eyes, {name}.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 450, breakTime: 7, tough: 1.37, pack: { easy: 8, medium: 3 }, hard: 1.07, strong: 1.6, blocked: [[2, 5, 'sandpit']], lamps: [[2, 6]], opens: ['static', 'pick6'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 13, 'any', 1, 1.56)],
      [waveGroup('bucket', 7, 'any', 1, 2.03), waveGroup('walker', 8, 'any', 2.5, 1.8), waveGroup('big', 2, 'any', 6, 6)],
      [waveGroup('jumper', 8, 'any', 1, 1.65), waveGroup('runner', 12, [2], 11, 0.5)],
      [waveGroup('sign', 9, 'any', 1, 1.82), waveGroup('walker', 8, [1], 8, 0.7), waveGroup('big', 3, [3], 9, 2.2)],
      [waveGroup('piggy', 10, 'any', 1, 1.82), waveGroup('big', 4, 'any', 5, 3.12), waveGroup('runner', 10, [0], 19, 0.5)],
      [waveGroup('big', 4, 'any', 1, 2.5), waveGroup('bucket', 18, 'any', 3.5, 1.16), waveGroup('jumper', 10, [0, 4], 17, 0.5), waveGroup('runner', 14, [2], 23, 0.33)]
    ]
  },
  17: {
    day: 17, name: 'Up in the air', story: 'Zombies float over the walls today: the balloon seller gave a discount. One stone, one pop, one very surprised zombie.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 475, tough: 1.74, pack: { easy: 3, medium: 3 }, breakTime: 7, hard: 1.1, strong: 1.52, blocked: [[0, 4, 'bench'], [4, 5, 'sandpit']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('floater', 6, 'any', 1, 2.12), waveGroup('walker', 12, 'any', 9.5, 0.8)],
      [waveGroup('walker', 19, 'any', 1, 0.74), waveGroup('floater', 7, 'any', 4.5, 1.72)],
      [waveGroup('bucket', 15, 'any', 1, 0.93), waveGroup('floater', 8, [2], 8.5, 0.93), waveGroup('runner', 13, [4], 16.5, 0.35)],
      [waveGroup('sign', 15, 'any', 1, 0.83), waveGroup('piggy', 10, [0], 8.5, 0.67), waveGroup('floater', 8, 'any', 14, 0.95)],
      [waveGroup('floater', 16, 'any', 1, 0.93), waveGroup('jumper', 15, [1], 7, 0.4), waveGroup('big', 6, 'any', 9.5, 1.23)],
      [waveGroup('big', 5, 'any', 1, 2), waveGroup('bucket', 20, [1, 3], 4.5, 0.63), waveGroup('floater', 13, [0, 4], 14, 0.74), waveGroup('runner', 17, [2], 20.5, 0.37)]
    ]
  },
  18: {
    day: 18, name: 'Rubber suits', story: 'Rain, and some zombies have dressed for it. A rubber suit laughs at water, soap and glue. It does not laugh at a book.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 475, tough: 1.96, pack: { easy: 5, medium: 3 }, breakTime: 6, hard: 1.13, strong: 1.6, blocked: [[1, 4, 'puddle'], [3, 5, 'puddle'], [2, 2, 'puddle']], opens: ['band'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('rubber', 4, 'any', 1, 3.48), waveGroup('walker', 6, 'any', 11, 1.64)],
      [waveGroup('walker', 8, 'any', 1, 1.76), waveGroup('rubber', 5, 'any', 3, 2.72), waveGroup('floater', 3, 'any', 7, 1.76)],
      [waveGroup('jumper', 10, 'any', 1, 1.21), waveGroup('rubber', 5, [3], 7, 1.36)],
      [waveGroup('bucket', 10, 'any', 1, 1.3), waveGroup('floater', 7, 'any', 6, 1.5), waveGroup('runner', 6, [0], 17, 0.44)],
      [waveGroup('rubber', 7, 'any', 1, 1.58), waveGroup('piggy', 6, [1], 7, 1.23), waveGroup('walker', 11, [3], 10.5, 0.53), waveGroup('floater', 3, 'any', 12.5, 1.32)],
      [waveGroup('big', 2, 'any', 1, 3.52), waveGroup('sign', 6, 'any', 3, 2.02), waveGroup('walker', 12, [2, 4], 8, 0.53), waveGroup('rubber', 6, [4], 16, 1.01)],
      [waveGroup('rubber', 10, 'any', 1, 1.19), waveGroup('walker', 14, [2], 7, 0.53), waveGroup('floater', 7, 'any', 11, 1.32), waveGroup('rubber', 6, [0, 3], 19.5, 1.03)]
    ]
  },
  19: {
    day: 19, name: 'Louder!', story: 'A zombie has found a megaphone. The others hurry, just to get away from it. Make it quiet first.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 500, breakTime: 7, tough: 1.66, pack: { easy: 8, medium: 4 }, hard: 1.13, strong: 1.6, blocked: [[2, 4, 'bench'], [4, 3, 'sandpit']], lamps: [[1, 6], [3, 6]], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('shouter', 2, [2], 1, 6.53), waveGroup('walker', 12, 'any', 2.5, 1.11)],
      [waveGroup('shouter', 1, [1], 1, 10.23), waveGroup('walker', 8, [1], 2, 1.26), waveGroup('bucket', 6, 'any', 11.5, 1.69)],
      [waveGroup('runner', 12, 'any', 1, 0.94), waveGroup('shouter', 2, 'any', 3.5, 4.35), waveGroup('sign', 8, [3], 13.5, 0.87)],
      [waveGroup('piggy', 10, 'any', 1, 1.12), waveGroup('jumper', 10, [0], 7.5, 0.47), waveGroup('shouter', 2, [0], 8.5, 5)],
      [waveGroup('shouter', 3, [2, 4], 1, 5.51), waveGroup('big', 5, [2, 4], 2.5, 2.35), waveGroup('floater', 6, 'any', 15, 1.57)],
      [waveGroup('bucket', 13, 'any', 1, 1.33), waveGroup('shouter', 4, 'any', 4.5, 3.39), waveGroup('rubber', 6, [1], 16.5, 0.93)],
      [waveGroup('big', 4, 'any', 1, 2.41), waveGroup('shouter', 4, 'any', 3.5, 3.05), waveGroup('walker', 17, 'any', 4, 0.81), waveGroup('runner', 10, [3], 17.5, 0.47), waveGroup('sign', 8, [0], 23.5, 0.73)]
    ]
  },
  20: {
    day: 20, name: 'The Digger', story: 'The Digger has come to repair the road, only eight years late. Straight shots hit its bucket: use books and balloons.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 500, easy: 0.9, tough: 1.83, breakTime: 7, hard: 0.95, strong: 1.6, blocked: [[0, 5, 'sandpit'], [2, 6, 'sandpit'], [4, 5, 'sandpit']], opens: [], reward: 'physics', special: null, boss: 'digger',
    waves: [
      [waveGroup('sign', 5, 'any', 1, 2.36), waveGroup('walker', 7, 'any', 3.5, 1.76)],
      [waveGroup('bucket', 9, 'any', 1, 1.58), waveGroup('runner', 7, [2], 9, 0.46)],
      [waveGroup('big', 4, 'any', 1, 2.64), waveGroup('jumper', 7, [4], 7.5, 0.46), waveGroup('floater', 5, 'any', 13.5, 1.76)],
      [waveGroup('sign', 9, 'any', 1, 1.34), waveGroup('bucket', 6, [0], 9, 1.19), waveGroup('shouter', 2, [0], 9.5, 5.81)],
      [waveGroup('rubber', 8, 'any', 1, 1.63), waveGroup('piggy', 7, [3], 7.5, 1.29), waveGroup('floater', 5, 'any', 16, 1.38)],
      [waveGroup('big', 6, 'any', 1, 2.2), waveGroup('sign', 9, [1], 7.5, 0.99), waveGroup('runner', 10, [4], 20.5, 0.46)],
      [waveGroup('digger', 1, [1, 2, 3], 2, 0), waveGroup('bucket', 12, 'any', 5.6, 2.6), waveGroup('walker', 14, 'any', 8.4, 1.95), waveGroup('sign', 7, [0, 4], 26.6, 2.03), waveGroup('shouter', 2, 'any', 30.1, 8.13)]
    ]
  },
  21: {
    day: 21, name: 'Blackout', story: 'The school is dark: somebody plugged in the kettle, the heater and the aquarium at once. You have a few lanterns. Choose what you want to see.',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 500, tough: 1.64, pack: { easy: 5, medium: 4 }, breakTime: 7, hard: 1.22, strong: 1.6, blocked: [[1, 5, 'bench'], [3, 4, 'bench']], lamps: [[2, 7]], lanterns: 5, opens: [], reward: 'drone', special: 'blackout', boss: null,
    waves: [
      [waveGroup('walker', 13, 'any', 1, 1.32)],
      [waveGroup('bucket', 8, [0, 1], 1, 1.43), waveGroup('runner', 8, [4], 12.5, 0.5)],
      [waveGroup('jumper', 10, [3, 4], 1, 0.5), waveGroup('sign', 7, 'any', 8, 1.51)],
      [waveGroup('big', 6, 'any', 1, 1.86), waveGroup('floater', 8, 'any', 6.5, 1.4), waveGroup('walker', 12, [2], 14.5, 0.63)],
      [waveGroup('piggy', 11, 'any', 1, 1.2), waveGroup('rubber', 9, [1], 9.5, 0.86)],
      [waveGroup('runner', 14, [0, 4], 1, 0.5), waveGroup('shouter', 4, 'any', 6.5, 3.12), waveGroup('bucket', 13, 'any', 8, 1.12)],
      [waveGroup('big', 5, 'any', 1, 2.4), waveGroup('rubber', 14, 'any', 3.5, 1.1), waveGroup('jumper', 12, [2], 14.5, 0.5), waveGroup('floater', 9, 'any', 20.5, 1.08), waveGroup('sign', 9, [3], 26.5, 0.79)]
    ]
  },
  22: {
    day: 22, name: 'Match day', story: 'The football team is back and charges at the first thing it sees. Soap on the field is against the rules. The referee is asleep.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 525, breakTime: 7, tough: 1.47, pack: { easy: 8, medium: 4 }, hard: 1.1, strong: 1.6, blocked: [[2, 4, 'puddle']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('football', 2, 'any', 1, 5.93), waveGroup('walker', 8, 'any', 5, 1.77)],
      [waveGroup('football', 5, 'any', 1, 2.75), waveGroup('runner', 7, [1], 9.5, 0.5)],
      [waveGroup('football', 4, [3], 1, 1.91), waveGroup('bucket', 8, 'any', 5, 1.77), waveGroup('shouter', 2, [3], 6.5, 6.32)],
      [waveGroup('big', 4, 'any', 1, 3.5), waveGroup('rubber', 5, 'any', 3, 2.6), waveGroup('floater', 5, 'any', 6.5, 2.12)],
      [waveGroup('football', 7, 'any', 1, 2.34), waveGroup('sign', 6, 'any', 6.5, 1.9), waveGroup('big', 3, 'any', 9, 3)],
      [waveGroup('big', 7, 'any', 1, 2), waveGroup('football', 6, [0], 11, 1.5), waveGroup('rubber', 6, [4], 14, 1.1), waveGroup('jumper', 8, [4], 21, 0.5)],
      [waveGroup('football', 8, 'any', 1, 2.14), waveGroup('rubber', 10, 'any', 3.5, 1.7), waveGroup('football', 5, [2], 17.5, 1.17), waveGroup('big', 3, [1, 3], 16, 2), waveGroup('runner', 10, [1, 3], 23.5, 0.5), waveGroup('shouter', 2, 'any', 25, 4.68)]
    ]
  },
  23: {
    day: 23, name: 'Shopping trip', story: 'Everything is half price, and the zombies have taken the carts. A cart flattens the first post it meets, so give it a cheap one.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 525, tough: 1.84, pack: { easy: 8, medium: 4 }, breakTime: 6, hard: 1.08, strong: 1.6, blocked: [[0, 4, 'puddle'], [2, 6, 'puddle'], [4, 3, 'puddle']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('cart', 2, 'any', 1, 5.81), waveGroup('walker', 10, 'any', 5.5, 0.99)],
      [waveGroup('cart', 3, 'any', 1, 2.59), waveGroup('big', 3, 'any', 4, 3.36), waveGroup('runner', 9, 'any', 7, 0.77)],
      [waveGroup('cart', 3, [1], 1, 2.84), waveGroup('rubber', 6, [1], 5.5, 1.19), waveGroup('bucket', 8, 'any', 8, 1.19)],
      [waveGroup('floater', 7, 'any', 1, 1.36), waveGroup('sign', 10, 'any', 2.5, 0.99), waveGroup('football', 3, [4], 15, 1.4)],
      [waveGroup('cart', 6, 'any', 1, 1.54), waveGroup('rubber', 8, 'any', 3.5, 1.19), waveGroup('shouter', 2, 'any', 8, 5.23), waveGroup('jumper', 6, [2], 13.5, 0.41)],
      [waveGroup('big', 6, 'any', 1, 1.66), waveGroup('cart', 3, [3], 8, 1.51), waveGroup('rubber', 10, [0], 15, 0.64)],
      [waveGroup('cart', 8, 'any', 1, 1.12), waveGroup('bucket', 13, 'any', 4, 0.83), waveGroup('football', 5, [2], 12, 1.01), waveGroup('big', 2, 'any', 7, 1.94), waveGroup('runner', 14, [0, 4], 18.5, 0.35)]
    ]
  },
  24: {
    day: 24, name: 'Science fair', story: 'Night, rain and a science fair: what could go wrong? Wet zombies conduct electricity very well. Please write that down.',
    weather: WEATHER.NIGHT_RAIN, lanes: [0, 1, 2, 3, 4], parts: 500, tough: 1.76, pack: { easy: 8, medium: 7 }, breakTime: 5, hard: 1.18, strong: 1.6, blocked: [[1, 6, 'puddle'], [3, 2, 'puddle']], lamps: [[0, 6], [2, 6], [4, 6]], opens: ['foam'], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 12, [2], 1, 0.78)],
      [waveGroup('bucket', 7, [1], 1, 1.23), waveGroup('walker', 9, [3], 9.5, 0.77)],
      [waveGroup('floater', 5, 'any', 1, 2.05), waveGroup('jumper', 9, [0], 6, 0.5)],
      [waveGroup('bucket', 8, [2, 3], 1, 1.15), waveGroup('rubber', 6, [2, 3], 5, 1.3), waveGroup('sign', 6, [4], 10.5, 1.1)],
      [waveGroup('runner', 13, 'any', 1, 0.87), waveGroup('piggy', 6, [4], 4, 1.35), waveGroup('shouter', 3, 'any', 8, 3.8)],
      [waveGroup('rubber', 8, 'any', 1, 1.6), waveGroup('football', 6, [1], 9, 1.15), waveGroup('bucket', 9, [3], 16, 0.9)],
      [waveGroup('bucket', 11, [0, 2, 4], 1, 1.05), waveGroup('big', 4, [1, 3], 4, 2), waveGroup('piggy', 6, [1, 3], 6, 1.6), waveGroup('floater', 8, 'any', 16.5, 1.25)],
      [waveGroup('big', 4, 'any', 1, 2.1), waveGroup('rubber', 11, [1, 2], 5, 0.9), waveGroup('bucket', 11, [3, 4], 12, 0.87), waveGroup('piggy', 6, [0], 19, 1.2), waveGroup('runner', 11, 'any', 25, 0.6)]
    ]
  },
  25: {
    day: 25, name: 'The Circus', story: 'The circus has parked at your gate and shoots zombies from a cannon. A stone brings them down early. Clapping is not required.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 550, tough: 2.13, pack: { easy: 4, medium: 2 }, breakTime: 7, hard: 1.22, strong: 1.6, blocked: [[0, 6, 'bench'], [4, 6, 'bench']], opens: [], reward: 'head', special: null, boss: 'circus',
    waves: [
      [waveGroup('jumper', 9, 'any', 1, 1.37), waveGroup('floater', 3, 'any', 6.5, 2.52)],
      [waveGroup('piggy', 10, 'any', 1, 1.04), waveGroup('runner', 8, [2], 9, 0.42)],
      [waveGroup('big', 5, 'any', 1, 1.91), waveGroup('floater', 7, 'any', 4.5, 1.33)],
      [waveGroup('football', 6, 'any', 1, 1.57), waveGroup('jumper', 9, [3], 6.5, 0.42), waveGroup('shouter', 2, [3], 7.5, 5.1)],
      [waveGroup('rubber', 8, 'any', 1, 1.16), waveGroup('cart', 4, 'any', 4.5, 2.77), waveGroup('floater', 5, [1], 13, 0.97)],
      [waveGroup('bucket', 12, 'any', 1, 0.91), waveGroup('piggy', 7, [0], 9, 0.71), waveGroup('jumper', 8, [4], 16.5, 0.42)],
      [waveGroup('big', 6, 'any', 1, 1.73), waveGroup('sign', 8, 'any', 3, 1.26), waveGroup('football', 5, [2], 14, 0.88)],
      [waveGroup('circus', 1, [2], 1, 0), waveGroup('walker', 17, 'any', 3, 1.02), waveGroup('bucket', 10, 'any', 8, 1.44), waveGroup('big', 3, 'any', 5, 2.52), waveGroup('floater', 6, 'any', 15.5, 1.87), waveGroup('runner', 10, [1, 3], 28, 0.42)]
    ]
  },
  26: {
    day: 26, name: 'Rush hour', story: 'Everybody is running to work, and nobody remembers where it is. Many of them, and very fast.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 520, tough: 1.87, pack: { easy: 8, medium: 2 }, hard: 0.98, strong: 1.6, breakTime: 5, blocked: [[2, 5, 'bench']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('runner', 10, 'any', 1, 1.06)],
      [waveGroup('football', 5, 'any', 1, 1.83), waveGroup('runner', 9, [1], 6.5, 0.5)],
      [waveGroup('runner', 13, [3], 1, 0.44), waveGroup('shouter', 3, 'any', 2.5, 3.43), waveGroup('jumper', 13, 'any', 5, 0.8)],
      [waveGroup('piggy', 14, 'any', 1, 0.92), waveGroup('football', 8, [0], 8, 0.83)],
      [waveGroup('runner', 28, 'any', 1, 0.51), waveGroup('shouter', 6, 'any', 3.5, 1.97)],
      [waveGroup('football', 15, 'any', 1, 0.9), waveGroup('floater', 15, 'any', 3.5, 0.86)],
      [waveGroup('runner', 22, [2], 1, 0.31), waveGroup('jumper', 20, [4], 6.5, 0.31), waveGroup('football', 11, [1], 12.5, 0.6)],
      [waveGroup('football', 22, 'any', 1, 0.7), waveGroup('runner', 40, 'any', 3.5, 0.35), waveGroup('shouter', 10, 'any', 6.5, 1.1), waveGroup('piggy', 18, [0, 3], 14.5, 0.56)]
    ]
  },
  27: {
    day: 27, name: 'Iron day', story: 'The scrap yard is empty: the zombies are wearing it. Buckets, signs, carts. Heavy books beat iron, and always have.',
    weather: WEATHER.RAIN, lanes: [0, 1, 2, 3, 4], parts: 575, tough: 1.73, pack: { easy: 8, medium: 4 }, breakTime: 6, hard: 1.07, strong: 1.6, blocked: [[0, 3, 'puddle'], [1, 6, 'puddle'], [3, 5, 'puddle'], [4, 4, 'puddle']], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('bucket', 8, 'any', 1, 1.52)],
      [waveGroup('sign', 8, 'any', 1, 1.43), waveGroup('big', 3, [2], 6, 2.5)],
      [waveGroup('cart', 4, 'any', 1, 2.5), waveGroup('rubber', 4, 'any', 3, 2.19)],
      [waveGroup('big', 4, 'any', 1, 2.39), waveGroup('sign', 6, [4], 5, 1.04)],
      [waveGroup('bucket', 10, 'any', 1, 1.18), waveGroup('rubber', 5, [1], 5, 1.49), waveGroup('football', 3, [4], 10.5, 1.49)],
      [waveGroup('cart', 5, 'any', 1, 2.29), waveGroup('big', 3, [3], 6, 1.71), waveGroup('sign', 7, [0], 13, 0.95)],
      [waveGroup('rubber', 11, 'any', 1, 1.02), waveGroup('shouter', 2, 'any', 3, 6.84), waveGroup('bucket', 9, [1, 2], 9.5, 0.66)],
      [waveGroup('big', 3, 'any', 1, 2.5), waveGroup('cart', 5, 'any', 3, 2.29), waveGroup('bucket', 14, 'any', 5, 0.75), waveGroup('sign', 9, [3, 4], 15.5, 0.66), waveGroup('rubber', 5, [0], 19.5, 1.1)]
    ]
  },
  28: {
    day: 28, name: 'The last supplies', story: 'These are the last boxes of parts, {name}: one now, the others over the fence later. Zombies drop nothing today. Count twice, the maths teacher is watching.',
    weather: WEATHER.CLEAR, lanes: [0, 1, 2, 3, 4], parts: 700, supplies: [{ after: 3, parts: 400 }, { after: 6, parts: 400 }], tough: 1.96, pack: { easy: 8, medium: 6 }, breakTime: 4, hard: 0.84, strong: 1.6, waveBonus: 0, drops: 0, blocked: [[2, 3, 'sandpit']], opens: [], reward: null, special: 'supplies', boss: null,
    waves: [
      [waveGroup('walker', 8, 'any', 1, 1.26)],
      [waveGroup('runner', 9, 'any', 1, 0.84), waveGroup('bucket', 5, 'any', 3, 1.58)],
      [waveGroup('jumper', 7, 'any', 1, 1.25), waveGroup('floater', 5, 'any', 3.5, 1.58)],
      [waveGroup('big', 5, 'any', 1, 1.58), waveGroup('sign', 4, [2], 6, 1.08)],
      [waveGroup('football', 6, 'any', 1, 1.68), waveGroup('rubber', 6, 'any', 3, 1.46)],
      [waveGroup('cart', 5, 'any', 1, 1.58), waveGroup('rubber', 7, [1], 6, 1), waveGroup('shouter', 2, 'any', 8, 4.45)],
      [waveGroup('big', 3, 'any', 1, 1.41), waveGroup('bucket', 11, 'any', 1, 0.9), waveGroup('runner', 12, [3], 7, 0.35), waveGroup('floater', 7, 'any', 9, 1.06)],
      [waveGroup('football', 8, 'any', 1, 2.4), waveGroup('sign', 7, [0], 10, 1.66), waveGroup('rubber', 6, 'any', 14, 2.26), waveGroup('runner', 12, [2], 22, 0.7), waveGroup('jumper', 9, [4], 28, 0.7)]
    ]
  },
  29: {
    day: 29, name: 'The longest night', story: 'The longest night, and it rains. Old friends come back to say hello: do not open. The vaccine is almost ready, and so is our coffee.',
    weather: WEATHER.NIGHT_RAIN, lanes: [0, 1, 2, 3, 4], parts: 600, tough: 1.97, pack: { easy: 8, medium: 6 }, breakTime: 6, hard: 1.04, strong: 1.6, blocked: [[1, 5, 'puddle'], [3, 5, 'puddle'], [2, 2, 'puddle']], lamps: [[0, 6], [2, 6], [4, 6]], opens: [], reward: null, special: null, boss: null,
    waves: [
      [waveGroup('walker', 9, 'any', 1, 1.68), waveGroup('runner', 5, [0], 8.5, 0.45)],
      [waveGroup('jumper', 5, 'any', 1, 2.06), waveGroup('piggy', 5, 'any', 3, 2.48), waveGroup('sign', 4, [4], 13, 1.36)],
      [guest(waveGroup('strongman', 1, [1, 3], 1, 0)), waveGroup('bucket', 8, 'any', 3, 1.76), waveGroup('floater', 5, 'any', 8.5, 2.58)],
      [waveGroup('rubber', 5, 'any', 1, 2.06), waveGroup('football', 4, 'any', 4.5, 2.58), waveGroup('shouter', 4, 'any', 7.5, 2.9)],
      [waveGroup('cart', 4, 'any', 1, 2.58), waveGroup('big', 3, [2], 6, 2.22), waveGroup('runner', 9, [1, 3], 16, 0.41)],
      [guest(waveGroup('bus', 1, [0, 1, 2, 3], 1, 0)), waveGroup('walker', 9, 'any', 4.5, 2.13), waveGroup('jumper', 4, [4], 17, 0.45)],
      [waveGroup('football', 7, 'any', 1, 1.82), waveGroup('floater', 7, 'any', 3, 1.82), waveGroup('piggy', 5, [0], 13, 1.23), waveGroup('bucket', 6, [2], 20, 0.97)],
      [guest(waveGroup('strongman', 1, [1, 3], 1, 0)), waveGroup('big', 5, 'any', 2.5, 2.47), waveGroup('cart', 4, 'any', 6, 3.51), waveGroup('rubber', 6, 'any', 10, 1.94), waveGroup('sign', 6, [2], 20, 0.97), waveGroup('football', 4, [0, 4], 26, 1.22), waveGroup('runner', 9, 'any', 30, 0.62)]
    ]
  },
  30: {
    day: 30, name: "The Mayor's parade", story: 'The mayor holds a parade in your honour, {name}, and it goes straight through your wall. Hold on until dawn: the helicopter is in the air!',
    weather: WEATHER.NIGHT, lanes: [0, 1, 2, 3, 4], parts: 650, pack: { medium: 2 }, tough: 2.07, breakTime: 7, hard: 1.17, easy: 0.85, strong: 1.6, blocked: [[0, 5, 'bench'], [4, 5, 'bench']], lamps: [[1, 6], [3, 6]], opens: [], reward: null, special: null, boss: 'mayor',
    waves: [
      [waveGroup('walker', 12, 'any', 1, 1.11)],
      [waveGroup('runner', 8, 'any', 1, 1.07), waveGroup('jumper', 7, 'any', 3.5, 1.52)],
      [waveGroup('bucket', 10, 'any', 1, 1.51), waveGroup('sign', 5, [2], 10, 1.23)],
      [waveGroup('floater', 8, 'any', 1, 1.49), waveGroup('piggy', 7, 'any', 3, 1.76)],
      [waveGroup('football', 7, 'any', 1, 1.76), waveGroup('shouter', 2, 'any', 4.5, 3.55)],
      [waveGroup('rubber', 10, 'any', 1, 1.4), waveGroup('cart', 5, 'any', 3.5, 2.08)],
      [waveGroup('big', 5, 'any', 1, 2.46), waveGroup('runner', 8, [4], 10, 0.43)],
      [waveGroup('bucket', 9, [0, 1], 1, 0.89), waveGroup('sign', 7, [3, 4], 7, 0.97), waveGroup('football', 5, [2], 14, 0.97)],
      [waveGroup('cart', 5, 'any', 1, 1.97), waveGroup('floater', 7, 'any', 3, 1.64), waveGroup('big', 3, [1, 3], 8.5, 2.05), waveGroup('shouter', 3, 'any', 11.5, 3.01)],
      [waveGroup('mayor', 1, [2], 1, 0), waveGroup('walker', 17, 'any', 3, 1.5), waveGroup('bucket', 7, 'any', 8.5, 2.81), waveGroup('football', 5, 'any', 16.5, 2.85), waveGroup('floater', 5, 'any', 21.5, 2.22), waveGroup('big', 2, 'any', 14, 3.42), waveGroup('runner', 10, [0, 4], 33, 0.43)]
    ],
    dawn: [waveGroup('walker', 5, 'any', 1, 1.6), waveGroup('big', 2, 'any', 1.5, 4), waveGroup('bucket', 2, 'any', 2, 4), waveGroup('floater', 2, 'any', 2.5, 4), waveGroup('runner', 2, 'any', 3, 3),
      waveGroup('sign', 1, 'any', 3.5, 0), waveGroup('jumper', 1, 'any', 4.5, 0), waveGroup('football', 1, 'any', 5.5, 0), waveGroup('shouter', 1, 'any', 6.5, 0), waveGroup('cart', 1, 'any', 7.5, 0)]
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
