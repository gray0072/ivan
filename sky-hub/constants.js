'use strict';

// Sky Hub — every gameplay tuning value, in marked sections, plus the small enums every file shares (terrain kinds,
// tile layers). Loaded first (spec/contracts.md § 4); read by data/, core/, sim/, render/, ui/ and the Node tools.
// Prices of the buildings and the terminals are in data/buildings.js and data/terminals.js, the countries' and the
// sites' numbers in data/countries.js and data/sites.js.

const MIO = 1e6;                // one "M" of money: prices are whole money units, written as 90 * MIO

// ── map ──
const TILE_M = 50;              // metres per tile
const TILE_HW = 32;             // half the width of a tile's diamond at zoom 1, px (contracts § 2)
const TILE_HH = 16;             // half its height (2:1 isometric)
// terrain kinds (game.terrain): what a tile is before anything is built on it
const T_GRASS = 0, T_FIELD = 1, T_FOREST = 2, T_WATER = 3, T_SHORE = 4, T_HILL = 5, T_MOUNTAIN = 6, T_TOWN = 7, T_ROCK = 8;
const TERRAIN_NAMES = ['Grass', 'Field', 'Forest', 'Water', 'Shore', 'Hills', 'Mountains', 'Town', 'Lava rock'];
// tile layers (game.layer): the paved or fenced things that take a whole tile; the highway comes with the map
const L_NONE = 0, L_TAXIWAY = 1, L_APRON = 2, L_ROAD = 3, L_FENCE = 4, L_HIGHWAY = 5;
const LAYER_NAMES = ['', 'taxiway', 'apron', 'road', 'fence', 'highway'];
const MAP_MARGIN = 2;           // tiles the start plot keeps from the map's edge
const PLOT_EXT = 10;            // tiles beyond each end of the start plot kept free for a 2 500 m runway (not on an island or in a valley)
const PLOT_TOWN_GAP = 3;        // tiles at least between the start plot and the nearest house
const HIGHWAY_TURN_COST = 6;    // the highway's path finder: a turn costs as much as this many plain tiles (fewer, longer straights)
const HIGHWAY_COST = { grass: 1, forest: 2, water: 12, hill: 6, mountain: 30, town: 1 };   // per tile, for the path finder

// ── time ──
const SPEEDS = [0, 0.5, 1, 2, 4];     // ⏸ ½ 1 2 4
const SPEED_DEFAULT = 2;        // index into SPEEDS: 1×
const DAY_START = 5 * 60;       // the played day starts at 05:00 (minutes)
const DAY_END = 23 * 60 + 30;   // and ends at 23:30; then the night counts the rest of the month
const HOUR_SECONDS = { busy: 60, idle: 4, empty: 1 };   // real seconds per game hour at 1× by pace (sim/pace.js): tasks in the tray / flights but nothing to do / no flights left
const NIGHT_SECONDS = 2.5;      // real seconds the night lasts at 1× (the renderer darkens the map meanwhile)
const START_MONTH = 2;          // the game starts in March (0 = January) of year 1
const MONTHS_PER_YEAR = 12;
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ── money ──
const WAGE_MONTH = 45000;       // what one member of staff costs a month with all taxes, × the country's wage level
const DEMOLISH_REFUND = 0.1;    // share of a building's price given back when it is demolished
const MOVE_SHARE = 0;           // moving a building (the card's Move) costs this share of its value: 0 = free (no clearing fee at the new place either; only a new embankment over water is paid)
const MOVE_BUSY_STATES = ['approach', 'hold', 'taxiIn', 'turn', 'push', 'holdShort', 'takeoff'];   // flight states (sim/flights.js) that mean an aircraft is about: a runway or a terminal cannot be picked up meanwhile (a stand: only while its own aircraft is on it)
// round 2 · T2: the refit of a MEDIUM or LARGE terminal (its card, upgrade 'refit'): no land, the capacity (passengers an hour, desks) × (1 + REFIT_K a level)
// for REFIT_PRICE of the terminal's own price a level, up to REFIT_MAX levels, from rank REFIT_RANK — the cash sink of a terminal that cannot grow any more
// (a large one) or must wait for the rank of its next size
const REFIT_RANK = 4;
const REFIT_K = 0.2, REFIT_MAX = 2, REFIT_PRICE = 0.3;
const RES_ROWS = 3;             // (2026-12-20) rows of apron reserve just outside a terminal's airside edge: only the apron, taxiways and stands go there (sim/terminal.js)
const EXPAND_EXTRA = 0.2;       // growing a terminal (or lengthening a runway) costs the price difference + this share of it
const FOREST_CLEAR_PRICE = 0.2 * MIO;   // per forest tile cleared (by building on it or by the bulldozer)
const ROCK_CLEAR_PRICE = 0.1 * MIO;     // per lava-rock tile levelled under a building
// round 2 · T2: land reclamation (the build bar's Reclaim tool, rank RECLAIM_RANK): per water tile within RECLAIM_REACH tiles of the airport's dry
// land it turns into solid ground you can build on (the sea of an island or a coast, a valley's river) — a costly cash sink where the land is the limit
const RECLAIM_PRICE = 14 * MIO;
const RECLAIM_RANK = 3;
const RECLAIM_REACH = 4;
const FILL_PRICE = 6 * MIO;     // the embankment: per water tile filled under a runway, a taxiway, an apron or a road
// round 6 · group 7: the Level hills tool (the Other tab, rank HILLS_RANK): a hill tile (not a mountain) becomes flat ground you own, for HILLS_PRICE × the price level;
// a tile in the middle of a ridge costs up to HILLS_DEEP_K more (the share of its 8 neighbours that are hills or mountains: the hills have one height in the map, depth stands for it).
// Water beside a runway (within RUNWAY_STRIP of it) is not allowed: the runway's one-click purchase reclaims it at RECLAIM_PRICE (from rank RECLAIM_RANK, any distance from the land)
const HILLS_PRICE = 4 * MIO;
const HILLS_DEEP_K = 1;
const HILLS_RANK = 2;
const BULLDOZE_PRICE = 0.05 * MIO;      // per tile the bulldozer clears of a paved layer or a fence
const LAND_WATER_SHARE = 0.5;   // a water tile costs this share of the site's land price
const HOUSE_BUY_MUL = 4;        // a house tile costs this × the land price × (0.5 + its density) (round 7 · К: any house, under the noise or not)
const HOUSES_YES_PTS = 3;       // (round 7 · К) Buy houses' panel says "Yes" from this many Neighbours points the noise over houses takes
const LAYER_UPKEEP = 0.03;      // upkeep of a paved tile (taxiway, apron, road, fence): share of its price a year
const FINANCE_HISTORY = 120;    // months of books kept
const CHEAT_MONEY = 100 * MIO;  // Shift+M

// ── building ──
const RUNWAY_LENGTHS = [1800, 2500, 3300];        // m, the three runway tools
const RUNWAY_TILES = { 1800: 36, 2500: 50, 3300: 66 };   // tiles of 50 m
const RUNWAY_STRIP = 2;         // tiles on each side of a runway kept free: nothing but taxiways and aprons, owned land
const APPROACH_LEN = 15;        // tiles beyond each runway end where nothing tall may stand
const APPROACH_HALF = 2;        // the approach zone is 2 · 2 + 1 = 5 tiles wide
const RUNWAYS_MAX = 4;
// a road tunnel (the Roads tab): two ends (portals) on the map and 1..TUNNEL_LEN_MAX tiles under the ground between them, free for
// anything (a taxiway, an apron, a runway, a building); its price is BUILDINGS.tunnel.price for one tile under the ground and
// TUNNEL_TILE_PRICE for each further one; made longer later, it costs the difference; made shorter, nothing comes back
const TUNNEL_LEN_MAX = 8;       // tiles under the ground at most: a runway and both safety strips (2 · RUNWAY_STRIP + 1) and a taxiway each side
const TUNNEL_TILE_PRICE = 2 * MIO;      // each tile under the ground after the first
const RUNWAY_COUNT_RANK = [1, 4, 5, 6];   // the rank that opens the first, the second, the third and the fourth runway (session 4 · A2: the
                                       // third at rank 5, was 6 — Arlanda and Helsinki-Vantaa fly three at ≈ 20–27 M a year; round 2 · T2:
                                       // the fourth at rank 6 — the post-finale growth, Heathrow-style busy hubs have four)
const RUNWAY2_RANK_TIGHT = 3;   // round 2 · T2: on a tight site (data/sites.js `tight`: the island, the valley; `early2`: Iceland's peninsula) the SECOND runway opens
                                // already at this rank — one runway there carries 4–10 M a year, too little for rank 4 (runwayCountRank)
const FIRE_CATEGORY_BASE = 6;   // a fire station's category with no extra trucks; each truck +1 (up to 10)
const FIRE_COVER = 40;          // session 4 · A2: tiles (2 km) a fire station's trucks reach in the 3 minutes ICAO allows, from its footprint (fireCover)
const NOISE_APPROACH = 24;      // tiles the noise footprint reaches beyond each end of a 1 800 m runway (× length / 1 800)
const NOISE_HALF_NEAR = 2;      // its half width at the runway's end, tiles
const NOISE_HALF_FAR = 6;       // … at its far end
const NOISE_SIDE = 3;           // tiles of noise beside the runway itself
const NOISE_FAR_LEVEL = 0.3;    // the noise level (0..1) at the far end of the footprint; 1 at the runway
const CROSSWIND_AXIS_GAP = 0.03;// playtest A35: two axes closed within this share of the time of each other count as alike (the warning then speaks of a second runway, not of "the other axis: 13 %")
const CROSSWIND_WARN = 0.10;   // a runway axis closed by a crosswind this share of the time (sim/placement.js crosswindClosed: 5–15 % across the maps, a quarter of the axes pass 10 %) gets a warning
const CROSSWIND_GAIN = 0.02;   // final playtest · 6: a second runway's ghost on the other axis below CROSSWIND_WARN still says what the two axes make when they cut the closing by this share of the time

// ── difficulty ── (SPEC.md › Difficulty; budget is × the country's price level, so a country starts as hard as another; 2026-12-20: Hard 225 → 230 M,
// the minimal airport 228 → 233 M with the taxiway along the apron reserve to the fire station: the same few M short, the same small start loan)
const DIFFICULTY = {
  easy:   { budget: 450 * MIO, loanMul: 1.5,  demand: 1.1, patience: 1.5, trouble: 0.6, weather: 0.7, taskTime: 1.5,  debtMonths: 6, autoSlow: true,  loanYears: 8 },
  medium: { budget: 300 * MIO, loanMul: 1,    demand: 1,   patience: 1,   trouble: 1,   weather: 1,   taskTime: 1,    debtMonths: 4, autoSlow: false, loanYears: 6 },
  hard:   { budget: 230 * MIO, loanMul: 1.25,    demand: 0.9, patience: 0.7, trouble: 1.4, weather: 1.3, taskTime: 0.75, debtMonths: 3, autoSlow: false, loanYears: 4.5 }
};
// (round 4 · B29: loanYears — the bank lends at most this many years of what the airport earns a year, however much it has built: the value of what was
// built with borrowed money used to raise the limit by itself, and a loan taken always to the limit grew to 4 B at 13 M passengers)
// (round 3 · BAL: Hard's loanMul 1.25, was 1: with the smaller budget the airport sat 40–60 months at rank 3 (loan at its limit, income = costs, money 100–200 M idle for a terminal it could not
// afford): 1.5 took Hard from 1.6 × Medium to 1.1 ×, 1.25 to ≈ 1.2 ×)
// (session 4 · A2: Hard's loanMul 1, was 0.75 — with the smaller budget, demand and patience on top the bot took 8–10 h
// to rank 6 on Hard and Iceland never left rank 2; with 1 it takes ≈ 1.2× Medium)
const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

