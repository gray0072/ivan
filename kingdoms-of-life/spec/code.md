# 10. Code: contracts between the modules

> Part of [SPEC.md](../SPEC.md). The shared shapes and APIs every session builds on: the state, the data tables, the module APIs, the events, the windows. Keep it in sync with the code: a session that changes a contract changes this file in the same commit. English only (no Russian copy).

## Ground rules

- Plain scripts, no modules, loaded in this order by `index.html`: `data/icons.js`, `core/icons.js`, `constants.js`, `data/*.js`, `core/*.js`, `sim/*.js`, `art/*.js`, `render/*.js`, `ui/*.js`, `game.js`. Every `?v=N` bumped when its file changes.
- `sim/` never touches the DOM, a canvas, audio or `tr()` output for the screen: it changes `G` and emits events through `GameEvents` (`core/events.js`). So `tools/sim-load.js` can load `constants.js`, `data/`, `core/utils.js`, `core/rng.js`, `core/events.js` and `sim/` into a Node `vm` and play whole chapters (the bot, the checks).
- A refusal is never a bare `false`. Functions that may refuse return `{ ok: false, why: 'English text with {params}', params, missing: { C: 5, sugar: 2 }, go: { kind, id } }` or `{ ok: true, ... }`. `why` is passed through `tr()` by the UI (`Txt.why(r)`: params that are ids — `b`, `mol`, `src`, `biome`, `unit`, `atom`, `dir`, `cost` / `missing` — become translated names, atom balls and molecule icons); `go` is where the way out is (a tile, a colony, a nest, a blueprint) — [docs/game-ui.md](../../docs/game-ui.md) rules 4–5.
- Every tuning number lives in `constants.js` (sizes, costs, rates, difficulty tables); content lists live in `data/`.
- Every file starts with a header comment: what it is, who uses it.

## The state: `G` (`sim/state.js`)

One global, saved as JSON (`kingdomsOfLife.game.v1`, with `v: SAVE_VERSION`). Everything the game needs to continue is in it; nothing else is saved per game.

```
G = {
  v, seed, rng,                 // rng: the state of core/rng.js, so a game replays the same
  chapter: 1, kingdom: 'arthropods' | 'sea' | 'micro', difficulty: 'easy' | 'medium' | 'hard',
  day: 1,                       // day 1 is the first day; week = floor((day - 1) / 7) + 1
  catDay,                       // the day the catastrophe comes (from the chapter and the difficulty)
  after: false,                 // true once the catastrophe has changed the biomes
  map: { w, h, b: [biomeId…], seen: [0|1…] },   // index y * w + x; biome ids from BIOMES
  objects: [ { id, t, x, y, … } ],               // see "Map objects"
  neutrals: [ { id, x, y, army: [stack…], hunter: false, active: true, guards: objectId | null, boss: false,
                path: [{x,y}…] } ],             // a hunter is active from HUNTER_START_WEEK; a hunter that took a
                                                // source guards it (guards = the source's id) and roams no more
  leaders: [ { id, name, x, y, mp, level, exp, att, def, ins, skills: { anatomy: 1 }, mol: [moleculeId…],
               army: [stack…], plan: null | { x, y },      // plan: the tile the shown path goes to
               picks: [[skillId, skillId]…] } ],          // the skill choices of new levels not made yet
  sel: 0,                       // the selected leader's index
  colonies: [ { id, x, y, capital: true|false, b: { centre: 1, garden: 0, … }, avail: { 1: 12, … },
                garrison: [stack…], builtDay: 0,
                site: siteId, day } ],          // a settlement (capital: false, id 'set' + N): its site and the day founded
  settledN: 0,                  // settlements founded so far (their ids)
  stock: { C, N, P, sugar, protein, dna },
  o2,                           // planet O₂ in %
  o2Week: { photo, breath },    // O₂ added by photosynthesis this week (breath is filled at the week's end)
  o2Last: null | { photo, breath },         // last week's balance, for the O₂ card
  lastDay: null | { made, used, o2, short: [{ col, key, made, cap, atoms }] },  // last night's processes, for the HUD and the flow
  evo: { 1: { env: false, combat: false }, … },  // opened variants of each tier of the player's kingdom
  mutation: null | { week, tier, kind },        // the mutation of the week: this variant costs half this week
  hunterAttack: null | { n: neutralId, l: leaderId },  // a hunter stopped at a Leader on its way: the forced battle
  hunterLog: [ … ],             // what the hunters did last night (moveHunters)
  bp: { known: [moleculeId…], assembled: [moleculeId…], store: { moleculeId: n } },  // blueprints found / molecules assembled at least once / artifact molecules not on a Leader
  atlas: { cardId: day },       // opened atlas cards
  hints: { hintId: true },      // stage hints already shown in this game
  battle: null | { … },         // the battle going on: see "Battle"; lastBattle: its last result
  result: null | { … },         // the chapter's result once it is over
  cheated: false, stats: { steps, captured, blueprints, snow, battles, won, lost }
}
```

