'use strict';

// Hill Courier — every number that tunes the game. Loaded first. Units: metres, seconds, kilograms, radians,
// newtons, joules, kilopascals. The parts' own numbers are in data/parts.js, the cargo's in data/cargo.js.

// ---- the shape: what each step of the garage means ----
const SHAPE = {
  length: [1.25, 1.6, 2.0, 2.55, 3.2],        // wheelbase
  clearance: [0.2, 0.33, 0.48, 0.7, 0.98],    // belly over the road
  wheel: [0.25, 0.33, 0.42, 0.53, 0.66],       // wheel radius
  bedWall: [0.16, 0.32, 0.54],                 // height of the bed's walls: shallow, normal, deep
  wheelGap: 0.12,          // free space that must stay between the front and the rear wheel
  overhang: 0.3,           // chassis beyond each axle
  frameH: 0.24,            // thickness of the frame
  chamfer: 0.16,           // how much the frame's ends rise
  cabW: 0.68, cabH: 0.46,
  hoodShare: 0.17, hoodH: 0.3,   // hood length as a share of the whole length, its height
  headR: 0.17,
  highBox: 0.36,           // length of the bed that a high engine or tank in the middle or at the rear takes
  minBed: 0.62,            // the shortest bed that still carries cargo
  wallT: 0.07,             // thickness of the bed's rear wall
};

// ---- the masses that do not belong to a part ----
const MASS = {
  frame: 70, framePerM: 38,     // by wheelbase
  cab: 55, driver: 45, hood: 18,
  bedWall: [8, 18, 34],
  lift: 0.26,                   // the centre of mass lies this much higher than the parts say: a toy, not a real car, so that height matters
  legPerM: 45,                  // long suspension legs of a tall machine
  axle: 12, wheelPerR2: 115,    // one axle with its two wheels: axle + wheelPerR2 · r²
};

const PHYS = {
  g: 9.81,
  dt: 1 / 120,
  substeps: 4,
  contactHz: 40, contactZeta: 8,    // softness of contacts
  jointHz: 90, jointZeta: 4,        // softness of rigid joints
  maxPush: 3,                       // m/s, how fast an overlap is pushed out
  slop: 0.004,                      // overlap that is allowed to stay
  margin: 0.03,                     // contacts are made this early (more at speed)
  restitutionFrom: 1.2,             // m/s, slower hits do not bounce
  maxV: 45, maxW: 45,
  freezeDist: 42,                   // loose bodies farther than this from the machine stand still
};

// ---- the machine in motion ----
const DRIVE = {
  wallNose: 0.35,                   // sine of the nose-up angle from which wheels that do not stick stop pulling at a wall
  wallHold: 15, wallCalm: 20,        // 1/s² and 1/s: the hand that holds the nose there
  wallRolls: 2.5,                   // s without pull after that, so it rolls back down to the old boards
  suspHz: 1.75, suspZeta: 0.42,     // springy, one and a half swings after a landing
  travelBase: 0.13, travelPerClear: 0.24, travelMax: 0.32,   // m, wheel travel up from rest
  droop: 0.75,                      // wheel travel down as a share of the travel up
  stopHz: 14, stopZeta: 1.1,        // the rubber at the end of the travel
  bodyMu: 0.32,                     // friction of the sides and the roof
  bellyMu: 1.0,                     // of the frame: a belly on a sharp top digs in
  headMu: 0.5,
  bogHold: 90, bogCalm: 14,         // 1/s² and 1/s: the hand that keeps a machine level that a bog has stopped
  liteNose: 1.6, liteSpin: 0.55, liteLeast: 0.12,   // where little gravity holds the nose down: how much the pull eases off by the angle and the spin of a nose that has left the ground, and the least share of it that is left
  airDrag: 0.55,                    // N per (m/s)² and m² of side height
  brakeMu: 0.62,                    // brake torque as a share of what the load can hold
  tailUp: 0.06, tailEase: 0.16,     // rad: how far the tail may come up under the brake before it eases, and until it lets go
  coastTorque: 0.035,               // engine braking as a share of the full torque
  reverseShare: 0.9, reverseSpeed: 0.36,
  reverseFrom: 0.6,                 // m/s, below it the brake pedal turns into reverse
  throttleRise: 0.14,               // s until the full pull is there
  splitSmooth: 0.12,                // how fast the pull moves to the wheel that carries the load
  airDelay: 0.05,                   // s without a wheel on the road before the pedals tilt the machine
  tiltAcc: 7.0,                     // rad/s² from a full pedal in the air
  tiltMaxW: 4.2,                    // rad/s, the tilt does not spin the machine faster than this
  tiltDamp: 1.1,                    // 1/s, calms the spin in the air when no pedal is pressed
  levelBy: 2.4, levelCalm: 1.4, levelAhead: 0.4, levelGas: 0.1, wingNose: 0.1,      // wingNose, rad: how high a wing holds its nose for who only goes on holding the gas; without air the brake, and the gas held since the ground (levelGas, rad: the nose a little up), turn the machine level with the road (so many s ahead): how hard by the lean (1/rad) and by the spin (s)
  tiltIref: 420,                    // kg·m²: a machine with more inertia tilts slower
  tiltOnBack: 0.55,                 // share of the tilt that still works when the body lies on the ground
  hotPull: 0.5, hotUntil: 0.6,      // an overheated engine: share of its pull, and the heat below which it is well again
  idlePower: 700,                   // W, drain of the running engine
  regenTorque: 0.4,                 // an electric engine's braking when coasting, share of its full torque
  regenBrake: 0.75,                 // share of the braking that goes through an electric engine
};

