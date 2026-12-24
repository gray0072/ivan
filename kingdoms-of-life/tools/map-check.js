#!/usr/bin/env node
'use strict';

// Kingdoms of Life — checks the maps (data/maps/, spec/adventure.md › Map) and prints one as ASCII. Session 10e: every
// game deals a map's things to their slots by its seed (sim/mapgen.js), so the checks below run on the fixed layout
// and on the layout of MANY seeds (--seeds N, 200 by default), each through newGame for all three kingdoms:
//   - the size matches `rows`, every letter is a biome, the rim is rock;
//   - the capital, every object, neutral and hunter spawn stands on a passable tile, inside the map, one thing a tile;
//   - every passable tile is reachable from the capital (8 directions, a diagonal never cuts a rock corner) with the
//     path rule of session 7a: a tile with an object (or a colony) is entered only as a path's target, never passed
//     through (sim/path.js), so an object on a narrow pass must not shut what lies behind it; a current or a whirlpool
//     carries on to its exit; currents and whirlpools lead to passable tiles; whirlpools come in pairs;
//   - every neutral has a free tile next to it (no object) that a path reaches: the battle starts from there;
//   - a settlement site in every biome but rock; a source of every stock atom (C, N, P), a C source near the capital;
//   - a guard stands next to what it guards and what it guards exists; the Lair is guarded by the chapter's boss;
//   - every blueprint names a molecule; hunter kinds are creatures;
//   - a warning (not a failure) lists the unguarded objects a Leader cannot reach while every neutral still stands
//     (fixed layout only);
//   - session 10d, the fossil bed (`bed`, sim/fossils.js): on a free passable tile (no object, neutral nor capital),
//     out of every neutral's zone, and it and at least FOSSIL_MAP_SHOW fossils reachable from the capital without
//     passing a strong guard (STRONG: the far and Equatorial Sea guards of tools/battle-check.js GROUPS, the boss) —
//     a near or middle guard on the way may be fought, so it does not shut the way;
//   - session 11a, chapters by number: a map may name its own letters (`legend`); a biome with `noSite` (the river, a
//     ford) needs no site; a blueprint of a molecule not in the data yet is a warning on a later chapter's map (its
//     chemistry comes in a later session: sim/state.js keeps it off); on a map with both realms (CONDITIONS[c].realm:
//     💧 water, 🐾 land): each realm is one connected area from the capital (its own tiles and the meeting tiles — a
//     biome with no realm condition: the coast, the fords; objects entered only as a path's end), no object, neutral or
//     capital stands on the river or a ford, and every guard has a free tile next to it that the realm of what it
//     guards reaches (a meeting tile: either realm; a guard of nothing: either realm);
//   - session 10e, the first days' needs (FIRST: the Limestone Rock, the glycine blueprint, the Upwelling, the CO₂
//     Vent) are reached without entering any other neutral's zone (a zone ends a move, sim/path.js), a guarded one up
//     to a free tile next to its guard; the next steps of the tutorial (NEXT: the DNA link, the Nitrogen Bacteria)
//     without passing a strong guard;
//   - session 10e, the slots (`shuffle`): every slot on a passable tile of the item's biome (sources, sites, the tide
//     pool, the dwelling), a guard's tile next to its object, a guarded item's slots with a guard tile; no tile in two
//     groups nor on a fixed thing (the capital, an object or neutral not shuffled, a hunter spawn, a bed slot); a
//     group's things of one guard tier (TIER, from battle-check's GROUPS).
//   - session 14a: the realms at every stage before the end (chapter 5: before pulse 1 and after pulses 1 and 2); a map
//     with `splitAt` (chapter 5) has the land as two areas from that pulse on, the capital's and the far one, and a pair
//     of drift rafts (`raft`, one on each side: session 14d) joins them; a guard of an object whose kind is not in the
//     data yet (the raft) is not a failure.
//   - session 16a: a map with `landAreas` (chapter 6: [3, 2, 1, 1]) has that many land areas at the start, after each
//     pulse and at the end (the stage after the last pulse is checked too); a biome that dies is out of every realm
//     when the chapter's dead biomes are not passable (`deadPassable: false`, chapter 6's ice sheet); the sea is one
//     area at every stage; a guard is fought by its realm from the capital at some stage before the end (America is
//     reached on foot after pulse 2), or else it is printed as reached only by an army that breathes in both realms
//     (chapter 6's Antarctica, an island lost at pulse 1). `splitAt` stays chapter 5's (its drift rafts).
//   - session 16e: the same map played in the sim through its real pulses (endDay): the land an army can walk at the
//     start, after each pulse and at the end has as many areas as `landAreas` says (chapter 6: 376 + 93 + 51 tiles →
//     376 + 93 → 493 → 454).
// It prints the worst seed: the longest way (steps) from the capital to a first days' need, and its map.
// Usage: node kingdoms-of-life/tools/map-check.js [--quiet] [--seeds N] [--seed N (print that seed's map)]
//   — exits 1 on any failure.

const load = require('./sim-load');
const ctx = load();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const quiet = process.argv.includes('--quiet');
const SEEDS = arg('--seeds', 200), SHOW = arg('--seed', null);
const errors = [], warnings = [];
const err = (s) => errors.push(s);

const NEAR_C = 8;   // a C source this many tiles (Chebyshev) from the capital at most
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const KINGDOMS = ['arthropods', 'sea', 'micro'];

