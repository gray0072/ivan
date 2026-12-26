'use strict';

// Kingdoms of Life — every gameplay tuning number (AGENTS.md › Game constants). Content lists (creatures, molecules,
// biomes, the map) live in data/. All numbers are a first draft (spec/*.md), to be balanced with the bot. Loaded right
// after the Icons engine, before data/, core/, sim/, render/, ui/ and game.js; read by all of them and by the tools.

// ── save and settings ──
const SAVE_VERSION = 1;                 // G.v; a save of a newer version is not read
const SETTINGS_DEFAULTS = { science: 'basic', mentor: null, hints: true, fillKnown: false };   // fillKnown: "all" of the assembly used once (session 10a)
const PLAYABLE_KINGDOMS = ['arthropods', 'sea', 'micro'];   // the start screen's choice

// ── difficulty (spec/tech.md › Difficulty); days before the catastrophe and K are per chapter (data/chapters.js) ──
const DIFFICULTY = {
  easy:   { neutral: 0.7, start: 1.5, hunters: 1, undo: true },
  medium: { neutral: 1.0, start: 1.0, hunters: 2, undo: true },
  hard:   { neutral: 1.2, start: 0.7, hunters: 2, undo: false }   // start 0.7 since 6c: Hard was no harder for the fast Sea Dwellers
};
const DIFFICULTIES = ['easy', 'medium', 'hard'];
// the names a child sees (session 9a; core/i18n.js trIn 'difficulty'); a first game starts on the easiest one, the
// choice made on the start screen is remembered (core/settings.js)
const DIFFICULTY_NAMES = { easy: 'Explorer', medium: 'Scientist', hard: 'Expert' };
const DEFAULT_DIFFICULTY = 'easy';

// ── the start of a chapter (spec/life.md, spec/adventure.md) ──
const START_STOCK = { C: 60, N: 20, P: 5, sugar: 20, protein: 20, dna: 0 };   // Medium; × DIFFICULTY.start
const START_ARMY = [{ tier: 1, n: 20 }, { tier: 2, n: 8 }];                     // base forms of the kingdom
const START_BUILDINGS = { centre: 1, nest1: 1, nest2: 1 };                    // the capital's buildings
// session 11a: a chapter after the first may start with its own `start` (data/chapters.js); the legacy of the chapter
// before, by its best stars over every kingdom and difficulty (spec/chapter2.md › 4): the Leader's level, × the
// starting atoms (C, N, P), an artifact molecule in the store from day 1. Each step keeps the ones below it.
const LEGACY_STARS = { 1: { leaderLevel: 3 }, 2: { atoms: 1.5 }, 3: { mol: 'atp' } };

// ── time ──
const DAYS_PER_WEEK = 7;
const HUNTER_START_WEEK = 2;            // hunters come out from this week
const FOOD_CHAIN_WEEK = 2;              // the food-chain rule switches on in battle from this week
const MUTATION_START_WEEK = 2;          // the mutation of the week comes from this week (spec/evolution.md)
const CAT_WARN_DAYS = [7, 1];           // the mentor's warnings before the catastrophe: days left (spec/world.md)
const CAT_MID_SHARE = 0.5;              // at this share of the days before the catastrophe the mentor checks the survival counter
const LATE_WARN_LEFT = 14;              // session 11g2, chapter 2: days before the end (two weeks) when the mentor warns of no air-breathers at home and no land colony