// ---- soft ground (sim/surfaces.js) ----
const GROUND = {
  pRef: 22,                         // kPa, the pressure of the usual machine
  contactLen: 0.95,                 // contact length of a wheel as a share of its radius
  slipDig: 1.1,                     // how much deeper a spinning wheel digs
  rise: 0.35, fall: 0.9,            // m/s, how fast a wheel sinks and comes out
  maxSink: 0.6,                     // of the wheel's radius
};

// Materials. mu: rubber on it; roll: rolling resistance; stick: how well a sticky wheel holds (0..1);
// clog: how fast it dirties a sticky wheel (1/s, minus: cleans). soft: {depth at pRef (m), n: exponent of the pressure,
// tan: tangent of the inner friction, c: cohesion (kPa), tau: s it takes to sink (a fast wheel is gone before),
// plow: resistance}. solid: friction of cargo and bellies on it.
const MATS = {
  grass:  { mu: 1.15, roll: 0.028, stick: 0.45, clog: 0.02, solid: 0.55 },
  dirt:   { mu: 1.2,  roll: 0.022, stick: 0.5,  clog: 0.04, solid: 0.55 },
  rock:   { mu: 1.35, roll: 0.012, stick: 1,    clog: 0,    solid: 0.6 },
  metal:  { mu: 0.85, roll: 0.008, stick: 1,    clog: 0,    solid: 0.35 },
  wood:   { mu: 1.1,  roll: 0.018, stick: 0.8,  clog: 0,    solid: 0.5 },
  ice:    { mu: 0.11, roll: 0.006, stick: 0.04, clog: 0,    solid: 0.06 },
  glaze:  { mu: 0.02, roll: 0.004, stick: 0,    clog: 0,    solid: 0.04 },      // mirror ice: no wheel holds on it, the studded ones neither (Surfaces.grip): up a hill of it only the winch helps
  mud:    { mu: 0.6,  roll: 0.03,  stick: 0.1,  clog: 0.5,  solid: 0.4, soft: { depth: 0.2, n: 1.4, tan: 0.24, c: 2.2, tau: 0.03, plow: 0.72 } },
  // a bog: who presses less than about pRef stays on top (tracks), all others are in it to the axles within a second, at any speed
  // (rise: m/s a wheel sinks there, flat: the resistance grows with the depth itself, so it is nothing for who stays on top and a wall for who does not; cut: a round wheel cuts the moss and presses so much harder than a belt)
  bog:    { mu: 0.5,  roll: 0.05,  stick: 0,    clog: 0.5,  solid: 1.8, soft: { depth: 0.3, n: 6, tan: 0.3, c: 2.6, tau: 0.004, plow: 3.8, pRef: 9, rise: 3.2, flat: true, cut: 1.45 } },
  sand:   { mu: 0.7,  roll: 0.02,  stick: 0,    clog: 0.9,  solid: 0.6, soft: { depth: 0.24, n: 1.2,  tan: 0.42, c: 0.3, tau: 0.075, plow: 0.95 } },
  // the dust of the Moon: as deep as sand, although everything weighs so little there (pRef: the pressure of the usual machine on the Moon)
  dust:   { mu: 0.7,  roll: 0.02,  stick: 0.1,  clog: 0.6,  solid: 0.6, soft: { depth: 0.24, n: 1.4,  tan: 0.42, c: 0.25, tau: 0.075, plow: 0.95, pRef: 6.6 } },
  // hot ground (cooled lava): standing on it burns the wheels, see RULES.scorchS
  lava:   { mu: 1.05, roll: 0.02,  stick: 0.6,  clog: 0,    solid: 0.5, burn: 1 },
  snow:   { mu: 0.45, roll: 0.02,  stick: 0.05, clog: 0.35, solid: 0.25, soft: { depth: 0.23, n: 1.3, tan: 0.27,  c: 1.5, tau: 0.04, plow: 0.6 } },
};

