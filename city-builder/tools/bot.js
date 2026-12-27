#!/usr/bin/env node
'use strict';

// City Builder — a bot that plays whole cities in Node, through the game's own functions (placeCheck, placeBuilding,
// applyLine, upgrade, repairAll, cityUpdate), under profiles that take different sides of the game's choices. It is the
// balance meter of the game: a rule or a number changes -> run it before and after and compare the tables.
//
//   node city-builder/tools/bot.js                       every profile x 3 difficulties x 5 seeds (about 10 min)
//   node city-builder/tools/bot.js --quick               2 seeds, 240 months at most (about a minute)
//   node city-builder/tools/bot.js --profile careful,noParks --difficulty hard --seeds 8 --months 480
//   node city-builder/tools/bot.js --trace careful --difficulty medium --seed 3     one city, a line every year
//   node city-builder/tools/bot.js --timeline careful    what the player does at minutes 1, 5, 15, 30 (medium)
//   node city-builder/tools/bot.js --json                the rows as JSON (for a diff between two versions)
//   node city-builder/tools/bot.js --list                the profiles and what each one does
//   --set TAX_PER_RESIDENT=15,DRAW_BASE=3     a what-if: other numbers for constants.js (nothing is written)
//   --eval "BUILDINGS.park.upkeep = 15; DIFFICULTY.medium.startMoney = 6000"   … and for the data tables
//   --eval @some/file.js    … or a file of JS run in the game's context (a mechanic tried out)
//   --map river,lakes,forest,plain    the kinds of map (default river): a row for each, and its name in the first column
//   --times     the twelve slowest cities
//   --buys      per city the months of its titles and of every big purchase with the money left after it, and when its longest
//               stretch with nothing to do ended
//   --jobs N    cities played at once, each in its own process (default 6, the rule of docs/super-mode-rules.md)
//
// What the table says, per profile x difficulty (medians over the seeds):
//   Vil / Town / City / Big / Metro   the month each title came ("-" = not within --months); n/N = seeds that reached Metropolis
//   min     real minutes to Metropolis for a player at ▶ who stops the time when a month's builds take longer than the
//           month (BOT_ACTION_SECONDS per build) / for one who always builds under ⏸ and lets the months run at ▶▶▶;
//           acts = the builds, upgrades and tax changes up to Metropolis
//   resc    cities the region had to help (no city ends: debt closes its dearest buildings, sim/city.js regionHelps)
//   debt    months with money below zero before Metropolis
//   $last   the last month before Metropolis in which the bot wanted to build and the money said no: from then on
//           money decides nothing
//   $@M     money at Metropolis;  $/mo  the monthly balance then;  +24  money two years later (does money still matter?)
//   happy   average happiness of the houses at the end
//   idle    share of the months before Metropolis in which the bot found nothing to do but wait
//   wait    the longest run of months before Metropolis with nothing to build for this profile / with nothing at all: no
//           sensible thing on offer to any player (offer() below: no home, job, service, upgrade or attraction that is
//           needed, open and affordable). The first is the profile's patience, the second the game's fault
//   upk%    the upkeep's share of the income from Town to Metropolis;  3rd  cities with a building of the third level before Metropolis
//   land    share of the map's land under buildings and roads at Metropolis (or at the end)
//   safe%   the fire stations' upkeep and price and all repairs and rebuilding, as a share of the income from Town to Metropolis
//   fires / burnt / flood   buildings that caught fire / burned down / were damaged by a flood, per city
//   (the wishes have a table of their own, printWishes)
//   built   what stood at the end (H houses by level, I clinics and hospitals, S shops, F factories, P parks, E fire stations, C schools,
//           M stadiums, A airports, T the hall's level, L landmarks, O offices, B the harbour's level, G hotels, W walls, b beaches, ^ upgrades bought, R road tiles)
// The second table is about the titles and what they are saved for; its columns are explained over it. A profile with
// `capital` plays on to the last title, the others two years after Metropolis.
// Profiles with a `mistake` make one at its moment and put it right as the card does (wayOut, takeWay, Move, Rebuild all);
// a second table says what it cost: later (Metropolis against careful with the same seed), the residents lost at the worst,
// and the months until as many were back after the repair (spec/plan-2.md § 7.5 has the targets).
//
// A profile is a plain object in PROFILES below: copy one, change the fields, give it a name and a `note`. The fields
// are explained at DEFAULTS. Add a profile whenever the game gets a new choice: one that takes each side of it, and one
// that ignores the mechanic (it should lose something, or the mechanic decides nothing).
//
// How the bot plays: it plans a street grid from the end of the highway (a street every 3rd row, a cross street every
// 10th column, so every lot touches a street), builds a segment when it runs out of lots, and once a month (the game
// stopped) it repairs, builds homes while the old ones are filling, keeps jobs for the homes it has, puts a park, a
// shop, a school, a fire station where houses lack one, buys the upgrades its profile wants and sets the tax. For the
// titles it saves for the project (`projects`, `prefer`), keeps land free for the big buildings, and buys the hall, the
// landmarks and what else draws people as the money allows (`bigThings`); what is left over makes the city happier (`polish`). It has
// no lookahead and no tricks: a decent first-time player, the same every run of a seed.

const os = require('os');
const { fork } = require('child_process');
const load = require('./sim-load');

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };

const BOT_ACTION_SECONDS = 3;     // a build, an upgrade or a tax change by a player who knows what to do
const SIM_DT = 0.25;              // s of game time per cityUpdate call (fires and trucks need small steps)
const OFFER_DRAW = 2;             // a thing on offer counts as sensible when it brings this many newcomers a month (offer())
const PAYBACK = 36;               // months in which a harbour or a hotel must have earned its price (its upkeep taken off) to be bought …
const PAYBACK_SOON = 12;          // … and in which it is bought before the money is put by for a project
const AHEAD_JOB = 120;            // $ in two years a job may cost that is made only for the trains of the station (workAhead)
const FEST_SMALL = 1.8;           // a festival for at most so many months of the balance is held even while the money is put by for a project
const RESERVE_EACH = 5, RESERVE_LEAST = 200;   // $ kept in hand for every resident, and at least, up to the profile's `reserve`: a fixed $1 500 is a year's income of a hamlet, and stopped it
const STREET_EVERY = 3;           // a street every 3rd row: two rows of lots between two streets
const CROSS_EVERY = 10;           // a cross street every 10th column

// ---------- the profiles ----------
const DEFAULTS = {
  note: '',
  start: 6,            // homes built in the first month
  expand: 3,           // homes built in a month at most
  fill: 0.8,           // … and only while the homes are this full (0 = build whenever there is money)
  reserve: 1500,       // $ never spent on growth, at most: a small city keeps RESERVE_EACH for every resident
  jobs: 'mix',         // where the jobs come from: 'factory', 'shop' or 'mix' (shops where houses lack one, else factories)
  jobMargin: 0.25,     // jobs kept above the workers the homes can hold
  ahead: 0,            // … or above those of the newcomers of so many months, however many homes stand empty (0: every home counts)
  zoned: true,         // factories in their own district, out of smoke's reach of the homes
  parks: true,         // a park for every house ('need': only for those that do not grow without one)
  shops: true,         // a shop in reach of every house (happiness)
  school: true,        // schools once the city is a Town
  fire: true,          // fire stations once the city is a Village
  stadium: false,      // a stadium once the city is a City
  airport: false,      // an airport after Metropolis
  upgrades: [],        // building types given every level as soon as allowed and affordable
  crowd: 'mix',        // a crowded service whose houses want more: 'mix' its next level, or one more of it while the level is
                       // too dear; 'level' only the level (it saves for it), one more only where there is none; 'more' only one
                       // more; 'none' nothing, a service in reach is enough
  tax: 9,              // a fixed rate, or 'squeeze' (the highest rate that still lets the growing houses grow), or
                       // 'late' (9 % until Metropolis, then the highest rate at which nobody leaves), or 'card' (it begins at 14 % and
                       // takes one percent off while the budget card says that the next title waits for people)
  waterGap: 4,         // tiles kept between a building and the water (a flood reaches 3)
  embank: false,       // walls along the shore near the buildings (with waterGap 0)
  repair: true,        // repair damage and rebuild ruins
  guard: true,         // a building with upkeep only when the monthly balance carries it
  riverside: false,    // the homes go towards the river instead of round the highway's end
  bridges: true,       // streets may cross the water when the bank is full (a bridge costs 5 roads)
  projects: 'save',    // the project of the next title: 'save' puts money by for it from 40 % of the title's residents on,
                       // 'late' looks at it only when the residents are there, 'none' never buys one
  prefer: [],          // which project where there is a choice: types, the first that fits (else the first on the card)
  hall: true,          // the hall and its levels as soon as they can be paid
  sights: true,        // the landmarks a title did not ask for, as the money allows (false: only when the Capital asks)
  plans: true,         // keeps land for the big buildings from the Village on
  clinic: true,        // H1: a clinic among the homes at Town, its hospital at City, more of them where apartment blocks wait for one (towers)
  beautify: false,     // H1: … and then into the next level of the services that make the homes round them happier
  centre: false,       // H1: hospitals as early as they can be paid, for a city that has only its own bank (false: when homes get scarce)
  polish: true,        // money nothing waits for goes into happier services: the crowded ones up to a happiness of 90
  stack: true,         // from Big City on, or when there is no lot left, more work comes from the factories' next level
  // session E1: what the city lives on
  stackFrom: 4,        // … from this title on (stack)
  work: 'mix',         // what that work is: 'mix' the cheapest for its jobs, a factory's or an office's next level or a new office near a
                       // university; 'factory' only factories and their levels; 'office' offices first, and more universities for them
  harbour: true,       // a harbour and its port when they pay back in PAYBACK months (their road is built to the shore)
  hotels: true,        // hotels and grand hotels, as many as pay back in PAYBACK months
  wishes: true,        // answers the residents' wishes: what is asked for, where it is asked for
  festivals: 'spare',  // F1: the hall's festivals: 'spare' the dearest there is money for when nothing else waits for it, 'first' as soon as
                       // there is money for any, before the projects and everything else that is dear, 'none' never
  stars: false,        // S6: from the Metropolis on it works for all five stars, and plays on until it holds them
  // session S3: the land
  nature: 0,           // a home's lot is worth this many tiles of way for every point of happiness its water and trees give
  beaches: false,      // beaches on the free shore near the homes, where they are not at 100 yet
  fair: true,          // G2: the World Fair (false: it builds none, and the Capital does not ask for it either: what the fair is worth)
  halls: 'best',       // … its halls: the one that brings the most first, or 'worst'
  moreHalls: true,     // … and more of them than the Capital asks for, as the money allows
  square: true,        // G2: the Old Town Square where the most small houses stand or may stand, and cottages round it
  // session G3: the Central Station, the kinds of festivals, what a card says
  station: true,       // the Central Station (false: none), and work ahead of the people for its trains
  trains: 'best',      // … 'live' they always move in, 'day' they always come for the day, 'best' money while the homes are full or the money
                       // for the next title takes longer than its people
  fest: 'best',        // which festivals: 'people', 'money' (the Inventors' Show), 'happy' (the Games), 'best' money when the city waits for it, else people
  never: [],           // what it never builds: a type and its level, 'school1' a university
  byCard: false,       // spare money goes to the first row of the card "What can be upgraded now"
  chip: false,         // builds the work that the quiet chip of a stall asks for (sim/stall.js), one place a month
  groves: false,       // young trees on the lots beside the homes that nobody else can use, and in the middle of the blocks
  capital: false,      // played on to the Capital (else two years after Metropolis)
  learns: true,        // in debt with a month that loses money it takes the first way of the way-out card
  mistake: ''          // one of MISTAKES below, made at its moment
};
const PROFILES = {
  careful:    { note: 'the textbook city: homes with a park and a shop, factories apart, schools, fire stations, tax 9 %; saves for the titles\' projects, the hall, the landmarks; its streets cross the river when its bank is full', capital: true },
  oneBank:    { note: 'careful that never crosses the river: its towers are all the room it gets', bridges: false, centre: true, capital: true },
  across:     { note: 'careful without a clinic: three house levels and both banks (wide)', clinic: false, capital: true },
  noTowers:   { note: 'across that never crosses the river: neither tall nor wide', clinic: false, bridges: false, capital: true },
  zooFirst:   { note: 'careful, the zoo is its first landmark', capital: true, prefer: ['zoo'] },
  towerFirst: { note: 'careful, the TV tower is its first landmark', capital: true, prefer: ['tvTower'] },
  sport:      { note: 'careful, a stadium for the City and an arena for the Metropolis, never a university nor an airport', capital: true, prefer: ['stadium'], never: ['school1', 'airport0'] },
  science:    { note: 'careful, a university for the City and an airport for the Metropolis, never a stadium', capital: true, prefer: ['school', 'airport'], never: ['stadium0'] },
  noSave:     { note: 'careful that never saves: it looks at a project only when the residents are there', capital: true, projects: 'late' },
  noHall:     { note: 'careful without a hall until the Capital asks for it', capital: true, hall: false },
  noWishes:   { note: 'careful that never looks at a wish (one is granted only when it happens to build just that)', capital: true, wishes: false },
  oneSight:   { note: 'careful with one landmark until the Capital asks for the others', capital: true, sights: false },
  thrifty:    { note: 'only what a title asks for: no hall, no other landmark, no level where a neighbour will do, no wish, no festival', capital: true, wishes: false, festivals: 'none', clinic: false, hall: false, sights: false, crowd: 'more', stack: false, polish: false },
  noFestival: { note: 'careful that never holds a festival', capital: true, festivals: 'none' },
  noFair:     { note: 'careful without a World Fair, in a game whose Capital asks for none', capital: true, fair: false },
  hallsWorst: { note: 'careful that opens the halls that bring the fewest people first', capital: true, halls: 'worst' },
  noOldTown:  { note: 'careful without an Old Town Square', capital: true, square: false },
  // session G3
  noStation:  { note: 'careful without a Central Station', capital: true, station: false },
  trainsHome: { note: 'careful whose trains always bring people who move in', capital: true, trains: 'live' },
  trainsDay:  { note: 'careful whose trains always bring people for the day', capital: true, trains: 'day' },
  festPeople: { note: 'careful that holds only festivals that bring newcomers', capital: true, fest: 'people' },
  festMoney:  { note: 'careful that holds the Inventors\' Show whenever it can', capital: true, fest: 'money' },
  festHappy:  { note: 'careful that holds the Games whenever it can', capital: true, fest: 'happy' },
  noCard:     { note: 'careful whose spare money buys no level', capital: true, polish: false },
  card:       { note: 'noCard whose spare money goes to the first row of the card "What can be upgraded now"', capital: true, polish: false, byCard: true },
  taxCard:    { note: 'careful that begins at a 14 % tax and does what the budget card says about it', capital: true, tax: 'card' },
  tax7:       { note: 'careful at a 7 % tax', capital: true, tax: 7 },
  tax10:      { note: 'careful at a 10 % tax', capital: true, tax: 10 },
  tax12:      { note: 'careful at a 12 % tax', capital: true, tax: 12 },
  offHome:    { note: 'offices whose trains always bring people who move in', capital: true, prefer: ['school', 'airport'], work: 'office', stackFrom: 3, harbour: false, hotels: false, trains: 'live' },
  offDay:     { note: 'offices whose trains always bring people for the day', capital: true, prefer: ['school', 'airport'], work: 'office', stackFrom: 3, harbour: false, hotels: false, trains: 'day' },
  lazy:       { note: 'careful that buys only what the Capital asks for, the weakest halls first, and no Old Town Square', capital: true, square: false, moreHalls: false, halls: 'worst' },
  onlyFestivals: { note: 'careful that holds a festival whenever it can pay for one, the dearest first, and never saves for a title', capital: true, festivals: 'first', projects: 'late' },
  stars:      { note: 'careful that wants all five stars: from the Metropolis on it covers every building with a fire station, builds walls, plants trees and buys happiness; as a Capital it lowers the tax as far as the Rich star lets it', stars: true, beautify: true, capital: true },
  // session E1: what the city lives on
  industry:   { note: 'lives on factories: their levels before new land, a harbour and a port; no office, no hotel; a stadium and an arena', capital: true, prefer: ['stadium'], work: 'factory', stackFrom: 2, hotels: false },
  offices:    { note: 'lives on offices round its universities; no harbour, no hotel; a university and an airport', capital: true, prefer: ['school', 'airport'], work: 'office', stackFrom: 3, harbour: false, hotels: false },
  tourism:    { note: 'lives on its sights: hotels, a landmark before anything else that is dear, an amusement park first; no harbour', capital: true, prefer: ['amusement'], harbour: false },
  noEarn:     { note: 'careful without a harbour and without hotels: taxes are its only income', capital: true, harbour: false, hotels: false },
  noOffice:   { note: 'careful whose work comes from factories and their levels only', capital: true, work: 'factory' },
  noE1:       { note: 'careful that ignores everything of session E1: no harbour, hotel, office or high-tech plant', capital: true, harbour: false, hotels: false, work: 'old' },
  noProject:  { note: 'careful that buys no project, no hall and no landmark: a City by the schools it builds anyway, and never more', projects: 'none', hall: false, sights: false, plans: false },
  greedy:     { note: 'careful, but builds homes as fast as the money comes, without waiting for them to fill', expand: 12, fill: 0, reserve: 300 },
  slow:       { note: 'careful, one home a month', expand: 1, start: 3 },
  noParks:    { note: 'careful without parks (does the park matter?)', parks: false },
  noShopFx:   { note: 'jobs from factories only, no shop near the homes', jobs: 'factory', shops: false },
  shopsOnly:  { note: 'jobs from shops (and malls) only, no factory, no districts', jobs: 'shop', zoned: false, upgrades: ['shop'] },
  mixed:      { note: 'factories built among the homes (ignores smoke)', zoned: false, jobs: 'factory' },
  noFire:     { note: 'careful without fire stations: rebuilds what burns', fire: false },
  noSchool:   { note: 'careful without schools: houses stop at level 2', school: false },
  sprawl:     { note: 'cottages only: no parks, shops, schools or stations; growth by building more', parks: false, shops: false, school: false, fire: false, jobs: 'factory', expand: 12, fill: 0, reserve: 300 },
  highTax:    { note: 'careful at a 14 % tax', tax: 14, capital: true },
  lowTax:     { note: 'careful at a 5 % tax', tax: 5, capital: true },
  lowTaxBare: { note: 'a 2 % tax instead of parks and shops (homes + factories only)', tax: 2, parks: false, shops: false, jobs: 'factory' },
  squeeze:    { note: 'careful, the tax always as high as the growing houses allow', tax: 'squeeze' },
  lateTax:    { note: 'careful, and the highest tax nobody leaves at once it is a Metropolis', tax: 'late' },
  upgrader:   { note: 'careful + every upgrade as soon as allowed, a stadium, an airport', upgrades: ['park', 'shop', 'factory', 'fireStation', 'school', 'stadium', 'airport'], stadium: true, airport: true },
  luxury:     { note: 'upgrader with the squeeze tax: happiness turned into money', upgrades: ['park', 'shop', 'school', 'stadium'], stadium: true, tax: 'squeeze' },
  riverside:  { note: 'careful, but builds at the river with no gap and no walls (what do floods cost?)', riverside: true, waterGap: 0 },
  embanked:   { note: 'riverside with embankments along the built shore', riverside: true, waterGap: 0, embank: true },
  // session S3: the land
  nature:     { note: 'builds where the tint of the House tool is best: by the water behind walls and among the trees, parks only for the homes that need one', capital: true, waterGap: 0, embank: true, nature: 0.7, parks: 'need' },
  inland:     { note: 'careful under another name: four tiles from the water, the trees are only in its way', capital: true },
  beach:      { note: 'riverside with beaches on the shore in the place of walls: it repairs what a flood damages', riverside: true, waterGap: 0, beaches: true },
  planter:    { note: 'careful that plants a grove of four trees beside its homes instead of a new park', capital: true, groves: true, parks: 'need' },
  reckless:   { note: 'spends every dollar at once, services before the taxes can carry them, and does nothing about a debt (when does the region step in?)', guard: false, learns: false, reserve: 0, expand: 12, fill: 0, stadium: true, upgrades: ['park', 'fireStation', 'school', 'stadium'] },
  tall:       { note: 'levels instead of land: hospitals and towers on one bank, a crowded service gets its next level, work from factory levels', crowd: 'level', upgrades: ['factory'], ahead: 8, beautify: true, centre: true, bridges: false, capital: true },
  wide:       { note: 'land instead of levels: no level and no school, one more park or shop where they are crowded, more land', crowd: 'more', school: false, expand: 6 },
  crowded:    { note: 'careful that ignores the crowds: one service in reach of every house, as before session S2', crowd: 'none' },
  attract:    { note: 'careful + what draws people: a stadium, a university, an airport', stadium: true, airport: true, upgrades: ['school', 'stadium'] },
  noRepair:   { note: 'careful, never repairs or rebuilds, no fire stations', repair: false, fire: false },
  early:      { note: 'MISTAKE dear things too early: a stadium, a university, a second school and four fire stations at Town, whatever they cost a month', mistake: 'early' },
  taxShock:   { note: 'MISTAKE a 17 % tax from month 30 to 54, then back to 9 %', mistake: 'taxShock' },
  smoke:      { note: 'MISTAKE three factories among the first homes in month 10, moved away in month 34', mistake: 'smoke' },
  broke:      { note: 'MISTAKE upkeep above income: half a year after City the money is gone on an airport and upgrades the city cannot keep; it takes the first way of the card', mistake: 'broke' },
  brokeWait:  { note: '... the same, and the player does nothing about it: the region steps in', mistake: 'broke', learns: false },
  exodus:     { note: 'MISTAKE everybody leaves: at City a 20 % tax and four fifths of the work closed for ten months, then put right', mistake: 'exodus' },
  burnt:      { note: 'MISTAKE a quarter of 25 homes burns down a year after City; Rebuild all', mistake: 'burnt' },
  flood:      { note: 'MISTAKE 45 buildings flooded a year after City, noticed after three months; Repair all', mistake: 'flood' }
};

