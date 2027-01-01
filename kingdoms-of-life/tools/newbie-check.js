#!/usr/bin/env node
'use strict';

// Kingdoms of Life — a newcomer's first two weeks, headless (docs/game-ui.md rules 4, 5, 10, 14; the playtest lessons of
// sky-hub/tools/newbie-check.js). For each kingdom on Medium, Easy and Hard (session 8b) a newcomer plays days 1–14
// doing only what the game tells:
// the tutorial's line (ui/mentor.js Mentor.tutTarget), the capital's best action (ui/colony.js ColonyUI.best) and,
// after the tutorial, the nearest find it can see (a source, a blueprint, Marine Snow, a fossil), fighting only what
// the battle card calls "Expected: victory". It checks:
//   1. the first best action of a new game is valid and leads to its place (its button builds, or its way out opens
//      a blueprint that can be assembled);
//   2. every refusal met on days 1–7 (building, hiring, assembling, evolving, fighting) has a way out (`go`), and the
//      way out works when followed (a path to the tile, a building that can be built or whose own refusal leads on,
//      a blueprint known, the Exchange built …) — a chain of at most 4 steps, no loop;
//   3. Space / Enter never spend: the windows the newcomer sees (the capital, the Blueprint Book, the assembly
//      screen, a battle's card, the result, a source's card, the menu, the Nest's Evolution) are rendered and their
//      [data-default] button is a safe one (Back, Close, OK, Continue …; tools/ui-check.js reads the same in the code);
//   4. the tutorial's line always names an act that can be done now (assemble: the atoms are there; build: it can be
//      built; go: move points left and a way there; else it says "press End day");
//   5. no dead end: never more than DEAD_DAYS days in a row in the first two weeks with nothing to do but End day
//      (nothing to build, hire, assemble or evolve, and no find or sure battle within reach);
//   6. every mentor's hint Mentor.check queues on these days (data/hints.js: the hints of time and of the mistakes of
//      session 8b) leads somewhere: its button's place can be reached (a building that can be built or whose refusal
//      leads on, a blueprint that can be assembled, the survival list …; HINT_GO);
//   7. (session 10a) day 1's glucose is short: it opens with its ready part (sim/blueprints.js asmStart) and takes
//      at most FIRST_ASM_TAPS taps with the "all" buttons (1 to open + 1 per kind of piece left), the assembly screen
//      renders its "all" buttons and the pulse of the first one.
//   8. (session 11b) chapter 2 for each kingdom and difficulty: its goal line asks first for the Leader Incubator and
//      the second Leader; every realm refusal met on days 1–7 (a tap on the nearest tile of each biome and on each
//      object, sim/realms.js realmBlock) is one short line with where the path stops and one way out that works —
//      followed, or for leave / take / give applied for a moment: the border tile is open to the army after it.
//   9. (session 11f) chapter 2's goal line on Easy leads the newcomer, step by step (the Gene Vault, the River Silt, the
//      first air-breathers, the cellulose blueprint, the settlers, the walk), to the first colony on land by day
//      GOAL_DAYS for each kingdom, and then goes on to its Water; the new stage hints of chapter 2 lead somewhere.
//  (session 13b) the Reptiles in chapter 4 on the three difficulties: checks 1–6 and 8's realm refusals of days 1–7.
//  (session 16b) the Mammals in chapter 6 on the three difficulties: checks 1–6 and 8's realm refusals of days 1–7, and
//      the game gets going in its first two weeks (it builds, hires and moves).
//  10. (session 12f) chapter 3's goal line starts at the Peat and on Easy leads each of the four kingdoms, step by step (the
//      Peat, the coal blueprint, the Gene Vault, the egg or the seed: a Nest, its Evolution, the hire), to SETTLE_MIN
//      creatures of dry land in the capital's garrison before pulse 1 dries the swamp; the stage hints of chapter 3 lead
//      somewhere.
//  11. (session 13f) chapter 4's goal line starts at the calendar and on Easy leads each of the five kingdoms, step by step
//      (the calendar, the Reeds, the Gene Vault, the Mud, the settlers: a Nest, its Evolution, the hire; a drink at a
//      waterhole, the walk, the colony), to a town (its Town Hall) in a biome that stays before pulse 1 (the capital in the
//      rift dies at the end); the stage hints of chapter 4 lead somewhere.
//  12. (session 14f) chapter 5's goal line starts at the Light chip and on Easy leads each of the five kingdoms, step by step
//      (the Light, the Delta Mud, the chlorophyll blueprint, the Gene Vault, the 🌑 on a creature card, the settlers that
//      live in the dark: a Nest, its Evolution, the hire; the walk, the colony; the second Leader; the capital's garrison),
//      to a capital with SETTLE_MIN creatures that live in the dark and one more biome that lives through the dark, both
//      before the asteroid (the capital counts at the end); the stage hints of chapter 5 lead somewhere.
//  13. (session 16f) chapter 6's goal line starts at the Temperature chip and on Easy leads each of the six kingdoms, step
//      by step (the Temperature, the Lake Mud, the Gene Vault, the 🧊 on a creature card, the settlers that stand 🧊: a
//      Nest, its Evolution, the hire; the walk, the colony; the second Leader; the capital's garrison), to a capital with
//      SETTLE_MIN creatures that stand 🧊 and one more biome that lives through the ice age, both before the end (the
//      capital counts at the end); the stage hints of chapter 6 lead somewhere.
// Prints each failure ("FAIL …"), the newcomer's days with --log, a count; exits 1 on a failure.
//
//   node kingdoms-of-life/tools/newbie-check.js [--log] [--seed N]
// Run it after changing the tutorial (data/hints.js, ui/mentor.js), the capital's best action (ui/colony.js), a
// refusal or its way out (sim/), the start (constants.js START_*, data/maps/ch1.js) or a window's default button.

const load = require('./sim-load');
const fs = require('fs'), path = require('path'), vm = require('vm');
const LOG = process.argv.includes('--log');
const SEED = +((process.argv[process.argv.indexOf('--seed') + 1]) || 3) || 3;
const DAYS = 14, REFUSAL_DAYS = 7, DEAD_DAYS = 2, GOAL_DAYS = 35, FIRST_ASM_TAPS = 3;

// the ui files that make the texts and the windows' HTML, over stubs of the DOM and the drawing (no browser)
const UI_FILES = ['core/settings.js', 'ui/text.js', 'ui/windows.js', 'ui/mentor.js', 'ui/troops.js', 'ui/cards.js', 'ui/colony.js', 'ui/water.js', 'ui/evolution.js', 'ui/creature.js',
  'ui/blueprints.js', 'ui/assembly.js', 'ui/atlas.js', 'ui/fossils.js', 'ui/results.js', 'ui/battle.js', 'ui/light.js'];
function withUi() {
  const ctx = load();
  vm.runInContext(`
    var stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : stub, apply: () => stub });
    var el = { hidden: true, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, dataset: {},
      querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, appendChild() {}, getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), children: [] };
    var document = { getElementById: () => el, querySelector: () => null, querySelectorAll: () => [], createElement: () => el, documentElement: {}, addEventListener() {} };
    var window = { devicePixelRatio: 1, innerWidth: 873, innerHeight: 393, addEventListener() {} };
    var performance = { now: () => Date.now() };
    var setTimeout = () => 0, clearTimeout = () => {}, setInterval = () => 0, clearInterval = () => {};
    var Art = stub, Render = stub, Camera = stub, BattleRender = stub, HUD = stub, Play = stub, Start = stub, Icons = stub;
    var isCoarsePointer = false;
  `, ctx);
  for (const f of UI_FILES) vm.runInContext(fs.readFileSync(path.join(load.root, f), 'utf8'), ctx, { filename: f });
  return ctx;
}

let fails = 0, oks = 0;
const failed = new Set();
function check(ok, what) {
  if (ok) { oks++; return; }
  if (failed.has(what)) return;   // the same failure on a later day is not printed again
  failed.add(what); fails++; console.log('FAIL ' + what);
}