const STICKY = {
  kPa: 72,          // pull of a clean sticky tread per contact area
  reach: 0.05,      // m, closer than this it holds fully
  far: 0.3,         // m, and up to here it still pulls the wheel back, weaker with the distance
  calm: 5,          // 1/s, damps the swing of the machine while at least one sticky wheel holds
  droop: 0.3, damp: 3, // the legs of a sticky machine: shorter travel down and a stiffer damper than others (factors), or the body swings away from the wall
  noseEase: 0.3,    // share of the pull that is left while the front wheel is off the wall: full pull would turn the machine over it
  overhead: -0.3, overheadV: 5.5,   // the ground's normal points down by more than this: a ceiling; m/s at which the pull ends there
  minHold: 0.12,    // share left when fully clogged
  washPerS: 3,      // a puddle cleans it at this rate
};

const WATER = { rho: 1000, drag: 260, engineDryS: 1.6, drownS: 2.4 };

// ---- the rules of a run ----
const RULES = {
  tipS: 0.75,                 // s on the back before the run is over
  tipUp: 0.3,                 // cosine between the machine's up and the ground's: below it the machine lies
  stuckS: 3.0, stuckDist: 0.45,   // pressing the gas this long without moving this far
  // no way on: s of gas without getting farther than before until somebody says a word about it (the event noWay), and until the run is over; the second run-up in vain
  // ends it too, `wordS` after the word at the earliest. wallS: at a wall without another way; nowhereS: while a gadget is at work, in a run-up, and where another way is open
  noWayS: 5, giveUpS: 11, wordS: 3, wallS: 8, nowhereS: 20,
  runUp: 3,                       // m back from the farthest point that count as the beginning of a run-up
  emptyS: 1.2, emptySpeed: 0.35,
  loseS: 0.25,                // s a piece of cargo may touch the ground before it counts as lost
  minCargoShare: 0.5,         // fewer pieces than this share: the delivery has failed (Easy: one piece is enough)
  cargoStar: 0.9,
  netPull: 4, netDamp: 2.2,   // the net over the bed: m/s² towards the floor and 1/s of the movement against the machine
  worstKnock: 0.35,           // condition lost in one knock at most
  coinValue: 5, parcelValue: 50, starValue: 25,
  mailboxEnergy: 0.4,         // the least energy after a return to a mailbox
  mailboxCargo: 0.5,          // the least condition of a piece after a return: with an almost broken load every try from the box would be lost
  respawnPenalty: 0,          // s
  grabCoin: 0.55, grabParcel: 0.6, grabCan: 0.6,
  canEnergy: 0.4,
  hornRange: 11,
  bottle: 1.5,                // where there is no air a burning engine breathes from a bottle: it takes this much more from the tank
  scorchS: 1.5, scorchSpeed: 5.5, scorchCool: 0.6,   // s of standing on hot ground until the wheels burn, m/s from which only a tenth of it counts, 1/s of cooling beside it
  heatFuel: 0.52, heatElectric: 0.035,   // how fast a load that hates heat suffers in a hot place (share of its `heat` per s): a burning engine makes it worse, an electric one stays cool
  hotGround: 0.5,             // heat of the air over hot ground, for the cargo and the turbo (a zone 'hot' has its own)
  countdownSettle: 0.7,       // s the cargo settles before the run starts
};