// ---------- one city ----------
// --set NAME=value,NAME=value and --eval "js": a what-if run with other numbers, nothing written to the game's files
const WHATIF = {
  set: Object.fromEntries((opt('--set', '') || '').split(',').filter(Boolean).map((p) => p.split('='))),
  eval: opt('--eval', '')
};
// --eval @file: the JS of a file: a mechanic of the plan tried before it is built
if (WHATIF.eval[0] === '@') WHATIF.eval = require('fs').readFileSync(WHATIF.eval.slice(1), 'utf8');
const ctx = load(WHATIF);
const g = ctx.api;
const N = g.MAP_SIZE;
// what the profile being played never builds (`never`): not open to it, for every question it asks
let never = [];
{
  const { unlocked, levelOpen } = g, levelName = new Map();
  for (const t in g.BUILDINGS) (g.BUILDINGS[t].levels || []).forEach((l, k) => levelName.set(l, t + (k + 1)));
  g.unlocked = (t) => unlocked(t) && !never.includes(t + 0);
  g.levelOpen = (l) => levelOpen(l) && !never.includes(levelName.get(l));
}
// the crowded services with the houses that want more of them: [{ b, need: [houses], load }], the fullest first. Run in
// the game's context, where it is fast
const crowdedNow = ctx.run(`((aim) => {
  updateEffects();
  const out = [];
  services.forEach((s, k) => {
    if (s.gives >= s.happy) return;
    const need = [];
    for (const i of s.tiles) {
      const h = run.occ[i] && fromMaps[s.b.type][i] === k + 1 ? run.byId.get(run.occ[i]) : null;
      if (h && h.type === 'house' && h.residents && h.happy < (h.level < HOUSE_TOP && placeLetsGrow(h) ? GROW_AT[h.level] + 2 : aim)) need.push(h);
    }
    if (need.length) out.push({ b: s.b, need, load: s.visitors / s.serves });
  });
  return out.sort((p, q) => q.load - p.load);
})`);
let live = null;      // the stats of the city being played (the game's events land here)
// the game's distToRect, idx, inMap and isFlooded, kept here too: a call into the vm context from outside it is some
// ten times slower, and the bot makes millions of them
const idx = (x, y) => y * N + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
function isFlooded(x, y) { const f = g.city.flood; return !!f && f.dist[idx(x, y)] >= 0 && f.dist[idx(x, y)] < f.level; }
function distToRect(px, py, x, y, w, h) {
  const dx = Math.max(x - px, 0, px - (x + w)), dy = Math.max(y - py, 0, py - (y + h));
  return Math.hypot(dx, dy);
}
// what is bought for BIG_BUY $ or more, by name: the owner wants something to buy during the whole game
const BIG_BUY = 5000, LATE_MINUTES = 20;
const watch = (fn, name, price) => {
  const was = g[fn];
  g[fn] = (...a) => { const cost = price(...a), done = was(...a); if (done && live && cost >= BIG_BUY) live.big.push(name(...a)); return done; };
};
watch('placeBuilding', (t) => g.BUILDINGS[t].name, (t) => g.BUILDINGS[t].price);
watch('placeCleared', (t) => g.BUILDINGS[t].name, (t) => g.BUILDINGS[t].price);
watch('upgrade', (b) => g.def(b).name, (b) => (g.nextLevelOf(b) || {}).price);
watch('openHall', (b, id) => id, (b) => g.hallPrice(b));
watch('holdFestival', (id) => id, (id) => g.festivalPrice(g.FESTIVALS.find((k) => k.id === id)));
g.GameEvents.on('milestone', (e) => { if (live) live.titles[e.index] = g.city.month; });
const METRO = g.MILESTONES.findIndex((m) => m.id === 'metropolis'), CAPITAL = g.MILESTONES.length - 1;
const CAPITAL_ALL = g.MILESTONES[CAPITAL].all.slice();
g.GameEvents.on('wish', (e) => { if (live) live.wishes.push({ kind: e.wish.kind + ':' + e.wish.type + e.wish.up, at: e.wish.at, done: null }); });
g.GameEvents.on('wishDone', () => { if (live) live.wishes[live.wishes.length - 1].done = g.city.month; });
g.GameEvents.on('rescued', () => { if (live) live.rescues.push(g.city.month); });
g.GameEvents.on('burnedDown', () => { if (live) live.burnt++; });
g.GameEvents.on('fire', () => { if (live) live.fires++; });
g.GameEvents.on('fireSpread', () => { if (live) live.fires++; });
g.GameEvents.on('floodDamage', (e) => { if (live) live.flooded += e.count; });
g.GameEvents.on('flood', () => { if (live) live.floods++; });

