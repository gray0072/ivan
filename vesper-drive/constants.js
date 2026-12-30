'use strict';

// Vesper Drive — every number that tunes the game. Loaded first. Units: metres, seconds, kilograms, radians, m/s.
// Each area keeps one block; the numbers of single cars are in data/cars.js, those of parts in data/parts.js.

// ===== car physics =====
const PHYS = {
  g: 9.81,
  dt: 1 / 120,            // step of the player's car
  dtSimple: 1 / 60,       // step of simple (AI) cars
  air: { g: 1.35 },       // gravity in the air as a share of g: short, readable jumps

  // grip: share of the tyre's grip · drag: rolling resistance, m/s² · rough: how much it shakes the body · loose: 1 = a dirt tyre bites
  surface: {
    asphalt: { grip: 1, drag: 0, rough: 0, loose: 0 },
    wet: { grip: 0.8, drag: 0.05, rough: 0, loose: 0 },
    cobble: { grip: 0.92, drag: 0.1, rough: 0.5, loose: 0 },
    concrete: { grip: 0.97, drag: 0, rough: 0.1, loose: 0 },
    metal: { grip: 0.86, drag: 0, rough: 0.15, loose: 0 },
    gravel: { grip: 0.72, drag: 0.5, rough: 0.6, loose: 1 },
    dirt: { grip: 0.75, drag: 0.4, rough: 0.7, loose: 1 },
    grass: { grip: 0.62, drag: 0.9, rough: 0.6, loose: 1 },
    sand: { grip: 0.6, drag: 1.5, rough: 0.4, loose: 1 },
    seabed: { grip: 0.68, drag: 0.6, rough: 0.6, loose: 1 },
  },
  wetGrip: 0.8,           // hard surfaces when env.wet is 1

  tyre: {
    peak: 0.105,          // slip angle of the best side grip
    fall: 0.1,            // side grip lost far beyond the peak
    lat: 1.14,            // side grip against lengthwise grip
    minU: 4,              // slip angles are counted with at least this speed
    kinematic: 7,         // below this speed the car follows its wheels like on rails, fading out up to here
    rearF: 1.1,           // rear side grip against the front one (over 1 = stable) …
    rearSlide: 0.12,      // … less this for a car with slide = 1
    lift: 0.12,           // rear grip lost when the gas is lifted in a bend, × slide
    transfer: 0.5,        // how much of the real shift of weight between the axles the grip feels
  },
  share: { front: 0.66, rear: 0.765, all: 1 },   // part of the car's weight that pushes the driven wheels to the road

  steer: {
    lock: 0.58,           // road-wheel angle at walking speed
    rateLow: 6.4, rateHigh: 3.4,       // full strokes a second at 0 and at 60 m/s …
    back: 1.7,            // … and this many times quicker back to the middle or to the other side
    extra: 0.075, extraHelp: 0.03,   // angle beyond the ideal bend: without and with help
    assist: 4.4,            // 1/s, pulls the turning rate to what the steering asks
    yawDamp: 0.8,
  },

  drift: {
    minV: 7, keepV: 5,    // m/s, to start and to stay
    natural: 0.2,         // body angle at which a slide by itself becomes a drift
    base: 0.42, baseSlide: 0.12,     // body angle held with gas and the steering in the middle; more for slide = 1
    lift: 0.3,            // share of it that stays without gas
    range: 0.4, rangeHelp: 0.26,     // added by full steering without and with help
    hand: 0.4,            // added by the handbrake
    max: 1.15,
    follow: 3.4,          // 1/s, how quickly the angle follows
    yaw: 13,              // 1/s, how quickly the turning rate follows
    side: 0.98,           // side grip in a drift
    lineMid: 0.76, lineSteer: 0.24,  // side pull with the steering in the middle, and what full steering adds or takes
    scrub: 0.27,          // share of the sliding friction that slows the car
    push: 1.12,           // engine push in a drift: keeps weak cars going
    in: 5.5, out: 4,      // 1/s, blend into and out of the drift
    end: 0.075,           // body angle at which it is over
  },

  brake: { all: 0.92, hand: 4.2, coast: 0.45, engine: 1.1, reverse: 12, reverseG: 4.2 },   // m/s², reverse: its top speed

  gear: {
    first: 14.5,          // m/s at the red line in first gear …
    top: 1.1,             // … and in the last one against the top speed
    up: 0.965,            // rpm (0..1) of an automatic change at the latest
    down: 0.84,           // changes down this far below the speed of the change up
    calm: 0.62,           // change up at this share of the speed with little gas
    gap: 0.55,            // s between two automatic changes
    clutch: 0.36,         // rpm held by the clutch when starting
  },
  boost: { small: 0.22, mid: 0.45, big: 0.85, off: 0.25 },   // s, how long the turbo needs to build up and to fall

  nitro: {
    over: 1.16,           // it pushes up to this share of the top speed
    fade: 0.14,           // … and fades over the last part of it
    min: 0.04,            // needed to start
    idle: 1 / 55,         // refill a second while driving
    drift: 1 / 11, air: 1 / 9,       // while drifting and flying
  },
  draft: { len: 24, wide: 1.8, cut: 0.28 },    // slipstream: how long, how wide, how much air drag it takes
  cap: 1.24,              // the car is never faster than this share of its top speed, also downhill

  body: {
    hz: 1.9, hzSoft: 1.55, hzStiff: 2.7, zeta: 0.62,
    bump: 0.17,           // m, suspension travel up to the stop
    rate: 2.2,            // m/s, quickest movement the dampers see: kerbs stay soft
    ip: 1.5, ir: 0.55,    // m², inertia of pitch and roll per kg
    iz: 1.25,             // m², inertia of turning per kg: light on its feet
    lean: 0.42,           // m, height at which the forces lean the body
    airLevel: 3.2,        // 1/s, how quickly it turns level in the air
    shake: 0.012,         // m, bumps of the roughest surface
  },
  wall: {
    bounce: 0.18, rub: 0.09,         // push back from a wall, and speed lost along it per m/s against it
    turn: 5,              // 1/s, turns the nose along the wall
    kick: 2.6,            // rad/s, the most a knock turns the car
    event: 1.4,           // m/s against the wall that count as a hit
    skin: 0.02,
  },
  cars: { bounce: 0.25, rub: 0.12, turn: 0.35, maxTurn: 1.1, event: 1.2, high: 1.5 },
  water: { slow: 0.25, sunk: 1, drag: 1.4 },   // depth in m from which it slows and in which the car is lost
};

