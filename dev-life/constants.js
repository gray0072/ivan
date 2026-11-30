'use strict';

// Dev Life — every gameplay tuning value, as top-level consts with their units (AGENTS.md › Game constants).
// SHARED FILE IN SECTIONS (spec/plan.md › Rules, spec/contracts.md › Shared files): a track writes only inside the
// section its header names as the owner, so the branches merge without conflicts. Money is in kronor of 2010
// (Swedish magnitudes, written as plain numbers, no currency sign); sim/money.js scales prices by the year.


// ── time · owner: the integrator ──────────────────────────────────────────────────────────────────────────────

const SPEEDS = [0, 1, 2, 3];               // the speed buttons: ⏸ ▶ ▶▶ ▶▶▶ (index = S speed level, game.js)
const DAY_SECONDS = [0, 16, 8, 3.2];       // real seconds a game day takes at each speed at the pace 1× (SPEC.md › Time and length)
const GAME_PACES = [1, 2, 4, 8];           // the Game pace setting: every speed × this (a day lasts DAY_SECONDS / pace); 1× the default
const SKIP_HOURS_PER_FRAME = 24 * 7;       // ⏭: game hours stepped per frame until the next card
const SKIP_FRAME_MS = 12;                  // ⏭: at most this much real time a frame (ms), so the page never freezes
const SKIP_MAX_HOURS = 24 * 366;           // ⏭ stops by itself after a game year with no card
const INSETS_POLL_MS = 300;                // how often game.js measures the HUD for the scene's free part (real ms)
const START_DATE = { y: 2010, m: 9, d: 1, h: 8 };   // the first day of university, 08:00
const STORY_END_AGE = 50;                  // the 50th birthday ends the story
const KEEP_LIVING_UNTIL_YEAR = 2050;       // Keep living runs to here
const AUTOSAVE_SECONDS = 5;                // real seconds between autosaves while the time runs
const LOCK_HEARTBEAT_MS = 2000;            // the open tab's heartbeat (devLife.lock)
const LOCK_STALE_MS = 8000;                // a heartbeat older than this is a closed tab
const WHILE_AWAY_MAX_DAYS = 31;            // "Life goes on while I'm away" runs at most a game month
const CURSOR_HIDE_MS = 2000;               // the mouse cursor hides in fullscreen after this still time (docs/mobile.md)
// the cheats (SPEC.md › Cheats, sim/cheats.js)
const CHEAT_MONEY = 100000;                // Shift+M: kronor into the account
const CHEAT_METERS_TO = 80;                // Shift+F: every meter to this
// Shift+2…7 run a typical life up to the chapter (sim/cheats.js › forward): a slice of it a frame, a progress banner
const CHEAT_FORWARD_SLICE_MS = 45;         // real ms of the typical life a frame (game.js; the page stays responsive)
const TYPICAL_PC_SLOW = 0.55;              // the typical life buys a new PC when the main one's build speed is below this (1 = enough)
const TYPICAL_CUSHION_MONTHS = 3;          // and keeps this many months of costs on the account, the rest saved and invested
const TYPICAL_FOCUS = ['web', 'backend', 'db'];   // and, with no skill in focus, learns these in turns (the Balanced bot's)
const TYPICAL_FOCUS_NEXT = ['devops', 'comm', 'lead', 'ai', 'data', 'english', 'fund'];   // then, those at the top, a few of these
// and takes its paid days off (session 8): after July's week by the sea [days, cost in 2010 money] at a cabin, and the
// days between Christmas and New Year at home (with February's long weekend at a cabin ≈ the 25 paid days)
const TYPICAL_DAYS_OFF = { summer: [14, 3000], xmas: 9 };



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

const ROUTINE_STEP_H = 0.5;                // the sliders' step, hours
const WAKE_HOUR = { weekday: 7, weekend: 9 };   // the hour of day the hero gets up: the night's sleep ends here
const SLEEP_MIN_H = 5;                     // a growing fixed part never takes sleep below this
const ROUTINE_TAKE_ORDER = ['hobby', 'friends', 'side', 'study', 'family', 'sport', 'sleep'];   // free hours given up in this
                                           // order when the fixed part grows (sleep last, down to SLEEP_MIN_H)
const ROUTINE_GIVE_TO = 'hobby';           // free hours freed by a smaller fixed part go here
// the day's order from waking (the night's sleep closes it); 'commute' is split around the classes and the work
const ROUTINE_DAY_ORDER = ['chores:am', 'commute:to', 'classes', 'work', 'commute:back', 'sport', 'chores:pm', 'study', 'side', 'family', 'friends', 'hobby'];
const CHORES_MORNING_H = 0.5;              // breakfast: the part of chores before leaving
const CLASS_MONTHS_FALLBACK = [2, 3, 4, 5, 9, 10, 11, 12];   // months with classes while sim/university.js has no timetable (S2·A)
const COMMUTE_H = { campus: 0.5, centre: 0.5, inner: 1, suburb: 1.5, out: 2 };   // there and back a day by the distance (until Home.commuteHours, S4·A)
const CHORES_H = { alone: 1.5, partner: 2.5, baby: 4 };   // the household's minimum a day (until Home.choresHours, S4·A)
const CHORES_WEEKEND_EXTRA_H = 0.5;        // weekends: the week's shopping and cleaning
const OVERTIME_MAX_H = 6;                  // the most work above the core hours a day
// presets: sleep in hours, the other free activities as weights for the free hours left; overtime in hours (with a job);
// a hidden one (sick, vacation, recovery, session) also serves the special days
const ROUTINE_PRESETS = {
  balanced: { weekday: { sleep: 8, study: 1.5, side: 0.5, sport: 1, family: 0.5, friends: 1.5, hobby: 1.5 },
              weekend: { sleep: 8.5, study: 1.5, side: 1, sport: 1.5, family: 2, friends: 3.5, hobby: 2 } },
  crunch:   { weekday: { sleep: 6, overtime: 3, study: 1, side: 0, sport: 0, family: 0.5, friends: 0, hobby: 1 },
              weekend: { sleep: 7, overtime: 4, study: 1.5, side: 2, sport: 0.5, family: 1, friends: 0.5, hobby: 1.5 } },
                                           // (session 6: crunch keeps no weekday evening for friends and gives the
                                           // weekend to the side project — the price of crunch is people, SPEC › Testing)
  sprint:   { weekday: { sleep: 7.5, study: 5, side: 0, sport: 0.5, family: 0, friends: 0.5, hobby: 1 },
              weekend: { sleep: 8, study: 6, side: 0, sport: 1, family: 0.5, friends: 1.5, hobby: 1.5 } },
  family:   { weekday: { sleep: 7.5, study: 0.5, side: 0, sport: 0.5, family: 4, friends: 0.5, hobby: 1 },
              weekend: { sleep: 8.5, study: 0.5, side: 0, sport: 1, family: 8, friends: 1.5, hobby: 1.5 } },
  recovery: { weekday: { sleep: 9, study: 0, side: 0, sport: 1.5, family: 1, friends: 1, hobby: 3 },
              weekend: { sleep: 9.5, study: 0, side: 0, sport: 2, family: 2, friends: 2, hobby: 4 } },
  session:  { weekday: { sleep: 8, study: 8, side: 0, sport: 0.5, family: 0, friends: 0.5, hobby: 1 },
              weekend: { sleep: 8, study: 8, side: 0, sport: 0.5, family: 0.5, friends: 1, hobby: 1 } },
  sick:     { weekday: { sleep: 11, study: 0, side: 0, sport: 0, family: 0.5, friends: 0, hobby: 5 },
              weekend: { sleep: 11, study: 0, side: 0, sport: 0, family: 0.5, friends: 0, hobby: 5 } },
  vacation: { weekday: { sleep: 9, study: 0, side: 0, sport: 1.5, family: 3, friends: 4, hobby: 5 },
              weekend: { sleep: 9, study: 0, side: 0, sport: 1.5, family: 3, friends: 4, hobby: 5 } }
};
const ROUTINE_PRESET_IDS = ['balanced', 'crunch', 'sprint', 'family', 'recovery', 'session'];   // the ones the routine screen offers
// special days (S.routine.special.kind): the preset that replaces the plan and the fixed parts switched off
const ROUTINE_SPECIAL = {
  sick:     { preset: 'sick',     off: ['classes', 'work', 'commute'] },
  vacation: { preset: 'vacation', off: ['classes', 'work', 'commute'] },
  recovery: { preset: 'recovery', off: ['classes', 'work', 'commute'] },
  session:  { preset: 'session',  off: ['classes'] },
  newborn:  { preset: null,       off: [] }  // the plan stays; Rest's need is met at NEWBORN_REST_X (sim/meters.js)
};
// where an 'out' activity is drawn (S.now.vignette, render/vignettes.js ids); sport by its kind
// (classesSession: classes during an exam session; other: any other 'out' activity)
const ACT_VIGNETTE = { classes: 'lecture', classesSession: 'exam', work: 'office', commute: 'train', friends: 'cafe', friendsStudent: 'campus-cafe', other: 'park' };
// a student job's place (data/university.js › jobs ids); a job not listed is drawn in the office
const UNI_JOB_VIGNETTE = { cafe: 'campus-cafe', helpdesk: 'it-club', lab: 'it-club', courier: 'park' };
const SPORT_VIGNETTE = { running: 'park', cycling: 'park', football: 'park', gym: 'gym', swimming: 'gym', yoga: 'gym' };
// a vacation's place (S.routine.special.place, set by the card's choice: fx special { kind: 'vacation', days, place })
// and where it is drawn while it lasts (every hour, sleep too; 'home' stays in the home: no vignette)
const TRIP_VIGNETTE = { sea: 'beach', cabin: 'cabin' };



// ── sim · meters and body · owner: session 1 · track A (illness and burnout: session 4 · track A) ────────────

// meter points per hour of an activity on Medium, before diminishing returns, the soft caps and the drift (which
// scales the losses only: DIFFICULTY.drift); `kids` is every child's bond, `love` only with a partner
const ACT_FX = {
  sleep:   { rest: 0.41, health: 0.01, back: 0.12, calm: 0.05 },              // Energy: SLEEP_ENERGY_REFILL
  classes: { energy: -2.2, back: -0.15, mood: -0.05, calm: -0.15, spark: 0.02, friends: 0.05, fitness: -0.02 },
  work:    { energy: -2.8, back: -0.2, mood: -0.03, calm: -0.25, fitness: -0.03, friends: 0.03, spark: -0.03 },
  commute: { energy: -1.5, mood: -0.15, calm: -0.15 },
  study:   { energy: -2.5, back: -0.25, mood: 0.05, calm: -0.03, spark: 0.15, fitness: -0.03 },
  side:    { energy: -2.2, back: -0.2, mood: 0.3, spark: 0.5, fitness: -0.03 },
  sport:   { energy: -3, rest: 0.1, fitness: 0.6, health: 0.1, back: 0.6, mood: 0.2, calm: 0.3 },
  family:  { energy: -0.8, mood: 0.3, calm: 0.2, love: 0.25, kids: 0.25, fitness: 0.03 },
  friends: { energy: -1.2, rest: -0.05, mood: 0.25, calm: 0.15, spark: 0.05, friends: 0.35 },
  hobby:   { energy: 0.5, mood: 0.15, calm: 0.15, spark: 0.02, back: -0.05 },
  chores:  { energy: -0.8, mood: -0.05, fitness: 0.02 }
};
const AWAKE_FX = { rest: -0.19 };          // every awake hour on top of its activity (a night of SLEEP_NEED_H balances a day)
const SLEEP_ENERGY_REFILL = 0.2;           // an hour of sleep refills this share of what Energy lacks to 100 (× the Rest factor)
const ACT_EASY_H = { sleep: 7.5, classes: 6, work: 8, commute: 1, study: 3, side: 3, sport: 1.5, family: 4, friends: 3, hobby: 3.5, chores: 2 };
                                           // hours of an activity in a day before its gains fade and its losses grow
