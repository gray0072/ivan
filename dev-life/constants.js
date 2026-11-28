'use strict';

// Dev Life — every gameplay tuning value, as top-level consts with their units (AGENTS.md › Game constants).
// SHARED FILE IN SECTIONS (spec/plan.md › Rules, spec/contracts.md › Shared files): a track writes only inside the
// section its header names as the owner, so the branches merge without conflicts. Money is in kronor of 2010
// (Swedish magnitudes, written as plain numbers, no currency sign); sim/money.js scales prices by the year.


// ── time · owner: the integrator ──────────────────────────────────────────────────────────────────────────────

const SPEEDS = [0, 1, 2, 3];               // the speed buttons: ⏸ ▶ ▶▶ ▶▶▶ (index = S speed level, game.js)
const DAY_SECONDS = [0, 2, 1, 0.4];        // real seconds a game day takes at each speed (SPEC.md › Time and length)
const SKIP_HOURS_PER_FRAME = 24 * 7;       // ⏭: game hours stepped per frame until the next card
const START_DATE = { y: 2010, m: 9, d: 1, h: 8 };   // the first day of university, 08:00
const STORY_END_AGE = 50;                  // the 50th birthday ends the story
const KEEP_LIVING_UNTIL_YEAR = 2050;       // Keep living runs to here
const AUTOSAVE_SECONDS = 5;                // real seconds between autosaves while the time runs
const LOCK_HEARTBEAT_MS = 2000;            // the open tab's heartbeat (devLife.lock)
const LOCK_STALE_MS = 8000;                // a heartbeat older than this is a closed tab
const WHILE_AWAY_MAX_DAYS = 31;            // "Life goes on while I'm away" runs at most a game month
const CURSOR_HIDE_MS = 2000;               // the mouse cursor hides in fullscreen after this still time (docs/mobile.md)



// ── difficulty · owner: the integrator (values tuned by session 6 · A) ───────────────────────────────────────

const DIFFICULTY = {
  easy:   { drift: 0.7, salary: 1.15, shocks: 0.5, inflation: 0,    examBonus: 15,  interviewRounds: 1, questions: false, hints: 'always',  autopilot: true,  bubbles: true,  simple: true },
  medium: { drift: 1.0, salary: 1.0,  shocks: 1.0, inflation: 0.02, examBonus: 0,   interviewRounds: 2, questions: true,  hints: 'request', autopilot: false, bubbles: true,  simple: false },
  hard:   { drift: 1.3, salary: 0.9,  shocks: 1.5, inflation: null, examBonus: -10, interviewRounds: 3, questions: true,  hints: 'failed',  autopilot: false, bubbles: false, simple: false }
};                                          // inflation: a rate a year, null = as history (data/eras.js)



// ── state: the start of a life · owner: the integrator (sim/state.js newLife) ────────────────────────────────

const START_AGE = 18;
const START_SAVINGS = 6000;                // on the account at the start: a summer job after school (spec/university.md › Money)
const START_HEIGHT_CM = 180;
const START_WEIGHT_KG = 70;
const DEFAULT_BIRTH = { y: 1992, m: 8, d: 30 };     // 18 two days before the first day, the 50th on 30 Aug 2042 ends the story;
                                                    // any date 1991-09-02 … 1992-09-01 keeps 18 on the first day
const PARENTS_HELP = { generous: 7000, modest: 4500, none: 0 };   // a month in the 1st year, 2010 money (spec/university.md › Money)
const PARENTS_HELP_DROP = 500;             // the help falls by this each study year; none after graduation
const METER_START = { energy: 80, rest: 75, fitness: 60, health: 85, back: 75, mood: 70, calm: 65, spark: 75, friends: 35, love: null };
const ROUTINE_START = {                     // hours a day by activity, each plan sums to 24 (sim/routine.js keeps it so)
  weekday: { sleep: 8, classes: 6, work: 0, commute: 0.5, study: 2.5, side: 0, sport: 0.5, family: 0, friends: 2, hobby: 3, chores: 1.5 },
  weekend: { sleep: 9, classes: 0, work: 0, commute: 0, study: 2, side: 0, sport: 1, family: 1, friends: 4, hobby: 5, chores: 2 }
};
const START_SKILLS = { fund: 1, english: 2 };      // levels at 18; every other skill 0
const FEED_MAX = 200;                       // Life feed entries kept in the state



// ── sim · clock and routine · owner: session 1 · track A ─────────────────────────────────────────────────────



// ── sim · meters and body · owner: session 1 · track A (illness and burnout: session 4 · track A) ────────────



// ── sim · money · owner: session 1 · track A ─────────────────────────────────────────────────────────────────



// ── sim · skills and learning · owner: session 1 · track A ───────────────────────────────────────────────────



// ── sim · events engine · owner: session 1 · track A ─────────────────────────────────────────────────────────



// ── sim · save and year log · owner: session 1 · track A (hardened by session 5 · track B) ───────────────────



// ── university · owner: session 2 · track A ──────────────────────────────────────────────────────────────────



// ── career, offers and market · owner: session 3 · track A ───────────────────────────────────────────────────



// ── computer and desk · owner: session 3 · track B ───────────────────────────────────────────────────────────



// ── life: people, home, illness, autopilot · owner: session 4 · track A ──────────────────────────────────────



// ── goals and the Gallery · owner: session 5 · track A ───────────────────────────────────────────────────────



// ── scene timing · owner: session 1 · track B, session 2 · track C ───────────────────────────────────────────

const SCENE_FPS_ACTIVE = 30;               // scene redraws a second while something moves (a walk, rain, snow, a pop-up, a swipe)
const SCENE_FPS_IDLE = 10;                 // … when only the idle animation runs (breathing, blinks, typing): the phone's battery
const SCENE_POSE_TWEEN_S = 0.45;           // real seconds a pose takes to blend into the next
const SCENE_WALK_MPS = 1.2;                // the hero walks between spots at this many metres a real second
const SCENE_POP_S = 1.8;                   // real seconds an effect's icon floats over the hero
const SCENE_POPS_MAX = 4;                  // pop-ups shown at once (the oldest goes first)
const SCENE_PAN_RETURN_S = 8;              // portrait: after a swipe the room drifts back to the hero after this still time
const HERO_BREATH_S = 3.8;                 // one breath of the idle puppet, seconds
const HERO_BLINK_S = 4.3;                  // seconds between blinks



// ── ui · owner: session 2 · track D ──────────────────────────────────────────────────────────────────────────



// ── sound · owner: session 5 · track D ───────────────────────────────────────────────────────────────────────