// exact: stop at maxMonths even when Metropolis came earlier (else the bot plays two more years after it)
function playCity(name, difficulty, seed, maxMonths, trace, exact, kind) {
  const P = Object.assign({}, DEFAULTS, PROFILES[name]);
  never = P.never;
  ctx.seed(seed * 7919 + 13);
  g.newCity(difficulty, seed, kind || 'river');
  g.MILESTONES[CAPITAL].all = CAPITAL_ALL.filter((n) => P.fair || n.type !== 'worldFair');
  const city = g.city, run = g.run;
  const dif = g.DIFFICULTY[difficulty];
  const hy = city.highwayY, ex = g.HIGHWAY_LEN;      // the first tile after the highway
  const stats = live = { big: [], starAt: {}, titles: [0], rescues: [], debt: 0, error: null, burnt: 0, fires: 0, flooded: 0, floods: 0, actions: 0, idle: 0, months: [], acts: {}, lastShort: 0, buys: [], wait: 0, dead: 0, levels: {}, income: 0, expense: 0, guard: 0, held: 0, heldMost: 0, pile: [], wishes: [], quiet: [] };
  const rng = g.seededRandom(seed * 31 + 5);

  // distance of every tile to the water (a flood's reach), and the side with more room for the factories
  const waterDist = new Int16Array(N * N).fill(99);
  {
    let ring = [];
    for (let i = 0; i < N * N; i++) if (city.terrain[i] === g.T_WATER) { waterDist[i] = 0; ring.push(i); }
    for (let d = 1; ring.length && d < 8; d++) {
      const next = [];
      for (const i of ring) {
        const x = i % N, y = (i / N) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!inMap(x + dx, y + dy)) continue;
          const j = idx(x + dx, y + dy);
          if (waterDist[j] > d) { waterDist[j] = d; next.push(j); }
        }
      }
      ring = next;
    }
  }
  let riverX = N;
  for (let x = 20; x < N; x++) if (city.terrain[idx(x, hy)] === g.T_WATER) { riverX = x; break; }
  const side = hy >= N / 2 ? -1 : 1;                   // the factories' side: the wider one (the lake is there too)
  let R = P.riverside ? { x: Math.max(ex + 4, riverX - 4), y: hy } : { x: ex + 5, y: hy };   // the homes gather here
  if (P.riverside && riverX === N) {      // no river there: the shore nearest to the highway's end
    let bestD = Infinity;
    for (let i = 0; i < N * N; i++) if (waterDist[i] === 2) { const x = i % N, y = (i / N) | 0, d = Math.hypot(x - ex - 5, y - hy); if (d < bestD) { bestD = d; R = { x, y }; } }
  }
  const A = P.zoned ? { x: ex, y: clampN(hy + side * 15) } : R;                               // the factories here
  function clampN(v) { return Math.max(1, Math.min(N - 2, v)); }
  const rel = (y) => (y - hy) * side;                  // rows towards the factories' side
  // a zoned city keeps the homes at rows <= 5 and the factories at rows >= 10: 4.5 tiles apart, out of the smoke
  const zoneOf = (x, y, h) => !P.zoned ? 'any' : rel(y) <= 5 && rel(y + h - 1) <= 5 ? 'res' : rel(y) >= 10 && rel(y + h - 1) >= 10 ? 'ind' : 'buffer';

  // ----- the street plan -----
  const mod = (a, m) => ((a % m) + m) % m;
  const isStreet = (x, y) => mod(y - hy, STREET_EVERY) === 0 || mod(x - ex, CROSS_EVERY) === 0;
  const segments = [];
  for (let y = mod(hy, STREET_EVERY); y < N; y += STREET_EVERY) {
    const xs = [0];
    for (let x = mod(ex, CROSS_EVERY); x < N; x += CROSS_EVERY) if (x > 0) xs.push(x);
    if (xs[xs.length - 1] !== N - 1) xs.push(N - 1);
    for (let k = 0; k + 1 < xs.length; k++) segments.push(g.lineTiles(xs[k], y, xs[k + 1], y));
  }
  for (let x = mod(ex, CROSS_EVERY); x < N; x += CROSS_EVERY) {
    for (let y = mod(hy, STREET_EVERY); y + STREET_EVERY < N; y += STREET_EVERY) segments.push(g.lineTiles(x, y, x, y + STREET_EVERY));
    const y0 = mod(hy, STREET_EVERY);
    if (y0 > 0) segments.push(g.lineTiles(x, 0, x, y0));
  }
  // F1: a player who builds no bridge ends his street at the water: the parts of a segment on each side of it
  if (!P.bridges) for (const s of segments.splice(0)) {
    let part = [];
    for (const t of [...s, null]) {
      if (t && city.terrain[idx(t[0], t[1])] !== g.T_WATER) { part.push(t); continue; }
      if (part.length > 1) segments.push(part);
      part = [];
    }
  }
  const segMid = (s) => ({ x: (s[0][0] + s[s.length - 1][0]) / 2, y: (s[0][1] + s[s.length - 1][1]) / 2 });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const last = METRO, goalAt = P.capital ? CAPITAL : METRO;      // the title the figures are counted to, and the one it plays for
  // land kept free for the big buildings, as a player who plans would: [{ x, y, w, h }]; keptAt: 1 on its tiles
  const sites = [], keptAt = new Uint8Array(N * N);
  function act(kind) { stats.actions++; stats.acts[kind] = (stats.acts[kind] || 0) + 1; monthActs++; }
  let monthActs = 0, grew = false, short = false;   // short: the bot wanted something this month and the money said no

  const freeTile = (x, y) => inMap(x, y) && !keptAt[idx(x, y)] && city.terrain[idx(x, y)] !== g.T_WATER && !run.occ[idx(x, y)] && !city.road[idx(x, y)];
  const linkedAt = (x, y) => inMap(x, y) && run.linked[idx(x, y)] === 1;
  function touchesRoad(x, y, w, h) {
    for (let i = x; i < x + w; i++) if (linkedAt(i, y - 1) || linkedAt(i, y + h)) return true;
    for (let j = y; j < y + h; j++) if (linkedAt(x - 1, j) || linkedAt(x + w, j)) return true;
    return false;
  }
  let gap = P.waterGap;
  // a lot: free land of w x h next to a connected street, off the planned streets (unless `anywhere`)
  function lotOk(x, y, w, h, anywhere) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (!freeTile(i, j) || isFlooded(i, j)) return false;
      if (!anywhere && isStreet(i, j)) return false;
      if (waterDist[idx(i, j)] < gap) return false;
    }
    return touchesRoad(x, y, w, h);
  }
  function lots(w, h, anywhere) {
    const out = [];
    for (let y = 0; y + h <= N; y++) for (let x = 0; x + w <= N; x++) if (lotOk(x, y, w, h, anywhere)) out.push({ x, y });
    return out;
  }
  const houses = () => city.buildings.filter((b) => b.type === 'house' && !b.ruin);
  const housesNear = (x, y, w, h, r) => houses().filter((b) => distToRect(b.x + 0.5, b.y + 0.5, x, y, w, h) <= r);
  // two masks, remade when something was built or removed: the tiles in a factory's smoke, and the corners where a
  // 2 x 2 factory would smoke on a house
  const smokeMask = new Uint8Array(N * N), harmMask = new Uint8Array(N * N);
  let maskKey = '';
  function masks() {
    const key = city.nextId + ':' + city.buildings.length;
    if (key === maskKey) return;
    maskKey = key;
    smokeMask.fill(0); harmMask.fill(0);
    for (const b of city.buildings) {
      if (b.ruin) continue;
      if (b.type === 'factory') {
        const r = g.def(b).effect.radius;
        for (let y = Math.max(0, b.y - r - 1); y <= Math.min(N - 1, b.y + r + 2); y++) for (let x = Math.max(0, b.x - r - 1); x <= Math.min(N - 1, b.x + r + 2); x++)
          if (distToRect(x + 0.5, y + 0.5, b.x, b.y, 2, 2) <= r) smokeMask[idx(x, y)] = 1;
      } else if (b.type === 'house') {
        const r = g.BUILDINGS.factory.effect.radius;
        for (let y = Math.max(0, b.y - r - 2); y <= Math.min(N - 1, b.y + r + 1); y++) for (let x = Math.max(0, b.x - r - 2); x <= Math.min(N - 1, b.x + r + 1); x++)
          if (distToRect(b.x + 0.5, b.y + 0.5, x, y, 2, 2) <= r) harmMask[idx(x, y)] = 1;
      }
    }
  }
  const smoky = (x, y) => { masks(); return smokeMask[idx(x, y)] === 1; };
  const harms = (x, y) => { masks(); return harmMask[idx(x, y)] === 1; };

  // builds the planned street nearest to `anchor` that opens lots (of a zone); false when the money or the map is out
  function extend(anchor, zone, w, h) {
    let best = null, bestScore = Infinity;
    for (const s of segments) {
      let todo = 0, cost = 0, touch = false, blocked = false, yieldLots = 0;
      for (const [x, y] of s) {
        const i = idx(x, y);
        if (run.linked[i]) { touch = true; continue; }
        if (city.road[i]) continue;
        const water = city.terrain[i] === g.T_WATER;
        if (run.occ[i] || keptAt[i] || (water && !P.bridges)) { blocked = true; break; }
        todo++;
        cost += water ? g.BRIDGE_PRICE : g.ROAD_PRICE + (city.terrain[i] === g.T_FOREST ? g.FOREST_CLEAR_PRICE : 0);
        if (linkedAt(x + 1, y) || linkedAt(x - 1, y) || linkedAt(x, y + 1) || linkedAt(x, y - 1)) touch = true;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const lx = x + dx, ly = y + dy;
          if (!freeTile(lx, ly) || isStreet(lx, ly) || waterDist[idx(lx, ly)] < gap) continue;
          const z = zoneOf(lx, ly, 1);
          if (zone === 'res' ? (z === 'res' || z === 'any') && !(P.zoned && smoky(lx, ly)) : zone === 'ind' ? z === 'ind' || z === 'any' : true) yieldLots++;
        }
      }
      if (blocked || !todo || !touch) continue;
      // a street with no lots of the zone is still worth it when it leads towards the anchor
      const score = dist(segMid(s), anchor) + (yieldLots ? 0 : 6);
      if (score < bestScore) { bestScore = score; best = { s, cost }; }
    }
    if (!best || city.money - best.cost < 0) return false;
    if (!g.applyLine('road', best.s)) return false;
    act('road');
    g.updateLinks();
    return true;
  }
  // the best lot by score (higher is better); streets are added until one exists (a few tries)
  let noLot = {};       // the searches that found nothing this month (the map or the money is out)
  function findLot(w, h, zone, anchor, score, filter) {
    const key = w + ':' + zone;
    if (noLot[key]) return null;
    for (let tries = 0; tries < 10; tries++) {
      let best = null, bestS = -Infinity;
      for (const l of lots(w, h, false)) {
        const z = zoneOf(l.x, l.y, h);
        if (zone === 'res' && !(z === 'res' || z === 'any')) continue;
        if (zone === 'ind' && !(z === 'ind' || z === 'any')) continue;
        if (zone === 'edge' && z === 'ind') continue;
        if (filter && !filter(l)) continue;
        const s = score(l);
        if (s > bestS) { bestS = s; best = l; }
      }
      if (best) return best;
      if (!extend(anchor, zone, w, h)) break;
    }
    noLot[key] = true;
    return null;
  }
  function build(type, l) {
    const c = g.placeCheck(type, l.x, l.y);
    if (!c.ok) return null;
    const b = g.placeBuilding(type, l.x, l.y);
    if (b) { act(type); g.updateLinks(); }
    return b;
  }
  const price = (type) => g.BUILDINGS[type].price + 40;          // with some forest to clear
  const net = () => city.stats.income - city.stats.expense;
  const spare = () => city.money - Math.min(P.reserve, Math.max(RESERVE_LEAST, RESERVE_EACH * city.stats.population));
  // the money put by for the next title's project: what is not needed for the city to go on leaves it alone (extra)
  let hold = 0;
  const extra = (d) => { const ok = spare() - hold >= d.price + 40 && carries(d.upkeep); if (!ok) short = true; return ok; };
  const carries = (upkeep) => !P.guard || !upkeep || net() >= upkeep * dif.upkeepMul * 1.2 || spare() >= upkeep * dif.upkeepMul * 24;
  // can the city carry one more of `type`: the price, and its upkeep out of the monthly balance (or two years of it in hand)
  function afford(type, d) {
    d = d || g.BUILDINGS[type];
    const up = (d.upkeep || 0) * dif.upkeepMul;
    const ok = spare() >= (d.price || 0) + 40 && (!P.guard || up === 0 || net() >= up * 1.2 || spare() >= d.price + up * 24);
    if (!ok) short = true;
    return ok;
  }
  // a building's next level as something to pay for: its price, and what it adds to the upkeep
  function step(b) { const up = g.nextLevelOf(b); return { price: up.price, upkeep: Math.max(0, (up.upkeep || 0) - (g.def(b).upkeep || 0)) }; }
  // does a house lack a working building of a type in its reach: a look into the game's effect maps, brought up to date
  // after every build of this turn
  let mapsAt = -1;
  function lacks(h, type) {
    if (mapsAt !== stats.actions) { mapsAt = stats.actions; g.updateLinks(); g.updateEffects(); }
    return g.effectMaps[type][idx(h.x, h.y)] === 0;
  }

  // a service where the most houses lack it
  function placeService(type, needers, radius) {
    if (!needers.length) return null;
    const d = g.BUILDINGS[type];
    const cx = needers.reduce((s, b) => s + b.x, 0) / needers.length, cy = needers.reduce((s, b) => s + b.y, 0) / needers.length;
    const count = (l) => needers.reduce((s, b) => s + (distToRect(b.x + 0.5, b.y + 0.5, l.x, l.y, d.w, d.h) <= radius ? 1 : 0), 0);
    const big = d.w > 2;
    let best = null, bestS = 0;
    for (const l of lots(d.w, d.h, big)) {
      if (P.zoned && !big && zoneOf(l.x, l.y, d.h) === 'ind') continue;
      const c = count(l);
      if (!c) continue;
      const s = c * 10 - Math.hypot(l.x - cx, l.y - cy);
      if (s > bestS) { bestS = s; best = l; }
    }
    return best ? build(type, best) : null;
  }

  // ----- the big buildings: land kept for them, the projects of the titles, the hall, the landmarks -----
  function keepLand() {
    const c = middle(), far = (l) => Math.hypot(l.x - c.x, l.y - c.y);
    const keep = (w, h, from) => {
      let best = null, bestS = -Infinity;
      for (const l of lots(w, h, true)) { const f = far(l), s = f < from ? -100 + f : -f; if (s > bestS) { bestS = s; best = l; } }
      if (!best) return;
      sites.push({ x: best.x, y: best.y, w, h });
      for (let y = best.y; y < best.y + h; y++) for (let x = best.x; x < best.x + w; x++) keptAt[idx(x, y)] = 1;
    };
    const small = sites.filter((s) => s.w === 3).length;
    if (city.milestone >= 2 && !sites.some((s) => s.w === 4)) keep(4, 8, 12);
    else if (small < 4) keep(3, 3, 4 + small * 3);
    if (sites.length >= 5) landKept = true;
  }
  // H1: a lot among the homes for the first clinic, before the streets are full
  let clinicSite = null;
  function keepClinic() {
    const c = middle();
    let best = null, bestS = Infinity;
    for (const l of lots(2, 2, false)) {
      const s = Math.hypot(l.x - c.x, l.y - c.y);
      if (s < bestS && !(P.zoned && zoneOf(l.x, l.y, 2) === 'ind')) { bestS = s; best = l; }
    }
    if (!best) return;
    clinicSite = best;
    for (let k = 0; k < 4; k++) keptAt[idx(best.x + (k & 1), best.y + (k >> 1))] = 1;
  }
  let landKept = false;
  const middle = () => { const hs = houses(), n = Math.max(1, hs.length); return hs.length ? { x: hs.reduce((s, h) => s + h.x, 0) / n, y: hs.reduce((s, h) => s + h.y, 0) / n } : R; };
  // a big building on its kept site, or on the best free lot
  function placeBig(type) {
    const d = g.BUILDINGS[type], k = sites.findIndex((s) => s.w === d.w && s.h === d.h);
    if (k >= 0) {
      const s = sites.splice(k, 1)[0];
      for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) keptAt[idx(x, y)] = 0;
      const b = touchesRoad(s.x, s.y, s.w, s.h) && build(type, s);
      if (b) return b;
    }
    const c = middle(), noisy = d.effect && d.effect.happy < 0;
    let best = null, bestS = -Infinity;
    for (const l of lots(d.w, d.h, d.w > 2)) {
      if (d.w <= 2 && P.zoned && zoneOf(l.x, l.y, d.h) === 'ind') continue;
      const s = (noisy ? -housesNear(l.x, l.y, d.w, d.h, d.effect.radius + 1).length * 100 : 0) - Math.hypot(l.x - c.x, l.y - c.y);
      if (s > bestS) { bestS = s; best = l; }
    }
    // no lot left for a small one: a new street has some (E1)
    if (!best && d.w <= 2) best = findLot(d.w, d.h, 'res', c, (l) => -dist(l, c));
    return best ? build(type, best) : null;
  }
  // H1: the bank is full to the last lot, as a tall city's is: homes, parks and shops that hold the fewest people make way for a
  // building near (cx, cy), the city's project or the clinic its blocks wait for
  function clearLot(type, c) {
    const d = g.BUILDINGS[type];
    let best = null, bestS = Infinity;
    for (let y = 0; y + d.h <= N; y++) for (let x = 0; x + d.w <= N; x++) {
      let s = Math.hypot(x - c.x, y - c.y) * 10, ok = true;
      const there = new Set();
      for (let k = 0; k < d.w * d.h && ok; k++) {
        const i = idx(x + (k % d.w), y + ((k / d.w) | 0)), b = run.occ[i] && run.byId.get(run.occ[i]);
        ok = city.terrain[i] !== g.T_WATER && !city.road[i] && !keptAt[i] && (!b || (['house', 'park', 'shop', type === 'fireStation' ? 'factory' : ''].includes(b.type) && !(b.up > 1) && b.level !== g.TOWER_LEVEL));
        if (ok && b && !there.has(b)) { there.add(b); s += 30 + (b.residents || 0) + (b.up ? 60 : 0); }
      }
      if (ok && s < bestS && touchesRoad(x, y, d.w, d.h)) { bestS = s; best = { x, y, there }; }
    }
    if (!best) return null;
    for (const b of best.there) { g.demolish(b); act('demolish'); }
    g.updateLinks();
    return build(type, best);
  }
  // G2: … the place the Next title card offers for it, where the fewest people live
  function clearFor(type) {
    const at = g.clearingFor(type), b = at && g.placeCleared(type, at.x, at.y);
    if (b) { act(type); act('demolish'); bought('cleared ' + at.list.length); g.updateLinks(); }
    return b;
  }
  // the next hall of the fair: the strongest that may be opened, or for one profile the weakest
  function openHall(b) {
    const left = g.hallsLeft(b).filter((h) => g.hallDraw(h) >= g.HALL_LEAST), hall = P.halls === 'worst' ? left[left.length - 1] : left[0];
    if (!hall || b.damaged || b.fire || b.closed) return false;
    if (Math.max(0, city.money) < g.hallPrice(b) - g.boxShare('worldFair', b, g.hallPrice(b)) + 60) { short = true; return false; }
    if (!g.openHall(b, hall.id)) return false;
    act('upgrade');
    bought(hall.id + '+' + g.hallDraw(hall));
    return true;
  }
  // G2: the Old Town Square: where the most small houses stand round it, or could (a free lot by a road counts a fifth), then a few cottages a
  // month on the free lots there
  let noSquare = false;
  const byRoad = (x, y) => linkedAt(x + 1, y) || linkedAt(x - 1, y) || linkedAt(x, y + 1) || linkedAt(x, y - 1);
  function oldTown() {
    if (!P.square || noSquare || !g.unlocked('oldTown')) return;
    let b = g.standing('oldTown');
    const d = g.BUILDINGS.oldTown, r = g.SQUARE_REACH, round = (x, y, fn) => { for (let v = Math.max(0, y - r); v <= Math.min(N - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(N - 1, x + r); u++) if (distToRect(u + 0.5, v + 0.5, x, y, 1, 1) <= r) fn(u, v); };
    if (!b) {
      if (spare() - hold * 0.5 < d.price || !carries(d.upkeep)) return;
      let best = null, bestV = g.SQUARE_PER * 3 - 0.01;
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
        if (!freeTile(x, y) || isFlooded(x, y) || !byRoad(x, y)) continue;
        let v = 0;
        round(x, y, (u, w) => { const h = run.occ[idx(u, w)] ? run.byId.get(run.occ[idx(u, w)]) : null; if (h) v += h.type === 'house' && h.level < g.BLOCK_LEVEL && h.residents ? 1 : 0; else if (freeTile(u, w) && byRoad(u, w)) v += 0.2; });
        if (v > bestV) { bestV = v; best = { x, y }; }
      }
      if (!best) { noSquare = city.month % 12 === 0 && city.milestone >= METRO; return; }
      b = build('oldTown', best);
      if (!b) return;
      bought('Old Town');
    }
    if (b.ruin || city.money < 0 || g.squareHomes(b.x, b.y).lived >= g.SQUARE_PER * g.SQUARE_MOST) return;
    const free = [];
    round(b.x, b.y, (u, w) => { if (free.length < 4 && freeTile(u, w) && byRoad(u, w) && !isFlooded(u, w)) free.push({ x: u, y: w }); });
    for (const l of free) if (spare() >= price('house')) build('house', l);
  }
  // G3: the Central Station, which of its trains, and work ahead of the people for them
  let noStation = false;
  function station() {
    if (!P.station || !g.unlocked('station')) return;
    const d = g.BUILDINGS.station, can = (price) => spare() - hold * 0.5 >= price;
    let b = g.standing('station');
    if (!b) {
      if (noStation || !can(d.price + 40) || !carries(d.upkeep)) return;
      b = placeBig('station') || clearFor('station');
      if (!b) { noStation = true; return; }
      bought('Central Station');
    }
    g.refreshStats();
    if (g.turnTrains(P.trains === 'best' ? (trainsEarn() ? 'day' : 'live') : P.trains)) act('trains');
    if (!g.isWorking(b)) return;
    for (let k = 0; k < 3; k++) {
      g.refreshStats();
      if (g.freeJobs() >= g.TRAIN_JOBS_PER * g.TRAIN_PEOPLE_MOST) break;
      let best = null, bestV = AHEAD_JOB;
      for (const f of city.buildings) {
        const up = g.nextLevelOf(f);
        if ((f.type !== 'factory' && f.type !== 'office') || !g.levelOpen(up) || f.ruin || f.damaged || f.fire || f.closed || (f.type === 'office' && !g.uniMap[idx(f.x, f.y)])) continue;
        const v = (up.price + 24 * (up.upkeep - (g.def(f).upkeep || 0))) / (up.jobs - g.def(f).jobs);
        if (v < bestV) { bestV = v; best = f; }
      }
      if (!best || !can(g.nextLevelOf(best).price) || !g.upgrade(best)) break;
      act('upgrade');
    }
  }
  // do the trains bring money (or people)? Money when nobody could move in, and when the money for the next title takes longer than its people
  function trainsEarn() {
    const next = g.nextTitle(), st = city.stats;
    if (!next || g.freeHomes().open < 2 * st.draw) return true;
    const rest = g.projects().reduce((s, p) => s + (p.done || p.stop ? 0 : p.rest), 0);
    return (rest - city.money) / Math.max(1, net()) > Math.max(0, next.pop - st.population) / Math.max(1, st.draw);
  }
  // … and the player who buys by the card "What can be upgraded now"
  function byCard() {
    for (let k = 0; k < 2; k++) {
      g.refreshStats();
      const r = g.upgradeList().find((q) => !never.includes(q.b.type + (q.b.up + 1)));
      if (!r || r.pay > 60 || !extra({ price: r.price, upkeep: 0 }) || !g.upgrade(r.b)) return;
      act('upgrade');
    }
  }
  // the next buy of a project as the card has it: the building itself, or its next level; must: at any upkeep
  function buyStep(p, must) {
    const b = p.b;
    if (p.stop) return p.stop === 'closed' && g.openCost(b) <= city.money && g.openBuilding(b);
    if (b && p.type === 'worldFair') return openHall(b);
    const d = b ? step(b) : g.BUILDINGS[p.type];
    if (Math.max(0, city.money) < d.price - g.boxShare(p.type, b, d.price) + 60 || (!must && !carries(d.upkeep))) { short = true; return false; }
    if (b) { if (!g.levelOpen(g.nextLevelOf(b)) || !g.upgrade(b)) return false; act('upgrade'); bought(g.def(b).name); return true; }
    const made = placeBig(p.type) || (p.type === 'worldFair' ? clearFor(p.type) : must && P.clinic ? clearLot(p.type, middle()) : null);
    if (made) bought(g.def(made).name);
    return !!made;
  }
  // the big things with the month of each and the money left
  const bought = (name) => stats.buys.push(name + ' ' + city.month + ' $' + Math.round(city.money / 1000) + 'k');
  // F1: the festivals. One that is there and dearer is waited for when it can be paid within a rest's months
  // (G3: of the kind that this player wants now; those that bring newcomers when there is none of it)
  const festKind = (k) => (k.pays ? 'money' : k.happy ? 'happy' : 'people');
  // money is what this city waits for: its homes are full, or the next project is more than half a year away
  function wantsMoney() {
    const next = g.nextTitle(), st = city.stats, bal = net();
    if (g.freeHomes().open < 2 * st.draw) return true;
    const left = next && !g.projectDone(next) ? g.projects().filter((p) => !p.done).sort((a, b) => a.cost - b.cost)[0] : null;
    return !!left && bal > 0 && (left.cost - city.money) / bal > 6 && st.population > next.pop * 0.5;
  }
  function festival() {
    const open = g.FESTIVALS.filter((k) => ['', 'money'].includes(g.festivalStop(k)));
    if (!open.length) return;
    const want = P.fest === 'best' ? (wantsMoney() ? 'money' : 'people') : P.fest, meant = open.filter((k) => festKind(k) === want);
    const list = meant.length ? meant : open.filter((k) => festKind(k) === 'people');
    for (let k = list.length - 1; k >= 0; k--) {
      const price = g.festivalPrice(list[k]), first = P.festivals === 'first';
      // a small one does not wait for the project: it costs less than two months of the savings
      const small = net() > 0 && price <= FEST_SMALL * net() && spare() >= price;
      if (first ? city.money >= price : small || extra({ price, upkeep: 0 })) { if (g.holdFestival(list[k].id)) { act('festival'); bought(list[k].name); } return; }
      if (!first && net() > 0 && (price + hold - spare()) / net() <= g.FEST_REST / 2) return;
    }
  }
  function bigThings() {
    const next = g.nextTitle(), pop = city.stats.population;
    hold = 0;
    if (P.festivals === 'first') festival();
    if (next && P.projects !== 'none' && !g.projectDone(next)) {
      const mine = () => g.projects().filter((p) => !p.done && !never.includes(p.type + p.up) && !never.includes(p.type + 0));
      const list = mine(), must = pop >= next.pop;
      const rank = (p) => { const k = P.prefer.indexOf(p.type); return k < 0 ? 99 : k; };
      const order = next.any ? list.slice().sort((a, b) => rank(a) - rank(b)) : list.slice().sort((a, b) => a.cost - b.cost);
      const saves = P.projects === 'save' ? Math.max(0, Math.min(1, (pop / next.pop - 0.4) / 0.5)) : 0;
      if (must || (P.projects === 'save' && pop >= next.pop * 0.5)) {
        for (const p of order) {
          let q = p;
          while (!q.done && buyStep(q, must)) q = g.projectState({ type: q.type, up: q.up });
          if (q.done) { if (next.any) break; continue; }
          if (next.any && city.money < q.cost) break;     // the first choice is saved for; the other one only when there is no room for it
        }
      }
      if (!g.projectDone(next)) { const left = mine().sort((a, b) => (next.any ? rank(a) - rank(b) : a.cost - b.cost)); hold = left[0].cost * (must ? 1 : saves); }
    }
    buyEarners();                                          // what pays back soon helps to save for it
    if (must0(next)) return;                               // the residents are there: every dollar is for the project
    if (P.hall && g.unlocked('hall')) {
      const b = g.standing('hall');
      if (!b) { if (extra(g.BUILDINGS.hall)) { if (placeBig('hall')) bought('Village Hall'); } }
      else if (!b.ruin && !b.damaged && !b.fire && !b.closed && g.levelOpen(g.nextLevelOf(b)) && extra(step(b)) && g.upgrade(b)) { act('upgrade'); bought(g.def(b).name); }
    }
    clinics();
    // G2: the square, and more halls than the title asks for
    oldTown();
    station();
    const fair = g.standing('worldFair');
    if (P.fair && !next && !fair && g.unlocked('worldFair') && extra(g.BUILDINGS.worldFair)) { if (placeBig('worldFair')) bought('World Fair'); }
    if (P.moreHalls && fair && !fair.ruin && g.hallsOf(fair).length < g.FAIR_HALLS.length && (!next || g.projectDone(next) || g.needMet({ type: 'worldFair', up: 3 })) && extra({ price: g.hallPrice(fair), upkeep: 400 })) openHall(fair);
    // E1: a skyscraper is seen from far: one office on its way up, when the others are there
    if (P.sights && P.work !== 'old' && P.work !== 'factory' && city.milestone >= 5) {
      const all = city.buildings.filter((b) => b.type === 'office' && !b.ruin && !b.damaged && !b.fire && !b.closed).sort((a, b) => b.up - a.up), top = all[0];
      if (!top) { if (extra(g.BUILDINGS.office)) placeOffice(); }
      else if (g.nextLevelOf(top) && extra(step(top)) && g.upgrade(top)) { act('upgrade'); bought(g.def(top).name); }
    }
    // what draws people, a title's project or not: the best for its price first, and their next levels
    if (P.sights) for (const t of ['school', 'stadium', 'airport', 'amusement', 'zoo', 'tvTower']) {
      const b = g.standing(t);
      if (!b) { if (g.unlocked(t) && extra(g.BUILDINGS[t]) && placeBig(t)) bought(g.BUILDINGS[t].name); }
      else if (!b.ruin && !b.damaged && !b.fire && !b.closed && g.levelOpen(g.nextLevelOf(b)) && extra(step(b)) && g.upgrade(b)) { act('upgrade'); bought(g.def(b).name); }
    }
    if (P.festivals === 'spare') festival();
    if (P.byCard && city.milestone >= 3) byCard();
  }
  // ----- E1: what earns, and offices -----
  // $ a month a building of numbers d would earn more than it costs; from: the level it has now
  function pays(type, d, from) {
    const e = g.earners(), up = ((d.upkeep || 0) - (from ? from.upkeep || 0 : 0)) * dif.upkeepMul;
    return (from ? g.earnsOf(d, e) - g.earnsOf(from, e) : g.earnsMore(d, type, e)) - up;
  }
  // a harbour, hotels and their next levels, the one that pays back first; soon: only what is worth more than the project's savings
  function buyEarners() {
    for (let k = 0; k < 3; k++) {
      const list = [];
      for (const type of ['harbour', 'hotel']) {
        if (!(type === 'harbour' ? P.harbour : P.hotels) || !g.unlocked(type)) continue;
        const d = g.BUILDINGS[type];
        if (!g.taken(type)) list.push({ type, price: d.price, upkeep: d.upkeep, win: pays(type, d) });
        for (const b of city.buildings) if (b.type === type && !b.ruin && !b.damaged && !b.fire && !b.closed && g.levelOpen(g.nextLevelOf(b))) { const s = step(b); list.push({ type, b, price: s.price, upkeep: s.upkeep, win: pays(type, g.LEVELS[type][b.up + 1], g.def(b)) }); break; }
      }
      const best = list.filter((o) => o.win > 0 && o.price / o.win <= PAYBACK).sort((a, b) => a.price / a.win - b.price / b.win)[0];
      if (!best) return;
      if (spare() - (best.price / best.win <= PAYBACK_SOON ? 0 : hold) < best.price + 60) { short = true; return; }
      if (best.b) { if (!g.upgrade(best.b)) return; act('upgrade'); bought(g.def(best.b).name); }
      else { const b = best.type === 'harbour' ? placeHarbour() : placeBig(best.type); if (!b) return; bought(g.def(b).name); }
      g.refreshStats();
    }
  }
  // the lot on the shore with the shortest new road to it, and that road
  function placeHarbour() {
    const d = g.BUILDINGS.harbour, cost = new Float64Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), open = [];
    for (let i = 0; i < N * N; i++) if (run.linked[i]) { cost[i] = 0; open.push(i); }
    while (open.length) {
      let k = 0;
      for (let j = 1; j < open.length; j++) if (cost[open[j]] < cost[open[k]]) k = j;
      const i = open.splice(k, 1)[0], x = i % N, y = (i / N) | 0;
      if (done[i]) continue;
      done[i] = 1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = idx(nx, ny);
        if (!inMap(nx, ny) || done[j] || (!freeTile(nx, ny) && !city.road[j])) continue;
        const c = cost[i] + (city.road[j] ? 0.01 : isStreet(nx, ny) ? 1 : 1.6);
        if (c < cost[j]) { cost[j] = c; from[j] = i; open.push(j); }
      }
    }
    let best = null, bestC = Infinity;
    for (let y = 0; y + 2 <= N; y++) for (let x = 0; x + 2 <= N; x++) {
      if (!freeTile(x, y) || !freeTile(x + 1, y) || !freeTile(x, y + 1) || !freeTile(x + 1, y + 1) || !g.onShore(d, x, y)) continue;
      for (const [ax, ay] of [[x, y - 1], [x + 1, y - 1], [x, y + 2], [x + 1, y + 2], [x - 1, y], [x - 1, y + 1], [x + 2, y], [x + 2, y + 1]]) {
        const i = inMap(ax, ay) ? idx(ax, ay) : -1;
        if (i < 0 || cost[i] >= bestC) continue;
        let through = false;
        for (let k = i; k >= 0 && !through; k = from[k]) { const kx = k % N, ky = (k / N) | 0; through = kx >= x && kx < x + 2 && ky >= y && ky < y + 2; }
        if (!through) { bestC = cost[i]; best = { x, y, i }; }
      }
    }
    if (!best) return null;
    const path = [];
    for (let k = best.i; k >= 0; k = from[k]) if (!city.road[k]) path.unshift([k % N, (k / N) | 0]);
    if (city.money < g.linePlan('road', path).cost + d.price + 60) { short = true; return null; }
    if (path.length) { g.applyLine('road', path); act('road'); g.updateLinks(); }
    return build('harbour', best);
  }
  // an office where a university reaches it, the nearest to that university
  function placeOffice() {
    const near = g.goodTiles('office'), unis = city.buildings.filter((b) => b.type === 'school' && b.up && g.isWorking(b));
    let best = null, bestS = Infinity;
    for (const [x, y] of near) {
      if (!lotOk(x, y, 1, 1, false) || (P.zoned && zoneOf(x, y, 1) === 'ind')) continue;
      const s = Math.min(...unis.map((u) => Math.hypot(u.x - x, u.y - y)));
      if (s < bestS) { bestS = s; best = { x, y }; }
    }
    return best ? build('office', best) : null;
  }
  // more work without new land for a factory: what costs the least for its jobs in two years (its price and upkeep, less what the
  // harbour pays for the goods)
  function stackWork() {
    if (P.work === 'old') return stackFactory();
    const list = [], e = g.earners(), seen = {};
    const add = (type, b, d, from, price) => {
      const jobs = d.jobs - (from ? from.jobs : 0), upkeep = (d.upkeep || 0) - (from ? from.upkeep || 0 : 0);
      list.push({ type, b, price, upkeep, v: (price + 24 * (upkeep * dif.upkeepMul - g.earnsOf(d, e) + (from ? g.earnsOf(from, e) : 0))) / jobs });
    };
    for (const b of city.buildings) {
      if ((b.type !== 'factory' && b.type !== 'office') || seen[b.type + b.up] || b.ruin || b.damaged || b.fire || b.closed || !g.levelOpen(g.nextLevelOf(b))) continue;
      seen[b.type + b.up] = true;
      if (b.type === 'office' ? P.work !== 'factory' : P.work !== 'office' || !g.unlocked('office')) add(b.type, b, g.LEVELS[b.type][b.up + 1], g.def(b), g.nextLevelOf(b).price);
    }
    if (P.work !== 'factory' && g.unlocked('office') && !noLot.office) add('office', null, g.BUILDINGS.office, null, g.BUILDINGS.office.price);
    // a city of offices grows them upwards from the Big City on: its land is for the homes
    const tall = P.work === 'office' && city.milestone >= 4;
    list.sort((a, b) => (tall ? !a.b - !b.b : 0) || a.v - b.v);
    for (const o of list) {
      if (!afford(o.type, { price: o.price, upkeep: o.upkeep })) continue;
      if (o.b) { if (!g.upgrade(o.b)) continue; act('upgrade'); if (o.b.up > 1) bought(g.def(o.b).name); return true; }
      if (placeOffice()) return true;
      noLot.office = true;
      // no desk is left in a university's reach: one more university, where a school stands without
      const s = P.work === 'office' && city.buildings.find((b) => b.type === 'school' && !b.up && g.isWorking(b) && g.levelOpen(g.nextLevelOf(b)));
      if (s && afford('school', step(s)) && g.upgrade(s)) { act('upgrade'); noLot.office = false; if (placeOffice()) return true; }
    }
    return P.work === 'office' && stackFactory();
  }
  // the open wish: what the chip leads to, done as soon as the money is there (a card's Upgrade, Move, or a tool)
  function answerWish() {
    const w = city.wishes && city.wishes.now;
    if (!w || g.wishMet(w) || (w.type === 'clinic' && !P.clinic) || (w.type === 'fireStation' && !P.fire) || never.includes(w.type + (w.up || 0))) return;
    const b = w.b && run.byId.get(w.b), d = b ? null : g.BUILDINGS[w.type];
    if (w.kind === 'festival') {
      if (P.festivals !== 'none' && spare() >= g.festivalPrice(g.FESTIVALS[0]) && g.holdFestival(g.FESTIVALS[0].id)) { act('wish'); bought(g.FESTIVALS[0].name); }
    } else if (w.kind === 'smoke') {
      const l = b && !g.moveBlocked(b) && city.money >= g.moveCost(b) + 100 && findLot(2, 2, 'ind', A, (q) => -dist(q, A), (q) => !harms(q.x, q.y));
      if (l && g.moveBuilding(b, l.x, l.y)) { act('wish'); maskKey = ''; g.updateLinks(); }
    } else if (b) {
      const up = g.nextLevelOf(b);
      if (up && city.money >= up.price + 100 && carries(step(b).upkeep) && g.upgrade(b)) act('wish');      // (null: it has the level, and is closed or on fire)
    } else if (city.money >= d.price + 100 && carries(d.upkeep)) {
      const at = w.kind === 'big' ? null : g.wishSpot(w.type, w.from.map((id) => run.byId.get(id)).filter(Boolean));
      if (w.kind === 'big' ? placeBig(w.type) : at && build(w.type, at)) act('wish');
    }
    g.refreshStats();
  }

  // H1: where the centre is. A clinic where the most big homes stand, its hospital once some of them are apartment blocks,
  // one more where enough of those are out of reach of every hospital
  function clinics() {
    if (!P.clinic || !g.unlocked('clinic')) return;
    // room for a year of newcomers stands empty: a hospital can wait
    const room = P.centre || g.freeHomes().open < 12 * city.stats.draw;
    const list = city.buildings.filter((b) => b.type === 'clinic' && !b.ruin), plain = list.find((b) => !b.up);
    if (plain) {
      if (room && g.levelOpen(g.nextLevelOf(plain)) && !plain.damaged && !plain.fire && !plain.closed && g.towersAt(plain.x, plain.y, plain).homes >= 6 && extra(step(plain)) && g.upgrade(plain)) { act('upgrade'); bought('Hospital'); }
      return;
    }
    if (!list.length ? city.stats.population < 500 : !room || houses().filter((h) => h.level === 3 && !g.placeLetsGrow(h)).length < 12) return;
    if (!extra(g.BUILDINGS.clinic)) return;
    if (!list.length && clinicSite) {
      const s = clinicSite;
      for (let k = 0; k < 4; k++) keptAt[idx(s.x + (k & 1), s.y + (k >> 1))] = 0;
      if (touchesRoad(s.x, s.y, 2, 2) && build('clinic', s)) { bought('Clinic'); return; }
    }
    const r = g.LEVELS.clinic[1].effect.radius, need = houses().filter((h) => h.level > (list.length ? 2 : 1) && !g.towerMap[idx(h.x, h.y)]);
    const c = middle(), l = placeService('clinic', need.length ? need : houses(), r) ? null : findLot(2, 2, 'res', R, (q) => -Math.hypot(q.x - c.x, q.y - c.y));
    if (city.buildings.some((b) => b.type === 'clinic' && !b.up && !b.ruin) || (l && build('clinic', l)) || (need.length >= 12 && g.homesShort() && clearLot('clinic', { x: need.reduce((s, h) => s + h.x, 0) / need.length, y: need.reduce((s, h) => s + h.y, 0) / need.length }))) bought('Clinic');
  }
  const must0 = (next) => !!next && P.projects !== 'none' && city.stats.population >= next.pop && !g.projectDone(next);

  // the next level of a park or shop that gives the most happiness to the homes it reaches, for its price
  function beautify() {
    g.updateEffects();
    const hs = houses().filter((h) => h.residents);
    let best = null, bestS = 0;
    for (const b of city.buildings) {
      if (!['park', 'shop'].includes(b.type) || b.ruin || b.damaged || b.fire || b.closed || !g.levelOpen(g.nextLevelOf(b))) continue;
      const then = g.LEVELS[b.type][b.up + 1], d = g.BUILDINGS[b.type];
      if (!afford(b.type, step(b)) || net() - step(b).upkeep * dif.upkeepMul < 0.3 * city.stats.income) continue;
      let sum = 0;
      for (const h of hs) if (distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, d.w, d.h) <= then.effect.radius) sum += h.residents * Math.max(0, Math.min(100 - h.happy, then.effect.happy - g.effectMaps[b.type][idx(h.x, h.y)]));
      if (sum / step(b).price > bestS) { bestS = sum / step(b).price; best = b; }
    }
    if (!best || !g.upgrade(best)) return false;
    act('upgrade');
    g.refreshStats();
    return true;
  }

  // the next level of a factory, for more work on the same land
  function stackFactory() {
    const f = city.buildings.find((b) => b.type === 'factory' && !b.ruin && !b.damaged && !b.fire && !b.closed && g.levelOpen(g.nextLevelOf(b)) && (P.work !== 'old' || !b.up));
    if (!f || !afford('factory', step(f)) || !g.upgrade(f)) return false;
    act('upgrade');
    return true;
  }

  function addJobBuilding() {
    const useShop = P.jobs === 'shop' || (P.jobs === 'mix' && P.shops && houses().some((h) => lacks(h, 'shop')));
    if (useShop) {
      if (spare() < price('shop')) { short = true; return false; }
      const need = houses().filter((h) => lacks(h, 'shop'));
      if (need.length && placeService('shop', need, g.BUILDINGS.shop.effect.radius)) return true;
      const l = findLot(1, 1, 'res', R, (q) => -dist(q, R) - (rng() * 0.01));
      return !!(l && build('shop', l));
    }
    if (spare() < price('factory')) { short = true; return false; }
    // zoned: a lot with no house in the smoke, the nearest to the factories' corner; else the nearest to the homes
    let l = P.zoned ? findLot(2, 2, 'ind', A, (q) => -dist(q, A), (q) => !harms(q.x, q.y)) : null;
    if (!l) l = findLot(2, 2, 'any', R, (q) => -dist(q, R) - (P.zoned ? housesNear(q.x, q.y, 2, 2, 4).length * 50 : 0));
    return !!(l && build('factory', l));
  }

  // S3: the points the water and the trees would give a home there
  function landHappy(x, y) {
    const i = idx(x, y);
    return (g.byWater[i] ? g.NATURE_WATER : 0) + (g.treesNear[i] - (city.terrain[i] === g.T_FOREST ? 1 : 0) >= g.NATURE_TREES_MIN ? g.NATURE_TREES : 0);
  }
  // a tile of the shore (a beach) or two by two in a block (a grove) near the most homes that are not as happy as they need to be
  function placeBeach() {
    const need = houses().filter((h) => h.residents && h.happy < 80 && lacks(h, 'beach'));
    if (need.length < 4 || !afford('beach')) return false;
    let best = null, most = 3;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (waterDist[idx(x, y)] !== 1 || !freeTile(x, y) || isStreet(x, y)) continue;
      const n = need.filter((h) => distToRect(h.x + 0.5, h.y + 0.5, x, y, 1, 1) <= g.BUILDINGS.beach.effect.radius).length;
      if (n > most) { most = n; best = { x, y }; }
    }
    return !!(best && build('beach', best));
  }
  function plantGrove() {
    const need = houses().filter((h) => h.residents && h.happy < 80 && landHappy(h.x, h.y) < g.NATURE_TREES);
    if (need.length < 4 || spare() < 200) return false;
    let best = null, most = 3;
    for (let y = 0; y + 2 <= N; y++) for (let x = 0; x + 2 <= N; x++) {
      let ok = true;
      for (let k = 0; k < 4 && ok; k++) { const u = x + k % 2, v = y + (k >> 1); ok = freeTile(u, v) && !isStreet(u, v) && city.terrain[idx(u, v)] === g.T_GRASS; }
      if (!ok) continue;
      const n = need.filter((h) => Math.max(h.x - x - 1, x - h.x) <= 1 && Math.max(h.y - y - 1, y - h.y) <= 1).length;
      if (n > most) { most = n; best = { x, y }; }
    }
    if (!best) return false;
    for (const dy of [0, 1]) g.applyLine('trees', g.lineTiles(best.x, best.y + dy, best.x + 1, best.y + dy));
    act('trees');
    return true;
  }

  function addHouse() {
    const score = (q) => -dist(q, R) + (P.nature ? P.nature * landHappy(q.x, q.y) : 0), clean = P.zoned ? (q) => !smoky(q.x, q.y) : null;
    let l = findLot(1, 1, 'res', R, score, clean);
    // F1: with no lot left among the homes, the land between them and the factories where no smoke reaches, and the shore a flood reaches
    if (!l && P.zoned && city.milestone >= 4) { gap = Math.min(gap, 1); l = findLot(1, 1, 'edge', R, score, clean); gap = P.waterGap; }
    return l ? build('house', l) : null;
  }

  function setTax(t) {
    t = Math.max(0, Math.min(g.TAX_MAX, Math.round(t)));
    if (t !== city.tax) { city.tax = t; run.happyDirty = true; act('tax'); }
  }
  // a house's happiness with the tax part taken out
  function rawHappy(h) { return g.HAPPY_BASE + g.houseHappiness(h).parts.reduce((s, p) => s + (/taxes/.test(p.text) ? 0 : p.delta), 0); }

  // is there a sensible thing any player could do now, whatever this profile does? Something open and paid for, with
  // its upkeep carried, that is needed (a home for the newcomers) or brings OFFER_DRAW newcomers a month or more: work, an
  // attraction, a service or an upgrade that makes the houses in its reach happier
  function offer() {
    const wish = P.wishes && city.wishes && city.wishes.now;
    if (wish && !g.wishMet(wish)) {
      const b = wish.b && run.byId.get(wish.b);
      if (city.money >= (wish.kind === 'festival' ? g.festivalPrice(g.FESTIVALS[0]) : wish.kind === 'smoke' && b ? g.moveCost(b) : b ? g.nextLevelOf(b).price : g.BUILDINGS[wish.type].price)) return 'wish';
    }
    const fest = P.festivals !== 'none' && g.festivalReady();      // F1
    if (fest && fest.draw >= OFFER_DRAW) return 'festival';
    if (P.station && g.unlocked('station') && !g.taken('station') && city.money >= g.BUILDINGS.station.price && g.trainPeople() >= OFFER_DRAW) return 'station';      // G3
    const st = city.stats, can = (d) => city.money >= d.price && net() >= (d.upkeep || 0) * dif.upkeepMul;
    if (can(g.BUILDINGS.house) && g.freeHomes().open < st.draw * 2) return 'homes';
    if (can(g.BUILDINGS.factory) && st.jobs - st.workforce <= g.DRAW_JOBS_PER * (g.DRAW_JOBS_MAX - OFFER_DRAW)) return 'jobs';
    const hs = houses().filter((h) => h.residents), pop = Math.max(1, st.population);
    g.updateEffects();
    // newcomers for `more` points of happiness in the houses that pass `near`
    // (what a service d would give them over what they have of its kind, for as many residents as it has places)
    const gain = (t, d, near) => {
      let sum = 0, n = 0;
      for (const h of hs) { const more = near(h) ? Math.min(d.effect.happy - g.effectMaps[t][idx(h.x, h.y)], 100 - h.happy) : 0; if (more > 0) { sum += more * h.residents; n += h.residents; } }
      return sum * Math.min(1, (d.serves || n) / Math.max(1, n)) / pop / g.DRAW_HAPPY_PER;
    };
    for (const t in g.BUILDINGS) {
      const d = g.BUILDINGS[t];
      const have = city.buildings.filter((b) => b.type === t && !b.ruin), happy = d.effect && d.effect.happy > 0;
      if (g.unlocked(t) && can(d) && (have.length ? 0 : d.draw || 0) + (happy ? gain(t, d, () => true) : 0) >= OFFER_DRAW) return t;
      // E1: a harbour or a hotel that pays back
      if ((d.trade || d.perGuest) && g.unlocked(t) && !g.taken(t) && can(d)) { const win = pays(t, d); if (win > 0 && d.price / win <= PAYBACK) return t; }
      const best = Math.max(0, ...have.map((b) => g.def(b).draw || 0));
      for (const b of have) {
        const up = g.nextLevelOf(b);
        if (!g.levelOpen(up) || !can({ price: up.price, upkeep: up.upkeep - g.def(b).upkeep })) continue;
        const then = g.LEVELS[t][b.up + 1];
        if (up.perGuest || up.trade) { const win = pays(t, then, g.def(b)); if (win > 0 && up.price / win <= PAYBACK) return t + '^'; }
        if (Math.max(0, (up.draw || 0) - best) + (happy ? gain(t, then, (h) => distToRect(h.x + 0.5, h.y + 0.5, b.x, b.y, d.w, d.h) <= then.effect.radius) : 0) >= OFFER_DRAW) return t + '^';
      }
    }
    return null;
  }
  let waiting = 0, dead = 0;

  // ----- a mistake, made at its moment and put right later -----
  let lockedTax = null, blindTill = -1;           // blindTill: the player has not seen the damage yet
  const mark = (fixed) => { stats.error = { month: city.month, pop: city.stats.population, fixed: city.month + fixed }; };
  function nearLot(type) {
    const d = g.BUILDINGS[type];
    let best = null, bestS = Infinity;
    for (const l of lots(d.w, d.h, d.w > 2)) { const q = dist(l, R); if (q < bestS) { bestS = q; best = l; } }
    return best;
  }
  const force = (type) => { const l = nearLot(type); return l && build(type, l); };
  function mistake() {
    const m = city.month, at = (title) => stats.titles[title], e = stats.error;
    if (P.mistake === 'early' && at(2) !== undefined && !(e && e.done)) {
      if (!e) mark(0);
      const n = (type) => city.buildings.filter((b) => b.type === type && !b.ruin).length;
      const school = city.buildings.find((b) => b.type === 'school' && !b.up && !b.ruin);
      if (!n('stadium')) force('stadium');
      if (n('school') < 2) force('school');
      if (school && !city.buildings.some((b) => b.type === 'school' && b.up) && g.upgrade(school)) act('upgrade');
      if (n('fireStation') < 4) force('fireStation');
      if (n('stadium') && n('school') > 1 && n('fireStation') >= 4 && city.buildings.some((b) => b.type === 'school' && b.up)) stats.error.done = true;
    }
    if (P.mistake === 'taxShock') {
      if (m === 30) { mark(24); lockedTax = 17; }
      if (m === 54) lockedTax = null;
    }
    if (P.mistake === 'smoke') {
      if (m === 10) { mark(24); for (let k = 0; k < 3; k++) { const f = force('factory'); if (f) f.wrong = true; } }
      if (m === 34) for (const f of city.buildings.filter((b) => b.wrong)) {
        const l = findLot(2, 2, 'ind', A, (q) => -dist(q, A), (q) => !harms(q.x, q.y));
        if (l && g.moveBuilding(f, l.x, l.y)) { act('move'); maskKey = ''; g.updateLinks(); }
      }
    }
    if (P.mistake === 'broke' && at(3) !== undefined && m === at(3) + 6) {
      mark(0);
      const short = () => { g.refreshStats(); const q = g.moneyAt(city.tax); return q.income - q.expense <= -0.33 * q.income; };
      city.money = 1e6;
      force('airport');
      for (const b of city.buildings.slice()) { if (short()) break; if (b.type !== 'house' && g.upgradeCheck(b) && g.upgradeCheck(b).ok) g.upgrade(b); }
      for (let k = 0; k < 6 && !short(); k++) if (!force('stadium')) break;
      city.money = 0;
    }
    if (P.mistake === 'exodus' && at(3) !== undefined) {
      if (!e) {
        mark(10);
        lockedTax = 20;
        city.buildings.filter((b) => !b.ruin && g.def(b).jobs).forEach((b, i) => { if (i % 5) b.closed = b.wrong = true; });
        run.happyDirty = true;
      } else if (m === e.fixed) lockedTax = null;
      // opened again as far as the money goes: the work first
      if (e && m >= e.fixed) for (const b of city.buildings.filter((q) => q.wrong && q.closed).sort((p, q) => g.openCost(p) / g.def(p).jobs - g.openCost(q) / g.def(q).jobs)) if (g.openCost(b) <= city.money && g.openBuilding(b)) b.wrong = false;
    }
    if ((P.mistake === 'burnt' || P.mistake === 'flood') && at(3) !== undefined && m === at(3) + 12) {
      const top = houses().sort((a, b) => b.residents - a.residents)[0], burnt = P.mistake === 'burnt';
      mark(burnt ? 0 : 3);
      const hit = (burnt ? houses() : city.buildings.filter((b) => !b.ruin && b.type !== 'embankment'))
        .sort((a, b) => Math.hypot(a.x - top.x, a.y - top.y) - Math.hypot(b.x - top.x, b.y - top.y)).slice(0, burnt ? 25 : 45);
      for (const b of hit) if (burnt) g.burnDown(b); else { b.damaged = b.wet = true; b.fire = 0; }
      if (!burnt) blindTill = m + 3;
      run.happyDirty = true;
    }
  }
  // the ways of the way-out card this player takes by himself: out of a debt, and closed buildings opened again when the
  // month can carry them
  function putRight() {
    const st = city.stats;
    if (P.learns && city.money < 0 && net() < 0) {
      const t = g.troubles()[0], w = t && g.wayOut(t)[0];
      if (w && g.takeWay(w)) { act('wayOut'); g.refreshStats(); }
    }
    for (const b of city.buildings) {
      if (!b.closed || b.wrong || b.ruin) continue;
      const up = g.upkeepOf(b), m = g.moneyAt(city.tax);
      if (spare() < g.openCost(b) || (P.guard && m.income - m.expense - up < 0.1 * st.income)) continue;
      if (g.openBuilding(b)) { act('open'); g.refreshStats(); }
    }
  }

  // ----- S6: the stars -----
  function workForStars() {
    // Safe: a station wherever a building has none near, the factories' too, for want of a lot in the place of a home, and none by the water; walls: P.embank.
    // What a flood that is announced would still reach goes: the city builds it again elsewhere
    if (city.floodNext) {
      const w = g.wayOut({ kind: 'rising' })[0];
      if (w && w.kind === 'wall' && g.takeWay(w)) act('embankment');
      for (const b of g.inDanger()) { const { w: bw, h: bh } = g.BUILDINGS[b.type]; if (g.demolish(b)) { act('demolish'); for (let k = 0; k < bw * bh; k++) keptAt[idx(b.x + (k % bw), b.y + ((k / bw) | 0))] = 1; } }
      g.refreshStats();
    }
    const d = g.BUILDINGS.fireStation;
    for (let k = 0; k < 2; k++) {
      const need = g.unprotected().filter((b) => !b.ruin), n = (l) => need.filter((b) => distToRect(b.x + 0.5, b.y + 0.5, l.x, l.y, d.w, d.h) <= d.cover).length;
      if (!need.length || !afford('fireStation')) break;
      const best = lots(d.w, d.h, false).filter((l) => waterDist[idx(l.x, l.y)] > 4).map((l) => ({ x: l.x, y: l.y, n: n(l) })).sort((a, b) => b.n - a.n)[0];
      if (best && best.n) { if (!build('fireStation', best)) break; continue; }
      if (need.length >= 6) { if (city.month % 3 || spare() < 3 * d.price) break; clearLot('fireStation', need[0]); break; }
      const lone = need.find((b) => ['house', 'shop', 'park', 'factory', 'office'].includes(b.type));      // one alone out there: it goes
      if (!lone || net() <= 0 || !g.demolish(lone)) break;
      act('demolish');
    }
    // Green: young trees on the free land that is the farthest from the homes, a line of eight at a time
    const free = [];
    let missing = Math.ceil(g.STAR_TREES * 1.05 - g.forestTiles() - (city.planted || []).length);
    if (missing > 0) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (freeTile(x, y) && city.terrain[idx(x, y)] === g.T_GRASS) free.push([x, y, Math.hypot(x - R.x, y - R.y) - (isStreet(x, y) ? 99 : 0)]);      // where a street may come: at last
    free.sort((a, b) => b[2] - a[2]);
    for (let k = 0; k < 5 && missing > 0 && free.length && spare() > 8 * g.TREE_PRICE; k++) { for (const t of free.splice(0, 8)) { g.applyLine('trees', [[t[0], t[1]]]); keptAt[idx(t[0], t[1])] = 1; } missing -= 8; act('trees'); }
  }
  // as a Capital, the highest tax of 9 % or less at which the city is happy enough for the star, but no lower than the Rich star lets it
  function starTax() {
    let t = g.STAR_RICH_TAX;
    if (city.milestone < CAPITAL) return t;
    const happy = g.averageHappiness() + (city.tax - t) * g.HAPPY_TAX, left = (tax) => { const m = g.moneyAt(tax); return m.income - m.expense; };
    while (t > 0 && happy + (g.STAR_RICH_TAX - t) * g.HAPPY_TAX < g.STAR_HAPPY + 1 && left(t - 1) >= dif.stars.rich) t--;
    return t;
  }

  // ----- one turn of the bot: called at the start of every month, the game stopped -----
  function turn() {
    monthActs = 0;
    short = false;
    noLot = {};
    mapsAt = -1;
    g.refreshStats();
    const st = city.stats;

    // 1. the mistake of the profile, repairs (as many as the money allows, the homes first), what is closed
    if (P.mistake) { mistake(); g.refreshStats(); }
    const had = city.money;
    if (P.repair && city.month >= blindTill) {
      if (g.damagedBuildings().length && g.repairAll()) act('repair');
      if (g.ruins().length && g.rebuild(g.ruins())) { act('rebuild'); g.updateLinks(); }
    }
    const mended = had - city.money;     // … and the stations' upkeep and price: what being safe costs
    if (city.milestone >= 2 && stats.titles[last] === undefined) stats.guard += mended;
    putRight();

    const repairActs = monthActs;      // the repairs do not count as growth (see the stall rule)
    if (P.plans && !landKept && city.milestone >= 1) keepLand();
    if (P.plans && P.clinic && !clinicSite && city.milestone >= 1) keepClinic();
    bigThings();
    if (P.chip) {
      const s = g.stallShown(), at = s && ['work', 'lots', 'empty'].includes(s.kind) && city.money >= price('factory') && g.bestLot('factory');
      if (at && at.road) build('factory', at);
    }
    if (P.wishes) answerWish();

    // 2. homes
    const hs = houses();
    const capNow = hs.reduce((s, h) => s + g.HOUSE_CAPACITY[h.level], 0);
    let want = 0;
    if (!hs.length) want = P.start;
    else if (st.population >= P.fill * capNow && st.unemployment <= 0.15) want = P.expand;
    for (let k = 0; k < want; k++) {
      if (spare() < price('house') + 60) { short = true; break; }
      if (!addHouse()) break;
    }

    // 3. jobs for the homes there are
    // (H1: a tower counts as an apartment block until it has more people than that: its other places fill over years)
    const cap = Math.min(houses().reduce((s, h) => s + Math.max(h.residents, g.HOUSE_CAPACITY[Math.min(h.level, g.BLOCK_LEVEL)]), 0), P.ahead ? st.population + Math.max(400, P.ahead * st.draw) : Infinity);
    const needJobs = Math.ceil(cap * g.WORKER_SHARE * (1 + P.jobMargin));
    let potential = city.buildings.reduce((s, b) => s + (b.ruin || (b.closed && !b.wrong) ? 0 : g.def(b).jobs || 0), 0);
    for (let k = 0; k < 12 && potential < needJobs; k++) {
      // an upgrade is the cheaper way to more jobs for a profile that buys it
      const up = city.buildings.find((b) => !b.up && !b.ruin && P.upgrades.includes(b.type) && (b.type === 'shop' || b.type === 'factory') &&
        g.levelOpen(g.nextLevelOf(b)) && !b.damaged && !b.fire && !b.closed && (P.jobs === 'shop' ? b.type === 'shop' : true));
      if (up && afford(up.type, step(up)) && g.upgrade(up)) { act('upgrade'); }
      else if (P.stack && city.milestone >= P.stackFrom && stackWork()) { /* the land is worth more than the money now */ }
      else if (!addJobBuilding() && !(P.stack && stackWork())) break;
      potential = city.buildings.reduce((s, b) => s + (b.ruin || (b.closed && !b.wrong) ? 0 : g.def(b).jobs || 0), 0);
    }

    // 4. what the houses lack
    if (P.parks) for (let k = 0; k < 6 && spare() >= price('park'); k++) if (!placeService('park', houses().filter((h) => lacks(h, 'park') && (P.parks !== 'need' || h.happy < 65 || (h.level === 2 && h.happy < 78))), g.BUILDINGS.park.effect.radius)) break;
    if (P.beaches && g.unlocked('beach')) for (let k = 0; k < 3; k++) if (!placeBeach()) break;
    if (P.groves && g.unlocked('trees')) for (let k = 0; k < 2; k++) if (!plantGrove()) break;
    if (P.shops) for (let k = 0; k < 4 && spare() >= price('shop'); k++) if (!placeService('shop', houses().filter((h) => lacks(h, 'shop')), g.BUILDINGS.shop.effect.radius)) break;
    if (P.school && g.unlocked('school')) {
      for (let k = 0; k < 2; k++) {
        const need = houses().filter((h) => lacks(h, 'school'));
        if (need.length < 4 || !afford('school') || !placeService('school', need, g.BUILDINGS.school.effect.radius)) break;
      }
    }
    if (P.fire && g.unlocked('fireStation')) {
      const stations = city.buildings.filter((b) => b.type === 'fireStation' && !b.ruin);
      const need = city.buildings.filter((b) => g.BUILDINGS[b.type].burns && !b.ruin &&
        !stations.some((s) => distToRect(b.x + 0.5, b.y + 0.5, s.x, s.y, 2, 2) <= g.def(s).cover));
      if (need.length >= 6 && afford('fireStation')) placeService('fireStation', need, g.BUILDINGS.fireStation.cover);
    }
    if (P.stadium && g.unlocked('stadium')) {
      const need = houses().filter((h) => lacks(h, 'stadium'));
      if (need.length >= 10 && afford('stadium')) placeService('stadium', need, g.BUILDINGS.stadium.effect.radius);
    }
    if (P.airport && g.unlocked('airport') && !city.buildings.some((b) => b.type === 'airport') && afford('airport')) placeBig('airport');
    if ((P.embank || (P.stars && g.starsOpen())) && g.unlocked('embankment')) {
      // a wall on every shore tile within a flood's reach of a building
      let n = 0;
      for (let y = 0; y < N && n < 12; y++) for (let x = 0; x < N && n < 12; x++) {
        if (waterDist[idx(x, y)] !== 1 || !freeTile(x, y) || spare() < 60) continue;
        if (!city.buildings.some((b) => b.type !== 'embankment' && Math.abs(b.x - x) + Math.abs(b.y - y) <= 5)) continue;
        if (g.placeCheck('embankment', x, y).ok && g.placeBuilding('embankment', x, y)) n++;
      }
      if (n) act('embankment');
    }

    // 5. the crowds: a service with more visitors than places, whose houses are not as happy as they need to be
    const wantsType = { park: P.parks, shop: P.shops, school: P.school, stadium: P.stadium };
    // with money to spare a sensible player makes the city happier than it must be: happier people bring more newcomers
    const rich = P.polish && city.milestone >= 3 && spare() - hold > 4 * Math.max(0, net()), aim = P.stars && g.starsOpen() ? 98 : 90;
    if (P.crowd !== 'none') for (let k = 0, stop = {}; k < (rich ? 8 : 4); k++) {
      g.refreshStats();
      const c = crowdedNow(rich ? aim : 70).find((x) => wantsType[x.b.type] && !stop[x.b.id]);
      if (!c) break;
      stop[c.b.id] = true;
      const t = c.b.type, up = g.nextLevelOf(c.b), open = P.crowd !== 'more' && g.levelOpen(up);
      const lv = open && step(c.b);
      if (open && (!hold || lv.price < 2000 || spare() - hold >= lv.price) && afford(t, lv) && g.upgrade(c.b)) { act('upgrade'); stats.levels[c.b.up] = stats.levels[c.b.up] || city.month; continue; }
      if (open && P.crowd === 'level') continue;
      if (t === 'stadium' || !afford(t)) continue;
      placeService(t, c.need, g.BUILDINGS[t].effect.radius);
    }

    // H1: with money nothing waits for, a tall city makes its least happy homes happier (as the button on a house's card does)
    if (rich && P.beautify) for (let k = 0; k < 2 && spare() - hold > 4 * Math.max(0, net()); k++) if (!beautify()) break;

    if (P.stars && g.starsOpen()) workForStars();

    // 6. the other upgrades
    for (const b of city.buildings) {
      if (b.ruin || b.damaged || b.fire || b.closed || !P.upgrades.includes(b.type) || !g.levelOpen(g.nextLevelOf(b))) continue;
      if (b.type === 'shop' || b.type === 'factory') { if (P.jobs !== 'shop' && !(P.upgrades.includes('factory') && b.type === 'factory' && net() > 400)) continue; if (b.type === 'shop' && P.jobs === 'shop') continue; }
      if (!afford(b.type, step(b))) continue;
      if (g.upgrade(b)) act('upgrade');
    }

    // 7. the tax
    const all = houses();
    if (lockedTax !== null) setTax(lockedTax);
    else if (P.stars && g.starsOpen()) setTax(starTax());
    else if (P.tax === 'card') { const less = city.month > 1 && g.taxKeepsPeople() && g.taxStep(-1); setTax(city.month < 2 ? 14 : less && (less.draw > 0 || g.homesHeld()) ? less.tax : city.tax); }
    else if (typeof P.tax === 'number') setTax(city.tax > P.tax && city.money < 0 ? city.tax : P.tax);
    else if (all.length) {
      const growing = all.filter((h) => h.level < 3 && !(h.level === 2 && lacks(h, 'school') && !P.school));
      const keep = (list, floor) => { const v = list.map((h) => rawHappy(h) - floor(h)).sort((a, b) => a - b); return g.TAX_DEFAULT + v[Math.floor(v.length * 0.2)] / g.HAPPY_TAX; };
      if (P.tax === 'squeeze') setTax(Math.floor(growing.length >= all.length * 0.25 ? keep(growing, (h) => g.GROW_AT[h.level]) : keep(all, () => g.MOVE_IN_HAPPINESS + 2)));
      else if (P.tax === 'late') setTax(city.milestone >= g.MILESTONES.length - 1 ? Math.floor(g.TAX_DEFAULT + (Math.min(...all.map(rawHappy)) - g.MOVE_IN_HAPPINESS - 2) / g.HAPPY_TAX) : g.TAX_DEFAULT);
    }
    if (!monthActs) stats.idle++;
    if (short) stats.lastShort = city.month + 1;
    grew = monthActs > repairActs;
    waiting = grew ? 0 : waiting + 1;
    dead = grew || offer() ? 0 : dead + 1;
    stats.quiet[city.milestone] = Math.max(stats.quiet[city.milestone] || 0, dead);
    if (stats.titles[last] === undefined) { stats.wait = Math.max(stats.wait, waiting); if (dead > stats.dead) { stats.dead = dead; stats.deadAt = city.month; } }
    else if (stats.titles[goalAt] === undefined) stats.deadLate = Math.max(stats.deadLate || 0, dead);
    // months at the residents of a title with only its project missing
    stats.held = must0(g.nextTitle()) ? stats.held + 1 : 0;
    stats.heldMost = Math.max(stats.heldMost, stats.held);
  }

  // ----- the game -----
  const steps = Math.round(g.MONTH_SECONDS / SIM_DT);
  let end = maxMonths, idleAtMetro = null, actionsAtMetro = null, lastAct = 0, peak = 0, peakAt = 0;
  const landUsed = () => {
    let land = 0, used = 0;
    for (let i = 0; i < N * N; i++) if (city.terrain[i] !== g.T_WATER) { land++; if (run.occ[i] || city.road[i]) used++; }
    return used / land;
  };
  const snap = () => {
    const hs = houses();
    const big = stats.big;
    stats.big = [];
    return { big, month: city.month, pop: city.stats.population, money: Math.round(city.money), net: net(), title: city.milestone, tax: city.tax,
      happy: hs.length ? Math.round(hs.reduce((s, h) => s + h.happy, 0) / hs.length) : 0, houses: hs.length, acts: monthActs, jobs: city.stats.jobs,
      dead, open: g.freeHomes().open, draw: city.stats.draw, earn: (city.stats.earnHarbour + city.stats.earnHotels) / Math.max(1, city.stats.income), unemp: Math.round(city.stats.unemployment * 100) };
  };
  while (city.month < end) {
    turn();
    for (let i = 0; i < steps; i++) g.cityUpdate(SIM_DT);
    stats.months.push(snap());
    // the money in hand at a title, in months of the balance
    if (stats.titles[city.milestone] === city.month && city.milestone && stats.pile[city.milestone] === undefined) stats.pile[city.milestone] = net() > 0 ? city.money / net() : 99;
    if (city.money < 0 && stats.titles[last] === undefined) stats.debt++;
    if (city.milestone >= 2 && stats.titles[last] === undefined) {
      stats.income += city.stats.income; stats.expense += city.stats.expense;
      for (const s of city.buildings) if (s.type === 'fireStation' && !s.ruin) stats.guard += g.upkeepOf(s) + (s.builtAt === city.month - 1 ? g.BUILDINGS.fireStation.price : 0);
    }
    if (stats.titles[last] !== undefined && idleAtMetro === null) {
      idleAtMetro = stats.idle; actionsAtMetro = stats.actions;
      stats.atMetro = snap();
      stats.atMetro.land = landUsed();
      stats.atMetro.short = stats.lastShort;
      if (!exact && !P.capital) end = Math.min(maxMonths + 24, city.month + 24);
    }
    if (!exact && P.capital && stats.titles[CAPITAL] === city.month) { stats.atCapital = snap(); stats.atCapital.land = landUsed(); end = Math.max(city.month, Math.min(maxMonths, stats.titles[METRO] + 24)); }
    if (g.starsOpen()) {
      const now = city.stars.held;
      stats.starsMost = Math.max(stats.starsMost || 0, now.length);
      for (const id of now) stats.starAt[id] = stats.starAt[id] || city.month;
      if (stats.titles[CAPITAL] === city.month) stats.starsCapital = now.slice();
      if (now.length === g.STARS.length && !stats.allStars) stats.allStars = city.month;
      if (P.stars && !exact) end = stats.allStars && stats.titles[CAPITAL] !== undefined ? city.month : maxMonths;
    }
    // a city that stands still (nothing new built and no growth for three years) will not change: stop
    lastAct = grew ? city.month : lastAct;
    if (city.stats.population > peak * 1.02) { peak = city.stats.population; peakAt = city.month; }
    if (stats.titles[goalAt] === undefined && city.month - lastAct >= 36 && city.month - peakAt >= 36) { stats.stalled = city.month; end = city.month; }
    if (trace && city.month % 12 === 0) {
      const s = stats.months[stats.months.length - 1];
      console.log(`  year ${String(city.month / 12).padStart(2)}  ${g.MILESTONES[s.title].name.padEnd(10)} pop ${String(s.pop).padStart(5)}  $${String(s.money).padStart(7)}  ${s.net >= 0 ? '+' : ''}${s.net}/mo  tax ${s.tax}%  happy ${s.happy}  homes ${s.houses}  jobs ${s.jobs}  unemp ${s.unemp}%` + (g.starsOpen() ? '  stars ' + g.starStates().map((q) => (q.met ? '*' : '') + q.star.id + ' ' + q.now + '/' + q.need).join(', ') : ''));
    }
  }
  live = null;

  // a mistake: the worst loss of residents after it (%), and the months from the repair until as many were back
  function wayBack() {
    const e = stats.error;
    if (!e) return null;
    const after = stats.months.filter((m) => m.month > e.month);
    const low = Math.min(e.pop, ...after.slice(0, 60).map((m) => m.pop)), from = after.findIndex((m) => m.pop <= low && low < e.pop);
    const back = low < e.pop ? after.slice(from).find((m) => m.pop >= e.pop && m.month >= e.fixed) : { month: e.fixed };
    return { month: e.month, fall: Math.round((1 - low / Math.max(1, e.pop)) * 100), back: back ? back.month - e.fixed : null };
  }

  // the thinnest ten minutes of play at ▶ up to the last title (or as far as the city got): the share of months without a
  // build, and the month they began
  const thinnest = () => {
    const list = stats.months.slice(0, stats.titles[goalAt] === undefined ? undefined : stats.titles[goalAt]), secs = (m) => Math.max(g.MONTH_SECONDS, m.acts * BOT_ACTION_SECONDS);
    let from = 0, sum = 0, idle = 0, worst = { share: 0, at: 0 };
    list.forEach((m) => {
      sum += secs(m); idle += m.acts ? 0 : 1;
      while (sum - secs(list[from]) >= 600) { sum -= secs(list[from]); idle -= list[from].acts ? 0 : 1; from++; }
      const n = list.indexOf(m) - from + 1;
      if (sum >= 600 && idle / n > worst.share) worst = { share: idle / n, at: list[from].month };
    });
    return worst;
  };
  // the last LATE_MINUTES of play before the last title played for (or the end): the big purchases, of how many kinds, the share of months
  // without a build and the longest run of them
  const late = () => {
    const list = stats.months.slice(0, stats.titles[goalAt] === undefined ? undefined : stats.titles[goalAt]), big = [];
    let sum = 0, idle = 0, run = 0, quiet = 0, n = 0;
    for (let i = list.length - 1; i >= 0 && sum < LATE_MINUTES * 60; i--, n++) {
      sum += Math.max(g.MONTH_SECONDS, list[i].acts * BOT_ACTION_SECONDS);
      big.push(...list[i].big);
      idle += list[i].acts ? 0 : 1;
      run = list[i].acts ? 0 : run + 1;
      quiet = Math.max(quiet, run);
    }
    return { big: big.length, kinds: new Set(big).size, idle: idle / Math.max(1, n), quiet };
  };
  const count = (t, f) => city.buildings.filter((b) => b.type === t && !b.ruin && (!f || f(b))).length;
  let roads = 0;
  for (let i = 0; i < N * N; i++) roads += city.road[i];
  const metro = stats.titles[last], cap = stats.titles[CAPITAL], minutesTo = (month) => stats.months.slice(0, month).reduce((s, m) => s + Math.max(g.MONTH_SECONDS, m.acts * BOT_ACTION_SECONDS), 0) / 60;
  const minAt = stats.titles.map((m) => (m === undefined ? null : minutesTo(m)));
  const fin = stats.months[stats.months.length - 1];
  return {
    profile: name, difficulty, seed, kind: city.mapKind, titles: stats.titles, metro: metro === undefined ? null : metro, rescues: stats.rescues, debt: stats.debt, error: wayBack(),
    moneyAtMetro: stats.atMetro ? stats.atMetro.money : null, netAtMetro: stats.atMetro ? stats.atMetro.net : null,
    land: stats.atMetro ? stats.atMetro.land : landUsed(), lastShort: stats.atMetro ? stats.atMetro.short : stats.lastShort,
    earn: stats.atMetro ? stats.atMetro.earn : null, quiet: stats.quiet, capital: cap === undefined ? null : cap, minCapital: cap === undefined ? null : minutesTo(cap), moneyAtCapital: stats.atCapital ? stats.atCapital.money : null, netAtCapital: stats.atCapital ? stats.atCapital.net : null, pile: stats.pile, held: stats.heldMost, deadLate: stats.deadLate || 0,
    thin: thinnest(), late: late(), actsCapital: cap === undefined ? null : stats.months.slice(0, cap).reduce((s, m) => s + m.acts, 0),
    minFirst: minAt[1] === undefined ? null : minAt[1], gap: Math.max(0, ...minAt.slice(1).map((m, i) => (m === null || minAt[i] === null ? 0 : m - minAt[i]))), buys: stats.buys, idleTail: cap === undefined || metro === undefined ? null : stats.months.slice(metro, cap).filter((m) => !m.acts).length / Math.max(1, cap - metro),
    moneyAfter: stats.atMetro ? (stats.months[stats.titles[last] + 23] || fin).money : null, moneyEnd: fin.money, netEnd: fin.net, popEnd: fin.pop, happy: fin.happy, tax: fin.tax,
    idle: metro === undefined ? stats.idle / Math.max(1, city.month) : idleAtMetro / Math.max(1, metro),
    actionsToMetro: metro === undefined ? stats.actions : actionsAtMetro, actions: stats.actions, acts: stats.acts, stalled: stats.stalled || null,
    minPlay: metro === undefined ? null : stats.months.slice(0, metro).reduce((s, m) => s + Math.max(g.MONTH_SECONDS, m.acts * BOT_ACTION_SECONDS), 0) / 60,
    minFast: metro === undefined ? null : stats.months.slice(0, metro).reduce((s, m) => s + g.MONTH_SECONDS / 4 + m.acts * BOT_ACTION_SECONDS, 0) / 60,
    wait: stats.wait, dead: stats.dead, deadAt: stats.deadAt, third: stats.levels[2] || null, share: stats.income ? stats.expense / stats.income : null, lastMonth: city.month, guard: stats.income ? stats.guard / stats.income : null, burnt: stats.burnt, fires: stats.fires, flooded: stats.flooded, floods: stats.floods,
    built: { h1: count('house', (b) => b.level === 1), h2: count('house', (b) => b.level === 2), h3: count('house', (b) => b.level === 3), h4: count('house', (b) => b.level === 4), clinic: count('clinic'),
      shop: count('shop'), factory: count('factory'), park: count('park'), fire: count('fireStation'), school: count('school'),
      stadium: count('stadium'), airport: count('airport'), hall: count('hall', (b) => b.up > 1) ? 3 : count('hall', (b) => b.up) ? 2 : count('hall'), sights: count('amusement') + count('zoo') + count('tvTower'), wall: count('embankment'), beach: count('beach'), office: count('office'), harbour: count('harbour', (b) => b.up) ? 2 : count('harbour'), hotel: count('hotel'), up: city.buildings.reduce((s, b) => s + (b.up || 0), 0), third: city.buildings.filter((b) => b.up > 1).length, roads },
    wishes: stats.wishes, months: stats.months, starsMost: stats.starsMost || 0, starsCapital: stats.starsCapital || null, allStars: stats.allStars || null, starAt: stats.starAt
  };
}

