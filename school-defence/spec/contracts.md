# School Defence — contracts

Part of [SPEC.md](../SPEC.md). What the parts of the code share, so that sessions can work in parallel: the state, the data formats, the events, the functions each side offers. **Frozen while sessions run**: a session that finds a contract wrong works around it with a `// CONTRACT:` note and says so in its report; the coordinator changes this file between sessions. New optional fields may be added (say so in the report).

Plain scripts, no modules: every file defines globals. Load order in `index.html`: `constants.js`, `data/`, `core/`, `sim/`, `art/`, `render/`, `ui/`, `game.js`.

## Units

- **Lanes** 0–4 from the top. **x** in cells from the school: 0 is the barricade, `COLS` (9) the gate; a cell `col` 0–8 covers x from `col` to `col + 1`, its middle is `col + 0.5`. (The SPEC's "column 1" is `col` 0; posts stand in `col` 0–7.) Zombies enter at `SPAWN_X` 9.6 and walk to smaller x; they stop at a post at `col + 1` and at a barricade at x = 0.25.
- **Time** in seconds. The sim runs in fixed steps `SIM_DT` = 1/30. **Speed** in cells a second. **Damage** in health points.
- The sim uses only `S.rng()` for chance, never `Math.random()`: the same day, difficulty, seed and actions give the same result.
- `sim/` has no DOM, no drawing, no sound, no texts through `tr()`.

## The state of a day: `S` (`sim/state.js`)

`let S = null` between days. Created by `startDay(day, opts)`.

```js
S = {
  day, difficulty,              // 1–30, 'easy' | 'medium' | 'hard'
  def,                          // the day's entry of DAYS
  time,                         // seconds since the day started (runs only while the sim steps)
  phase,                        // 'ready' (building before the first wave) | 'wave' | 'break' | 'won' | 'lost'
  wave,                         // 0 before the first, then 1…waves
  waves,                        // how many in the day
  breakLeft,                    // seconds left of a break ('ready' on Hard: until the first wave), else 0
  incoming,                     // [{ kind, lane, in }] zombies about to enter in the next 3 s (the shadows at the gate)
  parts, lives, livesMax,
  lanes,                        // the open lanes, e.g. [2]
  blocked,                      // { 'lane,col': 'puddle' | 'sandpit' | 'bench' }
  weather: { rain, night },     // booleans
  loadout: { posts: [ids], teachers: [ids] },
  posts: [], zombies: [], shots: [], zones: [], barricades: [], teachers: {},
  hero: { reload, shots },      // seconds until ready; how many were fired
  boss,                         // the boss's zombie object or null
  belt,                         // day 7: [post ids waiting], else null
  lanterns,                     // day 21: lanterns left, else null
  stats: { through: [per lane], knocked, stones, partsEarned },
  cheated, rng,
  result                        // null, then { won, stars, livesLost, worstLane, reward }
};
post      = { id, kind, lane, col, level: 1–3, mastery: null | 'a' | 'b', hp, hpMax, spent, cd, shotAt, hitAt, off, boost }
             // cd: seconds to the next shot; shotAt / hitAt: S.time of the last shot / hit (animation); off: silent until; boost: until
zombie    = { id, kind, lane, x, y: 0, hp, hpMax, armour, armourMax, act, actAt, actT, phase, speed, slow, wetUntil, stumbleUntil,
              immuneUntil, stunUntil, blindUntil, flags: {}, boss, hitAt, seed }
             // act: 'walk' | 'bang' | 'stumble' | 'stun' | 'jump' | 'fly' | 'fall' | 'eat' | 'charge' | 'cast' | 'ko' | 'cured'
             // actAt: S.time it began, actT: its length (0 = open end). y: height above the ground in cells (balloon, jump, cannon)
             // flags: pole, sign, signDown, balloon, bucket, helmet, cart, rider, megaphone, quiet, painted, netted…
             // a zombie in 'ko' or 'cured' stays KO_TIME for the drawing; it is out of the game: test with zombieOut(z)
shot      = { id, kind, lane, x, y, tx, tlane, t, T, from }   // kind: 'chalk' 'stone' 'marble' 'chestnut' 'balloon' 'tennis' 'football' 'book' 'bag' 'dumbbell'…; t of T flown
zone      = { id, kind, lane, x, r, until, at }               // 'sticky' 'soup' 'burst' 'bell' 'surge' 'zap' 'wave' 'foam'… on the ground or a flash
barricade = { lane, hp, hpMax, broken }                       // always five, in lane order
teachers[id] = { cd, cdMax }                                  // seconds left
```

## What the sim offers

```js
startDay(day, { difficulty, progress, loadout, seed })   // makes S; progress: see Progress
simStep(dt)                          // one step; nothing happens in 'won' / 'lost'
startWaves()                         // 'ready' → the first wave
callNextWave() → parts paid          // in a break
canBuild(kind, lane, col) → { ok, why, params }          build(kind, lane, col) → the same (+ post)
canUpgrade(post, mastery?) → { ok, why, params, price }  upgradePost(post, mastery?)
sellValue(post)   sellPost(post)     // floors (soap) are posts with def.floor: true; a floor and a normal post may share a cell
repairPrice(lane)   repair(lane) → { ok, why, params, spent }
throwStone(zombieId) → { ok, why }   // the hero; false while reloading (no message then)
zombieAt(lane, x, radius) → zombie   // for tests; the UI finds the tapped one with View.zombieAtPx
useTeacher(id, lane, x) → { ok, why, params }
postStats(kind, level, mastery) → { damage, rate, hp, range, … }  // for cards
postAt(lane, col, floor?) , barricadeAt(lane) , isLit(lane, x) → 0…1 , zombieOut(z) , zombieVisible(z)
cheat(n)                             // 1–8 of SPEC › Cheats
```

A refusal is `{ ok: false, why, params }`; `why` is an English text with `{params}` (it goes through `tr(why, params)` in the UI) and names what is missing: `'{n} parts short'`, `'Opens on day {day}'`, `'Something stands here'`.

## Progress (`sim/progress.js`, saved by `core/storage.js`)

```js
progress = { v: 1, name: 'Captain Sock', look: 'boy' | 'girl', stars: { easy: { 1: 3, … }, medium: {}, hard: {} }, upgrades: { slingshot: true, … },
             loadout: { posts: [], teachers: [] }, hints: { id: true }, seen: { zombies: {}, intro: false, ending: false }, hintsOff: false }
Progress.empty()   Progress.nextDay(p) → 1…30 or 31   Progress.isOpen(p, day)   Progress.starsTotal(p)   Progress.starsFree(p)
Progress.openPosts(p, day) → [ids]   Progress.openTeachers(p, day) → [ids]   Progress.maxLevel(day) → 1–3   Progress.masteriesOpen(day)
Progress.canBuy(p, id) → { ok, why, params }   Progress.buy(p, id)   Progress.reset(p)   Progress.has(p, id)
Progress.finish(p, S) → { newBest, reward }     // after a won day; does nothing for a cheated one
Progress.vaccine(p) → 0…1
```

As built in 1a: `S.stats` also counts `soaked slipped stumbles repairs builds balloonsPopped hats usedTeachers { id: n } longestStand`. More functions: `earlyBonus()` (parts for calling the wave now; the UI's name `earlyWaveBonus` goes away), `heroStats()`, `teacherStats(id)` (both only on a running day), `upgradePrice(post)`, `Progress.best(p, day)`, `Progress.dayZombies(day)`, `Progress.loadout(p, day, pick)`; `p.allOpen` and `p.extraStars` for the cheats, never saved. `OPENS` holds the names and texts of what opens and is neither a post nor a teacher (`stone repair level2 level3 upgrades pick3 pick6 masteries`); `UPGRADES.*.gives` is a line with figures, shown with `tr(u.gives, u)`; days may have `drops waveBonus breakTime boxes prebuilt lanterns dusk`. A throw while reloading returns `why: ''`. The bus: `flags.wide` (its lane and the next), `phase` 1 driving in, 2 parked, 3 driving off, 4 rolling to the school. New kinds are added in the tables `ZOMBIE_MOVES`, `POST_ACTS`, `TEACHER_ACTS`.

As built in 2b: a zombie also has `def look moves flyLane flight guest` and the flags `slowed glued cough load playing empty balloons cure stilts charge`; `S` has `lamps curing dawnAt hasteUntil hasteBy stats.cured`; a post `drones skillAt skillCd fired boostBy`. `yardLights()`, `schoolLight()` give the light. Shooters have a `range` in cells and nobody is hit beyond x = `COLS`. A fallen post returns half its price; the break's clock slows while many zombies are left (`CROWD`), at most `CROWD_MAX` stand in the yard. `POSTS.lantern` is not in `POST_IDS`; a lantern lies like a floor. A guest boss (day 29) takes 3 lives. Days may have `tough strong lamps breakTime`, a wave group `guest`. The zone `aim` (where the cannon's zombie lands) and the shot `vaccine` have no drawing yet (3a). Every boss move is announced at least 1.2 s before.

## Data

```js
DAYS[day]   = { day, name, story, weather: { rain, night }, lanes: [..], parts, blocked: [[lane, col, what]], opens: [..ids], reward: id | null,
                special: null | 'delivery' | 'slingshot' | 'blackout' | 'supplies', boss: null | kind,
                waves: [ [ { kind, n, lanes: [..] | 'any', at, gap } ] ] }       // at: seconds from the wave's start, gap: between two
POSTS.id    = { id, name, desc, opens: day, price, hp, kind: 'light' | 'heavy' | 'splash' | 'zap' | 'wave' | 'none', floor, tall, …numbers,
                levels: [ {…}, {…}, {…} ], a: { name, desc, …numbers }, b: {…} }
ZOMBIES.id  = { id, name, desc, stop /* what stops it */, from: day, hp, armour, speed, bang, parts, …, boss: false }     // bosses too, boss: true
TEACHERS.id = { id, name, ability, desc, opens: day, cd, r, …, up1: { name, desc, stars: 2 }, up2: { name, desc, stars: 3 } }
UPGRADES.id = { id, tab: 'hero' | 'teachers' | 'school', name, desc, stars, needs: id | null }     // teachers: '<teacher>1', '<teacher>2'
```

`opens` is the first day a thing can be used on: "after day 5" in the SPEC is `opens: 6`; the reward of a won day is what has `opens: day + 1` and is listed as `reward`.

**Ids.** Posts: `chalk desk balloon soap tennis books static band drone foam`. Zombies: `walker runner bucket jumper sign piggy rider big floater rubber shouter football cart`; bosses: `strongman bus rockstar digger circus mayor`. Teachers: `chemistry craft pe cook physics head`. School upgrades: `planks lockers shutters room1 room2 pocket fund workshop receipts bell mop lamps`; hero: `slingshot hands marbles ricochet bigshot`.

**Jokes** (SPEC › Humour) are lists per language, not `tr()` keys, as they are written anew in each: `NAMES = { en: { first: [], last: [], whole: [] }, ru, sv }` (`data/names.js`), `JOKES = { en: { bubbles: { any: [], <zombie id>: [] }, teachers: { <id>: [] }, notes: { <post or zombie id>: '' }, awards: [{ id, text }], lost: [], pause: [] }, ru, sv }` (`data/jokes.js`). `core/jokes.js`: `Jokes.name()`, `Jokes.pick(pool, id?)` — the current language, never the same line twice in a row; `Math.random()` is fine here, it is not a rule of the game.

As built in 3d: the table `AWARDS` (which figure of the day an award needs, its rank), a `loading` pool, forms written inline in the awards (`{n} [камень|камня|камней]`), the key `schoolDefence.jokes`; `Jokes.award(facts)` reads lives and time from `S`, which stays until the results are closed. `ui/bubbles.js` starts by itself on `dayStart`.

As built in 1c: `Hud.field() → { x, y, w, h }`, the free rectangle of the yard between the HUD and the bottom bar; `build('lantern', lane, col)` places a lantern; `build` takes the card off the belt; `earlyWaveBonus()` gives the parts for calling the wave now; `Cartoon.show({ id, done })`, `Cartoon.hide()`; `progress.named`.

## Events (`GameEvents.emit(type, data)`)

`dayStart {}` · `waveStart { wave, last }` · `waveClear { wave, bonus }` · `breakStart { left }` · `bossCome { z }` · `bossCast { z, move }` · `bossCancel { z }` · `dayEnd { won, stars }` · `spawn { z }` · `shoot { post, shot }` · `stone { shot }` · `hit { z, damage, kind, x, y, lane }` · `armourBreak { z, what }` · `stumble { z }` · `interrupt { z, what }` · `slip { z }` · `push { z }` · `ko { z, parts }` · `cured { z }` · `jump { z }` · `bang { target: post | barricade, z }` · `build { post }` · `upgrade { post }` · `sell { post, parts }` · `postFall { post }` · `repair { lane }` · `barricadeBreak { lane }` · `through { z, lane, lives }` · `slam { lane }` (after it the door slams: the zombies near it fly back, the barricade is whole) · `mop { z }` · `teacher { id, lane, x, r }` · `teacherReady { id }` · `splash { lane, x, r, kind }` · `zap { points: [{ lane, x, y }] }` · `parts { n, lane, x }` · `bossMove` · `bossPart` · `dawn` · `dose` · `skill` · `magnet` (2b; `zap` also has `post`, `postFall` has `parts`, `bang` has `crash`)

## Art (`art/`): pure drawing, no state

A figure is drawn at the canvas origin: **(0, 0) is the middle of its feet on the ground**, up is negative y, in **art units: a cell is 100 wide and 82 high** (`ART_CELL_W`, `ART_CELL_H`). The caller translates and scales. A pupil is about 80 high, a walker 95, a big one 120, a boss 150–220. Zombies look to the left (towards the school), pupils to the right. Functions change no globals and leave the context as they found it (`save` / `restore`), use no `Math.random()` (variation comes from `seed`), no fonts (letters are drawn as shapes or left out), no `ctx.filter` and no `shadowBlur` (slow on a phone).

```js
Art.zombie(ctx, kind, { t, act, k, walk, seed, hurt, armour, flags, y, boss, phase })
   // t: a running clock in s; k: progress 0–1 of the act; walk: the phase of the steps 0–1; hurt: 0–1 a flash; armour: 0–1 left
Art.post(ctx, kind, { t, level, mastery, shoot, hp, seed, off, boost })     // shoot: 0–1 since the last shot (1 = at rest), hp: 0–1
Art.hero(ctx, { t, look, throw, weapon: 'stone' | 'slingshot', aim, mood })  // throw: 0–1 (1 = at rest); mood: 'calm' | 'happy' | 'sad'
Art.pupil(ctx, { t, seed, act: 'stand' | 'run' | 'cheer' | 'carry', k })
Art.teacher(ctx, id, { t, act: 'stand' | 'act', k })                         // the whole figure
Art.shot(ctx, kind, { t, k, seed })      Art.zone(ctx, kind, { t, k, r })    // r in cells
Art.barricade(ctx, { level: 0–3, hp, seed })
Art.yard(ctx, w, h, { cell: { w, h }, x0, y0, lanes, blocked, weather, day })   // the ground, the fence, the gate, trees, sky (drawn once into a cache)
Art.school(ctx, w, h, { rows, day, night })                                  // the building on the left (cached), its roof for the hero
Art.icon(ctx, id, size)     // any post, zombie, boss, teacher, upgrade id and: parts, heart, star, vaccine — fitted into size × size, the origin at the top left
Art.iconEl(id, size) → a <canvas> element with it, sharp at the device's pixel ratio
```

As built in 1b: crowds are drawn from kept frames with `Art.fast.zombie / post / barricade / shot` (the same arguments; `Art.fast.warm(list, ms)` prepares them while the player reads the briefing or builds) — drawing 40 zombies directly costs 13–16 ms, from the cache under 3. The feet line of a lane is `0.86` of its height. `Art.zombie` lifts the figure by `y` itself and leaves the shadow on the ground: the caller does not move it. `Art.school(ctx, w, h, o)`: `w` is the x of cell 0, `h` the canvas height, `o` also has `y0`, `cell`, `rain`; `Art.schoolSpot(w, h, o)` gives the hero's place and scale. A barricade is drawn at x = 0 on the feet line. `aim` is in radians, positive down. `flags.door` 0–1 opens the bus's door. More icons: `heartEmpty`, `starEmpty`, `boy`, `girl`.

As built in 2c (the heads of `art/sprites.js` and `art/weather.js` say more):

- **Kept frames:** when a day opens `Art.fast.day({ zombies, posts, levels, wet, looks })`, then `Art.fast.warm(list, 6)` every tick until it returns 0; at most 56 MB, `Art.fast.limit(120)` gives a computer more.
- **Order of drawing:** yard, `Art.dawn`, `Art.rainRings`, figures, `Art.night(ctx, w, h, { lights, dark })`, `Art.eyes`, `Art.rain` (pink with `vaccine: true`). A zombie in the dark is only `Art.eyes`, drawn after the night: the dark layer is not opaque.
- **Zombie flags:** `wet slowed netted quiet painted`; `playing` (rockstar), `load` = a post id (digger), `empty` (circus), `balloons` 0–8 and `cure` 0–1 (mayor, `phase` 1–3); `balloon megaphone helmet cart` set to `false` take the gear off. Kinds `acrobat stilts cannon` for the circus.
- **`cast` of a boss by `k`:** the guitar is up until 0.8, then the chord; the digger lifts by 0.45 and throws at 0.75; the circus fires at 0.7.
- `Art.drone(ctx, { t, k, y, net, second })`, `Art.zap(ctx, points, { k, t })`, `Art.helicopter`, `Art.medal`; the post `lantern`; zones `dust cola cure`; shots `eraser paint dictionary net foam cannonball note`; icons `<post>a`, `<post>b`, `medal-easy`, `medal-medium`, `medal-hard`.

## Render (`render/`)

```js
View.resize()   View.draw(dt)                  // draws S (or the picture behind the menu when S is null)
View.cellRect(lane, col) → { x, y, w, h }      View.toPx(lane, x) → { x, y }      // CSS px
View.cellAtPx(px, py) → { lane, col } | null   View.laneXAtPx(px, py) → { lane, x } | null
View.zombieAtPx(px, py) → zombie | null        // within TAP_RADIUS, the one nearest the school
View.barricadeAtPx(px, py) → lane | null
View.mark = { build: kind | null, teacher: id | null, hover: { lane, x } | null, post: id | null }     // what the UI is placing or has picked
Effects.*                                       // subscribed to the events: floating numbers, dust, stars, flying parts
```

As built in 2a, more on the View: `blend stepped prepare warm release restore zombieNear headPx at flat geo size clock`, `View.mark.aim`, `tip`, `ok` (each explained at its place in `render/`); `Art.fast.at(scale)`.

As built in 3a: `Shows` (`render/shows.js`: a boss's entrance, the slow end, the dawn; `Shows.pace()` is the speed of the day's clock that `Flow.step` uses); `Light.flash(z, s)` and `Light.shown(z)` (is a zombie seen at night); drawn over the dark are `Crowd.stones()`, `Effects.over()` and any effect of `Effects.add({ …, top: true })`; `View.zombieAtPx(x, y, reach, lane)` can look in one lane only; `Plan` (`ui/hud.js`) is the sheet of all waves at the gate; `Notify.banner` has the kind `cure`.

As built in 5a: `View.mendRect(lane)` (the repair button on the school's wall), `Crowd.fit(z)` (the drawn height and size, smaller in the top lane), `Marks.tapped(x, y)` (the ring of an empty tap), `Hud.strip` and `Hud.plus(n)` (news and "+25" in the top strip; nothing but a big banner may stand over the yard), `Bar.room()` and `Bar.nudge()`, `Advice.of(kind, day)` and `Advice.lost()` (`ui/advice.js`: only what the player has; a new zombie gets a line there), `result.why` (set by `game.js` for a lost day), the banner kind `end`.

As built in 5d, all optional: a day has `pack { easy, medium, hard }`, `supplies [{ after, parts }]` (day 28) and `dawn` (groups like a wave, day 30); `S.supplies` lists the boxes still to come (`parts` with the share of the level), the event `supplies { n, left }` says that one came over the fence. `repairPrice(lane)` of a broken barricade is the price of `REBUILD_SHARE` of it, a second repair makes it whole. While `S.curing`: posts do not shoot, nothing is hurt, everybody but the Mayor walks up to a post or a door and stands there (act 'walk', a floater 'fly', x does not change); every dose lowers the Mayor's `hp`, `dose` is emitted only when the Mayor was hit. Drawn: who stands is shown with the act `wait` of `Sprites` (only a picture, `z.act` stays `walk`), and `View.zombieToCure(x, y)` says who gets the dose of a tap.

As built in 5c: `Bodies` (`render/bodies.js`: how far a point is from the drawn figure of a boss or a tall one), `View.zombieToCure(x, y)`, `Effects.signOf(z)` (who asks for a stone now, and where its sign is) and `Effects.sign`, `Shows.near()` (the bosses at the door), `Crowd.flyers()`, `PostCard.pace()`; the event `bossNear { z }` comes from the screen (`render/shows.js`), not from the rules; the banner kind `alarm`; `Advice.lost()` may have `boss hold wide`, and `Advice` keeps from the events which lanes had a post that shoots today and where one was broken; `Bar.call(node)` (a card or a teacher jumps without a word, `remind()` in `ui/hints.js`); `FORMS_EN` in `core/i18n.js` has the plural forms of the English texts whose key has none.

As built in 5e: `Danger` (`render/danger.js`: `worst()` the lane that breaks next or null, `urgent()`, `left(lane)` seconds); `Crowd.front(z)` (who is drawn over whom), `Crowd.covers(z, px, py)` (is this point on its picture), `Crowd.outlined(z, colour, alpha)`; `View.zombieAtPx` prefers the picture on top under the finger, `View.bossOver(lane, col)` says that a boss covers the middle of a cell, `View.ON_ZOMBIE`; `Marks.meantFor(z)` (the outline of the one a stone is for); `Advice.bossLeft(z)` (0–1, also for the bar of the HUD), `closeLine`, `helps(kind)`, and `Advice.lost()` may have `left close`; `Notify.banner` has `small` and `rare`; `Flow.skipEnd()` ends the last picture of day 30; `Briefing.withDesk` and `leftDesk`; `Art.mayorBalloons`.

As built in 3c, optional fields: `easy`, `hard` (the health on one level only) and `slam` of a day; `slamParts`, `slamFull` of `DIFFICULTY`; `S.crowdMax`. How to tune: `docs/balance.md`.

## UI and flow

`game.js` owns the flow: `Flow.toStart()`, `toCalendar()`, `toBriefing(day)`, `play(day)`, `pause()`, `resume()`, `finish()`; `Flow.screen` is the name of what is open. Each screen of `ui/` is an object with `show(args)` and `hide()`. Only `game.js` calls `simStep`. `Prefs` (`core/storage.js`): `load()`, `save()`, `Prefs.progress`, `Prefs.difficulty`, `Prefs.sound`, `Prefs.speed`. Sounds: `Sfx.play(name, opts)` in `core/audio.js`, called only by `ui/sounds.js`.

## Language tables

`data/lang-ru.js` (`TEXT_RU`) and `data/lang-sv.js` (`TEXT_SV`) have marked sections; a session adds lines only inside its own. Every session adds the Russian and Swedish of its own texts.