// ── the played day (session 2: sim/month.js Day, sim/pace.js) ──
const DAY_STEP = 0.25;          // game minutes of one sim step of the played day (the result never depends on the pace)
const DAYS_PER_MONTH = 30;      // the played day stands for this many days of the month
const DAY_WEIGHT = 0.5;         // the played day's result sets this share of the month's efficiency (SPEC.md › Time)
const DAY_SCORE_MIN = 0.25;     // the played day's score counts at least this much (a disastrous day does not divide by 0)
const DAY_SCORE_W = { tasks: 0.3, onTime: 0.35, queues: 0.2, bags: 0.15 };   // what makes the day's score
const QUEUE_OK_MIN = 10;        // minutes of queue a passenger takes calmly (the day's queue score falls above it)
const PACE_LOOKAHEAD = 5;       // game minutes ahead a task for the player's hands keeps the busy pace … (round 9 · 35: 10 → 5, "A task is coming" stood 20 s with nothing to do)
const PACE_COOLDOWN = 4;        // … and after the tray empties (the player sees what the tap did; no whiplash) (round 2 · T1: 5 → 4 with idle 6 → 4 s an hour: rank 6 ≈ 25 min sooner; 3 broke Hard — the tasks came in a faster pace)
const AUTO_SLOW_TASKS = 3;      // Easy: with this many tasks in the tray the game slows down …
const AUTO_SLOW_X = 2;          // … to this × the real seconds of a game hour
const TRAY_MAX = 8;             // tasks the tray holds; more go straight to the duty officer
const TRAY_RATE_MAX = 6;        // round 3 · BAL: tasks the tray takes in any TRAY_RATE_WINDOW game minutes (a game hour is a real minute at the busy pace and 1×); a bank of arrivals or a frosty morning's de-icing
const TRAY_RATE_WINDOW = 60;    // … made 9–17 tasks in the busiest minute; the surplus goes straight to the duty officer, as when the tray is full (the bot did not do them anyway). 8 left the median game's busiest real minute at 10 (a real minute can hold two bursts when the pace jumps from slow to fast between them), 6 at 8 and the worst at 9–10
// game minutes from a task's appearance to its deadline (× the difficulty's taskTime); a game minute is a real second
// at the busy pace and 1×, so these are the seconds a player has. A stand task's deadline is the landing.
const TASK_DEADLINE = { stand: 10, turn: 10, checkin: 12, lane: 12, booth: 12,
  plough: 15, deice: 10, animal: 10, fix: 15, child: 12,      // session 4: snow, de-icing, wildlife, the stuck belts, a lost child
  board: 10,                    // session 4 · A2: a boarding call while another flight of the terminal boards (by hand)
  greet: 14 };                  // session 4 playtest · A2: the guests of a flight ask for the director (GREET_*)
// game minutes the duty officer is late on top of the deadline (then does it poorly: a far stand, lost bags)
const DUTY_LATE = { stand: 6, turn: 10, checkin: 20, lane: 20, booth: 20, plough: 40, deice: 15, animal: 25, fix: 60, child: 30, board: 12, greet: 20 };
// the guests who ask for the director in person (Tasks.greets): from this rank, … 
const GREET_MIN_RANK = 4;       // … business jets always, a charter group (GREET_CHARTER of them) in a month with the season's demand ≥ GREET_PEAK, a delegation on GREET_DELEGATION of the long-haul and national flights
const GREET_PEAK = 1.25;        // (the first try, 1 / 0.3, gave 51 tasks a month at rank 5 and rank 6 half as late again in real time)
const GREET_CHARTER = 0.1;      // round 2 · T1: 0.25 → 0.1 …
const GREET_DELEGATION = 0.03;  // … and 0.1 → 0.03: the greets kept the busy pace on all day, rank 6 came ≈ 50 min later in real time (se.capital 363 → 414 min)
const GREET_DAY_MAX = 4;        // round 3 · BAL: the most greet tasks a played day (gr.island seed 1: 7.6 a day at rank 4, 14.5 at rank 5 — 97 % of the tasks)
const GREET_MOOD = { done: 2, missed: -3 };   // the airline's mood: the director came / the duty officer did it late
const DUTY_RIGHT = 0.6;         // the share of the duty officer's choices that are good ones
const DUTY_FINE = 8000;         // what an airline charges when the duty officer sends its aircraft to a poor stand
const TASK_TICK_MIN = 1;        // a job that cannot be done yet (no free stand) is tried again this many minutes later

// ── flights (sim/schedule.js, flights.js, runways.js, stands.js, turnaround.js) ──
// departures by the hour of the day, 05 … 23, for each kind of airline (the waves of SPEC.md › Terminals, › Market, airlines, flights)
const WAVES = {
  national: [0, 4, 6, 6, 4, 2, 2, 2, 2, 2, 3, 4, 6, 6, 5, 3, 2, 1, 0],
  regional: [0, 5, 6, 5, 3, 2, 2, 2, 2, 2, 3, 5, 6, 5, 3, 2, 1, 0, 0],
  network:  [0, 2, 4, 5, 4, 3, 3, 4, 4, 3, 3, 4, 5, 4, 3, 2, 1, 0, 0],
  lcc:      [0, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 2, 0],
  charter:  [0, 3, 4, 4, 3, 2, 2, 3, 4, 4, 3, 2, 2, 2, 2, 2, 2, 1, 0],
  longhaul: [0, 0, 1, 3, 4, 3, 1, 1, 2, 3, 3, 1, 1, 1, 1, 2, 3, 2, 0],
  cargo:    [3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 4, 4],
  business: [0, 1, 3, 3, 3, 2, 2, 2, 2, 3, 3, 3, 2, 1, 0, 0, 0, 0, 0]
};
const WAVE_FLAT = 0.4;           // round 2 · T1: the share of a flat day blended into every wave above (0 = the waves as they are): peak hours 2.4 × the mean → ≈ 1.8 ×, so the hands' busiest minute is lower
const TURN_SLACK = [10, 30];    // game minutes of slack a schedule adds to a turnaround (from … to)
const ARR_JITTER = [-6, 14];    // minutes an arrival comes early (−) or late against its schedule
const FIRST_ARR_MIN = 20;       // the first arrivals of the day at DAY_START + this; the last departure by DAY_END − LAST_DEP_MIN
const LAST_DEP_MIN = 20;
const TODAY_LEAD = 50;          // an airline joining during the day: its first arrival at least this many minutes from now
const STAND_TASK_LEAD = 10;     // game minutes before the landing that "choose a stand" appears
const APPROACH_MIN = 1.3;       // game minutes the final approach is drawn before the touchdown
const APPROACH_TILES = 90;      // tiles out along the runway's axis the final approach starts
const GLIDE_TAN = 0.0524;       // tan 3°: the glide path
const CLIMB_TAN = 0.14;         // tan 8°: the climb out
const ALT_PX_PER_M = 0.5;       // px at zoom 1 per metre of altitude (pos.z of a flight in the air)
const TOUCH_TILES = 6;          // the touchdown point, tiles past the threshold
const ROLL_MIN_TILES = { prop: 12, jet: 18, heavy: 26 };   // the shortest landing roll before a turn-off
const ROLL_TILES = { prop: 14, jet: 22, heavy: 34 };      // the take-off roll
const ROLL_SPEED = 40;          // tiles a minute on average on the landing roll
const ROTATE_SPEED = 80;        // tiles a minute at lift-off (the take-off roll accelerates to it)
const CLIMB_MIN = 1.2;          // game minutes a departure is drawn climbing out
const TAXI_SPEED = 8;           // tiles a game minute an aircraft taxies (≈ 15 kt)
const TAXI_COST = { taxiway: 1, apron: 1.3, runway: 3 };  // the taxi path finder's cost per tile (backtracking a runway is avoided)
const TAXI_STD = 5;             // game minutes of taxiing the airport is expected to need (the airport's part of a delay)
const PUSH_MIN = 2;             // game minutes of the pushback; then ENGINE_START_MIN before it taxies
const ENGINE_START_MIN = 1;
const HOLD_MAX = 30;            // game minutes an arrival holds for the runway before it diverts
const DEP_WAIT_MAX = 60;        // game minutes a departure waits at the holding point before it is cancelled
const RUNWAY_MOVES_HOUR = 24;   // movements an hour on one runway with a small tower (a large tower × TOWER_L_X)
const TOWER_L_X = 1.5;          // session 4: 1.3 → 1.5 (radar, mixed mode: ~36 an hour a runway; two runways carry rank 6)
const RUNWAY_HILL_X = 0.04;     // each hill or mountain tile under an approach takes this share off the movements an hour …
const RUNWAY_HILL_MIN = 0.6;    // … down to this share
const VALLEY_RUNWAY_X = 0.9;    // a valley's approach between the mountains: × the movements an hour (session 5 · A1: 0.75 → 0.9, one runway carried only 4 M a year)
const LINEUP_MIN = 0.5;         // game minutes to line up on the runway before the take-off roll
const WIND_STRONG_SHARE = 0.3;  // × the month's windiness (data/countries.js climate wind): the chance of a strong-wind hour
const CROSSWIND_SIN = 0.6;      // a strong wind this far across a runway (sine of the angle) closes it
const DARK_MARGIN = 15;         // minutes after sunrise and before sunset a runway without lights still works
// the turnaround
const DEBOARD_PER_PAX = 0.05;   // game minutes per passenger leaving the aircraft by stairs (a jet bridge × BRIDGE_X)
const BOARD_PER_PAX = 0.07;     // … getting on
const BRIDGE_X = 0.6;
const BUS_MIN = 4;              // game minutes an apron bus adds at a remote stand, each way
const BUS_SEATS = 70;           // (2026-12-20) passengers an apron bus takes: a full A320 needs three, drawn one after another
const BUS_MAX = 3;              // … at most this many buses for one flight each way
const SVC_SHARE = 0.55;         // cleaning and catering take this share of the type's turnaround minutes
const BOARD_LEAD = 30;          // boarding begins at the latest this many minutes before departure
const BOARD_CALL_GAP = 15;      // session 4 · A2: a departure this close to another needs a boarding call by hand (task board)
const BOARD_WAIT_MAX = 15;      // minutes past departure an aircraft waits for passengers still in the queues
const FUEL_MIN_PER_T = 0.08;    // game minutes of fuelling per tonne of MTOW
const VEHICLE_SPEED = 10;       // tiles a game minute an apron vehicle drives
const VEHICLE_KEEP_OFF = 2.6;  // metres either side of an aircraft's nose line a vehicle's route keeps clear of (round 5 · group 4: Vehicles.approach)
const BAG_CART_MIN = 6;         // game minutes the baggage carts take at the hold
const BAG_CLAIM_MIN = 4;        // … and from the aircraft to the belt in the hall
const ONTIME_MIN = 15;          // a departure up to this late is on time
const DELAY_FINE_MIN = 150;     // a fine per minute of a delay the airport caused beyond ONTIME_MIN (× the aircraft's mtow / 80)
const DELAY_FINE_CAP_MIN = 90;    // round 2 · T1: minutes of a delay that are fined at most per flight (an airline reroutes or cancels beyond it): a jammed runway cost 1 B a month in fines and a sensible game went bankrupt at rank 5
// round 3 · BAL: the rest of the month's fines (the played day's fines x the other days) never exceed this share of the rest's income, so one disastrous played day cannot bankrupt an airport
const FINES_MONTH_MAX = 0.5;
const DELAY_FINE_FEE_X = 1;     // round 3 · BAL: a flight's delay fine is at most this × the fees the flight paid the airport (the landing, the passengers, the cargo, the stand): Spain's capital in a jammed July was fined 740 M against 300 M of income and went bankrupt
const DIVERT_FINE = 200000;     // an arrival sent elsewhere because of the airport

