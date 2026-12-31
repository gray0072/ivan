'use strict';

// Starglass — every tuning number of the game (AGENTS.md › Game constants). Units are in the comments. Tables of content
// (creatures, buildings, spells) live in data/. Used by sim/, render/ and ui/.

const SAVE_VERSION = 1;
const DEFAULT_DIFFICULTY = 'medium';
const DIFFICULTY = {               // spec/../SPEC.md › Difficulty
  easy:   { name: 'Easy',   stock: 1.5, guards: 0.7,  regent: 0.6, firstAttackDay: 21, undo: Infinity },
  medium: { name: 'Medium', stock: 1,   guards: 1,    regent: 1,   firstAttackDay: 16, undo: 1 },
  hard:   { name: 'Hard',   stock: 0.7, guards: 1.25, regent: 1.5, firstAttackDay: 8,  undo: 0 }
};
const SETTINGS_DEFAULTS = { hints: true, battleSpeed: 1, music: true };
const RESOURCES = ['gold', 'timber', 'stone', 'glass', 'copper', 'stardust', 'frostsalt'];
const ARMY_SLOTS = 6;              // stacks of a hero or a garrison
const WEEK = 7;                    // days

// ── the map view ──
const TILE = 32;                   // CSS px of a logic tile at zoom 1 (never drawn as a square: spec/look.md)
const ZOOM_MIN = 0.6, ZOOM_MAX = 1.6;

// ── the page ──
const CURSOR_HIDE_MS = 2000;       // a still mouse hides in fullscreen after this

// ── the adventure and the economy (session 1c; used by sim/, the bot and the screens) ──
const OIL_BASE = 24;               // lamp oil of a day + the speed of the slowest stack
const OIL_CARRY = 4;               // oil left in the evening that warms the camp: carried over at most
const OIL_DAWN = 1.1;              // × oil on a day of dawn
const ROAD_OIL = 1;                // oil of a step on a road, the least a step can cost (the ground is in data/terrain.js)
const DIAGONAL = 1.5;              // × the cost of a diagonal step
const SIGHT = { hero: 6, castle: 8, mine: 3, lamp: 20, noon: 1, eclipse: -2 };   // tiles
const HERO_LIMIT = 6;              // heroes of one side
const HERO_PRICE = 1700;           // gold for a hero in the tavern
const SKILL_LIMIT = 6;             // different skills of one hero
const CARRY = { spells: 6, level: { m2: 4, m3: 7, m4: 9, m5: 11, m6: 12 } };   // what Ilva takes to the next mission: spells, and her level at most (sim/carry.js)
const SPELL_LIMIT = 14;            // spells a hero knows
const LEVEL_FIRST = 600, LEVEL_STEP = 1.25;   // experience to level 2; each next step × this
const XP_PER_HP = 0.75;            // experience for a point of health beaten
const BREATH_GLOW = 8;             // glow for a point of Breath
const GLOW_DAY = 0.2;              // part of the glow that comes back overnight (all of it in an own castle)
const GUARD_GROWTH = 0.05;         // neutral guards per week
const GUARD_WORDS = [[5, 'a few'], [12, 'a handful'], [25, 'a band'], [50, 'a crowd'], [100, 'a throng'], [Infinity, 'a host']];   // up to n
const PARLEY_RATIO = 3;            // a guard this many times weaker than the hero may talk instead of fight
const PARLEY_JOIN = 0.4, PARLEY_LEAVE = 0.7;   // which share of such guards joins; up to which share leaves; the rest fights
const PARLEY_PRICE = 0.5;          // × the price of the creatures that want to join
const STREAK_MAX = 2;              // a working gives +1 for each week it is lit without a break, at most this
const DWELLING_WEEKS = 2;          // a dwelling on the map never holds more than so many weeks of growth
const WALL_GROWTH = 0.15;          // growth of a castle per wall level
const LAMP_GROWTH = 0.5;           // growth of a castle with the Great Lamp
const UPGRADE_FEE = 1;             // × the difference of the prices when a stack is upgraded
const MARKET_RATE = [0, 0.4, 0.5, 0.58, 0.64, 0.7];   // what the market gives of the full worth, by castles held (5+ = the last)
const LOST_DAYS = 7;               // days without a castle until the mission is lost
const TAVERN_OFFER = 2;            // heroes who wait in the tavern
const WATCH_SIGHT = 13;            // tiles a watchtower shows
const WELL_OIL = 5;                // oil a well gives, once a day for a hero

