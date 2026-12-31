'use strict';

// Starglass — mission 5, The City Besieged (session 5a). In the west of the map lies Vesper Height with the town round it, laid out like the face
// of a clock: a street to noon, one to four and one to eight, a wall, and round the wall the Bathwater, a moat the town's bath house keeps warm.
// Outside it the works (yard, mill, well, lane, mast), then his three camps, then the Collar, a ring of hills with three roads through it, each shut
// by a barrier. Beyond the Collar the country lies round it like a hook: the North Shelf with Overtime in its east end, the Long Blotter with the
// middle road, the south with Small Print in its corner. For thirteen evenings nobody gets out; on the fourteenth morning the ring breaks
// (sim/siege.js; the calendar and everything it needs: `siege` below). Plans after it: 1 by the noon road along the shelf to Overtime, which has high
// walls and few people; 2 by the south road to Small Print, which has low walls and many; 3 by the middle road between both of them.
MISSIONS.m5 = {
  id: 'm5', name: 'The City Besieged', w: 80, h: 80, seed: 5212,
  sky: ['noon', 'dawn', 'eclipse', 'dawn', 'noon', 'eclipse', 'dawn'],
  par: [36, 50], heroes: 3,
  brief: 'The Regent has put a ring round Vesper Height, and a notice on it. Help is on the way and will be here on the fourteenth morning, if it can find you: keep the lamps outside the walls burning as long as you can. Hold the city until then. After that it is our turn, and he has two castles.',
  base: 'snow',
  strokes: [
    // ═══ the city: paved ground, gardens, snow in the corners nobody sweeps ═══
    { k: 'blob', t: 'gravel', at: [30, 41], r: [12, 10.6], rough: 0.16 },
    { k: 'blob', t: 'heath', at: [21, 38], r: [2.4, 2.2], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [38.6, 42.4], r: [2, 1.6], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [30, 48.6], r: [3.4, 1.8], rough: 0.5 },
    { k: 'blob', t: 'snow', at: [24.4, 32.8], r: [2.4, 1.2], rough: 0.5 },
    { k: 'blob', t: 'snow', at: [38, 34.4], r: [1.8, 1.2], rough: 0.5 },
    { k: 'blob', t: 'snow', at: [19.4, 45], r: [1.5, 1.8], rough: 0.5 },
    // ═══ the glacis between the moat and the Collar ═══
    { k: 'blob', t: 'heath', at: [38, 22.6], r: [5, 2], rough: 0.6 },
    { k: 'blob', t: 'gravel', at: [24, 22], r: [3.6, 1.8], rough: 0.6 },
    { k: 'blob', t: 'heath', at: [49, 43], r: [2.4, 5], rough: 0.6 },
    { k: 'blob', t: 'heath', at: [38, 58.6], r: [5.4, 2.2], rough: 0.6 },
    { k: 'blob', t: 'heath', at: [16, 57.6], r: [5, 2.6], rough: 0.6 },
    { k: 'blob', t: 'gravel', at: [48.4, 52.4], r: [3, 2.2], rough: 0.6 },
    { k: 'blob', t: 'gravel', at: [21, 61], r: [3, 1.8], rough: 0.6 },
    { k: 'blob', t: 'bog', at: [11, 50.4], r: [2.4, 2], rough: 0.6 },
    { k: 'line', t: 'wood', pts: [[44, 24], [47, 27.6], [49, 32]], w: 2.4, rough: 0.6 },
    { k: 'line', t: 'wood', pts: [[12, 27], [11, 31], [12.4, 34]], w: 2.4, rough: 0.6 },
    { k: 'line', t: 'wood', pts: [[28, 61.4], [33, 61], [38, 62]], w: 2.2, rough: 0.6 },
    // ═══ the land outside: open ground ═══
    { k: 'blob', t: 'heath', at: [14, 9], r: [7, 3.4], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [40, 10], r: [6, 3], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [67, 14], r: [7, 4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [62, 34], r: [5, 5], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [74, 40], r: [4, 5], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [62, 52], r: [5, 3], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [31, 73], r: [7, 2.8], rough: 0.5 },
    { k: 'blob', t: 'gravel', at: [67, 68], r: [7, 4], rough: 0.5 },
    { k: 'blob', t: 'bog', at: [48, 70], r: [4, 2.4], rough: 0.5 },
    { k: 'blob', t: 'heath', at: [9, 72], r: [5, 3], rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[25, 5], [31, 4], [36, 5.6]], w: 4, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[26, 4], [30, 3], [34, 4]], w: 2.4, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[58, 24], [63, 25], [68, 23.6]], w: 4, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[70, 50], [74, 53], [78, 52]], w: 4.4, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[72.6, 51.4], [75.4, 53], [78, 52.4]], w: 2.4, rough: 0.5 },
    { k: 'line', t: 'wood', pts: [[36, 78], [44, 76.6], [52, 78]], w: 3.6, rough: 0.5 },
    { k: 'line', t: 'thicket', pts: [[38, 78.6], [44, 77.6], [50, 78.8]], w: 2.4, rough: 0.5 },
    // ═══ the Collar ═══
    { k: 'line', t: 'mountain', pts: [[7, 28], [11.6, 21.6], [18, 18.4], [26.4, 17]], w: 3.6, rough: 0.45 },
    { k: 'line', t: 'mountain', pts: [[34, 16.6], [40, 17.4], [46.6, 21], [51.4, 27.4]], w: 3.4, rough: 0.45 },
    { k: 'line', t: 'thicket', pts: [[51, 26.6], [53.6, 32], [54.4, 37], [53.8, 41]], w: 3.4, rough: 0.35 },
    { k: 'line', t: 'mountain', pts: [[54, 39.6], [54, 43], [53.4, 46]], w: 3.6, rough: 0.4 },
    { k: 'line', t: 'mountain', pts: [[53.4, 53.6], [51, 58], [45.4, 62.4], [38, 64.8]], w: 3.8, rough: 0.45 },
    { k: 'line', t: 'thicket', pts: [[39, 64.6], [32, 65.4], [24.8, 65.8]], w: 3.4, rough: 0.35 },
    { k: 'line', t: 'mountain', pts: [[16, 65.8], [10.6, 62], [6.4, 56]], w: 3.8, rough: 0.45 },
    { k: 'blob', t: 'wood', at: [55, 34], r: [2.6, 6], rough: 0.5, under: true },
    { k: 'blob', t: 'wood', at: [32, 65], r: [7, 2.6], rough: 0.5, under: true },
    // the west: the town's lake under the cliffs, the Cold Bath
    { k: 'line', t: 'mountain', pts: [[-0.6, 24], [0.4, 32], [-0.2, 42], [0.6, 52], [-0.6, 62]], w: 3.8, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[0, 28], [4, 28.6], [8, 27.4]], w: 3.2, rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[0, 57], [4, 56.4], [7, 56]], w: 3.2, rough: 0.5 },
    { k: 'blob', t: 'ice', at: [5.4, 42], r: [4.6, 10.4], rough: 0.3 },
    { k: 'blob', t: 'water', at: [3.4, 43], r: [3, 8], rough: 0.35 },
    // ═══ outside: ridges ═══
    { k: 'line', t: 'mountain', pts: [[49, -1], [50.4, 3], [50.2, 6.8]], w: 3.6, rough: 0.45 },            // the North Shelf in two, the noon road goes under it
    { k: 'line', t: 'mountain', pts: [[50.4, 12.8], [52, 17], [54.6, 21], [55.4, 25]], w: 3.6, rough: 0.45 },
    { k: 'line', t: 'mountain', pts: [[59.4, 20.4], [63.2, 19.8]], w: 3, rough: 0.45 },              // the Filing Ridge under Overtime
    { k: 'line', t: 'mountain', pts: [[69.4, 20], [74, 21.4], [81, 21]], w: 3.6, rough: 0.45 },
    { k: 'line', t: 'mountain', pts: [[54, 58], [57, 58.8], [59.6, 58.4]], w: 3.4, rough: 0.45 },        // the Margin above Small Print
    { k: 'line', t: 'mountain', pts: [[66, 57.8], [72, 58.8], [81, 57.6]], w: 3.6, rough: 0.45 },
    { k: 'line', t: 'mountain', pts: [[51, 60.6], [54, 65], [54.4, 68], [54, 71.4]], w: 3.4, rough: 0.45 },
    { k: 'line', t: 'mountain', pts: [[14, 68], [14.6, 71], [14, 74]], w: 2.6, rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [23.6, 11.4], r: [2.2, 1.5], rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [71, 33], r: [1.8, 2.4], rough: 0.5 },
    { k: 'blob', t: 'mountain', at: [38, 71], r: [2, 1.2], rough: 0.5 },
    { k: 'line', t: 'mountain', pts: [[52.6, 79], [54, 76.6]], w: 3, rough: 0.45 },
    // the rim
    { k: 'line', t: 'mountain', pts: [[-1, -0.4], [8, -0.6], [16, 0.2], [24, -0.8]], w: 3.6, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[32, -1.4], [39, -0.8], [46, 0], [56, -0.8], [66, 0.2], [74, -0.4], [80, 0]], w: 3.6, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[79.8, -1], [79.6, 8], [80.4, 18], [79.4, 28], [80, 38], [79.4, 46], [80, 56], [79.6, 66], [80, 80]], w: 3.8, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-1, 79.8], [8, 79.4], [18, 80], [28, 79.4], [36, 80]], w: 3.6, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[52, 79.8], [60, 79.2], [70, 79.8], [80, 79.4]], w: 3.6, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-0.6, 60], [0, 68], [-0.6, 80]], w: 3.4, rough: 0.6 },
    { k: 'line', t: 'mountain', pts: [[-0.6, 0], [0, 10], [-0.6, 25]], w: 3.4, rough: 0.6 },
    // the Long Blotter: a lake of black ink ice in the east, open in the middle
    { k: 'blob', t: 'ice', at: [72, 30], r: [4.4, 4.6], rough: 0.36 },
    { k: 'blob', t: 'water', at: [73.4, 29.4], r: [2.4, 2.4], rough: 0.4 },
    { k: 'river', t: 'ice', pts: [[70, 33], [68.6, 37], [70, 41], [68.4, 45], [70.6, 48]], w: 1.4 },
    { k: 'blob', t: 'ice', at: [43, 3.6], r: [4, 2], rough: 0.4 },
    // ═══ the Bathwater: the moat, one round of the clock ═══
    { k: 'line', t: 'water', pts: [[30, 27.6], [35.4, 28.2], [40.6, 31], [44.2, 35.6], [45.2, 41.4], [44.2, 47.2], [41, 51.4], [37, 52.4], [33.6, 54.8], [26.4, 55], [22, 53.4], [17.2, 52.6], [14.6, 47.4], [13.8, 41], [15, 34.8], [19, 30], [24.4, 27.8], [30, 27.6]], w: 2.5, rough: 0.2 },
    // ═══ streets and roads. Strokes end in the gates, so that no bend moves the road out of them ═══
    { k: 'road', pts: [[30, 43], [34.4, 42.4], [35, 38], [30, 35.6], [25, 38], [25.4, 42.4], [30, 43]], w: 0.75 },
    { k: 'road', pts: [[30, 35.6], [30.2, 33], [30, 30]], w: 0.75 },
    { k: 'road', pts: [[34.4, 42.4], [37, 45.4], [37, 49]], w: 0.75 },
    { k: 'road', pts: [[25.4, 42.4], [22.4, 45.6], [22, 50]], w: 0.75 },
    { k: 'road', pts: [[35, 38], [38, 38.6], [40.4, 38]], w: 0.45 },
    { k: 'road', pts: [[25, 38], [22, 39.6], [19.4, 41.4]], w: 0.45 },
    { k: 'road', pts: [[30, 43], [29.4, 46], [30, 50.4]], w: 0.5 },
    { k: 'road', pts: [[30, 30], [30.2, 24], [30.4, 20], [30, 16]], w: 0.7 },
    { k: 'road', pts: [[30, 16], [31, 12.4], [37, 9.4], [44, 9], [50, 9.4], [56, 12], [61, 14], [66, 12.6]], w: 0.7 },
    { k: 'road', pts: [[37, 49], [37.4, 54], [41.6, 56.4], [45.8, 52.6], [50, 50.2], [54, 49.6]], w: 0.7 },
    { k: 'road', pts: [[54, 49.6], [58.6, 50], [61.6, 46.4], [63, 40], [65, 34], [65.6, 28], [66, 21], [66, 12.6]], w: 0.65 },
    { k: 'road', pts: [[58.6, 50], [61.6, 54], [62.8, 59], [62, 64.4], [63, 68], [66, 68.6]], w: 0.6 },
    { k: 'road', pts: [[22, 50], [21.6, 55], [20.4, 60], [20.4, 66]], w: 0.7 },
    { k: 'road', pts: [[20.4, 66], [22, 71], [29, 74.4], [38, 74], [46, 73], [53, 74], [60, 72], [66, 68.6]], w: 0.7 },
    { k: 'road', pts: [[21.6, 55], [16, 54.6], [11.6, 47], [10.8, 40]], w: 0.45 },
    { k: 'road', pts: [[30.2, 24], [36, 24.4], [42, 27.6]], w: 0.4 },
    // soot where he works
    { k: 'tone', t: 'grey', at: [66, 9], r: [11, 9] },
    { k: 'tone', t: 'grey', at: [67, 68], r: [11, 9] },
    { k: 'tone', t: 'grey', at: [34, 21], r: [5, 3] },
    { k: 'tone', t: 'grey', at: [49, 53], r: [4.4, 3.4] },
    { k: 'tone', t: 'grey', at: [18, 61], r: [5, 3] }
  ],

  start: { hero: 'ilva', x: 30, y: 43, l: 0, castle: 'vesper', stock: { gold: 6500, timber: 14, stone: 14, glass: 4, copper: 4, stardust: 3, frostsalt: 3 },
    heroes: [{ hero: 'ilva', x: 30, y: 43 }, { hero: 'maren', x: 34, y: 42 }] },
  regent: {
    // ── the levers of the balance, all in one place ──
    max: 3, incomePart: { easy: 0.6, medium: 0.55, hard: 0.6 },
    fresh: { hard: 0.7 },                               // × all of his, storms too, for who comes without a satchel
    storms: { easy: 0.6, medium: 1, hard: 1.35 },       // × the troops of every storm
    garrison: { easy: 1, medium: 1, hard: 1 },          // × the garrisons of Overtime and Small Print on the first day (over the guards of the difficulty)
    homePart: { easy: 1.7, medium: 1.4, hard: 1.1 },    // after the ring he sits behind his walls: for REGENT_HOME, of a castle and all his captains, shared by two castles
    // the turn of the tide on the last morning: % of the garrison of a castle that goes home with each captain beaten in the open, and with a camp that
    // burns; at most so many in all; days without building and hiring for every lit lamp; and when his first castle falls: % that leaves the other, for every lamp
    tide: { met: 12, burnt: 20, most: 60, calm: 1, shaken: 9 },
    stock: { gold: 2000, timber: 10, stone: 10, glass: 4, copper: 4, stardust: 4, frostsalt: 4 },
    captains: []                                      // nobody but the captains of the calendar before the ring breaks; then `siege.after`
  },

  // ═══ the siege (sim/siege.js reads it) ═══
  siege: {
    until: 14,
    gates: {                                         // road: the tile of the road in the gate · front, inside: where a captain stands before and after a storm
      noon:  { road: [30, 30], front: [30, 29], inside: [30, 32], level: 2, watch: [['lamplighter', 12]] },
      four:  { road: [37, 49], front: [37, 50], inside: [37, 47], level: 1, watch: [['lamplighter', 14]] },
      eight: { road: [22, 50], front: [22, 51], inside: [22, 48], level: 1, watch: [['lamplighter', 14]] }
    },
    camps: {                                         // spot: where its captain waits · from: the castles its people come from, and go home from · road: the way it bars
      camp1: { gate: 'noon', spot: [32, 22], barrier: 'bar1', from: ['overtime'], road: 'The noon road, to Overtime' },
      camp2: { gate: 'four', spot: [48, 52], barrier: 'bar2', from: ['overtime', 'smallprint'], road: 'The middle road, between his castles' },
      camp3: { gate: 'eight', spot: [21, 60], barrier: 'bar3', from: ['smallprint'], road: 'The south road, to Small Print' }
    },
    // day: { gold … } every morning; road: the gate whose captains it can hold up; army and guest: who sees its lamp on the last night, and where they wait;
    // short: what it gives, in a line; opens, way: the guards on the roads outside that they see off the same night, and how
    works: {
      yard: { gate: 'noon', short: 'Two timber and two stone every morning.', says: 'The yard gives two timber and two stone every morning. On the last night the river wardens will look for its lamp.', day: { timber: 2, stone: 2 }, guest: [27, 25], army: [['lanternWarden', 22]],
        text: 'The river wardens have followed the lamp at the yard. They have brought their own lanterns, in case yours was out.',
        opens: 'gShelf', way: 'The river wardens have hung a lantern on every tree of the noon road. The guard on the shelf could not sleep with so much light and has moved away.' },
      mill: { gate: 'four', short: '450 gold every morning.', says: 'The mill gives 450 gold every morning. On the last night the Rootfolk will look for its lamp.', day: { gold: 450 }, guest: [39, 57], army: [['briarHedgehog', 14], ['antlerRunner', 6]],
        text: 'The Rootfolk have come out of the wood by the light of the mill. They have never signed anything so quickly.',
        opens: 'gMargin', way: 'The Rootfolk have asked the guard at the Margin for a dance. The guard is still running.' },
      well: { gate: 'eight', short: 'Glow and some oil for every hero, every morning.', says: 'Every morning the well gives all heroes their glow back, and some oil. On the last night the Echofolk will look for its lamp.', oil: true, guest: [15, 60], army: [['choirMoth', 16], ['iceAngler', 6]],
        text: 'The Echofolk have come up through the Warm Well. They ask who has been calling all these nights. It was the lamp.',
        opens: 'gSouth', way: 'All night a voice from the wells has read his own rules to the guard on the south road. At rule ninety they gave up.' },
      lane: { gate: 'four', short: 'Four neighbours for the weakest watch, every morning.', says: 'Every morning four neighbours from Slipper Lane go to the gate with the smallest watch. On the last night the whole lane will come.', watch: [['lamplighter', 4]], guest: [35, 58], army: [['brassRam', 11]],
        text: 'Slipper Lane has not slept. It has wound up everything in the cellar that has a key.',
        opens: 'gFile', way: 'Slipper Lane has let its wound-up mice loose under the Filing Ridge. The guard is standing on its tables and has sent for the post coach.' },
      mast: { gate: 'eight', short: 'You hear of every captain a day sooner.', says: 'The kites carry letters out and news in: you hear of every captain a day sooner. On the last night they will look for this lamp.', letters: true, guest: [12, 40], army: [['stormKite', 14], ['glassHeron', 3]],
        text: 'Every kite that took a letter out has brought a friend back.',
        opens: 'gStairs', way: 'The kites have told the crows on the ridge what a kite string is for. The crows have remembered something at home.' }
    },
    // tell: the morning it is known (a day sooner while the Kite Mast is lit) · day: the evening of the storm · way: the works he passes · engines: ram and cannon
    attacks: [
      { id: 'a1', camp: 'camp1', who: 'rusk',   level: 1, tell: 1,  day: 3,  way: ['yard'], army: [['duskPage', 26], ['inkCrow', 8]] },
      { id: 'a2', camp: 'camp2', who: 'thole',  level: 2, tell: 4,  day: 6,  way: ['mill'], early: 1, army: [['duskPage', 30], ['sealbearer', 10], ['inkCrow', 8]] },
      { id: 'a3', camp: 'camp3', who: 'crane',  level: 3, tell: 6,  day: 8,  way: ['well'], army: [['sealbearer', 16], ['inkCrow', 16], ['shadowFencer', 5]] },
      { id: 'a4', camp: 'camp1', who: 'vask',   level: 3, tell: 8,  day: 10, way: ['yard'], army: [['duskPage', 40], ['shadowFencer', 9], ['inkCrow', 14]], engines: true },
      { id: 'a5', camp: 'camp3', who: 'quarry', level: 4, tell: 9,  day: 12, way: ['mast'], early: 1, levels: ['medium', 'hard'], army: [['duskPage', 34], ['sealbearer', 18], ['shadowFencer', 7]] },
      { id: 'a6', camp: 'camp2', who: 'imber',  level: 5, tell: 11, day: 13, way: ['mill', 'lane'], early: 1, army: [['duskPage', 30], ['sealbearer', 17], ['shadowFencer', 8], ['greyAuditor', 2]], engines: true },
      { id: 'a7', camp: 'camp1', who: 'rusk',   level: 5, tell: 11, day: 13, way: ['yard'], levels: ['hard'], army: [['duskPage', 34], ['inkCrow', 20], ['shadowFencer', 8]] }
    ],
    // on the fourteenth morning: what he has left in the country, and what lies on his chart
    after: { aim: 'Two castles are his: Overtime in the north-east, Small Print in the south-east. Take both.',
      stock: { gold: 2000, timber: 10, stone: 10, glass: 5, copper: 5, stardust: 5, frostsalt: 5 },
      captains: [{ who: 'rusk', x: 66, y: 13, level: 3, army: [['duskPage', 28], ['sealbearer', 8], ['shadowFencer', 4]] }, { who: 'crane', x: 66, y: 70, level: 3, army: [['duskPage', 22], ['inkCrow', 16], ['shadowFencer', 4]] }],
      chart: [[66, 10, 10], [66, 67, 10], [64, 36, 9], [50, 9, 6], [40, 9, 6], [31, 14, 5], [58, 50, 6], [50, 73, 6], [36, 73, 6], [22, 69, 5]] },
    news: 'The fourteenth night. One lamp answers from the hills, then ten, then more than his clerks can count. They had a form for one city. They have none for all of this. The ring is open.',
    dark: 'The fourteenth night. No lamp burns outside the walls, and nobody finds the way. But his clerks have run out of forms, and the ring has a hole in it.'
  },

  things: [
    { id: 'vesper', t: 'castle', style: 'observatory', name: 'Vesper Height', x: 30, y: 41, owner: 'you', built: ['hall1', 'hall2', 'home1', 'home2', 'home3', 'tavern', 'wall1'], garrison: [[1, 14], [2, 5]] },
    { id: 'overtime', t: 'castle', style: 'regency', name: 'Overtime', x: 66, y: 11, owner: 'regent', built: ['hall1', 'home1', 'home2', 'home3', 'home4', 'wall1', 'wall2', 'wall3', 'tavern'], garrison: [[1, 66], [2, 34], [3, 26], [4, 11], [5, 4]] },
    { id: 'smallprint', t: 'castle', style: 'regency', name: 'Small Print', x: 66, y: 67, owner: 'regent', built: ['hall1', 'home1', 'home2', 'home3', 'home4', 'wall1', 'tavern'], garrison: [[1, 115], [2, 55], [3, 40], [4, 15], [5, 5]] },
    // ── the gates, the works, the camps, the barriers ──
    { id: 'noon',  t: 'citygate', look: 'back', name: 'Noon Gate', x: 31, y: 30, owner: 'you' },
    { id: 'four',  t: 'citygate', look: 'four', name: 'Four O\'Clock Gate', x: 38, y: 49, owner: 'you' },
    { id: 'eight', t: 'citygate', look: 'eight', name: 'Eight O\'Clock Gate', x: 23, y: 50, owner: 'you' },
    { id: 'yard', t: 'work', look: 'yard', name: 'The Plank Yard', x: 26, y: 24, owner: 'you' },
    { id: 'mill', t: 'work', look: 'mill', name: 'The Crumb Mill', x: 42, y: 59, owner: 'you' },
    { id: 'well', t: 'work', look: 'well', name: 'The Warm Well', x: 17, y: 57, owner: 'you' },
    { id: 'lane', t: 'work', look: 'lane', name: 'Slipper Lane', x: 32, y: 59, owner: 'you' },
    { id: 'mast', t: 'work', look: 'mast', name: 'The Kite Mast', x: 11, y: 38, owner: 'you' },
    { id: 'camp1', t: 'siegecamp', look: 'one', name: 'Temporary Camp One', x: 35, y: 22, guard: [{ u: 'page', n: 24 }, { u: 'crow', n: 9 }] },
    { id: 'camp2', t: 'siegecamp', look: 'two', name: 'Temporary Camp Two', x: 49, y: 54, guard: [{ u: 'page', n: 20 }, { u: 'seal', n: 11 }] },
    { id: 'camp3', t: 'siegecamp', look: 'three', name: 'Temporary Camp Three', x: 17, y: 62, guard: [{ u: 'crow', n: 14 }, { u: 'fencer', n: 6 }] },
    { id: 'bar1', t: 'barrier', x: 30, y: 17 },
    { id: 'bar2', t: 'barrierV', x: 53, y: 52 },
    { id: 'bar3', t: 'barrier', x: 20, y: 66 },
    { id: 'tent1', t: 'tents', look: '1', x: 38, y: 20 }, { id: 'tent2', t: 'tents', look: '2', x: 26, y: 20 }, { id: 'tent3', t: 'tents', look: '3', x: 50, y: 56 }, { id: 'tent4', t: 'tents', look: '1', x: 50, y: 46 },
    { id: 'tent5', t: 'tents', look: '2', x: 12, y: 59 }, { id: 'tent6', t: 'tents', look: '3', x: 23, y: 62 }, { id: 'tent7', t: 'tents', look: '2', x: 42, y: 22 },
    // ── inside: what a town has lying about ──
    { id: 'baker', t: 'sign', x: 28, y: 44, text: 'Bakery. Open. It takes more than a siege.' },
    { id: 'steps', t: 'pile', res: 'stone', n: 5, x: 39, y: 36 },
    { id: 'attic', t: 'chest', size: 1, x: 20, y: 43 },
    { id: 'cellar', t: 'pile', res: 'timber', n: 5, x: 29, y: 51 },
    { id: 'hat', t: 'artifact', artifact: 'doughcap', x: 36, y: 40 },
    { id: 'drill', t: 'workshop', give: 'cover', x: 39, y: 43 },
    // ── between the moat and the Collar ──
    { id: 'notice', t: 'sign', look: 'desk', x: 29, y: 20, text: 'Notice. This city is closed for reasons of order. It will open again when it is in order. Complaints: at the city, which is closed.' },
    { id: 'fallen', t: 'pile', res: 'timber', n: 6, x: 45, y: 29 },
    { id: 'crate', t: 'pile', res: 'gold', n: 600, x: 50, y: 43 },
    { id: 'key', t: 'artifact', artifact: 'gatekey', x: 50, y: 34, guard: [{ u: 'crow', n: 10 }] },
    { id: 'bathsalt', t: 'pile', res: 'frostsalt', n: 3, x: 4, y: 53 },
    { id: 'shed', t: 'chest', size: 0, x: 38, y: 61 },
    { id: 'bathcrate', t: 'chest', size: 1, x: 5, y: 33 },
    { id: 'gravelpit', t: 'pile', res: 'stone', n: 6, x: 14, y: 30 },
    // ═══ beyond the Collar: the North Shelf ═══
    { id: 'saw1', t: 'working', res: 'timber', x: 34, y: 9 },
    { id: 'signN', t: 'sign', x: 28, y: 13, text: 'East: Overtime. Visitors are asked to stay late.' },
    { id: 'pN1', t: 'pile', res: 'gold', n: 800, x: 25, y: 14 },
    { id: 'regiment', t: 'snowmen', x: 11, y: 8 },
    { id: 'button', t: 'artifact', artifact: 'snowbutton', x: 5, y: 5 },
    { id: 'signW', t: 'sign', x: 17, y: 11, text: 'The Snow Regiment, first company. His scouts have reported it as eleven hundred men.' },
    { id: 'glass1', t: 'working', res: 'glass', x: 5, y: 14, guard: [{ u: 'newt', n: 26 }] },
    { id: 'pN2', t: 'pile', res: 'stardust', n: 3, x: 6, y: 20 },
    { id: 'cN1', t: 'chest', x: 13, y: 15 },
    { id: 'hogs', t: 'dwelling', people: 'rootfolk', unit: 'briarHedgehog', x: 20, y: 7 },
    { id: 'pN3', t: 'pile', res: 'glass', n: 4, x: 31, y: 1 },
    { id: 'gold1', t: 'working', res: 'gold', x: 41, y: 13, guard: [{ u: 'seal', n: 24 }, { u: 'page', n: 30 }] },
    { id: 'wellN', t: 'well', x: 37, y: 13 },
    { id: 'cN2', t: 'chest', x: 46, y: 4 },
    { id: 'towerN', t: 'tower', x: 47, y: 13 },
    { id: 'gShelf', t: 'guard', owner: 'regent', x: 50, y: 10, guard: [{ u: 'fencer', n: 18 }, { u: 'seal', n: 26 }] },
    // Overtime
    { id: 'gold2', t: 'working', res: 'gold', x: 74, y: 8, owner: 'regent' },
    { id: 'stone2', t: 'working', res: 'stone', x: 58, y: 6, owner: 'regent' },
    { id: 'dorm', t: 'dwelling', people: 'regency', unit: 'fencer', x: 73, y: 16, owner: 'regent' },
    { id: 'pO1', t: 'pile', res: 'gold', n: 1200, x: 75, y: 3 },
    { id: 'cO1', t: 'chest', size: 2, x: 61, y: 4 },
    { id: 'signO', t: 'sign', x: 62, y: 15, text: 'Overtime. Working hours: yes.' },
    { id: 'cO2', t: 'chest', x: 57, y: 16 },
    { id: 'late', t: 'artifact', artifact: 'latecloak', x: 69, y: 4, guard: [{ u: 'auditor', n: 7 }, { u: 'seal', n: 14 }] },
    { id: 'gFile', t: 'guard', owner: 'regent', x: 66, y: 20, guard: [{ u: 'auditor', n: 8 }, { u: 'seal', n: 24 }, { u: 'page', n: 40 }] },
    { id: 'gStairs', t: 'guard', owner: 'regent', x: 57, y: 20, guard: [{ u: 'crow', n: 46 }] },
    // ═══ the middle: the Long Blotter ═══
    { id: 'signE', t: 'sign', x: 57, y: 48, text: 'North: Overtime. South: Small Print. Both: closed to you, as from yesterday.' },
    { id: 'copper1', t: 'working', res: 'copper', x: 75, y: 38, guard: [{ u: 'newt', n: 30 }] },
    { id: 'star1', t: 'working', res: 'stardust', x: 74, y: 45, guard: [{ u: 'moth', n: 30 }] },
    { id: 'kites', t: 'dwelling', people: 'observatory', unit: 'kite', x: 60, y: 39 },
    { id: 'village1', t: 'village', name: 'Carbon Copy', x: 61, y: 33 },
    { id: 'millE', t: 'mill', x: 67, y: 52 },
    { id: 'cE1', t: 'chest', x: 62, y: 29 },
    { id: 'cE2', t: 'chest', size: 2, x: 77, y: 25 },
    { id: 'pE1', t: 'pile', res: 'gold', n: 900, x: 69, y: 47 },
    { id: 'pE2', t: 'pile', res: 'copper', n: 4, x: 67, y: 39 },
    { id: 'pE3', t: 'pile', res: 'timber', n: 8, x: 58, y: 54 },
    { id: 'pE4', t: 'pile', res: 'frostsalt', n: 4, x: 76, y: 33 },
    { id: 'pE5', t: 'pile', res: 'glass', n: 4, x: 58, y: 28 },
    { id: 'wellE', t: 'well', x: 58, y: 44 },
    { id: 'campE', t: 'camp', x: 72, y: 24 },
    { id: 'shrineE', t: 'shrine', spell: 'glacierShield', x: 77, y: 48 },
    { id: 'drum', t: 'artifact', artifact: 'kettledrum', x: 77, y: 29, guard: [{ u: 'iceAngler', n: 13 }] },
    { id: 'deskE', t: 'sign', look: 'desk', x: 73, y: 34, text: 'A blotter as big as a lake. Whatever he has ever signed can be read on it, backwards.' },
    { id: 'gMargin', t: 'guard', owner: 'regent', x: 62, y: 58, guard: [{ u: 'fencer', n: 20 }, { u: 'crow', n: 30 }] },
    // ═══ the south ═══
    { id: 'signS', t: 'sign', x: 24, y: 69, text: 'East: Small Print. Please read this sign to the end. Thank you. That was the end.' },
    { id: 'saltS', t: 'working', res: 'frostsalt', x: 8, y: 65, guard: [{ u: 'newt', n: 20 }] },
    { id: 'cS1', t: 'chest', x: 10, y: 75 },
    { id: 'pS1', t: 'pile', res: 'gold', n: 700, x: 5, y: 70 },
    { id: 'shrineS', t: 'shrine', spell: 'hush', x: 11, y: 69 },
    { id: 'gHook', t: 'guard', x: 15, y: 76, guard: [{ u: 'moth', n: 24 }] },
    { id: 'saw3', t: 'working', res: 'timber', x: 18, y: 71 },
    { id: 'wellS', t: 'well', x: 33, y: 71 },
    { id: 'gold3', t: 'working', res: 'gold', x: 41, y: 70, guard: [{ u: 'fencer', n: 14 }, { u: 'page', n: 34 }] },
    { id: 'cS2', t: 'chest', x: 34, y: 77 },
    { id: 'towerS', t: 'tower', x: 47, y: 66 },
    { id: 'cS3', t: 'chest', x: 50, y: 64 },
    { id: 'pS2', t: 'pile', res: 'stone', n: 8, x: 28, y: 77 },
    { id: 'pS3', t: 'pile', res: 'glass', n: 4, x: 44, y: 68 },
    { id: 'shopS', t: 'workshop', give: 'drill', x: 26, y: 72 },
    { id: 'gSouth', t: 'guard', owner: 'regent', x: 54, y: 74, guard: [{ u: 'seal', n: 30 }, { u: 'page', n: 44 }] },
    // Small Print
    { id: 'gold4', t: 'working', res: 'gold', x: 75, y: 63, owner: 'regent' },
    { id: 'glass4', t: 'working', res: 'glass', x: 74, y: 75, owner: 'regent' },
    { id: 'school', t: 'dwelling', people: 'regency', unit: 'seal', x: 58, y: 64, owner: 'regent' },
    { id: 'pP1', t: 'pile', res: 'gold', n: 1300, x: 77, y: 70 },
    { id: 'cP1', t: 'chest', size: 2, x: 77, y: 60 },
    { id: 'cP2', t: 'chest', x: 63, y: 76 },
    { id: 'signP', t: 'sign', x: 63, y: 70, text: 'Small Print. By reading this you have agreed.' },
    { id: 'tape', t: 'artifact', artifact: 'tapebelt', x: 70, y: 76, guard: [{ u: 'knight', n: 4 }, { u: 'seal', n: 16 }] }
  ]
};