// ── the map and the Leader ──
const LEADER_SIGHT = 4;                 // tiles of sight (fog of war)
const LOOKOUT_SIGHT = 8;                // session 11b: tiles a Leader sees around the Lookout tree it climbs (chapter 2)
const LEADER_MOVE = 12;                 // move points a day
const DIAG_COST = 1.4;                  // a diagonal step costs × this
const NOTOL_MOVE_MULT = 1.5;            // a biome a stack of the army cannot live in costs × this to cross
const ECOLOGY_MOVE_MULT = [1.5, 1.25, 1, 1];   // that multiplier by the Ecology skill's level (0–3)
const ECOLOGY_MOVE_BONUS = 2;           // Ecology III: + move points a day
const ARMY_SLOTS = 5;                   // stacks in a Leader's army
const MOLECULE_SLOTS = 4;               // artifact molecules a Leader carries
const ASM_MAX_SLOTS = 16;               // places to fill on the assembly screen (atoms and blocks; hydrogens go in one tap)
const ASM_READY_MIN = 16;               // atom places (hydrogens too) from which a molecule comes with its carbon skeleton ready (session 10a)
const LEADERS_MAX = 2;                  // Leaders per chapter
const LEADER_START = { level: 1, att: 1, def: 1, ins: 1 };
const LEADER_EXP = [0, 100, 250, 500, 900, 1400, 2100, 3000, 4200, 6000];   // experience needed for level 1, 2, 3…
const SPRING_BONUS = 1;                 // a Gene Spring: + this to one stat, once per Leader
const TIDE_BONUS = 1;                   // a Tide Pool (session 8a): + this Attack or Defence, the Leader's choice, once per Leader
const DWELLING_GROWTH = 0.75;           // a creature dwelling on the map (session 8a) grows this × its creature's weekly growth while it is yours
const WALL_DEF = 3;                     // the Shell Wall (session 8a): + this Defence to a settlement's creatures when a hunter attacks it
const CURRENT_STOP = true;              // a Current carries the Leader to its end and stops it there

// ── neutrals and hunters (spec/adventure.md) ──
const NEUTRAL_GROWTH = 0.10;            // neutrals grow by this share every week
const FLEE_RATIO = 4;                   // a neutral weaker than the army by this ratio steps out of the way (battle session)
const JOIN_RATIO = 3;                   // a neutral weaker than the army by this ratio (and a sure win) offers to join it (session 8a, HMM3)
const JOIN_PRICE = 0.5;                 // a neutral that offers to join asks this × its creatures' Protein + Sugar, in Sugar
const HUNTER_STEPS = 3;                 // tiles a hunter moves a day (8 directions, any biome)
const HUNTER_RANGE = 10;                // steps: a hunter goes for the nearest player's settlement or source within this
// the strength word over a neutral: its power ÷ the army's power, the upper bound of each word (`word` on the map,
// `full` in its card)
const STRENGTH_WORDS = [
  { max: 0.5, word: 'very weak', full: 'much weaker than your army', tone: 'weak' },
  { max: 0.85, word: 'weaker', full: 'weaker than your army', tone: 'weak' },
  { max: 1.2, word: 'equal', full: 'about as strong as your army', tone: 'equal' },
  { max: 2, word: 'stronger', full: 'stronger than your army', tone: 'strong' },
  { max: Infinity, word: 'very strong', full: 'much stronger than your army', tone: 'strong' }
];
const COSTLY_LOSS = 0.25;               // a sure victory that costs more than this share of the army reads "Victory, but costly" (orange)

