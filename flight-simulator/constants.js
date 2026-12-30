'use strict';

// ============================================================
// Aeropilot — every tuning number of the game. Units: metres,
// seconds, radians unless a comment says otherwise. Loaded
// before all other game files; used by sim/, render/ and ui/.
// ============================================================

const CURSOR_HIDE_MS = 2000;      // the still mouse cursor hides in fullscreen after this

// ---------- the controls and the screens (core/input.js, ui/) ----------
const JOY_R = 58;                 // px: the thumb this far from where it touched down = the full turn
const JOY_EDGE = 20;              // ... beside the edge of the screen the way is shorter, but not under this
const JOY_DEAD = 0.1;             // share of JOY_R that does nothing
const JOY_CURVE = 1.5;            // above 1: soft in the middle, full at the edge
const TILT_FULL = 24;             // degrees of tilting for a full turn
const TILT_DEAD = 3;
const MENU_KEY_GUARD_S = 0.7;     // a screen that opens by itself ignores Space and Enter this long: the player was firing
const RADIO_MIN_S = 2.6;          // a radio line stays at least this long ...
const RADIO_CHAR_S = { easy: 0.1, medium: 0.072, hard: 0.052 };   // ... plus this for every letter: on Easy a child who reads 90 words a minute has the time
const RADIO_HURRY = 1.5;          // so much faster while a line of the story waits
const RADIO_GAP_S = 0.35;         // silence between two lines
const BRIEF_S = 25;               // the first telegram: the plane waits on the runway for a touch or a key, so long at most
const BRIEF_KEY_S = 0.5;          // the press that started the mission does not count
const HINT_S = 4;                 // a hint stays this long, or until it is done
const HINT_MIN_S = 2.6;           // ... but at least this long
const HINT_DONE_S = 0.4;          // it goes this long after the player has done it
const HINT_AGAIN_S = 10;          // a control not tried yet is explained once more after this
const TASK_S = 4;                 // the sentence of what to do; then its sign and the count are enough
const TASK_AGAIN_S = 30;          // no progress for this long: the sentence once more
const BIG_WORD_S = 1.7;
const BIG_WORD_MIN_S = 1;         // the next word waits until this one has been seen this long
const RESULT_WAIT_S = 1;          // from the end of a mission to its result: time for the happy words
const FAIL_WAIT_S = 0.7;
const RADIO_KEEP = 2;             // so many lines of the story are still said when the next step begins
const RADIO_END_S = 20;           // the result waits so long at most for the last words
const NUDGE_S = 50;               // no step forward for so long: somebody says what to do
const COMBO_SHOWN = 2;            // the combo is shown from this one on
const TIME_LOW_S = 15;            // the clock turns red
const LAND_HELP_DIST = 1300;      // the landing helper shows within this distance of the runway
const LAND_HELP_OFF = 60;         // metres off the centre line = the end of its bar
const LAND_HELP_SINK = 24;        // m/s down = the end of its bar
const LOST_TOGETHER_S = 15;       // time run out so soon after a crash: one life, not two
const LAND_TRAIL = { least: 700, over: 45 };   // the balloons on the way home: not for a shorter way; metres over the ground
const LAND_SOON_S = 1.5, LAND_SINK_S = 0.5;   // it looks so far ahead; high up a fast sink is told after so long
const CHEAT_COINS = 500;

// ---------- the pilot's coins (data/upgrades.js has the prices; tools/shop-check.js plays them) ----------
const POP_COINS_MAX = 20;         // a coin for every balloon popped, at most this many in one mission

// ---------- the pilot's log: the points at the end of a mission (Mission.points), the coins of a star earned again ----------
const SCORE_LANDING = { perfect: 300, good: 150, bumpy: 0 };
const SCORE_HITS = [300, 200, 100];   // for no hit, one, two; after that nothing
const SCORE_SECOND = 5;           // for every second left, in a mission with a time goal
const STAR_AGAIN = 0.5;           // a star that is new only on this level pays this share of STAR_COINS

