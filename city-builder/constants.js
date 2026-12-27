'use strict';

// City Builder — every gameplay tuning value. Loaded first; read by sim/, ui/ and game.js.
// Building prices, sizes and effects are in data/buildings.js, milestones in data/milestones.js.

// counts up when the rules change so much that the months of older cities cannot be compared with new ones:
// only a city started under this version sets records (core/storage.js)
const RULES_VERSION = 9;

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
const SPRING_MONTHS = [2, 3, 4];   // March, April, May: when the water may flood the shore

// ---------- money ----------
const TAX_DEFAULT = 9;          // %
const TAX_MAX = 20;             // %
const TAX_ALL_PAY = 1500;       // so many residents pay the whole tax …
const TAX_OVER_SHARE = 0.5;     // … of the others only this part of every percent over TAX_DEFAULT comes in: no gold mine for a big city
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
const MOVE_SHARE = 0.2;         // moving a building costs this share of its price (nothing in the month it was built)
const REBUILD_SHARE = 0.5;      // a ruin is rebuilt as it was for this share of its price (a house one level lower)
const REOPEN_MONTHS = 3;        // opening a closed building again costs this many months of its upkeep …
const CREW_MONTHS = 2;          // … and the firefighters of a station opened again are back in this many months: a closed
                                // station opened when it burns must not be cheaper than one that is kept
const RETURN_MONTHS = 6;        // the residents of a damaged, burnt or cut-off house wait this many months for it
const CREDIT_MONTHS = 24;       // homes their people wait for are repaired on credit when these people pay it back in this many months
const RESCUE_EMPTY = 600;       // $ the region leaves a city with no residents at least: a shop and three houses, so it can always start again
const DEBT_MONTHS_MIN = 2;      // the region steps in a month sooner after each rescue, but never sooner than this: fewer
                                // months of unpaid upkeep than REOPEN_MONTHS, so living on rescues does not pay

// ---------- troubles: when the ⚠ chip and the way-out card speak up (sim/wayout.js) ----------
const LOSS_MONTHS = 12;         // the city loses money every month and what it has lasts fewer months than this
const SLOW_MONTHS = 12;         // saving for the way out, or paying the debt back, would take longer than this: the card says what brings money at once
const LEAVING_MONTHS = 3;       // fewer residents than this many months ago …
const LEAVING_SHARE = 0.04;     // … by this share of them (and by LEAVING_MIN people)
const LEAVING_MIN = 3;
const EMPTY_HOMES = 10;         // this many empty homes, or EMPTY_HOMES_SMALL that are half of all homes …
const EMPTY_HOMES_SMALL = 4;
const EMPTY_MONTHS = 6;         // … for this many months
const STALL_MONTHS = 2;         // the quiet chip of a stall (sim/stall.js) comes when it has lasted this many month ends
const STALL_EMPTY = 24;         // … and it says that homes stand empty when their free places are so many months of newcomers
const TOLD_AGAIN = 12;          // months until the card opens by itself again for the same trouble
const BIG_DAMAGE = 3;           // this many buildings burnt or damaged at once open the card every time

// ---------- residents and jobs ----------
const HOUSE_CAPACITY = [0, 4, 12, 40, 100];   // residents per house level 1..4: cottage, house, apartment block, tower
const HOUSE_TOP = HOUSE_CAPACITY.length - 1;   // the last level a house grows to
const WORKER_SHARE = 0.35;      // share of the residents who work (the rest are kids and pensioners)
const MOVE_IN_HAPPINESS = 25;   // nobody moves into a house less happy than this
const LEAVE_HAPPINESS = 20;     // below this, a fifth of the residents leave every month
const GROW_AT = [0, 60, 75, 85];    // a full house of level 1, 2, 3 this happy …
const GROW_AFTER = [0, 3, 6, 9];   // … for this many months in a row grows a level (level 2 needs a school in reach, level 3 a hospital)
const SHRINK_HAPPINESS = 25;    // a house this unhappy for SHRINK_MONTHS goes down a level
const SHRINK_MONTHS = 3;
const TOWER_MONTHS = 4;          // every so many months each hospital lets one apartment block grow into a tower
const GROW_MAX_UNEMPLOYMENT = 0.1;   // houses grow only while the city has jobs for (almost) everyone