// the body of one kingdom's run, inside the game's context (its globals are the game's: the function is sent as source)
function newbie(opt) {
  const { DAYS, REFUSAL_DAYS, DEAD_DAYS, GOAL_DAYS, FIRST_ASM_TAPS } = opt;
  const out = { fails: [], log: [], oks: 0 };
  const seenFail = new Set();
  // a failure is printed once, with the first day it was met
  const ok = (c, what) => { if (c) { out.oks++; return; } if (seenFail.has(what)) return; seenFail.add(what); out.fails.push(what + ' (day ' + G.day + ')'); };
  const why = (r) => plain(Txt.why(r));
  const say = (s) => out.log.push('d' + G.day + ' ' + s);
  I18N.set('en');
  Settings.set('hints', true);
  const CH = opt.chapter || 1;
  newGame({ kingdom: opt.kingdom, difficulty: opt.difficulty, seed: opt.seed, chapter: CH });
  G.mentor = 'ada';
  const K = (CH > 1 ? 'chapter ' + CH + ' ' : '') + opt.kingdom + ' ' + opt.difficulty;
  const col = capital(), L = () => selLeader();
  const plain = (h) => String(h).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const sureWin = (n) => { if (!L().army.some((s) => s.n > 0)) return false; const e = battleEstimate(L(), n); return e.wins === e.runs; };

  // ── 3. the safe default of a window ──
  const SAFE = new Set(['close', 'ok', 'cont', 'result', 'earth', 'play', 'sCancel']);
  function defaults(name, data) {
    let v = null;
    try { v = UI.views[name](data || {}); } catch (e) { ok(false, K + ': the view ' + name + ' throws in Node: ' + e.message); return; }
    if (!v) return;
    for (const m of v.html.matchAll(/<button[^>]*data-default[^>]*>/g)) {
      const act = (m[0].match(/data-act="(\w+)"/) || [])[1];
      ok(SAFE.has(act), K + ': Space / Enter in the ' + name + ' window would press "' + act + '"');
    }
  }

  // ── 2. a way out works when followed ──
  function followGo(go, depth, seen) {
    if (!go) return 'no way out';
    const key = JSON.stringify(go);
    if (seen.includes(key)) return 'a loop: ' + seen.concat(key).join(' → ');
    if (depth > 4) return 'too long: ' + seen.concat(key).join(' → ');
    const next = (r) => (r.ok ? null : r.go ? followGo(r.go, depth + 1, seen.concat(key)) : r.lock === 'era' || r.done || r.top || unexplored(r) ? null : 'its refusal "' + why(r) + '" has no way out');
    switch (go.kind) {
      case 'tile': return pathToward(L(), go.x, go.y) || Math.max(Math.abs(L().x - go.x), Math.abs(L().y - go.y)) <= 1 ? null : 'no path to (' + go.x + ', ' + go.y + '), not even towards it';
      case 'build': return BUILDINGS[go.key] ? next(canBuild(col, go.key)) : 'unknown building ' + go.key;
      case 'blueprint': return G.bp.known.includes(go.id) ? next(canAssemble(go.id)) : 'the blueprint ' + go.id + ' is not known';
      case 'exchange': return col.b.exchange ? null : next(canBuild(col, 'exchange'));
      case 'evolve': return G.colonies.some((c) => c.b['nest' + go.tier]) ? null : 'the Nest ' + go.tier + ' is not built';
      case 'colony': return G.colonies.length ? null : 'no colony';
      case 'leader': case 'endDay': case 'survival': case 'book': case 'fossilMap': return null;
      // session 11b: the ways out of a realm refusal that act at once, and the other Leader sent
      case 'leave': case 'take': case 'give': { const r = realmFixPlan(go); return r.ok ? null : 'its fix is refused: "' + why(r) + '"'; }
      case 'pick': { const o = G.leaders.find((x) => x.id === go.l); return o && (pathToward(o, go.tx, go.ty) || Math.max(Math.abs(o.x - go.tx), Math.abs(o.y - go.ty)) <= 1) ? null : 'the other Leader has no way there'; }
      default: return 'unknown kind ' + go.kind;
    }
  }
  // a refusal whose way is to explore: its blueprint or source is not seen yet (the text says "explore the map")
  const unexplored = (r) => !r.go && /explore the map/i.test(r.why + ' ' + (r.way ? r.way.why : ''));
  // the refusals a newcomer meets today, each with its way out followed
  function refusals() {
    const list = [];
    for (const k in BUILDINGS) { const r = canBuild(col, k); if (!r.ok && !r.top && !/settlement|Only in the|only in a settlement|too dark/.test(r.why)) list.push(['build ' + k, r]); }
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t]) { const r = canHire(col, t, 1); if (!r.ok) list.push(['hire level ' + t, r]); }
    for (const id of G.bp.known) { const r = canAssemble(id); if (!r.ok && !r.done) list.push(['assemble ' + id, r]); }
    for (let t = 1; t <= 5; t++) for (const kind of EVO_KINDS) { const r = canEvolve(t, kind); if (!r.ok && !r.done && r.lock !== 'era' && G.colonies.some((c) => c.b['nest' + t])) list.push(['evolve ' + t + ' ' + kind, r]); }
    for (const n of G.neutrals) if (isSeen(n.x, n.y) && !n.hunter) { const r = canFight(L(), n); if (!r.ok && r.why !== 'Go next to it first.') list.push(['fight ' + n.id, r]); }
    for (const [what, r] of list) {
      const w = r.go ? followGo(r.go, 0, []) : unexplored(r) ? null : 'no way out';
      ok(!w, K + ': ' + what + ' refused ("' + why(r) + '"): ' + w);
    }
  }

  // ── session 11b: every realm refusal of days 1–7 (chapter 2) has one line why, where the path stops and one way
  // out that works: followed (a path, a building, the Evolution …) or, for the fixes that act at once (leave, take,
  // give), applied for a moment — the border tile is open to the army after it ──
  function realmRefusals() {
    const l = L(), tiles = [];
    // the seen tile of each biome nearest to the Leader, and each seen object the army has no path to
    for (const b of mapBiomes()) {
      let best = null, bd = Infinity;
      for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) {
        if (biomeAt(x, y) !== b || !isSeen(x, y) || !passable(x, y) || objectAt(x, y) || colonyAt(x, y) || neutralAt(x, y) || leaderAt(x, y)) continue;
        const d = Math.max(Math.abs(x - l.x), Math.abs(y - l.y));
        if (d < bd) { bd = d; best = { x, y }; }
      }
      if (best) tiles.push(best);
    }
    for (const o of G.objects) if (isSeen(o.x, o.y) && !guardOf(o) && !(o.x === l.x && o.y === l.y)) tiles.push({ x: o.x, y: o.y });
    for (const t of tiles) {
      const r = realmBlock(l, t.x, t.y);
      if (!r) continue;
      out.realm = (out.realm || 0) + 1;
      const line = why(r);
      ok(line && !/\n/.test(line) && line.length < 140, K + ': the realm refusal at (' + t.x + ', ' + t.y + ') is one short line: "' + line + '"');
      ok(!!r.go, K + ': the realm refusal "' + line + '" has a way out');
      ok(!r.stop || !!findPath(l, r.stop.x, r.stop.y), K + ': the realm refusal at (' + t.x + ', ' + t.y + ') stops on a tile the path reaches');
      if (!r.go) continue;
      const w = followGo(r.go, 0, []);
      ok(!w, K + ': the realm refusal "' + line + '" → ' + JSON.stringify(r.go) + ': ' + w);
      if (!w && ['leave', 'take', 'give'].includes(r.go.kind)) {
        // applied for a moment: the armies and garrisons are put back as they were
        const keep = [...G.leaders.map((x) => [x.army, deepCopy(x.army)]), ...G.colonies.map((c) => [c.garrison, deepCopy(c.garrison)])];
        realmFix(r.go);
        ok(!notBreathing(l.army, r.block.x, r.block.y).length, K + ': the way out "' + r.go.kind + '" opens the border tile (' + r.block.x + ', ' + r.block.y + ')');
        for (const [arr, copy] of keep) arr.splice(0, arr.length, ...copy);
      }
      if (!out.realmSeen) out.realmSeen = {};
      out.realmSeen[r.go.kind] = (out.realmSeen[r.go.kind] || 0) + 1;
    }
  }

  // ── 6. every mentor's hint that has a button leads to an act that can be done now (session 8b) ──
  // ui/mentor.js says a hint through UI.queue; its button's way is known by the hint's id
  const queued = [], hintsSeen = new Set();
  UI.queue = (o) => { const id = String(o.id || ''); if (id.startsWith('hint:')) queued.push(id.slice(5)); };
  const HINT_GO = {
    welcome: () => (canAssemble('glucose').ok ? null : 'glucose cannot be assembled'),
    capital: () => null, midCheck: () => null, catWarn7: () => null, catWarn1: () => null,
    firstShortage: () => null,
    assembleBp: () => { const m = G.bp.known.find((id) => MOLECULES[id].kind === 'building' && !G.bp.assembled.includes(id) && id !== 'glucose'); return m && canAssemble(m).ok ? null : 'no blueprint to assemble'; },
    centre: () => followGo({ kind: 'build', key: 'centre' }, 0, []),
    sugarFloor: () => followGo({ kind: 'build', key: 'garden' }, 0, []),
    // session 10d: the first piece of the fossil map; its button opens the fossil map, always there
    firstFossil: () => (G.bed && G.fosMap.length ? null : 'no piece of the fossil map yet'),
    // session 11f, chapter 2: the welcome leads to the Leader Incubator; the threat map, the Leader card and the colony
    // are always there; the first realm refusal's button is the refusal's own way out (checked by realmRefusals)
    welcome2: () => (col.b.incubator ? null : followGo({ kind: 'build', key: 'incubator' }, 0, [])),
    capital2: () => null, firstRealm: () => null, firstMixed: () => null, firstFord: () => null, landWater: () => null, firstAmphibious: () => null,
    pulseWarn: () => null, pulseRisk: () => null, pulse1: () => null,
    // session 12e, chapter 3: the home's way to creatures that live where it is dry (Mentor.airGo of the dried swamp);
    // the threat map and the colony are always there
    capital3: () => followGo(Mentor.airGo(condStage(biomeAt(col.x, col.y), 1)), 0, []),
    homeDry3: () => followGo(Mentor.airGo(condStage(biomeAt(col.x, col.y), 1)), 0, []),
    pulse1Dry: () => followGo(Mentor.airGo(condAfter(biomeAt(col.x, col.y))), 0, []),
    pulseWarn3: () => null, pulseNear3: () => null, pulseRisk3: () => null,
    // session 13e, chapter 4: the way to a second home (Mentor.homeGo; none once a town stands: the threat map)
    rift4: () => { const g = Mentor.homeGo(); return g ? followGo(g, 0, []) : null; },
    pulseWarn4: () => null, pulseNear4: () => null, pulseRisk4: () => null, pulse1Rain4: () => null,
    // session 14e, chapter 5: the survival list, the threat map, the Light card and the colony are always there
    dark5: () => null, bridge5: () => null, pulseNear5: () => null, pulseRisk5: () => null, pulse1Sea5: () => null,
    impactWarn5: () => null, impactNear5: () => null, impactRisk5: () => null,
    // session 14f, chapter 5: the Light card and the survival list are always there; the home's way is the goal line's own
    welcome5: () => null, starve5: () => null, capital5: () => null,
    // session 16e, chapter 6: the survival list, the threat map, a colony, the capital and the map are always there
    ice6: () => null, coolWarn6: () => null, coolNear6: () => null, coolRisk6: () => null,
    seaWarn6: () => null, seaNear6: () => null, seaRisk6: () => null, bridge6: () => null, iceHome6: () => null,
    // session 16f, chapter 6: the Temperature card and the capital's Meadow are always there
    welcome6: () => null, warmNight6: () => null, warmHungry: () => null,
    // session 13f, chapter 4: the calendar, the map and the town are always there
    welcome4: () => null, dryWeek: () => null, waterhole1: () => null, town4: () => null,
    // session 12f, chapter 3: the air card, a colony, the Leader card and the map are always there
    welcome3: () => null, peatChoice: () => null, fireWeek3: () => null, firstFlyer: () => null, forestGrows: () => null, town3: () => null
  };
  function hintsNow() {
    queued.length = 0;
    Mentor.check();
    for (const id of queued) {
      hintsSeen.add(id);
      const f = HINT_GO[id];
      const w = f ? f() : 'its button is not known to the check';
      ok(!w, K + ': the mentor\'s hint "' + id + '" leads nowhere: ' + w);
    }
  }

  // ── 4. the tutorial's line names an act that can be done ──
  function tutorialLine() {
    const t = Mentor.tutTarget();
    if (!t) return null;
    const l = L(), says = t.text;
    // (`wait`: the line waits for a day it names — new settlers, a guard that starves)
    if (t.dom === '#endDay') { ok(t.wait || l.mp < 1 || col.builtDay === G.day, K + ': the tutorial says "' + says + '" while the act can be done'); return t; }
    if (t.step === 'glucose' || t.step === 'asmGlycine') { const mol = t.step === 'glucose' ? 'glucose' : 'glycine'; const r = canAssemble(mol); ok(r.ok, K + ': the tutorial says "' + says + '" but ' + (r.ok ? '' : why(r))); }
    else if (t.step === 'garden' || t.step === 'protein') { const r = canBuild(col, t.step); ok(r.ok, K + ': the tutorial says "' + says + '" but ' + (r.ok ? '' : why(r))); }
    // (a step that sends the other Leader is done by picking it: its tile is that Leader's, no walk of the selected one)
    else if (t.fix && t.fix.kind === 'pick') ok(G.leaders.some((x) => x.id === t.fix.l), K + ': the tutorial says "' + says + '" but there is no such Leader');
    else if (t.tile && !(t.tile.x === l.x && t.tile.y === l.y)) { ok(l.mp >= 1 && pathToward(l, t.tile.x, t.tile.y), K + ': the tutorial says "' + says + '" but there is no way to (' + t.tile.x + ', ' + t.tile.y + '), not even towards it' +
      (CH >= 2 ? ' [Leaders ' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' ' + x.army.map((s) => s.n + ' ' + s.u).join('+')).join('; ') + ', mp ' + l.mp + ']' : '')); }
    return t;
  }
  const nearPath = (tile) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && findPath(L(), tile.x + dx, tile.y + dy)) return true; return false; };

  // ── the newcomer's hands ──
  // walk towards a tile; a neutral met is fought when its card says "Expected: victory", else the walk stops
  // (a place behind the fog: towards it, as the card's "Swim that way" does; a place whose guard's card said "no" is
  // left alone for a few days, as a child would)
  const blocked = {};
  const isBlocked = (x, y) => (blocked[x + ',' + y] || 0) > G.day;
  function walkTo(x, y) {
    const l = L(), t = pathToward(l, x, y);
    if (!t || !planPath(l, t.x, t.y)) return 'noway';
    for (let i = 0; i < 60; i++) {
      const r = moveStep(l);
      if (!r.ok) return r.tired ? 'tired' : 'noway';
      const n = fightZone(l);   // (notes 2 · map: a pick-up object beside a group is taken in peace)
      if (n) {
        if (fleesFrom(n, l)) { letFlee(n); say('the ' + n.id + ' swam away'); }
        else if (sureWin(n) && canFight(l, n).ok) { defaults('fight', { n }); startBattle(l, n); const res = quickResolve(); say((res.won ? 'beat ' : 'LOST to ') + n.id); defaults('battleResult', { res, quick: true }); }
        else { say('stopped by ' + n.id + ' on the way to (' + x + ', ' + y + '), army ' + armyCount(l.army)); blocked[x + ',' + y] = G.day + 3; return 'blocked'; }
      }
      if (!l.plan) return 'there';
      if (r.stop) { if (!planPath(l, l.plan.x, l.plan.y)) return 'there'; }
    }
    return 'tired';
  }
  function assembleNow(mol) { const r = canAssemble(mol); if (!r.ok) return false; defaults('blueprint', { mol }); const a = assemble(mol, asmSolve(mol)); if (a.ok) say('assembled ' + mol); return a.ok; }
  // the capital's best action, done once → true when something was done
  function doBest() {
    const b = ColonyUI.best(col);
    if (b.act === 'build') { const r = build(col, b.key); if (r.ok) say('built ' + b.key); return r.ok; }
    if (b.act === 'hire') { const r = hire(col, b.tier, b.n, b.v); if (r.ok) say('hired ' + r.n + ' ' + r.u); return r.ok; }
    if (b.act === 'evolve') { const r = canEvolve(b.tier, 'env').ok ? evolve(b.tier, 'env') : evolve(b.tier, 'combat'); if (r.ok) say('evolved ' + b.tier); return r.ok; }
    if (b.go && b.go.kind === 'blueprint') return assembleNow(b.go.id);
    if (b.go && b.go.kind === 'build') { const r = build(col, b.go.key); if (r.ok) say('built ' + b.go.key); return r.ok; }
    if (b.go && b.go.kind === 'tile' && L().mp >= 1 && clearWay(b.go.x, b.go.y, guardOf(objectAt(b.go.x, b.go.y)))) return walkTo(b.go.x, b.go.y) !== 'noway';
    return false;
  }
  // a way there (or towards it) with no neutral's zone on it that would stop the Leader (g: the goal's own guard)
  function clearWay(x, y, g) {
    if (isBlocked(x, y)) return false;
    const l = L(), t = pathToward(l, x, y);
    return !!t && t.path.steps.every((s) => { const z = zoneAt(s.x, s.y); return !z || z === g || fleesFrom(z, l) || sureWin(z); });
  }
  // the nearest find the newcomer sees and can reach (after the tutorial: exploring)
  function nearestFind() {
    let best = null, bd = Infinity;
    const l = L();
    for (const o of G.objects) {
      if (!isSeen(o.x, o.y)) continue;
      const want = (o.t === 'source' && o.owner !== 'player') || o.t === 'blueprint' || o.t === 'snow' || o.t === 'fossil';
      if (!want) continue;
      const g = guardOf(o);
      if (g && !sureWin(g) && !fleesFrom(g, l)) continue;
      const d = Math.max(Math.abs(o.x - l.x), Math.abs(o.y - l.y));
      if (d < bd && clearWay(g ? g.x : o.x, g ? g.y : o.y, g)) { bd = d; best = o; }
    }
    return best;
  }
  // 5. what can be done now, besides End day
  function canDoSomething() {
    for (const k in BUILDINGS) if (canBuild(col, k).ok) return 'build ' + k;
    for (let t = 1; t <= 5; t++) if (col.b['nest' + t] && canHire(col, t, 1).ok) return 'hire ' + t;
    for (const id of G.bp.known) if (canAssemble(id).ok && (MOLECULES[id].kind !== 'building' || !G.bp.assembled.includes(id))) return 'assemble ' + id;
    for (let t = 1; t <= 5; t++) for (const kind of EVO_KINDS) if (canEvolve(t, kind).ok) return 'evolve ' + t;
    const f = nearestFind();
    if (f) return 'go to ' + (f.id || f.t);
    return null;
  }

  // the newcomer's hands for the goal line's later steps (session 9a): each is what tapping the line opens
  const stepsSeen = [];
  function hands(t) {
    if (!stepsSeen.includes(t.step)) { stepsSeen.push(t.step); say('goal line: ' + t.step + ' "' + t.text + '"'); }
    const l = L();
    if (t.step === 'asmDna') return assembleNow('nucleotide');
    // session 11b: chapter 2's goal line — the Incubator, the second Leader
    if (t.step === 'incubator') { const r = build(col, 'incubator'); if (r.ok) say('built incubator'); return r.ok; }
    if (t.step === 'leader2') { const r = hireLeader(col); if (r.ok) say('hatched a second Leader'); return r.ok; }
    if (t.step === 'genes') { const r = build(col, 'genes'); if (r.ok) say('built genes'); return r.ok; }
    // session 11f: chapter 2's line on to the first land colony — what its button opens, done
    if (t.act) {
      let r = null;
      if (t.act.build) r = build(t.act.col ? colonyById(t.act.col) : col, t.act.build);
      else if (t.act.evolve) r = evolve(t.act.evolve, t.act.kind);
      else if (t.act.hire) { const n = maxHire(col, t.act.hire, t.act.v); if (n < 1) return false; r = hire(col, t.act.hire, n, t.act.v, t.act.to); }
      if (r && r.ok) say(t.step + ': ' + JSON.stringify(t.act) + (r.n ? ' ' + r.n + ' ' + r.u : ''));
      return !!(r && r.ok);
    }
    // (session 14h: another Leader stands in the colony the walk goes to: the line's tap walks that one to the tile beside)
    if (t.aside) { const me = G.sel, i = G.leaders.findIndex((x) => x.id === t.aside.l); if (i < 0) return false; G.sel = i; const w = walkTo(t.aside.x, t.aside.y); G.sel = me; say('moved ' + t.aside.l + ' aside: ' + w); return w === 'there'; }
    // a realm refusal on the way: its fix that acts at once, done (leave, take, give), or the other Leader picked
    if (t.fix) {
      if (t.fix.kind === 'pick') { G.sel = Math.max(0, G.leaders.findIndex((x) => x.id === t.fix.l)); say('picked ' + t.fix.l); return true; }
      const r = realmFix(t.fix); if (r && r.ok !== false) say('realm fix: ' + t.fix.kind); return !!(r && r.ok !== false);
    }
    // session 12f: chapter 3 — the creatures of dry land the Leader brought home go into the garrison
    if (t.step === 'dryHome' && l.x === col.x && l.y === col.y) {
      const dry = condStage(biomeAt(col.x, col.y), 1);
      let moved = false;
      for (let i = l.army.length - 1; i >= 0; i--) if (l.army[i].n > 0 && canLive(l.army[i], dry) && transfer(col, l, 'toGarrison', i).ok) moved = true;
      // (session 12h: a Leader whose only stack is of dry land leaves all of it but one, as a child splits it in the town)
      const i0 = l.army.findIndex((s) => s.n > 1 && canLive(s, dry));
      if (!moved && i0 >= 0 && moveTroops(col, l, { side: 'army', i: i0 }, { side: 'garrison', j: null }, l.army[i0].n - 1).ok) moved = true;
      if (moved) say('the creatures of dry land stay home');
      if (moved) return true;
    }
    if (t.step === 'land') {
      const p = Mentor.landPlan();
      if (!p) return false;
      // at home: the creatures that cannot walk on land stay, the land creatures join
      const walker = Mentor.landWalker;
      if (l.x === col.x && l.y === col.y && (l.army.some((s) => s.n > 0 && !walker(s)) || p.army < SETTLE_MIN + 1)) {
        let moved = false;
        for (let i = l.army.length - 1; i >= 0; i--) if (!walker(l.army[i]) && transfer(col, l, 'toGarrison', i).ok) moved = true;
        for (let i = col.garrison.length - 1; i >= 0; i--) if (walker(col.garrison[i]) && transfer(col, l, 'toArmy', i).ok) moved = true;
        if (moved) say('the land settlers join the Leader: ' + l.army.map((s) => s.n + ' ' + s.u).join(', '));
        return moved;
      }
      if (l.x === p.site.x && l.y === p.site.y && !colonyAt(l.x, l.y)) {
        // every stack that can live here, but one creature of the biggest stays with the Leader
        const live = l.army.map((s, i) => i).filter((i) => p.fit(l.army[i])), big = live.slice().sort((a, b) => l.army[b].n - l.army[a].n)[0];
        const r = settle(l, live.map((i) => (i === big ? { i, n: l.army[i].n - 1 } : i)));
        if (r.ok) say('founded the land colony at ' + p.site.id); else say('settle refused: ' + why(r));
        return r.ok;
      }
      return false;
    }
    // session 13f: chapter 4 — the calendar opened (its button); the settlers swapped at home and the colony founded, as
    // chapter 2's land colony, in the realm of the plan
    if (t.step === 'calendar') { UI.open('monsoon'); if (G.calSeen) say('opened the calendar'); return !!G.calSeen; }
    // session 14f: chapter 5 — the Light card and a creature card with 🌑 looked at (their buttons); the capital's
    // creatures of the dark given to the garrison at home; the settlers and the colony as chapter 4's
    if (t.step === 'light5') { G.lightSeen = true; say('opened the Light card'); return true; }
    if (t.step === 'card5') { G.darkSeen = true; say('looked at ' + t.text); return true; }
    if (t.step === 'capital5' && l.x === col.x && l.y === col.y) {
      const dark = (s) => s.n > 0 && canLive(s, ['dark']);
      let moved = false;
      for (let i = l.army.length - 1; i >= 0; i--) if (dark(l.army[i]) && (l.army.length > 1 || G.leaders.length > 1) && transfer(col, l, 'toGarrison', i).ok) moved = true;
      const i0 = l.army.findIndex((s) => s.n > 1 && dark(s));
      if (!moved && i0 >= 0 && moveTroops(col, l, { side: 'army', i: i0 }, { side: 'garrison', j: null }, l.army[i0].n - 1).ok) moved = true;
      if (moved) say('the creatures of the dark stay home: ' + darkCount(col.garrison));
      if (moved) return true;
    }
    // session 16f: chapter 6 — the Temperature card and a creature card with 🧊 looked at; the capital's creatures that
    // stand 🧊 given to the garrison at home; the settlers and the colony as chapter 5's
    if (t.step === 'temp6') { G.tempSeen = true; say('opened the Temperature card'); return true; }
    if (t.step === 'card6') { G.iceSeen = true; say('looked at ' + t.text); return true; }
    if (t.step === 'capital6' && l.x === col.x && l.y === col.y) {
      const ice = (s) => s.n > 0 && canLive(s, condAfter(biomeAt(col.x, col.y)));
      let moved = false;
      for (let i = l.army.length - 1; i >= 0; i--) if (ice(l.army[i]) && (l.army.length > 1 || G.leaders.length > 1) && transfer(col, l, 'toGarrison', i).ok) moved = true;
      const i0 = l.army.findIndex((s) => s.n > 1 && ice(s));
      if (!moved && i0 >= 0 && moveTroops(col, l, { side: 'army', i: i0 }, { side: 'garrison', j: null }, l.army[i0].n - 1).ok) moved = true;
      if (moved) say('the creatures that stand hard frost stay home: ' + iceCount(col.garrison));
      if (moved) return true;
    }
    if (t.step === 'settle4' || t.step === 'drink' || t.step === 'settle5' || t.step === 'home5' || t.step === 'settle6' || t.step === 'home6') {
      const p = Mentor.homePlan();
      if (!p) return false;
      const walker = Mentor.walker4(p);
      if (l.x === col.x && l.y === col.y && (l.army.some((s) => s.n > 0 && !walker(s)) || p.army < SETTLE_MIN + 1)) {
        let moved = false;
        for (let i = l.army.length - 1; i >= 0; i--) if (!walker(l.army[i]) && transfer(col, l, 'toGarrison', i).ok) moved = true;
        for (let i = col.garrison.length - 1; i >= 0; i--) if (walker(col.garrison[i]) && col.garrison[i].n > 0 && transfer(col, l, 'toArmy', i).ok) moved = true;
        if (moved) say('the settlers join the Leader: ' + l.army.map((s) => s.n + ' ' + s.u).join(', '));
        return moved;
      }
      if ((t.step === 'settle4' || t.step === 'settle5' || t.step === 'settle6') && l.x === p.site.x && l.y === p.site.y && !colonyAt(l.x, l.y)) {
        const live = l.army.map((s, i) => i).filter((i) => p.fit(l.army[i])), big = live.slice().sort((a, b) => l.army[b].n - l.army[a].n)[0];
        const r = settle(l, live.map((i) => (i === big ? { i, n: l.army[i].n - 1 } : i)));
        if (r.ok) say('founded the colony at ' + p.site.id); else say('settle refused: ' + why(r));
        return r.ok;
      }
      return false;
    }
    if (t.step === 'water') return assembleNow('water');
    if (t.step === 'meadow' || t.step === 'roots') {
      if (t.step === 'meadow' && G.bp.known.includes('cellulose') && !G.bp.assembled.includes('cellulose')) return assembleNow('cellulose');
      const lc = Mentor.landCol(), r = lc ? build(lc, t.step) : null;
      if (r && r.ok) say('built ' + t.step + ' in the land colony');
      return !!(r && r.ok);
    }
    if (t.step === 'evolve') { const need = envNeeded(); const r = need && evolve(need.tier, 'env'); if (r && r.ok) say('evolved ' + need.tier); return !!(r && r.ok); }
    if (t.step === 'hire') {
      const st = Mentor.plan(); if (!st) return false;
      const n = maxHire(col, st.tier, st.v); if (n < 1) return false;
      const r = hire(col, st.tier, n, st.v); if (r.ok) say('hired settlers ' + r.n + ' ' + r.u); return r.ok;
    }
    if (t.step === 'settle') {
      if (l.x === col.x && l.y === col.y && col.garrison.length) { for (let i = col.garrison.length - 1; i >= 0; i--) transfer(col, l, 'toArmy', i); return true; }
      const site = siteAt(l.x, l.y);
      if (site && !colonyAt(l.x, l.y)) { const r = settle(l, defaultSettlers(l)); if (r.ok) say('settled at ' + site.id); return r.ok; }
    }
    return false;
  }

  // ── 1. the first best action ──
  const b0 = ColonyUI.best(col);
  defaults('colony', { col });
  ok(b0.act || b0.go, K + ': the first best action has a button (' + plain(b0.text) + ')');
  if (b0.go) ok(!followGo(b0.go, 0, []) && (b0.go.kind !== 'blueprint' || canAssemble(b0.go.id).ok), K + ': the first best action leads to its place (' + JSON.stringify(b0.go) + ': ' + followGo(b0.go, 0, []) + ')');
  if (b0.act === 'build') ok(canBuild(col, b0.key).ok, K + ': the first best action builds ' + b0.key);
  const t0 = Mentor.tutTarget();
  if (CH === 2) ok(t0 && t0.step === 'incubator', K + ': chapter 2\'s goal line asks first for the Leader Incubator (' + (t0 && t0.step) + ')');
  // (session 12f: chapter 3's goal line starts at the Peat next to the capital)
  else if (CH === 3) ok(t0 && t0.step === 'peat', K + ': chapter 3\'s goal line asks first for the Peat (' + (t0 && t0.step) + ')');
  // (session 13f: chapter 4's goal line starts at the calendar of the monsoon)
  // (session 14f: chapter 5's goal line starts at the Light chip)
  // (session 16f: chapter 6's goal line starts at the Temperature chip)
  else if (CH === 6) ok(t0 && t0.step === 'temp6', K + ': chapter 6\'s goal line asks first for the Temperature chip (' + (t0 && t0.step) + ')');
  else if (CH === 5) ok(t0 && t0.step === 'light5', K + ': chapter 5\'s goal line asks first for the Light chip (' + (t0 && t0.step) + ')');
  else if (CH === 4) ok(t0 && t0.step === 'calendar', K + ': chapter 4\'s goal line asks first for the calendar (' + (t0 && t0.step) + ')');
  else if (CH === 1) ok(t0 && t0.step === 'glucose', K + ': the tutorial starts with glucose');
  ok(UI.views.blueprint && UI.views.book, K + ': the tutorial\'s windows exist');
  // 7. the first glucose: its ready part, the taps with "all", the buttons on the screen
  if (CH === 1) {
    const st = asmState('glucose', asmStart('glucose', 'basic'), 'basic'), taps = 1 + Object.keys(st.left).length;
    ok(taps <= FIRST_ASM_TAPS, K + ': the first glucose takes ' + taps + ' taps with "all" (at most ' + FIRST_ASM_TAPS + ')');
    const v = UI.views.blueprint({ mol: 'glucose' }), html = v ? v.html : '';
    ok((html.match(/class="fillAll/g) || []).length === Object.keys(st.left).length && /fillAll hint/.test(html), K + ': the first glucose shows an "all" button per kind left and the pulse');
  }
  defaults('book', {});
  defaults('menu', {});

  // ── the days ──
  let dead = 0, deadMax = 0;
  for (let day = 1; day <= DAYS && !G.result; day++) {
    hintsNow();
    const atStart = canDoSomething();
    if (atStart) dead = 0; else { dead++; deadMax = Math.max(deadMax, dead); say('nothing to do but End day'); }
    if (G.day <= REFUSAL_DAYS) refusals();
    if (CH >= 2 && G.day <= REFUSAL_DAYS) realmRefusals();
    for (let k = 0; k < 8; k++) {
      const t = tutorialLine();
      let done = false;
      if (t && t.dom === '#endDay') break;
      if (t && t.tile && L().mp < 1) break;
      if (t && (t.step === 'glucose' || t.step === 'asmGlycine')) done = assembleNow(t.step === 'glucose' ? 'glucose' : 'glycine');
      else if (t && (t.step === 'garden' || t.step === 'protein')) { const r = build(col, t.step); if (r.ok) say('built ' + t.step); done = r.ok; }
      else if (t && hands(t)) done = true;
      else if (t && t.tile) { if (L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; } }
      if (!done) done = doBest();
      if (!done && !t && L().mp >= 1) { const f = nearestFind(); if (f) { const g = guardOf(f), to = g || f; const w = walkTo(to.x, to.y); done = w !== 'noway' && w !== 'blocked'; } }
      if (!done) break;
      if (col.builtDay === G.day && k > 4) break;
    }
    // a find picked up today opens its window: the newcomer looks at it
    if (G.day === 1 && objectById('srcLime')) { defaults('object', { obj: objectById('srcLime') }); defaults('colony', { col }); }
    if (CH === 2) { defaults('leader', { l: L() }); if (G.day === 1) defaults('object', { obj: objectById('look1') }); }
    if (G.colonies.some((c) => c.b.nest1)) defaults('evolve', { tier: 1 });
    // the Leader goes home when it has nothing to walk to, or a small army (the hired creatures join it there)
    if (L().mp >= 1 && (!nearestFind() || armyCount(L().army) < 15) && (L().x !== col.x || L().y !== col.y)) walkTo(col.x, col.y);
    if (L().x === col.x && L().y === col.y) for (let i = col.garrison.length - 1; i >= 0; i--) transfer(col, L(), 'toArmy', i);
    endDay();
  }
  ok(deadMax <= DEAD_DAYS, K + ': ' + deadMax + ' days in a row with nothing to do but End day (at most ' + DEAD_DAYS + ')');
  // the goal line (session 9a) goes on past the Protein Factory: on Easy it leads the newcomer to the first settlement
  if (opt.difficulty === 'easy' && CH === 1) {
    for (let day = G.day; day <= GOAL_DAYS && !G.result && !G.colonies.some((c) => !c.capital); day++) {
      for (let k = 0; k < 8; k++) {
        const t = tutorialLine();
        if (!t || t.dom === '#endDay') break;
        let done = hands(t);
        if (!done && t.tile && L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; }
        if (!done) done = doBest();
        if (!done) break;
      }
      if (L().x === col.x && L().y === col.y) for (let i = col.garrison.length - 1; i >= 0; i--) transfer(col, L(), 'toArmy', i);
      endDay();
    }
    const first = G.colonies.find((c) => !c.capital);
    ok(!!first, K + ': the goal line led to a first settlement by day ' + GOAL_DAYS + ' (steps seen: ' + stepsSeen.join(' ') + ')');
    const t = Mentor.tutTarget();
    if (first) ok(!t || t.step === 'more', K + ': after the first settlement the goal line counts the biomes (' + (t && t.step) + ')');
    const need = envNeeded(), ev = need && canEvolve(need.tier, 'env');
    out.goal = first ? 'first settlement on day ' + G.day + ' (' + biomeAt(first.x, first.y) + '), steps ' + stepsSeen.join(' ') : 'no settlement, line: ' + (t && t.step) + ' ' + (ev && !ev.ok ? plain(Txt.why(ev)) : '') + ' dna ' + G.stock.dna + ' P ' + G.stock.P + ' N ' + G.stock.N;
  }
  // session 11f: on Easy chapter 2's goal line leads the newcomer to the first colony on land
  let land2 = '';
  if (opt.difficulty === 'easy' && CH === 2) {
    for (let day = G.day; day <= GOAL_DAYS && !G.result && !Mentor.landCol(); day++) {
      hintsNow();
      for (let k = 0; k < 10; k++) {
        const t = tutorialLine();
        if (!t || t.dom === '#endDay') break;
        if (k === 0) say('land goal ' + t.step + ' "' + t.text + '" [' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' ' + x.army.map((s) => s.n + ' ' + s.u).join('+')).join('; ') + ']');
        let done = hands(t);
        if (!done && t.tile && L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; }
        if (!done) break;
      }
      endDay();
    }
    const lc = Mentor.landCol(), t = Mentor.tutTarget();
    ok(!!lc, K + ': the goal line led to a first colony on land by day ' + GOAL_DAYS + ' (steps seen: ' + stepsSeen.join(' ') + '; now "' + (t && t.text) + '")');
    // (session 11i: or the line is over — the chapter's goal is met already, the land colony counted)
    const sc2 = survivalCount(), met = sc2.will >= sc2.needed && sc2.land >= sc2.needLand;
    if (lc) ok((t && ['water', 'meadow', 'roots', 'home', 'more2'].includes(t.step)) || (!t && met), K + ': after the land colony the goal line goes on to its Water and the home (' + (t && t.step) + ', biomes ' + sc2.will + ' of ' + sc2.needed + ')');
    land2 = lc ? ', first land colony on day ' + G.day + ' (' + biomeAt(lc.x, lc.y) + '), steps ' + stepsSeen.join(' ') + ', then "' + (t && t.text) + '"' : ', no land colony: "' + (t && t.text) + '"';
  }
  // session 12f: on Easy chapter 3's goal line leads the newcomer to SETTLE_MIN creatures of dry land at home before pulse 1
  if (opt.difficulty === 'easy' && CH === 3) {
    const p1 = catPulses()[0].days[G.difficulty], home = () => Mentor.homeDry();
    for (let day = G.day; day < p1 && !G.result && home() < SETTLE_MIN; day++) {
      hintsNow();
      for (let k = 0; k < 10; k++) {
        const t = tutorialLine();
        if (!t || t.dom === '#endDay') break;
        if (k === 0) say('dry goal ' + t.step + ' "' + t.text + '" home ' + home());
        let done = hands(t);
        if (!done && t.tile && L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; }
        if (!done) break;
      }
      endDay();
    }
    const t = Mentor.tutTarget();
    ok(home() >= SETTLE_MIN && G.day < p1, K + ': the goal line led to ' + SETTLE_MIN + ' creatures of dry land at home before pulse 1 (day ' + p1 + '): ' + home() + ' on day ' + G.day + ' (steps seen: ' + stepsSeen.join(' ') + '; now "' + (t && t.text) + '")');
    if (home() >= SETTLE_MIN) ok(t && ['incubator', 'leader2', 'second', 'townHall', 'acid', 'more3'].includes(t.step), K + ': after the home the goal line goes on to the second Leader and a second home (' + (t && t.step) + ')');
    out.goal = home() + ' creatures of dry land at home on day ' + G.day + ' (pulse 1 on day ' + p1 + '): ' + capital().garrison.filter((x) => x.n > 0).map((x) => x.n + ' ' + x.u + (x.v ? '/' + x.v : '')).join(' + ') + ', steps ' + stepsSeen.join(' ') + ', then "' + (t && t.text) + '"';
  }
  // session 13f: on Easy chapter 4's goal line leads the newcomer to a town in a biome that stays before pulse 1
  if (opt.difficulty === 'easy' && CH === 4) {
    const p1 = catPulses()[0].days[G.difficulty], town = () => Mentor.homeTown4();
    for (let day = G.day; day < p1 && !G.result && !town(); day++) {
      hintsNow();
      for (let k = 0; k < 10; k++) {
        const t = tutorialLine();
        if (!t || t.dom === '#endDay') break;
        if (k === 0) say('town goal ' + t.step + ' "' + t.text + '" [' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' ' + x.army.map((s) => s.n + ' ' + s.u).join('+')).join('; ') + ']');
        let done = hands(t);
        if (!done && t.tile && L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; }
        if (!done) break;
      }
      endDay();
    }
    const tc = town(), t = Mentor.tutTarget();
    ok(!!tc && G.day < p1, K + ': the goal line led to a town in a biome that stays before pulse 1 (day ' + p1 + '): ' + (tc ? biomeAt(tc.x, tc.y) + ' on day ' + G.day : 'none on day ' + G.day) + ' (steps seen: ' + stepsSeen.join(' ') + '; now "' + (t && t.text) + '")');
    if (tc) ok(!t || ['incubator', 'leader2', 'acid', 'more3'].includes(t.step), K + ': after the town the goal line goes on to the second Leader and the count of biomes (' + (t && t.step) + ')');
    out.goal = (tc ? 'town in the ' + biomeAt(tc.x, tc.y) + ' on day ' + G.day : 'no town on day ' + G.day) + ' (pulse 1 on day ' + p1 + '), steps ' + stepsSeen.join(' ') + ', then "' + (t && t.text) + '"';
  }
  // session 14f: on Easy chapter 5's goal line leads the newcomer to a capital with SETTLE_MIN creatures that live in the
  // dark and one more biome that lives through the dark, before the asteroid
  if (opt.difficulty === 'easy' && CH === 5) {
    const imp = catPulses()[1].days[G.difficulty], done5 = () => Mentor.capitalDark() && !!Mentor.homeCol5();
    for (let day = G.day; day < imp && !G.result && !done5(); day++) {
      hintsNow();
      for (let k = 0; k < 10; k++) {
        const t = tutorialLine();
        if (!t || t.dom === '#endDay') break;
        if (k === 0) say('dark goal ' + t.step + ' "' + t.text + '" [' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' ' + x.army.map((s) => s.n + ' ' + s.u).join('+')).join('; ') + '] home ' + darkCount(col.garrison));
        let done = hands(t);
        if (!done && t.tile && L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; }
        if (!done) break;
      }
      endDay();
    }
    const hc = Mentor.homeCol5(), t = Mentor.tutTarget();
    ok(done5() && G.day < imp, K + ': the goal line led to a capital with ' + SETTLE_MIN + ' creatures of the dark (' + darkCount(col.garrison) + ') and one more biome (' + (hc ? biomeAt(hc.x, hc.y) : 'none') + ') before the asteroid (day ' + imp + '): day ' + G.day + ' (steps seen: ' + stepsSeen.join(' ') + '; now "' + (t && t.text) + '")');
    if (done5()) ok(!t || ['incubator', 'leader2', 'capital5', 'more3'].includes(t.step), K + ': after the home and the colony the goal line goes on to the count of biomes (' + (t && t.step) + ')');
    out.goal = 'capital ' + darkCount(col.garrison) + ' of the dark, colony ' + (hc ? 'in the ' + biomeAt(hc.x, hc.y) : 'none') + ' on day ' + G.day + ' (the asteroid on day ' + imp + '), steps ' + stepsSeen.join(' ') + ', then "' + (t && t.text) + '"';
  }
  // session 16f: on Easy chapter 6's goal line leads the newcomer to a capital with SETTLE_MIN creatures that stand 🧊
  // and one more biome that lives through the ice age, before the end
  if (opt.difficulty === 'easy' && CH === 6) {
    const end = G.catDay, done6 = () => Mentor.capitalIce() && !!Mentor.homeCol6();
    for (let day = G.day; day < end && !G.result && !done6(); day++) {
      hintsNow();
      for (let k = 0; k < 10; k++) {
        const t = tutorialLine();
        if (!t || t.dom === '#endDay') break;
        if (k === 0) say('ice goal ' + t.step + ' "' + t.text + '" [' + G.leaders.map((x) => x.id + '@' + x.x + ',' + x.y + ' ' + x.army.map((s) => s.n + ' ' + s.u).join('+')).join('; ') + '] home ' + colonyFate(col, catPulses().length).n);
        let done = hands(t);
        if (!done && t.tile && L().mp >= 1) { const w = walkTo(t.tile.x, t.tile.y); done = w === 'there' || w === 'tired'; }
        if (!done) break;
      }
      endDay();
    }
    const hc = Mentor.homeCol6(), t = Mentor.tutTarget();
    ok(done6() && G.day < end, K + ': the goal line led to a capital with ' + SETTLE_MIN + ' creatures that stand 🧊 (' + colonyFate(col, catPulses().length).n + ') and one more biome (' + (hc ? biomeAt(hc.x, hc.y) : 'none') + ') before the end (day ' + end + '): day ' + G.day + ' (steps seen: ' + stepsSeen.join(' ') + '; now "' + (t && t.text) + '")');
    if (done6()) ok(!t || ['incubator', 'leader2', 'capital6', 'more3'].includes(t.step), K + ': after the home and the colony the goal line goes on to the count of biomes (' + (t && t.step) + ')');
    out.goal6 = 'capital ' + colonyFate(col, catPulses().length).n + ' that stand 🧊, colony ' + (hc ? 'in the ' + biomeAt(hc.x, hc.y) : 'none') + ' on day ' + G.day + ' (the end on day ' + end + '), steps ' + stepsSeen.join(' ') + ', then "' + (t && t.text) + '"';
  }
  // session 16b: a Mammals game of chapter 6 gets going — it builds, hires and moves in its first two weeks (the
  // chapter has no goal line until 16f)
  if (CH === 6 && opt.kingdom !== 'warm') out.goal = out.goal6;
  if (CH === 6 && opt.kingdom === 'warm') {
    const start = Object.keys(CHAPTERS[6].start.buildings).length, built = Object.keys(col.b).filter((k) => col.b[k]).length, hires = out.log.filter((l) => / hired |"hire":/.test(l)).length;   // (16f: the goal line's hires are logged as its acts)
    ok(built > start && hires > 0 && G.stats.steps > 0, K + ': the game did not get going (buildings ' + start + ' → ' + built + ', hires ' + hires + ', steps ' + G.stats.steps + ')');
    out.goal = 'buildings ' + start + ' → ' + built + ', hires ' + hires + ', steps ' + G.stats.steps + (out.goal6 ? '; ' + out.goal6 : '');
  }
  if (CH === 2) out.goal = 'realm refusals met ' + (out.realm || 0) + ', ways out ' + JSON.stringify(out.realmSeen || {}) + ', Leaders ' + G.leaders.length + land2;
  out.summary = K + ': day ' + G.day + ', built ' + Object.keys(col.b).filter((k) => col.b[k]).join(' ') + ', blueprints ' + G.bp.assembled.join(' ') +
    ', sources ' + G.objects.filter((o) => o.t === 'source' && o.owner === 'player').length + ', army ' + armyCount(L().army) + ', most days with nothing to do ' + deadMax + ', hints ' + [...hintsSeen].join(' ');
  return out;
}