// ---------- the world ----------
const WORLD_R = 4600;             // the wind turns the plane back outside this circle
const WORLD_WIND_BAND = 500;      // over this width the wind grows to its full strength
const SEA_FLOOR = -30;            // the terrain's lowest height
const ALT_MAX = 800;              // the plane cannot climb above
const RUNWAY_LEN = 460, RUNWAY_WID = 46;
const RUNWAY_FLAT = 70;           // flat ground around a runway
const APPROACH_SLOPE = 0.045;     // hills in line with a runway stay under this slope
const APPROACH_SIDE = 0.55;       // ... and beside it under this one

// ---------- the plane ----------
const V_CRUISE = 78;
const V_BOOST = 132;
const V_LAND = 50;                // on the approach, by itself
const V_EASE = 1.1;               // how fast the speed follows its goal, 1/s
const DIVE_GAIN = 34;             // extra speed at a full dive (and less in a climb)
const TURN_RATE = 0.85;           // at full bank
const ROLL_MAX = 0.95;
const ROLL_EASE = 3.4;
const PITCH_MAX = 0.52;
const PITCH_EASE = 2.6;
const PLANE_CLEAR = 3;            // the wheels under the plane's centre
const BOOST_DRAIN = 1 / 5;        // a full tank lasts 5 s
const BOOST_FILL = 1 / 14;
const BOOST_POP = 0.12;           // a popped balloon gives this much back
const GROUND_BOUNCE = 26;         // climb speed after touching the ground
const INVULN_S = 2;               // no second damage within
const CRASH_S = 2.4;              // from the crash to the respawn
const TAKEOFF_V = 62;
const TAKEOFF_ACC = 26;
const TAKEOFF_CLIMB_S = 2.2;      // the automatic climb after lift-off
const ROLLOUT_S = 2.6;

// ---------- landing ----------
const APPROACH_DIST = 900;        // the approach gate, metres before the threshold
const APPROACH_ALT = 120;         // and its height above the runway
const APPROACH_SLOW_DIST = 1100;  // slows down by itself within, when the runway is ahead
const ASSIST_WIDTH = 130;         // the help works this near to the centre line
const ASSIST_HOLD = 0.45;         // how strongly it turns against a hand on the stick
const LAND_ROLL_MAX = 0.6;
const LAND_HEADING_MAX = 0.6;
const LAND_SINK_MAX = 22;         // faster than this is a bounce, not a landing
const LAND_GRADES = {             // the worst allowed for a grade: off the centre line, sink rate, heading
  perfect: { off: 6, sink: 8, head: 0.12 },
  good: { off: 14, sink: 14, head: 0.3 }
};

// ---------- the guns ----------
const BULLET_V = 520;
const BULLET_LIFE = 1.5;
const FIRE_EVERY = 0.13;
const GUN_SIDE = 2.4;             // the two guns, left and right of the nose
const AIM_RANGE = 750;
const COMBO_S = 4;                // the next pop within this keeps the combo
const COMBO_MAX = 5;