**Stack:** `{ u: unitId, v: null | 'env' | 'combat', n: count, hurt: 0 }` — `v` only on developed forms; `hurt` is the damage on the top creature. Two stacks merge only with the same `u` and `v`.

## Data tables (`data/`)

| Global | File | Shape (main fields) |
|---|---|---|
| `ATOMS` | atoms.js | `{ C: { color, valence, fact } … }` |
| `MOLECULES` | molecules.js | `{ glucose: { formula, kind: 'building'|'artifact', model: { atoms: [[el, x, y]…], bonds: [[i, j, order]…] } | blocks: [{ id, name?, formula, color?, open?, at: [x, y], model }…] with links: [[blockA, atomA, blockB, atomB, order]…] and ext: [[block, atom]…], cost: { C, N, P }, where: 'map'|'boss', opens: buildingKey | bonus: {...}, bonusText, does } }` — a whole block is placed in one piece, an `open` block atom by atom; `ext` are the free bonds of a chain link (chitin) |
| `PROCESSES` | processes.js | `{ photosynthesis: { building: 'garden', makes: 'sugar', from: { C: 6 }, perLevel: [3,6,9], light: true, o2: true } … }` |
| `BIOMES` | biomes.js | `{ shallows: { letter, color, cond: [], condAfter: [] | null (vanishes), move, light, gives } … }` |
| `CONDITIONS` | biomes.js | `{ cold: { icon, adaptation: 'coldTolerance' }, depth, stagnant }` |
| `KINGDOMS` | kingdoms.js | `{ arthropods: { trait, instincts: [id,id,id], leaderNames: [...], color } … }` |
| `UNITS` | units.js | `{ trilobite: { kingdom, tier, form: 'base'|'dev', dev: 'asaphus', base, era: [fromMa, toMa], link, body, tol: [], o2, att, def, dmg: [a,b], hp, speed, growth, cost: { protein, sugar }, shots, traits: [], variants: { env, combat }, shape } … }` — wild creatures have `kingdom: 'wild'` |
| `ADAPTATIONS` | adaptations.js | `{ coldTolerance: { kind: 'env', tol: 'cold' }, limestoneShell: { kind: 'combat', body: 'limestone', def: 2, speed: -1 } … }` |
| `INSTINCTS` | kingdoms.js | `{ rollUp: { kingdom, level: 1, sugar: 2, effect… } … }` |
| `SKILLS` | skills.js | `{ anatomy: { levels: [1,2,3] } … }` |
| `BUILDINGS` | buildings.js | `{ centre: { levels: [...costs], needs } , garden, protein, genes, nest1…nest5, exchange, incubator }` |
| `OBJECT_TYPES` | objects.js | `{ source, blueprint, snow, fossil, spring, current, whirlpool, site, lair }` with drawing hints |
| `CHAPTERS` | chapters.js | `{ 1: { era: [540, 445], map: 'ch1', catDays: { easy, medium, hard }, K: {…}, o2Start, boss, hunters, kingdoms } }` |
| `MAP_CH1`, `MAPS` | maps/ch1.js, chapters.js | `{ w, h, rows: ['WWWRR…'], capital: { x, y }, objects: [...], neutrals: [{ id, x, y, army: [{ u, n }], alt, guards, boss }], hunterSpawns: [{x,y}] }`; `MAPS = { ch1: MAP_CH1 }` (maps load before chapters.js) |
| `SOURCE_KINDS`, `STAT_NAMES` | objects.js | `{ limestone: { name, atom, amount, extra, fact } … }`; `{ att: 'Attack', def, ins, mp }` |
| `ATLAS` | atlas.js | `{ cardId: { section, title, fact, more, era, kin, source /* English comment */ } }` |
| `HINTS`, `MENTORS` | hints.js, mentors.js | hint texts by stage; four mentors |
| `TEXT_RU` | lang-ru.js | Russian table keyed by the English text |

Ids are camelCase English. Names shown to the player come from `tr()` of the English name in the data.

## Map objects