// ===== bot drivers =====
const BOT = {
  step: 6,                // m between the points of the driving line
  relax: 260,             // rounds of smoothing the line
  margin: 1.25,           // m from the middle of the car to the edge of the road
  line: [0.35, 1],        // how much of the best line skill 0 and 1 use
  corner: [0.765, 0.985],  // speed in bends against what the grip allows
  brake: [0.55, 0.88],     // braking used against what the car can do
  gas: [0.86, 1],          // most gas on the straights
  brave: 0.035,           // added to corner by style.brave = 1, taken by 0
  wander: 0.7,            // m, skill 0 drifts this far from its line
  look: 4.5, lookT: 0.42, // m + s, the point it steers to
  nitro: [0.25, 1],       // chance to use a straight for nitro
  nitroRoom: 90,          // m of straight road that make nitro worth it
  pass: { look: 1.1, near: 9, gap: 0.75, rate: 3.2 },   // s and m ahead, m between the cars, m/s sideways
  stuck: { v: 1.6, after: 1.1, back: 1.5, lost: 9 },
};

// ===== rating =====
// Build.stats: each value is placed between its worst and best figure, weighted and joined; scale brings the
// weakest car to 150 and the strongest build to 1000.
const RATING = {
  t100: [9.2, 3.0, 0.34], top: [165, 320, 0.26], corner: [1.1, 1.52, 0.22], brake: [43, 28, 0.1], nitro: [0, 1, 0.08],
  low: 150, high: 1000, from: 0.08, to: 0.985,
};