// ── passengers and terminals (sim/passengers.js, terminal.js) ──
// minutes before departure the first and the last passengers come to the terminal, by terminal kind
const PAX_ARRIVE = { dom: [90, 30], intl: [150, 45], lcc: [120, 40] };
const CHECKIN_SHARE = { dom: 0.45, intl: 0.75, lcc: 0.3 };   // of the departing passengers who go to a counter (bags)
const BAGS_PER_PAX = { dom: 0.5, intl: 0.9, lcc: 0.35 };     // checked bags per passenger
const DESK_RATE = 1;            // passengers a game minute one check-in counter serves
const LANE_RATE = 2.5;          // … one security lane
const BOOTH_RATE = 2;           // … one passport booth (departing and arriving share the booths)
const BAG_RATE_TERMINAL = 3;    // bags a minute a terminal's own baggage room sorts …
const BAG_RATE_HALL = 8;        // … and each baggage hall (bagHall), each sorting system BAG_RATE_SYSTEM
const BAG_RATE_SYSTEM = 30;
const CHECKIN_TASK_WAIT = 12;   // minutes of queue that make "open a check-in counter"
const SEC_TASK_WAIT = 10;       // … "open a security lane"
const BOOTH_TASK_WAIT = 10;     // … "open a passport booth"
const QUEUE_LONG_WAIT = 18;     // minutes of queue that are announced as long (event queueLong)
const OPEN_AT_DAWN = { counters: 1, lanes: 1, booths: 1 };   // what is open at 05:00 (the rest the player opens)
const DESK_COST_HOUR = 350;     // an open counter's agent an hour; a lane LANE_COST_HOUR, a booth BOOTH_COST_HOUR
const LANE_COST_HOUR = 1100;
const BOOTH_COST_HOUR = 450;
const DESK_PRICE = { counters: 0.4 * MIO, lanes: 3 * MIO, booths: 1.2 * MIO };   // buying one more, up to the terminal's most
const SHOP_MINUTES_FULL = 45;   // minutes of free time airside for the full shop spend
const SHOP_SPEND = 30;          // the airport's takings per departing passenger with full free time, before the brands
const BRAND_SHORT_MAX = 11;    // letters a brand's sign name may have: a longer `name` needs a `short` (data/brands.js)
const BRAND_SAME_KIND = 0.6;   // a second brand of a kind in a terminal earns this share (they share the passengers)
const FAMILY_MONTHS = [5, 6, 7, 11];   // months (0 = January) families fly: kids' brands earn more
// (round 6 · group 6: no brand is best everywhere) what a brand earns also depends on who passes: the segment of a flight is dom (domestic, not leisure), lcc (domestic leisure:
// the low-cost airlines at home), intl (abroad, not leisure: the network and long-haul airlines) or charter (abroad, leisure). Each table is × the brand's spend; data/brands.js
// gives each brand its tier (budget / mid / premium), its home country and its popularity by country (BRAND_TRAITS); sim/terminal.js brandK multiplies them.
const BRAND_TIER_K = { budget: { dom: 1.0, lcc: 1.2, intl: 0.85, charter: 1.1 }, mid: { dom: 1, lcc: 1, intl: 1, charter: 1 }, premium: { dom: 0.95, lcc: 0.8, intl: 1.2, charter: 0.95 } };
const BRAND_HOME_K = { dom: 1.2, lcc: 1.1, intl: 0.95, charter: 0.9 };      // a chain of this country, for the passengers of each segment
const BRAND_FOREIGN_K = { dom: 0.95, lcc: 1, intl: 1.05, charter: 1.05 };      // a chain from elsewhere: travellers know it, locals have their own
const BRAND_KIND_K = {                                                          // the kind of shop by the segment
  cafe: { dom: 1.05, lcc: 0.95, intl: 1, charter: 0.95 }, food: { dom: 0.95, lcc: 1.15, intl: 0.95, charter: 1.1 }, kiosk: { dom: 1.1, lcc: 1, intl: 0.9, charter: 0.9 },
  shop: { dom: 0.9, lcc: 0.95, intl: 1.1, charter: 1.1 }, kids: { dom: 0.95, lcc: 1, intl: 1, charter: 1.15 }, dutyfree: { dom: 1, lcc: 1, intl: 1, charter: 1 } };
const BRAND_SIZE_K = { budget: [1.05, 1, 0.97], mid: [1, 1, 1], premium: [0.92, 1, 1.1] };   // by the terminal's size: a big hub's crowd spends more on premium brands, a small one on cheap ones
const BRAND_WASTE_K = 0.9;     // a brand in a place bigger than its own size (a kiosk brand in a shop place) earns this much less for each step
const BRAND_NORM = 1.16;       // × every brand's spend: keeps the shops' takings where the economy has them (tuned with the bot's shop income, SPEC.md › Playtest round 6 · group 6)
const BRAND_PAX_PER_HOUR = 5;  // a terminal with no flights yet is valued as if this many × its passengers an hour passed in a day (the brand list's order before the first flights)
const LOST_BAG_SHARE = 0.05;    // share of an arrival's bags lost when the duty officer sends the carts wrong
const CROWD_MAX = 400;          // the most people a crowd list hands the renderer per queue

// ── money of the flights (sim/flights.js, sim/market.js) ──
const LANDING_FEE_PER_T = 60;   // per tonne of MTOW (an A320 ≈ 4 700) × the terminal kind's fees × the charge level
const PAX_FEE = 70;             // per departing passenger × the terminal kind's fees × the charge level
const SECURITY_FEE = 50;        // per departing passenger through security
const CARGO_FEE_PER_T = 1500;   // per tonne of freight handled (round 6 · group 6: was 400; with the freighters of rank 3 — a 737 carries 18 t, a 767 42 t — a cargo terminal now pays back in a few years)
const CARGO_LOAD = 0.8;         // the share of a freighter's payload that is aboard on a flight (sim/schedule.js)
const STAND_FREE_MIN = 60;      // parking at the stand is free this long …
const STAND_FEE_HOUR = 800;     // … then this an hour (× the aircraft's mtow / 80)
const CHARGE_LEVELS = { low: 0.75, normal: 1, high: 1.3 };   // × every fee by the level set for a terminal kind
const CHARGE_ORDER = ['low', 'normal', 'high'];
// (round 8: was 0.3 / 0.2 / 0.12 — a 30 M airport wanted 36 000 places, 18 multi-storey car parks, and every car park the bot built burned at 300 % in
// the Load mode; now ≈ 9 000 places at 30 M, ≈ 1 small car park at rank 2, a multi-storey at rank 3–4: the most drop off, take a taxi or a bus)
const DRIVER_SHARE = { dom: 0.12, intl: 0.08, lcc: 0.06 };   // departing passengers who drive and park
const PARK_DAYS = 3;            // days a driver's car stays (the places a car park needs)
const PARKING_FEE = 500;        // a stay in the car park (round 8: was 300, with DRIVER_SHARE cut to a real share it keeps the car parks' income per passenger near the old one; round 9 · 18: 600 → 500, it paid back in 2 months; 400 put the offer card of offers-check out of its band)
const PARKING_PLACES = { parking: 300, parkingL: 2000 };
const FUEL_FEE_PER_T = 25;      // the fuel farm's throughput fee per tonne of MTOW fuelled (only a truck of the farm earns it; the supplier's own truck, which comes when all of them are busy or there is no farm, takes it instead: nothing is fined, the fee is missed — round 5 · group 2)
const FUEL_LOG_MONTHS = 12;     // months of game.stats.fuelLog kept (the refuellings by the airport's trucks and the supplier's, the fee missed)
const FUEL_HINT_MIN = 3;        // refuellings of one played day that went to the supplier's truck (the airport's were busy) before the hint says another truck pays
const SHOP_FREE_DEFAULT = 0.5;  // the share of the shopping time (SHOP_MINUTES_FULL) a departing passenger has before the first day is measured (Terminal.freeAvg)

// ── market and airlines (sim/market.js, sim/airlines.js) ──
const DEMAND_BASE = 5000;       // departing passengers a day wanting to fly from a site with demand 1, year 1, season 1
const DEMAND_GROWTH = 0.04;     // a year
const LOAD_MIN = 0.45, LOAD_MAX = 0.9;   // a flight's load factor from the demand for its seats
const SEASON_FLIGHT_SHARE = 0.5;         // session 4 playtest · A2: an airline's flights a day follow the country's season by this share of its swing …
const SEASON_FLIGHT_MIN = 0.7, SEASON_FLIGHT_MAX = 1.8;   // … within these bounds (× its flights) …
const SEASON_CHARTER_MIN = 0.25, SEASON_CHARTER_MAX = 2.5; // … a charter airline follows it fully within these (cargo does not follow it)
const SEASON_WARN_MONTHS = 2;            // the night report warns this many months ahead of a month whose demand is ≥ SEASON_BIG or ≤ SEASON_QUIET × the year's mean
const SEASON_BIG = 1.25, SEASON_QUIET = 0.75;
const PROMO_COST = 6 * MIO;     // the off-season promotion (Finance): a month's cost (× the country's price) …
const PROMO_MONTHS = 3, PROMO_DEMAND = 1.25;   // … for this many months, × the season's demand while it runs
const LOAN_TIP_RESERVE = 0.2;   // round 3 · U6: the rank 2 card suggests a loan only while the money is below the cheapest terminal × (1 + this)
const PROMO_SEASON_MAX = 1.2;   // round 3 · U5: the Finance screen disables the promotion while the month's own season demand is at least this (it is for the off season)
// round 2 · T2: the marketing campaign (Finance, from rank CAMPAIGN_RANK; Calendar.startCampaign) — a cash sink that raises demand where
// the airport has money and nothing to build: × CAMPAIGN_DEMAND for CAMPAIGN_MONTHS months, a month costs CAMPAIGN_SHARE of the last
// three months' income (at least CAMPAIGN_MIN × the country's price). It stacks with the off-season promotion.
const CAMPAIGN_RANK = 3;
const CAMPAIGN_MONTHS = 6, CAMPAIGN_DEMAND = 1.2, CAMPAIGN_SHARE = 0.18, CAMPAIGN_MIN = 4 * MIO;
// round 3 · LATE: the grand programmes (data/programmes.js, sim/programmes.js; the Finance screen's Money tab) — repeatable money sinks for the
// rich airport after the final, from rank PROG_RANK. A programme has levels 1..PROG_LEVELS[id]; a level costs PROG_COST_MONTHS months of what the
// airport earns lately (Finance.earned) × PROG_GROWTH[id] ^ (the level already bought), at least PROG_MIN × the price level — so the price keeps
// up with the income. Effects per level: noise insulation cuts the noise part of Neighbours by PROG_NOISE_CUT; the green programme adds
// PROG_GREEN_PTS points to Green's target; the staff academy adds PROG_ACADEMY_MORALE points to every team's morale target; a sponsorship
// adds PROG_SPONSOR_DEMAND to the demand (× 1 + …) for PROG_SPONSOR_MONTHS months from the purchase (buying again renews and raises it);
// the yearly gala (at most one in PROG_GALA_GAP months) lifts every airline's mood by PROG_GALA_MOOD and Passengers by PROG_GALA_PAX and adds a
// prestige point; PROG_LEVELS.gala galas earn the title "Airport of the decade".
const PROG_RANK = 5;
const PROG_LEVELS = { noise: 5, green: 5, academy: 5, sponsor: 5, gala: 10 };
const PROG_COST_MONTHS = 3, PROG_MIN = 20 * MIO;
const PROG_GROWTH = { noise: 1.35, green: 1.35, academy: 1.35, sponsor: 1.4, gala: 1.15 };
const PROG_NOISE_CUT = 0.15, PROG_GREEN_PTS = 10, PROG_ACADEMY_MORALE = 3;
const PROG_SPONSOR_DEMAND = 0.06,   // (round 9 · 19: 0.04 paid back in 75 months against its 60)
      PROG_SPONSOR_MONTHS = 60;