const D = ctx.run('({ CONDITIONS, CHAPTERS, MAPS, BIOMES, BIOME_BY_LETTER, SOURCE_KINDS, MOLECULES, UNITS, STOCK_ATOMS, FOSSIL_MAP_SHOW, OBJECT_TYPES })');
// the guards' tiers (tools/battle-check.js GROUPS; keep the lists alike); STRONG: the guards stronger than "middle"
const TIER = {
  near: ['gLime', 'gUp', 'gCold1', 'gChitin', 'gMud2', 'gAdren'],
  middle: ['gNitro', 'gVitA', 'gReef', 'gCold2', 'gMud1', 'gDna', 'gPolyps'],
  far: ['gPhos', 'gDepths1', 'gH2s', 'gSmokers', 'gPeroxide', 'gCreatine', 'gDepths2'],
  equator: ['gEq1', 'gEq2', 'boss']
};
// session 12a: chapter 3's map has its own guard ids (spec/chapter3.md › 8.3: near, middle, far, the boss); a map not
// named here uses chapter 1's lists (chapter 2's map has no shuffle)
const TIERS = {
  ch3: {
    near: ['gCoal', 'gUp', 'gSwamp1', 'gFusu', 'gRoachDw'],
    middle: ['gFord1', 'gFord2', 'gMud', 'gSwamp2', 'gLime', 'gMeadow', 'gLimeBp', 'gShelf', 'gColdUp', 'gCold2', 'gSouth1', 'gLitter'],
    far: ['gDeep1', 'gPhos', 'gDeep2', 'gCold1', 'gFord3', 'gStarch', 'gRock', 'gUp1', 'gUp2', 'gUric', 'gSouth2', 'gPinene'],
    equator: ['boss']
  },
  // session 13a: chapter 4's (spec/chapter4.md › 8.3)
  ch4: {
    near: ['gWax', 'gRift', 'gRock', 'gSalt', 'gCoccoDw'],
    middle: ['gLake', 'gHyperDw', 'gBeetleDw', 'gDes1', 'gDes2', 'gFord1', 'gFord2', 'gCold', 'gBor1', 'gConoDw', 'gDeep1'],
    far: ['gTreh', 'gUp1', 'gUp2', 'gLitter', 'gCycadDw', 'gUpw', 'gReef', 'gTeth1', 'gTeth2', 'gBor2', 'gPhos', 'gDeep2', 'gPol1', 'gPol2', 'gDicro'],
    equator: ['boss']
  },
  // session 14a: chapter 5's (spec/chapter5.md › 8.3)
  ch5: {
    near: ['gChalk', 'gDung', 'gChloro', 'gDelta', 'gAmmoDw'],
    middle: ['gF1', 'gF2', 'gS1', 'gS2', 'gQ1', 'gLow', 'gLowSea', 'gLitter', 'gUp', 'gMelanin', 'gAmberDw', 'gMareldDw', 'gP1'],
    far: ['gP2', 'gG1', 'gG2', 'gR1', 'gR2', 'gD1', 'gD2', 'gReef', 'gPhos', 'gRock', 'gSucrose', 'gMaiaDw', 'gMagnoliaDw', 'gRaft'],
    equator: ['boss']
  },
  // session 16a: chapter 6's (spec/chapter6.md › 8.3)
  ch6: {
    near: ['gKelp', 'gAmber', 'gGlycerol', 'gF', 'gB1', 'gN1'],
    middle: ['gDung', 'gRock', 'gN2', 'gK1', 'gK2', 'gQ1', 'gV1', 'gV2', 'gM1', 'gA1', 'gD1', 'gReindeerDw', 'gGastDw', 'gAntDw', 'gGrassDw', 'gSealDw'],
    far: ['gUp', 'gPhos', 'gFat', 'gM2', 'gJ1', 'gJ2', 'gD2', 'gQ2', 'gA2', 'gB2', 'gP1', 'gP2', 'gLichenDw'],
    equator: ['boss']
  }
};
let TIER_NOW = TIER;
const tierOf = (id) => Object.keys(TIER_NOW).find((t) => TIER_NOW[t].includes(id)) || null;
let STRONG = TIER.far.concat(TIER.equator);
// session 10e: what the first days need (no fight but its own guard) and the tutorial's next steps (no strong guard);
// session 12a: chapter 3's (the Peat by the capital, the Upwelling; then the Swamp Mud)
// session 13a: chapter 4's (the Horsetail Reeds and the wax blueprint by the capital; then the Lake Mud)
// session 14a: chapter 5's (the Delta Mud and the Cypress Litter by the capital; then the Dung Field and chlorophyll)
// session 16a: chapter 6's (the Lake Mud and the Leaf Litter by the capital; then the Herd Dung and the Kelp Forest)
const FIRSTS = { ch3: ['srcPeat', 'srcUp'], ch4: ['srcReeds', 'bpWax'], ch5: ['srcMud', 'srcCypress'], ch6: ['srcMud', 'srcLitter'] },
  NEXTS = { ch3: ['srcMud'], ch4: ['srcMud'], ch5: ['srcDung', 'bpChloro'], ch6: ['srcDung', 'srcKelp'] };
let FIRST = ['srcLime', 'bpGlycine', 'srcUp', 'srcVent'];
let NEXT = ['bpDna', 'srcNitro'];
const FIRST1 = FIRST, NEXT1 = NEXT;
// the kinds that must stay in their biome when shuffled
const KEEP_BIOME = ['source', 'site', 'tidepool', 'dwelling'];

