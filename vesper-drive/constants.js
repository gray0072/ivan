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
    step: 0.6, hop: 3,    // m the ground may rise under a wheel in one step before it is an edge (the side of a higher road) and no slope; m/s up at most from an edge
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
  plan: 350,              // m before the end of its way where a bot in the free city plans the next one
  slice: 12000,           // point moves of the line worked out in one step of the world: well under a millisecond
  sight: [1, 20],         // in a power cut: share of the reach of its lamps, and m more for skill 1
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
  // s and m ahead, m between the cars, m/s sideways; near2: s that a metre to the side is worth in the choice of the side; late: s it needs besides, or it lifts
  pass: { look: 2, near: 9, gap: 0.75, rate: 4.5, near2: 0.12, late: 0.3 },
  stuck: { v: 1.6, push: 4, after: 1.1, back: 1.5, more: 0.7, same: 9, lost: 9 },   // more: s longer for each further try within `same` m
    // push: slower than this without progress counts as standing
  early: 5.5, inBend: 0.6, // m before a bend where its speed is reached; m/s more than planned that are kept inside one
  drift: { bend: 0.014, minV: 8, fast: 1.18, pull: 0.25, hold: 1.1, counter: 0.9 },     // style.drift: 1/m of a bend worth a slide, its slowest speed, × the speed of the bend, s of handbrake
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
    easy: { from: -185, to: -102, skill: [0.2, 0.45], kind: { drag: 116 } },     // kind: instead of grid.kind on this level
    medium: { from: -155, to: -71, skill: [0.4, 0.65] },
    hard: { from: -140, to: -59, skill: [0.6, 0.85] },
    // the player starts last and has to pass everybody: worth about 50 points in a circuit (tools/pace.js --field). Kinds with one rival need another field
    kind: { circuit: 0, sprint: -60, drag: 110, chase: 115, duel: 15 },
    help: { easy: 40, medium: 26, hard: 26 }, most: 120,  // each race lost in a row, any race, makes the next field this much slower
    away: 25, foe: 30, luck: 40,                       // points a rival of another district is counted worse, one with a grudge better, chance
  },
  // measured by tools/pace.js on eight races, 168 drives, scatter 1.2 %: 100 points of rating take 3.79 % off the time, skill 0 → 1 takes 15.7 % (414 points),
  // Driver.pace + 1 % takes only 0.37 %, because it works in the bends alone
  timePerPoint: 0.000379, skillPoints: 414, pacePerPoint: 0.00103,
  pace: [0.88, 1.08],
  // the marks of a trial (and of a drift event, in points): gold is what a driver of skill 0.6 makes in the player's own car; points of rating easier or harder by
  // level; the losses in a row help as in grid.help. drift: × the points asked, help: × for each loss in a row, least
  target: { easy: 75, medium: 0, hard: -90, drift: { easy: 0.55, medium: 1, hard: 1.2, help: { easy: 0.1, medium: 0.06, hard: 0.06 }, least: 0.7 } },
  leader: { easy: -80, medium: -45, hard: -35, help: { easy: 36, medium: 22, hard: 22 }, most: 110, champion: -70 },   // a leader's build rating is moved by this; each lost try takes `help` more
  sell: { car: 0.6, part: 0.5 },
  kindPrice: 0.2,                                      // another kind of a level 3 part, share of its price
  shop: [0, 0, 1, 3],                                  // leaders beaten before parts of level 0..3 are sold
  step: 60,                                            // points of build rating a new car must bring to be advised
  treat: 0.12,                                         // a look part is advised while saving for a car when it costs at most this share of the money
  second: 15,                                          // points faster a second car must be with the money at hand
  spend: 0.95,                                         // the goal chip advises a part that costs at most this share of the money
  jobs: { perDay: 3, pay: [620, 950, 1400, 1950, 2550, 3100, 3500], points: 6, late: 0.35 },   // pay by leaders beaten; late or scratched: this share
  // power cuts: one district, at night; chance of a night (after a night with light it always comes), from … hour and how many hours; warned so many hours
  // before; a race without light pays this much more; hours the garage skips to when such a race is started by day
  cut: { chance: 0.25, from: [21.5, 22.5], hours: [4.5, 6], warn: 4, pay: 1.25 },
  // hours in which a thing of dawn or dusk can be found: the slowest car needs 145 s from the garage to the dawn ones, 184 s to the dusk ones (1 h = 60 s)
  window: { dawn: [4, 9], dusk: [17, 22.5] },
  find: { part: 350, tape: 500 },                      // credits for a found part and a tape
  open: 2,                                             // unbeaten districts open at the same time
  fresh: { pay: 600, run: 4, win: 2, lost: 0.8, over: 15, hard: 0.05, short: 6, time: 170, long: 0.2 },            // pay: credits for a race driven for the first time, whatever the place; the goal chip counts a race never driven, or never won, as worth this much more; × lost for each loss in a row,
                                                       // × hard when it is made for cars more than `over` points faster; × long, when it takes more than `time` seconds, until `short` races are driven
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
const REWIND_S = 3;                 // s: one press of the rewind
const INTRO = { time: 3, lap: 8.5, hold: 0.35, side: 4.6 };   // s of the flight along the grid, s before it can be skipped, m beside the middle of the road
const START_TO = 'race-old', START_M = 22;   // a new game: the place of the first race, m along the way there where the car stands
const ARRIVE = { reach: 26, from: 60, at: 9, free: 80, v: 3.5, slope: 0.3 };   // m from which the button of the goal's place is there; the automatic gas near a goal: m where the car begins to slow down, where it stands, where it may be helped again; m/s at the place and more a metre away
const FILM = { least: 4.4, letter: 0.052 };      // the ending: s a caption stays at least, s a letter
const FIND_HELP = { reach: 200, after: [35, 30] };      // a hidden thing: m around it, s of driving there until its riddle is said, and until the side and the metres are
const RESULT_WAIT = 2.2;            // s: the car rolls out behind the place before the result opens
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

