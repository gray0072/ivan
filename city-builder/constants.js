'use strict';

// City Builder — every gameplay tuning value. Loaded first; read by sim/, ui/ and game.js.
// Building prices, sizes and effects are in data/buildings.js, milestones in data/milestones.js.

// counts up when the rules change so much that the months of older cities cannot be compared with new ones:
// only a city started under this version sets records (core/storage.js)
const RULES_VERSION = 2;

// ---------- the map and the camera ----------
const MAP_SIZE = 48;            // tiles per side
const TILE_HW = 32;             // half the width of a tile's diamond at zoom 1, CSS px
const TILE_HH = 16;             // half its height (2:1 isometric)
const ZOOM_MIN = 0.22;
const ZOOM_MAX = 2.6;
const ZOOM_START = 1.1;
const ZOOM_START_PHONE = 0.8;   // a coarse pointer starts zoomed out a little: a phone shows less
const PAN_KEY_SPEED = 900;      // arrow keys / WASD, CSS px per second
const HIGHWAY_LEN = 7;          // the road the residents arrive by, tiles in from the map's edge

// ---------- time ----------
const MONTH_SECONDS = 10;       // one in-game month at ▶
const SPEEDS = [0, 1, 2, 4];    // ⏸ ▶ ▶▶ ▶▶▶
const MONTHS_PER_YEAR = 12;
const SPRING_MONTHS = [2, 3, 4];   // March, April, May: when the river may flood

// ---------- money ----------
const TAX_DEFAULT = 9;          // %
const TAX_MAX = 20;             // %
const TAX_PER_RESIDENT = 20;    // $ a resident pays a month at a 100 % rate (9 % → $1.80)
const TAX_PER_WORKER = 20;      // $ a business pays a month per worker at a 100 % rate
const ROAD_PRICE = 10;
const BRIDGE_PRICE = 50;        // a road over water
const ROAD_UPKEEP = 1;          // $ a month per road tile
const BRIDGE_UPKEEP = 3;
const BULLDOZE_PRICE = 5;       // to clear ruins, or a damaged or burning building
const FOREST_CLEAR_PRICE = 20;  // added for every forest tile a building, a road or the bulldozer clears
const REPAIR_SHARE = 0.5;       // repairing costs this share of the price
const DEMOLISH_REFUND = 0.5;    // share of the price given back for a building in good order: a mistake can be put right
const ROAD_REFUND = 1;          // … and for a road or a bridge (the trees cut for it are not paid back)

// ---------- residents and jobs ----------
const HOUSE_CAPACITY = [0, 4, 12, 40];   // residents per house level 1..3
const WORKER_SHARE = 0.35;      // share of the residents who work (the rest are kids and pensioners)
const MOVE_IN_HAPPINESS = 25;   // nobody moves into a house less happy than this
const LEAVE_HAPPINESS = 20;     // below this, a fifth of the residents leave every month
const GROW_AT = [0, 60, 75];    // a full house of level 1, 2 this happy …
const GROW_AFTER = [0, 3, 6];   // … for this many months in a row grows a level
const SHRINK_HAPPINESS = 25;    // a house this unhappy for SHRINK_MONTHS goes down a level
const SHRINK_MONTHS = 3;
const GROW_MAX_UNEMPLOYMENT = 0.1;   // houses grow only while the city has jobs for (almost) everyone

// ---------- newcomers: people a month who want to move in (cityDraw in sim/city.js) ----------
const DRAW_BASE = 2;            // by the highway, + the level's `draw`
const DRAW_JOBS_PER = 5;        // one more for this many free jobs, one less for this many workers without one …
const DRAW_JOBS_MAX = 6;        // … up to this many either way
const DRAW_HAPPY_PER = 5;       // one more for this many points of average happiness above HAPPY_BASE, one less below
const DRAW_HAPPY_EMPTY = 60;    // the average happiness a city with no residents counts as
const DRAW_FAME = [0, 2, 4, 7, 10];   // by the city's title
const UNHAPPY_CITY = 60;        // below this average the People card says that the residents are not happy

// ---------- happiness (0..100 per house) ----------
const HAPPY_BASE = 50;
const HAPPY_UNEMPLOYMENT = 30;  // points lost at 100 % unemployment
const HAPPY_TAX = 3;            // points per tax % above (lost) or below (won) TAX_DEFAULT
const HAPPY_FIRE_COVER = 5;     // inside a fire station's cover
const HAPPY_EXTRA_FACTORY = 5;  // every factory nearby after the first, up to HAPPY_FACTORY_MAX
const HAPPY_FACTORY_MAX = 40;

// ---------- disasters ----------
const DISASTER_MILESTONE = 1;   // disasters start once the city is a Village
const FIRE_BURN_TIME = 16;      // s (game time) until a building nobody puts out burns down
const FIRE_SPREAD_EVERY = 5;    // s between the fire's tries to jump to a neighbour
const FIRE_SPREAD_CHANCE = 0.15; // per try: a fire spreads to fewer than one neighbour on average
const FIRE_SPREAD_GAP = 1;      // tiles between footprints a fire can jump
const FIRE_FACTORY_WEIGHT = 3;  // a factory catches fire this many times as often
const TRUCK_SPEED = 5;          // tiles per second (game time)
const EXTINGUISH_TIME = 2;      // s the truck (or the helicopter) spends on the fire
const HELI_SPEED = 8;           // tiles per second (game time): the fire helicopter flies straight, over everything
const HELI_ALT = 110;           // px up it flies at
const HELI_CLIMB = 70;          // px per second it rises from its pad and comes down to it
const HELI_PAD = { u: 1.15, v: 0.9, z: 27 };   // where it stands on its station: tiles from the station's corner, px up
const FLOOD_REACH_MIN = 2;      // tiles the water spreads from the river
const FLOOD_REACH_MAX = 3;
const FLOOD_RISE_TIME = 6;      // s for the water to come up (and to go down)
const FLOOD_HOLD = 10;          // s it stays (one month)

// ---------- decoration ----------
const CAR_PER_RESIDENTS = 25;   // one car on the roads per this many residents
const CARS_MAX = 60;
const CAR_SPEED = 1.6;          // tiles per second (game time)
const PLANE_EVERY = 14;         // s between take-offs at an airport
const PLANE_EVERY_BIG = 7;      // … at an international airport

// ---------- difficulty ----------
// draw: people a month the highway brings more (or fewer) than DRAW_BASE
const DIFFICULTY = {
  easy:   { startMoney: 8000, draw: 2,  taxMul: 1.2,  upkeepMul: 0.8, fireMonths: 24, floodYears: 4, debtMonths: 6 },
  medium: { startMoney: 5000, draw: 0,  taxMul: 1.0,  upkeepMul: 1.0, fireMonths: 12, floodYears: 2, debtMonths: 4 },
  hard:   { startMoney: 3500, draw: -1, taxMul: 0.85, upkeepMul: 1.2, fireMonths: 6,  floodYears: 1, debtMonths: 3 }
};
const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

// ---------- the screen ----------
const CURSOR_HIDE_MS = 2000;    // the mouse cursor hides in fullscreen after this long still
const MAX_FPS = 60;
const TAP_SLOP = 10;            // CSS px a finger may move and still tap