// ---------- the tables ----------
const median = (list) => { const v = list.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
const avg = (list) => { const v = list.filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const kmoney = (v) => v === null ? '-' : Math.abs(v) >= 10000 ? Math.round(v / 1000) + 'k' : Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
const cell = (v, w) => String(v === null || v === undefined ? '-' : v).padStart(w);

function row(results, seconds) {
  const n = results.length;
  const reached = results.filter((r) => r.metro !== null);
  const t = (i) => median(results.map((r) => (r.titles[i] === undefined ? null : r.titles[i])));
  const m = median(reached.map((r) => r.metro));
  const b = (k) => Math.round(avg(results.map((r) => r.built[k])));
  return {
    profile: results[0].profile, difficulty: results[0].difficulty, kind: results[0].kind, seeds: n,
    village: t(1), town: t(2), city: t(3), big: t(4), capital: t(CAPITAL), capitals: results.filter((r) => r.capital !== null).length, minCapital: median(results.map((r) => r.minCapital)), pile: [1, 2, 3, 4, 5, 6].map((i) => median(results.map((r) => r.pile[i]))),
    lateBig: median(results.map((r) => r.late.big)), lateKinds: median(results.map((r) => r.late.kinds)), lateIdle: median(results.map((r) => r.late.idle)), lateQuiet: median(results.map((r) => r.late.quiet)),
    earn: median(reached.map((r) => r.earn)), quiet: [1, 2, 3, 4, 5].map((i) => Math.max(0, ...results.map((r) => r.quiet[i] || 0))),
    held: Math.max(...results.map((r) => r.held)), gap: median(results.map((r) => r.gap)), minFirst: median(results.map((r) => r.minFirst)), deadLate: median(results.map((r) => r.deadLate)), idleTail: median(results.map((r) => r.idleTail)), thin: Math.round(median(results.map((r) => r.thin.share)) * 100), thinAt: median(results.map((r) => r.thin.at)), actsCapital: median(results.map((r) => r.actsCapital)), moneyAtCapital: median(results.map((r) => r.moneyAtCapital)), netAtCapital: median(results.map((r) => r.netAtCapital)), wholeGame: !!PROFILES[results[0].profile].capital, metro: reached.length * 2 > n ? m : null, reached: reached.length,
    minPlay: reached.length * 2 > n ? Math.round(median(reached.map((r) => r.minPlay))) : null, minFast: reached.length * 2 > n ? Math.round(median(reached.map((r) => r.minFast))) : null,
    actions: Math.round(median(results.map((r) => r.actionsToMetro))),
    resc: results.filter((r) => r.rescues.length).length, rescMost: Math.max(...results.map((r) => r.rescues.length)), debt: median(results.map((r) => r.debt)), lastShort: median(results.map((r) => r.lastShort)), land: Math.round(avg(results.map((r) => r.land)) * 100),
    moneyAtMetro: median(reached.map((r) => r.moneyAtMetro)), netAtMetro: median(reached.map((r) => r.netAtMetro)), moneyAfter: median(reached.map((r) => r.moneyAfter)),
    popEnd: Math.round(median(results.map((r) => r.popEnd))), moneyEnd: median(results.map((r) => r.moneyEnd)),
    happy: Math.round(avg(results.map((r) => r.happy))), idle: Math.round(avg(results.map((r) => r.idle)) * 100),
    third: median(reached.map((r) => (r.third === null || r.third > r.metro ? null : r.third))), thirdIn: reached.filter((r) => r.third !== null && r.third <= r.metro).length, share: Math.round(median(results.map((r) => r.share)) * 100),
    starsCapital: avg(results.map((r) => r.starsCapital && r.starsCapital.length)), starsMost: results.map((r) => r.starsMost), allStars: median(results.map((r) => r.allStars)), allIn: results.filter((r) => r.allStars).length,
    starShare: g.STARS.map((s) => results.filter((r) => (r.starsCapital || []).includes(s.id)).length),
    wait: median(results.map((r) => r.wait)), dead: median(results.map((r) => r.dead)), guard: +(median(results.map((r) => r.guard)) * 100).toFixed(1), fires: +avg(results.map((r) => r.fires)).toFixed(1), burnt: +avg(results.map((r) => r.burnt)).toFixed(1), flooded: +avg(results.map((r) => r.flooded)).toFixed(1),
    built: `H${b('h1')}/${b('h2')}/${b('h3')}/${b('h4')} I${b('clinic')} S${b('shop')} F${b('factory')} P${b('park')} E${b('fire')} C${b('school')} M${b('stadium')} A${b('airport')} T${b('hall')} L${b('sights')} O${b('office')} B${b('harbour')} G${b('hotel')} W${b('wall')} b${b('beach')} ^${b('up')} (3rd ${b('third')}) R${b('roads')}`
  };
}
function printTable(rows) {
  console.log('profile        level   Vil Town City  Big Metro   n/N  min ▶/⏸  acts  resc debt $last    $@M   $/mo    +24   pop  happy idle%  wait  upk%  3rd   land% safe% fires burnt flood  built');
  let lastP = '';
  for (const r of rows) {
    if (lastP && lastP !== r.profile) console.log('');
    lastP = r.profile;
    console.log(r.profile.padEnd(14) + ' ' + r.difficulty.padEnd(6) + cell(r.village, 5) + cell(r.town, 5) + cell(r.city, 5) + cell(r.big, 5) + cell(r.metro, 6) +
      cell(r.reached + '/' + r.seeds, 6) + cell(r.minPlay === null ? '-' : r.minPlay + '/' + r.minFast, 9) + cell(r.actions, 6) + cell(r.resc + '/' + r.seeds, 6) + cell(r.debt, 5) + cell(r.lastShort, 6) + cell(kmoney(r.moneyAtMetro), 7) +
      cell(kmoney(r.netAtMetro), 7) + cell(kmoney(r.moneyAfter), 7) + cell(r.popEnd, 6) + cell(r.happy, 6) + cell(r.idle, 6) + cell(r.wait + '/' + r.dead, 6) + cell(r.share, 6) + cell(r.thirdIn + '/' + r.reached, 5) + cell(r.land, 7) + cell(r.guard, 6) + cell(r.fires, 6) + cell(r.burnt, 6) + cell(r.flooded, 6) + '  ' + r.built);
  }
}

// the titles and what they are saved for: the way to the Capital, the money in hand at each title
function printTitles(rows) {
  console.log('\nthe titles (medians): Cap: the month of the Capital, n: in how many cities; min: its real minutes at ▶; first / gap: minutes to the first title, the longest stretch between two;');
  console.log('held: the most months in any city at a title\'s residents with only the project missing; pile: the money in hand at each title in months of the balance; late: from Metropolis to the Capital, the longest run of months with nothing sensible on offer, the share of months without a build; 10 min: the ten minutes of play with the most months without a build up to the last title (their share, and the month they begin); builds: up to the Capital;');
  console.log('earn%: the harbour\'s and the hotels\' share of the income at Metropolis; quiet: the longest run of months with nothing sensible on offer in any city, as a Village/Town/City/Big City/Metropolis; last 20: in the last twenty minutes before the last title the purchases of $5 000 or more, of how many kinds, the share of months without a build and the longest run of them');
  console.log('profile        level   Metro   Cap    n   min first   gap  held   pile Vil/Town/City/Big/Metro/Cap   $@Cap   $/mo  late   earn%  quiet             10 min  builds  last 20');
  for (const r of rows) console.log(r.profile.padEnd(14) + ' ' + r.difficulty.padEnd(6) + cell(r.metro, 7) + cell(r.wholeGame ? r.capital : '', 6) + cell(r.wholeGame ? r.capitals + '/' + r.seeds : '', 5) + cell(r.minCapital === null ? '-' : Math.round(r.minCapital), 6) + cell(r.minFirst === null ? '-' : r.minFirst.toFixed(1), 6) + cell(Math.round(r.gap), 6) + cell(r.held, 6) +
    cell(r.pile.map((v) => (v === null ? '-' : Math.round(v))).join('/'), 33) + cell(kmoney(r.moneyAtCapital), 8) + cell(kmoney(r.netAtCapital), 7) + cell(r.idleTail === null ? '-' : r.deadLate + ' ' + Math.round(r.idleTail * 100) + '%', 9) + cell(r.earn === null ? '-' : Math.round(r.earn * 100), 6) + cell(r.quiet.join('/'), 14) + cell(r.thin + '% ' + r.thinAt, 12) + cell(r.actsCapital, 8) + cell(r.lateBig + ' of ' + r.lateKinds + ', ' + Math.round(r.lateIdle * 100) + '% ' + r.lateQuiet, 18));
}

// the five stars (sim/stars.js)
function printStars(rows) {
  const list = rows.filter((r) => r.wholeGame && r.starsCapital !== null);
  if (!list.length) return;
  console.log('\nthe stars: held on the day of the Capital (average), in how many cities each of them; the most at once in each city; the month of all five (median) and in how many cities');
  console.log('profile        level   held   ' + g.STARS.map((s) => s.id.padStart(6)).join('') + '   most        all five');
  for (const r of list) console.log(r.profile.padEnd(14) + ' ' + r.difficulty.padEnd(6) + cell(r.starsCapital.toFixed(1), 6) + '   ' + r.starShare.map((n) => cell(n, 6)).join('') + '   ' + r.starsMost.join(' ').padEnd(12) + cell(r.allStars, 5) + cell(r.allIn + '/' + r.seeds, 6));
}

// the wishes: how many were asked and granted, how soon, in which part of the game, and of which kinds
function printWishes(results) {
  const seen = new Set();
  console.log('\nthe wishes (per city): asked / granted before the last title played for; wait: months from the wish to the thanks (median); by title: granted / asked as a Village, Town, City, Big City, Metropolis; months without an open wish: the longest run from the first one on');
  console.log('profile      level   asked granted  wait  by title                       longest without  kinds (granted/asked, all cities)');
  for (const r0 of results) {
    const key = r0.profile + r0.difficulty;
    if (seen.has(key)) continue;
    seen.add(key);
    const list = results.filter((r) => r.profile === r0.profile && r.difficulty === r0.difficulty), n = list.length, all = list.flatMap((r) => r.wishes), kinds = {};
    const part = (r, m) => r.titles.filter((t) => t !== undefined && t <= m).length - 1, by = [1, 2, 3, 4, 5].map(() => [0, 0]);
    let longest = 0;
    for (const r of list) for (const [i, w] of r.wishes.entries()) {
      const p = by[part(r, w.at) - 1], k = kinds[w.kind] = kinds[w.kind] || [0, 0];
      if (p) { p[1]++; if (w.done !== null) p[0]++; }
      k[1]++;
      if (w.done !== null) k[0]++;
      const next = r.wishes[i + 1];
      if (next) longest = Math.max(longest, next.at - (w.done === null ? w.at + 12 : w.done));
    }
    const f = (v) => (v / n).toFixed(1);
    console.log(r0.profile.padEnd(12) + ' ' + r0.difficulty.padEnd(6) + cell(f(all.length), 7) + cell(f(all.filter((w) => w.done !== null).length), 8) + cell(median(all.map((w) => (w.done === null ? null : w.done - w.at))), 6) + '  ' +
      by.map((p) => f(p[0]) + '/' + f(p[1])).join('  ').padEnd(40) + cell(longest, 6) + '  ' + Object.keys(kinds).sort((a, b) => kinds[b][1] - kinds[a][1]).map((k) => k + ' ' + kinds[k].join('/')).join(', '));
  }
}

// the profiles with a mistake: what it cost, each city against careful with the same seed and level
function printMistakes(results) {
  const wrong = results.filter((r) => r.error || PROFILES[r.profile].mistake);
  if (!wrong.length) return;
  console.log('\nthe ways back (medians; later: Metropolis against careful of the same seed; back: months from the repair until as many residents as before)');
  console.log('profile        level   Metro  later%   lost%  back  most  rescued  most rescues  months in debt');
  const seen = new Set();
  for (const w of wrong) {
    const key = w.profile + w.difficulty;
    if (seen.has(key)) continue;
    seen.add(key);
    const list = wrong.filter((r) => r.profile === w.profile && r.difficulty === w.difficulty);
    const late = list.map((r) => { const c = results.find((q) => q.profile === 'careful' && q.difficulty === r.difficulty && q.seed === r.seed); return c && c.metro && r.metro ? (r.metro / c.metro - 1) * 100 : null; });
    const errs = list.map((r) => r.error).filter(Boolean), backs = errs.map((e) => e.back), m = median(late);
    console.log(w.profile.padEnd(12) + ' ' + w.difficulty.padEnd(6) + cell(median(list.map((r) => r.metro)), 7) + cell(m === null ? '-' : m.toFixed(1), 8) + cell(median(errs.map((e) => e.fall)), 8) +
      cell(median(backs), 6) + cell(backs.includes(null) ? 'never' : Math.max(...backs), 6) + cell(list.filter((r) => r.rescues.length).length + '/' + list.length, 9) +
      cell(Math.max(...list.map((r) => r.rescues.length)), 14) + cell(median(list.map((r) => r.debt)), 16));
  }
}

// what the player does and has at a minute of play (at ▶), from the bot's months: medium, the given profile
function timeline(name, difficulty, seeds, maxMonths) {
  const marks = [1, 3, 5, 10, 15, 20, 30, 45, 60];
  const games = seeds.map((s) => playCity(name, difficulty, s, maxMonths, false));
  const perMin = 60 / g.MONTH_SECONDS;
  console.log(`${name}, ${difficulty}, ${seeds.length} seeds: the city at a minute of play at ▶ (a month = ${g.MONTH_SECONDS} s); medians`);
  console.log('minute  month  title       pop    money   $/mo  homes  happy  builds in the 5 min before  months of them with nothing to do');
  for (const mk of marks) {
    const mi = Math.round(mk * perMin);
    const rows = games.map((r) => r.months[mi - 1]).filter(Boolean);
    if (rows.length * 2 <= games.length) { console.log(cell(mk, 6) + cell(mi, 7) + '  (the bot stopped two years after Metropolis)'); break; }
    const from = Math.max(0, mi - 5 * perMin);
    const acts = median(games.map((r) => r.months.slice(from, mi).reduce((s, m) => s + m.acts, 0)));
    const idle = median(games.map((r) => r.months.slice(from, mi).filter((m) => !m.acts).length));
    const title = g.MILESTONES[median(rows.map((r) => r.title))].name;
    console.log(cell(mk, 6) + cell(mi, 7) + '  ' + title.padEnd(10) + cell(median(rows.map((r) => r.pop)), 5) + cell(kmoney(median(rows.map((r) => r.money))), 9) +
      cell(kmoney(median(rows.map((r) => r.net))), 7) + cell(median(rows.map((r) => r.houses)), 7) + cell(median(rows.map((r) => r.happy)), 7) +
      cell(acts, 12) + cell(idle + ' / ' + (mi - from), 30));
  }
}

// the cities are played in child processes (this file with --worker), each on its own core
function playAll(jobs, workers) {
  if (workers <= 1 || jobs.length < 4) return Promise.resolve(jobs.map((j) => { const r = playCity(j.name, j.difficulty, j.seed, j.maxMonths, false, false, j.kind); delete r.months; return r; }));
  return new Promise((resolve, reject) => {
    const out = new Array(jobs.length);
    let next = 0, done = 0;
    const order = jobs.map((_, i) => i);
    for (let w = 0; w < Math.min(workers, jobs.length); w++) {
      const child = fork(__filename, ['--worker', '--set', opt('--set', ''), '--eval', opt('--eval', '')]);
      const give = () => { if (next < order.length) { const i = order[next++]; child.send({ i, job: jobs[i] }); } else child.kill(); };
      child.on('message', (m) => { out[m.i] = m.result; if (++done === jobs.length) resolve(out); give(); });
      child.on('exit', (code) => { if (code) reject(new Error('a worker stopped with code ' + code)); });
      child.on('error', reject);
      give();
    }
  });
}

async function main() {
  if (flag('--list')) {
    for (const p in PROFILES) console.log(p.padEnd(12) + PROFILES[p].note);
    return;
  }
  const quick = flag('--quick');
  const nSeeds = +opt('--seeds', quick ? 2 : 5);
  const seeds = opt('--seed') ? [+opt('--seed')] : Array.from({ length: nSeeds }, (_, i) => i + 1);
  const maxMonths = +opt('--months', quick ? 240 : 480);
  const difficulties = opt('--difficulty') ? opt('--difficulty').split(',') : g.DIFFICULTY_ORDER;
  const pick = opt('--profile') || opt('--trace') || opt('--timeline');
  const names = pick ? pick.split(',') : Object.keys(PROFILES);
  for (const n of names) if (!PROFILES[n]) { console.error('no profile "' + n + '" (see --list)'); process.exit(2); }

  if (opt('--timeline')) { for (const n of names) timeline(n, difficulties.length === 3 ? 'medium' : difficulties[0], seeds, maxMonths); return; }
  if (opt('--trace')) {
    for (const d of difficulties.length === 3 ? ['medium'] : difficulties) {
      console.log(`${names[0]}, ${d}, seed ${seeds[0]}: ${PROFILES[names[0]].note}`);
      const r = playCity(names[0], d, seeds[0], maxMonths, true, false, opt('--map', 'river'));
      console.log('  titles at months ' + r.titles.slice(1).join(', ') + (r.rescues.length ? '; helped by the region in month ' + r.rescues.join(', ') : '') + (r.error ? '; the mistake ' + JSON.stringify(r.error) : '') + '; actions ' + JSON.stringify(r.acts));
      console.log('  built ' + JSON.stringify(r.built) + '; burnt ' + r.burnt + ', flooded ' + r.flooded);
    }
    return;
  }

  const t0 = Date.now();
  const jobs = [];
  const kinds = opt('--map', 'river').split(',');
  for (const k of kinds) if (!g.MAP_KINDS.includes(k)) { console.error('no map "' + k + '": ' + g.MAP_KINDS.join(', ')); process.exit(2); }
  for (const n of names) for (const k of kinds) for (const d of difficulties) for (const s of seeds) jobs.push({ name: n, difficulty: d, seed: s, maxMonths, kind: k });
  const times = flag('--times');
  const results = await playAll(jobs, +opt('--jobs', Math.max(1, Math.min(6, os.availableParallelism() - 1))));
  if (times) for (const r of results.slice().sort((a, b) => b.seconds - a.seconds).slice(0, 12)) console.log(`  ${r.seconds.toFixed(1)} s  ${r.profile} ${r.difficulty} seed ${r.seed}: ${r.lastMonth} months, ${r.popEnd} residents`);
  const rows = [];
  for (const n of names) for (const k of kinds) for (const d of difficulties) {
    const o = row(results.filter((r) => r.profile === n && r.difficulty === d && r.kind === k), g.MONTH_SECONDS);
    if (kinds.length > 1) o.profile = n + '/' + k;
    rows.push(o);
  }
  if (flag('--json')) { console.log(JSON.stringify(rows, null, 1)); return; }
  if (opt('--set') || opt('--eval')) console.log('WHAT IF: ' + [opt('--set', ''), opt('--eval', '')].filter(Boolean).join(' | '));
  console.log(`City Builder bot: ${names.length} profiles x ${difficulties.length} difficulties x ${seeds.length} seeds, up to ${maxMonths} months (${Math.round(maxMonths * g.MONTH_SECONDS / 60)} min at ▶)`);
  printTable(rows);
  printTitles(rows);
  printStars(rows);
  printMistakes(results);
  printWishes(results);
  if (flag('--buys')) for (const r of results) console.log(r.profile, r.difficulty, r.seed, 'titles', r.titles.slice(1).join(' '), r.buys.join(', ') + '; the longest stretch with nothing to do ended in month ' + r.deadAt);
  console.log(`\n${rows.length * seeds.length} cities in ${((Date.now() - t0) / 1000).toFixed(1)} s. Columns and profiles: the header of tools/bot.js, --list.`);
}

if (flag('--worker')) {
  process.on('message', (m) => { const j = m.job, t = Date.now(); const r = playCity(j.name, j.difficulty, j.seed, j.maxMonths, false, false, j.kind); delete r.months; r.seconds = (Date.now() - t) / 1000; process.send({ i: m.i, result: r }); });
} else if (require.main === module) main();
// a city played for `months` and saved as the game saves it: { save (the text of cityBuilder.save.v1), result }.
// tools/stage-shots.js puts it into the page's localStorage to look at a village, a town, a metropolis.
function saveAt(name, difficulty, seed, months, kind) {
  const result = playCity(name, difficulty, seed, months, false, true, kind);
  return { save: ctx.run('Storage.saveCity(city); localStorage.getItem(SAVE_KEY)'), result };
}

module.exports = { playCity, saveAt, PROFILES, DEFAULTS };