// ===== races and traffic =====
const WORLD = {
  hourSeconds: 60,        // s of play for one hour of the city: a day lasts 24 minutes
  start: { hour: 19.2, day: 1 },
  tide: { period: 12.4, open: 0.25, warn: 0.6, first: 3.1 },   // h; the Low Road is open below this level (a third of the time); h of warning; hour of the first high water
  weather: {              // chance of each kind; a spell lasts from … to … hours
    kinds: { clear: 0.46, overcast: 0.26, rain: 0.18, fog: 0.1 }, spell: [2.5, 6],
    wetUp: 1 / 45, wetDown: 1 / 150, fog: 1 / 40,              // a second: how fast the road gets wet, dries, and the fog comes and goes
    fogOf: { clear: 0, overcast: 0.12, rain: 0.3, fog: 1 },
  },
  place: { near: 9, off: 14 },       // m to a place: where it begins to count and where it ends
  districtHold: 0.8,      // s in a new district before it is told
  rewind: { every: 0.2, seconds: 8 },
  reset: { sunk: 0.9, stuck: 2.5, tell: 1.5, dry: 500, below: 6, clear: 7, speed: 0, side: 0.25 },   // s in deep water; s of gas without moving, and s until the player is told; m to the last dry road that still count; m under the land; m free of other cars
  lapHours: 0.25,         // hours a second at most, when the night of the Last Lap follows the way
  far: 420,               // m, rivals farther away than this from the player do not collide with traffic
};

const TRAFFIC = {
  max: 24,
  // share of max by hour (0–24) and by district
  hours: [[0, 0.3], [3, 0.16], [5, 0.24], [7, 0.8], [9, 0.95], [12, 0.85], [16, 1], [18, 1], [20, 0.7], [22, 0.45], [24, 0.3]],
  district: { glass: 1, old: 0.62, harbour: 0.55, iron: 0.6, coast: 0.85, hills: 0.42 },
  halo: 0.85,             // on the motorway, wherever it runs
  // spawning: outside of `near`, beyond `seen` inside the view; taken away behind `gone` out of view and `lost` in it
  ring: { near: 95, seen: 270, far: 330, gone: 175, lost: 380, cone: 0.95, turn: 0.35 },   // m, cone: half the angle of the view, turn: so much beyond it counts as seen when a car comes or goes
  tries: 3,               // places tried 15 times a second
  gap: 26,                // m to the next car on the lane when one appears
  speed: { motorway: 26, avenue: 14.5, street: 12, lane: 7.5, ramp: 14 },      // m/s
  turnSpeed: 5.6, bend: 2.6,         // m/s through a crossing, m/s² sideways in a bend
  accel: 2.4, brake: 3.4, hard: 8.5, // m/s²
  room: 2.6, headway: 1.25,          // m and s to the car in front
  look: 26,               // m before a crossing where it plans its way
  claim: 13,              // m before it where it asks for the crossing
  swing: 2.4,             // m/s sideways when it finds its lane
  signal: { green: 11, amber: 2.4, clear: 1.6 },               // s: green, amber, all red
  horn: { wait: 3.5, pause: 6, cut: 6.5 },                     // s behind a standing car, s between two, m/s² of braking that make it use the horn
  loose: { from: 1.6, slide: 6, roll: 3, turn: 2.4, rest: 1.6, back: 5 },      // knocked out of its lane: m/s of push, m/s², 1/s, s, m of drive until it is straight again
  cross: 1,               // m, two ways over a crossing nearer than the cars are wide plus this do not go together
  // share of the traffic, size, weight, pace; own shapes for the renderer
  kinds: {
    town: { share: 0.24, l: 3.6, w: 1.64, h: 1.5, mass: 950, pace: 1 },
    sedan: { share: 0.34, l: 4.5, w: 1.78, h: 1.42, mass: 1350, pace: 1.05 },
    estate: { share: 0.16, l: 4.7, w: 1.8, h: 1.48, mass: 1450, pace: 1 },
    van: { share: 0.14, l: 5.1, w: 1.96, h: 2.1, mass: 2100, pace: 0.94 },
    lorry: { share: 0.08, l: 7.4, w: 2.3, h: 3.0, mass: 6500, pace: 0.82 },
    bus: { share: 0.04, l: 9.6, w: 2.4, h: 3.0, mass: 9000, pace: 0.8 },
  },
  colours: 12,            // how many paints the renderer has for them
};

