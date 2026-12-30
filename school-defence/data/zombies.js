'use strict';

// School Defence — the zombies and the bosses (spec/contracts.md › Data, SPEC › Zombies, Bosses). Plain numbers: what
// makes a kind special is a handler of the same id in ZOMBIE_MOVES (sim/zombies.js, sim/bosses.js).
//   speed: cells a second   bang: damage a second to a post or a barricade   parts: dropped when knocked out
//   armour: taken off first; light hits do little to it (LIGHT_VS_ARMOUR); armourWhat: the flag it hangs on (bucket, sign, helmet, cart)
//   shield: the armour stands in front: straight shots hit it, everything else passes it by
//   takes: how much of a hit of a kind it feels (1 when not named)
//   runs: slips on a Soapy Floor   dodges: runs round a post that is not a wall   crash: damage to what it runs into first
//   castEvery, castTime: a boss's move every … s, prepared for … s; castHit: the share of castTime after which it happens
//   (the warning is castTime × castHit, at least 1.2 s; a stone in that time cancels it, the next try after castRetry)
const ZOMBIES = {
  walker: { id: 'walker', name: 'Walker', desc: 'Walks and bangs on doors. Has not had a coffee yet.', stop: 'Anything works.',
    from: 1, hp: 100, armour: 0, speed: 0.2, bang: 20, parts: 5, boss: false },
  runner: { id: 'runner', name: 'Runner', desc: 'Very fast and runs round your posts. Has forgotten where the race ends.', stop: 'A wall, a stone, a Soapy Floor, a Ball Launcher.',
    from: 3, hp: 70, armour: 0, speed: 0.45, bang: 15, parts: 5, runs: true, dodges: true, boss: false },
  bucket: { id: 'bucket', name: 'Bucket-head', desc: 'A bucket on the head: light hits hardly dent it. Thinks it is night.', stop: 'Books and water balloons.',
    from: 6, hp: 100, armour: 170, armourWhat: 'bucket', speed: 0.2, bang: 20, parts: 10, boss: false },
  jumper: { id: 'jumper', name: 'Jumper', desc: 'Runs with a pole and jumps over the first post. The judges give it a six.', stop: 'A stone knocks the pole away. A tall post or a Soapy Floor.',
    from: 8, hp: 110, armour: 0, speed: 0.35, speed2: 0.2, bang: 20, parts: 8, runs: true, boss: false },
  sign: { id: 'sign', name: 'Sign-bearer', desc: 'Hides behind a road sign: straight shots hit the sign. The sign says "Stop". Nobody stops.', stop: 'A stone lowers the sign. Balloons and books fly over it.',
    from: 9, hp: 120, armour: 250, armourWhat: 'sign', shield: true, speed: 0.18, bang: 20, parts: 10, boss: false },
  piggy: { id: 'piggy', name: 'Piggyback', desc: 'Carries a small zombie that runs on alone. Two for the price of one.', stop: 'A splash gets both. A stone for the small one.',
    from: 11, hp: 200, armour: 0, speed: 0.18, bang: 15, parts: 8, rider: 'rider', boss: false },
  rider: { id: 'rider', name: 'Little one', desc: 'Jumps off the big one and runs round your posts. Asks "Are we there yet?"', stop: 'A wall, a stone, tennis balls.',
    from: 11, hp: 40, armour: 0, speed: 0.5, bang: 25, parts: 3, runs: true, dodges: true, boss: false },
  big: { id: 'big', name: 'Big Guy', desc: 'Slow, strong and hard to knock out. Water hardly bothers it. Says sorry to every door.', stop: 'Books, a wall with many shooters, the sticky solution.',
    from: 12, hp: 650, armour: 0, speed: 0.12, bang: 40, parts: 25, takes: { splash: 0.3, heavy: 1.5 }, boss: false },
  floater: { id: 'floater', name: 'Balloon zombie', desc: 'Floats over posts and walls. Straight shots miss. Has no plan for the landing.', stop: 'A stone pops the balloon. Zaps and the drone.',
    from: 17, hp: 70, armour: 0, speed: 0.25, bang: 20, parts: 8, height: 1, boss: false },
  rubber: { id: 'rubber', name: 'Rubber suit', desc: 'Never slow, never wet, never slips. Water and zaps hardly bother it. Squeaks at every step.', stop: 'Plain hits: chalk, balls, books.',
    from: 18, hp: 220, armour: 0, speed: 0.2, bang: 20, parts: 12, rubber: true, takes: { zap: 0.2, splash: 0.2 }, boss: false },
  shouter: { id: 'shouter', name: 'Shouter', desc: 'Shouts in a megaphone: zombies near it walk faster. Mostly it shouts "What?"', stop: 'A stone makes it quiet. Knock it out first.',
    from: 19, hp: 150, armour: 0, speed: 0.2, bang: 15, parts: 15, shoutRange: 1.5, shout: 1.4, quiet: 4, boss: false },
  football: { id: 'football', name: 'Football player', desc: 'Charges and hits the first post very hard. Then waits for the applause.', stop: 'A stone or a Soapy Floor ends the charge. A wall.',
    from: 22, hp: 250, armour: 100, armourWhat: 'helmet', speed: 0.6, speed2: 0.22, bang: 30, crash: 150, parts: 15, runs: true, boss: false },
  cart: { id: 'cart', name: 'Cart pusher', desc: 'The shopping cart flattens the first post it reaches. One wheel always goes left.', stop: 'Lockers and Super glue. Splashes and zaps pass the cart.',
    from: 23, hp: 200, armour: 300, armourWhat: 'cart', shield: true, speed: 0.25, bang: 20, crash: 100, parts: 18, boss: false },

  strongman: { id: 'strongman', name: 'The Strongman', desc: 'Walks slowly and throws dumbbells at the nearest post. Never puts the weights back.', stop: 'All the fire in one lane. A stone while the dumbbell is up makes him drop it.',
    from: 5, hp: 1500, armour: 0, speed: 0.1, bang: 90, parts: 50, boss: true,
    castFirst: 6, castEvery: 8, castTime: 1.4, castRetry: 5, throwDamage: 100, throwTime: 0.7 },
  bus: { id: 'bus', name: 'The School Bus', desc: 'Stops in the yard across two lanes and lets zombies out. Honks and moves to other lanes. For the first time it is on time.', stop: 'Splashes on the pack, a defence in every lane. A stone while it honks makes it stay.',
    from: 10, hp: 2500, armour: 0, speed: 0.8, bang: 100, parts: 50, wide: true, boss: true,
    parkX: 7.5, doorX: 7.1, unloadFirst: 3, unloadEvery: 12, cargo: ['walker', 'runner', 'walker', 'bucket'], cargoParts: 0.5,
    moveEvery: 25, castTime: 1.6, castRetry: 15, awayX: 10.4, patience: 70, lastSpeed: 0.15, driver: 'big' },
  rockstar: { id: 'rockstar', name: 'The Rock Star', desc: 'After a loud chord posts fall silent and zombies run. The neighbours have complained.', stop: 'A stone while the guitar is up cancels the chord.',
    from: 15, hp: 3000, armour: 0, speed: 0.1, bang: 100, parts: 50, boss: true,
    castFirst: 8, castEvery: 10, castTime: 1.9, castHit: 0.8, castRetry: 5, silence: 4, silenceLanes: 1, haste: 1.5, hasteTime: 4 },
  digger: { id: 'digger', name: 'The Digger', desc: 'Throws away the first post it reaches and hides behind its bucket. Works without a permit.', stop: 'Heavy and lobbed hits, the Magnet, the burst ball.',
    from: 20, hp: 4000, armour: 1000, armourWhat: 'digger', shield: true, speed: 0.12, bang: 150, parts: 50, boss: true,
    castFirst: 0, castEvery: 5, castTime: 2.2, castHit: 0.75, castRetry: 4 },
  circus: { id: 'circus', name: 'The Circus', desc: 'Sends acrobats and a stilt-walker and shoots zombies from a cannon. Tickets are not refunded.', stop: 'A stone knocks the flying one down. Tall posts and the drone.',
    from: 25, hp: 3500, armour: 0, speed: 0.5, bang: 60, parts: 50, boss: true,
    parkX: 7.5, castFirst: 4, castEvery: 8, castTime: 2, castHit: 0.7, show: ['cannon', 'acrobats', 'cannon', 'stilts'], acrobats: 2, flyTime: 3, flyHeight: 2, landX: [1.5, 3.5],
    patience: 75, lastSpeed: 0.15 },
  mayor: { id: 'mayor', name: 'The Mayor', desc: 'A parade float behind a wall of balloons, then long speeches. Very long speeches.', stop: 'Everything you have learnt.',
    from: 30, hp: 6000, armour: 0, speed: 0.07, speed2: 0.1, speed3: 0.06, bang: 200, parts: 0, boss: true,
    balloons: 8, balloonHp: 120, balloonEvery: 4, walkFrom: 0.5, guards: 4, guardsMore: 2, doses: 36,
    castFirst: 6, castEvery: 11, castTime: 2, castHit: 0.75, castRetry: 6, haste: 1.4, hasteTime: 4 }
};

// The artists of the Circus: a kind with another look and its own numbers (laid over the kind's, z.def). Not kinds of
// their own: no card, no place in a wave of days.js. What they do is ARTIST_MOVES in sim/bosses-late.js.
//   strides: steps over a post that is not tall
const ARTISTS = {
  acrobat: { kind: 'jumper', parts: 5 },
  stilts: { kind: 'walker', hp: 320, speed: 0.22, bang: 25, parts: 12, strides: true },
  cannon: { kind: 'walker', hp: 120, parts: 6, fallStun: 2 }
};
for (const id in ARTISTS) ARTISTS[id] = Object.assign({}, ZOMBIES[ARTISTS[id].kind], ARTISTS[id]);
