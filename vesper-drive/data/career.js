'use strict';

// Vesper Drive — the story of the career as plain data: districts and their leaders, the daily jobs, the hidden parts of the
// Halcyon and Viggo's tapes, the words of goals and refusals. Used by sim/career.js, the map, the garage and the cards.
// Texts are English keys for tr(); numbers that tune the game are in constants.js (CAREER, BOARD).

// the order in which districts open; two unbeaten ones are open at a time. rating: the build ratings its races are made for
const DISTRICTS = {
  old: { name: 'Old Vesper', leader: 'tomas-quill', rating: [150, 520] },
  harbour: { name: 'Tern Harbour', leader: 'juno-kask', rating: [150, 580] },
  glass: { name: 'Glass Quarter', leader: 'iris-vane', rating: [260, 680] },
  iron: { name: 'Ironworks', leader: 'berta-flint', rating: [340, 780] },
  hills: { name: 'Lantern Hills', leader: 'elio-marsh', rating: [440, 880] },
  coast: { name: 'Amber Coast', leader: 'sunny-rask', rating: [520, 1000] },
};
const DISTRICT_IDS = Object.keys(DISTRICTS);

// to challenge a leader: place on the Board, wins in the district, build rating of the car; what a win gives
const LEADERS = {
  'tomas-quill': { district: 'old', place: 88, wins: 3, build: 310, pay: 4000, points: 90 },
  'juno-kask': { district: 'harbour', place: 76, wins: 3, build: 370, pay: 5500, points: 110 },
  'iris-vane': { district: 'glass', place: 60, wins: 3, build: 470, pay: 8000, points: 130 },
  'berta-flint': { district: 'iron', place: 44, wins: 3, build: 560, pay: 11000, points: 150 },
  'elio-marsh': { district: 'hills', place: 28, wins: 3, build: 650, pay: 15000, points: 170 },
  'sunny-rask': { district: 'coast', place: 14, wins: 3, build: 720, pay: 20000, points: 190 },
};
const LEADER_IDS = Object.keys(LEADERS);
const CHAMPION = { id: 'noor-adair', place: 2, build: 770, pay: 25000, points: 0 };

// leaders beaten before a car is sold
const CAR_SHOP = { pip: 0, civet: 0, regent: 0, zest: 0, dray: 1, ox: 1, aria: 1, k2: 2, gt: 3 };
// every car has a goal of its own: so many races of one kind won in it (own races of a leader do not count). It brings points and a star
const CAR_GOALS = {
  pip: { kind: 'circuit', n: 3 }, civet: { kind: 'drift', n: 3 }, regent: { kind: 'chase', n: 2 }, zest: { kind: 'sprint', n: 4 }, dray: { kind: 'trial', n: 2 },
  ox: { kind: 'drag', n: 3 }, aria: { kind: 'trial', n: 3 }, k2: { kind: 'circuit', n: 5 }, gt: { kind: 'duel', n: 4 }, halcyon: { kind: 'sprint', n: 5 },
};

const JOB_KINDS = {
  courier: {
    name: 'Delivery', text: 'Bring {item} from {from} to {to} in time.', pay: 1, pace: [52, 60, 68],   // km/h on average, by difficulty
    items: ['a tray of warm buns', 'a cello in a big case', 'forty paper lanterns', 'a box of clock springs', 'the choir\'s sheet music', 'a very calm parrot', 'three buckets of blue paint', 'a wedding cake', 'spare bulbs for the lighthouse', 'a goldfish called Admiral'],
  },
  test: {
    name: 'Test drive', text: 'Drive the {car} for the shop: {goal}.', pay: 0.95,
    goals: [
      { id: 'speed', text: 'reach {n} km/h', share: 0.92 },       // share of the car's top speed
      { id: 'drift', text: 'hold a drift for {n} seconds', n: 4 },
      { id: 'air', text: 'stay in the air for {n} second', n: 1 },
      { id: 'stop', text: 'stop from 100 km/h in {n} metres', share: 1.12 },   // share of its best braking way
    ],
  },
  clean: { name: 'Handle with care', text: 'Bring the {car} from {from} to {to} without a scratch.', pay: 1.1, hits: 1 },   // hits: knocks that are forgiven
};

