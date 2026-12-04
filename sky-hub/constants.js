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
const HOUR_SECONDS = { busy: 60, idle: 6, empty: 1 };   // real seconds per game hour at 1× by pace (sim/pace.js): tasks in the tray / flights but nothing to do / no flights left
const NIGHT_SECONDS = 2.5;      // real seconds the night lasts at 1× (the renderer darkens the map meanwhile)
const START_MONTH = 2;          // the game starts in March (0 = January) of year 1
const MONTHS_PER_YEAR = 12;
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ── money ──
const WAGE_MONTH = 45000;       // what one member of staff costs a month with all taxes, × the country's wage level
const DEMOLISH_REFUND = 0.1;    // share of a building's price given back when it is demolished
const EXPAND_EXTRA = 0.2;       // growing a terminal (or lengthening a runway) costs the price difference + this share of it
const FOREST_CLEAR_PRICE = 0.2 * MIO;   // per forest tile cleared (by building on it or by the bulldozer)
const ROCK_CLEAR_PRICE = 0.1 * MIO;     // per lava-rock tile levelled under a building
const FILL_PRICE = 6 * MIO;     // the embankment: per water tile filled under a runway, a taxiway, an apron or a road
const BULLDOZE_PRICE = 0.05 * MIO;      // per tile the bulldozer clears of a paved layer or a fence
const LAND_WATER_SHARE = 0.5;   // a water tile costs this share of the site's land price
const HOUSE_BUY_MUL = 4;        // a house tile in a noise footprint costs this × the land price × (0.5 + its density)
const LAYER_UPKEEP = 0.03;      // upkeep of a paved tile (taxiway, apron, road, fence): share of its price a year
const FINANCE_HISTORY = 120;    // months of books kept
const CHEAT_MONEY = 100 * MIO;  // Shift+M

// ── building ──
const RUNWAY_LENGTHS = [1800, 2500, 3300];        // m, the three runway tools
const RUNWAY_TILES = { 1800: 36, 2500: 50, 3300: 66 };   // tiles of 50 m
const RUNWAY_STRIP = 2;         // tiles on each side of a runway kept free: nothing but taxiways and aprons, owned land
const APPROACH_LEN = 15;        // tiles beyond each runway end where nothing tall may stand
const APPROACH_HALF = 2;        // the approach zone is 2 · 2 + 1 = 5 tiles wide
const RUNWAYS_MAX = 3;
const RUNWAY_COUNT_RANK = [1, 4, 6];   // the rank that opens the first, the second and the third runway
const FIRE_CATEGORY_BASE = 6;   // a fire station's category with no extra trucks; each truck +1 (up to 10)
const NOISE_APPROACH = 24;      // tiles the noise footprint reaches beyond each end of a 1 800 m runway (× length / 1 800)
const NOISE_HALF_NEAR = 2;      // its half width at the runway's end, tiles
const NOISE_HALF_FAR = 6;       // … at its far end
const NOISE_SIDE = 3;           // tiles of noise beside the runway itself
const NOISE_FAR_LEVEL = 0.3;    // the noise level (0..1) at the far end of the footprint; 1 at the runway
const CROSSWIND_WARN = 0.42;    // a runway axis whose crosswind share of the wind rose passes this gets a warning

// ── difficulty ── (SPEC.md › Сложность; budget is × the country's price level, so a country starts as hard as another)
const DIFFICULTY = {
  easy:   { budget: 450 * MIO, loanMul: 1.5,  demand: 1.1, patience: 1.5, trouble: 0.6, weather: 0.7, taskTime: 1.5,  debtMonths: 6, autoSlow: true },
  medium: { budget: 300 * MIO, loanMul: 1,    demand: 1,   patience: 1,   trouble: 1,   weather: 1,   taskTime: 1,    debtMonths: 4, autoSlow: false },
  hard:   { budget: 225 * MIO, loanMul: 0.75, demand: 0.9, patience: 0.7, trouble: 1.4, weather: 1.3, taskTime: 0.75, debtMonths: 3, autoSlow: false }
};
const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