// ── economy (spec/life.md) ──
const CENTRE_C = [60, 100, 140];         // C a day from the water, by the Colony Centre's level
const SETTLE_C = 10;                    // C a day from a settlement
const SETTLE_MIN = 8;                   // creatures a settlement needs (and keeps after a catastrophe)
const EXCHANGE_PLENTY = 200;            // session 13h: atoms of another kind in the store that make "build the Exchange" the way to a missing atom
const ARM_MS = 900;                    // the town advice's End day wakes up this long after the window is drawn (session 9a: no double-tap ends)
const SETTLE_SUGAR = 10;                // Sugar to found a settlement
const SNOW_SHARE = 0.25;                // the share of the dead's C and N that sinks as Marine Snow
const SUGAR_DAILY = 1;                  // Sugar a day for each stromatolite in a Leader's army (its cyanobacteria photosynthesise)
const O2_PER_SUGAR = 0.015;             // % planet O₂ per sugar made by photosynthesis
const O2_PER_BREATH = 0.01;             // % planet O₂ a week per creature of levels 3–5
const TRADE_RATE = 2;                   // the Metabolism Exchange gives this many times less value than it takes
// the value of one of each thing at the Metabolism Exchange, in carbon atoms: an atom by its rarity, a molecule by the
// atoms of its recipe (data/processes.js: sugar 6 C, protein 2 C + 1 N, DNA 10 C + 5 N + 1 P)
const TRADE_VALUE = { C: 1, N: 2, P: 6, sugar: 6, protein: 4, dna: 26 };
const TRADE_STEP = 10;                  // the Exchange's middle button gets at least this many units at once
const TRADE_GOODS = ['C', 'N', 'P', 'sugar', 'protein'];   // what the Exchange trades (DNA is not traded)
const PROCESS_SHARE = true;             // short of atoms, each process gets its share of the capacity (spec/life.md)
const BIOCHEM_BONUS = [0, 0.15, 0.3, 0.5];   // the Biochemistry skill's level (0–3): processes where its Leader stands × (1 + this)
// photosynthesis by the biome's light (BIOMES[…].light 0–3); a biome's own `photo` (the Warm Shallows × 1.5) replaces it
const PHOTO_BY_LIGHT = [0, 0.5, 0.75, 1];
const O2_MIN = 5, O2_MAX = 35;          // planet O₂ stays within these %
const O2_BREATH_TIERS = 3;              // creatures of this tier and up breathe noticeably (O2_PER_BREATH each a week)
const LEADER_HIRE = { sugar: 20, protein: 20 };   // the Leader Incubator hatches a second Leader for this
// session 11c, chemistry on land (chapter 2, spec/chapter2.md › 7.2, 7.4): a land colony's Water a day (BIOMES[…].water,
// + WATER_NEAR when a water tile is within WATER_NEAR_R tiles, + the Roots' level) caps its plants' Sugar (1 Water each)
const WATER_NEAR = 4, WATER_NEAR_R = 2;
const ROOTS_WATER = [4, 8];             // Water a day by the Roots' level
// session 13c, chapter 4's water (spec/chapter4.md › 7.2, 9.1–9.2; sim/water.js)
const WATERHOLE_DAYS = { easy: 4, medium: 3, hard: 3 };   // days a drink at a waterhole frees an army from ☀ (once a week)
const WATER_ROOTS_MIN = 8, WATER_ROOTS = 4;   // `waterRoots` (the root-web fungus): this many in a land colony's garrison give + Water a day
// session 14c, chapter 5's light and the dark (spec/chapter5.md › 9.1–9.2; sim/light.js)
const LIGHT_LOW = 50;                   // % planet Light under which Flora's forest stops growing and no new garden or Meadow is built
const SUCROSE_JOIN = 0.5;               // sucrose's "Nectar" (`joinMult`): a wild group joins for this × its usual Sugar (HMM3's Diplomacy)
// session 16c, chapter 6's climate and warm blood (spec/chapter6.md › 6.8, 9.2–9.3; sim/climate.js)
const WARM_FOOD = [0.02, 0.04, 0.08, 0.15, 0.4];   // Sugar a night one warm-blooded creature eats, by its level 1–5
const HUNGRY_ATT = 2;                   // a hungry warm stack (no Sugar last night) fights with this much less Attack
const TEMP_TODAY = 15;                  // °C, the Earth's mean temperature today (the Temperature card's dotted line)
const CO2_PER_SUGAR = 0.01;             // the CO₂ bar (× today's air, chapter's `co2Start`) falls this much for each Sugar of photosynthesis
const CO2_MIN = 2;                      // … but never below this
const FIRE_O2 = 16;                     // % planet O₂ from which the air card tells the fire fact (the first charcoal)
const ASM_MAX_SLOTS_CH2 = 8;            // places a chapter 2 blueprint may have (spec/chapter2.md › 7.5)
// session 12c, chapter 3's air and carbon (spec/chapter3.md › 7.2–7.3; sim/air.js)
const PEAT_C = [6, 12];                 // C a Peat Bog buries a day, by its level (taken from the stock after the night's molecules)
const O2_PER_BURIED = 0.01;             // % planet O₂ for each C buried in a Peat Bog (the plants' oxygen stays in the air)
const CO2_PER_BURIED = 0.001;           // the CO₂ bar falls this much for each C buried (chapter 3's bar: 2 → 1)
const COAL_SEAM_C = 8;                  // C a day from a Coal Seam (a Peat Bog after pulse 1), per the bog's level
const FIRE_RISK_O2 = 30;                // % planet O₂ from which a new week is a fire week (not on Explorer)
const FIRE_WARN_O2 = 28;                // % from which the air card says "Fire risk"
const FIRE_RADIUS = 2;                  // the patch that burns: tiles within this of its centre (a round patch)
const FIRE_BURNT_DAYS = 14;             // Burnt Ground stays this long (move 1, no plants)
const FIRE_NO_SUGAR_DAYS = 7;           // a colony in the patch makes no plant Sugar this long
const FIRE_O2_COST = 1;                 // % planet O₂ each fire uses
const CHARCOAL_PILES = 2, CHARCOAL_C = 10;   // Charcoal piles a fire leaves, and the C each gives once
const ROT_WOOD_MULT = 2, ROT_WOOD_RANGE = 4; // `rotWood` (the white-rot fungus) in a garrison: Peat, litter, Humus and Charcoal within this many tiles × this
const RESIN_SLOW = 1;                   // pinene (`resin`): enemy arthropods have − this Speed in battle (at least 1)