const DIMINISH_K = 0.5;                    // a gain past ACT_EASY_H: × 1 / (1 + K × hours past)
const OVERLOAD_K = 0.25;                   // a loss past ACT_EASY_H: × (1 + K × hours past)
const SOFT_TOP = 90;                       // above this a meter's gains are × SOFT_TOP_X ("it needs effort to stay there")
const SOFT_TOP_X = 0.5;
const SOFT_LOW = 20;                       // below this gains are × SOFT_LOW_UP ("the body wants to heal"), losses × SOFT_LOW_DOWN
const SOFT_LOW_UP = 1.5;
const SOFT_LOW_DOWN = 0.6;
const ENERGY_REST_FLOOR = 0.3;             // sleep refills Energy × (floor + (1 − floor) × Rest / 100): tired nights refill less
const NEWBORN_REST_X = 0.6;                // a newborn's months: sleep gives this share of its Rest
const WORK_STRESS_BASE = 0.5;              // work's Calm loss × (base + the job's stress 0..1)
// a day: each meter moves toward its natural level by (level − value) × rate — the slow pull of the weeks
const METER_PULL = { rest: [70, 0.03], fitness: [45, 0.02], health: [70, 0.01], back: [65, 0.012], mood: [55, 0.07],
  calm: [55, 0.05], spark: [45, 0.03], friends: [20, 0.03], love: [40, 0.03] };
const KIDS_PULL = [40, 0.03];              // each child's bond: [level, rate a day]
const TIGHT_DAY_FX = { calm: -1, mood: -0.5 };   // a day while money is tight (money worries)
const FOCUS_W = { base: 0.3, energy: 0.3, rest: 0.25, calm: 0.25 };   // Focus = base + Σ w × meter / 100 (+ mods.focus)
const FOCUS_MIN = 0.3;
const FOCUS_MAX = 1.3;
const POP_MIN = 0.6;                       // a meter's change in an hour that shows a pop over the hero
const CAUSE_RECENT_DAYS = 7;               // card and event effects listed among a meter's causes for this long
const SLEEP_NEED_H = 7.5;                  // a night's need; less adds sleep debt (S.body.sleepDebt, hours)
const SLEEP_DEBT_MAX = 30;
const SLEEP_DEBT_PAYBACK = 0.5;            // an hour slept above the need pays back this much debt
// food (spec/life.md › Food, spec/university.md › Money): kr a month alone in 2010 money, the meters a day, kcal 0..1
const FOOD = {
  fast:     { kr: 2400, fitness: -0.12, health: -0.03, mood: 0.05, kcal: 1 },
  cook:     { kr: 1500, fitness: 0.06, health: 0.03, mood: 0.05, kcal: 0.35 },
  canteen:  { kr: 1800, fitness: 0, health: 0.01, mood: 0, kcal: 0.55 },
  delivery: { kr: 5500, fitness: 0.06, health: 0.03, mood: 0.1, kcal: 0.3 }
};
const FOOD_CHEAPEST = 'cook';              // "Money is tight" switches the food to this
const FOOD_HOUSEHOLD = { partner: 0.7, kid: 0.33 };   // the food bill × (1 + 0.7 with a partner living in + 0.33 a child)
const FOOD_STEP_PCT = 10;                  // 🏠 the food sliders' step, % (moving one shares the rest among the others)
const WEIGHT_K = 0.05;                     // kg a day per unit of the day's surplus = food's kcal − neutral − sport
const WEIGHT_STEP_MAX = 0.1;               // kg a day at most, either way
const WEIGHT_KCAL_NEUTRAL = 0.4;           // the food's kcal that neither adds nor takes weight on a day without sport
const WEIGHT_SPORT_H = 0.25;               // an hour of sport burns this much of the surplus
const WEIGHT_SETPOINT_BMI = 22;            // the body drifts back toward this BMI…
const WEIGHT_PULL = 0.002;                 // …by (setpoint − kg) × this a day
const WEIGHT_AGE_DECADE = 0.01;            // the surplus grows by this each decade above 20 (a slower base)
const WEIGHT_BANDS = [[23, 'fit'], [25.5, 'ok'], [29, 'heavy-ish'], [999, 'heavy']];   // BMI below → band ('fit' also needs Fitness ≥ 55)
const WEIGHT_FIT_MIN_FITNESS = 55;



// ── sim · money · owner: session 1 · track A ─────────────────────────────────────────────────────────────────

const TAX_KEEP_LOW = 0.765;                // the share of a salary kept up to TAX_BREAK (a junior's 32 000 → ≈ 24 500)
const TAX_BREAK = 50000;                   // kr a month before tax, nominal
const TAX_KEEP_HIGH = 0.52;                // the share kept of what is above TAX_BREAK (a senior's 65 000 → ≈ 46 000)
const SALARY_DAY = 25;                     // the salary comes on this day of the month
const PHONE_KR = 150;                      // a month, 2010 money
const TRANSPORT_KR = { student: 300, transit: 700, walk: 0, bike: 40, car: 0 };   // a month, 2010 money (the car's costs: S4·A)
const FUN_KR_PER_FRIENDS_H = 9;            // going out: kr an hour with friends, 2010 money (0 while money is tight)
const STIPEND_KR = { none: 0, social: 1500, base: 1500, increased: 2250, named: 4500 };   // a month, 2010 money, while
                                           // data/university.js UNI.stipend has no amount for the level
const STIPEND_FALLBACK_FROM_MONTH = 5;     // without sim/university.js: the base stipend from the 5th month of study
const BOOKS_KR = 1200;                     // textbooks a semester, 2010 money — paid here only without sim/university.js
const BOOKS_MONTHS = [9, 2];
const INFLATION_FALLBACK = 0.02;           // a year, for Hard while data/eras.js INFLATION has no rate
const SAVINGS_RATE = 0.012;                // the savings account, a year
const FUND_RETURN = 0.07;                  // the index fund on average, a year
const FUND_YEARS = { 2011: -0.12, 2018: -0.06, 2020: 0.1, 2022: -0.14 };   // the real years' returns (the dips)
const FUND_MONTH_SD = 0.03;                // a month's random wobble around the year's return
const FUND_LOG_MAX = 24;                   // the fund's months kept in S.money.fundLog (the market's effect, the 💰 chart)
const TIGHT_OFF_KR = 3000;                 // "Money is tight" ends when the account holds this (2010 money)
const PARENTS_GIFT_KR = 4000;              // the parents' help in a tight month, once a chapter, 2010 money
const MONEY_HISTORY_MAX = 24;              // closed months kept in S.money.history
// everyday costs after the university (a fixed line `living`: clothes, gifts, insurance, the small things): a base a
// month for the hero in 2010 money (× 1 + partner with a partner at home), and a share of the salary after tax above
// `free` (2010 money) — a bigger salary drifts into a bigger life. Session 6: without it a developer spent 10–40 000 of
// 50–200 000 a month and every life saved 70–90 % (tens of millions at 50, the Money sector 10 for everyone)
const LIVING_KR = { base: 2000, partner: 0.5, free: 15000, share: 0.35 };



// ── sim · skills and learning · owner: session 1 · track A ───────────────────────────────────────────────────

const SKILL_MAX = 10;
const SKILL_XP_BASE = 120;                 // XP from level L to L + 1 = BASE × (L + 1) ^ EXP
const SKILL_XP_EXP = 1.8;
const SKILL_ALL_MAX = 5;                  // with nothing in focus the 📚 hours raise a skill up to this level ('middle'); beyond
                                          // it only in focus (session 8 · group 7, docs/balance/README.md)
const LEARN_XP_H = 8;                     // XP an hour of own learning at Focus 1, Spark 50, Fundamentals 0, method ×1
const LEARN_METHOD_X = { free: 1, books: 1.2, course: 1.6, mentor: 1.8, bootcamp: 3, master: 1.4 };   // spec/career.md › Learning
const LEARN_SHARE_STEP_H = 0.5;            // hours: the step of the week's preview of the skills in focus taking turns (Skills.share)
const LEARN_FREE_ENGLISH = [5, 1.3];       // free tutorials × 1.3 with English ≥ 5
const LEARN_BOOKS_FUND = 1.5;              // books for Fundamentals × 1.5 instead of × 1.2
const LEARN_FUND_DIV = 20;                 // × (1 + Fundamentals / 20)
const LEARN_SPARK = [0.6, 0.8];            // × (a + b × Spark / 100)
const SIDE_XP_SHARE = 0.5;                 // a side-project hour gives this share of a learning hour's XP…
const SIDE_SKILL = { opensource: 'backend', app: 'mobile', freelance: 'web', blog: 'comm' };   // …to this skill by its kind
const UNI_XP_FALLBACK = { classes: 0.6, study: 2.5 };   // XP an hour to the year's subjects' skills while sim/university.js
                                           // does not run the university (S2·A replaces it)
const RUST_AFTER_DAYS = 365;               // a skill unused this long starts to rust…
const RUST_XP_DAY = 0.002;                // …losing this share of its level's XP a day, never below half its best level



// ── sim · events engine · owner: session 1 · track A ─────────────────────────────────────────────────────────

const EVENT_HOURS = [9, 20];               // a card rolled at midnight comes at an hour in this range (unless `when.hours`)
const EVENT_WAIT_DAYS = 3;                 // a card that does not pause waits this long unanswered (unless `wait`)
const EVENTS_ROLLED_A_HOOK = 1;            // at most this many random cards from one hook (scripted ones always come)
const EVENT_COOLDOWN_DAYS = 14;            // the default gap before the same card comes again



// ── sim · save and year log · owner: session 1 · track A (hardened by session 5 · track B) ───────────────────

const SAVE_GAME = 'dev-life';              // the envelope's `game`
const YEARLOG_MAX_YEARS = 60;              // past years kept under devLife.life.v1.log



// ── university · owner: session 2 · track A ──────────────────────────────────────────────────────────────────