// ---------- chapters 1 and 2: the steps of sim/steps/ (rings, pop, drop, race, fires, thieves) ----------
const TRACK_STEP = 12, TRACK_NEAR = 180;  // a path's points; how far round the last place it is searched
const RING_CENTER = 0.45;         // share of a ring's radius that counts as its middle
const POP_NEED = 0.75;            // this share of a balloon group is enough
const CHAIN_POINTS = 10;          // for each balloon of a group popped without a break
const PRIZE_COINS = 5;            // in a balloon with the coin sign
const FLEE_HARD = 1.08;           // the runaway balloon's speed factor without any help
const FLEE_TIRED_S = 30;          // after this it slows down
const DROP_G = 32;                // parcels fall faster than in life: easier to aim
const DROP_V_MAX = 60;
const DROP_AIM_S = 9, DROP_AIM_DT = 1 / 30;   // how far ahead the aim point is computed
const DROP_KINDS = {              // drag: share of the forward speed lost per second; stay: seconds on the ground
  parcel: { drag: 0.35, stay: 7 },
  water: { drag: 0.6, stay: 0.4 },
  raft: { drag: 0.35, stay: 30 }
};
const DROP_EVERY = 0.7;           // between two parcels
const DROP_BULL = 0.35;           // share of the circle that is the bull's-eye
const DROP_EASY = 0.35;           // the circles are this much wider with the full help
const DROP_MERCY = 0.18;          // a miss makes the circle so much wider with the full help, the bull's-eye stays
const DROP_MERCY_MAX = 1.8;       // ... up to so many times
const DROP_HELP = { easy: 3, medium: 6, hard: Infinity };   // misses at one circle after which Bolt lets the parcel go himself
const DROP_LONG_S = 45;           // so long at one circle counts like a miss there: who never gets over it needs the help too
const DROP_HELP_IN = 0.6;         // ... when it would land in this share of the circle
const DROP_POINTS = { bull: 100, good: 50 };
const DROP_FLY_Y = 65;            // a good height for a drop, over the ground
const DECK_Y = 4;                 // the ferry's deck
const RACE_RING_R = 30;
const RACE_COUNT_S = 4;
const RACE_LEAD = 40;             // the red plane starts this far ahead
const RACE_SHOW = 5;              // rings in the air at a time
const RACE_PAST = 45;             // so far behind the plane a ring is missed
const RACE_MISS_BOOST = 0.35;     // what a missed ring costs
const RACE_V = { easy: 79, medium: 90, hard: 97 };   // the red plane's own speed (the player: 78, 132 in boost)
const RACE_BAND = 260;            // at this distance it has done all it does to come near again
const RACE_RUBBER = { ahead: 11, behind: 20 };   // ... that is: ahead of the player so much slower, behind so much faster
const RACE_FREE = 700;            // the last metres: no more waiting
const RACE_KIND = { easy: 10, medium: 6, hard: 5 };      // slower after each lost race …
const RACE_KIND_MAX = { easy: 5, medium: 5, hard: 3 };   // … so many times at most: on Easy everybody wins in the end
const RACE_SIDE = 15;             // it flies beside the middle of the course
const RACE_WAKE = 230, RACE_WAKE_FILL = 0.1;   // behind it: the distance, boost per second
const RACE_AGAIN = { easy: 0.5, medium: 0.5, hard: 1 };   // whoever has flown this share of the course starts again from there
const RACE_RUN = 330;             // ... so far before its ring
const RACE_LOST_S = 3.5;          // from a lost race to the new start
const FIRE_R0 = 18, FIRE_R1 = 24; // a fire's radius: at the size 0, and more at 1
const FIRE_EASY = 0.45;           // wider with the full help
const FIRE_GROW = 0.005;          // of its size per second
const FIRE_SPREAD_S = 20;         // a full-grown fire lights another after this
const FIRE_STEP = 95;             // ... this far away
const FIRE_RAIN_S = { easy: 130, medium: 200, hard: 240 };   // after so long rain helps: the fires shrink
const FIRE_RAIN = 0.005;          // of the size per second
const FIRE_POINTS = 60;
const SKIM_Y = 9;                 // the help holds the plane at this height over the water while the tank fills
const SCOOP_Y = 15;               // lower than this the tank fills
const SCOOP_RATE = 0.42;          // of the tank per second
const POUR_SHARE = 1 / 3, POUR_BLOBS = 7, POUR_EVERY = 0.07;
const WATER_POWER = 0.2;          // one blob takes this off a fire's size
const THIEF_SEES = 480;           // a thief dodges a plane this near behind it
const THIEF_CALM_S = 2.4;         // between two jumps
const THIEF_SIDE = 42;            // metres aside
const THIEF_BAG_S = 90;           // the bag is heavy: after so long it is tired by itself (not on Hard; slower with less help)
const THIEF_TIRED_S = 18;         // chased for so long it jumps and flies less
const BAG_R = 16, BAG_EASY = 0.6; // the catching radius, wider with the full help
const BAG_FALL = 10;
const BAG_LIFT_Y = 75;            // the boat's balloon holds a lost bag at this height
const BAG_POINTS = 60;
const BOAT_FROM = 220, BOAT_V = 26;
const CUSHION_Y = 15;             // over land and sea the help keeps this height
const CUSHION_AHEAD = [0, 70, 140];   // where it looks