// ── evolution (spec/evolution.md) ──
const EVO_COST = { 1: [3, 5], 2: [5, 8], 3: [8, 12], 4: [14, 21], 5: [24, 36] };   // DNA: first and second variant
const DEV_COST_MULT = 1.3;              // the developed form costs × this
const DEV_STAT_MULT = 1.25;             // and is about this much stronger
const MUTATION_DISCOUNT = 0.5;          // the mutation of the week costs × this

// ── the level template of creatures (spec/kingdoms.md); data/units.js holds each creature's own numbers ──
const TIER_TEMPLATE = {
  1: { att: 3, def: 3, dmg: [1, 2], hp: 5, speed: 5, growth: 12, cost: { protein: 1, sugar: 1 } },
  2: { att: 5, def: 5, dmg: [2, 4], hp: 12, speed: 5, growth: 8, cost: { protein: 2, sugar: 2 } },
  3: { att: 8, def: 7, dmg: [4, 7], hp: 25, speed: 6, growth: 5, cost: { protein: 4, sugar: 3 } },
  4: { att: 11, def: 11, dmg: [8, 14], hp: 55, speed: 6, growth: 3, cost: { protein: 10, sugar: 6 } },
  5: { att: 16, def: 15, dmg: [18, 30], hp: 140, speed: 7, growth: 1, cost: { protein: 25, sugar: 15 } }
};
const O2_NEED = { 4: 12, 5: 13 };       // % planet O₂ a large creature of the level needs

