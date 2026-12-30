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

## Events (`GameEvents.emit`)
moved, seen, picked, visited, captured, fight, fightDone, levelUp, built, hired, dayEnd, weekStart, planNews, linkDone, quest, won, lost. Battle events come as the array returned by `Battle.act` (`moved, struck, shot, answered, marked, fell, cast, effect, spirit, roundStart, done`).

## The map format (`data/maps/mN.js`)
`MISSIONS.m1 = { id, name, w, h, seed, sky:[7 phases], brief, base, strokes:[…], things:[…], start:{…}, regent:{…}, script:[…] }`. The ground is **painted with strokes**, not typed as tiles: `{ k:'blob', t:'wood', at:[x,y], r:[rx,ry], rough:0.3 }`, `{ k:'line', t:'mountain', pts:[[x,y]…], w:3 }`, `{ k:'road', pts }`, `{ k:'river', pts, w }`. `MapBuild` turns them into tiles (logic) and keeps the curves (picture), so shapes are natural and both agree.

## Tests
- **Everything heavy goes through `node starglass/tools/t.js <script> [args]`**: it ties itself and its children to 4 logical CPUs (mask F0) at low priority and starts Chrome muted. No other way to run a test, a bot or a browser.
- `node starglass/tools/t.js tools/cdp.js <steps.js> <outdir> --port <yours>`: one browser at a time (it has a lock).
- `node starglass/tools/t.js starglass/tools/check.js`: all checks (`tools/checks/*.js`, each exports `{ name, run }` and throws on a failure).