// a subject's progress 0..100 (spec/university.md › Subjects) moves toward what the weeks' effort holds: each day
// it gains from the classes attended and the university's study hours, and a subject in its run loses a share of
// what it has (preparation fades) — so full attendance alone holds about 45 and each weekly study hour adds ≈ 2;
// outside the term nothing fades, and once the session's exams are set the study hours prepare the next one only
const UNI_PROGRESS_CLASS_DAY = 1.35;       // points a weekday of full attendance × Focus (to every subject in its run)
const UNI_PROGRESS_STUDY_H = 0.27;         // points an hour of university study × Focus × Spark factor (to every open subject)
const UNI_PROGRESS_DECAY = 0.02;           // a term day: a subject in its run loses this share of its progress
const UNI_PREP_DAYS = 4;                   // in the term, an exam this close (a retake, a debt) also takes the study hours…
const UNI_PREP_FOCUS = 1.5;                // …and the next exam's subject gets this many times an hour's points (exam preparation)
const UNI_SPARK = [0.6, 0.8];              // the Spark factor: a + b × Spark / 100
const UNI_SUBJECTS_STD = 5;                // study hours spread over more open subjects (and the thesis) than this are diluted
const UNI_PARTTIME_X = 2.5;                // evening study and a part-time master's: study hours count this much (the evening lectures)
const UNI_ATTENDANCE_RATE = 0.1;           // attendance follows each weekday's share of classes attended by this rate
const UNI_ADMIT = { hardness: 0.5, attendance: 50 };   // a strict teacher (hardness ≥) admits to the first try only above this attendance
const UNI_XP_PER_POINT = 1;                // skill XP per point of a subject's progress gained (shared by its skills)
// exams (spec/university.md › Exams and grades): score = progress − hardness × hard + (Rest − base) × rest + (Calm −
// base) × calm − sleep debt × debt + the difficulty's examBonus + retake × tries before (≤ retakeMax) + a normal
// wobble of sd; the grade is the first of `grades` the score reaches, else Not passed
const UNI_EXAM = { sd: 8, hard: 15, base: 60, rest: 0.12, calm: 0.12, debt: 0.5, retake: 12, retakeMax: 48, grades: [[80, 5], [62, 4], [38, 3]] };
const UNI_EXAM_HOUR = 10;                  // an exam starts at this hour of its day
const UNI_EXAM_FIRST_DAY = 1;              // the first exam: days after the session begins
const UNI_EXAM_GAP_DAYS = 4;               // days between two exams of a session (fewer when they do not fit)
const UNI_EXAM_EVE_H = 14;                 // the eve: this many hours before the exam (20:00) the examEve cards may come
const UNI_RETAKE_DAYS = 14;                // a failed first try: the retake this many days later
const UNI_POSTPONE_DAYS = 7;               // a postponed exam: sat this many days later (the stipend is lost)
const UNI_ALLNIGHTER_BELOW = 60;           // the all-nighter card comes only for a subject below this progress
const UNI_DEBT_MONTH_DAY = 20;             // after the last year's June: open debts are retried each month on this day
const UNI_HARD_REPEAT_DEBTS = 2;           // Hard: this many debts on 1 September = repeat the year
const UNI_NAMED = { avg: 4.8, months: 12 };   // the named stipend: an average of 4.8+ with a contest win, a paper or research, for a year
const UNI_DORM_DISCOUNT = 1000;            // background None: the dorm's discount a month (income line `benefit`), 2010 money
const UNI_BOOKS_FALLBACK = 450;            // used books on 1 Oct / 1 Mar when the textbooks card did not come that term, 2010 money
const UNI_BOOKS_CARD_DAYS = 60;            // …"did not come": not in this many days
const UNI_JOB_WEEKS = 4.33;                // weeks in a month: a student job's hourly rate = pay / (hoursWeek × this)
const UNI_SUMMER_HOURS = 8;                // a summer job and the internship: weekday hours (July–August)
const UNI_FULLTIME_MONTH_H = 173;          // full-time hours a month (8 h × 21.7 days): the internship's pay per hour
const UNI_PAPER_CHANCE = 0.06;             // a month in the lab job: the chance of a published student paper
// the autumn's regional programming contest: on the `sat`-th Saturday of `month`; score = fund × fundW + year × yearW +
// normal(0, sd); a win at ≥ win, a good result at ≥ good; the effects of each result
const UNI_CONTEST = { month: 11, sat: 2, fundW: 10, yearW: 6, sd: 15, win: 75, good: 50,
  fx: { win: { spark: 10, rep: 6, xp: { fund: 250, comm: 30 } }, good: { spark: 5, rep: 3, xp: { fund: 150 } }, weak: { spark: 2, xp: { fund: 60 } } } };
// the internship (the 3rd year): offers on 1 March by merit (avg + bonuses); startup from `startup`, big company from
// `bigtech`; it runs in July–August; performance grows by perfH an hour × Focus × (0.6 + (fund + web + backend + db) /
// 20); a good one (≥ good) offers the part-time junior job for the 4th year and a full-time offer at graduation
const UNI_INTERN = { month: 3, startup: 3.5, bigtech: 4.2, lead: 0.5, contest: 0.5, reference: 0.3, project: 0.2,
  perfH: 0.22, good: 60, xpH: { fund: 1, web: 1.5, backend: 1.5, comm: 0.5 } };
const UNI_PARTTIME_JOB = { hours: { weekday: 3.5, weekend: 0 }, salary: 15000, xpH: { web: 1.5, backend: 1.5, comm: 0.5 } };   // salary a month before tax, 2010 money
// the thesis (the last year): chosen in September, picked for the player on 1 October; progress a weekday of full
// attendance (the seminars) and an hour of study (shared like a subject); the supervisor's pace; the defence on
// `defence` at UNI_EXAM_HOUR: score = progress + Communication × comm + normal(0, sd) + retry × tries before
const UNI_THESIS = { from: 10, classDay: 0.28, studyH: 0.1, comm: 2, sd: 6, retry: 15, retryDays: 70, defence: '06-15',
  grades: [[75, 5], [55, 4], [35, 3]], supervisor: { strict: { x: 1.25, calm: -0.3 }, relaxed: { x: 0.85, calm: 0 } }, xpPerPoint: 3 };
const UNI_HONOURS_AVG = 4.75;              // the diploma with honours: this average and an Excellent defence
const UNI_EXCHANGE = { english: 4, avg: 4, stipend: 3000, day: { spark: 0.4, friends: -0.15 }, xpDay: { english: 12 } };   // the 3rd year's spring abroad
const UNI_SESSIONS_KEPT = 16;              // past sessions kept in S.uni.sessions (the 🎓 tab, the chapter's goal)
const UNI_BACK_LATE_DAYS = 14;             // coming back after dropping out: within this many days of a term's start it begins
                                           // at once, else at the next term's start (1 September or the spring term)



// ── career, offers and market · owner: session 3 · track A ───────────────────────────────────────────────────

// the market (sim/market.js, data/market.js)
const MARKET_MIN = 0.5;                    // a skill's demand never below…
const MARKET_MAX = 2;                      // …or above this
const MARKET_NEWS_STEP = 0.12;             // a skill's demand moving this far since its last news line makes a new one
const MARKET_NEWS_MAX = 24;                // news lines kept in S.market.news
const MARKET_TREND = 0.06;                 // demand up (down) this much over the last 12 months: the chart's Hot (Cooling) tag
const MARKET_STEP_MONTHS = 12;             // a history event's market / juniors step fades to 0 over this many months (the
                                           // curves carry the trend; the event is the day the news arrives)
const AGENTS_AI_X = 1.25;                  // from the history's `agents` (2025): the AI tools' work multiplier × this
const MARKET_HARD_SHOCK = { chance: 0.02, size: [0.06, 0.15], months: [3, 6], skills: 2 };   // Hard: a random small dip a
                                           // month by this chance, on this many skills, by this much, for these months
// salaries (spec/career.md › Salaries; the base by title and year is TITLES[].base in data/jobs.js)
const SALARY_DEMAND_X = 0.3;               // salary × (1 + X × (the stack's demand − 1)): the market's pull, softened
const SALARY_FORECAST_REAL = 0;            // after the last base year (2026) the base grows by the inflation + this a year
                                           // (session 6: 0 — the inflation alone, 2 %/yr on Medium: CTO 110 000 in 2026 →
                                           // ≈ 151 000 in 2042; with 1 % more it was ≈ 177 000, ≈ 214 000 at the band's top)
const SALARY_JITTER = [0.96, 1.04];        // an offer's salary around the market's number
const SALARY_SPREAD = 0.6;                 // the multipliers (company kind × stack demand × abroad) count this much…
const SALARY_RANGE = [0.85, 1.15];         // …and stay within this × the title's base: a title pays within its band
                                           // (big tech at the top), the difficulty's factor on top
const SALARY_ROUND = 100;                  // salaries are whole hundreds
const SALARY_ABROAD = { remote: 1.15, office: 1.25 };  // a job abroad: remote from home, or a relocation (with big tech's ×1.3: ≈ ×1.6)
const SALARY_BAND_TOP = 1.2;               // a raise never lifts a salary above the title's base × this (× the difficulty)
const SALARY_BAND_FLOOR = 0.85;            // …and a review keeps it at least at the base × this (the yearly pay round of
                                           // a collective agreement): a weak performer stuck in a title is not left behind
                                           // by the inflation for twenty years (session 6)
const HOURLY_MONTH_H = 168;                // hours a month that make a salary's hourly rate (overtime pay)
const OVERTIME_PAY_X = 1.5;                // paid overtime: the hourly rate × this
// offers (sim/offers.js)
const OFFER_EVERY_DAYS = [14, 42];         // open to offers: the next one in this many days (spec: every 2–6 weeks)…
const OFFER_FIRST_DAYS = [3, 10];          // the job search begins (Career.startSearch): the first offer in this many days
const OFFER_AFTER_JOB_DAYS = [3, 14];      // a job ended (quit, laid off, let go): the first offer in this many days
const OFFER_RECRUITER_DAYS = [90, 240];    // …not open: a recruiter calls this rarely…
const OFFER_RECRUITER_REP = 40;            // …and only with a reputation above this
const OFFER_REP_X = 0.8;                   // the gap ÷ (1 + reputation / 100 × this)
const OFFER_UNEMPLOYED_X = 0.5;            // the gap × this while looking for a job without one
const OFFER_KEEP_DAYS = 7;                 // an offer waits this long (Keep for a week: once more)
const OFFERS_MAX = 4;                      // offers waiting at most (the oldest goes)
const OFFER_STEP_UP = 0.3;                 // the chance an offer is one title above the hero's
const OFFER_AUTO_DAYS = 2;                 // the autopilot answers an offer to a hero without a job after this
const OFFER_PAUSE_BETTER = 0.2;            // an offer that pays this much more than the job pauses on Important only
const OFFER_COUNTER = { ok: 0.45, lose: 0.15, salary: [0.04, 0.1], repX: 0.004 };   // Ask for more: the chance it works
                                           // (+ reputation × repX), the chance the offer is lost, the salary's step
const OFFER_REMOTE = [[2010, 0.03], [2019, 0.06], [2020.2, 0.6], [2021.5, 0.45], [2023, 0.25], [2030, 0.3]];   // share of
                                           // remote offers by year (linear, the last held)
const OFFER_HYBRID = [[2010, 0.02], [2019, 0.08], [2020.2, 0.3], [2022, 0.55], [2030, 0.55]];   // share of hybrid offers
// the 💼 Offers view's filter for the offers that come by themselves (S.career.filter): one choice; an offer that does
// not pass waits in "Filtered out" with the reason, without a card (spec/career.md › Offers › The filter)
const OFFER_FILTERS = ['all', 'pay', 'hours', 'commute', 'remote', 'growth'];
// the vacancies board (Offers.board, spec/career.md › Offers › Vacancies): a few jobs a step or two above the hero's
// title, new on the 1st of every month from a stream seeded by the life and the month (never the life's own stream)
const BOARD_SIZE = 3;                      // vacancies on the board
const BOARD_APPLY_GAP = 1;                 // Apply opens when every skill (and the years of work) is at most this short
const BOARD_PAY_SPREAD = 0.05;             // a vacancy shows its pay as ± this around the number the offer then brings
const SLICE_SHARE = 0.3;                   // the market by level (Offers.slices): a skill is "often asked" when this share
                                           // of a title's offers in the direction (by their weight) asks for it
// the pandemic (sim/career.js › lockdown; spec/timeline.md › chapter 4): an office or hybrid job works from home from
// the HISTORY event `from` until `until`, then the company calls its people back as hybrid (`days` in the office a week)
// by its kind's chance, the rest stay remote; a relocation abroad always comes back (the hero lives there)
const PANDEMIC_HOME = { from: 'pandemic', until: 'hybrid', days: [2, 3], abroad: 1,
  hybrid: { agency: 0.6, product: 0.55, startup: 0.35, enterprise: 0.85, bigtech: 0.7, gamedev: 0.65, gov: 0.9, ailab: 0.6, own: 0.3 } };
const DESK_HOME_WORK_X = 0.5;              // the home desk's Back & Eyes a day × (1 + this × the share of work days at
                                           // home): a remote worker sits at it eight hours more (spec/computer.md › desk)
const OFFER_BYOD_RAM_GB =[[2010, 4], [2014, 8], [2018, 16], [2024, 32], [2034, 64]];   // a BYOD job's minimum RAM by year
const OFFER_FOURDAY_FROM = 2028;           // the four-day-week perk exists from this year (forecast)
const OFFER_FOURDAY_HOURS = 6.5;           // a four-day week as hours a weekday
// interviews (sim/offers.js; the rounds and whether there are questions: DIFFICULTY)
const INTERVIEW_FX = { energy: -8, calm: -3, hours: 3 };   // an interview's evening (fx)
const INTERVIEW_P = { base: 0.1, fit: 0.45, impression: 0.2, answers: 0.15, rep: 0.0015, min: 0.05, max: 0.95 };   // the
                                           // chance = base + fit × skills' fit + impression + answers' share + reputation
