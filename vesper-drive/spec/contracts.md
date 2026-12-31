# Contracts between the folders

Units: metres, seconds, kilograms, radians, m/s. World axes as in three.js: **x east, y up, z south**. A heading `a` looks along `(sin a, 0, cos a)`; the **right** hand is `(−cos a, 0, sin a)`; a car model faces +z and gets `rotation.y = a`; steering right makes `a` smaller. Plain scripts, one global per file or area. `sim/` runs in Node: no DOM, THREE, sound, `Math.random` (use `Utils.rng(seed)`) or `Date`.

Load order: `lib/three.min.js` · `constants.js` · `data/*` · `core/*` · `sim/*` · `render/*` · `ui/*` · `game.js`. `tools/lib.js` loads constants, data, `core/utils`, `core/events` and `sim/` for the checks (`load()` returns the globals; missing files are skipped).

## City (`data/city.js` → `sim/city.js`), session 1a

`CITY` holds plain data: the land (hills, flats, sea, rivers), webs (crooked street grids), roads as lines, tunnels, pins (fixed heights), lots, halls, jumps, landmarks, places. How to write a line is at the top of `data/city.js`. Crossings, bridges over water, interchanges and heights are made by the compile, not typed. Load order: `data/city.js` · `core/utils.js` · `sim/city-roads.js` · `sim/city-fill.js` · `sim/city.js`. `City.compile(CITY)` → `city` (once, the same every time):

```js
city = { size:{x0,x1,z0,z1},                                    // −2700…2700, −2200…2200
  districts:[{id,name,style,poly:[[x,z]…]}],                    // they cover the whole map
  nodes:[{id,x,y,z,roads:[roadIndex…],kind:'cross'|'join'|'end',signal,r}],   // r: radius of the flat plate, 0 = none (plain joints, ramps on the motorway)
  roads:[{i,id,line,name,kind:'motorway'|'avenue'|'street'|'lane'|'dirt'|'ramp'|'seabed',district,width,lanes,oneway,surface,
          level:'ground'|'bridge'|'tunnel', a,b /* node ids */, ai,bi /* node indexes */, a0,b0 /* plate radius at each end */, length,
          closed:null|'tide', bank /* 0..1, for later */, steps:bool /* a stepped lane */, first /* motorway: the half that owns the middle barrier */,
          pts:[{x,y,z,s,tx,tz,w,k /* 1/radius, + = right */,g /* gradient */}] /* 8–12 m, down to 3 m in bends */}],
  lots:[{id,name,kind,surface,district,poly,y,place?}],         // plaza park square yard slab gravel quarry infield funfair beach island plot
  blocks:[{x,z,y,a,w,d,h,style,district,seed,place?}],          // w across, d along the heading a; +d looks at the street
  walls:[{x0,z0,x1,z1,y,h,kind:'rail'|'wall'|'barrier'|'tunnel',road?,hall?}], props:[{type,x,y,z,a,solid,r}],
  places:[{id,type:'garage'|'shop'|'paint'|'fuel'|'race'|'view'|'oval'|'tide',name,x,y,z,a,road}],   // the stopping point in front, a looks at the road
  landmarks:[{type,name,x,y,z,a,w,d,r,h}], halls:[{x,y,z,a,w,d,h,road,s}] /* open at both ends: draw a roof */, ramps:[{x,y,z,a,w,l,h}] /* rises along a */,
  water:[{id,name?,poly,y,tide}], tide:{level,y,low,high},
  terrain:{x0,z0,step:10,nx,nz,h:Float32Array,natural,hole:Uint8Array,wet:Uint8Array} }
City.terrain(city, x, z) → height of the land alone             // h[j*nx+i] at (x0+i*step, z0+j*step); two triangles a cell, diagonal (i,j)–(i+1,j+1)
City.setTide(city, level /* 0 dry … 1 high */)                  // moves the bay between −3 and 0 m; after compile it is high
City.ground(city, x, z, y) → {y, nx,ny,nz, surface, road:index|-1, lot:index|-1, district:id, water:depth}   // y: the height now, picks bridge / road / tunnel; null = from above; reused
City.hits(city, x, z, y, r, out) → n solid things near a circle: out[k] = {nx,nz /* the way out */,depth,kind,prop}   // kind: rail wall barrier tunnel block landmark prop ramp
City.nearestRoad(city, x, z, y?, ok?(road)) → {road, s, side /* m to the right */, dist}
City.at(city, road, s, side) → {x,y,z,a}
City.route(city, from:{x,z,y?}, to:{x,z,y?}, {avoid /* Set of indexes or fn(road) */, tide /* true: Low Road open */, strict /* never the wrong way */}) → {pts:[{x,y,z,w,s,surface,road,turn}], length, roads}
City.districtAt(city, x, z)   City.lotAt(city, x, z)   City.lane(city, road, dir, k) → side in metres   // traffic keeps right; k = 0 at the kerb; oneway roads use their whole width
```

- **The motorway is two one-way halves** (`line` `halo-out`, `halo-in`), 14.8 m apart, one barrier between them (a wall of the `first` half).
- **The land lies 0.14 m under every road at ground level**; draw roads as strips along `pts` and plates as discs of radius `r` at the node's `y`. Cells with `terrain.hole` = 1 hang in the mouth of a tunnel: leave them out and build a portal there. `natural` is the land before the roads.
- **Node ids** are stable names: `'glass:3,4'` (column, row of a web) or `'amber-mile+gull'` (two lines, sorted). Good closed rounds for `RACES` are in `docs/loops.txt`.
- Surfaces: `asphalt, wet` (added by the weather, not in the data)`, cobble, concrete, gravel, dirt, grass, sand, metal, seabed`.
- Checks: `node tools/city-check.js [--loops]`; the picture: `node tools/city-map.js` → `docs/map.svg`.

## Build and car (`sim/build.js`, `sim/car.js`, `sim/driver.js`), session 1b