// ── the played day (session 2: sim/month.js Day, sim/pace.js) ──
const DAY_STEP = 0.25;          // game minutes of one sim step of the played day (the result never depends on the pace)
const DAYS_PER_MONTH = 30;      // the played day stands for this many days of the month
const DAY_WEIGHT = 0.5;         // the played day's result sets this share of the month's efficiency (SPEC.md › Время)
const DAY_SCORE_MIN = 0.25;     // the played day's score counts at least this much (a disastrous day does not divide by 0)
const DAY_SCORE_W = { tasks: 0.3, onTime: 0.35, queues: 0.2, bags: 0.15 };   // what makes the day's score
const QUEUE_OK_MIN = 10;        // minutes of queue a passenger takes calmly (the day's queue score falls above it)
const PACE_LOOKAHEAD = 10;      // game minutes ahead a task for the player's hands keeps the busy pace …
const PACE_COOLDOWN = 5;        // … and after the tray empties (the player sees what the tap did; no whiplash)
const AUTO_SLOW_TASKS = 3;      // Easy: with this many tasks in the tray the game slows down …
const AUTO_SLOW_X = 2;          // … to this × the real seconds of a game hour
const TRAY_MAX = 8;             // tasks the tray holds; more go straight to the duty officer
// game minutes from a task's appearance to its deadline (× the difficulty's taskTime); a game minute is a real second
// at the busy pace and 1×, so these are the seconds a player has. A stand task's deadline is the landing.
const TASK_DEADLINE = { stand: 10, turn: 10, checkin: 12, lane: 12, booth: 12 };
// game minutes the duty officer is late on top of the deadline (then does it poorly: a far stand, lost bags)
const DUTY_LATE = { stand: 6, turn: 10, checkin: 20, lane: 20, booth: 20 };
const DUTY_RIGHT = 0.6;         // the share of the duty officer's choices that are good ones
const DUTY_FINE = 8000;         // what an airline charges when the duty officer sends its aircraft to a poor stand
const TASK_TICK_MIN = 1;        // a job that cannot be done yet (no free stand) is tried again this many minutes later

// ── flights (sim/schedule.js, flights.js, runways.js, stands.js, turnaround.js) ──
// departures by the hour of the day, 05 … 23, for each kind of airline (the waves of SPEC.md › Терминалы, › Рынок)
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
const TOWER_L_X = 1.3;
const RUNWAY_HILL_X = 0.04;     // each hill or mountain tile under an approach takes this share off the movements an hour …
const RUNWAY_HILL_MIN = 0.6;    // … down to this share
const VALLEY_RUNWAY_X = 0.75;   // a valley's approach between the mountains: × the movements an hour
const LINEUP_MIN = 0.5;         // game minutes to line up on the runway before the take-off roll
const WIND_STRONG_SHARE = 0.3;  // × the month's windiness (data/countries.js climate wind): the chance of a strong-wind hour
const CROSSWIND_SIN = 0.6;      // a strong wind this far across a runway (sine of the angle) closes it
const DARK_MARGIN = 15;         // minutes after sunrise and before sunset a runway without lights still works
// the turnaround
const DEBOARD_PER_PAX = 0.05;   // game minutes per passenger leaving the aircraft by stairs (a jet bridge × BRIDGE_X)
const BOARD_PER_PAX = 0.07;     // … getting on
const BRIDGE_X = 0.6;
const BUS_MIN = 4;              // game minutes an apron bus adds at a remote stand, each way
const SVC_SHARE = 0.55;         // cleaning and catering take this share of the type's turnaround minutes
const BOARD_LEAD = 30;          // boarding begins at the latest this many minutes before departure
const BOARD_WAIT_MAX = 15;      // minutes past departure an aircraft waits for passengers still in the queues
const FUEL_MIN_PER_T = 0.08;    // game minutes of fuelling per tonne of MTOW
const VEHICLE_SPEED = 10;       // tiles a game minute an apron vehicle drives
const BAG_CART_MIN = 6;         // game minutes the baggage carts take at the hold
const BAG_CLAIM_MIN = 4;        // … and from the aircraft to the belt in the hall
const ONTIME_MIN = 15;          // a departure up to this late is on time
const DELAY_FINE_MIN = 150;     // a fine per minute of a delay the airport caused beyond ONTIME_MIN (× the aircraft's mtow / 80)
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
const BRAND_SAME_KIND = 0.6;    // a second brand of a kind in a terminal earns this share (they share the passengers)
const FAMILY_MONTHS = [5, 6, 7, 11];   // months (0 = January) families fly: kids' brands earn more
const LOST_BAG_SHARE = 0.05;    // share of an arrival's bags lost when the duty officer sends the carts wrong
const CROWD_MAX = 400;          // the most people a crowd list hands the renderer per queue