// ---------- targets: radius, health, points ----------
const TARGET_KINDS = {
  balloon: { r: 11, hp: 1, points: 10, solid: true },
  gold: { r: 9, hp: 1, points: 50, solid: true },
  drone: { r: 8, hp: 3, points: 30, solid: true },
  thief: { r: 9, hp: 4, points: 40, solid: true }
};

// ---------- missions ----------
const RING_R = 26;
const STAR_COINS = 40;            // for every star never earned before on any level
const REPLAY_COINS = 15;          // for finishing a mission again

// ---------- difficulty ----------
// assist: the help on the approach, 0–1 (keeps to the centre line, softens the touch-down); hp; aim: the lock cone (radians); time: factor on time limits; enemies: factor on numbers;
// fire: factor on the enemies' rate of fire; lives: crashes allowed (Infinity: any number)
const DIFFICULTY = {
  easy: { assist: 1, hp: 6, aim: 0.16, time: 1.4, enemies: 0.7, fire: 0.6, lives: Infinity, coins: 1 },
  medium: { assist: 0.6, hp: 4, aim: 0.1, time: 1, enemies: 1, fire: 1, lives: 2, coins: 1.15 },
  hard: { assist: 0, hp: 3, aim: 0.05, time: 0.8, enemies: 1.4, fire: 1.5, lives: 0, coins: 1.35 }
};
const DIFFICULTIES = ['easy', 'medium', 'hard'];

// ============================================================
// Chapters 3 and 4, endless mail, free flight
// ============================================================

Object.assign(TARGET_KINDS, {
  drone: { r: 9, hp: 4, points: 30, solid: true },
  carrier: { r: 18, hp: 34, points: 150, solid: true },
  lamp: { r: 9, hp: 12, points: 40, solid: false },
  engine: { r: 19, hp: 34, points: 100, solid: false },
  cannon: { r: 18, hp: 24, points: 100, solid: false },
  rope: { r: 17, hp: 30, points: 120, solid: false }
});

// ---------- drones and their confetti ----------
const DRONE = {
  v: 64, vFar: 112, vNear: 52,    // metres per second: usually; when far behind; in front of the plane, so that it can be shot
  passS: 3.2, passSide: 110,      // from behind it overtakes: to where the plane is in so many seconds, beside it
  view: 1.3,                      // it shoots only when the pilot can see it (from the nose; on Hard from everywhere)
  far: 700,                       // farther than this it hurries
  turn: 1.05, climb: 24,
  breakAt: 95, awayS: 2.6,        // turns off this near to its goal, for so long
  above: 34, clear: 40,           // aims a little over its goal; stays this high over the ground
  see: 480, near: 110,            // shoots between these distances
  chargeS: 0.8,                   // the eye glows before a shot
  everyS: 3.4,                    // seconds from shot to shot (divided by D.fire)
  raidEveryS: 9, raidR: 120,      // against the school's balloon: slower, circling at this distance
  raidShots: { easy: 3, medium: 4, hard: 7 }, homeS: 6   // ... with so many balls of confetti; then it goes home
};
const SHOT = { v: 135, r: 5, life: 6, spread: 9, hitR: 4 };   // spread: metres beside the goal; hitR: the plane's own size
const CARRIER = { v: 26, firstS: 5, everyS: 7, brood: 2, load: 3 };   // releases a drone every so often, at most `brood` in the air, `load` in all (times D.enemies)