// ---------- towers and the land (sim/towers.js) ----------
const LAND_FULL = 0.35;         // the land the city has reached counts as used up with this share of it, or less still free …
const LAND_OVER = 150;          // … and a bridge is worth it for this many tiles of land over the water

// ---------- newcomers: people a month who want to move in (cityDraw in sim/city.js) ----------
const DRAW_BASE = 2;            // by the highway, + the level's `draw`
const DRAW_JOBS_PER = 5;        // one more for this many free jobs, one less for this many workers without one …
const DRAW_JOBS_MAX = 6;        // … up to this many either way
const DRAW_HAPPY_PER = 5;       // one more for this many points of average happiness above HAPPY_BASE, one less below
const DRAW_HAPPY_EMPTY = 60;    // the average happiness a city with no residents counts as
const DRAW_GROWS = 0.3;         // from the Town on a month brings this many more newcomers than the month before (measured in the bot's cities): the Next title card counts with it
const DRAW_FAME = [0, 2, 4, 7, 9, 12, 15];   // by the city's title
const UNHAPPY_CITY = 60;        // below this average the People card says that the residents are not happy

// ---------- wishes: what the residents ask for, one at a time (sim/wishes.js) ----------
const WISH_FIRST = 4;           // months after the first title until the first wish
const WISH_EVERY = 8;           // months from the end of a wish to the next one …
const WISH_QUIET = 2;           // … and when nothing was built for this many months it comes
const WISH_SOON = 4;            // this many months earlier: something to do between two big purchases
const WISH_MONTHS = 12;         // a wish waits this long, then it goes away
const WISH_DRAW = 4;            // newcomers a month a granted wish brings …
const WISH_NEWS = 12;           // … for this many months …
const WISH_NEWS_MAX = 3;        // … and this many of them at most at the same time
const WISH_PAY = 0.2;           // the share of the price of what was asked for that comes back …
const WISH_PAY_MAX = 1000;      // … up to this many $
const WISH_SAVE = 3;            // only what the city can pay now or with this many months of its balance is asked for (something big: WISH_MONTHS)
const WISH_SMALL = 2;           // … and a wish is small: at most so many months of the balance …
const WISH_HALL = 4;            // … the hall so many; a project of the next title may cost what it costs
const WISH_CARRY = 0.4;         // … and only if its upkeep is at most this part of the month's balance
const WISH_HOMES = 6;           // this many houses ask for a park, a shop, a school, a better one, or something big
const WISH_FULL = 4;            // … for more room in a crowded one
const WISH_SMOKE = 4;           // … to be rid of a factory's smoke
const WISH_FIRE = 12;           // this many buildings ask for a fire station
const WISH_LEFT = 1;            // granted when at most so many of them still lack it (a fire station: twice as many)
const WISH_CROWD = 12;          // so many of the fullest houses speak for the whole city

// ---------- festivals of the hall (data/festivals.js, sim/festival.js) ----------
const FEST_MONTHS = 4;          // a festival goes on for so many months …
const FEST_REST = 4;            // … and the city rests for so many before the next one

// ---------- the five stars, from the Metropolis on (sim/stars.js; those that differ by level: DIFFICULTY[…].stars) ----------
const STAR_HAPPY = 85;          // Happy: the average happiness
const STAR_TREES = 400;         // Green: so many tiles of grown trees
const STAR_SAFE_MONTHS = 60;    // Safe: nothing burnt down or flooded for so many months
const STAR_RICH_TAX = 9;        // Rich: the money left over every month counts at this tax or a lower one: from trade, not from the residents
const STAR_TOLD_AGAIN = 12;     // the loss of a star is told once in so many months