```js
build = { car:'pip', parts:{engine:0..3,turbo:0..3,gearbox,suspension,tyres,brakes,weight,nitro,lamps}, kind:{turbo:'small'|'big',gearbox:'short'|'long',suspension:'soft'|'stiff',tyres:'road'|'slick'|'slide'|'dirt'},
  tune:{gear,height,brake,steer,nitro} /* each −1..1, 0 = normal */,
  look:{front:0,rear:0,bonnet:0,wing:0,skirts:0,wheels:0,exhaust:0, paint:{kind:'gloss'|'metal'|'matt',a:'#hex',b:null|'#hex'}, pattern:null|id, patternColor:'#hex', glow:null|'#hex', lamp:'#hex', tint:0..2} }
Build.default(carId)  Build.stats(build) → {power,torque:[[rpm,Nm]…],mass,grip,drag,top,t100,brake100,drift,rating /* 0..1000, one number for matching rivals */}   Build.percent(build)  Build.price(partOrLook, level, carId)  Build.style(build)
Car.create(build, {x,y,z,a}, {help /* 0..1 */, simple /* AI: cheaper step */}) → car
Car.step(car, input, dt, env)            // env = {city, wet:0..1, others}; fixed step PHYS.dt = 1/120 (simple cars 1/60)
input = {steer:−1..1 /* + = right */, gas, brake /* also reverse when standing */ :0..1, hand:bool, nitro:bool, shift:−1|0|1, manual:bool}
car = {x,y,z,a,pitch,roll,vx,vy,vz,w, speed /* signed, along */, slip /* body angle */, rpm:0..1, gear /* −1,0,1…6 */, nitro:0..1, boost, air:s, drift:{on,angle,time}, wheels:[{x,z,y /* car space */,steer,spin,susp,slip,surface}] /* fl, fr, rl, rr */, build, stats, px,py,pz,pa /* before the step */, wet, braking}
Driver.create({path, skill:0..1, style:{brave,clean,dirty}, seed}) ; Driver.input(driver, car, env) → input
```
3c: the ground that rises more than `PHYS.body.step` 0.6 m under a wheel in one step, or steeper than 0.6, is an edge (the side of a higher road): it lifts the car with at most `hop` 3 m/s, where it threw it 40 m into the air. Collisions: with the city through `City.hits` (3 circles per car, slide along walls, lose speed by the angle, never get stuck), between cars through `Cars.collide(list)`. The car is fun first: quick turn-in, a drift starts with handbrake or a lift and is held with steering and gas, landings are kind.

As built (1b). Data: `CARS`, `CAR_IDS`, `CURVES` (`data/cars.js`); `PARTS`, `PART_IDS`, `KINDS`, `TUNE`, `LOOK`, `LOOK_IDS`, `PAINT_KINDS`, `PAINTS`, `PATTERNS`, `GLOW`, `LAMP_COLOURS`, `TINT` (`data/parts.js`); numbers in `PHYS`, `BOT`, `RATING`. Names and texts there are English keys for `tr()`.
- **Signs.** `car.a` grows to the left, so steering right gives `w < 0`. `slip` and `drift.angle` > 0: the nose points to the right of the way it moves. `pitch` > 0 nose up, `roll` > 0 right side down: `rotation.set(-pitch, a, roll, 'YXZ')`. `car.y` is the road under the car at rest. `wheels[i].x` > 0 is the **left** side (car space of a model facing +z), `y` the wheel's centre, `steer` its `rotation.y`, `spin` its turned angle, `slip` 0..1 for smoke and tyre noise.
- **Kinds** work only at level 3 (`Build.kindOf(build, part)`). `stats` also has `pull` (s from 80 to 160 km/h), `gears`, `redline`, `powerAt`, `lamps` (m), `nitro {push,time}` and `c`, the compiled numbers for the car only. `top` km/h, `power` kW, `grip` side grip in g, `drift` 0..1.2.
- `Build.level(carId, level, kinds)` all parts at one level (rivals) · `Build.dyno(build)` → `{curve:[[rpm,kW,Nm]…], run:[[s,km/h]…], stats}` · `Build.price(what, level, carId)`: a part or look id with its level, or `'paint'` (kind), `'twotone'`, `'pattern'` (id), `'glow'`, `'lamp'` (hex), `'tint'` (0..2), `'car'`.
- `Car.place(car, {x,y,z,a,speed})` · `Car.rebuild(car, build)` new parts on the spot · `Car.snapshot(car, array)` / `Car.restore(car, array)` for the rewind, exact · `Car.sideGrip(car)` m/s² · `Car.steerFor(car, curvature)`. More fields: `nitroOn`, `hand`, `draft` 0..1 (slipstream, needs `env.others`), `spinning` 0..1, `sunk` (in deep water: the world puts it back), `water`, `surface`, `road`, `lastAir`, `mass`, `hw`, `hl`. Gear 0: standing with the handbrake on, the engine turns free (the grid).
- `Cars.collide(list)` once a step after all moved; anything with `x,y,z,a,vx,vz,w,mass,hl,hw` may be in the list (traffic too). `hit` also carries `prop` or `other`; `driftEnd` also `time`; `shift` also `up`.
- `City.hits`: the normal points from the wall to the car, `depth` > 0 is the overlap; the car first asks once with a circle round the whole car, then for three small ones.
- `Driver.create({path, loop?, skill, style, seed, pace?})` works out the driving line once. Read `driver.s` (m, grows over laps), `lap`, `done` (end of an open path), `lost` (s without progress); set `driver.pace` 0.88…1.08 to keep a field together. `Driver.input` returns an object it reuses; call it once per step, or set `driver.dt` to the seconds between two calls. The driving line is kept on the path (`path.lines`) for all who drive it; `Driver.plan` is the same work as a generator, in slices. In a power cut (`env.dark`) `driver.sight` ends where the lamps of the car end.
- Check: `bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/feel.js` (10 s), on the made-up ground of `tools/test-ground.js`.

## World and races (`sim/world.js`, `sim/traffic.js`, `sim/race.js`, `sim/board.js`, `sim/career.js`), sessions 2b–2c

```js
World.create({city, save, seed}) → world = {city, player:{car}, rivals:[…], traffic:[…], race:null|race, clock:{day, hour:0..24}, weather:{kind, wet, fog}, tide:{level:0..1, open:bool, next:h}, dark:null|district}
World.step(world, input, dt)
race = {def, kind, state:'grid'|'count'|'run'|'done', t, path, laps, cars:[{car, name, rival, lap, s, place, done, time, score}], result}
RACES (data/races.js): {id, name, kind:'circuit'|'sprint'|'drift'|'drag'|'trial'|'chase'|'duel', district, gates:[nodeIds or [x,z]], laps, night:null|bool, rating:[lo,hi], prize, rep}
Board.create(seed) → {rows:[{id,name,car,rating,style,mood,district}] /* 100 */} ; Board.day(board, rng) ; Board.result(board, a, b)
```

