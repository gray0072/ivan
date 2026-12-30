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
Stack  = { u: unitId, n, vet?: true }                    // vet: a veteran stack of the Regent, +15 % health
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
Battle.create({ att:{hero,army,side,mods?,siege?}, def:{hero,army,side,mods?,castle?}, terrain, phase, seed }) → B      // plain object, own rng; see "Battle as built"
Battle.active(B) → stack · actions(B) → legal actions · check(B, action) → { ok, why, params } · forecast(B, action) → { min,max,fallMin,fallMax,mods,answer } · act(B, action) → [events]
Battle.done(B) → null | { winner:'att'|'def', left:{att,def}, lost:{att,def}, fled, why, rounds, glow:{att,def} } · auto(B) → result · BattleAI.choose(B) → action
Battle.estimate(attArmy, defArmy, { attHero, defHero, castle }) → { word:'easy'|'fair'|'hard'|'hopeless', ratio, lossShare } · Battle.strength(army, hero, castle) → gold
Regent.day() · Regent.plans() · Orders.morning() · Sky.phase(day) · Links.apply(id)
Save.write(slot) · Save.read(slot) · Save.list()
```
Battle action = `{ t:'move'|'strike'|'shoot'|'wait'|'defend'|'ability'|'spell'|'retreat'|'deploy'|'ready', to:{q,r}, target, from:{q,r}, id, mode }`. Refusals everywhere are `{ ok:false, why:'English text with {params}', params, go }`.

Rendering: `MapView` (camera, input to tiles, draw), `Ground` (chunks), `Things` (objects by y), `FogView` (the picture of the fog; the name `Fog` is free for `sim/fog.js`); `BattleView.open(B, onDone, { undo })`; `Art.unit(ctx, id, { pose, t, size, facing, side })`; `Art.object(ctx, type, { size, t, owner, variant, style, res, people, lit })`; `Art.hero(ctx, who, { size, t, side, facing, walk })`. `Art` is one shared object: declare it in every art file as `var Art = typeof Art === 'object' && Art ? Art : {};`, never with `const`. `UI.open(screen, args)`, one window at a time.

### The adventure as built (session 1c)
- **Files:** `sim/army.js` (sums over stacks, `Army.unitOf(side, tier, up)`), `world.js`, `fog.js`, `path.js`, `heroes.js`, `fights.js` (map ↔ battle), `visits.js` (what a thing does), `castles.js`, `economy.js`, `sky.js`, `turn.js`, `regent.js`, `orders.js` (orders of a mission to the Regent), `save.js`; data in `resources.js`, `buildings.js`, `heroes.js` (`HERO_ABILITIES`, `CLASSES`, `HEROES`, `CAPTAINS`, `SKILLS`), `artifacts.js`, `objectrules.js` (`OBJECT_RULES`, `OBJECT_ALIAS`, chests, start stocks and castles).
- **The walk:** `Path.find` → `Heroes.move(hero, way.steps)` → `{ moved, end, … }`, end = `free | oil | seen {hero} | meet {hero} | visit {thing, visit} | fight {fight} | blocked`. `way.stop` = the guard who stands in the only way: the way then leads up to him. Only seen ground is walked; a hero out of sight on the way is not given away.
- **A visit** gives `{ ok, say, params, got }`, or `{ ok, ask:{ text, params, options:[{id,name,params}], hire? } }`: call `Heroes.visit(hero, thing, choice)` again (`'gold'|'xp'`, an ability, `{ n }` for a dwelling).
- **A fight:** `move` returns `F = Fights.setup(…)` and changes nothing: `F.say` is the forecast, `F.talk` = null or `{ t:'join', price, room } | { t:'leave' }` → `Fights.accept(hero, guard)`. At once: `Fights.run(F)`. By hand: `B = Fights.begin(F)` … `Fights.finish(F, Battle.done(B))`. `Fights.look(hero, guard)` → `{ word, lo, hi, exact }`.
- **Castles** give the creatures of the side that holds them (`SIDE_PEOPLE`); `pool` is keyed by the plain creature, the upgraded one is hired from the same pool. After a capture the buildings stay, the pools are empty until the next week. Homes: `home1…7`, upgrades `home1b…7b`. Also `upgrade(c, army, i)`, `swap(from, i, to, j, n, hero)`, `hireHero`, `turnDial(c, ±1)`, `bless(c, id)`.
- **Levels:** `hero.offers` = open levels, oldest first `{ level, abilities:[2], skills:[3], rerolls }`; `Heroes.pickLevel`, `Heroes.reroll`.
- **End of a day:** drive `Turn.endDaySteps()`; when it yields `{ t:'fight', fight }`, answer with `it.next(result)` after a battle by hand, or `it.next()` for a quick one.
- **More state in G:** `tavern { offer, out }`, `regent { memory, seen, castles, out }`, `bless`, `dial`, `stats`, `homeless`, `missing` (creatures a map names that `UNITS` does not have; the first of the Regency stands in). `Fog.pack()` before reading `sides[…].seen`.
- **The Regent** sees by `Fog` only; castles are on everybody's chart. Plans `{ id, hero, kind, target, day, due, known }`, kind = `guard | collect | retake | hunt | besiege | scout`; `Regent.reveal()` tells the next one, `Regent.plans()` lists the known ones with `text` and `params`. A part of **all** his troops stays in the castle (`Regent.keep`, `REGENT_HOME`); creatures that wait for their pay come before a second captain (`REGENT_UNPAID`); before his first attack day he wants nothing within `REGENT_DISTANCE` tiles of a castle of the player.

- **Orders** (`sim/orders.js`): `MISSIONS[…].script` = entries `{ id, t: 'raid', levels?, tell, notice, until, target, army, fee, hire?, passes?, chart? }`, the fields are explained at the top of the file. A plan with `order` (kind `raid`, then `home`) is led by `Orders.captain` instead of `Regent.captain`; `G.orders[id] = { day, out }`, out = `told | held | fee | open | met | off | none`. A new kind of order = a method `Orders[t](entry)` → true when it is given. A fight of a raid has `F.raid`: `Fights.finish` then never changes the owner of the castle.
- **`hero.passes`** = ids of guards who let this hero by; `World.guardNear(x, y, l, hero)` and `Path` read it.
- **Ground of the day** (a river that bears only in an eclipse): MapBuild gives the built layer `daily: { tiles: [y * w + x …], cost(day) → oil of a step, 0 = closed }`. `World.costOn(x, y, l, day)` answers for any day; `World.cost`, `World.layer(l).cost`, `World.passable` and the walk always hold today's, by themselves (after a load too). `Path` searches on today's ground; when a tile will be closed on the day he would step on it, the way ends before it and carries `shut: { x, y, day }` (for the screens to say). A way that opens only later is not found today. A layer without `daily` costs nothing more. For the sky use `Sky.phase(day)` inside `cost`; a Sky Dial turned today changes only tomorrow, which `cost` then sees by itself.
- **Several castles of the Regent** are fine everywhere in `sim/regent.js` and `sim/orders.js` (each builds and hires from the one stock, `Regent.keep` shares the home troops among them, a raid starts from the castle its captain is at); `checks/regent.js` plays him with two and takes one away. Do not write `G.castles.find((c) => c.side === 'regent')`: go through all.
- **`Path.flood`** has no heap: tiles wait in buckets narrower than the cheapest step (needs every step to cost more than 0). About 7–11 ms on 128 × 128.
- **News** of a loss have the kind `'loss'`; the others `'regent'`.

### The screens as built (session 1d)
- **Files:** `ui/ui.js` (windows, queue, toasts, keys), `parts.js` (`UiParts` icons, prices, buttons, portraits; `UiGo` = the way out of a refusal; `UiTroops` = an army row with moving and splitting), `play.js` (`Play`: tap → way → walk → visit or fight; the Regent's day; the end), `hud.js`, `dialogs.js`, `fights.js` (`FightFlow`), `hero.js`, `castle.js` (`CastleAdvice` = the best next act, `CastleTabs`), `castlescene.js` (the picture), `start.js` (`Campaign`, `StartScreen`), `guide.js` (hints), `game.js` (keys, cheats).
- **A window:** `UI.def(name, { title(a), head(a), html(a), on: { act(data, a, el) }, cls, must, drawn, closed })`; `UI.open(name, args)` → Promise of what `UI.close(result)` gives. One at a time: a window opened from another suspends it; what the game wants to say goes through `UI.queue`, which waits while `UI.hold` or another window. After an act the window is drawn again unless the act returns `false`.
- **Buttons:** `data-do` = the act, `data-safe` = what Space, Enter and Esc press, `data-spend` = never pressed by a key. Use `UiParts.btn` (it sets them) and `UiParts.refusal(r)` for every `{ ok:false, why, params, go }`.
- **Names** of heroes go through `UiParts.name(h)`, params of the rules through `UiParts.trParams`: both are translated there, the save keeps English.
- **A quick battle** is fought on a copy; `Fights.finish` runs only after Continue, so "Lead it myself" (Easy, Medium) plays the untouched one.
- **The zoom** stops where the map no longer covers the screen (`Play.fit`). In the lower left corner of a map the small map steps up, so that nothing lies under it.
- **Campaign:** `Campaign.record(Turn.result())` keeps lamps and days of the missions won, never of a cheated run. A new mission needs its file, a place in `CAMPAIGN` and, if it differs from [28, 40], `par`.
- **Cheats:** Alt+1…0 mission, Alt+G stores, Alt+F fog, Alt+M oil, Alt+W win the mission (in a battle: the battle).
- **`Heroes.give(hero, artifact, to, slot)`** passes gear to a hero on a neighbouring tile (`slot` when it is worn).
- **`Things.look`** draws a guard as its strongest creature (`Art.unit`).
- **Tools:** `checks/ui-text.js` (every window's words in Node), `tools/ui-tour.js` (every screen by real taps at 1280 × 720 and 873 × 393: overlaps, cut text, targets under 40 px), `tools/ui-play.js` (mission 1 from the title to the win by clicks only; `PLAY=phone`, `TRACE=1`).

### The river, the wayside and the spells as built (session 2a)
- **Ground that hangs on the phase of the sky:** a stroke with a name (`is: 'river'`) and `MISSIONS[…].phases = { eclipse: { of: 'river', from: 'water', to: 'ice', oil: 1.5 } }`. MapBuild then gives a layer `phases[phase] = { t, pass, mat, oil, turned }`, `MapBuild.fineIn(L, phase)` the ground for the painter. `World.turn()` (after a load and each morning) sets today's costs and `World.build.phase`; `World.costOn(x, y, l, day)` and `World.costsOn(day, l)` answer for any day, `World.phased` says if the map has such ground. `daily` (session 1h) stays for ground that hangs on something else.
- **Ways over days:** on a phased map `Path.find` and `Path.flood` are answered by `sim/phasepath.js` (the hook is the end of that file). A way knows the ground and oil of each day, never sleeps on a tile that melts and may wait: a step with `wait: true`, `way.waits` = in how many days he goes on; `Heroes.move` then ends with `{ end: 'oil', wait: true }`. Such a way has no `shut`.
- **`Thaw`** (`sim/thaw.js`): `on(day)`, `until(day)`, `morning()` (who stands on water is carried to the nearer bank and has no oil that day, the army is whole), `warn(hero)` → null or `{ text, params }` for the evening window.
- **Places** (`sim/wayside.js`): `post`, `lodge` (`hero`, `need`: the hero joins after so many posts; `G.quests[id] = { n, need, done, told }`; he is not offered in a tavern), `village` (once a week an `ask`: `folk` or `gold`), `toll` (once a week gold for whoever comes first).
- **Spells:** `data/spells.js` (`most` = a cap, `map: true` = not in the book of a battle), rules in `sim/spells/`: `SpellRules[id] = { no, cast, tell, worth }`, explained at the top of `spells.js`; the AI casts by `worth`. A new spell = its data, a rule, `SpellFx`, an `EFFECT` line in `battleview.js`, a test in `battle-rules` (which fails without one). Marks in `stack.fx`: glacierShield, overwind, loosenBolts, mirrorWound, sleep; `B.sides[x].hush` = the last silent round. Events of the new ones: `effect` with `what` = the id, `asleep`, `mirrored` (with dmg).
- **Spells of the map:** `MapSpells.can(hero, id, at?)`, `cast(…)`, `cost`, `power`, `reach`, `list(hero)`; `captains()` for the Regent. Event `mapSpell { hero, spell }`.
- **The picture:** `Ground` keeps both kinds of a chunk the phase changes and crosses over with one mask in `FREEZE_MS`; `Ground.phase` = what is on the screen, `Ground.fading`. Pictures: `tools/river-demo.js`.

## Events (`GameEvents.emit`)
moved, seen, picked, visited, captured, fight, fightDone, levelUp, built, hired, dayEnd, weekStart, planNews, linkDone, quest, won, lost. Battle events come as the array returned by `Battle.act` (`moved, struck, shot, answered, marked, fell, cast, effect, spirit, roundStart, siege, turret, wait, done, refused`), each with its kind in `e`; `BattleView` sends every one it plays as the game event `battle` (for the sounds).

`picked` carries `res` (a pile's resource). Three more are for the screens to send (nothing in sim/ does): `toast { kind }`, `hisTurn {}`, `window { name }`.

## Sound and music as built (session 1g)
- **Files:** `core/instruments.js` (tone, noise, glass, bell, comb, bow, pad, pluck, wood, tick, drum, wind: every envelope starts and ends at 0), `core/effects.js` (`EFFECTS[id] = { size, gain, wet, make }`), `core/music.js` (`MOODS`, `Music.begin / phrase`: pure, seeded, own dice, never `G.rng`), `core/audio.js` (`AudioEngine`: the graph, unlocking, the scheduler, `offline`), `ui/sounds.js` (`Sounds`: the only place that plays anything; `UNIT_SOUND` = what a creature is made of). Numbers in `constants.js` › sound and music.
- **It wires itself:** it listens to `GameEvents` and watches the page: `body.playing` = a mission is on the screen, `#battle` not hidden = a battle, `#screens .win[data-name="castle"]` = the castle. Those three names are a contract. Any `<button>` click without a sound of its own gives a soft knock, one with `aria-disabled="true"` the refusal.
- **Lines in the screens (added by 1d):**
  1. in `UI.toast(text, cls)`: `GameEvents.emit('toast', { kind: cls });` (`'no'` = the refusal);
  2. in `Play`, where the Regent's day begins (`regentTurn`): `GameEvents.emit('hisTurn');`
  3. the Sound switch calls `Settings.setSound(on)` (it reaches the engine); a Music switch, if there is one: `Settings.set('music', on); AudioEngine.setMusic(on);`