// ---------- the weather of the storm ----------
const WEATHER = {
  gustS: 1.8, gustEvery: [6, 10], gustV: 15, gustRoll: 0.5,   // a gust: how long, how often, how strong, how it rocks the wings
  firstS: 3.5, firstAhead: 420, firstSide: 110,   // the first lightning only shows what it does: in sight, far enough
  boltEvery: [4.5, 7], boltWarnS: 1.9, boltShowS: 0.45, boltR: 46, boltOff: 45
};

// ---------- mission 7: the searchlights ----------
const STEALTH = {
  lanternR: 75,                   // a lantern is passed within this distance
  angle: 0.1, wing: 4,            // half of a light's cone; the plane's own size in it
  sweep: 0.95, sweepS: 8.5,       // the beam swings this far each way, there and back in so many seconds
  sweepTurn: 1.4,                 // its fastest turn
  noticeS: 0.9, forgetS: 5,       // time in the light until the alarm (times D.time); time to be forgotten
  huntS: 7, huntTurn: 0.45,       // after an alarm the lights follow the plane, this fast
  drones: 2, dronesMax: 3, droneFrom: 620,
  towerLen: 74, towerR: 12
};

// ---------- mission 8: the fog ----------
const SEARCH = {
  hear: 1900,                     // a signal is heard within
  ear: 0.5,                       // the share of the signal that is lost with the back to the boat
  foundR: 330, near: 80,          // seen; the raft must land this near (times 1.4 with the full help)
  flareEvery: 9, flareS: 5, flareTop: 230, flareR: 1000,
  dropAlt: 60, points: 100,       // the marker's height over a boat; for a saved one
  wobble: 1.1, wobbleV: 1.7,      // how much a weak signal's needle swings without the help (radians), how fast
  blind: 0.45                     // on Hard the needle is steady only over this signal
};

// ---------- mission 9: the volcano ----------
const DODGE = {
  r: 15, flyS: [3.4, 4.4], v: 300,  // a rock: its size, its time in the air (longer when it is far: metres per second)
  everyS: 2.3, salvo: [2, 4], g: 60,
  off: 70, offLand: 130,          // the other rocks of a salvo come down this far from the first; from a plane on the approach
  calmR: 1000,                    // nothing flies this near to the start of the leg
  nearR: 42, nearPoints: 20,      // a close call
  ashDrag: 0.45, ashEase: 1.6, ashBoost: 0.25,   // in the ash the plane slows down and the tank empties
  craterR: 170, craterPoints: 200 // over the crater: within
};

// ---------- mission 10: the school's balloon ----------
const ESCORT = {
  v: 10, vCalm: 32,               // metres per second; with the wind, when there is nothing to do
  r: 17, hp: 18, again: 0.5, // a balloon without health flies on with this share of it, as many times as D.lives
  meetR: 420, waitS: 30,
  trickS: 18,                     // the next wave waits so long for a trick
  rings: 3, ringR: 24, ringAt: 105, heal: 1,     // the trick between two waves: rings round the balloon
  from: 720,                      // the drones come from so far
  ship: [900, 330, 250, 5.1], showS: 6.5   // the Colossus at the end: x, y, z, heading; the picture looks at it for so long
};

