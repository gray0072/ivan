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
`Build` (`sim/build.js`): `Build.default()`, `Build.check(build, openParts)` -> `[]` or a list of `{field, reason}`, `Build.fix(build, openParts)` (nearest legal build), `Build.geometry(build)` -> everything a drawing needs and the sim uses: `{ wheelbase, clearance, rF, rR, axleF:{x,y}, axleR:{x,y}, chassis:[convex polygons], bed:{x0,x1,y,wall}, cab:{x,y,w,h}, head:{x,y,r}, engineBox, energyBox, height, mass, com:{x,y}, wheels:[{x,y,r,driven}] }` in chassis coordinates (origin: the middle between the axles at axle height at rest), `Build.stats(build, upgrades)` -> `{mass, power, topSpeed, range, comHeight, …}`, `Build.shapeName(build)` -> a blueprint id or null.

## Track

`data/tracks/<region>.js` declares deliveries as lists of pieces; `Track.compile(def, seed)` (`sim/track.js`) turns one into:

```js
{ id, region, length, startX, finishX,
  chains: [{ pts: [[x,y],…], mat: ['grass',…] /* one per segment */, kind: 'ground'|'roof'|'platform' }],  // solid on the left side of the direction
  bridges: [{ x0,y0,x1,y1, planks, limitKg|null, type:'rope'|'weak'|'falling' }],
  zones: [{ type:'mud'|'water'|'lava'|'wind'|'dark'|'cold'|'hot', x0,x1,y0,y1, value }],
  things: [{ type:'mailbox'|'coin'|'can'|'cow'|'boulder'|'log'|'sign'|'parcel'|'puddle'|'house'|…, x, y, … }],
  event: null | { type:'collapse'|'race'|'rockfall'|'avalanche'|'lava', … },
  profile: [[x,y,mat],…] }                                                  // for the scouting picture
```
A delivery's definition: `{ id, n, region, name, cargo:[kinds], pieces:[…], par, event, opens:[parts], weather, letter }`. The endless road: `Track.endless(region, seed)` with `extend(track, x)`.

## Run

```js
const run = Sim.create({ track, build, cargo, difficulty, upgrades, seed });
Sim.step(run, { gas: 0..1, brake: 0..1, horn: bool, gadget: bool });   // one fixed step, Sim.DT = 1/120
run = { t, over: null|'delivered'|'failed', cause, causeX, energy: 0..1, heat: 0..1, distance, speed,
  car: { body:{x,y,a,vx,vy,w}, wheels:[{x,y,a,r,slip,contact:mat|null,clog:0..1,susp}], grounded, airTime },
  cargo: [{ kind, x,y,a, shape, hp:0..1, lost, data }], bridges:[{planks:[{x,y,a}], broken}],
  things: […live state…], event: {…}, coins, stars, mailbox, geometry, gear }
Sim.respawn(run)      // at the last mailbox
Sim.result(run)       // { delivered, stars:[b,b,b], coins, time, cargoHp, cause, causeX, shape }
Bot.drive(run)        // input for this step: a fair driver (looks ahead some metres, keeps speed, levels in the air)
```
`x, y` of a body are its centre of mass; the renderer adds `run.geometry.com` to go back to chassis coordinates.

## Events (`core/events.js`: `Events.on(name, fn)`, `Events.emit(name, data)`)

`land {speed}`, `knock {kind, force}`, `cargoLost {kind,x}`, `crash {cause,x}`, `coin {x,y}`, `can`, `mailbox {i}`, `horn`, `moo`, `bearWakes`, `flip {turns}`, `airtime {s}`, `crack {x}`, `bridgeBreaks`, `splash {speed}`, `clog`, `wash`, `gadget {type}`, `overheat`, `energyLow`, `eventStart {type}`, `eventEnd {type, won}`, `delivered`, `failed {cause,x}`, `parcel {id}`. Only `ui/sounds.js`, `render/effects.js`, the HUD and the main loop subscribe.

## Save (`core/save.js`, key `hillCourier.v1`)

`{ v:1, coins, difficulty, sound, lang, build, builds:{deliveryId:build}, saved:[{name,build}], done:{ deliveryId:{ easy:{stars:[b,b,b],time}, medium:…, hard:… } }, fails:{id:n}, parts:[…], upgrades:{engine,grip,suspension,energy}, paints, album:[ids], parcels:[ids], endless:{region:{easy,medium,hard}}, seen:{}, cheated }`. Ghosts: `hillCourier.ghost.<id>.<difficulty>` (positions at 10 Hz, rounded).

## Render

`Render.init(canvas)`, `Render.frame(run, alpha, view)`: `alpha` between two steps; `Render.car(ctx, build, pose)` draws a machine from `Build.geometry` anywhere (garage, album, result), `Render.profile(ctx, track, box, marks)` the scouting picture. No game rule in `render/`.

## Folders

`constants.js` · `data/` (icons, lang-ru, lang-sv, regions, tracks/, parts, cargo, story, blueprints) · `core/` (utils, events, i18n, icons, audio, input, save, cursor, update) · `sim/` (physics, build, track, vehicle, cargo, surfaces, hazards, sim, bot) · `art/` (car, cargo, things, people) · `render/` (camera, sky, ground, effects, render) · `ui/` (menu, map, scout, garage, hud, result, album, pause, sounds) · `game.js` · `tools/`.