const PROG_GALA_GAP = 12, PROG_GALA_MOOD = 8, PROG_GALA_PAX = 6;
// round 3 · LATE: the owner's asks do not block each other (sim/asks.js): an ask of rank ASK_STALE_RANK or more whose progress has not moved for
// ASK_STALE_MONTHS is postponed to the "later" list and the next one opens; a postponed ask comes back by itself after ASK_RETRY_MONTHS when
// nothing else can open; with nothing left the owner asks something new from the airport as it is (ASK_ENDLESS_*: a share more than now).
// Playtest round 4 · D18: from rank 1, not 4 (an early ask like the snow ploughs sat in one of the two slots for three years) — except the
// ids in ASK_STALE_EXEMPT: the opening of the airport waits as long as it takes.
const ASK_STALE_RANK = 1, ASK_STALE_MONTHS = 12, ASK_RETRY_MONTHS = 12, ASK_STALE_EXEMPT = ['first'];
const SPOT_REACH = 4;           // (round 9) the asks' Show me looks for a free place for a building this many tiles from a taxiway or the apron at most …
const SPOT_EXTRA_MAX = 1.25;    // … that costs at most this × its price (a few trees to clear, not a hill to level)
const ASK_RETRY_MAX = 2;       // (round 9) an ask postponed this many times no longer comes back by itself: only when the player takes it from the later list
const ASK_ENDLESS_MORE = 1.2;   // an endless ask wants this × the passengers a year / flights a day / airlines now (at least +1 airline, +10 flights)
const ASK_LATE_RANK = 5, ASK_LATE_GRANT_MONTHS = 2;   // (round 9 · 20) an ask of this rank or later pays at least this many months of what the airport earns (Finance.earned)
const ASK_LCC_SHARE = 0.1;      // (round 9 · 13) the low-cost terminal is asked for only where low-cost passengers are this share of the demand
const ASK_ENDLESS_GRANT = 4;    // … and pays this many months of what the airport earns lately
// the Passengers meter after a day of lost flights: all the lost flights of a day take at most METER_LOST_DAY points together (sim/meters.js lost)
const METER_LOST_FLIGHT = 1.5, METER_LOST_DAY = 25;
// playtest A36: a flight lost to the sky (volcanic ash, a crosswind, a gale) is not the airport's fault: its airline's mood and the Passengers
// meter take only this share of the usual penalty; fog (no ILS), snow, no runway time or no stand are the player's and cost in full
const LOST_SKY_WHY = ['ash', 'wind', 'gale'], LOST_SKY_K = 0.3;
// round 2 · T2: event chains (data/events.js EVENT_CHAINS, sim/events.js): a strike, a VIP visit, a power cut or stuck belts leave one or two
// follow-up tasks for the director on the next played days ('chain' tasks). Done by the player: the step's `done` gain on its meter; left to
// the duty officer or to the night: its `missed` loss. A chain task has CHAIN_DEADLINE game minutes to its deadline and the duty officer is
// CHAIN_DUTY_LATE late on top (the two tables of the tray's tasks above get the new kind here).
const CHAIN_DEADLINE = 16, CHAIN_DUTY_LATE = 30;
TASK_DEADLINE.chain = CHAIN_DEADLINE; DUTY_LATE.chain = CHAIN_DUTY_LATE;
const ATTRACT_RANGE = [0.7, 1.3];       // what the meters, the charges and the roads make of the demand
const CHARGE_ATTRACT = { low: 1.08, normal: 1, high: 0.88 };
const AIRLINE_OFFER_MONTHS = 2; // an airline offer at most this often
const OFFER_KEEP_MONTHS = 2;    // an offer not answered goes after this many months
const OFFER_DECLINED_MONTHS = 6;// an airline told "Not now" asks again at the earliest after this many months
const OFFER_DISCOUNT = { national: 0.15, regional: 0.15, network: 0.15, lcc: 0.3, charter: 0.2, longhaul: 0.15, cargo: 0.15, business: 0.1 };
const OFFER_DISCOUNT_MONTHS = 24;
const MOOD_START = { accept: 60, discount: 75, partner: 80 };
// (round 6 · group 6: "is the discount always worth it?" — it was: +1 flight at once for 15 % of the fees, better unless the airline had 7 flights or more) an offer comes with three terms, the
// player picks (sim/airlines.js terms): full fees; a discount for two years — the fees cut by cutK × the kind's OFFER_DISCOUNT (at most OFFER_CUT_MAX) for `months`, and when it ends the airline adds
// `bonus` × its flights a day (at least bonusMin) on top of its usual growth; a partnership: a deeper cut for three years and more flights at the end (the best of the first 12 months is full fees, of 36 months the discount, of 60 months the partnership). The cost is paid first, the flights come later.
const OFFER_TERMS = {
  accept: { cutK: 0, months: 0, bonus: 0, bonusMin: 0 },
  discount: { cutK: 2, months: 24, bonus: 0.8, bonusMin: 1 },
  partner: { cutK: 3, months: 36, bonus: 2, bonusMin: 2 }
};
const OFFER_CUT_MAX = 0.6;
const OFFER_HORIZONS = [12, 36, 60];   // the months the offer card adds up the money for (Invest.offer)
const MOOD_FALLBACK = 10;       // mood points an airline loses at each departure from a terminal not of its kind
const MOOD_CONTACT = 8;         // … at a remote stand when it wants one at the terminal
const CHARGE_MOOD = { low: 2, normal: 0, high: -11 };   // its mood a month by the charge level (× its temper's charges); round 4 · B33: High was -4 and cost nothing in the end
const DISCOUNT_MOOD = 2;        // a month while its discount runs
const METER_EMA = { airlines: 0.1, passengers: 0.05 };  // weight of one departure in the moods and the Passengers meter
const MONTH_MOOD_EMA = 0.3;     // weight of the month's efficiency in the moods at the night
const MOOD_EFF = [30, 65];      // the mood an airline settles at each month: [0] + [1] × the month's efficiency (0..1), before the fees (round 7 · К: the meters' pop-up counts the points the efficiency costs from it)
const GROW_MOOD = 65;           // an airline this happy grows by a flight a day when there is demand and room
const LEAVE_MOOD = 35;          // below this for LEAVE_MONTHS (× its patience × the difficulty's) it cuts a flight a month
const LEAVE_MONTHS = 2;
const REMOTE_WALK = 6;          // Passengers points a remote stand costs (the bus)
const LOST_BAG_PAX = 8;         // … lost bags on a flight

// ── loans (sim/loans.js) ──
const LOAN_VALUE_SHARE = 0.3;   // the loan limit: this share of what is built … (session 4 playtest · A2: 0.3, was 0.4)
const LOAN_PROFIT_MONTHS = 36;  // … plus this many months of what running the airport earns (Loans.earnings) … (A2: 36, was 48 — rank 6 came ≈ 7 % later; 24 made it ≈ 17 % later)
const LOAN_PROFIT_SPAN = 12;    // … averaged over the last closed months (12: a quiet winter in a seasonal country does not shrink the limit)
const LOAN_VALUE_SHARE_LOW = 0.2;// round 4 · B29: … at ranks up to LOAN_LOW_RANK the share of what is built is this (a small airport's buildings are what it borrowed) …
const LOAN_LOW_RANK = 3;        // … round 4 · B29
const LOAN_MIN_RANK_STEP = 0.5; // … round 3 · BAL: the floor rises by this share of LOAN_MIN for every rank above the first (rank 2: 150 M, rank 3: 200 M …): Hard's Iceland sat 80 months at rank 2 with 13 M and the loan at its 120 M limit, the cheapest way on costing 55 M
const LOAN_MIN = 100 * MIO;     // … but at least this, × the difficulty's loanMul
const LOAN_RATE = 0.04;         // interest a year, paid every month …
const LOAN_LEVERAGE_RANK = 4;   // … round 3 · BAL: from this rank the rate rises with the loan in years of the airport's income (Loans.rate; income, not profit: a poor airport's profit is ≈ 0 and the rate would jump to its top): bots reached 3–7 B on 100–500 M a month and paid 1.5–3 % of their income in interest
const LOAN_LEVERAGE_FREE = 1;   // … no rise up to this many years of income
const LOAN_LEVERAGE_K = 0.75;  // … then + this share of the rate for every further year …
const LOAN_RATE_MAX_X = 2.5;    // … at most × the rate (10 % a year)
const LOAN_ZONE_FROM = 0.6;     // round 4 · second pass, G6: from rank LOAN_LEVERAGE_RANK a loan above this share of the bank's limit pays more (Loans.zoneK) …
const LOAN_ZONE_K = 0.5;        // … up to × (1 + this) of the rate at the limit itself: a loan always taken to the limit and never repaid got to rank 6 earlier than a careful one (es.coast Hard: 67 and 67 months without it, 69 and 69 with 0.5, 70 and 67 with 0.8 — but 0.8 cost the careful bot of gr.island Hard 15 months)
const LOAN_STEP = 10 * MIO;     // Take and Repay move the loan by this much …
const LOAN_BIG_STEP = 50 * MIO; // … or by this much (session 4 · A2); and "the most" / "all possible"
const LOAN_SERVICE_WARN = 0.4;  // the Finance screen turns the debt service red above this share of what the airport earns before interest

// ── people and systems (session 3: sim/people.js, sim/systems.js; the services' numbers are in data/domains.js) ──
const LEVEL_RANK = [1, 2, 3, 5];// the rank that opens each level of a service: by hand, people, a system, integrated
const CHIEF_SALARY = 80000;     // a department chief's salary a month with taxes (× the country's wage level × the chief's own)
const IT_WAGE_X = 1.3;          // an IT job costs this × WAGE_MONTH
const HIRE_COST = 20000;        // recruiting, per job of a new team (× the country's wage level)
const SEVERANCE_MONTHS = 3;     // a job let go is paid this many months of its wage (the line `severance`)
const RETRAIN_COST = 120000;    // per job freed by a system and retrained for other work (× the wage level)
const RETRAIN_MORALE = 6;       // the department's morale up when its people are retrained (others +1)
const FIRE_MORALE = 8;          // every department's morale down when people are let go …
const FIRE_UNION = 15;          // … every union's mood down …
const FIRE_NEIGHBOURS = 2;      // … the Neighbours meter down by this + FIRE_NEIGHBOURS_JOB a job (at most FIRE_NEIGHBOURS_MAX)
const FIRE_NEIGHBOURS_JOB = 0.25;
const FIRE_NEIGHBOURS_MAX = 8;
const FIRE_STRIKE = 0.3;        // … and a team may strike at the next dawn (× the difficulty's trouble)
const TRAIN_COST = 30000;       // training a team, per job (× the wage level): + TRAIN_SKILL skill, morale + TRAIN_MORALE
const TRAIN_SKILL = 15;
const TRAIN_MORALE = 3;
const SKILL_START = 50;         // a new team's skill 0..100; it learns SKILL_MONTH a month up to SKILL_MAX
const SKILL_MONTH = 3;
const SKILL_MAX = 100;
const MORALE_START = 65;        // a new team's morale 0..100; each month it moves MORALE_DRIFT of the way to its target
const MORALE_BASE = 65;         // the target: this + the deals' bonus (fading by MORALE_BONUS_KEEP a month) + the chief − fatigue
const MORALE_DRIFT = 0.35;
const MORALE_BONUS_KEEP = 0.8;
const MORALE_FATIGUE = 0.25;    // morale points of the target lost per point of fatigue
const FATIGUE_AWAY = 250;       // fatigue moves towards (the month's absence × this) …
const FATIGUE_DRIFT = 0.5;      // … by this share a month
const ABSENCE_BASE = 0.04;      // the share of a team away on a usual day (sick leave), × the month's ABSENCE_MONTH,
                                // × (1 + low morale / 40 + fatigue / 100), × the difficulty's trouble, × the chief