// ── battle (spec/battle.md; sim/battle.js, sim/combat.js, sim/battleai.js, sim/instincts.js) ──
const BATTLE_W = 9, BATTLE_H = 7;       // hexes of the field: columns, rows
const EXP_DIV = 2;                      // experience = the beaten's total Health ÷ this
const SHOTS_DEFAULT = 8;
const ATT_DEF_STEP = 0.05;              // damage × (1 + this × (Attack − Defence)) …
const ATT_DEF_MIN = 0.3, ATT_DEF_MAX = 3;   // … kept within these
const ROLL_SAMPLE = 10;                 // a stack of more creatures rolls this many damages and scales them (as HMM3)
const DEFEND_PCT = 30;                  // Defend: + this % Defence until the stack's next turn
const ROLLUP_DEFEND_PCT = 60;           // a creature that rolls up (trilobites) gets this instead
const PH_MULT = 1.5;                    // acid on limestone, a base on acid
const PH_NEUTRAL_MULT = 0.5;            // acid on a base: neutralised
const FOOD_CHAIN_MULT = 1.25;           // an attack on the link one step lower (from week FOOD_CHAIN_WEEK)
const SHOOT_NEAR_MULT = 0.5;            // a shooter with an enemy next to it
const EAT_WHOLE_MULT = 1.5;             // an amoeba on a stack below half its Health
const ANTI_MICRO_MULT = 2;              // a bacteriophage on Microworld
const NOTOL_SPEED = -1, NOTOL_DEF = -2; // a stack in a biome it cannot live in (spec/evolution.md › Travel)
const REGEN_SHARE = 0.1;                // a starfish regrows this share of its stack's starting Health each turn
const REGROW_SHARE = 0.1;               // a Stentor stack heals this share of the Health it lost, at the start of its turn
const SPAWN_UNIT = 'bacterium';         // a stromatolite's mat sends out these at the start of its turn …
const SPAWN_PER = 3;                    // … this many for each stromatolite of the stack, next to it …
const SPAWN_ROUNDS = 3;                 // … in the first rounds of a battle only (a mat grows slowly)
const DECOMPOSER_SNOW_MULT = 1.5;       // Marine Snow × this when decomposers (bacteria) of the winning army live
const LUNGE_EVERY = 3;                  // the Master of the Era lunges across the whole field every N rounds
const BATTLE_MAX_ROUNDS = 40;           // a battle not over by then ends as a retreat (two stacks that cannot reach)
// a neutral's stack is split into groups on the field: about this many creatures a group by tier, at most NEUTRAL_GROUPS
const NEUTRAL_GROUP = { 1: 12, 2: 8, 3: 4, 4: 3, 5: 2 };
const NEUTRAL_GROUPS = 4;                 // session 9b: a group comes as 2–4 stacks, as in HMM3
const COMFORT_CHANCE = 0.1;               // comfort (session 9b): the chance of one more action of a stack of a one-kingdom army
const DEPLOY_ROWS = { 1: [3], 2: [2, 4], 3: [1, 3, 5], 4: [0, 2, 4, 6], 5: [0, 1, 3, 5, 6] };   // rows of 1–5 stacks
// obstacles on the field by biome: [min, max], placed from the battle's seed in columns 2–6 (corals, chimneys, stones)
const BATTLE_OBSTACLES = { reef: [4, 6], smokers: [3, 5], equator: [1, 2], depths: [1, 3], default: [0, 2],
  // session 11d, chapter 2: trunks in the First Forest, rocks on the Dry Upland, tide pools on the coast, pools and reeds
  // in the swamp, corals on the Great Reef (render/battle.js draws each)
  forest: [3, 5], upland: [2, 4], coast: [1, 3], swamp: [2, 4], river: [1, 2], ford: [1, 2], greatReef: [4, 6], deepBasin: [1, 3], shelf: [0, 2],
  // session 12d, chapter 3: scale-tree stumps and pools in the Coal Swamp, sea-lily stalks, rocks and young conifers on
  // the Upland, Glossopteris trees in the south, ice floes in the Cold Sea
  coalSwamp: [3, 5], shelf3: [0, 2], crinoids: [4, 6], deepOcean: [1, 3], coldSea: [1, 3], upland3: [2, 4], southForest: [3, 5],
  // session 13d, chapter 4: lake pools and horsetail reeds in the rift, salt crusts on the salt flat, dunes and red rocks
  // in the desert, stones in a wadi, fallen conifer logs and conifers on the Upland, Dicroidium trees in the Polar
  // Forest, reefs in the Tethys, floes in the Boreal Sea, stones in the deep
  rift: [2, 4], lakeBasin: [1, 3], desert: [2, 4], wadi: [1, 2], upland4: [2, 4], polar4: [3, 5], tethys: [4, 6], boreal: [1, 3], panthalassa: [1, 3],
  // session 14a, chapter 5 (drawn in session 14d, render/battle.js): reeds and swamp-cypress logs in the Delta, conifers
  // and ferns in the Conifer Forest, polar trees in the Polar Forest, rocks and egg mounds on the Gondwana Plain, reeds
  // and ferns on the Lowland, the rudists' reef on the Reef Shelf, floes in the Polar Sea, chalk mounds in the Chalk
  // Sea, stones in the deep
  delta: [2, 4], conifer5: [2, 4], polar5: [3, 5], gondwana: [2, 4], lowland: [1, 3], shelf5: [4, 6], polarSea: [1, 3], chalkSea: [0, 2], deep5: [1, 3],
  // session 16h, chapter 6 (render/battle.js): birches and lake pools in the Lake Forest, amber pines and fallen logs in
  // the Amber Forest, grass tussocks and boulders the ice left on the Steppe, acacias and termite mounds on the Savanna,
  // buttress-root trees in the Rainforest, ice blocks in Antarctica, weedy rocks on the Shallow Shelf, dry tufts and
  // rocks on the Prairie, kelp in the Coastal Sea, floes in the Polar Sea, stones in the deep
  lakeForest: [2, 4], scandia: [3, 5], steppe: [1, 3], savanna: [2, 4], rainforest: [3, 5], antarctica: [2, 4], shelf6: [1, 3], prairie: [1, 3],
  coast6: [3, 5], polar6: [1, 3], deep6: [1, 3] };