// ---------- the Colossus (missions 11 and 12) ----------
const COLOSSUS = {
  len: 300, r: 36, alt: 330, circle: 620, v: 20,
  push: 5, bounce: 0.35,          // the plane is pushed off the hull by so much, its nose turned away
  // places on the ship: right, up, forward from its middle
  engines: [[-52, -14, 62], [52, -14, 62], [-50, -14, -72], [50, -14, -72]],
  cannons: [[0, 37, 25], [-36, 4, 30], [36, 4, 30], [0, -29, -92]],
  ropes: [[0, -44, 84], [0, -45, 28], [0, -45, -28], [0, -44, -84]],
  hooks: [[-82, 0, -85], [-82, 0, 85], [82, 0, 85], [82, 0, -85]]
};
const BOSS = {
  showS: 4.5,                     // the ship gives up: the picture looks at it
  guardEvery: 9, guards: [1, 0, 2],       // drones in the air at a time, by phase
  chargeS: 1.2, volleys: 3, volleyS: 0.95, restS: 2.6, open: { easy: 1, medium: 2, hard: 2 },
  ballV: 100, fan: 5, fanA: 0.17, ringN: 8, ringA: 0.2,
  hearts: [[1000, 0.9], [1000, 3.9]], heartEvery: 40, heartY: 260,   // balloons with a heart round the town: distance and angle from the middle
  v3: 30, wave: 45, waveS: 16,            // the last phase: faster, up and down
  rock: 32,                               // the last two hatches: the ship goes up and down by so many metres
  bannerV: 17,                            // the banner falls: metres per second
  vEnd: 14, fall: 6,                      // it gives up: slow, sinks metres per second
  tough: { easy: 0.7, medium: 1, hard: 1.2 },   // times the health of the parts
  helpS: 75, help: 2,                     // a phase that takes longer than this: the guns get so many times stronger
  heal: 2, talkS: 14, endS: 12            // health back at a new phase; the second talk of a phase; the length of the last talk
};
const RESCUE = {
  showS: 4,                       // on the ropes: the picture looks at the ship
  drift: 9, sink: 0.6, flaps: 0.72, flapsR: 420, hookR: 30, hookPoints: 50, magnetR: 170, magnetV: 11,   // a loop draws the plane to its line from so far, so fast
  heavy: 0.62, rope: 230, shipV: 90, gateR: 85, sag: 3.5,
  holdS: 5                        // the last words on the runway
};

// ---------- endless mail ----------
const ENDLESS = {
  clock: 20,                      // seconds at the start, more than the first leg's
  perMetre: 1 / 72, extra: 30,    // a leg's seconds, given at the landing before it: by its length, and for the landing
  time: { easy: 1, medium: 1.1, hard: 1.08 },    // (the landing help saves time too)
  shrink: 0.94, shrinkMin: 0.5,   // every next leg gives a little less
  keep: { easy: 40, medium: 32, hard: 26 }, secondPoints: 4,   // of the seconds left at a landing so many stay, each of the others is points
  goldS: 2, crashS: 8,           // a golden balloon gives, a crash costs
  delivery: 200, metrePoints: 1 / 10, grade: { perfect: 2, good: 1.5, bumpy: 1 },
  neat: 0.25, neatMax: 4,         // good landings in a row: each pays so much more, up to so many
  balloons: 9, gold: 3, dronesFrom: 3, dronesMax: 4,
  skyEvery: 2, skies: ['morning', 'day', 'evening', 'night', 'storm'],
  droneEvery: 9, storm: { wind: [4, 3], gusts: 0.6, bolts: 0.8 }, pointsPerCoin: 150,
  field: 1.2                      // seconds on the ground between two flights
};

// ---------- the mail of the day ----------
const DAILY = { letters: 3, coins: 30, keep: 60, motifs: 12, colours: 5 };   // letters for the stamp, coins for it; days whose best is kept

// ---------- free flight ----------
const FREE = {
  featherR: 32, featherCoins: 25,
  near: 700,                      // the marker shows a feather within; no new balloon nearer than this
  riddleS: 75,                    // seconds from riddle to riddle
  landR: 1500, landAlt: 260,      // this near and low, the airfield is the one to land on
  fieldS: 1.6, balloons: 40,
  skyS: 150, skies: ['morning', 'day', 'evening', 'night']
};