for (const ch of Object.keys(D.CHAPTERS)) {
  const chapter = D.CHAPTERS[ch], m = D.MAPS[chapter.map], tag = 'chapter ' + ch + ' (' + chapter.map + ')';
  if (!m) { err(tag + ': no map'); continue; }
  TIER_NOW = TIERS[chapter.map] || TIER; STRONG = TIER_NOW.far.concat(TIER_NOW.equator);
  FIRST = FIRSTS[chapter.map] || FIRST1; NEXT = NEXTS[chapter.map] || NEXT1;
  if (m.rows.length !== m.h) err(tag + ': ' + m.rows.length + ' rows, h is ' + m.h);
  m.rows.forEach((r, y) => {
    if (r.length !== m.w) err(tag + ': row ' + y + ' has ' + r.length + ' letters, w is ' + m.w);
    for (const c of r) if (!(m.legend || D.BIOME_BY_LETTER)[c]) err(tag + ': row ' + y + ' has the letter ' + c + ', not a biome');
  });
  const letter = (x, y) => (x >= 0 && y >= 0 && x < m.w && y < m.h ? m.rows[y][x] : '#');
  const legend = m.legend || D.BIOME_BY_LETTER;   // session 11a: a map's own letters
  const biome = (x, y) => legend[letter(x, y)];
  const pass = (x, y) => !!biome(x, y) && !D.BIOMES[biome(x, y)].impassable;
  const cheb = (a, c) => Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y));
  for (let x = 0; x < m.w; x++) if (pass(x, 0) || pass(x, m.h - 1)) err(tag + ': the rim is open at column ' + x);
  for (let y = 0; y < m.h; y++) if (pass(0, y) || pass(m.w - 1, y)) err(tag + ': the rim is open at row ' + y);
  for (const h of chapter.hunters || []) if (!D.UNITS[h.u]) err(tag + ': hunter ' + h.u + ' is not a creature');
  for (const n of m.neutrals) for (const s of n.army.concat(n.alt || [])) if (!D.UNITS[s.u]) err(tag + ': neutral ' + n.id + ' has an unknown creature ' + s.u);
  // session 10g: `nFor: { kingdom: n }` (a count of a stack for one kingdom, sim/state.js stackN) names a kingdom of the
  // chapter and a whole number of at least 1
  const nForOk = (s, what) => { for (const [k, v] of Object.entries(s.nFor || {})) if (!(chapter.kingdoms || []).includes(k) || !(Number.isInteger(v) && v >= 1)) err(tag + ': ' + what + ' nFor ' + k + ': ' + v + ' (a kingdom of the chapter and a whole number ≥ 1)'); };
  for (const h of chapter.hunters || []) nForOk(h, 'hunter ' + h.u);
  for (const n of m.neutrals) for (const s of n.army.concat(n.alt || [])) nForOk(s, 'neutral ' + n.id);
  for (const o of m.objects.filter((o) => o.t === 'blueprint')) {
    if (D.MOLECULES[o.mol]) continue;
    if (+ch > 1) warnings.push(tag + ': blueprint ' + o.id + ' names a molecule not in the data yet (' + o.mol + '): it stays off the map');
    else err(tag + ': blueprint ' + o.id + ' names no molecule (' + o.mol + ')');
  }

  // session 10e: the slots of the reshuffle, checked once for every seed they can give
  if (m.shuffle) checkSlots(m, tag, { biome, pass, cheb });

  // the layouts: the fixed one, then the seeds' (each through newGame for the three kingdoms)
  const results = [];
  const fixed = ctx.run(`placeMap(MAPS.${chapter.map}, 0, true)`);
  // balance 4-5: a guard that a pulse brings (`from: k`, sim/chapter.js guardsCome: chapter 5's crocodiles of the flooded
  // Lowland) is not on the map at the start: checked on its own — next to what it guards, on a tile that pulse turns
  fixed.neutrals = fixed.neutrals.filter((n) => !n.from);
  for (const n of m.neutrals.filter((x) => x.from)) {
    const o = m.objects.find((x) => x.id === n.guards), p = ((chapter.cat || {}).pulses || [])[n.from - 1];
    if (!o || cheb(o, n) !== 1) err(tag + ': the guard ' + n.id + ' (from pulse ' + n.from + ') does not stand next to ' + n.guards);
    if (!p || !p.changes || !p.changes[biome(n.x, n.y)]) err(tag + ': the guard ' + n.id + ' comes at pulse ' + n.from + ', which does not turn its tile (' + biome(n.x, n.y) + ')');
  }
  results.push(checkLayout(m, chapter, tag + ' fixed', fixed, { biome, pass, cheb, warn: true }));
  if (m.shuffle) for (let seed = 1; seed <= SEEDS; seed++) {
    const lays = KINGDOMS.map((k) => ctx.run(`(() => { newGame({ kingdom: '${k}', difficulty: 'medium', chapter: ${ch}, seed: ${seed} });
      return JSON.stringify({ objects: G.objects, neutrals: G.neutrals.filter((n) => !n.hunter).map((n) => ({ id: n.id, x: n.x, y: n.y, guards: n.guards, boss: n.boss })), bed: G.bed }); })()`));
    if (lays.some((l) => l !== lays[0])) err(tag + ' seed ' + seed + ': the kingdoms got different layouts');
    const g = JSON.parse(lays[0]);
    // the neutrals' armies from the data (the placed copy has the kingdom's stacks)
    const lay = { objects: g.objects, neutrals: g.neutrals.map((n) => Object.assign({}, m.neutrals.find((x) => x.id === n.id), { x: n.x, y: n.y })), bed: g.bed };
    results.push(Object.assign(checkLayout(m, chapter, tag + ' seed ' + seed, lay, { biome, pass, cheb }), { seed }));
  }
  const seeds = results.filter((r) => r.seed);
  const ways = new Set(seeds.map((r) => r.key));
  if (m.shuffle && seeds.length > 20 && ways.size < seeds.length / 2) err(tag + ': only ' + ways.size + ' different layouts in ' + seeds.length + ' seeds');
  const worst = seeds.slice().sort((a, b) => b.far - a.far || b.sum - a.sum)[0];
  if (!quiet) {
    console.log(tag + ': fixed layout and ' + seeds.length + ' seeds (' + ways.size + ' different layouts), × ' + KINGDOMS.length + ' kingdoms');
    const fars = seeds.map((r) => r.far).sort((a, b) => a - b);
    const opens = seeds.map((r) => r.open).sort((a, b) => a - b);
    if (opens.length) console.log('  open sea round the capital (tiles reached without entering a zone): fixed ' + results[0].open + ', seeds min ' + opens[0] + ', median ' + opens[opens.length >> 1] + ', max ' + opens[opens.length - 1]);
    if (fars.length) console.log('  steps to the farthest first days\' need: fixed ' + results[0].far + ', seeds min ' + fars[0] + ', median ' + fars[fars.length >> 1] + ', max ' + fars[fars.length - 1]);
    const bedOk = seeds.filter((r) => r.bedMoved).length;
    if (seeds.length) console.log('  the fossil bed away from its fixed spot in ' + bedOk + ' of ' + seeds.length + ' seeds');
    const show = SHOW !== null ? results.find((r) => r.seed === SHOW) : worst || results[0];
    if (show) {
      console.log('  ' + (SHOW !== null ? 'seed ' + SHOW : worst ? 'the worst seed ' + worst.seed : 'the fixed layout') + ': ' + show.info);
      printMap(m, show.tag, show.lay);
    }
  }
}