// ---------- the World Fair, the Old Town Square and the residents' money box (session G2: sim/fair.js, sim/titles.js) ----------
const HALL_LEAST = 5;           // a hall can be opened when it brings this many newcomers a month …
const HALL_MOST = 20;           // … and brings this many at most
const SQUARE_REACH = 4;         // houses within so many tiles of the Old Town Square stay below an apartment block …
const SQUARE_PER = 3;           // … and one newcomer a month comes for so many of them that are lived in …
const SQUARE_MOST = 12;         // … up to this many
const BOX_EACH = 0.5;           // $ a month every resident puts into the box while only the project of the next title is missing
// The Central Station (sim/economy.js): its trains bring people for the jobs that nobody of the city has taken
const TRAIN_JOBS_PER = 80;      // they move in: one newcomer a month for so many free jobs …
const TRAIN_PEOPLE_MOST = 35;   // … up to this many
const TRAIN_PAYS = 3;           // they come for the day: $ a month for every free job …
const TRAIN_JOBS_MOST = 3000;   // … up to this many jobs
// the order of the card "What can be upgraded now" (sim/upgrades.js): the months until a level has paid for itself, when
const WORTH_NEWCOMER = 400;     // a newcomer a month is worth so many $ …
const WORTH_TOWER = 8;          // … and an apartment block that may become a tower so many a month

// ---------- happiness (0..100 per house) ----------
const HAPPY_BASE = 50;
const HAPPY_UNEMPLOYMENT = 30;  // points lost at 100 % unemployment
const HAPPY_TAX = 6;            // points per tax % above (lost) or below (won) TAX_DEFAULT
const HAPPY_FIRE_COVER = 5;     // inside a fire station's cover
const HAPPY_EXTRA_FACTORY = 5;  // every factory nearby after the first, up to HAPPY_FACTORY_MAX
const HAPPY_FACTORY_MAX = 40;
const HOUSE_EXPECTS = [0, 0, -10, -20, -30];   // a big home expects more: points by the house's level
// Crowded services (`serves` in data/buildings.js): with more visitors than places a service gives its happiness × places / visitors.
const CROWD_MILESTONE = 2;      // … from the Town on: before it there is room for everybody
const CROWD_SIGN = 0.7;         // a sign stands over a service that gives this share of its happiness or less …
const CROWD_SIGN_HOMES = 4;     // … and so keeps this many homes near it from growing, or unhappy
const CROWD_SIGNS = 6;           // … on so many at most, the fullest: one put right makes room for the next
const CROWD_TELL = 4;           // … and the People card names the crowd when it takes this many points of the average happiness

// ---------- what the city lives on (session E1): guests and hotels, desks and universities (sim/economy.js) ----------
const FOREST_SIGHT = 120;       // so many tiles of grown trees are a sight of the city by themselves (a beach is one too)
const GUESTS_PER_SIGHT = 25;    // guests every sight of the city brings …
const HOTEL_ROOMS = 50;         // … shared alike among the hotels, up to this many in one …
const HOTELS_SHARE = 2;         // … but never among fewer than this many: a second hotel takes nothing from the first
const DESKS_ALONE = 0.5;        // the share of an office's jobs that is filled with no university nearby

