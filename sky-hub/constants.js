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
const HOUR_SECONDS = { busy: 60, idle: 6, empty: 1 };   // real seconds per game hour at 1× by pace: tasks in the tray / nothing to do / no flights at all (all of session 1)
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

// ── save & settings ──
const SAVE_VERSION = 1;         // the version of skyHub.game.v1's content; a save of another version loads as none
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