// session 11d, the new traits of chapter 2 (spec/chapter2.md › 6)
const CRUSH_DEF = 3;                    // `crush` (Dunkleosteus): its bite ignores this much of the target's Defence
const WEB_SLOW = 1;                     // `web` (the root fungus): an enemy next to it has − this Speed (at least 1)
const FIX_N_MIN = 20;                   // `fixNitrogen` (the soil bacterium): this many in a colony's garrison …
const FIX_N_DAILY = 2;                  // … make + this N a day
const HUMUS_DOUBLE_MULT = 2;            // `humusDouble` (Prototaxites) in a land colony's garrison: Humus gives × this …
const HUMUS_DOUBLE_RANGE = 4;           // … when it lies within this many tiles of that colony
// session 12b, Flora (spec/chapter3.md › 6.5): the traits of its creatures and of the kingdom
const TRUNK_HEXES = 2;                  // `fallingTrunk`: a dead scale tree's trunk hits this many hexes in a row …
const TRUNK_HP_MULT = 1;                // … each enemy stack there for this × one tree's Health (a flat blow)
const RESIN_SHARE = 0.1;                // `resinHeal` (Walchia): heals each Flora stack next to it by this share of its Health
const FOREST_RING = 2;                  // forest grows round a Flora colony, one tile a week, up to this ring
const NATIVE_MOVE = 1;                  // a Flora army pays this on forest and swamp tiles (its native terrain)
// session 12d, chapter 3's creatures and the second town (spec/chapter3.md › 6.6, 9.2, 9.4)
const SAIL_SPEED = 1;                   // `sail` (Dimetrodon, Edaphosaurus): + this Speed in round 1 (warmed by the morning sun)
const TOWNS_MAX = 1;                    // settlements a Town Hall may raise to a town (the capital not counted)
// session 16d, chapter 6 (spec/chapter6.md › 6, 9.4): the Mammals' Together and the new battle traits
const TOGETHER_STEP = 1;                // Together: + this Attack and Defence for each own stack next to a Mammal stack …
const TOGETHER_MAX = 2;                 // … at most this; `pack` (the wolves) counts one friend more:
const PACK_EXTRA = 1;                   // … at most TOGETHER_MAX + PACK_EXTRA
const DEPLOY_ROWS_TOGETHER = { 1: [3], 2: [2, 3], 3: [2, 3, 4], 4: [1, 2, 3, 4], 5: [1, 2, 3, 4, 5] };   // a Together army starts side by side
const SWIFT_SPEED = 2;                  // `swift` (the horses, Titanis): + this Speed in a battle on open land …
const SWIFT_BIOMES = ['steppe', 'savanna', 'prairie'];   // … the Steppe, the Savanna and the Prairie
const CROWD_DEF = 1;                    // `crowd` (the emperor penguin): + this Defence with an own stack next to it
const HIDE_MULT = 0.5;                  // `thickHide` (the mammoth): the first strike on it in a battle does × this
const RAID_ATT = 2;                     // `raid` (army ants): + this Attack on a stack that has not moved in this battle
const NEST_DEF = 2;                     // `nest` (wood ants): + this Defence while it has not moved in this battle
const FILTER_SHARE = 0.1;               // `filter` (the blue whale): in a sea with krill it gets back this share of its Health a turn
const FILTER_BIOMES = ['polar6', 'coast6', 'shelf6'];   // the krill seas of chapter 6
const FEED_N = 1;                       // `feed` (sea-ice algae): each own stack next to it gets back this many lost creatures a turn
const ESTIMATE_RUNS = 3;                // quick battles on other seeds behind the strength word and the confirm card
const FIRST_BATTLE_NO_FLEE = true;      // the first battle of a game is fought even against a very weak neutral
const BATTLE_STEP_MS = 260;             // a stack's glide from hex to hex
const BATTLE_AI_PAUSE_MS = 380;         // the pause before a neutral (or the auto battle) acts