`{ id, t, x, y, ... }` with `t`:
- `source` — `{ kind, atom: 'C'|'N'|'P', amount, extra: { P: 2 } , owner: null|'player', name }` (filled from `SOURCE_KINDS[kind]` by `newGame`)
- `blueprint` — `{ mol: moleculeId }` (removed when picked up)
- `snow` — `{ C, N }` Marine Snow (removed when gathered)
- `fossil` — `{ exp, card, used: [leaderId…] }`; `spring` — `{ stat: 'att'|'def'|'ins', used: [leaderId…] }` (once per Leader)
- `current` — `{ to: {x,y} }` one way; `whirlpool` — `{ pair: id }`
- `site` — a settlement site; `lair` — the Master of the Era

A neutral that guards an object stands next to it (never on it; tools/map-check.js checks); `guards` holds the object's id. While the guard stands, the object's tile is not walkable and a path to it ends next to the guard (`guardOf(obj)` in sim/path.js).

## Module APIs

| File | Main functions |
|---|---|
| `core/rng.js` | `Rng.seed(n)`, `Rng.next()` → [0,1) using `G.rng`; `Rng.int(a,b)`, `Rng.pick(arr)` |
| `sim/state.js` | `newGame({ kingdom, difficulty, chapter, seed })` → sets `G`; `loadGame(obj)`; `snapshot()`; `chapterData()`, `mapData()`, `makeStack(u, n, v)`, `leaderMaxMp(l)`, `leaderSight(l)`, `baseUnitOf(kingdom, tier)`, `weekOf(day)`, `daysLeft()`, `selLeader()` |
| `sim/map.js` | `idx(x,y)`, `inMap`, `biomeAt(x,y)`, `condAt(x,y)` (after-catastrophe aware), `vanished`, `passable(x,y)`, `isSeen`, `reveal(x,y,r)` (emits `revealed`), `objectAt`, `objectById`, `neutralAt`, `leaderAt`, `colonyAt`, `zoneAt(x,y)` (the neutral whose zone holds the tile) |
| `sim/habitat.js` | `canLive(stack, cond[])` or `canLive(unitId, variant, cond[])`, `tolOf(stack)` or `tolOf(unitId, variant)`, `armyCanLive`, `whoCanLive(army, cond)`, `condAfter(biome)` (null: the biome vanishes), `colonyFate(col)` → `{ biome, cond, live: [stack…], die: [stack…], n, survives }` (what the catastrophe does to a garrison), `survivesAfter(col)`, `survivingBiomes()`, `biomesAfter()` (the biomes that stay), `survivalCount()` → `{ will, needed, list: [{ colony, biome, ok, cond, n }] }` (the HUD counter), `wayToLive(cond)` → `{ tier, kind: 'hire' \| 'evolve', u, v }` or null (the nearest creature of the kingdom that can live there) |
| `sim/army.js` | `unitPower`, `stackPower`, `armyPower`, `armyCount`, `strengthOf(neutral, leader)` → `{ ratio, word, full, tone, est }` (`STRENGTH_WORDS`; the ratio is the quick-battle estimate `battleEstimate`, cached), `aboutCount(n)`, `addStack(army, stack)` |
| `sim/path.js` | `stepCost(leader, x, y, diag)`, `walkable(leader, x, y)`, `guardOf(obj)`, `findPath(leader, tx, ty)` → `{ steps: [{x,y,cost,day,today}], total, days, target }` or null (only over seen tiles; a neutral or a guarded object as the target ends next to the neutral) |
| `sim/leader.js` | `planPath(leader, x, y)` / `currentPath(leader)` (the plan in `leader.plan`), `moveStep(leader)` → `{ ok, stop, why, res, tired }` (one tile; stops on reveal / object / zone), `visit(leader, obj)` → `res: { kind, … }`, `gainExp`, `levelUp` (a random +1 stat and a skill choice pushed to `l.picks`, emits `levelUp {leader, stat, pick}`), `skillChoices(l)` (two skills to offer), `pickSkill(l, k)` (emits `skill`), `nextLeader()` |
| `sim/economy.js` | `dailyIncome()` (a settlement gives `SETTLE_C`), `endDay()` → `{ day, inc, made, week, hunters }`: income, then the hooks `runProcesses`, `moveHunters`, `catastrophe` (session 5b), `mutationOfWeek` when those functions exist; `startWeek()` (neutrals grow, nests grow, hunters wake, the mutation of the week) |
| `sim/processes.js` | `processCap(col, key)` (perLevel × light of the biome × Biochemistry), `processList()`, `planProcesses(stock)` → `{ list: [{ col, key, proc, cap, from, makes, made, short }], need, used, made }` without changing anything (short atoms are shared in proportion), `runProcesses()` → `{ made, o2, short: [{ col, key, proc, made, cap, atoms, way }] }` (takes the atoms, adds the molecules and O₂, sets `G.lastDay`); `addO2(d, kind)`, `breathers()`, `breathingOfWeek()`, `breatheWeek()` (at the week's start); `wayToAtom(atom, col)` → `{ why, params, go }` (the nearest seen free source, the Colony Centre, the Exchange, or explore) |
| `sim/colony.js` | `capital()`, `colonyById(id)`, `shortOf(cost)`, `buildCost(col, key)`, `buildingOpen(col, key)` → `{ ok }` or `{ lock: 'assemble' \| 'find' \| 'centre' }`, `canBuild(col, key)` / `build(col, key)` (one building a day), `nestUnits(tier)` → `[{ u, v }]` (the base form until a variant is open, then the developed form in each open variant, env first), `nestUnit(tier, v)`, `nestGrowth(col, tier)` (half in a settlement), `unitCost(u, n)`, `maxHire(col, tier, v)`, `canHire(col, tier, n, v)` / `hire(col, tier, n, v)` (to the Leader in the colony, else the garrison; the O₂ gate for tiers 4–5; a settlement hires only from Nests 1–2), `leadersIn(col)`, `canTransfer` / `transfer(col, leader, 'toGarrison' \| 'toArmy', i)` (whole stacks; a settlement keeps `SETTLE_MIN` creatures that can live there), `tradeLot(give, get)`, `maxLots`, `canTrade` / `trade(col, give, get, lots)`, `canHireLeader(col)` / `hireLeader(col)`. Every `can*` returns `{ ok: true, … }` or a refusal |
| `sim/settlement.js` | `siteAt(x, y)` (a site with no colony), `settlements()`, `settlerStacks(leader)` (indices of the stacks that can live on the Leader's tile), `defaultSettlers(leader)` (all of them, but the Leader keeps one stack), `noSettlers(biome, cond)` (the refusal with the way to a creature that can live there), `canSettle(leader, idx)` / `settle(leader, idx)` (`idx`: stack indices, default `defaultSettlers`; whole stacks, ≥ `SETTLE_MIN` creatures that can all live there, `SETTLE_SUGAR`; the colony gets `site`, its garrison and no buildings), `loseSettlement(col, why)` (removes it, the site is free again; emits `settlementLost`) |
| `sim/evolution.js` | `devOf(tier)`, `evoOpened(tier)` → `['env', …]`, `evoLater(tier)` (the chapter a later form comes in, or 0), `geneticsCut()`, `isMutation(tier, kind)`, `evoCost(tier, kind)` → `{ dna, full, mutation }` (the first variant opened costs `EVO_COST[tier][0]`, the second `[1]`, whichever kind; Genetics off; the mutation of the week × `MUTATION_DISCOUNT`, rounded up), `dnaWay()`, `canEvolve(tier, kind)` (refusals: the era with `lock: 'era'`, open already, the Nest not built, DNA short), `evolve(tier, kind)`, `mutationOfWeek()` (from `MUTATION_START_WEEK`, called by `startWeek`; sets `G.mutation`) → `{ week, tier, kind, u, base, adaptation, dna, full }` or null |
| `sim/hunters.js` | `activeHunters()` (roaming: active, not guarding), `hunterTargets()` (settlements and owned sources; never the capital), `hunterPlan(n)` → `{ target: { kind: 'colony' \| 'source', id, x, y }, steps: [{x,y}…] (≤ HUNTER_STEPS), dist }` or null (breadth-first in `DIRS8` order within `HUNTER_RANGE`: always the same), `hunterRaid(n, col)` (the silent battle with the garrison), `moveHunters()` (each night from `endDay`; plans made before any hunter moves) → the list of what happened, `pendingHunterAttack()` → `{ n, l }` or null |
| `sim/blueprints.js` | Blueprints, their assembly and the artifact molecules (§ Blueprints below): `formulaAtoms(f)`, `bpLayout(id)`, `asmSlotCount(id)`, `asmEmpty(id)`, `asmSolve(id)`, `placeCheck(id, i, piece, mode)`, `asmState(id, placed, mode)`, `asmFill(id, placed, piece, mode)`, `asmCycle(id, i, current)`, `canAssemble(id)` / `assemble(id, placed, leader)`, `bpReady()`, `bpWhere(id)`, `grantMolecule(id)`, `artifactCount(id)`, `canEquip(l, id)` / `equip(l, id)` / `unequip(l, id)`, `leaderBonus(l, stat)`, `leaderStat(l, stat)` |
| `sim/hex.js` | the battle field's grid (pointy-top, odd rows shifted right): `hexIdx(c, r)`, `hexOf(i)`, `hexIn`, `hexStep(c, r, d)`, `hexAround`, `hexDist(a, b)`, `hexDirTo`, `hexCentre(c, r)` and `hexFieldSize()` in hex radii |
| `sim/battle.js` | § Battle below. The game: `canFight(leader, neutral)`, `startBattle(leader, neutral)`, `act(action)`, `autoTurn()`, `quickResolve()`, `endBattle()`, `battleEstimate(leader, neutral)`, `fleesFrom(neutral, leader)`, `letFlee(neutral)`. A battle object: `makeBattle(o)`, `bAct(B, action)`, `bAuto(B)`, `bRun(B)`, `reachOf(B, s)`, `attackHexes`, `canShoot`, `upcoming(B, n)`, `neutralGroups` |
| `sim/combat.js` | `leaderBattle(l)` (the Leader's battle numbers: `leaderStat` + skills; body, first-round acid and speed, revive, instinct Sugar from `leaderBonus`), `battleStack(…)`, `speedOf(B, s)`, `hitMults(B, a, t, opts)` → `[{ k, why, x }]`, `damage(B, a, t, opts)` → `{ min, max, kills: [a, b], mult }` (opts: `shot`, `acid`, `n`, `flat`), `rollDamage`, `applyDamage`, `healStack`, `strikeForecast(B, a, t, opts)` → `{ dmg, ret }`, `stackAt`, `stackById`, `canRetaliate`, `bRand(B)` (the battle's own seeded randomness) |
| `sim/battleai.js` | `chooseAction(B, s)` → an action (the rules in [battle.md](battle.md)), `strikeWorth(B, s, t)` |
| `sim/instincts.js` | `instinctsOf(B)` → `[{ id, ins, open }]`, `instinctCost(B, id)`, `instinctTargets(B, id)`, `canInstinct(B, id)` (refusals: the level, one a round, Sugar short with the Algae Garden as the way out, no target), `useInstinct(B, id, target, to)` (pays `G.stock.sugar`) |
| `sim/chapter.js` | `threatOf(biome)`, `catastrophe()`, `result()` → `{ biomes, K, stars, list }` |
| `sim/atlas.js` | `open(cardId)` (emits `atlas`) |
| `sim/save.js` | `Save.save()` (after every day), `Save.load()` → true if a game was loaded, `Save.has()`, `Save.clear()`, `Save.checkpoint(kind)` (on `weekStart`), `Save.checkpointOf(kind)` |
| `sim/cheats.js` | `Cheats.*` (the table in [tech.md](tech.md)); marks `G.cheated`; each returns the banner text (a string or `{ text, params }`) |
| `art/*.js` | `Art.atomBall(atom, ctx, x, y, r)`, `Art.molecule(id, ctx, cx, cy, size, opts)` (a ball model of a molecule, blocks joined), `Art.ballModel(model, ctx, cx, cy, size)`, `Art.bond(ctx, x1, y1, x2, y2, order, width, color, gap)`, `Art.object(obj, ctx, x, y, s)`, `Art.colony(col, ctx, x, y, s, color)`, `Art.unit(unitId, ctx, x, y, s, opts)`, `Art.leader(kingdom, ctx, x, y, s, { wave })` — canvas pictures for the map and the cards |
| `render/camera.js` | `Camera.toScreen(tx,ty)`, `toTile(sx,sy)`, `pan(dx,dy)`, `zoomAt(f,sx,sy)`, `centerOn(tx,ty,glide)`, `inView`, `update(now)` |
| `render/adventure.js` | `Render.init(canvas)`, `resize()`, `dirty()`, `reset()` (a new game), `release()` / `restore()` (caches on hide), `step(leader, fx, fy)` (animates a step from fx, fy), `stepping()`, `tapRing(x,y)`, `invalidatePath()`, `Render.onFrame = fn`, `Render.scene = { draw(ctx, w, h, now) }` (while set, the canvas draws it instead of the map: the battle) |
| `render/battle.js` | `BattleRender.layout(w, h)` → `{ R, ox, oy, panel }`, `centre(c, r)` (page px), `hexAtPoint(x, y)`, `show(B, uiState)`, `hide()`, `busy()` (animations queued), `skip()`, `PH_COLOR`; animates `battleMove`, `battleHit`, `battleNote`, `battleInstinct` |
| `game.js` | `Play.start()`, `newGame(kingdom, difficulty)`, `continueGame()`, `toStart()`, `goTo(x,y)` (plan or walk the plan), `tap` (a path through a biome the army cannot live in shows a warning toast with the way out), `longPress`, `endDay()` (then a hunter's forced battle), `nextLeaderBtn()`, `key(e)`, `showTile(x, y)` (the camera and the tap ring: where a toast leads), `hunterAttack()` (opens the forced battle if one waits) |

## Blueprints and artifact molecules (`sim/blueprints.js`)

- **Layout.** `bpLayout(id)` → `{ slots, lines, ext, box, need, pieces }`, cached. A slot (a place of the assembly screen) is `{ kind: 'atom' | 'h' | 'block', piece, x, y, r, bonds, … }` in bond lengths: a heavy atom of an open model or block, a hydrogen, or a whole block. `bonds` counts the bonds inside the model, the links between blocks and the free chain bonds — what the Advanced mode shows. At most `ASM_MAX_SLOTS` (16) atom and block places; hydrogens are small places filled in one tap. `pieces` is the tray: blocks first, then C N O P S H, each with how many places it fills.
- **Placement.** A list with one piece per slot (`'C'`, `'H'`, a block id or null). `placeCheck(id, i, piece, mode)` → `{ ok }` or a refusal: another kind of piece (`kind: true`, not a target), a block of another shape, an atom of the wrong colour (Basic) or with the wrong number of bonds (Advanced). Both modes give the same answer: data-check keeps the valences of one molecule's atoms distinct. A wrong piece may stay in a place (the screen rings it red); `asmState(id, placed, mode)` → `{ total, filled, correct, wrong: [i], atoms, left, need, done }`. `asmFill` (a second tap on a tray piece) → the places it fills; in the Advanced mode only H and blocks fill at once. `asmCycle` (a tap on a place with nothing picked) → the next piece of its kind, then empty.
- **Assembling.** `canAssemble(id)` → `{ ok, cost }` or a refusal: not found (`lock: 'find'`, `way` = `bpWhere(id)`), a building molecule assembled already (`done: true`, go to the building), every Leader already has this artifact (`done: true`), atoms short (`missing`, `way` = `wayToAtom`). `assemble(id, placed, leader)` refuses an unfinished placement, pays `MOLECULES[id].cost`, adds `G.bp.assembled`, and puts an artifact on `leader` when `canEquip` allows, else in `G.bp.store`; emits `assembled {mol, leader, to}`. `bpWhere(id)` tells where an unfound blueprint lies — the biome only while its tile is unseen, never the tile. `grantMolecule(id)` (Shift+Y) gives it for free.
- **Artifacts on a Leader.** `l.mol` holds up to `MOLECULE_SLOTS` (4) molecule ids, never two of the same. `canEquip(l, id)` / `equip(l, id)` take one from `G.bp.store` (anywhere on the map), `unequip(l, id)` puts it back; emit `equipped` / `unequipped`. Vitamin A reveals the farther sight at once.
- **Bonuses (read by the battle through `leaderBattle`).** `leaderBonus(l, stat)` sums the `bonus[stat]` of the molecules a Leader carries: numbers `att`, `def`, `ins`, `sight`, `firstRoundSpeed`, `instinctSugar` (negative: instincts cost less), `revive` (share of the dead back after a win) → 0 when none; flags `body` (`'alkaline'`) and `firstRoundAcid` (`true`) → null when none. `leaderStat(l, 'att')` = `l.att` + the bonus. `leaderSight(l)` already adds `sight`. The battle reads these and never `MOLECULES[…].bonus` directly.

## Battle (`sim/battle.js`, `sim/combat.js`, `sim/instincts.js`, `sim/battleai.js`)

- **The battle object** `B` (= `G.battle` while a battle of the game goes on; JSON, saved after every action): `{ v, rng, seed, round, turn, x, y, biome, cond, food, lead, leader, neutral, boss, stacks, obstacles: [hex…], queue, waitQ, active, insRound, insUsed, silt, auto, over: null | { won, retreat, stall }, learned: { ph, food }, silent }`. A battle stack: `{ id: 'p0' | 'n2', side: 'p' | 'n', src, u, v, n, n0, hurt, c, r, hp, att, def, dmg, speed, shots, body, link, tier, traits, notol, price, retal, acted, waited, defend, shield, cyst }`. Hexes are indices `r * BATTLE_W + c`.
- **Randomness** comes only from `B.rng` (`bRand(B)`), never `Rng` or `Math.random`: the same seed gives the same battle, so the auto battle and the quick battle agree, and the estimate (`battleEstimate`: `ESTIMATE_RUNS` copies with `silent: true` and fixed seeds) never changes the game's randomness. Nothing in `B` reads `G` after `makeBattle`, except instincts paying Sugar.
- **Actions** (`act(a)` in the game, `bAct(B, a)` on any object): `{ t: 'move', to }`, `{ t: 'attack', target, from }`, `{ t: 'shoot', target }`, `{ t: 'lunge', target }`, `{ t: 'wait' }`, `{ t: 'defend' }`, `{ t: 'retreat' }`, `{ t: 'instinct', id, target, to }` (an instinct does not end the turn). Each returns `{ ok }` or a refusal; `act` applies `endBattle()` when the battle is over and returns it in `r.result`.
- **The Leader** enters a battle only through `leaderBattle(l)` (`leaderStat`, `leaderBonus`, skills). The food chain counts from week 2 (`B.food`).
- **The result** (`endBattle()` → `res`, also `G.lastBattle`): `{ won, retreat, stall, leader, neutral, unit, losses: { p: [{ u, n }], n }, exp, level, snow, revived, learned, rounds, instincts, boss, x, y }`. A win: the survivors (and the revived) stay in the army, experience, Marine Snow on the tile (an object `snow`), the neutral removed. A defeat or a retreat: the army is gone, the Leader stands on the capital, the neutral keeps its survivors.

## Events (`GameEvents.emit(type, data)`)

`moved {leader, from, jump}`, `revealed {tiles}`, `visited {leader, obj, res}`, `captured {obj, leader}`, `blueprint {mol, leader}`, `levelUp {leader, stat}`, `uiOpen {name}`, `uiClose {}`, `battleStart {battle}`, `battleTurn {id}`, `battleMove {id, from, path, jump}`, `battleHit {a, t, dmg, kills, before, kind, mult}`, `battleNote {id, what, n}`, `battleInstinct {id, by, target}`, `battleEnd {result, won, losses}`, `battleCheat {result}` (Shift+V), `fled {neutral}`, `skill {leader, skill, level}`, `dayEnd {day}`, `weekStart {week, mutation, breath}`, `built {colony, key, level}`, `hired {colony, unit, n, to}`, `transferred {colony, leader, dir, stack}`, `traded {colony, give, get, n}`, `leaderHired {colony, leader}`, `assembled {mol, leader, to}` (`to`: 'leader' \| 'store' \| null), `equipped {leader, mol}`, `unequipped {leader, mol}`, `evolved {tier, kind, unit, mutation}`, `settled {colony, leader}`, `settlementLost {colony, why}`, `hunterMoved {neutral}`, `sourceLost {obj, neutral}`, `hunterRaid {neutral, unit, colony, biome, x, y, won, losses, lost}`, `hunterAttack {neutral, leader}`, `catastrophe {}`, `chapterEnd {result}`, `atlas {card}`, `hint {id}`, `refused {why, params}`. The UI listens; with no listeners the sim runs silent.

## Screen and windows (`ui/`)

- The map is one full-screen canvas (`#map`), sized to the window with the device pixel ratio capped at 2 (`MAX_DPR`). It is redrawn only when `Render.dirty()` is called (a move, a pan, an animation frame); at rest no frames are drawn.
- Over it, DOM: `#hud` (top bar: day and countdown, the survival counter, atoms and molecules, planet O₂), `#tools` (bottom-right buttons: End day, Next Leader, the Blueprint Book (a dot when a blueprint can be assembled), Atlas, Threat map, Menu), `#win` (the one open window), `#pop` (a queued small card: an atlas card, a hint), `#toast`.
- **One window at a time** (`ui/windows.js`): `UI.open(name, data)` closes the open window first (the window's `.body` scrolls inside the panel, the close button stays; `UI.refresh()` keeps the scroll, a new `open` starts at the top); `UI.queue(popup)` waits until no window is open. A window has its decision at the top ([docs/game-ui.md](../../docs/game-ui.md)). A view is `UI.views[name] = (data) => ({ html, actions, cls, onClose })` (`onClose` runs when the window is closed, not when another window replaces it); a `[data-act]` button calls `actions[act](button)`. Also `UI.close()`, `UI.closeAll(keepQueue)`, `UI.isOpen()`, `UI.refresh()`, `UI.toast(text, tone, onTap)` (with `onTap` the toast is a button with an arrow that leads to the place it talks about), `UI.hold(on)` (while a battle is on, toasts and queued pop-ups wait; `UI.hold(false)` after the result shows them), `UI.pressDefault()` (Space/Enter; with no `[data-default]` button it goes back). `UI.back()` (the close button and Escape): a window opened with `data.back = { name, data }` returns there (the Blueprint Book opened from the Leader card, the assembly screen opened from the colony's best action), else closes. A queued pop-up may carry `btns` (more buttons beside OK) and `actions`; the pop-up hides before its action runs.
- Files: `ui/text.js` (`Txt.*`: formulas with subscripts, atom balls, conditions, names of units, biomes, molecules, buildings; `Txt.why(r)`, `Txt.reaction(proc)` by the science mode), `ui/windows.js`, `ui/hud.js` (`HUD.update()`, `HUD.show(on)`, `HUD.molMatters(k)`; a tap on a molecule opens `molecule`, on O₂ opens `air`), `ui/cards.js` (views `object`, `neutral`, `biome`, `leader` (with its molecule slots), `threat`, `stock`, `air`, `menu` with the science mode and the Blueprint Book), `ui/blueprints.js` (the view `book` (`{ back }`): ready, short of atoms, assembled, not found yet; `BlueprintUI.leaderTop/leaderMolecules/leaderActions` for the Leader card), `ui/assembly.js` (the view `blueprint`, alias `assemble`, `{ mol, back }`: the assembly screen; `Assembly.state`, `set(id, placed)`, `put(i, piece)`, `tapPiece(piece)`, `tapPlace(i)`, `reset(id)`, `at(i)` → the page point of a place), `ui/colony.js` (views `colony` (alias `capital`; `{ col }`, the capital by default) and `molecule` (`{ k }`); `ColonyUI.go(go)` follows a refusal's way out: a tile → the camera and a planned path, a building → the row flashes, a blueprint → the assembly screen, a Leader → its card, the book → the Blueprint Book, `evolve` → the evolution panel, `colony` → a settlement's window, `survival` → the survival list; `ColonyUI.goBtn(go, label)`; a settlement's window is the same view with its own top line (will it live through the catastrophe), garrison, buildings and Nests 1–2), `ui/evolution.js` (views `evolve` (`{ tier, back }`: both variants side by side, what each changes, the price and the comparison table) and `survival` (the HUD counter: each settlement through the catastrophe, the biomes that stay); `EvoUI.weekPopup(out)` — the week's pop-up from week 2: the mutation of the week, the hunters, the neutrals), `ui/start.js` (`Start.show()`, `hide()`, `visible()`, `pressDefault()`; the view `confirmNew`).
- The battle draws on the same canvas (`render/battle.js` through `Render.scene`) while `G.battle` is set, with its side panel `#battle` (`ui/battle.js`, `BattleUI`: `begin(neutral, quick)`, `resume()`, `leave()`, `tap`, `key`, `onFrame`, `refresh()`; for the shots `previewAttack(id)`, `instinct(id)`). The HUD hides; the map's taps, keys, pan and End day are blocked. Views: `fight` (`{ n, forced }`: the confirm card; `forced`: a hunter attacks, only Fight and Quick battle, closing it starts the battle), `battleResult` (`{ res, quick }`; closing it goes back to the map and opens `skill` when a level waits), `skill` (`{ l, back }`).
- Phone first: designed and checked at 873 × 393 (Poco X3 Pro, landscape); every hit area ≥ 40 px; panels never cover each other's buttons. Desktop works with the mouse and the keys in [tech.md](tech.md).

## Testing hooks

- `?cheats` turns on the Shift-key cheats; `Cheats.*` works from the console always.
- `tools/sim-load.js` — `const ctx = require('./sim-load')(); ctx.run("newGame({ kingdom: 'sea', difficulty: 'hard', seed: 1 }); G.stock")` loads the sim in Node for the checks and the bot.
- `tools/data-check.js` (`--list` prints the missing Russian entries; also every English refusal text in `sim/`; the assembly layouts: valences add up, places match the formula, at most 16 places, distinct valences), `tools/map-check.js` (prints the maps as ASCII; `--quiet`), `tools/economy-check.js` (42 days of the capital on each difficulty, per week; `--quiet`, `--lime`), `tools/blueprint-check.js` (every blueprint assembled in both modes through the screen's own functions, every wrong piece refused with a Russian text, paying, artifacts and bonuses).
- `tools/battle-check.js` (`--n N` random battles, `--quiet`, `--md` writes `docs/balance.md`): the rules, auto = quick with save and load mid-battle, instincts, the end, the chapter-1 guard table and the way to the DNA blueprint.
- `tools/evolution-check.js` (`--seeds N`, `--log`, `--debug`, `--quiet`): evolving (prices, refusals, the Nest's forms, Genetics, the mutation of the week), who can live where (travel cost, settling and its refusals, the survival counter), the hunters (the same game gives the same moves, the drawn plan is the night's move, a source taken and guarded, raids won and lost, a forced battle only on the hunter's way) and a careful scripted player on Medium for both kingdoms (weeks 1–6: never loses a battle to a hunter, holds a settlement at the end).
- `tools/shots.js` — a `tools/cdp.js` steps file: phone 873 × 393, English and Russian, a screenshot of each screen; `SHOTS=name,…` to pick. The assembly screen is driven by `Assembly.set / put / tapPiece / tapPlace` and one real touch drag (`Assembly.at(i)` gives the place's point).
- Recipes for putting the game into a state go into [tech.md](tech.md) › Recipes as they appear.
