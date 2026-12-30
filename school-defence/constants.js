'use strict';

// School Defence — the tuning of the rules: the field, time, the hero, parts, barricades, areas, weather, difficulty.
// What belongs to one post, zombie, teacher, upgrade or day is in data/. Units: cells, seconds, health points
// (spec/contracts.md › Units). What each knob does to the balance: docs/balance.md.

// ── the field ──
const LANES = 5;                 // lanes, 0 at the top
const COLS = 9;                  // cells in a lane, col 0 beside the barricade
const BUILD_COLS = 8;            // posts stand in col 0…7
const SPAWN_X = 9.6;             // where a zombie enters
const TARGET_X = COLS;           // nobody is hit at the gate: posts reach a zombie from here on, and no further than their range
const BARRICADE_X = 0.25;        // where a zombie stops at a barricade
const THROUGH_X = -0.35;         // past this it is in the school

// ── time ──
const SIM_DT = 1 / 30;           // a step of the sim, s
const KO_TIME = 1.2;             // a knocked-out zombie stays this long for the drawing, s
const INCOMING_TIME = 3;         // a zombie's shadow shows at the gate this long before it enters, s
const WAVE_BREAK = 12;           // the break after a wave's last zombie entered, s
const PACK_GAP = 0.4;            // in a pack (`pack` in DIFFICULTY and data/days.js) they follow each other in this share of the group's gap
const CROWD = 12;                // with more zombies than this in the yard …
const CROWD_CLOCK = 0.7;         // … the clock of a break runs this many times as fast
const CROWD_MAX = 38;            // … and with this many the next ones wait outside the gate
const CROWD_MAX_EARLY = 28;      // … on days 1–14 with this many
const CROWD_EARLY_DAYS = 14;

// ── parts ──
const EARLY_BONUS = 2;           // parts for each second of a break given up by "Next wave now"
const WAVE_BONUS = 25;           // parts for a wave with no zombie left
const SELL_SHARE = 0.7;          // of everything spent on a post, times the share of health it has left
const FALL_SHARE = 0.5;          // … and of a post that fell: the pupil carries this share back to the school
const REPAIR_HP = 4;             // health of a barricade repaired for one part
const REBUILD_SHARE = 0.5;       // a broken barricade is first put up again to this share of its health, the rest is the next repair
const BARRICADE_HP = 200;        // without upgrades
const SLAM_PUSH = 4;             // a zombie got in: the door is slammed, the others in its lane fly back this many cells
const SLAM_REACH = 9;            // … those nearer than this many cells
const SLAM_HIT = 1;              // … and lose this share of their whole health: the lane falls asleep, the bosses do not (the first
                                 // `slamFull` times in a day, see DIFFICULTY)
const SLAM_LATER = 0.6;          // … later only this share: the hinges are tired
const SLAM_PARTS = 40;           // … and everybody empties their pockets: parts for the next minutes,
const SLAM_PARTS_DAY = 4;        //     this many more for each day (the posts of the last weeks cost more)
const SLAM_BARRICADE = 1;        // … and a cupboard is pushed in front of the door: this share of the barricade is back

// ── the hero ──
const STONE_DMG = 5;             // light damage of a stone
const STONE_FLIGHT = 0.25;       // s from the roof to the zombie
const HERO_RELOAD = 0.5;         // s between two stones
const STUMBLE_IMMUNE = 2;        // s after a stumble in which a zombie cannot stumble again
const BOSS_STUMBLE = 0.3;        // s a boss stumbles
const BOSS_STUN = 0.33;          // the share of a stun that works on a boss
const GUEST_LIVES = 3;           // a boss that comes back as a guest (day 29) takes this many lives, not all
const CURE_RELOAD = 0.3;         // day 30, dawn: s between two doses of the vaccine
const CURE_TIME = 45;            // … the Mayor needs at least this long to the school, wherever the sun finds him, s
const CURE_PACE = 0.35;          // … and everybody else comes for a dose this fast, cells a second
const DAWN_PAUSE = 3;            // … and everybody stands and looks at the helicopter this long
const RICOCHET_FLIGHT = 0.15;    // s of the bounce to the next zombie
const TAP_RADIUS = 28;           // CSS px around a zombie in which a tap counts

// ── posts and hits ──
const LIGHT_VS_ARMOUR = 0.25;    // light hits on armour
const SHOT_SPEED = 9;            // cells a second of a straight shot
const SHOT_HIT = 0.3;            // cells: a straight shot hits a zombie this near
const SPLASH_EDGE = 0.5;         // a splash does this share to those further than half of its radius from the middle
const LOB_TIME = 0.9;            // s a lobbed shot is in the air
const DROP_TIME = 0.45;          // s a book falls
const AREA_LANE = 0.75;          // a lane counts as this many cells in a round area
const WET_TIME = 5;              // s a splashed zombie stays wet
const SLIP_TIME = 2.5;           // s a slip lasts
const SLIP_HIT = 45;             // heavy damage of the fall
const LEVEL_PRICE = [0, 0.6, 1]; // of the post's price: level 2, level 3
const MASTERY_PRICE = 1.2;       // of the post's price
const PUSH_IMMUNE = 10;          // s after a wave of the School Band in which the zombie holds its ears: no push, no stun by a band
const DRONE_SPEED = 3.5;         // cells (and lanes) a second of a drone
const DRONE_NEAR = 0.35;         // cells: near enough to drop a bag
const DRONE_DROP = 0.45;         // s a bag or a net falls
const FOAM_LEFT = 0.3;           // s the foam still slows after the jet passed
const COUGH_R = 0.5;             // cells of dust around the eraser