// ---------- the land (session S3): water, trees and the kinds of map (sim/nature.js, sim/mapgen.js) ----------
const NATURE_WATER = 8;         // points of happiness for a house with water within …
const NATURE_WATER_REACH = 3;   // … this many tiles: just out of a flood's usual reach, or behind a wall
const NATURE_TREES = 6;         // points for a house with at least …
const NATURE_TREES_MIN = 4;     // … this many grown trees in the 5 × 5 tiles round it
const TREE_PRICE = 20;          // $ to plant a young tree …
const TREE_GROWS = 12;          // … which counts as forest after this many months
const TINT_GOOD = 75;           // the House tool's tint: a house would have this much happiness here, or at least …
const TINT_FAIR = 60;           // … this much; below it yellow, and red below MOVE_IN_HAPPINESS
const LAKE_NEAR_MIN = 8.2, LAKE_NEAR_MAX = 8.7;   // the lakes' map: from the open field's middle to the middle of the nearest lake, tiles
const MAP_KINDS = ['river', 'lakes', 'forest', 'plain'];

// ---------- disasters ----------
const DISASTER_MILESTONE = 2;   // fires and floods begin with the Town, together with the fire station and the embankment …
const DISASTER_GRACE = 6;       // … so many months after it: time to build them
const PROJECT_SAFE = 12;        // what the next title asks for does not burn within so many months of being built
const FIRE_BURN_TIME = 16;      // s (game time) until a building nobody puts out burns down
const FIRE_SPREAD_EVERY = 5;    // s between the fire's tries to jump to a neighbour
const FIRE_SPREAD_CHANCE = 0.3; // per try: a fire no station covers burns fewer than one building more on average, and now and then a whole row
const FIRE_CHANCE_MOST = 0.9;   // the chance of a fire in a month follows the number of buildings (the level's `fireBuildings`), up to this
const FIRE_MEND_MONTHS = 1;     // the firefighters mend what they saved by themselves: it is out of work for this many month ends
const FIRE_TOLD_AGAIN = 12;     // a fire in a station's cover is told once in this many months; the others are only seen on the map
const FIRE_FACTORY_WEIGHT = 3;  // a factory catches fire this many times as often
const TRUCK_SPEED = 5;          // tiles per second (game time)
const EXTINGUISH_TIME = 2;      // s the truck (or the helicopter) spends on the fire
const HELI_SPEED = 8;           // tiles per second (game time): the fire helicopter flies straight, over everything
const HELI_ALT = 110;           // px up it flies at
const HELI_CLIMB = 70;          // px per second it rises from its pad and comes down to it
const HELI_PAD = { u: 1.15, v: 0.9, z: 27 };   // where it stands on its station: tiles from the station's corner, px up
const FLOOD_REACH_MIN = 2;      // tiles the water spreads over the shore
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
// fireBuildings: a month sees a fire with a chance of (buildings that can burn) / this
// draw: people a month the highway brings more (or fewer) than DRAW_BASE
// debtMonths: months in debt with a month that still loses money before the region steps in; rescue: the money it leaves
// (half as much each further time), and how many newcomers fewer come for how many months
// stars: Fast, the month the Metropolis must have come by, and Rich, the $ left over every month (sim/stars.js)
const DIFFICULTY = {
  easy:   { startMoney: 8000, draw: 2,  taxMul: 1.2,  upkeepMul: 0.8, fireBuildings: 900, floodYears: 4, debtMonths: 6, rescue: { grant: 3000, fewer: 2, months: 6 }, stars: { fast: 190, rich: 35000 } },
  medium: { startMoney: 5000, draw: 0,  taxMul: 1.0,  upkeepMul: 1.0, fireBuildings: 500, floodYears: 2, debtMonths: 4, rescue: { grant: 1500, fewer: 4, months: 12 }, stars: { fast: 225, rich: 24000 } },
  hard:   { startMoney: 3500, draw: -1, taxMul: 0.85, upkeepMul: 1.2, fireBuildings: 220, floodYears: 1, debtMonths: 3, rescue: { grant: 500, fewer: 6, months: 24 }, stars: { fast: 285, rich: 13000 } }
};
const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

// ---------- the screen ----------
const CURSOR_HIDE_MS = 2000;    // the mouse cursor hides in fullscreen after this long still
const MAX_FPS = 60;
const TAP_SLOP = 10;            // CSS px a finger may move and still tap