// rivals who drive in the city at night (sim/cruise.js)
const CRUISE = {
  count: [1, 4],          // how many are out in one night
  luck: 160, foe: 120, home: 200, met: 90,    // points of build rating: chance, a grudge, a home in an open district, each duel already driven with him, when it is chosen who
  far: 500,               // m from the player where one appears first
  meet: { within: 900, wait: 35, to: 1000 },   // nobody within … m for … s: one who has not raced yet turns up in the player's district, between far and … m away
  pace: 1.3,              // against the speed of the traffic
  call: 45,               // m, the horn is heard as a call
  answer: 2.5,            // s until the duel begins; the way is worked out meanwhile
  lost: 160,              // m, too far away: the call is off
};

const RACE = {
  count: 3,               // s of the count-down after the grid is shown
  grid: 1.2,              // s on the grid before the count starts
  slot: 7.2, first: 5,    // m between two places of the grid, m from the line to the first
  gate: 190,              // m between two gates at the most
  gateReach: 6,           // m beyond the edge of the road that still count as through the gate
  wrong: 1.6,             // s the wrong way before it is told
  off: { m: 26, s: 3.5 }, // m from the way and s: put back
  stuck: 2.8,             // s without progress until a rival is put back
  back: 11,               // m/s a car has when it is put back
  after: 45,              // s the others have after the player's finish is worked out; and the player after the first three
  field: { circuit: 6, sprint: 6, drift: 1, drag: 2, trial: 1, chase: 2, duel: 2 },   // cars at the start, the player with them
  // cars on the road during a race; the other kinds have none. They are kept in the 390 m ahead of the player, so 3 are one car every 130 m
  // (measured with six bots: 7 cars gave 21 hard knocks a race and 14 % of time lost, 3 give 9 and 9 %)
  traffic: { sprint: 3, duel: 4 },
  // the rivals by difficulty: skill of the last and of the first one, rating against the player's car, rewinds of the player
  level: {
    easy: { skill: [0.16, 0.42], rating: 0.92, rewinds: 5, help: 0.9 },
    medium: { skill: [0.4, 0.7], rating: 1, rewinds: 2, help: 0.5 },
    hard: { skill: [0.68, 0.96], rating: 1.05, rewinds: 0, help: 0 },
  },
  catchUp: { power: 0.06, from: 25, full: 220 },   // at most 6 % more or less power, by the metres to the player; never on Hard
  drift: { point: 6.5, chain: 1.6, step: 1100, max: 5, min: 0.16, wall: 1.4 },   // points per rad·m; s a chain lives; points of a chain for the next ×; m/s against a wall
  drag: {
    launch: [0.52, 0.66, 0.42, 0.76],   // the needle at "go": the perfect part, and around it the good one
    kick: [2.6, 1.3], kickTime: 1.5,    // m/s² for a perfect and a good start, s
    shift: [0.93, 0.995, 0.86], push: [1.8, 0.8], pushTime: 0.45,   // the needle at a change up: perfect from … to, good from
    lost: 0.35,                         // s without push after a start with spinning wheels
    power: 0.00114,                     // engine for one point of build rating: 100 points are 3.8 % of time, a third of the power's change
    heats: 3, need: 2,                  // heats at most, and heats won that end it
    wait: 3, pause: 3.2,                // s the slower car still has; s until both stand on the line again
  },
  chase: { near: 75, wide: 130, lost: 6, start: 26 },   // m that count as close, m that are the limit, s beyond it until it is over, m to the leader at the start
  // m ahead that win (on the motorway), but not before `least` s: one knock at the start decides nothing; s in front altogether, s until the one in front wins
  duel: { gap: 300, halo: 600, least: 60, time: 120, end: 300 },
  barrier: { w: 2.2, h: 1.0, clear: 1.6 },
};