As built (2e). Data: `RIVALS`, `RIVAL_BY_ID`, `BUILD_STYLES`, `RIVAL_LINES`, `RIVAL_TALK` (`data/rivals.js`); `DISTRICTS` (order of opening, leader, `rating` = the range for its races), `LEADERS`, `CHAMPION`, `CAR_SHOP`, `JOB_KINDS`, `FINDS`, `TAPES`, `GOALS`, `REFUSALS`, `NEWS` (`data/career.js`); numbers in `CAREER`, `BOARD`. Texts are `{key, params}` for `tr()`; params that are names of districts, cars, parts, loads or times are English keys too and go through `tr()` first. Russian and Swedish: `data/texts-career.js`, loaded **after** `lang-ru.js` and `lang-sv.js`. Nothing here emits events: the caller emits `buy`, `money`, `board`, `found` from what a function returns.
- **Refusal** everywhere: `{ok:false, why, need, have, go:{to:'race'|'leader'|'garage'|'map'|'board'|'job', id?}|null}`; `Career.say(refusal)` → its words (a word of its own for `need` 1: `REFUSALS.leaders1`).
- **The moment.** `Career.now(world)` → `{hour, day, night, time:'dawn'|'day'|'dusk'|'night', tide, tideNext, dark, cut, weather, district}`, the one source of the conditions for `raceInfo`, `canFind`, `findsOpen`, `Story.radio` and the cards; it also brings `save.hour` and `save.day` up to the clock. `Career.isTime('dawn'|'dusk'|…, hour)`: hidden things have 4–9 and 17–22.5 (`CAREER.window`), measured drives from the garage are 112–184 s.
- **Save.** `Career.start(save, 'pip'|'civet'|'regent', seed)` a new story (it sets `credits`, `cars`, the Board; `START_CREDITS` is not used) · `Career.ready(save, seed)` after every load · `Career.day(save)` whenever `save.day` has grown (also after a skip in the garage) → `{news, calls, days}`.
- **Board.** Row id of the player: `YOU` = `'you'` (`name` empty, no `mood`). `row = {id, name, car, power /* build rating */, rating /* points */, style, mood:{respect, grudge} /* 0..100 */, district, form, last, won, lost, met}`; rows are always sorted. `Board.place/row/around(board, id, n)`, `Board.mood(row)` → `'grudge'|'respect'|'even'`, `Board.build(row)` → the rival's car with its look, `Board.say(id, 'ask'|'win'|'loss'|'again', n)`, `Board.mayAsk(board, id)`, `board.calls = [{id, why:'grudge'|'rematch'|'passed'|'respect'|'near', day, until}]`, `board.news = [{key, params, id}]`. `Board.day(board)` takes its chance from the seed and the day: same seed and same deeds, same history. Place 1 falls only by `Career.leaderDone(save, 'noor-adair', true)`; until then the player stops at place 2.
- **Races.** `Career.raceInfo(save, race, Career.now(world))` all for the card (`ok/refusal, level, range, cls, hard, prizes[3], best, wins, dark, targets`); `targets` = gold, silver, bronze for this car and level, the same as `race.par`: show these, not `def.par` of the data · `Career.rivals(save, race, seed)` the field ready for `World.startRace(world, race, {rivals})` · `Career.grid(save, race, n, seed)` → rivals `[{id, name, car, power, pace, skill, style}]`: give `skill`, `style`, `pace` to `Driver.create`, `Board.build(Board.row(…))` to `Car.create` · `Career.finish(save, race, {place, of, time, hits, order:[ids], call, dark})` (`dark` from the result: a race without light pays × 1.25) → `{credits, points, was, place, mark, first, named, tired}`. Of a race the career reads `id, kind, district, rating:[lo,hi]` (missing: that of the district), `prize`, `rep` (**factors**, 0.85–1.25, 1 when missing, not sums), `time` (s, measured), `night`. At night (21–5) money and points × 1.5. Own routes: `Career.route(save, i)` gives the race, `named` is true at the third win.
- **Leaders.** Two unbeaten districts are open at a time: `Career.open(save)`, `Career.district(save, id)`. `Career.leader(save, id)` → `{ok, beaten, needs:[{why, need, have, ok, go}], refusal, pay, points}` (ask before the start), `Career.leaderDriver(save, id)`, `Career.leaderDone(save, id, won, {hits})`. The end: `Career.goals(save)` (three conditions), `canLap` (3c: no refusal by the hour, the lap brings its own), `lapGrid`, `lapDone(save, place)`.
- **The first hour** (3c). `CAREER.fresh`: `pay` credits for a race of `RACES` driven the first time, whatever the place (`finish` returns them in `credits` and `start: true`); until `short` races are driven, one that takes over `time` s counts × `long` for `bestRace`.
- **Garage.** `Career.price/canFit/fit(save, what, value)` for the car in use; `what`: a part (level; the price includes levels skipped), `'kind:turbo'`…, a look part, `'paint'`, `'colour'`, `'twotone'`, `'pattern'`, `'patternColor'`, `'glow'`, `'lamp'`, `'tint'`. Bought things stay in `owned` (`'engine:2'`, `'kind:turbo:big'`, `'glow'` …) and go back on free. Parts of level 2 are sold after 1 leader, level 3 after 3. `canBuyCar/buyCar(save, id, trade)` (trade: the car in use is given in), `canSell/sellCar(save, i)`, `use(save, i)`, `advice(save)` the best next part.
- **By day.** `Career.jobs(save)` three a day (`from`, `to` are districts, `seed` picks the places), `jobText`, `jobTime(job, metres)`, `jobDone(save, i, well)`, `jobNext(save)` the one to take now (a load or a car never had comes first, `save.jobs.had`); `Career.canFind/find(save, id, {tide:bool, dark:district|null})`, `findsOpen(save, now)`. The city gives places to the ids `part-*` and `tape-1…9`. The ninth part puts the Halcyon into the garage with every part at level 1.
- **`Career.next(save)`** → `{kind:'part'|'look'|'car'|'use'|'find'|'job'|'call'|'race'|'leader'|'lap'|'free', key, params, go, have, need}`, the one goal of the chip. By day, when only jobs known by heart are left, it names a race by daylight never driven (`Career.dayRace`); a small look part while saving for a car (`CAREER.treat`); a faster second car after a lost try at a leader (`Career.second`).
- **Power cuts.** `Career.cut(save, day)` → `{district, from, to}` or null, the plan of the night that begins on this day (about 57 % of the nights, one open district, 21.5–22.5 h for 4.5–6 h) · `Career.tonight(save)` → `{cut, races:[ids to drive without light]}`.
- **Cheats.** `Career.cheat(n, world, save)` → words of what was done or null: 1…6 beside the leader of a district, 8 place 2, 9 all cars and parts. The caller rebuilds the car and marks the save.
- **Fairness.** The field stands round the player's build rating (`CAREER.grid`); each race lost in a row and each lost try against a leader makes the next field slower, on Easy more than on the other levels (`help` in `CAREER.grid`, `leader`, `target.drift`). A level may have its own field for a kind of race: `CAREER.grid.easy.kind` (2d: drags on Easy) goes before `CAREER.grid.kind`. Measured with real drives (`tools/pace.js`): 100 points of rating = 3.8 % of time, skill 0 → 1 = 414 points, `CAREER.pacePerPoint` 0.00103, scatter 1.2 %.
- Check: `bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/career-check.js` (10 s); `--log strong 6` a diary, `--waits` the longest waits. Its model (start, luck, minutes, marks) comes from real races: `tools/pace.js --field`, `--times`, `--drift`; run them again when cars, races or the driver change.

