# Code

Plain scripts, globals, no modules, no build. `index.html` lists the files in order: `data/icons`, `core/icons`, `constants.js`, `data/`, `core/`, `sim/`, `art/`, `render/`, `ui/`, `game.js`. `sim/` has no DOM, no sound, no drawing. Every file starts with a comment: what it is, who uses it. Split a file at about 800 lines.

`tools/sim-load.js` reads the order from `index.html` and loads `constants.js`, `data/`, the DOM-free core and `sim/` in Node: a new file is added to `index.html` only.

## State: one global `G` (JSON-safe, this is the save)
```js
G = { v, mission, difficulty, seed, rng, day,            // day from 1; week = ceil(day / 7)
  map: { w, h, layers: 1|2 },                            // the ground is rebuilt from the mission, not saved
  changes: [],                                           // links and scripts applied to the map, in order
  sides: { you: Side, regent: Side },                    // Side = { stock:{gold,timber,stone,glass,copper,stardust,frostsalt}, seen: packed fog }
  heroes: [Hero], castles: [Castle], objects: { id: Obj },
  quests: {}, plans: [], news: [], cheated, over: null|'won'|'lost' }
Hero   = { id, who, side, x, y, l, oil, oilMax, level, xp, drill, cover, focus, breath, glow, skills:{id:1..3}, spells:[], gear:{slot:id}, bag:[], army:[ARMY_SLOTS × Stack|null], path }
Stack  = { u: unitId, n }
Castle = { id, name, side, x, y, l, built:{id:true}, builtToday, pool:{unitId:n}, garrison:[ARMY_SLOTS], guest: heroId|null }
Obj    = { id, t: type, x, y, l, owner?, guard?: [Stack], taken?, … }
Unit   = UNITS[id] = { id, name, people, tier, up?: id, att, def, min, max, hp, speed, shots?, fly?, wide?, growth, cost:{gold,…}, abilities:[id] }
```
(x, y) is the tile where a hero stands to use the thing; `l` = 0 above, 1 the Underside. Large objects have a footprint in `data/objects.js` (`block`: tiles relative to the entry).

## Module APIs (contracts between sessions; change one only together with this file)
```js
MapBuild.build(missionId) → { w, h, layers:[{ t:Uint8Array terrain, road:Uint8Array, pass:Uint8Array, h:Float32Array height }], strokes }   // pure, seeded
World.load(missionId), World.terrain(x,y,l), World.passable(x,y,l,hero), World.objectAt(x,y,l), World.guardNear(x,y,l)
Path.find(hero, x, y) → { steps:[{x,y,cost,day}], cost, days, ends:'free'|'visit'|'fight' } | null
Turn.newGame({ mission, difficulty, seed }), Turn.endDay(), Turn.endDaySteps()    // a generator with the Regent's day in slices
Heroes.move(hero, steps) · visit(hero, obj, choice) · gainXp · pickLevel(hero, { ability, skill }) · power(army) → number
Castles.canBuild(c, id) → { ok, why, params, go } · build(c, id) · canHire · hire(c, unitId, n, to) · swap
Battle.create({ att:{hero,army,side}, def:{hero,army,side,castle?}, terrain, phase, seed }) → B      // plain object, own rng
Battle.active(B) → stack · actions(B) → legal actions · forecast(B, action) → { min,max,fallMin,fallMax,answer } · act(B, action) → [events]
Battle.done(B) → null | { winner:'att'|'def', left:{att,def}, lost:{att,def} } · auto(B) → result · BattleAI.choose(B) → action
Battle.estimate(attArmy, defArmy, ctx) → { word:'easy'|'fair'|'hard'|'hopeless', lossShare }
Regent.day() · Regent.plans() · Sky.phase(day) · Links.apply(id)
Save.write(slot) · Save.read(slot) · Save.list()
```
Battle action = `{ t:'move'|'strike'|'shoot'|'wait'|'defend'|'ability'|'spell', to:{q,r}, target, from:{q,r}, id }`. Refusals everywhere are `{ ok:false, why:'English text with {params}', params, go }`.

Rendering: `MapView` (camera, input to tiles, draw), `Ground` (chunks), `Things` (objects by y), `Fog`; `BattleView.open(B, onDone)`; `Art.unit(ctx, id, { pose, t, size, facing, side })`; `Art.object(ctx, type, { size, t, owner, variant })`; `UI.open(screen, args)`, one window at a time.

