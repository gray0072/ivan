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