## Story (`data/story.js`, `data/hints.js`, `data/finds.js` → `sim/story.js`), session 2f

As built (2f, 3c). Data: `STORY` (90 scenes of 2–5 lines, a strip may have one: the moment, the conditions, the lines), `STORY_IDS`, `STORY_TITLES`, `STORY_RULES`, `CAST` (people who are not on the Board), `RADIO`; `PASSING[leaderId]` = two lines for the way, `FATES` = `[shot, text]` for the ending; `HINTS`, `HINT_IDS`; `HIDES`. How a scene is written is at the top of `data/story.js`. Texts are `{key, params}` for `tr()`; `params.district` is an English key too. Russian and Swedish: `data/texts-story.js`, loaded **after** `lang-ru.js` and `lang-sv.js`, next to `texts-career.js`; it also has the names of streets and places that the riddles use: show those on the map.

```js
Story.ready(save)                      // after Career.start and, after every load, after Career.ready
Story.on(save, name, data) → [scene]   // puts what belongs to the event in the queue; each scene once in a game
Story.next(save, live) → scene|null    // false: a window, only when nothing moves (never in a race) · true: the strip while driving
Story.done(save, id)                   // read or skipped; Story.list(save) → everything to read again
scene = {id, live, title:{key, params}, lines:[{who, name|null, role|null, key, params}]}   // name null = the story itself speaks; tr(role)
Story.radio(save, {weather, tide /* the Low Road is dry */, dark /* district id | null */, cut, district} = Career.now(world)) → {id, who:'pelle', key, params} | null
Story.hint(save, name, {input: Input.device, t /* seconds of play */}) → {id, key, params} | null
Story.near(save, x, z, max = 150) → {id, dist, here} | null   // the nearest hidden thing open for this career; the hour: Career.canFind
HIDES[id] = {x, z, thing, riddle}      // y = City.ground(city, x, z, null).y; thing: what render/ draws there
```

| After | Call |
|---|---|
| `Career.start` + `Story.ready` | `'start'`; when the player gets the wheel `'drive'` |
| the player stops at a place, enters a district, comes into the garage | `'at' {type, id}` · `'district' {id}` · `'garage'` |
| `Career.finish` | `'raceEnd' {won}`, then `'board'` if the place is better; `'street' {words:{street: name}}` if `named` |
| a leader's race, Noor's too: before the start, after `leaderDone` | `'leader' {id}` · `'leaderEnd' {id, won}`, then `'opened' {id}` if `opened`, `'board'` |
| `fit`, `buyCar`, `sellCar` | `'fit'` · `'carBuy'` or, with the old one given in, `'carTrade'`, both `{words:{car: name}}` · `'carSell'` |
| `find` | `'found' {id, built: car !== null}` |
| `Career.day` | `'day'` |
| the Last Lap: before the start, entering a district on the way, after `lapDone` | `'lap'` · `'lapDistrict' {id}` · `'lapEnd' {won}` |

- **Save.** `save.story` also holds `seen, queue, words, hints, radio` (about 1.5 kB). `Save.clean` must keep the whole object `story` as it is, like `career`; `Story.ready` checks and mends it.
- **Radio.** Ask as often as you like: a line comes every 1.5 h of the game (90 s), in turn with the news of the Board, and not again before 36 others. In the 4 h before a power cut the warning comes first, once a day (`now.cut`).
- **Hints.** The names and the moment for each are in `data/hints.js`. The texts name the controls of `core/input.js`.
- **The Last Lap** passes the harbour gate (`low-west`) eastwards, the Low Road goes down on the right: there Viggo turned off, and the lines say "he turned right, you go straight on". `lapDistrict` comes about 1 km before it.
- **Order for the ending:** the five lines of the scene `ending` belong to the shots quay, ferry, (`FATES`), mira, door, end of `ui/film.js`: keep their number and order.
- **Portraits:** `CAST` and rival ids (`'noor-adair'`) are not the short ids of `PEOPLE` in `ui/faces.js` (`noor`); take the part before the hyphen.
- Check: `bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/story-check.js` (10 s); `--log average 3 [--unlucky] [--collector]` prints the story as one player meets it, `--radio` sixty days of Dusk FM, `--saves <file> [child|average|strong seed]` the saves before each leader, before the lap and after the end (for `tools/end-check.js`). It patches the bot out of `career-check.js` and says so if that file has changed.

As built (2b). Numbers in `WORLD`, `TRAFFIC`, `RACE`, `BOT`; the races are our own (`data/races.js`: how to write one is at its top).