const INTERVIEW_MISSING = { diploma: 0.25, master: 0.2, english: 0.08 };   // the chance falls this much for each missing need
const INTERVIEW_FIT = { below: 0.35, weight: 0.6 };   // a stack skill below its minimum: its fit falls this much a level; the whole
                                           // chance × (1 − weight + weight × fit), so a far-off job stays a long shot
const INTERVIEW_IMPRESSION = { base: 0.3, comm: 0.045, calm: 0.003, rep: 0.002, sd: 0.08 };   // the chat (0..1)
const INTERVIEW_QUESTIONS = { medium: 2, hard: 3 };   // questions in a questions round
const INTERVIEW_HINT = 2;                  // the hero's level this far above a question's top shows the likely answer
const INTERVIEW_RIGHT = { base: 0.4, perLevel: 0.12, min: 0.2, max: 0.95 };   // a question answered right without the hint
const INTERVIEW_PREP = 0.1;                // preparing for an interview (a weekend's evening) adds this to the chance
const INTERVIEW_PREP_FX = { hours: 4, energy: -4 };
// the job (sim/career.js)
const PERF_START = 55;                     // performance on the first day of a job
const PERF_EMA = 0.004;                    // each work hour performance moves this share toward the hour's score
const PERF_SCORE = [12, 58];               // the hour's score = a + b × output (output = Focus × fit × AI tools × equipment)
const PERF_TENURE = [2, 6];                // + points a year in the title (knowing the job), at most this many
const PERF_FIT = [0.4, 1.1];               // a stack skill's fit = (level + 1) / (min + 1), within these
const PERF_OVERTIME_PT = 5;                // score points per overtime hour a day above what the job's culture expects…
const PERF_OVERTIME_MAX = 15;              // …at most
const PERF_UNDER_PT = 6;                   // score points lost per hour a day below the culture's expected overtime
const OVERTIME_EXPECTED = { none: 0, sometimes: 0.5, often: 1.5, crunch: 3 };   // hours a day the culture expects
const AI_OUTPUT_X = 0.06;                  // work's output × (1 + this × AI tools level): ×1.6 at level 10
const EQUIP_OUTPUT = { weak: 0.88, good: 1, top: 1.05, byodWeak: 0.85 };   // the company's machine (BYOD: the hero's PC)
const JOB_XP_H = 2.2;                      // skill XP an hour of work at Focus 1 and growth 0.5 (≈ a quarter of study)
const JOB_XP_GROWTH = [0.6, 0.8];          // × (a + b × the job's growth)
const JOB_XP_SPLIT = { main: 0.5, other: 0.3, comm: 0.1, ai: 0.1, english: 0.05 };   // the stack's first skill, the others, Communication,
                                           // AI tools (from 2023), English (×2 abroad); Leadership and Product by the title (TITLES[].soft)
const JOB_DAY_FX = { novelty: 1.2, friendly: 0.15, tense: -0.25, distributed: -0.05 };   // a workday: Spark ±(novelty −
                                           // 0.5) × novelty, Friends by a friendly team, Calm by a tense one
const REVIEW_MONTHS = 6;                   // a review every six months
const REVIEW_BANDS = [[85, 'great'], [70, 'good'], [50, 'ok'], [0, 'improve']];   // performance → the review's word
const REVIEW_RAISE = { great: [0.06, 0.1], good: [0.03, 0.06], ok: [0, 0.02], improve: [0, 0] };   // the raise's range
const REVIEW_BONUS = { great: 1, good: 0.25 };   // a bonus in months of salary (before tax)
const REVIEW_REP = { great: 2, good: 1 };  // reputation a review adds
const REVIEW_HARD_WARNINGS = 2;            // Hard: this many 'improve' reviews in a row bring a warning, one more the end
const PROMO_PERF = 70;                     // performance at a review that allows a promotion…
const PROMO_PERF_LEAD = 78;                // …to a lead title or above (TITLES rank ≥ 4)
const PROMO_MIN_MONTHS = { intern: 3, junior: 18, middle: 24, senior: 30, lead: 30, architect: 36, manager: 30, head: 36 };
const PROMO_GREAT_YEARS = 0.5;            // each 'great' review among the last four counts as this many years of experience
const PROMO_RAISE = 0.08;                  // a promotion pays at least this much more (or the new title's market)
const PROMO_WAIT_DAYS = 14;                // a promotion nobody answered is taken after this (the first branch)
const RAISE_ASK = { base: 0.2, perf: 0.008, demand: 0.3, offer: 0.35, pct: [0.03, 0.08] };   // asking for a raise: the
                                           // chance = base + perf × (performance − 50) + demand × (demand − 1) + an offer in
                                           // hand that pays more; the raise's range (an offer in hand: matched up to it)
const NOTICE_DAYS = 30;                    // quitting: the notice period
// parental leave (the kid-born card's "Take parental leave", sim/career.js): weeks of fewer work hours, the hours a
// weekday at work then, and the share of the lost hours' pay the parental benefit gives back (a fixed line 'leave')
const PARENTAL_LEAVE_WEEKS = 12;
const PARENTAL_LEAVE_HOURS = 4;
const PARENTAL_LEAVE_PAY = 0.8;
// days off (sim/career.js › daysOff, spec/life.md › Money): an employee's paid vacation days a calendar year (the days
// above them are unpaid: a day's pay cut from the next salary), a day's pay = the month's pay after tax / WORKDAYS_MONTH;
// sick pay: the first SICK_UNPAID_DAYS work days of an illness unpaid, then SICK_PAY of a day's pay. A freelancer has
// neither: a day off bills no hours. FREELANCE_COVER: a freelancer's own insurance and pension, this share of the
// month's pay before tax (Career.freelanceGross) as a fixed money line `cover` (a job's company pays it for its people)
const VACATION_DAYS = 25;
const WORKDAYS_MONTH = 21.75;
const SICK_PAY = 0.8;
const SICK_UNPAID_DAYS = 1;
const FREELANCE_COVER = 0.1;
const SEVERANCE_MONTHS = 2;                // severance: months of salary (before tax)
const BENEFIT_SHARE = 0.5;                 // unemployment money: this share of the last salary after tax…
const BENEFIT_MONTHS = 6;                  // …a month, for this many months
const LAYOFF_BASE = 0.25;                  // the chance of layoffs a year × (1 − the company's stability)…
const LAYOFF_SAFE_PERF = 75;               // …a hero with this performance is kept
const LAYOFF_CHOICE = 0.5;                 // the share of layoffs that offer "stay with more work, or take the package"
const LAYOFF_PACKAGE_MONTHS = 3;           // the package: months of salary
const LAYOFF_WAIT_DAYS = 7;                // the choice unanswered: the package if Calm is below LAYOFF_CALM, else stay
const LAYOFF_CALM = 40;
const LAYOFF_STAY_STRESS = 0.15;           // staying adds this to the job's stress
const CAREER_GRAD_FALLBACK = '2014-06-20'; // without sim/university.js: the bachelor's ends on this day
// learning (spec/career.md › Learning; the speeds are LEARN_METHOD_X): costs in 2010 money
const LEARN_COST = { books: 370, course: 280, bootcamp: 47000 };   // a book (once per level), a course (a month), a bootcamp
const BOOTCAMP_DAYS = 90;                  // a bootcamp: three months full time, between jobs
const BOOTCAMP_STUDY_H = 8;                // …its study hours a day
const CERT_MIN_LEVEL = 3;                  // a course gives a certificate for each level from this one
const CONF_KR = 3500;                      // a conference with the trip (2010 money); the conference perk pays it
const CONF_XP = 0.3;                       // its burst of XP: this share of the skill's level
const CONF_FX = { spark: 8, mood: 4, energy: -6, rep: 2, hours: 8 };
const CONTACTS_DAYS = 180;                 // contacts from a conference make offers come sooner for this long…
const CONTACTS_X = 0.7;                    // …the gap × this
// side projects, freelance and a startup (sim/career.js)
const SIDE_OSS = { repH: 0.006, milestoneH: 150 };   // open source: reputation an hour, a portfolio entry every
                                           // milestone (its star moment is a card: open-source-noticed)
const SIDE_APP = { launchH: 200, users: [50, 400], growth: [0.02, 0.12], cap: 4000, krPerUser: 2, sellX: 18 };   // an own app:
                                           // hours to the launch, the first users × quality, monthly growth (slowing to 0 at
                                           // cap × quality users: ≈ 8 000 a month in 2010 money at quality 1), kr a user a
                                           // month (2010 money), sold for this many months of income
const SIDE_BLOG = { repH: 0.01, from: 2017, krPerRep: 12 };   // a blog: reputation an hour, money from this year by reputation
const GIG = { hours: [15, 50], rate: [[2012, 250], [2020, 450], [2026, 600]], days: [10, 30], late: { calm: -6, rep: -2, pay: 0.7 } };
                                           // a freelance gig: its hours, kr an hour before tax by year, days to the deadline
const FREELANCE_HOURS = 6;                 // a full-time freelancer's work hours a weekday at the start (the rate: TITLES)
const FREELANCE_BILLED = [0.45, 0.85];     // the share of the work hours a client pays for (× demand, reputation); its
                                           // middle × the plan's work hours × the rate is a month's pay to compare an offer with
const FREELANCE_REP_X = [0.85, 1.25];      // the share × this from reputation 0 to 100: a known name keeps clients busy (session 8:
                                           // 0.9–1.1 before; with the own insurance, no paid days off and no sick pay a strong
                                           // name should still pay a little more an hour than a job, docs/balance/README.md)
const FREELANCE_FROM = '2014-07';          // full-time freelance is a choice from chapter 2
const STARTUP = { years: 3, equity: 0.25, payout: [300000, 2500000], pay: 0.6, odds: { grow: 0.35, pivot: 0.25, sold: 0.15, closed: 0.25 },
  skillX: 0.04 };                          // three yearly turns; the founder's equity, a sale's value (2010 money), the pay
                                           // after a funding round (× the founder's base), the odds (+ skillX × Product and
                                           // Leadership levels to grow and sold). Each turn is a card (data/events.js
                                           // startup-*); a buyer's offer waits for the hero's yes (Keep building: the next
                                           // year's turn is a last one again)
// a mentor at work (spec/career.md › Learning): the hero asks an experienced colleague (💼 / 📚); the chance = base +
// comm × Communication + perf × (performance − 50) + growth × (the job's growth − 0.5), within [min, max]; at the job
// at least minDays, again after a no in againDays; the colleague mentors while the hero works there
const MENTOR_ASK = { minDays: 30, againDays: 90, base: 0.45, comm: 0.04, perf: 0.005, growth: 0.5, min: 0.15, max: 0.9 };



// ── computer and desk · owner: session 3 · track B ───────────────────────────────────────────────────────────