// event: speed of what chases the machine and of the rival
const DIFF = {
  easy:   { energy: 1.3, net: 1.8, tough: 1.5, time: 1.3, event: 0.85, hintAfter: 1, onePiece: true },
  medium: { energy: 1,   net: 1,   tough: 1,   time: 1,   event: 1,    hintAfter: 3, onePiece: false },
  hard:   { energy: 0.9, net: 0.7, tough: 0.8, time: 0.9, event: 1.08, hintAfter: null, onePiece: false, noMailbox: true },
};

// ---- the workshop: eight upgrades with ten levels, each level adds less than the one before and costs more ----
const UPGRADE_LEVELS = 10;
const UPGRADE_Q = 0.85;     // what a level adds, as a share of what the level before it added
// what the last level gives, as a share of the part's own figure. Kept modest: no upgrade may take the place of the right part or shape
const UPGRADES = {
  engine: 0.24,       // more pull and power
  grip: 0.18,         // more friction
  suspension: 0.45,   // more travel and damping
  energy: 0.38,       // a bigger store
  air: 0.4,           // a pedal pressed in the air turns the machine faster, and with no pedal the spin calms down sooner
  straps: 0.4,        // the net holds the load better, and knocks hurt it less
  catcher: 0.3,       // every coin of the road is worth more (Progress.coinValue), and the coins jump to the machine from farther away (CATCHER)
  gadgets: 0.25,      // a stronger winch, wing and magnet, a longer booster, a higher jump (Vehicle.gadget)
};
// the one place where a level becomes a figure: level n gives max · (1 - q^n), so that the last level gives exactly UPGRADES[key]
function upgradeValue(key, level) {
  const n = Math.min(UPGRADE_LEVELS, Math.max(0, level || 0));
  return UPGRADES[key] * (1 - UPGRADE_Q ** n) / (1 - UPGRADE_Q ** UPGRADE_LEVELS);
}
// { engine: level, … } (the save, or nothing) -> { engine: figure, … } for every upgrade
function upgradeValues(levels) {
  const out = {};
  for (const k in UPGRADES) out[k] = upgradeValue(k, levels && levels[k]);
  return out;
}
// coins for level 1 … 10 of every upgrade (tools/coins-check.js says who can buy what and when)
const UPGRADE_PRICES = [90, 135, 195, 280, 400, 570, 810, 1130, 1580, 2200];
// the coins that jump: m of reach for a figure of 1 (4 m at the last level), the share of it for cans and parcels, m/s on top of the machine's own speed, m from
// which a coin is given up
const CATCHER = { reach: 13, heavy: 0.17, speed: 11, lost: 9 };
// What a run pays (Progress.pay). The farther the region, the more a coin of its roads is worth, and with it a star and a parcel
// (RULES has the values of the first region). A road that is delivered already and the endless one pay only the share `again`; on
// the endless road coin after coin counts a little less, at most `endless` of them in one drive, so that nobody has to drive for ever.
const PAY = { region: [1, 1.2, 1.4, 1.7, 1.9, 2.2, 2.6], again: 0.4, endless: 200 };
// saves from before the ten levels: what one of the three old levels gave; core/save.js finds the new level that gives at least `keep` of it
const OLD_UPGRADES = { levels: 3, keep: 0.95, each: { engine: 0.07, grip: 0.06, suspension: 0.12, energy: 0.12 } };

const GADGET = {
  winch:   { range: 16, force: 6500, speed: 1.7, drain: 2500, mass: 28 },
  wing:    { lift: 24, most: 0.55, damp: 3.5, mass: 16 },           // N per (m/s)², at most this share of the weight
  booster: { force: 5200, time: 2.6, mass: 26 },
  floats:  { volume: 1.4, mass: 24 },                    // m³ of water pushed away
  magnet:  { force: 26, mass: 34 },                       // m/s² towards the bed's floor
  spring:  { speed: 5.6, reload: 2.2, mass: 22 },
};