// the slots of the reshuffle: biomes, guards next to their objects, no tile in two groups nor on a fixed thing
function checkSlots(m, tag, { biome, pass, cheb }) {
  const byId = {}, guard = {}, owner = {};
  for (const o of m.objects) byId[o.id] = o;
  for (const n of m.neutrals) if (n.guards) guard[n.guards] = n;
  const moved = new Set(), claim = (k, who) => { if (owner[k] && owner[k] !== who) err(tag + ': the tile ' + k + ' is in ' + owner[k] + ' and ' + who); else owner[k] = who; };
  m.shuffle.forEach((g, gi) => {
    const name = 'group ' + (gi + 1) + ' (' + g.ids.join(', ') + ')';
    if (g.slots.length < g.ids.length) err(tag + ': ' + name + ' has fewer slots than things');
    const tiers = new Set();
    for (const id of g.ids) {
      const o = byId[id];
      if (!o) { err(tag + ': ' + name + ' names no object ' + id); continue; }
      if (moved.has(id)) err(tag + ': ' + id + ' is in two groups');
      moved.add(id);
      const n = guard[id];
      if (n) moved.add(n.id);
      tiers.add(n ? tierOf(n.id) || n.id : 'free');
      if (n && n.boss) err(tag + ': the Lair and its boss must not move (' + name + ')');
      if (o.t === 'current' || o.t === 'whirlpool' || o.t === 'lair') err(tag + ': ' + id + ' must not move');
      for (const s of g.slots) {
        if (KEEP_BIOME.includes(o.t) && biome(s[0], s[1]) !== biome(o.x, o.y)) err(tag + ': ' + id + ' (' + biome(o.x, o.y) + ') has a slot ' + s[0] + ',' + s[1] + ' in ' + biome(s[0], s[1]));
        if (n && s.length < 4) err(tag + ': ' + id + ' is guarded, its slot ' + s[0] + ',' + s[1] + ' has no guard tile');
      }
    }
    if (tiers.size > 1) err(tag + ': ' + name + ' mixes guard tiers: ' + [...tiers].join(', '));
    const mine = new Set();
    for (const s of g.slots) {
      const tiles = [[s[0], s[1]]].concat(s.length >= 4 ? [[s[2], s[3]]] : []);
      if (s.length >= 4 && cheb({ x: s[0], y: s[1] }, { x: s[2], y: s[3] }) !== 1) err(tag + ': ' + name + ': the guard tile ' + s[2] + ',' + s[3] + ' is not next to ' + s[0] + ',' + s[1]);
      for (const [x, y] of tiles) {
        if (!pass(x, y)) err(tag + ': ' + name + ': a slot tile ' + x + ',' + y + ' is ' + (biome(x, y) || 'nothing'));
        const k = x + ',' + y;
        // a group of several things: its slots never share a tile, so any deal puts one thing a tile
        if (g.ids.length > 1 && mine.has(k)) err(tag + ': ' + name + ': two slots share ' + k);
        mine.add(k);
        claim(k, name);
      }
    }
  });
  const fixedTiles = [['the capital', m.capital]].concat(m.objects.filter((o) => !moved.has(o.id)).map((o) => [o.id, o]),
    m.neutrals.filter((n) => !moved.has(n.id)).map((n) => [n.id, n]), (m.hunterSpawns || []).map((h, i) => ['hunter spawn ' + (i + 1), h]),
    (m.bedSlots || []).map(([x, y]) => ['a bed slot', { x, y }]));
  for (const [who, p] of fixedTiles) { const k = p.x + ',' + p.y; if (owner[k]) err(tag + ': ' + who + ' stands on a slot of ' + owner[k] + ' (' + k + ')'); }
  for (const [x, y] of m.bedSlots || []) if (!pass(x, y)) err(tag + ': a bed slot on rock at ' + x + ',' + y);
}