// ── zombies ──
const BANG_PERIOD = 1;           // s between two bangs; one bang does a second's worth of the zombie's `bang`
const SPEED_SPREAD = 0.06;       // zombies of a kind differ in speed by up to this share
const JUMP_TIME = 0.8;           // s a pole jump lasts
const JUMP_HEIGHT = 0.9;         // cells
const JUMP_LAND = 0.2;           // cells behind the post where it lands
const SIGN_DOWN_TIME = 2;        // s a sign stays down after a stone
const LURE_SPEED = 4;            // zombies hurry to the soup this many times faster
const LURE_NEAR = 0.3;           // cells from the pot where they eat
const FALL_TIME = 0.5;           // s a zombie falls when its balloon pops or a stone meets it in the air

// ── weather ──
const PUDDLE_SPEED = 0.7;        // walking through a puddle
const RAIN_CHALK = 0.75;         // damage of soggy chalk
const NIGHT_LIGHT = 4;           // columns lit from the school at night
const POST_LIGHT = 1;            // cells lit around a post at night
const LAMP_LIGHT = 1;            // cells lit around a lamp of the yard
const LANTERN_LIGHT = 2;         // cells lit around a lantern (day 21)
const DRONE_LIGHT = 1.5;         // cells lit under a drone

// ── the campaign: what opens when (posts and teachers say it in data/) ──
const DAY_COUNT = 30;
const LEVEL_DAYS = [1, 2, 8];    // the first day of level 1, 2, 3
const MASTERY_DAY = 16;
const UPGRADES_DAY = 3;          // the Upgrades board (after day 2)
const LOADOUT_POSTS_DAY = 16, LOADOUT_POSTS = 6;
const LOADOUT_TEACHERS_DAY = 15, LOADOUT_TEACHERS = 3;

// ── special days ──
const BELT_PERIOD = 6;           // day 7: s between two boxes on the belt
const BELT_MAX = 6;              // cards waiting at most
const BELT_START = 5;            // cards waiting when the day begins
const SLING_RELOAD = 0.5;        // day 14: the hero's reload,
const SLING_BASE = 12;           //         everybody gets the same slingshot, of this damage
const SLING_DAMAGE = 4;          //         times this;
const SLING_TEACHERS = 0.5;      //         and the teachers' cooldowns, times this

// ── cheats ──
const CHEAT_PARTS = 500;

// ── difficulty ──
// hp: the zombies' health, count: how many come in a wave, parts: the starting parts, stumble: s,
// freeRepair: the share of a barricade repaired in a break, firstWave: s until it comes by itself (0: it waits),
// slamParts: the parts that a lost life brings, times this, slamFull: the lives lost after which the door slams less hard,
// pack: so many zombies of a group for any lane walk in one behind the other in the same lane (a day may say it: `pack`)
const DIFFICULTY = {
  easy:   { hp: 1,    count: 0.85, lives: 10, parts: 1.2, stumble: 1.5, freeRepair: 0.3, firstWave: 0,  slamParts: 2, slamFull: 8, pack: 3 },
  medium: { hp: 1,    count: 1,    lives: 7,  parts: 1,   stumble: 1,   freeRepair: 0.1, firstWave: 0,  slamParts: 1, slamFull: 3, pack: 1 },
  hard:   { hp: 1.3, count: 1.12, lives: 5,  parts: 0.9, stumble: 0.8, freeRepair: 0,   firstWave: 30, slamParts: 1, slamFull: 3, pack: 1 }
};

// ── interface ──
const CURSOR_HIDE_MS = 2000;     // ms: in fullscreen a still mouse cursor hides after this
const TAP_SAME = 8;              // px: zombies this near to the nearest one count as under the same finger; the first to the school wins
const TAP_BESIDE = 10;           // px: the reach of a tap on a zombie while the finger is on a post: the post must be easy to hit
const KEEP_PICK_DAYS = 2;        // in the first days a second tap on the picked card keeps it
const HOLD_REACH = 2.5;          // cells: a finger held down throws at the nearest zombie this near
const STONE_WAIT = 0.6;          // s a tap made while the hero reloads is kept: a little longer than HERO_RELOAD
const BOSS_NEAR = 2;             // cells from the door: a boss this near makes its lane flash, and it is said what happens when it gets in
const CARD_PACE = 0.25;          // the clock of a running battle while the wide card with the two masteries hides a part of the yard
const SELL_ARMED = 2.5;          // s the "Sure?" of Sell stays
const SELL_PAUSE = 0.35;         // s before the second tap on Sell counts: a double tap sells nothing
const BARRICADE_DANGER = 0.35;   // of its health: below it the barricade calls for help
const DAY_END_WAIT = 2.4;        // s between a won day and its results
const DAY_LOST_WAIT = 1.8;       // … a lost one
const DAY_CURED_WAIT = 5.2;      // … day 30, when the town is well: it stands in the yard and waves; a calm tap goes on
const CURED_READ = 1.2;          // s of it that no tap skips
const FRAMES_MB_PHONE = 56;      // MB of kept frames of the figures at most (art/sprites.js)
const FRAMES_MB_DESK = 120;
const FRAMES_SHARP_PHONE = 1.15; // px of an art unit in a kept frame on a phone (it draws at about 1.4): a third less memory, so a day's frames fit
const WARM_MS = 6;               // ms of a frame given to drawing frames ahead, while nothing walks
