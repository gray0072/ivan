# The code: modules, state, events

Plain scripts in the order of `index.html`: `lib/`, `constants.js`, `data/`, `core/`, `sim/`, `render/`, `ui/`, `game.js`. `constants.js`, `data/`, `core/{utils,events,i18n}.js` and `sim/` have no DOM, no drawing and no sound: `tools/sim-load.js` runs them in Node.

## Conventions

- World: metres; **x east, y up, z south**; the sea is y = 0. `heading` in radians, 0 = north (−z), clockwise; forward = `(sin h · cos p, sin p, −cos h · cos p)`. `pitch` up is positive, `roll` right is positive.
- `rnd()` / `rand(a, b)` from `core/utils.js` is seeded (`seedRnd(n)`) and is the only randomness in `sim/`.
- Every tuning number is in `constants.js`; everything the player reads goes through `tr()`; data files hold the English text.

## Shared state (`sim/state.js`)

- `G` — the run: `mode` (`menu`, `play`, `pause`, `choose`: endless mail waits for the choice of a letter, `over`), `kind` (`story`, `endless`, `free`), `mission`, `stepIndex`, `time`, `difficulty`, `D` (its row), `stats`, `score`, `combo`, `cheated`, `env`.
- `P` — the plane: position, `heading`, `pitch`, `roll`, `speed`, `vy`, `hp`, `hpMax`, `boost` (0–1), `state` (`ground`, `takeoff`, `fly`, `rollout`, `crashed`), `lock` (the locked target), `cargo`, `invuln`.
- `CTRL` — the wish of the player or a bot for this frame: `turn`, `climb` (−1…1), `boost`, `fire`, `action` (true for one frame).
- `targets[]` — everything that can be shot or drawn moving: `{ id, kind, x, y, z, heading, r, hp, … }`, kinds in `TARGET_KINDS`. `bullets[]`, `drops[]`, `shots[]` (enemy fire). A step adds its own drawable things to `props[]` (`{ kind, x, y, z, r, … }`: rings, fires, boats, marks, searchlights).

## Props: what the steps put into the world (chapters 1 and 2)

`props[]`, drawn by `render/`, never changed there. Every prop has `kind, x, y, z`; `heading` as the plane's. A step adds its props at its start and takes them away at its end (`clear`). A prop's `state` changes in place: the renderer reads it each frame.