const PC_PERF_CAP = 3;                     // a performance number is capped here (1 = the year's need)
const PC_LOAD_EXP = 0.6;                   // load = (drive speed / need) ^ this: a fast drive feels fast, not linearly
const PC_BUILD_DISK = 0.15;                // the share of build speed that waits for the drive
const PC_SINGLE_CHANNEL = 0.88;            // multitasking with one memory stick (no dual channel)
const PC_RAM_SPEED_EXP = 0.2;              // multitasking × (mhz / the year's mhz) ^ this
const PC_IGPU_VRAM_GB = 2;                 // the memory built-in graphics borrow (unified memory: PC_UNIFIED_VRAM of it)
const PC_UNIFIED_VRAM = 0.75;              // the share of unified memory (Apple silicon, AI boxes) the graphics can use
const PC_HOT_THROTTLE = 0.9;               // build speed with a cooler too weak for the CPU (it slows itself down)
const PC_DRAW_BASE_W = 60;                 // watts of the board, the memory, the drives and the fans under load
const PC_CPU_LOAD = 1.3;                   // a CPU under load draws this × its TDP
const PC_PSU_HEADROOM = 1.2;               // a power supply this × the draw is the safe size (less: a ⚠ in the shop)
const PC_SLOT_SPEED = { 0: 1, 1: 0.6, 2: 1.5, 3: 3.5, 4: 7, 5: 14, 6: 28, 7: 56 };   // the fastest drive an M.2 slot of a PCIe gen carries
const PC_SATA_SPEED = { 0: 1, 1: 0.45, 2: 0.7, 3: 1.1 };   // the fastest SATA drive a port of each generation carries
const PC_SATA_PORTS = 6;                   // SATA ports on a desktop board
const PC_FANS_MAX = 6;                     // extra case fans that fit
const PC_PSU_EFFICIENCY = { '80plus': 0.8, bronze: 0.85, silver: 0.87, gold: 0.9, platinum: 0.92, titanium: 0.94 };
const PC_QUIET = { base: 0.3, cooler: 0.35, box: 0.6, case: 0.25, air: 0.2, psu: 0.15, gpuW: 1000, gpuMax: 0.4, fansFull: 3 };
                                           // quiet = (base + cooler × headroom + case × damping + air × fans + psu × load) × (1 − GPU watts / gpuW, at most gpuMax)
const PC_READY_MARKUP = 1.15;              // a shop's ready build costs this × its parts (spec/computer.md › Examples)
const PC_USED_FROM = 2013;                 // used parts sold from this year
const PC_RESALE = { first: 0.6, perYear: 0.8, min: 0.05, wear: 0.5, used: 1.3 };   // resale = new price × first × perYear^(years−1), ≥ min, × (1 − wear × wear-share); a used part in the shop costs resale × used
const PC_DELIVERY_DAYS = [1, 5];           // days a parcel takes
const PC_DELIVERY_SHORTAGE_DAYS = [7, 30]; // … in a shortage (PRICE_SPIKES with shortage: true)
const PC_WEAR_YEAR = { cpu: 0.02, board: 0.04, ram: 0.02, hdd: 0.12, ssd: 0.05, gpu: 0.06, psu: 0.06, case: 0, cooler: 0.07, fans: 0.08, screen: 0.04, ups: 0.08, backup: 0.06 };
                                           // wear a year of daily use, by kind (a drive by hdd / ssd)
const PC_WEAR_SPARE = 0.25;                // a machine that is not the main one wears this × as fast
const PC_WEAR_HOT = 1.3;                   // … and this × faster when its quiet & cool number is below PC_HOT_BELOW
const PC_HOT_BELOW = 0.6;
const PC_FAIL_WEAR = 4;                    // a part's failure chance a day = afr / 365 × (1 + this × wear²)
const PC_OVERLOAD_SHUTDOWN = 0.04;         // a day's chance an overloaded PSU shuts the PC down under load
const PC_CHEAP_PSU_TAKES_PART = 0.3;       // a budget PSU that dies takes another part with it this often (none with a UPS)
const PC_REPAIR_WORK = 400;                // a repair shop's work on a broken part (kr), on top of the part's used value
const PC_REPAIR_WEAR = 0.3;                // a repaired part's wear
const PC_MISHAP_CARDS = { hdd: 'disk-dies', ssd: 'disk-dies', psu: 'psu-dies', gpu: 'gpu-dies' };   // the mishap card a breakdown of the main computer offers (data/events.js, when it exists; else the part is repaired at once)
const PC_MISHAP_BACKUP_CARDS = { hdd: 'disk-dies-backup', ssd: 'disk-dies-backup' };   // … its lucky twin when a backup exists
const PC_BROKEN_REPAIR_DAYS = 14;          // a broken part that stops the main computer, with nothing ordered for it, goes to a repair shop after these days
const LOST_WORK_LAPTOP_PERF = 3;           // performance − when the laptop left on a train was the company's (the job gives a new one)
const PC_MACHINE_RESALE = 0.85;            // a whole used computer sells for this × its parts' used prices (a bought one: its model's price by PC_RESALE's age curve)
const PC_MINING = { from: '2017-06', crash: '2018-04', perScore: 45, gpuWear: 3, rest: -0.15 };
                                           // mining: kr a month per GPU score after electricity, × GPU wear, Rest a day (noise at night)
const PC_FOCUS = { build: 0.08, multi: 0.08, load: 0.05, min: -0.25, max: 0.06 };   // + to the Focus multiplier per (number − 1), clamped (no computer at all: min)
const PC_DAY = { calm: 0.25, mood: 0.15, gamesMood: 0.2 };   // meter points a day at home: calm × (quiet − 1), mood × (load − 1), games × (gfx − 1)
const PC_LEARN_SLOW = { devops: 0.5, data: 0.8, ai: 0.7, gamedev: 0.8 };   // learning speed × this when the number below is under 1:
const PC_LEARN_NEEDS = { devops: 'multi', data: 'gfx', ai: 'gfx', gamedev: 'gfx' };
const PC_DATA_GPU_FROM = 2016;             // Data & AI learning needs the GPU from this year
const DESK_EXTRAS_MAX = 8;                 // plants and decor on and around the desk
const DESK_RESALE = 0.5;                   // a used desk item (stored at home, or an extra) sells for its price now × this
const DESK_WINTER_MONTHS = [11, 12, 1, 2]; // a lamp's `winter` mods apply in these months
const DESK_COMFORT = { back: 120, focus: 400, base: 40 };   // the workplace's comfort = base + back × day.back (sum); focus = base + focus × focus (sum), 0..100
const DESK_STARS = [20, 40, 60, 75, 90];   // comfort / focus for 1…5 stars



// ── life: people, home, illness, autopilot · owner: session 4 · track A ──────────────────────────────────────

// home: the commute there and back a day (hours, before the means), by the home's district — to the campus, and to a
// job as the home's part + the office's part; the means' factor; the means picked on a move by the district
const HOME_CAMPUS_H = { campus: 0.5, centre: 0.5, inner: 1, suburb: 1.5, out: 2 };
const HOME_JOB_H = { campus: 0.6, centre: 0.3, inner: 0.6, suburb: 1, out: 1.5 };   // the home's side of the way to work
const JOB_PLACE_H = { campus: 0.4, centre: 0.2, inner: 0.4, suburb: 0.6, out: 0.8 };   // the office's side (offer.dist)
// the means' factor on the way (the routine rounds the day's commute to ROUTINE_STEP_H, so a car must take off at
// least a step of a typical 1 h way: 0.6 makes 1 h → 0.5 h, 1.5 h → 1 h, 2 h → 1 h)
const COMMUTE_MEANS_X = { walk: 1, bike: 0.9, transit: 1, car: 0.6 };
const COMMUTE_MEANS_BY_DIST = { campus: 'walk', centre: 'walk', inner: 'bike', suburb: 'transit', out: 'transit' };
const COMMUTE_ACTIVE_FITNESS = 0.25;       // Fitness a day per daily hour of walking or cycling to work or classes
// chores & meals a day (hours): the household's base, the extras, what the food takes, the floor
const LIFE_CHORES_H = { alone: 1.5, partner: 2.5, baby: 4 };
const LIFE_CHORES_WEEKEND_H = 0.5;         // the week's shopping and cleaning
const LIFE_CHORES_KID_H = 0.5;             // each child 1–12 (a baby is the household's 'baby')
const LIFE_CHORES_TEEN_H = 0.25;           // each child 13–18
const LIFE_CHORES_PET_H = 0.2;
const LIFE_CHORES_FOOD_H = { fast: 0.5, cook: 1.5, canteen: 0.3, delivery: 0.2 };   // the meals' own time by the food's shares…
const LIFE_CHORES_FOOD_BASE_H = 0.8;       // …above (or below) what the household's base already holds
const LIFE_CHORES_MIN_H = 0.5;
const KID_LEAVES_AGE = 19;                 // a child moves out at this age (visits; no more chores or kid lines)
// homes' comfort 0..100: the home's own (HOMES.comfort) + furniture; a day: Calm and Mood × (comfort − 50) × these
const HOME_COMFORT_CALM = 0.004;
const HOME_COMFORT_MOOD = 0.003;
const HOME_NOISE_REST = -0.15;             // a noisy home (the dorm's Max) a day, × mods.noise; earplugs (flag) stop it
const HOME_BABY_FOCUS = -0.12;             // Focus with a child under 3 and no door to a study, × the share of work at home
const COFFEE_MACHINE_KR = 2000;            // a coffee machine, 2010 money
const COFFEE_MACHINE_MOOD = 0.05;          // a day
// lifestyle creep (spec/life.md › Money): a new comfort's Mood a day, full for CREEP_MONTHS, then CREEP_KEEP of it;
// cutting a helper back costs Mood a day for CUTBACK_MONTHS
const CREEP_MOOD = 0.25;
const CREEP_MONTHS = 4;
const CREEP_KEEP = 0.25;
const CUTBACK_MOOD = -0.3;
const CUTBACK_MONTHS = 3;
// furniture (S.home.furniture ids, art/furniture.js draws them): price in 2010 money, comfort points, a day's mods;
// `own`: only in an own home, `kids`: only with a child, `garden`: only with a garden, `partner`: only living together
const HOME_FURNITURE = {
  'good-mattress': { kr: 3000, comfort: 3, day: { rest: 0.15 } },
  'double-bed':    { kr: 5000, comfort: 4, day: { rest: 0.1 }, partner: true },
  sofa:            { kr: 4500, comfort: 6 },
  'big-sofa':      { kr: 9000, comfort: 8 },
  'dining-table':  { kr: 2500, comfort: 3 },
  'kids-cot':      { kr: 1500, comfort: 1, kids: true },
  'kids-beds':     { kr: 4000, comfort: 2, kids: true },
  'garden-swing':  { kr: 2000, comfort: 3, garden: true, day: { kids: 0.1 } },
  renovation:      { kr: 60000, comfort: 12, own: true }
};
// helpers that buy time (spec/life.md › Money buys time): from the year, price once and a month (2010 money), chores
// hours a day, the commute × (a car), a day's mods; the monthly part is a fixed line of S.money.fixed (`line`)
const HOME_HELPERS = {
  dishwasher:     { from: 2010, kr: 4500, monthly: 0, choresH: -0.3 },
  'robot-vacuum': { from: 2014, kr: 2500, monthly: 0, choresH: -0.2 },
  cleaner:        { from: 2010, kr: 0, monthly: 1200, choresH: -0.5, line: 'cleaner' },
  'home-robot':   { from: 2033, kr: 38000, monthly: 500, choresH: -1, line: 'robot' }
};
// (the car was a helper here until session 8: now the garage, data/cars.js and sim/garage.js; an old save's `car`
// helper becomes the used small car)
const HOME_MOVE_KR = 3000;                 // a move: a van and boxes, 2010 money (and a weekend: HOME_MOVE_FX)
const HOME_MOVE_FX = { energy: -10, rest: -4, mood: 4, calm: -3 };
const HOME_RENT_SHARE_MAX = 0.4;           // a rented home is "affordable" when its rent is at most this share of the income
// buying (spec/life.md › Home): the price = HOMES.buy (2010 money) × the price index × HOUSING_X (homes' prices above
// inflation, keyframes by year, linear between); a down payment of DOWN_SHARE, the deed's fee, a selling cost
const HOUSING_X = [[2010, 1], [2016, 1.25], [2021, 1.42], [2022, 1.38], [2023, 1.3], [2026, 1.33], [2034, 1.42], [2042, 1.5]];
const DOWN_SHARE = 0.15;
const BUY_FEE_SHARE = 0.015;
const SELL_COST_SHARE = 0.03;
const BUY_BUFFER_MONTHS = 3;               // after the down payment keep this many months of the home's costs (Home.quote's `comfy`)
const MORTGAGE_INCOME_SHARE = 0.5;         // the bank's check: the homes' month (the loans and the new home's fee) at most this
                                           // share of the household's pay after tax (Home.income), and a pay at all