// session 11b: chapter 2 too (the realm refusals of days 1–7, the goal line's second Leader), for each kingdom
const RUNS = [];
for (const chapter of [1, 2]) for (const difficulty of ['medium', 'easy', 'hard']) for (const kingdom of ['arthropods', 'sea', 'micro']) RUNS.push({ chapter, difficulty, kingdom });
// session 12b: Flora's first days in chapter 3 (every refusal of days 1–7 has a way out that works, the realm refusals too)
for (const difficulty of ['medium', 'easy', 'hard']) RUNS.push({ chapter: 3, difficulty, kingdom: 'flora' });
// session 12f: chapter 3's goal line on Easy for the other three kingdoms too
for (const kingdom of ['arthropods', 'sea', 'micro']) RUNS.push({ chapter: 3, difficulty: 'easy', kingdom });
// session 13b: the Reptiles' first days in chapter 4 (every refusal of days 1–7 has a way out that works, the realm
// refusals too; chapter 4 has no goal line until 13f)
for (const difficulty of ['medium', 'easy', 'hard']) RUNS.push({ chapter: 4, difficulty, kingdom: 'reptiles' });
// session 13f: chapter 4's goal line on Easy for the other four kingdoms too
for (const kingdom of ['flora', 'micro', 'arthropods', 'sea']) RUNS.push({ chapter: 4, difficulty: 'easy', kingdom });
// session 14f: chapter 5's goal line on Easy for the five kingdoms
for (const kingdom of ['reptiles', 'flora', 'micro', 'arthropods', 'sea']) RUNS.push({ chapter: 5, difficulty: 'easy', kingdom });
// session 16b: the Mammals' first days in chapter 6 on the three difficulties (checks 1–6 and 8's realm refusals of days
// 1–7; the game gets going: it builds, hires and moves)
for (const difficulty of ['easy', 'medium', 'hard']) RUNS.push({ chapter: 6, difficulty, kingdom: 'warm' });
// session 16f: chapter 6's goal line on Easy for the other five kingdoms too (the Mammals' Easy run above has it)
for (const kingdom of ['reptiles', 'flora', 'micro', 'arthropods', 'sea']) RUNS.push({ chapter: 6, difficulty: 'easy', kingdom });
// --only 2:arthropods:easy runs one of them (a debug aid)
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
for (const { chapter, difficulty, kingdom } of RUNS) {
  if (ONLY && ONLY !== chapter + ':' + kingdom + ':' + difficulty) continue;
  const ctx = withUi();
  ctx.opt = { kingdom, difficulty, chapter, seed: SEED, DAYS, REFUSAL_DAYS, DEAD_DAYS, GOAL_DAYS, FIRST_ASM_TAPS };
  let r;
  try { r = vm.runInContext('(' + newbie.toString() + ')(opt)', ctx, { filename: 'newbie' }); } catch (e) { check(false, kingdom + ': the run threw: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); continue; }
  oks += r.oks;
  for (const f of r.fails) check(false, f);
  if (LOG) for (const l of r.log) console.log('  ' + kingdom + ' ' + l);
  console.log('  ' + r.summary + (r.goal ? '; goal line: ' + r.goal : ''));
}
// ── session 15b (owner's notes 3, 11, 15; docs/owner-notes-1.md): the Instinct line of every kingdom names what its
// points add (or says that none of its instincts grows with it); the creature card renders for every creature of each
// chapter's Sea game with its signs' fold listing the map's signs; a picked stack's hint has Info; its creature card
// has Dismiss, which asks first (Cancel is the Space / Enter default) and removes the stack; a Leader's last stack says
// why it stays ──
if (!ONLY) {
  const ctx = withUi();
  let r;
  try {
    r = vm.runInContext(`(() => { const out = []; let n = 0;
      I18N.set('en');
      for (const k of Object.keys(KINGDOMS).filter((k) => KINGDOMS[k].instincts.length)) {
        const line = Txt.insLine(k); n++;
        if (!line) out.push(k + ': no Instinct line');
        for (const id of KINGDOMS[k].instincts) if ((INSTINCTS[id].healPerIns || INSTINCTS[id].dmgPerIns || INSTINCTS[id].nPerIns) && !line.includes(INSTINCTS[id].name)) out.push(k + ': the Instinct line misses ' + id);
      }
      // (session 16b: a playable kingdom whose instincts come later, the Mammals, says so in its Instinct line)
      for (const k of Object.keys(KINGDOMS).filter((k) => !KINGDOMS[k].instincts.length && KINGDOMS[k].leaderNames.length)) { n++; if (Txt.insLine(k) !== KINGDOMS[k].soon) out.push(k + ': its Instinct line does not say its instincts come later'); }
      for (const ch of [1, 2, 3, 4, 5]) {
        newGame({ kingdom: 'sea', difficulty: 'medium', seed: 1, chapter: ch });
        const signs = CreatureUI.mapConds();
        if (!signs.length) out.push('chapter ' + ch + ': no signs on the map');
        for (const u of Object.keys(UNITS).filter((u) => (UNITS[u].chapter || 1) <= ch && UNITS[u].tier)) {
          const v = UI.views.creature({ u, n: 5 }); n++;
          if (!v || !/tolHelp/.test(v.html)) { out.push('chapter ' + ch + ': the creature card of ' + u + ' has no signs fold'); break; }
          for (const c of signs) if (!v.html.includes(CONDITIONS[c].name)) { out.push('chapter ' + ch + ': the fold of ' + u + ' misses ' + c); break; }
        }
      }
      newGame({ kingdom: 'sea', difficulty: 'medium', seed: 1 });
      const l = selLeader(); l.army = [makeStack('pikaia', 5), makeStack('urchin', 4)];
      const armyOf = () => l.army, acts = Troops.actions('nb', armyOf, () => ({ ok: true }), () => {}, () => true, { ownerOf: () => l });
      acts.slot({ dataset: { side: 'army', j: '0' } });
      const h = Troops.hint('nb', armyOf); n++;
      if (!/data-act="info"/.test(h)) out.push('a picked stack has no Info: ' + h);
      // the creature card of the picked stack: Dismiss, its confirm with Cancel as the default, then the stack is gone
      const d = { u: 'pikaia', v: null, n: 5, s: l.army[0], owner: l, at: 'nb' };
      n++; if (!/data-act="dismiss"/.test(UI.views.creature(d).html)) out.push('the creature card of a stack has no Dismiss');
      const v2 = UI.views.creature(Object.assign({}, d, { ask: true })); n++;
      if (!/data-act="disNo" data-default/.test(v2.html) || !/data-act="disYes"/.test(v2.html)) out.push('Dismiss does not ask first with Cancel as the default');
      v2.actions.disYes(); n++;
      if (l.army.length !== 1 || l.army[0].u !== 'urchin') out.push('the confirmed Dismiss did not remove the stack');
      const v3 = UI.views.creature({ u: 'urchin', n: 4, s: l.army[0], owner: l, at: 'nb' }); n++;
      if (/data-act="dismiss"/.test(v3.html) || !/keeps at least one creature/.test(v3.html)) out.push('the last stack of a Leader offers Dismiss or no reason');
      return { out, n }; })()`, ctx, { filename: 'newbie-15b' });
  } catch (e) { r = { out: ['session 15b threw: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' | ')], n: 0 }; }
  for (const f of r.out) check(false, 'session 15b: ' + f);
  oks += r.n - r.out.length;
  console.log('  session 15b: the Instinct lines, the creature cards and their signs, Info and Dismiss — ' + r.n + ' checks');
}
// ── notes 2 · map (docs/owner-notes-2.md, notes 1–3): the move dialog opens at the most that may go (Split inside a row
// at half); Marine Snow, a fossil or a blueprint in the zone of a wild group that is not its guard is taken without a
// battle (the walk ends on it, fightZone says no battle, its card offers no fight and says so); a step onto a plain
// zone tile still fights, a path still goes round a zone (never on from a zone tile), a guard's own object still needs
// the guard beaten, a hunter's zone still fights; the Russian experience lines read "+{n} опыта" ──
if (!ONLY) {
  const ctx = withUi();
  let r;
  try {
    r = vm.runInContext(`(() => { const out = []; let n = 0;
      const t = (c, what) => { n++; if (!c) out.push(what); };
      I18N.set('en');
      // note 1: the move dialog
      newGame({ kingdom: 'sea', difficulty: 'medium', seed: 1 });
      const l = selLeader(), gar = [];
      l.army = [makeStack('pikaia', 6), makeStack('urchin', 4)];
      const armyOf = (side) => (side === 'army' ? l.army : gar);
      const acts = Troops.actions('n2', armyOf, () => ({ ok: true }), () => {}, (side) => side === 'army');
      acts.slot({ dataset: { side: 'army', j: '0' } }); acts.slot({ dataset: { side: 'garrison', j: '0' } });
      let d = Troops.dialog('n2');
      t(d && d.n === 6 && d.max === 6, 'the move of 6 to the garrison does not open at 6: ' + JSON.stringify(d && { n: d.n, max: d.max }));
      acts.sHalf(); d = Troops.dialog('n2');
      t(d && d.n === 3, 'Half does not set 3 of 6');
      acts.sCancel();
      l.army = [makeStack('pikaia', 6)];
      acts.slot({ dataset: { side: 'army', j: '0' } }); acts.slot({ dataset: { side: 'garrison', j: '0' } });
      d = Troops.dialog('n2');
      t(d && d.n === 5 && d.max === 5, 'the only stack of a Leader does not open at all but one: ' + JSON.stringify(d && { n: d.n, max: d.max }));
      acts.sCancel();
      acts.slot({ dataset: { side: 'army', j: '0' } }); acts.split();
      d = Troops.dialog('n2');
      t(d && d.n === 3, 'Split inside the row does not open at half: ' + JSON.stringify(d && { n: d.n, max: d.max }));
      acts.sCancel();
      // note 2: a 5 × 5 free patch near the Leader: the group N above its middle, Marine Snow diagonal from it
      let at = null, L = null;
      for (let seed = 1; seed <= 12 && !at; seed++) {
      newGame({ kingdom: 'sea', difficulty: 'medium', seed });
      L = selLeader();
      L.army = [makeStack('pikaia', 30)];
      for (let y = 3; y < G.map.h - 3 && !at; y++) for (let x = 3; x < G.map.w - 3 && !at; x++) {
        let good = true;
        for (let dy = -3; dy <= 3 && good; dy++) for (let dx = -3; dx <= 3 && good; dx++) {
          const X = x + dx, Y = y + dy;
          if (!passable(X, Y) || objectAt(X, Y) || colonyAt(X, Y) || leaderAt(X, Y) || notBreathing(L.army, X, Y).length) good = false;
        }
        if (good) at = { x, y };
      }
      }
      t(!!at, 'no 7 × 7 patch of open water on the map');
      if (!at) return { out, n };
      const { x, y } = at;
      const proto = G.neutrals.find((q) => !q.hunter && !q.boss);
      // (the wild groups near the patch step aside: only N stands there)
      G.neutrals = G.neutrals.filter((q) => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) > 4);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) G.map.seen[idx(x + dx, y + dy)] = 1;
      const N = Object.assign(JSON.parse(JSON.stringify(proto)), { id: 'n2N', x, y: y - 1, guards: null, hunter: false });
      G.neutrals.push(N);
      const S = { id: 'n2Snow', t: 'snow', C: 10, N: 3, x: x + 1, y };
      G.objects.push(S);
      const place = (px, py) => { L.x = px; L.y = py; L.plan = null; L.calm = null; L.mp = leaderMaxMp(L); };
      const walkAll = () => { for (let i = 0; i < 20 && L.plan; i++) { const r = moveStep(L); if (!r.ok || r.stop) break; } };
      t(pickupObject(S) && !objectZone(S) && !siteZone(S) && zoneAt(S.x, S.y) === N, 'Marine Snow beside a group is not a pick-up in peace');
      place(x + 2, y + 2);
      const p = planPath(L, S.x, S.y);
      t(!!p && p.steps[p.steps.length - 1].x === S.x && p.steps.slice(0, -1).every((s) => !zoneAt(s.x, s.y)), 'the path to the snow does not end on it, or crosses the zone before it');
      const C0 = G.stock.C; walkAll();
      t(L.x === S.x && L.y === S.y && !objectById('n2Snow') && G.stock.C === C0 + 10, 'the walk did not gather the snow in the zone');
      t(zoneAt(L.x, L.y) === N && !fightZone(L), 'the Leader on the gathered snow would fight the group beside it');
      // from there only out of the zone: no path deeper into it (a walk through a zone fights, as before)
      const out1 = findPath(L, x - 2, y - 2);
      t(!!out1 && out1.steps.every((s) => !zoneAt(s.x, s.y)), 'from the snow a path goes on inside the zone (it must step out first)');
      // a plain zone tile: the battle as before
      place(x + 2, y + 2); planPath(L, x, y); walkAll();
      t(L.x === x && L.y === y && fightZone(L) === N, 'a step onto a plain zone tile does not fight the group');
      // a path past the zone never goes through it
      place(x - 3, y - 1); const q = findPath(L, x + 3, y - 1);
      t(!!q && q.steps.slice(0, -1).every((s) => !zoneAt(s.x, s.y)), 'a path past the group goes through its zone');
      // a fossil and a blueprint in the zone: the same; their cards offer no fight and say so
      const F = { id: 'n2Fos', t: 'fossil', exp: 60, card: 'fossilTrilobite', x: x - 1, y, used: [] };
      G.objects.push(F);
      place(x - 3, y + 2);
      const card = UI.views.object({ obj: F }).html;
      t(!/data-act="fight"/.test(card) && card.includes(tr('Beside it: {name}, not its guard. Your Leader steps onto it without a battle.', { name: Txt.unit(N.army[0].u) })) && /data-act="go"/.test(card), 'the fossil card offers a fight, or does not say the group is not its guard: ' + card.replace(/<[^>]*>/g, ' ').slice(0, 300));
      planPath(L, F.x, F.y); const e0 = L.exp; walkAll();
      t(L.x === F.x && L.y === F.y && L.exp === e0 + 60 && !fightZone(L), 'the fossil in the zone was not studied in peace');
      place(x - 3, y + 2);
      // the guard's own object: the guard first
      N.guards = 'n2Fos';
      t(objectZone(F) === N && !pickupObject(F), 'a guarded fossil is a pick-up');
      const g = findPath(L, F.x, F.y);
      t(!g || !(g.steps[g.steps.length - 1].x === F.x && g.steps[g.steps.length - 1].y === F.y), 'a path steps onto the guarded fossil');
      t(/data-act="fight"|Go next to the guard/.test(UI.views.object({ obj: F }).html) || UI.views.object({ obj: F }).html.includes(tr('Go next to the guard')), 'the card of the guarded fossil offers no way to its guard');
      N.guards = null;
      // a hunter's zone still fights
      N.hunter = true;
      const S2 = { id: 'n2Snow2', t: 'snow', C: 10, N: 3, x: x + 1, y };
      G.objects.push(S2);
      t(objectZone(S2) === N, 'Marine Snow beside a hunter is taken in peace');
      place(x + 2, y + 2); planPath(L, S2.x, S2.y); walkAll();
      t(L.x === S2.x && L.y === S2.y && fightZone(L) === N, 'a step onto the snow beside a hunter does not fight it');
      N.hunter = false;
      // note 3: the Russian experience lines
      I18N.set('ru');
      const ru = [tr('Fossil studied: +{n} experience', { n: 60 }), tr('Study it: +{n} experience.', { n: 60 }), tr('Carcass studied: +{n} experience', { n: 70 }), tr('Study it: +{n} experience', { n: 70 }), tr('{n} experience', { n: 40 })];
      t(ru[0] === 'Окаменелость изучена: +60 опыта' && ru.every((s) => /\\+?\\d+ опыта/.test(s) && !/опыт \\+/.test(s)), 'a Russian experience line does not read "+N опыта": ' + ru.join(' | '));
      t(!Object.values(TEXT_RU).some((s) => /опыт \\+/.test(s)), 'a Russian line still says "опыт +"');
      I18N.set('en');
      return { out, n }; })()`, ctx, { filename: 'newbie-n2map' });
  } catch (e) { r = { out: ['notes 2 · map threw: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' | ')], n: 0 }; }
  for (const f of r.out) check(false, 'notes 2 · map: ' + f);
  oks += r.n - r.out.length;
  console.log('  notes 2 · map: the move dialog at the most, a pick-up beside a wild group taken in peace, the Russian experience lines — ' + r.n + ' checks');
}
// ── session 15d (owner's notes 6, 12, 17; docs/owner-notes-1.md): the Atlas button's dot goes out once the Atlas has
// shown the new cards, and a card of another chapter that is new (chapter 3's River) is among them (it was never listed,
// so its dot never went out); the quest chip's dot shows for a done quest not read yet and goes out when its card is
// read; the lair of a beaten Master says so and leads to the Blueprint Book (no reward offered again); a Master that died
// with its sea leaves an empty lair ──
if (!ONLY) {
  const ctx = withUi();
  vm.runInContext(fs.readFileSync(path.join(load.root, 'ui/quests.js'), 'utf8'), ctx, { filename: 'ui/quests.js' });
  let r;
  try {
    r = vm.runInContext(`(() => { const out = []; let n = 0;
      I18N.set('en');
      newGame({ kingdom: 'sea', difficulty: 'medium', seed: 1, chapter: 3 });
      atlasOpen('b:river'); n++;
      if (!atlasDot()) out.push('no Atlas dot with a new card');
      const a = UI.views.atlas({}); n++;
      if (!a.html.includes('data-id="b:river"')) out.push('the new River card (chapter 2) is not among the new cards of chapter 3');
      n++; if (atlasDot()) out.push('the Atlas dot stays after the Atlas showed the new cards');
      n++; if (!G.atlasNew['b:river']) out.push('the River card lost its own "new" mark before it was read');
      UI.views.atlasCard({ id: 'b:river' }); n++;
      if (G.atlasNew['b:river']) out.push('reading the River card did not clear its mark');
      newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 });
      G.day = 8; const w = weekOf(G.day);
      G.quest = { week: w, kind: 'snow', n: 2, have: 2, done: true, reward: { sugar: 6 } }; G.atlas.photosynthesis = 1; G.quiz = { week: w, id: 'photo1', ans: null };
      G.questSeen = { week: w, quest: true }; n++;
      if (!/qDot/.test(QuestUI.chip())) out.push('no dot on a done quest not read yet');
      UI.views.quest(); n++;
      if (/qDot/.test(QuestUI.chip())) out.push('the quest chip keeps its dot after the quest card was read');
      G.day = 15; n++;
      if (QuestUI.chip() && /qDot/.test(QuestUI.chip())) out.push('a dot for a quest of last week');
      newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1 });
      const lair = G.objects.find((o) => o.t === 'lair'); n++;
      if (bossState() !== 'alive') out.push('the Master is not alive at the start: ' + bossState());
      n++; if (!UI.views.object({ obj: lair }).html.includes(tr(OBJECT_TYPES.lair.what))) out.push('the lair of a living Master does not offer its reward');
      G.neutrals.splice(G.neutrals.findIndex((x) => x.boss), 1); n++;
      if (bossState() !== 'beaten') out.push('a Master gone with no pulse nor dark is not beaten: ' + bossState());
      const v = UI.views.object({ obj: lair }); n++;
      if (v.html.includes(tr(OBJECT_TYPES.lair.what)) || !v.html.includes('data-act="book"') || !v.html.includes(tr('You beat the Master of the Era here.'))) out.push('the beaten lair still offers its reward or has no way to the Blueprint Book');
      G.pulses = [{ boss: true }]; n++;
      if (bossState() !== 'gone' || !UI.views.object({ obj: lair }).html.includes(tr('The lair is empty: the Master of the Era died before anyone beat it.'))) out.push('a Master that died with its sea does not leave an empty lair');
      // (owner's notes 2: the Incubator just built and the Leader paid for: the town says "hatch", not "End the day")
      newGame({ kingdom: 'arthropods', difficulty: 'medium', seed: 1, chapter: 2 });
      const cap = capital(); cap.b.garden = 1; cap.builtDay = 0; Object.assign(G.stock, { C: 300, sugar: 40, protein: 20 }); n++;
      if (!UI.views.colony({ col: cap, card: 'incubator' }).html.includes(tr('The Leader can hatch the same day, for {cost} more.', { cost: '|' }).split('|')[0])) out.push('the Incubator card does not say the price of the Leader');
      n++; if (!build(cap, 'incubator').ok || ColonyUI.best(cap).act !== 'leader') out.push('the day the Incubator is built the town does not offer the Leader: ' + ColonyUI.best(cap).text);
      n++; if (!hireLeader(cap).ok || G.leaders.length !== 2 || G.stock.sugar || G.stock.protein) out.push('the Leader did not hatch for its price the same day');
      return { out, n }; })()`, ctx, { filename: 'newbie-15d' });
  } catch (e) { r = { out: ['session 15d threw: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' | ')], n: 0 }; }
  for (const f of r.out) check(false, 'session 15d: ' + f);
  oks += r.n - r.out.length;
  console.log('  session 15d: the Atlas dot, the quest dot, the beaten lair — ' + r.n + ' checks');
}
console.log('newbie-check: ' + oks + ' ok' + (fails ? ', ' + fails + ' FAILED' : ''));
process.exit(fails ? 1 : 0);