const ABSENCE_MONTH = [1.6, 1.5, 1.2, 1, 0.8, 0.7, 0.7, 0.7, 0.8, 1, 1.2, 1.5];   // January first: colds in winter
const FLU_MONTHS = [11, 0, 1];  // a flu wave may come in these months (0 = January) …
const FLU_CHANCE = 0.35;        // … with this chance a month (× trouble) …
const FLU_SHARE = 0.12;         // … and keeps this share more of every team at home
const HOLIDAY_MONTH = 6;        // July: the summer holidays …
const HOLIDAY_SHARE = 0.15;     // … keep this share more of every team away
const ABSENCE_SLACK = 0.06;     // a team covers this much absence itself; beyond it each share away …
const SHORT_K = 2;              // … × this is the share of its tasks that come to the player's tray
const CAPACITY_MIN = 0.2;       // a team short-handed still does at least this share
const STRIKE_CAPACITY = 0.1;    // a team on strike does this share of its tasks (the chief and a few others)
const VETTING_MONTHS = 1;       // new security, baggage and border staff are vetted this many months before they count
const TALKS_FIRST = [6, 12];    // months from a department's start to its union's first salary talks (from … to) …
const TALKS_EVERY = [12, 24];   // … then between them (from … to)
const TALKS_DEMAND = [0.02, 0.06]; // the raise a union asks for (from … to; + 2 points when the team's morale is low)
const TALKS_KEEP = 2;           // months the talks wait for an answer; unanswered they count as a refusal
const TALKS_RETRY = 6;          // months after a refusal the union asks again
const STRIKE_REFUSED = 0.7;     // the chance of a strike at the next dawn after a refusal (× trouble × the chief)
const STRIKE_MORALE = 35;       // a team with morale below this …
const STRIKE_MORALE_CHANCE = 0.15; // … strikes with this chance a month (× trouble × the chief)
const STRIKE_SETTLE = 1;        // a strike ends at the night with this share of the union's demand given
const CHIEF_AGE = [30, 62];     // a candidate's age (from … to); a chief retires at CHIEF_RETIRE_AGE
const CHIEF_RETIRE_AGE = 65;
const CHIEF_POACH = 0.04;       // the chance a month another airport takes a chief away while the team's morale is below
const CHIEF_POACH_MORALE = 45;  // this (× the chief's poach perk)
const CHIEF_SEVERANCE_MONTHS = 3; // a chief let go with the team is paid this many months
const DRILL_DECAY = 8;          // the drill (выучка, %) a system's staff lose a month: they forget the manual way
const DRILL_COST = 150000;      // a drill day for one system (× the wage level): the drill back to 100 %
const DRILL_RETRAINED = 100;    // the drill a new system starts with: its team retrained …
const DRILL_FIRED = 50;         // … its team let go (a few operators who knew the work) …
const DRILL_FROM_HANDS = 20;    // … bought straight from the hands (nobody knows the manual way)
const UPDATE_FAIL = 0.06;       // the chance a month that a system's update fails at dawn (× trouble × IT's chief) …
const UPDATE_FIX_MIN = 90;      // … it is down this many game minutes from early in the day
const POWER_CUT_CHANCE = 0.08;  // the chance a month of a power cut during the played day (× trouble) …
const POWER_CUT_MIN = 90;       // … every system down this long, unless a backup power station is built
const IT_LOW_MORALE = 60;       // IT's morale below this makes breakdowns more frequent: × (1 + (this − morale) / this)
// round 6 · group 8: the technical service (data/service.js, sim/service.js) — the levels' numbers are in the data file
const SERVICE_RANK = 3;         // the rank that opens it (with the first systems)
const SERVICE_CREW_MIN = 2;     // the least jobs of its crew
const SERVICE_EXPRESS_MIN = 10; // an express repair brings the system back this many game minutes after the order …
const SERVICE_EXPRESS_PER_MIN = 100000; // … for this much a minute saved (× the level's `express` × the price level) …
const SERVICE_EXPRESS_FLOOR = 1.5 * MIO; // … and at least this (× the price level)
const SERVICE_LOG_MONTHS = 12;  // the breakdowns of this many months back are counted for the advice and the card
const SERVICE_ADVICE_FAILS = 10;// the advice to buy the next level of the service: the systems are expected to fail this many times a year (breakdowns and failed updates) at the level it has now …
const SERVICE_ADVICE_SEEN = 3;  // … and this many failures have really happened in the last SERVICE_LOG_MONTHS months
// round 7 · Л: the drill shortens an outage, and backup servers (sim/service.js `Redundancy`) — the owner: "the integrated one goes down and all 13 are down at once"
const DRILL_FIX_CUT = 0.15;     // a breakdown or a failed update is mended this share sooner when its staff are fully drilled (× the drill %): they know the fallback and restart it faster
const REDUND_RANK = 3;          // backup servers open with the technical service and the first systems
const REDUND_PRICE = 40 * MIO;  // one purchase for every system (× the price level) …
const REDUND_MONTH = 50000;     // … and this a month for each system it doubles (× the price level; at least one)
const REDUND_MIN_SYSTEMS = 2; // offered (bought, advised, named as a remedy) once the airport has this many systems: with one there is nothing to keep going
const REDUND_FAIL = 0.6;        // × the chance of a breakdown and of a failed update: the backup takes over
const REDUND_ADVICE_STOPS = 20; // advised (and bought by the bot) when it would cut the services stopped a year by failures by this many (an integrated failure stops each integrated service) …
const STRIKE_RISK_MORALE = 50;  // round 7 · Л: a team's strike risk on the Services screen is "medium" under this morale (a strike can come under STRIKE_MORALE: "high") …
const STRIKE_RISK_TALKS = 2;    // … or when its union's talks are this many months away or nearer
const PAYBACK_NEVER = 120;      // months: a system paying back slower than this "never pays back" on its card
// (round 4 · B2/B3: sim/invest.js — what a building would earn is counted from the airlines that would come and the flights the airport turns away, over the year ahead, not from the last month)
const INVEST_TURNS = 6;         // flights a day a stand or a gate turns at most
const INVEST_FLIGHT = 31000;    // a typical flight's income before the first month closes (× the price level; round 9: 36 000 → 31 000, the bot's first year earned 24–37 k a flight)
const INVEST_NEWCOMERS = 3;     // airlines a new kind of terminal, a stand or a runway lets come that the payback counts (a few offers, not the whole Who-comes-if list) …
const INVEST_GROWTH = 1.4;      // … × what they grow to over a year (an airline adds a flight now and then once it is here)
const INVEST_STAFF_SHARE = 0.3; // the share of the departments' wages that follows the flights (more flights, more people): taken off a flight's income
const INVEST_MIN_MONTHS = 6;   // a payback quicker than this is shown "if an airline comes": it is a hope, not a count
// (round 4 · second pass, G1: the cards of the small terminals promised +23 M a month where the branches of the same save measured −2 … +2 and jumped with the month of the year)
const INVEST_SHORT_MONTHS = 3;  // a resource is "short" for a card when the nights' bottleneck lines named it in this many of the last 12 months (not only in the month of the day) …
const INVEST_SHORT_HISTORY = 6; // … once the airport has this many nights behind it (before, the line of today)
const INVEST_BLOCKED = 0.35;    // the flights a day of the airlines held back by a short resource (their terminal, runway or stand), × this = what a new one adds: their growth (INVEST_GROWTH − 1) and the queues that go (shops, fines — the new international terminal's takings came mostly from these)
const INVEST_SHOPS_SHARE = 1; // a new terminal's own shops: the flights of its kind's airlines here × this × (the kind's shops factor − 1) count more as flights (the international terminal's shops sell twice a domestic one's)
const INVEST_FULL_SHARE = 0.3;  // an airline's offer at an airport short of what it would use (the runway, a stand of its code, its terminal): this share of its flights counts (the rest has no room: delays, no growth)
const INVEST_EARN_SHARE = 0.4;  // a building's profit a month is at most this share of what the airport earns a month now (Loans.earnings, without the grants) — a new building cannot promise a large part of the whole airport: the branches of one save measured −2 … +8 M for a small terminal at airports earning 5 … 30 M
const INVEST_EARN_FLOOR = 15 * MIO;// … the earnings counted at least this (× the price level), so a young airport that earns next to nothing still gets a figure for its first terminals
const INVEST_RAMP = 0.5;        // the first year: the income of a new building comes in gradually (offers every few months, the airlines add flights a month at a time), this share of the year's average on average; the staff and the upkeep are paid from the first day

// ── growth (session 4: sim/ranks.js, asks.js, market.js, airlines.js) ──
const CARGO_FIRST_K = 20;         // round 6 · group 6: × the weight of a cargo airline in the offers while fewer than CARGO_FIRST_N fly here (a cargo terminal stands: they all come only with it)
const CARGO_FIRST_N = 3;          // … the number the terminal's card counts (INVEST_NEWCOMERS)
const ASK_TYPE_K = 4;            // … × the weight of an airline that brings the aircraft an open ask waits for ("the first A380 flight")
const AIRLINE_UPGRADE_KINDS = ['longhaul', 'cargo'];   // round 6 · group 6: these airlines move to the first aircraft of their list once the airport takes it (sim/airlines.js month)
const FINALE_RANK = 6;          // the rank of the final ("Airport of the year"); the game goes on after it
const RANK_K_WEIGHT = [0, 0.4, 0.6, 0.85, 1, 1];   // session 5 · A1: how much of a site's rankK each rank takes: need = pax × (1 − (1 − k) × weight)
const RANK_ETA_MAX = 120;       // session 5 · A1: months the "rank N in about … months" estimate looks ahead (Ranks.eta)
const SHORT_LINE_MAX = 4;       // playtest round 4 · D21: the bottleneck line names this many groups (the runway, or a terminal with its resources), the rest as "+N more" (was 3 items, repeated)
const SEG_UNSERVED_MIN = 100;   // playtest round 4 · D20: a segment with fewer unserved passengers a day is left out of "Not served a day"; the build bar marks the terminal kind from this too (SEG_MARK_MIN)
const SEG_MARK_MIN = 300;       // … a terminal kind's button in the build bar shows its unserved passengers from this many a day (ui/buildbar.js)
// playtest A4: Market.queue() adds a line to the bottlenecks once the day's departures average more than DELAY_SHORT_MIN minutes late (counted
// from DELAY_INFO_FLIGHTS departures on) or QUEUE_SHORT_N aircraft wait at one runway's holding point
const DELAY_SHORT_MIN = 30, DELAY_INFO_FLIGHTS = 6, QUEUE_SHORT_N = 4;
const HOLD_SHORT_MIN = 10;      // … an aircraft that has waited on the taxiway this many minutes for a stand counts as held
const RANK_ETA_GROWTH_MIN = 1.05;   // playtest A5: the last three months' passengers over the three before above this = growing (the estimate then goes on with the growth)
const RANK_ETA_GROWTH_MAX = 1.08;   // … and the growth a month the estimate goes on with is capped at this (the early months can double in a quarter; round 4b · I7: 1.05 → 1.08, the estimate was 30–40 % too long on two bot games)
const RANK_ETA_YEAR_MIN = 1.005;    // round 4b · I7: the year's passengers (paxYear) now over its value RANK_ETA_WINDOW (3 until the log is long enough) months ago above this = growing; below it (stopped or falling) = "not growing"
const RANK_ETA_WINDOW = 6;          // … the months the growth is read over
const RANK_ETA_LOG = 7;             // … the months' paxYear kept for it (game.stats.paxYearLog)
const HOLDUP_KIND_MIN = 600;    // session 5 · A1: unserved passengers a day of a kind that make "no terminal of this kind" the hold-up (Ranks.holdup)
// the network grows the demand: more passengers bring more destinations and more people who want to fly from here —
// demand × (1 + HUB_K × (paxYear / 1 M)^HUB_EXP); at the capital it is ≈ × 1.5 at 1 M, × 3 at 5 M, × 8.6 at 30 M
const HUB_K = 0.5;
const HUB_EXP = 0.8;
const AIRLINE_GROW_SHARE = 0.12;// a happy airline with demand and room grows by this share of its flights a month (at least 1)
const AIRLINE_DUTY_MAX = 0.05;  // … but none grows after days when more than this share of the day's jobs went to the duty officer (session 4 · A2: 0.05 of all the jobs, averaged — was 0.1 of the tray's, one day)
// (round 8, the owner: "do not offer new airlines so eagerly when the stands are already loaded 120–150 %") the aircraft room at the busiest hour — the stands of
// each code and the runways, the Load mode's figures (sim/load.js) — against the offers: from OFFER_SLOW_LOAD they come half as often, from OFFER_STOP_LOAD none
const MOVE_NEWS_MONTHS = 12;     // (round 9) months between two news lines about one airline's moves
const AIRLINE_HOME_ROOM = 0.6;   // (round 9) … and only to a terminal whose flights a day, its own with them, stay within this share of what the terminal takes
const AIRLINE_HOME_MONTHS = 6;  // (round 9) months after its last move before an airline in a terminal not of its kind goes back to its own kind with room
const AIRLINE_MOVES_MONTH = 2;  // (round 8) airlines a month that leave a short terminal for one of their kinds with room, happy or not (the growing ones move anyway)
const OFFER_SLOW_LOAD = 1.2;
const OFFER_STOP_LOAD = 1.5;
const AIRLINE_OFFER_DUTY_MAX = 0.03; // session 4 · A2: … and no new airline asks above this (a newcomer reads the airport's name)
const DUTY_AVG_K = 0.5;         // session 4 · A2: … the day's share averaged with the earlier days' (game.stats.dutyAvg) by this weight
// playtest round 4 · D19: "Who comes if…" (Airlines.whoGroups, the Airlines screen) names the airlines that can come now in one line (at most
// WHO_NOW_NAMES names), then the nearest airline of each kind in WHO_KIND_ORDER (the ones the owner's asks are about first), then the nearest
// of the rest, WHO_NEXT_MAX lines in all — the long-haul airlines used to sit at position 24 behind the ones that could come now
// playtest round 5 · J3: … by kind, in WHO_NOW_ORDER, at most WHO_NOW_NAMES names in a kind's line (then "and n more"); J4: the Airlines screen's
// list of the airlines flying here gets a filter by kind once more than AL_FILTER_MIN of them fly
const WHO_NEXT_MAX = 8, WHO_NOW_NAMES = 3, AL_FILTER_MIN = 6;   // (final pass: nine names at rank 1, six of them business jets) three names a kind, then "and N more"
const WHO_KIND_ORDER = ['longhaul', 'cargo', 'lcc', 'charter', 'network', 'national', 'regional', 'business'];
const WHO_NOW_ORDER = ['national', 'regional', 'network', 'lcc', 'charter', 'longhaul', 'cargo', 'business'];
const FEW_FLIGHTS_SHARE = 0.7;  // the market line says "not enough airlines or flights" when nothing is short and the flights carry less than this share of the demand (sim/market.js line)
const ASKS_ACTIVE = 2;          // the owner's asks open at once (data/asks.js, in their order)
const ASK_FIRST_DELAY = 0;      // months after a done ask before the next one opens
const TASK_STATS_MONTHS = 36;   // session 4 · A2: months of game.stats.hands kept (who did the played day's tasks)
const CHECKPOINT_DAWNS = 3;     // the dawns of the last months kept to continue from (and the start of every rank)