// ── input and camera ──
const LONG_PRESS_MS = 550;              // a finger held still this long: the card of the tile
const TAP_SLOP = 10;                    // px a finger may move and still tap
const WHEEL_ZOOM = 0.0016;              // zoom per wheel delta unit
const CURSOR_HIDE_MS = 2000;            // the mouse cursor hides in fullscreen after this still
const TILE_PX = 48;                     // CSS px of a tile at zoom 1
const ZOOM_MIN = 0.55, ZOOM_MAX = 2.2;
const ZOOM_START_PHONE = 1, ZOOM_START = 1.15;
const KEY_PAN_PX = 60;                  // px an arrow key moves the map
const MAX_DPR = 2;                      // the canvas pixel ratio is at most this
const SHARE_SHIFT = 0.2;                // a Leader on its colony's tile: both drawn this share of a tile aside
const GROUND_CACHE_PX = 64;             // px of a tile in the cached ground layer
const FOG_CACHE_PX = 4;                 // px of a tile in the fog layer (drawn smoothed: soft edges)

// ── animation and messages ──
const STEP_MS = 150;                    // a Leader's step on the map
const CAMERA_GLIDE_MS = 300;            // the camera's glide to a Leader
const TOAST_MS = 2600;                  // a toast stays this long
const TOAST_WAY_MS = 7000;              // session 11b: a refusal's toast with its way-out button stays this long
const TOAST_MAX = 2;                    // toasts on screen at once (docs/game-ui.md rule 11)
const TOAST_WAIT_MAX = 4;               // toasts kept back while a window is open (the newest), shown when it closes
const BANNER_MS = 2200;                 // a cheat's banner

// ── the end of a chapter, the atlas, the mentor (session 5b: sim/chapter.js, ui/results.js, ui/atlas.js, ui/mentor.js) ──
const GAMES_MAX = 8;                    // saved games kept side by side (a finished one makes room, sim/games.js)
const CHECKPOINT_WEEKS = 3;             // the starts of weeks kept for "Try again from a checkpoint" (the newest first)
const HINT_READ_MS = 2000;              // a mentor's hint counts as seen after this long on screen (docs/game-ui.md rule 14)
const ATLAS_TOAST_MS = 60;              // new atlas cards opened within this many ms make one toast

// ── sound (session 8c: core/audio.js, ui/sounds.js) ──
const SOUND_VOL = 0.7;                  // the effects' shared volume under the master gain (1 = full)
const SOUND_IDLE_MS = 15000;            // no sound this long: the audio context rests (a phone's CPU), the next sound wakes it
const SOUND_LOG_MAX = 300;              // effects kept in AudioEngine.played (the checks)
const SOUND_MAX_PER_S = 8;              // at most this many effects start in a second
const SOUND_GAP_DEFAULT_MS = 120;       // an effect does not start again sooner than this
const SOUND_GAP_MS = { tap: 60, step: 0, place: 50, bHit: 90, bMove: 150, day: 600, warn: 900, wrong: 250, atlas: 1500 };
const SOUND_STEP_EVERY = 2;             // a quiet step sound on every Nth step of a Leader on the map

// ── the fossil map and the fossil bed (session 10d, HMM3's obelisks, puzzle map and Grail: sim/fossils.js) ──
const FOSSIL_MAP_SHOW = 3;              // fossils studied (different ones, by any Leader) that mark the fossil bed on the map
const FOSSIL_MAP_COLS = 4, FOSSIL_MAP_ROWS = 3;   // the fossil map's pieces: columns × rows (each fossil uncovers its share)
const FOSSIL_PIECE_TILES = 3;           // map tiles across one piece: the picture shows 12 × 9 tiles around the bed

// ── the finale "Life on the whole Earth" (session 16i: ui/finale.js; spec/chapter6.md › 15.1) ──
const FINALE_THAW_MS = 10000;           // part 1: the thaw plays on chapter 6's map this long
const FINALE_GLOBE_STEP_MS = 800;       // part 2: each era's place fills the globe with its colour in this long, one after another
const FINALE_PATH_STEP_MS = 450;        // part 3: the six pictures of the path of life come one after another, this far apart
const FINALE_HOLD_MS = [2500, 2500, 4500, 4500];   // parts 1–4: how long a part stays once it is done, then the next comes by itself