// ── money of the flights (sim/flights.js, sim/market.js) ──
const LANDING_FEE_PER_T = 60;   // per tonne of MTOW (an A320 ≈ 4 700) × the terminal kind's fees × the charge level
const PAX_FEE = 70;             // per departing passenger × the terminal kind's fees × the charge level
const SECURITY_FEE = 50;        // per departing passenger through security
const CARGO_FEE_PER_T = 400;    // per tonne of freight handled
const STAND_FREE_MIN = 60;      // parking at the stand is free this long …
const STAND_FEE_HOUR = 800;     // … then this an hour (× the aircraft's mtow / 80)
const CHARGE_LEVELS = { low: 0.75, normal: 1, high: 1.3 };   // × every fee by the level set for a terminal kind
const CHARGE_ORDER = ['low', 'normal', 'high'];
const DRIVER_SHARE = { dom: 0.3, intl: 0.2, lcc: 0.12 };     // departing passengers who drive and park
const PARK_DAYS = 3;            // days a driver's car stays (the places a car park needs)
const PARKING_FEE = 300;        // a stay in the car park
const PARKING_PLACES = { parking: 300, parkingL: 2000 };
const FUEL_FEE_PER_T = 25;      // the fuel farm's throughput fee per tonne of MTOW fuelled (only with a fuel farm)

// ── market and airlines (sim/market.js, sim/airlines.js) ──
const DEMAND_BASE = 5000;       // departing passengers a day wanting to fly from a site with demand 1, year 1, season 1
const DEMAND_GROWTH = 0.04;     // a year
const LOAD_MIN = 0.45, LOAD_MAX = 0.9;   // a flight's load factor from the demand for its seats
const ATTRACT_RANGE = [0.7, 1.3];        // what the meters, the charges and the roads make of the demand
const CHARGE_ATTRACT = { low: 1.08, normal: 1, high: 0.88 };
const AIRLINE_OFFER_MONTHS = 2; // an airline offer at most this often
const OFFER_KEEP_MONTHS = 2;    // an offer not answered goes after this many months
const OFFER_DECLINED_MONTHS = 6;// an airline told "Not now" asks again at the earliest after this many months
const OFFER_DISCOUNT = { national: 0.15, regional: 0.15, network: 0.15, lcc: 0.3, charter: 0.2, longhaul: 0.15, cargo: 0.15, business: 0.1 };
const OFFER_DISCOUNT_MONTHS = 24;
const MOOD_START = { accept: 60, discount: 75 };
const MOOD_FALLBACK = 10;       // mood points an airline loses at each departure from a terminal not of its kind
const MOOD_CONTACT = 8;         // … at a remote stand when it wants one at the terminal
const CHARGE_MOOD = { low: 2, normal: 0, high: -4 };   // its mood a month by the charge level (× its temper's charges)
const DISCOUNT_MOOD = 2;        // a month while its discount runs
const METER_EMA = { airlines: 0.1, passengers: 0.05 };  // weight of one departure in the moods and the Passengers meter
const MONTH_MOOD_EMA = 0.3;     // weight of the month's efficiency in the moods at the night
const GROW_MOOD = 65;           // an airline this happy grows by a flight a day when there is demand and room
const LEAVE_MOOD = 35;          // below this for LEAVE_MONTHS (× its patience × the difficulty's) it cuts a flight a month
const LEAVE_MONTHS = 2;
const REMOTE_WALK = 6;          // Passengers points a remote stand costs (the bus)
const LOST_BAG_PAX = 8;         // … lost bags on a flight