const BUY_CARD_COOLDOWN = 365;             // days between two "A home of your own?" cards (enough saved for a down payment)
// the bank when mortgage payments are missed (spec/life.md › Never lost, the worst case): it waits this many months, a
// letter each month, then sells the home lived in for this share less than its market price (the fine), takes the loan
// and the missed payments from the sale, gives the rest to the hero, who moves to the cheapest rental that fits
const BANK_GRACE_MONTHS = 3;
const FORCED_SALE_SHARE = 0.1;
// the mortgage's interest a year by the history (keyframes, linear between; invented after 2026) and its paying back
const MORTGAGE_RATE = [[2010, 0.028], [2012, 0.03], [2015, 0.017], [2019, 0.015], [2021, 0.014], [2022, 0.028], [2023, 0.045],
  [2024, 0.042], [2026, 0.035], [2032, 0.032], [2042, 0.035]];
const MORTGAGE_AMORT_YEAR = 0.02;          // paid back a year: this share of the first loan
const RATE_CARD_RISE = 0.01;               // the "rates rise" card when the rate is this much above the one at buying
// "never lost" for the home: money tight this many of the last HOME_TIGHT_WINDOW days → the cheaper-home card
const HOME_TIGHT_DAYS = 45;
const HOME_TIGHT_WINDOW = 60;
const HOME_CHEAPER_COOLDOWN = 120;
const HOME_MUST_MOVE_DAYS = 45;            // a home that must be left (the dorm after studying, a landlord who sells): days to choose
// an own home rented out (spec/life.md › Home › Renting your home out; session 8): the tenant's rent a month = what the
// home costs a new owner a month now (a loan of 1 − DOWN_SHARE of today's price at today's interest, its paying back,
// the building's fee or the house's upkeep) × LET_RENT_X, set when the tenant comes and again every January; the tax
// and the upkeep (an empty week now and then, small repairs) take LET_COST_SHARE of it, the rest comes on the 1st
const LET_RENT_X = 1.2;
const LET_COST_SHARE = 0.15;
const LET_FIND_DAYS = 21;                  // finding a tenant
const LET_NOTICE_DAYS = 30;                // the tenant leaves this long after being asked to
const LET_BANK_SHARE = 0.7;                // the bank's check counts this share of the rent kept as income

// the garage (spec/life.md › The garage; session 8): the cars of data/cars.js. A car's value falls by its `fall` a
// year from the price paid, never below CAR_VALUE_MIN of it; selling or swapping gets the value now. At most CARS_MAX
// cars, the second only with a partner living at home who works (they drive to work: CAR_SECOND_DAY a day). Every
// car's way to work is COMMUTE_MEANS_X.car; driving instead of walking or cycling costs CAR_FITNESS_DAY a day
const CAR_VALUE_MIN = 0.1;
const CARS_MAX = 2;
const CAR_FITNESS_DAY = -0.03;
const CAR_SECOND_DAY = { love: 0.03, calm: 0.02 };

// people: the partner (spec/life.md › Partner; the meetings and the steps are cards of data/events.js) — the stages'
// Love and months (dating → together is the sim's; the others are the cards' thresholds, shown by People.next()), the
// pause before moving in, the student love at graduation
const MEET_PAUSE_DAYS = 180;               // after a relationship ended kindly, or "not now", no meeting for this long
const LOVE_START = 62;                     // Love when dating begins
const PARTNER_LOVE_DAY = { dating: 0.4, together: 0.4, living: 0.45, engaged: 0.5, married: 0.45 };   // Love a day by the stage (time together)
const LOVE_STAGES = {                      // the next stage: [Love at least, months in the stage]
  dating: [50, 3], together: [55, 9], living: [60, 12], engaged: [55, 7]
};
const LOVE_PAUSE_BELOW = 25;               // before moving in: Love below this for LOVE_PAUSE_DAYS → the "a pause" card
const LOVE_PAUSE_DAYS = 45;
const LOVE_UNI_GOODBYE = 0.5;              // a student relationship not living together: the chance of the goodbye card at graduation
const PARTNER_NAMES = ['Sam', 'Robin', 'Kim', 'Noa', 'Charlie', 'Jo', 'Eli', 'Nik'];
const PARTNER_JOBS = {                     // field → [a month before tax in 2010 money, hours a day]
  design: [26000, 8], teaching: [24500, 8], health: [27000, 8], finance: [31000, 8], marketing: [28000, 8],
  engineering: [33000, 8], science: [29000, 7], law: [32000, 8] };
const PARTNER_RAISE_YEAR = 0.02;           // the partner's salary grows by this a year above inflation
const PARTNER_SHARED_SHARE = 0.55;         // 'shared' money: this share of the partner's net pay goes into the household
                                           // (the rest is their own: transport, clothes, fun); 'separate': half the home
// kids (spec/life.md › Kids)
const KIDS_MAX = 3;
const PREGNANCY_DAYS = 270;
const NEWBORN_DAYS = 120;                  // the newborn routine (broken nights) after a birth
const KID_BOND_START = 60;
const KID_NAMES = ['Mia', 'Leo', 'Ella', 'Noah', 'Alma', 'Liam', 'Elsa', 'Hugo', 'Vera', 'Oskar'];
// a child's monthly lines (2010 money): the allowance in, clothes and things out, kindergarten, hobbies (ages [from, to))
const KID_ALLOWANCE = 1050;
const KID_ALLOWANCE_UNTIL = 16;
const KID_COSTS = 900;
const KINDERGARTEN_KR = 1300;
const KINDERGARTEN_AGES = [1, 6];
const KID_HOBBIES_KR = 400;
const KID_HOBBIES_AGES = [7, 19];
const KID_SCHOOL_AGE = 7;
const KID_TEEN_AGE = 13;
// the 🧸 Kids view (spec/life.md › Kids › How they grow; session 8): the choices of data/kids.js (care, school,
// tutor, club) with their costs a month; each child's 📖 Learning and 🌱 Wellbeing (0..100) move each day by
// KID_GROW_RATE of the way to their target: the base + the choices' points + (bond − 50) × KID_GROW_BOND (+ the
// child's own gift, ± KID_TALENT, for Learning), and by up to ± KID_GROW_NOISE points a month (a bit of chance)
const KID_GROW_START = { learn: 50, well: 60 };   // a newborn's (an old save's child starts there too)
const KID_GROW_BASE = { learn: 45, well: 50 };
const KID_GROW_BOND = { learn: 0.25, well: 0.5 };
const KID_GROW_RATE = 0.004;               // a day: the share of the way to the target (≈ 250 days to most of it)
const KID_GROW_NOISE = 3;                  // ± points a month
const KID_TALENT = 8;                      // ± Learning: the child's own gift, fixed at birth
const KID_CODING_FAMILY_H = 3;             // "Coding with you" needs this many family hours a week for its full effect
const KID_CODING_BOND = 0.02;              // and adds this to the child's bond a day
const KID_LINES = ['kids', 'kindergarten', 'nanny', 'school', 'tutor', 'hobbies', 'kid-help'];   // the kids' money lines (the year's sum)
// leaving home at KID_LEAVES_AGE (the card *Off to university*): the parents' help, as the hero's parents helped
// (spec/university.md › Money, mirrored) — a used small car (data/cars.js), every month for KID_STUDY_YEARS, or once
const KID_STUDY_HELP_KR = 3500;            // a month, 2010 money
const KID_STUDY_YEARS = 4;
const KID_GIFT_KR = 25000;                 // the one-time gift, 2010 money
// friends (spec/life.md › Friends): a named friend's bond a week + hours with friends a week × FRIEND_BOND_H − decay
const FRIEND_BOND_H = 0.25;
const FRIEND_BOND_DECAY = 1.2;
const FRIEND_NAMES = ['Dana', 'Omar', 'Lina', 'Jonas', 'Sara', 'Erik', 'Maja', 'Ali'];
const FRIEND_NEW_BOND = 30;
const MAX_BIRTHDAY = { m: 3, d: 12 };      // Max's birthday
// the pet: adopting from the 🏠 tab (2010 money; the card's adoption has its own price), the vet a month, a day's mods
const PET_ADOPT_KR = 1500;
const PET_VET_KR = 250;
const PET_DAY = { mood: 0.15, calm: 0.1 };
// "never lost" (spec/life.md › Never lost): a meter below NEVER_LOST_BELOW brings its help card, each at most every
// NEVER_LOST_COOLDOWN days
const NEVER_LOST_BELOW = 20;
const NEVER_LOST_COOLDOWN = 45;

// illness and burnout (spec/life.md › Illness and burnout)
// the illnesses (fx.illness ids): days [min, max], Energy an awake hour, Mood a day; an adult's cold is rolled by the
// sim with its chance a day by the season (× the factors below); the flu and COVID come as the content's cards
const ILLNESS = {
  cold:  { days: [3, 7], energyH: -0.6, moodDay: -1, chance: { winter: 0.007, spring: 0.004, summer: 0.0015, autumn: 0.005 } },
  flu:   { days: [6, 9], energyH: -1.2, moodDay: -2 },
  covid: { days: [7, 14], energyH: -1, moodDay: -2 }
};
const ILLNESS_CARE_X = { doctor: 0.6, rest: 0.8, push: 1.3 };   // the illness' days × this by how it is treated
const ILLNESS_HEALTH = [60, 40];           // the chance × (1 + (60 − Health) / 40) below Health 60
const ILLNESS_REST_LOW = 50;               // and × (1 + (50 − Rest) / 50) below Rest 50
const ILLNESS_KIDS_X = 0.6;                // + this × each child at kindergarten
const ILLNESS_PARTNER_X = 0.85;            // a partner living with you helps: the days × this
const ILLNESS_FOCUS = -0.15;               // Focus while ill
const BACK_PAIN_FOCUS = -0.08;             // Focus while the back hurts; physio ends it in PHYSIO_DAYS, ignoring in BACK_PAIN_IGNORE_DAYS
const PHYSIO_DAYS = 21;
const BACK_PAIN_IGNORE_DAYS = 45;
const EYES_AGE = 42;                       // tired eyes pass by themselves (Back & Eyes ≥ 60) only before this age
const EYES_FOCUS = -0.06;                  // Focus with tired eyes (evenings) until glasses or the breaks
const EYES_BREAKS_DAY = { back: 0.2 };     // the 20-20-20 breaks a day
// burnout risk 0..100 a day: + RISE_ALL when Calm, Rest and Mood are all below BURNOUT_LOW, + RISE_TWO with two,
// + OVERTIME × the day's hours of overtime; − FALL otherwise; × LESSON_X while the lesson lasts; at 100 the card
const BURNOUT_LOW = 35;
const BURNOUT_RISE_ALL = 3;
const BURNOUT_RISE_TWO = 1;
const BURNOUT_OVERTIME = 0.52;             // (session 6: 0.6 → 0.52 and the lesson 2 years at × 0.3: three hours of
const BURNOUT_FALL = 1;                    // overtime every weekday burn out 1–3 times in a career, not 12; a knife's edge:
                                           // 0.5 gives none, 0.55 six — docs/balance/README.md)
const BURNOUT_LESSON_X = 0.3;
const BURNOUT_LESSON_DAYS = 730;
const BURNOUT_PHASES = [[25, 'fine'], [50, 'warning'], [80, 'hot'], [100, 'edge']];   // below → the phase; 100: 'burnout'
const BURNOUT_AFTER = 30;                  // the risk right after the burnout card
const BURNOUT_SPARK = -15;                 // Spark falls after a burnout

// the autopilot's gentle nudges: a meter falling at least NUDGE_FALL a week for NUDGE_WEEKS weeks in a row
const NUDGE_FALL = 1;
const NUDGE_WEEKS = 3;
const NUDGE_STEP_H = 0.5;