// ── the Regent (sim/regent.js) ──
const REGENT_CAPTAINS = 3;         // captains he keeps when the mission does not say
const REGENT_RETURN = 7;           // days until a beaten captain can be hired again
const REGENT_EDGE = { guard: 1.35, castle: 1.25, hero: 1.2 };   // how much stronger a captain must be before he starts a fight
const REGENT_HOME = { peace: 0.6, war: 0.35 };   // the part of all his troops that stays in the castle, before and after his first attack day
const REGENT_UNPAID = 3000;        // gold of creatures free to hire above which he pays them before a second captain
const REGENT_DISTANCE = 10;        // tiles round a castle of the player where he wants nothing before his first attack day
const REGENT_FEAR = 1.5;           // an enemy hero this much stronger in sight sends a captain home
const REGENT_REST = 0.45;          // below this part of what his side could give him a captain goes home for troops
const REGENT_FORGET = 4;           // days he remembers where a hero was seen
const ORDER_CHART = 3;             // tiles on both sides of a road that is on his maps (an order of the mission: sim/orders.js)
const ORDER_SAVE = 3;              // days before an order from which the Regent lays the pay of its captain aside
const ORDER_LATE = 3;              // days after the day he was due on which a captain gives up an order
const REGENT_BREAK = { easy: 7, medium: 0, hard: 0 };   // days after his first attack day from which a captain fights the guards that stand between him and a castle
const MARCH = {                    // two captains against one castle (sim/regent-march.js)
  notice: { easy: 0, medium: 4, hard: 3 },   // days between the news and the storm at least; 0 = never two
  second: 0.8,                     // the part of the second one's strength that counts: they storm one after the other
  least: 0.25,                     // the weaker one has at least this part of the other's strength
  beside: 4,                       // tiles between them at the walls
  wait: 2                          // days one waits there for the other
};
const REGENT_STORE = 16;           // goods of a kind he keeps for his buildings at most; the rest goes to the market when creatures wait for their pay
const REGENT_ACTS = 14;            // moves and visits of one captain in a day at most (a stop for a mistake, not a rule)

// ── the map picture (session 1a) ──
const CHUNK = 256;                 // ground px of a painted chunk (8 tiles)
const CHUNK_PAD = 2;               // px a chunk is painted wider on each side, so that no seam shows
const GROUND_CACHE_MP = 26;        // megapixels of painted chunks kept (a phone and a desktop alike)
const PAINT_MS_BUSY = 5;           // ms of painting a frame while the camera moves
const PAINT_MS_IDLE = 22;          // … and while it stands
const DRAG_START = 7;              // CSS px a pointer moves before it drags the map
const DRAG_GLIDE = 0.0042;         // 1/ms: how fast the glide after a drag dies away
const LONG_PRESS_MS = 480;         // a press this long asks "what is it?"
const KEY_PAN = 0.9;               // CSS px a ms with the arrow keys
const HERO_STEP_MS = 190;          // a hero walks one tile
const FOG_REDRAW_MS = 90;          // the fog drifts at this pace

// ── the screens (session 1d) ──
const TOAST_MS = 2600;             // a short line that needs no answer
const TOAST_LEAST_MS = 1500;       // … when another line waits
const TOAST_LETTER_MS = 42;        // … and longer for a long line: ms a letter
const TOAST_WAIT = 5;              // lines that wait at most: the oldest short one goes first
const NEWS_MS = 6500;              // a line of news over the map
const FACE_PX = 44, FACE_CUT = 26; // a portrait: so many px of the hero's figure of the map, cut so far above the feet
const REGENT_WALK_MS = 1100;       // his captain's walk is shown at most so long
const SLICE_MS = 12;               // the Regent thinks so long, then the page breathes
const IDLE_OIL = 4;                // a hero with less oil has done his day
const SAVE_SLOTS = 3;              // places for games saved by hand
const HINT_READ_MS = 2500;         // a hint counts as read after so long on the screen
const CHEAT_STOCK = { gold: 20000, timber: 40, stone: 40, glass: 20, copper: 20, stardust: 20, frostsalt: 20 };