// when: any · day · dawn · dusk · night · tide (the Low Road is dry) · dark (a power cut in the district). leaders: beaten before it can be found.
// The city gives each id its place later.
const FINDS = [
  { id: 'part-lamps', part: 'lamps', name: 'The two round lamps', district: 'old', when: 'day', leaders: 0, hint: 'A cafe in Old Vesper uses them to light its menu.' },
  { id: 'part-brakes', part: 'brakes', name: 'The brake drums', district: 'harbour', when: 'day', leaders: 0, hint: 'Someone in the harbour plants flowers in them.' },
  { id: 'part-gearbox', part: 'gearbox', name: 'The gearbox', district: 'iron', when: 'day', leaders: 1, hint: 'It holds a door open in a hall of the Ironworks.' },
  { id: 'part-tyres', part: 'tyres', name: 'The four wheels', district: 'coast', when: 'day', leaders: 1, hint: 'They are the swings behind the funfair.' },
  { id: 'part-suspension', part: 'suspension', name: 'The springs', district: 'hills', when: 'dawn', leaders: 1, hint: 'A gate in Lantern Hills closes far too softly at dawn.' },
  { id: 'part-weight', part: 'weight', name: 'The light doors', district: 'glass', when: 'day', leaders: 2, hint: 'They hang as art on a plaza of the Glass Quarter.' },
  { id: 'part-turbo', part: 'turbo', name: 'The blower', district: 'iron', when: 'dusk', leaders: 2, hint: 'The quarry whistles at dusk. It is not the wind.' },
  { id: 'part-nitro', part: 'nitro', name: 'The blue bottle', district: 'harbour', when: 'tide', leaders: 2, hint: 'Look beside the Low Road when the water is away.' },
  { id: 'part-engine', part: 'engine', name: 'The engine', district: 'old', when: 'dark', leaders: 3, hint: 'Its brass plate shines back at headlights when Old Vesper has no light.' },
];
const TAPES = [
  { id: 'tape-1', name: 'Tape 1: The first lap', district: 'old', when: 'any', leaders: 0, hint: 'Near the garage, where Viggo ate his lunch.' },
  { id: 'tape-2', name: 'Tape 2: A bridge at four', district: 'glass', when: 'day', leaders: 0, hint: 'By the river, under the busiest bridge.' },
  { id: 'tape-3', name: 'Tape 3: Salt on the wheel', district: 'harbour', when: 'day', leaders: 1, hint: 'At the foot of the last crane.' },
  { id: 'tape-4', name: 'Tape 4: The girl with the compass', district: 'hills', when: 'dusk', leaders: 1, hint: 'At a viewpoint, when the lamps come on.' },
  { id: 'tape-5', name: 'Tape 5: Iron remembers', district: 'iron', when: 'day', leaders: 2, hint: 'Between the rails that go nowhere.' },
  { id: 'tape-6', name: 'Tape 6: The long straight', district: 'coast', when: 'dawn', leaders: 3, hint: 'At the end of the pier, before the baker opens.' },
  { id: 'tape-7', name: 'Tape 7: What the sea keeps', district: 'harbour', when: 'tide', leaders: 4, hint: 'Halfway along the Low Road.' },
  { id: 'tape-8', name: 'Tape 8: When the lights went out', district: 'glass', when: 'dark', leaders: 5, hint: 'On the darkest plaza of the Glass Quarter.' },
  { id: 'tape-9', name: 'Tape 9: For whoever finds this', district: 'old', when: 'night', leaders: 6, hint: 'Where the first tape was.' },
];

const LOOK_WORDS = { paint: 'Paint', pattern: 'Pattern', glow: 'Underglow' };
const WHEN_NAMES = { any: 'any time', dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night', tide: 'at low tide', dark: 'in a power cut' };

// words for a refusal {why, need, have}: Career.say(refusal)
const REFUSALS = {
  money: '{short} credits short: you have {have} of {need}.',
  leaders: 'Opens after {need} district leaders. Beaten so far: {have}.',
  leaders1: 'Opens after one district leader. Beaten so far: {have}.',        // <why>1: the words when need is 1
  district: '{district} opens when you beat {name}.',
  place: 'Needs place {need} on the Board. You are at {have}.',
  wins: 'Needs {need} wins in {district}. You have {have}.',
  build: 'Your car needs strength {need}. It has {have}.',
  percent: 'Needs one car built to {need} %. Your best has {have} %.',
  first: 'Only number 1 on the Board may start. You are at {have}.',
  hour: 'Only {when}.',
  tide: 'Only at low tide. The time is on the map.',
  dark: 'Only when {district} has a power cut.',
  style: 'Needs {need} points of style. This car has {have}.',
  level: 'Fits only a part of level {need}. Yours is level {have}.',
  have: 'You already have it.',
  last: 'This is your only car. Buy another one first.',
  story: "Viggo's car is not for sale.",
  done: 'Already done.',
  unknown: 'Not possible here.',
};

// the goal chip: Career.next(save)
const GOALS = {
  lap: 'The Last Lap is open. Start it at dusk.',
  leader: 'Challenge {name} in {district}.',
  champion: 'Challenge {name} for place 1.',
  part: 'Buy {part}, level {level}: {price} credits.',
  look: 'Finish the look of your car: {part}, {price} credits.',
  car: 'Buy the {car}: {price} credits.',
  second: 'You have money for a second car: the {car}, {price} credits.',
  trade: 'Swap your {old} for the {car}: {price} credits.',
  use: 'Take the {car}: it can become faster than your car.',
  save: 'Win races for the {car}: {have} of {need} credits.',
  saveTrade: 'Win races to swap your {old} for the {car}: {have} of {need} credits.',
  find: '{hint}',
  job: 'A job for the day: {job}, {pay} credits.',
  dayRace: 'A new race by daylight: {name}, {district}.',
  call: '{name} wants to race you.',
  wins: 'Win races in {district}: {have} of {need}.',
  place: 'Climb to place {need} on the Board. You are at {have}.',
  build: 'Win money for parts: strength {have} of {need}.',
  percent: 'Fit every part to one car: {have} % now.',
  free: 'The city is yours. Race where you like.',
};

// the radio: one line per event of the day
const NEWS = {
  up: '{a} is climbing: place {place} this morning, {n} places up.',
  down: 'A bad day for {a}: down {n} to place {place}.',
  upset: 'Nobody expected that: {a} beat {b}.',
  passed: '{a} has slipped past you on the Board. Place {place}. Just so you know.',
  youUp: 'A name to remember: the driver from Viggo\'s garage is at place {place}, {n} places up.',
  youStay: 'The driver from Viggo\'s garage is still at place {place}. We are waiting. No hurry. Some hurry.',
  first: 'Number 1 still comes from Viggo\'s garage. The old man would pretend not to smile.',
  noor: '{a} is number 1. In other news, the sea is wet.',
  call: '{a} is asking for the driver from Viggo\'s garage. It sounded like a race.',
  grudge: '{a} has not forgotten a certain race. Be nice in the queue.',
  top: '{a} is in the top ten this morning. Somebody bring a cake.',
  leader: '{a} was seen polishing the car in {district}. That is never a good sign.',
  quiet: 'A quiet night on the Board. Even the gulls slept.',
};