### The adventure as built (session 1c)
- **Files:** `sim/army.js` (sums over stacks, `Army.unitOf(side, tier, up)`), `world.js`, `fog.js`, `path.js`, `heroes.js`, `fights.js` (map ↔ battle), `visits.js` (what a thing does), `castles.js`, `economy.js`, `sky.js`, `turn.js`, `regent.js`, `save.js`; data in `resources.js`, `buildings.js`, `heroes.js` (`HERO_ABILITIES`, `CLASSES`, `HEROES`, `CAPTAINS`, `SKILLS`), `artifacts.js`, `objectrules.js` (`OBJECT_RULES`, `OBJECT_ALIAS`, chests, start stocks and castles).
- **The walk:** `Path.find` → `Heroes.move(hero, way.steps)` → `{ moved, end, … }`, end = `free | oil | seen {hero} | meet {hero} | visit {thing, visit} | fight {fight} | blocked`. `way.stop` = the guard who stands in the only way: the way then leads up to him. Only seen ground is walked; a hero out of sight on the way is not given away.
- **A visit** gives `{ ok, say, params, got }`, or `{ ok, ask:{ text, params, options:[{id,name,params}], hire? } }`: call `Heroes.visit(hero, thing, choice)` again (`'gold'|'xp'`, an ability, `{ n }` for a dwelling).
- **A fight:** `move` returns `F = Fights.setup(…)` and changes nothing: `F.say` is the forecast, `F.talk` = null or `{ t:'join', price, room } | { t:'leave' }` → `Fights.accept(hero, guard)`. At once: `Fights.run(F)`. By hand: `B = Fights.begin(F)` … `Fights.finish(F, Battle.done(B))`. `Fights.look(hero, guard)` → `{ word, lo, hi, exact }`.
- **Castles** give the creatures of the side that holds them (`SIDE_PEOPLE`); `pool` is keyed by the plain creature, the upgraded one is hired from the same pool. After a capture the buildings stay, the pools are empty until the next week. Homes: `home1…7`, upgrades `home1b…7b`. Also `upgrade(c, army, i)`, `swap(from, i, to, j, n, hero)`, `hireHero`, `turnDial(c, ±1)`, `bless(c, id)`.
- **Levels:** `hero.offers` = open levels, oldest first `{ level, abilities:[2], skills:[3], rerolls }`; `Heroes.pickLevel`, `Heroes.reroll`.
- **End of a day:** drive `Turn.endDaySteps()`; when it yields `{ t:'fight', fight }`, answer with `it.next(result)` after a battle by hand, or `it.next()` for a quick one.
- **More state in G:** `tavern { offer, out }`, `regent { memory, seen, castles, out }`, `bless`, `dial`, `stats`, `homeless`, `missing` (creatures a map names that `UNITS` does not have; the first of the Regency stands in). `Fog.pack()` before reading `sides[…].seen`.
- **The Regent** sees by `Fog` only; castles are on everybody's chart. Plans `{ id, hero, kind, target, day, due, known }`, kind = `guard | collect | retake | hunt | besiege | scout`; `Regent.reveal()` tells the next one, `Regent.plans()` lists the known ones with `text` and `params`.

## Events (`GameEvents.emit`)
moved, seen, picked, visited, captured, fight, fightDone, levelUp, built, hired, dayEnd, weekStart, planNews, linkDone, quest, won, lost. Battle events come as the array returned by `Battle.act` (`moved, struck, shot, answered, marked, fell, cast, effect, spirit, roundStart, done`).

## The map format (`data/maps/mN.js`)
`MISSIONS.m1 = { id, name, w, h, seed, sky:[7 phases], brief, base, strokes:[…], things:[…], start:{…}, regent:{…}, script:[…] }`. The ground is **painted with strokes**, not typed as tiles: `{ k:'blob', t:'wood', at:[x,y], r:[rx,ry], rough:0.3 }`, `{ k:'line', t:'mountain', pts:[[x,y]…], w:3 }`, `{ k:'road', pts }`, `{ k:'river', pts, w }`. `things`: `{ id, t, x, y, l?, owner? }` and by type `res`, `n`, `unit`, `spell`, `artifact`, `size` (chest 0–2), `text`, `give` / `offers` (workshop), `keeper: 'rams'` (tower), `guard: [{ u, n }]`, and for a castle `name`, `built`, `garrison: [[tier | unit, n]]`. `start: { hero, x, y, army?, level?, stock? }`, `regent: { captains:[{ who, x, y, army?, level? }], max?, stock? }`, `par: [days for 3 lamps, for 2]`, `heroes` = the most heroes. What is not given comes from `data/objectrules.js`. A hero never starts inside a castle's footprint. `MapBuild` turns them into tiles (logic) and keeps the curves (picture), so shapes are natural and both agree.

## Tests
- **Everything heavy goes through `node starglass/tools/t.js <script> [args]`**: it ties itself and its children to 4 logical CPUs (mask F0) at low priority and starts Chrome muted. No other way to run a test, a bot or a browser.
- `node starglass/tools/t.js tools/cdp.js <steps.js> <outdir> --port <yours>`: one browser at a time (it has a lock).
- `node starglass/tools/t.js starglass/tools/check.js`: all checks (`tools/checks/*.js`, each exports `{ name, run }` and throws on a failure). Of the adventure: `rules`, `path`, `save`, `regent`; they run on `tools/testworld.js` (mission `t1`), whose stand-ins step back when the real ground, creatures or battle are loaded.
- `node starglass/tools/t.js starglass/tools/bot.js [--quick] [--mission m1] [--seeds n] [--days n] [--rows]`: the careful and the careless player (`tools/botplayer.js`), a table of wins, days and losses.