// when a warning is ignored (spec/life.md › When a warning is ignored; session 8, sim/neglect.js, data/neglect.js): an
// area's meter below its NEGLECT_LOW is *low*; every NEGLECT_HINT_WEEKS weeks low is a hint (a Life feed line), and so is
// a nudge of its meter closed with ✕ and a card's answer that puts it off (*Hope it passes*); after the level's `hints`
// the warning card comes; still low `weeks` weeks after a warning, the next warning (love has two) or the consequence.
// A fix (a warning's cheap answer, or an old card's: physio, glasses, the doctor's advice…) starts the hints again after
// NEGLECT_GRACE_DAYS (the warnings given stay counted: a fix that does not lift the meter leads on); above NEGLECT_LOW + NEGLECT_RECOVER for NEGLECT_RECOVER_WEEKS weeks the steps reset; after a
// consequence the area rests NEGLECT_COOLDOWN_DAYS. `size` scales the consequences' money and their weeks.
const NEGLECT_LOW = { back: 30, health: 30, rest: 25, mind: 25, spark: 20, friends: 20, love: 30, kids: 30 };
const NEGLECT_RECOVER = 12;
const NEGLECT_RECOVER_WEEKS = 3;
const NEGLECT_HINT_WEEKS = 2;
const NEGLECT_LEVELS = {
  easy:   { hints: 4, weeks: 8, size: 0.6 },
  medium: { hints: 3, weeks: 6, size: 1 },
  hard:   { hints: 2, weeks: 4, size: 1.3 }
};
const NEGLECT_GRACE_DAYS = 28;
const NEGLECT_COOLDOWN_DAYS = 730;         // × the area's consequences so far (two years, four, six…), at most × MAX
                                           // (session 8 · group 7: 365 brought a back left low 8–9 times in a life)
const NEGLECT_COOLDOWN_MAX = 4;
const NEGLECT_EYES_AGE = 35;               // Back & Eyes: from this age (or with tired eyes) the eyes' story, else the back's
// the cheap fixes: a daily habit for its days (meter points a day), a half hour moved in the day plan
const NEGLECT_HABIT_DAYS = 56;
const NEGLECT_HABITS = {
  'back:exercises': { back: 0.3 }, 'back:physio': { back: 0.35 }, 'health:walk': { fitness: 0.12, health: 0.05 },
  'love:counselling': { love: 0.25 }
};
const NEGLECT_PLAN_H = 0.5;                // a fix that changes the day plan moves this much from Hobby & rest (else the
                                           // biggest of study, side project, friends)
// the consequences, 2010 money (× the price index × the level's size) and their weeks (× the size)
const NEGLECT_KR = { laser: 16000, eyeCourse: 2400, backOp: 30000, physioCourse: 3200, hospital: 2500,
  trainer: 8500,                           // (the hospital and three months of a personal trainer)
  course: 3000, club: 1500, counselling: 4800, counsellor: 4000, familyWeekend: 3000 };
const NEGLECT_COURSE = { weeks: 8, hWeek: 2, focus: -0.05, day: { back: 0.35 } };   // weeks of eye exercises or physio
const NEGLECT_OP_FOCUS = { laser: [14, -0.1], backOp: [28, -0.1] };   // an operation: [days, Focus] until healed
const NEGLECT_OP_BACK = { laser: 20, backOp: 25 };   // Back & Eyes once healed
const NEGLECT_KEEP_DAY = { back: 0.2 };    // after a course or an operation the hero keeps the exercises: a day, for good,
const NEGLECT_KEEP_MAX = { back: 0.6 };    // this much more after each one, up to this (session 8 · group 7)
const NEGLECT_DOCTOR_PLAN = { weekday: 1, weekend: 1.5, weeks: 12 };   // the doctor's plan: sport at least this a day
const NEGLECT_DRIFT = { weeks: 10, gain: 0.5, bond: 0.6 };   // friends drift away: their gains × gain for the weeks, bonds × bond
const NEGLECT_APART = { weeks: 6, cap: 35, back: 45, familyH: 10 };   // a time apart: weeks, Love's cap, Love when back,
                                           // family hours a week that bring the return a week closer
const NEGLECT_KID = { well: -8, weeks: 12, wellDay: 0.12 };   // a child withdraws: Wellbeing at once, the counsellor's weeks
                                           // and their Wellbeing a day
const NEGLECT_SPARK_PERF = -10;            // a rut: the job's performance



// ── pc: the PC building UI · owner: session 4 · track C (ui/assembly.js) ──────────────────────────────────────
const PC_BUILD_XP = { build: 120, upgrade: 40 };     // Hardware XP when a new build / an upgrade starts
const PC_BUILD_MOOD = { build: 6, upgrade: 3 };      // Mood points: the pride of a working PC
const PC_PASTE_FULL_S = 1.0;                         // seconds of holding the thermal paste's tube for a full (too much) dot



// ── goals and the Gallery · owner: session 5 · track A ───────────────────────────────────────────────────────

// the wheel of life (sim/goals.js wheelOf): eight sectors 0..10 from the state
const WHEEL_STAGE = { dating: 0.75, together: 0.85, living: 0.9, engaged: 0.95, married: 1 };   // Love & Family × the partner's stage
const WHEEL_SINGLE = 2.5;                  // Love & Family without a partner or kids (the parents, the old friends)
const WHEEL_PET = 1;                       // + a pet at home
const WHEEL_KIDS_SHARE = 0.4;              // with a partner and kids: the kids' bonds' share of Love & Family
const WHEEL_MONEY_MONTHS = 6;              // Money: SAFE × (1 − e^(−months of spending saved ÷ this)) — the cushion…
const WHEEL_MONEY_SAFE = 5;                // …+ (10 − SAFE) × the financial freedom (the savings × FREEDOM_RATE ÷ a year's
                                           // spending) ÷ FREEDOM_FULL, up to 1: a cushion alone is half the sector, the rest
const WHEEL_FREEDOM_FULL = 2;              // is how near the savings come to paying for the life twice over (session 6: the
                                           // cushion alone gave 10 to every policy from 25 on)
const WHEEL_TIGHT = 0.6;                   // Money × this while "Money is tight"
const WHEEL_CLOSE_BOND = 60;               // a friend this close adds to Friends
const WHEEL_CLOSE_EACH = 0.5;              // … this much each, at most WHEEL_CLOSE_MAX
const WHEEL_CLOSE_MAX = 2;
const WHEEL_STUDY_WEEK = 10;               // Growth: hours of learning and side projects a week that count as 10
const BALANCE_SPIKE_K = 0.5;               // Life Balance = 100 × √(area share) × (1 − this × the sectors' spread); round beats spiky
// the job title's step for the metric `title-rank` (data/goals.js: Lead by 35 = 5)
const TITLE_RANK = { intern: 1, junior: 2, middle: 3, senior: 4, lead: 5, architect: 5, staff: 5, manager: 5, head: 6, cto: 7,
  freelancer: 3, teacher: 4, founder: 5 };
// the hero's own path from 2028 (metric `path-step` 1..3): the title's step on its ladder
const PATH_STEP = { senior: 1, lead: 1, teacher: 1, freelancer: 1, founder: 1, architect: 2, manager: 2, head: 2, staff: 3, cto: 3 };
const PATH_TEACHER_YEARS = [3, 6];         // a teacher's step 2 and 3 after these years of teaching
const PATH_FREELANCE_REP = [50, 80];       // a freelancer's step 2 and 3 at this reputation
const PATH_FOUNDER_USERS = [1000, 5000];   // a founder's step 2 and 3 at these app users (SIDE_APP.cap bounds them)
// dreams' and goals' metrics
const DREAM_DOWN_SHARE = 0.15;             // home-owned without sim/home.js's quote: the down payment's share of the price
const MARATHON_KMH = 9;                    // marathon-km: km an hour of running at Fitness MARATHON_FIT
const MARATHON_FIT = 60;
const MARATHON_LONG_SHARE = 0.6;           // the longest run ≈ this share of a week's running km
const SPORT_MONTH_H = 8.5;                 // a month counts for sport-months with this many hours of one sport (≈ 2 h a week)
const KEEP_70 = 70;                        // kids-70-months / friends-70-months
const GREEN_MIN = 70;                      // green-weeks: every meter at least this …
const GREEN_DAYS = 7;                      // … this many days in a row
const NIGHT_GOOD_H = 8;                    // nights-8h: a night of at least this many hours
const FREEDOM_RATE = 0.04;                 // freedom: the savings × this a year against a year's spending
const CUSHION_AVG_MONTHS = 3;              // cushion-months: the spending averaged over this many closed months
const LOCKDOWN = ['2020-03', '2021-06'];   // fitness-lockdown's window (inclusive months)
const MENTEE_CARDS = { 'junior-asks-mentor:yes': 1, 'teach-course:teach': 2, 'teach-course:guest': 1 };   // answers that teach people
const FRIEND_BDAY_SKIP = ['skip'];         // a friend's birthday card (its id has "birthday") answered so breaks friend-birthdays
const OWN_BDAY_CARDS = ['dorm-birthday', 'fiftieth-party'];   // birthday cards that are the hero's own
// the year's facts (sim/yearlog.js closeYear): weights choose the three highlights and the year's photo
const FACT_WEIGHT = { start: 8, stipend: 3, graduation: 9, job: 7, firstJob: 9, promotion: 7, jobLost: 5, move: 6, partner: 6,
  married: 9, kid: 10, pet: 6, pc: 6, burnout: 5, talk: 6, conference: 4, marathon: 7, app: 6, abroad: 7, dream: 10, goal: 4,
  chapter: 5, achieve: 3, mortgage: 6, fifty: 10, skill: 2, saved: 2, hours: 1, kidLeft: 8 };
const YEAR_FACTS_MAX = 16;                 // facts kept a year (the lightest dropped first)
const YEAR_HIGHLIGHTS = 3;                 // the birthday report's highlights
// the life's title at 50 (Goals.lifeTitle): the style from the wheel, the noun from the career
const TITLE_BALANCED = { cv: 0.22, min: 4.5 };   // "Balanced": the sectors' spread at most cv and the lowest at least min
const TITLE_WORKAHOLIC_H = 2600;           // "Workaholic": hours of work a year (the adult years' mean) …
const TITLE_WORKAHOLIC_GAP = 3;            // … or 90 % of them and Career above the mean of Love & Family, Friends and Mind by this
const TITLE_REF = { money: 9.5, health: 6.5, mind: 6.5, love: 5, friends: 5, growth: 7, home: 5 };   // a typical life's wheel: the style is the sector most above it
const TITLE_ADULT_AGE = 23;                // the wheels averaged for the title: from this age on
// the Life Gallery (sim/gallery.js; spec/saves.md › The Life Gallery)
const GALLERY_MAX_LIVES = 30;              // lives kept; the 31st asks which one to remove
const GALLERY_ENTRY_MAX = 10240;           // an entry's budget in characters of JSON (≈ 10 KB)
const GALLERY_SAVE_AGE = 30;               // Save to Gallery (unfinished) from this age
const GALLERY_GONE_MAX = 200;              // the deleted lives' ids remembered, so a cloud merge never brings them back



// ── scene timing · owner: session 1 · track B, session 2 · track C ───────────────────────────────────────────

const SCENE_FPS_ACTIVE = 30;               // scene redraws a second while something moves (a walk, rain, snow, a pop-up, a swipe)
const SCENE_FPS_IDLE = 10;                 // … when only the idle animation runs (breathing, blinks, typing): the phone's battery
const SCENE_FPS_CALM = 4;                  // … when calm (paused, the start screen): the rain and the breathing slow down
const SCENE_POSE_TWEEN_S = 0.45;           // real seconds a pose takes to blend into the next
const SCENE_WALK_MPS = 1.2;                // the hero walks between spots at this many metres a real second
const SCENE_POP_S = 1.8;                   // real seconds an effect's icon floats over the hero
const SCENE_POPS_MAX = 4;                  // pop-ups shown at once (the oldest goes first)
const SCENE_PAN_RETURN_S = 8;              // portrait: after a swipe the room drifts back to the hero after this still time
const HERO_BREATH_S = 3.8;                 // one breath of the idle puppet, seconds
const HERO_BLINK_S = 4.3;                  // seconds between blinks
const SCENE_WALK_SPEEDUP = [1, 1, 2, 4];    // the walk's pace × by the game speed (⏸ ▶ ▶▶ ▶▶▶); at ▶▶▶ the hero is simply there
const SCENE_DOOR_FADE_S = 0.35;            // real seconds the hero takes to fade out at the door (and in when back)
const SCENE_VIGNETTE_FADE_S = 0.35;        // real seconds the picture of the place takes to appear over the home
const SCENE_LIGHT_STEP_H = 1 / 30;         // the light map is rebuilt when the game clock moves this many hours (2 min)
const SCENE_FIT_MIN_SCALE = 28;            // landscape: the home is fitted into the free area, never smaller than this (px per
                                           // metre) — then it pans at that size