// one layout { objects, neutrals, bed } → { tag, lay, far, sum, key, info, bedMoved }; failures go to errors
function checkLayout(m, chapter, tag, lay, { biome, pass, cheb, warn }) {
  const objects = lay.objects, neutrals = lay.neutrals, bed = lay.bed;
  // one thing a tile, all on passable tiles
  const taken = {};
  const place = (what, x, y) => {
    if (!pass(x, y)) err(tag + ': ' + what + ' stands on ' + (biome(x, y) || 'nothing') + ' at ' + x + ',' + y);
    const k = x + ',' + y;
    if (taken[k]) err(tag + ': ' + what + ' and ' + taken[k] + ' share ' + k); else taken[k] = what;
  };
  place('the capital', m.capital.x, m.capital.y);
  const byId = {};
  for (const o of objects) { place(o.id, o.x, o.y); if (byId[o.id]) err(tag + ': two objects ' + o.id); byId[o.id] = o; }
  for (const n of neutrals) place(n.id, n.x, n.y);
  for (const h of m.hunterSpawns || []) if (!pass(h.x, h.y)) err(tag + ': a hunter spawn on rock at ' + h.x + ',' + h.y);

  // reachability from the capital: plain, then with every neutral and guarded object in the way
  const guarded = new Set(neutrals.filter((n) => n.guards).map((n) => n.guards));
  const blocked = new Set(neutrals.map((n) => n.x + ',' + n.y)
    .concat(objects.filter((o) => guarded.has(o.id)).map((o) => o.x + ',' + o.y)));
  const jumps = {};
  for (const o of objects) {
    if (o.t === 'current') jumps[o.x + ',' + o.y] = o.to;
    if (o.t === 'whirlpool') { const p = byId[o.pair]; if (p) jumps[o.x + ',' + o.y] = { x: p.x, y: p.y }; }
  }
  // the tiles a path ends on and never passes: every object (sim/path.js blockedTiles; the capital is the start);
  // with `zones` also every tile of a neutral's zone (a move ends there, sim/path.js), a neutral's own tile shut
  const objTile = new Set(objects.map((o) => o.x + ',' + o.y));
  const zone = new Set();
  for (const n of neutrals) for (const [dx, dy] of DIRS) zone.add((n.x + dx) + ',' + (n.y + dy));
  const neutralTile = new Set(neutrals.map((n) => n.x + ',' + n.y));
  function flood(withNeutrals, zones) {
    const seen = new Map([[m.capital.x + ',' + m.capital.y, 0]]), q = [[m.capital.x, m.capital.y]];
    const shut = withNeutrals instanceof Set ? withNeutrals : withNeutrals ? blocked : zones ? neutralTile : null;
    const ok = (x, y) => pass(x, y) && !(shut && shut.has(x + ',' + y));
    const add = (nx, ny, d) => { const k = nx + ',' + ny; if (!seen.has(k) && ok(nx, ny)) { seen.set(k, d); q.push([nx, ny]); } };
    while (q.length) {
      const [x, y] = q.shift(), k0 = x + ',' + y, j0 = jumps[k0], d = seen.get(k0) + 1;
      const home = x === m.capital.x && y === m.capital.y;
      // an object's tile: reached, but the way goes on only through a current's or a whirlpool's exit
      if (objTile.has(k0) && !home) { if (j0) add(j0.x, j0.y, d); continue; }
      if (zones && zone.has(k0) && !home) continue;
      for (const [dx, dy] of DIRS) {
        if (dx && dy && (!pass(x + dx, y) || !pass(x, y + dy))) continue;
        add(x + dx, y + dy, d);
      }
      if (j0) add(j0.x, j0.y, d);
    }
    return seen;
  }
  const reach = flood(false);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (pass(x, y) && !reach.has(x + ',' + y)) err(tag + ': ' + x + ',' + y + ' (' + biome(x, y) + ') cannot be reached from the capital');
  // a neutral is fought from a free tile next to it that a path reaches
  const freeNext = (n, set) => DIRS.some(([dx, dy]) => { const k = (n.x + dx) + ',' + (n.y + dy); return set.has(k) && !objTile.has(k) && !neutralTile.has(k); });
  for (const n of neutrals) if (!freeNext(n, reach)) err(tag + ': neutral ' + n.id + ' has no free tile next to it that a path reaches');
  if (warn) {
    const reachN = flood(true);
    const shut = objects.filter((o) => !guarded.has(o.id) && !reachN.has(o.x + ',' + o.y)).map((o) => o.id);
    if (shut.length) warnings.push(tag + ': behind neutrals at the start: ' + shut.join(', '));
  }

  // the zones of the strong guards (and their objects) shut: what may be fought on the way is only near or middle
  const strong = new Set(neutralTile);
  for (const n of neutrals) if (STRONG.includes(n.id)) for (const [dx, dy] of DIRS) strong.add((n.x + dx) + ',' + (n.y + dy));
  for (const o of objects) { const g = neutrals.find((n) => n.guards === o.id); if (g && STRONG.includes(g.id)) strong.add(o.x + ',' + o.y); }
  const reachS = flood(strong);

  // session 10e: the first days' needs without another guard's zone on the way; the next steps past no strong guard
  const reachZ = flood(false, true);
  let far = 0, sum = 0;
  const steps = (id, set) => {
    const o = byId[id];
    if (!o) return null;
    const g = neutrals.find((n) => n.guards === id);
    if (!g) return set.has(o.x + ',' + o.y) ? set.get(o.x + ',' + o.y) : null;
    let best = null;
    for (const [dx, dy] of DIRS) {
      const k = (g.x + dx) + ',' + (g.y + dy);
      if (set.has(k) && !objTile.has(k) && !neutralTile.has(k) && (best === null || set.get(k) < best)) best = set.get(k);
    }
    return best;
  };
  for (const id of FIRST) {
    if (!byId[id]) continue;
    const s = steps(id, reachZ);
    if (s === null) err(tag + ': ' + id + ' (a first days\' need) cannot be reached without entering another guard\'s zone');
    else { far = Math.max(far, s); sum += s; }
  }
  for (const id of NEXT) if (byId[id] && steps(id, reachS) === null) err(tag + ': ' + id + ' cannot be reached without passing a strong guard');

  // session 10d: the fossil bed and the fossils that uncover its map, reachable past the near and middle guards
  let bedInfo = '';
  if (bed) {
    const k = bed.x + ',' + bed.y;
    if (!pass(bed.x, bed.y)) err(tag + ': the fossil bed stands on ' + (biome(bed.x, bed.y) || 'nothing') + ' at ' + k);
    if (taken[k]) err(tag + ': the fossil bed and ' + taken[k] + ' share ' + k);
    for (const n of neutrals) if (cheb(n, bed) <= 1) err(tag + ': the fossil bed is in the zone of ' + n.id);
    if (!reachS.has(k)) err(tag + ': the fossil bed at ' + k + ' cannot be reached without passing a far guard');
    const fos = objects.filter((o) => o.t === 'fossil'), ok = fos.filter((o) => reachS.has(o.x + ',' + o.y));
    if (ok.length < D.FOSSIL_MAP_SHOW) err(tag + ': only ' + ok.length + ' of ' + fos.length + ' fossils can be reached without a far guard (' + D.FOSSIL_MAP_SHOW + ' needed for the fossil map)');
    bedInfo = '; the fossil bed at ' + k + ' (' + biome(bed.x, bed.y) + '), fossils past near and middle guards ' + ok.length + ' of ' + fos.length;
  }

  // currents, whirlpools
  for (const o of objects) {
    if (o.t === 'current' && (!o.to || !pass(o.to.x, o.to.y))) err(tag + ': current ' + o.id + ' leads to rock');
    if (o.t === 'whirlpool' && (!byId[o.pair] || byId[o.pair].pair !== o.id)) err(tag + ': whirlpool ' + o.id + ' has no pair that names it back');
  }

  // sites, sources, blueprints
  const siteBiomes = new Set(objects.filter((o) => o.t === 'site').map((o) => biome(o.x, o.y)));
  const onMap = new Set(m.rows.flatMap((r, y) => [...r].map((c, x) => biome(x, y))));
  for (const b of Object.keys(D.BIOMES)) if (!D.BIOMES[b].impassable && !D.BIOMES[b].noSite && onMap.has(b) && !siteBiomes.has(b)) err(tag + ': no settlement site in ' + b);
  const srcAtoms = {};
  for (const o of objects.filter((o) => o.t === 'source')) {
    const k = D.SOURCE_KINDS[o.kind];
    if (!k) { err(tag + ': source ' + o.id + ' of an unknown kind ' + o.kind); continue; }
    (srcAtoms[k.atom] = srcAtoms[k.atom] || []).push(o);
  }
  for (const a of D.STOCK_ATOMS) if (!srcAtoms[a]) err(tag + ': no source of ' + a);
  if (srcAtoms.C && !srcAtoms.C.some((o) => cheb(o, m.capital) <= NEAR_C)) err(tag + ': no C source within ' + NEAR_C + ' tiles of the capital');
  
  // session 11a: the two realms (spec/chapter2.md › 5.1, 8)
  const realms = Object.keys(D.CONDITIONS).filter((c) => D.CONDITIONS[c].realm && [...onMap].some((b) => D.BIOMES[b].cond.includes(c)));
  // session 12a: the realms again after pulse 1 of a chapter with several pulses (chapter 3: the Coal Swamp dries, so
  // it is land; a dead biome stays in its realm, `deadPassable`); the capital's harbour is both realms at every stage
  const P = chapter.cat.pulses || [];
  // session 13c: in a chapter with a monsoon (chapter 4) every stage twice, in a wet and a dry week: a biome with
  // `byWeek` (the wadi) has the week's conditions — no army may be cut off by the weather
  // (session 16a: on a map with `landAreas` a biome that dies is out of every realm when dead biomes are not passable)
  const areas = m.landAreas, deadOut = !!areas && chapter.cat.deadPassable === false;
  const stageConds = (k, w) => (b) => { if (w && D.BIOMES[b].byWeek) return D.BIOMES[b].byWeek[w]; let c = D.BIOMES[b].cond; for (const p of P.slice(0, k)) if (b in p.changes) c = p.changes[b] || (deadOut ? null : c); return c; };
  const weathers = chapter.monsoon ? ['wet', 'dry'] : [null];
  const stages = [];
  // (session 14a: every stage before the end — chapter 5 has two pulses before it, the High Sea and the asteroid;
  // session 16a: with `landAreas` the end too)
  if (realms.length) for (let k = 0; k < Math.max(1, P.length + (areas ? 1 : 0)); k++) for (const w of weathers) stages.push([k, stageConds(k, w), w]);
  if (areas && areas.length !== P.length + 1) err(tag + ': landAreas has ' + areas.length + ' numbers, the start and ' + P.length + ' pulses need ' + (P.length + 1));
  const reachEver = {}, reachBoth = new Set();
  for (const [stage, condOf, weather] of stages) {
    const realmOf = (b) => (condOf(b) || []).filter((c) => D.CONDITIONS[c].realm);
    const harbour = (x, y) => !!m.capital.harbour && x === m.capital.x && y === m.capital.y;
    const inRealm = (x, y, r) => pass(x, y) && condOf(biome(x, y)) !== null && (harbour(x, y) || realmOf(biome(x, y)).length === 0 || r === '*' || realmOf(biome(x, y)).includes(r));
    const sTag = (stage === P.length && areas ? ' at the end' : stage ? ' after pulse ' + stage : '') + (weather ? ' in a ' + weather + ' week' : '');
    const narrow = (x, y) => pass(x, y) && D.BIOMES[biome(x, y)].noSite;
    for (const [what, list] of [['object', objects], ['neutral', neutrals], ['capital', [Object.assign({ id: 'the capital' }, m.capital)]]]) {
      for (const o of list) if (narrow(o.x, o.y)) err(tag + ': ' + what + ' ' + o.id + ' stands on the ' + biome(o.x, o.y) + ' at ' + o.x + ',' + o.y + ' (it would close the road)');
    }
    const floodRealm = (r, from) => {
      const st = from || m.capital, seen = new Set([st.x + ',' + st.y]), q = [[st.x, st.y]];
      while (q.length) {
        const [x, y] = q.shift(), k0 = x + ',' + y, out = [];
        if (objTile.has(k0) && !(x === st.x && y === st.y)) { const j = jumps[k0]; if (j) out.push([j.x, j.y]); }
        else {
          for (const [dx, dy] of DIRS) { if (dx && dy && (!pass(x + dx, y) || !pass(x, y + dy))) continue; out.push([x + dx, y + dy]); }
          if (jumps[k0]) out.push([jumps[k0].x, jumps[k0].y]);
        }
        for (const [nx, ny] of out) { const k = nx + ',' + ny; if (!seen.has(k) && inRealm(nx, ny, r)) { seen.add(k); q.push([nx, ny]); } }
      }
      return seen;
    };
    const reachR = {};
    for (const r of realms) {
      reachR[r] = floodRealm(r);
      let total = 0, miss = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (inRealm(x, y, r)) { total++; if (!reachR[r].has(x + ',' + y)) miss.push(x + ',' + y); }
      // session 14a: from pulse `splitAt` on (chapter 5's High Sea) the land is two areas, the capital's and the far
      // one, joined only by the drift rafts (a pair, one on each side — they come in session 14d: before it the far
      // side is reached by the land army before the pulse, or not at all)
      if (r === 'land' && m.splitAt && stage >= m.splitAt) {
        const [fx, fy] = (miss[0] || '').split(',').map(Number), far2 = miss.length ? floodRealm(r, { x: fx, y: fy }) : new Set();
        const rest = miss.filter((k) => !far2.has(k));
        if (!miss.length) err(tag + sTag + ': the land should be two areas (splitAt ' + m.splitAt + '), it is one');
        if (rest.length) err(tag + sTag + ': the land is more than two areas: ' + rest.length + ' tiles in neither (' + rest.slice(0, 6).join(' ') + ')');
        const rafts = m.objects.filter((o) => o.t === 'raft');
        const joined = rafts.some((a) => { const b = rafts.find((o) => o.id === a.pair); return b && b.pair === a.id && reachR[r].has(a.x + ',' + a.y) && far2.has(b.x + ',' + b.y); });
        if (!joined) err(tag + sTag + ': no pair of drift rafts joins the two land areas (one raft on each side)');
        if (!quiet && warn) console.log(tag + sTag + ': realm land — two areas, ' + reachR[r].size + ' tiles with the capital and ' + far2.size + ' on the far side, joined only by the drift rafts (session 14d)');
        continue;
      }
      // session 16a: `landAreas` — the land has that many areas at this stage (the capital's and the others)
      if (r === 'land' && areas) {
        let left = miss.slice(), n = 1;
        const sizes = [reachR[r].size];
        while (left.length) { const [fx, fy] = left[0].split(',').map(Number), a = floodRealm(r, { x: fx, y: fy }); sizes.push(a.size); left = left.filter((k) => !a.has(k)); n++; }
        if (n !== areas[stage]) err(tag + sTag + ': the land is ' + n + ' areas (' + sizes.join(', ') + ' tiles), landAreas says ' + areas[stage]);
        if (!quiet && warn) console.log(tag + (sTag || ' at the start') + ': realm land — ' + n + ' area' + (n > 1 ? 's' : '') + ' (' + sizes.join(', ') + ' tiles), as landAreas says');
        continue;
      }
      if (miss.length) err(tag + sTag + ': the realm ' + r + ' is not one area: ' + miss.length + ' of its ' + total + ' tiles cannot be reached from the capital (' + miss.slice(0, 6).join(' ') + ')');
      if (!quiet && warn) console.log(tag + sTag + ': realm ' + r + ' — ' + total + ' tiles, one area from the capital');
    }
    // (session 16a: what each realm reaches at some stage before the end, and an army that breathes in both)
    if (areas && stage < P.length) {
      for (const r of realms) { reachEver[r] = reachEver[r] || new Set(); for (const k of reachR[r]) reachEver[r].add(k); }
      for (const k of floodRealm('*')) reachBoth.add(k);
    }
    if (areas) continue;
    if (stage || weather === 'dry') continue;   // the guards at the start, in week 1 (wet) — the guards at the start (those of a dried swamp die at pulse 1: session 12e)
    // every guard can be fought by the realm of what it guards
    for (const n of neutrals) {
      const o = n.guards && byId[n.guards], rs = o ? realmOf(biome(o.x, o.y)) : [];
      const need = rs.length ? rs : realms;
      const ok = need.some((r) => DIRS.some(([dx, dy]) => {
        const x = n.x + dx, y = n.y + dy, k = x + ',' + y;
        return reachR[r].has(k) && !objTile.has(k) && !neutrals.some((q) => q.x === x && q.y === y);
      }));
      if (!ok) err(tag + ': neutral ' + n.id + ' has no free tile next to it that the ' + need.join(' or ') + ' realm reaches');
    }
  }

  // session 16a: on a map with `landAreas` every guard is fought by the realm of what it guards at some stage before
  // the end; a guard reached only by an army that breathes in both realms (an island) is printed, not a failure
  if (areas) {
    const realmAt0 = (b) => (D.BIOMES[b].cond || []).filter((c) => D.CONDITIONS[c].realm);
    const isFree = (k) => !objTile.has(k) && !neutrals.some((q) => q.x + ',' + q.y === k);
    const both = [];
    for (const n of neutrals) {
      const o = n.guards && byId[n.guards], rs = o ? realmAt0(biome(o.x, o.y)) : [];
      const need = rs.length ? rs : realms;
      const next = DIRS.map(([dx, dy]) => (n.x + dx) + ',' + (n.y + dy)).filter(isFree);
      if (need.some((r) => next.some((k) => reachEver[r] && reachEver[r].has(k)))) continue;
      if (next.some((k) => reachBoth.has(k))) both.push(n.id);
      else err(tag + ': neutral ' + n.id + ' has no free tile next to it that any army reaches before the end');
    }
    if (both.length && warn && !quiet) console.log(tag + ': reached only by an army that breathes in both realms (an island): ' + both.join(', '));
  }

  // guards
  for (const n of neutrals) {
    if (!n.guards) continue;
    const o = byId[n.guards];
    // (a blueprint whose molecule is not in the data yet stays off a dealt map; its guard stands: sim/state.js)
    if (!o && m.objects.some((x) => x.id === n.guards && x.t === 'blueprint' && !D.MOLECULES[x.mol])) continue;
    // (session 14a: nor an object of a kind not in the data yet — chapter 5's crater, placed by the impact in session 14e)
    if (!o && m.objects.some((x) => x.id === n.guards && !D.OBJECT_TYPES[x.t])) continue;
    if (!o) { err(tag + ': neutral ' + n.id + ' guards nothing (' + n.guards + ')'); continue; }
    if (cheb(o, n) !== 1) err(tag + ': neutral ' + n.id + ' does not stand next to ' + o.id);
  }
  const lair = objects.find((o) => o.t === 'lair');
  if (!lair) err(tag + ': no Lair');
  else if (!neutrals.some((n) => n.guards === lair.id && n.army.some((s) => s.u === chapter.boss))) err(tag + ': the Lair is not guarded by the boss ' + chapter.boss);

  const key = objects.map((o) => o.x + ',' + o.y).join(' ') + (bed ? ' ' + bed.x + ',' + bed.y : '');
  const info = 'steps to the farthest first days\' need ' + far + ' (all four ' + sum + ')' + bedInfo;
  // the open sea round the capital: the tiles reached without entering any zone
  const open = [...reachZ.keys()].filter((k) => !zone.has(k) && !objTile.has(k)).length;
  return { tag, lay, far, sum, key, open, info: info + '; open sea round the capital ' + open + ' tiles', bedMoved: !!(bed && m.bed && (bed.x !== m.bed.x || bed.y !== m.bed.y)) };
}