World:
- `World.create({city, save, seed, difficulty})`; `World.step(world, input, PHYS.dt)` 120 times a second: the player's car every step, rivals, traffic, collisions, race and clock every second one. **Draw** with `World.alpha(world, car, alpha)`: cars other than the player's move 60 times a second.
- `World.startRace(world, id | def, {rivals:[{id,name,build,skill,style}], level})` → race (without `rivals` a field near the player's rating is made) · `World.endRace(world)` · `World.duel(world, rival)` from where the player is, in traffic · `World.reset(world)` · `World.rewind(world, seconds)` → seconds gone back, 0 = refused (steps of 0.2 s, at most 8 s; car, rivals, traffic and race exactly, the clock goes on; in a race it takes one of `race.rewinds`, never on Hard) · `World.skip(world, hour)` for the garage · `World.autopilot(world, skill | null)` a bot at the player's wheel.
- `world.at` the place it stands at or null · `world.stuck` s of gas without moving (3c: reset by itself after `WORLD.reset.stuck` 2.5 s, a message after `tell` 1.5 s; out of deep water after `sunk` 0.9 s, on the last dry road it drove on, if that is within `dry` 500 m) · `world.view = {x,z,a}` the camera, if it looks another way than the car: traffic never appears or goes in view. `startRace` sets the hour when `def.night` asks for it. 3c: `def.hours: [from, to]` (to may be over 24) ties the hour to the way of the player and leaves out a power cut, `def.weather` fixes the weather, `def.traffic` replaces the number of `RACE.traffic` (0 for the races against leaders and the lap: with cars in the way the better driver in the better car lost 3 of 8 against Elio).
- **Parked cars** (3c): `world.parked` = cars that only stand; `World.park(build, {x,y,z,a})` makes one, `World.stand(car)` puts it back. Outside races the player's car knocks against them, nothing moves them. `StoryView.parked` fills the list; a saved rewind does not hold them.
- `world.save` the save it was made with · `world.dark` the district without light, `world.cut` the plan of this night · `World.duelDef(world, rival)` the race of a street duel (id `duel-<rival>`), at least 60 s for equal cars.
- **Street rivals** (`sim/cruise.js`): at night 1–4 rivals of the Board drive in the open districts, rather those not raced yet. A near one is in `world.traffic` with `kind:'rival'`, `rival` (id) and `build`: draw it with `Car3D`. `Cruise.beside(world)` who can be called now · `Cruise.hail(world)` → `{ok, id, name, say}` or `{ok:false, why}`; the duel starts 2.5 s later and `duel` is emitted. Set `world.calls = true` when the UI counts such a race: then `input.horn` (or `input.lights`) beside a rival calls him.
- No step over 6 ms: routes and driving lines are worked out in slices (longest measured 2.4 ms).
- One hour = 60 s. The weather is a plan by seed and day (`World.weatherPlan`). The Low Road is open below tide level 0.25, a third of the time; `tide.next` = hours until it opens or closes; the sea waits for a race with `def.tide`.

Traffic: `world.traffic` = `[{id, kind:'town'|'sedan'|'estate'|'van'|'lorry'|'bus', colour:0..11, x,y,z,a,pitch, px,py,pz,pa, speed, hl,hw,h, brake, blink:−1 left|0|1 right, hazard, state:'drive'|'loose'|'rest'}]`; objects are reused, so key a model by `id`. `Traffic.signal(city, nodeIndex, roadIndex, world.t)` → 2 green, 1 amber, 0 red, −1 out (power cut). Traffic stays off ramps, the tide road, gravel, stepped lanes and the oval; motorway cars stay on the motorway.

Race:
- `race` also has `gates:[{s,x,y,z,a,w}]` (the last one is the finish; `race.me.gate` the next), `barriers:[{x0,z0,x1,z1,x,z,y,a,w,h}]` to draw (solid through `City.setBarriers`), `order` (cars by place), `me`, `wrong`, `left` (s until it is lost), `gap` (m, chase and duel), `rewinds`, `length`, `loop`, `goal`. `race.path` is `City.route`'s line. `c.dist` = metres along it, `c.chain`, `c.mult` the running drift.
- `def.gates`: node ids, `[x,z]` or `[x,z,'line']`; `laps` 0 = open road; also `halo`, `tide`, `count`, `par:[gold,silver,bronze]` (s of a trial, points of a drift, for a car of the middle rating on Medium); `race.def.par` and `race.par` are those for this car (`Career.targets`).
- `result = {id, kind, place, of, won, medal:0..3, time, best, score, hits, launch, good, shifts, out, dark, par, heats, cars:[{id,name,car,me,time,score,place,guess}]}`; `guess`: the time of a rival still on the way. Trial and drift are driven alone, the place is the medal (4 = none). Money and rating are the career's.
- A drag is best of three heats: state `'heat'` between them, `race.heat = {n, of, won, lost, times, best}`; the handicap of a rival is engine power there, so leave `driver.pace` alone.
- Drag: before "go" the gas holds the needle; 0.52–0.66 is a perfect start; a change up at 0.93–0.995 pushes. A catch-up of at most 6 % engine power (`car.power`), off on Hard.

Changes to earlier parts: `City.route` and `City.follow` also return `legs`; `City.setBarriers(city, list | null)`; `Car` has `power` (× engine) and `kick`, `kickT` (m/s² for s). `Driver`: the bend it is in counts for its speed, not only those ahead; it reaches the speed of a bend 5.5 m before it; `lost` counts from real progress only, and slow jitter against a wall is standing, so it backs out; `style.drift` slides through bends with the handbrake.

Check: `bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/races-check.js` (half a minute; `--full` 1.5 minutes; `--race <id> --log` one race). All checks, two at a time, 1 minute: `bash vesper-drive/tools/cpu4.sh bash vesper-drive/tools/run-order.sh`. Wins of the bot against the field of the career, skill 0.42 Easy / 0.6 Medium / 0.84 Hard: `tools/pace.js --field`.

## Render, sessions 1c, 2a

Order of the files: `materials · sky · light · car-geo · car-parts · car3d · (city view) · camera · scene · studio`. All shapes and textures are made in code (canvas textures, shared materials, `InstancedMesh`, merged geometry per 256 m chunk). `render/` reads the sim and never changes it.

```js
Scene.init(canvas, 'auto'|'low'|'medium'|'high')   Scene.setQuality(level)   Scene.resize(w, h)   Scene.info() → {calls, triangles, geometries, textures, quality, share}
Scene.frame(world, {mode:'near'|'far'|'bonnet'|'orbit', ground:(x,z,y)=>height, free:bool}, dt, alpha)   // sky, light, cars, traffic, camera, picture; free: the camera is left alone
Scene.three /* THREE.Scene for the city */, Scene.renderer
Sky.set({hour, weather:'clear'|'overcast'|'rain'|'fog'|{clear:0.4, rain:0.6}, wet, fog}, dt) → state = Light.now
Sky.at(hour, weather, fog) → the same state as plain numbers {lamps:0..1, day:0..1, wet, fog, fogColor, exposure, light, power, from /* towards the sun or the moon */, …}
Camera.update(car, mode, dt, {alpha, ground})   Camera.hit(0..1)   Camera.reset() /* after a jump to another place */   Camera.look(x,y,z, tx,ty,tz, fov)   Camera.eye
Car3D.make(build, {detail:0 player | 1 rival | 2 traffic, driver}) → Group; userData.update(car|null, {brake, lights:0..1, glow, rev, alpha}), userData.shell.flames [[x,y,z]…] in car space
Car3D.shine(group, Scene.fields, {ground, near}) /* its glows, pools and shadow for this frame */   Car3D.dispose(group)   Car3D.tidy()
Car3D.fleet(id, max) → {mesh, set(i,x,y,z,a,colour,{brake,lights,pitch,roll}), shine(…), end(n)}      // traffic: one call per kind
Studio.show(null, build, {part, hour}), Studio.frame(dt), Studio.part(name), Studio.drag(dx, dy), Studio.hide()   // draws on Scene's canvas instead of Scene.frame
```

- **Signs:** `pitch` > 0 nose up, `roll` > 0 right side down, `wheels[i].steer` > 0 to the right (radians), `spin` grows driving forward, `wheels[i].y` the height of the hub; `car.lean = [pitch, roll, heave]` (optional) moves the body on its springs only. `car.ground` (optional): height of the road under a car in the air, for its shadow.
- **Sizes:** `data/car-shapes.js` › `CAR_SHAPES[id]`: `L, W, H, wheelbase, track, wheelR, wheelW, zF, zR` (nose and tail from the middle between the axles). `CAR_IDS` (ten cars), `TRAFFIC_IDS` (`mini, van, bus`), `CAR_LOOK` (how many variants, names of wheels, patterns, paints). `look.wheels` 0–4, all other look parts 0–3; `paint.b` colours the body below its side line.
- **For the city (2a):** `Materials.ground('asphalt'|'cobble'|'concrete'|'grass'|'sand'|'dirt'|'gravel', {color, puddles})` gets wet by itself; `Materials.wall(name)` (also `brick, plaster, tiles, metal, wood`); `Materials.facade('tower'|'office'|'old'|'brick'|'hotel')` lights its windows one by one; one repeat of a facade is about 15 m (tower 26 m). `new Light.LampField(max)` → `add(x,y,z,colour,size,{when, dir, ground, power})`, `end()`, `group`: glows and wet reflections of any number of lamps in two calls (`when` 0–1: the moment it comes on at dusk). `new Light.PoolField(max, {always:false})` → `add(x,y,z,halfWidth,halfLength,a,colour,{shape:3, power, when})`: light on the road in one call.
- **Quality** changes the kind of materials: what was made before has an old `Materials.version` and must be made again (Scene does it for cars, CityView for the city).

### As built (2a): the city on the screen

Files, in this order after `car3d`: `city-tex` (all pictures in one texture array, painted in code) · `city-pen` (collects quads) · `city-mat` (the materials and the light map) · `city-ground` · `city-houses` · `city-props` · `city-marks` · `effects` · `city-view`; colours, shop names and bills in `data/city-look.js`. All names, signs and buildings are our own.

```js
CityView.build(city, focus?) → Promise(stats)   // slices of VIEW.city.slice ms; may be called without waiting: update() goes on with the work
CityView.update(camera, world, dt, {free, alpha})   // called by Scene.frame; CityView.ready, .stats, .settle(eye) (tools: all at once), .lost(), .dispose()
Scene.frame(world, {mode or cam, state, free, ground}, dt, alpha)   // ground is City.ground of the world when it is left out
Effects.clear()   // after a jump to another place; Effects listens to hit, land, splash
```

- **Chunks are 256 m**, not 250: the light map repeats every 2048 m = 8 × 8 chunks of whole texels (2 m). They come and go four at a time (cells of 512 m): within `VIEW.city.near` full streets and houses, small things within `detail`, all others one simple mesh of ground and one of houses. Work per frame on the road: `budget` ms, more (`hurry`) only when the street under the eye is missing, e.g. after a jump.
- **Light at night** of street lamps, shop windows and neon lies in the light map; houses, ground, water, trees and cars read it. There are no three lights for lamps. `world.dark` = id of a district without power: its windows, lamps, signs and signals go out.
- **Traffic** is drawn by `kind` and `colour` (12 colours in `CITY_LOOK.traffic`), `brake`, `blink`, `hazard`. Nearer than `VIEW.closeUp` m to the eye a car gets a full body with turning wheels, a rival the wheels of a player's car.
- **Patterns** of the paint are the seven of `PATTERNS` in `data/parts.js`; `TRAFFIC_IDS` has six bodies.
- **Pictures and figures:** `tools/city-shots.js` (`SHOTS`, `Q`, `SIZE`, `EXTRA`); `SHOTS=budget` the densest places with 7 cars, `SHOTS=drive` the work per frame, `SHOTS=lost` a lost graphics context.
- **The texture array** is painted one layer a step, and the smaller sizes of a layer are made right after it (`shrink` in `city-tex`), never `generateMipmap` for the whole array: that is one long step. `CityView.stats.slow` names each step of the building over 20 ms.
- **Under the horizon** the sky takes the colour of the fog, so the edge of the far sea is not seen.
- **Auto quality** (`Scene.Pace`, numbers in `VIEW.auto`): slow → the resolution goes down, then a level; a fair pace → one step up as a trial, a failed trial doubles the wait. A level changes only while the car stands (down) or when the garage opens (`Scene.calm()`, down and up); the city is then built again (`CityView.again(eye)`).
- `CityView.share` 0…1 for the loading bar · `Sky.again()` a new picture for reflections, `Sky.drop()` gives the old ones back, `Sky.lost()` only after a lost context · `car.flash` (set by `World.step` from `input.lights`) makes the head lamps of the player flash.
- Rivals farther than `VIEW.rivalFull` are drawn by the simple bodies of the traffic. Bushes on the hills (`VIEW.city.bushes`) are only a picture: they hold no car.

### As built (2i): little garbage, a quick first frame

- **Numbers on their way into a field** travel in arrays, not in new objects: `Light.G` (Float64Array) then `LampField.put(colour)` (G = x, y, z, size, when, power, dir x y z, ground) or `PoolField.put(colour | null)` (G = x, y, z, sx, sz, a, shape, power, pitch, roll, when; null = a shadow). `add(…)` is the same for code that does not run every frame. `Light.turned(array, offset, x, y, z, sx, sy, sz, ax, ay, az)` writes a matrix, `Light.ink(text)` gives a colour parsed once (do not change it).
- **CityPen** draws through one shared array `CityPen.Q`; the colours and layers that `city-ground` puts into a pen are shared too: never write into `pen.c` or `pen.d` in place. `CityPen.take(ground, size)` … `pen.give()` lends a pen with its big arrays.
- **See-through materials are never `DoubleSide`**: three.js draws such a thing twice and looks its program up again in every frame. Cards turn their front to the eye; what is seen from both sides has faces for both.
- **The programs of the card are made behind the title** (`warm` in `city-view`): each material of the town, the sample cars and the effects once, with the lights of the town. A new material that first appears during a race must be on the scene (hidden is enough) before `CityView.ready`, else its first frame waits for the compiler. `CityView.stats.warm` ms, `.programs`.
- `CityView.busy`: a street is being built now. `Sky.set` reckons the light again when the hour has moved by `VIEW.skyEvery`.
- `CityLoad.revive(city)` gives a copied city (worker, structured clone) its functions back; it writes `city.index` anew, with the fields in the order of `City.indexRoads`. `tools/races-check.js` drives such a copy against the plain city to the bit and holds the garbage of a step below a limit.
- **New things in `city.props`** (`sim/city-fill.js`): `stall, cafe, flowers, fountain, statue` on Cathedral Square (`squareOf`), `bale` and clumps of trees on the open slopes (`meadowOf`). All are solid and at least 9 m from a road. The hedges between the fields are bushes: only a picture, a car goes through them. There is no code for things that fly away when they are hit.
- **Side walls**: `CityHouses.bare(block, city)` → which sides of a townhouse nobody stands against; only these get windows, a shop window, an old painted sign or ivy, and a downpipe.
- **Images of lamps on a wet road** (the streaks of `LampField`) lie on the ground where they fall: near the eye that is the ground under the eye, `Light.frame(now, floor)`, not the ground of the lamp. Only lamps nearer than 320 m, less than 26 m up, on ground less than 2 m above that of the eye and seen at a flat angle have one. With the ground of the lamp alone, hundreds of lamps on slightly higher ground put their image right before the camera, and the street went white when the road was still wet under a clear sky (after rain, or after a jump of the clock).
- `SHOTS=light tools/city-shots.js` holds the mean brightness and the share of white points after jumps of the clock with garage visits, and at every place of the town on a wet night; `SHOTS=leak` counts geometries and textures over four garage visits. Both say `FAILED` when something is wrong.
- `Studio.seat(name, shape)` gives the resting view of a part (or `all`) for a car shape, `Studio.place(q, aspect)` the place of the camera for such a view in a picture of that shape: `tools/look-check.js` uses them to test that the whole car (view `all`, from every side) and the spot of each part fit into the picture box, also in a flat one of a phone.

## Events (`Events.on`, `Events.emit`)

`shift {car,gear}`, `hit {car,force,x,z,kind}`, `land {car,force}`, `nitro {car,on}`, `driftStart/driftEnd {car,score}`, `splash`, `count {n}`, `go`, `gate {i,left}`, `lap {n,time}`, `place {n,was}`, `wrongWay {on}`, `putBack {car}`, `chain {car,score,mult,lost}`, `launch {car,grade}` and `shiftGrade {car,grade}` (2 perfect, 1 good, 0), `raceEnd {result}`, `horn {car,x,z}`, `weather {kind}`, `tide {state:'open'|'warn'|'closed',hours}`, `buy {what,price}`, `money {sum}`, `board {place,was}`, `district {id}`, `at {id,type}` / `leave {id}`, `hour {hour}`, `dark {state:'warn'|'on'|'off', district, hours}`, `heat {n,of,win,won,lost,time,rival}`, `hail {id,name,say,seconds}` / `hailOff {id}`, `duel {id,rival,def,race}`, `found {id}`, `radio {who,text}`. Only `ui/sounds.js`, `render/effects.js`, the HUD and `game.js` listen.

## Save (`core/save.js`, key `vesperDrive.v1`)

`{v:1, lang, difficulty, sound:'on'|'off', music, quality, autoGas, credits, cars:[build], now:index, owned:{carIndex:[partIds]}, hour, day, pos, board, done:{raceId:{place,time}}, story:{step, leaders:[], tapes:[], finds:[]}, routes:[{name,gates,wins}], jobs:{day, done:[0..2]}, career:{wins:{district:n}, runs:{raceId:{n,wins,lost,tired,day}}, tries:{leaderId|'lap':n}, streak, mark, lap:null|'won'}, seen:{}, cheated}`. `Save.clean` keeps the object `career` as it is; `Career.ready(save)` checks and mends it. Every field is checked on its own; a broken one gets its default.

## Shell, sessions 1d, 2c, 2h

**Flow** (`game.js`): `Flow.state` = `title, start, drive, talk, pause, settings, map, garage, card, job, board, result`; the world steps only in `drive`. `Flow.world`, `Flow.player()` (the car), `Flow.open(name, data)` puts a screen over the stopped city (a screen that is not defined yet says so), `Flow.drive()` goes back to the city, `Flow.keep()` writes place and hour into the save. The loop calls `World.step(world, input, PHYS.dt)` in fixed steps, then `Scene.frame(world, view, dt, alpha)` (dt 0 while a screen is open) with one reused object `view = {mode, cam /* the same */:'near'|'far'|'bonnet', state, free /* the intro holds the camera */, ground(x, z, y)}`, `HUD.frame(world, dt)`, `Sounds.frame(world, input, dt)`.

More of Flow: `begin(carId, colour)` starts a new game (the old save goes only here), `back()` returns to the screen before or to the wheel, `go(goal)` follows a `go` of the career (`{to:'garage'|'race'|'leader'|'lap'|'board'|'map'|'job'|'call', id, …}`), `race(t)` tells the scenes that wait and starts a trip, `wait(hour)` lets the time pass in the garage, `clock()` copies the hour of the world into the save and calls `Career.day` on a new day, `ended(result)` counts a race. `World.setDifficulty(world, d)` is used when it exists. `Career.cheat(n, world, save)` gives the text of the banner or null; Alt+7 and Alt+0 are done by Flow. `world.route = {pts, x, z, length}` is drawn on the minimap.

**Loading** (2h). The title is painted first; then `Flow.prepare()` builds the city behind it: `CityLoad.start()` (`core/city-load.js`) → Promise of the city, compiled in a worker that is made from the text of the page's own functions (works from `file://`), or by the page when that fails (`CityLoad.by` = `'worker'|'page'`, `why`, `ms`, `share` 0..1). A compiled city may hold plain data, typed arrays, Map and Set, and **only three functions**: `index.cx`, `index.cz`, `nodesNear`, made again after the journey; another one sends the work back to the page. The files `sim/city*.js` may use only `Utils`, `ROAD_KINDS`, `CITY_RULES`, `BLOCK_STYLES` from outside. Then `CityView.build(city, {x, z})`, called with `typeof`, in slices; `CityView.ready`, and `CityView.share` 0..1 if it has one (else its `stats` are read). `Flow.loading` is true while the curtain with the progress is down: no key and no pad gets through.

**Camera joints** (2h). `Flow.eye()` = `Camera.reset()` after every jump: load, start and end of a race, rewind, `putBack`. `hit` and `land` of the player's car go to `Camera.hit`. **Intro** (`ui/intro.js`): 3 s (the Last Lap 8.5 s: `INTRO.lap`) along the grid before a race driven for the first time, the world stands still, `Intro.start(world, trip, mode)`, `step(dt, input)`, `look()`, `stop()`, `on`; not for a duel and not for "Once more".

**Stage** (`ui/stage.js`): the 3D car of the garage and of the start screen in the box `.mid`: `html()`, `show(root, build, part, hour)` after every render, `frame(dt)`, `leave()`, `room()` (false: the flat drawing). It sets the viewport of `Scene.renderer` to the box and gives it back with `Scene.resize`.

**Story on the screen** (3c). `StoryView` (`render/story3d.js`): `frame(world, save, dt)` before every `Scene.frame`, `parked(world, save)` when the wheel is given back outside a race, `quay(world, save)` → stage of the ending `{shot(name, u), step(dt), shots, dispose()}`. It draws the leaders' cars, the lanterns over a won gate and the people along the Last Lap, only what is near. `Film` (`ui/film.js`): `ending(lines, then)`, `look(dt)` → true while it holds the camera, `found(what, then)` the card of a find, screen `career`. `Trips.LAP_WAY` = the districts of the lap in order; `Trips.marks()` has `crown` on won gates and a mark `last-lap` (type `lap`); `Trips.found` = the last find. `Words.need/needs/aim` = the three conditions as HTML, one source for map, Board and card. `Dialog.radio(who, text, params, {shown})`: `shown()` when the strip is really on the screen; only then the scene is done. `FIND_HELP`: within 200 m of a hidden thing Mira says its riddle by radio after 35 s, and the side and the metres 30 s later. New sound `ferry`.

**The way to the end** is proven by `tools/end-check.js` (real page, parts first, second, lap, finds; how to run it is at its top).

**Cost**: `Flow.costs(fresh)` → `{step, draw, stepMax, drawMax, frames}` in ms.

**Trips** (`ui/trips.js`) joins the world to the rules. A trip is `{type:'race'|'leader'|'lap'|'duel', def, rule, rivals, leader, call, out, result}`: `start(t)`, `again()`, `end()`, `finish(result)` (the career counts at once, before the result is shown), `duel(id)`, `field(def)`, `leaderDef(id)`, `lapDef()`, `line(def)` → `{pts, length, loop}` or null. Jobs: `jobsNow()`, `jobInfo(j)`, `take(j)`, `drop()`, `step(dt)`. Also `find(id)`, `marks()` (all signs of the map), `here()`. Two joints to know: `prize` and `rep` of a race are factors for the career but sums in `data/races.js`, so `Trips.rule(def)` leaves the sums out; `pace` of `Career.grid` is put on `driver.pace` after `World.startRace`.

**Guide** (`ui/guide.js`): `scenes(then)` shows the scenes that wait one by one, `hint(name)`, `goal()` puts `Career.next` on the chip, `go({x, z, name} | null)` sets a way of the player's own, `spotOf(go)` → where a goal lies, `frame(dt)`. **Words** (`ui/words.js`): `say({key, params})`, `refusal(r)` (the reason and one button out of it), `rule(def)`, `kind(k)`, `dist`, `secs`. **Plan** paints the city from its data (`paint`, `route`, `line`), **CarArt** draws a build from the side (`html(build)`, then `fill(root)`).

**The first ten minutes** (2d). A new game stands `START_M` metres along the way to the first race and looks down it (`Flow.begin`). Before the first race there is no radio strip, no call and no tip about the city, only what is needed to reach the start (`Guide`, `begun()`); hints keep `STORY_RULES.hintGap` seconds between them. `Guide.ahead(m)` → `{far, turn}` of the way to the goal (metres left, + = to the right; a reused object). **The way stops by itself** on a phone with automatic gas: `Guide.arrive(input)` (called by Flow before each step) takes the gas away and brakes near the place of the goal, numbers in `ARRIVE`, then `Input.halt()`. The place of the goal shows its button from `ARRIVE.reach` metres, the others when the world says `at`: `HUD.place` may be set while `world.at` is null.

**After a race** (2d): the result shows what is new, up to three things that are near with their share, and one big button. `Flow.onward(goal)` ends the race and leads there: the car is brought to the garage or the start, or the map opens. `Words.door(goal)` = the words of that button. "Drive on" (`on`) stays beside it.

**Screens and their data**: `start`; `card` `{district}|{race}|{leader}|{duel}|{lap}`; `result` (the trip); `garage` `{focus: go}` or `{id, type}` of a place; `map` `{aim}`; `board` `{id}`; `job` `{id}`. The garage and `start` show the car through **Stage**.

**Pieces**: `UI.define(name, {html(data), after(root, data), acts, key(e), frame(dt), leave(), back})`, `UI.open(name, data)`, `UI.close()`, `UI.dialog(def, data, wait)`, `UI.confirm(text, yes, then)`, `UI.toast(text, 'warn'|'cheat')`; pieces `UI.btn(act, label, {cls, arg, def, glyph, spend, off, title})`, `UI.seg`, `UI.difficulty()`, `UI.count`, `UI.credits`, `UI.time`, `UI.clock`. A press on `[data-act]` calls `acts[act](arg, element)`. Space and Enter press `data-default`; arrows, Tab and the pad move the focus. **Whatever costs money or cannot be undone gets `spend: true`**: a click, a tap, or two presses of the pad's A.

**HUD**: `HUD.goal({text, params, x, z, said, job()} | null)` (`said`: the text is translated already), `HUD.message(text, 'good'|'bad', s)`, `HUD.big(text)`. A place is entered by the events `at {id, type}` / `leave`. **People**: `PEOPLE`, `Faces.svg(id, size, 'calm'|'glad'|'cross')` with ids `mira noor iris tomas juno elio berta sunny pelle`; `Dialog.talk([{who, text, mood, params, name, role, title}], then)`, `Dialog.radio(who, text)` or the event `radio`.

**Street duels**: `Trips.step` keeps `world.calls` true while no job is running; near a rival who can be called `HUD.place` is `{type:'rival', id, name}` and `Flow.act()` calls `Cruise.hail`. The event `duel` makes the race the player's trip `{type:'duel', street:true, …}`, so it is counted and paid like the others.
**The day**: `Career.now` writes the day of the clock into the save, so `Flow.clock()` compares with the day it has counted, not with `save.day`.
**Input**: `Input.read(dt)` → `{steer, gas, brake, hand, nitro, shift, manual, horn, lights, pressed:{act, map, camera, rewind, pause}}`; keys turn the wheel in about 0.1 s, the car filters by speed. `shift` is given to one step only and waits for it on a fast screen. `lights` (L, right stick) flashes the lamps: beside a rival it calls him, like the horn. `Input.device` = `keys | touch | pad`. **Automatic gas waits** (2d) for the first finger of every drive: setting `Input.driving` and `Input.halt()` bring the rest back, a finger on the stick or `Input.go()` (a race) ends it; `Input.waiting` shows the stick in its place.

**Sound**: `Audio.play(name, {k, volume, pan})`, `Audio.engine(state | null)` with `{voice, rpm, load, boost, big, nitro, speed, slip, surface, wet, air}`, `Audio.rival`, `Audio.rain(k)`, `Audio.music('day'|'night'|'race'|'garage'|null)`; one master gain, 0 when the sound is off. `voice` = `four | six | eight | electric` from `CARS[id].voice`, else `CAR_VOICE`. Hit force is taken as m/s (12 = full), landing 10 = full.

**Save**, added fields: `manual` (gearbox); `music` is `'on'|'off'`; `pos` is `{x,y,z,a}` or null, and null means there is no game to continue; `hints` (true); a route `{name, gates, wins, laps, district}`; `seen['gate-<district>']`: the player has stopped at that gate and may start its races from the map.

**Texts of the data** (places, races, cars, parts, paints) are translated in `data/texts-screens.js`; a new name there needs a line in it, `tools/screens-check.js` finds what is missing or unused.

**The real page** is played by `tools/play-check.js` (keys, touch, feel; how to run it is at its top).

**Stubs**: `tools/stub.html` is `index.html` with `tools/stubs.js`: only `Scene` is a stand-in on `window`, a real one declared with `const` hides it. Keep both lists of scripts equal. `Stub.race(kind, after)` puts a real race on the road, `Stub.run(skill, ms)` lets a bot drive it faster than the clock, `Stub.quiet()` ends the talks that wait. `UI.def(name)` gives a check the helpers of a screen.