const SCENE_MIN_SCALE_PORTRAIT = 100;      // portrait (a phone): the dorm fits about this, the flat pans after the hero



// ── ui · owner: session 2 · track D ──────────────────────────────────────────────────────────────────────────

const FRAME_CALM_MS = 120;                 // game.js: the loop wakes this often (real ms) while paused or on the start screen
const FX_BIG = 8;                          // a card's meter effect this big or bigger (points) shows ▲▲ / ▼▼, smaller ▲ / ▼
const ARROW_WEEK_MIN = 0.5;                // a meter's weekly change below this (points a week) shows "–"
const ARROW_WEEK_BIG = 5;                  // … this big or bigger shows ▲▲ / ▼▼ (the HUD, the routine's preview)
const METER_BANDS = [70, 40, 20];          // the meters' colour bands: ≥ 70 / 40–69 / 20–39 / below 20
const CHANCE_LIKELY = 0.7;                 // a chance ≥ this is "likely"
const CHANCE_MAYBE = 0.35;                 // … ≥ this "maybe", below it "a long shot"
const FEED_LINES = 3;                      // the Life feed's lines under the scene
const BANNER_MS = 3500;                    // how long a banner stays (real ms)
const BUBBLE_HOVER_MS = 400;               // a mouse resting on a term this long opens its bubble
const AUTO_BUBBLE_DELAY_MS = 350;          // a new word's bubble opens by itself this long after its card or tab
const HUD_REFRESH_MS = 120;                // the HUD's numbers are rebuilt at most this often (real ms)
const TAB_REFRESH_MS = 250;                // an open tab's refresh() runs this often
const CARD_ARM_MS = 350;                   // a card that just came ignores taps this long: a tap meant for what was
                                           // under the finger (the tab bar on a phone) never answers it unseen
const ROUTINE_MAX_H = 16;                  // the most hours one activity can take in a day (the slider's step and the
                                           // order hours are taken in are the sim's ROUTINE_STEP_H, ROUTINE_TAKE_ORDER)
const MOVE_MONEY_STEPS = [1000, 10000, 100000];   // 💰 Move money: what one tap moves; a bigger step's buttons show when the
                                           // account it comes from has at least that much
const MOVE_MONEY_SHOWN = 2;                // … and only the biggest this many steps show (rich: 10 000 and 100 000)
const MORTGAGE_REPAY_STEPS = [10000, 100000, 1000000];   // 💰 the mortgage paid back early: one tap from the account, the
                                           // bigger steps once the account has them, the biggest MOVE_MONEY_SHOWN shown
const FUND_CHART_MONTHS = 12;              // 💰 the index fund's chart: the market's effect, month by month
const MONEY_CHART_MONTHS = 12;             // 💰 the chart's months
const NAME_MAX = 16;                       // the hero's name on the start screen: at most this many characters



// ── sound · owner: session 5 · track D ───────────────────────────────────────────────────────────────────────

// Every sound goes through one master gain (core/audio.js, AGENTS.md › Sound); the numbers below are the mix, the
// effects' loudness, the lo-fi loop's moods and how often ui/sounds.js lets a sound repeat.
const SOUND_SFX_VOL = 0.8;                 // the effects' bus under the master (0..1)
const SOUND_MUSIC_VOL = 0.32;              // the music's bus under the master while Music is on (0..1)
const SOUND_MUSIC_FADE_S = 0.4;            // Music On / Off fades this long (Sound On / Off is instant)
// each effect's own loudness (its recipe peaks near 1 before this): soft, the music must stay audible under it
const SOUND_VOL = {
  key: 0.22, typing: 0.2, ping: 0.32, coinsIn: 0.3, coinsOut: 0.26, coffee: 0.34, purr: 0.4, meow: 0.26,
  levelUp: 0.3, chime: 0.26, birthday: 0.3, door: 0.34, steps: 0.24, post: 0.16, fan: 0.3, boot: 0.3,
  snap: 0.3, shutter: 0.3, bonk: 0.34, cork: 0.3, tick: 0.18
};
// the POST beeps, exactly the codes the assembly's text names (ui/assembly.js › beeps): s = short, l = long;
// BOOT is one short beep and then "No boot device"; a light not listed is silence
const SOUND_POST_CODES = { ok: 's', CPU: 'sssss', DRAM: 'sss', VGA: 'lsss', BOOT: 's' };
const SOUND_POST_BEEP_S = { s: 0.13, l: 0.55, gap: 0.16, hz: 880 };   // a beep's length, the pause, the pitch
const SOUND_POST_AFTER_FAN_S = 0.9;        // the boot: the fans spin up, then the board beeps

// the lo-fi loop: 4/4 in eighths with swing, a phrase of bars on one progression, the key by the chapter
const SOUND_MUSIC_AHEAD_S = 0.3;           // notes are scheduled this far ahead of the audio clock
const SOUND_MUSIC_TICK_MS = 100;           // the scheduler's timer (the lookahead loop)
const SOUND_MUSIC_SWING = 0.6;             // the off-beat eighth falls at this share of the beat (0.5 straight)
const SOUND_MUSIC_PHRASE_BARS = 4;         // a progression runs this many bars; a new one may come after it
const SOUND_MUSIC_ROOT_MIDI = 48;          // C3: the key offsets below are semitones from it
const SOUND_MUSIC_CHAPTER_KEYS = [0, 5, 3, 0, -2, 2, -4, 1];   // by S.chapter (1..7): F, Eb, C, Bb, D, Ab, Db
const SOUND_MUSIC_START_HOUR = 22;         // the start screen's loop: a desk at night
// the moods by the hour of the day: tempo, the drums' level, the hats' density, the chords' low-pass (Hz), how
// often a melody note comes (per eighth), how often a bar drops the drums
const SOUND_MUSIC_MOODS = {
  night:   { from: 22, to: 6,  bpm: 66, drums: 0.45, hats: 0.45, cutoff: 1100, melody: 0.06, drop: 0.2 },
  morning: { from: 6,  to: 11, bpm: 76, drums: 0.8,  hats: 0.8,  cutoff: 1900, melody: 0.14, drop: 0.08 },
  day:     { from: 11, to: 18, bpm: 84, drums: 1,    hats: 1,    cutoff: 2600, melody: 0.18, drop: 0.06 },
  evening: { from: 18, to: 22, bpm: 74, drums: 0.7,  hats: 0.7,  cutoff: 1600, melody: 0.12, drop: 0.12 }
};
const SOUND_MUSIC_TEMPO_DRIFT = 3;         // ± bpm a phrase may drift, seeded
// the progressions: [chord root in semitones from the key, quality]; `calm` ones are preferred at night
const SOUND_MUSIC_CHORDS = {
  M9: [4, 7, 11, 14], m9: [3, 7, 10, 14], d13: [4, 10, 14, 21], m7: [3, 7, 10], M7: [4, 7, 11], m11: [3, 10, 14, 17], s69: [4, 9, 14]
};
const SOUND_MUSIC_PROGRESSIONS = [
  { chords: [[2, 'm9'], [7, 'd13'], [0, 'M9'], [9, 'm9']] },
  { chords: [[0, 'M9'], [9, 'm9'], [5, 'M9'], [4, 'm7']] },
  { chords: [[5, 'M9'], [4, 'm7'], [2, 'm9'], [0, 'M9']] },
  { chords: [[9, 'm9'], [5, 'M9'], [0, 's69'], [7, 'd13']] },
  { chords: [[0, 'M9'], [0, 'M9'], [5, 'M9'], [5, 'M9']], calm: true },
  { chords: [[9, 'm11'], [9, 'm11'], [2, 'm9'], [2, 'm9']], calm: true }
];
const SOUND_MUSIC_KICKS = ['x....x..', 'x..x..x.', 'x....xx.', 'x.....x.'];   // the kick's eighths in a bar
const SOUND_MUSIC_HAT_VEL = [1, 0.45, 0.8, 0.45, 1, 0.45, 0.8, 0.55];         // the hats' accents in a bar
const SOUND_MUSIC_RESTRIKE = 0.35;         // the chance a chord is struck again, softly, on the bar's 7th eighth
const SOUND_MUSIC_PENTA = [0, 2, 4, 7, 9]; // the melody's scale (major pentatonic of the key), octave 5
const SOUND_CRACKLE_VOL = 0.5;             // the vinyl crackle under the music (in the music's bus)
const SOUND_CRACKLE_S = 3;                 // the crackle's loop length (s)

// ui/sounds.js: a sound comes again only after its gap (real ms); at ▶▶▶ and ⏭ the gaps grow and the ambient sounds
// (keys, steps, the door, coffee, the cat) stop, so a fast run never spams
const SOUND_GAP_MS = {
  typing: 2500, ping: 350, coinsIn: 900, coinsOut: 600, coffee: 20000, purr: 25000, meow: 30000, levelUp: 700,
  chime: 3000, birthday: 6000, door: 2500, steps: 2500, boot: 1500, post: 1500, fan: 1500, snap: 80, shutter: 400,
  bonk: 800, cork: 3000, tick: 60
};
const SOUND_GAP_DEFAULT_MS = 300;          // an effect not listed above
const SOUND_FAST_GAP_X = 4;                // at ▶▶▶ / ⏭ every gap is this many times longer
const SOUND_FAST_DROP = ['typing', 'steps', 'door', 'coffee', 'purr', 'meow', 'coinsOut', 'tick'];
const SOUND_MAX_PER_S = 6;                 // at most this many effects in any second (real time)
const SOUND_COFFEE_HOURS = [6, 10];        // a morning start at the desk or at work (hour of day, from..to) pours a coffee
const SOUND_PURR_CHANCE = 0.35;            // resting at home with the cat: the chance it purrs
const SOUND_MEOW_DAY_CHANCE = 0.04;        // a day with a cat: the chance of a meow

// ── saves · owner: session 5 · track B (saves hardened; LOCK_* and WHILE_AWAY_MAX_DAYS are in `time`) ────────────

const SAVE_SQUEEZE_STEPS = 6;              // a full device: at most this many steps of making room before a write gives up
const SAVE_LOG_KEEP_YEARS = 3;             // making room: the newest years of the log keep every month, older ones fewer
const SAVE_BUDGET_STATE = 150 * 1024;      // the running life's state, characters (spec/saves.md › Size)
const SAVE_BUDGET_LOG = 200 * 1024;        // the past years' log, characters
const SAVE_BUDGET_ALL = 1024 * 1024;       // every devLife.* key together, characters
const WHILE_AWAY_MIN_SECONDS = 120;        // real seconds away before "Life goes on while I'm away" runs (a reload never does)
const WHILE_AWAY_SPEED = 1;                // the time away runs as at this speed (DAY_SECONDS) at the player's pace, up to WHILE_AWAY_MAX_DAYS
const WHILE_AWAY_HOURS_A_CALL = 24;        // game hours one Save.awayStep runs (game.js calls it for SKIP_FRAME_MS a frame)
const WHILE_AWAY_METER_MIN = 2;            // the summary card shows a meter that moved at least this much
const WHILE_AWAY_FEED_LINES = 6;           // the summary card shows this many of the Life feed's newest lines
