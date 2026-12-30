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
Collisions: with the city through `City.hits` (3 circles per car, slide along walls, lose speed by the angle, never get stuck), between cars through `Cars.collide(list)`. The car is fun first: quick turn-in, a drift starts with handbrake or a lift and is held with steering and gas, landings are kind.

As built (1b). Data: `CARS`, `CAR_IDS`, `CURVES` (`data/cars.js`); `PARTS`, `PART_IDS`, `KINDS`, `TUNE`, `LOOK`, `LOOK_IDS`, `PAINT_KINDS`, `PAINTS`, `PATTERNS`, `GLOW`, `LAMP_COLOURS`, `TINT` (`data/parts.js`); numbers in `PHYS`, `BOT`, `RATING`. Names and texts there are English keys for `tr()`.
- **Signs.** `car.a` grows to the left, so steering right gives `w < 0`. `slip` and `drift.angle` > 0: the nose points to the right of the way it moves. `pitch` > 0 nose up, `roll` > 0 right side down: `rotation.set(-pitch, a, roll, 'YXZ')`. `car.y` is the road under the car at rest. `wheels[i].x` > 0 is the **left** side (car space of a model facing +z), `y` the wheel's centre, `steer` its `rotation.y`, `spin` its turned angle, `slip` 0..1 for smoke and tyre noise.
- **Kinds** work only at level 3 (`Build.kindOf(build, part)`). `stats` also has `pull` (s from 80 to 160 km/h), `gears`, `redline`, `powerAt`, `lamps` (m), `nitro {push,time}` and `c`, the compiled numbers for the car only. `top` km/h, `power` kW, `grip` side grip in g, `drift` 0..1.2.
- `Build.level(carId, level, kinds)` all parts at one level (rivals) · `Build.dyno(build)` → `{curve:[[rpm,kW,Nm]…], run:[[s,km/h]…], stats}` · `Build.price(what, level, carId)`: a part or look id with its level, or `'paint'` (kind), `'twotone'`, `'pattern'` (id), `'glow'`, `'lamp'` (hex), `'tint'` (0..2), `'car'`.
- `Car.place(car, {x,y,z,a,speed})` · `Car.rebuild(car, build)` new parts on the spot · `Car.snapshot(car, array)` / `Car.restore(car, array)` for the rewind, exact · `Car.sideGrip(car)` m/s² · `Car.steerFor(car, curvature)`. More fields: `nitroOn`, `hand`, `draft` 0..1 (slipstream, needs `env.others`), `spinning` 0..1, `sunk` (in deep water: the world puts it back), `water`, `surface`, `road`, `lastAir`, `mass`, `hw`, `hl`. Gear 0: standing with the handbrake on, the engine turns free (the grid).
- `Cars.collide(list)` once a step after all moved; anything with `x,y,z,a,vx,vz,w,mass,hl,hw` may be in the list (traffic too). `hit` also carries `prop` or `other`; `driftEnd` also `time`; `shift` also `up`.
- `City.hits`: the normal points from the wall to the car, `depth` > 0 is the overlap; the car first asks once with a circle round the whole car, then for three small ones.
- `Driver.create({path, loop?, skill, style, seed, pace?})` works out the driving line once. Read `driver.s` (m, grows over laps), `lap`, `done` (end of an open path), `lost` (s without progress); set `driver.pace` 0.9…1.08 to keep a field together. `Driver.input` returns an object it reuses; call it once per step.
- Check: `bash vesper-drive/tools/cpu4.sh node vesper-drive/tools/feel.js` (10 s), on the made-up ground of `tools/test-ground.js`.

## World and races (`sim/world.js`, `sim/traffic.js`, `sim/race.js`, `sim/board.js`, `sim/career.js`), sessions 2b–2c

```js
World.create({city, save, seed}) → world = {city, player:{car}, rivals:[…], traffic:[…], race:null|race, clock:{day, hour:0..24}, weather:{kind, wet, fog}, tide:{level:0..1, open:bool, next:h}, dark:null|district}
World.step(world, input, dt)
race = {def, kind, state:'grid'|'count'|'run'|'done', t, path, laps, cars:[{car, name, rival, lap, s, place, done, time, score}], result}
RACES (data/races.js): {id, name, kind:'circuit'|'sprint'|'drift'|'drag'|'trial'|'chase'|'duel', district, gates:[nodeIds or [x,z]], laps, night:null|bool, rating:[lo,hi], prize, rep}
Board.create(seed) → {rows:[{id,name,car,rating,style,mood,district}] /* 100 */} ; Board.day(board, rng) ; Board.result(board, a, b)
```

## Render, sessions 1c, 2a

`Scene.init(canvas, quality)`, `Scene.setQuality('low'|'medium'|'high'|'auto')`, `Scene.resize(w,h)`, `Scene.frame(world, view, dt, alpha)`; `Sky.set({hour, weather, fog})` → also gives `Light.now` (sun, ambient, lamps 0..1, exposure); `Car3D.make(build, {detail:0..2})` → `THREE.Group` with `userData.update(car, {brake, lights, hour, glow})`, wheels turn and steer; `Car3D.dispose(group)`; `CityView.build(city)`, `CityView.update(camera, hour, wet, dt)`; `Camera.update(car, mode, dt)` (`near`, `far`, `bonnet`, `orbit`); `Studio.show(canvasOrScene, build, {part})` the garage view. All shapes and textures are made in code (canvas textures, shared materials, `InstancedMesh`, merged geometry per 250 m chunk). `Scene.info()` → `{calls, triangles}`. `render/` reads the sim and never changes it.

## Events (`Events.on`, `Events.emit`)

`shift {car,gear}`, `hit {car,force,x,z,kind}`, `land {car,force}`, `nitro {car,on}`, `driftStart/driftEnd {car,score}`, `splash`, `count {n}`, `go`, `gate {i,left}`, `lap {n,time}`, `place {n,was}`, `raceEnd {result}`, `buy {what,price}`, `money {sum}`, `board {place,was}`, `district {id}`, `at {id,type}` / `leave {id}`, `hour {hour}`, `found {id}`, `radio {who,text}`. Only `ui/sounds.js`, `render/effects.js`, the HUD and `game.js` listen.

## Save (`core/save.js`, key `vesperDrive.v1`)

`{v:1, lang, difficulty, sound:'on'|'off', music, quality, autoGas, credits, cars:[build], now:index, owned:{carIndex:[partIds]}, hour, day, pos, board, done:{raceId:{place,time}}, story:{step, leaders:[], tapes:[], finds:[]}, routes:[{name,gates,wins}], jobs, seen:{}, cheated}`. Every field is checked on its own; a broken one gets its default.

## Shell, session 1d

`Flow` (`game.js`): states `title, drive, map, garage, card, result, pause`; `UI.open(name, data)`, `UI.close()`; `HUD.frame(world)`; `Input.read()` → `input` plus pressed actions `{act, map, camera, rewind, horn, pause}`; `Audio.engine(car)`, `Audio.play(name, {volume,pan})`, `Audio.music(mood)`; one master gain, 0 when the sound is off. Space and Enter press the marked safe button of a screen.