// ── weather (session 4: sim/weather.js; the climate by month is in data/countries.js, the rest in data/weather.js) ──
const SNOW_RATE = [0.8, 3];     // mm an hour of a snowfall (from … to; × the difficulty's weather on Hard)
const SNOW_HOURS = [3, 10];     // how long a snowfall lasts, hours
const SNOW_TASK_MM = 3;         // snow on a runway that makes "send the snow ploughs"
const SNOW_CLOSE_MM = 12;       // … and closes it (until it is ploughed)
const SNOW_MELT_MM = 0.6;       // mm an hour that melt on a runway above 1 °C with nothing falling
const PLOUGH_MIN = 14;          // game minutes a runway is closed while the depot's ploughs clear it …
const PLOUGH_PER = 0.25;        // … ÷ (1 + this × each plough bought)
const PLOUGH_HIRED_MIN = 35;    // without a depot a hired contractor clears it, slower …
const PLOUGH_HIRED_COST = 60000;// … for this (× the price level; the line `winter`)
const PLOUGH_COST = 8000;       // the depot's fuel and wear for one clearing (× the price level)
const DEICE_STAND_MIN = 10;     // game minutes de-icing an aircraft at its stand (the handler's truck) …
const DEICE_PAD_MIN = 4;        // … and at a de-icing pad on the way out
const DEICE_FLUID_PER_T = 140;  // de-icing fluid per tonne of MTOW (× the price level; × 0.6 with glycol recovery)
const FROST_TEMP = 0;           // at or below this (°C) a morning or a foggy hour needs de-icing too
const FOG_DENSE = 0.6;          // fog this thick closes a runway without ILS …
const FOG_MOVES_X = 0.6;        // … and cuts the movements an hour of one with ILS to this share
const STORM_MOVES_X = 0.6;      // a thunderstorm overhead: the runway's movements an hour × this; the ramp stops (lightning)
const GALE_START = [4, 16];    // playtest A6: a gale (sim/weather.js make) starts at an hour from … to …, and lasts … to … hours (placement.js crosswindClosed counts them)
const GALE_HOURS = [4, 10];
const CROSSWIND_SIN_GALE = 0.35;// in a gale a crosswind this far across closes a runway (CROSSWIND_SIN otherwise)
const HEAT_TEMP = 33;           // °C of the day's top from which it is a heat day: tired people, air conditioning …
const HEAT_RUNWAY = 2500;       // … and jets on a runway shorter than this take off lighter:
const HEAT_PAYLOAD = 0.85;      // their passengers × this
const COVER_PER_MM = 0.06;      // the snow cover on the ground (0..1) a mm of snowfall adds; it melts COVER_MELT an hour
const COVER_MELT = 0.03;        // above 1 °C (× the degrees above, up to 5)
const WEATHER_TELL_MIN = 30;    // a weather turn is announced (event `weather`) this many game minutes ahead

// ── events (session 4: sim/events.js; the list is in data/events.js) ──
const EVENT_CHANCE = 0.45;      // the chance a month of a random event on the played day (a trouble × the difficulty's trouble)
const EVENT_GAP = 1;            // months without one after an event
const VIP_FEE = 0.6 * MIO;      // a VIP flight's handling fee (× the price level)
const MEDICAL_FEE = 0.15 * MIO; // a medical landing's fee
const CYBER_MIN = 180;          // game minutes every system is down in a cyber attack …
const CYBER_COST = 4 * MIO;     // … and what the clean-up costs (× the price level)
const BAGS_STUCK_X = 0.25;      // the baggage sorting rate while the belts are stuck
const FUEL_SHORT_X = 2.5;       // × the fuelling time while the tanker is late
const CONTRACT_STRIKE_X = 1.8;  // × the turnaround's fuel and bags times while the handlers' contractor strikes
const FLU_DESKS_X = 0.8;        // a flu wave at level 0: the counters', lanes' and booths' rates × this
const POWER_DESKS_X = 0.5;      // a power cut without a backup station: the counters' and lanes' rates × this
const BIRD_STRIKE_COST = 0.8 * MIO; // a bird strike (birds not chased away in time): the engine's inspection
const PEAK_K = { concert: 1.2, sports: 1.25, christmas: 1.12 };  // × the month's demand of a peak

// ── the meters (session 4: sim/meters.js) ──
const METER_NIGHT_EMA = 0.35;   // the share of the way Neighbours, Safety and Green move to their target each month
const NEIGH_BASE = 72;          // Neighbours: the target from this − the noise over homes − the cars + the jobs + transit
const NEIGH_NOISE_K = 0.006;    // points per house in the noise footprints per flight a day (× 1 + NEIGH_NIGHT_X × night share)
const NEIGH_NOISE_MAX = 40;
const NEIGH_NIGHT_X = 2;
const NEIGH_CARS_K = 0.0012;    // points per car a day on the roads (drivers among the departing passengers) …
const NEIGH_CARS_MAX = 15;
const NEIGH_JOBS_K = 0.03;      // … + points per job at the airport, up to NEIGH_JOBS_MAX
const NEIGH_JOBS_MAX = 15;
const NEIGH_TRANSIT = { busStop: 3, rail: 8 };   // + points for a bus stop and a railway station
const NEIGH_COMPLAIN = 40;      // below this the neighbours complain (a letter every night) …
const NEIGH_CURFEW = 35;        // … below this the town limits night flights to CURFEW …
const CURFEW = [6 * 60 + 30, 22 * 60];
const NEIGH_COURT = 30;         // … below this the court blocks a new runway
const SAFETY_BASE = 92;         // Safety: the target from this − the risks (each up to its points)
const SAFETY_FIRE_PT = 12;      // points per fire category short of the biggest aircraft flying
const SAFETY_PTS = { birds: 12, snow: 14, pavement: 14, security: 14 };   // each risk's points at its worst
const SAFETY_LEVEL_K = [1, 0.45, 0.25, 0.12];    // × a risk by the level of its service (by hand … integrated)
const SAFETY_WEAR_MONTHS = 48;  // months for the pavements to wear out fully without maintenance
const SAFETY_SEC_PAX = 4000;    // departing passengers a day at which security misses count fully
const METER_FALL_RANK = 3;      // session 5 · A1: from this rank the night report warns when Passengers or Airlines fall …
const METER_FALL_WARN = 45;     // … below this (a decline after the final went unnoticed: Passengers 97 → 0)
const SAFETY_WARN = 50;         // below this a warning every night …
const SAFETY_MIN = 35;          // … below this a runway or a terminal closes until the risk is fixed
const AIRPROX_BELOW = 50;       // below this an airprox may happen: chance AIRPROX_CHANCE × (AIRPROX_BELOW − safety) / AIRPROX_BELOW a month
const AIRPROX_CHANCE = 0.5;
const AIRPROX_COST = 6 * MIO;   // the investigation (× the price level), the airlines' moods − AIRPROX_MOOD
const AIRPROX_MOOD = 6;
const GREEN_RANK = 4;           // the Green meter counts from this rank
const GREEN_BASE = 50;          // Green: the target from this + solar, transit, glycol recovery − energy and fluid
const GREEN_SOLAR = 8;          // points per solar field (up to 3)
const GREEN_TRANSIT = { busStop: 5, rail: 15 };
const GREEN_ENERGY_K = 2;       // points off per M of energy a month (up to GREEN_ENERGY_MAX)
const GREEN_ENERGY_MAX = 20;
const GREEN_DEICE = 5;          // points for glycol recovery (de-icing integrated)
const METER_RAISE_MAX = 4;      // (round 7 · К) the meters' pop-up: at most this many "To raise it" actions under a meter …
const METER_PART_MIN = 0.5;     // … and a part counts (is listed, gets an action) from this many points

// ── money of session 4 (sim/finance.js lines energy, winter, property, transit, grant, pso) ──
const ENERGY_PER_PAXHOUR = 500; // a terminal's energy a month per passenger an hour of its size (× the price level) …
const ENERGY_HEAT_K = 0.04;     // … × (1 + this × degrees below 15 °C + ENERGY_COOL_K × degrees above 20 °C)
const ENERGY_COOL_K = 0.08;
const SOLAR_SAVING = 0.35 * MIO;// a solar field's energy a month (× the price level), at most the bill
const HOTEL_RENT = 0.5 * MIO;   // a hotel's rent a month (× the price level) …
const HOTEL_PER_PAX = 60;       // … + this per departing passenger a day
const OFFICES_RENT = 1.5 * MIO; // an office block's rent a month (round 9 · 19: 0.55 paid its 80 M back in about 190 months)
const CARGO_RENT = 0.8 * MIO;   // a cargo terminal's rent from the forwarders a month (round 6 · group 6: was 0.4; the building costs 1.4 M a month to run, with 20 staff)
const TRANSIT_SHARE = { busStop: 0.12, rail: 0.25 };   // departing passengers who come by bus / by train …
const TICKET_SHARE = { busStop: 8, rail: 30 };         // … and the airport's share of each ticket
const TRANSIT_ATTRACT = { busStop: 1.02, rail: 1.06 }; // × the demand
const PSO_GRANT = 4 * MIO;      // session 4 · A2: the state's public-service grant a month (× the price level) to a remote site's airport
const PSO_RANK_MAX = 2;         // … (COUNTRIES pso) while it flies and is at most this rank (Finance.pso, the line pso)