// ===== city =====
// How a line of data/city.js becomes a street (sim/city-roads.js). Metres; g = steepest gradient, bend = the usual radius of a corner,
// crest = smallest radius of a hilltop or a dip, ease = over how many metres the height follows the land, clear = height of a bridge over water,
// step = metres between the points of a straight, build = share of the street front with houses, free = metres between the edge and a house.
const ROAD_KINDS = {
  motorway: { w: 12.5, lanes: 3, g: 0.045, bend: 420, crest: 1500, ease: 90, clear: 5, step: 12, build: 0, free: 7, surface: 'asphalt' },
  ramp: { w: 7, lanes: 1, g: 0.075, bend: 110, crest: 350, ease: 40, clear: 5, step: 9, build: 0, free: 6, surface: 'asphalt' },
  avenue: { w: 17, lanes: 4, g: 0.075, bend: 90, crest: 600, ease: 50, clear: 4.2, step: 11, build: 0.9, free: 5, surface: 'asphalt' },
  street: { w: 11, lanes: 2, g: 0.085, bend: 24, crest: 300, ease: 34, clear: 3.8, step: 10, build: 0.9, free: 4, surface: 'asphalt' },
  lane: { w: 7.6, lanes: 2, g: 0.095, bend: 10, crest: 110, ease: 20, clear: 2.6, step: 8, build: 0.95, free: 2, surface: 'cobble' },
  dirt: { w: 8.5, lanes: 2, g: 0.115, bend: 26, crest: 90, ease: 24, clear: 3, step: 8, build: 0, free: 4, surface: 'dirt' },
  seabed: { w: 11, lanes: 2, g: 0.09, bend: 120, crest: 300, ease: 30, clear: 0, step: 10, build: 0, free: 4, surface: 'seabed' },
};
const CITY_RULES = {
  gridStep: 10,        // the terrain grid
  cell: 16,            // the look-up grid of roads and solid things
  apron: 4,            // over how many metres the edge of a road melts into the land
  snap: 24,            // an end this near to another road is joined to it
  merge: 12,           // crossings nearer than this become one
  over: 6.4,           // height of a road over the road below it
  flat: 14,            // the land is level with the road this far beyond its edge…
  slope: 24,           // …and reaches its own height over at least this many metres more
  tunnelDepth: 5.2,    // so much land above a road makes a tunnel
  viaduct: 2.8, embankment: 7.5,   // a motorway / another road this high above the land stands on pillars
  haloGap: 7.4,        // from the middle of the motorway to the middle of each half
  rampLength: 215, rampSide: 25,   // an interchange: how far along the motorway a ramp leaves, how far beside it it meets the avenue
  railDrop: 2.2,       // the land falls this much beside a road: a rail
  forest: 2600,        // trees of the hills
};
// Houses by style: front, depth, height (from, to), gap between two, how uneven the ground under one may be, chance of a second row behind.
const BLOCK_STYLES = {
  tower: { w: [24, 42], d: [24, 38], h: [60, 200], gap: [5, 14], uneven: 4, back: 0.75 },
  podium: { w: [22, 46], d: [18, 30], h: [12, 34], gap: [3, 9], uneven: 4, back: 0.4 },
  townhouse: { w: [9, 17], d: [10, 14], h: [10, 18], gap: [0, 0.4], uneven: 3.5, back: 0.35 },
  warehouse: { w: [28, 58], d: [18, 28], h: [8, 14], gap: [6, 26], uneven: 2.5, back: 0.3 },
  brick: { w: [24, 60], d: [18, 34], h: [9, 20], gap: [8, 30], uneven: 4, back: 0.6 },
  villa: { w: [13, 21], d: [10, 15], h: [6, 10], gap: [14, 44], uneven: 7, back: 0.12 },
  hotel: { w: [24, 42], d: [14, 20], h: [16, 40], gap: [6, 20], uneven: 4, back: 0.3 },
  cottage: { w: [10, 16], d: [9, 13], h: [5, 9], gap: [12, 60], uneven: 5, back: 0.1 },
};
// ===== end of city =====