// the map as letters, with the capital (@), objects (s source, b blueprint, * site, L lair, ~ current, o whirlpool,
// + snow/fossil/spring) and neutrals (N) over the biome letters
function printMap(m, tag, lay) {
  const SYM = { source: 's', blueprint: 'b', site: '*', lair: 'L', current: '~', whirlpool: 'o', snow: '+', humus: '+', fossil: '+', spring: '+', carcass: 'c', dwelling: 'd', tidepool: 't', lookout: 'k', fissure: 'v', raft: 'r', crater: 'x' };
  const grid = m.rows.map((r) => r.split(''));
  for (const o of lay.objects) grid[o.y][o.x] = SYM[o.t] || '?';
  for (const n of lay.neutrals) grid[n.y][n.x] = 'N';
  grid[m.capital.y][m.capital.x] = '@';
  if (lay.bed) grid[lay.bed.y][lay.bed.x] = 'X';
  console.log(tag + ' ' + m.w + '×' + m.h + '   @ capital  N neutral  s source  b blueprint  * site  L lair  ~ current  o whirlpool  + snow/fossil/spring  c carcass  d dwelling  t tide pool  k lookout  v fissure  r raft  x crater  X the hidden fossil bed');
  console.log('    ' + Array.from({ length: m.w }, (_, x) => x % 10).join(''));
  grid.forEach((r, y) => console.log(String(y).padStart(3) + ' ' + r.join('')));
}