// ── debt and bankruptcy (session 4: sim/debt.js; the months by difficulty: DIFFICULTY debtMonths) ──
const RESURFACE_SHARE = 0.15;   // resurfacing a runway costs this share of its price (Safety's pavements)
const DEBT_SELL_SHOW = 6;       // the warning letter lists this many things that could be sold
// (round 4 · B25: a month is "in the red" only below −DEBT_TOLERANCE of a month's upkeep and wages; and a month in the red does not count when the season
// brings the plus: last year the next month made money and at that pace the hole closes within DEBT_PAUSE_MONTHS)
const DEBT_TOLERANCE = 0.5;     // × a month's upkeep and wages: an overdraft this small is not counted as a month in the red
const DEBT_PAUSE_MONTHS = 3;    // the count waits while the next month's expected result × this covers the hole
const DEBT_GRACE_ROOM = 0.5;    // round 4 · second pass, G3: the first red month is forgiven ("the bank will lend you money") only when what the bank still lends is at least this share of the hole
const DEBT_SELL_MONTHS = 3;    // months of what a sale saves that count towards "enough to get out" (the letter's list of what to sell)
const DEBT_WARN_MONTHS = 2;     // round 4 · B27: the night report warns when the money is below this many months of upkeep and wages and runs out within DEBT_WARN_AHEAD months
const DEBT_WARN_AHEAD = 6;
const WARN_RANK_SHARE = 0.6;    // round 4 · B28/B31: the warning before a rank (the loan's rate at rank 4, the state grant ending at rank 3) once the progress to it passes this

// ── save & settings ──
const SAVE_VERSION = 1;     // the version of skyHub.game.v1's content; a save of another version loads as none
const SETTINGS_DEFAULTS = { grid: false, noise: false };   // skyHub.settings.v1 (track C adds its own keys)

// ── render & ui (track C) ──
// The map on the screen, the controls and the screens: purely about how the game is shown and played by hand, no
// rule of the game. Read by core/ (input, cursor), render/ (iso, ground, airport, map), ui/ and game.js.
const CURSOR_HIDE_MS = 2000;    // the mouse cursor hides after this long still in fullscreen (core/cursor.js)
const TAP_SLOP = 9;             // screen px a pointer may move and still count as a tap
const LONG_PRESS_MS = 550;      // a finger held still this long opens the card of what is under it
const ZOOM_MAX = 3;             // screen px per world px when closest (a stand fills a good part of the screen)
// round 5 · group 4 (the map's surroundings): beyond the map's edge a blurred landscape like the territory's own
// (render/surround.js) is drawn SURROUND_TILES tiles wide and fades into a haze; the camera and the farthest zoom
// keep the screen inside the map plus that margin where they can; round 6 · group 1: the farthest zoom is the old one
// again (the whole map fits the screen) and the camera may go to every corner, the haze fills what is beyond the margin
const ZOOM_FIT = 0.95;          // the farthest zoom shows the whole map at this share of the screen
const SURROUND_TILES = 22;      // the width of the surrounding landscape in tiles, and how far the screen may leave the map when zoomed in
const SURROUND_SCALE = 0.15, SURROUND_SCALE_PHONE = 0.1;       // device px per world px the surroundings are drawn at (low on purpose: blurred, cheap)
const SURROUND_FADE_FROM = 0.4;  // the share of the margin where the landscape starts to fade into the haze …
const SURROUND_FADE_MAX = 1;     // … and how much of the haze it has taken at the margin's outer edge (all of it: the haze beyond is the same colour)
const SURROUND_HAZE_MIX = 0.35;  // the haze: the country's horizon colour with this share of its grass
const ZOOM_START = 0.75;        // a new game opens on the start plot at this zoom (a desktop)
const ZOOM_START_PHONE = 0.5;   // … on a phone (pointer: coarse)
const ZOOM_FIT_PLOT_MIN = 0.4;  // a new game zooms out to show the whole start plot, but not below this (a desktop) …
const ZOOM_FIT_PLOT_PHONE = 0.28;       // … on a phone
const CAM_TOP_PX = 60;          // the HUD's height the start view leaves free at the top …
const CAM_BOTTOM_PX = 140;      // … and the build bar's (+ the asks) at the bottom
const PAN_KEY_SPEED = 750;      // screen px a second the arrow keys pan the map
const WHEEL_ZOOM = 0.0018;      // zoom factor per wheel delta unit: e^(−delta · this)
const CHUNK_TILES = 16;         // the ground is drawn into cached images of 16 × 16 tiles, one per zoom step
const CHUNK_MAX_SCALE = 1.3;    // closer than this many device px per world px the ground is drawn tile by tile
const CHUNK_CACHE_MPX = 14;     // megapixels of chunk images kept at most (older ones dropped first)
const SPRITE_CACHE_MPX = 14;    // the same for the buildings' and the scenery's cached drawings
const SPRITE_MAX_SCALE = 3;     // device px per world px a cached drawing is made at most (closer it is scaled up)
// round 5 · group 1 (buildings not drawn when zoomed in, on a phone after a long play: render/iso.js has the story): a phone keeps
// smaller caches (the device allows canvases only so many pixels in all); a page hidden this long (a phone may then have taken the canvases' memory) comes back with every cache emptied
// (round 6 · group 4, the picture going grey after a few switches between apps: 6 + 7 + 4 = 17 megapixels of caches in all on a phone,
// 68 MB, and a looks' scale of at most 2.5 device px per world px there; the screen's own pixel ratio is at most DPR_MAX_PHONE)
const CHUNK_CACHE_MPX_PHONE = 6, SPRITE_CACHE_MPX_PHONE = 7, TRAFFIC_CACHE_MPX_PHONE = 4;
const SPRITE_MAX_SCALE_PHONE = 2.5, TRAFFIC_MAX_SCALE_PHONE = 2.5;
const DPR_MAX = 2.5, DPR_MAX_PHONE = 2;   // the most device px per CSS px the map canvas has (the simple drawing: 1)
const CACHE_FLUSH_HIDDEN_S = 60;        // a desktop's page hidden this long comes back with every cache emptied (a phone's caches go the moment it hides)
const CANVAS_DEAD_MS = 500;             // a main canvas that told it lost its context and did not get it back within this long is replaced by a new one
const LOOP_WATCH_MS = 1500;             // a visible page whose loop has not run a frame for this long gets its loop started again (game.js)
const FRAME_GAP_MAX_S = 0.5;            // a gap between frames longer than this (the page was hidden or frozen) is not counted as a slow frame
const CACHE_PROBE_S = 10;       // every this many seconds a big canvas is made, painted and read back (render/iso.js probe): when that fails the caches are emptied and halved
const BAKE_MS = 7;              // the most time one frame spends drawing chunk images (the rest wait a frame)
const NEAR_LAND = 4;            // tiles of scenery around the airport's land drawn one by one, so a tree in front of a
                                // building hides it right (the farther scenery is baked into the ground)
const FAR_SCENERY_ZOOM = 0.28;   // (perf, 2026-12-26) farther than this (screen px per world px) that near scenery is baked into the ground too
const STAND_LETTER_MIN_PX = 5;   // a stand's code letter smaller than this many device px is not drawn (nobody can read it)
const SPEND_MEMO_MAX = 500;      // sets of shops whose spend is remembered (sim/terminal.js spendK)
const AUTOSAVE_SECONDS = 30;    // the game is saved this often while played (and at the pause, the night, a hidden page and the menu;
                                // (perf, 2026-12-17) it was 5 s: a 400 KB save at rank 5 cost a hitch every 5 s on a phone)