// ===== career =====
// Money and Board points. A race pays: class pay × kind × place × difficulty × night × tired (Career.prize).
const CAREER = {
  start: { pip: 3000, civet: 1800, regent: 1200 },     // credits a new game begins with, by the car taken: the slower car gets more
  // the class of a race is the build rating of its field, so a better car meets better rivals and earns more
  classes: [
    { id: 'street', name: 'Street', from: 0, pay: 620, points: 30 },
    { id: 'club', name: 'Club', from: 300, pay: 1100, points: 39 },
    { id: 'city', name: 'City', from: 430, pay: 2250, points: 50 },
    { id: 'halo', name: 'Halo', from: 570, pay: 3600, points: 62 },
    { id: 'crown', name: 'Crown', from: 710, pay: 4600, points: 70 },
  ],
  kinds: {
    circuit: { pay: 1, points: 1 }, sprint: { pay: 0.9, points: 0.95 }, drift: { pay: 0.95, points: 0.95 }, drag: { pay: 0.6, points: 0.6 },
    trial: { pay: 0.7, points: 0.6 }, chase: { pay: 0.9, points: 0.95 }, duel: { pay: 0.8, points: 0.9 },
  },
  placePay: [1, 0.62, 0.45, 0.3, 0.24, 0.2],           // 1st, 2nd … last: a loss still pays
  placePoints: [1, 0.5, 0.3, 0.12, 0.06, 0.04],
  difficulty: { easy: { pay: 0.9, points: 0.95 }, medium: { pay: 1, points: 1 }, hard: { pay: 1.2, points: 1.1 } },
  night: 1.5,                                          // money and points at night (hours.night … hours.dawn)
  hours: { dawn: 5, day: 7, dusk: 18, night: 21 },     // when each begins
  // a race won again and again: the share left after 0, 1, 2 … wins; a loss tires it by `lost`; `rest` comes back each day
  tired: { pay: [1, 0.75, 0.55, 0.4, 0.3], points: [1, 0.6, 0.35, 0.2, 0.12], lost: 0.25, rest: 0.4 },
  call: 1.3,                                           // a race a rival asked for pays this much more
  route: { wins: 3, pay: 0.6 },                        // own routes: wins until the street has a name; share of the pay
  // the field of a race, in points of build rating round the player's own, for five rivals; skill: of the drivers, 0..1
  grid: {
    easy: { from: -120, to: -50, skill: [0.2, 0.45] },
    medium: { from: -95, to: -6, skill: [0.4, 0.65] },
    hard: { from: -82, to: 2, skill: [0.6, 0.85] },
    help: 26, most: 104,                               // each race lost in a row, any race, makes the next field this much slower
    away: 25, foe: 30, luck: 40,                       // points a rival of another district is counted worse, one with a grudge better, chance
  },
  pacePerPoint: 0.0004,                                // Driver.pace against build rating: 100 points are worth 4 % of speed (to be measured by the races)
  pace: [0.9, 1.06],
  leader: { easy: -80, medium: -45, hard: -35, help: 22, most: 110, champion: -70 },   // a leader's build rating is moved by this; each lost try takes `help` more
  sell: { car: 0.6, part: 0.5 },
  kindPrice: 0.2,                                      // another kind of a level 3 part, share of its price
  shop: [0, 0, 1, 3],                                  // leaders beaten before parts of level 0..3 are sold
  step: 60,                                            // points of build rating a new car must bring to be advised
  spend: 0.95,                                         // the goal chip advises a part that costs at most this share of the money
  jobs: { perDay: 3, pay: [620, 950, 1400, 1950, 2550, 3100, 3500], points: 6, late: 0.35 },   // pay by leaders beaten; late or scratched: this share
  find: { part: 350, tape: 500 },                      // credits for a found part and a tape
  open: 2,                                             // unbeaten districts open at the same time
  fresh: { run: 2.5, win: 1.6, lost: 0.8 },            // the goal chip counts a race never driven, or never won, as worth this much more; × lost for each loss in a row
  lap: { pay: 25000, need: 100, move: -70, help: 30, most: 90 },     // need: build % of one own car; move, help, most: as for a leader, for the whole field
  days: 5,                                             // days worked out at most when the clock has jumped
};
const BOARD = {
  low: 100, top: 3000, bend: 1.4,                      // points: low at place 100, low + top at place 1, denser below
  form: { step: 2.4, max: 15, calm: 0.07 },            // places a rival's form moves a day and at most; leaders and the top ten × calm
  pull: 0.24,                                          // a day, back to where the form says
  races: 45, far: 4,                                   // races between rivals a day; places between two who meet at most
  win: { base: 3, up: 0.14, max: 36, sigma: 90 },      // points won: base + up × the lead of the beaten one; sigma: chance by build rating
  grudge: { lost: 22, dirty: 25, passed: 9, fade: 4, call: 30 },     // 0..100; call: from here on they ask for a race
  respect: { lost: 6, clean: 9, beat: 3, call: 45 },
  calls: { most: 3, days: 2, chance: 1, near: 16, power: 170 },   // open challenges, how long, places and build rating away at most
  news: 4,
  marks: [90, 80, 70, 60, 50, 40, 30, 20, 10, 5, 2],    // places worth a word when the player reaches them for the first time
};