// ── loans (sim/loans.js) ──
const LOAN_VALUE_SHARE = 0.08;  // the loan limit: this share of what is built …
const LOAN_MIN = 100 * MIO;     // … but at least this, × the difficulty's loanMul
const LOAN_RATE = 0.04;         // interest a year, paid every month
const LOAN_STEP = 10 * MIO;     // Take and Repay move the loan by this much

// ── save & settings ──
const SAVE_VERSION = 1;       // the version of skyHub.game.v1's content; a save of another version loads as none
const SETTINGS_DEFAULTS = { grid: false, noise: false };   // skyHub.settings.v1 (track C adds its own keys)

// ── render & ui (track C) ──
// The map on the screen, the controls and the screens: purely about how the game is shown and played by hand, no
// rule of the game. Read by core/ (input, cursor), render/ (iso, ground, airport, map), ui/ and game.js.
const CURSOR_HIDE_MS = 2000;    // the mouse cursor hides after this long still in fullscreen (core/cursor.js)
const TAP_SLOP = 9;             // screen px a pointer may move and still count as a tap
const LONG_PRESS_MS = 550;      // a finger held still this long opens the card of what is under it
const ZOOM_MAX = 3;             // screen px per world px when closest (a stand fills a good part of the screen)
const ZOOM_FIT = 0.95;          // the farthest zoom shows the whole map at this share of the screen
const ZOOM_START = 0.75;        // a new game opens on the start plot at this zoom (a desktop)
const ZOOM_START_PHONE = 0.5;   // … on a phone (pointer: coarse)
const PAN_KEY_SPEED = 750;      // screen px a second the arrow keys pan the map
const WHEEL_ZOOM = 0.0018;      // zoom factor per wheel delta unit: e^(−delta · this)
const CHUNK_TILES = 16;         // the ground is drawn into cached images of 16 × 16 tiles, one per zoom step
const CHUNK_MAX_SCALE = 1.3;    // closer than this many device px per world px the ground is drawn tile by tile
const CHUNK_CACHE_MPX = 14;     // megapixels of chunk images kept at most (older ones dropped first)
const SPRITE_CACHE_MPX = 14;    // the same for the buildings' and the scenery's cached drawings
const SPRITE_MAX_SCALE = 3;     // device px per world px a cached drawing is made at most (closer it is scaled up)
const BAKE_MS = 7;              // the most time one frame spends drawing chunk images (the rest wait a frame)
const NEAR_LAND = 4;            // tiles of scenery around the airport's land drawn one by one, so a tree in front of a
                                // building hides it right (the farther scenery is baked into the ground)
const AUTOSAVE_SECONDS = 5;     // the game is saved this often while played
const BANNER_MS = 2800;         // how long a banner line stays
const NIGHT_CARD_MS = 7000;     // how long the night summary card stays in its corner
const DUSK_MINUTES = 50;        // the light fades over this many minutes either side of sunset and sunrise
const NIGHT_DARK = 0.56;        // how dark the night gets (the share of render/art.js's night ink over the ground)
const NIGHT_LIT_AT = 0.5;       // darker than this share of the night the buildings show their night drawings
const SLOW_FRAME_MS = 30;       // frames slower than this on average for SLOW_FRAMES_S seconds: draw simpler
const SLOW_FRAMES_S = 3;