// a cow on the road: half its length, its height (m), how it stops a machine (m/s² per m and per m/s, at most), s until it leaves by itself
const COW = { half: 0.75, high: 1.4, stiff: 60, damp: 7, most: 90, patience: 1.4 };

// what bars the road (sim/barriers.js): the post barrier, the fence, the bad air
const BARRIER = {
  tallest: 2, heaviest: 1100,   // m, kg with the load: no machine is more; a roof or a bridge beyond that limits nobody
  hookHolds: 1.7,       // a post with a hook lets the winch pull so much harder than a stone or a bush: up 60°, where no stud holds
  near: 2.5, slow: 0.8, standS: 0.5, roll: 0.6,   // m from the front to the arm, m/s, s: how a machine has to stand at a gate; m it may roll back before the open arm falls again
  cool: 0.45,                          // heat a turbo loses per s while the arm is down, also when the foot stays on the gas: the wait is a rest
  hard: 8,                             // m: a bog, slime, thin ice or a river at least so long is a place to be proud of (Barriers.solved)
  ringS: 0.35, riseS: 0.45, fallS: 0.35, // s: the bell before the arm, the arm up, the arm down
  noS: 2.5, knockS: 0.5,               // s a machine that does not pass stands there until the run is over; s between two knocks of the rear arm
  level: 90, levelCalm: 14,            // 1/s², 1/s: how a machine that leans on it is held level
  room: 0.25,                          // m a lock is longer than its sign says
  button: 0.9,                         // m before the arm: the front one of the two buttons of a gate for the long
  leap: 0.25,                          // m the wheels must be up before a low machine counts as flying over the stumps
  sit: 160, sitCalm: 14,               // 1/s², 1/s: how a belly that came down on the stumps is held
  pad: 0.1, give: 1.6,                 // m before the post where the arm (the fence) begins to push, m within which it stops everything
  giveBack: 0.8,                       // m: the same for the arm behind a machine that has passed and rolls back down the hill
  lowRoof: 1.94,                       // m: a tunnel lower than this stops the tallest machine and has a sign
  spring: 20, most: 220, back: 1.2,    // 1/s², m/s², m/s: how it pushes back, the hardest stop, the speed at which it puts the machine back
  hopShare: 0.75, hopFrom: 3.2,        // share of a fence's height the wheels must have to go over (the rest folds), m before it from which the spring carries over it
  hopS: 1.3, hopV: 4.4, hopAcc: 32,    // s after the jump, m/s and m/s²: how the spring carries the machine on
  airS: 2, airPull: 1, airBack: 1.5,   // bad air: s until a burning engine is out, s until its pull is gone, how fast it breathes again
  coughs: [0.12, 0.5, 0.85, 1.15, 1.5],
};

const BRIDGE = {
  plank: 0.55, thick: 0.13, massPerM: 62,
  loadSmooth: 0.18,          // s, the load is averaged over about this time
  breakS: 0.22,              // s above the limit before it breaks
  crackAt: 0.8,
  fallPlankS: 0.05,
};

// the big events: the rival drone and the falling rocks (their speeds stand in the deliveries)
const EVENT = {
  flyHigh: 2.7, pickHigh: 0.7,   // m over the road, flying and picking up what it dropped
  rivalAcc: 6,                   // m/s²
  pull: 0.7,                     // 1/s, how fast a front closes the distance beyond its `keep`
  crumble: 1.2,                  // s a loose rock is pushed by the machine before it falls to pieces
  rocks: 9,                      // bodies of a rockfall
  rockEvery: 0.2, rockHigh: 7, rockSpread: 5,   // s between two, m over the road, m behind the front
  rockBehind: 12,                // m behind the front a rock is taken away and used again
  // the avalanche: rolling lumps of snow, a wind before the front that pushes, faster downhill
  lumps: 9, lumpEvery: 0.16, windFar: 14, windPush: 2.6,   // m before the front where its wind begins, m/s² at the front
  slope: 5,                      // m/s more per 1 of slope
  // the rising lava: m between its surface and the lowest wheel that already burns, s until the run is over
  lavaNear: 0.05, lavaS: 0.5
};

const CURSOR_HIDE_MS = 2000;   // a mouse that lies still over the driving disappears (core/cursor.js)