// session 16e: a map with `landAreas` (chapter 6) is played through its real pulses in the sim (endDay to each pulse and
// to the end): at each stage the land the sim lets an army walk (passable, not dead, 🐾 in condAt, the capital's
// harbour too) has as many areas as `landAreas` says — the check above reads the data, this one the game after it
for (const ch of Object.keys(D.CHAPTERS)) {
  const C = D.CHAPTERS[ch], m = D.MAPS[C.map];
  if (!m || !m.landAreas) continue;
  const run = ctx.run, tag = 'chapter ' + ch + ' played';
  run(`newGame({ kingdom: 'micro', difficulty: 'medium', chapter: ${ch}, seed: 3 }); G.neutrals = G.neutrals.filter((n) => !n.hunter);`);
  const areasNow = () => run(`(() => {
    const W = G.map.w, H = G.map.h, cap = capital();
    const land = (x, y) => inMap(x, y) && passable(x, y) && !deadAt(x, y) && ((x === cap.x && y === cap.y) || ((condAt(x, y) || []).includes('land')) || !(condAt(x, y) || []).some((c) => CONDITIONS[c].realm));
    const seen = new Uint8Array(W * H), sizes = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (seen[y * W + x] || !land(x, y)) continue;
      let n = 0; const q = [[x, y]]; seen[y * W + x] = 1;
      while (q.length) {
        const [cx, cy] = q.pop(); n++;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (!inMap(nx, ny) || seen[ny * W + nx] || !land(nx, ny)) continue;
          if (dx && dy && (!passable(cx + dx, cy) || !passable(cx, cy + dy))) continue;
          seen[ny * W + nx] = 1; q.push([nx, ny]);
        }
      }
      sizes.push(n);
    }
    return sizes.sort((a, b) => b - a);
  })()`);
  const got = [areasNow()];
  for (let k = 1; k < m.landAreas.length; k++) {
    run(`(() => { while (!G.result) { G.stock.sugar = 9999; const r = endDay(); if (r.pulse && r.pulse.k === ${k}) return; } })()`);
    got.push(areasNow());
  }
  got.forEach((sizes, k) => { if (sizes.length !== m.landAreas[k]) err(tag + (k ? (k === m.landAreas.length - 1 ? ' to the end' : ' to pulse ' + k) : ' at the start') + ': the land is ' + sizes.length + ' areas (' + sizes.join(', ') + ' tiles), landAreas says ' + m.landAreas[k]); });
  if (!quiet) console.log(tag + ': the land in the sim at the start and after each real pulse — ' + got.map((s) => s.length + ' (' + s.join(' + ') + ')').join(' → ') + ', as landAreas says ' + JSON.stringify(m.landAreas));
}

for (const w of warnings) console.log('warning: ' + w);
if (errors.length) {
  const shown = errors.slice(0, 60);
  for (const e of shown) console.log('FAIL: ' + e);
  if (errors.length > shown.length) console.log('… and ' + (errors.length - shown.length) + ' more');
  console.log('map-check: ' + errors.length + ' problem(s)');
  process.exit(1);
}
console.log('map-check: ok');
