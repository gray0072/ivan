'use strict';

// School Defence — the posts (spec/contracts.md › Data, SPEC › Posts). Plain numbers, no logic: sim/posts.js reads them
// through postStats(kind, level, mastery), which lays levels[level - 1] and the mastery's numbers over the post's own.
// Prices of levels and masteries are shares of `price` (LEVEL_PRICE, MASTERY_PRICE in constants.js).
//   kind: the kind of hit   act: how it works (POST_ACTS in sim/posts.js)   rate: shots a second   range: cells ahead
//   r: cells around the hit   wall: runners cannot run round it   tall: cannot be jumped over either   floor: lies under a normal post and cannot be attacked
// Names and descriptions go through tr(): their Russian and Swedish are in data/lang-*.js (tools/texts-check.js).
const POSTS = {
  chalk: {
    id: 'chalk', name: 'Chalk Thrower', desc: 'Throws chalk at the first zombie in its lane. Teachers have trained for this for years.',
    opens: 1, price: 50, hp: 110, kind: 'light', act: 'straight', shot: 'chalk', floor: false, tall: false,
    damage: 20, rate: 0.55, range: 5,
    levels: [{ damage: 20, hp: 110, range: 5 }, { damage: 30, hp: 160, range: 5.5 }, { damage: 44, hp: 220, range: 6 }],
    a: { name: 'Chalk storm', desc: 'Throws twice as fast.', rate: 1.1 },
    b: { name: 'Eraser cloud', desc: 'Every fourth shot is a dusty eraser: zombies cough and cannot bang.', every: 4, cough: 3 }
  },
  desk: {
    id: 'desk', name: 'Desk Wall', desc: 'Blocks the lane. Does not shoot. The chewing gum under it holds everything together.',
    opens: 3, price: 30, hp: 1000, kind: 'none', act: 'none', floor: false, wall: true, tall: false,
    damage: 0, rate: 0, range: 0,
    levels: [{ hp: 1000 }, { hp: 1700 }, { hp: 2800 }],
    a: { name: 'Lockers', desc: 'Twice the health, too tall to jump over, stops a cart.', hp: 6000, tall: true, stopsCart: true },
    b: { name: 'Springboard', desc: 'Throws the zombie that bangs on it far back.', hp: 4200, throwEvery: 5, throwBack: 3 }
  },
  balloon: {
    id: 'balloon', name: 'Water Balloon Catapult', desc: 'A splash hits a whole pack, the lanes beside too, and makes it wet. Nobody brought a towel.',
    opens: 6, price: 125, hp: 110, kind: 'splash', act: 'lob', shot: 'balloon', floor: false, tall: false,
    damage: 26, rate: 1 / 3, range: 5, r: 1, wet: true,
    levels: [{ damage: 26, hp: 110, range: 5 }, { damage: 38, hp: 160, range: 5.5 }, { damage: 54, hp: 220, range: 6 }],
    a: { name: 'Big bucket', desc: 'The splash is much wider.', r: 1.3 },
    b: { name: 'Paint balloons', desc: 'Painted zombies cannot see: they walk slowly, signs and megaphones do not work.', paint: 4, paintSlow: 0.5 }
  },
  soap: {
    id: 'soap', name: 'Soapy Floor', desc: 'Zombies walk slowly on it, running ones slip. Nobody can break it, and it smells of lemon.',
    opens: 8, price: 25, hp: 0, kind: 'none', act: 'soap', floor: true, tall: false,
    damage: 0, rate: 0, range: 0, slow: 0.4,
    levels: [{ slow: 0.4 }, { slow: 0.3 }, { slow: 0.2 }],
    a: { name: 'Long slide', desc: 'A zombie that slips slides far back.', slideBack: 2 },
    b: { name: 'Super glue', desc: 'Holds a zombie now and then, stops carts and charges.', glueEvery: 8, glue: 4, stopsCart: true }
  },
  tennis: {
    id: 'tennis', name: 'Ball Launcher', desc: 'Many tennis balls, very fast. Good against runners and crowds. The ball always wins the set.',
    opens: 11, price: 100, hp: 110, kind: 'light', act: 'straight', shot: 'tennis', floor: false, tall: false,
    damage: 11, rate: 3.5, range: 4,
    levels: [{ damage: 11, hp: 110, range: 4 }, { damage: 15, hp: 160, range: 4.5 }, { damage: 20, hp: 220, range: 5 }],
    a: { name: 'Football cannon', desc: 'Also shoots a heavy football that pushes a zombie back.', ballEvery: 3, ballDamage: 60, ballPush: 1 },
    b: { name: 'Twin launcher', desc: 'Shoots in the two lanes beside it too.', sides: 1 }
  },
  books: {
    id: 'books', name: 'Book Tower', desc: 'Drops a heavy encyclopedia on a zombie near it. Good against armour, too tall to jump over. Knowledge is power.',
    opens: 13, price: 130, hp: 200, kind: 'heavy', act: 'drop', shot: 'book', floor: false, wall: true, tall: true,
    damage: 115, rate: 0.32, range: 4,
    levels: [{ damage: 115, hp: 200 }, { damage: 165, hp: 280 }, { damage: 235, hp: 380 }],
    a: { name: 'Dictionary', desc: 'Every third book is a dictionary: it hits very hard and breaks any armour.', every: 3, bigDamage: 350 },
    b: { name: 'Shelf drop', desc: 'A book hits every zombie just ahead.', all: 2 }
  },
  static: {
    id: 'static', name: 'Static Generator', desc: 'A zap jumps from zombie to zombie, twice as strong on wet ones. Gives light at night and terrible hair.',
    opens: 16, price: 150, hp: 110, kind: 'zap', act: 'zap', floor: false, tall: false,
    damage: 26, rate: 0.5, range: 4, jumps: 3, jumpRange: 2, jumpKeep: 0.8, wetFactor: 2, light: 2,
    levels: [{ damage: 26, hp: 110, range: 4 }, { damage: 38, hp: 160, range: 4.5 }, { damage: 54, hp: 220, range: 5 }],
    a: { name: 'Big coil', desc: 'The zap jumps to twice as many zombies.', jumps: 6 },
    b: { name: 'Magnet', desc: 'Pulls buckets, helmets and signs off zombies near it.', magnetEvery: 3, magnetRange: 2, magnetBoss: 250 }
  },
  band: {
    id: 'band', name: 'School Band', desc: 'A wave of sound pushes zombies back in three lanes. They know one song, and it is enough.',
    opens: 18, price: 110, hp: 110, kind: 'wave', act: 'wave', floor: false, tall: false,
    damage: 16, rate: 1 / 6, range: 3, sides: 1, push: 1,
    levels: [{ damage: 16, hp: 110 }, { damage: 25, hp: 160 }, { damage: 38, hp: 220 }],
    a: { name: 'Tuba', desc: 'Pushes twice as far.', push: 2 },
    b: { name: 'Drums', desc: 'Stuns instead of pushing, and the posts beside it shoot faster.', push: 0, stun: 1.5, haste: 1.2, hasteRange: 1 }
  },
  drone: {
    id: 'drone', name: 'Drone Pad', desc: 'A drone drops water bags in three lanes, over signs and on flying zombies too. The homework for physics got out of hand.',
    opens: 22, price: 150, hp: 110, kind: 'splash', act: 'drone', shot: 'bag', floor: false, tall: false,
    damage: 75, rate: 0.5, range: 6, sides: 1, wet: true, light: 1, drones: 1,
    levels: [{ damage: 75, hp: 110 }, { damage: 110, hp: 160 }, { damage: 165, hp: 220 }],
    a: { name: 'Second drone', desc: 'Two drones fly.', drones: 2 },
    b: { name: 'Net', desc: 'Now and then a net holds one zombie. Bosses tear it.', netEvery: 8, net: 5 }
  },
  foam: {
    id: 'foam', name: 'Foam Volcano', desc: 'Soda and vinegar: a jet of foam hits every zombie just ahead and slows it. First prize at the science fair.',
    opens: 24, price: 160, hp: 110, kind: 'splash', act: 'jet', floor: false, tall: false,
    damage: 25, rate: 1, range: 3, foamSlow: 0.8,
    levels: [{ damage: 25, hp: 110 }, { damage: 36, hp: 160 }, { damage: 52, hp: 220 }],
    a: { name: 'Cola geyser', desc: 'Now and then a big burst.', burstEvery: 5, burstDamage: 150 },
    b: { name: 'Fire extinguisher', desc: 'The foam slows much more.', foamSlow: 0.4 }
  }
};
const POST_IDS = Object.keys(POSTS);
// The lantern of day 21: free, S.lanterns of them. It is built and taken back like a post but is none: it does not come up
// when the table is walked through (cards, loadout), only by its name.
Object.defineProperty(POSTS, 'lantern', { enumerable: false, value: {
  id: 'lantern', opens: 21, price: 0, hp: 0, kind: 'none', act: 'none', floor: true, tall: false, damage: 0, rate: 0, range: 0, light: LANTERN_LIGHT
} });