const BANNER_MS = 2800;         // how long a banner line stays
const NIGHT_CARD_MS = 10000;    // how long the night report card stays in its corner (longer while the pointer is on it)
const NIGHT_LIT_AT = 0.5;       // darker than this share of the night (Sky.light's `night`) the buildings show their night drawings
const SLOW_FRAME_MS = 30;       // frames slower than this on average for SLOW_FRAMES_S seconds: draw simpler
const SLOW_FRAMES_S = 3;
// the way back from the simpler drawing: the map's drawing, scaled to the full pixel count, must cost less than
// LOW_BACK_MS (a frame is 16.7 ms) on average for LOW_BACK_S seconds, doubled for every time the game went simple again
const LOW_BACK_MS = 9;
const LOW_BACK_S = 20;
const LOW_BACK_TIMES = 4;       // … at most doubled this many times (20 s, 40 s, 80 s, 160 s, 320 s)
const MAP_IDLE_MS = 100;        // the map under a menu, the pause or a screen that does not cover it is redrawn this often (10 fps); under one that covers it, not at all
// (perf, 2026-12-17: the phone grew warm and its battery ran down at rank 5; the measures are in spec/code.md › "The frame loop's cost")
const FPS_PHONE = 30;            // a phone (pointer: coarse) runs the frame loop at most this many times a second while nobody touches the screen …
const FPS_GESTURE = 60;          // … and at most this many during a touch, a pan or a pinch and GESTURE_MS after it
const GESTURE_MS = 400;          // how long after the last touch, click, key or wheel the hands count as busy (the phone's faster frames, the map redrawn at ⏸)
const FRAME_CAP_SLACK_MS = 3;    // a frame request this much earlier than the capped frame time still runs a frame (the screen's frames jitter)
const MAP_PAUSED_MS = 100;       // at ⏸ (speed 0) nothing moves: the map is redrawn this often (the weather, the pulsing marks), and at once while the hands are busy
const HUD_REFRESH_MS = 250;      // the HUD is written this often, and at once after a touch, a click or a key
const SLOW_FRAME_CAP_K = 1.4;    // with a frame cap a frame is slow past this many capped frame times (and past SLOW_FRAME_MS): 47 ms at 30 fps
// session 2: the living airport (render/traffic.js), the tray and the screens
const AIRCRAFT_HEADINGS = 32;   // an aircraft's drawing is cached at this many headings (per zoom step)
const VEHICLE_HEADINGS = 16;    // … a vehicle's and a car's
const TRAFFIC_CACHE_MPX = 10;   // megapixels of cached aircraft, vehicle, bridge and people drawings kept at most
const TRAFFIC_MAX_SCALE = 3;    // device px per world px a traffic drawing is made at most (closer it is scaled up; TRAFFIC_MAX_SCALE_PHONE on a phone)
const VEHICLES_MIN_ZOOM = 0.28; // farther than this (screen px per world px) the apron vehicles and cars are not drawn
const PEOPLE_MIN_ZOOM = 0.45;   // … the people
const CROWD_DRAW_MAX = 70;      // the most figures drawn in one queue or zone (the crowd's count beyond shows as is)
const CROWD_DENSITY = 55;       // figures a square tile of a zone holds at most
const KERB_DRAW_MAX = 18;       // the most people at a terminal's kerb (outside, with the roof on)
const CARS_MAX = 14;            // the most cars on the access road of one terminal
const CAR_SPEED = 0.9;          // tiles a real second a car drives (at any game speed but ⏸)
const WALKERS_MAX = 10;         // people walking between a walk-out stand and the terminal while boarding or getting off
const LOW_TRAFFIC_SHARE = 0.4;  // on a weak device (Iso.low) the crowds and cars are cut to this share
const BOARD_STREAM_SPEED = 0.22;// laps a real second of the walkers' stream (a person crosses the apron in ~4.5 s)
const CREW_DRAW_MAX = 6;        // (round 5 · group 4) the most crew figures walking in one service building (roofless view): a quarter of its staff
const CREW_SPEED = 0.45;        // tiles a second they walk
const BRIDGE_DOCK_MIN = 1.5;    // game minutes a jet bridge takes to reach the door after the in-block (and to retract)
const TRAY_FADE_MS = 3500;      // a missed task or the duty officer's job fades from the tray over this long
const TRAY_SHOW_PHONE = 4;      // tasks shown in the compact tray of a phone (the rest as "+N more")
const TRAY_SHOW = 7;            // … on a larger screen
const TRAY_DRAG_SLOP = 10;      // screen px a finger moves on a tray card before it drags the plane out of it
const STAND_PICK_RADIUS = 18;   // screen px round an aircraft that picks it up for a drag (at least)
const BOTTLENECK_REFRESH_S = 1; // real seconds between the bottleneck map's refreshes (Market.bottlenecks is not cheap)
const DESK_OPEN_HINT_MIN = 5;   // (final pass) a terminal card's desk line says "open one more" instead of "enough" from a queue this long (minutes) with a desk closed
const QUEUE_BADGE_OK = 8;       // a queue badge is green up to this many minutes, amber up to QUEUE_BADGE_BAD, red past it
const QUEUE_BADGE_BAD = 15;
const CHART_MONTHS = 24;        // months on the Finance screen's money chart
const ENGINE_HEAR_TILES = 26;   // an aircraft is heard within this many tiles of the screen's centre (× 1 / zoom)
const HUM_FULL_CROWD = 250;     // people on screen at which the terminal hum is at its loudest
// session 3: the people and the systems on screen (ui/opscenter.js, ui/people.js, the HUD's news)
const NEWS_MS = 2200;           // how long each queued news line stays while more wait (the last one BANNER_MS)
const NEWS_QUEUE = 4;           // news lines waiting at most (the oldest dropped)
const FACE_SIZE = 64;           // CSS px of a chief's portrait in the Departments list (× 2 drawn for sharpness)
const FACE_SIZE_BIG = 128;      // … on the card of a pair of candidates
const OFFER_STEP = 0.005;       // the union talks' offer moves in half-percent steps
const OFFER_OVER = 0.02;        // … up to the union's demand plus this
const ANALYTICS_MONTHS = 12;    // months in the Analytics tab's charts
// session 4: growth on screen (ui/development.js, ui/ranks.js, ui/asks.js, ui/checkpoints.js) and the weather on the map
const ASK_REFRESH_MS = 500;     // the owner's ask line is written again this often
const SNOW_COVER_STEPS = 4;     // the snow on the ground and the roofs is drawn in this many steps (each a new look)
const RUNWAY_SNOW_ALPHA = 0.85; // how white a runway gets at SNOW_CLOSE_MM of snow on it
const LIGHT_EASE = 0.15;        // the share of the way the day / night tint moves each frame (no jump at dawn)
const FINANCE_ESTIMATE_DAY = 0.15; // round 4 · B34: until this share of the played day has run, Finance's "This month" column is last month as an estimate
const PAYBACK_ROWS = 8;        // investments listed in Finance's payback block, the quickest first
const WORN_SHOW = 0.25;         // a runway's card offers Resurface from this share of wear
const NIGHT_LETTER_MS = 30000;  // the night card stays this long with the owner's debt letter in it
const RANK_CARD_DELAY_MS = 250; // a new rank's card opens this long after the rank (the record and the night first)
// session 5: the first-game hints (ui/hints.js) and the sound's polish (core/audio.js, ui/sounds.js)
const HINT_FIRST_MS = 1500;     // a new game waits this long before its first hint (the start banner first)
const HINT_MS = 14000;          // an event's hint (the first offer, task, night, rank, full tray, debt) stays this long
const HINT_RULES_MS = 10000;    // round 5 · H5: the ground rules' hint stays this long (or until the next building is ordered): it hid the next steps' hints for 14 s
// playtest round 5 (group 1): after a building is set down the hand is empty again, except for the tools of things that are
// bought in numbers (stands, car parks, bus stops) and the line / rectangle tools (taxiway, apron, road, fence, land, bulldozer)
const PLACE_KEEP_TOOLS = ['standC', 'standE', 'standF', 'parking', 'busStop'];
const PLACE_GRACE_MS = 20000;   // …and a new airport's clock (Month.held) still waits this long after it, for the next tool to be found
const HINT_SEEN_MS = 3000;      // round 7 · group B: a stage hint counts as seen (in this game) only after it was on screen this long; shorter, it comes back
const HINT_GAP_MS = 1200;       // the pause between one hint going and the next one coming
const HINT_CHECK_MS = 250;      // the hints look at the game this often
const BELT_FULL_CROWD = 60;     // people at the baggage claims near the screen's centre at which the belts are loudest
const BELT_MIN_ZOOM = 0.6;      // the belts are heard from this zoom in (inside the terminal), fully at + 0.8
const MASTER_VOLUME = 0.8;      // the master gain while the sound is on (before the limiter)
const MUTE_FADE_S = 0.03;       // the master gain glides to its new level in about this long (no click on Sound Off)
// playtest track C: the first minutes (sim/placement.js firstAirportCost / startLoan, sim/month.js held, ui/placing.js confirms)
const MINIMAL_AIRPORT = {       // the smallest airport that works (tools/minimal-airport.js): tools bought and tiles drawn
  tools: { runway1800: 1, standC: 3, towerS: 1, fire: 1, terminalDom: 1, parking: 1 },
  tiles: { taxiway: 7, apron: 8, road: 13 }       // (2026-12-20: the taxiway on to the apron at the reserve's first row and to the fire station)
};
// (round 9 · 25) the parts of the first airport (the "Open the airport" ask): before it works their panel says "Needed to open the airport", not a payback
// (round 9 · 26) buildings whose front changes nothing in the game (the fire station and the snow depot work facing any way): no "turn it" note
const FRONT_LOOKS_ONLY = ['fire', 'snowDepot'];
const FIRST_PARTS = ['runway', 'terminal', 'standC', 'towerS', 'fire'];
const FIRST_RESERVE = 10 * MIO; // the cash the first months of upkeep need after the smallest airport is built (× the country's prices): the start loan covers the gap plus this
const CONFIRM_SHARE = 0.25;     // a line, a rectangle or a purchase that costs more than this share of the money asks "Build for X?" first
const CONFIRM_KEEP = 10 * MIO;  // … or leaves less than this (× the country's prices) in the bank (round 5 · H8: was 15, above all the cash of a Hard start: every stroke of 3–5 M asked "Only X would be left") …
const CONFIRM_FLOOR = 3 * MIO;  // … but a purchase under this (× the country's prices) never asks
const CONFIRM_DEMOLISH =10 * MIO;      // the bulldozer asks before it takes down buildings worth more than this together (× the country's prices)
const NOISE_PREVIEW_FLIGHTS = [30, 120];   // the runway ghost quotes the Neighbours points the noise would cost at these flights a day …
const NOISE_PREVIEW_NIGHT = 0.05;          // … with this share of them at night (sim/meters.js traffic's figure for a new airport)
const OWNED_LIGHTEN = 0.11;     // the airport's own land is drawn this much lighter (white at this alpha) than the rest, as in the New game's preview
const SPEED_ON_TASK = 2;      // index into SPEEDS: a task in the tray slows a faster clock (4×) down to this (1×)
const TIP_WARNINGS = 4;      // warnings the ghost's tip lists at most (it showed 2: a third hid the noise)
// playtest round 6 · group 2: quieter, clearer notifications (core/notify.js, data/notify.js, ui/sounds.js, ui/news.js)
const NOTIFY_ROUTINE_GAP_S = 12;   // real seconds: a routine sound (and a routine line of the same kind) is not repeated within this — the repeats are merged into "+N more" on the next line, the identical sound never plays twice in it
const NOTIFY_ANY_GAP_S = 6;        // … and any two routine sounds are at least this far apart (a night's coins, a chord and a fanfare are not one noise); a decision (an offer, a task, the owner's ask) is not held by this, only by its own repeat
const NOTIFY_TEXT_ANY_GAP_S = 6;   // … and any two routine lines on the screen (the news queues them, but past this the line is merged into its kind's count)
const NOTIFY_CRITICAL_GAP_S = 1.5; // a critical sound (an accident, money out, a system down) is not repeated within this: three systems down in one moment are one sound
const SYSDOWN_MAX_S = 0.6;         // the longest the system failure's sound may be (it was a 2.3 s sad trombone); tools/notify-check.js
// playtest round 6 · group 3: showing prices, reasons and benefits (sim/lacks.js, sim/buildinfo.js, ui/buildinfo.js, the terminal card's load)
const LCC_FIRST_BOOTHS = 2;    // (final pass) the passport booths a low-cost terminal with none is advised to buy, so the foreign low-cost airlines can fly from it
const LOAD_MID = 0.75;          // a terminal's resource (check-in, security, passport, hall, baggage) is amber from this share of its capacity at the busiest hour, red from SHORT_SHARE (sim/market.js)
// round 7 · М: the Load map mode (sim/load.js, ui/mapmodes.js) — every building's load on that one scale (green, amber from LOAD_MID, red above SHORT_SHARE)
const LOAD_PCT_MAX = 300;       // a load is shown as at most this many % (a terminal with no desk open would be "900 %")
const LOAD_FUEL_DRIVE_MIN = 6;  // game minutes a fuel truck drives to a stand and back, added to each fuelling in the fuel farm's load
// playtest round 6 · group 5: buying in bulk (sim/terminal.js buyPlan, sim/placement.js upgradePlan, sim/actions.js buyDesks / upgradeMany / bridges) and the Development screen's advice (sim/advice.js)
const BULK_STEP = 10;           // the middle step of the one buy button (round 7 · Д+Е, rule 13): "Buy all (N)" when the money covers all, else "Buy 10" when it covers this many, else "Buy 1"
const ADVICE_TOP = 3;           // "Best things to do now": how many recommendations the Development screen shows
const ADVICE_SOON_MONTHS = 6;   // a recommendation the money does not cover is "soon" when this many months of what the airport earns (Loans.earnings) would; a dearer one is not recommended
const ADVICE_PAYBACK_MAX = 60;  // months: a building is recommended for its payback only when it pays back within this (a slower one is listed as "also pays back")
const ADVICE_LOAD_TARGET = 0.85; // desks to buy: as many as bring the busiest hour of a check-in, security or passport row down to this share of capacity
const ADVICE_TEAM_TASKS = 5;    // round 7 · group B: after the first team, a team is advised only for a service still by hand with this many tasks a day
const ADVICE_SCORE = { offer: 300, fix: 280, rank: 260, ask: 200, pays: 200 };   // the order of kinds in the advice: a waiting offer, a bottleneck fix, what holds the next rank, the owner's ask; a payback adds (100 − months), at most ADVICE_PAYS_BONUS, to 'pays' and −30 when it rests on an airline coming
const ADVICE_PAYS_BONUS = 70;   // round 7 · Д+Е: a payback adds at most this to ADVICE_SCORE.pays (a quick car park was 295 and beat a bottleneck fix of 280 and the rank's hold-up of 260)
const ADVICE_PASS_MAX = 2;      // round 7 · Д+Е: a payback shown on this many visits of Development and not taken is left to the folds (game.ui.passed)
const MONEY_LASTS_WARN = 6;      // round 7 · Д+Е: Money's "the money lasts N months at this pace" is red under this many months, plain from it
const WIND_TIP_SHARE = 0.05;    // round 7 · Д+Е: the night report's crosswind tip only when the crosswind took this share of the day's flights …
const WIND_TIP_MIN = 10;         // … or this many of them
const DIVERT_BURST_MIN = 30;     // round 7 · З: diversions of one cause within this many game minutes of each other are one run, said in one summary line (ui/news.js) …
const DIVERT_MASS = 5;           // … a critical one from this many flights (fewer: a routine line)
const BAR_FOLD_RANK = 3;         // round 7 · Д+Е: on a phone the build bar starts folded from this rank (B or the Build button bring it back)
// playtest round 7 · group G: show a thing when it can matter (docs/game-ui.md rule 3)
const DEV_NEXT_CHIPS = 4;       // Development's "Rank N opens:" shows this many chips (the most important first), the rest behind "and N more ▸"
const ANALYTICS_RANK = 2;       // Finance's Analytics tab shows from this rank …
const ANALYTICS_FLIGHT_MONTH = 3; // … or from this month of flights (the month of the first flight is the 1st): a chart of one or two bars says nothing