// ===== look =====
const VIEW = {
  // what each quality level may cost; 'auto' picks one of them by the device and then only moves the resolution
  quality: {
    low:    { dpr: 1.0, tile: 256, aniso: 2, aa: false, standard: false, env: 32,  shadow: 0,    clouds: 1, coat: false, spot: false, far: 1400 },
    medium: { dpr: 1.5, tile: 512, aniso: 4, aa: true,  standard: true,  env: 64,  shadow: 1024, clouds: 2, coat: false, spot: true,  far: 2600 },
    high:   { dpr: 2.0, tile: 512, aniso: 8, aa: true,  standard: true,  env: 128, shadow: 2048, clouds: 3, coat: true,  spot: true,  far: 4000 }
  },
  auto: { wait: 12, trial: 10, lift: 45, most: 240 },   // s: a fair pace before a step up is tried; a trial that fails sooner doubles the wait; a quick pace before a level up; the longest wait
  flash: 1.7,                           // the strength of the head lamps while the driver flashes them
  autoSlow: 1 / 34, autoFast: 1 / 56,   // seconds per frame: above the first the resolution goes down, below the second up
  autoStep: 0.12, autoMin: 0.6,         // share of the resolution per step, the least share
  envEvery: 0.2,                        // hours of the game between two pictures of the surroundings for reflections
  skyEvery: 0.002,                      // hours of the game between two reckonings of the light, about 7 s of its clock
  shadowReach: 64,                      // metres round the player with real shadows
  sunrise: 5.6, sunset: 19.6,           // hours
  lampsOn: 18.2, lampsAll: 20.6, lampsOff: 5.0, lampsNone: 6.6,   // street lamps and windows come on and go off one by one
  maxGlows: 520, maxPools: 200,         // lights of the cars in one frame
  rivalFull: { low: 26, medium: 70, high: 140 },   // metres to the eye: rivals farther away are drawn as simple as the traffic
  closeUp: 14,                          // metres to the eye: nearer cars of the traffic get a full body, rivals full wheels
  trafficTo: { low: 190, medium: 340, high: 480 },   // metres to the last car of the traffic that is drawn
  city: {                               // metres by quality: full streets up to near, their small things up to detail
    near: { low: 270, medium: 480, high: 700 }, detail: { low: 50, medium: 130, high: 210 }, first: 60, bushes: 17,
    treesFull: { low: 28, medium: 60, high: 95 }, treesTo: { low: 300, medium: 560, high: 950 }, treesNear: { low: 60, medium: 140, high: 300 }, treesFar: { low: 260, medium: 700, high: 1600 },   // metres, metres, how many of a kind
    signals: { low: 170, medium: 260, high: 380 }, neon: 5000,
    slice: 24, budget: 4, hurry: 14     // ms of work per slice behind the title, per frame on the road, and per frame when the street under the eye is not there yet
  },
  effects: { particles: { low: 260, medium: 520, high: 900 }, marks: { low: 500, medium: 1000, high: 1800 }, rain: { low: 420, medium: 1000, high: 1800 }, smoke: 58, trailFrom: 44 }   // smoke: puffs a second of a full slide; trailFrom: m/s
};
const CAMERA = {
  near: { back: 5.1, up: 1.75, look: 0.95, ahead: 3.2, fov: 58 },
  far: { back: 7.6, up: 2.7, look: 1.0, ahead: 4.0, fov: 56 },
  bonnet: { fov: 66 },
  orbit: { back: 6.2, up: 1.3, look: 0.55, fov: 38, turn: 0.18 },   // turn: radians per second
  wide: 17, wideAt: 55,                 // degrees added to the view at this speed, m/s
  follow: 6.5, rise: 9,                 // how fast the camera turns behind the car and follows its height, 1/s
  slipShare: 0.45,                      // how much of the drift angle the camera takes over
  shake: 0.018, shakeFrom: 45,          // metres at double this speed; from this speed, m/s
  clear: 0.7                            // metres the camera stays above the ground
};