// ===== shell =====
const CURSOR_HIDE_MS = 2000;        // the mouse cursor hides in fullscreen after this rest
const STEP_FALLBACK = 1 / 120;      // s: the fixed step while PHYS (the car's block) is not there
const FRAME_MAX = 0.1;              // s: a longer frame is cut, the game slows down instead of jumping
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const HELP = { easy: 1, medium: 0.5, hard: 0 };            // steering and braking help of the player's car
const QUALITIES = ['auto', 'low', 'medium', 'high'];
const CAMERAS = ['near', 'far', 'bonnet'];
const START_CREDITS = 1500;
const MAX_CARS = 12;
const CHEAT_CREDITS = 100000, CHEAT_HOURS = 3;
// controls
const KEY_STEER_IN = 9, KEY_STEER_OUT = 12;                // 1/s: how fast a key turns the wheel and lets it go (the car filters again by speed)
const JOY = { r: 62, dead: 0.09, curve: 1.45 };            // px, share, power: the floating stick for steering
const PAD_DEAD = 0.14, PAD_CURVE = 1.4;
const PAD_REPEAT = [0.38, 0.13];                           // s: the first and the next repeats of a held direction in a menu
const SPEND_ARM = 3;                                       // s: a spending button asked for by the pad or a key waits so long for the second press
// what the HUD shows
const HUD_NUM = {
  minimapM: 190, minimapFast: 330, fastAt: 60,             // m of the city from the middle of the minimap to its edge: slow, and at fastAt m/s
  tileM: 1500,                                             // m: side of the painted piece of the map around the player
  message: 2.6, radio: 6, radioGap: 1.2, district: 3.4,    // s on the screen
  slowTick: 0.2                                            // s between the refreshes of clock, tide and place
};
const TIDE_DISTRICTS = ['harbour'];                        // the tide chip is shown here, and while a tide road is near
// the voice of each car: how its engine is synthesised (core/engine.js); CARS[id].voice wins when the car data gives one
const CAR_VOICE = { pip: 'four', civet: 'four', regent: 'six', zest: 'four', ox: 'eight', dray: 'six', k2: 'six', aria: 'electric', gt: 'eight', halcyon: 'six' };
const HEAR_M = 90;                                         // m: other cars are heard inside this distance