// ── battle (sim/battle.js, sim/battleai.js; creatures in data/units.js, spells in data/spells.js) ──
const FIELD_W = 13, FIELD_H = 9;   // hexes of the battlefield
const BATTLE = {
  ratioMin: 0.35, ratioMax: 3,     // the clamp of (10 + attack) / (10 + defence)
  farHexes: 7, farShot: 0.5,       // a shot beyond this many hexes does this share
  answer: 0.4,                     // an answer does this share of a strike: so many small blows are worth as much as one huge one, and a mixed army as a mass of one kind
  shooterMelee: 0.35,              // a shooter that has to strike by hand
  wallShot: 0.5,                   // a shot at somebody behind a standing wall
  defend: 0.8,                     // damage taken by a stack that defends, until its next turn
  spiritMax: 3, spiritChance: 0.05, // chance per point to act again (above 0) or to hesitate (below 0)
  noonShot: 0.1, eclipseRegency: 0.1, dawnSpirit: 1,   // the sky phases
  noonLight: 0.2,                  // Light spells at noon
  phaseGlow: 2,                    // glow a spell costs less in the phase of its school
  veteranHp: 1.15,                 // health of a "veteran" stack
  peoplesFree: 2,                  // peoples in an army before its spirit falls
  obstacles: [3, 8],
  lossK: 0.72, lossPow: 2.3,       // Battle.estimate: the share of an army lost = K × (enemy strength / yours) ^ pow (battle-balance.js measures it)
  maxRounds: 40,                   // then the attacker goes home with what he has
  tacticsColumns: 1,               // extra columns to deploy in, per step of Tactics
  wallColumn: 9, gateRow: 4,
  wallParts: [[0, 1], [2], [3], [5, 6], [7, 8]],            // rows of the five parts of a wall
  wallHits: [0, 2, 3, 4], gateHits: [0, 3, 3, 4],           // blows a part stands, by the level of the walls
  turretRows: [[], [2], [2, 6], [2, 6, 4]],                 // where the turrets stand, by level
  turretDamage: [0, 18, 22, 30],   // damage of one turret's shot, by level
  wallStrength: [1, 1.25, 1.4, 1.7]       // Battle.strength: how many times the troops behind a wall are worth, by level (measured: a mixed army against a mixed one)
};
const FORESEE = { easy: 0.45, fair: 0.85, hard: 1.25 };     // Battle.estimate: the enemy's strength over yours, up to which a fight is called that
const BATTLE_SPEEDS = [1, 2, 4];   // the speed button of the battle screen

// ── sound and music (session 1g; core/audio.js, ui/sounds.js) ──
const SOUND_VOL = 1.25;            // all effects
const MUSIC_VOL = 0.42;            // the music: it stays behind the effects
const MUSIC_ECHO = 0.32;           // its share of echo
const SOUND_LOUD = { small: [-34, -28], mid: [-27, -20], large: [-21, -15] };   // LUFS (the loudest 0.4 s) an effect of a size may have
const MUSIC_LOUD = [-31, -24];     // LUFS of a minute of any piece
const SOUND_GAP_MS = 45;           // the same effect again only after this
const SOUND_VOICES = 12;           // effects at the same time
const SOUND_IDLE_MS = 5000;        // silence after which the audio thread rests
const MUSIC_FADE = 1.6;            // s a piece takes to fade out
const MUSIC_AHEAD = 1.2;           // s the notes are handed over in advance
const MUSIC_TAIL = 4;              // s the last notes ring on before a rest
const MUSIC_AWAY_MS = 240000;      // nobody has touched the game for so long: the music stops until the next touch

// ── the river, the wayside and the map spells (session 2a) ──
const PHASE_DAYS = 24;             // days a way over ground that hangs on the sky may plan ahead
const POST_SIGHT = 7;              // tiles an ice post shows
const VILLAGE = { folk: 6, gold: 350 };   // what a village gives once a week: creatures of the first home or gold
const TOLL_GOLD = 500;             // the box of a toll house, once a week, for whoever comes first
const LODGE_SPELLS = { yrsa: ['rime', 'icicle'] };   // what a hero who joins on the map knows already
const BEACON_OIL = 8;              // oil a hero needs for Beacon; the spell takes all that is left of the day
const LAMP_REACH = 3;              // Guiding Lamp may be set this many times its own circle away from the hero
const FREEZE_MS = 2600;            // the river freezes or thaws on the screen