// the wall: towers on the corners of the clock, pieces of wall between them. A piece hangs on its lower end (x, y); its look says how far it goes
// and what stands on it; `block` = the tiles under it
(() => {
  const M = MISSIONS.m5, out = [[33, 30], [37, 31], [40, 34], [42, 38], [42, 43], [41, 47], [40, 49], null, [34, 49], [32, 52], [27, 52], [25, 50], null, [19, 50], [18, 47], [17, 43], [17, 38], [19, 34], [22, 32], [27, 30], null];
  const seen = new Set(M.siege && Object.values(M.siege.gates).map((g) => g.road.join()));
  for (const g of M.things) if (g.t === 'citygate') for (const [x, y] of [[0, 0], ...OBJECTS.citygate.block]) seen.add([g.x + x, g.y + y].join());
  // the tiles a piece crosses, side by side: no way through a corner
  const under = ([ax, ay], [bx, by]) => { const t = []; let x = ax, y = ay; const n = Math.abs(bx - ax) + Math.abs(by - ay); for (let i = 0; i < n; i++) { const dx = Math.abs(bx - x), dy = Math.abs(by - y); if (dx * Math.abs(by - ay) >= dy * Math.abs(bx - ax) && dx) x += Math.sign(bx - x); else y += Math.sign(by - y); t.push([x, y]); } return t; };
  let n = 0;
  out.forEach((p, i) => { if (!p) return; M.things.push({ id: 'tower' + (++n), t: 'rampart', look: 't' + n % 4, x: p[0], y: p[1] }); seen.add(p.join()); });
  out.forEach((p, i) => {
    const q = out[(i + 1) % out.length]; if (!p || !q) return;
    const [a, b] = p[1] > q[1] || (p[1] === q[1] && p[0] < q[0]) ? [p, q] : [q, p], cells = under(a, b).filter((c) => !seen.has(c.join()));
    if (!cells.length) return;
    // it stands on the first free tile under it
    const [x, y] = cells[0]; for (const c of cells) seen.add(c.join());
    M.things.push({ id: 'wall' + i, t: 'rampart', look: ['c', a[0] - x, a[1] - y, b[0] - x, b[1] - y].join(':'), x, y, block: cells.slice(1).map((c) => [c[0] - x, c[1] - y]) });
  });
  // the houses of the town, [x, y] of their left half
  [[24, 34], [22, 35], [27, 33], [32, 33], [36, 33], [37, 35], [20, 37], [22, 42], [18, 44], [20, 47], [24, 48], [27, 49], [31, 49], [33, 47], [31, 46], [26, 46], [39, 44], [39, 47], [39, 40], [38, 37], [33, 35], [19, 42], [23, 40]]
    .forEach(([x, y], i) => M.things.push({ id: 'house' + (i + 1), t: 'house', look: String(i * 5 % 9), x, y }));
})();