- **Walks:** the rules move a hero at once and the picture walks after; `Sounds` plays a step every `HERO_STEP_MS` while `MapView.walking`, and what the hero finds when he is there. So call `MapView.walk` in the same tick as `Heroes.move`.
- **Music:** `AudioEngine.music(mood, { seed, figure, gap })`. The mission's seed gives a figure of 4–6 notes that all its pieces vary. Between dawn, noon and eclipse a piece goes over at its next phrase; other changes fade. After 5–8 phrases on the map comes a rest of 40–80 s; the audio thread sleeps in a rest, with the page hidden, with Sound Off and after 4 minutes without a touch.
- **A new creature** needs a line in `UNIT_SOUND`, **a new school** an effect `spell-<school>`, **a new resource** `take-<id>`: `checks/sounds-events.js` fails without it. A new effect: write it, run the check with `SHOW=1`, set `gain` so that `loud` is in the range of its `size`.
- **Installing:** `icon.svg`, `icon-maskable.svg` (PNGs by `tools/pwa-icons.sh starglass`), `manifest.webmanifest`. Offline and updates need `AppUpdate.watch(() => <start screen is open>)` in `game.js` and `sw.js` from `tools/sw-build.js`.

## Battle as built (session 1b)
- **A battle B** is JSON-safe and changed in place; `deepCopy(B)` is an undo or a save. A stack of it: `{ id:'a0'…'d5', side, slot, u, n, n0, hp, h: Hex.i(q, r), shots, fx }`. `create` plays the first round's start: what happened is in `B.opening` (the view shows it).
- **What the adventure passes in:** `side` is `'you'`, `'regent'` or `'neutral'` (the view gives the player the side `'you'`); `hero` = the Hero (it reads drill, cover, focus, glow, spells, skills) or null; the traits `unitSpeed`, `unitHit`, `school`, `sieges` and the `spirit` of `Fights.card` are read from the hero; `mods: [{ u?, people?, tier?, stat:'speed'|'att'|'def'|'hit'|'spirit', add }]` is for anything else (it counts for the stacks that fit all it names); `siege: { rammer, cannon }` from the forge; `castle: { walls: 1…3 }`; `phase`: `'dusk'|'dawn'|'noon'|'eclipse'`.
- **What it gets back:** `left` keeps the slots of the army (null = empty), `lost` = `[{ u, n }]`, `glow` = what the heroes have left, `fled` = the side that retreated (its `left` is empty).
- **Skill ids a battle reads:** `archery, shieldwork, tactics, sieges, diplomacy, lenscraft, frostcraft, gearcraft, echocraft`.
- With Tactics a battle starts in `B.stage === 'deploy'`: `deploy` moves a stack within the first 1 + step columns, `ready` begins.
- A battle ends after 40 rounds at the latest: the attacker goes home with what he has (`why: 'long'`).
- **Sieges:** a beam hits the gate (then the wall) from round 2 on even without a forge; the rammer and the cannon add blows. A turret falls with its part of the wall. Flyers cross walls, walkers wait for a breach.
- **Numbers:** creatures in `data/units.js`, spells in `data/spells.js`, the rest in `constants.js` › battle. After a change run `battle-balance.js` (with `--tune` it proposes the health that makes fights even at the present prices).
- **Art:** `UNIT_ART[id] = { draw(b, a), h, w, fly, fall }` in `art/units/*.js`, drawn with `UnitBrush` (`art/units.js`; the map's objects have a `Brush` of their own); `Art` is shared: `var Art = typeof Art === 'object' && Art ? Art : {};`; the ground, obstacles and walls of a battle in `render/battlefield.js`; styles in `battle.css`.
- **Pictures:** `tools/unit-sheet.js` (all creatures, their outlines, their poses) and `tools/battle-demo.js` (sample battles on a desktop and a phone) are steps files for `tools/cdp.js`.

## The map format (`data/maps/mN.js`)
`MISSIONS.m1 = { id, name, w, h, seed, sky:[7 phases], brief, base, strokes:[…], things:[…], start:{…}, regent:{…}, script:[…] }`. The ground is **painted with strokes**, not typed as tiles: `{ k:'blob', t:'wood', at:[x,y], r:[rx,ry], rough:0.3 }`, `{ k:'line', t:'mountain', pts:[[x,y]…], w:3 }`, `{ k:'road', pts }`, `{ k:'river', pts, w }`. `things`: `{ id, t, x, y, l?, owner? }` and by type `res`, `n`, `unit`, `spell`, `artifact`, `size` (chest 0–2), `text`, `give` / `offers` (workshop), `keeper: 'rams'` (tower), `guard: [{ u, n }]`, and for a castle `name`, `built`, `garrison: [[tier | unit, n]]`. `start: { hero, x, y, army?, level?, stock? }`, `regent: { captains:[{ who, x, y, army?, level? }], max?, stock? }`, `par: [days for 3 lamps, for 2]`, `heroes` = the most heroes. What is not given comes from `data/objectrules.js`. A hero never starts inside a castle's footprint. `MapBuild` turns them into tiles (logic) and keeps the curves (picture), so shapes are natural and both agree.

Strokes: `blob`, `line`, `river` (`t:'ice'|'water'`), `road`, `tone` (soot on the Regent's land); `l: 1` paints the Underside; `under: true` changes only the soft ground left when a road or a thing clears a thicket. A thing: `{ id, t, x, y, l?, owner?: 'you'|'regent', guard?: [{ u, n }], … }` with `t` from `data/objects.js`: castle (`style: 'observatory'|'regency'`, `name`), working (`res`), pile (`res, n`), dwelling (`people, unit`), tower (`keeper`), workshop (`give`), shrine (`spell`), sign (`text`), guard (a standing guard: `guard`), chest, well, camp, mill, portal, artifact. MapBuild clears rocks, trees and water round every thing and road by itself. Unit ids in m1's guards (page, crow, fencer, seal, newt, moth, hedgehog, kite) are placeholders until 1b's `data/units.js` is merged.

## The map picture (as built, session 1a)
- `MapBuild.build(id | mission)` → each layer `{ t, road, pass, h, fine: { w, h, mat, dist, tone }, roads, rivers, bridges }`. Strokes are painted on a fine grid of 4 cells a tile with edges bent by noise; tiles are a vote of their cells. `pass` is the ground only: footprints are `OBJECTS[t].block`.
- `render/paint.js` (no DOM): `Paint.region(build, l, x, y, w, h)`, a generator that returns RGBA. Reads the fine ground only. Mountains are a height field drawn at a slant. Whatever bends an edge must hang on the place and the kind of ground, never on the order in a chunk (`checks/seams.js`).
- `render/ground.js`: chunks of 256 px with small plants, bridges, trees and stones baked in; `Ground.work(ms)` paints in slices; `Ground.over` draws again the trees in front of a hero.
- `render/mapview.js`: `MapView.open({ canvas, build, l, things, heroes, seen, on: { tap, info, hover, camera, keys } })`, `update`, `centre`, `setZoom`, `trail(steps)` (from the hero's own tile on), `ring`, `walk(heroId, steps, done)`, `minimap(ctx, w, h)`, `fromMinimap`, `hitAt`, `close`. `seen`: Uint8Array, 0 unseen, 1 seen, 2 in sight. Castles are given as things with `t: 'castle'`; `lit` 0…1 lights the windows one by one.

## Tests
- **Everything heavy goes through `node starglass/tools/t.js <script> [args]`**: it ties itself and its children to 4 logical CPUs (mask F0) at low priority and starts Chrome muted. No other way to run a test, a bot or a browser.
- `node starglass/tools/t.js tools/cdp.js <steps.js> <outdir> --port <yours>`: one browser at a time (it has a lock).
- `node starglass/tools/t.js starglass/tools/check.js`: all checks (`tools/checks/*.js`, each exports `{ name, run }` and throws on a failure). Of the adventure: `rules`, `path`, `save`, `regent`; they run on `tools/testworld.js` (mission `t1`), whose stand-ins step back when the real ground, creatures or battle are loaded.
- `node starglass/tools/t.js starglass/tools/bot.js [--quick] [--mission m1] [--seeds n] [--days n] [--rows]`: the careful and the careless player (`tools/botplayer.js`), a table of wins, days and losses.
- `orders` (the raid of Easy against players who do nothing, leave the gate empty, build a wall, hire: the castle is never lost). `tools/ui-defend.js`: the Regent attacks, through the real screens (`CASE=raid,open,castle,walls,road,mine,empty,beaten`, `PLAY=phone`), a steps file for `tools/cdp.js`, about 5 minutes.
- Checks of the sound, never audible: `sound` (renders all effects and a minute of each piece in a muted browser without speakers, about 45 s plus the wait for the browser; `SHOW=1` prints the table), `music` (the notes), `sounds-events` (each event asks for its sound).
- `node starglass/tools/t.js starglass/tools/bot-table.js [--seeds 20] [--from 1] [--style careful] [--difficulty hard] [--set "DIFFICULTY.hard.regent = 1.4"] [--save rows.jsonl] [--rows]`: the balance table of the careful and the careless player (`tools/botplayer.js`) on 4 processes; `--join a.jsonl b.jsonl` joins saved rows; `--set` tries a number without changing a file. Do not edit `data/`, `sim/` or the bot while it runs: each part loads them anew. One part alone: `tools/bot.js` with the same options and `--quick`.
- `node starglass/tools/t.js starglass/tools/bot-log.js --difficulty hard --seed 1 [--style careless]`: one game day by day (income, stock, troops of both sides, where the heroes are and what they want, buildings, every fight with its losses). Read it before changing a number.
- `balance-m1` is the small balance check (4 seeds a row, wide limits); judge a change by the table with 20 seeds or more, and confirm it on seeds it was not tuned on (`--from 21`).
- Checks of the map: `grid` (no tiles in the ground), `seams` (chunks meet), `map-m1` (reach, ways, guards, the build's time).
- `node starglass/tools/t.js starglass/tools/ground-png.js <out.png> [mission] [x y w h]`: the bare ground without a browser, in seconds.
- `node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/map-demo.js <outdir> --port <yours> --limit 240`: screenshots of a map without the rules (`SHOTS=home,fog` takes some, `MISSION=m2` another map) and the painting and frame times; `tools/grid-shot.js` the same way: the grid measure on the full picture.