| Kind | Fields | How it looks |
|---|---|---|
| `ring` | `r` (inside radius), `heading` (flown through along it), `state` `next` / `later` / `done` / `missed`, `boost` (refills the tank: **blue**), `finish` (the race's last one: chequered) | a hoop standing upright; `next` glows, `done` bursts and fades, `missed` turns grey |
| `mark` | `r`, `state` `next` / `later` / `done`, `hit` `bull` / `good` / `null`, `on` `land` / `boat`, `heading` | a target painted on the ground: a circle of `r`, the bull's-eye of `0.35 r0` (`r` grows after misses, `r0` does not); a post with a flag; `on: 'boat'`: it moves, a flat ferry carries it (do not draw a second boat) |
| `fire` | `r` (grows with the size), `size` 0–1, `state` `burn` / `out` (keeps smoking for a while), `fresh` (has just started: 1 → 0) | flames and a smoke column seen from far |
| `scoop` | `r` | a ring of orange buoys on the water: the place to skim |
| `bag` | `r` (the catching radius), `state` `fall` (under a parachute), `sea` (floats), `lift` (hangs under a small white balloon above the boat) | a brown mail bag, a soft glow so that it is found |
| `boat` | `r`, `heading`, `state` `idle` / `sail` | the Post's little boat, brings lost bags back |
| `rival` | `heading`, `pitch`, `roll`, `speed`, `boosting`, `state` `wait` / `race` / `won` / `lost` | the red plane, trail when `boosting` |

**Targets** of these chapters (`targets[]`): `balloon` (`color` 0–5, `prize` `coins` / `boost` / `heart` / absent: draw a small sign on it), `gold` (the same, golden; `flee`: it is running away, with a little propeller), `thief` (a grey drone with claws; `heading`, `roll`, `bag` true: the bag hangs under it, `dodging` 0–1: jets to the side).

**Drops** (`drops[]`): `{ kind, x, y, z, vx, vy, vz, heading, t, landed }`; `parcel` (a small box on a little parachute), `water` (one blob of a pour), `raft`. When it touches the ground or the sea `landed` becomes true and it lies there for `DROP_KINDS[kind].stay` seconds; a step reads `d.landed && !d.used` in the same frame and sets `d.used`. `Drops.release(kind)`; `Drops.aim(kind)` → `{ x, y, z, t }`, the point where one released now would land (for the HUD and the scene; `null` when the step drops nothing).

`P.cargo`: `null` or `{ kind: 'parcel' | 'water' | 'bag', fill: 0–1, n }`. `P.skim` (0–1): the water is being scooped now. `P.wake`: in the rival's slipstream.

## Props of chapters 3 and 4, of endless mail and free flight

Same rules as for the first chapters: `kind, x, y, z`, changed in place each frame, read only by `render/`.

| Kind | Fields | How it looks |
|---|---|---|
| `tower` | `heading`, `len` (length), `r`, `state` `calm` / `alarm` / `dark` (its lamp is shot out) | a small airship with the Baron's face, held by a cable straight down to a buoy on the sea; red lights in `alarm` |
| `beam` | `heading`, `pitch` (below 0: down), `length`, `angle` (half the cone, radians), `seen` 0–1 (how much the plane is noticed), `state` `sweep` / `hunt` / `off` | a cone of light from its point along heading and pitch: yellow, turning red with `seen`; the wide end soft; a pale patch where it meets the sea |
| `lantern` | `r`, `state` `next` / `later` / `done` | mission 7's way: a fisherman's little boat with a paper lantern; `next` shines bright green and blinks |
| `boat` | as before, and `state` `lost` / `found` / `saved`, `look` `fisher` / `sail` / `yacht` (the Baron's: white, gold) | lies still in the fog, rocks on the waves; `saved`: a raft beside it, waving people |
| `flare` | `t` 0–1 (its life) | a red star that climbs over the fog and fades, seen through the fog |
| `raft` | `heading`, `state` `float` | an orange raft that landed at a boat |
| `rock` | `r`, `vx, vy, vz`, `spin`, `t` 0–1 (share of its flight), `sx, sy, sz` and `sr` (its shadow: a dark red disc on the ground or the sea that closes to `sr` as `t` grows), `state` `fly` / `splash` | a glowing black rock with a smoke trail |
| `cloud` | `r`, `inside` 0–1 (the plane is in it) | a dark ash cloud, soft and round |
| `friend` | `heading`, `r`, `hp`, `hpMax`, `hurt` 1→0 (just hit), `happy` 1→0 (the children wave), `state` `fly` / `safe` | the school's hot-air balloon: a rainbow, a basket with children, a patch for each lost `hp` |
| `colossus` | `heading`, `pitch`, `roll`, `len` (300), `r` (the hull's radius), `fall` (the banner cut off: `{ t, x, y, z, heading }`, sails down), `state` `proud` / `sinking` / `towed` / `down`, `wreck` 0–1, `flash` 1→0 (a part has just gone), `banner` (the number of its ropes left, 0: gone), `sway` (the banner's swing, radians) | the giant airship, gold and purple, a moustache on the bow; smoke with `wreck`; the banner LOOK AT ME hangs under the belly on 4 ropes; its middle is the prop's point |
| `hook` | `r`, `heading`, `state` `next` / `done`, `i` | a rope loop on a pole at the airship's side; `done`: a rope goes from it to the Swift's tail |
| `bolt` | `r`, `y` (the ground), `t` 1→0 (the warning), `state` `warn` / `strike` | `warn`: a flickering violet circle on the sea with a thin pale column up to the clouds; `strike`: lightning down that column, the flash |
| `feather` | `r`, `index`, `heading` | a large golden feather, slowly turning, a glow seen from far |

**Targets**: `drone` (red, a propeller on each side and a big eye; `heading`, `pitch`, `roll`, `aim` 0–1: its eye glows before it shoots), `carrier` (a fat drone, twice as big, a hatch behind; releases drones), `lamp` (a `tower`'s searchlight), `engine` (the Colossus: a propeller pod; `heading`, `side` −1 / 1, `hurt` 1→0), `cannon` (the Colossus: a hatch in the hull; `nx, ny, nz` its direction, `open` 0–1, `charge` 0–1 glows before it fires, `shield` true while it is closed), `rope` (the Colossus: a thick knot where a rope of the banner is tied). A target of the airship moves with it and has `solid: false`.

**Enemy shots** (`shots[]`): `{ id, x, y, z, vx, vy, vz, r, life, color }` — a big bright confetti ball, seen from far.

`G.wind`: `null` or `{ x, z, gust }` — metres per second, `gust` 0–1 (for the rain, the streaks and the HUD). `G.env` may change during a flight: the event `env`.

**What the HUD can show** besides `text, n, of, timeLeft`: `progress()` also gives `alert` 0–1 (mission 7), `signal` 0–1 and `bearing` (radians from the nose, right is positive; `null`: not known) (8), `action` (the English label of the action button, only while it is useful), `bar` `{ text, v }` with v 0–1 (the friend's or the enemy's health). A goal of a mission may have `text`: show it instead of a text made from its type.

**A step of chapters 3 and 4** keeps its radio lines in `lines: { key: [[who, 'text'], …] }`, said once by `tell(s, step, key)` (`sim/story.js`, with the other small helpers). `Enemies` (drones, carrier, `shots[]`), `Weather` (wind, gusts, lightning), `Colossus` (the ship's places, its hull) are shared by the steps and by endless mail; a step that uses `Enemies` calls `Enemies.update(dt)` once a frame. `sim/free.js` joins `Sim.update`.

**The drop's ring** is drawn in the world (`Models3D.dropPoint`), not by the HUD.

**A big moment** (`G.show`, `Mission.show(kind, o, s)`): `{ kind: 'colossus' / 'bolt' / 'point', x, y, z, r, t, s }` for `s` seconds the picture looks at the thing from outside, the plane, the bullets and the targets wait, the step goes on. The HUD shows only the radio then (`body.watching`), as after the end of a mission.

**A landing nobody asked for** never holds a mission: `Mission.update` sends the plane off again, unless the step lands by itself (`Steps.<type>.lands(s, step)`). `tools/stray-check.js` tries it in every step. **Inside `Targets.move` a target leaves with `t.dead = true`**, never with `dropTarget` (the list is being walked).

**Endless and free** have no mission: `Endless.start(difficulty, seed, day)` (`day`, `'2026-12-30'`: the mail of the day, `sim/daily.js`; `Endless.finish(quiet)`: the pilot goes home, a run with a letter delivered is paid like any other, once), `Free.start(difficulty)`; `G.step.type` is `endless` / `free`, so `Mission.nav()` and `Mission.progress()` work as in the story.

## Modules of the simulation

`Terrain.height(x, z)`, `.isWater`, `.islandAt`, `.runwayAt(x, z)`; `Plane.reset/update/damage`; `Guns.update`; `Targets.add/update/remove/hit`; `Drops.release/update`; `makeTrack(points, loop)` (a spline measured in metres: races, rounds); `Mission.start(id, difficulty)`, `.update(dt)`, `.nav()`, `.progress()`, `.goalText(goal, difficulty)`, `.goalMet(goal)`, `.say(lines)`, `.note(n)` (a step calls it after its n-th ring, parcel…: says `step.at[n]`), `.checkpoint()`; `Steps.*`; `Endless`; `Progress` (the save); `Sim.update(dt)` calls them in order.

### What the HUD reads

- `Mission.progress()` → `{ text, n, of, … }`, shown as `tr(p.text, Object.assign({}, p, p.params))`. More by step: `action` (`drop`, `pour`: show the action button), `fill` (the water tank 0–1), and in the race `place` 1 / 2, `gap` (metres, positive: the red plane is ahead), `me` and `rival` (0–1 of the course: two dots on a line), `count` (3, 2, 1 before the start).
- `Mission.nav()` → `{ x, y, z, kind }`, kind `ring`, `balloon`, `gold`, `mark`, `scoop`, `fire`, `thief`, `bag`, `gate`, `runway`; `target` is the target meant; `aim` is only for the bot and the approach path.
- A goal: `{ type, text, … }`; its words are `Mission.goalText(goal, difficulty)`. Types: `time` (`s`, times the difficulty's `time`), `damage` (`n` at most), `pops`, `landing` (`grade`), `stat` (`G.stats[key]` at least `n`), `max` (`G.stats[key]` at most `n`). The stats: `newStats()` in `sim/state.js`.
- Coins found on the way (`G.stats.coins`, event `coin`) are added and saved by `Mission` itself; `missionDone.coins` includes them.

### The help of the difficulty (`DIFFICULTY.assist`, `sim/plane.js`)

On the approach: hands off, the plane turns to the centre line, a hand on the stick is only leaned there; too high over the runway it sinks by itself; the flare is soft. Elsewhere: a cushion of air (`CUSHION_Y`) over land and sea, lower over the water while the tank fills (`SKIM_Y`). None of it on Hard.

## Events (`GameEvents.on(name, fn)`)

| Event | Data |
|---|---|
| `radio` | `{ who, text, params, idle }` — the UI queues and shows; `idle`: a joke of the moment, dropped when the next step begins (of the others the last `RADIO_KEEP` are still said) |
| `hint` | `{ text, teach }` — a control explained now; `teach`: `turn`, `climb`, `boost`, `fire`, `drop`, `scoop`, `pour`, `land`: the UI shows the key or the button of this device |
| `stepStart`, `stepDone` | `{ step, index }` |
| `ring` | `{ x, y, z, n, of, center, boost }` — `center`: through the middle |
| `shot` | — |
| `hit`, `pop` | `{ target, points, combo }` |
| `lock` | `{ target }` |
| `enemyShot` | `{ x, y, z }` |
| `damage` | `{ hp, by }` (`ground`, `sea`, `shot`, `target`, `rock`, `lightning`) |
| `crash`, `respawn` | `{ x, y, z, water }` |
| `takeoff`, `touchdown`, `landed` | `{ field, grade }` (`perfect`, `good`, `bumpy`) |
| `drop`, `dropHit`, `dropMiss`, `scoop`, `scoopFull` | `{ x, y, z, kind }` |
| `dropLand` | `{ x, y, z, kind, water }` — any drop touches down |
| `dropHit` | also `{ grade: 'bull' / 'good', points }` |
| `group` | `{ x, y, z, n, of, chain, points }` — a group of balloons is done; `chain`: popped without a break |
| `prize` | `{ prize: 'coins' / 'boost' / 'heart', x, y, z }` |
| `raceCount`, `raceGo` | `{ n }` 3, 2, 1 / — |
| `racePlace`, `raceEnd` | `{ place }` 1 or 2, when it changes / `{ won }` (lost: the step starts again by itself) |
| `ringMiss` | `{ x, y, z }` — a race's ring flown past |
| `fireOut`, `fireNew` | `{ x, y, z, left }` / `{ x, y, z }` |
| `bagFall`, `bagCatch`, `bagLost` | `{ x, y, z, n, of }` |
| `coin` | `{ n }` |
| `missionDone` | `{ mission, level, stars, goals, coins, stats, score, time, bonus, was, newScore, newTime, paints }` — `level`: the one it counts for (`G.paid`); `stars`: collected on it now; a goal: `{ goal, met, had }` (now / in a flight before); `bonus`: `[{ key: 'landing' / 'hits' / 'time', n, … }]`, already in `score`; `was`: this level's log before (`null`: the first time); `paints`: earned with this flight |
| `missionFailed` | `{ mission, why }` |
| `env` | `{ env }` — the sky changes |
| `alarm`, `alarmOver` | `{ n }` — mission 7: seen by a searchlight / — |
| `enemyWave` | `{ n, of, x, y, z }` — drones come from there |
| `friendHit`, `cheer` | `{ hp, hpMax }` / `{ x, y, z }` — the children are happy |
| `boatFound`, `boatSaved`, `flare` | `{ x, y, z, n, of }` |
| `nearMiss` | `{ points, n }` — a rock went past close |
| `rockLaunch`, `rockSplash` | `{ x, y, z }` |
| `bossPhase`, `bossPart` | `{ n }` / `{ kind, left, x, y, z }` |
| `hook`, `gust` | `{ n, of }` / `{ x, z }` — a gust starts |
| `boltWarn`, `bolt` | `{ x, y, z, near }` — near: 0–1; `boltWarn` also `on`: the plane flies into it |
| `fireWet`, `pourMiss` | `{ x, y, z }` — a whole pour made a fire smaller / hit none |
| `sceneLost`, `sceneBack` | — the graphics were taken away: `game.js` pauses and shows a word / they are back |
| `feather` | `{ index, n, of, coins }` |
| `endlessLeg` | `{ leg, from, to, letter, grade, points, spare, neat }` — a letter is delivered; `spare` seconds became points, `neat` good landings in a row |
| `letterChoice` | `{ list: [{ letter, to, dist, seconds, points }, …], leg, neat, stamp }` — which letter next? The listener sets `G.mode = 'choose'` at once and later calls `Endless.choose(i)`; when the mode stays `play`, the first is taken |
| `letterTaken` | `{ letter, to }` — off to the next airfield |
| `endlessTime` | `{ s }` — a golden balloon gave seconds |
| `dayStamp` | `{ day, paints }` — the stamp of the day, at the landing with letter `DAILY.letters`; its coins and paints are saved at once |
| `endlessDone` | `{ score, record, legs, best, coins, day, stamp }` — record: true for a new one; `day`: it was the mail of the day, `stamp`: it was won in this run, `paints`: the paints it earned; `coins` count the stamp's too |

## The screens, the controls and the sound (`ui/`, `core/input.js`, `core/audio.js`)

- **`Flow`** (`ui/flow.js`) is the way through the game: `mission(id, { read, cheat })`, `other('endless' | 'daily' | 'free')`, `letter(i)`, `again()`, `menu(screen, arg)`, `pause()`, `resume()`, `setDifficulty(d)`. The mode buttons appear when `Endless` / `Free` exist. A level changed in the pause counts at once (not in an endless run: its record belongs to the level it was started on).
- **`Screens.<name>`** = `{ draw(arg) → element, back(), after(el, arg), leave(), lang }`; `UI.open(name, arg, sudden)` shows one at a time over the scene, `UI.close()` returns to the flight. `title`, `missions` (the map and the briefing card), `workshop`, `pause`, `result`, `failed`, `mail` (the mail room), `letters` (the choice), `endless`. A button marked `def` is pressed by Space and Enter, never one that spends coins. `sudden`: the screen opened by itself, so the keys are ignored for `MENU_KEY_GUARD_S`.
- **One tap starts the first mission** (and, when the story is done, any): its briefing comes as a telegram over the runway (`HUD.telegram`), and the plane waits (`P.hold`) until a touch or a key, `BRIEF_S` at most. Every later mission starts from its card on the map (`Flow.brief(m)`): there the briefing is read in peace, and the radio of the first seconds is not late.
- **In the air the middle of the sky stays free:** the goal bar is one line (the sentence for `TASK_S` when it is new, then the step's sign from `Art.task(type)` and the count; the sentence comes back after `TASK_AGAIN_S` without progress), the radio is small at the left edge, the big words come one after the other under the goal bar, a hint stays at the bottom for `HINT_S` or until it is done. `ui-shots.js` checks it, and that the sentence of every step's `progress()` fits. A new type of step needs its sign in `Art.task`.
- **`Radio`** shows one line at a time, by `RADIO_CHAR_S` of the level: on Easy long enough for 90 words a minute, faster while a line of the story waits; the last two (`Radio.heard`) are on the pause sheet; at a `stepStart` the lines still waiting are dropped: they are about the step before. A crash brings a joke from Bolt.
- **`HUD`** reads `Mission.progress()` and `Mission.nav()` once a frame and writes only what has changed. A hint with `teach` shows the keys, or on a touch screen the first time what the thumb does; it goes when the player has done it, and comes back once when it was not tried. Needed from the renderer: `Scene3D.project(x, y, z)` → `{ x, y, front }` in CSS pixels; optional `Scene3D.menuScene(dt)`, `Scene3D.view`.
- **`Input.read()`** fills `CTRL`; the listeners are on the document, so a replaced canvas loses nothing. `Settings` (`difficulty`, `sound`, `view`, `invert`, `tilt`; event `setting`) keeps the choices.
- **`Snd`** makes the sounds (`tone`, `noise`, the engine, the music's moods `menu`, `day`, `night`, `danger`), `Sounds` decides which event makes which. A hidden page pauses the flight, stops the loop and suspends the audio.
- **The pilot's log:** `Progress.logOf(id, level)` → `{ stars, met, score, time }` or `null`, `.starsOn(id, level)`, `.finished(level)`, `.missionDone(mission, { met, score, time })`, `.nextMission()` (for the level `G.difficulty`).
- **An earned paint** has `need: { kind, n, text }` instead of a price. A new kind is one function in `Progress.NEEDS` (kind → how much is there); after anything that can earn one call `Progress.winPaints()` (→ the paints won just now, then `Progress.save()`). `Progress.need(p)` → `[have, of]`, `.earned(p)`, `.nextPaint()`. The workshop has room for eight of them. `UI.open('workshop', { from, arg, tab: 'paints', at: id })` shows one.
- **The shop:** `data/upgrades.js`; `Progress.price`, `.buyUpgrade`, `.usePaint` (event `paint`), `.nextUpgrade`. After a change of a price or a pay run `tools/shop-check.js`.
- **Checks:** `tools/run-order.sh` (all without a browser); `tools/sound-levels.js` (a steps file for `tools/cdp.js`: how loud each state and event is, without a loudspeaker); `tools/ui-shots.js` (a steps file for `tools/cdp.js`: every screen at three sizes and in three languages, nothing cut, covered or under 40 px, a start by real taps, the keys, the hidden page, the cheats).

## The 3D world (`render/`)

Reads the simulation, never changes it. three.js r147 without addons; colours in the vertices, no textures but the Colossus's banner and the map of the depths of the sea.

| File | What it does |
|---|---|
| `kit3d.js` | the shared materials, `Kit.Builder` (joins coloured primitives into one geometry; a vertex colour's alpha says how much the face shines by itself: `Kit.GLOW`), `Kit.pool` (one instanced mesh per model, filled again each frame) |
| `sky3d.js` | `ENVS`: the looks `morning`, `day`, `evening`, `night`, `fog`, `ash`, `storm`; the dome, the sun, stars, clouds, rain, ash, `Sky3D.lightning()` |
| `terrain3d.js` | the land from `Terrain.height` in chunks of 800 m with two levels of detail, fields, cliffs, the airfields, the sea's shader; keeps trees off the marks, fires and ring lines of `MISSIONS` |
| `landmarks3d.js`, `scenery3d.js` | `LANDMARKS` as models; trees, flowers, lamps (`Lamps.add`), sails, the wheel, the beam, boats, gulls, the volcano's smoke |
| `models3d.js` | every `kind` of `targets[]`, `props[]`, `drops[]`, `shots[]` (tables `TARGET`, `PROP`), the planes, the arrows of the approach; an unknown kind is a pink marker. **A new kind:** a `def(…)` for its model and a function in the table |
| `effects3d.js` | confetti, smoke, splashes, tracers, trails, streaks, the shadow, the shake; started by the events |
| `cockpit3d.js`, `scene3d.js` | the pilot's seat; the camera, the slices of building, a frame |

`Scene3D`: `init(canvas)`, `resize()`, `render(dt)` (dt 0: a pause), `setEnv(name, now)` (soft; at once with `now` and whenever a run starts), `menuScene(dt)`, `view` = `'cockpit'` / `'chase'`, `project(x, y, z)` → `{ x, y, front }` in CSS pixels (behind the camera `x`, `y` still show the side to turn to), `setQuality('high' | 'medium' | 'low')`, `stats()` → `{ calls, triangles, left, px }`. In `G.mode` `over` and after a crash the camera goes round the plane. When frames stay slow for 4 s the pixel ratio goes down a step (`Scene3D.adapt = false` stops that).

The limits: 200 draw calls, 220 k triangles in the worst view. `tools/scene-shots.js` takes the pictures and checks them; `docs/map.svg` (`tools/map-svg.js`) shows where everything stands.
