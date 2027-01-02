# Contracts between the folders

Units: metres, seconds, kilograms, radians. World axes: **x right, y up**. Angles counter-clockwise. The renderer flips y. Plain scripts, one global object per file or area. `sim/` has no DOM, no drawing, no sound, no `Math.random` (use the run's seeded `rng`), no `Date`: the same build, track, seed and input give the same run, step by step.

## Build (what the garage edits, what the sim drives)

```js
{ length: 2, clearance: 2,        // steps 0..4 (SHAPE.length[], SHAPE.clearance[] in constants.js, metres)
  wheelF: 2, wheelR: 2,           // steps 0..4 (SHAPE.wheel[], radius)
  engineAt: 'front', engineHigh: false,   // 'front' | 'mid' | 'rear'
  energyAt: 'rear',  energyHigh: false,
  bed: 1,                         // 0 shallow, 1 normal, 2 deep
  engine: 'petrol',               // petrol | diesel | electric | turbo
  energy: 'tankS',                // tankS | tankL | batLight | batHeavy | batQuick | batSolar
  gear: 'plain',                  // plain | fast | tracks | sticky | studs
  gadget: null,                   // null | winch | wing | booster | floats | magnet | spring
  spare: null,                    // null | a gear
  paint: 'red' }
```
`Build` (`sim/build.js`): `Build.default()`, `Build.check(build, openParts)` -> `[]` or a list of `{field, reason}` (reason `'locked'`, `'fuel'`: this engine needs the other kind of energy, `'wheels'`: they would touch, `'bed'`: no room for cargo, `'range'`), `Build.fix(build, openParts)` (nearest legal build), `Build.geometry(build)` -> everything a drawing needs and the sim uses: `{ wheelbase, clearance, rF, rR, axleF:{x,y}, axleR:{x,y}, chassis:[convex polygons], bed:{x0,x1,y,wall}, cab:{x,y,w,h}, head:{x,y,r}, engineBox, energyBox, height, mass, com:{x,y}, wheels:[{x,y,r,driven}] }` in chassis coordinates (origin: the middle between the axles at axle height at rest; with different wheels the mean of the two axle heights), `Build.stats(build, upgrades)` -> `{mass, pull (N), power, topSpeed (m/s), range (m), comHeight, comX, height, clearance, bedLength, tipBack, tipFront, climb (radians), pressure (kPa)}`, `Build.shapeName(build)` -> a blueprint id (`data/blueprints.js`) or null.

More of `Build.geometry`: `road` (y of the road at rest), `belly`, `top` (of the frame), `x0`, `x1` (the ends), `hood`, `travel` (wheel travel up), `height` over the road, `mass` of the whole machine. `com` is the centre of the **chassis body** (see `run.car.body`); `balance: {x, y}` is the centre of mass of the **whole machine**, the one to show in the garage. `engineBox`, `energyBox`: `{x, y, w, h, at, high}`, x and y are the centre. `wheels[0]` is the front wheel, `[1]` the rear wheel, then the small road wheels of tracks (`road: true`). The object is cached: never change it.

Parts are plain tables in `data/parts.js` (`PARTS.engine|energy|gear|gadget`), the first ones in `START_PARTS`; `Track.partsAt(n)` lists the parts open at delivery n.

## Track

`data/tracks/<region>.js` declares deliveries as lists of pieces; `Track.compile(def, seed)` (`sim/track.js`) turns one into:

```js
{ id, region, length, startX, finishX,
  chains: [{ pts: [[x,y],…], mat: ['grass',…] /* one per segment */, kind: 'ground'|'roof'|'platform' }],  // solid on the RIGHT side of the direction: ground runs left to right
  bridges: [{ x0,y0,x1,y1, planks, limitKg|null, type:'rope'|'weak'|'falling' }],
  zones: [{ type:'mud'|'water'|'lava'|'wind'|'dark'|'cold'|'hot'|'pit', x0,x1,y0,y1, value }],
  things: [{ type:'mailbox'|'coin'|'can'|'cow'|'boulder'|'log'|'sign'|'parcel'|'puddle'|'house'|…, x, y, … }],
  event: null | { type:'collapse'|'race'|'rockfall'|'avalanche'|'lava'|'parcels', … },
  profile: [[x,y,mat],…] }                                                  // for the scouting picture
```
A chain with `gate` is one half of a loop (`{id, side, x, y, r}`). Mud, sand, dust and snow are surfaces (`mat`), not zones. `kind: 'platform'` is a closed block or a loop. Things carry their own fields: `mailbox {i}`, `parcel {id}`, `puddle {w}`, `boulder {r, loose, fell` (run.t when it broke loose)`}`, `rockdrop {r, lead, high}` (invisible: becomes a loose boulder in the air when the machine is `lead` m away), `log {r}`, `sign {key}`, `house {kind: 'start'|'finish'}`, `cow` (about 1.5 m long, 1.4 m high, `push`: s it has been pushed); coins, cans and parcels have their y at their centre, the others on the road. `Track.find(id)`, `Track.all()` (by number), `Track.heightAt(track, x)`, `Track.slopeAt(track, x)`, `Track.matAt(track, x)`. The piece language is described at the top of `sim/track.js`.

**Two ways on one road (forks).** No switch: the driving chooses. `track.road` is the low way (the main road); the high one is in `track.ways[]`: `{x0, x1` (the fork), `from` (its surface begins here, after the opening), `road: [[x, y, mat], …], kind: 'tunnel'|'deck'|'wall', clear` (m of room below, or null)`, air` (m of the opening to fly over)`, wall` (m)`, foot0` (x of the wall's foot)`, limitKg, depth, end` (here the block ends and the deck over the way out begins)`}`. Its block is a chain `{kind: 'platform', way: index}`, the deck `{kind: 'platform', open: true, oneway: true, way, x0, x1, mat: ['wood']}`: solid only from above (draw it as boards). Boards over a hollow are a bridge with `soft: true` (they lie still, then all fall away and let the machine down) and `once: true` (they carry one crossing; `run.bridges[i].crossed`). Things on a high way carry `way`. `Track.heightAt/matAt/slopeAt(track, x, …, y)`: with a y they answer for the way under that point; `Track.wayAt(track, x, y)` → the high way or null. `track.trenches: [[x0, x1]]`, `track.drops: [x]`, `track.lips: [[x, slope]]` (ramps over a canyon): for the bot.

A delivery's definition: `{ id, n, region, name, cargo:[kinds], pieces:[…], par, event, opens:[parts], weather, letter }`; also `gives: [parts]` (open already at this delivery), `mat` (the first surface), `ledge: {h, parcel}` (a cliff behind the start). `weather`: `'day'`, `'fog'` (forest), `'hot'` (canyon). Sign keys: `horn`, `bridge`, `boards`, `low`, `weight`, `wall`, `rocks`. A region file also gives `weather` and `mat` for its endless road. The endless road: `Track.endless(region, seed)` with `Track.extend(track, x)`; `Sim.step` calls it, `track.version` grows with every extension, points are only added at the end.

## Run

```js
const run = Sim.create({ track, build, cargo, difficulty /* 'easy'|'medium'|'hard' */, upgrades, seed, quiet /* no events */ });
Sim.step(run, { gas: 0..1, brake: 0..1, horn: bool, gadget: bool });   // one fixed step, Sim.DT = 1/120
run = { t, over: null|'delivered'|'failed', cause, causeX, energy: 0..1, heat: 0..1, distance, speed,
  car: { body:{x,y,a,vx,vy,w}, wheels:[{x,y,a,r,slip,contact:mat|null,clog:0..1,susp}], grounded, airTime },
  cargo: [{ kind, x,y,a, shape, hp:0..1, lost, data }], bridges:[{planks:[{x,y,a}], broken}],
  things: […live state…], event: {…}, coins, stars, mailbox, geometry, gear }
Sim.respawn(run)      // at the last mailbox (a mailbox counts only while enough of the load is left: Cargo.enough(run))
Sim.result(run)       // { delivered, stars:[b,b,b], coins, time (at the finish, also when the run rolls on), cargoHp, cause, causeX, shape }
Bot.drive(run)        // input for this step: a fair driver (looks ahead some metres, keeps speed, levels in the air)
```
`x, y` of a body are its centre of mass; the renderer takes `run.geometry.com` away to go back to chassis coordinates (a chassis point p is at `body + R(a)·(p − com)`). Every body also has `px, py, pa`, its place before the step: draw `px + (x − px)·alpha`. Bodies of a run are replaced by `Sim.respawn`, so read them from `run` every frame.

- `car.wheels` in the order of `geometry.wheels`; `susp` is the movement up from rest in metres, `sink` how deep the wheel is in soft ground, `slip` −1..1, `nx, ny` the ground's normal, `load` in N. `car.joints[i]` hold a wheel. `car`: `throttle` 0..1, `reverse`, `spool` (turbo) 0..1, `stalled` (wet engine), `air` seconds in the air, `touching` (the body lies on something).
- `cargo[i].shape`: `['box', w, h]`, `['ball', r]`, `['poly', [[x, y], …]]`; `aboard`; `data`: `tilt` (the aquarium's water against its box, rad), `spill`, `awake` (bear, s left), `hopped` (sheep: time of the last hop), `extra` (the spare gear).
- `bridges[i]`: `planks[] {x, y, a, len}`, `thick`, `type`, `limitKg`, `load` (kg now), `broken`. `things[i]`: the track's thing plus `taken`, `gone`, `a`, `angry` (cow, leaves within 2.5 s: `t`).
- `event`: `{type, state: 'wait'|'on'|'won'|'lost', x (the front that chases), t}`; more: `warn` (s left between the first sign and the start), `y`, `v`, `doing: 'fly'|'pick'` (the rival drone: its place, speed, and when it picks up what it dropped), `left` (its stops still to come), `must` (a lost race ends the run), `keep` (m: a front or rival that is farther behind closes up). `run.rocks[]`: the falling rocks of a rockfall, bodies `{x, y, a, r, live}`, draw those with `live`; the falling bridge's front is `bridges[i].front`.
- `gadget`: `{type, ready: 0..1, active, rope: null | {x, y (the hook), dist, len}}`. `overheated`, `dark`, `hot`, `cold`, `turns`, `parcels`, `best.air`, `track`, `build`.
- **Causes:** `tipBack`, `tipFront`, `belly`, `energy`, `mud`, `snow`, `sand`, `dust`, `grip`, `weak` (the engine cannot pull it up), `roof`, `bridge`, `fell` (into a gap), `cargo`, `event`, `drown`, `burn`, `trench` (both wheels in a trench), `wall` (stood at a wall without wheels that climb it), `soaked` (water came over the bed and spoilt a load with `wet` in `data/cargo.js`: share of its condition lost per second under water), `jump` (flew too short and hit the edge: faster, or low enough for the tunnel); of the pieces that ask for something: `bog`, `noAir`, `fence`, `tooHeavy`, `tooLight`, `tooLong`, `tooShort`, `tooTall`, `tooLow`, `smallWheels`. After `run.over` the sim can still be stepped, so the machine rolls out or comes to rest.
- `Sim.result` also gives `par, cargoLeft, cargoTotal, broke, distance, parcels, turns`. `broke`: a run that failed with `cargo` ended because a piece broke in the bed (`run.lastBroke {x, t}`) and not because one fell out (`run.lastLost {kind, x, t}`): the card then says `cargoBroken`. After a return to a mailbox every piece that is still there has at least `RULES.mailboxCargo` of its condition, as the energy has `RULES.mailboxEnergy`. Its `coins` are not paid: the game pays through `Progress.pay(d, run, value, gain)` (a known road pays less, a star only once). On Hard the game starts the delivery again with `Sim.create` instead of `Sim.respawn`. `Sim.swapGear(run)` changes to the spare gear at a mailbox (standing within 6 m of it).

**Upgrades.** `upgrades` of `Sim.create`, `Build.stats` and the gauges are levels; `upgradeValue(key, level)` and `upgradeValues(levels)` in `constants.js` turn them into figures, nobody else does. In a run the figures are in `run.up` (`{engine, grip, suspension, energy, air, straps, catcher, gadgets}`, all 0 without upgrades: then nothing differs from a run without them, to the last digit). `things[i].home`: where a coin lay that is on its way to the coin catcher (`Sim.attract`). In the tools: `upgradesAt(n)` and `upgradesFull()` of `tools/lib.js`.

## Events (`core/events.js`: `Events.on(name, fn)`, `Events.emit(name, data)`)

`land {speed}`, `knock {kind, force, x, y}`, `cargoLost {kind,x}`, `crash {cause,x}`, `coin {x,y}`, `can {x, y}`, `mailbox {i, x}`, `horn`, `moo {x}`, `bearWakes`, `flip {turns}` (plus: backwards), `airtime {s}`, `crack {x}`, `bridgeBreaks`, `splash {speed}`, `clog`, `wash`, `gadget {type}`, `overheat`, `energyLow`, `eventStart {type}`, `eventEnd {type, won}`, `delivered`, `failed {cause,x}`, `parcel {id}`, `rock {x, y, r}` (a rock breaks loose above the road), `crumble {x, y, r}` (a loose rock that was pushed falls to pieces), `wall {x}` (once per wall: it does not go up here, there is another way). `Events.on('*', fn)` hears all as `{name, data}`; `on` returns a function that ends it. Only `ui/sounds.js`, `render/effects.js`, the HUD and the main loop subscribe.

## Save (`core/save.js`, key `hillCourier.v1`)

`{ v:1, coins, difficulty, sound, lang, build, builds:{deliveryId:build}, saved:[{name,build}], done:{ deliveryId:{ easy:{stars:[b,b,b],time}, medium:…, hard:… } }, fails:{id:n}, parts:[…], upgrades:{engine,grip,suspension,energy,air,straps,catcher,gadgets} /* levels 0 … 10 */, tenLevels:true, shop:{upgrade:level}, paints, album:[ids], parcels:[ids], endless:{region:{easy,medium,hard}}, seen:{}, cheated, music /* the music has its own switch */, openTo /* the cheat Alt+1…7: deliveries up to this number are open */ }`. A save without `tenLevels` is from the time of four upgrades with three levels: `Save.clean` changes its levels once into those that give at least 95 % of the same (`OLD_UPGRADES`; three everywhere become 7, 9, 6, 8), the coins stay. `shop`: which level of each upgrade could be bought when the workshop was last looked at (`Progress.shopNews()`: the dot on its button). Ghosts: `hillCourier.ghost.<id>.<difficulty>` (positions at 10 Hz, rounded); of an endless road `hillCourier.ghost.endless-<region>.<difficulty>` = `{ road, build, points }`: `road` is the hash of its first 600 m, a ghost of another road is not shown. `seen` keys: `intro`, `pull`, `tip.*`, `new.<part>`, `region.<id>` (Grandpa's letter of the region was read), `map.<n>` (the village of delivery n woke before the player's eyes).

## Story (`data/story.js`, `data/hints.js`)

`STORY.people[id] = { name, role, color }` (each has a portrait in `ui/faces.js`), `STORY.intro`, `STORY.regions[region]`, `STORY.letters[n]` = `{ who, lines }` (the first line is the greeting), `STORY.before[n] = { who, text }`, `STORY.ending` (four lines), `STORY.tips`. `data/hints.js` adds `STORY.fails` (`cause`, or `cause.<event | cargo | region>` for an own text) and `STORY.hints[cause] = [{ when(build, q), text }]` with `q = { n, lacks: [keys of needs that the machine does not hold], region, event, cargo: [kinds], has(part) }`; those that fit come one after another, after the ones of the road: `STORY.clues[n][key of needs] = { on: 'cause cause', say: [texts] }`. `STORY.calls[cause | 'any'] = [{ who | null, text }]`: the words over the road when it does not get on (`HUD.nudge(cause)`, `Flow.giveUp()`). The ladder from the line to the plain sentence: [clues.md](clues.md). A new delivery needs its number in `letters` and `before` and a picture in `ui/stamps.js`; `tools/texts-check.js` asks for the words of 1–33.

Endless roads: `REGIONS[].seed` (`data/regions.js`) makes the road of a region the same at every start; `tools/endless-check.js` drives it with several shapes and finds good seeds. After a change of a region's `endless` pieces run it again.

## Render

`Render.init(canvas)`, `Render.frame(run, alpha, view)`: `alpha` between two steps; `Render.car(ctx, build, pose)` draws a machine from `Build.geometry` anywhere (garage, album, result), `Render.profile(ctx, track, box, marks)` the scouting picture. No game rule in `render/`. Also for the screens: `Render.part`, `Render.cargo`, `Render.driver` (single pictures), `Render.backdrop(region, t, x)` (the far scenery alone), `Render.setQuality('auto' | 'high' | 'medium' | 'low')`, `Render.release()` / `Render.restore()` (memory while hidden) and `Render.onCanvas = (canvas) => …`, called when a dead canvas was replaced. `pose` and `view` field by field: [look.md](look.md). `Render.car` returns the geometry it drew. The game gives `view = { w, h, top, bottom /* px under the HUD */, dt, time, calm, ghost: null | { x, y, a, build } }`. `ui/sketch.js` draws simple pictures as long as `Render` is missing (`Draw`, `Pic`).

Since session 2b: `Render.prepare(run)` paints all pictures of a drive ahead, behind a screen that covers the road (not a duty); `view.alive: true` when this delivery was done before (the village at its end is awake). A bridge of type `weak` in region 4 is drawn as thin ice. New files and their place in the load order: `art/plants`, `art/villages`, `art/skydrop` after `art/things`; `render/dangers` between `render/things` and `render/effects`.

Since session 3b: `Render.hold(run)` → seconds the picture wants after `delivered` before the result covers it (0, for the lamp 9, after rising lava 4.2; a layer that sets it asks the one before it for all other deliveries); `Render.vista(t)` paints the view of the last delivery on the main canvas (credits); `Render.add(layer)` for drawing layers. New files and their place: `art/plants-far` after `art/plants`, `art/villages-far` after `art/villages`, and `render/caves`, `render/lava`, `render/weather`, `render/finale` in this order after `render/render`. Since session 3c: `Render.vista(t, { bottom })`; two more hooks of a layer, `glow(p, V, o)` into the small canvas of the darkness and `covers(V)` → `[x0, x1]` where it hides the sky; `floor(run)` → the height the camera should still show at the bottom of the picture (`null` for none; the road ahead goes first); `Flow.swap()` calls `Sim.swapGear(run)` at a mailbox. The picture reads: zones `dark`, `hot`, `lava` (surface at `y1`; a gap when the road's height there is above it), `wind` (`value`), `pit` (floor at `y0 + 2`); the surface `lava`; chains `roof`, `gate`, `way`, `oneway`; `run.event` of type `lava` (`y`: its surface everywhere, `state`); the thing `skydrop` (scenery); `track.airless`, `track.gravity`.

## What a road asks for (additions of session 5b)

- **Things**, all in `run.bars` too; `Barriers.TYPES` names them: `gate {max | min (kg), len | reach (m), room}` with the live state `state 'shut'|'ring'|'open'|'past'`, `up`, `rear` (0..1, the arms), `side` (1, or -1 once the machine is past: the arm comes down to the left, behind it), `bend`, `lamp 'wait'|'come'|'no'|'go'`, `kg`, `bad`; `fence {h}`, `beam {h}`, `stumps {h, len}`, `grid {r, len}` with `lean`, `over`, `scared` (s since it was touched), `bad` (the cause). `hook`: a post for the winch, no barrier. Zone `gas`, surfaces `bog` and `glaze` (mirror ice).
- `Barriers.verdict(q, kg, g)` → null or the cause, `g`: `Build.geometry(build)` (`size`: the whole length with the wheels, `height`, `clearance`, `rF`, `rR`, `wheels`): the game, the garage, the signs and the tools ask the same function. `Barriers.words(run)` → `{own, max, say}` for the words of a failure (`failText(cause, q, own)`); `say`: `thinIce`, `weakBridge` or `lowRoof` when a limit without a gate was the reason. `Barriers.limits(track)` → `{kg, ice, kgX, roof, roofX}`: what the thin ice carries and how high the lowest tunnel is, where every machine has to pass and no lower beam stands before it; `Barriers.ROOF_GIVES`: so much higher still gets through.
- `run.gas`: seconds a burning engine has been without air (0 to `BARRIER.airS`).
- **Events:** `gateBell`, `gateNo {why}`, `gateKnock` (the rear arm on a tail), `gateHit {speed}`, `gateShut`, `fenceHop`, `fenceHit {speed}`, `beamHit {speed}`, `stumpHit {speed}`, `gridHit {speed}`, `cough {n}`, `bellRing {x, y, k}` (the load `bell`), `barPassed {kind, x, y}`: the whole machine is past a thing of `run.bars` or a place of `run.hard`, once each in a run (`done`; a return to a mailbox does not make it new).
- `run.hard`: `[{type: 'bog'|'glaze'|'ice'|'water', x, end}]`, the stretches of at least `BARRIER.hard` metres (`Barriers.stretches(track)`), none on endless roads. `Barriers.roofs(track)`: `[{type: 'roof', x, x1, h}]`, the tunnels too low for the tallest machine, only for signs; `verdict` knows them.
- **`needs` of a delivery** (`data/tracks/`): every key must hold. Lists: `gear` (the spare wheels count), `engine`, `energy`, `gadget`, `bed`, `length`, `clearance`, `wheels` (steps 0 to 4; the bigger of the two axles). Numbers: `minMass`, `maxMass` (kg without the load), `minSize`, `maxSize` (m). `any: [{…}, {…}]`: one of them is enough; two gears are `any: [{gear: ['studs'], spare: ['tracks']}, {gear: ['tracks'], spare: ['studs']}]`. `tools/gate-check.js needs` tries it out, `Needs.hint(needs, build, difficulty, tries, n, cause)` (`data/hints.js`) says it in one plain sentence from the 3rd failure on Easy, the 6th on Medium, never on Hard (`STORY.needs`).
- **Pictures:** `BarrierArt.tags(ctx, track, at, {load})` puts the small signs on the strip and the scouting picture, red for what will stop the machine: `load` is `{kg, …Build.geometry()}` (`marks.load` of `Strip.draw`, `load` of `Render.profile`); `keep`: places other signs have. It returns the places it took. `render/onlookers.js` after `render/barriers.js`. New files: `sim/barriers.js` after `sim/hazards.js`, `render/barriers.js` after `render/weather.js`.

## Folders

`constants.js` · `data/` (icons, lang-ru, lang-sv, regions, tracks/, test-hill, parts, part-texts, cargo, story, blueprints) · `core/` (utils, events, i18n, icons, audio, input, save, progress, cursor, update) · `sim/` (physics, collide, build, track, surfaces, vehicle, cargo, hazards, sim, bot: load them in this order, after `constants.js`, `data/parts`, `data/cargo`, `data/blueprints`, `data/tracks/*`, `core/utils`, `core/events`; `sim/barriers` after `sim/hazards`) · `art/` (ink, palettes, gear, parts, people, cargo, car, things: in this order) · `render/` (camera, sky, ground, things, effects, profile, render: in this order) · `ui/` (ui, glyphs, faces, strip, sketch, menu, map-art, map, scout, gauges, garage, workshop, hud, result, sounds) · `game.js` · `tools/`.

## The Moon (additions of session 3d)

- A delivery or a region may have `gravity` (share of the Earth's, left out: 1) and `airless: true`; the endless road takes them from its region. `run.gravity`, `run.airless`, `run.lite` (√gravity: a spin in a jump is slower by it).
- Surface `dust` and cause `dust`; `MATS.<soft>.soft.pRef` (kPa): the pressure its depth is measured against (left out: `GROUND.pRef`).
- Event `parcels` (like `avalanche`, without the wind; bodies in `run.rocks` of kind `box`). `Dangers.box(ctx, i)` draws one of its five parcels, about 0.45 m, at 0, 0.
- Weather `space` (sun without air). Region `moon` is `secret`: the map leaves it and its stars out until it is open.
- `render/telescope.js` after `render/finale.js`: the last picture. `Telescope.covers(run)`: it hides the whole road now (the game takes the HUD away), `Telescope.scene(ctx, W, H, D, s, t, build)` paints it at second `s`. It adds itself to `Render.hold`.

## Regions 4 to 6 in the sim (additions of session 3a)

- Surface `lava`: hot ground, `run.scorch` 0..1 grows on it while the machine is slow, at 1 the run fails with `burn`; event `sizzle {x}`. The zone `lava` (`run.burn`) is the liquid one.
- `bridges[i].def.ice`: a sheet of thin ice, its planks have the surface `ice`. The piece: `['planks', len, { limit, ice: true }]`.
- `ledge` can also be `{ h, angle, mat, parcel }`: a slope behind the start instead of a cliff.
- Whole-road zones: `cold`, `dark`, `hot` in a delivery or a region (`zone.all` is true).
- `ways[i].kind`: `'loop'` (`way.loop`), `'overhang'` (`way.over = {x, foot, h, back, tip, at, edge, top, r}`: a wall, then the ceiling to the left, round the edge and on the top) with a second way of kind `'top'`. `track.loops: [{x, y, r}]`.
- `track.walls[]`: a `['wall', h]` on the main road, without another way: `{x0, x1, foot0, wall, road, main: true}`. `Track.wallsOf(track)` gives every wall, these and the ones of the forks. The event `wall` has `only: true` there, and the run ends with the cause `wall` after 3 s of standing at it or 8 s of gas without getting farther. `swim` `{x}`: once in a run, when a machine with floats has no wheel on the ground any more. `bedWet` `{x, y}`: once in a run, when the river reaches a load with `wet`.
- Events: `avalanche` (`run.event.x` is the front; lumps of snow in `run.rocks`, kind `lump`), `lava` (`run.event.y` is the surface of the rising lava, `event.x` the place in the profile that is under it).
- Weathers: `'snow'`, `'night'` (volcano; a solar battery gives nothing), `'storm'`. Sign keys: `ice`, `bear`, `snow`, `loop`, `ceiling`, `hot`, `lava`, `wind`, `gears`. Every key has a picture of its own in `art/things.js` (`SIGNS`); an unknown one gets the exclamation mark.
- `run.gained {x, y, t, work, from, vain, told}` (`Sim.fresh`): the farthest point since the last mailbox, seconds with a pedal pressed and seconds with a gadget at work without getting farther, the beginning of a run-up or null, run-ups in vain, `run.t` of the word about it or 0.
- Event `noWay {x, cause}`: once for each place, after `RULES.noWayS` without getting farther (never while the winch, the booster or a hop of the spring is at work). The run is over after `giveUpS`, or with the second run-up in vain, at least `wordS` after the word. `cause` is the one the run would fail with (`Sim.reason(run)`).
- `run.car.rolls`: above 0 while a machine without sticky wheels rolls back from a wall (no pull).
- `RULES.heatFuel`, `heatElectric`: how much a load with `heat` suffers in a hot zone beside a burning or an electric engine. `piece.data.cooked`: the share of its harm that came from heat (0 to 1, the failure card reads it).
- `run.driver {every, nerve}` and `run.wantSwap` belong to the bot (`tools/lib.js` changes the gear for it).
